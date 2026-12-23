/**
 * MEDORA PLATFORM SUPPORT PANEL — SYSTEM MONITORING MODULE (PSUP-P1-004)
 * Strictly read-only simulated platform availability and service health monitoring.
 */

window.SystemMonitoringPage = (function() {
  'use strict';

  let activeTab = 'services';

  function render(container, params = {}) {
    if (params.tab) activeTab = params.tab;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>System Monitoring</h1>
          <div class="text-sub" style="margin-top:4px;">Read-only platform-wide availability, API health, database status, background jobs, and error logs (Simulated Data).</div>
        </div>
        <span class="tag-chip">Read-Only Monitoring</span>
      </div>

      <div class="tabs-bar">
        <button type="button" class="tab-btn ${activeTab === 'services' ? 'active' : ''}" onclick="SystemMonitoringPage.setTab('services')">Service Status</button>
        <button type="button" class="tab-btn ${activeTab === 'apis' ? 'active' : ''}" onclick="SystemMonitoringPage.setTab('apis')">API Status</button>
        <button type="button" class="tab-btn ${activeTab === 'databases' ? 'active' : ''}" onclick="SystemMonitoringPage.setTab('databases')">Database Status</button>
        <button type="button" class="tab-btn ${activeTab === 'jobs' ? 'active' : ''}" onclick="SystemMonitoringPage.setTab('jobs')">Background Jobs</button>
        <button type="button" class="tab-btn ${activeTab === 'errors' ? 'active' : ''}" onclick="SystemMonitoringPage.setTab('errors')">Error Logs</button>
      </div>

      <div class="card">
        <div class="table-responsive">
          ${renderTabTable()}
        </div>
      </div>
    `;
  }

  function resolveLinkedTicket(explicitId, serviceId) {
    if (explicitId) return explicitId;
    const active = MedoraStore.findActiveTicketByIncident('', serviceId);
    return active ? active.id : '';
  }

  function actionButtons(tabType, recordId, itemName, status, summary, explicitTicket, category = 'System Availability') {
    const linkedTicket = resolveLinkedTicket(explicitTicket, recordId);
    const isHealthy = ['operational', 'completed', 'passed'].includes((status || '').toLowerCase());
    let secondBtn = '';

    if (linkedTicket) {
      secondBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${linkedTicket}')">View Linked Ticket (${linkedTicket})</button>`;
    } else if (!isHealthy) {
      const prio = (status || '').toLowerCase() === 'unavailable' || (status || '').toLowerCase() === 'critical' || (status || '').toLowerCase() === 'failed' ? 'Critical' : 'High';
      secondBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="TicketsPage.openCreateModal({title:'${itemName.replace(/'/g, "\\'")} — ${status}', category:'${category}', priority:'${prio}', affectedPortal:'All Portals / Platform-Wide', facilityId:'all', linkedServiceId:'${recordId}', description:'${summary.replace(/'/g, "\\'")}'})">Create Support Ticket</button>`;
    }

    return `
      <button type="button" class="btn btn-secondary btn-sm" onclick="SystemMonitoringPage.openRecordDetails('${tabType}', '${recordId}')">View Details</button>
      ${secondBtn}
    `;
  }

  function renderTabTable() {
    if (activeTab === 'services') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Service Name</th>
              <th>Environment</th>
              <th>Current Status</th>
              <th>Availability</th>
              <th>Last Health Check</th>
              <th>Last Incident</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.SERVICES.map(s => `
              <tr>
                <td class="semibold">${s.name}</td>
                <td>${s.env}</td>
                <td>${MedoraComponents.renderBadge(s.status)}</td>
                <td class="text-mono">${s.availability}</td>
                <td>${s.lastCheck}</td>
                <td>${s.lastIncident}</td>
                <td style="text-align:right; white-space:nowrap;">${actionButtons('services', s.id, s.name, s.status, s.technicalSummary, s.linkedTicket, 'System Availability')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'apis') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>API Name</th>
              <th>Status</th>
              <th>Response Time</th>
              <th>Error Rate</th>
              <th>Last Checked</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.APIS.map(a => `
              <tr>
                <td class="semibold">${a.name}</td>
                <td>${MedoraComponents.renderBadge(a.status)}</td>
                <td class="text-mono">${a.responseTime}</td>
                <td class="text-mono">${a.errorRate}</td>
                <td>${a.lastChecked}</td>
                <td style="text-align:right; white-space:nowrap;">${actionButtons('apis', a.id, a.name, a.status, a.technicalSummary, a.linkedTicket, 'System Availability')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'databases') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Database Name</th>
              <th>Availability</th>
              <th>Connection Status</th>
              <th>Storage Usage</th>
              <th>Last Health Check</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.DATABASES.map(d => `
              <tr>
                <td class="semibold">${d.name}</td>
                <td>${MedoraComponents.renderBadge(d.availability)}</td>
                <td>${d.connectionStatus}</td>
                <td class="text-mono">${d.storageUsage}</td>
                <td>${d.lastCheck}</td>
                <td style="text-align:right; white-space:nowrap;">${actionButtons('databases', d.id, d.name, d.availability, d.technicalSummary, d.linkedTicket, 'Backup & Recovery')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    if (activeTab === 'jobs') {
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Job ID</th>
              <th>Job Name</th>
              <th>Scheduled Time</th>
              <th>Last Execution</th>
              <th>Next Execution</th>
              <th>Execution Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${MedoraData.BACKGROUND_JOBS.map(j => `
              <tr>
                <td class="text-mono semibold">${j.id}</td>
                <td class="semibold">${j.name}</td>
                <td>${j.schedule}</td>
                <td>${j.lastExecution}</td>
                <td>${j.nextExecution}</td>
                <td>${MedoraComponents.renderBadge(j.status)}</td>
                <td style="text-align:right; white-space:nowrap;">${actionButtons('jobs', j.id, j.name, j.status, j.technicalSummary, j.linkedTicket, 'System Availability')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
    return `
      <table class="table">
        <thead>
          <tr>
            <th>Error ID</th>
            <th>Timestamp</th>
            <th>Affected Service</th>
            <th>Severity</th>
            <th>Error Summary</th>
            <th>Related Ticket</th>
            <th style="text-align:right;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${MedoraData.ERROR_LOGS.map(e => `
            <tr>
              <td class="text-mono semibold">${e.id}</td>
              <td>${e.timestamp}</td>
              <td class="semibold">${e.service}</td>
              <td>${MedoraComponents.renderBadge(e.severity)}</td>
              <td>${e.summary}</td>
              <td class="text-mono">${e.linkedTicket || '-'}</td>
              <td style="text-align:right; white-space:nowrap;">${actionButtons('errors', e.id, e.id + ' — ' + e.service, e.severity, e.summary, e.linkedTicket, 'Software Error')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function openRecordDetails(tabType, recordId) {
    let fields = [];
    let title = 'Monitoring Details';
    let summary = '';
    let linkedTicket = '';

    if (tabType === 'services') {
      const s = MedoraData.SERVICES.find(x => x.id === recordId);
      if (!s) return;
      title = `Service Details — ${s.name}`;
      summary = s.technicalSummary;
      linkedTicket = resolveLinkedTicket(s.linkedTicket, s.id);
      fields = [
        ['Service Name', s.name],
        ['Environment', s.env],
        ['Current Status', MedoraComponents.renderBadge(s.status)],
        ['Availability Percentage', `<span class="text-mono semibold">${s.availability}</span>`],
        ['Response Time', `<span class="text-mono">${s.responseTime}</span>`],
        ['Error Rate', `<span class="text-mono">${s.errorRate}</span>`],
        ['Last Health Check', s.lastCheck],
        ['Last Incident', s.lastIncident]
      ];
    } else if (tabType === 'apis') {
      const a = MedoraData.APIS.find(x => x.id === recordId);
      if (!a) return;
      title = `API Details — ${a.name}`;
      summary = a.technicalSummary;
      linkedTicket = resolveLinkedTicket(a.linkedTicket, a.id);
      fields = [
        ['API Name', a.name],
        ['Current Status', MedoraComponents.renderBadge(a.status)],
        ['Response Time', `<span class="text-mono">${a.responseTime}</span>`],
        ['Error Rate', `<span class="text-mono">${a.errorRate}</span>`],
        ['Last Checked', a.lastChecked]
      ];
    } else if (tabType === 'databases') {
      const d = MedoraData.DATABASES.find(x => x.id === recordId);
      if (!d) return;
      title = `Database Details — ${d.name}`;
      summary = d.technicalSummary;
      linkedTicket = resolveLinkedTicket(d.linkedTicket, d.id);
      fields = [
        ['Database Name', d.name],
        ['Availability', MedoraComponents.renderBadge(d.availability)],
        ['Connection Status', d.connectionStatus],
        ['Storage Usage', `<span class="text-mono">${d.storageUsage}</span>`],
        ['Last Health Check', d.lastCheck]
      ];
    } else if (tabType === 'jobs') {
      const j = MedoraData.BACKGROUND_JOBS.find(x => x.id === recordId);
      if (!j) return;
      title = `Background Job — ${j.name}`;
      summary = j.technicalSummary;
      linkedTicket = resolveLinkedTicket(j.linkedTicket, j.id);
      fields = [
        ['Job ID', `<span class="text-mono">${j.id}</span>`],
        ['Job Name', j.name],
        ['Schedule', j.schedule],
        ['Execution Status', MedoraComponents.renderBadge(j.status)],
        ['Last Execution', j.lastExecution],
        ['Next Execution', j.nextExecution]
      ];
    } else {
      const e = MedoraData.ERROR_LOGS.find(x => x.id === recordId);
      if (!e) return;
      title = `Error Log — ${e.id}`;
      summary = e.summary;
      linkedTicket = resolveLinkedTicket(e.linkedTicket, e.id);
      fields = [
        ['Error ID', `<span class="text-mono">${e.id}</span>`],
        ['Affected Service', e.service],
        ['Severity', MedoraComponents.renderBadge(e.severity)],
        ['Timestamp', e.timestamp]
      ];
    }

    MedoraComponents.openModal({
      title,
      size: 'lg',
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('monitoring')}
          <div>Read-only simulated telemetry snapshot. No credentials, tokens, or clinical payloads are exposed.</div>
        </div>
        <div class="detail-info-grid" style="margin-bottom:16px;">
          ${fields.map(([lbl, val]) => `
            <div>
              <div class="info-field-label">${lbl}</div>
              <div class="info-field-value">${val}</div>
            </div>
          `).join('')}
        </div>
        <div style="padding-top:12px; border-top:1px solid var(--border-light);">
          <div class="info-field-label">Technical Summary</div>
          <p style="margin-top:4px; margin-bottom:12px;">${summary}</p>
          ${linkedTicket ? `
            <div class="info-field-label">Linked Support Ticket</div>
            <div style="margin-top:4px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('tickets?id=${linkedTicket}')">
                Open ${linkedTicket}
              </button>
            </div>
          ` : ''}
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function viewDetails(title, summary) {
    MedoraComponents.openModal({
      title: `Details — ${title}`,
      bodyHtml: `
        <div class="security-notice">
          ${MedoraComponents.getIcon('monitoring')}
          <div>Read-only simulated record. No credentials, tokens, or clinical payloads are exposed.</div>
        </div>
        <div class="info-field-label">Technical Summary</div>
        <p style="margin-top:4px;">${summary}</p>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  return {
    render,
    openRecordDetails,
    viewDetails,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); }
  };
})();
