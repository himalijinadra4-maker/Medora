/**
 * MEDORA PLATFORM SUPPORT PANEL — REPORTS MODULE (PSUP-P1-010)
 * Simplified technical operational reports generated from live prototype datasets.
 */

window.ReportsPage = (function() {
  'use strict';

  let lastConfig = {
    type: 'Ticket Report',
    scope: 'all',
    start: '2026-12-01',
    end: '2026-12-18',
    team: 'All Teams'
  };

  function isTeamApplicable(type) {
    return type === 'Ticket Report' || type === 'SLA Report';
  }

  function render(container) {
    const showTeam = isTeamApplicable(lastConfig.type);

    container.innerHTML = `
      <div class="page-header no-print">
        <div>
          <h1>Technical Operational Reports</h1>
          <div class="text-sub" style="margin-top:4px;">Generate Ticket, SLA, System Availability, and Technical Incident reports from existing portal datasets.</div>
        </div>
      </div>

      <div class="card card-padded no-print" style="margin-bottom:20px;">
        <h3 style="margin-bottom:14px;">Report Parameters</h3>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Report Type</label>
            <select class="form-control" id="rep-type" onchange="ReportsPage.onTypeChange(this.value)">
              ${['Ticket Report', 'SLA Report', 'System Availability Report', 'Technical Incident Report'].map(t => `<option value="${t}" ${lastConfig.type === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Facility / Platform Scope</label>
            <select class="form-control" id="rep-scope">
              ${MedoraData.FACILITIES.map(f => `<option value="${f.id}" ${lastConfig.scope === f.id ? 'selected' : ''}>${f.name}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">From Date</label>
            <input type="date" class="form-control" id="rep-start" value="${lastConfig.start}" />
          </div>
          <div class="form-group">
            <label class="form-label">To Date</label>
            <input type="date" class="form-control" id="rep-end" value="${lastConfig.end}" />
          </div>
          ${showTeam ? `
            <div class="form-group">
              <label class="form-label">Relevant Team</label>
              <select class="form-control" id="rep-team">
                <option value="All Teams">All Teams</option>
                ${MedoraData.TEAMS.map(tm => `<option value="${tm}" ${lastConfig.team === tm ? 'selected' : ''}>${tm}</option>`).join('')}
              </select>
            </div>
          ` : ''}
        </div>
        <div style="margin-top:6px;">
          <button type="button" class="btn btn-primary" onclick="ReportsPage.generateReport()">Generate Report</button>
        </div>
      </div>

      <div id="report-preview-container">
        ${buildPreviewHtml()}
      </div>
    `;
  }

  function getReportDataset() {
    const scopeId = lastConfig.scope;
    const tickets = MedoraStore.getAllTickets().filter(t => scopeId === 'all' || t.facilityId === scopeId || t.facilityId === 'all')
      .filter(t => !isTeamApplicable(lastConfig.type) || lastConfig.team === 'All Teams' || t.assignedTeam === lastConfig.team);
    const alerts = MedoraStore.getAllAlerts().filter(a => scopeId === 'all' || a.facilityId === scopeId || a.facilityId === 'all');

    if (lastConfig.type === 'System Availability Report') {
      return {
        stats: [
          { label: 'Monitored Services', val: MedoraData.SERVICES.length, alert: false },
          { label: 'Operational', val: MedoraData.SERVICES.filter(s => s.status === 'Operational').length, alert: false },
          { label: 'Degraded / Unavailable', val: MedoraData.SERVICES.filter(s => s.status !== 'Operational').length, alert: true }
        ],
        headers: ['Service Name', 'Environment', 'Status', 'Availability', 'Last Incident'],
        rows: MedoraData.SERVICES.map(s => [s.name, s.env, s.status, s.availability, s.lastIncident])
      };
    }
    if (lastConfig.type === 'Technical Incident Report') {
      return {
        stats: [
          { label: 'Total Alerts', val: alerts.length, alert: false },
          { label: 'Critical Alerts', val: alerts.filter(a => a.severity === 'Critical').length, alert: true },
          { label: 'Acknowledged', val: alerts.filter(a => a.acknowledged).length, alert: false }
        ],
        headers: ['Alert ID', 'Title', 'Severity', 'Affected Service', 'Ack Status'],
        rows: alerts.map(a => [a.id, a.title, a.severity, a.affectedService, a.acknowledged ? 'Acknowledged' : 'Pending'])
      };
    }
    if (lastConfig.type === 'SLA Report') {
      return {
        stats: [
          { label: 'Tickets Evaluated', val: tickets.length, alert: false },
          { label: 'SLA Breached', val: tickets.filter(t => t.slaStatus === 'Breached').length, alert: true },
          { label: 'SLA On Track / Met', val: tickets.filter(t => t.slaStatus !== 'Breached').length, alert: false }
        ],
        headers: ['Ticket ID', 'Priority', 'Assigned Team', 'SLA Status', 'Remaining / Outcome'],
        rows: tickets.map(t => [t.id, t.priority, t.assignedTeam || 'Unassigned', t.slaStatus, t.remainingTime])
      };
    }
    return {
      stats: [
        { label: 'Total Tickets', val: tickets.length, alert: false },
        { label: 'Open / Escalated', val: tickets.filter(t => !['Resolved', 'Closed'].includes(t.status)).length, alert: false },
        { label: 'Resolved / Closed', val: tickets.filter(t => ['Resolved', 'Closed'].includes(t.status)).length, alert: false }
      ],
      headers: ['Ticket ID', 'Issue Title', 'Facility', 'Priority', 'Status'],
      rows: tickets.map(t => [t.id, t.title, t.facility, t.priority, t.status])
    };
  }

  function buildPreviewHtml() {
    const profile = MedoraStore.getProfile();
    const facName = (MedoraData.FACILITIES.find(f => f.id === lastConfig.scope) || MedoraData.FACILITIES[0]).name;
    const data = getReportDataset();

    return `
      <div class="card card-padded">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; border-bottom:1px solid var(--border-color); padding-bottom:14px; margin-bottom:16px;">
          <div>
            <h2>${lastConfig.type}</h2>
            <div class="text-sub">Scope: <strong>${facName}</strong>${isTeamApplicable(lastConfig.type) ? ` · Team: <strong>${lastConfig.team}</strong>` : ''} · Period: ${lastConfig.start} to ${lastConfig.end}</div>
            <div class="text-sub" style="margin-top:2px;">Generated By: ${profile.name} (${profile.staffId}) · ${MedoraStore.nowStamp()}</div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;" class="no-print">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">${MedoraComponents.getIcon('printer')} Print / Download PDF</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="ReportsPage.downloadCsv()">${MedoraComponents.getIcon('download')} Download CSV</button>
          </div>
        </div>

        <div class="detail-info-grid" style="margin-bottom:18px;">
          ${data.stats.map(st => `
            <div class="stat-card ${st.alert && st.val > 0 ? 'alert-stat' : ''}" style="min-height:84px;">
              <div class="stat-label">${st.label}</div>
              <div class="stat-value" style="font-size:22px; margin:4px 0 0 0;">${st.val}</div>
            </div>
          `).join('')}
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead><tr>${data.headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
            <tbody>
              ${data.rows.length ? data.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${data.headers.length}" class="text-sub">No matching records for selected criteria.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function onTypeChange(newType) {
    lastConfig.type = newType;
    render(document.getElementById('page-content'));
  }

  function generateReport() {
    const teamEl = document.getElementById('rep-team');
    lastConfig = {
      type: document.getElementById('rep-type').value,
      scope: document.getElementById('rep-scope').value,
      start: document.getElementById('rep-start').value,
      end: document.getElementById('rep-end').value,
      team: teamEl ? teamEl.value : 'All Teams'
    };
    document.getElementById('report-preview-container').innerHTML = buildPreviewHtml();
    MedoraComponents.showToast(`${lastConfig.type} generated.`);
  }

  function downloadCsv() {
    const data = getReportDataset();
    const lines = [data.headers.join(','), ...data.rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${lastConfig.type.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    MedoraComponents.showToast('CSV report downloaded.');
  }

  return { render, onTypeChange, generateReport, downloadCsv };
})();
