/**
 * MEDORA BILLING PORTAL — REPORTS & EXPORT (BILL-P1-014, BILL-P1-015, BILL-P1-016, BILL-P1-024)
 * Tabs: Revenue Reports, Invoice Reports, Collection Reports, Refund Reports, Insurance Reports, Financial Summary.
 * Real browser-compatible CSV, Excel (.xls), PDF, and Print exports using filtered data.
 */

window.ReportsPage = (function() {
  'use strict';

  let activeTab = 'revenue'; // 'revenue' | 'invoices' | 'collections' | 'refunds' | 'insurance' | 'summary'
  let reportType = 'all';
  let dateRange = 'all'; // 'all' | 'today' | 'week' | 'month' | 'year' | 'custom'
  let fromDate = '';
  let toDate = '';
  let deptFilter = 'all';
  let statusFilter = 'all';
  let searchQuery = '';
  let collectionFilters = {};

  function inDateRange(dateStr) {
    if (!dateStr || dateRange === 'all') return true;
    const d = dateStr.slice(0, 10);
    if (dateRange === 'today') return d === MedoraData.today;
    if (dateRange === 'month') return d.slice(0, 7) === MedoraData.today.slice(0, 7);
    if (dateRange === 'year') return d.slice(0, 4) === MedoraData.today.slice(0, 4);
    if (dateRange === 'week') {
      const t = new Date(MedoraData.today).getTime();
      const dt = new Date(d).getTime();
      return dt >= t - 7 * 86400000 && dt <= t + 86400000;
    }
    if (dateRange === 'custom') {
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    }
    return true;
  }

  function render(container, params = {}) {
    if (params && params.tab) {
      collectionFilters = params;
      if (params.range) dateRange = params.range;
      if (params.type === 'net') {
        dateRange = params.from || params.to ? 'custom' : 'all';
        fromDate = params.from || '';
        toDate = params.to || '';
      }
      if (activeTab !== params.tab) {
        activeTab = params.tab;
        reportType = 'all';
        statusFilter = 'all';
      }
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const operations = { department: 'Department-wise Collections', cashier: 'Cashier-wise Collections', counter: 'Counter-wise Collections',
      closing: 'Shift Closings', deposit: 'Bank Deposits', adjustment: 'Cash Adjustments', ipd: 'IPD Running Bills',
      advance: 'Patient Advances', discharge: 'Final Discharge Billing', unreconciled: 'Unreconciled Transactions',
      settlement: 'Insurance Settlements', net: 'Net Collections' };
    const operational = activeTab === 'operations';
    if (operational && operations[params.type]) reportType = params.type;
    const report = operational ? BillingWorkspace.operationalReport(operations[reportType] ? reportType : 'department', inDateRange, collectionFilters) : buildReportData(state, fmt, esc, ic);
    const { title, summaryHtml, headers, rowActions } = report;
    const rows = operational ? report.rows.filter(row => row.join(' ').toLowerCase().includes(searchQuery.trim().toLowerCase())) : report.rows;
    const depts = [...new Set(state.invoices.map(i => i.department).filter(Boolean))];

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Reports & Export</h1>
          <p class="page-subtitle">Generate, filter, print, and export Revenue, Invoice, Collection, Refund, Insurance, Cash, Tax, and Financial Summary reports.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-csv">${ic('download')} Export CSV</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-xls">${ic('download')} Export Excel</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-pdf">${ic('download')} Export PDF</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">${ic('printer')} Print Report</button>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'revenue' ? 'active' : ''}" onclick="ReportsPage.switchTab('revenue')">Revenue Reports</button>
        <button class="tab-btn ${activeTab === 'invoices' ? 'active' : ''}" onclick="ReportsPage.switchTab('invoices')">Invoice Reports</button>
        <button class="tab-btn ${activeTab === 'collections' ? 'active' : ''}" onclick="ReportsPage.switchTab('collections')">Collection Reports</button>
        <button class="tab-btn ${activeTab === 'refunds' ? 'active' : ''}" onclick="ReportsPage.switchTab('refunds')">Refund Reports</button>
        <button class="tab-btn ${activeTab === 'insurance' ? 'active' : ''}" onclick="ReportsPage.switchTab('insurance')">Insurance Reports</button>
        <button class="tab-btn ${activeTab === 'summary' ? 'active' : ''}" onclick="ReportsPage.switchTab('summary')">Financial Summary</button>
        <button class="tab-btn ${operational ? 'active' : ''}" onclick="ReportsPage.switchTab('operations')">Operational Reports</button>
      </div>

      <div class="filter-bar">
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          ${operational ? `<select class="form-control" id="rep-type" aria-label="Operational report">${Object.entries(operations).map(([key, label]) =>
            `<option value="${key}" ${reportType === key ? 'selected' : ''}>${label}</option>`).join('')}</select>` : renderReportTypeSelect(esc)}
          <select class="form-control" id="rep-range" style="width:auto;">
            <option value="all" ${dateRange === 'all' ? 'selected' : ''}>All Dates</option>
            <option value="today" ${dateRange === 'today' ? 'selected' : ''}>Today</option>
            <option value="week" ${dateRange === 'week' ? 'selected' : ''}>This Week</option>
            <option value="month" ${dateRange === 'month' ? 'selected' : ''}>This Month</option>
            <option value="year" ${dateRange === 'year' ? 'selected' : ''}>This Year</option>
            <option value="custom" ${dateRange === 'custom' ? 'selected' : ''}>Custom Range</option>
          </select>
          ${dateRange === 'custom' ? `
            <input type="date" class="form-control" id="rep-from" value="${esc(fromDate)}" style="width:auto;" />
            <input type="date" class="form-control" id="rep-to" value="${esc(toDate)}" style="width:auto;" />
          ` : ''}
          ${activeTab === 'revenue' || activeTab === 'invoices' ? `
            <select class="form-control" id="rep-dept" style="width:auto;">
              <option value="all">All Departments</option>
              ${depts.map(d => `<option value="${esc(d)}" ${deptFilter === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
            </select>
          ` : ''}
          <input type="text" class="form-control" id="rep-search" placeholder="Search report..." value="${esc(searchQuery)}" style="width:170px;" />
          <button type="button" class="btn btn-secondary btn-sm" id="rep-reset">Reset</button>
        </div>
        <div class="text-sub">Showing ${rows.length} record(s)</div>
      </div>

      ${summaryHtml || ''}

      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}${rowActions ? '<th>Action</th>' : ''}</tr></thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="${headers.length + (rowActions ? 1 : 0)}" style="text-align:center; padding:24px;">No records match the current report filters.</td></tr>` : rows.map((r, idx) => `
                <tr>${r.map(cell => `<td>${esc(cell)}</td>`).join('')}${rowActions ? `<td>${rowActions[idx] || ''}</td>` : ''}</tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const rtSel = container.querySelector('#rep-type');
    if (rtSel) rtSel.onchange = (e) => { reportType = e.target.value; render(container); };
    const drSel = container.querySelector('#rep-range');
    if (drSel) drSel.onchange = (e) => { dateRange = e.target.value; render(container); };
    const fInp = container.querySelector('#rep-from');
    if (fInp) fInp.onchange = (e) => { fromDate = e.target.value; render(container); };
    const tInp = container.querySelector('#rep-to');
    if (tInp) tInp.onchange = (e) => { toDate = e.target.value; render(container); };
    const dSel = container.querySelector('#rep-dept');
    if (dSel) dSel.onchange = (e) => { deptFilter = e.target.value; render(container); };
    const sInp = container.querySelector('#rep-search');
    if (sInp) sInp.oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    container.querySelector('#rep-reset').onclick = () => {
      reportType = 'all'; dateRange = 'all'; fromDate = ''; toDate = ''; deptFilter = 'all'; statusFilter = 'all'; searchQuery = '';
      render(container);
    };

    container.querySelector('#btn-rep-csv').onclick = () => {
      MedoraExport.exportCSV(`MEDORA_${activeTab}_report`, headers, rows);
      MedoraComponents.showToast(`Exported ${rows.length} rows to CSV.`, 'success');
    };
    container.querySelector('#btn-rep-xls').onclick = () => {
      MedoraExport.exportExcel(`MEDORA_${activeTab}_report`, title, headers, rows);
      MedoraComponents.showToast(`Exported ${rows.length} rows to Excel (.xls).`, 'success');
    };
    container.querySelector('#btn-rep-pdf').onclick = () => {
      MedoraExport.exportPDF(`MEDORA_${activeTab}_report`, title, `Facility: ${MedoraStore.getActiveFacility().name} | Records: ${rows.length}`, headers, rows);
      MedoraComponents.showToast(`Exported ${rows.length} rows to PDF.`, 'success');
    };
  }

  function renderReportTypeSelect(esc) {
    const map = {
      revenue: [['all', 'All Period Revenue'], ['daily', 'Daily Revenue'], ['monthly', 'Monthly Revenue'], ['annual', 'Annual Revenue']],
      invoices: [['all', 'All Invoice Reports'], ['outstanding', 'Outstanding Invoice Reports'], ['cancelled', 'Cancelled Invoice Reports']],
      collections: [['all', 'All Collections'], ['daily', 'Daily Collection Report'], ['method', 'Payment Method Report']],
      refunds: [['all', 'All Refund Requests'], ['Pending Approval', 'Pending Approval'], ['Approved', 'Approved'], ['Completed', 'Completed'], ['Rejected', 'Rejected']],
      insurance: [['all', 'All Insurance Claims'], ['Pending', 'Pending Claims'], ['Approved', 'Approved Claims'], ['Rejected', 'Rejected Claims'], ['Settled', 'Settled Claims']],
      summary: [['all', 'Financial Overview'], ['cash', 'Cash Summary Report'], ['tax', 'Tax Summary & Reports']]
    };
    const opts = map[activeTab] || [['all', 'Default']];
    return `
      <select class="form-control" id="rep-type" style="width:auto;">
        ${opts.map(([val, lbl]) => `<option value="${esc(val)}" ${reportType === val ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
      </select>
    `;
  }

  function switchTab(tab) {
    activeTab = tab;
    reportType = 'all';
    MedoraRouter.navigate(`reports?tab=${tab}`);
  }

  function buildReportData(state, fmt, esc, ic) {
    const q = searchQuery.toLowerCase().trim();
    const invs = MedoraStore.getFacilityRecords(state.invoices).filter(i =>
      inDateRange(i.date) &&
      (deptFilter === 'all' || i.department === deptFilter) &&
      (!q || i.id.toLowerCase().includes(q) || i.patientName.toLowerCase().includes(q))
    );

    if (activeTab === 'revenue') {
      const finalized = invs.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft');
      const pays = MedoraStore.getFacilityRecords(state.payments).filter(p => p.status === 'Paid' && inDateRange(p.date));
      const compRefunds = state.refunds.filter(r => (r.status === 'Completed' || r.status === 'Processed') && inDateRange(r.processedDate || r.requestDate));
      const totInv = finalized.reduce((s, i) => s + i.totalAmount, 0);
      const totCol = pays.reduce((s, p) => s + p.amount, 0);
      const totOut = finalized.reduce((s, i) => s + i.outstandingBalance, 0);
      const totRef = compRefunds.reduce((s, r) => s + r.requestedAmount, 0);

      const summaryHtml = `
        <div class="summary-row-grid">
          <div class="compact-kpi-box"><div class="compact-kpi-label">Finalized Invoiced Revenue</div><div class="compact-kpi-value">${fmt(totInv)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Successful Collections</div><div class="compact-kpi-value">${fmt(totCol)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Outstanding Invoice Balance</div><div class="compact-kpi-value">${fmt(totOut)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Completed Refunds</div><div class="compact-kpi-value">${fmt(totRef)}</div></div>
        </div>
      `;

      const byDept = {};
      finalized.forEach(i => {
        const d = i.department || 'General';
        if (!byDept[d]) byDept[d] = { count: 0, inv: 0, paid: 0, out: 0 };
        byDept[d].count++;
        byDept[d].inv += i.totalAmount;
        byDept[d].paid += i.paidAmount;
        byDept[d].out += i.outstandingBalance;
      });

      const rows = Object.entries(byDept).map(([d, v]) => [d, v.count, fmt(v.inv), fmt(v.paid), fmt(v.out)]);
      if (rows.length > 0) {
        rows.push(['TOTAL', finalized.length, fmt(totInv), fmt(totCol), fmt(totOut)]);
      }

      return {
        title: 'Revenue Report',
        summaryHtml,
        headers: ['Department', 'Finalized Invoices', 'Invoiced Revenue', 'Allocated Paid', 'Outstanding'],
        rows,
        rowActions: null
      };
    }

    if (activeTab === 'invoices') {
      let list = invs;
      if (reportType === 'outstanding') list = invs.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft' && i.outstandingBalance > 0);
      if (reportType === 'cancelled') list = invs.filter(i => i.status === 'Cancelled');
      return {
        title: 'Invoice Report',
        headers: ['Invoice #', 'Patient', 'Department', 'Type', 'Encounter/Adm', 'Date', 'Due Date', 'Total', 'Paid', 'Balance', 'Status'],
        rows: list.map(i => [i.id, i.patientName, i.department, i.invoiceType, i.encounterId, i.date, i.dueDate, fmt(i.totalAmount), fmt(i.paidAmount), fmt(i.outstandingBalance), i.status]),
        rowActions: list.map(i => `<button type="button" class="btn btn-secondary btn-sm" title="View Invoice" onclick="InvoicesPage.openInvoiceModal('${i.id}')">${ic('eye')}</button>`)
      };
    }

    if (activeTab === 'collections') {
      const pays = MedoraStore.getFacilityRecords(state.payments).filter(p => inDateRange(p.date) && (!q || p.id.toLowerCase().includes(q) || p.patientName.toLowerCase().includes(q)));
      const paidOnly = pays.filter(p => p.status === 'Paid');
      const recCol = paidOnly.filter(p => p.collectionSource === 'Reception').reduce((s, p) => s + p.amount, 0);
      const billCol = paidOnly.filter(p => p.collectionSource === 'Billing').reduce((s, p) => s + p.amount, 0);
      const failAmt = pays.filter(p => p.status === 'Failed').reduce((s, p) => s + p.amount, 0);

      const summaryHtml = `
        <div class="summary-row-grid">
          <div class="compact-kpi-box"><div class="compact-kpi-label">Total Successful Collections</div><div class="compact-kpi-value">${fmt(recCol + billCol)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Reception Collections</div><div class="compact-kpi-value">${fmt(recCol)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Billing Dept Collections</div><div class="compact-kpi-value">${fmt(billCol)}</div></div>
          <div class="compact-kpi-box"><div class="compact-kpi-label">Failed Payment Amount</div><div class="compact-kpi-value">${fmt(failAmt)}</div></div>
        </div>
      `;

      if (reportType === 'method') {
        const byMethod = {};
        paidOnly.forEach(p => {
          if (p.method === 'Split Payment' && Array.isArray(p.splitDetails)) {
            p.splitDetails.forEach(sp => { byMethod[sp.method] = (byMethod[sp.method] || 0) + sp.amount; });
          } else {
            byMethod[p.method] = (byMethod[p.method] || 0) + p.amount;
          }
        });
        return {
          title: 'Payment Method Report',
          summaryHtml,
          headers: ['Payment Method', 'Collected Amount'],
          rows: Object.entries(byMethod).map(([m, a]) => [m, fmt(a)]),
          rowActions: null
        };
      }

      return {
        title: 'Collection Report',
        summaryHtml,
        headers: ['Payment ID', 'Invoice #', 'Patient', 'Method', 'Source', 'Collected By', 'Date & Time', 'Amount', 'Status'],
        rows: pays.map(p => [p.id, p.invoiceId, p.patientName, p.method, p.collectionSource, p.collectedBy, p.date, fmt(p.amount), p.status]),
        rowActions: pays.map(p => `<button type="button" class="btn btn-secondary btn-sm" title="View Payment Details" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')">${ic('eye')}</button>`)
      };
    }

    if (activeTab === 'refunds') {
      const refs = state.refunds.filter(r => (reportType === 'all' || r.status === reportType) && inDateRange(r.requestDate) && (!q || r.id.toLowerCase().includes(q) || r.patientName.toLowerCase().includes(q)));
      return {
        title: 'Refund Report',
        headers: ['Refund ID', 'Patient', 'Invoice #', 'Payment #', 'Requested', 'Processed', 'Reason', 'Requested By', 'Approved By', 'Status'],
        rows: refs.map(r => [r.id, r.patientName, r.invoiceId, r.paymentId, fmt(r.requestedAmount), (r.status === 'Completed' || r.status === 'Processed') ? fmt(r.requestedAmount) : fmt(0), r.reason, r.requestedBy, r.approvedBy || '-', r.status]),
        rowActions: refs.map(r => `<button type="button" class="btn btn-secondary btn-sm" title="View Refund Details" onclick="RefundsDiscountsPage.openRefundDetailModal('${r.id}')">${ic('eye')}</button>`)
      };
    }

    if (activeTab === 'insurance') {
      const clms = state.insuranceClaims.filter(c => (reportType === 'all' || c.status === reportType) && inDateRange(c.submissionDate) && (!q || c.id.toLowerCase().includes(q) || c.patientName.toLowerCase().includes(q) || c.provider.toLowerCase().includes(q)));
      return {
        title: 'Insurance Claims Report',
        headers: ['Claim ID', 'Patient', 'Provider', 'Policy Ref', 'Invoice / Ref', 'Claimed', 'Approved', 'Settled', 'Outstanding Receivable', 'Status'],
        rows: clms.map(c => [c.id, c.patientName, c.provider, c.policyRef, c.invoiceId, fmt(c.claimedAmount), fmt(c.approvedAmount), fmt(c.settledAmount || 0), fmt(c.status === 'Approved' ? c.approvedAmount - (c.settledAmount || 0) : 0), c.status]),
        rowActions: clms.map(c => `<button type="button" class="btn btn-secondary btn-sm" title="View Claim Details" onclick="InsuranceClaimsPage.openClaimDetailModal('${c.id}')">${ic('eye')}</button>`)
      };
    }

    // Financial Summary (Overview / Cash Summary / Tax Summary)
    if (reportType === 'cash') {
      const sum = CashManagementPage ? null : null;
      const lastRecon = state.cashState.reconciliations[0] || {};
      return {
        title: 'Cash Summary Report',
        headers: ['Cash Summary Indicator', 'Amount / Value'],
        rows: [
          ['Reporting Date', MedoraData.today],
          ['Opening Cash Balance', fmt(state.cashState.openingBalance)],
          ['Cash Deposits Recorded', fmt(state.cashState.deposits.reduce((s, d) => s + d.amount, 0))],
          ['Net Cash Adjustments', fmt(state.cashState.adjustments.reduce((s, a) => s + a.amount, 0))],
          ['Last Closed Reconciliation ID', lastRecon.id || 'None'],
          ['Last Actual Counted Cash', lastRecon.actualCounted !== undefined ? fmt(lastRecon.actualCounted) : 'None'],
          ['Last Variance', lastRecon.difference !== undefined ? fmt(lastRecon.difference) : 'None'],
          ['Last Reconciliation Status', lastRecon.status || 'None']
        ],
        rowActions: null
      };
    }

    if (reportType === 'tax') {
      const cfg = state.billingConfig;
      const finalized = invs.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft');
      return {
        title: 'Tax Summary & Reports',
        summaryHtml: `
          <div class="alert-attention-card" style="border-left-color:var(--mint-text); background:#FAFBFB; margin-bottom:14px;">
            <div style="font-size:12.5px;"><strong>Configured Tax Policy:</strong> ${esc(cfg.taxLabel)} — <strong>${cfg.taxEnabled ? cfg.taxRatePercent + '%' : 'Disabled (0% / Pending Policy Confirmation)'}</strong></div>
          </div>
        `,
        headers: ['Invoice #', 'Date', 'Taxable Subtotal', 'Configured Rate', 'Tax Amount', 'Invoice Total'],
        rows: finalized.map(i => [i.id, i.date, fmt(i.subtotal - i.discountAmount), cfg.taxEnabled ? `${cfg.taxRatePercent}%` : '0%', fmt(i.taxAmount), fmt(i.totalAmount)]),
        rowActions: null
      };
    }

    const m = MedoraStore.getSummaryMetrics();
    return {
      title: 'Financial Summary Report',
      headers: ['Financial Indicator', 'Scope', 'Value'],
      rows: [
        ["Today's Invoiced Revenue", 'Current Date', fmt(m.todayRevenue)],
        ['Daily Collections', 'Current Date', fmt(m.dailyCollections)],
        ['Total Collected (All Time)', 'Period', fmt(m.totalCollections)],
        ['Outstanding Invoices', 'As-of Balance', fmt(m.outstandingInvoicesAmount)],
        ['Accounts Receivable (Total)', 'As-of Balance', fmt(m.arTotal)],
        ['Accounts Payable (Total)', 'As-of Balance', fmt(m.apTotal)],
        ['Pending Refunds', 'As-of Queue', fmt(m.pendingRefundsAmount)],
        ['Pending Insurance Claims', 'As-of Queue', fmt(m.pendingClaimsAmount)],
        ['Approved Insurance Claims', 'As-of Queue', fmt(m.approvedClaimsAmount)],
        ['Failed Payments', 'Period', fmt(m.failedPaymentsAmount)]
      ],
      rowActions: null
    };
  }

  return { render, switchTab };
})();
