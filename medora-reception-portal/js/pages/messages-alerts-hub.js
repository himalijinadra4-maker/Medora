/**
 * MEDORA RECEPTION PORTAL — MESSAGES & ALERTS HUB
 * Combines 2 modules into 3 internal tabs:
 * - REC-P1-020 Communication (Messages)
 * - REC-P1-019 Notifications (Notifications)
 * - Priority Alerts (Dedicated Front-Desk Priority Alert Desk)
 */

window.MedoraMessagesAlertsHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;

  function render(container, activeTab = 'messages') {
    const store = window.MedoraStore;
    const notifications = store.getFacilityNotifications ? store.getFacilityNotifications() : [];
    const unreadCount = notifications.filter(n => !n.read).length;
    const conversations = store.getFacilityConversations ? store.getFacilityConversations() : [];
    const clinicalAlerts = store.getClinicalAlerts ? store.getClinicalAlerts() : [];
    const activeClinicalAlerts = clinicalAlerts.filter(a => {
      const st = store.getCanonicalAlertStatus ? store.getCanonicalAlertStatus(a) : a.status;
      return st !== 'Resolved';
    });
    const priorityCount = activeClinicalAlerts.filter(a => {
      const st = store.getCanonicalAlertStatus ? store.getCanonicalAlertStatus(a) : a.status;
      return st === 'Pending Acknowledgement' || a.severity === 'Critical';
    }).length;

    const tabMapping = {
      'messages': 'messages',
      'chat': 'messages',
      'communication': 'messages',
      'notifications': 'notifications',
      'alerts': 'priority',
      'priority': 'priority',
      'priority-alerts': 'priority'
    };

    let currentTab = tabMapping[activeTab] || 'messages';

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Messages & Alerts</h1>
          <p class="page-subtitle">Inter-departmental communications, simulated front-desk messaging, time-critical alerts and notifications.</p>
        </div>
      </div>

      <!-- 3 Primary Internal Tabs -->
      <div class="tabs-header" id="messages-alerts-hub-tabs">
        <button class="tab-btn ${currentTab === 'messages' ? 'active' : ''}" data-tab="messages">
          Messages <span class="tab-count">${conversations.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'notifications' ? 'active' : ''}" data-tab="notifications">
          Notifications <span class="tab-count">${unreadCount} Unread</span>
        </button>
        <button class="tab-btn ${currentTab === 'priority' ? 'active' : ''}" data-tab="priority">
          Priority Alerts <span class="tab-count">${priorityCount} Active</span>
        </button>
      </div>

      <!-- Hub Content Area -->
      <div class="hub-content" id="messages-alerts-tab-content"></div>
    `;

    // Attach Tab Navigation using delegated listener (resilient to inner tab handlers)
    const hubTabsEl = container.querySelector('#messages-alerts-hub-tabs');
    if (hubTabsEl) {
      hubTabsEl.addEventListener('click', (e) => {
        const btn = e.target.closest('.tab-btn');
        if (!btn) return;
        const targetTab = btn.getAttribute('data-tab');
        if (targetTab) {
          switchTab(targetTab);
        }
      });
    }

    function switchTab(tabKey) {
      currentTab = tabKey;
      document.querySelectorAll('#messages-alerts-hub-tabs .tab-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-tab') === tabKey);
      });
      renderTab();
    }

    function renderPriorityAlertsTab(tabContent) {
      const alerts = activeClinicalAlerts;

      tabContent.innerHTML = `
        <div class="card" style="margin-bottom:16px;">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('alertTriangle')}
              <span>Front-Desk Active Priority Alerts</span>
            </div>
            <span class="badge badge-critical">${alerts.length} Active</span>
          </div>
          <p style="font-size:12px; color:var(--text-secondary); margin-bottom:16px;">
            Active unresolved clinical alerts synchronized with the Clinical Alerts module. Resolved alerts are excluded from this priority feed.
          </p>

          ${alerts.length === 0 ? `
            <div style="text-align:center; padding:28px 16px; color:var(--text-secondary); font-size:13px;">
              All priority clinical alerts have been resolved.
            </div>
          ` : `
            <div style="display:flex; flex-direction:column; gap:12px;">
              ${alerts.map(a => {
                const status = store.getCanonicalAlertStatus ? store.getCanonicalAlertStatus(a) : a.status;
                const isCritical = a.severity === 'Critical';
                const restricted = store.isAlertConsentRestricted ? store.isAlertConsentRestricted(a) : false;
                const patientLabel = restricted ? '[Consent Restricted Patient]' : `${a.patientName} (${a.mrn || a.patientId})`;
                const descLabel = restricted ? 'Clinical details restricted under active patient consent preferences.' : a.description;
                const statusBadgeClass = status === 'Acknowledged' ? 'badge-mint' : (status === 'Staff Notified' ? 'badge-neutral' : 'badge-warning');

                return `
                  <div class="attention-alert-item" style="background:#FFFFFF; border:1px solid var(--border-color); border-left:4px solid ${isCritical ? 'var(--critical)' : 'var(--warning)'};">
                    <div style="min-width:0; flex:1;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <span class="text-mono" style="font-size:11.5px; font-weight:700;">${a.id}</span>
                        <span class="attention-alert-title">${a.title || a.type}</span>
                        <span class="badge ${isCritical ? 'badge-critical' : 'badge-warning'}">${a.severity}</span>
                        <span class="badge ${statusBadgeClass}">${status}</span>
                      </div>
                      <div class="attention-alert-desc">${descLabel}</div>
                      <div style="font-size:11px; color:var(--text-muted); margin-top:5px;">
                        <strong>${patientLabel}</strong> • ${a.department} • ${a.time}
                      </div>
                    </div>
                    <div style="display:flex; gap:8px; flex-shrink:0; align-items:center;">
                      <button class="btn btn-secondary btn-sm" onclick="window.MedoraClinicalAlertsPage.openAlertDetailsModal('${a.id}')">
                        View
                      </button>
                      ${status === 'Pending Acknowledgement' ? `
                        <button class="btn btn-primary btn-sm" onclick="window.MedoraClinicalAlertsPage.openAcknowledgeModal('${a.id}')">
                          Acknowledge
                        </button>
                      ` : `
                        <button class="btn btn-primary btn-sm" onclick="window.MedoraClinicalAlertsPage.openNotifyStaffModal('${a.id}')">
                          Notify Staff
                        </button>
                      `}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>
      `;
    }

    function renderTab() {
      const tabContent = document.getElementById('messages-alerts-tab-content');
      if (!tabContent) return;

      if (currentTab === 'messages') {
        window.MedoraMessagesPage.render(tabContent);
      } else if (currentTab === 'notifications') {
        window.MedoraNotificationsPage.render(tabContent);
      } else if (currentTab === 'priority') {
        renderPriorityAlertsTab(tabContent);
      }
    }

    // Initial render
    renderTab();
  }

  return { render };
})();
