/**
 * MESSAGES.JS — SECURE MESSAGES & ALERTS (Matches Nurse Portal msg-v2-* design)
 * Medora Community Health Worker (CHW) Portal
 */

const Messages = {
  activeTab: "messages", // messages | notifications | alerts
  activeChatId: "conv-1",
  activeChatCategory: "all",
  chatUnreadMode: "all",
  chatSearchQuery: "",

  render(container, tab = "messages") {
    if (!container) return;
    if (["messages", "notifications", "alerts"].includes(tab)) {
      this.activeTab = tab;
    }

    const prof = DataStore.getProfile();
    const esc = DataStore.escapeHtml;
    const conversations = DataStore.getConversations() || [];
    const totalMsgs = conversations.length;
    const alerts = DataStore.getAlerts ? DataStore.getAlerts() : (DataStore.get().alerts || []);
    const activeAlerts = alerts.filter(a => a.status !== "Resolved").length;
    const notifs = alerts.length;

    container.innerHTML = `
      <div class="fade-in">
        <div class="msg-v2-header">
          <div class="msg-v2-header-left">
            <h1>Messages &amp; Alerts</h1>
            <p>Secure Care Team Messaging, Notifications &amp; Priority Alerts for <strong>${esc(prof.facility || "Medora Hospital")}</strong></p>
          </div>
          <button type="button" class="msg-v2-new-btn" onclick="Messages.openNewMessageModal()">
            <i data-lucide="plus"></i> New Conversation
          </button>
        </div>

        <div class="msg-v2-tabs" role="tablist">
          <a href="#messages/messages" class="msg-v2-tab ${this.activeTab === 'messages' ? 'active' : ''}">
            <span>Secure Messages</span>
            <span class="msg-v2-tab-count">(<span class="msg-v2-dot green"></span>${totalMsgs})</span>
          </a>
          <a href="#messages/notifications" class="msg-v2-tab ${this.activeTab === 'notifications' ? 'active' : ''}">
            <span>Notifications</span>
            <span class="msg-v2-tab-count">(<span class="msg-v2-dot blue"></span>${notifs})</span>
          </a>
          <a href="#messages/alerts" class="msg-v2-tab ${this.activeTab === 'alerts' ? 'active' : ''}">
            <span>Critical Alerts</span>
            <span class="msg-v2-tab-count">(<span class="msg-v2-dot red"></span>${activeAlerts})</span>
          </a>
        </div>

        <div id="chwMessagesTabBody"></div>
      </div>
    `;

    const tabBody = document.getElementById("chwMessagesTabBody");
    if (!tabBody) return;

    if (this.activeTab === "notifications") {
      this.renderNotifications(tabBody);
    } else if (this.activeTab === "alerts") {
      this.renderAlerts(tabBody);
    } else {
      this.renderMessaging(tabBody);
    }

    if (window.lucide) lucide.createIcons();
  },

  renderMessaging(container) {
    if (!container) return;
    const esc = DataStore.escapeHtml;
    const conversations = DataStore.getConversations() || [];

    let catFiltered = conversations.filter(c => {
      if (this.activeChatCategory === "doctors") return c.category === "Supervisor & Doctors";
      if (this.activeChatCategory === "pharmacists") return c.category === "Pharmacists";
      if (this.activeChatCategory === "laboratory") return c.category === "Laboratory Staff";
      if (this.activeChatCategory === "admin") return c.category === "Administration";
      if (this.activeChatCategory === "patients") return c.category === "Assigned Patients";
      return true;
    });

    if (this.chatSearchQuery) {
      const q = this.chatSearchQuery.toLowerCase();
      catFiltered = catFiltered.filter(c =>
        (c.contactName && c.contactName.toLowerCase().includes(q)) ||
        (c.role && c.role.toLowerCase().includes(q)) ||
        (c.dept && c.dept.toLowerCase().includes(q)) ||
        (c.category && c.category.toLowerCase().includes(q)) ||
        (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
      );
    }

    const totalInCatCount = catFiltered.length;
    const unreadInCatCount = catFiltered.filter(c => c.unread > 0).length;

    const filtered = this.chatUnreadMode === "unread"
      ? catFiltered.filter(c => c.unread > 0)
      : catFiltered;

    const activeConv = filtered.find(c => c.id === this.activeChatId)
      || conversations.find(c => c.id === this.activeChatId)
      || filtered[0]
      || conversations[0]
      || null;

    if (activeConv) this.activeChatId = activeConv.id;

    const activePatient = (activeConv && activeConv.sharedPatients && activeConv.sharedPatients[0])
      ? activeConv.sharedPatients[0]
      : null;

    if (!activeConv) {
      container.innerHTML = `
        <div class="portal-card" style="padding:60px 20px; text-align:center;">
          <div style="width:52px; height:52px; border-radius:50%; background:#F3F4F6; color:#6B7280; display:flex; align-items:center; justify-content:center; margin:0 auto 14px;">
            <i data-lucide="message-square" style="width:24px; height:24px;"></i>
          </div>
          <h3 style="font-size:16px; margin-bottom:6px; color:#111827;">No conversations available</h3>
          <p style="color:#6B7280; max-width:400px; margin:0 auto 18px; font-size:13px;">
            Start a secure conversation with your supervisor, attending doctors, pharmacy, laboratory, or administration.
          </p>
          <button type="button" class="msg-v2-new-btn" onclick="Messages.openNewMessageModal()">
            <i data-lucide="plus"></i> New Conversation
          </button>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    container.innerHTML = `
      <div class="msg-v2-shell">
        <!-- LEFT SIDEBAR: RECIPIENT DIRECTORY -->
        <div class="msg-v2-sidebar">
          <div class="msg-v2-controls">
            <label class="msg-v2-cat-label" for="chwChatCategorySelect">RECIPIENT CATEGORY</label>
            <select id="chwChatCategorySelect" class="msg-v2-select" onchange="Messages.setChatCategory(this.value)">
              <option value="all" ${this.activeChatCategory === 'all' ? 'selected' : ''}>All Recipients</option>
              <option value="doctors" ${this.activeChatCategory === 'doctors' ? 'selected' : ''}>Supervisor &amp; Doctors</option>
              <option value="pharmacists" ${this.activeChatCategory === 'pharmacists' ? 'selected' : ''}>Pharmacists</option>
              <option value="laboratory" ${this.activeChatCategory === 'laboratory' ? 'selected' : ''}>Laboratory Staff</option>
              <option value="admin" ${this.activeChatCategory === 'admin' ? 'selected' : ''}>Administration</option>
              <option value="patients" ${this.activeChatCategory === 'patients' ? 'selected' : ''}>Assigned Patients</option>
            </select>

            <div class="msg-v2-search">
              <i data-lucide="search"></i>
              <input
                type="text"
                id="chwChatSearchInput"
                placeholder="Search name, department or role..."
                value="${esc(this.chatSearchQuery)}"
                oninput="Messages.searchChats(this.value)"
              >
            </div>

            <div class="msg-v2-filter-row">
              <button
                type="button"
                class="msg-v2-filter-btn ${this.chatUnreadMode === 'all' ? 'active' : ''}"
                onclick="Messages.setChatUnreadMode('all')"
              >All (${totalInCatCount})</button>
              <button
                type="button"
                class="msg-v2-filter-btn ${this.chatUnreadMode === 'unread' ? 'active' : ''}"
                onclick="Messages.setChatUnreadMode('unread')"
              >Unread (${unreadInCatCount})</button>
            </div>
          </div>

          <div class="msg-v2-list">
            ${filtered.length === 0 ? `
              <div style="padding:28px 16px; text-align:center; color:#6B7280; font-size:12.5px;">
                No matching conversations found.
              </div>
            ` : filtered.map(c => `
              <div class="msg-v2-item ${c.id === activeConv.id ? 'active' : ''}" onclick="Messages.selectChat('${esc(c.id)}')">
                <div class="msg-v2-avatar">${esc(c.avatarText || 'CT')}</div>
                <div class="msg-v2-item-body">
                  <div class="msg-v2-item-top">
                    <span class="msg-v2-item-name">${esc(c.contactName)}</span>
                    <span class="msg-v2-item-time">${esc(c.lastTime || 'Today')}</span>
                  </div>
                  <div class="msg-v2-item-role">${esc(c.role || c.dept || c.category || 'Care Team')}</div>
                  <div class="msg-v2-item-bottom">
                    <span class="msg-v2-item-preview ${c.unread > 0 ? 'unread' : ''}">
                      ${esc(c.lastMessage || 'Click to open conversation')}
                    </span>
                    ${c.unread > 0 ? `<span class="msg-v2-unread-dot" title="${c.unread} unread"></span>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- RIGHT PANEL: ACTIVE CONVERSATION STREAM -->
        <div class="msg-v2-chat">
          <div class="msg-v2-chat-header">
            <div class="msg-v2-chat-contact">
              <div class="msg-v2-chat-avatar">${esc(activeConv.avatarText || 'CT')}</div>
              <div>
                <div class="msg-v2-chat-name">${esc(activeConv.contactName)}</div>
                <div class="msg-v2-chat-sub">${esc(activeConv.role || activeConv.dept || activeConv.category)} &middot; Active Channel (Demo)</div>
              </div>
            </div>
            <button
              type="button"
              class="msg-v2-record-btn"
              onclick="window.location.hash='${activePatient ? `#patients/view/${encodeURIComponent(activePatient.id)}` : `#patients`}'"
            >
              <i data-lucide="eye"></i> ${activePatient ? 'Open Patient Record' : 'View Patients'}
            </button>
          </div>

          <div id="chwChatHistoryBox" class="msg-v2-stream">
            <div class="msg-v2-notice-wrap">
              <span class="msg-v2-notice-pill">Protected Care Team Messaging &middot; Simulated Demo Channel</span>
            </div>
            ${(activeConv.history || []).map(m => `
              <div class="msg-v2-bubble ${m.fromMe ? 'sent' : 'received'}">
                <div>${esc(m.text)}</div>
                <div class="msg-v2-bubble-time">${esc(m.time)}${m.pendingSync ? ' &middot; Pending Sync' : ''}</div>
              </div>
            `).join('')}
          </div>

          <div class="msg-v2-composer">
            <input
              type="text"
              id="chwChatMessageInput"
              placeholder="Write a message to ${esc(activeConv.contactName)}..."
              onkeydown="if(event.key === 'Enter') Messages.sendChatMessage('${esc(activeConv.id)}')"
            >
            <button type="button" class="msg-v2-send-btn" onclick="Messages.sendChatMessage('${esc(activeConv.id)}')">
              <i data-lucide="send"></i> Send
            </button>
          </div>
        </div>
      </div>
    `;

    const historyBox = document.getElementById("chwChatHistoryBox");
    if (historyBox) historyBox.scrollTop = historyBox.scrollHeight;
    if (window.lucide) lucide.createIcons();
  },

  renderNotifications(container) {
    const esc = DataStore.escapeHtml;
    const alerts = DataStore.getAlerts ? DataStore.getAlerts() : (DataStore.get().alerts || []);
    container.innerHTML = `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="bell"></i> Recent Notifications</div>
          <a href="#tasks-alerts/alerts" class="btn btn-secondary btn-sm">Open Tasks &amp; Alerts</a>
        </div>
        <div class="portal-card-body p-0">
          ${alerts.length === 0 ? `
            <div style="padding:36px 20px; text-align:center; color:#6B7280; font-size:13px;">No notifications available.</div>
          ` : alerts.map(a => `
            <div style="padding:14px 18px; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:flex-start; gap:12px;">
              <div>
                <div style="font-weight:600; font-size:13.5px; color:var(--text-primary);">${esc(a.title || a.type || 'Alert')}</div>
                <div style="font-size:12.5px; color:var(--text-secondary); margin-top:2px;">${esc(a.patientName || '')}${a.message || a.description ? ` &mdash; ${esc(a.message || a.description)}` : ''}</div>
                <div class="secondary-info" style="margin-top:4px;">${esc(a.createdAt || a.date || 'Today')} &middot; Priority: ${esc(a.priority || 'Medium')}</div>
              </div>
              <span class="chw-pill ${a.status === 'Resolved' ? 'success' : (a.priority === 'Critical' ? 'danger' : 'warning')}">${esc(a.status || 'New')}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderAlerts(container) {
    const esc = DataStore.escapeHtml;
    const alerts = (DataStore.getAlerts ? DataStore.getAlerts() : (DataStore.get().alerts || []))
      .filter(a => a.status !== "Resolved");
    container.innerHTML = `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="alert-triangle"></i> Active Priority Alerts (${alerts.length})</div>
          <a href="#tasks-alerts/alerts" class="btn btn-primary btn-sm">Manage in Tasks &amp; Alerts</a>
        </div>
        <div class="portal-card-body p-0">
          ${alerts.length === 0 ? `
            <div style="padding:36px 20px; text-align:center; color:#6B7280; font-size:13px;">No active critical alerts.</div>
          ` : alerts.map(a => `
            <div style="padding:14px 18px; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
              <div>
                <div style="font-weight:700; font-size:13.5px; color:var(--text-primary);">${esc(a.title || a.type || 'Critical Alert')}</div>
                <div style="font-size:12.5px; color:var(--text-secondary); margin-top:2px;">Patient: <strong>${esc(a.patientName || '—')}</strong> &bull; ${esc(a.message || a.description || '')}</div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="chw-pill ${a.priority === 'Critical' ? 'danger' : 'warning'}">${esc(a.priority || 'High')}</span>
                <a href="#tasks-alerts/alerts" class="btn btn-secondary btn-sm">Review</a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  setChatCategory(val) {
    this.activeChatCategory = val || "all";
    const body = document.getElementById("chwMessagesTabBody");
    if (body) this.renderMessaging(body);
  },

  setChatUnreadMode(mode) {
    this.chatUnreadMode = mode === "unread" ? "unread" : "all";
    const body = document.getElementById("chwMessagesTabBody");
    if (body) this.renderMessaging(body);
  },

  searchChats(query) {
    this.chatSearchQuery = query || "";
    const body = document.getElementById("chwMessagesTabBody");
    if (body) this.renderMessaging(body);
    const inp = document.getElementById("chwChatSearchInput");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  },

  selectChat(convId) {
    this.activeChatId = convId;
    const list = DataStore.getConversations();
    const c = list.find(x => x.id === convId);
    if (c) {
      c.unread = 0;
      DataStore.saveConversations(list);
    }
    const body = document.getElementById("chwMessagesTabBody");
    if (body) this.renderMessaging(body);
  },

  sendChatMessage(convId) {
    const input = document.getElementById("chwChatMessageInput");
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    DataStore.sendConversationMessage(convId, text);
    input.value = "";
    const body = document.getElementById("chwMessagesTabBody");
    if (body) this.renderMessaging(body);
  },

  openNewMessageModal() {
    const patients = DataStore.getPatients() || [];
    const esc = DataStore.escapeHtml;
    App.openModal(
      "New Conversation",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="nmCategory">Recipient Category *</label>
          <select id="nmCategory">
            <option value="Supervisor & Doctors">Supervisor &amp; Doctors</option>
            <option value="Pharmacists">Pharmacists</option>
            <option value="Laboratory Staff">Laboratory Staff</option>
            <option value="Administration">Administration</option>
            <option value="Assigned Patients">Assigned Patients</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="nmName">Recipient Name *</label>
          <input type="text" id="nmName" placeholder="e.g. Dr. Meera Kulkarni">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="nmRole">Role / Department</label>
          <input type="text" id="nmRole" placeholder="e.g. Field Supervisor • Community Medicine">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="nmPatient">Related Patient (Optional)</label>
          <select id="nmPatient">
            <option value="">— None —</option>
            ${patients.map(p => `<option value="${esc(p.medoraId || p.id)}">${esc(p.name)} (${esc(p.medoraId || p.id)})</option>`).join("")}
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="nmMsg">Message *</label>
          <input type="text" id="nmMsg" placeholder="Write your message...">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Messages.submitNewConversation()">Start Conversation</button>
      `
    );
  },

  submitNewConversation() {
    const contactName = (document.getElementById("nmName")?.value || "").trim();
    const initialMessage = (document.getElementById("nmMsg")?.value || "").trim();
    if (!contactName || !initialMessage) {
      App.showToast("Missing Details", "Enter recipient name and initial message.", "warning");
      return;
    }
    const conv = DataStore.createConversation({
      contactName,
      category: document.getElementById("nmCategory")?.value || "Supervisor & Doctors",
      role: document.getElementById("nmRole")?.value || "",
      patientId: document.getElementById("nmPatient")?.value || "",
      initialMessage
    });
    this.activeChatId = conv.id;
    this.activeChatCategory = "all";
    this.chatUnreadMode = "all";
    App.closeModal();
    App.showToast("Conversation Started", `Message sent to ${conv.contactName} (simulated).`, "success");
    this.render(document.getElementById("mainContent"), "messages");
  }
};

window.Messages = Messages;
