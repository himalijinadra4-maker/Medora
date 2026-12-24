/**
 * MEDORA BILLING PORTAL — PAYMENTS & RECEIPTS (BILL-P1-006 & BILL-P1-007)
 * Tabs: Payment Collection, Payment History, Receipts, Failed Payments.
 */

window.PaymentsReceiptsPage = (function() {
  'use strict';

  let activeTab = 'collect'; // 'collect' | 'history' | 'receipts' | 'failed'
  let searchQuery = '';
  let statusFilter = 'all';
  let historyFilters = {};

  function render(container, params = {}) {
    if (params && params.tab) {
      historyFilters = params;
      if (params.tab === 'pending') {
        activeTab = 'history';
        statusFilter = 'Pending';
      } else if (['collect', 'history', 'receipts', 'failed', 'advances'].includes(params.tab)) {
        activeTab = params.tab;
        if (params.status) statusFilter = params.status;
        else statusFilter = 'all';
      }
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const unpaidInvoices = MedoraStore.getFacilityRecords(state.invoices).filter(i => (i.status === 'Unpaid' || i.status === 'Partially Paid') && i.outstandingBalance > 0);
    const payments = MedoraStore.getFacilityRecords(state.payments);
    const receipts = MedoraStore.getFacilityRecords(state.receipts);
    const failedPayments = payments.filter(p => p.status === 'Failed');

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Payments & Receipts</h1>
          <p class="page-subtitle">Collect full, partial, advance, or split payments, track Reception & Billing collections, and issue official receipts.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal()">
            ${ic('plus')} Record Payment
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'collect' ? 'active' : ''}" onclick="PaymentsReceiptsPage.switchTab('collect')">Payment Collection <span class="tab-count">${unpaidInvoices.length}</span></button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="PaymentsReceiptsPage.switchTab('history')">Payment History <span class="tab-count">${payments.length}</span></button>
        <button class="tab-btn ${activeTab === 'receipts' ? 'active' : ''}" onclick="PaymentsReceiptsPage.switchTab('receipts')">Receipts <span class="tab-count">${receipts.length}</span></button>
        <button class="tab-btn ${activeTab === 'failed' ? 'active' : ''}" onclick="PaymentsReceiptsPage.switchTab('failed')">Failed Payments <span class="tab-count">${failedPayments.length}</span></button>
        <button class="tab-btn ${activeTab === 'advances' ? 'active' : ''}" onclick="PaymentsReceiptsPage.switchTab('advances')">Advances &amp; Deposits</button>
      </div>

      ${activeTab === 'advances' ? BillingWorkspace.renderAdvances(historyFilters.available === '1') : `
      <div class="filter-bar">
        <div class="search-input-wrapper">
          <span class="search-icon">${ic('search')}</span>
          <input type="text" class="form-control" id="pr-search" placeholder="Search payment ID, receipt #, invoice #, patient name..." value="${esc(searchQuery)}" />
        </div>
        ${activeTab === 'history' ? `
          <select class="form-control" id="pr-status" style="width:auto; min-width:150px;">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Payment Statuses</option>
            <option value="Paid" ${statusFilter === 'Paid' ? 'selected' : ''}>Paid</option>
            <option value="Pending" ${statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Failed" ${statusFilter === 'Failed' ? 'selected' : ''}>Failed</option>
          </select>
        ` : ''}
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          ${renderTabBody(unpaidInvoices, payments, receipts, failedPayments, fmt, esc)}
        </div>
      </div>
      `}
    `;

    if (activeTab === 'advances') {
      container.querySelector('.table-wrapper').onclick = BillingWorkspace.advanceAction;
      return;
    }
    if (params.paymentId && payments.some(p => p.id === params.paymentId)) openPaymentDetailModal(params.paymentId);
    if (params.receiptId && receipts.some(r => r.id === params.receiptId)) openReceiptModal(params.receiptId);
    container.querySelector('#pr-search').oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    const stSel = container.querySelector('#pr-status');
    if (stSel) stSel.onchange = (e) => { statusFilter = e.target.value; delete historyFilters.status; delete historyFilters.confirmed; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`payments-receipts?tab=${tab}`);
  }

  function renderTabBody(unpaidInvoices, payments, receipts, failedPayments, fmt, esc) {
    const q = searchQuery.toLowerCase().trim();

    if (activeTab === 'collect') {
      const rows = unpaidInvoices.filter(i => !q || i.id.toLowerCase().includes(q) || i.patientName.toLowerCase().includes(q));
      return `
        <table class="table">
          <thead><tr><th>Invoice #</th><th>Patient</th><th>Type</th><th>Date</th><th>Invoice Total</th><th>Paid</th><th>Outstanding Balance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No outstanding invoices awaiting payment.</td></tr>` : rows.map(i => `
              <tr>
                <td class="text-mono semibold">${esc(i.id)}</td>
                <td>${MedoraComponents.renderPatientNameLink(i.patientName, i.patientId)}</td>
                <td>${esc(i.invoiceType)}</td>
                <td>${esc(i.date)}</td>
                <td class="amount-cell">${fmt(i.totalAmount)}</td>
                <td class="amount-cell">${fmt(i.paidAmount)}</td>
                <td class="amount-cell">${fmt(i.outstandingBalance)}</td>
                <td>${MedoraComponents.renderBadge(i.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${i.id}')">View Invoice</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal('${i.id}')">Record Payment</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'history') {
      const rows = payments.filter(p => {
        if (historyFilters.confirmed && !(p.status === 'Paid' || p.status === 'Voided' && p.voidedAt)) return false;
        if (historyFilters.from && p.date?.slice(0, 10) < historyFilters.from || historyFilters.to && p.date?.slice(0, 10) > historyFilters.to) return false;
        if (!MedoraStore.paymentMatches(p, historyFilters)) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (q && !p.id.toLowerCase().includes(q) && !p.invoiceId.toLowerCase().includes(q) && !p.patientName.toLowerCase().includes(q)) return false;
        return true;
      });
      return `
        <table class="table">
          <thead><tr><th>Payment ID</th><th>Invoice Ref</th><th>Patient</th><th>Method</th><th>Amount</th><th>Date</th><th>Collected By</th><th>Source</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${rows.map(p => `
              <tr>
                <td class="text-mono semibold">${esc(p.id)}</td>
                <td class="text-mono">${esc(p.invoiceId)}</td>
                <td>${MedoraComponents.renderPatientNameLink(p.patientName, p.patientId)}</td>
                <td>${esc(p.method)}</td>
                <td class="amount-cell">${fmt(p.amount)}</td>
                <td>${esc(p.date)}</td>
                <td>${esc(p.collectedBy)}</td>
                <td>${esc(p.collectionSource)}</td>
                <td>${MedoraComponents.renderBadge(p.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')">Details</button>
                    ${p.status === 'Paid' && p.receiptId ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openReceiptModal('${p.receiptId}')">Receipt</button>` : ''}
                    ${p.status === 'Paid' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openRefundModal('${p.id}')">Refund</button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'receipts') {
      const rows = receipts.filter(r => !q || r.id.toLowerCase().includes(q) || r.invoiceId.toLowerCase().includes(q) || r.patientName.toLowerCase().includes(q));
      return `
        <table class="table">
          <thead><tr><th>Receipt #</th><th>Payment Ref</th><th>Invoice #</th><th>Patient</th><th>Method</th><th>Amount</th><th>Date</th><th>Issued By</th><th>Reprints</th><th>Action</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td class="text-mono semibold">${esc(r.id)}</td>
                <td class="text-mono">${esc(r.paymentId)}</td>
                <td class="text-mono">${esc(r.invoiceId)}</td>
                <td>${MedoraComponents.renderPatientNameLink(r.patientName, r.patientId)}</td>
                <td>${esc(r.method)}</td>
                <td class="amount-cell">${fmt(r.amount)}</td>
                <td>${esc(r.date)}</td>
                <td>${esc(r.issuedBy)}</td>
                <td>${r.reprintCount || 0}</td>
                <td><button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openReceiptModal('${r.id}')">View / Print Receipt</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    // Failed Payments
    const rows = failedPayments.filter(p => !q || p.id.toLowerCase().includes(q) || p.patientName.toLowerCase().includes(q));
    return `
      <table class="table">
        <thead><tr><th>Payment ID</th><th>Invoice Ref</th><th>Patient</th><th>Method</th><th>Amount</th><th>Date</th><th>Reference</th><th>Notes</th><th>Action</th></tr></thead>
        <tbody>
          ${rows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No failed payments.</td></tr>` : rows.map(p => `
            <tr>
              <td class="text-mono semibold">${esc(p.id)}</td>
              <td class="text-mono">${esc(p.invoiceId)}</td>
              <td>${MedoraComponents.renderPatientNameLink(p.patientName, p.patientId)}</td>
              <td>${esc(p.method)}</td>
              <td class="amount-cell">${fmt(p.amount)}</td>
              <td>${esc(p.date)}</td>
              <td class="text-mono">${esc(p.transactionRef)}</td>
              <td class="text-sub">${esc(p.notes)}</td>
              <td>
                <div class="table-actions">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')">Review Payment</button>
                  <button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal('${p.invoiceId}')">Retry Payment</button>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function openRecordPaymentModal(preInvoiceId = '') {
    const state = MedoraStore.getState();
    const enabled = MedoraStore.paymentMethods();
    const digital = enabled.filter(m => m !== 'Cash');
    const methods = [...enabled, ...(enabled.includes('Cash') && digital.length ? ['Split Payment'] : [])];
    const unpaid = MedoraStore.getFacilityRecords(state.invoices).filter(i => (!preInvoiceId || i.id === preInvoiceId) &&
      ['Unpaid', 'Partially Paid'].includes(i.status) && MedoraStore.getPatientPayable(i) > 0);
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    if (unpaid.length === 0) {
      MedoraComponents.showToast(preInvoiceId ? 'This invoice has no eligible patient balance.' : 'No issued invoices have a payable patient balance.', 'info');
      return;
    }

    const selInv = preInvoiceId ? (unpaid.find(i => i.id === preInvoiceId) || null) : null;
    const invLabel = (i) => {
      const desc = (i.serviceDescription || i.service || (Array.isArray(i.items) && i.items[0] && (i.items[0].description || i.items[0].name)) || i.department || 'Billing Services');
      return `${i.id} — ${desc} — Outstanding: ${fmt(i.outstandingBalance)}`;
    };

    MedoraComponents.openModal({
      title: 'Record Payment',
      size: 'lg',
      bodyHtml: `
        <div id="rp-shift-notice" class="rp-shift-notice" hidden>
          <p id="rp-shift-status" role="status"></p>
          <details id="rp-shift-controls">
            <summary>Open Assigned Shift</summary>
            <form id="rp-shift-form">
              <label for="rp-opening-cash">Actual opening cash (GHS)</label>
              <input id="rp-opening-cash" class="form-control" name="opening" type="number" min="0" step="0.01" required>
              <button type="submit" class="btn btn-secondary">Open Shift</button>
            </form>
          </details>
          <a id="rp-shift-review" href="#cash-management?tab=history" hidden>Review in Cash Management</a>
        </div>
        <form id="form-record-payment" style="display:flex; flex-direction:column; gap:10px;">
          <div class="form-grid" style="gap:10px;">
            ${preInvoiceId ? '' : `
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" for="rp-patient-search">Patient Search / MRN</label>
                <input class="form-control" id="rp-patient-search" placeholder="Search by name, Patient ID or MRN..." value="" autocomplete="off" />
              </div>
            `}
            <div class="form-group" style="margin-bottom:0; ${preInvoiceId ? 'grid-column:1 / -1;' : ''}">
              <label class="form-label" for="rp-invoice">Select Invoice <span class="required">*</span></label>
              <select class="form-control" id="rp-invoice" required>
                <option value="">-- Select Invoice --</option>
                ${unpaid.map(i => `<option value="${esc(i.id)}" ${selInv && i.id === selInv.id ? 'selected' : ''}>${esc(invLabel(i))}</option>`).join('')}
              </select>
            </div>
          </div>

          <div id="rp-inv-summary" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:9px 12px; font-size:12.5px; display:grid; grid-template-columns:repeat(4,1fr); gap:8px;">
            <div><span style="display:block; font-size:11px; color:var(--text-secondary);">Total Invoice</span><strong id="rp-tot">${selInv ? fmt(selInv.totalAmount) : '—'}</strong></div>
            <div><span style="display:block; font-size:11px; color:var(--text-secondary);">Already Paid</span><strong id="rp-paid">${selInv ? fmt(selInv.paidAmount) : '—'}</strong></div>
            <div><span style="display:block; font-size:11px; color:var(--text-secondary);">Outstanding</span><strong id="rp-bal">${selInv ? fmt(selInv.outstandingBalance) : '—'}</strong></div>
            <div><span style="display:block; font-size:11px; color:var(--text-secondary);">Remaining After</span><strong id="rp-after">${selInv ? fmt(0) : '—'}</strong></div>
          </div>

          <div class="form-grid" style="gap:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="rp-amount">Payment Amount (GHS) <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" class="form-control" id="rp-amount" value="${selInv ? MedoraStore.getPatientPayable(selInv).toFixed(2) : ''}" placeholder="Select an invoice first" required />
              <div id="rp-amount-error" style="display:none; color:#B91C1C; font-size:11px; margin-top:2px;"></div>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="rp-method">Payment Method (Facility Enabled) <span class="required">*</span></label>
              <select class="form-control" id="rp-method" required>
                ${methods.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div id="rp-split-box" style="display:none; background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div style="font-size:11.5px; font-weight:600; margin-bottom:6px;">Split Payment Breakdown (Must equal Payment Amount)</div>
            <div class="form-grid" style="gap:10px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Cash Portion</label>
                <input type="number" step="0.01" min="0" class="form-control" id="rp-split-cash" value="0" />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Digital Portion</label>
                <select class="form-control" id="rp-split-method" style="margin-bottom:6px;">${digital.map(m => `<option>${esc(m)}</option>`).join('')}</select>
                <input type="number" step="0.01" min="0" class="form-control" id="rp-split-other" value="0" />
              </div>
            </div>
          </div>

          <div class="form-grid" style="gap:10px;">
            <div class="form-group" id="rp-cash-fields" style="margin-bottom:0;">
              <label class="form-label" for="rp-cash-received">Cash Received</label>
              <input class="form-control" id="rp-cash-received" type="number" min="0.01" step="0.01" placeholder="Enter cash tendered" />
              <span id="rp-change" class="form-hint"></span>
            </div>
            <div class="form-group" id="rp-ref-wrap" hidden style="margin-bottom:0;">
              <label class="form-label" id="rp-ref-label" for="rp-ref">Transaction Reference <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="rp-ref" placeholder="Enter transaction reference" />
            </div>
            <div class="form-group" id="rp-terminal-fields" hidden style="margin-bottom:0;">
              <label class="form-label" for="rp-terminal">POS Terminal ID</label>
              <input class="form-control" id="rp-terminal" placeholder="e.g. POS-TERM-01" />
            </div>
            <div class="form-group" id="rp-provider-fields" hidden style="margin-bottom:0;">
              <label class="form-label" for="rp-provider">Mobile Money Provider</label>
              <input class="form-control" id="rp-provider" placeholder="e.g. MTN MoMo, Telecel Cash" />
            </div>
            <div class="form-group" id="rp-account-fields" hidden style="margin-bottom:0;">
              <label class="form-label" for="rp-account">Hospital Bank Account <span class="required">*</span></label>
              <select class="form-control" id="rp-account"><option value="">Select account</option>
                ${state.billingConfig.bankAccounts.filter(a => a.active && a.facilityId === state.activeFacilityId).map(a =>
                  `<option value="${esc(a.id)}">${esc(a.bank)} · ${esc(a.maskedNumber)}</option>`).join('')}</select>
            </div>
          </div>

          <label id="rp-verification" hidden style="display:flex; align-items:center; gap:8px; font-size:12px; background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:7px 10px; color:#92400E;">
            <input type="checkbox" id="rp-confirmed" />
            <span>I confirmed the transaction reference manually (<strong>simulated demo verification</strong> — not live payment gateway processing).</span>
          </label>

          <div class="form-grid" style="gap:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Payment Date &amp; Time</label>
              <input type="text" class="form-control" id="rp-datetime" value="${esc(MedoraStore.nowTimeStr())}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recorded By</label>
              <input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly style="background:#F3F4F6;" />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label" for="rp-notes">Notes <span style="font-weight:400; color:var(--text-muted);">(Optional)</span></label>
            <input type="text" class="form-control" id="rp-notes" value="" placeholder="Optional payment notes (no card numbers or PINs)" />
          </div>
          <div class="form-hint" id="rp-context" style="margin-top:0;"></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-rp" disabled>Confirm Payment & Issue Receipt</button>
      `,
      onRender: (overlay) => {
        const invSel = overlay.querySelector('#rp-invoice');
        const amtInp = overlay.querySelector('#rp-amount');
        const amtErr = overlay.querySelector('#rp-amount-error');
        const mSel = overlay.querySelector('#rp-method');
        const refWrap = overlay.querySelector('#rp-ref-wrap');
        const refLabel = overlay.querySelector('#rp-ref-label');
        const refInp = overlay.querySelector('#rp-ref');
        const confirmChk = overlay.querySelector('#rp-confirmed');
        const splitBox = overlay.querySelector('#rp-split-box');
        const cashReceived = overlay.querySelector('#rp-cash-received');
        const counter = MedoraStore.getAssignedCounter();
        const submitBtn = overlay.querySelector('#btn-submit-rp');
        const shiftNotice = overlay.querySelector('#rp-shift-notice');
        const shiftStatus = overlay.querySelector('#rp-shift-status');
        const shiftControls = overlay.querySelector('#rp-shift-controls');
        const shiftReview = overlay.querySelector('#rp-shift-review');
        shiftReview.onclick = () => MedoraComponents.closeModal();
        const openShift = () => counter && MedoraStore.getOpenShift(counter.drawerId);

        const isPaymentValid = () => {
          const inv = state.invoices.find(i => i.id === invSel.value);
          if (!inv) return false;
          const payable = MedoraStore.getPatientPayable(inv);
          const val = parseFloat(amtInp.value);
          if (Number.isNaN(val) || val <= 0 || val > payable) return false;
          if (mSel.value !== 'Cash') {
            if (!refInp.value.trim() || !confirmChk.checked) return false;
          }
          return true;
        };

        const syncShift = () => {
          const shift = openShift();
          const authorized = MedoraStore.getStaffProfile().permissions.canRecordPayment;
          const blocked = counter && state.cashState.shifts.some(s => s.drawerId === counter.drawerId &&
            (s.date === MedoraData.today || s.status !== 'Approved / Closed'));
          shiftNotice.hidden = Boolean(shift && authorized);
          shiftControls.hidden = !counter || !authorized || Boolean(blocked);
          shiftReview.hidden = !blocked || !authorized;
          submitBtn.disabled = !shift || !authorized || !isPaymentValid();
          shiftStatus.textContent = !authorized ? 'Your role cannot record payments.' :
            !counter ? 'A cashier counter must be assigned before you can record payments.' :
            blocked && !shift ? `${counter.name} has an existing shift that needs review before payments can resume.` :
            `Open the shift for ${counter.name} to record a payment.`;
          return shift && authorized;
        };
        overlay.querySelector('#rp-shift-form').onsubmit = event => {
          event.preventDefault();
          const result = MedoraStore.openCashShift(event.currentTarget.elements.opening.value);
          if (!result.ok) {
            syncShift();
            shiftStatus.textContent = result.error;
            return;
          }
          syncShift();
          const invoice = unpaid.find(item => item.id === invSel.value);
          if (invoice) syncContext(invoice);
          MedoraComponents.showToast('Cashier shift opened. You can now confirm the payment.', 'success');
          amtInp.focus();
        };
        const syncContext = inv => {
          if (!inv) {
            overlay.querySelector('#rp-context').textContent = 'Select a patient and an unpaid or partially paid invoice to begin.';
            return;
          }
          const patient = MedoraStore.getPatientById(inv.patientId);
          const advance = state.payments.filter(p => p.patientId === inv.patientId).reduce((sum, p) => sum + MedoraStore.getAdvanceBalance(p), 0);
          const payable = MedoraStore.getPatientPayable(inv);
          overlay.querySelector('#rp-context').textContent = [
            patient?.mrn, inv.encounterId, inv.department, `Patient payable ${fmt(payable)}`,
            `Insurer portion ${fmt(inv.outstandingBalance - payable)}`, `Available advance ${fmt(advance)}`,
            counter?.name || 'No counter assigned', openShift()?.id
          ].filter(Boolean).join(' · ');
        };
        syncContext(selInv);
        syncShift();

        const updateAfterBalance = () => {
          const inv = state.invoices.find(i => i.id === invSel.value);
          if (!inv) {
            overlay.querySelector('#rp-after').textContent = '—';
            amtErr.style.display = 'none';
            overlay.querySelector('#rp-change').textContent = '';
            syncShift();
            return;
          }
          const payable = MedoraStore.getPatientPayable(inv);
          const val = parseFloat(amtInp.value);
          if (amtInp.value !== '' && (Number.isNaN(val) || val <= 0)) {
            amtErr.style.display = 'block';
            amtErr.textContent = 'Payment amount must be greater than 0.';
          } else if (val > payable) {
            amtErr.style.display = 'block';
            amtErr.textContent = `Cannot exceed payable balance (${fmt(payable)}).`;
          } else {
            amtErr.style.display = 'none';
          }
          const after = MedoraStore.roundMoney(Math.max(0, inv.outstandingBalance - (Number.isNaN(val) ? 0 : val)));
          overlay.querySelector('#rp-after').textContent = fmt(after);
          const cash = mSel.value === 'Split Payment' ? Number(overlay.querySelector('#rp-split-cash').value) : (val || 0);
          overlay.querySelector('#rp-change').textContent = cashReceived.value ? `Change: ${fmt(Math.max(0, Number(cashReceived.value) - cash))}` : '';
          syncShift();
        };

        invSel.onchange = () => {
          const inv = state.invoices.find(i => i.id === invSel.value);
          if (inv) {
            overlay.querySelector('#rp-tot').textContent = fmt(inv.totalAmount);
            overlay.querySelector('#rp-paid').textContent = fmt(inv.paidAmount);
            overlay.querySelector('#rp-bal').textContent = fmt(inv.outstandingBalance);
            amtInp.value = MedoraStore.getPatientPayable(inv).toFixed(2);
            amtInp.max = MedoraStore.getPatientPayable(inv).toFixed(2);
            syncContext(inv);
          } else {
            overlay.querySelector('#rp-tot').textContent = '—';
            overlay.querySelector('#rp-paid').textContent = '—';
            overlay.querySelector('#rp-bal').textContent = '—';
            overlay.querySelector('#rp-after').textContent = '—';
            amtInp.value = '';
            syncContext(null);
          }
          updateAfterBalance();
        };

        amtInp.oninput = updateAfterBalance;
        cashReceived.oninput = updateAfterBalance;
        refInp.oninput = syncShift;
        confirmChk.onchange = syncShift;
        overlay.querySelector('#rp-split-cash').oninput = updateAfterBalance;

        const patientSearch = overlay.querySelector('#rp-patient-search');
        if (patientSearch) patientSearch.oninput = event => {
          const q = event.target.value.trim();
          const visible = !q ? unpaid : unpaid.filter(i => MedoraStore.patientMatches(MedoraStore.getPatientById(i.patientId), q));
          invSel.innerHTML = `<option value="">-- Select Invoice (${visible.length}) --</option>` +
            visible.map(i => `<option value="${esc(i.id)}">${esc(invLabel(i))}</option>`).join('');
          if (!visible.length) overlay.querySelector('#rp-context').textContent = 'No unpaid or partially paid invoice matches this patient search.';
          invSel.onchange();
        };

        mSel.onchange = () => {
          const isCash = mSel.value === 'Cash';
          splitBox.style.display = mSel.value === 'Split Payment' ? 'block' : 'none';
          overlay.querySelector('#rp-verification').hidden = isCash;
          confirmChk.checked = false;
          refWrap.hidden = isCash;
          refInp.required = !isCash;
          const digitalMethod = mSel.value === 'Split Payment' ? overlay.querySelector('#rp-split-method').value : mSel.value;
          if (digitalMethod.includes('Card')) {
            refLabel.innerHTML = 'Terminal Transaction Reference <span class="required">*</span>';
            refInp.placeholder = 'e.g. POS-REF-88412';
          } else if (digitalMethod === 'Bank Transfer') {
            refLabel.innerHTML = 'Bank Transaction Reference <span class="required">*</span>';
            refInp.placeholder = 'e.g. BANK-TRX-202612';
          } else {
            refLabel.innerHTML = 'Mobile Money Transaction Reference <span class="required">*</span>';
            refInp.placeholder = 'e.g. MOMO-TRX-99410';
          }
          overlay.querySelector('#rp-cash-fields').hidden = !['Cash', 'Split Payment'].includes(mSel.value);
          overlay.querySelector('#rp-terminal-fields').hidden = !digitalMethod.includes('Card');
          overlay.querySelector('#rp-provider-fields').hidden = !['Mobile Money', 'Online Payment', 'UPI'].includes(digitalMethod);
          overlay.querySelector('#rp-account-fields').hidden = digitalMethod !== 'Bank Transfer';
          updateAfterBalance();
        };
        overlay.querySelector('#rp-split-method').onchange = mSel.onchange;
        mSel.onchange();
        updateAfterBalance();

        submitBtn.onclick = () => {
          if (!syncShift() || !overlay.querySelector('#form-record-payment').reportValidity()) return;
          const invoiceId = invSel.value;
          const pendingTx = state.payments.find(p => p.invoiceId === invoiceId && p.status === 'Pending');
          if (pendingTx) {
            MedoraComponents.showToast(`Pending payment ${pendingTx.id} (${fmt(pendingTx.amount)}) already exists for ${invoiceId}. Confirm or resolve it before collecting again.`, 'warning', 4500);
            return;
          }
          const amount = parseFloat(amtInp.value);
          const method = mSel.value;
          const transactionRef = overlay.querySelector('#rp-ref').value.trim();
          const notes = overlay.querySelector('#rp-notes').value.trim();

          let splitDetails = null;
          if (method === 'Split Payment') {
            const c1 = parseFloat(overlay.querySelector('#rp-split-cash').value) || 0;
            const c2 = parseFloat(overlay.querySelector('#rp-split-other').value) || 0;
            if (c1 <= 0 || c2 <= 0 || MedoraStore.roundMoney(c1 + c2) !== amount) {
              MedoraComponents.showToast('Split payment parts must equal the total payment amount.', 'error');
              return;
            }
            splitDetails = [{ method: 'Cash', amount: c1 },
              { method: overlay.querySelector('#rp-split-method').value, amount: c2, transactionRef }];
          }

          submitBtn.disabled = true;
          const details = {
            cashReceived: overlay.querySelector('#rp-cash-fields').hidden ? undefined : cashReceived.value || (splitDetails?.[0].amount ?? amount),
            terminal: overlay.querySelector('#rp-terminal-fields').hidden ? undefined : overlay.querySelector('#rp-terminal').value,
            provider: overlay.querySelector('#rp-provider-fields').hidden ? undefined : overlay.querySelector('#rp-provider').value,
            bankAccountId: overlay.querySelector('#rp-account-fields').hidden ? undefined : overlay.querySelector('#rp-account').value
          };
          if (details.provider === '' || details.bankAccountId === '') {
            submitBtn.disabled = false;
            return MedoraComponents.showToast('Enter the provider or select the hospital bank account for this method.', 'error');
          }
          const res = MedoraStore.recordPayment({ invoiceId, amount, method, transactionRef, notes, splitDetails,
            confirmed: overlay.querySelector('#rp-confirmed').checked, paymentDetails: details });
          if (!res.ok) {
            submitBtn.disabled = false;
            MedoraComponents.showToast(res.error, 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Payment ${res.payment.id} recorded. Receipt ${res.receipt.id} generated.`, 'success');
          openReceiptModal(res.receipt.id);
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openPaymentDetailModal(paymentId) {
    const p = MedoraStore.getFacilityRecords(MedoraStore.getState().payments).find(pay => pay.id === paymentId);
    if (!p) return;
    if (p.status === 'Failed') return BillingWorkspace.openFailedPayment(p);
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Payment Details — ${esc(p.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.8;">
          <div><strong>Payment ID:</strong> <span class="text-mono">${esc(p.id)}</span></div>
          <div><strong>Invoice Reference:</strong> <span class="text-mono">${esc(p.invoiceId)}</span></div>
          <div><strong>Patient:</strong> ${esc(p.patientName)}</div>
          <div><strong>Amount:</strong> <span class="amount-cell">${fmt(p.amount)}</span></div>
          <div><strong>Method:</strong> ${esc(p.method)}</div>
          <div><strong>Transaction Ref:</strong> <span class="text-mono">${esc(p.transactionRef)}</span></div>
          <div><strong>Collected By:</strong> ${esc(p.collectedBy)} (${esc(p.collectionSource)})</div>
          <div><strong>Date & Time:</strong> ${esc(p.date)}</div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(p.status)}</div>
          ${p.notes ? `<div><strong>Notes:</strong> ${esc(p.notes)}</div>` : ''}
        </div>
        ${p.status === 'Pending' ? '<label class="form-label" for="payment-resolution">Verification or failure reason</label><input class="form-control" id="payment-resolution" required>' : ''}
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${p.receiptId ? `<button type="button" class="btn btn-primary" onclick="PaymentsReceiptsPage.openReceiptModal('${p.receiptId}')">View Receipt</button>` : ''}
        ${p.status === 'Paid' && !p.claimId && MedoraStore.getStaffProfile().permissions.canRecordPayment ? '<button type="button" id="request-payment-void" class="btn btn-secondary">Request Void</button>' : ''}
        ${p.status === 'Pending' ? '<button type="button" id="payment-failed" class="btn btn-secondary">Record Failure</button><button type="button" id="payment-confirmed" class="btn btn-primary">Confirm Verified Payment</button>' : ''}
      `,
      onRender: overlay => {
        const requestVoid = overlay.querySelector('#request-payment-void');
        if (requestVoid) requestVoid.onclick = () => MedoraComponents.openModal({
          title: 'Request Payment Void',
          bodyHtml: '<label>Reason <textarea class="form-control" id="payment-void-reason" required></textarea></label>',
          footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" id="payment-void-submit" class="btn btn-primary">Submit for Approval</button>',
          onRender: panel => {
            panel.querySelector('#payment-void-submit').onclick = () => {
              const result = MedoraStore.requestPaymentVoid(p.id, panel.querySelector('#payment-void-reason').value);
              if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
              MedoraComponents.closeModal();
              MedoraComponents.showToast('Payment void submitted for financial approval.', 'success');
            };
          }
        });
        if (p.status !== 'Pending') return;
        const resolve = confirmed => {
          const result = MedoraStore.resolvePendingPayment(p.id, confirmed, overlay.querySelector('#payment-resolution').value);
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          MedoraComponents.closeModal();
          MedoraRouter.navigate(confirmed ? 'payments-receipts?tab=history' : 'payments-receipts?tab=failed');
          if (result.receipt) openReceiptModal(result.receipt.id);
        };
        overlay.querySelector('#payment-failed').onclick = () => resolve(false);
        overlay.querySelector('#payment-confirmed').onclick = () => resolve(true);
      }
    });
  }

  function openReceiptModal(receiptId) {
    const r = MedoraStore.getState().receipts.find(rcp => rcp.id === receiptId);
    if (!r) return;
    const fac = MedoraData.facilities.find(f => f.id === r.facilityId) || MedoraStore.getActiveFacility();
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    const inv = MedoraStore.getState().invoices.find(i => i.id === r.invoiceId);
    const pay = MedoraStore.getState().payments.find(p => p.id === r.paymentId);
    const remBal = typeof r.remainingBalance === 'number' ? r.remainingBalance : (inv ? inv.outstandingBalance : 0);
    const txRef = r.transactionRef || (pay ? pay.transactionRef : '-');
    const patient = MedoraStore.getPatientById(r.patientId);
    const encounter = pay?.encounterId || inv?.encounterId;
    const counter = MedoraData.counters.find(c => c.id === pay?.counterId)?.name || pay?.collectionSource;

    MedoraComponents.openModal({
      title: `Official Payment Receipt — ${esc(r.id)}`,
      bodyHtml: `
        <div class="invoice-doc-sheet">
          <div style="text-align:center; border-bottom:1px solid var(--border-color); padding-bottom:12px; margin-bottom:14px;">
            <strong style="font-size:16px;">MEDORA — ${esc(fac.name)}</strong>
            <div class="text-sub">${esc(fac.address)} · ${esc(fac.phone)}</div>
            <div class="text-sub" style="margin-top:2px;">Official Payment Receipt ${r.reprintCount > 0 ? `(Duplicate Reprint #${r.reprintCount})` : ''}</div>
          </div>
          <div style="font-size:13px; line-height:1.85;">
            <div style="display:flex; justify-content:space-between;"><span>Receipt Number:</span><strong class="text-mono">${esc(r.id)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Original Payment Ref:</span><strong class="text-mono">${esc(r.paymentId)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Transaction Reference:</span><strong class="text-mono">${esc(txRef)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Invoice Reference:</span><strong class="text-mono">${esc(r.invoiceId)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Patient Name:</span><strong>${esc(r.patientName)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>MRN:</span><strong>${esc(patient?.mrn || '—')}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Encounter:</span><strong>${esc(encounter || '—')}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Payment Method:</span><strong>${esc(r.method)}</strong></div>
            <div style="display:flex; justify-content:space-between;"><span>Payment Date:</span><span>${esc(r.date)}</span></div>
            <div style="display:flex; justify-content:space-between;"><span>Received By:</span><span>${esc(r.issuedBy)}</span></div>
            <div style="display:flex; justify-content:space-between;"><span>Counter:</span><span>${esc(counter || '—')}</span></div>
            <div style="display:flex; justify-content:space-between; border-top:1px solid var(--border-color); margin-top:8px; padding-top:8px; font-size:15px;">
              <strong>Amount Received:</strong><strong class="amount-cell">${fmt(r.amount)}</strong>
            </div>
            <div style="display:flex; justify-content:space-between; font-size:12.5px; color:var(--text-secondary);">
              <span>Remaining Invoice Balance:</span><strong class="amount-cell">${fmt(remBal)}</strong>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" id="btn-rcp-pdf">${ic('download')} Download PDF</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-rcp-reprint">${ic('printer')} Print / Duplicate Receipt</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-rcp-email">${ic('mail')} Email (Simulated)</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal()">Done</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-rcp-pdf').onclick = () => {
          MedoraExport.exportPDF(r.id, `RECEIPT ${r.id}`, `Payment: ${r.paymentId} | Invoice: ${r.invoiceId}`, ['Field', 'Value'], [
            ['Receipt #', r.id], ['Payment Ref', r.paymentId], ['Invoice #', r.invoiceId],
            ['Patient', r.patientName], ['MRN', patient?.mrn || '—'], ['Encounter', encounter || '—'], ['Reference', txRef],
            ['Method', r.method], ['Amount Paid', fmt(r.amount)], ['Remaining Balance', fmt(remBal)], ['Date', r.date],
            ['Cashier', r.issuedBy], ['Counter', counter || '—']
          ]);
          MedoraComponents.showToast(`Downloaded ${r.id}.pdf`, 'success');
        };
        overlay.querySelector('#btn-rcp-reprint').onclick = () => {
          r.reprintCount = (r.reprintCount || 0) + 1;
          MedoraStore.addAuditLog({ category: 'Payment Collection', action: 'Duplicate Receipt Printed', relatedRecord: r.id, description: `Reprinted receipt ${r.id} (retains original payment ${r.paymentId}).` });
          MedoraStore.saveState();
          window.print();
          MedoraComponents.showToast(`Duplicate receipt ${r.id} prepared without creating a new payment.`, 'info');
        };
        overlay.querySelector('#btn-rcp-email').onclick = () => {
          MedoraComponents.showToast(`Simulated email receipt sent for ${r.id}.`, 'info');
        };
      }
    });
  }

  return {
    render,
    switchTab,
    openRecordPaymentModal,
    openPaymentDetailModal,
    openReceiptModal
  };
})();
