/**
 * MEDORA DOCTOR PORTAL — MESSAGES & ALERTS MODULE
 * Unified clinical communication hub: 2-column secure messaging, institutional notifications, and priority alert dispatch.
 */

window.MessagesPage = (function() {
  'use strict';

  let currentTab = 'messages'; // 'messages', 'notifications', 'priority-alerts'
  let selectedConvId = null;
  let selectedCategory = 'All Recipients';
  let readFilter = 'all'; // 'all', 'unread'
  let searchTerm = '';

  const CATEGORY_OPTIONS = [
    'All Recipients',
    'Patients',
    'Doctors',
    'Nurses',
    'Laboratory Staff',
    'Radiology & Imaging',
    'Pharmacy',
    'Reception Staff',
    'Care Coordinators',
    'Remote Patient Monitoring Team',
    'Allied Health Professionals',
    'Administration'
  ];

  function render(container, params = {}) {
    if (params && params.tab) {
      currentTab = params.tab;
    }

    const facility = MedoraStore.getActiveFacility();
    let allMessages = MedoraStore.getMessages ? MedoraStore.getMessages() : [];
    if (!Array.isArray(allMessages)) allMessages = [];

    let notifications = MedoraStore.getNotifications ? MedoraStore.getNotifications() : [];
    if (!Array.isArray(notifications)) notifications = [];

    let rawPriority = MedoraStore.getPriorityAlerts ? MedoraStore.getPriorityAlerts() : [];
    let priorityAlerts = [];
    if (Array.isArray(rawPriority)) {
      priorityAlerts = rawPriority;
    } else if (rawPriority && Array.isArray(rawPriority.alerts)) {
      priorityAlerts = rawPriority.alerts;
    } else if (rawPriority && typeof rawPriority === 'object') {
      priorityAlerts = Object.values(rawPriority).filter(item => item && typeof item === 'object');
    }

    const unreadMsgCount = allMessages.filter(m => m && m.unread).length;
    const unreadNotifCount = notifications.filter(n => n && !n.read).length;
    const criticalAlertsCount = priorityAlerts.filter(a => a && !a.acknowledged).length;

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 20px;">
        <div>
          <h1>Messages & Alerts</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Secure Multidisciplinary Messaging, System Notifications & Priority Alerts for <strong>${facility.name}</strong>
          </div>
        </div>
        ${currentTab === 'messages' ? `
          <button class="btn btn-primary" onclick="MessagesPage.openNewConversationModal()">
            ${MedoraComponents.getIcon('plus')} New Conversation
          </button>
        ` : currentTab === 'notifications' ? `
          <button class="btn btn-secondary btn-sm" onclick="MessagesPage.markAllNotificationsRead()">
            ${MedoraComponents.getIcon('check')} Mark All as Read
          </button>
        ` : `
          <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('clinical-alerts')">
            Open Clinical Alerts Desk →
          </button>
        `}
      </div>

      <!-- Navigation Tabs -->
      <div class="tab-nav" style="margin-bottom: 18px;">
        <button class="tab-item ${currentTab === 'messages' ? 'active' : ''}" data-tab="messages">
          Secure Messages (${unreadMsgCount > 0 ? `<span class="badge-dot" style="background:var(--mint-text);"></span>` : ''}${allMessages.length})
        </button>
        <button class="tab-item ${currentTab === 'notifications' ? 'active' : ''}" data-tab="notifications">
          Notifications (${unreadNotifCount > 0 ? `<span class="badge-dot" style="background:#3B82F6;"></span>` : ''}${notifications.length})
        </button>
        <button class="tab-item ${currentTab === 'priority-alerts' ? 'active' : ''}" data-tab="priority-alerts">
          Priority Alerts (${criticalAlertsCount > 0 ? `<span class="badge-dot" style="background:var(--critical);"></span>` : ''}${priorityAlerts.length})
        </button>
      </div>

      <!-- Main Content Area -->
      ${currentTab === 'messages' 
        ? renderMessagesWorkspace(allMessages) 
        : currentTab === 'notifications' 
        ? renderNotificationsWorkspace(notifications) 
        : renderPriorityAlertsWorkspace(priorityAlerts)}
    `;

    attachListeners(container);
  }

  // =========================================================================
  // 1. MESSAGES WORKSPACE (2-COLUMN CHAT)
  // =========================================================================
  function renderMessagesWorkspace(allMessages) {
    let filtered = allMessages;

    // Filter by Recipient Category
    if (selectedCategory && selectedCategory !== 'All Recipients') {
      filtered = filtered.filter(m => {
        if (m.category === selectedCategory) return true;
        const role = (m.recipientRole || '').toLowerCase();
        const name = (m.recipientName || '').toLowerCase();
        if (selectedCategory === 'Patients') return m.type === 'patient' || role.includes('patient') || role.includes('p-');
        if (selectedCategory === 'Doctors') return /\b(md|dr\.|dr|physician|consultant|do)\b/i.test(role);
        if (selectedCategory === 'Nurses') return /\b(rn|nurse|bsn|lpn|np)\b/i.test(role);
        if (selectedCategory === 'Laboratory Staff') return role.includes('lab') || role.includes('patholog') || /\bmls\b/i.test(role) || name.includes('gomez') || name.includes('wu');
        if (selectedCategory === 'Radiology & Imaging') return role.includes('radiolog') || role.includes('imaging') || role.includes('pacs') || role.includes('mri');
        if (selectedCategory === 'Pharmacy') return role.includes('pharm') || name.includes('patel') || name.includes('wong');
        if (selectedCategory === 'Reception Staff') return role.includes('reception') || role.includes('front desk') || role.includes('intake') || role.includes('registration');
        if (selectedCategory === 'Care Coordinators') return role.includes('coordinator') || role.includes('navigator') || /\b(msw|lcsw)\b/i.test(role);
        if (selectedCategory === 'Remote Patient Monitoring Team') return role.includes('rpm') || role.includes('telemetry') || role.includes('monitoring');
        if (selectedCategory === 'Allied Health Professionals') return role.includes('therap') || role.includes('dietitian') || role.includes('nutrition') || /\bdpt\b/i.test(role);
        if (selectedCategory === 'Administration') return role.includes('director') || role.includes('admin') || role.includes('governance') || role.includes('cmio') || role.includes('quality');
        return false;
      });
    }

    const categoryTotalCount = filtered.length;
    const categoryUnreadCount = filtered.filter(m => m.unread).length;

    // Filter by Read / Unread
    if (readFilter === 'unread') {
      filtered = filtered.filter(m => m.unread);
    }

    // Filter by Search Query
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(m => 
        (m.recipientName || '').toLowerCase().includes(q) ||
        (m.recipientRole || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        (m.lastMessage || '').toLowerCase().includes(q)
      );
    }

    if (!selectedConvId || !filtered.some(m => m.id === selectedConvId)) {
      selectedConvId = filtered.length > 0 ? filtered[0].id : null;
    }

    const currentConv = MedoraStore.getConversationById(selectedConvId);

    return `
      <div class="messages-layout" style="min-width: 0; box-sizing: border-box; overflow: hidden;">
        <!-- Left Panel: Conversation List -->
        <div class="messages-sidebar" style="min-width: 0; box-sizing: border-box; overflow: hidden; display: flex; flex-direction: column;">
          <div style="padding: 12px; border-bottom: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 10px; box-sizing: border-box;">
            <!-- Recipient Category Dropdown -->
            <div>
              <label for="msg-category-filter" style="display: block; font-size: 11px; font-weight: 600; color: var(--text-secondary); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">Recipient Category</label>
              <select class="form-control" id="msg-category-filter" style="width: 100%; height: 34px; font-size: 12px; padding: 4px 8px; box-sizing: border-box; background-color: #FFFFFF;">
                ${CATEGORY_OPTIONS.map(cat => `
                  <option value="${cat}" ${cat === selectedCategory ? 'selected' : ''}>${cat}</option>
                `).join('')}
              </select>
            </div>

            <!-- Search input with inside search icon -->
            <div style="position: relative; display: flex; align-items: center; width: 100%; box-sizing: border-box;">
              <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); pointer-events: none; z-index: 2; display: inline-flex; align-items: center; color: var(--text-muted); width: 14px; height: 14px;">
                ${MedoraComponents.getIcon('search')}
              </span>
              <input type="text" class="form-control" id="msg-search-input" 
                     placeholder="Search name, department or role..." 
                     value="${searchTerm}" 
                     style="height: 34px; font-size: 12px; padding-left: 32px; width: 100%; box-sizing: border-box;" />
            </div>

            <!-- Compact All and Unread filter buttons -->
            <div style="display: flex; gap: 6px; align-items: center; box-sizing: border-box;">
              <button class="btn btn-sm ${readFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" id="filter-all" style="flex: 1; height: 28px; font-size: 11.5px; padding: 0 8px; justify-content: center;">
                All (${categoryTotalCount})
              </button>
              <button class="btn btn-sm ${readFilter === 'unread' ? 'btn-primary' : 'btn-secondary'}" id="filter-unread" style="flex: 1; height: 28px; font-size: 11.5px; padding: 0 8px; justify-content: center;">
                Unread (${categoryUnreadCount})
              </button>
            </div>
          </div>

          <div class="messages-list" style="flex: 1; min-width: 0; overflow-y: auto; overflow-x: hidden;">
            ${filtered.length === 0 ? `
              <div style="text-align: center; padding: 32px 16px; color: var(--text-secondary); font-size: 12px;">
                No matching conversations found for ${selectedCategory}.
              </div>
            ` : filtered.map(m => `
              <div class="conv-item ${m.id === selectedConvId ? 'active' : ''}" onclick="MessagesPage.selectConversation('${m.id}')" style="min-width: 0; box-sizing: border-box;">
                ${MedoraComponents.renderAvatar(m.recipientName, null, 36)}
                <div style="flex: 1; min-width: 0; overflow: hidden;">
                  <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 4px;">
                    <span style="font-weight: 600; font-size: 12.5px; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                      ${m.recipientName}
                    </span>
                    <span style="font-size: 10px; color: var(--text-muted); white-space: nowrap; flex-shrink: 0;">${m.timestamp}</span>
                  </div>
                  <div style="font-size: 11px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${m.recipientRole}</div>
                  <div class="truncate" style="font-size: 11.5px; color: ${m.unread ? 'var(--text-primary)' : 'var(--text-secondary)'}; font-weight: ${m.unread ? '600' : '400'}; margin-top: 2px;">
                    ${m.lastMessage}
                  </div>
                </div>
                ${m.unread ? `<span style="width: 7px; height: 7px; border-radius: 50%; background: var(--mint-text); flex-shrink: 0;"></span>` : ''}
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Right Panel: Active Chat -->
        <div class="messages-chat-pane" style="min-width: 0; overflow-x: hidden; display: flex; flex-direction: column; box-sizing: border-box;">
          ${currentConv ? `
            <div class="chat-pane-header" style="box-sizing: border-box; overflow: hidden;">
              <div style="display: flex; align-items: center; gap: 12px; min-width: 0; overflow: hidden;">
                ${MedoraComponents.renderAvatar(currentConv.recipientName, null, 36)}
                <div style="min-width: 0; overflow: hidden;">
                  <div style="font-weight: 600; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${currentConv.recipientName}</div>
                  <div class="text-sub" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${currentConv.recipientRole} · Active Channel</div>
                </div>
              </div>
              <div style="flex-shrink: 0;">
                ${(currentConv.type === 'patient' || (currentConv.recipientRole && currentConv.recipientRole.includes('P-'))) ? `
                  <button class="btn btn-secondary btn-sm" onclick="MessagesPage.openPatientRecord('${currentConv.recipientRole.split('(')[1]?.replace(')', '') || 'P-10294'}')">
                    ${MedoraComponents.getIcon('eye')} Open Patient Record
                  </button>
                ` : ''}
              </div>
            </div>

            <div class="chat-history" id="chat-history-scroll" style="flex: 1; overflow-y: auto; overflow-x: hidden; word-break: break-word; box-sizing: border-box;">
              <div style="text-align: center; margin-bottom: 12px;">
                <span class="tag-chip" style="font-size: 10px; background: #EDF1EF;">
                  Protected Physician Communications · Certified Demonstration
                </span>
              </div>

              ${(currentConv.history || currentConv.messages || []).map(msg => `
                <div class="chat-bubble ${msg.sender === 'doctor' ? 'outgoing' : 'incoming'}" style="word-break: break-word; overflow-wrap: break-word; max-width: 70%; box-sizing: border-box;">
                  <div>${msg.text}</div>
                  ${msg.attachment ? `
                    <div style="margin-top: 6px; padding: 4px 8px; background: rgba(0,0,0,0.06); border-radius: 4px; font-size: 11px; display: inline-flex; align-items: center; gap: 4px;">
                      ${MedoraComponents.getIcon('paperclip')} <span>Attachment: ${msg.attachment}</span>
                    </div>
                  ` : ''}
                  <div class="chat-time" style="font-size: 10px; opacity: 0.8; margin-top: 4px; text-align: right;">${msg.time}</div>
                </div>
              `).join('')}
            </div>

            <div class="chat-input-area" style="display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-top: 1px solid var(--border-color); box-sizing: border-box; min-width: 0;">
              <button class="btn btn-secondary btn-sm" id="btn-attach-chat" title="Attach Clinical Document" style="height: 38px; width: 38px; min-width: 38px; padding: 0; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                ${MedoraComponents.getIcon('paperclip')}
              </button>
              <input type="text" class="chat-input form-control" id="chat-reply-input" placeholder="Type clinical response or message..." style="height: 38px; flex: 1; min-width: 0; box-sizing: border-box;" />
              <button class="btn btn-primary" id="btn-send-message" style="height: 38px; flex-shrink: 0; white-space: nowrap;">
                ${MedoraComponents.getIcon('send')} Send
              </button>
            </div>
          ` : `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-secondary); font-size: 13px;">
              Select a clinical conversation from the left to read and reply.
            </div>
          `}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 2. NOTIFICATIONS WORKSPACE
  // =========================================================================
  function renderNotificationsWorkspace(notifications) {
    if (notifications.length === 0) {
      return `
        <div class="card" style="padding:40px; text-align:center; color:var(--text-secondary);">
          <div style="font-size:32px; margin-bottom:8px;">🔔</div>
          <div style="font-weight:600; font-size:14px; color:var(--text-primary); margin-bottom:4px;">No Notifications</div>
          <div style="font-size:12px;">You are completely up to date with institutional events.</div>
        </div>
      `;
    }

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Category</th>
              <th>Notification Details</th>
              <th>Source / Department</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${notifications.map(n => `
              <tr style="${!n.read ? 'background:#FBFDFB;' : ''}">
                <td style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">${n.timestamp || n.time || 'Today, 09:30 AM'}</td>
                <td><span class="tag-chip">${n.category || n.type || 'Clinical'}</span></td>
                <td>
                  <strong style="font-size:13px; color:var(--text-primary); cursor:pointer;" onclick="MessagesPage.viewNotificationDetails('${n.id}')">${n.title}</strong>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">${n.message}</div>
                </td>
                <td style="font-size:12px;">${n.source || 'Hospital System'}</td>
                <td>
                  ${!n.read ? `<span class="badge badge-mint"><span class="badge-dot"></span>New</span>` : `<span class="badge badge-neutral">Read</span>`}
                </td>
                <td style="text-align:right; white-space:nowrap;">
                  <div style="display:inline-flex; gap:4px; align-items:center;">
                    <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.viewNotificationDetails('${n.id}')">
                      ${MedoraComponents.getIcon('eye')} Details
                    </button>
                    ${!n.read ? `
                      <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.markNotificationRead('${n.id}')">
                        Mark as Read
                      </button>
                    ` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // 3. PRIORITY ALERTS WORKSPACE
  // =========================================================================
  function renderPriorityAlertsWorkspace(alerts) {
    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:14px 18px; border-bottom:1px solid var(--border-light); background:#FAFBFB; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span class="card-title" style="margin:0;">Active High-Priority Clinical Alert Queue</span>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Stat laboratory critical flags, acute telemedicine escalations & biometric abnormalities.</div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('clinical-alerts')">
            Manage in Alerts Desk →
          </button>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Patient Name & ID</th>
              <th>Alert Type</th>
              <th>Alert Description</th>
              <th>Severity</th>
              <th>Date & Time</th>
              <th>Alert Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${alerts.length === 0 ? `
              <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No active priority clinical alerts.</td></tr>
            ` : alerts.map(a => `
              <tr>
                <td>
                  <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${a.patientId || ''}')" style="cursor:pointer;">
                    ${a.patientName}
                  </div>
                  <div class="text-sub">${a.patientId}</div>
                </td>
                <td><strong>${a.type}</strong></td>
                <td style="max-width:320px; font-size:12px; line-height:1.4;">
                  ${a.description}
                </td>
                <td>
                  <span class="badge ${a.severity === 'Critical' ? 'badge-critical' : 'badge-warning'}">
                    <span class="badge-dot"></span>${a.severity}
                  </span>
                </td>
                <td style="font-size:12px; color:var(--text-secondary); white-space:nowrap;">${a.time || a.timestamp || 'Today'}</td>
                <td>
                  ${a.resolved ? `<span class="badge badge-neutral">Resolved</span>` : 
                    (a.acknowledged ? `<span class="badge badge-mint">Acknowledged</span>` : 
                    `<span class="badge badge-critical"><span class="badge-dot"></span>Active</span>`)}
                </td>
                <td style="text-align:right; white-space:nowrap;">
                  <div style="display:inline-flex; gap:4px; align-items:center;">
                    <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.viewAlertDetails('${a.id}')" title="View Details">
                      ${MedoraComponents.getIcon('eye')} Details
                    </button>
                    ${!a.acknowledged ? `
                      <button class="btn btn-primary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.acknowledgeAlert('${a.id}')">
                        Acknowledge
                      </button>
                    ` : ''}
                    ${!a.resolved ? `
                      <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.escalateAlertPrompt('${a.id}')">
                        Escalate
                      </button>
                      <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MessagesPage.resolveAlertPrompt('${a.id}')">
                        Resolve
                      </button>
                    ` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    if (currentTab === 'messages') {
      const catSelect = container.querySelector('#msg-category-filter');
      if (catSelect) {
        catSelect.onchange = () => {
          selectedCategory = catSelect.value;
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }

      const searchInput = container.querySelector('#msg-search-input');
      if (searchInput) {
        searchInput.oninput = (e) => {
          searchTerm = e.target.value;
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }

      const filterAllBtn = container.querySelector('#filter-all');
      if (filterAllBtn) {
        filterAllBtn.onclick = () => {
          readFilter = 'all';
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }

      const filterUnreadBtn = container.querySelector('#filter-unread');
      if (filterUnreadBtn) {
        filterUnreadBtn.onclick = () => {
          readFilter = 'unread';
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }

      const attachBtn = container.querySelector('#btn-attach-chat');
      if (attachBtn) {
        attachBtn.onclick = () => {
          if (!selectedConvId) return;
          const fileName = prompt('Enter File or Diagnostic Report to Attach:', 'Echocardiogram_Summary.pdf');
          if (fileName && fileName.trim()) {
            MedoraStore.sendMessage(selectedConvId, `Attached Clinical Document: ${fileName.trim()}`);
            MedoraComponents.showToast(`File "${fileName.trim()}" attached and sent to conversation.`, 'success');
            const currentContainer = document.getElementById('page-content');
            if (currentContainer) render(currentContainer);
          }
        };
      }

      const replyInput = container.querySelector('#chat-reply-input');
      const btnSend = container.querySelector('#btn-send-message');
      if (replyInput && btnSend) {
        const sendAction = () => {
          const text = replyInput.value.trim();
          if (!text || !selectedConvId) return;
          MedoraStore.sendMessage(selectedConvId, text);
          replyInput.value = '';
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
        btnSend.onclick = sendAction;
        replyInput.onkeydown = (e) => {
          if (e.key === 'Enter') sendAction();
        };
      }
    }
  }

  function selectConversation(convId) {
    selectedConvId = convId;
    const conv = MedoraStore.getConversationById(convId);
    if (conv) conv.unread = false;
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function markNotificationRead(notifId) {
    MedoraStore.markNotificationRead(notifId);
    MedoraComponents.showToast('Notification marked as read.', 'info');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function markAllNotificationsRead() {
    MedoraStore.markAllNotificationsRead();
    MedoraComponents.showToast('All notifications marked as read.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function acknowledgeAlert(alertId) {
    MedoraStore.acknowledgeAlert(alertId);
    MedoraComponents.showToast('Priority clinical alert acknowledged.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function viewAlertDetails(alertId) {
    const a = MedoraStore.getAlerts().find(x => x.id === alertId);
    if (!a) return;
    MedoraComponents.openModal({
      title: `Priority Clinical Alert — #${a.id}`,
      bodyHtml: `
        <div style="padding: 10px 0;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <span class="badge ${a.severity === 'Critical' ? 'badge-critical' : 'badge-warning'}">${a.severity} Severity</span>
            <span class="text-sub">${a.time || a.timestamp || 'Today'}</span>
          </div>
          <h4 style="margin:0 0 8px 0; font-size:15px;">${a.type}</h4>
          <p style="font-size:13px; line-height:1.5; color:var(--text-primary); margin-bottom:14px;">${a.description}</p>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; font-size:12px; margin-bottom:12px;">
            <div><strong>Patient:</strong> ${a.patientName} (${a.patientId})</div>
            <div style="margin-top:4px;"><strong>Status:</strong> ${a.resolved ? 'Resolved' : (a.acknowledged ? 'Acknowledged' : 'Active / Pending Review')}</div>
            ${a.resolutionNote ? `<div style="margin-top:4px;"><strong>Resolution Note:</strong> ${a.resolutionNote}</div>` : ''}
          </div>
        </div>
      `,
      confirmText: 'Close',
      onConfirm: () => MedoraComponents.closeModal()
    });
  }

  function resolveAlertPrompt(alertId) {
    const note = prompt('Enter Clinical Resolution Note:');
    if (note !== null) {
      MedoraStore.resolveAlert(alertId, note.trim() || 'Clinical alert addressed per protocol.');
      MedoraComponents.showToast('Priority alert resolved and archived across modules.', 'success');
      const currentContainer = document.getElementById('page-content');
      if (currentContainer) render(currentContainer);
    }
  }

  function escalateAlertPrompt(alertId) {
    const a = MedoraStore.getAlerts().find(x => x.id === alertId);
    const reason = prompt(`Escalate Alert #${alertId} to Specialist / Clinical Director:`, a ? a.description : '');
    if (reason !== null && reason.trim()) {
      MedoraStore.addEscalation({
        patientId: a ? a.patientId : 'P-10294',
        patientName: a ? a.patientName : 'Patient',
        reason: reason.trim(),
        priority: 'High',
        escalatedTo: 'Specialist On-Call / Clinical Director',
        clinicalInstructions: 'Immediate clinical review requested.'
      });
      MedoraComponents.showToast(`Alert #${alertId} escalated successfully.`, 'warning');
      const currentContainer = document.getElementById('page-content');
      if (currentContainer) render(currentContainer);
    }
  }

  function viewNotificationDetails(notifId) {
    const n = MedoraStore.getNotifications().find(x => x.id === notifId);
    if (!n) return;
    MedoraStore.markNotificationRead(notifId);
    MedoraComponents.openModal({
      title: `System Notification — ${n.title}`,
      bodyHtml: `
        <div style="padding:10px 0;">
          <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
            <span class="tag-chip">${n.type || n.category || 'System'}</span>
            <span class="text-sub">${n.time || n.timestamp || 'Today'}</span>
          </div>
          <p style="font-size:13px; line-height:1.5;">${n.message}</p>
        </div>
      `,
      confirmText: n.link ? 'Go to Module' : 'Close',
      onConfirm: () => {
        MedoraComponents.closeModal();
        if (n.link) MedoraRouter.navigate(n.link);
      }
    });
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openPatientRecord(patientId) {
    if (patientId) {
      MedoraRouter.navigate(`patients?patientId=${patientId}`);
    }
  }

  function openNewConversationModal() {
    const contactDir = (window.MedoraData && window.MedoraData.contactDirectory) || {
      'Patients': [
        { id: 'P-10294', name: 'Marcus Vance', role: 'Patient (P-10294 · MRN-10294)' },
        { id: 'P-10419', name: 'David Kim', role: 'Patient (P-10419 · MRN-10419)' },
        { id: 'P-10601', name: 'Olivia Wilson', role: 'Patient (P-10601 · MRN-10601)' },
        { id: 'P-10602', name: 'Ethan Brooks', role: 'Patient (P-10602 · MRN-10602)' },
        { id: 'P-10603', name: 'Charlotte Reed', role: 'Patient (P-10603 · MRN-10603)' }
      ],
      'Doctors': [
        { id: 'DOC-1', name: 'Dr. Katherine Lee, MD', role: 'Rheumatology Consultant' },
        { id: 'DOC-2', name: 'Dr. Gregory House, MD', role: 'Cardiology Specialist' },
        { id: 'DOC-3', name: 'Dr. Eric Foreman, MD', role: 'Neurology Department' }
      ],
      'Nurses': [
        { id: 'NUR-1', name: 'Brenda Moore, RN', role: 'Head Clinical Nurse - St. Jude' },
        { id: 'NUR-2', name: 'Michael Chang, BSN, RN', role: 'Inpatient Floor 4 Lead' },
        { id: 'NUR-3', name: 'Sarah Jenkins, RN', role: 'Cardiac Care Unit Nurse' }
      ],
      'Laboratory Staff': [
        { id: 'LAB-1', name: 'Elena Gomez, MLS', role: 'Senior Clinical Pathologist / Lab Supervisor' },
        { id: 'LAB-2', name: 'David Wu', role: 'Central Diagnostic Laboratory Technician' }
      ],
      'Radiology & Imaging': [
        { id: 'RAD-1', name: 'Dr. Arthur Pendelton, MD', role: 'Lead Diagnostic Radiologist' },
        { id: 'RAD-2', name: 'Jessica Hayes, RT', role: 'PACS & MRI Imaging Specialist' }
      ],
      'Pharmacy': [
        { id: 'PHARM-1', name: 'Dr. Raymond Patel, PharmD', role: 'Clinical Pharmacist' },
        { id: 'PHARM-2', name: 'Lisa Wong, RPh', role: 'Outpatient Formulary Specialist' }
      ],
      'Reception Staff': [
        { id: 'REC-1', name: 'Maria Santos', role: 'Patient Registration & Front Desk Lead' },
        { id: 'REC-2', name: 'Tyler Brooks', role: 'Central Clinical Intake Coordinator' }
      ],
      'Care Coordinators': [
        { id: 'CC-1', name: 'Angela Martin, MSW', role: 'Complex Chronic Care Coordinator' },
        { id: 'CC-2', name: 'Robert Vance, LCSW', role: 'Post-Discharge Navigator' }
      ],
      'Remote Patient Monitoring Team': [
        { id: 'RPM-1', name: 'Derek Thorne', role: 'RPM Biotelemetry Surveillance Specialist' },
        { id: 'RPM-2', name: 'Nurse Karen Diaz', role: 'Telemetry Alert Triage Nurse' }
      ],
      'Allied Health Professionals': [
        { id: 'AHP-1', name: 'Dr. Jonathan Miller, DPT', role: 'Lead Physical Therapist' },
        { id: 'AHP-2', name: 'Chloe Bennett, MS, RD', role: 'Clinical Dietitian & Nutritionist' }
      ],
      'Administration': [
        { id: 'ADM-1', name: 'Eleanor Vance', role: 'Hospital Quality & Clinical Governance Director' },
        { id: 'ADM-2', name: 'Marcus Campbell', role: 'Chief Medical Information Officer (CMIO)' }
      ]
    };

    const categories = Object.keys(contactDir);
    const initialCategory = (selectedCategory && selectedCategory !== 'All Recipients') ? selectedCategory : 'Patients';

    function buildContactOptions(cat) {
      const contacts = contactDir[cat] || [];
      return contacts.map(c => `
        <option value="${c.id}" data-name="${c.name}" data-role="${c.role}">
          ${c.name} — ${c.role}
        </option>
      `).join('');
    }

    MedoraComponents.openModal({
      title: 'Compose Secure Clinical Message',
      size: 'md',
      bodyHtml: `
        <form id="new-msg-form">
          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Recipient Category <span class="required">*</span></label>
            <select class="form-control" id="new-msg-category" required style="height: 36px;">
              ${categories.map(cat => `
                <option value="${cat}" ${cat === initialCategory ? 'selected' : ''}>${cat}</option>
              `).join('')}
            </select>
          </div>

          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Recipient Person or Department <span class="required">*</span></label>
            <select class="form-control" id="new-msg-recipient" required style="height: 36px;">
              ${buildContactOptions(initialCategory)}
            </select>
          </div>

          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Message Content <span class="required">*</span></label>
            <textarea class="form-control" id="new-msg-text" rows="4" placeholder="Enter clinical message or instructions..." required></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-new-conv">Start Conversation</button>
      `,
      onRender: (modalEl) => {
        const catSelect = modalEl.querySelector('#new-msg-category');
        const recipientSelect = modalEl.querySelector('#new-msg-recipient');

        if (catSelect && recipientSelect) {
          catSelect.onchange = () => {
            recipientSelect.innerHTML = buildContactOptions(catSelect.value);
          };
        }

        modalEl.querySelector('#btn-submit-new-conv').onclick = () => {
          const cat = catSelect ? catSelect.value : 'Patients';
          const sel = recipientSelect;
          const opt = sel ? sel.options[sel.selectedIndex] : null;
          if (!opt) return;

          const recipientName = opt.getAttribute('data-name') || opt.text.split('—')[0].trim();
          const recipientRole = opt.getAttribute('data-role') || opt.text.split('—')[1]?.trim() || cat;
          const text = modalEl.querySelector('#new-msg-text').value.trim();

          if (!text) {
            MedoraComponents.showToast('Please type a message.', 'error');
            return;
          }

          const conv = MedoraStore.createConversation({
            recipientName: recipientName,
            recipientRole: recipientRole,
            category: cat,
            type: cat === 'Patients' ? 'patient' : 'team',
            initialMessage: text
          });

          selectedCategory = 'All Recipients';
          readFilter = 'all';
          selectedConvId = conv.id;
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Conversation started with ${recipientName}.`, 'success');

          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  return {
    render,
    selectConversation,
    markNotificationRead,
    markAllNotificationsRead,
    acknowledgeAlert,
    viewAlertDetails,
    resolveAlertPrompt,
    escalateAlertPrompt,
    viewNotificationDetails,
    openPatientRecord,
    openNewConversationModal
  };
})();
