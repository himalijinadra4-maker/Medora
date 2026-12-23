/**
 * MEDORA AHP PORTAL — REPORTS (AHP-P1-014)
 * Reception Portal-matched wireframe layout: Quick Report Selector pills,
 * Filter & Parameters card, and Generated Report card with compact numeric summaries.
 * No dashboard-style KPI cards. Missing clinical values display as '—'.
 */

window.ReportsPage = (function() {
  'use strict';

  let reportType = 'session-count';
  let statusFilter = 'All';
  let dateFrom = MedoraAHPData.addDays(-30);
  let dateTo = MedoraAHPData.TODAY;

  const REPORT_TYPES = [
    { id: 'session-count', label: 'Session Count' },
    { id: 'patient-outcomes', label: 'Patient Outcomes' },
    { id: 'caseload-summary', label: 'Caseload Summary' },
    { id: 'plan-completion', label: 'Therapy Plan Completion Rate' }
  ];

  function render(container) {
    const esc = MedoraComponents.esc;
    const fac = MedoraStore.getActiveFacility();
    const user = MedoraStore.getCurrentUser();
    const sessions = MedoraStore.getSessions().filter(s =>
      (!dateFrom || s.date >= dateFrom) && (!dateTo || s.date <= dateTo) &&
      (statusFilter === 'All' || s.status === statusFilter)
    );
    const patients = MedoraStore.getPatients().filter(p => statusFilter === 'All' || p.status === statusFilter || p.accessStatus === statusFilter);
    const plans = MedoraStore.getTherapyPlans().filter(p => statusFilter === 'All' || p.status === statusFilter);
    const assessments = MedoraStore.getAssessments();

    const activeMeta = REPORT_TYPES.find(r => r.id === reportType) || REPORT_TYPES[0];

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Reports</h1>
          <div class="text-sub">Discipline-specific clinical reports scoped to <strong>${esc(fac.name)}</strong> (${esc(user.discipline)}).</div>
        </div>
      </div>

      <!-- Quick Report Selector Pills -->
      <div class="ahp-report-pills no-print">
        ${REPORT_TYPES.map(rt => `
          <button type="button" class="ahp-report-pill ${reportType === rt.id ? 'active' : ''}" onclick="ReportsPage.selectType('${rt.id}')">${rt.label}</button>
        `).join('')}
      </div>

      <!-- Report Filter & Parameters Card -->
      <div class="card no-print" style="margin-bottom:16px;">
        <div class="card-header" style="margin-bottom:12px;padding-bottom:10px;">
          <div class="card-title">Report Filter &amp; Parameters</div>
        </div>
        <div class="ahp-form-grid-3" style="margin-bottom:12px;">
          <div class="form-group" style="margin:0;">
            <label class="form-label">Report Type</label>
            <select class="form-control" id="rep-type">
              ${REPORT_TYPES.map(rt => `<option value="${rt.id}" ${reportType === rt.id ? 'selected' : ''}>${rt.label}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Date Range</label>
            <div class="flex gap-2">
              <input type="date" class="form-control" id="rep-from" value="${esc(dateFrom)}" />
              <input type="date" class="form-control" id="rep-to" value="${esc(dateTo)}" />
            </div>
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Status Filter</label>
            <select class="form-control" id="rep-status">
              <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
              <option value="Scheduled" ${statusFilter === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
              <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Completed" ${statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Closed" ${statusFilter === 'Closed' ? 'selected' : ''}>Closed</option>
              <option value="Cancelled" ${statusFilter === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:10px;border-top:1px solid var(--border-light);">
          <div class="text-sub"><strong>Facility Scope:</strong> ${esc(fac.name)} (${esc(fac.type)})</div>
          <div class="flex gap-2">
            <button type="button" class="btn btn-primary btn-sm" id="btn-rep-generate">Generate</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">${MedoraComponents.getIcon('printer')} Print Report</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="ReportsPage.downloadCsv()">${MedoraComponents.getIcon('download')} Export CSV</button>
          </div>
        </div>
      </div>

      <!-- Generated Report Card -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 style="margin:0;">${esc(activeMeta.label)} Report</h2>
            <div class="text-sub" style="margin-top:2px;">
              Filters: ${esc(dateFrom || 'Any')} to ${esc(dateTo || 'Any')} · Status: <strong>${esc(statusFilter)}</strong> · Facility: <strong>${esc(fac.name)}</strong> · Discipline: <strong>${esc(user.discipline)}</strong>
            </div>
          </div>
          <span class="text-sub">Generated ${MedoraAHPData.TODAY}</span>
        </div>
        ${renderReportBody(reportType, { sessions, patients, plans, assessments, user })}
      </div>
    `;

    document.getElementById('rep-type').onchange = (e) => { reportType = e.target.value; render(container); };
    document.getElementById('btn-rep-generate').onclick = () => {
      reportType = document.getElementById('rep-type').value;
      dateFrom = document.getElementById('rep-from').value;
      dateTo = document.getElementById('rep-to').value;
      statusFilter = document.getElementById('rep-status').value;
      render(container);
      MedoraComponents.showToast('Report updated with applied filters.', 'success');
    };
  }

  function compactSummary(items) {
    return `
      <div style="display:flex;flex-wrap:wrap;gap:18px;padding:10px 14px;background:#FAFAFA;border:1px solid #E5E5E5;border-radius:6px;margin-bottom:14px;font-size:12.5px;">
        ${items.map(it => `<div><span class="text-sub">${MedoraComponents.esc(it.label)}:</span> <strong>${MedoraComponents.esc(it.value)}</strong></div>`).join('')}
      </div>
    `;
  }

  function bar(label, count, max) {
    const w = max > 0 ? Math.round((count / max) * 100) : 0;
    return `<div class="ahp-bar-row"><div class="ahp-bar-label">${MedoraComponents.esc(label)}</div><div class="ahp-bar-track"><div class="ahp-bar-fill" style="width:${w}%;background:#404040;"></div></div><div class="ahp-bar-val">${count}</div></div>`;
  }

  function renderReportBody(type, ctx) {
    const esc = MedoraComponents.esc;
    if (type === 'session-count') {
      const comp = ctx.sessions.filter(s => s.status === 'Completed').length;
      const sched = ctx.sessions.filter(s => s.status === 'Scheduled').length;
      const canc = ctx.sessions.filter(s => s.status === 'Cancelled').length;
      const mx = Math.max(comp, sched, canc, 1);
      return `
        ${compactSummary([
          { label: 'Total Sessions', value: ctx.sessions.length },
          { label: 'Completed', value: comp },
          { label: 'Scheduled', value: sched },
          { label: 'Cancelled', value: canc }
        ])}
        <div style="max-width:520px;margin-bottom:16px;">
          ${bar('Completed', comp, mx)}
          ${bar('Scheduled', sched, mx)}
          ${bar('Cancelled', canc, mx)}
        </div>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Session ID</th><th>Date</th><th>Time</th><th>Patient</th><th>Mode</th><th>Status</th></tr></thead>
            <tbody>${ctx.sessions.map(s => `<tr><td class="text-mono">${esc(s.id)}</td><td>${esc(s.date)}</td><td>${esc(s.startTime)}</td><td>${esc(s.patientName)}</td><td>${esc(s.mode)}</td><td>${MedoraComponents.renderBadge(s.status)}</td></tr>`).join('') || '<tr><td colspan="6" class="text-sub">No matching sessions.</td></tr>'}</tbody>
          </table>
        </div>
      `;
    }
    if (type === 'patient-outcomes') {
      const totalGoals = ctx.plans.reduce((s, p) => s + (p.goals ? p.goals.length : 0), 0);
      const achieved = ctx.plans.reduce((s, p) => s + (p.goals ? p.goals.filter(g => g.progressStatus === 'Achieved').length : 0), 0);
      return `
        ${compactSummary([
          { label: 'Discipline', value: ctx.user.discipline },
          { label: 'Plans Reviewed', value: ctx.plans.length },
          { label: 'Goals Achieved', value: totalGoals ? `${achieved} / ${totalGoals}` : '—' },
          { label: 'Assessments Logged', value: ctx.assessments.length }
        ])}
        <div class="text-sub" style="margin-bottom:10px;">Outcomes derive strictly from recorded ${esc(ctx.user.discipline)} assessments and therapy goals. Missing values display as <strong>—</strong> (never 0).</div>
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Patient</th><th>MRN</th><th>Plan Title</th><th>Goals Achieved</th><th>Recorded Outcome</th></tr></thead>
            <tbody>
              ${ctx.plans.map(p => {
                const done = p.goals.filter(g => g.progressStatus === 'Achieved').length;
                return `<tr><td class="semibold">${esc(p.patientName)}</td><td class="text-mono">${esc(p.mrn)}</td><td>${esc(p.title)}</td><td>${done} / ${p.goals.length}</td><td>${p.outcomeSummary ? esc(p.outcomeSummary) : '—'}</td></tr>`;
              }).join('') || '<tr><td colspan="5" class="text-sub">No discipline-specific therapy plans recorded.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }
    if (type === 'caseload-summary') {
      const restricted = ctx.patients.filter(p => ['Restricted', 'Rejected / Restricted'].includes(p.accessStatus)).length;
      return `
        ${compactSummary([
          { label: 'Authorized Patients', value: ctx.patients.length },
          { label: 'Consent Restricted', value: restricted }
        ])}
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Patient</th><th>MRN</th><th>Care Program</th><th>Consent</th><th>Status</th></tr></thead>
            <tbody>${ctx.patients.map(p => `<tr><td class="semibold">${esc(p.name)}</td><td class="text-mono">${esc(p.mrn)}</td><td>${esc(p.careProgram)}</td><td>${MedoraComponents.renderBadge(p.accessStatus)}</td><td>${MedoraComponents.renderBadge(p.status)}</td></tr>`).join('') || '<tr><td colspan="5" class="text-sub">No patients match filters.</td></tr>'}</tbody>
          </table>
        </div>
      `;
    }
    const closed = ctx.plans.filter(p => ['Closed', 'Completed'].includes(p.status)).length;
    const rate = ctx.plans.length ? Math.round((closed / ctx.plans.length) * 100) + '%' : '—';
    return `
      ${compactSummary([
        { label: 'Total Plans', value: ctx.plans.length },
        { label: 'Completed / Closed', value: closed },
        { label: 'Completion Rate', value: rate }
      ])}
      <div class="table-responsive">
        <table class="table">
          <thead><tr><th>Plan ID</th><th>Patient</th><th>Title</th><th>Sessions Completed</th><th>Status</th><th>Closure Reason</th></tr></thead>
          <tbody>${ctx.plans.map(p => `<tr><td class="text-mono">${esc(p.id)}</td><td class="semibold">${esc(p.patientName)}</td><td>${esc(p.title)}</td><td>${p.sessionsCompleted || 0}</td><td>${MedoraComponents.renderBadge(p.status)}</td><td>${esc(p.closureReason || '—')}</td></tr>`).join('') || '<tr><td colspan="6" class="text-sub">No therapy plans match filters.</td></tr>'}</tbody>
        </table>
      </div>
    `;
  }

  function selectType(t) { reportType = t; MedoraRouter.resolve(); }

  function downloadCsv() {
    const sessions = MedoraStore.getSessions();
    const lines = ['SessionID,Date,Time,Patient,MRN,Mode,Status'];
    sessions.forEach(s => lines.push([s.id, s.date, s.startTime, `"${s.patientName}"`, s.mrn, s.mode, s.status].join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `MEDORA_AHP_${reportType}_${MedoraAHPData.TODAY}.csv`;
    a.click();
    MedoraComponents.showToast('CSV exported.', 'success');
  }

  return { render, selectType, downloadCsv };
})();
