/**
 * MEDORA PLATFORM SUPPORT PANEL — NOTIFICATIONS / ALERTS DESK (PSUP-P1-009)
 */

window.NotificationsPage = (function() {
  'use strict';

  let activeTab = 'All Alerts';

  function render(container, params = {}) {
    if (params.tab) activeTab = params.tab;
    const alerts = MedoraStore.getAlerts();
    const tabs = ['All Alerts', 'Server Alerts', 'Integration Alerts', 'Ticket Alerts', 'Security Alerts'];

    const filtered = alerts.filter(a => activeTab === 'All Alerts' || a.category === activeTab);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Notifications &amp; Technical Alerts Desk</h1>
          <div class="text-sub" style="margin-top:4px;">Monitor infrastructure, integration, SLA, and security alerts. High-priority alerts require acknowledgment.</div>
        </div>
      </div>

      <div class="tabs-bar">
        ${tabs.map(t => {
          const cnt = t === 'All Alerts' ? alerts.length : alerts.filter(a => a.category === t).length;
          return `<button type="button" class="tab-btn ${activeTab === t ? 'active' : ''}" onclick="NotificationsPage.setTab('${t}')">${t} <span class="tab-count">${cnt}</span></button>`;
        }).join('')}
      </div>

      <div class="card">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Alert Title</th>
                <th>Source</th>
                <th>Severity</th>
                <th>Detected</th>
                <th>Affected Service / Facility</th>
                <th>Ack Status</th>
                <th>Resolution</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(a => `
                <tr>
                  <td class="text-mono semibold">${a.id}</td>
                  <td class="semibold">${a.title}</td>
                  <td>${a.source}</td>
                  <td>${MedoraComponents.renderBadge(a.severity)}</td>
                  <td>${a.detectedAt}</td>
                  <td>${a.affectedService}</td>
                  <td>${MedoraComponents.renderBadge(a.acknowledged ? 'Acknowledged' : 'Pending')}</td>
                  <td>${MedoraComponents.renderBadge(a.resolved ? 'Resolved' : 'Active')}</td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="NotificationsPage.viewAlertDetails('${a.id}')">View Details</button>
                    ${!a.acknowledged ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraStore.acknowledgeAlert('${a.id}'); NotificationsPage.render(document.getElementById('page-content')); MedoraComponents.showToast('Alert ${a.id} acknowledged.');">Acknowledge</button>` : ''}
                    ${a.linkedTicketId
                      ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('tickets?id=${a.linkedTicketId}')">View Linked Ticket</button>`
                      : `<button type="button" class="btn btn-outline-dark btn-sm" onclick="NotificationsPage.createTicketFromAlert('${a.id}')">Create Support Ticket</button>`}
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="9" class="text-sub">No alerts in this category.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function viewAlertDetails(alertId) {
    const a = MedoraStore.getAlertById(alertId);
    if (!a) return;
    MedoraComponents.openModal({
      title: `Alert Details — ${a.id}`,
      bodyHtml: `
        <div class="detail-info-grid" style="margin-bottom:14px;">
          <div><div class="info-field-label">Severity</div><div>${MedoraComponents.renderBadge(a.severity)}</div></div>
          <div><div class="info-field-label">Source</div><div class="semibold">${a.source}</div></div>
          <div><div class="info-field-label">Detected</div><div>${a.detectedAt}</div></div>
        </div>
        <div class="info-field-label">Affected Service / Facility</div>
        <div style="margin-bottom:12px;">${a.affectedService}</div>
        <div class="info-field-label">Summary</div>
        <p style="margin-top:4px; margin-bottom:12px;">${a.summary}</p>
        <div class="info-field-label">Acknowledgment</div>
        <div>${a.acknowledged ? `Acknowledged by ${a.acknowledgedBy} (Note: Acknowledging does not resolve the underlying issue)` : 'Pending acknowledgment'}</div>
      `,
      footerHtml: `
        ${!a.acknowledged ? `<button type="button" class="btn btn-primary" onclick="MedoraStore.acknowledgeAlert('${a.id}'); MedoraComponents.closeModal(); MedoraComponents.showToast('Alert acknowledged.'); if(document.getElementById('page-content')) MedoraRouter.handleRouteChange();">Acknowledge</button>` : ''}
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function createTicketFromAlert(alertId) {
    const a = MedoraStore.getAlertById(alertId);
    if (!a) return;
    if (a.linkedTicketId) {
      MedoraComponents.showToast(`Active ticket ${a.linkedTicketId} already exists for this alert.`);
      return;
    }
    TicketsPage.openCreateModal({
      alertId: a.id,
      title: a.title,
      facilityId: a.facilityId,
      priority: a.severity === 'Critical' ? 'Critical' : 'High',
      category: a.category === 'Integration Alerts' ? 'Integration Failure' : (a.category === 'Security Alerts' ? 'Security Issue' : 'System Availability'),
      description: a.summary
    });
  }

  return {
    render,
    viewAlertDetails,
    createTicketFromAlert,
    setTab: (t) => { activeTab = t; render(document.getElementById('page-content')); }
  };
})();
