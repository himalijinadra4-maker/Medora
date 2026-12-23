/**
 * MEDORA PLATFORM SUPPORT PANEL — DASHBOARD OVERVIEW
 */

window.DashboardPage = (function() {
  'use strict';

  function render(container) {
    const facility = MedoraStore.getActiveFacility();
    const metrics = MedoraStore.getSummaryMetrics();
    const tickets = MedoraStore.getTickets().slice(0, 5);
    const alerts = MedoraStore.getAlerts().filter(a => !a.resolved).slice(0, 4);

    const servicesSummary = [
      { name: 'Application Services', status: MedoraData.SERVICES[0].status, note: 'Core portals & UI delivery' },
      { name: 'Database', status: MedoraData.DATABASES[0].availability, note: 'Primary clinical cluster' },
      { name: 'Authentication API', status: MedoraData.APIS[0].status, note: 'SSO & mandatory MFA gateway' },
      { name: 'External Integrations', status: MedoraData.INTEGRATIONS.some(i => i.status !== 'Operational') ? 'Degraded' : 'Operational', note: 'HL7/FHIR, SMS & Payment' },
      { name: 'Background Jobs', status: MedoraData.BACKGROUND_JOBS.some(j => j.status === 'Failed') ? 'Degraded' : 'Operational', note: 'Backup & retry workers' }
    ];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Platform Support Overview</h1>
          <div class="text-sub" style="margin-top:4px;">
            Technical support, system health and infrastructure monitoring. · Scope: <strong>${facility.name}</strong>
          </div>
        </div>
      </div>

      <!-- 9 KPI Cards (5 top row + 4 bottom row) -->
      <div class="dashboard-stats-grid">
        ${MedoraComponents.renderSummaryCard('tickets', 'Open Tickets', metrics.openTickets, 'Active technical support queue', '', 'tickets')}
        ${MedoraComponents.renderSummaryCard('alertTriangle', 'Critical Technical Alerts', metrics.criticalAlerts, 'Immediate attention required', metrics.criticalAlerts > 0 ? 'alert-stat' : 'alt-kpi', 'notifications')}
        ${MedoraComponents.renderSummaryCard('clock', 'SLA Breached Tickets', metrics.slaBreached, 'Exceeded demonstration target', metrics.slaBreached > 0 ? 'alert-stat' : '', 'tickets?tab=escalated')}
        ${MedoraComponents.renderSummaryCard('monitoring', 'System Availability', metrics.systemAvailability, 'Platform-wide uptime (Simulated)', 'alt-kpi', 'system-monitoring')}
        ${MedoraComponents.renderSummaryCard('devices', 'Registered Devices', metrics.registeredDevices, 'Managed endpoints in scope', '', 'device-management')}
        ${MedoraComponents.renderSummaryCard('integrations', 'Integration Failures', metrics.integrationFailures, 'Degraded or failing interfaces', metrics.integrationFailures > 0 ? 'alert-stat' : 'alt-kpi', 'integration-monitoring')}
        ${MedoraComponents.renderSummaryCard('users', 'Pending Account Issues', metrics.pendingAccountIssues, 'Locked or MFA re-enrollment', '', 'user-support?tab=locked')}
        ${MedoraComponents.renderSummaryCard('backup', 'Backup Failures', metrics.backupFailures, 'Overnight recovery alerts', metrics.backupFailures > 0 ? 'alert-stat' : 'alt-kpi', 'backup-recovery')}
        ${MedoraComponents.renderSummaryCard('check', 'Resolved Today', metrics.resolvedToday, 'Completed support tickets', '', 'tickets?tab=resolved')}
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions-grid">
        <button type="button" class="quick-action-btn" onclick="TicketsPage.openCreateModal()">
          ${MedoraComponents.getIcon('plus')} <span>Create Support Ticket</span>
        </button>
        <button type="button" class="quick-action-btn" onclick="MedoraRouter.navigate('user-support')">
          ${MedoraComponents.getIcon('users')} <span>Search User Account</span>
        </button>
        <button type="button" class="quick-action-btn" onclick="MedoraRouter.navigate('system-monitoring')">
          ${MedoraComponents.getIcon('monitoring')} <span>View System Health</span>
        </button>
        <button type="button" class="quick-action-btn" onclick="MedoraRouter.navigate('device-management')">
          ${MedoraComponents.getIcon('devices')} <span>Manage Devices</span>
        </button>
      </div>

      <!-- Primary 2-Column Grid -->
      <div class="dashboard-grid-2">
        <!-- Recent Support Tickets -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('tickets')} Recent Support Tickets</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets')">View All</button>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Issue Title</th>
                  <th>Reported By</th>
                  <th>Facility</th>
                  <th>Priority</th>
                  <th>Assigned To</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${tickets.length ? tickets.map(t => `
                  <tr>
                    <td class="text-mono semibold" style="white-space:nowrap;">${t.id}</td>
                    <td class="truncate" style="max-width:150px;" title="${t.title}">${t.title}</td>
                    <td style="white-space:nowrap;">${t.reportedBy}</td>
                    <td class="truncate" style="max-width:120px;" title="${t.facility}">${t.facility}</td>
                    <td>${MedoraComponents.renderBadge(t.priority)}</td>
                    <td class="truncate" style="max-width:120px;" title="${t.assignedTo}">${t.assignedTo}</td>
                    <td>${MedoraComponents.renderBadge(t.status)}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${t.id}')">View</button>
                    </td>
                  </tr>
                `).join('') : `<tr><td colspan="8" class="text-sub">No tickets in selected facility scope.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Right Column: Infrastructure Attention + System Health -->
        <div style="display:flex; flex-direction:column; gap:18px;">
          <div class="card">
            <div class="card-header">
              <div class="card-title">${MedoraComponents.getIcon('alertTriangle')} Infrastructure Attention Required</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('notifications')">Alerts Desk</button>
            </div>
            <div class="card-body" style="display:flex; flex-direction:column; gap:12px;">
              ${alerts.length ? alerts.map(a => `
                <div style="border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; background:#FAFAFA;">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                    <div class="semibold">${a.title}</div>
                    ${MedoraComponents.renderBadge(a.severity)}
                  </div>
                  <div class="text-sub" style="margin:4px 0 8px 0;">${a.affectedService} · ${a.detectedAt}</div>
                  <div style="display:flex; gap:8px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="NotificationsPage.viewAlertDetails('${a.id}')">View Details</button>
                    ${!a.acknowledged ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraStore.acknowledgeAlert('${a.id}'); DashboardPage.render(document.getElementById('page-content')); MedoraComponents.showToast('Alert ${a.id} acknowledged.');">Acknowledge</button>` : `<span class="tag-chip">Acknowledged</span>`}
                  </div>
                </div>
              `).join('') : `<div class="text-sub">No unacknowledged infrastructure alerts in scope.</div>`}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div class="card-title">${MedoraComponents.getIcon('monitoring')} System Health Summary</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('system-monitoring')">Details</button>
            </div>
            <div class="card-body" style="display:flex; flex-direction:column; gap:10px;">
              ${servicesSummary.map(s => `
                <div style="display:flex; align-items:center; justify-content:space-between; padding-bottom:8px; border-bottom:1px solid var(--border-light);">
                  <div>
                    <div class="semibold">${s.name}</div>
                    <div class="text-sub">${s.note}</div>
                  </div>
                  ${MedoraComponents.renderBadge(s.status)}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return { render };
})();
