/**
 * MEDORA DOCTOR PORTAL — INDEPENDENT PRACTICE REPORTS & ANALYTICS MODULE
 * Outpatient consultation, revenue vs collected payment, and payment-status analytics.
 */

window.ReportsAnalyticsPage = (function() {
  'use strict';

  let currentRange = 'month'; // 'today', 'week', 'month', 'custom'
  let customStart = '2026-11-01';
  let customEnd = new Date().toISOString().split('T')[0];

  function formatMoney(n) {
    return `$${Number(n || 0).toFixed(2)}`;
  }

  function render(container) {
    if (!MedoraStore.isPrivatePractice()) {
      container.innerHTML = `
        <div class="card" style="padding: 40px 24px; text-align: center; max-width: 620px; margin: 40px auto;">
          <h2 style="margin-bottom: 8px;">Practice Reports Unavailable in Hospital Mode</h2>
          <p class="text-sub" style="margin-bottom: 18px; line-height: 1.5;">
            Financial and private practice analytics belong to <strong>Independent Practice</strong>. Switch to Independent Practice to view clinic performance metrics.
          </p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('dashboard')">Return to Dashboard</button>
        </div>
      `;
      return;
    }

    const report = MedoraStore.getPracticeAnalytics(currentRange, customStart, customEnd);
    const rangeLabels = {
      today: 'Today',
      week: 'This Week',
      month: 'This Month',
      custom: `${customStart} to ${customEnd}`
    };

    const totalTyped = Object.values(report.byType).reduce((s, n) => s + n, 0) || 1;
    const totalPayInv = Object.values(report.byPaymentStatus).reduce((s, n) => s + n, 0) || 1;

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px; flex-wrap:wrap; gap:12px;">
        <div>
          <h1>Reports &amp; Analytics</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Independent Practice Consultation Volume, Billed Revenue vs Collected Settlement (${rangeLabels[currentRange]})
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 8px; flex-wrap:wrap;">
          <button class="btn ${currentRange === 'today' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-range="today">Today</button>
          <button class="btn ${currentRange === 'week' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-range="week">This Week</button>
          <button class="btn ${currentRange === 'month' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-range="month">This Month</button>
          <button class="btn ${currentRange === 'custom' ? 'btn-primary' : 'btn-secondary'} btn-sm" data-range="custom">Custom Date Range</button>
        </div>
      </div>

      ${currentRange === 'custom' ? `
        <div class="card" style="padding:14px 18px; margin-bottom:18px; display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap;">
          <div>
            <label class="form-label" style="font-size:11px;">Start Date</label>
            <input type="date" class="form-control" id="rep-start-date" value="${customStart}" style="height:36px;" />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">End Date</label>
            <input type="date" class="form-control" id="rep-end-date" value="${customEnd}" style="height:36px;" />
          </div>
          <button class="btn btn-primary btn-sm" id="btn-apply-custom-range" style="height:36px;">Apply Filter</button>
        </div>
      ` : ''}

      <!-- Primary Metrics -->
      <div class="dashboard-stats-grid" style="margin-bottom: 20px;">
        ${MedoraComponents.renderSummaryCard('appointments', 'Total Consultations', report.totalConsultations, `${report.completedConsultations} completed · ${report.pendingConsultations} pending`)}
        ${MedoraComponents.renderSummaryCard('check', 'Completed Consultations', report.completedConsultations, 'Finalized outpatient visits', 'mint-stat')}
        ${MedoraComponents.renderSummaryCard('xCircle', 'Cancelled Appointments', report.cancelledAppointments, 'Cancelled in selected range')}
        ${MedoraComponents.renderSummaryCard('billing-payments', 'Total Billed Revenue', formatMoney(report.totalBilledRevenue), `${report.invoices.length} invoices billed (excludes unpaid distinction)`)}
        ${MedoraComponents.renderSummaryCard('check', 'Collected Payments', formatMoney(report.collectedPayments), `${report.collectionRate}% collection rate`, 'mint-stat')}
        ${MedoraComponents.renderSummaryCard('clock', 'Outstanding Balance', formatMoney(report.outstandingBalance), 'Uncollected billed receivables', report.outstandingBalance > 0 ? 'alert-stat' : '')}
      </div>

      <!-- Grayscale Visual Distributions -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 20px; margin-bottom: 20px;">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('reports-analytics')} Consultations by Type</div>
          </div>
          ${Object.entries(report.byType).map(([label, count]) => {
            const pct = Math.round((count / totalTyped) * 100);
            return `
              <div style="margin-bottom: 14px;">
                <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:5px;">
                  <span class="semibold">${label}</span>
                  <span>${count} (${pct}%)</span>
                </div>
                <div class="progress-bar-track" style="height:8px; background:#E5E7EB;">
                  <div class="progress-bar-fill" style="width:${pct}%; background:#30343B;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('billing-payments')} Revenue vs Settlement Breakdown</div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:16px;">
            <div style="background:#F8F9FA; border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Billed Revenue</div>
              <div style="font-size:18px; font-weight:700; color:var(--text-primary); margin-top:2px;">${formatMoney(report.totalBilledRevenue)}</div>
            </div>
            <div style="background:#F8F9FA; border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
              <div style="font-size:11px; color:var(--text-secondary); text-transform:uppercase;">Collected Payments</div>
              <div style="font-size:18px; font-weight:700; color:var(--text-primary); margin-top:2px;">${formatMoney(report.collectedPayments)}</div>
            </div>
          </div>
          ${Object.entries(report.byPaymentStatus).map(([status, count]) => {
            const pct = Math.round((count / totalPayInv) * 100);
            return `
              <div style="margin-bottom: 10px;">
                <div style="display:flex; justify-content:space-between; font-size:12px; margin-bottom:4px;">
                  <span>${status}</span>
                  <span class="semibold">${count} invoice(s) (${pct}%)</span>
                </div>
                <div class="progress-bar-track" style="height:6px; background:#E5E7EB;">
                  <div class="progress-bar-fill" style="width:${pct}%; background:#4B5563;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Recent Practice Ledger Summary -->
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header" style="padding:14px 18px; border-bottom:1px solid var(--border-light); margin-bottom:0;">
          <div class="card-title">${MedoraComponents.getIcon('fileText')} Period Invoice &amp; Collection Register</div>
          <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('billing-payments')">Open Billing &amp; Payments</button>
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Patient</th>
                <th>Type</th>
                <th>Date</th>
                <th>Billed Fee</th>
                <th>Collected</th>
                <th>Outstanding</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${report.invoices.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:28px; color:var(--text-secondary);">No invoices in the selected period.</td></tr>
              ` : report.invoices.map(inv => `
                <tr>
                  <td style="font-family:monospace; font-weight:600; font-size:12px;">${inv.id}</td>
                  <td>${inv.patientName} <span class="text-sub">(${inv.patientId})</span></td>
                  <td><span class="tag-chip">${inv.consultationType}</span></td>
                  <td style="font-size:12px;">${inv.consultationDate || inv.issueDate}</td>
                  <td class="semibold">${formatMoney(inv.amount)}</td>
                  <td>${formatMoney(inv.paidAmount)}</td>
                  <td>${formatMoney(inv.balanceAmount)}</td>
                  <td>${MedoraComponents.renderBadge(inv.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-range]').forEach(btn => {
      btn.onclick = () => {
        currentRange = btn.getAttribute('data-range');
        render(container);
      };
    });
    const applyBtn = container.querySelector('#btn-apply-custom-range');
    if (applyBtn) {
      applyBtn.onclick = () => {
        customStart = container.querySelector('#rep-start-date').value || customStart;
        customEnd = container.querySelector('#rep-end-date').value || customEnd;
        render(container);
      };
    }
  }

  return { render };
})();
