/**
 * MEDORA BILLING PORTAL — CENTRALIZED REACTIVE STORE
 * Persists synthetic demonstration state in localStorage.
 * Computes all dashboard metrics, balances, and report totals dynamically from underlying records.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_billing_portal_v2';
  const listeners = new Set();

  function roundMoney(val) {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  }

  function formatMoney(val) {
    const cfg = state && state.billingConfig ? state.billingConfig : MedoraData.billingConfig;
    const num = roundMoney(val || 0);
    return `${cfg.currencySymbol || 'GHS '}${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function linkLegacyClaims(snapshot) {
    for (const claim of snapshot.insuranceClaims) {
      const admission = snapshot.admissions.find(a => claim.invoiceId === `${a.id} (Pre-Auth)`);
      if (admission) {
        claim.admissionId = admission.id;
        claim.invoiceId = admission.finalInvoiceId || null;
      }
      if (claim.admissionId && !claim.preAuthorizationStatus && claim.status === 'Approved' && !claim.settledAmount) {
        claim.preAuthorizationStatus = 'Approved';
        claim.preAuthorizationReference = claim.insurerRef;
        claim.preAuthorizedAmount = claim.approvedAmount;
        claim.preAuthorizationDate = claim.decisionDate;
        claim.status = 'Pre-authorization';
        claim.approvedAmount = 0;
        claim.outstandingBalance = 0;
        claim.submissionDate = null;
        claim.decisionDate = null;
        claim.insurerRef = null;
      }
      claim.facilityId ||= snapshot.patients.find(p => p.id === claim.patientId)?.facilityId;
    }
    const links = new Map();
    for (const admission of snapshot.admissions) {
      const source = MedoraData.admissions.find(record => record.id === admission.id);
      admission.encounterId ||= source?.encounterId;
      admission.encounterType ||= source?.encounterType;
      if (admission.encounterId) links.set(admission.id, admission);
    }
    for (const record of [...snapshot.capturedCharges, ...snapshot.invoices, ...snapshot.payments, ...(snapshot.advanceApplications || [])]) {
      const admission = links.get(record.encounterId);
      if (admission?.patientId === record.patientId) {
        record.admissionId = admission.id;
        record.encounterId = admission.encounterId;
      }
    }
    return snapshot;
  }

  function createInitialState() {
    const leaveExamples = MedoraData.staffSchedulingDemo.exampleRequests.map(example => ({
      ...example, staffId: MedoraData.staffProfile.staffId, staffName: MedoraData.staffProfile.name,
      department: MedoraData.staffProfile.department, facilityId: MedoraData.staffProfile.facilityId,
      approverId: 'BILL-2026-004', approverName: 'Grace Mensah', portion: 'Full Day'
    }));
  return linkLegacyClaims({
      isAuthenticated: false,
      onlineStatus: 'Online',
      sidebarCollapsed: false,
      activeFacilityId: 'st-jude',
      staffProfile: deepClone(MedoraData.staffProfile),
      patients: deepClone(MedoraData.patients),
      opdEncounters: deepClone(MedoraData.opdEncounters),
      admissions: deepClone(MedoraData.admissions),
      capturedCharges: deepClone(MedoraData.capturedCharges),
      invoices: deepClone(MedoraData.invoices),
      payments: deepClone(MedoraData.payments),
      receipts: deepClone(MedoraData.receipts),
      advanceApplications: [],
      admissionDepositRequests: [],
      refunds: deepClone(MedoraData.refunds),
      discounts: deepClone(MedoraData.discounts),
      insuranceClaims: deepClone(MedoraData.insuranceClaims),
      accountsPayable: deepClone(MedoraData.accountsPayable),
      vendorPayments: deepClone(MedoraData.vendorPayments || []),
      cashState: deepClone(MedoraData.cashState),
      financialApprovals: deepClone(MedoraData.financialApprovals),
      referralAttributions: deepClone(MedoraData.referralAttributions),
      revenueSplitAgreements: deepClone(MedoraData.revenueSplitAgreements),
      loyaltyTransactions: deepClone(MedoraData.loyaltyTransactions),
      billingUsers: deepClone(MedoraData.billingUsers),
      billingConfig: deepClone(MedoraData.billingConfig),
      notifications: deepClone(MedoraData.notifications),
      staffActivity: {},
      leaveRequests: leaveExamples,
      scheduleAbsences: leaveExamples.filter(r => r.status === 'Approved').map(r => ({
        requestId: r.id, staffId: r.staffId, adminStaffId: MedoraData.staffSchedulingDemo.schedules[r.staffId].adminStaffId,
        from: r.from, to: r.to, days: r.totalDays, portion: r.portion, facilityId: r.facilityId
      })),
      auditLogs: deepClone(MedoraData.auditLogs),
      settings: deepClone(MedoraData.settings),
      supportTickets: deepClone(MedoraData.supportTickets),
      facilityServicePricing: deepClone(MedoraData.facilityServicePricing)
    });
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.staffProfile && Array.isArray(parsed.invoices)) {
          if (parsed.billingConfig && !parsed.billingConfig.loyaltyDemoConfig) {
            parsed.billingConfig.loyaltyDemoConfig = deepClone(MedoraData.billingConfig.loyaltyDemoConfig);
          }
          parsed.advanceApplications ||= [];
          parsed.admissionDepositRequests ||= [];
          parsed.staffActivity ||= {};
          if (!parsed.leaveRequests) {
            const example = createInitialState();
            parsed.leaveRequests = example.leaveRequests;
            parsed.scheduleAbsences = example.scheduleAbsences;
          }
          parsed.scheduleAbsences ||= [];
          parsed.cashState.shifts ||= [];
          parsed.billingConfig.bankAccounts ||= deepClone(MedoraData.billingConfig.bankAccounts);
          for (const drawer of MedoraData.cashState.drawers) {
            if (!parsed.cashState.drawers.some(existing => existing.id === drawer.id)) parsed.cashState.drawers.push(deepClone(drawer));
          }
          if (parsed.staffProfile.staffId === MedoraData.staffProfile.staffId) {
            parsed.staffProfile.permissions = deepClone(MedoraData.staffProfile.permissions);
          }
          return linkLegacyClaims(parsed);
        }
      }
    } catch (e) {
      console.warn('Unable to load persisted billing state, using defaults.', e);
    }
    return createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('Unable to save billing state.', e);
    }
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function notify(event) {
    saveState();
    listeners.forEach(fn => {
      try { fn(event, state); } catch (e) { console.error(e); }
    });
  }

  function nowTimeStr() {
    const d = new Date();
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${MedoraData.today} ${String(h).padStart(2, '0')}:${m} ${ampm}`;
  }

  function addAuditLog({ category, action, relatedRecord, description }) {
    const staff = state.staffProfile;
    const id = 'AUD-' + (1000 + state.auditLogs.length + 1);
    state.auditLogs.unshift({
      id,
      user: staff.name,
      role: staff.role || staff.designation,
      category: category || 'Financial Activity',
      action,
      relatedRecord: relatedRecord || '-',
      facility: staff.assignedCenter,
      timestamp: nowTimeStr(),
      description
    });
    saveState();
  }

  function addNotification({ type, title, message, relatedId, route, recipientStaffId }) {
    const id = 'NTF-' + String(state.notifications.length + 1).padStart(2, '0');
    state.notifications.unshift({
      id,
      type,
      title,
      message,
      relatedId: relatedId || '',
      time: 'Just now',
      date: MedoraData.today,
      read: false,
      recipientStaffId,
      route: route || 'dashboard'
    });
    notify('notifications-updated');
  }

  // Facility scoping helper
  function getFacilityRecords(list) {
    const fid = state.activeFacilityId || 'st-jude';
    if (fid === 'ALL_GROUP' && state.staffProfile.permissions.canViewGroupReports) {
      return list;
    }
    return (list || []).filter(item => !item.facilityId || item.facilityId === fid);
  }

  function getPatientById(patientId) {
    return state.patients.find(p => p.id === patientId) || null;
  }

  function receptionCollections(patientId, encounterId) {
    const invoices = getFacilityRecords(state.invoices).filter(i => i.patientId === patientId && i.encounterId === encounterId && activeInvoice(i));
    return getFacilityRecords(state.payments).filter(p => p.patientId === patientId && p.status === 'Paid' &&
      p.collectionSource === 'Reception' && invoices.some(i => i.id === p.invoiceId)).map(payment => ({
      payment, invoice: invoices.find(i => i.id === payment.invoiceId),
      receipt: state.receipts.find(r => r.paymentId === payment.id)
    }));
  }

  function captureServiceOrder(orderId, manualReason) {
    const order = MedoraData.serviceOrders.find(o => o.id === orderId);
    if (!state.staffProfile.permissions.canGenerateInvoice || !scopedWrite(order)) return failure('An authorized facility service order is required.');
    if (manualReason != null && !manualReason.trim()) return failure('Enter the reason for manual capture.');
    const encounter = patientEncounters(order.patientId).find(e => e.id === order.encounterId);
    const service = state.facilityServicePricing[order.facilityId]?.find(s => s.code === order.serviceCode);
    if (!encounter || !service || order.date > MedoraData.today || !Number.isSafeInteger(order.quantity) || order.quantity < 1 ||
      !Number.isFinite(service.price) || service.price < 0) return failure('The order needs a valid encounter, quantity and configured facility price.');
    const duplicate = state.capturedCharges.find(c => c.facilityId === order.facilityId &&
      (c.sourceRef === order.id || order.canonicalServiceRef && c.sourceRef === order.canonicalServiceRef));
    if (duplicate) return { ok: true, duplicate: true, charge: duplicate };
    const charge = {
      id: `CHG-2026-${String(state.capturedCharges.length + 1).padStart(3, '0')}`, patientId: order.patientId,
      encounterId: encounter.id, admissionId: encounter.admissionId, facilityId: order.facilityId, sourcePortal: order.source,
      sourceRef: order.canonicalServiceRef || order.id, sourceEvent: manualReason ? 'Manual charge capture' : 'Service order charge captured',
      serviceCode: service.code, category: service.category, description: service.description, department: service.department,
      serviceDate: order.date, qty: order.quantity, unitPrice: service.price, amount: roundMoney(service.price * order.quantity),
      status: 'Pending', invoiceId: null, capturedBy: state.staffProfile.name
    };
    state.capturedCharges.unshift(charge);
    addAuditLog({ action: charge.sourceEvent, relatedRecord: charge.id, description: `${charge.sourceRef}${manualReason ? ` · ${manualReason.trim()}` : ''}` });
    notify('charges-updated');
    return { ok: true, charge };
  }

  function patientMatches(patient, query) {
    const q = query.trim().toLowerCase();
    const encounters = [...state.opdEncounters, ...state.admissions].filter(e => e.patientId === patient.id);
    const invoices = state.invoices.filter(i => i.patientId === patient.id);
    return [patient.name, patient.id, patient.mrn, patient.phone, patient.mobile,
      patient.localPatientId, patient.universalMedoraId, patient.temporaryPatientId,
      ...encounters.flatMap(e => [e.id, e.encounterId, e.appointmentId]), ...invoices.map(i => i.id)]
      .some(value => String(value || '').toLowerCase().includes(q)) ||
      (/^[+\d\s()-]+$/.test(q) && [patient.phone, patient.mobile].some(phone =>
        String(phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, ''))));
  }

  function patientEncounters(patientId) {
    return getFacilityRecords([...state.opdEncounters.map(e => ({ ...e, type: 'OPD' })),
      ...state.admissions.filter(a => a.encounterId).map(a => ({ ...a, id: a.encounterId, admissionId: a.id,
        type: a.encounterType, date: a.admissionDate, doctor: a.admittingDoctor }))])
      .filter(e => !patientId || e.patientId === patientId);
  }

  function paymentMatches(payment, filters) {
    const encounterId = payment.encounterId || state.invoices.find(i => i.id === payment.invoiceId)?.encounterId;
    const type = patientEncounters(payment.patientId).find(e => e.id === encounterId)?.type || 'Unlinked';
    return ['department', 'collectedBy', 'counterId', 'method', 'status', 'encounterType'].every(key =>
      !filters[key] || filters[key] === (key === 'encounterType' ? type : payment[key]));
  }

  const activeInvoice = invoice => !['Cancelled', 'Draft', 'Credited'].includes(invoice.status) && invoice.invoiceType !== 'Credit Note';
  const scopedWrite = record => record && record.facilityId === state.activeFacilityId;
  const failure = error => ({ ok: false, error });
  const validAmount = value => Number.isFinite(Number(value)) && Number(value) > 0 && roundMoney(value) === Number(value);

  function admissionBedCharges(admission) {
    const invoices = getFacilityRecords(state.invoices).filter(i => i.encounterId === admission.encounterId && activeInvoice(i));
    return (admission.bedOccupancyHistory || []).map(bed => {
      const invoice = invoices.find(i => i.items.some(item => item.bedOccupancyId === bed.id ||
        (!item.bedOccupancyId && i.id === admission.finalInvoiceId && item.description.startsWith('Bed Charge:') &&
          item.description.includes(bed.bed + ' (') && item.qty === bed.days && item.unitPrice === bed.dailyRate)));
      return { ...bed, invoiceId: invoice?.id, amount: roundMoney(bed.days * bed.dailyRate) };
    });
  }

  function isUnbilledCharge(charge, invoices) {
    return !['Cancelled', 'Pending Service', 'Estimate', 'Estimated', 'Ineligible'].includes(charge.status) &&
      charge.isEstimate !== true && charge.billable !== false &&
      !invoices.some(i => i.id === charge.invoiceId || i.items.some(item => item.chargeId === charge.id));
  }

  function selectInvoiceCharges(patientId, encounterId, chargeIds, draftId) {
    const encounter = patientEncounters(patientId).find(e => e.id === encounterId);
    if (!scopedWrite(encounter)) return null;
    const charges = state.capturedCharges.filter(c => chargeIds.includes(c.id));
    if (charges.length !== chargeIds.length || charges.some(c =>
      c.patientId !== patientId || c.encounterId !== encounterId || !scopedWrite(c) ||
      ['Cancelled', 'Pending Service', 'Estimate', 'Estimated', 'Ineligible'].includes(c.status) ||
      c.isEstimate === true || c.billable === false || (c.invoiceId && c.invoiceId !== draftId) ||
      state.invoices.some(i => i.id !== draftId && scopedWrite(i) && (activeInvoice(i) || i.status === 'Draft') &&
        i.items.some(item => item.chargeId === c.id)))) return null;
    return charges;
  }

  function getPatientFinancialSummary(patientId) {
    const charges = getFacilityRecords(state.capturedCharges).filter(c => c.patientId === patientId && c.status !== 'Cancelled');
    const beds = getFacilityRecords(state.admissions).filter(a => a.patientId === patientId).flatMap(admissionBedCharges);
    const bedTotal = beds.reduce((sum, bed) => sum + bed.amount, 0);
    const finalizedInvs = getFacilityRecords(state.invoices).filter(i => i.patientId === patientId && activeInvoice(i));
    const draftInvs = getFacilityRecords(state.invoices).filter(i => i.patientId === patientId && i.status === 'Draft');
    const totalInvoiced = finalizedInvs.reduce((s, i) => s + roundMoney(i.totalAmount), 0);
    const totalPaid = finalizedInvs.reduce((s, i) => s + roundMoney(i.paidAmount), 0);
    const outstandingBalance = roundMoney(finalizedInvs.reduce((s, i) => s + roundMoney(i.outstandingBalance), 0));
    const draftInvoicesAmount = roundMoney(draftInvs.reduce((s, i) => s + roundMoney(i.totalAmount), 0));
    const uninvoicedCharges = charges.filter(c => isUnbilledCharge(c, finalizedInvs))
      .reduce((s, c) => s + roundMoney(c.amount), 0);
    const draftReservedCharges = charges.filter(c => draftInvs.some(i => i.id === c.invoiceId)).reduce((sum, c) => sum + c.amount, 0);
    const pendingServiceCharges = charges.filter(c => c.status === 'Pending Service').reduce((s, c) => s + roundMoney(c.amount), 0);
    const totalCharges = roundMoney(charges.reduce((s, c) => s + roundMoney(c.amount), 0) + bedTotal);
    const refundedAmount = roundMoney(state.refunds.filter(r => r.patientId === patientId && (r.status === 'Completed' || r.status === 'Processed')).reduce((s, r) => s + roundMoney(r.requestedAmount), 0));


  return {
      totalCharges,
      uninvoicedCharges: roundMoney(uninvoicedCharges + beds.filter(bed => !bed.invoiceId).reduce((sum, bed) => sum + bed.amount, 0)),
      draftReservedCharges: roundMoney(draftReservedCharges),
      pendingServiceCharges: roundMoney(pendingServiceCharges),
      draftInvoicesAmount,
      totalInvoiced: roundMoney(totalInvoiced),
      totalPaid: roundMoney(totalPaid),
      outstandingBalance,
      refundedAmount
    };
  }

  // Dynamic Dashboard & Summary Metrics (Never hardcoded)
  function getSummaryMetrics() {
    const invs = getFacilityRecords(state.invoices);
    const pays = getFacilityRecords(state.payments);
    const claims = getFacilityRecords(state.insuranceClaims);
    const refs = state.refunds;
    const aps = state.accountsPayable;
    const approvals = state.financialApprovals;
    const notifs = state.notifications;

    const todayStr = MedoraData.today;
    const activeInvs = invs.filter(activeInvoice);
    const todayRevenue = roundMoney(activeInvs.filter(i => i.date === todayStr).reduce((s, i) => s + i.totalAmount, 0));
    const dailyCollections = roundMoney(pays.filter(p => p.status === 'Paid' && (p.date || '').startsWith(todayStr)).reduce((s, p) => s + p.amount, 0));
    const totalCollections = roundMoney(pays.filter(p => p.status === 'Paid').reduce((s, p) => s + p.amount, 0));
    const pendingPaymentsCount = activeInvs.filter(i => i.outstandingBalance > 0).length;
    const outstandingInvoicesAmount = roundMoney(activeInvs.reduce((s, i) => s + i.outstandingBalance, 0));
    const pendingPaymentTxs = pays.filter(p => p.status === 'Pending');
    const pendingPaymentTransactionsCount = pendingPaymentTxs.length;
    const pendingPaymentTransactionsAmount = roundMoney(pendingPaymentTxs.reduce((s, p) => s + p.amount, 0));
    const pendingClaims = claims.filter(c => c.status === 'Pending');
    const approvedClaims = claims.filter(c => c.status === 'Approved');
    const pendingRefunds = refs.filter(r => r.status === 'Draft' || r.status === 'Pending Approval' || r.status === 'Approval Pending');
    const failedPayments = pays.filter(p => p.status === 'Failed');
    const standaloneApprovedInsAr = claims
      .filter(c => ['Approved', 'Partially Approved'].includes(c.status) && c.outstandingBalance > 0 && !c.admissionId && !activeInvs.some(i => i.id === c.invoiceId))
      .reduce((s, c) => s + c.outstandingBalance, 0);
    const arTotal = roundMoney(outstandingInvoicesAmount + standaloneApprovedInsAr);
    const apTotal = roundMoney(aps.reduce((s, a) => s + a.outstandingAmount, 0));
    const pendingApprovalsCount = approvals.filter(a => a.status === 'Pending').length;
    const pendingRevenueSplitCount = (state.revenueSplitAgreements || []).filter(s => (s.status || '').toLowerCase().includes('pending')).length;
    const unreadNotifications = notifs.filter(n => !n.read && (!n.recipientStaffId || n.recipientStaffId === state.staffProfile.staffId)).length;


  return {
      todayRevenue,
      dailyCollections,
      totalCollections,
      pendingPaymentsCount,
      outstandingInvoicesAmount,
      pendingPaymentTransactionsCount,
      pendingPaymentTransactionsAmount,
      pendingClaimsCount: pendingClaims.length,
      pendingClaimsAmount: roundMoney(pendingClaims.reduce((s, c) => s + c.claimedAmount, 0)),
      approvedClaimsCount: approvedClaims.length,
      approvedClaimsAmount: roundMoney(approvedClaims.reduce((s, c) => s + c.approvedAmount, 0)),
      pendingRefundsCount: pendingRefunds.length,
      pendingRefundsAmount: roundMoney(pendingRefunds.reduce((s, r) => s + r.requestedAmount, 0)),
      failedPaymentsCount: failedPayments.length,
      failedPaymentsAmount: roundMoney(failedPayments.reduce((s, p) => s + p.amount, 0)),
      arTotal,
      apTotal,
      pendingApprovalsCount,
      pendingRevenueSplitCount,
      unreadNotifications
    };
  }

  // Generate Invoice (prevents duplicate invoicing for the same charges)
  function generateInvoice({ patientId, encounterId, invoiceType, chargeIds, customItems = [], notes = '', status = 'Unpaid', discountAmount = 0, loyaltyPoints = 0 }) {
    if (invoiceType === 'Final Discharge Invoice') return failure('Use Final Discharge Billing to issue this invoice.');
    return createInvoice({ patientId, encounterId, invoiceType, chargeIds, customItems, notes, status, discountAmount, loyaltyPoints });
  }

  function createInvoice({ patientId, encounterId, invoiceType, chargeIds, customItems = [], notes = '', status = 'Unpaid', discountAmount = 0, loyaltyPoints = 0 }) {
    const patient = getPatientById(patientId);
    if (!state.staffProfile.permissions.canGenerateInvoice || !scopedWrite(patient)) return failure('Invoice creation is unavailable for this patient or role.');
    const selectedCharges = selectInvoiceCharges(patientId, encounterId, chargeIds);
    if (!selectedCharges) return failure('Select eligible, uninvoiced charges from this patient’s encounter.');

    const items = selectedCharges.map(c => ({
      chargeId: c.id,
      description: c.description,
      qty: c.qty,
      unitPrice: roundMoney(c.unitPrice),
      total: roundMoney(c.amount)
    })).concat(customItems.map(ci => ({
      chargeId: null,
      ...(ci.bedOccupancyId ? { bedOccupancyId: ci.bedOccupancyId } : {}),
      description: ci.description,
      qty: ci.qty || 1,
      unitPrice: roundMoney(ci.unitPrice),
      total: roundMoney((ci.qty || 1) * ci.unitPrice)
    })));

    if (items.length === 0 && !(invoiceType === 'Final Discharge Invoice' &&
      state.invoices.some(i => i.patientId === patientId && i.encounterId === encounterId && activeInvoice(i)))) {

  return { ok: false, error: 'Select at least one billable service item.' };
    }

    const subtotal = roundMoney(items.reduce((s, it) => s + it.total, 0));
    const baseDiscount = roundMoney(Math.min(subtotal, Math.max(0, discountAmount || 0)));
    const loyalty = Number(loyaltyPoints) ? previewLoyalty(patientId, loyaltyPoints, subtotal - baseDiscount) : null;
    if (loyalty && (status === 'Draft' || !loyalty.ok)) return failure(status === 'Draft' ? 'Issue the invoice to redeem points.' : loyalty.error);
    const disc = roundMoney(baseDiscount + (loyalty?.benefit || 0));
    const taxRate = state.billingConfig.taxEnabled ? (state.billingConfig.taxRatePercent || 0) : 0;
    const taxAmount = roundMoney(((subtotal - disc) * taxRate) / 100);
    const totalAmount = roundMoney(subtotal - disc + taxAmount);

    const invId = `${state.billingConfig.invoicePrefix}${state.billingConfig.nextInvoiceSeq++}`;
    const newInvoice = {
      id: invId,
      patientId: patient.id,
      patientName: patient.name,
      encounterId: encounterId || '-',
      admissionId: patientEncounters(patient.id).find(e => e.id === encounterId)?.admissionId,
      facilityId: patient.facilityId || 'st-jude',
      department: selectedCharges[0] ? selectedCharges[0].department : 'Billing',
      invoiceType: invoiceType || 'OPD Invoice',
      date: MedoraData.today,
      dueDate: MedoraData.next7Days,
      items,
      subtotal,
      discountAmount: disc,
      ...(loyalty ? { loyaltyRedemption: { points: loyalty.points, benefit: loyalty.benefit } } : {}),
      taxAmount,
      totalAmount,
      paidAmount: 0.00,
      outstandingBalance: totalAmount,
      status: invoiceType === 'Final Discharge Invoice' && !totalAmount ? 'Paid' : status || 'Unpaid',
      createdBy: `${state.staffProfile.name} (Billing)`,
      notes
    };

    state.invoices.unshift(newInvoice);
    if (loyalty) postLoyaltyRedemption(patient, newInvoice, loyalty);
    selectedCharges.forEach(c => {
      c.status = newInvoice.status === 'Draft' ? 'Reserved (Draft)' : 'Invoiced';
      c.invoiceId = invId;
    });

    addAuditLog({
      category: 'Invoice Creation',
      action: `${invoiceType || 'Invoice'} Generated`,
      relatedRecord: invId,
      description: `Generated ${invId} (${newInvoice.status}) for ${patient.name} (${formatMoney(totalAmount)}).`
    });
    notify('invoices-updated');

  return { ok: true, invoice: newInvoice };
  }

  function updateDraftInvoice(invId, { encounterId, invoiceType, chargeIds, notes = '', status = 'Draft', discountAmount = 0 }) {
    const inv = state.invoices.find(i => i.id === invId);
    if (!state.staffProfile.permissions.canEditDraftInvoice || !scopedWrite(inv) || inv.status !== 'Draft') return failure('An authorized draft invoice is required.');
    if (invoiceType === 'Final Discharge Invoice') return failure('Use Final Discharge Billing to issue this invoice.');
    const selectedCharges = selectInvoiceCharges(inv.patientId, encounterId || inv.encounterId, chargeIds, invId);
    const retainedItems = !chargeIds.length && (encounterId || inv.encounterId) === inv.encounterId &&
      (invoiceType || inv.invoiceType) === inv.invoiceType && inv.items.every(item => !item.chargeId) ? inv.items : [];
    if (!selectedCharges || (!selectedCharges.length && !retainedItems.length)) return failure('Select eligible charges from this patient’s encounter.');

    // Release previously reserved charges for this draft
    state.capturedCharges.forEach(c => {
      if (c.invoiceId === invId) {
        c.invoiceId = null;
        c.status = 'Pending';
      }
    });

    const items = retainedItems.length ? retainedItems : selectedCharges.map(c => ({ chargeId: c.id, description: c.description, qty: c.qty, unitPrice: roundMoney(c.unitPrice), total: roundMoney(c.amount) }));

    const subtotal = roundMoney(items.reduce((s, it) => s + it.total, 0));
    const disc = roundMoney(Math.min(subtotal, Math.max(0, discountAmount || 0)));
    const taxRate = state.billingConfig.taxEnabled ? (state.billingConfig.taxRatePercent || 0) : 0;
    const taxAmount = roundMoney(((subtotal - disc) * taxRate) / 100);
    const totalAmount = roundMoney(subtotal - disc + taxAmount);

    inv.encounterId = encounterId || inv.encounterId;
    inv.invoiceType = invoiceType || inv.invoiceType;
    inv.items = items;
    inv.subtotal = subtotal;
    inv.discountAmount = disc;
    inv.taxAmount = taxAmount;
    inv.totalAmount = totalAmount;
    inv.outstandingBalance = roundMoney(Math.max(0, totalAmount - inv.paidAmount));
    inv.status = status === 'Unpaid' ? 'Unpaid' : 'Draft';
    inv.notes = notes;

    selectedCharges.forEach(c => {
      c.status = inv.status === 'Draft' ? 'Reserved (Draft)' : 'Invoiced';
      c.invoiceId = invId;
    });

    addAuditLog({
      category: 'Invoice Modification',
      action: inv.status === 'Unpaid' ? 'Draft Invoice Finalized' : 'Draft Invoice Edited',
      relatedRecord: invId,
      description: `Updated ${invId} (${inv.status}) — Total ${formatMoney(totalAmount)}.`
    });
    notify('invoices-updated');

  return { ok: true, invoice: inv };
  }

  function requestInvoiceCancellation(invId, reason) {
    const inv = state.invoices.find(i => i.id === invId);
    if (!scopedWrite(inv) || !state.staffProfile.permissions.canGenerateInvoice || inv.status === 'Cancelled' || inv.paidAmount > 0) {
      return failure('Only eligible unpaid or draft invoices can be submitted for cancellation.');
    }
    if (!reason?.trim()) return failure('Enter a cancellation reason.');
    if (state.financialApprovals.some(a => a.sourceId === invId && a.requestType === 'Invoice Cancellation' && a.status === 'Pending')) return failure('A cancellation request already exists.');
    const approval = {
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`, requestType: 'Invoice Cancellation',
      sourceId: inv.id, patientId: inv.patientId, patientName: inv.patientName, amount: inv.totalAmount,
      facilityId: inv.facilityId, department: inv.department, reason: reason.trim(), status: 'Pending',
      requestedById: state.staffProfile.staffId, requestedBy: state.staffProfile.name,
      requesterRole: state.staffProfile.role, requestDate: nowTimeStr()
    };
    state.financialApprovals.unshift(approval);
    addAuditLog({ action: 'Invoice Cancellation Requested', relatedRecord: invId, description: approval.reason });
    notify('approvals-updated');
    return { ok: true };
  }

  function cancelInvoice(invId, reason) {
    const inv = state.invoices.find(i => i.id === invId);
    if (!scopedWrite(inv) || !state.staffProfile.permissions.canCancelInvoice) return failure('Invoice cancellation requires an authorized reviewer.');
    if (inv.status === 'Cancelled') return { ok: false, error: 'Invoice is already cancelled.' };
    if (inv.paidAmount > 0) {

  return { ok: false, error: 'Paid or partially paid invoices cannot be directly cancelled. Use Refund or Credit Note workflow.' };
    }
    if (!reason || !reason.trim()) return { ok: false, error: 'Cancellation reason is required.' };

    inv.status = 'Cancelled';
    inv.cancelledAt = nowTimeStr();
    const admission = state.admissions.find(a => a.finalInvoiceId === invId);
    if (admission) {
      admission.finalInvoiceId = null;
      for (const claim of state.insuranceClaims.filter(c => c.admissionId === admission.id && c.invoiceId === inv.id)) claim.invoiceId = null;
    }
    inv.outstandingBalance = 0;
    inv.notes = `${inv.notes ? inv.notes + ' | ' : ''}Cancelled: ${reason.trim()}`;

    // Release uninvoiced/draft-reserved charges
    state.capturedCharges.forEach(c => {
      if (c.invoiceId === invId) {
        c.invoiceId = null;
        c.status = 'Pending';
      }
    });

    addAuditLog({
      category: 'Invoice Modification',
      action: 'Invoice Cancelled',
      relatedRecord: inv.id,
      description: `Cancelled ${inv.id}. Reason: ${reason.trim()}`
    });
    notify('invoices-updated');

  return { ok: true, invoice: inv };
  }

  function issueCreditDebitNote({ noteType, refInvoiceId, amount, reason }) {
    const refInv = state.invoices.find(i => i.id === refInvoiceId && activeInvoice(i));
    if (!scopedWrite(refInv) || !state.staffProfile.permissions.canApproveFinancials) return failure('An authorized manager and finalized reference invoice are required.');
    if (!['Credit Note', 'Debit Note'].includes(noteType)) return failure('Select a credit or debit note.');
    const amt = roundMoney(amount);
    if (!amt || amt <= 0) return { ok: false, error: 'Adjustment amount must be positive.' };
    if (!reason || !reason.trim()) return { ok: false, error: 'Reason is required.' };
    if (noteType === 'Credit Note' && amt > getPatientPayable(refInv)) {

  return failure(`Credit cannot exceed the open patient balance (${formatMoney(getPatientPayable(refInv))}).`);
    }

    const res = generateInvoice({
      patientId: refInv.patientId,
      encounterId: refInv.encounterId,
      invoiceType: noteType,
      chargeIds: [],
      customItems: [{ description: `${noteType} (${refInv.id}): ${reason.trim()}`, qty: 1, unitPrice: amt }],
      notes: `Linked to ${refInv.id} | ${reason.trim()}`, status: noteType === 'Credit Note' ? 'Credited' : 'Unpaid'
    });

    if (res.ok) {
      res.invoice.referenceInvoiceId = refInv.id;
      if (noteType === 'Credit Note') {
        res.invoice.outstandingBalance = 0;
        refInv.creditAmount = roundMoney((refInv.creditAmount || 0) + amt);
        refInv.outstandingBalance = roundMoney(Math.max(0, refInv.outstandingBalance - amt));
        if (refInv.outstandingBalance === 0) refInv.status = 'Paid';
      }
      addAuditLog({
        category: 'Invoice Modification',
        action: `${noteType} Issued`,
        relatedRecord: res.invoice.id,
        description: `Issued ${noteType} ${res.invoice.id} (${formatMoney(amt)}) against ${refInv.id}. Reason: ${reason.trim()}`
      });
      notify('invoices-updated');
    }
    return res;
  }

  // Generate Consolidated Final Discharge Invoice for IPD Admission
  function previewDischargeInvoice(admissionId) {
    const adm = state.admissions.find(a => a.id === admissionId);
    if (!scopedWrite(adm) || !state.staffProfile.permissions.canGenerateInvoice) return failure('Discharge billing is unavailable for this facility or role.');
    if (!adm.dischargeApproval || !adm.dischargeApproval.approved) {

  return { ok: false, error: 'Doctor discharge approval is required before generating the final discharge invoice.' };
    }
    if (adm.finalInvoiceId) {

  return { ok: false, error: `Final discharge invoice ${adm.finalInvoiceId} already exists for ${adm.id}.` };
    }

    const encounterInvoices = state.invoices.filter(i => i.encounterId === adm.encounterId && i.patientId === adm.patientId);
    const charges = state.capturedCharges.filter(c => c.encounterId === adm.encounterId && c.patientId === adm.patientId);
    if (charges.some(c => ['Pending Service', 'Reserved (Draft)'].includes(c.status)) || encounterInvoices.some(i => i.status === 'Draft')) {
      return failure('Resolve pending services and draft invoices before final billing.');
    }
    const issued = encounterInvoices.filter(activeInvoice);
    const uninvoicedCharges = charges.filter(c => isUnbilledCharge(c, issued));
    if (!selectInvoiceCharges(adm.patientId, adm.encounterId, uninvoicedCharges.map(c => c.id))) return failure('An eligible service has an inconsistent invoice reference.');
    const occupancy = admissionBedCharges(adm);
    if (new Set(occupancy.map(b => b.id)).size !== occupancy.length ||
      occupancy.some(b => !b.id || !Number.isFinite(b.amount) || b.amount < 0 || b.days <= 0)) {
      return failure('Resolve invalid or duplicate bed occupancy records before final billing.');
    }
    const bedItems = occupancy.filter(b => !b.invoiceId).map(b => ({
      bedOccupancyId: b.id,
      description: `Bed Charge: ${b.ward} / ${b.bed} (${b.days} day${b.days > 1 ? 's' : ''} @ ${formatMoney(b.dailyRate)}/day)`,
      qty: b.days,
      unitPrice: b.dailyRate
    }));
    if (!uninvoicedCharges.length && !bedItems.length && !issued.length) return failure('This admission has no eligible charges or issued invoices to reconcile.');
    const subtotal = roundMoney(uninvoicedCharges.reduce((sum, c) => sum + c.amount, 0) + bedItems.reduce((sum, b) => sum + b.qty * b.unitPrice, 0));
    const tax = roundMoney(subtotal * (state.billingConfig.taxEnabled ? state.billingConfig.taxRatePercent || 0 : 0) / 100);
    const signature = JSON.stringify([charges.map(c => [c.id, c.status, c.amount, c.qty, c.unitPrice, c.invoiceId, c.isEstimate, c.billable]),
      occupancy.map(b => [b.id, b.days, b.dailyRate, b.invoiceId]), issued.map(i => [i.id, i.totalAmount]), tax]);
    return { ok: true, adm, uninvoicedCharges, bedItems, subtotal, tax, total: roundMoney(subtotal + tax), signature };
  }

  function reviewDischargeCharges(admissionId, signature) {
    const preview = previewDischargeInvoice(admissionId);
    if (!preview.ok) return preview;
    if (preview.signature !== signature) return failure('Charges changed. Review the current itemized bill again.');
    preview.adm.billingReview = { signature, by: state.staffProfile.name, date: nowTimeStr() };
    addAuditLog({ action: 'Discharge Charges Reviewed', relatedRecord: admissionId, description: 'Reviewed services, posted invoices and occupancy before final billing.' });
    notify('admissions-updated');
    return { ok: true };
  }

  function generateFinalDischargeInvoice(admissionId, signature) {
    const preview = previewDischargeInvoice(admissionId);
    if (!preview.ok) return preview;
    const { adm, uninvoicedCharges, bedItems } = preview;
    if (signature !== preview.signature || adm.billingReview?.signature !== preview.signature) return failure('Review and preview the current charges before issuing the final invoice.');

    const res = createInvoice({
      patientId: adm.patientId,
      encounterId: adm.encounterId,
      invoiceType: 'Final Discharge Invoice',
      chargeIds: uninvoicedCharges.map(c => c.id),
      customItems: bedItems,
      notes: `Consolidated Final Discharge Bill approved by ${adm.dischargeApproval.approvedBy} on ${adm.dischargeApproval.approvalDate}.`
    });

    if (res.ok) {
      adm.finalInvoiceId = res.invoice.id;
      for (const claim of state.insuranceClaims.filter(c => c.admissionId === adm.id && !c.invoiceId)) claim.invoiceId = res.invoice.id;
      notify('admissions-updated');
    }
    return res;
  }

  // Record Payment (supports full, partial, advance, split; prevents negative/overpayment)
  function requestAdmissionDeposit(admissionId, amount, notes) {
    const admission = state.admissions.find(a => a.id === admissionId);
    if (!scopedWrite(admission) || !state.staffProfile.permissions.canGenerateInvoice || !validAmount(amount) ||
      admission.finalInvoiceId || /discharged|completed/i.test(admission.admissionStatus)) return failure('An active admission, authorized billing role and positive deposit amount are required.');
    if (state.admissionDepositRequests.some(r => r.admissionId === admissionId && r.status === 'Requested')) return failure('This admission already has an open deposit request.');
    const request = { id: `DEP-REQUEST-${state.admissionDepositRequests.length + 1}`, admissionId, patientId: admission.patientId,
      encounterId: admission.encounterId, facilityId: admission.facilityId, amount: Number(amount), notes: notes?.trim(), status: 'Requested',
      requestedBy: state.staffProfile.name, date: nowTimeStr() };
    state.admissionDepositRequests.unshift(request);
    addAuditLog({ action: 'Admission Deposit Requested', relatedRecord: request.id, description: admissionId });
    notify('admissions-updated');
    return { ok: true, request };
  }

  function recordPayment({ invoiceId, patientId, encounterId, amount, method, transactionRef, notes, confirmed = false,
    splitDetails = null, claimId, paymentDetails = {}, purpose, depositRequestId }, pendingPayment = null) {
    const inv = state.invoices.find(i => i.id === invoiceId);
    const claim = claimId && state.insuranceClaims.find(c => c.id === claimId);
    const patient = getPatientById(inv?.patientId || claim?.patientId || patientId);
    const encounter = patientEncounters(patient?.id).find(e => e.id === (inv?.encounterId || encounterId) && e.patientId === patient?.id);
    if (!state.staffProfile.permissions.canRecordPayment || !scopedWrite(patient)) return failure('Payment collection is unavailable for this patient or role.');
    const counter = getAssignedCounter();
    if (!claimId && !counter) return failure('An assigned collecting counter is required.');
    const shift = counter && getOpenShift(counter.drawerId);
    if (!claimId && !shift) return failure('Open your assigned cashier shift before collecting a payment.');
    if (!claimId && state.cashState.reconciliations.some(r => r.drawerId === counter.drawerId && r.date === MedoraData.today && r.status !== 'Returned for Correction')) return failure('Collection is closed during drawer closing review.');
    if (invoiceId && (!scopedWrite(inv) || !activeInvoice(inv))) return failure('Select an active finalized invoice.');
    if (!invoiceId && !claimId && !scopedWrite(encounter)) return failure('Select an encounter belonging to the patient.');
    if (!validAmount(amount)) return failure('Enter a positive amount with at most two decimal places.');
    const payAmt = Number(amount);
    const deposit = depositRequestId && state.admissionDepositRequests.find(r => r.id === depositRequestId);
    if (depositRequestId && (!scopedWrite(deposit) || deposit.status !== 'Requested' || invoiceId || claimId ||
      deposit.patientId !== patient.id || deposit.encounterId !== encounter?.id || payAmt !== deposit.amount)) {
      return failure('The amount and encounter must match the open admission deposit request.');
    }
    if (claimId && (!scopedWrite(claim) || !['Approved', 'Partially Approved'].includes(claim.status) ||
      claim.patientId !== patient.id || (claim.invoiceId || '') !== (invoiceId || '') ||
      payAmt > roundMoney(claim.approvedAmount - (claim.settledAmount || 0)) ||
      !['Insurance Payment', 'Bank Transfer'].includes(method) || splitDetails)) return failure('Select a confirmed insurer remittance within the approved claim balance.');
    const payable = inv ? (claim ? inv.outstandingBalance : getPatientPayable(inv)) : null;
    if (inv && payAmt > payable) return failure(`Payment exceeds the patient payable amount (${formatMoney(payable)}).`);
    if (inv && !claim && state.payments.some(p => p !== pendingPayment && p.invoiceId === inv.id && p.status === 'Pending')) return failure('Resolve the existing pending payment before collecting again.');
    const parts = splitDetails || [{ method, amount: payAmt, transactionRef }];
    if (splitDetails && (method !== 'Split Payment' || parts.length < 2 ||
      roundMoney(parts.reduce((sum, part) => sum + Number(part.amount), 0)) !== payAmt)) {
      return failure('Split payments must add up to the payment total.');
    }
    const enabled = paymentMethods();
    if (claim && state.billingConfig.paymentMethodConfig.some(config => config.method === 'Insurance Payment' && config.enabled)) enabled.push('Insurance Payment');
    if (parts.some(part => !enabled.includes(part.method) || !validAmount(part.amount))) return failure('Each payment portion requires an enabled method and positive amount.');
    if (parts.some(part => part.method !== 'Cash' && (!confirmed || !part.transactionRef?.trim()))) return failure('Confirm the digital payment and enter its verified reference.');
    const cashPortion = roundMoney(parts.filter(part => part.method === 'Cash').reduce((sum, part) => sum + Number(part.amount), 0));
    if (paymentDetails.cashReceived != null && (!validAmount(paymentDetails.cashReceived) || Number(paymentDetails.cashReceived) < cashPortion)) {
      return failure('Cash received must cover the cash portion.');
    }
    if (paymentDetails.bankAccountId && !state.billingConfig.bankAccounts.some(a =>
      a.id === paymentDetails.bankAccountId && a.facilityId === state.activeFacilityId && a.active)) return failure('Select an active facility bank account.');
    const references = parts.map(part => part.transactionRef?.trim().toLowerCase()).filter(Boolean);
    const usedReferences = getFacilityRecords(state.payments).filter(p => p !== pendingPayment)
      .flatMap(p => [p.transactionRef, ...(p.splitDetails || []).map(part => part.transactionRef)]).filter(Boolean).map(ref => ref.toLowerCase());
    if (new Set(references).size !== references.length || references.some(ref => usedReferences.includes(ref))) return failure('This transaction reference is already recorded.');

    const payId = pendingPayment?.id || `PAY-2026-${300 + state.payments.length + 1}`;
    const rcpId = `${state.billingConfig.receiptPrefix}${state.billingConfig.nextReceiptSeq++}`;
    const timeStr = nowTimeStr();

    const newPayment = {
      id: payId,
      invoiceId: inv?.id || null,
      encounterId: inv?.encounterId || encounter?.id || null,
      admissionId: encounter?.admissionId,
      claimId: claim?.id,
      isAdvance: !inv && !claim,
      depositRequestId: deposit?.id,
      purpose: !inv && !claim ? purpose?.trim() : undefined,
      patientId: patient.id,
      patientName: patient.name,
      facilityId: patient.facilityId,
      department: inv?.department || encounter?.department || claim?.department,
      method: splitDetails ? 'Split Payment' : method,
      splitDetails,
      paymentDetails: {
        cashReceived: paymentDetails.cashReceived == null ? undefined : Number(paymentDetails.cashReceived),
        change: paymentDetails.cashReceived == null ? undefined : roundMoney(Number(paymentDetails.cashReceived) - cashPortion),
        terminal: paymentDetails.terminal?.trim(), provider: paymentDetails.provider?.trim(),
        bankAccountId: paymentDetails.bankAccountId, remittanceReference: paymentDetails.remittanceReference, confirmed
      },
      amount: payAmt,
      date: claim && paymentDetails.settlementDate ? paymentDetails.settlementDate : timeStr,
      recordedAt: timeStr,
      transactionRef: transactionRef?.trim() || payId,
      collectedBy: state.staffProfile.name,
      cashierId: state.staffProfile.staffId,
      counterId: counter?.id,
      drawerId: counter?.drawerId,
      shiftId: shift?.id,
      collectionSource: claim ? 'Insurance' : counter.department,
      status: 'Paid',
      receiptId: rcpId,
      notes: notes || ''
    };

    const newReceipt = {
      id: rcpId,
      paymentId: payId,
      invoiceId: inv?.id || null,
      isAdvance: !inv && !claim,
      patientId: patient.id,
      patientName: patient.name,
      facilityId: patient.facilityId,
      amount: payAmt,
      remainingBalance: inv ? roundMoney(inv.outstandingBalance - payAmt) : null,
      method: newPayment.method,
      transactionRef: newPayment.transactionRef,
      date: timeStr,
      issuedBy: state.staffProfile.name,
      reprintCount: 0
    };

    if (deposit) Object.assign(deposit, { status: 'Collected', paymentId: newPayment.id, receiptId: newPayment.receiptId });
    if (pendingPayment) {
      Object.assign(pendingPayment, newPayment, { initiatedAt: pendingPayment.date, confirmedBy: state.staffProfile.name });
    } else {
      state.payments.unshift(newPayment);
    }
    state.receipts.unshift(newReceipt);

    if (inv) allocateToInvoice(inv, payAmt);
    if (claim) {
      claim.settledAmount = roundMoney((claim.settledAmount || 0) + payAmt);
      claim.outstandingBalance = roundMoney(claim.approvedAmount - claim.settledAmount);
      if (!claim.outstandingBalance) claim.status = 'Settled';
    }

    // Loyalty points accumulation (demonstration)
    const pt = patient;
    if (inv && !pt.isEmergencyTemp && state.billingConfig.loyaltyDemoConfig.enabled) {
      const pts = Math.floor(payAmt / 10);
      if (pts > 0) {
        pt.loyaltyPoints = (pt.loyaltyPoints || 0) + pts;
        state.loyaltyTransactions.unshift({
          id: 'LYL-' + String(state.loyaltyTransactions.length + 1).padStart(2, '0'),
          patientId: pt.id,
          patientName: pt.name,
          type: 'Earned',
          points: pts,
          ref: payId,
          date: MedoraData.today,
          note: `Points earned on payment ${payId}`
        });
      }
    }

    addAuditLog({
      category: 'Payment Collection',
      action: inv ? 'Payment & Receipt Recorded' : 'Patient Advance Recorded',
      relatedRecord: payId,
      description: `Recorded ${formatMoney(payAmt)} via ${newPayment.method} for ${inv?.id || claim?.id || encounter.id}. Receipt ${rcpId} issued.`
    });

    addNotification({
      type: 'Payment Received',
      title: 'Payment Recorded',
      message: `${formatMoney(payAmt)} received for ${patient.name}.`,
      relatedId: payId,
      route: `payments-receipts?tab=history&paymentId=${encodeURIComponent(payId)}`
    });

    notify('payments-updated');

  return { ok: true, payment: newPayment, receipt: newReceipt };
  }

  function resolvePendingPayment(paymentId, confirmed, reason) {
    const payment = state.payments.find(p => p.id === paymentId && p.status === 'Pending');
    if (!scopedWrite(payment) || !state.staffProfile.permissions.canRecordPayment) return failure('An authorized pending transaction is required.');
    if (!reason?.trim()) return failure('Enter the verification or failure reason.');
    if (confirmed) return recordPayment({ ...payment, confirmed: true, notes: reason.trim() }, payment);
    payment.status = 'Failed';
    payment.failedAt = nowTimeStr();
    payment.notes = reason.trim();
    addAuditLog({ action: 'Payment Verification Failed', relatedRecord: payment.id, description: payment.notes });
    addNotification({ type: 'Failed Payment', title: 'Payment Verification Failed', message: payment.id,
      relatedId: payment.id, route: `payments-receipts?tab=failed&paymentId=${encodeURIComponent(payment.id)}` });
    return { ok: true };
  }

  function requestPaymentVoid(id, reason) {
    const payment = state.payments.find(p => p.id === id && p.status === 'Paid');
    if (!state.staffProfile.permissions.canRecordPayment || !scopedWrite(payment) || !reason?.trim() || payment.claimId ||
      state.refunds.some(r => r.paymentId === id && !['Rejected', 'Failed'].includes(r.status)) ||
      state.advanceApplications.some(a => a.paymentId === id) ||
      state.financialApprovals.some(a => a.sourceId === id && a.requestType === 'Payment Void' && a.status === 'Pending')) {
      return failure('Select an eligible successful payment and document the reason for reversal.');
    }
    const approval = {
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`, requestType: 'Payment Void',
      sourceId: id, patientId: payment.patientId, patientName: payment.patientName, facilityId: payment.facilityId,
      amount: payment.amount, reason: reason.trim(), requestedBy: state.staffProfile.name, requestedById: state.staffProfile.staffId,
      requesterRole: state.staffProfile.role, requestDate: nowTimeStr(), status: 'Pending'
    };
    state.financialApprovals.unshift(approval);
    addAuditLog({ action: 'Payment Void Requested', relatedRecord: id, description: approval.reason });
    notify('approvals-updated');
    return { ok: true };
  }

  function paymentMethods() {
    const facility = MedoraData.facilities.find(f => f.id === state.activeFacilityId);
    return (state.billingConfig.paymentMethodConfig || []).filter(config =>
      config.enabled && config.method !== 'Insurance Payment' && facility?.enabledPaymentMethods.includes(config.method)
    ).map(config => config.method);
  }

  function getAssignedCounter() {
    return MedoraData.counters.find(counter => counter.facilityId === state.activeFacilityId && counter.staffId === state.staffProfile.staffId);
  }

  function getOpenShift(drawerId, date = MedoraData.today) {
    return state.cashState.shifts.find(s => s.drawerId === drawerId && s.date === date && s.status === 'Open Shift');
  }

  function openCashShift(openingAmount) {
    const counter = getAssignedCounter();
    if (!counter || !state.staffProfile.permissions.canRecordPayment) return failure('An authorized counter assignment is required.');
    if (openingAmount === '' || !Number.isFinite(Number(openingAmount)) || Number(openingAmount) < 0 ||
      roundMoney(openingAmount) !== Number(openingAmount)) return failure('Enter valid physical opening cash.');
    if (state.cashState.shifts.some(s => s.drawerId === counter.drawerId && (s.date === MedoraData.today || s.status !== 'Approved / Closed'))) {
      return failure('A shift already exists for this drawer or requires review.');
    }
    const shift = { id: `SHIFT-${state.cashState.shifts.length + 1}`, cashierId: state.staffProfile.staffId,
      counterId: counter.id, drawerId: counter.drawerId, facilityId: counter.facilityId, openingBalance: Number(openingAmount),
      date: MedoraData.today, openedAt: nowTimeStr(), status: 'Open Shift' };
    state.cashState.shifts.unshift(shift);
    addAuditLog({ action: 'Cash Shift Opened', relatedRecord: shift.id, description: `${counter.name} opened with ${formatMoney(openingAmount)}.` });
    notify('cash-updated');
    return { ok: true };
  }

  function queueCashReview(record, requestType, amount, reason) {
    const approval = {
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`, requestType,
      sourceId: record.id, facilityId: state.activeFacilityId, amount, reason, status: 'Pending',
      patientName: '—', requestedBy: state.staffProfile.name, requestedById: state.staffProfile.staffId,
      requesterRole: state.staffProfile.role, requestDate: nowTimeStr()
    };
    state.financialApprovals.unshift(approval);
    addAuditLog({ action: `${requestType} Submitted`, relatedRecord: record.id, description: reason });
    addNotification({ type: requestType, title: `${requestType} Pending Review`, message: record.id,
      relatedId: approval.id, route: `financial-approvals?approvalId=${encodeURIComponent(approval.id)}` });
  }

  function signInDemo(identity = MedoraData.staffProfile.staffId) {
    const key = identity.trim().toLowerCase();
    const user = state.billingUsers.find(u => u.status === 'Active' &&
      [u.staffId, u.email].some(value => value?.toLowerCase() === key));
    if (!user) return failure('Use an active demonstration staff ID or email.');
    if (state.isAuthenticated && state.staffProfile.staffId !== user.staffId) setAuthenticated(false);
    const has = name => user.permissions.includes(name);
    const profile = user.staffId === state.staffProfile.staffId ? state.staffProfile : MedoraData.staffProfile;
    state.staffProfile = {
      ...profile, name: user.name, role: user.role, designation: user.role, staffId: user.staffId,
      department: user.department, assignedCenter: user.facility, facilityId: 'st-jude', email: user.email || '', phone: user.phone || '',
      permissions: {
        canGenerateInvoice: has('Generate Invoices'), canEditDraftInvoice: has('Finalize Invoices'),
        canCancelInvoice: has('Authorize Invoice Cancellation'), canRecordPayment: has('Record Payments'),
        canProcessRefund: has('Process Approved Refunds'), canApproveFinancials: has('Approve Refunds'),
        canManageUsers: has('Manage Billing Users') && has('Approve Refunds'),
        canEditBillingConfig: has('Manage Billing Configuration') && has('Approve Refunds'),
        canEditServicePricing: false, canViewGroupReports: has('View Financial Reports')
      }
    };
    state.activeFacilityId = 'st-jude';
    setAuthenticated(true);
    return { ok: true };
  }

  function getNotifications() {
    return state.notifications.filter(n => !n.recipientStaffId || n.recipientStaffId === state.staffProfile.staffId);
  }

  function staffEvent(kind) {
    const staffId = state.staffProfile.staffId;
    (state.staffActivity[staffId] ||= []).push({ kind, at: new Date().toISOString() });
  }

  function setAuthenticated(authenticated) {
    if (state.isAuthenticated === !!authenticated) return;
    state.isAuthenticated = !!authenticated;
    if (authenticated) {
      staffEvent('Login');
      state.onlineStatus = 'Online';
      staffEvent('Online');
    } else {
      if (state.onlineStatus === 'Online') staffEvent('Offline');
      state.onlineStatus = 'Offline';
      staffEvent('Logout');
    }
    saveState();
  }

  function setOnlineStatus(status) {
    if (!state.isAuthenticated || !['Online', 'Offline'].includes(status) || status === state.onlineStatus) return;
    state.onlineStatus = status;
    staffEvent(status);
    addAuditLog({ action: `Staff Availability Set to ${status}`, relatedRecord: state.staffProfile.staffId, description: 'Workstation availability updated.' });
    notify('status-updated');
  }

  function getStaffActivity(now = new Date()) {
    const timeZone = MedoraData.staffSchedulingDemo.timeZone;
    const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    const parts = Object.fromEntries(formatter.formatToParts(now).map(p => [p.type, p.value]));
    // Accra is UTC year-round. Both the daily boundary and displayed events use the same facility zone.
    const midnight = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
    const events = state.staffActivity[state.staffProfile.staffId] || [];
    const latest = kind => events.findLast(e => e.kind === kind)?.at;
    let opened = null;
    let duration = 0;
    for (const event of events) {
      if (event.kind === 'Online') opened = Date.parse(event.at);
      if ((event.kind === 'Offline' || event.kind === 'Logout') && opened !== null) {
        duration += Math.max(0, Math.min(Date.parse(event.at), Number(now)) - Math.max(midnight, opened));
        opened = null;
      }
    }
    if (opened !== null) duration += Math.max(0, Number(now) - Math.max(midnight, opened));
    return { timeZone, events, status: state.onlineStatus,
      firstLogin: events.find(e => e.kind === 'Login' && Date.parse(e.at) >= midnight)?.at,
      onlineSince: opened === null ? null : latest('Online'), lastOffline: latest('Offline'),
      lastLogin: latest('Login'), lastLogout: latest('Logout'), duration };
  }

  function getLeaveConfiguration(staffId = state.staffProfile.staffId) {
    const config = MedoraData.staffSchedulingDemo;
    const schedule = config.schedules[staffId];
    const approver = state.billingUsers.find(u => u.staffId === schedule?.approverId && u.status === 'Active');
    return { ...config, schedule, approver };
  }

  function getLeaveBalance(staffId = state.staffProfile.staffId) {
    const entitlement = getLeaveConfiguration(staffId).schedule?.annualEntitlement;
    if (!Number.isFinite(entitlement)) return null;
    const approved = state.leaveRequests.filter(r => r.staffId === staffId && r.status === 'Approved')
      .reduce((sum, request) => sum + request.totalDays, 0);
    return Math.max(0, entitlement - approved);
  }

  function leaveDays(from, to, portion, staffId = state.staffProfile.staffId) {
    const config = getLeaveConfiguration(staffId);
    const first = new Date(`${from}T00:00:00Z`);
    const last = new Date(`${to}T00:00:00Z`);
    if (!config.schedule || !['Full Day', 'Half Day'].includes(portion) || !Number.isFinite(+first) ||
      !Number.isFinite(+last) || first.toISOString().slice(0, 10) !== from || last.toISOString().slice(0, 10) !== to ||
      first > last || last - first > 366 * 86400000 || portion === 'Half Day' && (!config.halfDay || from !== to)) return 0;
    let count = 0;
    for (const day = new Date(first); day <= last; day.setUTCDate(day.getUTCDate() + 1)) {
      if (config.schedule.days.includes(day.getUTCDay()) && !config.holidays.includes(day.toISOString().slice(0, 10))) {
        count += portion === 'Half Day' ? 0.5 : 1;
      }
    }
    return count;
  }

  function requestLeave({ type, from, to, portion, reason }) {
    const staff = state.staffProfile;
    const config = getLeaveConfiguration();
    const totalDays = leaveDays(from, to, portion);
    if (!state.isAuthenticated || staff.facilityId !== config.facilityId || !config.approver || config.approver.staffId === staff.staffId ||
      !config.leaveTypes.includes(type) || !totalDays || !reason?.trim()) return failure('Choose a configured leave type, working dates and a reason.');
    const available = getLeaveBalance();
    if (available !== null && totalDays > available) return failure('The request exceeds the configured leave balance.');
    if (state.leaveRequests.some(r => r.staffId === staff.staffId && ['Pending Approval', 'Approved'].includes(r.status) && from <= r.to && to >= r.from)) {
      return failure('The dates overlap an active leave request.');
    }
    const request = { id: `LV-${String(state.leaveRequests.length + 1).padStart(4, '0')}`, staffId: staff.staffId,
      staffName: staff.name, facilityId: staff.facilityId, department: staff.department, type, from, to, portion, totalDays,
      reason: reason.trim(), requestedAt: new Date().toISOString(), approverId: config.approver.staffId, approverName: config.approver.name,
      status: 'Pending Approval' };
    state.leaveRequests.unshift(request);
    addAuditLog({ action: 'Leave Requested', relatedRecord: request.id, description: `${type} · ${totalDays} day(s)` });
    addNotification({ type: 'Leave', title: 'Leave Request Pending', message: `${staff.name} · ${request.id}`,
      recipientStaffId: request.approverId, relatedId: request.id, route: `settings?section=leave&requestId=${request.id}` });
    return { ok: true, request };
  }

  function updateLeave(id, decision, reason) {
    const staff = state.staffProfile;
    const request = state.leaveRequests.find(r => r.id === id && r.status === 'Pending Approval');
    if (!state.isAuthenticated || !request || request.facilityId !== staff.facilityId) return failure('The pending request is unavailable.');
    const owner = request.staffId === staff.staffId;
    const assigned = request.approverId === staff.staffId && getLeaveConfiguration(request.staffId).approver?.staffId === staff.staffId;
    if (decision === 'Cancelled' ? !owner : owner || !assigned || !['Approved', 'Rejected'].includes(decision) || !reason?.trim()) {
      return failure('The assigned independent approver must provide a decision reason. Staff may cancel their own pending request.');
    }
    const available = getLeaveBalance(request.staffId);
    if (decision === 'Approved' && available !== null && request.totalDays > available) return failure('The request exceeds the remaining leave balance.');
    Object.assign(request, { status: decision, decisionReason: reason?.trim(), decidedAt: new Date().toISOString(), decidedBy: staff.name });
    if (decision === 'Approved') state.scheduleAbsences.push({
      requestId: id, staffId: request.staffId, adminStaffId: getLeaveConfiguration(request.staffId).schedule?.adminStaffId,
      from: request.from, to: request.to, days: request.totalDays, portion: request.portion, facilityId: request.facilityId
    });
    addAuditLog({ action: `Leave ${decision}`, relatedRecord: id, description: request.type });
    addNotification({ type: 'Leave', title: `Leave ${decision}`, message: id, recipientStaffId: owner ? request.approverId : request.staffId,
      relatedId: id, route: `settings?section=leave&requestId=${id}` });
    return { ok: true };
  }

  function recordFinancialClearance(admissionId) {
    const admission = state.admissions.find(a => a.id === admissionId);
    if (!scopedWrite(admission) || !state.staffProfile.permissions.canGenerateInvoice) return failure('Financial clearance is unavailable for this facility or role.');
    if (admission.financialClearance) return failure('Financial clearance is already recorded.');
    const finalized = state.invoices.find(i => i.id === admission.finalInvoiceId && activeInvoice(i));
    if (!admission.dischargeApproval?.approved || !finalized) return failure('Clinical approval and a finalized discharge invoice are required.');
    const issued = state.invoices.filter(i => i.encounterId === admission.encounterId && activeInvoice(i));
    if (admissionBedCharges(admission).some(b => !b.invoiceId) ||
      state.capturedCharges.some(c => c.encounterId === admission.encounterId && (c.status === 'Pending Service' || isUnbilledCharge(c, issued))) ||
      state.invoices.some(i => i.encounterId === admission.encounterId && (i.status === 'Draft' || activeInvoice(i) && i.outstandingBalance > 0))) {
      return failure('Review all charges and settle the admission balances before recording clearance.');
    }
    admission.financialClearance = { by: state.staffProfile.name, date: nowTimeStr(), invoiceId: finalized.id, approvalReference: finalized.id };
    addAuditLog({ action: 'Financial Clearance Recorded', relatedRecord: admissionId, description: `Cleared ${finalized.id}.` });
    addNotification({ type: 'Financial Clearance', title: 'Financial Clearance Completed', message: admission.patientName,
      relatedId: admissionId, route: `ipd-discharge?tab=discharge&admissionId=${encodeURIComponent(admissionId)}` });
    return { ok: true };
  }

  function receiveEmergencyAdmission(admissionId) {
    const source = state.admissions.find(a => a.id === admissionId && a.encounterType === 'Emergency');
    const event = MedoraData.emergencyAdmissionDemo;
    if (!scopedWrite(source) || !state.staffProfile.permissions.canGenerateInvoice || source.encounterId !== event.sourceEncounterId) {
      return failure('A matching Reception admission event is required.');
    }
    if (state.admissions.some(a => a.id === event.admissionId || a.encounterId === event.encounterId)) return failure('The IPD admission is already linked.');
    const admission = { id: event.admissionId, encounterId: event.encounterId, encounterType: 'IPD', previousEncounterId: source.encounterId,
      patientId: source.patientId, patientName: source.patientName, facilityId: source.facilityId, admissionDate: nowTimeStr(),
      sourceRef: event.sourceRef, allocationPolicy: event.allocationPolicy, department: source.department, admittingDoctor: source.admittingDoctor,
      ward: 'Placement Pending', room: '—', bed: '—', admissionStatus: 'Admitted', bedOccupancyHistory: [],
      dischargeApproval: { approved: false }, finalInvoiceId: null };
    state.admissions.push(admission);
    source.nextEncounterId = admission.encounterId;
    addAuditLog({ action: 'Demo Emergency Admission Linked', relatedRecord: admission.id, description: `${event.sourceRef} · ${source.encounterId}` });
    notify('admissions-updated');
    return { ok: true, admission };
  }

  function getPatientPayable(inv) {
    const claims = state.insuranceClaims.filter(c => c.invoiceId === inv.id);
    const reserved = claims.reduce((sum, claim) => sum +
      (['Approved', 'Partially Approved'].includes(claim.status) ? (claim.outstandingBalance || 0) : 0) +
      Math.max(0, (claim.unallocatedAmount || 0) - (claim.writeOffAmount || 0)), 0);
    return roundMoney(Math.max(0, inv.outstandingBalance - reserved));
  }

  function saveInsuranceCoverage({ invoiceId, reference, authorization, outcome, eligibleItems, approvedAmount }) {
    const invoice = state.invoices.find(i => i.id === invoiceId && activeInvoice(i) && i.outstandingBalance > 0);
    if (!scopedWrite(invoice) || !state.staffProfile.permissions.canGenerateInvoice) return failure('An authorized finalized invoice is required.');
    const patient = getPatientById(invoice.patientId);
    if (!patient.insuranceProvider || patient.insuranceProvider === 'Self-Pay' || !patient.policyNumber || !reference?.trim()) {
      return failure('The patient needs a registered insurer, policy, and verified coverage reference.');
    }
    if (!['Not Required', 'Requested', 'Approved', 'Partially Approved', 'Rejected'].includes(outcome) ||
      outcome !== 'Not Required' && !authorization?.trim()) return failure('Record the applicable pre-authorization outcome and reference.');
    const items = [...new Set(eligibleItems)];
    const itemLimit = roundMoney(items.reduce((sum, index) => sum + (invoice.items[index]?.total || 0), 0));
    const verified = ['Not Required', 'Approved', 'Partially Approved'].includes(outcome);
    if (verified && (!items.length || !validAmount(approvedAmount) || Number(approvedAmount) > Math.min(itemLimit, invoice.totalAmount))) {
      return failure('Tag eligible invoice lines and enter a verified amount within their value and the invoice total.');
    }
    if (state.insuranceClaims.some(c => c.invoiceId === invoice.id && !['Rejected', 'Pre-authorization'].includes(c.status))) return failure('This invoice already has an active claim.');
    invoice.insuranceCoverage = { reference: reference.trim(), authorization: authorization?.trim(), outcome, items,
      approvedAmount: verified ? Number(approvedAmount) : 0, provider: patient.insuranceProvider, policyRef: patient.policyNumber,
      verifiedBy: state.staffProfile.name, recordedAt: nowTimeStr() };
    addAuditLog({ action: 'Insurance Coverage Recorded', relatedRecord: invoiceId, description: `${outcome} · ${reference}` });
    notify('claims-updated');
    return { ok: true };
  }

  function recordInsuranceClaim({ invoiceId, amount, notes, submit }) {
    const invoice = state.invoices.find(i => i.id === invoiceId && activeInvoice(i) && i.outstandingBalance > 0);
    if (!scopedWrite(invoice) || !state.staffProfile.permissions.canGenerateInvoice) return failure('An authorized finalized invoice is required.');
    const coverage = invoice.insuranceCoverage;
    const patient = getPatientById(invoice.patientId);
    if (!coverage?.approvedAmount || coverage.provider !== patient.insuranceProvider || coverage.policyRef !== patient.policyNumber) {
      return failure('Verify coverage and tag the eligible invoice lines before preparing a claim.');
    }
    if (!validAmount(amount) || Number(amount) > Math.min(coverage.approvedAmount, invoice.outstandingBalance)) return failure('Claimed amount must fit the verified coverage limit and remaining invoice balance.');
    if (state.insuranceClaims.some(c => c.invoiceId === invoice.id && !['Rejected', 'Pre-authorization'].includes(c.status))) return failure('The invoice already has an active claim.');
    const claim = { id: `CLM-2026-${401 + state.insuranceClaims.length}`, invoiceId, encounterId: invoice.encounterId,
      patientId: patient.id, patientName: patient.name, facilityId: invoice.facilityId, provider: coverage.provider, policyRef: coverage.policyRef,
      eligibleItems: [...coverage.items], coverageReference: coverage.reference, preAuthorizationReference: coverage.authorization,
      preAuthorizationStatus: coverage.outcome, claimedAmount: Number(amount), approvedAmount: 0, settledAmount: 0, outstandingBalance: 0,
      status: submit ? 'Pending' : 'Prepared', preparedDate: MedoraData.today, submissionDate: submit ? MedoraData.today : null,
      recordedBy: state.staffProfile.name, notes: notes || '' };
    state.insuranceClaims.unshift(claim);
    addAuditLog({ action: submit ? 'Insurance Claim Submission Recorded' : 'Insurance Claim Prepared', relatedRecord: claim.id, description: invoiceId });
    notify('claims-updated');
    return { ok: true, claim };
  }

  function recordInsurerDecision({ id, outcome, reference, date, amount, reason, remarks, documentReference }) {
    const claim = state.insuranceClaims.find(c => c.id === id && c.status === 'Pending');
    if (!scopedWrite(claim) || !state.staffProfile.permissions.canGenerateInvoice || !reference?.trim() ||
      !date || date > MedoraData.today || date < claim.submissionDate) return failure('Enter a documented decision for an authorized pending claim.');
    const invoice = state.invoices.find(i => i.id === claim.invoiceId && activeInvoice(i));
    if (outcome === 'Approved' || outcome === 'Partially Approved') {
      const full = outcome === 'Approved';
      if (!invoice || !validAmount(amount) || Number(amount) > invoice.outstandingBalance ||
        (full ? Number(amount) !== claim.claimedAmount : Number(amount) >= claim.claimedAmount || !reason?.trim())) {
        return failure('Full approval must match the claim. Partial approval requires a lower positive amount and a reason. Both must fit the invoice balance.');
      }
      claim.status = outcome;
      claim.approvedAmount = Number(amount);
      claim.outstandingBalance = roundMoney(claim.approvedAmount - (claim.settledAmount || 0));
      if (!full) claim.partialApprovalReason = reason.trim();
    } else if (outcome === 'Rejected' && Number(amount || 0) === 0 && reason?.trim()) {
      claim.status = 'Rejected';
      claim.approvedAmount = 0;
      claim.outstandingBalance = 0;
      claim.rejectionReason = reason.trim();
    } else {
      return failure('Choose an insurer decision and enter the reason for rejection.');
    }
    claim.insurerRef = reference.trim();
    claim.decisionDate = date;
    claim.unallocatedAmount = roundMoney(claim.claimedAmount - claim.approvedAmount);
    claim.decisionRemarks = remarks?.trim() || '';
    claim.decisionDocumentReference = documentReference?.trim() || '';
    claim.decisionRecordedBy = state.staffProfile.staffId;
    addAuditLog({ action: `Insurance Claim ${claim.status}`, relatedRecord: id, description: claim.insurerRef });
    notify('claims-updated');
    return { ok: true, claim };
  }

  function submitPreparedClaim(id) {
    const claim = state.insuranceClaims.find(c => c.id === id && c.status === 'Prepared');
    if (!scopedWrite(claim) || !state.staffProfile.permissions.canGenerateInvoice) return failure('An authorized prepared claim is required.');
    claim.status = 'Pending';
    claim.submissionDate = MedoraData.today;
    addAuditLog({ action: 'Insurance Claim Submission Recorded', relatedRecord: id, description: claim.invoiceId });
    notify('claims-updated');
    return { ok: true };
  }

  function recordInsurerSettlement({ claimId, amount, method, date, transactionRef, remittanceReference, bankAccountId, confirmed, notes }) {
    const claim = getFacilityRecords(state.insuranceClaims).find(c => c.id === claimId);
    if (!claim || !/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date > MedoraData.today ||
      date < (claim.decisionDate || claim.submissionDate || '') || !remittanceReference?.trim() ||
      (method === 'Bank Transfer' && !bankAccountId)) {
      return failure('Enter the settlement date, document the remittance and select the authorized bank account for a transfer.');
    }
    return recordPayment({ claimId, invoiceId: claim.invoiceId, amount, method, transactionRef, confirmed, notes,
      paymentDetails: { bankAccountId, settlementDate: date, remittanceReference: remittanceReference.trim() } });
  }

  function requestInsuranceWriteOff(id, amount, reason) {
    const claim = state.insuranceClaims.find(c => c.id === id &&
      (c.status === 'Rejected' || (c.unallocatedAmount > 0 && ['Partially Approved', 'Settled'].includes(c.status))));
    const invoice = state.invoices.find(i => i.id === claim?.invoiceId && activeInvoice(i));
    if (!scopedWrite(claim) || !scopedWrite(invoice) || !state.staffProfile.permissions.canGenerateInvoice ||
      !validAmount(amount) || Number(amount) > Math.min(claim.unallocatedAmount ?? claim.claimedAmount,
        invoice.outstandingBalance - (claim.outstandingBalance || 0)) || !reason?.trim()) {
      return failure('Enter a reason and an amount within the rejected claim and open patient balance.');
    }
    if (state.financialApprovals.some(a => a.sourceId === id && a.requestType === 'Insurance Write-Off' && a.status !== 'Rejected')) {
      return failure('A write-off is already pending or applied for this claim.');
    }
    state.financialApprovals.unshift({
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`, requestType: 'Insurance Write-Off',
      sourceId: id, patientId: claim.patientId, patientName: claim.patientName, facilityId: claim.facilityId,
      amount: Number(amount), reason: reason.trim(), requestedBy: state.staffProfile.name, requestedById: state.staffProfile.staffId,
      requesterRole: state.staffProfile.role, requestDate: nowTimeStr(), status: 'Pending'
    });
    addAuditLog({ action: 'Insurance Write-Off Requested', relatedRecord: id, description: reason.trim() });
    notify('approvals-updated');
    return { ok: true };
  }

  function allocateToInvoice(inv, amount) {
    inv.paidAmount = roundMoney(inv.paidAmount + amount);
    inv.outstandingBalance = roundMoney(inv.outstandingBalance - amount);
    inv.status = inv.outstandingBalance === 0 ? 'Paid' : 'Partially Paid';
  }

  function getAdvanceBalance(payment) {
    if (!payment?.isAdvance || payment.status !== 'Paid') return 0;
    const applied = state.advanceApplications.filter(a => a.paymentId === payment.id).reduce((sum, a) => sum + a.amount, 0);
    const { processedAmount, pendingAmount } = getPaymentRefundSummary(payment.id);
    return roundMoney(Math.max(0, payment.amount - applied - processedAmount - pendingAmount));
  }

  function applyAdvance(paymentId, invoiceId, amount) {
    const payment = state.payments.find(p => p.id === paymentId);
    const invoice = state.invoices.find(i => i.id === invoiceId);
    if (!state.staffProfile.permissions.canRecordPayment || !scopedWrite(payment) || !scopedWrite(invoice) ||
      !activeInvoice(invoice) || payment.patientId !== invoice.patientId) return failure('Select an eligible advance and invoice for the same patient.');
    if (!validAmount(amount) || amount > getAdvanceBalance(payment) || amount > getPatientPayable(invoice)) return failure('Amount must fit both the available advance and patient payable balance.');
    const application = {
      id: `APP-${state.advanceApplications.length + 1}`, paymentId, invoiceId, amount: Number(amount),
      patientId: payment.patientId, encounterId: invoice.encounterId, department: invoice.department,
      facilityId: invoice.facilityId, date: nowTimeStr(), appliedBy: state.staffProfile.name
    };
    state.advanceApplications.unshift(application);
    allocateToInvoice(invoice, application.amount);
    addAuditLog({ action: 'Advance Applied', relatedRecord: application.id, description: `${formatMoney(amount)} applied from ${paymentId} to ${invoiceId}.` });
    notify('payments-updated');
    return { ok: true, application };
  }

  function getPaymentRefundSummary(paymentId) {
    const pay = state.payments.find(p => p.id === paymentId);
    if (!pay) return { originalAmount: 0, processedAmount: 0, pendingAmount: 0, remainingEligible: 0 };
    const linked = state.refunds.filter(r => r.paymentId === paymentId && r.status !== 'Rejected' && r.status !== 'Failed');
    const processedAmount = roundMoney(linked.filter(r => r.status === 'Completed' || r.status === 'Processed').reduce((s, r) => s + r.requestedAmount, 0));
    const pendingAmount = roundMoney(linked.filter(r => ['Draft', 'Pending Approval', 'Approval Pending', 'Approved', 'Processing'].includes(r.status)).reduce((s, r) => s + r.requestedAmount, 0));
    const remainingEligible = roundMoney(Math.max(0, pay.amount - processedAmount - pendingAmount));

  return { originalAmount: pay.amount, processedAmount, pendingAmount, remainingEligible };
  }

  // Request Refund (supports Draft or Pending Approval)
  function createRefundRequest({ paymentId, amount, reason, saveAsDraft = false }) {
    const pay = state.payments.find(p => p.id === paymentId && p.status === 'Paid' && scopedWrite(p));
    if (!pay) return { ok: false, error: 'Eligible paid payment not found.' };
    if (!reason?.trim()) return failure('Enter a refund reason.');
    const sum = getPaymentRefundSummary(paymentId);
    if (pay.isAdvance) sum.remainingEligible = getAdvanceBalance(pay);
    const reqAmt = roundMoney(amount);
    if (!validAmount(amount)) {

  return { ok: false, error: 'Refund amount must be greater than zero.' };
    }
    if (reqAmt > sum.remainingEligible) {

  return { ok: false, error: `Requested amount (${formatMoney(reqAmt)}) exceeds remaining eligible refundable amount (${formatMoney(sum.remainingEligible)}).` };
    }
    const id = `REF-2026-${String(state.refunds.length + 1).padStart(2, '0')}`;
    const status = saveAsDraft ? 'Draft' : 'Pending Approval';
    const refund = {
      id,
      patientId: pay.patientId,
      patientName: pay.patientName,
      invoiceId: pay.invoiceId,
      paymentId: pay.id,
      eligibleAmount: sum.remainingEligible,
      requestedAmount: reqAmt,
      reason,
      requestedBy: state.staffProfile.name,
      requestDate: MedoraData.today,
      status,
      approvedBy: null,
      processedBy: null,
      processedDate: null,
      refundTxRef: null,
      refundMethod: null
    };
    state.refunds.unshift(refund);
    if (!saveAsDraft) {
      state.financialApprovals.unshift({
        id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`,
        requestType: 'Refund Approval',
        sourceId: id,
        patientName: pay.patientName,
        amount: reqAmt,
        requestedBy: state.staffProfile.name,
        requestDate: MedoraData.today,
        reason,
        status: 'Pending',
        reviewer: null,
        decisionDate: null,
        decisionNote: ''
      });
    }
    addAuditLog({ category: 'Refund Processing', action: saveAsDraft ? 'Refund Draft Saved' : 'Refund Requested', relatedRecord: id, description: `${saveAsDraft ? 'Saved draft' : 'Requested'} ${formatMoney(reqAmt)} refund for ${pay.id}.` });
    notify('refunds-updated');

  return { ok: true, refund };
  }

  // Request Discount
  function createDiscountRequest({ invoiceId, discountType, valueType, value, reason }) {
    const inv = state.invoices.find(i => i.id === invoiceId && activeInvoice(i));
    if (!scopedWrite(inv) || !state.staffProfile.permissions.canGenerateInvoice || !reason?.trim() || !discountType?.trim() ||
      !['Percentage', 'Fixed Amount'].includes(valueType)) return failure('Choose a finalized invoice, discount type and documented reason.');
    const val = roundMoney(value);
    if (!val || val <= 0) return { ok: false, error: 'Discount value must be greater than zero.' };
    const calcAmt = valueType === 'Percentage' ? roundMoney((inv.subtotal * val) / 100) : val;
    if (!validAmount(value) || valueType === 'Percentage' && val > 100 || calcAmt > getPatientPayable(inv)) {

  return { ok: false, error: 'Discount cannot exceed invoice outstanding balance.' };
    }
    const id = `DSC-2026-${String(state.discounts.length + 1).padStart(2, '0')}`;
    const disc = {
      id,
      patientId: inv.patientId,
      patientName: inv.patientName,
      invoiceId: inv.id,
      discountType,
      valueType,
      value: val,
      calculatedAmount: calcAmt,
      reason,
      requestedBy: state.staffProfile.name,
      requestDate: MedoraData.today,
      status: 'Pending Approval',
      approvedBy: null
    };
    state.discounts.unshift(disc);
    state.financialApprovals.unshift({
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`,
      requestType: 'Discount Approval',
      sourceId: id,
      patientName: inv.patientName,
      amount: calcAmt,
      requestedBy: state.staffProfile.name,
      requestDate: MedoraData.today,
      reason: `${discountType}: ${reason}`,
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    });
    addAuditLog({ category: 'Discount Approval', action: 'Discount Requested', relatedRecord: id, description: `Requested ${formatMoney(calcAmt)} discount on ${inv.id}.` });
    notify('discounts-updated');

  return { ok: true, discount: disc };
  }

  // Approve or Reject in Financial Approvals (updates original source record)
  function processApproval(approvalId, decision, note = '') {
    if (!['Approved', 'Rejected'].includes(decision)) return failure('Choose an approval decision.');
    const apr = state.financialApprovals.find(a => a.id === approvalId);
    if (!apr || apr.status !== 'Pending') return { ok: false, error: 'Pending approval request not found.' };
    if (!state.staffProfile.permissions.canApproveFinancials) {

  return { ok: false, error: 'Your role does not have financial approval permission.' };
    }
    if (apr.requestedById === state.staffProfile.staffId || apr.requestedBy?.split(' (')[0] === state.staffProfile.name) {

  return { ok: false, error: 'Self-approval is prohibited: you cannot approve or reject a request you submitted.' };
    }
    if (apr.facilityId && apr.facilityId !== state.activeFacilityId) return failure('This request belongs to another facility.');
    if (apr.requestType === 'Insurance Write-Off' && decision === 'Approved') {
      const claim = state.insuranceClaims.find(c => c.id === apr.sourceId &&
        (c.status === 'Rejected' || (c.unallocatedAmount > 0 && ['Partially Approved', 'Settled'].includes(c.status))));
      const invoice = state.invoices.find(i => i.id === claim?.invoiceId && activeInvoice(i));
      if (!claim || !invoice || apr.amount > invoice.outstandingBalance - (claim.outstandingBalance || 0)) {
        return failure('The unapproved claim balance is no longer eligible for this write-off.');
      }
      const result = issueCreditDebitNote({ noteType: 'Credit Note', refInvoiceId: claim.invoiceId, amount: apr.amount, reason: apr.reason });
      if (!result.ok) return result;
      claim.writeOffNoteId = result.invoice.id;
      claim.writeOffAmount = apr.amount;
    }
    if (decision === 'Approved' && ['Invoice Cancellation', 'Bill Cancellation'].includes(apr.requestType)) {
      const result = cancelInvoice(apr.sourceId, note || apr.reason);
      if (!result.ok) return result;
    }
    if (decision === 'Approved' && apr.requestType === 'Payment Void') {
      const payment = state.payments.find(p => p.id === apr.sourceId && p.status === 'Paid');
      if (!scopedWrite(payment) || payment.claimId || state.refunds.some(r => r.paymentId === payment.id && !['Rejected', 'Failed'].includes(r.status)) ||
        state.advanceApplications.some(a => a.paymentId === payment.id)) return failure('The original payment is no longer eligible for reversal.');
    }
    if (decision === 'Approved' && apr.requestType === 'Discount Approval') {
      const discount = state.discounts.find(d => d.id === apr.sourceId);
      const invoice = state.invoices.find(i => i.id === discount?.invoiceId);
      if (!invoice || !activeInvoice(invoice)) return failure('The discount requires an active finalized invoice.');
      const result = issueCreditDebitNote({ noteType: 'Credit Note', refInvoiceId: invoice.id, amount: discount.calculatedAmount, reason: discount.reason || apr.reason });
      if (!result.ok) return result;
      discount.creditNoteId = result.invoice.id;
    }

    apr.status = decision; // 'Approved' | 'Rejected'
    apr.reviewer = state.staffProfile.name;
    apr.decisionDate = nowTimeStr();
    apr.decisionNote = note;

    // Sync back to original source record
    if (apr.requestType === 'Refund Approval') {
      const ref = state.refunds.find(r => r.id === apr.sourceId);
      if (ref) {
        ref.status = decision === 'Approved' ? 'Approved' : 'Rejected';
        ref.approvedBy = state.staffProfile.name;
      }
    } else if (apr.requestType === 'Discount Approval') {
      const dsc = state.discounts.find(d => d.id === apr.sourceId);
      if (dsc) {
        dsc.status = decision === 'Approved' ? 'Approved' : 'Rejected';
        dsc.approvedBy = state.staffProfile.name;
        if (decision === 'Approved') dsc.status = 'Applied';
      }
    } else if (apr.requestType === 'Insurance Claim Review' || apr.requestType === 'Insurance Claim Approval') {
      const clm = state.insuranceClaims.find(c => c.id === apr.sourceId);
      if (clm) {
        clm.internalApprovalStatus = decision;
        clm.internalReviewer = state.staffProfile.name;
      }
    } else if (apr.requestType === 'Payment Void') {
      const pay = state.payments.find(p => p.id === apr.sourceId);
      if (pay && decision === 'Approved' && pay.status === 'Paid') {
        pay.status = 'Voided';
        pay.voidedAt = nowTimeStr();
        const inv = state.invoices.find(i => i.id === pay.invoiceId);
        if (inv) {
          inv.paidAmount = roundMoney(Math.max(0, inv.paidAmount - pay.amount));
          inv.outstandingBalance = roundMoney(Math.max(0, inv.totalAmount - inv.paidAmount - (inv.creditAmount || 0)));
          inv.status = inv.paidAmount === 0 ? 'Unpaid' : 'Partially Paid';
        }
      }
    }

    if (apr.requestType === 'Shift Reconciliation') {
      const reconciliation = state.cashState.reconciliations.find(r => r.id === apr.sourceId);
      if (reconciliation) {
        reconciliation.status = decision === 'Approved' ? 'Approved / Closed' : 'Returned for Correction';
        reconciliation.reviewedBy = state.staffProfile.name;
        reconciliation.reviewedAt = nowTimeStr();
        const shift = state.cashState.shifts.find(s => s.id === reconciliation.shiftId);
        if (shift) shift.status = decision === 'Approved' ? 'Approved / Closed' : 'Open Shift';
      }
    } else if (apr.requestType === 'Cash Adjustment') {
      const adjustment = state.cashState.adjustments.find(a => a.id === apr.sourceId);
      if (adjustment) {
        adjustment.status = decision === 'Approved' ? 'Recorded' : 'Rejected';
        adjustment.reviewedBy = state.staffProfile.name;
      }
    }
    addAuditLog({
      category: 'Financial Activity',
      action: `${apr.requestType} ${decision}`,
      relatedRecord: apr.sourceId,
      description: `${decision} ${apr.requestType} (${apr.id}) for ${apr.patientName}. ${note}`
    });
    notify('approvals-updated');

  return { ok: true };
  }

  function processRefundPayout(refundId, refundMethod, reference, outcome = 'Completed') {
    if (!state.staffProfile.permissions.canProcessRefund) return failure('Your role cannot process refunds.');
    const ref = state.refunds.find(r => r.id === refundId);
    if (!ref || ref.status !== 'Approved') return { ok: false, error: 'Refund must be Approved before processing.' };
    const payment = state.payments.find(p => p.id === ref.paymentId);
    if (!scopedWrite(payment) || payment.status !== 'Paid') return failure('The original payment is unavailable.');
    const { processedAmount } = getPaymentRefundSummary(payment.id);
    const applied = state.advanceApplications.filter(a => a.paymentId === payment.id).reduce((sum, a) => sum + a.amount, 0);
    if (ref.requestedAmount > roundMoney(payment.amount - processedAmount - applied)) return failure('Refund exceeds the current refundable amount.');
    if (!paymentMethods().includes(refundMethod) || !['Completed', 'Failed'].includes(outcome) || !reference?.trim() ||
      state.refunds.some(r => r.id !== refundId && r.refundTxRef?.toLowerCase() === reference.trim().toLowerCase())) {
      return failure('Enter the documented payout or failure reference and a configured refund method.');
    }
    ref.status = outcome;
    ref.processedBy = state.staffProfile.name;
    ref.processedDate = nowTimeStr();
    ref.refundMethod = refundMethod;
    ref.refundTxRef = reference.trim();
    if (refundMethod === 'Cash') ref.drawerId = payment.drawerId || 'DRW-MAIN';
    addAuditLog({ category: 'Refund Processing', action: `Refund ${outcome}`, relatedRecord: ref.id,
      description: `${formatMoney(ref.requestedAmount)} refund (${ref.refundTxRef}) via ${refundMethod} for ${ref.patientName}.` });
    notify('refunds-updated');

  return { ok: true, refund: ref };
  }

  // Global Search across 8 billing entities
  function searchGlobal(query) {
    const q = (query || '').toLowerCase().trim();
    if (!q) return [];
    const results = [];

    state.patients.forEach(p => {
      if ((p.name || '').toLowerCase().includes(q) || (p.universalMedoraId || '').toLowerCase().includes(q) || (p.mrn || '').toLowerCase().includes(q) || (p.localPatientId || '').toLowerCase().includes(q)) {
        results.push({ type: 'Patient', title: p.name, subtitle: `${p.universalMedoraId || p.temporaryPatientId} · ${p.mrn}`, route: `patient-detail?patientId=${encodeURIComponent(p.id)}` });
      }
    });

    state.invoices.forEach(inv => {
      if (inv.id.toLowerCase().includes(q) || (inv.patientName || '').toLowerCase().includes(q) || (inv.encounterId || '').toLowerCase().includes(q)) {
        results.push({ type: 'Invoice', title: `${inv.id} — ${inv.patientName}`, subtitle: `${inv.status} · ${formatMoney(inv.totalAmount)}`, route: `invoices?invoiceId=${encodeURIComponent(inv.id)}` });
      }
    });

    getFacilityRecords(state.payments).forEach(pay => {
      if (pay.id.toLowerCase().includes(q) || (pay.transactionRef || '').toLowerCase().includes(q)) {
        results.push({ type: 'Payment', title: `${pay.id} — ${pay.patientName}`, subtitle: `${pay.method} · ${formatMoney(pay.amount)} (${pay.status})`, route: `payments-receipts?tab=${pay.status === 'Failed' ? 'failed' : 'history'}&paymentId=${encodeURIComponent(pay.id)}` });
      }
    });

    getFacilityRecords(state.receipts).forEach(rcp => {
      if (rcp.id.toLowerCase().includes(q)) {
        results.push({ type: 'Receipt', title: `${rcp.id} — ${rcp.patientName}`, subtitle: `Invoice ${rcp.invoiceId} · ${formatMoney(rcp.amount)}`, route: `payments-receipts?tab=receipts&receiptId=${encodeURIComponent(rcp.id)}` });
      }
    });

    getFacilityRecords(state.admissions).forEach(adm => {
      if (adm.id.toLowerCase().includes(q)) {
        results.push({ type: 'Admission', title: `${adm.id} — ${adm.patientName}`, subtitle: `${adm.ward} · ${adm.admissionStatus}`, route: `ipd-discharge?admissionId=${encodeURIComponent(adm.id)}` });
      }
    });

    getFacilityRecords(state.insuranceClaims).forEach(clm => {
      if (clm.id.toLowerCase().includes(q) || (clm.policyRef || '').toLowerCase().includes(q)) {
        results.push({ type: 'Claim', title: `${clm.id} — ${clm.provider}`, subtitle: `${clm.patientName} · ${clm.status}`, route: `insurance-claims?tab=all&claimId=${encodeURIComponent(clm.id)}` });
      }
    });

    return results.slice(0, 12);
  }

  function previewLoyalty(patientId, points, balance) {
    const pt = getPatientById(patientId);
    const cfg = state.billingConfig.loyaltyDemoConfig;
    if (!cfg?.enabled || !cfg.pointsPerGhs || !scopedWrite(pt) || pt.isEmergencyTemp) {
      return { ok: false, error: 'Loyalty redemption configuration is not enabled.' };
    }
    const pts = Number(points);
    if (!Number.isSafeInteger(pts) || pts < (cfg.minRedeemPoints || 1)) {
      return { ok: false, error: `Minimum ${cfg.minRedeemPoints || 1} points required for redemption.` };
    }
    if (pts > (pt.loyaltyPoints || 0)) {
      return { ok: false, error: `Requested points (${pts}) exceed available balance (${pt.loyaltyPoints || 0}).` };
    }

    const benefit = roundMoney(pts / cfg.pointsPerGhs);
    const maxBenefit = roundMoney(balance * (cfg.maxRedemptionPercentOfInvoice ?? 100) / 100);
    if (!Number.isFinite(balance) || benefit <= 0 || benefit > balance || benefit > maxBenefit) {
      return { ok: false, error: `Redemption value (${formatMoney(benefit)}) exceeds configured limit (${formatMoney(maxBenefit)}).` };
    }

    return { ok: true, points: pts, benefit };
  }

  function postLoyaltyRedemption(pt, inv, { points: pts, benefit }) {
    pt.loyaltyPoints -= pts;

    const txId = 'LYL-' + String(state.loyaltyTransactions.length + 1).padStart(2, '0');
    state.loyaltyTransactions.unshift({
      id: txId,
      patientId: pt.id,
      patientName: pt.name,
      type: 'Redeemed',
      points: -pts,
      benefit,
      ref: inv.id,
      date: MedoraData.today,
      note: `Redeemed ${pts} pts for ${formatMoney(benefit)} benefit (Demo Config)`
    });

    addAuditLog({
      category: 'Financial Activity',
      action: 'Loyalty Points Redeemed',
      relatedRecord: inv.id,
      description: `Redeemed ${pts} pts (${formatMoney(benefit)}) for ${pt.name} on ${inv.id}. Remaining pts: ${pt.loyaltyPoints}.`
    });
  }

  function redeemLoyaltyPoints({ patientId, invoiceId, points }) {
    const pt = getPatientById(patientId);
    const inv = state.invoices.find(i => i.id === invoiceId && i.patientId === patientId && activeInvoice(i));
    if (!scopedWrite(inv) || !state.staffProfile.permissions.canGenerateInvoice) return failure('Eligible invoice or billing permission is unavailable.');
    if (inv.loyaltyRedemption || state.loyaltyTransactions.some(t => t.type === 'Redeemed' && t.ref === invoiceId)) return failure('Points have already been redeemed for this invoice.');
    const result = previewLoyalty(patientId, points, getPatientPayable(inv));
    if (!result.ok) return result;
    const { benefit } = result;
    inv.loyaltyRedemption = { points: result.points, benefit };
    inv.creditAmount = roundMoney((inv.creditAmount || 0) + benefit);
    inv.outstandingBalance = roundMoney(inv.outstandingBalance - benefit);
    if (!inv.outstandingBalance) inv.status = 'Paid';
    postLoyaltyRedemption(pt, inv, result);
    notify('loyalty-updated');
    return { ok: true, benefit, remainingPoints: pt.loyaltyPoints, remainingBalance: inv.outstandingBalance };
  }

  return {
    getState: () => state,
    saveState,
    subscribe,
    notify,
    roundMoney,
    formatMoney,
    nowTimeStr,
    isAuthenticated: () => !!state.isAuthenticated,
    setAuthenticated,
    getStaffProfile: () => state.staffProfile,
    updateStaffProfile: (updates) => { Object.assign(state.staffProfile, updates); notify('profile-updated'); },
    getOnlineStatus: () => state.onlineStatus,
    setOnlineStatus,
    getStaffActivity,
    getNotifications,
    getLeaveConfiguration,
    getLeaveBalance,
    leaveDays,
    requestLeave,
    updateLeave,
    isSidebarCollapsed: () => !!state.sidebarCollapsed,
    setSidebarCollapsed: (c) => { state.sidebarCollapsed = !!c; saveState(); },
    getActiveFacility: () => MedoraData.facilities.find(f => f.id === state.activeFacilityId) || MedoraData.facilities[0],
    setActiveFacilityId: (fid) => { state.activeFacilityId = fid; notify('facility-updated'); },
    getFacilityRecords,
    getPatientById,
    receptionCollections,
    captureServiceOrder,
    patientMatches,
    admissionBedCharges,
    isUnbilledCharge,
    patientEncounters,
    paymentMatches,
    paymentMethods,
    getAssignedCounter,
    getOpenShift,
    openCashShift,
    queueCashReview,
    getPatientPayable,
    saveInsuranceCoverage,
    recordInsuranceClaim,
    recordInsurerDecision,
    recordInsurerSettlement,
    submitPreparedClaim,
    requestInsuranceWriteOff,
    getAdvanceBalance,
    applyAdvance,
    signInDemo,
    recordFinancialClearance,
    receiveEmergencyAdmission,
    getPatientFinancialSummary,
    getSummaryMetrics,
    generateInvoice,
    updateDraftInvoice,
    requestInvoiceCancellation,
    issueCreditDebitNote,
    generateFinalDischargeInvoice,
    previewDischargeInvoice,
    reviewDischargeCharges,
    recordPayment,
    requestAdmissionDeposit,
    resolvePendingPayment,
    requestPaymentVoid,
    getPaymentRefundSummary,
    createRefundRequest,
    createDiscountRequest,
    processApproval,
    processRefundPayout,
    addAuditLog,
    addNotification,
    redeemLoyaltyPoints,
    previewLoyalty,
    searchGlobal
  };
})();
