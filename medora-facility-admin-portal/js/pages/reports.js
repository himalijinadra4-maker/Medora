/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — REPORTS (HADM-P1-024, HADM-P1-035)
 * Operational Reports, Financial Reports, Regulatory Reports (sample indicators), Report History.
 * Provides working CSV/TXT downloads generated from shared store records.
 */

window.MedoraReportsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'operational';

  function render(container, subTab) {
    if (subTab && ['operational', 'financial', 'regulatory', 'history'].includes(subTab)) {
      activeTab = subTab;
    }
    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Reports</h1>
          <p class="page-subtitle">Generate operational, financial, and sample regulatory summaries from shared facility records.</p>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary btn-sm" id="btn-export-csv">${icons.get('download')} Export Current Report (CSV)</button>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'operational' ? 'active' : ''}" data-tab="operational">Operational Reports</button>
        <button class="tab-btn ${activeTab === 'financial' ? 'active' : ''}" data-tab="financial">Financial Reports</button>
        <button class="tab-btn ${activeTab === 'regulatory' ? 'active' : ''}" data-tab="regulatory">Regulatory Reports</button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" data-tab="history">Report History (${state.reportHistory.length})</button>
      </div>

      <div id="reports-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeTab = btn.getAttribute('data-tab'); render(container); });
    });

    document.getElementById('btn-export-csv')?.addEventListener('click', () => exportReport(store, state));

    const el = document.getElementById('reports-tab-content');
    if (activeTab === 'operational') renderOperational(el, store, state);
    if (activeTab === 'financial') renderFinancial(el, store, state);
    if (activeTab === 'regulatory') renderRegulatory(el, store, state);
    if (activeTab === 'history') renderHistory(el, store, state);
  }

  function renderOperational(el, store, state) {
    el.innerHTML = `
      <div class="stats-grid-compact">
        <div class="stat-card"><div class="stat-top"><span class="stat-label">Patient Visits (OPD)</span></div><div class="stat-value">${state.opdVisits.length}</div></div>
        <div class="stat-card"><div class="stat-top"><span class="stat-label">IPD Admissions</span></div><div class="stat-value">${state.admissions.length}</div></div>
        <div class="stat-card"><div class="stat-top"><span class="stat-label">Lab Order Volume</span></div><div class="stat-value">${state.labOrders.length}</div></div>
        <div class="stat-card"><div class="stat-top"><span class="stat-label">Pharmacy Volume</span></div><div class="stat-value">${state.pharmacyOrders.length}</div></div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('reports')}<span>Department Operational Summary</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Department</th><th>Assigned Staff</th><th>Appointments</th><th>Status</th></tr></thead>
            <tbody>
              ${state.departments.map(d => `
                <tr>
                  <td><strong>${d.name}</strong></td>
                  <td>${state.staff.filter(s => s.departmentId === d.id).length}</td>
                  <td>${state.appointments.filter(a => a.departmentId === d.id).length}</td>
                  <td><span class="badge ${d.status === 'Active' ? 'badge-success' : 'badge-warning'}">${d.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderFinancial(el, store, state) {
    const fin = store.getFinancialSummary();
    const totalDiscounts = state.discountsAndTax.reduce((s, d) => s + d.discountAmount, 0);

    el.innerHTML = `
      <div class="stats-grid-compact">
        <div class="stat-card"><div class="stat-top"><span class="stat-label">Total Invoiced</span></div><div class="stat-value" style="font-size:20px;">${comp.formatCurrency(fin.totalInvoiced)}</div></div>
        <div class="stat-card success-stat"><div class="stat-top"><span class="stat-label">Collected Revenue</span></div><div class="stat-value" style="font-size:20px;">${comp.formatCurrency(fin.collectedRevenue)}</div></div>
        <div class="stat-card warning-stat"><div class="stat-top"><span class="stat-label">Outstanding Summary</span></div><div class="stat-value" style="font-size:20px;">${comp.formatCurrency(fin.outstandingAmount)}</div></div>
        <div class="stat-card"><div class="stat-top"><span class="stat-label">Discount Summary</span></div><div class="stat-value" style="font-size:20px;">${comp.formatCurrency(totalDiscounts)}</div></div>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('billing')}<span>Daily Collection Breakdown</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Payment Ref</th><th>Method</th><th>Amount</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              ${state.payments.map(p => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${p.ref}</td>
                  <td>${p.method}</td>
                  <td class="text-mono">${comp.formatCurrency(p.amount)}</td>
                  <td class="text-mono" style="font-size:12px;">${p.date}</td>
                  <td><span class="badge ${p.status === 'Successful' ? 'badge-success' : (p.status === 'Failed' ? 'badge-critical' : 'badge-warning')}">${p.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderRegulatory(el, store, state) {
    el.innerHTML = `
      ${comp.renderRestrictedNotice('Sample Demonstration Indicators Only', 'Regulatory and quality indicators below are sample demonstration data and do not represent official accreditation decisions or regulatory scores.')}

      <div class="card" style="margin-top:16px;">
        <div class="card-header"><div class="card-title">${icons.get('compliance')}<span>Sample Operational Compliance & Quality Indicators</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Indicator (Sample)</th><th>Current Metric</th><th>Submission Status</th></tr></thead>
            <tbody>
              <tr><td>Patient Consent Verification Rate</td><td>${state.consentRecords.length} Tracked</td><td><span class="badge badge-neutral">Sample Data</span></td></tr>
              <tr><td>Emergency Alert Tracking</td><td>${state.emergencyQueue.length} Cases Logged</td><td><span class="badge badge-neutral">Sample Data</span></td></tr>
              <tr><td>Facility License Validity</td><td>Valid until ${state.hospitalProfile.licenseExpiry}</td><td><span class="badge badge-success">Active</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderHistory(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('fileText')}<span>Generated Report History</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Report ID</th><th>Report Name</th><th>Type</th><th>Generated By</th><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              ${state.reportHistory.map(r => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${r.id}</td>
                  <td><strong>${r.name}</strong></td>
                  <td>${r.type}</td>
                  <td>${r.generatedBy}</td>
                  <td class="text-mono" style="font-size:12px;">${r.date}</td>
                  <td><span class="badge badge-success">${r.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function exportReport(store, state) {
    let csv = '';
    let filename = `medora-${activeTab}-report.csv`;
    if (activeTab === 'financial') {
      csv = 'InvoiceID,Category,Date,TotalAmount,PaidAmount,Status\n' +
        state.invoices.map(i => `${i.id},"${i.category}",${i.date},${i.totalAmount},${i.paidAmount},${i.status}`).join('\n');
    } else {
      csv = 'DepartmentID,DepartmentName,StaffCount,AppointmentsCount,Status\n' +
        state.departments.map(d => `${d.id},"${d.name}",${state.staff.filter(s => s.departmentId === d.id).length},${state.appointments.filter(a => a.departmentId === d.id).length},${d.status}`).join('\n');
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);

    store.update(s => {
      s.reportHistory.unshift({
        id: 'RPT-' + Math.floor(300 + Math.random() * 699),
        name: `${activeTab.toUpperCase()} Export (${window.MedoraData.dates.today})`,
        type: activeTab, generatedBy: s.adminProfile.name,
        date: window.MedoraData.dates.today, status: 'Completed', distribution: 'Downloaded CSV'
      });
      store.addAuditLog('Report Export', 'Reports', 'Exported', `Exported ${filename}.`);
    });
    comp.showToast(`Downloaded ${filename}.`);
  }

  return { render };
})();
