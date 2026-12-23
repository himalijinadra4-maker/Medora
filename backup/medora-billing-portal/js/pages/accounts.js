/**
 * MEDORA BILLING PORTAL — ACCOUNTS (BILL-P1-010, BILL-P1-011, BILL-P1-012)
 * Tabs: Accounts Receivable, Accounts Payable, Patient Credit & Outstanding, Aging Report.
 */

window.AccountsPage = (function() {
  'use strict';

  let activeTab = 'ar'; // 'ar' | 'ap' | 'credit' | 'aging'
  let apSubView = 'invoices'; // 'invoices' | 'schedule' | 'history'
  let searchQuery = '';
  let arCategoryFilter = 'all';
  let apStatusFilter = 'all';
  let agingBucketFilter = 'all'; // 'all' | 'current' | '1_30' | '31_60' | '61_plus'
  let agingAsOfDate = '';

  function render(container, params = {}) {
    if (params && params.tab && ['ar', 'ap', 'credit', 'aging'].includes(params.tab)) {
      activeTab = params.tab;
    }
    if (!agingAsOfDate) agingAsOfDate = MedoraData.today;

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const arInvoices = MedoraStore.getFacilityRecords(state.invoices).filter(i => i.status !== 'Cancelled' && i.status !== 'Draft' && i.outstandingBalance > 0);
    const standaloneInsAr = MedoraStore.getFacilityRecords(state.insuranceClaims).filter(c => ['Approved', 'Partially Approved'].includes(c.status) && c.outstandingBalance > 0 &&
      (!c.admissionId || c.invoiceId));
    const totalArItems = arInvoices.filter(i => MedoraStore.getPatientPayable(i) > 0).length + standaloneInsAr.length;

    const apList = state.accountsPayable;
    const patients = MedoraStore.getFacilityRecords(state.patients);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Accounts</h1>
          <p class="page-subtitle">Accounts Receivable (patient & approved insurance), Accounts Payable (vendor invoices), patient credit, and aging analysis.</p>
        </div>
        <div class="page-actions">
          ${activeTab === 'ap' ? `<button type="button" class="btn btn-primary btn-sm" onclick="AccountsPage.openVendorInvoiceModal()">${ic('plus')} Add Supplier Invoice</button>` : ''}
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'ar' ? 'active' : ''}" onclick="AccountsPage.switchTab('ar')">Accounts Receivable <span class="tab-count">${totalArItems}</span></button>
        <button class="tab-btn ${activeTab === 'ap' ? 'active' : ''}" onclick="AccountsPage.switchTab('ap')">Accounts Payable <span class="tab-count">${apList.length}</span></button>
        <button class="tab-btn ${activeTab === 'credit' ? 'active' : ''}" onclick="AccountsPage.switchTab('credit')">Patient Credit & Outstanding <span class="tab-count">${patients.length}</span></button>
        <button class="tab-btn ${activeTab === 'aging' ? 'active' : ''}" onclick="AccountsPage.switchTab('aging')">Aging Report</button>
      </div>

      ${renderSubControls(ic, esc)}

      <div class="table-wrapper">
        <div class="table-responsive">
          ${renderBody(arInvoices, standaloneInsAr, apList, patients, state, fmt, esc, ic)}
        </div>
      </div>
    `;

    const sInp = container.querySelector('#acc-search');
    if (sInp) sInp.oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    const arCat = container.querySelector('#acc-ar-cat');
    if (arCat) arCat.onchange = (e) => { arCategoryFilter = e.target.value; render(container); };
    const apSt = container.querySelector('#acc-ap-status');
    if (apSt) apSt.onchange = (e) => { apStatusFilter = e.target.value; render(container); };
    const asOf = container.querySelector('#acc-aging-date');
    if (asOf) asOf.onchange = (e) => { agingAsOfDate = e.target.value || MedoraData.today; render(container); };
  }

  function renderSubControls(ic, esc) {
    if (activeTab === 'ar') {
      return `
        <div class="filter-bar">
          <div class="search-input-wrapper">
            <span class="search-icon">${ic('search')}</span>
            <input type="text" class="form-control" id="acc-search" placeholder="Search invoice #, claim #, patient or insurer..." value="${esc(searchQuery)}" />
          </div>
          <select class="form-control" id="acc-ar-cat" style="width:auto; min-width:170px;">
            <option value="all" ${arCategoryFilter === 'all' ? 'selected' : ''}>All Receivables</option>
            <option value="patient" ${arCategoryFilter === 'patient' ? 'selected' : ''}>Patient Invoices</option>
            <option value="insurance" ${arCategoryFilter === 'insurance' ? 'selected' : ''}>Approved Insurance</option>
          </select>
        </div>
      `;
    }
    if (activeTab === 'ap') {
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn ${apSubView === 'invoices' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="AccountsPage.switchApSubView('invoices')">Supplier Invoices</button>
            <button type="button" class="btn ${apSubView === 'schedule' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="AccountsPage.switchApSubView('schedule')">Payment Schedule</button>
            <button type="button" class="btn ${apSubView === 'history' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="AccountsPage.switchApSubView('history')">Payment History</button>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <input type="text" class="form-control" id="acc-search" placeholder="Search vendor or invoice ref..." value="${esc(searchQuery)}" style="width:220px;" />
            ${apSubView === 'invoices' ? `
              <select class="form-control" id="acc-ap-status" style="width:auto;">
                <option value="all" ${apStatusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                <option value="Due" ${apStatusFilter === 'Due' ? 'selected' : ''}>Due</option>
                <option value="Partially Paid" ${apStatusFilter === 'Partially Paid' ? 'selected' : ''}>Partially Paid</option>
                <option value="Paid" ${apStatusFilter === 'Paid' ? 'selected' : ''}>Paid</option>
              </select>
            ` : ''}
          </div>
        </div>
      `;
    }
    if (activeTab === 'aging') {
      return `
        <div class="filter-bar">
          <div style="display:flex; gap:8px; align-items:center;">
            <label style="font-size:12px; font-weight:600; color:var(--text-secondary);">As-of Date:</label>
            <input type="date" class="form-control" id="acc-aging-date" value="${esc(agingAsOfDate)}" style="width:auto;" />
            ${agingBucketFilter !== 'all' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="AccountsPage.setAgingBucket('all')">Show All Buckets</button>` : ''}
          </div>
        </div>
      `;
    }
    return '';
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`accounts?tab=${tab}`);
  }

  function switchApSubView(view) {
    apSubView = view;
    MedoraRouter.handleRouteChange();
  }

  function setAgingBucket(bucket) {
    agingBucketFilter = bucket;
    MedoraRouter.handleRouteChange();
  }

  function renderBody(arInvoices, standaloneInsAr, apList, patients, state, fmt, esc, ic) {
    const q = searchQuery.toLowerCase().trim();

    if (activeTab === 'ar') {
      const invRows = (arCategoryFilter === 'all' || arCategoryFilter === 'patient')
        ? arInvoices.filter(i => MedoraStore.getPatientPayable(i) > 0 && (!q || i.id.toLowerCase().includes(q) || i.patientName.toLowerCase().includes(q)))
        : [];
      const insRows = (arCategoryFilter === 'all' || arCategoryFilter === 'insurance')
        ? standaloneInsAr.filter(c => !q || c.id.toLowerCase().includes(q) || c.patientName.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q))
        : [];

      return `
        <table class="table">
          <thead><tr><th>Reference</th><th>Debtor / Patient</th><th>Category & Claim Link</th><th>Due Date</th><th>Total</th><th>Paid</th><th>Receivable</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            ${invRows.length === 0 && insRows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No matching receivable records.</td></tr>` : ''}
            ${invRows.map(i => {
              const linkedClaim = state.insuranceClaims.find(c => c.invoiceId === i.id);
              const isOverdue = i.dueDate && i.dueDate < MedoraData.today;
              return `
                <tr>
                  <td class="text-mono semibold">${esc(i.id)}</td>
                  <td>${MedoraComponents.renderPatientNameLink(i.patientName, i.patientId)}</td>
                  <td>Patient Invoice (${esc(i.invoiceType)})${linkedClaim ? `<br/><span class="text-sub">Claim ${esc(linkedClaim.id)}: ${esc(linkedClaim.status)}</span>` : ''}</td>
                  <td>${esc(i.dueDate || '-')}</td>
                  <td class="amount-cell">${fmt(i.totalAmount)}</td>
                  <td class="amount-cell">${fmt(i.paidAmount)}</td>
                  <td class="amount-cell">${fmt(MedoraStore.getPatientPayable(i))}</td>
                  <td>${MedoraComponents.renderBadge(isOverdue ? 'Overdue' : i.status)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(i.patientId)}')">${ic('eye')}</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${i.id}')">View Invoice</button>
                      <button type="button" class="btn btn-primary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal('${i.id}')">Collect</button>
                      ${linkedClaim ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InsuranceClaimsPage.openClaimDetailModal('${linkedClaim.id}')">View Claim</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
            ${insRows.map(c => `
              <tr>
                <td class="text-mono semibold">${esc(c.id)}</td>
                <td>${esc(c.provider)}<br/><span class="text-sub">${esc(c.patientName)}</span></td>
                <td>Approved Insurance Receivable<br/><span class="text-sub">${esc(c.invoiceId)}</span></td>
                <td>-</td>
                <td class="amount-cell">${fmt(c.approvedAmount)}</td>
                <td class="amount-cell">${fmt(c.settledAmount || 0)}</td>
                <td class="amount-cell">${fmt(c.outstandingBalance)}</td>
                <td>${MedoraComponents.renderBadge(c.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(c.patientId)}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="InsuranceClaimsPage.openClaimDetailModal('${c.id}')">View Claim</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="InsuranceClaimsPage.openSettlementModal('${c.id}')">Record Settlement</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'ap') {
      if (apSubView === 'invoices') {
        const rows = apList.filter(a => {
          if (apStatusFilter !== 'all' && a.status !== apStatusFilter) return false;
          if (q && !a.vendorName.toLowerCase().includes(q) && !a.invoiceRef.toLowerCase().includes(q) && !a.id.toLowerCase().includes(q)) return false;
          return true;
        });
        return `
          <table class="table">
            <thead><tr><th>AP ID</th><th>Vendor Name</th><th>Supplier Invoice</th><th>Category</th><th>Due Date</th><th>Payable</th><th>Paid</th><th>Outstanding</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="10" style="text-align:center; padding:24px;">No supplier invoices match filters.</td></tr>` : rows.map(a => `
                <tr>
                  <td class="text-mono semibold">${esc(a.id)}</td>
                  <td><strong>${esc(a.vendorName)}</strong></td>
                  <td class="text-mono">${esc(a.invoiceRef)}</td>
                  <td>${esc(a.category)}</td>
                  <td>${esc(a.dueDate)}</td>
                  <td class="amount-cell">${fmt(a.payableAmount)}</td>
                  <td class="amount-cell">${fmt(a.amountPaid)}</td>
                  <td class="amount-cell">${fmt(a.outstandingAmount)}</td>
                  <td>${MedoraComponents.renderBadge(a.status)}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" title="View Supplier Invoice Details" onclick="AccountsPage.openSupplierDetailModal('${a.id}')">${ic('eye')}</button>
                      ${a.outstandingAmount > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="AccountsPage.openVendorPaymentModal('${a.id}')">Pay Vendor</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      }

      if (apSubView === 'schedule') {
        const rows = apList.filter(a => !q || a.vendorName.toLowerCase().includes(q) || a.invoiceRef.toLowerCase().includes(q));
        return `
          <table class="table">
            <thead><tr><th>Vendor Name</th><th>Supplier Invoice</th><th>Invoice Date</th><th>Due Date</th><th>Outstanding</th><th>Scheduled Date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${rows.map(a => {
                const schedStatus = a.outstandingAmount === 0 ? 'Paid' : (a.dueDate < MedoraData.today ? 'Overdue' : a.status);
                return `
                  <tr>
                    <td><strong>${esc(a.vendorName)}</strong></td>
                    <td class="text-mono">${esc(a.invoiceRef)}</td>
                    <td>${esc(a.invoiceDate)}</td>
                    <td>${esc(a.dueDate)}</td>
                    <td class="amount-cell">${fmt(a.outstandingAmount)}</td>
                    <td>${esc(a.scheduledDate || 'Not Scheduled')}</td>
                    <td>${MedoraComponents.renderBadge(schedStatus)}</td>
                    <td>
                      ${a.outstandingAmount > 0 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="AccountsPage.openSchedulePaymentModal('${a.id}')">${a.scheduledDate ? 'Reschedule' : 'Schedule'}</button>` : '-'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      }

      // Vendor Payment History
      const vPays = (state.vendorPayments || []).filter(v => !q || v.vendorName.toLowerCase().includes(q) || v.invoiceRef.toLowerCase().includes(q));
      return `
        <table class="table">
          <thead><tr><th>Payment Ref</th><th>Vendor Name</th><th>Supplier Invoice</th><th>Amount</th><th>Method</th><th>Date</th><th>Recorded By</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${vPays.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No vendor payments recorded.</td></tr>` : vPays.map(v => `
              <tr>
                <td class="text-mono semibold">${esc(v.id)}</td>
                <td><strong>${esc(v.vendorName)}</strong></td>
                <td class="text-mono">${esc(v.invoiceRef)}</td>
                <td class="amount-cell">${fmt(v.amount)}</td>
                <td>${esc(v.method)}</td>
                <td>${esc(v.date)}</td>
                <td>${esc(v.recordedBy)}</td>
                <td>${MedoraComponents.renderBadge(v.status)}</td>
                <td><button type="button" class="btn btn-secondary btn-sm" onclick="AccountsPage.openSupplierDetailModal('${v.apId}')">View Details</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'credit') {
      return `
        <table class="table">
          <thead><tr><th>Patient</th><th>Medora ID</th><th>Finalized Invoiced</th><th>Total Paid</th><th>Outstanding</th><th>Credit</th><th>Next Due Date</th><th>Status</th><th>Last Reminder</th><th>Actions</th></tr></thead>
          <tbody>
            ${patients.map(p => {
              const sum = MedoraStore.getPatientFinancialSummary(p.id);
              const credit = Math.max(0, sum.totalPaid - sum.totalInvoiced);
              const openInvs = state.invoices.filter(i => i.patientId === p.id && i.status !== 'Cancelled' && i.status !== 'Draft' && i.outstandingBalance > 0);
              const nextDue = openInvs.length > 0 ? openInvs.map(i => i.dueDate).sort()[0] : '-';
              const colStatus = sum.outstandingBalance > 0 ? (nextDue !== '-' && nextDue < MedoraData.today ? 'Overdue' : 'Outstanding') : 'Settled';
              return `
                <tr>
                  <td>${MedoraComponents.renderPatientNameLink(p.name, p.id)}</td>
                  <td class="text-mono">${esc(p.universalMedoraId || p.temporaryPatientId || p.id)}</td>
                  <td class="amount-cell">${fmt(sum.totalInvoiced)}</td>
                  <td class="amount-cell">${fmt(sum.totalPaid)}</td>
                  <td class="amount-cell">${fmt(sum.outstandingBalance)}</td>
                  <td class="amount-cell">${fmt(credit)}</td>
                  <td>${esc(nextDue)}</td>
                  <td>${MedoraComponents.renderBadge(colStatus)}</td>
                  <td class="text-sub">${esc(p.lastReminder || 'None')}</td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(p.id)}')">${ic('eye')}</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="AccountsPage.openPatientBalanceModal('${p.id}')">View Balance</button>
                      ${sum.outstandingBalance > 0 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="AccountsPage.sendReminder('${p.id}')">Send Reminder</button>` : ''}
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    // Aging Report (Non-overlapping: Current <= 0, 1-30, 31-60, 61+)
    const buckets = { current: 0, d1_30: 0, d31_60: 0, d61_plus: 0 };
    const asOfMs = new Date(agingAsOfDate || MedoraData.today).getTime();
    const agingRows = [];

    MedoraStore.getFacilityRecords(state.invoices).forEach(i => {
      if (!i.dueDate || !i.date || i.date > agingAsOfDate || ['Draft', 'Credited'].includes(i.status) ||
        (i.status === 'Cancelled' && (!i.cancelledAt || i.cancelledAt.slice(0, 10) <= agingAsOfDate))) return;
      const paidToDate = state.payments.filter(p => p.invoiceId === i.id && p.date?.slice(0, 10) <= agingAsOfDate &&
        (p.status === 'Paid' || p.status === 'Voided' && p.voidedAt?.slice(0, 10) > agingAsOfDate)).reduce((sum, p) => sum + p.amount, 0);
      const appliedToDate = state.advanceApplications.filter(a => a.invoiceId === i.id && a.date.slice(0, 10) <= agingAsOfDate).reduce((sum, a) => sum + a.amount, 0);
      const creditsToDate = state.invoices.filter(n => n.referenceInvoiceId === i.id && n.invoiceType === 'Credit Note' && n.date <= agingAsOfDate)
        .reduce((sum, n) => sum + (n.items[0]?.total || 0), 0);
      const balance = MedoraStore.roundMoney(Math.max(0, i.totalAmount - paidToDate - appliedToDate - creditsToDate));
      if (!balance) return;
      const dueMs = new Date(i.dueDate).getTime();
      const diffDays = Math.floor((asOfMs - dueMs) / (1000 * 60 * 60 * 24));
      let bucket = 'current';
      if (diffDays <= 0) { buckets.current += balance; bucket = 'current'; }
      else if (diffDays <= 30) { buckets.d1_30 += balance; bucket = '1_30'; }
      else if (diffDays <= 60) { buckets.d31_60 += balance; bucket = '31_60'; }
      else { buckets.d61_plus += balance; bucket = '61_plus'; }

      agingRows.push({
        bucket,
        debtor: i.patientName,
        patientId: i.patientId,
        ref: i.id,
        category: `Patient Invoice (${i.invoiceType})`,
        dueDate: i.dueDate,
        daysOverdue: Math.max(0, diffDays),
        amount: balance,
        status: diffDays > 0 ? 'Overdue' : 'Current'
      });
    });

    const filteredAging = agingRows.filter(r => agingBucketFilter === 'all' || r.bucket === agingBucketFilter);

    return `
      <div style="padding:18px;">
        <div class="summary-row-grid">
          <div class="compact-kpi-box" style="cursor:pointer; ${agingBucketFilter === 'current' ? 'border-color:var(--primary-btn);' : ''}" onclick="AccountsPage.setAgingBucket('current')">
            <div class="compact-kpi-label">Current (Not Yet Due)</div>
            <div class="compact-kpi-value">${fmt(buckets.current)}</div>
            <div class="compact-kpi-sub">Click to filter</div>
          </div>
          <div class="compact-kpi-box" style="cursor:pointer; ${agingBucketFilter === '1_30' ? 'border-color:var(--primary-btn);' : ''}" onclick="AccountsPage.setAgingBucket('1_30')">
            <div class="compact-kpi-label">1 – 30 Days Overdue</div>
            <div class="compact-kpi-value">${fmt(buckets.d1_30)}</div>
            <div class="compact-kpi-sub">Click to filter</div>
          </div>
          <div class="compact-kpi-box" style="cursor:pointer; ${agingBucketFilter === '31_60' ? 'border-color:var(--primary-btn);' : ''}" onclick="AccountsPage.setAgingBucket('31_60')">
            <div class="compact-kpi-label">31 – 60 Days Overdue</div>
            <div class="compact-kpi-value">${fmt(buckets.d31_60)}</div>
            <div class="compact-kpi-sub">Click to filter</div>
          </div>
          <div class="compact-kpi-box" style="cursor:pointer; ${agingBucketFilter === '61_plus' ? 'border-color:var(--primary-btn);' : ''}" onclick="AccountsPage.setAgingBucket('61_plus')">
            <div class="compact-kpi-label">61+ Days Overdue</div>
            <div class="compact-kpi-value">${fmt(buckets.d61_plus)}</div>
            <div class="compact-kpi-sub">Click to filter</div>
          </div>
        </div>

        <table class="table" style="border:1px solid var(--border-light);">
          <thead><tr><th>Patient / Debtor</th><th>Reference</th><th>Category</th><th>Due Date</th><th>Days Overdue</th><th>Outstanding</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${filteredAging.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:24px;">No receivables in this aging bucket as of ${esc(agingAsOfDate)}.</td></tr>` : filteredAging.map(r => `
              <tr>
                <td>${MedoraComponents.renderPatientNameLink(r.debtor, r.patientId)}</td>
                <td class="text-mono">${esc(r.ref)}</td>
                <td>${esc(r.category)}</td>
                <td>${esc(r.dueDate)}</td>
                <td>${r.daysOverdue}</td>
                <td class="amount-cell">${fmt(r.amount)}</td>
                <td>${MedoraComponents.renderBadge(r.status)}</td>
                <td><button type="button" class="btn btn-secondary btn-sm" onclick="InvoicesPage.openInvoiceModal('${r.ref}')">View Details</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function sendReminder(patientId) {
    const pt = MedoraStore.getPatientById(patientId);
    if (!pt) return;
    pt.lastReminder = `${MedoraData.today} (SMS Sim)`;
    MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Payment Reminder Sent (Simulated)', relatedRecord: pt.id, description: `Simulated payment reminder dispatched to ${pt.name} (${pt.phone}).` });
    MedoraStore.saveState();
    MedoraComponents.showToast(`Simulated payment reminder sent to ${pt.name}.`, 'info');
    MedoraRouter.handleRouteChange();
  }

  function openPatientBalanceModal(patientId) {
    const pt = MedoraStore.getPatientById(patientId);
    if (!pt) return;
    const sum = MedoraStore.getPatientFinancialSummary(pt.id);
    const openInvs = MedoraStore.getState().invoices.filter(i => i.patientId === pt.id && i.status !== 'Cancelled' && i.status !== 'Draft' && i.outstandingBalance > 0);
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    MedoraComponents.openModal({
      title: `Patient Balance Summary — ${esc(pt.name)}`,
      size: 'lg',
      bodyHtml: `
        <div class="summary-row-grid">
          <div class="compact-kpi-box"><div class="compact-kpi-label">Finalized Invoiced</div><div class="compact-kpi-value">${fmt(sum.totalInvoiced)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Total Paid</div><div class="compact-kpi-value">${fmt(sum.totalPaid)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Outstanding Balance</div><div class="compact-kpi-value">${fmt(sum.outstandingBalance)}</div></div>
        </div>
        <h4 style="font-size:13px; margin-bottom:8px;">Open Invoices</h4>
        ${openInvs.length === 0 ? '<div class="text-sub">No outstanding invoices.</div>' : `
          <table class="table" style="border:1px solid var(--border-light);">
            <thead><tr><th>Invoice #</th><th>Due Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Action</th></tr></thead>
            <tbody>
              ${openInvs.map(i => `<tr><td class="text-mono">${esc(i.id)}</td><td>${esc(i.dueDate)}</td><td class="amount-cell">${fmt(i.totalAmount)}</td><td class="amount-cell">${fmt(i.paidAmount)}</td><td class="amount-cell">${fmt(i.outstandingBalance)}</td><td><button class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); PaymentsReceiptsPage.openRecordPaymentModal('${i.id}')">Record Payment</button></td></tr>`).join('')}
            </tbody>
          </table>
        `}
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openSupplierDetailModal(apId) {
    const state = MedoraStore.getState();
    const ap = state.accountsPayable.find(a => a.id === apId);
    if (!ap) return;
    const vPays = (state.vendorPayments || []).filter(v => v.apId === ap.id);
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    MedoraComponents.openModal({
      title: `Supplier Invoice — ${esc(ap.id)} (${esc(ap.vendorName)})`,
      size: 'lg',
      bodyHtml: `
        <div style="font-size:13px; line-height:1.8; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px; margin-bottom:14px;">
          <div><strong>Vendor:</strong> ${esc(ap.vendorName)}</div>
          <div><strong>Supplier Invoice Ref:</strong> <span class="text-mono">${esc(ap.invoiceRef)}</span></div>
          <div><strong>Category:</strong> ${esc(ap.category)}</div>
          <div><strong>Invoice Date / Due Date:</strong> ${esc(ap.invoiceDate)} / ${esc(ap.dueDate)}</div>
          <div><strong>Payable Amount:</strong> <span class="amount-cell">${fmt(ap.payableAmount)}</span></div>
          <div><strong>Amount Paid:</strong> <span class="amount-cell">${fmt(ap.amountPaid)}</span></div>
          <div><strong>Remaining Balance:</strong> <strong class="amount-cell">${fmt(ap.outstandingAmount)}</strong></div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(ap.status)}</div>
        </div>
        <h4 style="font-size:13px; margin-bottom:8px;">Vendor Payment History (${vPays.length})</h4>
        <table class="table" style="border:1px solid var(--border-light);">
          <thead><tr><th>Payment Ref</th><th>Date</th><th>Method</th><th>Bank Ref</th><th>Recorded By</th><th>Amount</th></tr></thead>
          <tbody>
            ${vPays.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:12px;">No payments recorded yet.</td></tr>` : vPays.map(v => `<tr><td class="text-mono">${esc(v.id)}</td><td>${esc(v.date)}</td><td>${esc(v.method)}</td><td class="text-mono">${esc(v.bankRef)}</td><td>${esc(v.recordedBy)}</td><td class="amount-cell">${fmt(v.amount)}</td></tr>`).join('')}
          </tbody>
        </table>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${ap.outstandingAmount > 0 ? `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); AccountsPage.openVendorPaymentModal('${ap.id}')">Record Vendor Payment</button>` : ''}
      `
    });
  }

  function openSchedulePaymentModal(apId) {
    const ap = MedoraStore.getState().accountsPayable.find(a => a.id === apId);
    if (!ap) return;
    MedoraComponents.openModal({
      title: `Schedule Vendor Payment — ${MedoraComponents.escapeHtml(ap.vendorName)}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Scheduled Payment Date <span class="required">*</span></label>
          <input type="date" class="form-control" id="sp-date" value="${ap.scheduledDate || ap.dueDate || MedoraData.today}" required />
        </div>
        <div class="form-hint">Scheduling a payment does not mark the supplier invoice as paid.</div>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-sp">Save Schedule</button>`,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-sp').onclick = () => {
          const dt = overlay.querySelector('#sp-date').value;
          if (!dt) { MedoraComponents.showToast('Select a date.', 'warning'); return; }
          ap.scheduledDate = dt;
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Vendor Payment Scheduled', relatedRecord: ap.id, description: `Scheduled payment for ${ap.vendorName} (${ap.invoiceRef}) on ${dt}.` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Payment scheduled for ${dt}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openVendorPaymentModal(apId) {
    const state = MedoraStore.getState();
    const ap = state.accountsPayable.find(a => a.id === apId);
    if (!ap) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const fac = MedoraStore.getActiveFacility();
    const methods = (fac.enabledPaymentMethods || ['Bank Transfer', 'Cash']).filter(m => m !== 'Insurance Payment');

    MedoraComponents.openModal({
      title: `Record Vendor Payment — ${esc(ap.vendorName)}`,
      size: 'lg',
      bodyHtml: `
        <form id="form-vp">
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12.5px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <span>Invoice: <strong class="text-mono">${esc(ap.invoiceRef)}</strong></span>
            <span>Total Payable: <strong>${fmt(ap.payableAmount)}</strong></span>
            <span>Paid: <strong>${fmt(ap.amountPaid)}</strong></span>
            <span>Outstanding: <strong>${fmt(ap.outstandingAmount)}</strong></span>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Payment Amount <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" max="${ap.outstandingAmount}" class="form-control" id="vp-amt" value="${ap.outstandingAmount.toFixed(2)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Payment Method <span class="required">*</span></label>
              <select class="form-control" id="vp-method">
                ${methods.map(m => `<option value="${esc(m)}" ${m === 'Bank Transfer' ? 'selected' : ''}>${esc(m)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Payment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="vp-date" value="${MedoraData.today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Bank / Payment Reference <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="vp-ref" required />
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recorded By</label>
              <input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Notes (Optional)</label>
              <input type="text" class="form-control" id="vp-notes" placeholder="Vendor settlement notes..." />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-vp">Record Vendor Payment</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-vp').onclick = () => {
          const amt = parseFloat(overlay.querySelector('#vp-amt').value);
          const method = overlay.querySelector('#vp-method').value;
          const date = overlay.querySelector('#vp-date').value;
          const bankRef = overlay.querySelector('#vp-ref').value.trim();
          const notes = overlay.querySelector('#vp-notes').value.trim();
          if (!amt || amt <= 0 || amt > ap.outstandingAmount || !bankRef || !date || date > MedoraData.today || MedoraStore.roundMoney(amt) !== amt ||
            (state.vendorPayments || []).some(p => p.bankRef?.toLowerCase() === bankRef.toLowerCase())) {
            MedoraComponents.showToast('Invalid vendor payment amount or reference.', 'error');
            return;
          }
          ap.amountPaid = MedoraStore.roundMoney(ap.amountPaid + amt);
          ap.outstandingAmount = MedoraStore.roundMoney(ap.payableAmount - ap.amountPaid);
          ap.status = ap.outstandingAmount === 0 ? 'Paid' : 'Partially Paid';

          if (!state.vendorPayments) state.vendorPayments = [];
          const vpId = `VP-2026-${String(state.vendorPayments.length + 1).padStart(2, '0')}`;
          state.vendorPayments.unshift({
            id: vpId,
            apId: ap.id,
            vendorName: ap.vendorName,
            invoiceRef: ap.invoiceRef,
            amount: MedoraStore.roundMoney(amt),
            method,
            date,
            bankRef,
            recordedBy: MedoraStore.getStaffProfile().name,
            status: 'Paid',
            notes
          });

          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Vendor Payment Recorded', relatedRecord: vpId, description: `Paid ${fmt(amt)} to ${ap.vendorName} (${ap.invoiceRef}).` });
          MedoraStore.notify('ap-updated');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Vendor payment ${vpId} recorded for ${ap.vendorName}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openVendorInvoiceModal() {
    const state = MedoraStore.getState();
    MedoraComponents.openModal({
      title: 'Add Supplier Invoice (Accounts Payable)',
      size: 'lg',
      bodyHtml: `
        <form id="form-add-ap">
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Vendor Name <span class="required">*</span></label><input type="text" class="form-control" id="ap-vendor" required /></div>
            <div class="form-group"><label class="form-label">Supplier Invoice Ref <span class="required">*</span></label><input type="text" class="form-control text-mono" id="ap-ref" required /></div>
          </div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Category</label><input type="text" class="form-control" id="ap-cat" value="Medical Supplies" /></div>
            <div class="form-group"><label class="form-label">Payable Amount <span class="required">*</span></label><input type="number" step="0.01" min="0.01" class="form-control" id="ap-amt" required /></div>
          </div>
          <div class="form-grid">
            <div class="form-group"><label class="form-label">Invoice Date <span class="required">*</span></label><input type="date" class="form-control" id="ap-idate" value="${MedoraData.today}" required /></div>
            <div class="form-group"><label class="form-label">Due Date <span class="required">*</span></label><input type="date" class="form-control" id="ap-ddate" value="${MedoraData.next7Days}" required /></div>
          </div>
          <div class="form-group" style="margin-bottom:0;"><label class="form-label">Notes (Optional)</label><input type="text" class="form-control" id="ap-notes" /></div>
        </form>
      `,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-ap">Save Supplier Invoice</button>`,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-ap').onclick = () => {
          const vendorName = overlay.querySelector('#ap-vendor').value.trim();
          const invoiceRef = overlay.querySelector('#ap-ref').value.trim();
          const category = overlay.querySelector('#ap-cat').value.trim();
          const amt = parseFloat(overlay.querySelector('#ap-amt').value);
          const invoiceDate = overlay.querySelector('#ap-idate').value;
          const dueDate = overlay.querySelector('#ap-ddate').value;
          const notes = overlay.querySelector('#ap-notes').value.trim();
          if (!vendorName || !invoiceRef || !amt || amt <= 0 || !invoiceDate || !dueDate) {
            MedoraComponents.showToast('Complete all required fields with a positive amount.', 'warning');
            return;
          }
          if (dueDate < invoiceDate) {
            MedoraComponents.showToast('Due date cannot be earlier than invoice date.', 'error');
            return;
          }
          if (state.accountsPayable.some(a => a.vendorName.toLowerCase() === vendorName.toLowerCase() && a.invoiceRef.toLowerCase() === invoiceRef.toLowerCase())) {
            MedoraComponents.showToast(`Duplicate supplier invoice ${invoiceRef} for ${vendorName}.`, 'error');
            return;
          }
          const id = `AP-2026-${String(state.accountsPayable.length + 1).padStart(2, '0')}`;
          state.accountsPayable.unshift({
            id, vendorName, invoiceRef, category, invoiceDate, dueDate, scheduledDate: null,
            payableAmount: MedoraStore.roundMoney(amt), amountPaid: 0, outstandingAmount: MedoraStore.roundMoney(amt), status: 'Due', notes
          });
          MedoraStore.addAuditLog({ category: 'Financial Activity', action: 'Supplier Invoice Added', relatedRecord: id, description: `Added AP ${id} for ${vendorName} (${MedoraStore.formatMoney(amt)}).` });
          MedoraStore.notify('ap-updated');
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Supplier invoice ${id} added.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return {
    render,
    switchTab,
    switchApSubView,
    setAgingBucket,
    sendReminder,
    openPatientBalanceModal,
    openSupplierDetailModal,
    openSchedulePaymentModal,
    openVendorPaymentModal,
    openVendorInvoiceModal
  };
})();
