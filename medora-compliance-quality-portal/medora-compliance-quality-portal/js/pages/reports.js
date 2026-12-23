/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — INTERNAL REPORTS (CQO-P1-010)
 * Internal hospital compliance & quality reporting (separate from regulator-facing filings).
 */
window.ReportsPage = (function() {
  'use strict';

  let category = 'compliance-summary'; // 'compliance-summary' | 'incident-trends' | 'fraud-summary' | 'accreditation-status'
  let deptFilter = 'all';

  function render(container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    const inc = state.incidents.filter(i => i.facilityId === facility.id && (deptFilter === 'all' || i.department === deptFilter));
    const capas = state.capas.filter(c => c.facilityId === facility.id && (deptFilter === 'all' || c.department === deptFilter));
    const flags = state.fraudFlags.filter(f => f.facilityId === facility.id && (deptFilter === 'all' || f.department === deptFilter));
    const accs = state.accreditations.filter(a => a.facilityId === facility.id);
    const acks = state.sopAcknowledgments.filter(a => a.facilityId === facility.id && (deptFilter === 'all' || a.department === deptFilter));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Compliance &amp; Quality Reports</h1>
          <div class="text-sub" style="margin-top:4px;">
            Internal hospital compliance, incident trends, suspected fraud summaries, and accreditation readiness for <strong>${C.esc(facility.name)}</strong>.
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-secondary" id="rep-export-csv">${I.get('download')} Export CSV</button>
          <button type="button" class="btn btn-primary" id="rep-print-pdf">${I.get('printer')} Print / PDF</button>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${category === 'compliance-summary' ? 'active' : ''}" data-cat="compliance-summary">Compliance Summary</button>
        <button type="button" class="tab-item ${category === 'incident-trends' ? 'active' : ''}" data-cat="incident-trends">Incident Trends</button>
        <button type="button" class="tab-item ${category === 'fraud-summary' ? 'active' : ''}" data-cat="fraud-summary">Fraud Detection Summary</button>
        <button type="button" class="tab-item ${category === 'accreditation-status' ? 'active' : ''}" data-cat="accreditation-status">Accreditation Status</button>
      </div>

      <div class="filter-bar">
        <select class="filter-control" id="rep-dept">
          <option value="all">All Departments</option>
          ${facility.departments.map(d => `<option value="${d}" ${deptFilter === d ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="rep-clear">Clear Filters</button>
      </div>

      <div id="report-output-area">
        ${renderCategory(category, { inc, capas, flags, accs, acks })}
      </div>
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { category = b.dataset.cat; render(container); }; });
    container.querySelector('#rep-dept').onchange = e => { deptFilter = e.target.value; render(container); };
    container.querySelector('#rep-clear').onclick = () => { deptFilter = 'all'; render(container); };
    container.querySelector('#rep-export-csv').onclick = () => {
      C.exportCSV(`${category}_${facility.id}.csv`, ['Metric', 'Value'], [
        ['Total Incidents', inc.length],
        ['Open CAPAs', capas.filter(c => c.status !== 'Closed').length],
        ['Completed CAPAs', capas.filter(c => c.status === 'Closed').length],
        ['Overdue CAPAs', capas.filter(c => c.status === 'Overdue').length],
        ['Total Fraud Flags (Suspected)', flags.length]
      ]);
    };
    container.querySelector('#rep-print-pdf').onclick = () => {
      C.printOrDownloadPDF(`MEDORA Internal Report — ${category}`, document.getElementById('report-output-area').innerHTML);
    };
  }

  function renderCategory(cat, data) {
    const C = window.MedoraComponents;
    if (cat === 'compliance-summary') {
      const ackDone = data.acks.filter(a => a.status === 'Acknowledged').length;
      const ackPct = data.acks.length ? Math.round((ackDone / data.acks.length) * 100) : 100;
      return `
        <div class="table-wrap">
          <table class="medora-table">
            <thead><tr><th>Compliance Indicator</th><th>Current Count / Status</th></tr></thead>
            <tbody>
              <tr><td>Total Reported Incidents &amp; Near-Misses</td><td class="semibold">${data.inc.length}</td></tr>
              <tr><td>Open Incident Investigations</td><td class="semibold">${data.inc.filter(i => i.status !== 'Closed').length}</td></tr>
              <tr><td>Open CAPAs</td><td class="semibold">${data.capas.filter(c => c.status !== 'Closed').length}</td></tr>
              <tr><td>Completed CAPAs</td><td class="semibold">${data.capas.filter(c => c.status === 'Closed').length}</td></tr>
              <tr><td>Overdue CAPAs</td><td class="semibold">${data.capas.filter(c => c.status === 'Overdue').length}</td></tr>
              <tr><td>SOP Acknowledgment Completion</td><td class="semibold">${ackPct}% (${ackDone}/${data.acks.length})</td></tr>
              <tr><td>Unresolved Fraud Flags (Suspected)</td><td class="semibold">${data.flags.filter(f => !['Resolved', 'Dismissed — No Violation Found'].includes(f.status)).length}</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }
    if (cat === 'incident-trends') {
      return `
        <div class="table-wrap">
          <table class="medora-table">
            <thead><tr><th>Incident ID</th><th>Department</th><th>Type</th><th>Severity</th><th>Near Miss</th><th>Status</th></tr></thead>
            <tbody>
              ${data.inc.map(i => `
                <tr>
                  <td class="text-mono">${C.esc(i.id)}</td>
                  <td>${C.esc(i.department)}</td>
                  <td>${C.esc(i.type)}</td>
                  <td>${C.renderBadge(i.severity)}</td>
                  <td>${i.isNearMiss ? 'Yes' : 'No'}</td>
                  <td>${C.renderBadge(i.status)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (cat === 'fraud-summary') {
      const suspectedAmt = data.flags.reduce((sum, f) => sum + (f.flaggedAmount || 0), 0);
      const resolvedAmt = data.flags.filter(f => f.status === 'Resolved').reduce((sum, f) => sum + (f.flaggedAmount || 0), 0);
      return `
        <div class="card" style="margin-bottom:14px;">
          <div class="card-body" style="font-size:12.5px;">
            <strong>Financial Distinction:</strong> Total Flagged (Suspected) Amount: <strong>GHS ${suspectedAmt.toFixed(2)}</strong> · Confirmed/Resolved Correction Amount: <strong>GHS ${resolvedAmt.toFixed(2)}</strong>.
          </div>
        </div>
        <div class="table-wrap">
          <table class="medora-table">
            <thead><tr><th>Metric</th><th>Count</th></tr></thead>
            <tbody>
              <tr><td>Total Fraud Flags</td><td>${data.flags.length}</td></tr>
              <tr><td>Duplicate Billing Flags</td><td>${data.flags.filter(f => f.detectionType === 'Duplicate Billing').length}</td></tr>
              <tr><td>Upcoding Flags</td><td>${data.flags.filter(f => f.detectionType === 'Upcoding Detection').length}</td></tr>
              <tr><td>Provider Outlier Flags</td><td>${data.flags.filter(f => f.detectionType === 'Provider Outliers').length}</td></tr>
              <tr><td>Under Investigation / Awaiting Evidence</td><td>${data.flags.filter(f => ['Under Investigation', 'Awaiting Evidence', 'New Flag'].includes(f.status)).length}</td></tr>
              <tr><td>Resolved Flags</td><td>${data.flags.filter(f => f.status === 'Resolved').length}</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }
    return `
      <div class="table-wrap">
        <table class="medora-table">
          <thead><tr><th>Facility / Laboratory</th><th>Standard</th><th>Completion</th><th>Missing Evidence</th><th>Renewal Date</th><th>Status</th></tr></thead>
          <tbody>
            ${data.accs.map(a => {
              const done = a.checklist.filter(c => c.reviewStatus === 'Verified').length;
              const missing = a.checklist.filter(c => c.evidenceStatus === 'Missing').length;
              return `
                <tr>
                  <td class="semibold">${C.esc(a.targetName)}</td>
                  <td>${C.esc(a.standard)}</td>
                  <td>${done} / ${a.checklist.length}</td>
                  <td>${missing}</td>
                  <td>${C.esc(a.renewalDueDate)}</td>
                  <td>${C.renderBadge(a.status)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  return { render };
})();
