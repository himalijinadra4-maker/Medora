/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — BILLING & PAYMENTS (HADM-P1-019, HADM-P1-020)
 * Monitoring-focused financial oversight with search/filters across all tabs,
 * spacious structured View Details modals, and strict separation of Transaction Status vs Invoice Status.
 */

window.MedoraBillingPaymentsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'overview';
  let invSearch = '', invStatusFilter = 'All', invDeptFilter = 'All';
  let paySearch = '', payStatusFilter = 'All', payMethodFilter = 'All';
  let discSearch = '', refndSearch = '', rcptSearch = '';

  const fieldBox = (lbl, val) => `
    <div>
      <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:3px;">${lbl}</div>
      <div style="font-size:13px; color:var(--text-primary); font-weight:500;">${val || 'Not recorded'}</div>
    </div>
  `;

  function getInvoiceDisplayStatus(inv) {
    const out = Math.max(0, Number(inv.totalAmount) - Number(inv.paidAmount));
    if (out === 0) return 'Paid';
    if (Number(inv.paidAmount) > 0) return 'Partially Paid';
    return 'Unpaid';
  }

  function render(container, subTab) {
    if (subTab && ['overview', 'invoices', 'payments', 'discounts', 'refunds', 'receipts'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Billing & Payments</h1>
          <p class="page-subtitle">Administrative financial monitoring across departments. Cash drawer & cashier operations remain with Billing Officers.</p>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview">Billing Overview</button>
        <button class="tab-btn ${activeTab === 'invoices' ? 'active' : ''}" data-tab="invoices">Invoices (${state.invoices.length})</button>
        <button class="tab-btn ${activeTab === 'payments' ? 'active' : ''}" data-tab="payments">Payments (${state.payments.length})</button>
        <button class="tab-btn ${activeTab === 'discounts' ? 'active' : ''}" data-tab="discounts">Discounts & Tax</button>
        <button class="tab-btn ${activeTab === 'refunds' ? 'active' : ''}" data-tab="refunds">Refunds</button>
        <button class="tab-btn ${activeTab === 'receipts' ? 'active' : ''}" data-tab="receipts">Receipts</button>
      </div>

      <div id="billing-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeTab = btn.getAttribute('data-tab'); render(container); });
    });

    const el = document.getElementById('billing-tab-content');
    if (activeTab === 'overview') renderOverview(el, store, state);
    if (activeTab === 'invoices') renderInvoices(el, store, state);
    if (activeTab === 'payments') renderPayments(el, store, state);
    if (activeTab === 'discounts') renderDiscounts(el, store, state);
    if (activeTab === 'refunds') renderRefunds(el, store, state);
    if (activeTab === 'receipts') renderReceipts(el, store, state);
  }

  function renderOverview(el, store, state) {
    const fin = store.getFinancialSummary();
    const pendingRefunds = state.refunds.filter(r => r.status.includes('Pending')).length;
    const categories = ['Consultation Billing', 'Laboratory Billing', 'Imaging Billing', 'Pharmacy Billing', 'Admission Billing'];

    el.innerHTML = `
      <div class="card" style="padding:12px 16px; margin-bottom:14px; display:flex; gap:20px; flex-wrap:wrap; align-items:center; font-size:13px;">
        <span><strong>Total Invoiced:</strong> <span class="text-mono">${comp.formatCurrency(fin.totalInvoiced)}</span></span>
        <span style="color:var(--mint-text);"><strong>Successful Collections:</strong> <span class="text-mono">${comp.formatCurrency(fin.collectedRevenue)}</span></span>
        <span style="color:var(--warning-text);"><strong>Outstanding Bills:</strong> <span class="text-mono">${comp.formatCurrency(fin.outstandingAmount)}</span> (${fin.outstandingCount} open)</span>
        <span><strong>Pending Refunds:</strong> ${pendingRefunds}</span>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('billing')}<span>Category & Department Billing Summary</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Billing Category</th><th>Invoices</th><th>Total Billed</th><th>Collected</th><th>Outstanding</th></tr>
            </thead>
            <tbody>
              ${categories.map(cat => {
                const items = state.invoices.filter(i => i.category === cat);
                const tot = items.reduce((s, i) => s + i.totalAmount, 0);
                const paid = items.reduce((s, i) => s + i.paidAmount, 0);
                return `
                  <tr>
                    <td><strong>${cat}</strong></td>
                    <td>${items.length}</td>
                    <td class="text-mono">${comp.formatCurrency(tot)}</td>
                    <td class="text-mono">${comp.formatCurrency(paid)}</td>
                    <td class="text-mono">${comp.formatCurrency(Math.max(0, tot - paid))}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderInvoices(el, store, state) {
    const filtered = state.invoices.filter(i => {
      const pat = store.getPatient(i.patientId);
      const dispStatus = getInvoiceDisplayStatus(i);
      const q = invSearch.toLowerCase();
      if (q && !i.id.toLowerCase().includes(q) && !(pat && (pat.name.toLowerCase().includes(q) || pat.mrn.toLowerCase().includes(q)))) return false;
      if (invStatusFilter !== 'All' && dispStatus !== invStatusFilter && i.status !== invStatusFilter) return false;
      if (invDeptFilter !== 'All' && i.departmentId !== invDeptFilter) return false;
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="inv-search" placeholder="Search invoice #, patient or MRN..." value="${invSearch}" />
        </div>
        <select class="form-control" id="inv-dept-filter" style="max-width:190px;">
          <option value="All">All Departments</option>
          ${state.departments.map(d => `<option value="${d.id}" ${invDeptFilter === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
        </select>
        <select class="form-control" id="inv-status-filter" style="max-width:180px;">
          <option value="All">All Statuses</option>
          <option value="Paid" ${invStatusFilter === 'Paid' ? 'selected' : ''}>Paid</option>
          <option value="Partially Paid" ${invStatusFilter === 'Partially Paid' ? 'selected' : ''}>Partially Paid</option>
          <option value="Unpaid" ${invStatusFilter === 'Unpaid' ? 'selected' : ''}>Unpaid</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-inv-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Patient</th>
                <th>Department</th>
                <th>Date</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Outstanding</th>
                <th>Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(i => {
                const pat = store.getPatient(i.patientId);
                const dept = store.getDepartment(i.departmentId);
                const out = Math.max(0, i.totalAmount - i.paidAmount);
                const dispStatus = getInvoiceDisplayStatus(i);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${i.id}</td>
                    <td><strong>${pat ? pat.name : i.patientId}</strong></td>
                    <td>${dept ? dept.name : i.departmentId}</td>
                    <td class="text-mono" style="font-size:12px;">${i.date}</td>
                    <td class="text-mono">${comp.formatCurrency(i.totalAmount)}</td>
                    <td class="text-mono">${comp.formatCurrency(i.paidAmount)}</td>
                    <td class="text-mono">${comp.formatCurrency(out)}</td>
                    <td><span class="badge ${dispStatus === 'Paid' ? 'badge-success' : (dispStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical')}">${dispStatus}</span></td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-inv" data-id="${i.id}">View Details</button></td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center; padding:18px; color:var(--text-muted);">No matching invoices found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('inv-search')?.addEventListener('input', (e) => {
      invSearch = e.target.value; renderInvoices(el, store, store.getState());
      const s = document.getElementById('inv-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('inv-dept-filter')?.addEventListener('change', (e) => { invDeptFilter = e.target.value; renderInvoices(el, store, store.getState()); });
    document.getElementById('inv-status-filter')?.addEventListener('change', (e) => { invStatusFilter = e.target.value; renderInvoices(el, store, store.getState()); });
    document.getElementById('btn-inv-clear')?.addEventListener('click', () => { invSearch = ''; invDeptFilter = 'All'; invStatusFilter = 'All'; renderInvoices(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-inv').forEach(btn => {
      btn.addEventListener('click', () => {
        const inv = state.invoices.find(x => x.id === btn.getAttribute('data-id'));
        if (!inv) return;
        const pat = store.getPatient(inv.patientId);
        const dept = store.getDepartment(inv.departmentId);
        const dispStatus = getInvoiceDisplayStatus(inv);
        const out = Math.max(0, inv.totalAmount - inv.paidAmount);
        const linkedPays = state.payments.filter(p => p.invoiceId === inv.id);
        const linkedDisc = state.discountsAndTax.find(d => d.invoiceId === inv.id);
        const discAmt = linkedDisc ? Number(linkedDisc.discountAmount || 0) : 0;
        const taxAmt = linkedDisc ? Number(linkedDisc.taxAmount || 0) : 0;
        const subTotal = Number(inv.totalAmount) + discAmt - taxAmt;

        comp.openModal({
          title: `Invoice Details — ${inv.id}`,
          width: '680px',
          bodyHtml: `
            <div style="padding:6px; display:grid; gap:18px;">
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Patient & Invoice Information</div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
                  ${fieldBox('Invoice Number', `<span class="text-mono">${inv.id}</span>`)}
                  ${fieldBox('Invoice Status', `<span class="badge ${dispStatus === 'Paid' ? 'badge-success' : (dispStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical')}">${dispStatus}</span>`)}
                  ${fieldBox('Patient Name', pat ? pat.name : inv.patientId)}
                  ${fieldBox('Hospital MRN / Medora ID', `<span class="text-mono">${pat ? `${pat.mrn} · ${pat.medoraHealthId}` : inv.patientId}</span>`)}
                  ${fieldBox('Billing Category', inv.category)}
                  ${fieldBox('Department', dept ? dept.name : inv.departmentId)}
                  ${fieldBox('Invoice Date', `<span class="text-mono">${inv.date}</span>`)}
                  ${fieldBox('Pricing Lock', inv.finalized ? 'Finalized (Historical pricing locked)' : 'Draft')}
                </div>
              </div>

              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Itemized Service Breakdown</div>
                <div class="table-wrapper">
                  <table class="table">
                    <thead><tr><th>Service Description</th><th>Qty</th><th>Unit Rate</th><th>Amount</th></tr></thead>
                    <tbody>
                      <tr>
                        <td><strong>${inv.category} — Standard Facility Charge</strong></td>
                        <td>1</td>
                        <td class="text-mono">${comp.formatCurrency(subTotal)}</td>
                        <td class="text-mono">${comp.formatCurrency(subTotal)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Financial Summary</div>
                <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px;">
                  ${fieldBox('Subtotal', `<span class="text-mono">${comp.formatCurrency(subTotal)}</span>`)}
                  ${fieldBox('Discount', `<span class="text-mono">${comp.formatCurrency(discAmt)}</span>`)}
                  ${fieldBox('Tax', `<span class="text-mono">${comp.formatCurrency(taxAmt)}</span>`)}
                  ${fieldBox('Final Invoice Amount', `<strong class="text-mono">${comp.formatCurrency(inv.totalAmount)}</strong>`)}
                  ${fieldBox('Total Paid', `<span class="text-mono">${comp.formatCurrency(inv.paidAmount)}</span>`)}
                  ${fieldBox('Outstanding Balance', `<strong class="text-mono">${comp.formatCurrency(out)}</strong>`)}
                </div>
              </div>

              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); margin-bottom:8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Payment History (${linkedPays.length})</div>
                ${linkedPays.length ? `
                  <div class="table-wrapper">
                    <table class="table">
                      <thead><tr><th>Payment Ref</th><th>Method</th><th>Date</th><th>Amount</th><th>Tx Status</th></tr></thead>
                      <tbody>
                        ${linkedPays.map(p => {
                          const txStatus = p.status === 'Partial Payment' ? 'Successful' : p.status;
                          return `
                            <tr>
                              <td class="text-mono" style="font-size:12px;">${p.ref}</td>
                              <td>${p.method}</td>
                              <td class="text-mono" style="font-size:12px;">${p.date}</td>
                              <td class="text-mono">${comp.formatCurrency(p.amount)}</td>
                              <td><span class="badge ${txStatus === 'Successful' ? 'badge-success' : 'badge-critical'}">${txStatus}</span></td>
                            </tr>
                          `;
                        }).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : `<div class="text-sub">No payment transactions recorded yet.</div>`}
              </div>
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-inv">${icons.get('download')} Download Invoice</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>
          `,
          onMount: () => {
            document.getElementById('btn-dl-inv')?.addEventListener('click', () => {
              const blob = new Blob([`MEDORA INVOICE SUMMARY\nInvoice: ${inv.id}\nPatient: ${pat ? pat.name : inv.patientId}\nTotal: ${comp.formatCurrency(inv.totalAmount)}\nPaid: ${comp.formatCurrency(inv.paidAmount)}\nOutstanding: ${comp.formatCurrency(out)}\nStatus: ${dispStatus}`], { type: 'text/plain;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a'); a.href = url; a.download = `${inv.id}.txt`; a.click(); URL.revokeObjectURL(url);
              comp.showToast(`Downloaded invoice ${inv.id}.`);
            });
          }
        });
      });
    });
  }

  function renderPayments(el, store, state) {
    const methods = ['All', ...new Set(state.payments.map(p => p.method))];
    const filtered = state.payments.filter(p => {
      const pat = store.getPatient(p.patientId);
      const txStatus = p.status === 'Partial Payment' ? 'Successful' : p.status;
      const q = paySearch.toLowerCase();
      if (q && !p.ref.toLowerCase().includes(q) && !p.invoiceId.toLowerCase().includes(q) && !(pat && pat.name.toLowerCase().includes(q))) return false;
      if (payStatusFilter !== 'All' && txStatus !== payStatusFilter) return false;
      if (payMethodFilter !== 'All' && p.method !== payMethodFilter) return false;
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="pay-search" placeholder="Search payment ref, invoice or patient..." value="${paySearch}" />
        </div>
        <select class="form-control" id="pay-method" style="max-width:180px;">
          ${methods.map(m => `<option value="${m}" ${payMethodFilter === m ? 'selected' : ''}>${m === 'All' ? 'All Methods' : m}</option>`).join('')}
        </select>
        <select class="form-control" id="pay-status" style="max-width:180px;">
          <option value="All">All Tx Statuses</option>
          <option value="Successful" ${payStatusFilter === 'Successful' ? 'selected' : ''}>Successful</option>
          <option value="Pending" ${payStatusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="Failed" ${payStatusFilter === 'Failed' ? 'selected' : ''}>Failed</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-pay-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('billing')}<span>Payment Transaction Monitoring (${filtered.length})</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr><th>Payment Ref</th><th>Invoice #</th><th>Patient</th><th>Method</th><th>Amount</th><th>Date</th><th>Tx Status</th><th style="text-align:right;">Action</th></tr>
            </thead>
            <tbody>
              ${filtered.map(p => {
                const pat = store.getPatient(p.patientId);
                const txStatus = p.status === 'Partial Payment' ? 'Successful' : p.status;
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${p.ref}</td>
                    <td class="text-mono" style="font-size:12px;">${p.invoiceId}</td>
                    <td>${pat ? pat.name : p.patientId}</td>
                    <td>${p.method}</td>
                    <td class="text-mono">${comp.formatCurrency(p.amount)}</td>
                    <td class="text-mono" style="font-size:12px;">${p.date}</td>
                    <td><span class="badge ${txStatus === 'Successful' ? 'badge-success' : (txStatus === 'Failed' ? 'badge-critical' : 'badge-warning')}">${txStatus}</span></td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-pay" data-ref="${p.ref}">View Details</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('pay-search')?.addEventListener('input', (e) => {
      paySearch = e.target.value; renderPayments(el, store, store.getState());
      const s = document.getElementById('pay-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('pay-method')?.addEventListener('change', (e) => { payMethodFilter = e.target.value; renderPayments(el, store, store.getState()); });
    document.getElementById('pay-status')?.addEventListener('change', (e) => { payStatusFilter = e.target.value; renderPayments(el, store, store.getState()); });
    document.getElementById('btn-pay-clear')?.addEventListener('click', () => { paySearch = ''; payMethodFilter = 'All'; payStatusFilter = 'All'; renderPayments(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-pay').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = state.payments.find(x => x.ref === btn.getAttribute('data-ref'));
        if (!p) return;
        const pat = store.getPatient(p.patientId);
        const inv = state.invoices.find(i => i.id === p.invoiceId);
        const txStatus = p.status === 'Partial Payment' ? 'Successful' : p.status;
        const out = inv ? Math.max(0, inv.totalAmount - inv.paidAmount) : 0;
        const rcpt = state.receipts.find(r => r.paymentRef === p.ref);

        comp.openModal({
          title: `Payment Transaction Detail — ${p.ref}`,
          width: '600px',
          bodyHtml: `
            <div style="padding:6px; display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Payment Reference', `<span class="text-mono">${p.ref}</span>`)}
              ${fieldBox('Transaction Status', `<span class="badge ${txStatus === 'Successful' ? 'badge-success' : 'badge-critical'}">${txStatus}</span>`)}
              ${fieldBox('Invoice Number', `<span class="text-mono">${p.invoiceId}</span>`)}
              ${fieldBox('Patient Name / MRN', pat ? `${pat.name} (${pat.mrn})` : p.patientId)}
              ${fieldBox('Payment Method', p.method)}
              ${fieldBox('Payment Amount', `<strong class="text-mono">${comp.formatCurrency(p.amount)}</strong>`)}
              ${fieldBox('Payment Date', `<span class="text-mono">${p.date}</span>`)}
              ${fieldBox('Receipt Reference', rcpt ? `<span class="text-mono">${rcpt.id}</span>` : 'Not generated')}
              ${fieldBox('Total Invoice Amount', inv ? comp.formatCurrency(inv.totalAmount) : 'Not recorded')}
              ${fieldBox('Remaining Invoice Balance', inv ? comp.formatCurrency(out) : 'Not recorded')}
              ${txStatus === 'Failed' ? `<div style="grid-column:1 / -1;">${fieldBox('Failure Reason', p.failureReason || 'Gateway authorization declined (failed payments excluded from collections)')}</div>` : ''}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderDiscounts(el, store, state) {
    const filtered = state.discountsAndTax.filter(d => !discSearch || d.id.toLowerCase().includes(discSearch.toLowerCase()) || d.invoiceId.toLowerCase().includes(discSearch.toLowerCase()) || d.type.toLowerCase().includes(discSearch.toLowerCase()));
    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="disc-search" placeholder="Search discount ID, invoice or type..." value="${discSearch}" />
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-disc-clear">Clear</button>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('fileText')}<span>Discounts & Tax Activity</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>ID</th><th>Invoice #</th><th>Type</th><th>Discount</th><th>Tax</th><th>Approved By</th><th>Date</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>
              ${filtered.map(d => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${d.id}</td>
                  <td class="text-mono" style="font-size:12px;">${d.invoiceId}</td>
                  <td>${d.type}</td>
                  <td class="text-mono">${comp.formatCurrency(d.discountAmount)}</td>
                  <td class="text-mono">${comp.formatCurrency(d.taxAmount)}</td>
                  <td>${d.approvedBy}</td>
                  <td class="text-mono" style="font-size:12px;">${d.date}</td>
                  <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-disc" data-id="${d.id}">View Details</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('disc-search')?.addEventListener('input', (e) => {
      discSearch = e.target.value; renderDiscounts(el, store, store.getState());
      const s = document.getElementById('disc-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('btn-disc-clear')?.addEventListener('click', () => { discSearch = ''; renderDiscounts(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-disc').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.discountsAndTax.find(x => x.id === btn.getAttribute('data-id'));
        if (!d) return;
        const inv = state.invoices.find(i => i.id === d.invoiceId);
        const pat = inv ? store.getPatient(inv.patientId) : null;
        comp.openModal({
          title: `Discount & Tax Detail — ${d.id}`,
          width: '580px',
          bodyHtml: `
            <div style="padding:6px; display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Discount Reference', `<span class="text-mono">${d.id}</span>`)}
              ${fieldBox('Invoice Reference', `<span class="text-mono">${d.invoiceId}</span>`)}
              ${fieldBox('Patient Identifier', pat ? `${pat.name} (${pat.mrn})` : 'Not recorded')}
              ${fieldBox('Discount Type', d.type)}
              ${fieldBox('Discount Amount', comp.formatCurrency(d.discountAmount))}
              ${fieldBox('Tax Rate / Amount', `${state.hospitalProfile.billingRules.taxRatePercent}% · ${comp.formatCurrency(d.taxAmount)}`)}
              ${fieldBox('Final Invoice Amount', inv ? comp.formatCurrency(inv.totalAmount) : 'Not recorded')}
              ${fieldBox('Approved By', d.approvedBy)}
              ${fieldBox('Approval Status', '<span class="badge badge-success">Approved</span>')}
              ${fieldBox('Date', `<span class="text-mono">${d.date}</span>`)}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderRefunds(el, store, state) {
    const filtered = state.refunds.filter(r => !refndSearch || r.id.toLowerCase().includes(refndSearch.toLowerCase()) || r.invoiceId.toLowerCase().includes(refndSearch.toLowerCase()));
    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="refnd-search" placeholder="Search refund ID or invoice #..." value="${refndSearch}" />
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-refnd-clear">Clear</button>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('refresh')}<span>Refund Requests Monitoring</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Refund ID</th><th>Invoice #</th><th>Patient</th><th>Amount</th><th>Reason</th><th>Status</th><th>Date</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>
              ${filtered.map(r => {
                const pat = store.getPatient(r.patientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${r.id}</td>
                    <td class="text-mono" style="font-size:12px;">${r.invoiceId}</td>
                    <td>${pat ? pat.name : r.patientId}</td>
                    <td class="text-mono">${comp.formatCurrency(r.amount)}</td>
                    <td>${r.reason}</td>
                    <td><span class="badge ${r.status === 'Completed' ? 'badge-success' : 'badge-warning'}">${r.status}</span></td>
                    <td class="text-mono" style="font-size:12px;">${r.date}</td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-refnd" data-id="${r.id}">View Details</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('refnd-search')?.addEventListener('input', (e) => {
      refndSearch = e.target.value; renderRefunds(el, store, store.getState());
      const s = document.getElementById('refnd-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('btn-refnd-clear')?.addEventListener('click', () => { refndSearch = ''; renderRefunds(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-refnd').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = state.refunds.find(x => x.id === btn.getAttribute('data-id'));
        if (!r) return;
        const pat = store.getPatient(r.patientId);
        comp.openModal({
          title: `Refund Request — ${r.id}`,
          width: '480px',
          bodyHtml: `<div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">${fieldBox('Invoice', r.invoiceId)}${fieldBox('Patient', pat ? pat.name : r.patientId)}${fieldBox('Amount', comp.formatCurrency(r.amount))}${fieldBox('Status', r.status)}<div style="grid-column:1 / -1;">${fieldBox('Reason', r.reason)}</div>${fieldBox('Date', r.date)}</div>`,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderReceipts(el, store, state) {
    const filtered = state.receipts.filter(r => !rcptSearch || r.id.toLowerCase().includes(rcptSearch.toLowerCase()) || r.paymentRef.toLowerCase().includes(rcptSearch.toLowerCase()));
    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="rcpt-search" placeholder="Search receipt # or payment ref..." value="${rcptSearch}" />
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-rcpt-clear">Clear</button>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('fileText')}<span>Receipt Records</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Receipt #</th><th>Payment Ref</th><th>Invoice #</th><th>Patient</th><th>Amount</th><th>Date</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>
              ${filtered.map(r => {
                const pat = store.getPatient(r.patientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${r.id}</td>
                    <td class="text-mono" style="font-size:12px;">${r.paymentRef}</td>
                    <td class="text-mono" style="font-size:12px;">${r.invoiceId}</td>
                    <td>${pat ? pat.name : r.patientId}</td>
                    <td class="text-mono">${comp.formatCurrency(r.amount)}</td>
                    <td class="text-mono" style="font-size:12px;">${r.date}</td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-rcpt" data-id="${r.id}">View Details</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('rcpt-search')?.addEventListener('input', (e) => {
      rcptSearch = e.target.value; renderReceipts(el, store, store.getState());
      const s = document.getElementById('rcpt-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('btn-rcpt-clear')?.addEventListener('click', () => { rcptSearch = ''; renderReceipts(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-rcpt').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = state.receipts.find(x => x.id === btn.getAttribute('data-id'));
        if (!r) return;
        const pat = store.getPatient(r.patientId);
        comp.openModal({
          title: `Receipt Record — ${r.id}`,
          width: '480px',
          bodyHtml: `<div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">${fieldBox('Receipt #', r.id)}${fieldBox('Payment Ref', r.paymentRef)}${fieldBox('Invoice #', r.invoiceId)}${fieldBox('Patient', pat ? pat.name : r.patientId)}${fieldBox('Amount', comp.formatCurrency(r.amount))}${fieldBox('Date', r.date)}</div>`,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  return { render };
})();
