/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — MESSAGES & ALERTS (HADM-P1-022)
 * Unified communication hub matching MEDORA Doctor Portal's Messages & Alerts layout:
 * Secure Messages (2-column), Notifications, Priority Alerts, and Department Announcements.
 */

window.MedoraCommunicationPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'messages';
  let activeConvId = 'CONV-01';
  let staffSearch = '';
  let categoryFilter = 'All Recipients';
  let readFilter = 'all';

  function render(container, subTab) {
    if (subTab && ['messages', 'notifications', 'priority-alerts', 'announcements'].includes(subTab)) {
      activeTab = subTab;
    } else if (subTab === 'chat' || subTab === 'internal') {
      activeTab = 'messages';
    } else if (subTab === 'broadcast') {
      activeTab = 'announcements';
    }

    const store = window.MedoraStore;
    const state = store.getState();
    const unreadMsgCount = state.conversations.filter(c => (c.unread || 0) > 0).length;
    const unreadNotifCount = state.notifications.filter(n => !n.read).length;
    const activeCriticalCount = state.emergencyQueue.filter(e => e.isCritical && !e.acknowledged).length;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Messages & Alerts</h1>
          <p class="page-subtitle">Secure Multidisciplinary Messaging, System Notifications & Priority Alerts for <strong>${state.hospitalProfile.name}</strong></p>
        </div>
        <div class="page-header-actions">
          ${activeTab === 'messages' ? `
            <button type="button" class="btn btn-primary" id="btn-new-conversation">${icons.get('plus')} New Conversation</button>
          ` : activeTab === 'notifications' ? `
            <button type="button" class="btn btn-secondary btn-sm" id="btn-mark-all-notifs">${icons.get('check')} Mark All as Read</button>
          ` : `
            <button type="button" class="btn btn-primary" id="btn-new-announcement">${icons.get('plus')} New Announcement</button>
          `}
        </div>
      </div>

      <div class="tab-bar" style="margin-bottom:18px;">
        <button class="tab-btn ${activeTab === 'messages' ? 'active' : ''}" data-tab="messages">
          Secure Messages (${unreadMsgCount > 0 ? `<span class="badge-dot" style="background:var(--mint-text); display:inline-block; margin-right:4px;"></span>` : ''}${state.conversations.length})
        </button>
        <button class="tab-btn ${activeTab === 'notifications' ? 'active' : ''}" data-tab="notifications">
          Notifications (${unreadNotifCount > 0 ? `<span class="badge-dot" style="background:#3B82F6; display:inline-block; margin-right:4px;"></span>` : ''}${state.notifications.length})
        </button>
        <button class="tab-btn ${activeTab === 'priority-alerts' ? 'active' : ''}" data-tab="priority-alerts">
          Priority Alerts (${activeCriticalCount > 0 ? `<span class="badge-dot" style="background:var(--critical); display:inline-block; margin-right:4px;"></span>` : ''}${state.emergencyQueue.length})
        </button>
        <button class="tab-btn ${activeTab === 'announcements' ? 'active' : ''}" data-tab="announcements">
          Announcements (${state.announcements.length})
        </button>
      </div>

      <div id="comm-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    document.getElementById('btn-new-announcement')?.addEventListener('click', () => openAnnouncementModal(store, state));
    document.getElementById('btn-new-conversation')?.addEventListener('click', () => openNewConversationModal(store, state));
    document.getElementById('btn-mark-all-notifs')?.addEventListener('click', () => {
      store.update(s => { s.notifications.forEach(n => { n.read = true; }); });
      comp.showToast('All notifications marked as read.');
    });

    const el = document.getElementById('comm-tab-content');
    if (activeTab === 'messages') {
      renderChat(el, store, state);
    } else if (activeTab === 'notifications') {
      renderNotifications(el, store, state);
    } else if (activeTab === 'priority-alerts') {
      renderPriorityAlerts(el, store, state);
    } else {
      renderAnnouncements(el, store, state);
    }
  }

  function renderChat(el, store, state) {
    const categories = ['All Recipients', 'Doctors', 'Nurses', 'Laboratory Staff', 'Pharmacy', 'Reception & Admitting', 'Administration'];
    const filteredConvs = state.conversations.filter(c => {
      const st = store.getStaff(c.staffId);
      const dept = store.getDepartment(c.departmentId);
      const roleStr = ((st && st.role) || '').toLowerCase();
      const deptStr = ((dept && dept.name) || '').toLowerCase();
      const nameStr = ((st && st.name) || c.staffId).toLowerCase();

      if (categoryFilter !== 'All Recipients') {
        if (categoryFilter === 'Doctors' && !roleStr.includes('doctor') && !roleStr.includes('physician')) return false;
        if (categoryFilter === 'Nurses' && !roleStr.includes('nurse')) return false;
        if (categoryFilter === 'Laboratory Staff' && !roleStr.includes('lab') && !deptStr.includes('lab')) return false;
        if (categoryFilter === 'Pharmacy' && !roleStr.includes('pharmacist') && !deptStr.includes('pharm')) return false;
        if (categoryFilter === 'Reception & Admitting' && !roleStr.includes('reception') && !deptStr.includes('reception')) return false;
        if (categoryFilter === 'Administration' && !roleStr.includes('admin') && !roleStr.includes('billing')) return false;
      }
      if (readFilter === 'unread' && !(c.unread > 0)) return false;
      if (staffSearch) {
        const q = staffSearch.toLowerCase();
        if (!nameStr.includes(q) && !roleStr.includes(q) && !deptStr.includes(q)) return false;
      }
      return true;
    });

    const activeConv = state.conversations.find(c => c.id === activeConvId) || filteredConvs[0] || state.conversations[0];
    const activeStaff = activeConv ? store.getStaff(activeConv.staffId) : null;
    const activeDept = activeConv ? store.getDepartment(activeConv.departmentId) : null;
    const activeInitials = activeStaff ? activeStaff.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'ST';
    const unreadTotal = state.conversations.filter(c => (c.unread || 0) > 0).length;

    el.innerHTML = `
      <div class="card" style="padding:0; overflow:hidden; display:grid; grid-template-columns: 310px 1fr; min-height: 490px;">
        <!-- Left Conversations List -->
        <div style="border-right:1px solid var(--border-color); display:flex; flex-direction:column; background:#FFFFFF;">
          <div style="padding:12px; border-bottom:1px solid var(--border-light);">
            <div style="font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted); margin-bottom:5px;">
              Recipient Category
            </div>
            <select class="form-control" id="comm-cat-filter" style="height:34px; font-size:12.5px; margin-bottom:8px;">
              ${categories.map(cat => `<option value="${cat}" ${categoryFilter === cat ? 'selected' : ''}>${cat}</option>`).join('')}
            </select>
            <div class="search-input-wrap" style="max-width:100%; margin-bottom:8px;">
              ${icons.get('search')}
              <input type="text" class="form-control" id="comm-staff-search" placeholder="Search name, department or role..." value="${staffSearch}" style="height:34px; font-size:12.5px;" />
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
              <button type="button" class="btn btn-sm ${readFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" data-read-filter="all">All (${state.conversations.length})</button>
              <button type="button" class="btn btn-sm ${readFilter === 'unread' ? 'btn-primary' : 'btn-secondary'}" data-read-filter="unread">Unread (${unreadTotal})</button>
            </div>
          </div>

          <div style="flex:1; overflow-y:auto; max-height:380px;">
            ${filteredConvs.length ? filteredConvs.map(c => {
              const st = store.getStaff(c.staffId);
              const dept = store.getDepartment(c.departmentId);
              const isAct = activeConv && c.id === activeConv.id;
              const initials = st ? st.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'ST';
              const lastMsg = c.messages[c.messages.length - 1];
              const lastTime = lastMsg ? (lastMsg.time.split(' ')[1] || lastMsg.time) : '';
              return `
                <div data-conv-id="${c.id}" style="padding:11px 14px; border-bottom:1px solid var(--border-light); cursor:pointer; display:flex; align-items:flex-start; gap:10px; background:${isAct ? '#F1F6F4' : '#FFFFFF'}; border-left:3px solid ${isAct ? 'var(--mint-text)' : 'transparent'};">
                  <div style="width:36px; height:36px; border-radius:50%; background:#272A28; color:#FFFFFF; font-size:11.5px; font-weight:600; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
                    ${initials}
                  </div>
                  <div style="flex:1; min-width:0;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                      <strong style="font-size:12.5px; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${st ? st.name : c.staffId}</strong>
                      <span style="font-size:10.5px; color:var(--text-muted); flex-shrink:0;">${lastTime}</span>
                    </div>
                    <div style="font-size:11px; color:var(--text-secondary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                      ${st ? st.role : ''} ${dept ? `· ${dept.name}` : ''}
                    </div>
                    <div style="font-size:11.5px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                      ${lastMsg ? lastMsg.text : 'No messages yet'}
                    </div>
                  </div>
                  ${c.unread > 0 ? `<span style="width:7px; height:7px; border-radius:50%; background:var(--mint-text); margin-top:6px; flex-shrink:0;"></span>` : ''}
                </div>
              `;
            }).join('') : `<div style="padding:20px; text-align:center; font-size:12px; color:var(--text-muted);">No matching conversations.</div>`}
          </div>
        </div>

        <!-- Right Active Conversation Thread -->
        <div style="display:flex; flex-direction:column; justify-content:space-between; background:#FFFFFF;">
          <div style="padding:12px 18px; border-bottom:1px solid var(--border-light); display:flex; align-items:center; justify-content:space-between;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:36px; height:36px; min-width:36px; min-height:36px; flex-shrink:0; border-radius:50%; background:#272A28; color:#FFFFFF; font-size:11.5px; font-weight:600; display:flex; align-items:center; justify-content:center;">
                ${activeInitials}
              </div>
              <div>
                <div style="font-size:13.5px; font-weight:600; color:var(--text-primary);">${activeStaff ? activeStaff.name : 'Select Conversation'}</div>
                <div style="font-size:11.5px; color:var(--text-secondary);">
                  ${activeStaff ? `${activeStaff.role}${activeDept ? ` · ${activeDept.name}` : ''} · Active Channel` : ''}
                </div>
              </div>
            </div>
            <a href="#/staff-management" class="btn btn-secondary btn-sm" style="text-decoration:none;">
              ${icons.get('user')} Open Staff Directory
            </a>
          </div>

          <div style="flex:1; padding:18px 22px; display:flex; flex-direction:column; gap:12px; max-height:360px; overflow-y:auto; background:#FFFFFF;">
            <div style="align-self:center; font-size:11px; color:var(--text-secondary); background:#F5F5F5; border:1px solid var(--border-light); padding:4px 12px; border-radius:6px; margin-bottom:4px;">
              Protected Facility Communications — Simulated Demonstration
            </div>
            ${activeConv ? activeConv.messages.map(m => {
              const isSelf = m.sender === state.adminProfile.name;
              return `
                <div style="align-self:${isSelf ? 'flex-end' : 'flex-start'}; max-width:72%; background:${isSelf ? 'var(--mint-bg)' : '#F5F5F5'}; color:var(--text-primary); padding:10px 14px; border-radius:10px; font-size:12.5px; border:1px solid ${isSelf ? 'var(--mint-border)' : '#E5E7EB'};">
                  <div>${m.text}</div>
                  <div style="font-size:10px; color:var(--text-muted); margin-top:4px; text-align:right;">${m.time}</div>
                </div>
              `;
            }).join('') : ''}
          </div>

          <form id="form-send-msg" style="padding:12px 16px; border-top:1px solid var(--border-light); display:flex; gap:8px; align-items:center;">
            <input type="text" class="form-control" id="msg-input" placeholder="Type operational message (do not include restricted clinical data)..." required />
            <button type="submit" class="btn btn-primary btn-sm">${icons.get('send')} Send</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('comm-cat-filter')?.addEventListener('change', (e) => {
      categoryFilter = e.target.value;
      renderChat(el, store, store.getState());
    });
    document.getElementById('comm-staff-search')?.addEventListener('input', (e) => {
      staffSearch = e.target.value;
      renderChat(el, store, store.getState());
    });
    el.querySelectorAll('[data-read-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        readFilter = btn.getAttribute('data-read-filter');
        renderChat(el, store, store.getState());
      });
    });

    el.querySelectorAll('[data-conv-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeConvId = btn.getAttribute('data-conv-id');
        store.update(s => {
          const c = s.conversations.find(x => x.id === activeConvId);
          if (c) c.unread = 0;
        });
      });
    });

    document.getElementById('form-send-msg')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = document.getElementById('msg-input').value.trim();
      if (!text || !activeConv) return;
      store.update(s => {
        const c = s.conversations.find(x => x.id === activeConv.id);
        if (c) {
          c.messages.push({
            sender: s.adminProfile.name,
            time: `${window.MedoraData.dates.today} ${new Date().toTimeString().slice(0, 5)}`,
            text
          });
        }
        store.addAuditLog('Internal Message', 'Communication', 'Sent', `Sent operational message in ${activeConv.id}.`);
      });
      comp.showToast('Message sent (simulated).');
    });
  }

  function renderNotifications(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('bell')}<span>System & Operational Notifications</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Time</th><th>Category</th><th>Notification</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${state.notifications.map(n => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${n.time}</td>
                  <td><span class="badge badge-neutral">${n.category || 'System'}</span></td>
                  <td style="font-size:12.5px;"><strong>${n.title}</strong><div style="color:var(--text-secondary); font-size:11.5px;">${n.message || n.description || ''}</div></td>
                  <td><span class="badge ${n.read ? 'badge-neutral' : 'badge-mint'}">${n.read ? 'Read' : 'Unread'}</span></td>
                  <td>${!n.read ? `<button type="button" class="btn btn-secondary btn-xs" data-mark-notif="${n.id}">Mark Read</button>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelectorAll('[data-mark-notif]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-mark-notif');
        store.update(s => {
          const item = s.notifications.find(x => x.id === id);
          if (item) item.read = true;
        });
      });
    });
  }

  function renderPriorityAlerts(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('alertTriangle')}<span>Facility Priority & Emergency Alerts</span></div>
          <a href="#/emergency" class="btn btn-primary btn-sm" style="text-decoration:none;">Open Emergency Workflow</a>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Alert ID</th><th>Patient / Ref</th><th>Priority</th><th>Escalation</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${state.emergencyQueue.map(e => {
                const pat = store.getPatient(e.patientId);
                return `
                  <tr>
                    <td class="text-mono">${e.id}</td>
                    <td><strong>${pat ? pat.name : e.patientId}</strong></td>
                    <td><span class="badge ${e.isCritical ? 'badge-critical' : 'badge-warning'}">${e.priority}</span></td>
                    <td>${e.escalationStatus}</td>
                    <td><span class="badge ${e.acknowledged ? 'badge-mint' : 'badge-critical'}">${e.acknowledged ? 'Acknowledged' : 'Unacknowledged'}</span></td>
                    <td>
                      ${!e.acknowledged ? `<button type="button" class="btn btn-primary btn-xs" data-ack-emg="${e.id}">Acknowledge</button>` : `<a href="#/emergency" class="btn btn-secondary btn-xs" style="text-decoration:none;">View</a>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelectorAll('[data-ack-emg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-ack-emg');
        store.update(s => {
          const item = s.emergencyQueue.find(x => x.id === id);
          if (item) item.acknowledged = true;
          store.addAuditLog('Emergency Acknowledged', 'Emergency', 'Success', `Acknowledged priority alert ${id}.`);
        });
        comp.showToast(`Alert ${id} acknowledged.`);
      });
    });
  }

  function renderAnnouncements(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('messages')}<span>Facility Broadcasts & Department Announcements</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Date</th><th>Title</th><th>Target Audience</th><th>Priority</th><th>Message</th></tr></thead>
            <tbody>
              ${state.announcements.map(a => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${a.date}</td>
                  <td><strong>${a.title}</strong><div style="font-size:11px; color:var(--text-secondary);">By ${a.author}</div></td>
                  <td><span class="badge badge-neutral">${a.audience}</span></td>
                  <td><span class="badge ${a.priority === 'High' ? 'badge-warning' : 'badge-neutral'}">${a.priority}</span></td>
                  <td style="font-size:12.5px;">${a.message}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function openNewConversationModal(store, state) {
    comp.openModal({
      title: 'New Staff Conversation',
      width: '480px',
      bodyHtml: `
        <form id="form-new-conv">
          <div class="form-group">
            <label class="form-label">Select Staff Member <span class="required">*</span></label>
            <select class="form-control" id="new-conv-staff" required>
              ${state.staff.map(s => `<option value="${s.id}">${s.name} (${s.role})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Initial Operational Message <span class="required">*</span></label>
            <textarea class="form-control" id="new-conv-msg" rows="3" required placeholder="Type operational message..."></textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Start Conversation</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-new-conv').addEventListener('submit', (e) => {
          e.preventDefault();
          const staffId = document.getElementById('new-conv-staff').value;
          const text = document.getElementById('new-conv-msg').value.trim();
          const st = store.getStaff(staffId);
          store.update(s => {
            let conv = s.conversations.find(c => c.staffId === staffId);
            const ts = `${window.MedoraData.dates.today} ${new Date().toTimeString().slice(0, 5)}`;
            if (!conv) {
              conv = { id: 'CONV-' + Math.floor(10 + Math.random() * 89), staffId, departmentId: st ? st.departmentId : '', unread: 0, messages: [] };
              s.conversations.unshift(conv);
            }
            conv.messages.push({ sender: s.adminProfile.name, time: ts, text });
            activeConvId = conv.id;
            store.addAuditLog('Internal Message', 'Communication', 'Started', `Started conversation with ${st ? st.name : staffId}.`);
          });
          comp.closeModal();
          comp.showToast('Conversation updated.');
        });
      }
    });
  }

  function openAnnouncementModal(store, state) {
    comp.openModal({
      title: 'New Broadcast / Department Announcement',
      bodyHtml: `
        <form id="form-new-ann">
          <div class="form-group">
            <label class="form-label">Announcement Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="ann-title" required />
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Target Audience</label>
              <select class="form-control" id="ann-aud">
                <option value="All Staff">All Staff</option>
                ${state.departments.map(d => `<option value="${d.name}">${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Priority</label>
              <select class="form-control" id="ann-prio">
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Message (No sensitive patient clinical content) <span class="required">*</span></label>
            <textarea class="form-control" id="ann-msg" rows="3" required></textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Publish Announcement</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-new-ann').addEventListener('submit', (e) => {
          e.preventDefault();
          store.update(s => {
            s.announcements.unshift({
              id: 'ANN-' + Math.floor(10 + Math.random() * 89),
              title: document.getElementById('ann-title').value.trim(),
              audience: document.getElementById('ann-aud').value,
              priority: document.getElementById('ann-prio').value,
              date: window.MedoraData.dates.today,
              author: s.adminProfile.name,
              message: document.getElementById('ann-msg').value.trim()
            });
            store.addAuditLog('Broadcast Announcement', 'Communication', 'Published', 'Published facility announcement.');
          });
          comp.closeModal();
          comp.showToast('Announcement published.');
        });
      }
    });
  }

  return { render };
})();
