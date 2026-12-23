/**
 * MEDORA IMAGING PORTAL — MESSAGES & ALERTS MODULE
 * Matches Doctor Portal two-column chat layout, recipient category dropdown,
 * Doctor Communication quick templates, Patient Communication templates with simulated delivery status,
 * Notifications tab, and Priority Alerts tab.
 */

window.MessagesAlertsPage = (function() {
  'use strict';

  let activeTab = 'messages'; // 'messages' | 'notifications' | 'priority-alerts'
  let selectedConvId = null;
  let categoryFilter = 'All';
  let searchQuery = '';

  const RECIPIENT_CATEGORIES = [
    'All',
    'Ordering Doctors',
    'Radiologists',
    'Imaging Technicians',
    'Nurses',
    'Reception',
    'Billing Department',
    'Patients'
  ];

  function render(container, params = {}) {
    if (params && params.tab) activeTab = params.tab;
    const state = MedoraStore.getState();
    const convs = state.conversations || [];
    const notifs = state.notifications || [];
    const criticals = state.criticalFindings || [];
    const unreadMsgs = convs.filter(c => c.unread).length;
    const unreadNotifs = notifs.filter(n => !n.read).length;
    const pendingCrits = criticals.filter(f => f.acknowledgementStatus !== 'Acknowledged').length;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Messages & Alerts</h1>
          <p class="page-subtitle">Secure multidisciplinary messaging, patient notifications (simulated delivery), and priority alerts.</p>
        </div>
        <div class="page-actions">
          ${activeTab === 'messages' ? `
            <button type="button" class="btn btn-secondary btn-sm" id="btn-patient-template">Patient Notification Template</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-new-conv">${ic('plus')} New Message</button>
          ` : activeTab === 'notifications' ? `
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.markAllNotificationsRead(); MessagesAlertsPage.refresh();">${ic('check')} Mark All as Read</button>
          ` : `
            <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('critical-findings')">Open Critical Findings Desk &rarr;</button>
          `}
        </div>
      </div>

      <div class="tab-nav" style="margin-bottom:18px;">
        <button type="button" class="tab-item ${activeTab === 'messages' ? 'active' : ''}" data-mtab="messages">
          Secure Messages (${unreadMsgs > 0 ? `${unreadMsgs} Unread · ` : ''}${convs.length})
        </button>
        <button type="button" class="tab-item ${activeTab === 'notifications' ? 'active' : ''}" data-mtab="notifications">
          Notifications (${unreadNotifs > 0 ? `${unreadNotifs} Unread · ` : ''}${notifs.length})
        </button>
        <button type="button" class="tab-item ${activeTab === 'priority-alerts' ? 'active' : ''}" data-mtab="priority-alerts">
          Priority Alerts (${pendingCrits} Pending)
        </button>
      </div>

      ${activeTab === 'messages' ? renderMessagesWorkspace(convs) :
        activeTab === 'notifications' ? renderNotificationsTab(notifs) :
        renderPriorityAlertsTab(criticals)}
    `;

    attachListeners(container);
  }

  function renderMessagesWorkspace(convs) {
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;

    let filtered = convs;
    if (categoryFilter !== 'All') {
      filtered = filtered.filter(c => c.category === categoryFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(c =>
        c.recipientName.toLowerCase().includes(q) ||
        c.recipientRole.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q)
      );
    }

    if (!selectedConvId || !filtered.some(c => c.id === selectedConvId)) {
      selectedConvId = filtered[0] ? filtered[0].id : null;
    }
    const activeConv = convs.find(c => c.id === selectedConvId);

    return `
      <div class="messages-layout">
        <div class="messages-sidebar">
          <div style="padding:12px; border-bottom:1px solid var(--border-color); display:flex; flex-direction:column; gap:10px;">
            <div>
              <label style="display:block; font-size:11px; font-weight:600; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">Recipient Category</label>
              <select class="form-control" id="msg-cat-select" style="height:34px; font-size:12px;">
                ${RECIPIENT_CATEGORIES.map(cat => `<option value="${cat}" ${categoryFilter === cat ? 'selected' : ''}>${cat}</option>`).join('')}
              </select>
            </div>
            <div class="search-input-wrapper" style="max-width:none;">
              <span class="search-icon">${ic('search')}</span>
              <input type="text" class="form-control" id="msg-search-input" placeholder="Search conversations..." value="${esc(searchQuery)}" style="height:34px; font-size:12px;" />
            </div>
          </div>

          <div class="messages-list">
            ${filtered.length === 0 ? `<div style="padding:24px; text-align:center; color:var(--text-secondary); font-size:12px;">No conversations in ${esc(categoryFilter)}.</div>` :
              filtered.map(c => `
                <div class="conv-item ${c.id === selectedConvId ? 'active' : ''}" onclick="MessagesAlertsPage.selectConv('${c.id}')">
                  ${MedoraComponents.renderAvatar(c.recipientName, null, 34)}
                  <div style="flex:1; min-width:0;">
                    <div style="display:flex; justify-content:space-between; gap:4px;">
                      <span class="semibold truncate" style="font-size:12.5px;">${esc(c.recipientName)}</span>
                      <span style="font-size:10px; color:var(--text-muted); white-space:nowrap;">${esc(c.timestamp)}</span>
                    </div>
                    <div class="truncate" style="font-size:11px; color:var(--text-secondary);">${esc(c.recipientRole)}</div>
                    <div class="truncate" style="font-size:11.5px; font-weight:${c.unread ? '600' : '400'}; margin-top:2px;">${esc(c.lastMessage)}</div>
                  </div>
                  ${c.unread ? `<span style="width:7px; height:7px; border-radius:50%; background:var(--mint-text); flex-shrink:0;"></span>` : ''}
                </div>
              `).join('')}
          </div>
        </div>

        <div class="messages-chat-pane">
          ${activeConv ? `
            <div class="chat-pane-header">
              <div style="display:flex; align-items:center; gap:10px;">
                ${MedoraComponents.renderAvatar(activeConv.recipientName, null, 36)}
                <div>
                  <div class="semibold" style="font-size:13.5px;">${esc(activeConv.recipientName)}</div>
                  <div class="text-sub">${esc(activeConv.recipientRole)} · <span class="tag-chip" style="font-size:10px;">${esc(activeConv.category)}</span></div>
                </div>
              </div>
              ${activeConv.category === 'Ordering Doctors' ? `
                <div style="display:flex; gap:6px; flex-wrap:wrap;">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MessagesAlertsPage.insertDoctorQuickAction('Examination Complete')">Notify Exam Complete</button>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MessagesAlertsPage.insertDoctorQuickAction('Clarify Order')">Clarify Order</button>
                  <button type="button" class="btn btn-secondary btn-sm" onclick="MessagesAlertsPage.insertDoctorQuickAction('Request Info')">Request Clinical Info</button>
                </div>
              ` : activeConv.category === 'Patients' ? `
                <span class="tag-chip">Simulated Delivery Channel</span>
              ` : ''}
            </div>

            <div class="chat-history" id="chat-history-box">
              ${(activeConv.messages || []).map(m => `
                <div class="chat-bubble ${m.sender === 'outgoing' ? 'outgoing' : 'incoming'}">
                  <div>${esc(m.text)}</div>
                  <div class="chat-bubble-time">${esc(m.time)} ${m.sender === 'outgoing' ? '· Simulated Delivery' : ''}</div>
                </div>
              `).join('')}
            </div>

            <div class="chat-composer">
              <input type="file" id="chat-attach-input" style="display:none;" />
              <button type="button" class="btn btn-secondary btn-sm" id="btn-chat-attach" title="Attach File">${ic('paperclip')}</button>
              <input type="text" class="form-control" id="chat-message-input" placeholder="Type secure message (simulated cross-portal delivery)..." />
              <button type="button" class="btn btn-primary" id="btn-chat-send">${ic('send')} Send</button>
            </div>
          ` : `<div style="margin:auto; color:var(--text-secondary);">Select a conversation to view message history.</div>`}
        </div>
      </div>
    `;
  }

  function renderNotificationsTab(notifs) {
    const esc = MedoraComponents.escapeHtml;
    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr><th>Type</th><th>Notification</th><th>Details</th><th>Time</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
          </thead>
          <tbody>
            ${notifs.map(n => `
              <tr style="background:${n.read ? '#FFFFFF' : '#FAFDFB'};">
                <td><span class="tag-chip">${esc(n.type)}</span></td>
                <td class="semibold">${esc(n.title)}</td>
                <td style="font-size:12px; color:var(--text-secondary);">${esc(n.message)}</td>
                <td style="font-size:12px;">${esc(n.time)}</td>
                <td>${MedoraComponents.renderBadge(n.read ? 'Completed' : 'Pending')}</td>
                <td style="text-align:right;">
                  <div class="table-actions" style="justify-content:flex-end;">
                    ${!n.read ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MessagesAlertsPage.markNotifRead('${n.id}')">Mark as Read</button>` : ''}
                    <button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.openNotificationRoute('${n.id}', '${n.route}')">View Related Record</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderPriorityAlertsTab(criticals) {
    const esc = MedoraComponents.escapeHtml;
    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead><tr><th>Alert ID</th><th>Patient</th><th>Critical Finding</th><th>Ordering Doctor</th><th>Acknowledgement</th><th style="text-align:right;">Action</th></tr></thead>
          <tbody>
            ${criticals.map(c => `
              <tr>
                <td class="text-mono semibold" style="color:var(--critical);">${esc(c.id)}</td>
                <td>${MedoraComponents.renderPatientNameLink(c.patientName, c.patientId)}</td>
                <td>${esc(MedoraStore.getPatientConsentState(c.patientId).isAuthorized ? c.finding : 'Clinical detail restricted')}</td>
                <td>${esc(c.orderingDoctor)}</td>
                <td>${MedoraComponents.renderBadge(c.acknowledgementStatus)}</td>
                <td style="text-align:right;"><button type="button" class="btn btn-outline-danger btn-sm" onclick="MedoraRouter.navigate('critical-findings')">Open in Critical Findings</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('[data-mtab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-mtab');
        render(container);
      };
    });

    const catSel = container.querySelector('#msg-cat-select');
    if (catSel) catSel.onchange = (e) => { categoryFilter = e.target.value; render(container); };

    const sInp = container.querySelector('#msg-search-input');
    if (sInp) sInp.oninput = (e) => { searchQuery = e.target.value; render(container); };

    const sendBtn = container.querySelector('#btn-chat-send');
    const msgInp = container.querySelector('#chat-message-input');
    const sendFn = () => {
      if (!msgInp || !selectedConvId) return;
      const txt = msgInp.value.trim();
      if (!txt) return;
      MedoraStore.sendChatMessage(selectedConvId, txt);
      MedoraComponents.showToast('Message delivered (Simulated Portal Channel).', 'success');
      render(container);
    };
    if (sendBtn) sendBtn.onclick = sendFn;
    if (msgInp) msgInp.onkeydown = (e) => { if (e.key === 'Enter') sendFn(); };

    const attachBtn = container.querySelector('#btn-chat-attach');
    const attachInp = container.querySelector('#chat-attach-input');
    if (attachBtn && attachInp) {
      attachBtn.onclick = () => attachInp.click();
      attachInp.onchange = (e) => {
        const f = e.target.files[0];
        if (f && selectedConvId) {
          MedoraStore.sendChatMessage(selectedConvId, 'Shared clinical document/attachment.', f.name);
          render(container);
        }
      };
    }

    const patTplBtn = container.querySelector('#btn-patient-template');
    if (patTplBtn) patTplBtn.onclick = openPatientNotificationTemplateModal;

    const newConvBtn = container.querySelector('#btn-new-conv');
    if (newConvBtn) newConvBtn.onclick = openNewMessageModal;
  }

  function selectConv(convId) {
    selectedConvId = convId;
    const conv = (MedoraStore.getState().conversations || []).find(c => c.id === convId);
    if (conv && conv.unread) {
      conv.unread = false;
      MedoraStore.saveState();
      MedoraComponents.renderSidebar(document.getElementById('app-sidebar'));
    }
    render(document.getElementById('page-content'));
  }

  function markNotifRead(notifId) {
    const n = (MedoraStore.getState().notifications || []).find(x => x.id === notifId);
    if (n) {
      n.read = true;
      MedoraStore.saveState();
      MedoraComponents.renderTopBar(document.getElementById('topbar-container'));
    }
    render(document.getElementById('page-content'));
  }

  function insertDoctorQuickAction(type) {
    const inp = document.getElementById('chat-message-input');
    if (!inp) return;
    if (type === 'Examination Complete') inp.value = 'Notification: Imaging examination completed and uploaded for radiologist interpretation.';
    if (type === 'Clarify Order') inp.value = 'Order Clarification Request: Please confirm contrast requirement / clinical indication for imaging order.';
    if (type === 'Request Info') inp.value = 'Request Additional Clinical Information: Please provide recent renal function (eGFR) or prior imaging notes.';
    inp.focus();
  }

  function openPatientNotificationTemplateModal() {
    const state = MedoraStore.getState();
    const patients = state.patients || [];
    const apts = state.appointments || [];
    const esc = MedoraComponents.escapeHtml;

    const templates = {
      'Appointment Reminder': 'Reminder: Your diagnostic imaging appointment at St. Jude Medical Center is scheduled for {DATE} at {TIME} in {ROOM}.',
      'Preparation Instructions': 'Preparation Instructions for {EXAM}: Please follow fasting/metal-removal precautions prior to arrival at {TIME}.',
      'Arrival Notification': 'Arrival Confirmation: You have been checked in for {EXAM} at St. Jude Radiology ({ROOM}).',
      'Report Ready Notification': 'Report Ready: Your verified diagnostic imaging report for {EXAM} is now available for review with your ordering doctor.'
    };

    MedoraComponents.openModal({
      title: 'Send Patient Notification (Simulated Delivery)',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="tpl-patient">
            ${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Select Appointment <span class="required">*</span></label>
          <select class="form-control" id="tpl-apt">
            ${apts.map(a => `<option value="${a.id}">${esc(a.id)} — ${esc(a.patientName)} (${esc(a.examination)} · ${esc(a.date)} ${esc(a.time)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Notification Template</label>
          <select class="form-control" id="tpl-type">
            ${Object.keys(templates).map(k => `<option value="${k}">${k}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Message Preview</label>
          <textarea class="form-control" id="tpl-body" rows="3"></textarea>
          <div class="form-hint">Delivery Status: <strong>Simulated Portal / SMS Notification</strong> (not sent over live telecom).</div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-send-tpl">Send Simulated Notification</button>
      `,
      onRender: (overlay) => {
        const updatePreview = () => {
          const apt = apts.find(a => a.id === overlay.querySelector('#tpl-apt').value) || apts[0];
          const type = overlay.querySelector('#tpl-type').value;
          let txt = templates[type] || '';
          if (apt) {
            txt = txt.replace('{DATE}', apt.date).replace('{TIME}', apt.time).replace('{ROOM}', apt.room).replace('{EXAM}', apt.examination);
          }
          overlay.querySelector('#tpl-body').value = txt;
        };
        overlay.querySelector('#tpl-apt').onchange = updatePreview;
        overlay.querySelector('#tpl-type').onchange = updatePreview;
        updatePreview();

        overlay.querySelector('#btn-send-tpl').onclick = () => {
          const pat = patients.find(p => p.id === overlay.querySelector('#tpl-patient').value);
          const type = overlay.querySelector('#tpl-type').value;
          const body = overlay.querySelector('#tpl-body').value.trim();
          let conv = state.conversations.find(c => c.category === 'Patients' && c.recipientName.includes(pat.name));
          const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          if (!conv) {
            conv = {
              id: 'CONV-' + Math.floor(10 + Math.random() * 90),
              recipientName: `${pat.name} (${pat.id})`,
              recipientRole: 'Patient · Imaging Visit',
              category: 'Patients',
              unread: false,
              timestamp: t,
              lastMessage: body,
              messages: []
            };
            state.conversations.unshift(conv);
          }
          conv.messages.push({ sender: 'outgoing', text: `[${type} — Simulated Delivery] ${body}`, time: t });
          conv.lastMessage = `[Simulated Delivery] ${body}`;
          conv.timestamp = t;
          MedoraStore.addNotification({ type: 'Patient Message', title: `${type} Sent (Simulated)`, message: `Dispatched to ${pat.name} (${pat.mrn}).`, route: 'messages-alerts' });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Patient notification simulated for ${pat.name}.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function openNewMessageModal() {
    const doctors = MedoraData.orderingDoctors;
    const rads = MedoraData.radiologists;
    MedoraComponents.openModal({
      title: 'New Secure Conversation',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Recipient</label>
          <select class="form-control" id="new-msg-recip">
            ${doctors.map(d => `<option value="${d.name}|Ordering Doctors">${d.name} (Ordering Doctor)</option>`).join('')}
            ${rads.map(r => `<option value="${r.name}|Radiologists">${r.name} (Radiologist)</option>`).join('')}
            <option value="Olivia Carter (REC-2026-014)|Reception">Olivia Carter (Reception)</option>
            <option value="Billing & Claims Desk|Billing Department">Billing & Claims Desk</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Message</label>
          <textarea class="form-control" id="new-msg-text" rows="3" required></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-start-conv">Send Message</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-start-conv').onclick = () => {
          const [name, cat] = overlay.querySelector('#new-msg-recip').value.split('|');
          const txt = overlay.querySelector('#new-msg-text').value.trim();
          if (!txt) return;
          const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const state = MedoraStore.getState();
          const conv = {
            id: 'CONV-' + Math.floor(100 + Math.random() * 899),
            recipientName: name,
            recipientRole: cat,
            category: cat,
            unread: false,
            timestamp: t,
            lastMessage: txt,
            messages: [{ sender: 'outgoing', text: txt, time: t }]
          };
          state.conversations.unshift(conv);
          selectedConvId = conv.id;
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Message sent to ${name} (Simulated).`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function refresh() {
    const c = document.getElementById('page-content');
    if (c) render(c);
  }

  return { render, selectConv, markNotifRead, insertDoctorQuickAction, refresh };
})();
