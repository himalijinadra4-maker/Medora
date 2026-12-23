const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function load(persisted, clock) {
  let saved = persisted;
  const context = vm.createContext({
    console, Date: clock || Date,
    localStorage: { getItem: () => saved, setItem: (_, value) => { saved = value; } }
  });
  context.window = context;
  for (const file of ['js/data.js', 'js/store.js', 'js/components.js', 'js/pages/billing-workspace.js', 'js/pages/cash-management.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  }
  return { store: context.MedoraStore, workspace: context.BillingWorkspace, cash: context.CashManagementPage, snapshot: () => saved };
}

test('Marcus ledger reconciles bed occupancy, interim invoice and the failed transfer separately', () => {
  const { store, workspace } = load();
  const state = store.getState();
  const rows = workspace.ledgerRows('P-10294');
  const unbilled = rows.filter(r => r.unbilled);
  assert.equal(unbilled.filter(r => r.source !== 'Admission occupancy record').reduce((n, r) => n + r.gross, 0), 1980);
  assert.equal(unbilled.reduce((n, r) => n + r.gross, 0), 2620);
  assert.deepEqual(Array.from(unbilled.filter(r => r.source === 'Admission occupancy record').map(r => r.gross).sort((a, b) => a - b)), [220, 420]);
  const totals = store.getPatientFinancialSummary('P-10294');
  assert.equal(totals.uninvoicedCharges, 2620);
  assert.equal(totals.totalInvoiced, 530);
  const payment = rows.find(r => r.id === 'PAY-2026-304');
  assert.equal(payment.record.amount, 530);
  assert.equal(payment.status, 'Failed');
  assert.equal(payment.received, null);
  assert.equal(payment.outstanding, 530);
  assert.equal(payment.record.counterId, undefined);
  assert.ok(!state.receipts.some(r => r.paymentId === payment.id));
  assert.equal(workspace.admissionSummary(state.admissions.find(a => a.id === 'ADM-102')).estimated, 3150);
  assert.equal(workspace.admissionSummary(state.admissions.find(a => a.id === 'ADM-109')).estimated, 470);
});

test('Reception-attributed OPD demonstration keeps one linked invoice, payment and receipt', () => {
  const { store, workspace } = load();
  const state = store.getState();
  const receipt = state.receipts.find(r => r.paymentId === 'PAY-2026-302');
  const invoice = state.invoices.find(i => i.id === receipt.invoiceId);
  const payment = state.payments.find(p => p.id === receipt.paymentId);
  assert.equal(payment.patientId, invoice.patientId);
  assert.equal(payment.receiptId, receipt.id);
  assert.equal(payment.amount, invoice.paidAmount);
  assert.equal(workspace.ledgerRows(invoice.patientId).filter(row => row.id === payment.id).length, 1);
  assert.equal(store.generateInvoice({ patientId: invoice.patientId, encounterId: invoice.encounterId,
    chargeIds: invoice.items.map(item => item.chargeId) }).ok, false);
});

test('Draft subscription does not contribute to open liability and can be finalized through the store', () => {
  const { store } = load();
  const draft = store.getState().invoices.find(i => i.id === 'INV-2026-1005');
  const before = store.getPatientFinancialSummary(draft.patientId);
  assert.equal(before.draftInvoicesAmount, 450);
  assert.equal(before.outstandingBalance, 0);
  const updated = store.updateDraftInvoice(draft.id, { encounterId: draft.encounterId, invoiceType: draft.invoiceType,
    chargeIds: [], notes: draft.notes, status: 'Unpaid' });
  assert.ok(updated.ok, updated.error);
  assert.equal(store.getPatientFinancialSummary(draft.patientId).outstandingBalance, updated.invoice.totalAmount);
});

test('Partial approval holds the unapproved amount for review and settlement is a separate confirmed transaction', () => {
  const { store } = load();
  const state = store.getState();
  const claim = state.insuranceClaims.find(c => c.id === 'CLM-2026-401');
  const invoice = state.invoices.find(i => i.id === claim.invoiceId);
  const decision = { id: claim.id, date: claim.submissionDate, reference: 'TEST-PARTIAL', amount: 150 };
  const before = store.getSummaryMetrics().totalCollections;
  assert.equal(store.recordInsurerDecision({ ...decision, outcome: 'Approved' }).ok, false);
  assert.equal(store.recordInsurerDecision({ ...decision, outcome: 'Partially Approved' }).ok, false);
  assert.equal(store.recordInsurerDecision({ ...decision, outcome: 'Rejected', reason: 'Demo' }).ok, false);
  assert.ok(store.recordInsurerDecision({ ...decision, outcome: 'Partially Approved', reason: 'Coverage capped' }).ok);
  assert.equal(claim.unallocatedAmount, 90);
  assert.equal(store.getSummaryMetrics().totalCollections, before);
  assert.equal(invoice.outstandingBalance, 240);
  assert.equal(store.getPatientPayable(invoice), 0);
  const settlement = { claimId: claim.id, amount: 150, method: 'Bank Transfer', date: claim.submissionDate,
    transactionRef: 'TEST-BANK-SETTLE', remittanceReference: 'TEST-REMIT-1', confirmed: true };
  assert.equal(store.recordInsurerSettlement(settlement).ok, false);
  const result = store.recordInsurerSettlement({ ...settlement, bankAccountId: 'BANK-DEMO-01' });
  assert.ok(result.ok, result.error);
  assert.equal(result.payment.paymentDetails.remittanceReference, 'TEST-REMIT-1');
  assert.equal(claim.outstandingBalance, 0);
  assert.equal(invoice.outstandingBalance, 90);
  assert.equal(store.getPatientPayable(invoice), 0);
  assert.equal(store.getSummaryMetrics().totalCollections, before + 150);
});

test('An unopened drawer has no carried float and a deposit affects cash without creating collections', () => {
  const { store, cash } = load();
  const state = store.getState();
  const date = state.cashState.shifts[0].date;
  const drawerId = state.cashState.shifts[0].drawerId;
  assert.equal(cash.computeDrawerSummary(state, '2020-01-01', drawerId).openingBalance, 0);
  const before = cash.computeDrawerSummary(state, date, drawerId);
  const collection = store.getSummaryMetrics().totalCollections;
  state.cashState.deposits.push({ id: 'DEP-TEST', drawerId, date, amount: 25, status: 'Completed' });
  const after = cash.computeDrawerSummary(state, date, drawerId);
  assert.equal(after.expectedClosing, before.expectedClosing - 25);
  assert.equal(after.cashCollections, before.cashCollections);
  assert.equal(store.getSummaryMetrics().totalCollections, collection);
});

test('verified collection reconciles invoice, receipt, dashboard and cashier report exactly once', () => {
  const { store, workspace } = load();
  assert.ok(store.signInDemo().ok);
  const before = store.getSummaryMetrics().totalCollections;
  const inv = store.getState().invoices.find(i => i.id === 'INV-2026-1001');
  assert.ok(store.resolvePendingPayment('PAY-2026-305', false, 'Demo verification failed').ok);
  const previous = inv.outstandingBalance;
  const payload = { invoiceId: inv.id, amount: 50, method: 'Mobile Money', transactionRef: 'TEST-MM-11' };
  assert.equal(store.recordPayment(payload).ok, false);
  assert.equal(store.recordPayment({ ...payload, amount: 50.001, confirmed: true }).ok, false);
  const result = store.recordPayment({ ...payload, confirmed: true });
  assert.ok(result.ok, result.error);
  assert.equal(result.receipt.paymentId, result.payment.id);
  assert.equal(result.payment.counterId, 'CTR-MAIN');
  assert.equal(inv.outstandingBalance, previous - 50);
  assert.equal(store.getSummaryMetrics().totalCollections, before + 50);
  assert.equal(store.recordPayment({ ...payload, confirmed: true }).ok, false);
  assert.ok(workspace.operationalReport('cashier', () => true).rows.some(row => row.includes(result.payment.id)));
});

test('invoices reject unrelated and duplicate charges and failed draft edits preserve links', () => {
  const { store } = load();
  const state = store.getState();
  const fixture = { patientId: 'P-10419', encounterId: 'ENC-OPD-501', chargeIds: ['CHG-2026-004'] };
  assert.equal(store.generateInvoice(fixture).ok, false);
  assert.equal(store.generateInvoice({ ...fixture, chargeIds: ['CHG-2026-003'] }).ok, false);
  const draft = state.invoices.find(i => i.id === 'INV-2026-1005');
  const links = state.capturedCharges.map(c => c.invoiceId);
  assert.equal(store.updateDraftInvoice(draft.id, fixture).ok, false);
  assert.deepEqual(state.capturedCharges.map(c => c.invoiceId), links);
  const invoice = store.generateInvoice({ ...fixture, chargeIds: ['CHG-2026-002'] });
  assert.ok(invoice.ok, invoice.error);
  assert.equal(store.generateInvoice({ ...fixture, chargeIds: ['CHG-2026-002'] }).ok, false);
});

test('IPD advance, final invoice, insurer remittance, patient collection and clearance use one balance', () => {
  const session = load();
  const { store } = session;
  const advance = store.recordPayment({ patientId: 'P-10602', encounterId: 'ENC-IPD-101', amount: 100, method: 'Cash' });
  assert.ok(advance.ok, advance.error);
  assert.equal(store.recordPayment({ patientId: 'P-10419', encounterId: 'ENC-IPD-101', amount: 100, method: 'Cash' }).ok, false);
  const preview = store.previewDischargeInvoice('ADM-101');
  assert.ok(preview.ok, preview.error);
  assert.equal(store.generateFinalDischargeInvoice('ADM-101', preview.signature).ok, false);
  assert.ok(store.reviewDischargeCharges('ADM-101', preview.signature).ok);
  const final = store.generateFinalDischargeInvoice('ADM-101', preview.signature);
  assert.ok(final.ok, final.error);
  assert.equal(store.generateFinalDischargeInvoice('ADM-101').ok, false);
  assert.equal(store.recordFinancialClearance('ADM-101').ok, false);
  const grossCollections = store.getSummaryMetrics().totalCollections;
  assert.ok(store.applyAdvance(advance.payment.id, final.invoice.id, 100).ok);
  assert.equal(store.applyAdvance(advance.payment.id, final.invoice.id, 1).ok, false);
  assert.equal(store.getSummaryMetrics().totalCollections, grossCollections);
  const preAuthorization = store.getState().insuranceClaims.find(c => c.id === 'CLM-2026-402');
  assert.equal(preAuthorization.invoiceId, final.invoice.id);
  assert.equal(preAuthorization.status, 'Pre-authorization');
  assert.equal(preAuthorization.approvedAmount, 0);
  assert.ok(store.saveInsuranceCoverage({ invoiceId: final.invoice.id, eligibleItems: [5],
    reference: 'TEST-CVG-IPD', authorization: preAuthorization.preAuthorizationReference,
    outcome: 'Approved', approvedAmount: preAuthorization.preAuthorizedAmount }).ok);
  const claim = store.recordInsuranceClaim({ invoiceId: final.invoice.id, amount: preAuthorization.preAuthorizedAmount, submit: true }).claim;
  assert.ok(claim);
  assert.ok(store.recordInsurerDecision({ id: claim.id, outcome: 'Approved', reference: 'TEST-DEC-IPD',
    date: claim.submissionDate, amount: claim.claimedAmount }).ok);
  const insurer = { claimId: claim.id, invoiceId: final.invoice.id, amount: claim.approvedAmount, method: 'Insurance Payment', transactionRef: 'TEST-INS-1' };
  assert.equal(store.recordPayment(insurer).ok, false);
  assert.ok(store.recordPayment({ ...insurer, confirmed: true }).ok);
  assert.equal(claim.outstandingBalance, 0);
  assert.ok(store.recordPayment({ invoiceId: final.invoice.id, amount: store.getPatientPayable(final.invoice), method: 'Cash' }).ok);
  assert.ok(store.recordFinancialClearance('ADM-101').ok);
  assert.equal(load(session.snapshot()).store.getState().advanceApplications.length, 1);
});

test('admission deposit request has no revenue or receipt until matched collection', () => {
  const { store, workspace } = load();
  const admission = store.getState().admissions.find(a => a.id === 'ADM-102');
  assert.equal(store.requestAdmissionDeposit(admission.id, 0).ok, false);
  const before = store.getSummaryMetrics().totalCollections;
  const request = store.requestAdmissionDeposit('ADM-102', 120, 'Admission deposit');
  assert.ok(request.ok, request.error);
  assert.equal(request.request.admissionId, admission.id);
  assert.equal(request.request.patientId, admission.patientId);
  assert.equal(request.request.status, 'Requested');
  assert.equal(workspace.admissionSummary(admission).advance, 0);
  assert.equal(store.getSummaryMetrics().totalCollections, before);
  assert.equal(store.requestAdmissionDeposit('ADM-102', 150).ok, false);
  const payload = { patientId: 'P-10294', encounterId: 'ENC-IPD-102', method: 'Cash', depositRequestId: request.request.id };
  assert.equal(store.recordPayment({ ...payload, amount: 119 }).ok, false);
  const payment = store.recordPayment({ ...payload, amount: 120 });
  assert.ok(payment.ok, payment.error);
  assert.equal(request.request.receiptId, payment.receipt.id);
  assert.equal(workspace.admissionSummary(admission).advance, 120);
  assert.equal(store.recordPayment({ ...payload, amount: 120 }).ok, false);
});

test('IPD seeded balances exclude failed payments and unbilled estimates; changed reviews cannot issue', () => {
  const { store, workspace } = load();
  const state = store.getState();
  const marcus = workspace.admissionSummary(state.admissions.find(a => a.id === 'ADM-102'));
  assert.equal(marcus.gross, 3150);
  assert.equal(marcus.unbilled, 2620);
  assert.equal(marcus.outstanding, 530);
  assert.equal(marcus.paid, 0);
  const ethan = state.admissions.find(a => a.id === 'ADM-101');
  assert.equal(workspace.admissionSummary(ethan).gross, 4760);
  const emergency = state.admissions.find(a => a.id === 'ADM-109');
  assert.equal(emergency.patientId, 'TEMP-ER-2026-01');
  assert.equal(workspace.admissionSummary(emergency).gross, 470);
  const preview = store.previewDischargeInvoice(ethan.id);
  assert.ok(store.reviewDischargeCharges(ethan.id, preview.signature).ok);
  const charge = state.capturedCharges.find(c => c.encounterId === ethan.encounterId);
  charge.isEstimate = true;
  assert.equal(store.generateFinalDischargeInvoice(ethan.id, preview.signature).ok, false);
  assert.ok(store.previewDischargeInvoice(ethan.id).uninvoicedCharges.every(c => c.id !== charge.id));
});

test('IPD interim issue and partial payment preserve the charge links and final preview bills only the remainder', () => {
  const { store, workspace } = load();
  const state = store.getState();
  const admission = state.admissions.find(a => a.id === 'ADM-101');
  const originalApproval = admission.dischargeApproval;
  admission.dischargeApproval = { approved: false };
  const charge = workspace.admissionSummary(admission).pending.find(c => c.amount >= 100);
  const count = state.capturedCharges.length;
  const created = store.generateInvoice({ patientId: admission.patientId, encounterId: admission.encounterId,
    invoiceType: 'IPD Interim Invoice', chargeIds: [charge.id] });
  assert.ok(created.ok, created.error);
  assert.equal(state.capturedCharges.length, count);
  assert.ok(store.recordPayment({ invoiceId: created.invoice.id, method: 'Cash', amount: 50 }).ok);
  assert.equal(store.previewDischargeInvoice(admission.id).ok, false);
  admission.dischargeApproval = originalApproval;
  const review = store.previewDischargeInvoice(admission.id);
  assert.ok(review.ok, review.error);
  assert.ok(review.uninvoicedCharges.every(c => c.id !== charge.id));
  assert.equal(review.subtotal + created.invoice.subtotal, 4760);
  assert.ok(store.reviewDischargeCharges(admission.id, review.signature).ok);
  assert.ok(store.generateFinalDischargeInvoice(admission.id, review.signature).ok);
  assert.equal(state.invoices.filter(i => i.items.some(item => item.chargeId === charge.id)).length, 1);
  assert.equal(created.invoice.outstandingBalance, created.invoice.totalAmount - 50);
});

test('refund and invoice cancellation require an independent approver', () => {
  const { store } = load();
  store.signInDemo();
  const request = store.createRefundRequest({ paymentId: 'PAY-2026-302', amount: 10, reason: 'Demo return' });
  assert.ok(request.ok, request.error);
  const approval = store.getState().financialApprovals.find(a => a.sourceId === request.refund.id);
  assert.equal(store.processApproval(approval.id, 'Approved').ok, false);
  assert.equal(store.processRefundPayout(request.refund.id).ok, false);
  assert.ok(store.requestInvoiceCancellation('INV-2026-1005', 'Demo cancellation').ok);
  assert.ok(store.signInDemo('BILL-2026-004').ok);
  assert.ok(store.processApproval(approval.id, 'Approved').ok);
  assert.ok(store.processRefundPayout(request.refund.id, 'Cash', 'TEST-REFUND-10').ok);
  assert.equal(store.processRefundPayout(request.refund.id).ok, false);
  const cancellation = store.getState().financialApprovals.find(a => a.sourceId === 'INV-2026-1005');
  assert.ok(store.processApproval(cancellation.id, 'Approved', 'Reviewed').ok);
  assert.equal(store.recordPayment({ invoiceId: 'INV-2026-1005', amount: 10, method: 'Cash' }).ok, false);
});

test('shift work is attributed to a counter and approval closes the shift', () => {
  const { store } = load();
  store.signInDemo('REC-2026-011');
  assert.ok(store.openCashShift('100.00').ok);
  assert.equal(store.openCashShift('100.00').ok, false);
  const shift = store.getState().cashState.shifts[0];
  const payment = store.recordPayment({ invoiceId: 'INV-2026-1004', amount: 10, method: 'Cash' });
  assert.ok(payment.ok, payment.error);
  assert.equal(payment.payment.shiftId, shift.id);
  assert.equal(payment.payment.counterId, 'CTR-REC');
  const reconciliation = { id: 'TEST-CLOSING', shiftId: shift.id, date: shift.date, drawerId: shift.drawerId, status: 'Pending Review' };
  store.getState().cashState.reconciliations.unshift(reconciliation);
  store.queueCashReview(reconciliation, 'Shift Reconciliation', 0, 'Balanced');
  const approval = store.getState().financialApprovals[0];
  assert.equal(store.processApproval(approval.id, 'Approved').ok, false);
  store.signInDemo('BILL-2026-004');
  assert.ok(store.processApproval(approval.id, 'Approved').ok);
  assert.equal(shift.status, 'Approved / Closed');
});

test('admission and encounter identifiers remain distinct after a legacy snapshot reload', () => {
  const original = load();
  const state = original.store.getState();
  const charge = state.capturedCharges.find(c => c.encounterId === 'ENC-IPD-101');
  charge.encounterId = 'ADM-101';
  const admission = state.admissions.find(a => a.id === 'ADM-101');
  delete admission.encounterId;
  delete admission.encounterType;
  original.store.saveState();
  const { store } = load(original.snapshot());
  const encounter = store.patientEncounters(admission.patientId).find(e => e.admissionId === admission.id);
  assert.equal(encounter.id, 'ENC-IPD-101');
  assert.equal(encounter.type, 'IPD');
  assert.equal(store.getState().capturedCharges.find(c => c.id === charge.id).encounterId, encounter.id);
  assert.equal(store.recordPayment({ patientId: admission.patientId, encounterId: admission.id, amount: 25, method: 'Cash' }).ok, false);
  assert.ok(store.recordPayment({ patientId: admission.patientId, encounterId: encounter.id, amount: 25, method: 'Cash' }).ok);
});

test('insurance preparation uses verified eligible lines and approval of a write-off does not collect or refund money', () => {
  const { store } = load();
  const invoice = store.getState().invoices.find(i => i.id === 'INV-2026-1004');
  const prepared = { invoiceId: invoice.id, amount: 10, submit: false };
  assert.equal(store.recordInsuranceClaim(prepared).ok, false);
  const verified = store.saveInsuranceCoverage({ invoiceId: invoice.id, reference: 'COVERAGE-TEST', outcome: 'Not Required',
    eligibleItems: [0], approvedAmount: 25 });
  assert.ok(verified.ok, verified.error);
  const claim = store.recordInsuranceClaim(prepared);
  assert.ok(claim.ok, claim.error);
  assert.equal(claim.claim.status, 'Prepared');
  assert.equal(claim.claim.approvedAmount, 0);
  assert.equal(store.recordInsuranceClaim(prepared).ok, false);
  assert.ok(store.submitPreparedClaim(claim.claim.id).ok);
  assert.equal(claim.claim.status, 'Pending');
  const rejected = store.getState().insuranceClaims.find(c => c.status === 'Rejected');
  assert.ok(store.requestInsuranceWriteOff(rejected.id, 5, 'Documented denial').ok);
  const approval = store.getState().financialApprovals[0];
  const receipts = store.getSummaryMetrics().totalCollections;
  assert.equal(store.processApproval(approval.id, 'Approved').ok, false);
  store.signInDemo('BILL-2026-004');
  assert.ok(store.processApproval(approval.id, 'Approved').ok);
  assert.equal(rejected.writeOffAmount, 5);
  assert.equal(store.getSummaryMetrics().totalCollections, receipts);
});

test('net collection report separates confirmed receipts, processed refunds and dated reversals', () => {
  const { store, workspace } = load();
  const state = store.getState();
  const payment = state.payments.find(p => p.id === 'PAY-2026-301');
  payment.status = 'Voided';
  payment.voidedAt = payment.date;
  const cash = workspace.operationalReport('net', () => true, { method: 'Mobile Money' });
  assert.equal(cash.rows[0][0], store.formatMoney(payment.amount));
  assert.equal(cash.rows[0][2], store.formatMoney(payment.amount));
  assert.equal(cash.rows[0][3], store.formatMoney(0));
  const all = workspace.operationalReport('net', () => true);
  assert.equal(all.rows[0][1], store.formatMoney(50));
});

test('availability accumulates across online intervals and remains separate from a cashier shift', () => {
  let now = Date.parse('2026-12-04T08:00:00Z');
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
  }
  const session = load(undefined, TestDate);
  const { store } = session;
  assert.ok(store.signInDemo().ok);
  now += 60 * 60000;
  store.setOnlineStatus('Offline');
  now += 30 * 60000;
  store.setOnlineStatus('Online');
  now += 15 * 60000;
  store.setAuthenticated(false);
  const activity = store.getStaffActivity();
  assert.equal(activity.duration, 75 * 60000);
  assert.equal(activity.firstLogin, '2026-12-04T08:00:00.000Z');
  assert.equal(activity.lastOffline, '2026-12-04T09:45:00.000Z');
  assert.equal(activity.lastLogout, activity.lastOffline);
  assert.equal(store.getState().cashState.shifts[0].status, 'Open Shift');
  assert.equal(load(session.snapshot(), TestDate).store.getStaffActivity().duration, activity.duration);
});

test('leave uses working days and holidays; manager decisions update scheduling and notify the requester', () => {
  const session = load();
  const { store } = session;
  store.signInDemo();
  assert.equal(store.leaveDays('2026-12-24', '2026-12-28', 'Full Day'), 2);
  assert.equal(store.leaveDays('2026-12-24', '2026-12-24', 'Half Day'), 0.5);
  assert.equal(store.leaveDays('2026-12-29', '2026-12-28', 'Full Day'), 0);
  const input = { type: 'Annual Leave', from: '2026-12-24', to: '2026-12-28', portion: 'Full Day', reason: 'Demo staff request' };
  const request = store.requestLeave(input);
  assert.ok(request.ok, request.error);
  assert.equal(store.requestLeave(input).ok, false);
  assert.equal(store.updateLeave(request.request.id, 'Approved', 'Self approval').ok, false);
  const rejected = store.requestLeave({ ...input, from: '2026-12-30', to: '2026-12-30' }).request;
  store.signInDemo('BILL-2026-004');
  assert.ok(store.getNotifications().some(n => n.relatedId === request.request.id));
  assert.ok(store.updateLeave(request.request.id, 'Approved', 'Coverage arranged').ok);
  assert.ok(store.updateLeave(rejected.id, 'Rejected', 'Coverage unavailable').ok);
  assert.equal(store.getState().scheduleAbsences.filter(a => a.requestId === request.request.id).length, 1);
  assert.equal(store.getState().scheduleAbsences.some(a => a.requestId === rejected.id), false);
  store.signInDemo();
  assert.ok(store.getNotifications().some(n => n.relatedId === rejected.id && n.title === 'Leave Rejected'));
  assert.equal(load(session.snapshot()).store.getState().leaveRequests.find(r => r.id === request.request.id).status, 'Approved');
});

test('source charge synchronisation is idempotent and emergency conversion preserves posted history', () => {
  const { store } = load();
  const capture = store.captureServiceOrder('ER-ORD-109');
  assert.ok(capture.ok, capture.error);
  assert.equal(store.captureServiceOrder('ER-ORD-109', 'Manual retry').duplicate, true);
  assert.equal(store.captureServiceOrder('UNKNOWN').ok, false);
  const patientId = capture.charge.patientId;
  const advance = store.recordPayment({ patientId, encounterId: 'ENC-ER-109', method: 'Cash', amount: 20, purpose: 'Emergency deposit' });
  assert.ok(advance.ok);
  const conversion = store.receiveEmergencyAdmission('ADM-109');
  assert.ok(conversion.ok);
  assert.equal(conversion.admission.previousEncounterId, capture.charge.encounterId);
  assert.equal(conversion.admission.patientId, patientId);
  assert.equal(store.receiveEmergencyAdmission('ADM-109').ok, false);
  assert.equal(store.getAdvanceBalance(advance.payment), 20);
  assert.equal(store.getState().capturedCharges.filter(c => c.sourceRef === 'ER-ORD-109').length, 1);
});

test('partial cash and final payment reconcile, and a separately approved void reopens the invoice', () => {
  const { store, cash } = load();
  const state = store.getState();
  const invoice = state.invoices.find(i => i.id === 'INV-2026-1004');
  const before = invoice.outstandingBalance;
  const date = state.cashState.shifts[0].date;
  const opening = cash.computeDrawerSummary(state, date, 'DRW-MAIN').expectedClosing;
  assert.equal(store.recordPayment({ invoiceId: invoice.id, method: 'Cash', amount: 25, paymentDetails: { cashReceived: 20 } }).ok, false);
  const first = store.recordPayment({ invoiceId: invoice.id, method: 'Cash', amount: 25, paymentDetails: { cashReceived: 30 } });
  assert.ok(first.ok, first.error);
  assert.equal(first.payment.paymentDetails.change, 5);
  assert.equal(first.receipt.remainingBalance, before - 25);
  const last = store.recordPayment({ invoiceId: invoice.id, method: 'Cash', amount: before - 25 });
  assert.ok(last.ok, last.error);
  assert.equal(invoice.status, 'Paid');
  assert.equal(cash.computeDrawerSummary(state, date, 'DRW-MAIN').expectedClosing, opening + before);
  assert.ok(store.requestPaymentVoid(first.payment.id, 'Demo receipt posted in error').ok);
  const request = state.financialApprovals[0];
  assert.equal(store.processApproval(request.id, 'Approved').ok, false);
  store.signInDemo('BILL-2026-004');
  assert.ok(store.processApproval(request.id, 'Approved').ok);
  assert.equal(invoice.outstandingBalance, 25);
  assert.equal(cash.computeDrawerSummary(state, date, 'DRW-MAIN').cashReversals, 25);
});

test('approved discount posts a linked credit without changing the finalized invoice total', () => {
  const { store } = load();
  const state = store.getState();
  const invoice = state.invoices.find(i => i.id === 'INV-2026-1004');
  const originalTotal = invoice.totalAmount;
  const remaining = invoice.outstandingBalance;
  const request = store.createDiscountRequest({ invoiceId: invoice.id, discountType: 'Charity Discount', valueType: 'Fixed Amount', value: 15, reason: 'Demo credit' });
  assert.ok(request.ok, request.error);
  store.signInDemo('BILL-2026-004');
  assert.ok(store.processApproval(state.financialApprovals[0].id, 'Approved').ok);
  assert.equal(invoice.totalAmount, originalTotal);
  assert.equal(invoice.outstandingBalance, remaining - 15);
  assert.equal(state.invoices.find(i => i.id === request.discount.creditNoteId).referenceInvoiceId, invoice.id);
});

test('loyalty redemption at issue is validated and a finalized invoice credit cannot be redeemed twice', () => {
  const { store } = load();
  const state = store.getState();
  const patient = store.getPatientById('P-10419');
  const charge = state.capturedCharges.find(c => c.patientId === patient.id && c.status === 'Ready for Billing' && !c.invoiceId);
  const input = { patientId: patient.id, encounterId: charge.encounterId, chargeIds: [charge.id], loyaltyPoints: 10 };
  const before = patient.loyaltyPoints;
  assert.equal(store.generateInvoice({ ...input, status: 'Draft' }).ok, false);
  assert.equal(patient.loyaltyPoints, before);
  const result = store.generateInvoice(input);
  assert.ok(result.ok, result.error);
  assert.equal(result.invoice.loyaltyRedemption.points, 10);
  assert.equal(patient.loyaltyPoints, before - 10);
  assert.equal(store.redeemLoyaltyPoints({ patientId: patient.id, invoiceId: result.invoice.id, points: 10 }).ok, false);
  const existing = state.invoices.find(i => i.id === 'INV-2026-1004');
  const original = existing.totalAmount;
  const due = existing.outstandingBalance;
  const redemption = store.redeemLoyaltyPoints({ patientId: existing.patientId, invoiceId: existing.id, points: 10 });
  assert.ok(redemption.ok, redemption.error);
  assert.equal(existing.totalAmount, original);
  assert.equal(existing.outstandingBalance, due - redemption.benefit);
});

test('settled invoices cannot reopen ordinary claim coverage or preparation', () => {
  const { store } = load();
  const paid = store.getState().invoices.find(i => i.status === 'Paid');
  assert.equal(store.saveInsuranceCoverage({ invoiceId: paid.id, reference: 'TEST-1', outcome: 'Not Required', eligibleItems: [0], approvedAmount: 10 }).ok, false);
  assert.equal(store.recordInsuranceClaim({ invoiceId: paid.id, amount: 10 }).ok, false);
});
