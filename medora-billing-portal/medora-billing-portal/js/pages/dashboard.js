/**
 * MEDORA BILLING PORTAL — FINANCE DASHBOARD (BILL-P1-002)
 * Clean, compact healthcare administration dashboard matching Doctor, Reception & Imaging Portals.
 * All metrics, counts, and alerts are calculated dynamically from MedoraStore records.
 */

window.DashboardPage = (function() {
  'use strict';

  const filters = { from: '', to: '', department: '', collectedBy: '', counterId: '', method: '', encounterType: '', status: '' };
  let dashboardContainer;
  MedoraStore.subscribe(() => {
    if (dashboardContainer?.isConnected && MedoraRouter.getCurrentRoute() === 'dashboard') render(dashboardContainer);
  });

  function render(container) {
    dashboardContainer = container;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const metrics = MedoraStore.getSummaryMetrics();
    const state = MedoraStore.getState();

    const activeFacility = MedoraStore.getActiveFacility();
    const payments = MedoraStore.getFacilityRecords(state.payments);
    const invoices = MedoraStore.getFacilityRecords(state.invoices);
    const admissions = MedoraStore.getFacilityRecords(state.admissions);
    const charges = MedoraStore.getFacilityRecords(state.capturedCharges);
    const encounterType = p => MedoraStore.patientEncounters(p.patientId)
      .find(e => e.id === (p.encounterId || invoices.find(i => i.id === p.invoiceId)?.encounterId))?.type || 'Unlinked';
    const inRange = date => (!filters.from || date?.slice(0, 10) >= filters.from) && (!filters.to || date?.slice(0, 10) <= filters.to);
    const dimensions = { department: 'Service department', collectedBy: 'Cashier', counterId: 'Counter', method: 'Payment method',
      encounterType: 'Encounter type', status: 'Payment status' };
    const matches = payment => MedoraStore.paymentMatches(payment, filters);
    const filteredPayments = payments.filter(p => inRange(p.date) && matches(p));
    const [netSummary] = BillingWorkspace.operationalReport('net', inRange, filters).rows;
    const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value)).toString();
    const rangeLabel = filters.from || filters.to ? `${filters.from || 'Any start'} to ${filters.to || 'Any end'}` : 'All dates';
    const today = MedoraData.today;
    const tiles = [
      ['revenue', 'Today’s Gross Service Charges', fmt(charges.filter(c => c.serviceDate?.slice(0, 10) === today && c.status !== 'Cancelled')
        .reduce((sum, charge) => sum + charge.amount, 0)), today, '', 'patient-billing?tab=capture&date=today'],
      ['cash', 'Today’s Collections', fmt(metrics.dailyCollections), today, '', `payments-receipts?tab=history&status=Paid&from=${today}&to=${today}`],
      ['invoices', 'Outstanding Amount', fmt(metrics.outstandingInvoicesAmount), 'All dates', 'warning-stat', 'invoices?tab=outstanding'],
      ['invoices', 'Partially Paid Invoices', invoices.filter(i => i.status === 'Partially Paid').length, 'All dates', '', 'invoices?tab=partial'],
      ['patients', 'IPD Running Bills', admissions.filter(a => !a.finalInvoiceId).length, 'No final invoice', '', 'ipd-discharge?running=1'],
      ['cash', 'Deposits / Patient Advances', fmt(payments.reduce((sum, p) => sum + MedoraStore.getAdvanceBalance(p), 0)),
        'Available · All dates', '', 'payments-receipts?tab=advances&available=1'],
      ['insurance', 'Insurance Claims Pending', metrics.pendingClaimsCount, `${fmt(metrics.pendingClaimsAmount)} · All dates`, '', 'insurance-claims?tab=pending'],
      ['refunds', 'Refund Requests', metrics.pendingRefundsCount, `${fmt(metrics.pendingRefundsAmount)} · All dates`, '', 'refunds-discounts?tab=refund-req'],
      ['approvals', 'Unreconciled Transactions', BillingWorkspace.operationalReport('unreconciled', () => true).rows.length,
        'Pending or unclosed', '', 'cash-management?tab=history&unreconciled=1'],
      ['cash', 'Net Collections', netSummary[3], rangeLabel, '', `reports?tab=operations&type=net${query ? '&' + query : ''}`]
    ];
    const supporting = [
      ['Today’s Finalized Invoices', fmt(metrics.todayRevenue)],
      ['Pending Payments', fmt(metrics.pendingPaymentTransactionsAmount), 'payments-receipts?tab=pending', metrics.pendingPaymentTransactionsCount],
      ['Insurance Claims Approved', fmt(metrics.approvedClaimsAmount), 'insurance-claims?tab=approved', metrics.approvedClaimsCount],
      ['Accounts Receivable', fmt(metrics.arTotal), 'accounts?tab=ar'],
      ['Accounts Payable', fmt(metrics.apTotal), 'accounts?tab=ap'],
      ['Pending Revenue Split', metrics.pendingRevenueSplitCount, 'revenue-management?tab=split']
    ];
    const failedPayments = payments.filter(p => p.status === 'Failed');
    const approvals = state.financialApprovals.filter(a => a.status === 'Pending');
    const overdueInvoices = invoices.filter(i => i.status !== 'Paid' && i.status !== 'Cancelled' && i.status !== 'Draft' && i.dueDate < MedoraData.today);
    const dischargeReady = state.admissions.filter(a => a.dischargeApproval && a.dischargeApproval.approved && !a.finalInvoiceId);

    // Build exact unresolved alerts list so badge count always matches actual unresolved records
    const unresolvedAlerts = [
      ...dischargeReady.map(adm => ({
        kind: 'discharge',
        border: 'var(--warning)',
        bg: '#FFFDF5',
        label: 'Discharge Approved — Final Bill Ready',
        text: `${adm.patientName} (${adm.id})`,
        btnText: 'Review',
        onClick: `BillingWorkspace.openAdmission('${adm.id}', false)`
      })),
      ...failedPayments.map(p => ({
        kind: 'failed',
        border: 'var(--critical)',
        bg: '#FFF8F8',
        label: 'Failed Payment',
        text: `${p.id} · ${p.patientName} (${fmt(p.amount)})`,
        btnText: 'Review',
        onClick: `PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')`
      })),
      ...overdueInvoices.map(inv => ({
        kind: 'overdue',
        border: 'var(--critical)',
        bg: '#FFF8F8',
        label: 'Overdue Invoice',
        text: `${inv.id} · ${inv.patientName} (${fmt(inv.outstandingBalance)})`,
        btnText: 'Open',
        onClick: `InvoicesPage.openInvoiceModal('${inv.id}')`
      })),
      ...approvals.map(ap => ({
        kind: 'approval',
        border: 'var(--warning)',
        bg: '#FAFBFB',
        label: ap.requestType,
        text: `${ap.patientName} (${fmt(ap.amount)})`,
        btnText: 'Review',
        onClick: `FinancialApprovalsPage.openDetail('${ap.id}')`
      }))
    ];

    // Revenue breakdown (calculated from finalized non-cancelled invoices; no overlapping double-counting)
    const deptMap = {};
    let careProgramRev = 0;
    let subscriptionRev = 0;
    invoices.filter(i => i.status !== 'Cancelled' && i.status !== 'Draft').forEach(inv => {
      const dept = inv.department || 'General';
      deptMap[dept] = (deptMap[dept] || 0) + inv.totalAmount;
      if ((inv.invoiceType || '').includes('Care Program')) careProgramRev += inv.totalAmount;
      if ((inv.invoiceType || '').includes('Subscription')) subscriptionRev += inv.totalAmount;
    });
    const referralRev = state.referralAttributions.reduce((s, r) => s + r.attributedRevenue, 0);

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Finance Dashboard</h1>
          <p class="page-subtitle">${esc(activeFacility.name)} · Real-time billing summary, collections, receivables, and financial alerts.</p>
        </div>
      </div>

      <div class="dashboard-stats-grid finance-dashboard-stats">
        ${tiles.map(args => MedoraComponents.renderSummaryCard(...args)).join('')}
      </div>
      <!-- Quick Actions -->
      <div class="card" style="margin-bottom:20px; padding:14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <span style="font-size:13px; font-weight:600; color:var(--text-primary);">Quick Actions</span>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patient-billing?tab=opd&focus=search')">${ic('search')} Search Patient</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="InvoicesPage.openGenerateInvoiceModal()">${ic('plus')} Generate Invoice</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openRecordPaymentModal()">${ic('payments')} Record Payment</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('payments-receipts?tab=pending')">${ic('clock')} View Pending Payments</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openRefundModal()">${ic('refunds')} Create Refund Request</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('reports')">${ic('reports')} View Reports</button>
          </div>
        </div>
      </div>

      <!-- Main Grid: Recent Activity + Alerts & Revenue Breakdown -->
      <div class="dashboard-grid finance-dashboard-detail">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('payments')} Recent Financial Activity</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('payments-receipts?tab=history&amp;${esc(query)}')">View All</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Transaction Ref</th>
                  <th>Patient</th>
                  <th>Type / Method</th>
                  <th>Invoice Ref</th>
                  <th>Department</th>
                  <th>Amount</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredPayments.slice(0, 6).map(p => `
                  <tr>
                    <td class="text-mono semibold">${esc(p.id)}</td>
                    <td>${MedoraComponents.renderPatientNameLink(p.patientName, p.patientId)}</td>
                    <td>${esc(p.method)}</td>
                    <td class="text-mono">${p.invoiceId ? `<a href="javascript:void(0)" class="hover-link" onclick="InvoicesPage.openInvoiceModal('${p.invoiceId}')">${esc(p.invoiceId)}</a>` : '—'}</td>
                    <td>${esc(p.department)}</td>
                    <td class="amount-cell">${fmt(p.amount)}</td>
                    <td class="text-sub">${esc(p.date)}</td>
                    <td>${MedoraComponents.renderBadge(p.status)}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')">View Details</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="finance-dashboard-breakdowns">
          <!-- Financial Alerts -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">${ic('alertTriangle')} Financial Alerts</div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="badge badge-warning">${unresolvedAlerts.length} Active</span>
                ${unresolvedAlerts.length > 4 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="DashboardPage.openAllAlertsModal()">View All</button>` : ''}
              </div>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${unresolvedAlerts.length === 0 ? `<div class="text-sub" style="padding:8px 0;">No active financial alerts.</div>` : unresolvedAlerts.slice(0, 4).map(al => `
                <div class="alert-attention-card" style="border-left-color:${al.border}; background:${al.bg}; margin-bottom:0;">
                  <div style="font-size:12px;">
                    <strong>${esc(al.label)}:</strong> ${esc(al.text)}
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="${al.onClick}">${esc(al.btnText)}</button>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Revenue Summary by Department & Program -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">${ic('revenue')} Revenue Summary</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('revenue-management')">Details</button>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; font-size:12.5px;">
              ${Object.entries(deptMap).map(([dept, amt]) => `
                <div style="display:flex; justify-content:space-between; padding-bottom:6px; border-bottom:1px solid var(--border-light);">
                  <span style="color:var(--text-secondary);">${esc(dept)}</span>
                  <strong class="amount-cell">${fmt(amt)}</strong>
                </div>
              `).join('')}
              <div style="display:flex; justify-content:space-between; padding-bottom:6px; border-bottom:1px solid var(--border-light);">
                <span style="color:var(--text-secondary);">Care Program Revenue</span>
                <strong class="amount-cell">${fmt(careProgramRev)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between; padding-bottom:6px; border-bottom:1px solid var(--border-light);">
                <span style="color:var(--text-secondary);">Subscription Revenue</span>
                <strong class="amount-cell">${fmt(subscriptionRev)}</strong>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span style="color:var(--text-secondary);">Referral Attributed Revenue</span>
                <strong class="amount-cell">${fmt(referralRev)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
      <section class="card finance-dashboard-summary" aria-labelledby="finance-summary-title">
        <div class="card-header">
          <h2 class="card-title" id="finance-summary-title">Financial Summary</h2>
          <button type="button" class="btn btn-secondary btn-sm" id="dashboard-filters">${ic('filter')} Collection Filters${query ? ' · Active' : ''}</button>
        </div>
        <div class="finance-summary-groups">
          ${[['Billing Activity', supporting.slice(0, 3)], ['Accounts & Settlements', supporting.slice(3)]].map(([heading, rows]) => `
            <section>
              <h3>${esc(heading)}</h3>
              <dl>${rows.map(([label, value, route, count]) => `<div>
                <dt>${route ? `<a href="#${esc(route)}">${esc(label)}${ic('chevronRight')}</a>` : esc(label)}
                  ${count == null ? '' : `<span class="finance-summary-count">${count} ${count === 1 ? 'record' : 'records'}</span>`}
                </dt>
                <dd>${esc(value)}</dd>
              </div>`).join('')}</dl>
            </section>`).join('')}
        </div>
      </section>
    `;
    container.querySelector('#dashboard-filters').onclick = () => MedoraComponents.openModal({
      title: 'Dashboard Filters',
      bodyHtml: `<form id="dashboard-filter-form" class="form-grid">
        <label>From date <input type="date" class="form-control" name="from" value="${esc(filters.from)}"></label>
        <label>To date <input type="date" class="form-control" name="to" value="${esc(filters.to)}"></label>
        ${Object.entries(dimensions).map(([key, label]) => `<label>${label} <select class="form-control" name="${key}">
          <option value="">All</option>${[...new Set(payments.map(p => key === 'encounterType' ? encounterType(p) : p[key]).filter(Boolean))].sort()
          .map(value => `<option value="${esc(value)}" ${filters[key] === value ? 'selected' : ''}>${esc(value)}</option>`).join('')}</select></label>`).join('')}
      </form>`,
      footerHtml: '<button type="button" class="btn btn-secondary" id="dashboard-reset">Reset Filters</button><button class="btn btn-primary" form="dashboard-filter-form">Apply Filters</button>',
      onRender: overlay => {
        const form = overlay.querySelector('form');
        const apply = values => {
          Object.keys(filters).forEach(key => { filters[key] = values[key] || ''; });
          MedoraComponents.closeModal();
          render(container);
        };
        overlay.querySelector('#dashboard-reset').onclick = () => apply({});
        form.onsubmit = event => {
          event.preventDefault();
          const values = Object.fromEntries(new FormData(form));
          if (values.from && values.to && values.from > values.to) return MedoraComponents.showToast('The end date must be on or after the start date.', 'error');
          apply(values);
        };
      }
    });
  }

  function openAllAlertsModal() {
    const state = MedoraStore.getState();
    const fmt = MedoraStore.formatMoney;
    const esc = MedoraComponents.escapeHtml;
    const payments = MedoraStore.getFacilityRecords(state.payments);
    const invoices = MedoraStore.getFacilityRecords(state.invoices);
    const failedPayments = payments.filter(p => p.status === 'Failed');
    const approvals = state.financialApprovals.filter(a => a.status === 'Pending');
    const overdueInvoices = invoices.filter(i => i.status !== 'Paid' && i.status !== 'Cancelled' && i.status !== 'Draft' && i.dueDate < MedoraData.today);
    const dischargeReady = state.admissions.filter(a => a.dischargeApproval && a.dischargeApproval.approved && !a.finalInvoiceId);

    const items = [
      ...dischargeReady.map(adm => ({ label: 'Discharge Approved — Final Bill Ready', text: `${adm.patientName} (${adm.id})`, onClick: `BillingWorkspace.openAdmission('${adm.id}', false)` })),
      ...failedPayments.map(p => ({ label: 'Failed Payment', text: `${p.id} · ${p.patientName} (${fmt(p.amount)})`, onClick: `MedoraComponents.closeModal(); PaymentsReceiptsPage.openPaymentDetailModal('${p.id}')` })),
      ...overdueInvoices.map(inv => ({ label: 'Overdue Invoice', text: `${inv.id} · ${inv.patientName} (${fmt(inv.outstandingBalance)})`, onClick: `MedoraComponents.closeModal(); InvoicesPage.openInvoiceModal('${inv.id}')` })),
      ...approvals.map(ap => ({ label: ap.requestType, text: `${ap.patientName} (${fmt(ap.amount)})`, onClick: `MedoraComponents.closeModal(); FinancialApprovalsPage.openDetail('${ap.id}')` }))
    ];

    MedoraComponents.openModal({
      title: `All Active Financial Alerts (${items.length})`,
      size: 'lg',
      bodyHtml: items.map(it => `
        <div class="alert-attention-card" style="border-left-color:var(--warning); background:#FAFBFB; margin-bottom:8px;">
          <div style="font-size:12.5px;"><strong>${esc(it.label)}:</strong> ${esc(it.text)}</div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="${it.onClick}">Open Record</button>
        </div>
      `).join(''),
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  return { render, openAllAlertsModal };
})();
