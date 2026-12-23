window.BillingWorkspace = (() => {
  const esc = MedoraComponents.escapeHtml;
  const money = MedoraStore.formatMoney;
  const store = MedoraStore;
  const scoped = list => store.getFacilityRecords(list);
  const active = invoice => invoice && !['Draft', 'Cancelled', 'Credited'].includes(invoice.status);
  const option = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;
  const button = (label, action, id) => `<button type="button" class="btn btn-secondary btn-sm" data-work-action="${action}" data-id="${esc(id)}">${label}</button>`;
  const total = (rows, field) => store.roundMoney(rows.reduce((sum, row) => sum + (Number(row[field]) || 0), 0));
  const departmentName = value => (value || '').replace(/\s*\/\s*IPD$/, '');
  function ledgerDate(value) {
    if (!value) return 0;
    const suffix = value.match(/ (\d{1,2}):(\d{2}) (AM|PM)$/);
    if (!suffix) return Date.parse(value) || 0;
    const hour = Number(suffix[1]) % 12 + (suffix[3] === 'PM' ? 12 : 0);
    return Date.parse(`${value.slice(0, 10)}T${String(hour).padStart(2, '0')}:${suffix[2]}:00`) || 0;
  }

  const cards = entries => '<div class="billing-summary-cards">' + Object.entries(entries).map(([label, value]) =>
    '<div class="compact-kpi-box"><div class="compact-kpi-label">' + esc(label) + '</div><div class="compact-kpi-value">' +
    esc(value) + '</div></div>').join('') + '</div>';
  const fields = (title, entries) => '<section class="billing-detail-section"><h4>' + esc(title) +
    '</h4><dl class="form-grid ledger-detail-fields">' + Object.entries(entries).map(([label, value]) =>
    '<div><dt class="form-label">' + esc(label) + '</dt><dd>' + esc(value ?? '—') + '</dd></div>').join('') + '</dl></section>';

  function table(headers, rows) {
    return `<div class="table-wrapper"><div class="table-responsive"><table class="table">
      <thead><tr>${headers.map(header => `<th>${esc(header)}</th>`).join('')}</tr></thead>
      <tbody>${rows.length ? rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('') :
        `<tr><td colspan="${headers.length}">No matching records.</td></tr>`}</tbody></table></div></div>`;
  }

  function ledgerRows(patientId) {
    const state = store.getState();
    const invoices = scoped(state.invoices).filter(i => i.patientId === patientId);
    const invoice = id => invoices.find(i => i.id === id);
    const rows = [];
    const charges = scoped(state.capturedCharges).filter(c => c.patientId === patientId);
    for (const charge of charges) {
      rows.push({
        type: 'Service charge', source: charge.sourcePortal, id: charge.id, date: charge.serviceDate,
        encounterId: charge.encounterId, department: charge.department, label: charge.description,
        invoiceId: charge.invoiceId, gross: charge.amount, discount: charge.discountAmount ?? 0, tax: charge.taxAmount ?? 0,
        net: store.roundMoney(charge.amount - (charge.discountAmount || 0) + (charge.taxAmount || 0)), status: charge.status, record: charge,
        unbilled: store.isUnbilledCharge(charge, invoices.filter(active))
      });
    }
    for (const admission of scoped(state.admissions).filter(a => a.patientId === patientId)) {
      for (const bed of store.admissionBedCharges(admission)) {
        rows.push({ type: 'Service charge', source: 'Admission occupancy record', id: bed.id, date: bed.startDate,
          encounterId: admission.encounterId, department: admission.department, label: bed.bedCategory + ' · ' + bed.bed,
          gross: bed.amount, net: bed.amount, invoiceId: bed.invoiceId, status: bed.invoiceId ? 'Invoiced' : 'Captured',
          unbilled: !bed.invoiceId, record: { ...bed, qty: bed.days, unitPrice: bed.dailyRate, sourceRef: bed.id } });
      }
    }
    for (const inv of invoices) {
      const billable = inv.invoiceType !== 'Credit Note' && inv.invoiceType !== 'Debit Note';
      rows.push({
        type: billable ? 'Invoice' : inv.invoiceType, source: inv.createdBy, id: inv.id, date: inv.date,
        encounterId: inv.encounterId, department: inv.department, label: inv.invoiceType, invoiceId: inv.id,
        discount: inv.discountAmount, tax: inv.taxAmount, net: inv.invoiceType === 'Credit Note' ? -inv.totalAmount : inv.totalAmount,
        gross: inv.subtotal, outstanding: active(inv) ? inv.outstandingBalance : null, status: inv.status, record: inv
      });
    }
    for (const pay of scoped(state.payments).filter(p => p.patientId === patientId)) {
      const type = pay.isAdvance ? 'Advance received' : pay.claimId || pay.method === 'Insurance Payment' ? 'Insurance settlement' : 'Payment';
      const linkedInvoice = invoice(pay.invoiceId);
      rows.push({
        type, source: pay.collectionSource, id: pay.id, date: pay.date,
        encounterId: pay.encounterId || invoice(pay.invoiceId)?.encounterId, department: pay.department,
        label: pay.method, invoiceId: pay.invoiceId, received: pay.status === 'Paid' || pay.status === 'Voided' && pay.voidedAt ? pay.amount : null,
        outstanding: linkedInvoice?.outstandingBalance, status: pay.status, record: pay
      });
      if (pay.status === 'Voided' && pay.voidedAt) rows.push({
        type: 'Reversal', id: `${pay.id}-reversal`, source: pay.collectionSource, date: pay.voidedAt,
        encounterId: pay.encounterId || linkedInvoice?.encounterId, department: pay.department, label: pay.id,
        invoiceId: pay.invoiceId, received: -pay.amount, status: 'Voided', record: pay
      });
    }
    for (const app of scoped(state.advanceApplications).filter(a => a.patientId === patientId)) {
      rows.push({ ...app, type: 'Advance applied', label: app.paymentId, source: app.appliedBy, applied: app.amount, status: 'Posted', record: app });
    }
    for (const discount of state.discounts.filter(d => d.patientId === patientId && d.status === 'Applied')) {
      const inv = invoice(discount.invoiceId);
      const approval = state.financialApprovals.find(a => a.sourceId === discount.id && a.status === 'Approved');
      rows.push({ type: 'Authorized adjustment', id: discount.id, date: approval?.decisionDate || discount.requestDate,
        source: approval?.reviewer || discount.approvedBy, label: discount.reason, encounterId: inv?.encounterId,
        department: inv?.department, invoiceId: discount.invoiceId, status: discount.status, record: discount });
    }
    for (const refund of state.refunds.filter(r => r.patientId === patientId)) {
      const inv = invoice(refund.invoiceId);
      const pay = state.payments.find(p => p.id === refund.paymentId);
      rows.push({
        type: 'Refund', id: refund.id, date: refund.processedDate || refund.requestDate, invoiceId: refund.invoiceId,
        encounterId: inv?.encounterId || pay?.encounterId, department: inv?.department || pay?.department, source: refund.requestedBy,
        received: ['Completed', 'Processed'].includes(refund.status) ? -refund.requestedAmount : null,
        label: refund.reason, status: refund.status, record: refund
      });
    }
    for (const claim of scoped(state.insuranceClaims).filter(c => c.patientId === patientId && c.approvedAmount > 0)) {
      const inv = invoice(claim.invoiceId);
      rows.push({
        type: 'Insurance liability', id: claim.id, date: claim.submissionDate || claim.date || claim.serviceDate,
        invoiceId: claim.invoiceId, encounterId: inv?.encounterId || state.admissions.find(a => a.id === claim.admissionId)?.encounterId,
        department: inv?.department || claim.department,
        source: claim.provider, insurance: claim.approvedAmount, label: claim.provider, status: claim.status, record: claim
      });
    }
    rows.forEach(row => { row.department = departmentName(row.department); });
    return rows.sort((a, b) => ledgerDate(b.date) - ledgerDate(a.date));
  }

  function ledgerDetails(row, patient) {
    const state = store.getState();
    const record = row.record;
    const encounter = store.patientEncounters(patient.id).find(e => e.id === row.encounterId);
    const amount = value => value == null ? '—' : money(value);
    const section = fields;
    const identity = section('Patient and Encounter Information', { Patient: patient.name, 'Patient ID / MRN': `${patient.id} / ${patient.mrn}`,
      Encounter: row.encounterId, Department: row.department || '—' });
    let detail;
    switch (row.type) {
      case 'Service charge':
        detail = section('Service Information', { 'Charge reference': row.id, Service: row.label, 'Service date and time': row.date,
          'Consulting doctor': encounter?.doctor, Quantity: record.qty, 'Unit rate': amount(record.unitPrice), Gross: amount(row.gross),
          Discount: amount(row.discount), Tax: amount(row.tax), Net: amount(row.net), 'Charge status': row.status }) +
          section('Transaction Source', { 'Source department / portal': [row.department, row.source].filter(Boolean).join(' / '),
            'Order or service reference': record.sourceRef, 'Linked invoice': row.invoiceId || 'Not Yet Invoiced' });
        break;
      case 'Refund': {
        const approval = state.financialApprovals.find(a => a.sourceId === record.id && a.requestType === 'Refund Approval');
        detail = section('Refund Request', { 'Refund reference': row.id, 'Original payment': record.paymentId,
          Amount: money(record.requestedAmount), Reason: record.reason, 'Approval status': approval?.status || (record.approvedBy ? 'Approved' : '—'),
          'Processing status': record.status, 'Processed at': record.processedDate, 'Payout reference': record.refundTxRef });
        break;
      }
      case 'Advance received': {
        const applied = total(state.advanceApplications.filter(a => a.paymentId === record.id), 'amount');
        detail = section('Advance Receipt', { 'Advance reference': row.id, Received: money(record.amount), Applied: money(applied),
          'Available balance': money(store.getAdvanceBalance(record)), Method: record.method, Receipt: record.receiptId, Status: row.status });
        break;
      }
      case 'Advance applied':
        detail = section('Advance Allocation', { 'Allocation reference': row.id, Advance: record.paymentId, Invoice: record.invoiceId,
          Amount: money(record.amount), 'Applied by': record.appliedBy, Date: record.date });
        break;
      case 'Insurance settlement':
      case 'Insurance liability': {
        const claim = row.type === 'Insurance liability' ? record : state.insuranceClaims.find(c => c.id === record.claimId);
        detail = section(row.type === 'Insurance settlement' ? 'Insurer Settlement' : 'Insurance Liability', {
          Claim: claim?.id, Insurer: claim?.provider, 'Settlement amount': amount(row.type === 'Insurance settlement' ? record.amount : claim?.settledAmount),
          'Approved amount': amount(claim?.approvedAmount), 'Claim status': claim?.status, 'Transaction status': row.status,
          Reference: record.transactionRef || claim?.insurerRef, Receipt: record.receiptId });
        break;
      }
      case 'Authorized adjustment':
        detail = section('Authorized Adjustment', { Reference: row.id, Invoice: row.invoiceId, Discount: amount(record.calculatedAmount),
          Reason: row.label, Reviewer: row.source, Status: row.status });
        break;
      case 'Deposit request':
        detail = section('Admission Deposit Request', { Admission: record.admissionId,
          'Requested amount': amount(record.amount), Notes: record.notes, Status: row.status });
        break;
      case 'Invoice credit':
        detail = section('Invoice Credit', { Invoice: row.invoiceId, Credit: amount(-row.net), Status: row.status });
        break;
      case 'Invoice':
      case 'Credit Note':
      case 'Debit Note':
        detail = section('Invoice Information', { 'Original invoice': record.referenceInvoiceId,
          'Paid amount': amount(record.paidAmount), Notes: record.notes });
        break;
      default:
        detail = section('Financial Summary', {
          'Attempted Amount': amount(record.amount),
          'Confirmed Amount Received': amount(['Paid', 'Voided'].includes(record.status) ? record.amount : 0),
          'Remaining Invoice Balance': amount(row.outstanding),
          ...(row.type === 'Reversal' ? { 'Reversed Amount': amount(-row.received) } : {})
        }) + section('Transaction Information', {
          'Invoice Reference': row.invoiceId, 'Payment Method': record.method, 'Transaction Reference': record.transactionRef,
          'Receipt Number': record.receiptId, 'Payment Date and Time': record.date
        }) + section('Status and Source', {
          Status: record.status, Source: row.source,
          ...(record.status === 'Failed' ? { 'Failure Reason': record.failureReason || record.notes || 'No reason recorded' } : {})
        }) + section('Audit Information', {
          Cashier: record.collectedBy, Counter: MedoraData.counters.find(c => c.id === record.counterId)?.name || record.collectingCounter || record.counterId || 'Attribution missing',
          'Shift Reference': record.shiftId, 'Reversed At': record.voidedAt
        });
    }
    const linkedInvoice = scoped(state.invoices).find(i => i.id === row.invoiceId);
    const isInvoice = ['Invoice', 'Credit Note', 'Debit Note'].includes(row.type);
    const transaction = section('Ledger Transaction', {
      'Transaction reference': row.id, 'Date and time': row.date, 'Transaction type': row.type,
      'Service or description': row.label, 'Invoice number': row.invoiceId, Status: row.status,
      'Transaction source': row.source, 'External reference': record.transactionRef || record.sourceRef
    });
    const financial = section('Ledger Amounts', {
      'Gross charge': amount(row.gross), Discount: amount(row.discount), Tax: amount(row.tax), 'Net charge': amount(row.net),
      'Payment received': amount(row.received ?? (record.status === 'Failed' ? 0 : null)),
      'Advance applied': amount(row.applied), 'Insurance portion': amount(row.insurance),
      'Outstanding balance': amount(row.outstanding ?? (linkedInvoice && active(linkedInvoice) ? linkedInvoice.outstandingBalance : null))
    });
    const retry = record.status === 'Failed' && linkedInvoice && MedoraStore.getPatientPayable(linkedInvoice) > 0 &&
      MedoraStore.getStaffProfile().permissions.canRecordPayment;
    MedoraComponents.openModal({ title: row.type + ' · ' + esc(row.id), bodyHtml: identity + transaction + financial + detail,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>` +
        (isInvoice ? '<button class="btn btn-primary" id="ledger-view-invoice">View Invoice</button>' : '') +
        (record.status === 'Paid' && record.receiptId ? `<button class="btn btn-primary" id="ledger-view-receipt">View Receipt</button>` : '') +
        (retry ? '<button class="btn btn-primary" id="ledger-retry-payment">Record New Payment</button>' : ''),
      onRender: overlay => {
        const invoiceButton = overlay.querySelector('#ledger-view-invoice');
        if (invoiceButton) invoiceButton.onclick = () => InvoicesPage.openInvoiceModal(row.invoiceId);
        const receipt = overlay.querySelector('#ledger-view-receipt');
        if (receipt) receipt.onclick = () => PaymentsReceiptsPage.openReceiptModal(record.receiptId);
        const retryButton = overlay.querySelector('#ledger-retry-payment');
        if (retryButton) retryButton.onclick = () => PaymentsReceiptsPage.openRecordPaymentModal(linkedInvoice.id);
      } });
  }

  function openFailedPayment(payment) {
    const patient = store.getPatientById(payment.patientId);
    const row = patient && ledgerRows(patient.id).find(item => item.id === payment.id);
    if (row) ledgerDetails(row, patient);
  }
  function renderLedger(container, params = {}) {
    const patients = scoped(store.getState().patients);
    const rows = patients.flatMap(patient => ledgerRows(patient.id).map(row => ({ ...row, patient })))
      .sort((a, b) => ledgerDate(b.date) - ledgerDate(a.date));
    const options = (key, label) => option('', label) + [...new Set(rows.map(row => row[key]).filter(Boolean))]
      .sort().map(value => option(value, value)).join('');
    container.innerHTML = `<div class="page-header"><div class="page-title-group"><h1 class="page-title">Patient Ledger</h1>
      <p class="page-subtitle">Review patient charges, invoices, payments and adjustments.</p></div></div>
      <div class="filter-bar ledger-toolbar">
        <input class="form-control" id="ledger-search" type="search" aria-label="Search ledger"
          placeholder="Search patient, ID, MRN, invoice or transaction reference">
        <details class="ledger-filters">
          <summary class="btn btn-secondary">Filters<span id="ledger-filter-count"></span></summary>
          <form class="ledger-filter-panel" id="ledger-filter-form">
            <label>Encounter <select class="form-control" name="encounterId">${options('encounterId', 'All encounters')}</select></label>
            <div class="form-grid">
              <label>From Date <input class="form-control" type="date" name="from"></label>
              <label>To Date <input class="form-control" type="date" name="to"></label>
            </div>
            <label>Transaction Type <select class="form-control" name="type">${options('type', 'All transactions')}</select></label>
            <label>Department <select class="form-control" name="department">${options('department', 'All departments')}</select></label>
            <div class="ledger-filter-actions">
              <button class="btn btn-secondary" type="reset">Clear Filters</button>
              <button class="btn btn-primary" type="submit">Apply Filters</button>
            </div>
          </form>
        </details>
      </div><div id="ledger-results"></div>`;
    const input = container.querySelector('#ledger-search');
    const form = container.querySelector('#ledger-filter-form');
    const results = container.querySelector('#ledger-results');
    const disclosure = form.parentElement;
    let filters = {};
    let visible = [];
    input.value = params.transactionId || params.paymentId || params.invoiceId || params.patientId || '';

    function updateResults() {
      const query = input.value.trim().toLowerCase();
      const matchingPatients = new Set(patients.filter(patient => [
        patient.name, patient.id, patient.mrn, patient.localPatientId, patient.universalMedoraId, patient.temporaryPatientId
      ].some(value => String(value ?? '').toLowerCase().includes(query))).map(patient => patient.id));
      visible = rows.filter(row => (matchingPatients.has(row.patient.id) ||
        [row.id, row.invoiceId, row.record.transactionRef, row.record.receiptId, row.record.sourceRef, row.record.refundTxRef]
          .some(value => String(value ?? '').toLowerCase().includes(query))) &&
        ['encounterId', 'type', 'department'].every(key => !filters[key] || filters[key] === row[key]) &&
        (!filters.from || row.date?.slice(0, 10) >= filters.from) &&
        (!filters.to || row.date?.slice(0, 10) <= filters.to));
      const count = Object.values(filters).filter(Boolean).length;
      container.querySelector('#ledger-filter-count').textContent = count ? ` (${count})` : '';
      results.innerHTML = table(['Transaction Date & Time', 'Patient Name / MRN', 'Department', 'Transaction / Service',
        'Invoice / Reference', 'Amount (GHS)', 'Status', 'Actions'], visible.map((row, index) => {
        const amount = row.net ?? row.received ?? row.applied ?? row.insurance ??
          row.record.amount ?? row.record.requestedAmount ?? row.record.calculatedAmount;
        return [
          esc(row.date || '—'),
          `<a class="link" href="#patient-detail?patientId=${encodeURIComponent(row.patient.id)}">${esc(row.patient.name)}</a>
            <div class="text-sub">${esc(row.patient.mrn || row.patient.temporaryPatientId || row.patient.id)}</div>`,
          esc(row.department || '—'),
          `${esc(row.label || row.id)}<div class="text-sub">${esc(row.type)}</div>`,
          `${esc(row.invoiceId || row.id)}${row.invoiceId && row.id !== row.invoiceId ? `<div class="text-sub">${esc(row.id)}</div>` : ''}`,
          amount == null ? '—' : esc(money(amount)),
          MedoraComponents.renderBadge(row.status), button('View Details', 'ledger', index)
        ];
      }));
    }
    input.oninput = updateResults;
    form.oninput = () => form.elements.to.setCustomValidity('');
    form.onsubmit = event => {
      event.preventDefault();
      const next = Object.fromEntries(new FormData(form));
      if (next.from && next.to && next.from > next.to) {
        form.elements.to.setCustomValidity('To Date must be on or after From Date.');
        form.elements.to.reportValidity();
        return;
      }
      filters = next;
      disclosure.open = false;
      disclosure.querySelector('summary').focus();
      updateResults();
    };
    form.onreset = () => {
      form.elements.to.setCustomValidity('');
      filters = {};
      updateResults();
    };
    disclosure.onkeydown = event => {
      if (event.key === 'Escape' && disclosure.open) {
        disclosure.open = false;
        disclosure.querySelector('summary').focus();
      }
    };
    results.onclick = event => {
      const action = event.target.closest('[data-work-action="ledger"]');
      if (!action) return;
      const row = visible[Number(action.dataset.id)];
      if (row) MedoraRouter.navigate(`patient-ledger-detail?patientId=${encodeURIComponent(row.patient.id)}&transactionId=${encodeURIComponent(row.id)}`);
    };
    updateResults();
  }
  function renderLedgerDetail(container, patient, params) {
    const state = store.getState();
    const owned = records => scoped(records).filter(record => record.patientId === patient.id);
    const invoices = owned(state.invoices);
    const payments = owned(state.payments);
    const refunds = owned(state.refunds);
    const discounts = owned(state.discounts);
    const claims = owned(state.insuranceClaims);
    const encounters = store.patientEncounters(patient.id);
    const requests = owned(state.admissionDepositRequests);
    const rows = ledgerRows(patient.id);
    for (const request of requests) {
      rows.push({ type: 'Deposit request', id: request.id, date: request.date, encounterId: request.encounterId,
        label: 'Admission deposit request', source: request.requestedBy, status: request.status === 'Requested' ? 'Pending' : request.status,
        record: request });
    }
    for (const invoice of invoices.filter(active)) {
      const linkedCredits = total(invoices.filter(i => i.referenceInvoiceId === invoice.id &&
        i.invoiceType === 'Credit Note' && i.status === 'Credited'), 'totalAmount');
      const remainingCredit = store.roundMoney((invoice.creditAmount || 0) - linkedCredits);
      if (remainingCredit <= 0) continue;
      const redemption = state.loyaltyTransactions.find(t => t.ref === invoice.id && t.type === 'Redeemed');
      rows.push({ type: 'Invoice credit', id: redemption?.id || `${invoice.id}-credit`, date: redemption?.date || invoice.date,
        encounterId: invoice.encounterId, department: invoice.department, label: 'Credit applied to invoice',
        invoiceId: invoice.id, net: -remainingCredit, status: 'Posted', record: redemption || invoice });
    }
    rows.sort((a, b) => ledgerDate(b.date) - ledgerDate(a.date));
    const selected = rows.find(row => row.id === params.transactionId);
    const encounter = encounters.find(item => item.id === selected?.encounterId) || encounters[0];
    const related = id => encounters.find(item => item.id === id);
    const ref = id => [id, related(id)?.admissionId].filter(Boolean).join(' / ');
    const badge = MedoraComponents.renderBadge;
    const action = (label, kind, id) => button(label, kind, id);
    const cell = value => esc(value || '—');
    const date = value => cell(readableDate(value));
    const charge = value => value == null ? '—' : money(value);
    const card = (title, content) => `<section class="card"><div class="card-header"><div class="card-title">${esc(title)}</div></div>${content}</section>`;
    const info = values => `<div class="form-grid">${Object.entries(values).map(([label, value]) =>
      `<div><strong>${esc(label)}:</strong> ${cell(value)}</div>`).join('')}</div>`;
    const invoiceTable = list => table(['Invoice', 'Date', 'Encounter', 'Amount', 'Paid', 'Outstanding', 'Status', 'Actions'],
      list.map(i => [cell(i.id), date(i.date), cell(ref(i.encounterId)), money(i.totalAmount), money(i.paidAmount),
        active(i) ? money(i.outstandingBalance) : '—', badge(i.status), action('View Invoice', 'invoice', i.id)]));
    const paymentTable = list => table(['Payment', 'Receipt', 'Invoice', 'Date', 'Method', 'Amount', 'Status', 'Collected by', 'Actions'],
      list.map(p => [cell(p.id), cell(p.receiptId), cell(p.invoiceId), date(p.date), cell(p.method), money(p.amount), badge(p.status),
        cell(p.collectedBy), action('View Payment', 'payment', p.id) +
          (p.receiptId ? ' ' + action('View Receipt', 'receipt', p.receiptId) : '')]));
    const advances = payments.filter(p => p.isAdvance);
    const applications = owned(state.advanceApplications);
    const deposits = [
      ...requests.map(request => ({ request, payment: advances.find(p => p.depositRequestId === request.id) })),
      ...advances.filter(p => !requests.some(r => r.id === p.depositRequestId)).map(payment => ({ payment }))
    ];
    const adjustments = [
      ...refunds.map(r => [r.id, r.invoiceId, r.processedDate || r.requestDate, r.requestedAmount, r.reason, r.status]),
      ...discounts.map(d => [d.id, d.invoiceId, d.requestDate, d.calculatedAmount, d.reason, d.status]),
      ...invoices.filter(i => ['Credit Note', 'Debit Note'].includes(i.invoiceType))
        .map(i => [i.id, i.referenceInvoiceId, i.date, i.totalAmount, i.notes, i.status]),
      ...claims.map(c => [c.id, c.invoiceId, c.submissionDate || c.date || c.serviceDate, c.approvedAmount, c.provider, c.status]),
      ...rows.filter(r => r.type === 'Invoice credit').map(r => [r.id, r.invoiceId, r.date, -r.net, r.label, r.status])
    ];
    // The running balance tracks posted invoice receivables. Service and cash-only events remain visible.
    let balance = 0;
    const postings = [...rows].reverse().map((row, index) => {
      const invoice = invoices.find(i => i.id === row.invoiceId);
      let movement = 0;
      if (['Invoice', 'Debit Note'].includes(row.type) && active(row.record)) movement = row.net;
      if (row.type === 'Credit Note' && row.status === 'Credited' &&
          invoices.some(i => i.id === row.record.referenceInvoiceId && active(i))) movement = row.net;
      if (active(invoice) && ['Payment', 'Insurance settlement', 'Reversal'].includes(row.type)) movement = -(row.received || 0);
      if (active(invoice) && row.type === 'Advance applied') movement = -(row.applied || 0);
      if (active(invoice) && row.type === 'Invoice credit') movement = row.net;
      balance = store.roundMoney(balance + movement);
      return { row, index, movement, balance };
    });
    const transactions = list => table(['Date & Time', 'Reference', 'Encounter / Admission', 'Type', 'Department', 'Description',
      'Debit', 'Credit', 'Running Balance', 'Status', 'Actions'], list.map(({ row, index, movement, balance: running }) =>
      [date(row.date), cell(row.id), cell(ref(row.encounterId)), cell(row.type), cell(row.department), cell(row.label) +
        (!movement && (row.net ?? row.received ?? row.insurance ?? row.record.amount ?? row.record.requestedAmount ?? row.record.calculatedAmount) != null
          ? `<div class="text-sub">${money(row.net ?? row.received ?? row.insurance ?? row.record.amount ?? row.record.requestedAmount ?? row.record.calculatedAmount)}</div>` : ''),
        movement > 0 ? money(movement) : '—', movement < 0 ? money(-movement) : '—', money(running), badge(row.status),
        action('View Details', 'transaction', index)]));
    const sum = store.getPatientFinancialSummary(patient.id);
    const available = advances.reduce((n, payment) => n + store.getAdvanceBalance(payment), 0);
    const received = total(payments.filter(p => p.status === 'Paid' && !p.claimId && p.method !== 'Insurance Payment'), 'amount');
    const refundTotal = total(refunds.filter(r => ['Completed', 'Processed'].includes(r.status)), 'requestedAmount');
    const credits = total(invoices.filter(i => i.invoiceType === 'Credit Note' && i.status === 'Credited'), 'totalAmount') -
      total(rows.filter(r => r.type === 'Invoice credit'), 'net');
    const debitNotes = total(invoices.filter(i => i.invoiceType === 'Debit Note' && active(i)), 'totalAmount');
    const payer = patient.insuranceProvider;
    const metrics = [
      ['Total Service Charges', sum.totalCharges, `Unbilled: ${money(sum.uninvoicedCharges)}`],
      ['Finalized Invoiced Amount', sum.totalInvoiced, `Draft invoices: ${money(sum.draftInvoicesAmount)}`],
      ['Total Payments Received', received], ['Outstanding Balance', sum.outstandingBalance],
      ...(advances.length ? [['Available Advance / Deposit Balance', available]] : []),
      ...(refunds.length || credits || debitNotes ? [['Total Refunds and Adjustments', refundTotal + credits - debitNotes,
        `Refunds ${money(refundTotal)} · Credits ${money(credits)} · Debits ${money(debitNotes)}`]] : [])
    ];
    const overview = `<div class="summary-row-grid patient-detail-summary">${metrics.map(([label, value, hint]) =>
      `<div class="compact-kpi-box"><div class="compact-kpi-label">${esc(label)}</div><div class="compact-kpi-value">${money(value)}</div>
      ${hint ? `<div class="compact-kpi-sub">${esc(hint)}</div>` : ''}</div>`).join('')}</div>
      <div class="patient-overview-grid">
        ${card('Patient & Account Information', info({ 'Patient ID': patient.id, 'Patient Type': patient.patientType,
          'Registration Date': patient.registrationDate || encounter?.registrationDate || encounter?.date?.slice(0, 10),
          'Encounter ID': encounter?.id, ...(encounter?.admissionId ? { 'Admission ID': encounter.admissionId } : {}),
          Department: encounter?.department, 'Account Status': patient.accountStatus || patient.status ||
            (sum.outstandingBalance > 0 ? 'Outstanding balance' : 'No outstanding invoice balance') }))}
        ${card('Billing & Insurance Profile', info({ 'Insurance Provider': payer || 'Self-Pay', 'Payer Type': payer && payer !== 'Self-Pay' ? 'Insurance' : 'Self-Pay',
          'Policy Reference': patient.policyNumber, 'Patient Responsibility': money(invoices.reduce((n, i) => n + (active(i) ? store.getPatientPayable(i) : 0), 0)),
          ...(payer && payer !== 'Self-Pay' ? { 'Insurance Responsibility': money(total(claims, 'outstandingBalance')) } : {}) }))}
      </div>
      ${card('Recent Financial Transactions', transactions([...postings].reverse().slice(0, 5)))}
      ${card('Recent Invoices', invoiceTable([...invoices].sort((a, b) => ledgerDate(b.date) - ledgerDate(a.date)).slice(0, 5)))}
      ${payments.length ? card('Recent Payments', paymentTable([...payments].sort((a, b) => ledgerDate(b.date) - ledgerDate(a.date)).slice(0, 5))) : ''}`;
    const tabs = { overview: 'Ledger Overview', transactions: 'All Transactions', invoices: 'Invoices',
      payments: 'Payments & Receipts', deposits: 'Deposits', adjustments: 'Refunds & Adjustments' };
    const tab = Object.hasOwn(tabs, params.tab) ? params.tab : 'overview';
    const root = container.querySelector('#patient-ledger-detail-body');
    const route = key => `#patient-ledger-detail?patientId=${encodeURIComponent(patient.id)}&tab=${key}` +
      (selected ? `&transactionId=${encodeURIComponent(selected.id)}` : '');
    root.innerHTML = `<div class="tabs-header">${Object.entries(tabs).map(([key, label]) =>
      `<a class="tab-btn ${key === tab ? 'active' : ''}" href="${route(key)}">${label}</a>`).join('')}</div><div id="ledger-detail-tab"></div>`;
    const pane = root.querySelector('#ledger-detail-tab');
    const bodies = {
      overview, invoices: invoiceTable(invoices), payments: paymentTable(payments),
      deposits: table(['Reference', 'Encounter / Admission', 'Requested', 'Received', 'Adjusted', 'Remaining Deposit', 'Status', 'Actions'],
        deposits.map(({ request, payment }) => [
          cell(request?.id || payment?.id), cell(ref(request?.encounterId || payment?.encounterId)), charge(request?.amount),
          money(payment?.status === 'Paid' ? payment.amount : 0), money(total(applications.filter(a => a.paymentId === payment?.id), 'amount')),
          money(store.getAdvanceBalance(payment)), badge(request?.status === 'Requested' ? 'Pending' : request?.status || payment?.status),
          payment ? action('View Payment', 'payment', payment.id) : '—'
        ])),
      adjustments: table(['Reference', 'Related Invoice', 'Date', 'Amount', 'Reason', 'Approval / Status'],
        adjustments.map(([id, invoice, when, amount, reason, status]) =>
          [cell(id), cell(invoice), date(when), charge(amount), cell(reason), badge(status)]))
    };
    if (tab === 'transactions') {
      pane.innerHTML = `<form class="filter-bar"><label>Encounter <select class="form-control" name="encounter">
        ${option('', 'All encounters')}${[...new Set(rows.map(r => r.encounterId).filter(Boolean))].map(id => option(id, ref(id))).join('')}</select></label>
        <label>From Date <input class="form-control" name="from" type="date"></label>
        <label>To Date <input class="form-control" name="to" type="date"></label>
        <button class="btn btn-secondary" type="submit">Apply Filters</button></form>
        <p class="form-hint">Running balance tracks issued invoice receivables. Service charges, pending requests, and unapplied deposits are listed for reference.</p>
        <div id="ledger-postings"></div>`;
      const form = pane.querySelector('form');
      const refresh = () => {
        const { encounter: filter, from, to } = Object.fromEntries(new FormData(form));
        const scopedPostings = postings.filter(({ row }) => !filter || row.encounterId === filter);
        const visible = scopedPostings.filter(({ row }) => (!from || row.date?.slice(0, 10) >= from) && (!to || row.date?.slice(0, 10) <= to));
        const opening = total(scopedPostings.filter(({ row }) => from && row.date?.slice(0, 10) < from), 'movement');
        let running = opening;
        const displayed = visible.map(entry => ({ ...entry, balance: running = store.roundMoney(running + entry.movement) }));
        pane.querySelector('#ledger-postings').innerHTML = `<p>Opening Balance <strong>${money(opening)}</strong> · Closing Balance <strong>${money(running)}</strong></p>` +
          transactions(displayed);
      };
      form.onsubmit = event => { event.preventDefault(); refresh(); };
      form.elements.from.onchange = () => { form.elements.to.min = form.elements.from.value; };
      refresh();
    } else {
      pane.innerHTML = bodies[tab];
    }
    root.onclick = event => {
      const target = event.target.closest('[data-work-action]');
      if (!target) return;
      const { workAction, id } = target.dataset;
      if (workAction === 'invoice') InvoicesPage.openInvoiceModal(id);
      if (workAction === 'payment') PaymentsReceiptsPage.openPaymentDetailModal(id);
      if (workAction === 'receipt') PaymentsReceiptsPage.openReceiptModal(id);
      if (workAction === 'transaction') {
        const entry = postings[Number(id)];
        if (entry) ledgerDetails(entry.row, patient);
      }
    };
    const statement = window.document.createElement('div');
    statement.innerHTML = `<h1>Patient Ledger Statement</h1><p>${esc(patient.name)} · ${esc(patient.mrn)}</p>` +
      `<p>Outstanding invoice balance: ${money(sum.outstandingBalance)}</p>` + transactions(postings);
    statement.querySelectorAll('button').forEach(item => item.remove());
    statement.querySelectorAll('tr').forEach(row => {
      if (!row.querySelector('[colspan]')) row.lastElementChild?.remove();
    });
    const documentHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Patient Ledger Statement</title>
      <style>body{font:14px system-ui;margin:24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;border-bottom:1px solid #ddd;padding:6px}</style>
      </head><body>${statement.innerHTML}</body></html>`;
    const statementUrl = () => URL.createObjectURL(new Blob([documentHtml], { type: 'text/html' }));
    container.querySelector('#ledger-download').onclick = () => {
      const url = statementUrl();
      const link = document.createElement('a');
      link.href = url;
      link.download = `ledger-${patient.id}.html`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
    container.querySelector('#ledger-print').onclick = () => {
      const url = statementUrl();
      const frame = document.createElement('iframe');
      frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
      frame.setAttribute('aria-hidden', 'true');
      frame.onload = () => {
        frame.contentWindow.addEventListener('afterprint', () => { frame.remove(); URL.revokeObjectURL(url); }, { once: true });
        frame.contentWindow.print();
      };
      frame.src = url;
      document.body.append(frame);
    };
  }

  function admissionSummary(admission) {
    const state = store.getState();
    const invoices = scoped(state.invoices).filter(i => i.encounterId === admission.encounterId && active(i) && i.invoiceType !== 'Credit Note');
    const charges = scoped(state.capturedCharges).filter(c => c.encounterId === admission.encounterId);
    const advances = scoped(state.payments).filter(p => p.isAdvance && p.status === 'Paid' && p.encounterId === admission.encounterId);
    const applications = scoped(state.advanceApplications).filter(a => a.encounterId === admission.encounterId);
    const claims = scoped(state.insuranceClaims).filter(c => c.admissionId === admission.id || invoices.some(i => i.id === c.invoiceId));
    const insurer = claims.filter(c => ['Approved', 'Partially Approved', 'Settled'].includes(c.status));
    const beds = store.admissionBedCharges(admission);
    const pending = charges.filter(c => store.isUnbilledCharge(c, invoices));
    const unbilled = store.roundMoney(total(pending, 'amount') + total(beds.filter(b => !b.invoiceId), 'amount'));
    const outstanding = total(invoices, 'outstandingBalance');
    const patientPayable = store.roundMoney(invoices.reduce((sum, i) => sum + store.getPatientPayable(i), 0));
    const invoicePayments = scoped(state.payments).filter(p => p.patientId === admission.patientId && invoices.some(i => i.id === p.invoiceId));
    const payments = invoicePayments.filter(p => p.status === 'Paid');
    const refunds = scoped(state.refunds).filter(r => [...payments, ...advances].some(p => p.id === r.paymentId) || invoices.some(i => i.id === r.invoiceId));
    const credits = total(invoices, 'creditAmount');
    const insurerOutstanding = total(insurer, 'outstandingBalance');
    const available = advances.reduce((sum, payment) => sum + store.getAdvanceBalance(payment), 0);
    return {
      invoices, pending, beds, claims, unbilled, patientPayable, outstanding, charges, advances, applications, payments, refundRecords: refunds,
      paymentAttempts: invoicePayments.filter(p => p.status !== 'Paid'),
      invoiced: total(invoices, 'totalAmount'), gross: store.roundMoney(unbilled + total(invoices, 'subtotal')),
      advance: total(advances, 'amount'), applied: total(applications, 'amount'),
      available, credits, discounts: total(invoices, 'discountAmount'), taxes: total(invoices, 'taxAmount'),
      debits: total(invoices.filter(i => i.invoiceType === 'Debit Note'), 'subtotal'),
      paid: total(payments.filter(p => !p.claimId && p.method !== 'Insurance Payment'), 'amount'), insurer: total(insurer, 'approvedAmount'),
      settlement: total(insurer, 'settledAmount'), insurerOutstanding,
      refunds: total(refunds.filter(r => ['Completed', 'Processed'].includes(r.status)), 'requestedAmount'),
      liability: store.roundMoney(outstanding + unbilled),
      estimated: store.roundMoney(patientPayable + unbilled)
    };
  }

  function renderIpd(container, params = {}) {
    const final = params.tab === 'discharge';
    const admissions = scoped(store.getState().admissions).filter(a => params.running !== '1' || !a.finalInvoiceId);
    container.innerHTML = `<div class="page-header"><div class="page-title-group"><h1 class="page-title">IPD &amp; Discharge</h1></div></div>
      <div class="tabs-header">
        <button class="tab-btn ${final ? '' : 'active'}" onclick="MedoraRouter.navigate('ipd-discharge')">IPD Running Bills</button>
        <button class="tab-btn ${final ? 'active' : ''}" onclick="MedoraRouter.navigate('ipd-discharge?tab=discharge')">Final Discharge Billing</button>
      </div><div class="billing-ipd-table ${final ? 'discharge-table' : 'running-bills-table'}">` + table(final ?
      ['Patient / MRN', 'Admission ID', 'Clinical approval', 'Final invoice', 'Patient payable', 'Financial clearance', 'Discharge completion', 'Actions'] :
      ['Patient / MRN', 'Admission ID', 'Admitted date', 'Ward / Room / Bed', 'Accumulated charges', 'Estimated remaining payable', 'Status', 'Actions'],
      admissions.map(adm => {
        const summary = admissionSummary(adm);
        const patient = store.getPatientById(adm.patientId);
        const canCollect = store.getStaffProfile().permissions.canRecordPayment;
        const canInvoice = store.getStaffProfile().permissions.canGenerateInvoice;
        const finalInvoice = summary.invoices.find(i => i.id === adm.finalInvoiceId);
        const completed = /discharged|completed/i.test(adm.admissionStatus);
        const menu = (!completed && !finalInvoice && adm.encounterType === 'IPD' && canInvoice && summary.pending.some(c => !c.invoiceId) ? button('Generate Interim Invoice', 'interim', adm.id) : '') +
          (!completed && !finalInvoice && canInvoice
            ? button('Request Admission Deposit', 'deposit-request', adm.id) : '') +
          (!completed && canCollect && summary.estimated > 0 ? button('Record Advance', 'advance', adm.id) : '') +
          (canCollect && summary.invoices.some(i => store.getPatientPayable(i) > 0) ? button('Record Payment', 'payment', adm.id) : '') +
          (adm.dischargeApproval?.approved ? button('Review Discharge Billing', 'settlement', adm.id) : '');
        const actions = final ? button(!adm.dischargeApproval?.approved || adm.financialClearance ? 'View Details' :
          finalInvoice ? 'Continue Settlement' : 'Review Discharge Billing', 'settlement', adm.id) :
          '<div class="ipd-row-actions">' + button('View Running Bill', 'running', adm.id) +
          (menu ? `<details class="ipd-action-menu"><summary class="btn btn-secondary btn-sm" aria-label="More actions for ${esc(patient.name)}">⋯</summary><div>${menu}</div></details>` : '') + '</div>';
        const patientLink = `<a class="hover-link semibold" href="#patient-detail?patientId=${encodeURIComponent(adm.patientId)}&amp;admissionId=${encodeURIComponent(adm.id)}&amp;from=${final ? 'discharge' : 'running'}${params.running === '1' ? '&amp;running=1' : ''}">${esc(patient.name)}</a><div class="text-sub">${esc(patient.mrn)}</div>`;
        return [patientLink, esc(adm.id), ...(final ? [
          MedoraComponents.renderBadge(adm.dischargeApproval?.approved ? 'Approved' : 'Pending'),
          finalInvoice ? `${esc(finalInvoice.id)}<div class="text-sub">${esc(finalInvoice.status)}</div>` : 'Not issued',
          `<div class="ipd-amount">${money(summary.patientPayable)}${summary.unbilled ? '<div class="text-sub">Issued invoices</div>' : ''}</div>`,
          esc(adm.financialClearance ? 'Recorded' : 'Pending'), esc(completed ? 'Completed' : 'Not completed')
        ] : [
          esc(readableDate(adm.admissionDate)), `${esc(adm.ward)}<div class="text-sub">${esc([adm.room, adm.bed].filter(Boolean).join(' · '))}</div>`,
          `<div class="ipd-amount">${money(summary.gross)}</div>`, `<div class="ipd-amount">${money(summary.estimated)}</div>`,
          MedoraComponents.renderBadge(adm.admissionStatus)
        ]), actions];
      })) + '</div>';
    container.querySelector('.table-wrapper').onclick = event => {
      const action = event.target.closest('[data-work-action]')?.dataset;
      if (!action) return;
      const adm = admissions.find(row => row.id === action.id);
      if (!adm) return;
      event.target.closest('details')?.removeAttribute('open');
      if (action.workAction === 'running') openSettlement(adm, true);
      if (action.workAction === 'interim') InvoicesPage.openGenerateInvoiceModal(adm.patientId, adm.encounterId, 'IPD Interim Invoice');
      if (action.workAction === 'advance') openAdvance(adm.patientId, adm.encounterId);
      if (action.workAction === 'deposit-request') openDepositRequest(adm);
      if (action.workAction === 'payment') PaymentsReceiptsPage.openRecordPaymentModal(admissionSummary(adm).invoices.find(i => store.getPatientPayable(i) > 0)?.id);
      if (action.workAction === 'settlement') openSettlement(adm);
    };
    if (params.admissionId && admissions.some(adm => adm.id === params.admissionId)) {
      openSettlement(admissions.find(adm => adm.id === params.admissionId), !final);
    }
  }

  function readableDate(value) {
    const parts = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(value || '');
    if (!parts) return value || '—';
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })
      .format(new Date(Date.UTC(+parts[1], parts[2] - 1, +parts[3]))) + parts[4];
  }

  function openDepositRequest(admission) {
    const patient = store.getPatientById(admission.patientId);
    const pending = scoped(store.getState().admissionDepositRequests).filter(request =>
      request.admissionId === admission.id && request.patientId === admission.patientId && request.status === 'Requested');
    MedoraComponents.openModal({
      title: `Request Admission Deposit · ${esc(admission.id)}`,
      bodyHtml: fields('Admission Deposit Summary', {
        'Patient Name': patient?.name,
        'Admission ID': admission.id,
        'Existing Deposit Received': money(admissionSummary(admission).advance),
        'Pending Deposit Request Amount': money(total(pending, 'amount'))
      }) + (pending.length ? '<p class="form-hint">Collect the pending request through Payments &amp; Receipts.</p>' : '') +
        `<form id="ipd-deposit-request" class="form-grid"><label>Deposit Amount (GHS) <input class="form-control" name="amount" type="number" step="0.01" min="0.01" required ${pending.length ? 'disabled' : ''}></label>
        <label>Notes <input class="form-control" name="notes" ${pending.length ? 'disabled' : ''}></label></form>`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>' +
        `<button type="submit" class="btn btn-primary" form="ipd-deposit-request" ${pending.length ? 'disabled' : ''}>Record Request</button>`,
      onRender: overlay => {
        const submit = overlay.querySelector('[form="ipd-deposit-request"]');
        overlay.querySelector('form').onsubmit = event => {
          event.preventDefault();
          if (submit.disabled || !event.currentTarget.reportValidity()) return;
          const data = new FormData(event.currentTarget);
          submit.disabled = true;
          const result = store.requestAdmissionDeposit(admission.id, data.get('amount'), data.get('notes'));
          if (!result.ok) submit.disabled = false;
          finish(result, 'Admission deposit requested.');
        };
      }
    });
  }

  function openAdmission(admissionId, running = true) {
    const admission = scoped(store.getState().admissions).find(a => a.id === admissionId);
    if (admission) openSettlement(admission, running);
  }

  function openSettlement(admission, running = false) {
    const summary = admissionSummary(admission);
    const clearance = admission.financialClearance;
    const patient = store.getPatientById(admission.patientId);
    const perms = store.getStaffProfile().permissions;
    const preview = !running && !admission.finalInvoiceId ? store.previewDischargeInvoice(admission.id) : null;
    const reviewed = preview?.ok && admission.billingReview?.signature === preview.signature;
    const section = (title, content) => `<section class="billing-detail-section"><h4>${esc(title)}</h4>${content}</section>`;
    const amount = value => `<div class="ipd-amount">${money(value)}</div>`;
    const detail = (title, body) => `<details class="ipd-detail"><summary>${title}</summary>${body}</details>`;
    const reviewLabel = admission.finalInvoiceId && admission.billingReview || reviewed ? 'Completed' : 'Pending';
    const chargeTable = table(['Service date', 'Department', 'Service description', 'Qty / days', 'Unit rate', 'Amount', 'Billing status'],
      [...summary.charges.map(c => {
        const invoice = summary.invoices.find(i => i.id === c.invoiceId || i.items.some(item => item.chargeId === c.id));
        return [esc(readableDate(c.serviceDate)), esc(c.department), detail(esc(c.description),
          fields('Service details', { 'Charge reference': c.id, 'Source portal': c.sourcePortal, 'Source reference': c.sourceRef,
            'Source event': c.sourceEvent, 'Performing doctor': c.performingDoctor, 'Configured rate': money(c.unitPrice),
            Discount: c.discountAmount == null ? '—' : money(c.discountAmount), Tax: c.taxAmount == null ? '—' : money(c.taxAmount),
            'Linked invoice': invoice?.id || c.invoiceId || 'Not invoiced', 'Payment status': invoice?.status })),
          esc(c.qty), amount(c.unitPrice), amount(c.amount),
          esc(c.isEstimate || ['Estimate', 'Estimated'].includes(c.status) ? 'Estimate · excluded' :
            c.billable === false ? 'Non-billable' : invoice ? `Invoiced · ${invoice.status}` : c.status)];
      }), ...summary.beds.map(b => [esc(readableDate(b.startDate)), 'Bed occupancy', esc([b.ward, b.bed].join(' · ')),
        esc(b.days), amount(b.dailyRate), amount(b.amount), esc(b.invoiceId ? `Invoiced · ${b.invoiceId}` : 'Unbilled')])]);
    const occupancy = table(['Ward / Room / Bed', 'Occupancy start', 'Occupancy end', 'Billable days', 'Daily rate', 'Bed charges', 'Status'],
      summary.beds.map(b => [esc([b.ward, b.room, b.bed].filter(Boolean).join(' · ')), esc(readableDate(b.startDate)),
        esc(readableDate(b.endDate)), esc(b.days), amount(b.dailyRate), amount(b.amount), esc(b.invoiceId || 'Unbilled')]));
    const invoices = table(['Invoice', 'Type', 'Date', 'Amount', 'Paid / applied', 'Outstanding', 'Status'],
      summary.invoices.map(i => [button(esc(i.id), 'invoice', i.id), esc(i.invoiceType), esc(readableDate(i.date)), amount(i.totalAmount),
        amount(i.paidAmount), amount(i.outstandingBalance), esc(i.status)]));
    const history = table(['Date', 'Transaction', 'Reference', 'Amount', 'Status', 'Action'], [
      ...summary.payments.map(p => [esc(readableDate(p.date)), p.claimId ? 'Insurer settlement' : 'Payment', esc(p.id), amount(p.amount), 'Confirmed',
        p.receiptId ? button('View Receipt', 'receipt', p.receiptId) : '—']),
      ...summary.paymentAttempts.map(p => [esc(readableDate(p.date)), 'Payment attempt', esc(p.id), amount(p.amount), esc(p.status),
        button('View Details', 'payment-details', p.id)]),
      ...summary.advances.map(p => [esc(readableDate(p.date)), 'Advance received', esc(p.id), amount(p.amount), 'Confirmed',
        [p.receiptId ? button('View Receipt', 'receipt', p.receiptId) : '', !running && perms.canRecordPayment && summary.patientPayable > 0 && store.getAdvanceBalance(p) > 0 ?
          button('Apply Advance', 'apply', p.id) : ''].join(' ') || '—']),
      ...summary.applications.map(a => [esc(readableDate(a.date)), 'Advance applied', esc(a.id), amount(a.amount), 'Applied', button('View Invoice', 'invoice', a.invoiceId)]),
      ...summary.refundRecords.map(r => [esc(readableDate(r.processedDate || r.requestDate)), 'Refund', esc(r.id), amount(r.requestedAmount), esc(r.status), '—'])
    ]);
    const financial = values => '<dl class="ipd-financial-list">' + Object.entries(values).map(([key, value]) =>
      `<div><dt>${esc(key)}</dt><dd>${money(value)}</dd></div>`).join('') + '</dl>';
    const breakdown = financial({
      'Total service and bed charges': summary.gross - summary.debits,
      'Discounts and credits': summary.discounts + summary.credits, 'Tax and debit adjustments': summary.taxes + summary.debits,
      'Net accumulated charges': summary.gross - summary.discounts - summary.credits + summary.taxes,
      'Previously issued invoice amount': summary.invoiced, 'Confirmed patient payments': summary.paid,
      'Advance received': summary.advance, 'Advance applied': summary.applied, 'Available advance': summary.available,
      'Confirmed insurance allocation': summary.insurer, 'Actual insurer settlement': summary.settlement,
      'Insurer outstanding': summary.insurerOutstanding, 'Processed refunds': summary.refunds, 'Estimated total liability': summary.liability
    });
    const payable = summary.invoices.find(i => store.getPatientPayable(i) > 0);
    const refundPayment = admission.finalInvoiceId && !summary.outstanding && summary.advances.find(p => store.getAdvanceBalance(p) > 0);
    const claims = table(['Insurer / Claim', 'Pre-authorization', 'Claim status', 'Approved', 'Remitted', 'Outstanding', 'Action'],
      summary.claims.map(c => [`${esc(c.provider)}<div class="text-sub">${esc(c.id)}</div>`, esc(c.preAuthorizationStatus || '—'),
        esc(c.status), amount(c.approvedAmount), amount(c.settledAmount), amount(c.outstandingBalance),
        !running && perms.canRecordPayment && ['Approved', 'Partially Approved'].includes(c.status) && c.outstandingBalance > 0 ?
          button('Record Settlement', 'insurance-payment', c.id) : button('View Claim', 'claim', c.id)]));
    const populated = values => Object.fromEntries(Object.entries(values).filter(([, value]) =>
      value != null && value !== '' && value !== '—'));
    const location = [admission.ward, admission.room, admission.bed].filter(Boolean).join(' · ');
    const mrn = patient.mrn || patient.temporaryPatientId || patient.id;
    const runningBill = running ? `<div class="ipd-bill-document running-bill-document">
      <div class="running-bill-overview">
        <div>
          <h3>${esc(patient.name)}</h3>
          <p>${esc(mrn)}${location ? ` · ${esc(location)}` : ''}</p>
        </div>
        <div class="running-bill-estimate">
          <span>Estimated Patient Payable</span>
          <strong>${money(summary.estimated)}</strong>
        </div>
      </div>
      ${fields('Admission', populated({
        'Admitted at': readableDate(admission.admissionDate), Status: admission.admissionStatus,
        Department: admission.department, 'Billable bed days': total(summary.beds, 'days'),
        ...(admission.dischargeApproval?.approved ? { 'Clinical discharge': 'Approved' } : {})
      }))}
      ${detail('Additional Admission Details', fields('Admission References', populated({
        'Patient ID': patient.id, 'Universal Medora ID': patient.universalMedoraId,
        Encounter: admission.encounterId, 'Linked encounter': admission.previousEncounterId || admission.nextEncounterId,
        'Responsible doctor': admission.admittingDoctor,
        'Clinical discharge': admission.dischargeApproval?.approved ? 'Approved' : 'Pending',
        'Approved by': admission.dischargeApproval?.approvedBy,
        'Approved at': readableDate(admission.dischargeApproval?.approvalDate)
      })))}
      ${section('Itemized Service Charges', chargeTable +
        (summary.beds.length ? detail('Bed Occupancy and Transfers', occupancy) : ''))}
      ${section('Financial Summary', financial({
        'Patient payable on issued invoices': summary.patientPayable,
        'Unbilled charges': summary.unbilled,
        ...(summary.advance ? { 'Advance received': summary.advance } : {}),
        ...(summary.available ? { 'Available advance': summary.available } : {})
      }) + '<p class="form-hint">The estimate includes eligible unbilled charges before applicable tax. Advances reduce the payable amount when applied.</p>' +
        detail('Detailed Financial Breakdown', financial({ 'Issued invoice balance': summary.outstanding }) + breakdown))}
      <div class="running-bill-records">
        ${summary.invoices.length ? detail('Issued Invoices', invoices) : ''}
        ${summary.claims.length ? detail('Insurance Claims', claims) : ''}
        ${summary.payments.length || summary.paymentAttempts.length || summary.advances.length ||
          summary.applications.length || summary.refundRecords.length ? detail('Payment and Refund History', history) : ''}
      </div>
    </div>` : '';
    MedoraComponents.openModal({
      size: 'xl',
      title: (running ? 'Running Bill · ' : 'Discharge Billing Details · ') + esc(admission.id),
      bodyHtml: running ? runningBill : '<div class="ipd-bill-document">' + fields('Patient and Admission', {
        Patient: patient.name, 'Patient ID': patient.id, 'Universal Medora ID': patient.universalMedoraId, 'MRN / Temporary ID': patient.mrn,
        Admission: admission.id, Encounter: admission.encounterId, 'Linked encounter': admission.previousEncounterId || admission.nextEncounterId,
        'Admitted at': readableDate(admission.admissionDate), 'Admission status': admission.admissionStatus,
        'Responsible doctor': admission.admittingDoctor, Department: admission.department, Ward: admission.ward, Room: admission.room,
        Bed: admission.bed, 'Billable bed days': total(summary.beds, 'days'),
        'Clinical approval': admission.dischargeApproval?.approved ? 'Approved' : 'Pending',
        'Approved by': admission.dischargeApproval?.approvedBy, 'Approved at': readableDate(admission.dischargeApproval?.approvalDate)
      }) + section(running ? 'Itemized Service Charges' : 'Department Charge Review',
        (running ? '' : `<p>Review ${reviewLabel}${reviewLabel === 'Completed' && admission.billingReview ? ` · ${esc(admission.billingReview.by)} · ${esc(admission.billingReview.date)}` : ''}</p>`) +
        (preview && !preview.ok ? `<p class="form-hint">${esc(preview.error)}</p>` : '') + chargeTable +
        detail('Bed Occupancy and Transfer History', occupancy)) +
      section('Issued Invoices', `<p>Interim invoices ${summary.invoices.filter(i => i.invoiceType === 'IPD Interim Invoice').length} · Final invoice ${esc(admission.finalInvoiceId || 'Not issued')}</p>` + invoices) +
      section('Advance and Insurance', financial({ 'Advance received': summary.advance, 'Advance applied': summary.applied, 'Available advance': summary.available }) + claims) +
      section('Payment and Refund History', history + (!running && payable && perms.canRecordPayment ? button('Record Remaining Payment', 'payment', payable.id) : '') +
        (refundPayment && perms.canRecordPayment ? button('Request Unused Advance Refund', 'refund', refundPayment.id) : '')) +
      section('Financial Summary', financial({ 'Issued invoice balance': summary.outstanding, 'Unbilled charges': summary.unbilled,
        'Patient payable on issued invoices': summary.patientPayable }) + detail('Detailed Financial Summary', breakdown) +
        `<p class="ipd-payable"><strong>Estimated Remaining Patient Payable</strong><strong>${money(summary.estimated)}</strong></p>
        <p class="form-hint">Includes eligible unbilled charges before any applicable tax. Available advances remain separate until applied.</p>`) +
      (running ? '' : fields('Financial Clearance and Discharge', {
        'Financial clearance': clearance ? 'Recorded' : 'Pending', 'Cleared by': clearance?.by, 'Cleared at': readableDate(clearance?.date),
        'Approval reference': clearance?.approvalReference || clearance?.invoiceId, 'Admission / discharge status': admission.admissionStatus
      })) + '</div>',
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>' +
        (!running && preview?.ok ? reviewed ? button('Preview Final Invoice', 'preview', admission.id) : button('Complete Billing Review', 'review', admission.id) : '') +
        (!running && !clearance && admission.finalInvoiceId && !summary.outstanding && !summary.unbilled && perms.canGenerateInvoice ?
          button('Record Financial Clearance', 'clearance', admission.id) : ''),
      onRender: overlay => {
        overlay.onclick = event => {
          const action = event.target.closest('[data-work-action]')?.dataset;
          if (!action) return;
          if (action.workAction === 'invoice') InvoicesPage.openInvoiceModal(action.id);
          if (action.workAction === 'receipt') PaymentsReceiptsPage.openReceiptModal(action.id);
          if (action.workAction === 'claim') InsuranceClaimsPage.openClaimDetailModal(action.id);
          if (action.workAction === 'insurance-payment') InsuranceClaimsPage.openSettlementModal(action.id);
          if (action.workAction === 'payment') PaymentsReceiptsPage.openRecordPaymentModal(action.id);
          if (action.workAction === 'payment-details') PaymentsReceiptsPage.openPaymentDetailModal(action.id);
          if (action.workAction === 'apply') openAdvanceAllocation(action.id, false, payable?.id);
          if (action.workAction === 'refund') openAdvanceAllocation(action.id, true);
          if (action.workAction === 'clearance') finishDischarge(store.recordFinancialClearance(admission.id), 'Financial clearance recorded.');
          if (action.workAction === 'review') finishDischarge(store.reviewDischargeCharges(admission.id, preview.signature), 'Billing review recorded.');
          if (action.workAction === 'preview') {
            const fresh = store.previewDischargeInvoice(admission.id);
            if (!fresh.ok || fresh.signature !== preview.signature) return finishDischarge(fresh.ok ? { ok: true } : fresh, 'Review updated charges before issuing.');
            MedoraComponents.openModal({
              size: 'lg', title: `Final Invoice Preview · ${esc(admission.id)}`,
              bodyHtml: section('Services to Issue', table(['Service', 'Qty', 'Unit rate', 'Amount'],
                [...fresh.uninvoicedCharges, ...fresh.bedItems].map(c => [esc(c.description), esc(c.qty), amount(c.unitPrice), amount(c.amount ?? c.qty * c.unitPrice)]))) +
                financial({ 'Previously issued invoices': summary.invoiced, 'New subtotal': fresh.subtotal, Tax: fresh.tax, 'New invoice total': fresh.total }),
              footerHtml: '<button type="button" class="btn btn-secondary" id="back-to-discharge">Back</button><button type="button" class="btn btn-primary" id="issue-discharge">Issue Final Invoice</button>',
              onRender: panel => {
                panel.querySelector('#back-to-discharge').onclick = () => openSettlement(admission);
                panel.querySelector('#issue-discharge').onclick = () =>
                  finishDischarge(store.generateFinalDischargeInvoice(admission.id, fresh.signature), 'Final discharge invoice issued.');
              }
            });
          }
        };
      }
    });
    function finishDischarge(result, message) {
      if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
      MedoraComponents.closeModal();
      MedoraRouter.handleRouteChange();
      MedoraComponents.showToast(message, 'success');
      openSettlement(admission, false);
    }
  }

  function finish(result, message) {
    if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
    MedoraComponents.closeModal();
    MedoraComponents.showToast(message, 'success');
    MedoraRouter.handleRouteChange();
  }

  function renderAdvances(availableOnly = false) {
    const state = store.getState();
    const advances = scoped(state.payments).filter(p => p.isAdvance && (!availableOnly || store.getAdvanceBalance(p) > 0));
    return `<div class="filter-bar"><button class="btn btn-primary btn-sm" onclick="BillingWorkspace.openAdvance()">Record Advance</button></div>` +
      table(['Advance', 'Patient / MRN', 'Encounter', 'Received', 'Method', 'Cashier / Counter', 'Receipt', 'Applied', 'Available / refundable', 'Status', 'Actions'],
        advances.map(p => [
          esc(p.id), esc(`${p.patientName} · ${store.getPatientById(p.patientId)?.mrn}`), esc(p.encounterId), esc(p.date), esc(p.method),
          esc(`${p.collectedBy} / ${p.counterId || '—'}`), esc(p.receiptId), money(total(state.advanceApplications.filter(a => a.paymentId === p.id), 'amount')),
          money(store.getAdvanceBalance(p)), MedoraComponents.renderBadge(p.status),
          button('View Receipt', 'receipt', p.receiptId) + button('View Details', 'details', p.id) +
          (store.getAdvanceBalance(p) > 0 ? button('Apply', 'apply', p.id) + button('Request Refund', 'refund', p.id) : '')
        ]));
  }

  function advanceAction(event) {
    const action = event.target.closest('[data-work-action]')?.dataset;
    if (action?.workAction === 'receipt') PaymentsReceiptsPage.openReceiptModal(action.id);
    if (action?.workAction === 'details') PaymentsReceiptsPage.openPaymentDetailModal(action.id);
    if (['apply', 'refund'].includes(action?.workAction)) openAdvanceAllocation(action.id, action.workAction === 'refund');
  }

  function openAdvance(patientId = '', encounterId = '') {
    const state = store.getState();
    const patients = scoped(state.patients);
    const encounters = store.patientEncounters();
    const counter = store.getAssignedCounter();
    const shift = counter && store.getOpenShift(counter.drawerId);
    const fixedEncounter = patientId && encounterId;
    MedoraComponents.openModal({
      title: 'Record Patient Advance',
      bodyHtml: `<form id="advance-form" class="form-grid">
        <label>Patient <select name="patient" class="form-control" ${fixedEncounter ? 'disabled' : 'required'}>${option('', 'Select patient')}
          ${patients.map(p => option(p.id, `${p.name} · ${p.mrn} · ${p.id}`)).join('')}</select></label>
        <label>Encounter <select name="encounter" class="form-control" ${fixedEncounter ? 'disabled' : 'required'}></select></label>
        <label>Admission <input class="form-control" name="admission" readonly></label>
        <label>Available Advance <input class="form-control" name="available" readonly></label>
        <label>Deposit Reference <input class="form-control" name="deposit" readonly></label>
        <label>Advance purpose <input name="purpose" class="form-control" required></label>
        <label>Cashier <input class="form-control" value="${esc(store.getStaffProfile().name)}" readonly></label>
        <label>Counter <input class="form-control" value="${esc(store.getAssignedCounter()?.name || 'Unassigned')}" readonly></label>
        <label>Active shift <input class="form-control" value="${esc(shift?.id || 'No active shift')}" readonly></label>
        <label>Payment date and time <input class="form-control" value="${esc(store.nowTimeStr())}" readonly></label>
        <label>Amount <input name="amount" class="form-control" type="number" min="0.01" step="0.01" required></label>
        <label>Method <select name="method" class="form-control" required>${store.paymentMethods().map(method => option(method, method)).join('')}</select></label>
        <label>Transaction reference <input name="reference" class="form-control"></label>
        <label>Notes <input name="notes" class="form-control"></label>
        <label><input name="confirmed" type="checkbox"> Verified digital receipt</label>
      </form>`,
      footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button form="advance-form" class="btn btn-primary">Record Advance</button>',
      onRender: overlay => {
        const form = overlay.querySelector('form');
        const fields = form.elements;
        function updateEncounters() {
          fields.encounter.innerHTML = option('', 'Select encounter') + encounters.filter(e => e.patientId === fields.patient.value).map(e => option(e.id, `${e.id} · ${e.department}`)).join('');
        }
        fields.patient.value = patientId;
        fields.patient.onchange = updateEncounters;
        updateEncounters();
        fields.encounter.value = encounterId;
        function updateContext() {
          const encounter = encounters.find(e => e.id === fields.encounter.value && e.patientId === fields.patient.value);
          const request = state.admissionDepositRequests.find(r => r.admissionId === encounter?.admissionId && r.status === 'Requested');
          fields.admission.value = encounter?.admissionId || '—';
          fields.available.value = money(state.payments.filter(p => p.patientId === fields.patient.value).reduce((sum, p) => sum + store.getAdvanceBalance(p), 0));
          fields.deposit.value = request?.id || '—';
          fields.amount.readOnly = !!request;
          fields.amount.value = request?.amount ?? '';
        }
        fields.patient.onchange = () => { updateEncounters(); updateContext(); };
        fields.encounter.onchange = updateContext;
        updateContext();
        form.onsubmit = event => {
          event.preventDefault();
          const result = store.recordPayment({ patientId: fields.patient.value, encounterId: fields.encounter.value, amount: fields.amount.value,
            method: fields.method.value, purpose: fields.purpose.value, transactionRef: fields.reference.value, notes: fields.notes.value,
            depositRequestId: fields.deposit.value === '—' ? undefined : fields.deposit.value, confirmed: fields.confirmed.checked });
          finish(result, 'Advance received and receipt issued.');
          if (result.ok) PaymentsReceiptsPage.openReceiptModal(result.receipt.id);
        };
      }
    });
  }

  function openAdvanceAllocation(paymentId, refund, invoiceId = '') {
    const state = store.getState();
    const payment = state.payments.find(p => p.id === paymentId);
    const balance = store.getAdvanceBalance(payment);
    if (!balance) return;
    const invoices = scoped(state.invoices).filter(i => i.patientId === payment.patientId && active(i) && store.getPatientPayable(i) > 0);
    MedoraComponents.openModal({
      title: refund ? 'Request Unused Advance Refund' : 'Apply Advance',
      bodyHtml: `<p>${esc(payment.patientName)} · ${esc(payment.id)} · Available ${money(balance)}</p>
        <form id="allocation-form" class="form-grid">
          ${refund ? '<label>Reason <input name="reason" class="form-control" required></label>' :
          `<label>Invoice <select name="invoice" class="form-control" required>${option('', 'Select invoice')}${invoices.map(i => option(i.id, `${i.id} · Payable ${money(store.getPatientPayable(i))}`)).join('')}</select></label>`}
          <label>Amount <input name="amount" class="form-control" type="number" min="0.01" max="${balance}" step="0.01" required></label>
          ${refund ? '' : '<output id="advance-allocation-preview" class="form-hint"></output>'}
        </form>`,
      footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" form="allocation-form">Submit</button>',
      onRender: overlay => {
        const form = overlay.querySelector('form');
        const preview = overlay.querySelector('#advance-allocation-preview');
        if (preview && invoices.some(i => i.id === invoiceId)) form.elements.invoice.value = invoiceId;
        if (preview) form.oninput = () => {
          const invoice = invoices.find(i => i.id === form.elements.invoice.value);
          const amount = Number(form.elements.amount.value);
          const due = invoice ? store.getPatientPayable(invoice) : 0;
          preview.textContent = invoice ? `Invoice balance ${money(invoice.outstandingBalance)} · Remaining advance ${money(balance - amount)} · Remaining invoice balance ${money(invoice.outstandingBalance - amount)}` : '';
          form.elements.amount.max = Math.min(balance, due);
        };
        form.onsubmit = event => {
          event.preventDefault();
          const fields = event.currentTarget.elements;
          const result = refund ? store.createRefundRequest({ paymentId, amount: fields.amount.value, reason: fields.reason.value }) :
            store.applyAdvance(paymentId, fields.invoice.value, fields.amount.value);
          finish(result, refund ? 'Refund requested.' : 'Advance applied.');
        };
      }
    });
  }

  function operationalReport(type, inRange, filters = {}) {
    const state = store.getState();
    const cash = state.cashState;
    const payments = scoped(state.payments).filter(p => inRange(p.date));
    const finalized = scoped(state.invoices).filter(i => active(i) && i.invoiceType !== 'Credit Note' && inRange(i.date));
    if (type === 'department') {
      const charges = scoped(state.capturedCharges).filter(c => c.status !== 'Cancelled' && inRange(c.serviceDate));
      const departments = [...new Set([...charges, ...finalized, ...payments].map(r => r.department || 'Unassigned'))].sort();
      return { title: 'Department-wise Collections', headers: ['Service department', 'Gross charges', 'Finalized invoices', 'Confirmed collections', 'Outstanding'],
        rows: departments.map(department => {
          const match = record => (record.department || 'Unassigned') === department;
          return [department, money(total(charges.filter(match), 'amount')), money(total(finalized.filter(match), 'totalAmount')),
            money(total(payments.filter(p => match(p) && p.status === 'Paid'), 'amount')), money(total(finalized.filter(match), 'outstandingBalance'))];
        }) };
    }
    if (['cashier', 'counter', 'unreconciled'].includes(type)) {
      const names = { cashier: 'Cashier-wise Collections', counter: 'Counter-wise Collections', unreconciled: 'Unreconciled Transactions' };
      const records = payments.filter(p => type === 'unreconciled' ?
        p.status === 'Pending' || p.status === 'Paid' && !!p.counterId && !cash.shifts.some(s => s.id === p.shiftId && s.status === 'Approved / Closed') :
        p.status === 'Paid');
      const key = type === 'counter' ? 'counterId' : 'collectedBy';
      return { title: names[type], headers: ['Date', 'Payment', 'Cashier', 'Counter', 'Service department', 'Method', 'Status', 'Amount'],
        rows: records.sort((a, b) => String(a[key] || '').localeCompare(String(b[key] || ''))).map(p =>
          [p.date, p.id, p.collectedBy, p.counterId || '—', p.department || '—', p.method, p.status, money(p.amount)]) };
    }
    if (type === 'net') {
      const matches = p => store.paymentMatches(p, filters);
      const received = total(payments.filter(p => matches(p) && (p.status === 'Paid' || p.status === 'Voided' && p.voidedAt)), 'amount');
      const refunded = total(state.refunds.filter(r => ['Completed', 'Processed'].includes(r.status) &&
        inRange(r.processedDate) && scoped(state.payments).some(p => p.id === r.paymentId && matches(p))), 'requestedAmount');
      const reversed = total(scoped(state.payments).filter(p => p.status === 'Voided' && p.voidedAt && inRange(p.voidedAt) && matches(p)), 'amount');
      return { title: 'Net Collections', headers: ['Confirmed receipts', 'Processed refunds', 'Reversals', 'Net collections'],
        rows: [[money(received), money(refunded), money(reversed), money(received - refunded - reversed)]] };
    }
    if (type === 'advance') {
      return { title: 'Patient Advances', headers: ['Advance', 'Patient', 'Encounter', 'Date', 'Receipt', 'Received', 'Available now'],
        rows: payments.filter(p => p.isAdvance && p.status === 'Paid').map(p => [p.id, p.patientName, p.encounterId, p.date, p.receiptId,
          money(p.amount), money(store.getAdvanceBalance(p))]) };
    }
    if (type === 'settlement') {
      return { title: 'Insurance Settlements', headers: ['Date', 'Payment', 'Claim', 'Invoice', 'Reference', 'Amount'],
        rows: payments.filter(p => p.status === 'Paid' && (p.claimId || p.method === 'Insurance Payment')).map(p =>
          [p.date, p.id, p.claimId || '—', p.invoiceId || '—', p.transactionRef, money(p.amount)]) };
    }
    if (['ipd', 'discharge'].includes(type)) {
      const admissions = scoped(state.admissions).filter(a => type === 'ipd' ?
        inRange(a.admissionDate) : a.finalInvoiceId && inRange(state.invoices.find(i => i.id === a.finalInvoiceId)?.date));
      return { title: type === 'ipd' ? 'IPD Running Bills' : 'Final Discharge Billing',
        headers: ['Admission', 'Patient', 'Admission date', 'Final invoice', 'Accumulated charges', 'Advance applied', 'Open amount', 'Clearance'],
        rows: admissions.map(a => {
          const summary = admissionSummary(a);
          return [a.id, a.patientName, a.admissionDate, a.finalInvoiceId || '—', money(summary.gross), money(summary.applied), money(summary.outstanding),
            a.financialClearance?.date || 'Pending'];
        }) };
    }
    const records = type === 'deposit' ? cash.deposits : type === 'adjustment' ? cash.adjustments : cash.reconciliations;
    return {
      title: type === 'deposit' ? 'Bank Deposits' : type === 'adjustment' ? 'Cash Adjustments' : 'Shift Closings',
      headers: ['Date', 'Record', 'Drawer', 'Shift', 'Status', type === 'closing' ? 'Difference' : 'Amount', 'Reference / reason'],
      rows: scoped(records).filter(r => inRange(r.businessDate || r.date)).map(r =>
        [r.businessDate || r.date, r.id, r.drawerId, r.shiftId || '—', r.status, money(r.amount ?? r.difference), r.bankRef || r.reason])
    };
  }

  return { renderLedger, renderLedgerDetail, renderIpd, renderAdvances, advanceAction, openAdvance, openAdmission, operationalReport, table, ledgerRows, admissionSummary, openFailedPayment };
})();
