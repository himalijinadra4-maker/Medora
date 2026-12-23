/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — MESSAGES & ALERTS
 * Matches MEDORA Reception & Doctor Portals: 2-column Secure Messages, Notifications, Priority Alerts, Announcements.
 */
window.MessagesPage = (function() {
  'use strict';

  let currentTab = 'messages'; // 'messages' | 'notifications' | 'priority-alerts' | 'announcements'
  let selectedConvId = null;
  let categoryFilter = 'All Recipients';
  let readFilter = 'all';
  let staffSearch = '';

  const RECIPIENT_CATEGORIES = [
    'All Recipients', 'Facility Administrator', 'Billing Officer', 'Finance Manager',
    'Doctor', 'Nurse', 'Pharmacist', 'Laboratory Technician', 'Imaging Staff'
  ];

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.tab) currentTab = params.tab;

    const msgs = state.messages.filter(m => m.facilityId === facility.id);
    if (!selectedConvId && msgs.length) selectedConvId = msgs[0].id;
    const notifs = state.notifications.filter(n => n.facilityId === facility.id);
    const alerts = state.priorityAlerts.filter(a => a.facilityId === facility.id);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Messages &amp; Alerts</h1>
          <div class="text-sub" style="margin-top:4px;">
            Secure inter-portal compliance communication, system notifications, priority alerts, and announcements.
          </div>
        </div>
        <div class="page-header-actions">
          ${currentTab === 'messages' ? `<button type="button" class="btn btn-primary" id="btn-new-conv">${I.get('plus')} New Conversation</button>` : ''}
          ${currentTab === 'notifications' ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-mark-all-read">${I.get('check')} Mark All as Read</button>` : ''}
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'messages' ? 'active' : ''}" data-tab="messages">Secure Messages (${msgs.filter(m => m.unread).length} Unread)</button>
        <button type="button" class="tab-item ${currentTab === 'notifications' ? 'active' : ''}" data-tab="notifications">Notifications (${notifs.filter(n => !n.read).length})</button>
        <button type="button" class="tab-item ${currentTab === 'priority-alerts' ? 'active' : ''}" data-tab="priority-alerts">Priority Alerts (${alerts.filter(a => !a.resolved).length})</button>
        <button type="button" class="tab-item ${currentTab === 'announcements' ? 'active' : ''}" data-tab="announcements">Announcements (${state.announcements.length})</button>
      </div>

      ${currentTab === 'messages' ? renderMessages(msgs) :
        currentTab === 'notifications' ? renderNotifications(notifs) :
        currentTab === 'priority-alerts' ? renderPriorityAlerts(alerts) :
        renderAnnouncements(state.announcements)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });

    if (currentTab === 'messages') bindMessagesEvents(container, msgs);
    const markAll = container.querySelector('#btn-mark-all-read');
    if (markAll) {
      markAll.onclick = () => {
        notifs.forEach(n => { n.read = true; });
        S.save();
        render(container);
      };
    }
  }

  function renderMessages(msgs) {
    const C = window.MedoraComponents;
    const q = staffSearch.toLowerCase();
    const filtered = msgs.filter(m => {
      if (categoryFilter !== 'All Recipients' && m.category !== categoryFilter) return false;
      if (readFilter === 'unread' && !m.unread) return false;
      if (q && !`${m.recipientName} ${m.department} ${m.latestMessage}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const activeConv = msgs.find(m => m.id === selectedConvId) || filtered[0] || null;

    return `
      <div style="display:grid; grid-template-columns: 320px 1fr; gap:16px; min-height:460px;">
        <div class="card" style="display:flex; flex-direction:column; overflow:hidden;">
          <div style="padding:12px; border-bottom:1px solid var(--border-light); display:flex; flex-direction:column; gap:8px;">
            <select class="form-control" id="msg-cat-filter" style="height:32px; font-size:12px;">
              ${RECIPIENT_CATEGORIES.map(c => `<option value="${c}" ${categoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
            <div style="display:flex; gap:6px;">
              <input type="text" class="form-control" id="msg-staff-search" placeholder="Search staff..." value="${C.esc(staffSearch)}" style="height:32px; font-size:12px;" />
              <select class="form-control" id="msg-read-filter" style="width:92px; height:32px; font-size:12px;">
                <option value="all" ${readFilter === 'all' ? 'selected' : ''}>All</option>
                <option value="unread" ${readFilter === 'unread' ? 'selected' : ''}>Unread</option>
              </select>
            </div>
          </div>
          <div style="overflow-y:auto; flex:1;">
            ${filtered.length ? filtered.map(m => `
              <div class="conv-item" data-id="${m.id}" style="padding:12px 14px; border-bottom:1px solid var(--border-light); cursor:pointer; background:${activeConv && activeConv.id === m.id ? 'var(--facility-secondary)' : '#FFFFFF'};">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span class="semibold" style="font-size:13px;">${C.esc(m.recipientName)}</span>
                  <span style="font-size:11px; color:var(--text-muted);">${C.esc(m.timestamp)}</span>
                </div>
                <div style="font-size:11.5px; color:var(--text-secondary);">${C.esc(m.department)}</div>
                <div style="font-size:12px; color:var(--text-secondary); margin-top:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${m.unread ? '<span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:var(--mint-text); margin-right:5px;"></span>' : ''}${C.esc(m.latestMessage)}
                </div>
              </div>
            `).join('') : '<div style="padding:20px; text-align:center;" class="text-sub">No conversations.</div>'}
          </div>
        </div>

        <div class="card" style="display:flex; flex-direction:column; overflow:hidden;">
          ${activeConv ? `
            <div class="card-header">
              <div>
                <div class="card-title">${C.esc(activeConv.recipientName)}</div>
                <div class="text-sub">${C.esc(activeConv.recipientRole)} · ${C.esc(activeConv.department)}</div>
              </div>
            </div>
            <div style="flex:1; padding:16px; overflow-y:auto; display:flex; flex-direction:column; gap:10px; background:#FAFCFB;">
              ${activeConv.thread.map(t => `
                <div style="max-width:75%; align-self:${t.sender.includes('Grace') ? 'flex-end' : 'flex-start'}; background:${t.sender.includes('Grace') ? 'var(--sidebar-bg)' : '#FFFFFF'}; color:${t.sender.includes('Grace') ? '#FFFFFF' : 'var(--text-primary)'}; border:1px solid var(--border-color); border-radius:8px; padding:9px 12px;">
                  <div style="font-size:11px; opacity:0.75; margin-bottom:3px;">${C.esc(t.sender)} · ${C.esc(t.time)}</div>
                  <div style="font-size:12.5px;">${C.esc(t.text)}</div>
                </div>
              `).join('')}
            </div>
            <div style="padding:12px; border-top:1px solid var(--border-light); display:flex; gap:8px;">
              <input type="text" class="form-control" id="msg-reply-input" placeholder="Write a secure message..." />
              <button type="button" class="btn btn-primary" id="msg-send-btn">Send</button>
            </div>
          ` : '<div class="empty-state">Select a conversation</div>'}
        </div>
      </div>
    `;
  }

  function bindMessagesEvents(container, msgs) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    container.querySelector('#msg-cat-filter').onchange = e => { categoryFilter = e.target.value; render(container); };
    container.querySelector('#msg-staff-search').oninput = e => { staffSearch = e.target.value; render(container); };
    container.querySelector('#msg-read-filter').onchange = e => { readFilter = e.target.value; render(container); };
    container.querySelectorAll('.conv-item').forEach(el => {
      el.onclick = () => {
        selectedConvId = el.dataset.id;
        const c = msgs.find(m => m.id === selectedConvId);
        if (c) { c.unread = false; S.save(); }
        render(container);
      };
    });
    const sendBtn = container.querySelector('#msg-send-btn');
    if (sendBtn) {
      sendBtn.onclick = () => {
        const inp = container.querySelector('#msg-reply-input');
        const txt = inp.value.trim();
        if (!txt) return;
        const c = msgs.find(m => m.id === selectedConvId);
        if (!c) return;
        c.thread.push({ sender: 'Grace Owusu', time: S.nowStr().slice(11), text: txt });
        c.latestMessage = txt;
        c.timestamp = S.nowStr().slice(11);
        S.save();
        render(container);
      };
    }
    const newBtn = container.querySelector('#btn-new-conv');
    if (newBtn) {
      newBtn.onclick = () => {
        let selStaffId = '';
        C.showModal({
          title: 'New Secure Conversation',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label">Select Authorized Staff Recipient <span class="required">*</span></label>
              <div id="nc-staff-select"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Message <span class="required">*</span></label>
              <textarea class="form-control" id="nc-text" required></textarea>
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="nc-send">Send Message</button>
          `,
          onOpen: m => {
            C.mountSearchableSelect(m.querySelector('#nc-staff-select'), {
              options: window.MedoraData.staffDirectory.map(s => ({ value: s.id, label: `${s.name} — ${s.role} (${s.department})` })),
              value: '',
              placeholder: 'Search staff...',
              onChange: v => { selStaffId = v; }
            });
            m.querySelector('#nc-send').onclick = () => {
              const txt = m.querySelector('#nc-text').value.trim();
              if (!selStaffId || !txt) { C.showToast('Recipient and message are required.', 'error'); return; }
              const st = window.MedoraData.staffDirectory.find(s => s.id === selStaffId);
              const conv = {
                id: `CONV-${Date.now()}`,
                recipientId: st.id,
                recipientName: st.name,
                recipientRole: st.role,
                category: st.category,
                department: st.department,
                facilityId: S.getActiveFacility().id,
                unread: false,
                latestMessage: txt,
                timestamp: S.nowStr().slice(11),
                thread: [{ sender: 'Grace Owusu', time: S.nowStr().slice(11), text: txt }]
              };
              S.getState().messages.unshift(conv);
              selectedConvId = conv.id;
              S.save();
              C.closeModal();
              render(container);
            };
          }
        });
      };
    }
  }

  function renderNotifications(notifs) {
    const C = window.MedoraComponents;
    return `
      <div class="card">
        <div class="card-body" style="padding:0;">
          ${notifs.length ? notifs.map(n => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:12px 18px; border-bottom:1px solid var(--border-light);">
              <div>
                <div class="semibold">${C.esc(n.title)} ${!n.read ? '<span class="badge badge-info" style="margin-left:6px;">New</span>' : ''}</div>
                <div class="text-sub">${C.esc(n.type)} · ${C.esc(n.time)}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('${n.targetRoute}', {highlightId:'${n.targetId}'})">Open Record</button>
            </div>
          `).join('') : C.renderEmptyState('No notifications.')}
        </div>
      </div>
    `;
  }

  function renderPriorityAlerts(alerts) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        <table class="medora-table">
          <thead>
            <tr><th>Alert Ref</th><th>Source Module</th><th>Description</th><th>Priority</th><th>Received</th><th>Acknowledgment</th><th>Actions</th></tr>
          </thead>
          <tbody>
            ${alerts.map(a => `
              <tr>
                <td class="text-mono semibold">${C.esc(a.id)}</td>
                <td>${C.esc(a.sourceModule)}</td>
                <td>${C.esc(a.description)}</td>
                <td>${C.renderBadge(a.priority)}</td>
                <td>${C.esc(a.receivedAt)}</td>
                <td>${a.acknowledged ? `<span class="badge badge-warning">Acknowledged</span>` : `<span class="badge badge-critical">Unacknowledged</span>`}</td>
                <td style="display:flex; gap:6px;">
                  ${!a.acknowledged ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraStore.acknowledgeAlert('${a.id}'); MedoraApp.renderShell();">Acknowledge</button>` : ''}
                  <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('${a.targetRoute}', {highlightId:'${a.refId}'})">Open Investigation</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAnnouncements(list) {
    const C = window.MedoraComponents;
    return `
      <div style="display:flex; flex-direction:column; gap:12px;">
        ${list.map(a => `
          <div class="card card-body">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <h3 style="margin:0;">${C.esc(a.title)}</h3>
              <span class="badge badge-neutral">${C.esc(a.target)}</span>
            </div>
            <p>${C.esc(a.message)}</p>
            <div class="text-sub" style="margin-top:8px;">Published: ${C.esc(a.date)} · Expires: ${C.esc(a.expiry || 'N/A')}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  return { render };
})();
