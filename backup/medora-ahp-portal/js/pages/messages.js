/**
 * MEDORA AHP PORTAL — MESSAGES & ALERTS (AHP-P1-011)
 * Monochrome Reception Portal-matched layout with 3 tabs:
 * Messages, Notifications, and Priority Alerts (reusing existing store records).
 */

window.MessagesPage = (function() {
  'use strict';

  let activeTab = 'messages';
  let selectedThreadId = null;
  let searchQ = '';
  let recipientFilter = 'All Recipients';

  function matchRecipientRole(role, filter) {
    if (filter === 'All Recipients') return true;
    const r = String(role || '').toLowerCase();
    if (filter === 'Doctors') return r.includes('doctor');
    if (filter === 'Nurses') return r.includes('nurse');
    if (filter === 'Pharmacists') return r.includes('pharmacist');
    if (filter === 'Patients') return r.includes('patient');
    if (filter === 'Allied Health Professionals') return r.includes('ahp') || r.includes('physio') || r.includes('psych') || r.includes('speech') || r.includes('diet') || r.includes('occupational');
    return true;
  }

  function buildPriorityAlerts() {
    const alerts = [];
    MedoraStore.getTasks().filter(t => t.isOverdue).forEach(t => {
      alerts.push({
        id: 'PA-' + t.id,
        category: 'Overdue Task',
        title: t.title,
        detail: `${t.patientName} — Due ${t.dueDate} (${t.priority} priority)`,
        severity: 'High',
        route: 'tasks?id=' + t.id
      });
    });
    MedoraStore.getPatients().forEach(p => {
      (p.alerts || []).forEach((al, idx) => {
        alerts.push({
          id: `PA-${p.id}-${idx}`,
          category: al.toLowerCase().includes('consent') ? 'Consent Restriction' : 'Patient Safety',
          title: al,
          detail: `${p.name} (${p.mrn})`,
          severity: al.toLowerCase().includes('high') || al.toLowerCase().includes('allergy') ? 'Urgent' : 'Restricted',
          route: 'patients?patientId=' + p.id
        });
      });
    });
    MedoraStore.getConsents().filter(c => ['Restricted', 'Rejected / Restricted'].includes(c.accessStatus)).forEach(c => {
      const dup = alerts.some(a => a.category === 'Consent Restriction' && a.detail.includes(c.mrn));
      if (!dup) {
        alerts.push({
          id: 'PA-' + c.id,
          category: 'Consent Restriction',
          title: `Consent Restricted: ${c.scope}`,
          detail: `${c.patientName} (${c.mrn}) — ${(c.restricted || []).join(', ') || 'Limited access'}`,
          severity: 'Restricted',
          route: 'consent'
        });
      }
    });
    return alerts;
  }

  function render(container, params) {
    if (params && params.tab) activeTab = params.tab;
    const esc = MedoraComponents.esc;
    const fac = MedoraStore.getActiveFacility();
    const allThreads = MedoraStore.getMessages();
    const unreadMsgs = allThreads.reduce((s, m) => s + (m.unread || 0), 0);
    const notifs = MedoraStore.getNotifications();
    const unreadNotifs = notifs.filter(n => !n.read).length;
    const priorityAlerts = buildPriorityAlerts();

    const threads = allThreads.filter(m => {
      const qOk = !searchQ || m.participantName.toLowerCase().includes(searchQ) || (m.patientName || '').toLowerCase().includes(searchQ) || (m.participantRole || '').toLowerCase().includes(searchQ);
      return qOk && matchRecipientRole(m.participantRole, recipientFilter);
    });
    const active = selectedThreadId ? allThreads.find(t => t.id === selectedThreadId) : null;

    container.innerHTML = `
      <div id="ahp-messages-page">
      <div class="ahp-page-header">
        <div>
          <h1>Messages &amp; Alerts</h1>
          <div class="text-sub">Authorized clinical communication, workflow notifications, and priority alerts for <strong>${esc(fac.name)}</strong>.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MessagesPage.openNewMessageModal()">${MedoraComponents.getIcon('plus')} New Message</button>
      </div>

      <div class="ahp-tabs" style="margin-bottom:14px;">
        <button class="ahp-tab ${activeTab === 'messages' ? 'active' : ''}" onclick="MessagesPage.setTab('messages')">Messages (${unreadMsgs})</button>
        <button class="ahp-tab ${activeTab === 'notifications' ? 'active' : ''}" onclick="MessagesPage.setTab('notifications')">Notifications (${unreadNotifs})</button>
        <button class="ahp-tab ${activeTab === 'alerts' ? 'active' : ''}" onclick="MessagesPage.setTab('alerts')">Priority Alerts (${priorityAlerts.length})</button>
      </div>

      ${activeTab === 'messages' ? `
        <div class="ahp-comm-banner">
          ${MedoraComponents.getIcon('lock')}
          <span><strong>Secure Clinical Communication:</strong> Messages are scoped to authorized care team recipients in the active facility context. Encryption is simulated in this frontend prototype.</span>
        </div>

        <div class="ahp-msg-shell" style="height:calc(100vh - 280px);min-height:460px;">
          <div class="ahp-msg-list" style="height:100%;overflow:hidden;">
            <div style="padding:10px;border-bottom:1px solid var(--border-light);display:flex;flex-direction:column;gap:8px;background:#FAFAFA;">
              <select class="form-control" id="msg-role-filter" style="height:32px;font-size:12px;">
                ${['All Recipients', 'Doctors', 'Nurses', 'Pharmacists', 'Patients', 'Allied Health Professionals'].map(opt => `<option value="${opt}" ${recipientFilter === opt ? 'selected' : ''}>${opt}</option>`).join('')}
              </select>
              <div class="ahp-search-box" style="max-width:none;min-width:0;">
                ${MedoraComponents.getIcon('search')}
                <input class="form-control" id="msg-search" style="height:32px;font-size:12px;" value="${esc(searchQ)}" placeholder="Search conversations..." />
              </div>
            </div>
            <div style="flex:1;overflow-y:auto;">
              ${threads.length === 0 ? '<div class="ahp-empty-state" style="padding:24px;">No conversations match this filter.</div>' :
                threads.map(t => {
                  const last = (t.thread || []).length ? t.thread[t.thread.length - 1] : null;
                  return `
                    <div class="ahp-msg-item ${t.id === selectedThreadId ? 'active' : ''}" onclick="MessagesPage.openThread('${t.id}')">
                      <div style="display:flex;align-items:flex-start;gap:10px;">
                        ${MedoraComponents.renderAvatar(t.participantName, 34)}
                        <div style="flex:1;min-width:0;">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <span class="semibold truncate" style="font-size:12.5px;">${esc(t.participantName)}</span>
                            <span class="text-muted" style="font-size:10.5px;white-space:nowrap;">${last ? esc(last.time) : ''}</span>
                          </div>
                          <div class="text-sub truncate" style="font-size:11px;">${esc(t.participantRole)}</div>
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:3px;">
                            <span class="text-muted truncate" style="font-size:11.5px;">${last ? esc(last.text) : 'No messages yet'}</span>
                            ${t.unread > 0 ? `<span class="nav-badge">${t.unread}</span>` : ''}
                          </div>
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
            </div>
          </div>

          <div class="ahp-msg-thread" style="height:100%;min-height:0;overflow:hidden;">
            ${!active ? `
              <div class="ahp-empty-state" style="margin:auto;">
                ${MedoraComponents.getIcon('messages')}
                <div class="semibold" style="margin-top:6px;">Select a conversation</div>
                <div class="text-sub">Choose an authorized thread from the left panel or click New Message.</div>
              </div>
            ` : `
              <div style="padding:12px 16px;border-bottom:1px solid var(--border-light);background:#FFFFFF;display:flex;align-items:center;gap:10px;flex-shrink:0;">
                ${MedoraComponents.renderAvatar(active.participantName, 34)}
                <div style="flex:1;min-width:0;">
                  <div class="semibold">${esc(active.participantName)}</div>
                  <div class="text-sub">${esc(active.participantRole)}${active.patientName ? ` · Patient Context: <strong>${esc(active.patientName)}</strong>` : ''}</div>
                </div>
              </div>
              <div class="ahp-msg-body" id="msg-body-scroll" style="flex:1;max-height:none;overflow-y:auto;background:#FAFAFA;">
                ${active.thread.map(m => `
                  <div class="ahp-bubble ${m.isMe ? 'me' : ''}" style="${m.isMe ? 'background:#262626;color:#FFFFFF;border-color:#262626;' : 'background:#FFFFFF;color:#171717;border-color:#D4D4D4;'}">
                    <div style="font-size:10.5px;font-weight:600;color:${m.isMe ? '#D4D4D4' : '#525252'};margin-bottom:3px;">${esc(m.sender)} <span style="font-weight:400;">· ${esc(m.time)}</span></div>
                    <div>${esc(m.text)}</div>
                    ${m.attachment ? `<div style="font-size:11px;color:${m.isMe ? '#E5E5E5' : '#262626'};margin-top:4px;text-decoration:underline;">Attachment: ${esc(m.attachment)}</div>` : ''}
                  </div>
                `).join('')}
              </div>
              <form id="msg-send-form" style="padding:10px 14px;border-top:1px solid var(--border-light);display:flex;gap:8px;align-items:center;background:#FFFFFF;flex-shrink:0;">
                <label class="btn btn-secondary btn-sm" title="Attach file" style="cursor:pointer;padding:0 10px;">
                  ${MedoraComponents.getIcon('paperclip')}
                  <input type="file" id="msg-file-input" style="display:none;" />
                </label>
                <input class="form-control" id="msg-text" placeholder="Type secure clinical message..." style="flex:1;height:34px;" required />
                <button type="submit" class="btn btn-primary btn-sm" style="height:34px;">${MedoraComponents.getIcon('send')} Send</button>
              </form>
              <div id="msg-attached-label" style="display:none;padding:0 14px 8px 14px;font-size:11px;color:#525252;background:#FFFFFF;"></div>
            `}
          </div>
        </div>
      ` : ''}

      ${activeTab === 'notifications' ? `
        <div class="card">
          ${notifs.length === 0 ? '<div class="ahp-empty-state">No notifications in this facility context.</div>' : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${notifs.map(n => `
                <div style="padding:12px 14px;border:1px solid var(--border-color);border-left:3px solid ${n.read ? '#D4D4D4' : '#262626'};border-radius:6px;background:${n.read ? '#FFFFFF' : '#F5F5F5'};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="semibold" style="font-size:13px;">${esc(n.title)}</span>
                      ${!n.read ? MedoraComponents.renderBadge('Pending') : ''}
                    </div>
                    <div class="text-sub" style="margin-top:2px;">${esc(n.detail)} · <span class="text-muted">${esc(n.time)}</span></div>
                  </div>
                  <div class="flex gap-2">
                    <button class="btn btn-secondary btn-sm" onclick="MedoraStore.markNotificationRead('${n.id}'); MedoraRouter.navigate('${n.route || 'dashboard'}')">View Record</button>
                    ${!n.read ? `<button class="btn btn-primary btn-sm" onclick="MedoraStore.markNotificationRead('${n.id}'); MedoraRouter.resolve()">Mark Read</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : ''}

      ${activeTab === 'alerts' ? `
        <div class="card">
          ${priorityAlerts.length === 0 ? '<div class="ahp-empty-state">No active priority alerts for this facility context.</div>' : `
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${priorityAlerts.map(a => `
                <div style="padding:12px 14px;border:1px solid #BDBDBD;border-left:4px solid #171717;border-radius:6px;background:#FAFAFA;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span class="tag-chip" style="font-size:10.5px;">${esc(a.category)}</span>
                      <span class="semibold" style="font-size:13px;">${esc(a.title)}</span>
                      ${MedoraComponents.renderBadge(a.severity)}
                    </div>
                    <div class="text-sub" style="margin-top:3px;">${esc(a.detail)}</div>
                  </div>
                  <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('${a.route}')">View Details</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      ` : ''}
      </div>
    `;

    const si = document.getElementById('msg-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); render(container); };
    const rf = document.getElementById('msg-role-filter');
    if (rf) rf.onchange = (e) => { recipientFilter = e.target.value; render(container); };

    let attachedFileName = '';
    const fi = document.getElementById('msg-file-input');
    const lbl = document.getElementById('msg-attached-label');
    if (fi) fi.onchange = () => {
      if (fi.files && fi.files[0]) {
        attachedFileName = fi.files[0].name;
        if (lbl) { lbl.style.display = 'block'; lbl.textContent = 'Attached: ' + attachedFileName; }
      }
    };

    const form = document.getElementById('msg-send-form');
    if (form) form.onsubmit = (e) => {
      e.preventDefault();
      const txt = document.getElementById('msg-text').value.trim();
      if (!txt) return;
      MedoraStore.sendMessage(active.id, txt, attachedFileName);
      attachedFileName = '';
      render(container);
    };

    const bodyEl = document.getElementById('msg-body-scroll');
    if (bodyEl) bodyEl.scrollTop = bodyEl.scrollHeight;
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }
  function openThread(id) { selectedThreadId = id; MedoraStore.markThreadRead(id); MedoraRouter.resolve(); }

  function openNewMessageModal() {
    const team = MedoraStore.getCareTeam();
    const patients = MedoraStore.getPatients();
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: 'New Secure Message',
      size: 'sm',
      body: `
        <div class="form-group"><label class="form-label">Authorized Recipient <span class="required">*</span></label><select class="form-control" id="nm-rec">${team.map(c => `<option value="${c.id}">${esc(c.name)} (${esc(c.role)})</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Patient Context (optional)</label><select class="form-control" id="nm-pat"><option value="">-- General Clinical --</option>${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">Message <span class="required">*</span></label><textarea class="form-control" id="nm-txt" placeholder="Enter message..."></textarea></div>
      `,
      footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-send-nm">Send Message</button>`
    });
    document.getElementById('btn-send-nm').onclick = () => {
      const txt = document.getElementById('nm-txt').value.trim();
      if (!txt) { MedoraComponents.showToast('Enter a message.', 'error'); return; }
      const th = MedoraStore.createThread(document.getElementById('nm-rec').value, document.getElementById('nm-pat').value, txt);
      MedoraComponents.closeModal();
      selectedThreadId = th ? th.id : null;
      activeTab = 'messages';
      MedoraRouter.resolve();
    };
  }

  return { render, setTab, openThread, openNewMessageModal };
})();
