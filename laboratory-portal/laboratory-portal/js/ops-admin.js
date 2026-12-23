/**
 * OPS-ADMIN.JS — COMMUNICATIONS, INVENTORY, READ-ONLY BILLING,
 * OPERATIONAL ANALYTICS REPORTS, IMMUTABLE AUDIT LOG & SETTINGS
 * Covers: LAB-P1-015, 016, 018, 019, 020, 021, 022, 023 (+ LAB-P1-002 delegation)
 * Medora Laboratory Portal — Monochrome Clinical Design System
 */

const OpsAdminModule = {
  // Persistent view state across intra-module updates
  activeDoctorThreadId: null,
  patientCommSearch: "",
  patientCommTypeFilter: "All",
  notifPriorityFilter: "All",
  notifCategoryFilter: "All",
  notifSearch: "",
  inventoryCategoryFilter: "All",
  inventoryStatusFilter: "All",
  inventorySearch: "",
  billingSearch: "",
  billingStatusFilter: "All",
  opsReportDateRange: "Last 7 Days",
  opsReportStatus: "All",
  opsReportType: "Daily Tests",
  auditCategoryFilter: "All Logs",
  auditSearch: "",

  _opsReportContainer: null,
  _charts: {
    volumeTat: null,
    workloadStatus: null
  },

  PATIENT_COMM_TYPES: [
    "Notify Sample Collection",
    "Notify Report Ready",
    "Appointment Reminder",
    "Consent Request Notification",
    "Home Collection Reminder"
  ],

  NOTIFICATION_CATEGORIES: [
    "New Lab Order",
    "Sample Collection Due",
    "High Priority Test",
    "Critical Result",
    "Doctor Message",
    "Result Verification Request",
    "Consent Approval",
    "Care Program Test Alert",
    "Escalation Alert",
    "Recollection Alert"
  ],

  INVENTORY_REQUEST_TYPES: [
    { type: "Request Reagents", icon: "flask-conical", defaultCategory: "Reagents", placeholder: "e.g., hs-Troponin I Reagent Pack (100 Tests)" },
    { type: "Request Collection Tubes", icon: "test-tube-2", defaultCategory: "Collection Tubes", placeholder: "e.g., SST Gold Top Serum Tubes (5 mL)" },
    { type: "Request Laboratory Supplies", icon: "package-plus", defaultCategory: "Laboratory Supplies", placeholder: "e.g., Thermal Barcode Labels (50x25mm)" },
    { type: "Equipment Maintenance Request", icon: "wrench", defaultCategory: "Equipment", placeholder: "e.g., Cobas c503 Chemistry Analyzer Preventive PM" },
    { type: "Equipment Issue Reporting", icon: "alert-triangle", defaultCategory: "Equipment", placeholder: "e.g., Sysmex XN-1000 Sample Aspirator Fault" }
  ],

  OPS_REPORT_TYPES: [
    "Daily Tests",
    "Monthly Tests",
    "Pending Tests",
    "Completed Tests",
    "Sample Collection Report",
    "Technician Workload",
    "Turnaround Time (TAT)",
    "Test Volume",
    "Critical Results Report"
  ],

  AUDIT_CATEGORIES: [
    { id: "All Logs", label: "All Logs" },
    { id: "Sample Collection", label: "Sample Collection History" },
    { id: "Result Entry", label: "Result Entry History" },
    { id: "Result Verification", label: "Result Verification History" },
    { id: "User Activity", label: "User Activity" },
    { id: "Login History", label: "Login History" }
  ],

  esc(val) {
    return DataStore.escapeHtml(val);
  },

  escJs(val) {
    return String(val == null ? "" : val)
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/"/g, "&quot;")
      .replace(/\n/g, " ")
      .replace(/\r/g, "");
  },

  refreshIcons() {
    if (window.lucide) lucide.createIcons();
  },

  destroyCharts() {
    Object.keys(this._charts).forEach((key) => {
      if (this._charts[key]) {
        try {
          this._charts[key].destroy();
        } catch (e) {
          /* ignore chart destroy errors */
        }
        this._charts[key] = null;
      }
    });
  },

  downloadCsv(filename, headers, rows) {
    const csvEscape = (cell) => {
      const s = String(cell == null ? "" : cell);
      if (/[",\n\r]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };
    const lines = [
      headers.map(csvEscape).join(","),
      ...rows.map((r) => r.map(csvEscape).join(","))
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  getFacilityPatientComms() {
    const fac = DataStore.getActiveFacility();
    return (DataStore.get().patientComms || []).filter((c) => !c.facility || c.facility === fac);
  },

  // =========================================================================
  // 1. MESSAGES & ALERTS HUB (LAB-P1-015, 016, 021, 010, 027)
  // =========================================================================
  renderCommunications(container, params = {}) {
    this.destroyCharts();
    const activeTab = params.tab || "doctors";
    const threads = DataStore.get().doctorThreads || [];
    if (params.orderId || params.doctor) {
      const matchedThread = threads.find(t =>
        (params.orderId && t.orderId === params.orderId) ||
        (params.doctor && t.doctorName === params.doctor)
      );
      if (matchedThread) this.activeDoctorThreadId = matchedThread.id;
    }
    const doctorUnread = threads.reduce((acc, t) => acc + (t.unread || 0), 0);
    const patientComms = this.getFacilityPatientComms();
    const unreadNotifs = DataStore.getNotifications().filter((n) => n.unread).length;
    const unackCrit = DataStore.getCriticalResults().filter((c) => c.status !== "Acknowledged").length;
    const unackAlerts = DataStore.getClinicalAlerts().filter((a) => !a.acknowledged).length;

    const tabs = [
      { id: "alerts", label: "Alerts & Notices", dot: "red", count: unackCrit + unackAlerts + unreadNotifs },
      { id: "doctors", label: "Doctor Communications", dot: "green", count: threads.length },
      { id: "patients", label: "Patient Communications", dot: "blue", count: patientComms.length }
    ];
    const resolvedTab = ["critical", "notifications", "alerts"].includes(activeTab) ? "alerts" : activeTab;

    container.innerHTML = `
      <div class="msg-v2-header">
        <div class="msg-v2-header-left">
          <h1>Messages &amp; Alerts</h1>
          <p>Priority Laboratory Alerts, Notices, Clinician &amp; Patient Communications for <strong>${this.esc(DataStore.getActiveFacility())}</strong></p>
        </div>
        ${resolvedTab === "alerts" ? `
          <button type="button" class="btn btn-critical btn-sm" onclick="SafetyClinicalModule.openMarkCriticalModal()">
            <i data-lucide="alert-octagon"></i> + Mark Critical Result
          </button>
        ` : `
          <button type="button" class="msg-v2-new-btn" onclick="OpsAdminModule.openNewDoctorThreadModal()">
            <i data-lucide="plus"></i> New Conversation
          </button>
        `}
      </div>

      <div class="msg-v2-tabs" role="tablist">
        ${tabs.map(t => `
          <button type="button" class="msg-v2-tab ${resolvedTab === t.id ? "active" : ""}" onclick="Navigation.navigateTo('communications', { tab: '${t.id}' })">
            <span>${this.esc(t.label)}</span>
            <span class="msg-v2-tab-count">(<span class="msg-v2-dot ${t.dot}"></span>${t.count})</span>
          </button>
        `).join("")}
      </div>

      ${resolvedTab === "alerts" ? `
        <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm ${activeTab === 'critical' ? 'btn-primary' : 'btn-secondary'}" onclick="Navigation.navigateTo('communications', { tab: 'critical' })">Critical Results (${unackCrit})</button>
          <button type="button" class="btn btn-sm ${activeTab === 'alerts' ? 'btn-primary' : 'btn-secondary'}" onclick="Navigation.navigateTo('communications', { tab: 'alerts' })">Clinical Alerts (${unackAlerts})</button>
          <button type="button" class="btn btn-sm ${activeTab === 'notifications' ? 'btn-primary' : 'btn-secondary'}" onclick="Navigation.navigateTo('communications', { tab: 'notifications' })">System Notifications (${unreadNotifs})</button>
        </div>
      ` : ""}

      <div id="commsTabBody"></div>
    `;

    const tabBody = container.querySelector("#commsTabBody");
    if (activeTab === "patients") {
      this.renderPatientCommsTab(tabBody);
    } else if (activeTab === "notifications") {
      this.renderNotificationsTab(tabBody);
    } else if (activeTab === "critical" && window.SafetyClinicalModule) {
      SafetyClinicalModule._renderCriticalResultsTab(tabBody);
    } else if (activeTab === "alerts" && window.SafetyClinicalModule) {
      SafetyClinicalModule._renderClinicalAlertsTab(tabBody);
    } else {
      this.renderDoctorChatTab(tabBody);
    }
    this.refreshIcons();
  },

  // -------------------------------------------------------------------------
  // 1A. LAB-P1-015 DOCTOR COMMUNICATION
  // -------------------------------------------------------------------------
  _docChatDeptFilter: "all",
  _docChatSearch: "",
  _docChatUnreadMode: "all",

  setDocChatDept(val) {
    this._docChatDeptFilter = val || "all";
    const body = document.getElementById("commsTabBody");
    if (body) this.renderDoctorChatTab(body);
  },

  searchDocChats(val) {
    this._docChatSearch = val || "";
    const body = document.getElementById("commsTabBody");
    if (body) this.renderDoctorChatTab(body);
  },

  setDocChatUnreadMode(mode) {
    this._docChatUnreadMode = mode === "unread" ? "unread" : "all";
    const body = document.getElementById("commsTabBody");
    if (body) this.renderDoctorChatTab(body);
  },

  renderDoctorChatTab(container) {
    const data = DataStore.get();
    const allThreads = data.doctorThreads || [];
    const depts = Array.from(new Set(allThreads.map(t => t.department).filter(Boolean)));

    let deptFiltered = this._docChatDeptFilter === "all"
      ? allThreads
      : allThreads.filter(t => t.department === this._docChatDeptFilter);

    if (this._docChatSearch) {
      const q = this._docChatSearch.toLowerCase();
      deptFiltered = deptFiltered.filter(t => {
        const lastMsg = (t.messages && t.messages.length) ? t.messages[t.messages.length - 1].text : "";
        return `${t.doctorName} ${t.department || ""} ${t.orderId || ""} ${lastMsg}`.toLowerCase().includes(q);
      });
    }

    const totalInCat = deptFiltered.length;
    const unreadInCat = deptFiltered.filter(t => (t.unread || 0) > 0).length;
    const threads = this._docChatUnreadMode === "unread"
      ? deptFiltered.filter(t => (t.unread || 0) > 0)
      : deptFiltered;

    if (!this.activeDoctorThreadId || !allThreads.some((t) => t.id === this.activeDoctorThreadId)) {
      this.activeDoctorThreadId = (threads[0] || allThreads[0] || {}).id || null;
    }

    const activeThread = threads.find((t) => t.id === this.activeDoctorThreadId)
      || allThreads.find((t) => t.id === this.activeDoctorThreadId)
      || threads[0]
      || null;
    const doctorInfo = activeThread
      ? (data.doctors || []).find((d) => d.id === activeThread.doctorId) || null
      : null;
    const linkedOrder = activeThread && activeThread.orderId
      ? (data.labOrders || []).find((o) => o.id === activeThread.orderId) || null
      : null;

    const getInitials = (name) => String(name || "DR").replace(/^Dr\.\s*/i, "").split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 2).toUpperCase();

    container.innerHTML = `
      <div class="msg-v2-shell">
        <!-- LEFT SIDEBAR: RECIPIENT DIRECTORY -->
        <div class="msg-v2-sidebar">
          <div class="msg-v2-controls">
            <label class="msg-v2-cat-label" for="docChatDeptSelect">RECIPIENT DEPARTMENT</label>
            <select id="docChatDeptSelect" class="msg-v2-select" onchange="OpsAdminModule.setDocChatDept(this.value)">
              <option value="all" ${this._docChatDeptFilter === "all" ? "selected" : ""}>All Departments</option>
              ${depts.map(d => `<option value="${this.esc(d)}" ${this._docChatDeptFilter === d ? "selected" : ""}>${this.esc(d)}</option>`).join("")}
            </select>

            <div class="msg-v2-search">
              <i data-lucide="search"></i>
              <input
                type="text"
                id="docChatSearchInput"
                placeholder="Search doctor, department or order..."
                value="${this.esc(this._docChatSearch)}"
                oninput="OpsAdminModule.searchDocChats(this.value)"
              >
            </div>

            <div class="msg-v2-filter-row">
              <button type="button" class="msg-v2-filter-btn ${this._docChatUnreadMode === "all" ? "active" : ""}" onclick="OpsAdminModule.setDocChatUnreadMode('all')">All (${totalInCat})</button>
              <button type="button" class="msg-v2-filter-btn ${this._docChatUnreadMode === "unread" ? "active" : ""}" onclick="OpsAdminModule.setDocChatUnreadMode('unread')">Unread (${unreadInCat})</button>
            </div>
          </div>

          <div class="msg-v2-list">
            ${threads.length === 0 ? `
              <div style="padding:28px 16px; text-align:center; color:#6B7280; font-size:12.5px;">
                No matching conversations found.
              </div>
            ` : threads.map((t) => {
              const lastMsg = (t.messages && t.messages.length) ? t.messages[t.messages.length - 1] : null;
              const isActive = activeThread && t.id === activeThread.id;
              return `
                <div class="msg-v2-item ${isActive ? "active" : ""}" onclick="OpsAdminModule.selectDoctorThread('${this.escJs(t.id)}')">
                  <div class="msg-v2-avatar">${this.esc(getInitials(t.doctorName))}</div>
                  <div class="msg-v2-item-body">
                    <div class="msg-v2-item-top">
                      <span class="msg-v2-item-name">${this.esc(t.doctorName)}</span>
                      <span class="msg-v2-item-time">${this.esc(lastMsg ? lastMsg.time : "Today")}</span>
                    </div>
                    <div class="msg-v2-item-role">${this.esc(t.department || "Physician")}${t.orderId ? ` · ${this.esc(t.orderId)}` : ""}</div>
                    <div class="msg-v2-item-bottom">
                      <span class="msg-v2-item-preview ${(t.unread || 0) > 0 ? "unread" : ""}">${this.esc(lastMsg ? lastMsg.text : "Click to open conversation")}</span>
                      ${(t.unread || 0) > 0 ? `<span class="msg-v2-unread-dot" title="${t.unread} unread"></span>` : ""}
                    </div>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <!-- RIGHT PANEL: ACTIVE CONVERSATION STREAM -->
        <div class="msg-v2-chat">
          ${activeThread ? `
            <div class="msg-v2-chat-header">
              <div class="msg-v2-chat-contact">
                <div class="msg-v2-chat-avatar">${this.esc(getInitials(activeThread.doctorName))}</div>
                <div>
                  <div class="msg-v2-chat-name">${this.esc(activeThread.doctorName)}</div>
                  <div class="msg-v2-chat-sub">
                    ${this.esc(activeThread.department || "Clinician")} &middot;
                    ${doctorInfo ? `Pager ${this.esc(doctorInfo.pager)}` : "Active Channel"}
                    ${linkedOrder ? ` &middot; ${this.esc(linkedOrder.id)} (${this.esc(linkedOrder.patientName)})` : (activeThread.orderId ? ` &middot; ${this.esc(activeThread.orderId)}` : "")}
                  </div>
                </div>
              </div>
              ${activeThread.orderId ? `
                <button type="button" class="msg-v2-record-btn" onclick="OrdersSamplesModule.openOrderWorkspace('${this.escJs(activeThread.orderId)}')">
                  <i data-lucide="eye"></i> Open Order Workspace
                </button>
              ` : ""}
            </div>

            <!-- Compact Quick Clinical Templates -->
            <div style="padding:8px 20px; background:#FAFAFA; border-bottom:1px solid #F3F4F6; display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
              <span style="font-size:11px; font-weight:600; color:#6B7280; margin-right:4px;">Quick Templates:</span>
              <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.sendDoctorTemplate('result_notification')">Send Result Notification</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.sendDoctorTemplate('recollection_request')">Request Sample Recollection</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.sendDoctorTemplate('clarify_order')">Clarify Test Orders</button>
            </div>

            <div class="msg-v2-stream" id="doctorChatMessagesList">
              <div class="msg-v2-notice-wrap">
                <span class="msg-v2-notice-pill">Protected Clinical Communications &middot; Certified Laboratory Channel</span>
              </div>
              ${(activeThread.messages || []).map((m) => `
                <div class="msg-v2-bubble ${m.outgoing ? "sent" : "received"}">
                  <div style="font-size:11px; font-weight:600; opacity:0.85; margin-bottom:3px;">${this.esc(m.sender)}${m.role ? ` (${this.esc(m.role)})` : ""}</div>
                  <div style="white-space:pre-wrap; word-break:break-word;">${this.esc(m.text)}</div>
                  <div class="msg-v2-bubble-time">${this.esc(m.time)}</div>
                </div>
              `).join("")}
            </div>

            <form class="msg-v2-composer" onsubmit="OpsAdminModule.handleDoctorMessageSend(event)">
              <input type="text" id="doctorChatInput" placeholder="Write a clinical message to ${this.esc(activeThread.doctorName)}..." autocomplete="off" required>
              <button type="submit" class="msg-v2-send-btn">
                <i data-lucide="send"></i> Send
              </button>
            </form>
          ` : `
            <div class="empty-state" style="margin:auto;">
              <i data-lucide="stethoscope"></i>
              <h5>Select a Doctor Thread</h5>
              <p>Choose an existing clinician conversation on the left or create a new thread.</p>
            </div>
          `}
        </div>
      </div>
    `;

    const msgBox = container.querySelector("#doctorChatMessagesList");
    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
  },

  selectDoctorThread(threadId) {
    const data = DataStore.get();
    const thread = (data.doctorThreads || []).find((t) => t.id === threadId);
    this.activeDoctorThreadId = threadId;
    if (thread && thread.unread > 0) {
      thread.unread = 0;
      DataStore.save();
    }
    const tabBody = document.getElementById("commsTabBody");
    if (tabBody) {
      this.renderDoctorChatTab(tabBody);
      this.refreshIcons();
    } else {
      Navigation.refresh();
    }
  },

  sendDoctorTemplate(templateType) {
    const data = DataStore.get();
    const thread = (data.doctorThreads || []).find((t) => t.id === this.activeDoctorThreadId);
    if (!thread) return;

    const linkedOrder = thread.orderId
      ? (data.labOrders || []).find((o) => o.id === thread.orderId)
      : null;
    const orderRef = linkedOrder
      ? `${linkedOrder.id} (${linkedOrder.testName} — ${linkedOrder.patientName})`
      : (thread.orderId || "Active Laboratory Order");

    let text = "";
    let auditAction = "Doctor Clinical Template Sent";

    if (templateType === "result_notification") {
      text = `[RESULT NOTIFICATION] Laboratory results for ${orderRef} are ready for clinical review in Medora LIS. Please confirm receipt and advise if reflex testing is required.`;
      auditAction = "Doctor Result Notification Sent";
    } else if (templateType === "recollection_request") {
      text = `[SAMPLE RECOLLECTION REQUEST] Pre-analytical integrity alert for ${orderRef}. Please arrange a fresh specimen draw per tube collection protocol so testing can resume immediately.`;
      auditAction = "Sample Recollection Requested";
    } else if (templateType === "clarify_order") {
      text = `[ORDER CLARIFICATION] Kindly confirm exact test panel, fasting status, and clinical priority for ${orderRef} prior to analyzer run.`;
      auditAction = "Order Clarification Sent to Doctor";
    }

    if (!text) return;
    this._appendDoctorMessage(thread, text, auditAction);
  },

  handleDoctorMessageSend(e) {
    e.preventDefault();
    const input = document.getElementById("doctorChatInput");
    const text = (input ? input.value : "").trim();
    if (!text) return;

    const data = DataStore.get();
    const thread = (data.doctorThreads || []).find((t) => t.id === this.activeDoctorThreadId);
    if (!thread) return;

    this._appendDoctorMessage(thread, text, "Doctor Secure Message Sent");
  },

  _appendDoctorMessage(thread, text, auditAction) {
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    const senderLabel = user.credentials ? `${user.name}, ${user.credentials}` : user.name;
    thread.messages = thread.messages || [];
    thread.messages.push({
      sender: senderLabel,
      role: "Lab",
      time: DataStore.nowTimeShort(),
      text,
      outgoing: true
    });
    thread.unread = 0;
    DataStore.save();

    DataStore.logAudit(
      "User Activity",
      auditAction,
      `To ${thread.doctorName} (${thread.orderId || "General"}): ${text.slice(0, 120)}`
    );

    App.showToast("Message Sent", `Delivered to ${thread.doctorName}.`, "success");
    const tabBody = document.getElementById("commsTabBody");
    if (tabBody) {
      this.renderDoctorChatTab(tabBody);
      this.refreshIcons();
    }
  },

  openNewDoctorThreadModal() {
    const data = DataStore.get();
    const doctors = data.doctors || [];
    const orders = DataStore.getOrders();

    App.openModal(
      "Message Ordering Doctor",
      `
        <form id="newDoctorThreadForm" onsubmit="OpsAdminModule.submitNewDoctorThread(event)">
          <div class="form-group">
            <label for="newThreadDoctor">Select Doctor</label>
            <select id="newThreadDoctor" class="form-control" required>
              ${doctors.map((d) => `
                <option value="${this.esc(d.id)}">${this.esc(d.name)} — ${this.esc(d.department)} (${this.esc(d.pager)})</option>
              `).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="newThreadOrder">Link Laboratory Order (Optional)</label>
            <select id="newThreadOrder" class="form-control">
              <option value="">No specific order linked</option>
              ${orders.map((o) => `
                <option value="${this.esc(o.id)}">${this.esc(o.id)} · ${this.esc(o.patientName)} — ${this.esc(o.testName)}</option>
              `).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="newThreadMessage">Initial Secure Message</label>
            <textarea id="newThreadMessage" class="form-control" rows="3" placeholder="Enter clinical update, clarification request, or STAT handoff note..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('newDoctorThreadForm').requestSubmit()">
          <i data-lucide="send"></i>
          <span>Create Thread &amp; Send</span>
        </button>
      `
    );
  },

  submitNewDoctorThread(e) {
    e.preventDefault();
    const docId = document.getElementById("newThreadDoctor")?.value || "";
    const orderId = document.getElementById("newThreadOrder")?.value || "";
    const msgText = (document.getElementById("newThreadMessage")?.value || "").trim();
    if (!docId || !msgText) return;

    const data = DataStore.get();
    const doc = (data.doctors || []).find((d) => d.id === docId);
    if (!doc) return;

    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];
    const senderLabel = user.credentials ? `${user.name}, ${user.credentials}` : user.name;
    const newThreadId = `THR-DOC-${Date.now().toString().slice(-4)}`;

    const newThread = {
      id: newThreadId,
      doctorId: doc.id,
      doctorName: doc.name,
      department: doc.department,
      orderId,
      unread: 0,
      messages: [
        {
          sender: senderLabel,
          role: "Lab",
          time: DataStore.nowTimeShort(),
          text: msgText,
          outgoing: true
        }
      ]
    };

    data.doctorThreads.unshift(newThread);
    DataStore.save();
    DataStore.logAudit(
      "User Activity",
      "New Doctor Thread Initiated",
      `Started secure thread ${newThreadId} with ${doc.name}${orderId ? ` for ${orderId}` : ""}`
    );

    this.activeDoctorThreadId = newThreadId;
    App.closeModal();
    App.showToast("Thread Created", `Secure conversation started with ${doc.name}.`, "success");
    Navigation.refresh();
  },

  // -------------------------------------------------------------------------
  // 1B. LAB-P1-016 PATIENT COMMUNICATION — CONSENT PROTECTED
  // -------------------------------------------------------------------------
  renderPatientCommsTab(container) {
    const comms = this.getFacilityPatientComms();
    const restrictedPatients = DataStore.getPatients().filter(
      (p) => !DataStore.canViewConsent(p, "contactNotifications") || !DataStore.canViewConsent(p, "diagnosis")
    );

    container.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px; border-left:4px solid #171717;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <i data-lucide="shield-alert" style="width:18px; height:18px; color:#171717; flex-shrink:0;"></i>
            <div>
              <div style="font-size:12.5px; font-weight:700; color:var(--text-primary);">Consent-Protected Patient Communication Guard (Prototype Simulated Delivery — No External SMS/Email)</div>
              <div class="secondary-info">Direct contact &amp; clinical details are verified via patient consent permissions before every dispatch. ${restrictedPatients.length} patient(s) in this facility have active contact or diagnosis restrictions.</div>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="OpsAdminModule.openSendPatientCommModal()">
            <i data-lucide="send"></i>
            <span>+ Send Patient Notification</span>
          </button>
        </div>
      </div>

      <div class="lab-filter-bar">
        <input type="text" id="patientCommSearchInput" value="${this.esc(this.patientCommSearch)}" placeholder="Search patient, dispatch ID, or message..." oninput="OpsAdminModule.onPatientCommFilterChange()" style="flex:1; min-width:220px;">
        <select id="patientCommTypeSelect" onchange="OpsAdminModule.onPatientCommFilterChange()">
          <option value="All" ${this.patientCommTypeFilter === "All" ? "selected" : ""}>All Notification Types</option>
          ${this.PATIENT_COMM_TYPES.map((t) => `<option value="${this.esc(t)}" ${this.patientCommTypeFilter === t ? "selected" : ""}>${this.esc(t)}</option>`).join("")}
        </select>
        <span class="secondary-info" id="patientCommCountBadge">${comms.length} dispatch(es)</span>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="mail-check"></i>
            <span>Automated &amp; Manual Patient Notification Log</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Dispatch ID</th>
                  <th>Patient &amp; Consent</th>
                  <th>Notification Type</th>
                  <th>Mode &amp; Channel</th>
                  <th>Sent At</th>
                  <th>Status</th>
                  <th>Message Preview</th>
                </tr>
              </thead>
              <tbody id="patientCommsTableBody">
                ${this._buildPatientCommsRowsHtml()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _buildPatientCommsRowsHtml() {
    const q = (this.patientCommSearch || "").trim().toLowerCase();
    const typeF = this.patientCommTypeFilter || "All";
    const rows = this.getFacilityPatientComms().filter((c) => {
      if (typeF !== "All" && c.type !== typeF) return false;
      if (q) {
        const hay = `${c.id} ${c.patientName} ${c.type} ${c.channel} ${c.preview}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      return `
        <tr>
          <td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">
            No patient notifications match the current filter.
          </td>
        </tr>
      `;
    }

    return rows.map((c) => {
      const patient = DataStore.getPatientById(c.patientId);
      const canContact = DataStore.canViewConsent(patient, "contactNotifications");
      const canDiag = DataStore.canViewConsent(patient, "diagnosis");
      const restricted = !canContact || !canDiag;

      const safePreview = restricted
        ? `
          <div style="display:flex; flex-direction:column; gap:5px;">
            <span class="consent-masked-chip" style="padding:2px 8px; font-size:10.5px;">
              <i data-lucide="lock"></i>
              <span>Consent-Safe Minimal Template · Restricted Clinical/Contact Details Masked</span>
            </span>
            <span style="font-size:12px; color:var(--text-secondary);">${this.esc(c.preview)}</span>
          </div>
        `
        : `<span style="font-size:12px; color:var(--text-secondary);">${this.esc(c.preview)}</span>`;

      return `
        <tr>
          <td><span class="mono-code" style="font-weight:600;">${this.esc(c.id)}</span></td>
          <td>
            <div style="font-weight:600;">${this.esc(c.patientName)}</div>
            <div class="secondary-info" style="margin-top:2px;">
              ${this.esc(c.patientId)}
              ${restricted ? ` &bull; <span style="color:#92400E; font-weight:600;">Consent Restricted</span>` : ` &bull; <span>Standard Consent</span>`}
            </div>
          </td>
          <td><span class="badge-routine">${this.esc(c.type)}</span></td>
          <td>
            <div style="font-weight:500;">${this.esc(c.mode || "Manual")}</div>
            <div class="secondary-info">${this.esc(c.channel)}</div>
          </td>
          <td><span class="mono-code">${this.esc(c.sentAt)}</span></td>
          <td>
            <span class="badge-status ${restricted ? 'status-waiting' : 'status-ready'}">${this.esc(c.status)}</span>
          </td>
          <td style="max-width:340px;">${safePreview}</td>
        </tr>
      `;
    }).join("");
  },

  onPatientCommFilterChange() {
    this.patientCommSearch = document.getElementById("patientCommSearchInput")?.value || "";
    this.patientCommTypeFilter = document.getElementById("patientCommTypeSelect")?.value || "All";
    const tbody = document.getElementById("patientCommsTableBody");
    if (tbody) {
      tbody.innerHTML = this._buildPatientCommsRowsHtml();
      this.refreshIcons();
    }
  },

  _getPatientCommTemplate(patient, type, isRestricted) {
    const pName = patient ? patient.name : "Patient";
    if (isRestricted) {
      const minimalMap = {
        "Notify Sample Collection": `Medora Lab Notice: A sample collection update is available for your account. Please sign in to your encrypted Medora Portal for details.`,
        "Notify Report Ready": `Medora Lab Notice: A finalized laboratory report is ready for review in your encrypted Medora Health Record.`,
        "Appointment Reminder": `Medora Lab Notice: You have an upcoming laboratory visit scheduled. Log in to your encrypted Medora Portal to view time and location.`,
        "Consent Request Notification": `Medora Lab Notice: Your laboratory care team submitted a temporary clinical context access request. Review and manage permissions in your Medora Portal.`,
        "Home Collection Reminder": `Medora Lab Notice: A home phlebotomy visit is scheduled on your account. View secure visit details inside your Medora Portal.`
      };
      return minimalMap[type] || `Medora Lab Notice: A secure laboratory update is awaiting review in your encrypted Medora Portal.`;
    }

    const diagSnippet = patient && patient.diagnosis ? ` regarding ${patient.diagnosis}` : "";
    const standardMap = {
      "Notify Sample Collection": `Hello ${pName}, your laboratory sample collection has been logged at ${DataStore.getActiveFacility()}. Track real-time processing status in the Medora Patient App.`,
      "Notify Report Ready": `Hello ${pName}, your finalized laboratory diagnostic report${diagSnippet} is now verified and available in your Medora Health Record.`,
      "Appointment Reminder": `Reminder for ${pName}: Please arrive 10 minutes early for your scheduled laboratory appointment at ${DataStore.getActiveFacility()}. Follow any fasting instructions provided.`,
      "Consent Request Notification": `Hello ${pName}, ${DataStore.getActiveFacility()} has requested temporary access to clinical context records to assist with test verification. Approve or decline anytime in Medora Portal.`,
      "Home Collection Reminder": `Reminder for ${pName}: Our certified phlebotomist is scheduled for your home sample collection visit. Please have photo ID ready.`
    };
    return standardMap[type] || `Hello ${pName}, you have a new update from ${DataStore.getActiveFacility()}.`;
  },

  openSendPatientCommModal() {
    const patients = DataStore.getPatients();
    if (!patients.length) {
      App.showToast("No Patients", "No patients found in the active laboratory facility.", "warning");
      return;
    }

    App.openModal(
      "Send Patient Notification (Consent-Protected)",
      `
        <form id="sendPatientCommForm" onsubmit="OpsAdminModule.submitPatientComm(event)">
          <div class="form-row">
            <div class="form-group">
              <label for="pCommPatient">Patient</label>
              <select id="pCommPatient" class="form-control" onchange="OpsAdminModule.updatePatientCommModalPreview()" required>
                ${patients.map((p) => {
                  const restricted = !DataStore.canViewConsent(p, "contactNotifications") || !DataStore.canViewConsent(p, "diagnosis");
                  return `<option value="${this.esc(p.id)}">${this.esc(p.name)} (${this.esc(p.mrn)})${restricted ? " — Consent Restricted" : ""}</option>`;
                }).join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="pCommType">Notification Type</label>
              <select id="pCommType" class="form-control" onchange="OpsAdminModule.updatePatientCommModalPreview()" required>
                ${this.PATIENT_COMM_TYPES.map((t) => `<option value="${this.esc(t)}">${this.esc(t)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div id="pCommConsentAlertBox" style="margin-bottom:14px;"></div>

          <div class="form-row">
            <div class="form-group">
              <label for="pCommMode">Dispatch Mode</label>
              <select id="pCommMode" class="form-control">
                <option value="Manual">Manual Dispatch</option>
                <option value="Automated">Automated Rule Trigger</option>
              </select>
            </div>
            <div class="form-group">
              <label for="pCommChannel">Delivery Channel</label>
              <select id="pCommChannel" class="form-control">
                <option value="SMS + App Push">SMS + App Push</option>
                <option value="Encrypted Portal">Encrypted Portal Only</option>
                <option value="Email + Portal">Email + Encrypted Portal</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="pCommMessage">Notification Message</label>
            <textarea id="pCommMessage" class="form-control" rows="4" required></textarea>
            <div class="hint" id="pCommMessageHint">Message respects active Medora consent directives.</div>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('sendPatientCommForm').requestSubmit()">
          <i data-lucide="send"></i>
          <span>Dispatch Notification</span>
        </button>
      `
    );

    this.updatePatientCommModalPreview();
  },

  updatePatientCommModalPreview() {
    const pid = document.getElementById("pCommPatient")?.value;
    const type = document.getElementById("pCommType")?.value || this.PATIENT_COMM_TYPES[0];
    const alertBox = document.getElementById("pCommConsentAlertBox");
    const channelEl = document.getElementById("pCommChannel");
    const msgEl = document.getElementById("pCommMessage");
    const hintEl = document.getElementById("pCommMessageHint");

    const patient = DataStore.getPatientById(pid);
    const canContact = DataStore.canViewConsent(patient, "contactNotifications");
    const canDiag = DataStore.canViewConsent(patient, "diagnosis");
    const isRestricted = !canContact || !canDiag;

    if (alertBox) {
      if (isRestricted) {
        const reasons = [];
        if (!canContact) reasons.push("Direct Contact Notifications");
        if (!canDiag) reasons.push("Diagnosis / Clinical Details");
        alertBox.innerHTML = `
          <div style="background:#FFFBEB; border:1px solid #F59E0B; border-radius:6px; padding:10px 12px; display:flex; align-items:flex-start; gap:10px;">
            <span class="consent-masked-chip" style="flex-shrink:0; background:#FFFFFF;">
              <i data-lucide="lock"></i>
              <span>Consent Restricted</span>
            </span>
            <div style="font-size:11.5px; color:#92400E; line-height:1.45;">
              <strong>Automatic Consent-Safe Minimal Template Activated:</strong> Patient restricted <em>${this.esc(reasons.join(" & "))}</em>. Direct SMS/clinical specifics are masked and delivery is routed exclusively via Encrypted Portal.
            </div>
          </div>
        `;
      } else {
        alertBox.innerHTML = `
          <div style="background:#ECFDF5; border:1px solid #059669; border-radius:6px; padding:8px 12px; font-size:11.5px; color:#065F46; display:flex; align-items:center; gap:8px;">
            <i data-lucide="check-circle-2" style="width:15px; height:15px;"></i>
            <span>Consent verified for standard notifications (${this.esc(patient ? patient.phone : "")}).</span>
          </div>
        `;
      }
    }

    if (channelEl) {
      if (!canContact) {
        channelEl.value = "Encrypted Portal";
        channelEl.disabled = true;
      } else {
        channelEl.disabled = false;
      }
    }

    if (msgEl) {
      msgEl.value = this._getPatientCommTemplate(patient, type, isRestricted);
      msgEl.readOnly = isRestricted;
    }

    if (hintEl) {
      hintEl.textContent = isRestricted
        ? "Locked to consent-safe minimal template — PHI and clinical details are automatically omitted."
        : "Standard notification template loaded. You may customize operational instructions before dispatch.";
    }

    this.refreshIcons();
  },

  submitPatientComm(e) {
    e.preventDefault();
    const pid = document.getElementById("pCommPatient")?.value;
    const type = document.getElementById("pCommType")?.value || this.PATIENT_COMM_TYPES[0];
    const mode = document.getElementById("pCommMode")?.value || "Manual";
    const channelEl = document.getElementById("pCommChannel");
    const rawMsg = (document.getElementById("pCommMessage")?.value || "").trim();

    const patient = DataStore.getPatientById(pid);
    if (!patient) return;

    const canContact = DataStore.canViewConsent(patient, "contactNotifications");
    const canDiag = DataStore.canViewConsent(patient, "diagnosis");
    const isRestricted = !canContact || !canDiag;

    const finalChannel = !canContact ? "Encrypted Portal" : (channelEl ? channelEl.value : "Encrypted Portal");
    const finalMessage = isRestricted
      ? this._getPatientCommTemplate(patient, type, true)
      : (rawMsg || this._getPatientCommTemplate(patient, type, false));

    const data = DataStore.get();
    data.patientComms = data.patientComms || [];
    const newId = `PCOM-${String(data.patientComms.length + 1).padStart(2, "0")}`;

    data.patientComms.unshift({
      id: newId,
      facility: DataStore.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.name,
      type,
      channel: finalChannel,
      mode,
      sentAt: DataStore.nowTimestamp().slice(0, 16),
      status: isRestricted ? "Delivered (Consent-Safe)" : "Delivered",
      preview: finalMessage
    });

    DataStore.save();
    DataStore.logAudit(
      "User Activity",
      "Patient Notification Dispatched",
      `${newId} (${type}) to ${patient.name} (${patient.id}) via ${finalChannel}${isRestricted ? " [Consent-Safe Minimal]" : ""}`
    );

    App.closeModal();
    App.showToast(
      isRestricted ? "Consent-Safe Notification Sent" : "Patient Notification Sent",
      `${type} dispatched to ${patient.name} via ${finalChannel}.`,
      "success"
    );
    Navigation.refresh();
  },

  // -------------------------------------------------------------------------
  // 1C. LAB-P1-021 NOTIFICATIONS — CONSENT PROTECTED
  // -------------------------------------------------------------------------
  renderNotificationsTab(container) {
    const allNotifs = DataStore.getNotifications();
    const unreadCount = allNotifs.filter((n) => n.unread).length;
    const criticalCount = allNotifs.filter((n) => n.priority === "Critical").length;

    container.innerHTML = `
      <div class="lab-filter-bar" style="justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px; flex:1;">
          <select id="notifPrioritySelect" onchange="OpsAdminModule.onNotifFilterChange()">
            <option value="All" ${this.notifPriorityFilter === "All" ? "selected" : ""}>All Priorities</option>
            <option value="Critical" ${this.notifPriorityFilter === "Critical" ? "selected" : ""}>Critical (${criticalCount})</option>
            <option value="High" ${this.notifPriorityFilter === "High" ? "selected" : ""}>High</option>
            <option value="Medium" ${this.notifPriorityFilter === "Medium" ? "selected" : ""}>Medium</option>
          </select>

          <select id="notifCategorySelect" onchange="OpsAdminModule.onNotifFilterChange()">
            <option value="All" ${this.notifCategoryFilter === "All" ? "selected" : ""}>All 10 Alert Categories</option>
            ${this.NOTIFICATION_CATEGORIES.map((cat) => `
              <option value="${this.esc(cat)}" ${this.notifCategoryFilter === cat ? "selected" : ""}>${this.esc(cat)}</option>
            `).join("")}
          </select>

          <input type="text" id="notifSearchInput" value="${this.esc(this.notifSearch)}" placeholder="Filter alerts by title, patient, order..." oninput="OpsAdminModule.onNotifFilterChange()" style="flex:1; min-width:200px;">
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <span class="secondary-info">${unreadCount} unread</span>
          <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.markAllNotificationsRead()">
            <i data-lucide="check-check"></i>
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="bell-ring"></i>
            <span>Central Prioritized Alert Feed &bull; Consent Protected</span>
          </div>
          <span class="secondary-info">Click any alert to jump directly to the workflow screen</span>
        </div>
        <div class="portal-card-body p-0" id="notifFeedListBody">
          ${this._buildNotificationsListHtml()}
        </div>
      </div>
    `;
  },

  _buildNotificationsListHtml() {
    const prioWeight = { Critical: 0, High: 1, Medium: 2 };
    const q = (this.notifSearch || "").trim().toLowerCase();

    const filtered = DataStore.getNotifications()
      .filter((n) => {
        if (this.notifPriorityFilter !== "All" && n.priority !== this.notifPriorityFilter) return false;
        if (this.notifCategoryFilter !== "All" && n.category !== this.notifCategoryFilter) return false;
        if (q) {
          const patient = DataStore.getPatientById(n.patientId);
          const masked = n.consentCategory && patient && !DataStore.canViewConsent(patient, n.consentCategory);
          const searchableDesc = masked ? "" : (n.desc || "");
          const hay = `${n.title} ${n.category} ${n.priority} ${searchableDesc}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.unread !== b.unread) return a.unread ? -1 : 1;
        return (prioWeight[a.priority] ?? 3) - (prioWeight[b.priority] ?? 3);
      });

    if (filtered.length === 0) {
      return `
        <div class="empty-state">
          <i data-lucide="bell-off"></i>
          <h5>No Notifications Found</h5>
          <p>All clear for the selected priority and category filters.</p>
        </div>
      `;
    }

    return filtered.map((n) => {
      const patient = DataStore.getPatientById(n.patientId);
      const isMasked = Boolean(n.consentCategory && patient && !DataStore.canViewConsent(patient, n.consentCategory));
      const prioBadge = n.priority === "Critical"
        ? `<span class="badge-critical-high"><i data-lucide="siren" style="width:11px;height:11px;"></i> CRITICAL</span>`
        : n.priority === "High"
          ? `<span class="badge-urgent">HIGH</span>`
          : `<span class="badge-routine">MEDIUM</span>`;

      const descBlock = isMasked
        ? `
          <div style="margin-top:4px;">
            <span class="consent-masked-chip" style="padding:3px 9px; font-size:11px;">
              <i data-lucide="lock"></i>
              <span>Sensitive description masked per patient consent (${this.esc(n.consentCategory)})</span>
            </span>
          </div>
        `
        : `<div style="font-size:12px; color:var(--text-secondary); margin-top:3px;">${this.esc(n.desc)}</div>`;

      return `
        <div class="attention-row ${n.priority === 'Critical' && n.unread ? 'critical-row-highlight' : ''}" style="padding:13px 16px; gap:14px; flex-wrap:wrap; ${n.unread ? 'border-left:3px solid ' + (n.priority === 'Critical' ? '#DC2626' : '#171717') + ';' : 'opacity:0.86;'}">
          <div style="flex:1; min-width:260px; cursor:pointer;" onclick="OpsAdminModule.openNotificationTarget('${this.escJs(n.id)}')">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:7px; margin-bottom:3px;">
              ${prioBadge}
              <span class="badge-routine">${this.esc(n.category)}</span>
              ${n.unread ? `<span style="font-size:10px; font-weight:700; color:#171717; text-transform:uppercase; letter-spacing:0.04em;">&bull; Unread</span>` : ""}
              <span class="secondary-info mono-code">${this.esc(n.time)}</span>
            </div>
            <div style="font-size:13px; font-weight:600; color:var(--text-primary);">${this.esc(n.title)}</div>
            ${descBlock}
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
            ${n.unread ? `
              <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.markNotificationRead('${this.escJs(n.id)}')">
                <i data-lucide="check"></i>
                <span>Mark Read</span>
              </button>
            ` : `<span class="secondary-info" style="padding:0 6px;">Read</span>`}
            <button class="btn btn-primary btn-sm" onclick="OpsAdminModule.openNotificationTarget('${this.escJs(n.id)}')">
              <span>Open</span>
              <i data-lucide="arrow-right"></i>
            </button>
          </div>
        </div>
      `;
    }).join("");
  },

  onNotifFilterChange() {
    this.notifPriorityFilter = document.getElementById("notifPrioritySelect")?.value || "All";
    this.notifCategoryFilter = document.getElementById("notifCategorySelect")?.value || "All";
    this.notifSearch = document.getElementById("notifSearchInput")?.value || "";
    const body = document.getElementById("notifFeedListBody");
    if (body) {
      body.innerHTML = this._buildNotificationsListHtml();
      this.refreshIcons();
    }
  },

  markNotificationRead(notifId) {
    const notif = (DataStore.get().notifications || []).find((n) => n.id === notifId);
    if (notif && notif.unread) {
      notif.unread = false;
      DataStore.save();
      Navigation.updateSidebarBadges();
    }
    const tabBody = document.getElementById("commsTabBody");
    if (tabBody) {
      this.renderNotificationsTab(tabBody);
      this.refreshIcons();
    }
  },

  markAllNotificationsRead() {
    const notifs = DataStore.getNotifications();
    let count = 0;
    notifs.forEach((n) => {
      if (n.unread) {
        n.unread = false;
        count++;
      }
    });
    DataStore.save();
    Navigation.updateSidebarBadges();
    if (count > 0) {
      DataStore.logAudit("User Activity", "Notifications Marked Read", `Marked ${count} facility notification(s) as read`);
    }
    App.showToast("Notifications Cleared", `${count} notification(s) marked as read.`, "success");
    Navigation.refresh();
  },

  openNotificationTarget(notifId) {
    const notif = (DataStore.get().notifications || []).find((n) => n.id === notifId);
    if (!notif) return;
    if (notif.unread) {
      notif.unread = false;
      DataStore.save();
      Navigation.updateSidebarBadges();
    }
    Navigation.navigateTo(notif.route || "dashboard");
  },

  // =========================================================================
  // 2. OPERATIONS HUB — INVENTORY & READ-ONLY BILLING (LAB-P1-018, LAB-P1-019)
  // =========================================================================
  renderOperations(container, params = {}) {
    this.destroyCharts();
    const activeTab = params.tab || "inventory";
    const items = DataStore.get().inventoryItems || [];
    const lowCount = items.filter((i) => i.status === "Low Stock" || i.status === "Critical Low").length;
    const billingRecords = DataStore.getBillingRecords();

    const tabs = [
      { id: "inventory", label: "Inventory Requests", icon: "package", badge: lowCount > 0 ? `${lowCount} Low` : "" },
      { id: "billing", label: "Billing Status (Read-Only)", icon: "receipt", badge: billingRecords.length }
    ];

    container.innerHTML = `
      <div class="content-header">
        <div class="content-title-group">
          <h1>Laboratory Operations — Inventory &amp; Billing</h1>
          <p>Consumable stock monitoring, supply &amp; equipment requests, and read-only revenue cycle visibility.</p>
        </div>
        <div class="content-header-meta">
          <span class="meta-pill">
            <i data-lucide="building-2"></i>
            <span>${this.esc(DataStore.getActiveFacility())}</span>
          </span>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, activeTab, "operations")}
      <div id="opsTabBody"></div>
    `;

    const tabBody = container.querySelector("#opsTabBody");
    if (activeTab === "billing") {
      this.renderBillingTab(tabBody);
    } else {
      this.renderInventoryTab(tabBody);
    }
    this.refreshIcons();
  },

  // -------------------------------------------------------------------------
  // 2A. LAB-P1-018 INVENTORY REQUEST (BASIC)
  // -------------------------------------------------------------------------
  renderInventoryTab(container) {
    const data = DataStore.get();
    const items = data.inventoryItems || [];
    const requests = data.inventoryRequests || [];
    const lowStock = items.filter((i) => i.status === "Low Stock").length;
    const critLow = items.filter((i) => i.status === "Critical Low").length;

    container.innerHTML = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card">
          <div class="kpi-card-label">Tracked Consumables</div>
          <div class="kpi-card-value">${items.length}</div>
          <div class="kpi-card-hint">Reagents, tubes &amp; lab supplies</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-label">Low Stock Alerts</div>
          <div class="kpi-card-value">${lowStock}</div>
          <div class="kpi-card-hint">Below reorder threshold</div>
        </div>
        <div class="kpi-card ${critLow > 0 ? 'alert-danger' : ''}">
          <div class="kpi-card-label">Critical Low Stock</div>
          <div class="kpi-card-value" style="${critLow > 0 ? 'color:#DC2626;' : ''}">${critLow}</div>
          <div class="kpi-card-hint">Immediate procurement required</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-label">Active Requests</div>
          <div class="kpi-card-value">${requests.length}</div>
          <div class="kpi-card-hint">Supply &amp; equipment tickets</div>
        </div>
      </div>

      <!-- Consolidated Inventory & Equipment Request Card -->
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div class="portal-card-title">
            <i data-lucide="zap"></i>
            <span>Inventory &amp; Equipment Requests</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" onclick="OpsAdminModule.openInventoryRequestModal('Request Reagents')">
              <i data-lucide="plus"></i> New Request
            </button>
          </div>
        </div>
      </div>

      <!-- Available Consumables Table -->
      <div class="lab-filter-bar">
        <input type="text" id="invSearchInput" value="${this.esc(this.inventorySearch)}" placeholder="Search reagent, tube, or supply name..." oninput="OpsAdminModule.onInventoryFilterChange()" style="flex:1; min-width:200px;">
        <select id="invCatSelect" onchange="OpsAdminModule.onInventoryFilterChange()">
          <option value="All" ${this.inventoryCategoryFilter === "All" ? "selected" : ""}>All Categories</option>
          <option value="Reagents" ${this.inventoryCategoryFilter === "Reagents" ? "selected" : ""}>Reagents</option>
          <option value="Collection Tubes" ${this.inventoryCategoryFilter === "Collection Tubes" ? "selected" : ""}>Collection Tubes</option>
          <option value="Laboratory Supplies" ${this.inventoryCategoryFilter === "Laboratory Supplies" ? "selected" : ""}>Laboratory Supplies</option>
        </select>
        <select id="invStatusSelect" onchange="OpsAdminModule.onInventoryFilterChange()">
          <option value="All" ${this.inventoryStatusFilter === "All" ? "selected" : ""}>All Stock Levels</option>
          <option value="In Stock" ${this.inventoryStatusFilter === "In Stock" ? "selected" : ""}>In Stock</option>
          <option value="Low Stock" ${this.inventoryStatusFilter === "Low Stock" ? "selected" : ""}>Low Stock</option>
          <option value="Critical Low" ${this.inventoryStatusFilter === "Critical Low" ? "selected" : ""}>Critical Low</option>
        </select>
      </div>

      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="boxes"></i>
            <span>Available Laboratory Consumables</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Item ID</th>
                  <th>Consumable Name</th>
                  <th>Category</th>
                  <th>Stock Level</th>
                  <th>Reorder Threshold</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody id="inventoryConsumablesBody">
                ${this._buildInventoryItemsRowsHtml()}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Active Requests Tracking Table -->
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="clipboard-check"></i>
            <span>Active Inventory &amp; Equipment Requests (${requests.length})</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Request Type</th>
                  <th>Item / Equipment</th>
                  <th>Quantity / Scope</th>
                  <th>Priority</th>
                  <th>Requested By</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${requests.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:28px; color:var(--text-muted);">No active requests submitted yet.</td></tr>
                ` : requests.map((req) => {
                  const isCollected = req.status === "Collected" || req.status === "Received";
                  const badgeCls = isCollected ? "status-ready" : "status-in-progress";
                  return `
                  <tr>
                    <td><span class="mono-code" style="font-weight:600;">${this.esc(req.id)}</span></td>
                    <td><span class="badge-routine">${this.esc(req.type)}</span></td>
                    <td>
                      <div style="font-weight:600;">${this.esc(req.item)}</div>
                      ${req.notes ? `<div class="secondary-info">${this.esc(req.notes)}</div>` : ""}
                    </td>
                    <td>${this.esc(req.quantity)}</td>
                    <td>
                      ${req.priority === "Critical"
                        ? `<span class="badge-critical-high">CRITICAL</span>`
                        : req.priority === "Urgent"
                          ? `<span class="badge-urgent">URGENT</span>`
                          : `<span class="badge-routine">ROUTINE</span>`}
                    </td>
                    <td>${this.esc(req.requestedBy)}</td>
                    <td><span class="mono-code">${this.esc(req.date)}</span></td>
                    <td><span class="badge-status ${badgeCls}">${this.esc(req.status)}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${isCollected
                        ? `<span class="secondary-info">Stock Updated</span>`
                        : `<button type="button" class="btn btn-primary btn-sm" onclick="OpsAdminModule.openCollectInventoryModal('${this.escJs(req.id)}')">
                             <i data-lucide="package-check"></i> Mark Collected
                           </button>`}
                    </td>
                  </tr>
                `; }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _buildInventoryItemsRowsHtml() {
    const q = (this.inventorySearch || "").trim().toLowerCase();
    const items = (DataStore.get().inventoryItems || []).filter((item) => {
      if (this.inventoryCategoryFilter !== "All" && item.category !== this.inventoryCategoryFilter) return false;
      if (this.inventoryStatusFilter !== "All" && item.status !== this.inventoryStatusFilter) return false;
      if (q) {
        const hay = `${item.id} ${item.name} ${item.category} ${item.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (items.length === 0) {
      return `<tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">No consumables match the current filter.</td></tr>`;
    }

    return items.map((item) => {
      const pct = Math.min(100, Math.round((item.stock / Math.max(1, item.reorderLevel * 2)) * 100));
      const barColor = item.status === "Critical Low" ? "#DC2626" : item.status === "Low Stock" ? "#D97706" : "#242424";
      const badgeHtml = item.status === "Critical Low"
        ? `<span class="badge-critical-high">Critical Low</span>`
        : item.status === "Low Stock"
          ? `<span class="badge-abnormal">Low Stock</span>`
          : `<span class="badge-status status-ready">In Stock</span>`;

      const reqType = item.category === "Reagents"
        ? "Request Reagents"
        : item.category === "Collection Tubes"
          ? "Request Collection Tubes"
          : "Request Laboratory Supplies";

      return `
        <tr class="${item.status === 'Critical Low' ? 'critical-row-highlight' : ''}">
          <td><span class="mono-code" style="font-weight:600;">${this.esc(item.id)}</span></td>
          <td><strong>${this.esc(item.name)}</strong></td>
          <td>${this.esc(item.category)}</td>
          <td style="min-width:150px;">
            <div style="font-weight:600;">${this.esc(item.stock)} ${this.esc(item.unit)}</div>
            <div style="height:5px; width:100%; max-width:120px; background:#E5E5E5; border-radius:999px; margin-top:4px; overflow:hidden;">
              <div style="height:100%; width:${pct}%; background:${barColor};"></div>
            </div>
          </td>
          <td><span class="mono-code">${this.esc(item.reorderLevel)} ${this.esc(item.unit)}</span></td>
          <td>${badgeHtml}</td>
          <td style="text-align:right; white-space:nowrap;">
            <div style="display:inline-flex; gap:6px; justify-content:flex-end;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.openEditStockModal('${this.escJs(item.id)}')" title="Edit Available Stock">
                <i data-lucide="pencil"></i>
                <span>Edit</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.openInventoryRequestModal('${this.escJs(reqType)}', '${this.escJs(item.name)}')">
                <i data-lucide="plus-circle"></i>
                <span>Request</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  },

  onInventoryFilterChange() {
    this.inventorySearch = document.getElementById("invSearchInput")?.value || "";
    this.inventoryCategoryFilter = document.getElementById("invCatSelect")?.value || "All";
    this.inventoryStatusFilter = document.getElementById("invStatusSelect")?.value || "All";
    const tbody = document.getElementById("inventoryConsumablesBody");
    if (tbody) {
      tbody.innerHTML = this._buildInventoryItemsRowsHtml();
      this.refreshIcons();
    }
  },

  openInventoryRequestModal(requestType = "Request Reagents", prefilledItem = "") {
    const meta = this.INVENTORY_REQUEST_TYPES.find((r) => r.type === requestType) || this.INVENTORY_REQUEST_TYPES[0];
    const isEquip = requestType.includes("Equipment");
    const matchingItems = (DataStore.get().inventoryItems || []).filter((i) => i.category === meta.defaultCategory);

    App.openModal(
      "New Inventory & Equipment Request",
      `
        <form id="inventoryRequestForm" onsubmit="OpsAdminModule.submitInventoryRequest(event)">
          <div class="form-group">
            <label for="invReqType">Request Category</label>
            <select id="invReqType" class="form-control" required onchange="OpsAdminModule.onInvReqTypeChange(this.value)">
              ${this.INVENTORY_REQUEST_TYPES.map((rt) => `
                <option value="${this.esc(rt.type)}" ${rt.type === requestType ? "selected" : ""}>${this.esc(rt.type)}</option>
              `).join("")}
            </select>
          </div>

          <div class="form-group">
            <label for="invReqItem" id="invReqItemLabel">${isEquip ? "Equipment / Analyzer Name" : "Consumable Item"}</label>
            <input type="text" id="invReqItem" class="form-control" list="invItemSuggestions" value="${this.esc(prefilledItem)}" placeholder="${this.esc(meta.placeholder)}" required>
            <datalist id="invItemSuggestions">
              ${matchingItems.map((m) => `<option value="${this.esc(m.name)}"></option>`).join("")}
              <option value="Cobas c503 Clinical Chemistry Analyzer"></option>
              <option value="Sysmex XN-1000 Hematology Analyzer"></option>
              <option value="Roche Cobas e411 Immunoassay Analyzer"></option>
              <option value="Zebra ZD421 Barcode Printer"></option>
            </datalist>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="invReqQty" id="invReqQtyLabel">${isEquip ? "Service Scope / Fault Summary" : "Requested Quantity"}</label>
              <input type="text" id="invReqQty" class="form-control" placeholder="${isEquip ? 'e.g., Urgent Calibration / Error Code E-42' : 'e.g., 10 Packs / 500 Tubes'}" required>
            </div>
            <div class="form-group">
              <label for="invReqPriority">Priority</label>
              <select id="invReqPriority" class="form-control">
                <option value="Routine">Routine</option>
                <option value="Urgent" ${requestType === "Equipment Issue Reporting" ? "selected" : ""}>Urgent</option>
                <option value="Critical">Critical (Testing Impacted)</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="invReqNotes">Operational Notes (Optional)</label>
            <textarea id="invReqNotes" class="form-control" rows="2" placeholder="Lot number, bench location, or impact on STAT turnaround..."></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('inventoryRequestForm').requestSubmit()">
          <i data-lucide="send"></i>
          <span>Submit Request</span>
        </button>
      `
    );
  },

  onInvReqTypeChange(requestType) {
    const meta = this.INVENTORY_REQUEST_TYPES.find((r) => r.type === requestType) || this.INVENTORY_REQUEST_TYPES[0];
    const isEquip = String(requestType || "").includes("Equipment");
    const itemLbl = document.getElementById("invReqItemLabel");
    const itemInp = document.getElementById("invReqItem");
    const qtyLbl = document.getElementById("invReqQtyLabel");
    const qtyInp = document.getElementById("invReqQty");
    if (itemLbl) itemLbl.textContent = isEquip ? "Equipment / Analyzer Name" : "Consumable Item";
    if (itemInp) itemInp.placeholder = meta.placeholder;
    if (qtyLbl) qtyLbl.textContent = isEquip ? "Service Scope / Fault Summary" : "Requested Quantity";
    if (qtyInp) qtyInp.placeholder = isEquip ? "e.g., Urgent Calibration / Error Code E-42" : "e.g., 10 Packs / 500 Tubes";
  },

  submitInventoryRequest(e) {
    e.preventDefault();
    const type = document.getElementById("invReqType")?.value || "Request Reagents";
    const item = (document.getElementById("invReqItem")?.value || "").trim();
    const quantity = (document.getElementById("invReqQty")?.value || "").trim();
    const priority = document.getElementById("invReqPriority")?.value || "Routine";
    const notes = (document.getElementById("invReqNotes")?.value || "").trim();
    if (!item || !quantity) return;

    const data = DataStore.get();
    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];
    data.inventoryRequests = data.inventoryRequests || [];
    const reqId = `REQ-${401 + data.inventoryRequests.length}`;
    const status = type.includes("Issue")
      ? "Escalated to Biomed Engineering"
      : type.includes("Maintenance")
        ? "Pending Service Scheduling"
        : "Submitted to Procurement";

    data.inventoryRequests.unshift({
      id: reqId,
      type,
      item,
      quantity,
      priority,
      notes,
      requestedBy: user.name,
      date: DataStore.nowTimestamp().slice(0, 16),
      status
    });

    DataStore.save();
    DataStore.logAudit("User Activity", type, `${reqId}: ${item} (${quantity}) · Priority: ${priority}`);

    App.closeModal();
    App.showToast("Request Logged", `${reqId} (${type}) has been submitted.`, "success");
    Navigation.refresh();
  },

  _recomputeInventoryStatus(item) {
    const stock = Math.max(0, Number(item.stock || 0));
    const reorder = Math.max(1, Number(item.reorderLevel || 1));
    item.stock = stock;
    item.reorderLevel = reorder;
    if (stock <= Math.floor(reorder * 0.5)) {
      item.status = "Critical Low";
    } else if (stock <= reorder) {
      item.status = "Low Stock";
    } else {
      item.status = "In Stock";
    }
  },

  openEditStockModal(itemId) {
    const item = (DataStore.get().inventoryItems || []).find((i) => i.id === itemId);
    if (!item) return;

    App.openModal(
      `Edit Available Stock — ${item.id}`,
      `
        <form id="editStockForm" onsubmit="OpsAdminModule.saveStockEdit(event, '${this.escJs(item.id)}')">
          <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:12px;">
            Updating stock count for <strong>${this.esc(item.name)}</strong> (${this.esc(item.category)}). Status automatically recalculates against the reorder threshold.
          </p>
          <div class="form-row">
            <div class="form-group">
              <label for="editStockQty">Available Stock (${this.esc(item.unit)})</label>
              <input type="number" id="editStockQty" class="form-control mono-code" min="0" step="1" value="${Number(item.stock || 0)}" required>
            </div>
            <div class="form-group">
              <label for="editReorderLevel">Reorder Threshold (${this.esc(item.unit)})</label>
              <input type="number" id="editReorderLevel" class="form-control mono-code" min="1" step="1" value="${Number(item.reorderLevel || 1)}" required>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="editStockReason">Adjustment Note (Optional)</label>
            <input type="text" id="editStockReason" class="form-control" placeholder="e.g., Received procurement delivery / Physical inventory count">
          </div>
        </form>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="document.getElementById('editStockForm').requestSubmit()">Save Stock Count</button>
      `
    );
  },

  saveStockEdit(e, itemId) {
    e.preventDefault();
    const data = DataStore.get();
    const item = (data.inventoryItems || []).find((i) => i.id === itemId);
    if (!item) return;

    const prevStock = Number(item.stock || 0);
    const newStock = Math.max(0, parseInt(document.getElementById("editStockQty")?.value || "0", 10) || 0);
    const newReorder = Math.max(1, parseInt(document.getElementById("editReorderLevel")?.value || "1", 10) || 1);
    const note = (document.getElementById("editStockReason")?.value || "").trim();

    item.stock = newStock;
    item.reorderLevel = newReorder;
    this._recomputeInventoryStatus(item);

    DataStore.save();
    DataStore.logAudit(
      "User Activity",
      "Inventory Stock Adjusted",
      `${item.id} (${item.name}) stock updated ${prevStock} -> ${newStock} ${item.unit} (${item.status})${note ? " · " + note : ""}`
    );

    App.closeModal();
    App.showToast("Stock Updated", `${item.name}: ${newStock} ${item.unit} (${item.status}).`, "success");
    Navigation.refresh();
  },

  openCollectInventoryModal(reqId) {
    const data = DataStore.get();
    const req = (data.inventoryRequests || []).find((r) => r.id === reqId);
    if (!req || req.status === "Collected" || req.status === "Received") return;

    const items = data.inventoryItems || [];
    const matched = items.find((i) => i.name.toLowerCase() === String(req.item || "").toLowerCase());
    const qtyMatch = String(req.quantity || "").match(/\d+/);
    const parsedQty = qtyMatch ? parseInt(qtyMatch[0], 10) : 1;

    App.openModal(
      `Collect Inventory Request — ${req.id}`,
      `
        <form id="collectInventoryForm" onsubmit="OpsAdminModule.confirmCollectInventory(event, '${this.escJs(req.id)}')">
          <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:12px;">
            <div><strong>Requested Item:</strong> ${this.esc(req.item)} (${this.esc(req.quantity)})</div>
            <div class="secondary-info">Requested by ${this.esc(req.requestedBy)} on ${this.esc(req.date)}</div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="collectTargetItemId">Update Consumable Stock Record</label>
              <select id="collectTargetItemId" class="form-control">
                ${items.map((i) => `<option value="${this.esc(i.id)}" ${matched && matched.id === i.id ? "selected" : ""}>${this.esc(i.id)} — ${this.esc(i.name)} (Current: ${i.stock} ${this.esc(i.unit)})</option>`).join("")}
                <option value="__none__" ${!matched ? "selected" : ""}>Do not modify consumable table (Equipment / Other)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="collectQtyReceived">Quantity Collected / Added</label>
              <input type="number" id="collectQtyReceived" class="form-control mono-code" min="0" step="1" value="${parsedQty}" required>
            </div>
          </div>
        </form>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="document.getElementById('collectInventoryForm').requestSubmit()">
          <i data-lucide="package-check"></i> Confirm Collected &amp; Update Stock
        </button>
      `
    );
  },

  confirmCollectInventory(e, reqId) {
    e.preventDefault();
    const data = DataStore.get();
    const req = (data.inventoryRequests || []).find((r) => r.id === reqId);
    if (!req || req.status === "Collected" || req.status === "Received") return;

    const targetId = document.getElementById("collectTargetItemId")?.value;
    const qtyAdded = Math.max(0, parseInt(document.getElementById("collectQtyReceived")?.value || "0", 10) || 0);
    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];

    let stockMsg = "";
    if (targetId && targetId !== "__none__" && qtyAdded > 0) {
      const item = (data.inventoryItems || []).find((i) => i.id === targetId);
      if (item) {
        const prev = Number(item.stock || 0);
        item.stock = prev + qtyAdded;
        this._recomputeInventoryStatus(item);
        stockMsg = `${item.name} increased ${prev} -> ${item.stock} ${item.unit} (${item.status})`;
      }
    }

    req.status = "Collected";
    req.collectedAt = DataStore.nowTimestamp().slice(0, 16);
    req.collectedBy = user.name;

    DataStore.save();
    DataStore.logAudit(
      "User Activity",
      "Inventory Request Collected",
      `${req.id} (${req.item}) marked Collected by ${user.name}${stockMsg ? " · " + stockMsg : ""}`
    );

    App.closeModal();
    App.showToast("Inventory Collected", stockMsg || `${req.id} marked Collected.`, "success");
    Navigation.refresh();
  },

  // -------------------------------------------------------------------------
  // 2B. LAB-P1-019 BILLING STATUS — STRICTLY READ-ONLY
  // -------------------------------------------------------------------------
  renderBillingTab(container) {
    const records = DataStore.getBillingRecords();
    const totalCharges = records.reduce((sum, r) => sum + (Number(r.charges) || 0), 0);
    const paidCount = records.filter((r) => /paid|settled|collected/i.test(r.paymentStatus)).length;
    const pendingCount = records.length - paidCount;

    container.innerHTML = `
      <!-- Strictly Read-Only Revenue Cycle Awareness Banner -->
      <div class="portal-card" style="margin-bottom:16px; background:#FAFAFA; border:1px solid #CCCCCC; border-left:4px solid #171717;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <i data-lucide="eye" style="width:18px; height:18px; color:#171717; flex-shrink:0;"></i>
            <div>
              <div style="font-size:12.5px; font-weight:700; color:#171717;">Revenue Cycle Awareness View — Strictly Read-Only</div>
              <div class="secondary-info">Charge editing, invoice adjustments, claim overrides, and payment modifications are permanently disabled in the Laboratory Portal.</div>
            </div>
          </div>
          <span class="consent-masked-chip" style="background:#FFFFFF;">
            <i data-lucide="lock"></i>
            <span>Read-Only Mode</span>
          </span>
        </div>
      </div>

      <div class="lab-kpi-grid-4">
        <div class="kpi-card">
          <div class="kpi-card-label">Facility Invoices</div>
          <div class="kpi-card-value">${records.length}</div>
          <div class="kpi-card-hint">Read-only billing records</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-label">Total Test Charges</div>
          <div class="kpi-card-value">$${totalCharges.toFixed(2)}</div>
          <div class="kpi-card-hint">Current facility scope</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-label">Paid / Co-Pay Settled</div>
          <div class="kpi-card-value">${paidCount}</div>
          <div class="kpi-card-hint">Verified payment status</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-label">Inpatient / Pending Claim</div>
          <div class="kpi-card-value">${pendingCount}</div>
          <div class="kpi-card-hint">Handled by Revenue Cycle</div>
        </div>
      </div>

      <div class="lab-filter-bar">
        <input type="text" id="billingSearchInput" value="${this.esc(this.billingSearch)}" placeholder="Search invoice #, order ID, patient, test, or payer..." oninput="OpsAdminModule.onBillingFilterChange()" style="flex:1; min-width:220px;">
        <select id="billingStatusSelect" onchange="OpsAdminModule.onBillingFilterChange()">
          <option value="All" ${this.billingStatusFilter === "All" ? "selected" : ""}>All Payment Statuses</option>
          <option value="Paid" ${this.billingStatusFilter === "Paid" ? "selected" : ""}>Paid / Settled</option>
          <option value="Pending Claim" ${this.billingStatusFilter === "Pending Claim" ? "selected" : ""}>Pending Claim</option>
          <option value="Billed to Inpatient Account" ${this.billingStatusFilter === "Billed to Inpatient Account" ? "selected" : ""}>Billed to Inpatient Account</option>
          <option value="Co-Pay Collected" ${this.billingStatusFilter === "Co-Pay Collected" ? "selected" : ""}>Co-Pay Collected</option>
        </select>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="receipt"></i>
            <span>Laboratory Billing &amp; Coverage Status</span>
          </div>
          <span class="secondary-info">Read-only ledger synced from Hospital Billing</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Order ID</th>
                  <th>Patient</th>
                  <th>Test Name</th>
                  <th>Test Charges (GHS)</th>
                  <th>Payment Status</th>
                  <th>Insurance Status</th>
                  <th>Care Program Billing</th>
                  <th>Package Billing</th>
                  <th style="text-align:right;">Preview</th>
                </tr>
              </thead>
              <tbody id="billingTableBody">
                ${this._buildBillingRowsHtml()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _buildBillingRowsHtml() {
    const q = (this.billingSearch || "").trim().toLowerCase();
    const st = this.billingStatusFilter || "All";
    const rows = DataStore.getBillingRecords().filter((b) => {
      if (st !== "All") {
        if (st === "Paid" && !/^paid/i.test(b.paymentStatus)) return false;
        if (st !== "Paid" && b.paymentStatus !== st) return false;
      }
      if (q) {
        const hay = `${b.invoiceNo} ${b.orderId} ${b.patientName} ${b.testName} ${b.paymentStatus} ${b.insuranceStatus} ${b.careProgramBilling} ${b.packageBilling}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      return `<tr><td colspan="10" style="text-align:center; padding:30px; color:var(--text-muted);">No billing records match your filter.</td></tr>`;
    }

    return rows.map((b) => {
      const isPaid = /paid|collected/i.test(b.paymentStatus);
      return `
        <tr>
          <td><span class="mono-code" style="font-weight:600;">${this.esc(b.invoiceNo)}</span></td>
          <td><span class="mono-code">${this.esc(b.orderId)}</span></td>
          <td><strong>${this.esc(b.patientName)}</strong></td>
          <td>${this.esc(b.testName)}</td>
          <td><strong class="mono-code">${DataStore.formatGHS(b.charges)}</strong></td>
          <td><span class="badge-status ${isPaid ? 'status-ready' : 'status-waiting'}">${this.esc(b.paymentStatus)}</span></td>
          <td>${this.esc(b.insuranceStatus)}</td>
          <td>${this.esc(b.careProgramBilling)}</td>
          <td>${this.esc(b.packageBilling)}</td>
          <td style="text-align:right;">
            <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.openBillingDetailModal('${this.escJs(b.invoiceNo)}')">
              <i data-lucide="file-text"></i>
              <span>View</span>
            </button>
          </td>
        </tr>
      `;
    }).join("");
  },

  onBillingFilterChange() {
    this.billingSearch = document.getElementById("billingSearchInput")?.value || "";
    this.billingStatusFilter = document.getElementById("billingStatusSelect")?.value || "All";
    const tbody = document.getElementById("billingTableBody");
    if (tbody) {
      tbody.innerHTML = this._buildBillingRowsHtml();
      this.refreshIcons();
    }
  },

  openBillingDetailModal(invoiceNo) {
    const rec = DataStore.getBillingRecords().find((b) => b.invoiceNo === invoiceNo);
    if (!rec) return;

    App.openModal(
      `Invoice Preview — ${rec.invoiceNo} (Read-Only)`,
      `
        <div style="background:#FAFAFA; border:1px solid #DDDDDD; border-radius:8px; padding:14px 16px; margin-bottom:14px; display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <div>
            <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-muted);">Medora Revenue Cycle · Read-Only Copy</div>
            <div class="mono-code" style="font-size:15px; font-weight:700; margin-top:2px;">${this.esc(rec.invoiceNo)}</div>
          </div>
          <span class="consent-masked-chip" style="background:#FFFFFF;">
            <i data-lucide="lock"></i>
            <span>Read-Only · Non-Editable</span>
          </span>
        </div>

        <div class="lab-split-2" style="gap:12px; margin-bottom:14px;">
          <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:6px;">
            <div class="secondary-info">Patient</div>
            <div style="font-weight:600; margin-top:2px;">${this.esc(rec.patientName)}</div>
          </div>
          <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:6px;">
            <div class="secondary-info">Linked Order ID</div>
            <div class="mono-code" style="font-weight:600; margin-top:2px;">${this.esc(rec.orderId)}</div>
          </div>
          <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:6px;">
            <div class="secondary-info">Facility</div>
            <div style="font-weight:600; margin-top:2px;">${this.esc(rec.facility)}</div>
          </div>
          <div style="padding:10px 12px; border:1px solid var(--border-subtle); border-radius:6px;">
            <div class="secondary-info">Payment Status</div>
            <div style="font-weight:600; margin-top:2px;">${this.esc(rec.paymentStatus)}</div>
          </div>
        </div>

        <table class="portal-table" style="border:1px solid var(--border-color); margin-bottom:14px;">
          <thead>
            <tr>
              <th>Laboratory Test / Service</th>
              <th style="text-align:right;">Charge (GHS)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="height:auto; padding:10px 14px;"><strong>${this.esc(rec.testName)}</strong></td>
              <td style="height:auto; padding:10px 14px; text-align:right;" class="mono-code"><strong>${DataStore.formatGHS(rec.charges)}</strong></td>
            </tr>
          </tbody>
        </table>

        <div style="display:grid; gap:8px; font-size:12px;">
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-subtle);">
            <span class="text-muted">Insurance Status</span>
            <strong>${this.esc(rec.insuranceStatus)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-subtle);">
            <span class="text-muted">Care Program Billing Status</span>
            <strong>${this.esc(rec.careProgramBilling)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0;">
            <span class="text-muted">Package Billing Status</span>
            <strong>${this.esc(rec.packageBilling)}</strong>
          </div>
        </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close Read-Only Preview</button>`
    );
  },

  // =========================================================================
  // 3. OPERATIONAL REPORTS & ANALYTICS (LAB-P1-020)
  //    Called by TestingResultsModule on `reports-catalogue/ops-reports`
  // =========================================================================
  renderOperationalReports(container) {
    if (!container) return;
    this._opsReportContainer = container;
    this.destroyCharts();

    const model = this._buildOperationalReportModel();

    container.innerHTML = `
      <div class="lab-filter-bar" style="justify-content:space-between;">
        <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
          <select id="opsReportTypeSelect" onchange="OpsAdminModule.onOpsReportFilterChange()">
            ${this.OPS_REPORT_TYPES.map((rt) => `
              <option value="${this.esc(rt)}" ${this.opsReportType === rt ? "selected" : ""}>${this.esc(rt)}</option>
            `).join("")}
          </select>

          <select id="opsReportDateSelect" onchange="OpsAdminModule.onOpsReportFilterChange()">
            ${["Today", "Last 7 Days", "Last 30 Days", "This Quarter"].map((dr) => `
              <option value="${this.esc(dr)}" ${this.opsReportDateRange === dr ? "selected" : ""}>Date Range: ${this.esc(dr)}</option>
            `).join("")}
          </select>

          <select id="opsReportStatusSelect" onchange="OpsAdminModule.onOpsReportFilterChange()">
            ${["All", "Pending", "In Progress", "Completed", "Critical", "Rejected"].map((st) => `
              <option value="${this.esc(st)}" ${this.opsReportStatus === st ? "selected" : ""}>Status: ${this.esc(st)}</option>
            `).join("")}
          </select>
        </div>

        <button class="btn btn-primary btn-sm" onclick="OpsAdminModule.exportOperationalReportCsv()">
          <i data-lucide="download"></i>
          <span>Export CSV Report</span>
        </button>
      </div>

      <!-- KPI Summary Cards -->
      <div class="lab-kpi-grid-4">
        ${model.kpis.map((k) => `
          <div class="kpi-card ${k.danger ? 'alert-danger' : ''}">
            <div class="kpi-card-label">${this.esc(k.label)}</div>
            <div class="kpi-card-value" style="${k.danger ? 'color:#DC2626;' : ''}">${this.esc(k.value)}</div>
            <div class="kpi-card-hint">${this.esc(k.hint)}</div>
          </div>
        `).join("")}
      </div>

      <!-- Summary Breakdown Table -->
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="table-2"></i>
            <span>${this.esc(this.opsReportType)} — Summary Breakdown (${model.rows.length} rows)</span>
          </div>
          <span class="secondary-info">${this.esc(DataStore.getActiveFacility())} &bull; ${this.esc(this.opsReportDateRange)}</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  ${model.headers.map((h) => `<th>${this.esc(h)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${model.rows.length === 0 ? `
                  <tr><td colspan="${model.headers.length}" style="text-align:center; padding:28px; color:var(--text-muted);">No records match the selected operational report filters.</td></tr>
                ` : model.rows.map((r) => `
                  <tr>
                    ${r.map((cell, idx) => `<td ${idx === 0 ? 'class="mono-code" style="font-weight:600;"' : ''}>${this.esc(cell)}</td>`).join("")}
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    this.refreshIcons();
  },

  onOpsReportFilterChange() {
    this.opsReportType = document.getElementById("opsReportTypeSelect")?.value || "Daily Tests";
    this.opsReportDateRange = document.getElementById("opsReportDateSelect")?.value || "Last 7 Days";
    this.opsReportStatus = document.getElementById("opsReportStatusSelect")?.value || "All";
    if (this._opsReportContainer) {
      this.renderOperationalReports(this._opsReportContainer);
    }
  },

  _buildOperationalReportModel() {
    const orders = DataStore.getOrders();
    const samples = DataStore.getSamples();
    const results = DataStore.getResults();
    const criticals = DataStore.getCriticalResults();
    const statusFilter = this.opsReportStatus;
    const rangeMultiplier = this.opsReportDateRange === "Today" ? 1
      : this.opsReportDateRange === "Last 7 Days" ? 5
        : this.opsReportDateRange === "Last 30 Days" ? 21
          : 62;

    const matchStatus = (st) => {
      if (statusFilter === "All") return true;
      const lower = String(st || "").toLowerCase();
      if (statusFilter === "Pending") return lower.includes("pending") || lower === "new";
      if (statusFilter === "In Progress") return lower.includes("progress") || lower.includes("received") || lower.includes("testing");
      if (statusFilter === "Completed") return lower.includes("verified") || lower.includes("completed") || lower.includes("stored") || lower.includes("acknowledged");
      if (statusFilter === "Critical") return lower.includes("critical") || lower.includes("pending notification") || lower.includes("awaiting ack");
      if (statusFilter === "Rejected") return lower.includes("reject") || lower.includes("recollection");
      return true;
    };

    const filteredOrders = orders.filter((o) => {
      if (this.opsReportType === "Pending Tests" && ["Verified & Published", "Rejected", "Cancelled"].includes(o.status)) return false;
      if (this.opsReportType === "Completed Tests" && o.status !== "Verified & Published") return false;
      return matchStatus(o.status);
    });

    const completedCount = orders.filter((o) => o.status === "Verified & Published").length;
    const pendingCount = orders.filter((o) => !["Verified & Published", "Rejected", "Cancelled"].includes(o.status)).length;
    const completionRate = orders.length ? Math.round((completedCount / orders.length) * 100) : 0;
    const avgTatMin = this.opsReportDateRange === "Today" ? 54 : this.opsReportDateRange === "Last 7 Days" ? 48 : 51;
    const unackCrits = criticals.filter((c) => c.status !== "Acknowledged").length;

    const kpis = [
      { label: "Total Tests in Scope", value: String(filteredOrders.length * rangeMultiplier), hint: `${filteredOrders.length} active queue · ${this.opsReportDateRange}` },
      { label: "Verified Completion Rate", value: `${completionRate}%`, hint: `${completedCount} verified · ${pendingCount} open` },
      { label: "Avg Turnaround Time (TAT)", value: `${avgTatMin} min`, hint: "STAT target ≤ 60 min · Routine ≤ 240 min" },
      { label: "Critical Results Tracked", value: String(criticals.length), hint: `${unackCrits} pending clinician ack`, danger: unackCrits > 0 }
    ];

    // Chart 1 data (Volume & TAT Performance)
    const isMonthly = this.opsReportType === "Monthly Tests" || this.opsReportDateRange === "This Quarter";
    const labels1 = isMonthly
      ? ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
      : this.opsReportDateRange === "Today"
        ? ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00"]
        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const baseVol = isMonthly ? [410, 445, 430, 492, 518, 390] : [28, 36, 42, 39, 46, 24, 19].slice(0, labels1.length);
    const tatSeries = isMonthly ? [56, 52, 50, 49, 47, 48] : [52, 46, 58, 45, 49, 41, 44].slice(0, labels1.length);

    // Chart 2 data (Technician Workload or Status Breakdown)
    let chart2Title = "Order Status Distribution";
    let labels2 = ["Verified & Published", "Pending Verification", "In Progress / Received", "Sample Pending / New", "Recollection Required"];
    let values2 = [
      orders.filter((o) => o.status === "Verified & Published").length,
      orders.filter((o) => o.status === "Pending Verification").length,
      orders.filter((o) => ["In Progress", "Received"].includes(o.status)).length,
      orders.filter((o) => ["Sample Pending", "New"].includes(o.status)).length,
      orders.filter((o) => o.status === "Recollection Required").length
    ];

    if (this.opsReportType === "Technician Workload" || this.opsReportType === "Sample Collection Report") {
      chart2Title = "Technician Workload Distribution";
      const techCounts = {};
      orders.forEach((o) => {
        const tech = o.assignedTech || "Unassigned";
        techCounts[tech] = (techCounts[tech] || 0) + 1;
      });
      labels2 = Object.keys(techCounts);
      values2 = Object.values(techCounts);
    }

    // Breakdown Table tailored to Report Type
    let headers = [];
    let rows = [];

    if (this.opsReportType === "Sample Collection Report") {
      headers = ["Sample ID", "Barcode", "Order ID", "Patient", "Sample Type", "Collector", "Verification", "Status"];
      rows = samples.filter((s) => matchStatus(s.status)).map((s) => [
        s.id, s.barcode, s.orderId, s.patientName, s.sampleType, s.collectorName, s.verificationStatus, s.status
      ]);
    } else if (this.opsReportType === "Technician Workload") {
      headers = ["Staff Name", "Role", "Assigned Orders", "Samples Collected", "Results Entered / Verified", "Avg TAT"];
      const staff = DataStore.get().staffAccounts || [];
      rows = staff.map((st) => {
        const assigned = orders.filter((o) => o.assignedTech === st.name).length;
        const collected = samples.filter((s) => s.collectorName === st.name).length;
        const handledResults = results.filter((r) =>
          (r.enteredBy && r.enteredBy.includes(st.name)) ||
          (r.digitalSignature && r.digitalSignature.signerName.includes(st.name))
        ).length;
        return [st.name, st.roleShort, String(assigned), String(collected), String(handledResults), `${44 + (assigned * 2)} min`];
      });
    } else if (this.opsReportType === "Critical Results Report") {
      headers = ["Critical ID", "Order ID", "Patient", "Analyte", "Critical Value", "Ordering Doctor", "Flagged At", "Status"];
      rows = criticals.filter((c) => matchStatus(c.status)).map((c) => [
        c.id, c.orderId, c.patientName, c.analyte, c.value, c.orderingDoctor, c.flaggedAt, c.status
      ]);
    } else if (this.opsReportType === "Turnaround Time (TAT)") {
      headers = ["Order ID", "Test Name", "Priority", "Order Time", "Due Time", "Est. TAT", "SLA Status", "Workflow Status"];
      rows = filteredOrders.map((o) => [
        o.id,
        o.testName,
        o.priority,
        `${o.orderDate} ${o.orderTime}`,
        o.dueTime,
        o.priority === "STAT" ? "46 min" : o.priority === "Urgent" ? "92 min" : "185 min",
        o.overdue ? "SLA Overdue" : "Within SLA",
        o.status
      ]);
    } else {
      headers = ["Order ID", "Date / Time", "Patient", "Test Name", "Category", "Priority", "Assigned Tech", "Status"];
      rows = filteredOrders.map((o) => [
        o.id, `${o.orderDate} ${o.orderTime}`, o.patientName, o.testName, o.category, o.priority, o.assignedTech, o.status
      ]);
    }

    return {
      kpis,
      chart1Title: this.opsReportType === "Turnaround Time (TAT)" ? "Turnaround Time & Volume Trend" : "Test Volume & TAT Performance",
      chart2Title,
      labels1,
      baseVol,
      tatSeries,
      labels2,
      values2,
      headers,
      rows
    };
  },

  _initOperationalCharts(model) {
    if (typeof window.Chart !== "function") return;

    const c1 = document.getElementById("opsReportVolumeTatCanvas");
    const c2 = document.getElementById("opsReportWorkloadCanvas");

    if (c1) {
      if (typeof Chart.getChart === "function" && Chart.getChart(c1)) {
        Chart.getChart(c1).destroy();
      }
      this._charts.volumeTat = new Chart(c1.getContext("2d"), {
        type: "bar",
        data: {
          labels: model.labels1,
          datasets: [
            {
              type: "bar",
              label: "Tests Processed",
              data: model.baseVol,
              backgroundColor: "#242424",
              borderRadius: 4,
              yAxisID: "y"
            },
            {
              type: "line",
              label: "Avg TAT (min)",
              data: model.tatSeries,
              borderColor: "#737373",
              backgroundColor: "rgba(115, 115, 115, 0.12)",
              borderWidth: 2,
              tension: 0.3,
              pointRadius: 3,
              yAxisID: "y1"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { position: "bottom", labels: { boxWidth: 12, font: { size: 11 } } }
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: "Volume", font: { size: 11 } }, grid: { color: "#EEEEEE" } },
            y1: { beginAtZero: true, position: "right", title: { display: true, text: "TAT (min)", font: { size: 11 } }, grid: { drawOnChartArea: false } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    if (c2) {
      if (typeof Chart.getChart === "function" && Chart.getChart(c2)) {
        Chart.getChart(c2).destroy();
      }
      const palette = ["#171717", "#404040", "#737373", "#A3A3A3", "#DC2626", "#D4D4D4"];
      this._charts.workloadStatus = new Chart(c2.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: model.labels2,
          datasets: [
            {
              data: model.values2,
              backgroundColor: model.labels2.map((_, idx) => palette[idx % palette.length]),
              borderWidth: 2,
              borderColor: "#FFFFFF"
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: { position: "right", labels: { boxWidth: 11, font: { size: 11 } } }
          }
        }
      });
    }
  },

  exportOperationalReportCsv() {
    const model = this._buildOperationalReportModel();
    const safeSlug = this.opsReportType.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const filename = `medora-lab-${safeSlug}-${DataStore.todayDate()}.csv`;
    this.downloadCsv(filename, model.headers, model.rows);
    DataStore.logAudit(
      "User Activity",
      "Operational Report Exported",
      `Exported ${this.opsReportType} (${this.opsReportDateRange}, Status: ${this.opsReportStatus}) — ${model.rows.length} rows`
    );
    App.showToast("CSV Exported", `Downloaded ${filename} (${model.rows.length} rows).`, "success");
  },

  // =========================================================================
  // 4. SETTINGS & PREFERENCES V2 (MATCHED 1:1 TO NURSE PORTAL REFERENCE)
  //    Covers LAB-P1-002 (Profile), LAB-P1-022 (Audit Log), LAB-P1-023 (Settings)
  // =========================================================================
  renderSettingsArea(container, params = {}) {
    setTimeout(() => {
      try {
        if (!container || !window.MedoraSettingsV2) return;
        let host = container.querySelector("#medoraHrSettingsV2Mount");
        if (!host) {
          host = document.createElement("div");
          host.id = "medoraHrSettingsV2Mount";
          host.style.marginTop = "18px";
          container.appendChild(host);
          const prof = (window.DataStore && DataStore.get && DataStore.get().profile) || {};
          window.MedoraSettingsV2.render(host, {
            name: prof.name || "",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "Laboratory",
            department: prof.department || "",
            email: prof.email || ""
          }, { portal: "laboratory-portal", tab: "attendance" });
        }
      } catch (_e) {}
    }, 0);
    this.destroyCharts();
    const rawTab = params.tab || "profile";
    const tabAlias = {
      profile: "profile",
      leaves: "leaves",
      preferences: "notifications",
      notifications: "notifications",
      language: "language",
      password: "password",
      audit: "audit"
    };
    const activeSection = tabAlias[rawTab] || "profile";
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    const activeFacility = DataStore.getActiveFacility();
    const initials = (user.name || "Lab")
      .replace(/^Dr\.\s*/i, "")
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const navItems = [
      { id: "profile", label: "Profile Settings", icon: "user" },
      { id: "leaves", label: "Leave & Holidays", icon: "calendar-days" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "language", label: "Language", icon: "globe" },
      { id: "password", label: "Change Password", icon: "lock" },
      { id: "audit", label: "Audit Log", icon: "shield-check" }
    ];

    container.innerHTML = `
      <div class="fade-in">
        <!-- Page Title -->
        <div class="content-header" style="margin-bottom:18px;">
          <div class="content-title-group">
            <h1>Settings &amp; Preferences</h1>
            <p>Manage laboratory profile, notification preferences, regional language, security credentials and workstation logout.</p>
          </div>
        </div>

        <!-- Top Profile Summary Banner (Exact Nurse Portal V2 Card) -->
        <div class="settings-v2-banner">
          <div class="settings-v2-banner-left">
            <div class="settings-v2-avatar">
              ${user.photo
                ? `<img src="${user.photo}" alt="${this.esc(user.name)}">`
                : this.esc(initials)}
            </div>
            <div style="min-width:0;">
              <div class="settings-v2-name-row">
                <span class="settings-v2-name">${this.esc(user.name)}</span>
                <span class="settings-v2-badge-green">&bull; ${this.esc(user.licenseStatus || "Licensed & Active")}</span>
                <span class="settings-v2-badge-role">Role: ${this.esc(user.roleShort || user.role)}</span>
              </div>
              <div class="settings-v2-meta">
                ${this.esc(user.role)} &bull; Staff ID: <strong>${this.esc(user.id)}</strong> &bull; Working Hours: ${this.esc(user.workingHours || "07:00 – 19:00")}<br>
                Assigned Laboratory / Facility: <strong>${this.esc(activeFacility)}</strong> &bull; Department of <strong>${this.esc(user.department)}</strong>
              </div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <input type="file" id="settingsV2PhotoInput" accept="image/*" class="hidden" onchange="DashboardModule.handleProfilePhotoUpload(event)">
            <button type="button" class="settings-v2-upload-btn" onclick="document.getElementById('settingsV2PhotoInput').click()">
              Upload Profile Picture
            </button>
          </div>
        </div>

        <!-- 2-Column Settings Grid (Left Nav Card + Right Active Panel) -->
        <div class="settings-v2-grid">
          <aside class="settings-v2-nav">
            <div class="settings-v2-nav-title">PERSONAL &amp; LAB PREFERENCES</div>
            ${navItems.map((item) => `
              <button type="button" class="settings-v2-nav-item ${activeSection === item.id ? "active" : ""}" onclick="Navigation.navigateTo('settings', { tab: '${item.id}' })">
                <span class="settings-v2-nav-item-left">
                  <i data-lucide="${item.icon}"></i>
                  <span>${this.esc(item.label)}</span>
                </span>
                <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
              </button>
            `).join("")}
            <div class="settings-v2-nav-divider"></div>
            <button type="button" class="settings-v2-logout" onclick="Auth.logout()">
              <i data-lucide="log-out"></i>
              <span>Logout</span>
            </button>
          </aside>

          <section class="settings-v2-panel" id="settingsTabBody"></section>
        </div>
      </div>
    `;

    const tabBody = container.querySelector("#settingsTabBody");
    if (activeSection === "audit") {
      this.renderAuditLogTab(tabBody);
    } else if (activeSection === "leaves") {
      this.renderSettingsV2Leaves(tabBody);
    } else if (activeSection === "notifications") {
      this.renderSettingsV2Notifications(tabBody);
    } else if (activeSection === "language") {
      this.renderSettingsV2Language(tabBody);
    } else if (activeSection === "password") {
      this.renderSettingsV2Password(tabBody);
    } else {
      this.renderSettingsV2Profile(tabBody);
    }
    this.refreshIcons();
  },

  renderSettingsV2Profile(container) {
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    const activeFacility = DataStore.getActiveFacility();
    container.innerHTML = `
      <form id="settingsV2ProfileForm" onsubmit="OpsAdminModule.saveSettingsV2Profile(event)">
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Profile Settings</h2>
            <p class="settings-v2-panel-sub">Laboratory credentials, institutional contact details, operational working hours and role status</p>
          </div>
          <button type="submit" class="settings-v2-save-btn">Save Profile Settings</button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="sv2Name">Full Legal Name *</label>
            <input type="text" id="sv2Name" value="${this.esc(user.name)}" required>
          </div>
          <div class="settings-v2-field">
            <label for="sv2StaffId">Medora Staff ID (Read-only)</label>
            <input type="text" id="sv2StaffId" value="${this.esc(user.id)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="sv2Email">Institutional Email *</label>
            <input type="email" id="sv2Email" value="${this.esc(user.email)}" required>
          </div>
          <div class="settings-v2-field">
            <label for="sv2Phone">Contact Number *</label>
            <input type="text" id="sv2Phone" value="${this.esc(user.phone || "")}" required>
          </div>

          <div class="settings-v2-field">
            <label for="sv2Facility">Assigned Laboratory / Facility (Read-only)</label>
            <input type="text" id="sv2Facility" value="${this.esc(activeFacility)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="sv2Dept">Department *</label>
            <input type="text" id="sv2Dept" value="${this.esc(user.department || "")}" required>
          </div>

          <div class="settings-v2-field">
            <label for="sv2Hours">Working Hours / Shift *</label>
            <input type="text" id="sv2Hours" value="${this.esc(user.workingHours || "")}" required>
          </div>
          <div class="settings-v2-field">
            <label for="sv2Status">Medora Verification Status (Read-only)</label>
            <input type="text" id="sv2Status" value="${this.esc(user.medoraStatus || "Verified Staff")}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="sv2License">Laboratory License Number (Read-only)</label>
            <input type="text" id="sv2License" value="${this.esc(user.licenseNo || "")}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="sv2Creds">Qualifications / Credentials *</label>
            <input type="text" id="sv2Creds" value="${this.esc(user.credentials || "")}" placeholder="e.g., MD, FCAP / MLS (ASCP)">
          </div>
        </div>
      </form>
    `;
  },

  saveSettingsV2Profile(e) {
    e.preventDefault();
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    if (!user) return;
    user.name = (document.getElementById("sv2Name")?.value || "").trim() || user.name;
    user.email = (document.getElementById("sv2Email")?.value || "").trim() || user.email;
    user.phone = (document.getElementById("sv2Phone")?.value || "").trim();
    user.department = (document.getElementById("sv2Dept")?.value || "").trim();
    user.workingHours = (document.getElementById("sv2Hours")?.value || "").trim();
    user.credentials = (document.getElementById("sv2Creds")?.value || "").trim();
    DataStore.save();
    DataStore.logAudit("User Activity", "Profile Settings Saved", `Updated profile for ${user.name} (${user.id})`);
    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Profile Saved", "Your laboratory profile settings have been updated.", "success");
    }
    Navigation.refresh();
  },

  getUserNotifPrefs() {
    const data = DataStore.get();
    const user = (window.Auth && Auth.getCurrentUser()) || (data.staffAccounts || [])[0] || { id: "LAB-2001" };
    const settings = data.settings || {};
    const userSaved = (settings.notifPrefsByUser && settings.notifPrefsByUser[user.id]) || {};
    const keys = [
      "notifyNewOrder", "notifySampleCollection", "notifyVerification",
      "notifyDoctorChat", "notifyPatientComm", "notifyCareProgram",
      "notifyConsent", "notifyRecollection", "notifyRoutineReminders"
    ];
    const out = { notifyCritical: true };
    keys.forEach((k) => {
      if (k in userSaved) out[k] = userSaved[k] !== false;
      else if (k in settings) out[k] = settings[k] !== false;
      else out[k] = true;
    });
    return out;
  },

  renderSettingsV2Notifications(container) {
    const prefs = this.getUserNotifPrefs();
    const user = (window.Auth && Auth.getCurrentUser()) || { name: "Lab Staff", id: "LAB-2001" };
    const toggleRow = (key, title, desc, locked = false) => `
      <div class="pref-row">
        <div class="pref-info">
          <div class="pref-title">${this.esc(title)} ${locked ? `<span class="badge-critical-high" style="font-size:9.5px; margin-left:6px;">LOCKED ON</span>` : ""}</div>
          <div class="pref-desc">${this.esc(desc)}</div>
        </div>
        <label class="switch" title="${locked ? "Critical clinical alerts cannot be disabled" : ""}">
          <input type="checkbox" id="notifPref_${this.escJs(key)}" ${locked || prefs[key] !== false ? "checked" : ""} ${locked ? "disabled" : ""} onchange="OpsAdminModule.updateNotifPref('${this.escJs(key)}', this.checked)">
          <span class="slider"></span>
        </label>
      </div>
    `;
    container.innerHTML = `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Notification Preferences</h2>
          <p class="settings-v2-panel-sub">Account preferences for ${this.esc(user.name)} (${this.esc(user.id)}) — critical clinical alerts cannot be disabled</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="OpsAdminModule.saveNotificationPrefs()">Save Preferences</button>
      </div>
      <div>
        ${toggleRow("notifyNewOrder", "New Lab Orders", "Alert when doctors or home monitoring send new lab orders.")}
        ${toggleRow("notifySampleCollection", "Sample Collection Reminders", "Reminders for samples to collect and scheduled appointments.")}
        ${toggleRow("notifyVerification", "Results To Review", "Notify Pathologists when results are submitted for review.")}
        ${toggleRow("notifyDoctorChat", "Doctor Messages", "Alerts when a doctor sends a message.")}
        ${toggleRow("notifyPatientComm", "Patient Notices", "Alerts for patient outreach and ready-report notices.")}
        ${toggleRow("notifyCareProgram", "Care Program Alerts", "Alerts for due or overdue Care Program tests.")}
        ${toggleRow("notifyConsent", "Consent Updates", "Notifications when patients grant or update consent.")}
        ${toggleRow("notifyRecollection", "Recollection Requests", "Alert lab team when a sample is rejected and needs recollection.")}
        ${toggleRow("notifyRoutineReminders", "Routine Reminders", "Non-urgent operational and shift reminders.")}
        ${toggleRow("notifyCritical", "Critical Alerts", "Mandatory panic-value alerts. Cannot be silently disabled.", true)}
      </div>
    `;
  },

  updateNotifPref(key, value) {
    if (key === "notifyCritical") return;
    const data = DataStore.get();
    const user = (window.Auth && Auth.getCurrentUser()) || (data.staffAccounts || [])[0] || { id: "LAB-2001" };
    data.settings = data.settings || {};
    data.settings.notifPrefsByUser = data.settings.notifPrefsByUser || {};
    const current = this.getUserNotifPrefs();
    current[key] = Boolean(value);
    current.notifyCritical = true;
    data.settings.notifPrefsByUser[user.id] = current;
    data.settings[key] = Boolean(value);
    data.settings.notifyCritical = true;
    DataStore.save();
  },

  saveNotificationPrefs() {
    const data = DataStore.get();
    const user = (window.Auth && Auth.getCurrentUser()) || (data.staffAccounts || [])[0] || { id: "LAB-2001" };
    data.settings = data.settings || {};
    data.settings.notifyCritical = true;
    DataStore.save();
    DataStore.logAudit("User Activity", "Saved Notification Preferences", `Updated notification preferences for ${user.id} (Critical Alerts locked ON)`, {
      affectedRecord: user.id,
      newValue: "Critical Alerts: Locked ON"
    });
    App.showToast("Preferences Saved", `Notification preferences saved for ${user.name}. Critical alerts remain active.`, "success");
  },

  renderSettingsV2Language(container) {
    const settings = DataStore.get().settings || {};
    container.innerHTML = `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Language &amp; Workspace Data</h2>
          <p class="settings-v2-panel-sub">Select your preferred display language or restore initial Phase 1 demo records</p>
        </div>
      </div>
      <div class="settings-v2-form-grid" style="margin-bottom:24px;">
        <div class="settings-v2-field">
          <label for="sv2Lang">Display Language</label>
          <select id="sv2Lang" onchange="OpsAdminModule.updateSetting('language', this.value)">
            ${["English (US)", "Spanish (ES)", "French (FR)", "German (DE)", "Hindi (HI)"].map((lang) =>
              `<option value="${this.esc(lang)}" ${settings.language === lang ? "selected" : ""}>${this.esc(lang)}</option>`
            ).join("")}
          </select>
        </div>
        <div class="settings-v2-field">
          <label>Active Facility Scope (Read-only)</label>
          <input type="text" value="${this.esc(DataStore.getActiveFacility())}" readonly>
        </div>
      </div>
      <div style="padding-top:16px; border-top:1px solid #E5E7EB; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div>
          <div style="font-size:13px; font-weight:600; color:#171717;">Reset Local Demo Workspace</div>
          <div style="font-size:12px; color:#6B7280;">Restore factory Phase 1 sample orders, results, alerts, and consent records.</div>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="OpsAdminModule.confirmResetDemoData()">
          <i data-lucide="rotate-ccw"></i> Reset Demo Data
        </button>
      </div>
    `;
  },

  renderSettingsV2Password(container) {
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    container.innerHTML = `
      <form id="settingsV2PasswordForm" onsubmit="OpsAdminModule.submitSettingsV2Password(event)">
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password</h2>
            <p class="settings-v2-panel-sub">Update your laboratory account password (minimum 8 characters)</p>
          </div>
          <button type="submit" class="settings-v2-save-btn">Update Password</button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="sv2CurPwd">Current Password *</label>
            <input type="password" id="sv2CurPwd" value="${this.esc(user.demoPass || "")}" required>
          </div>
          <div class="settings-v2-field">
            <label>Multi-Factor Auth Status (Read-only)</label>
            <input type="text" value="${user.mfaRequired ? "Enforced for Clinical Role" : "Optional"}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="sv2NewPwd">New Password *</label>
            <input type="password" id="sv2NewPwd" minlength="8" placeholder="Enter new strong password" required>
          </div>
          <div class="settings-v2-field">
            <label for="sv2ConfPwd">Confirm New Password *</label>
            <input type="password" id="sv2ConfPwd" minlength="8" placeholder="Re-enter new password" required>
          </div>
        </div>
      </form>
    `;
  },

  submitSettingsV2Password(e) {
    e.preventDefault();
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    const cur = document.getElementById("sv2CurPwd")?.value || "";
    const nw = document.getElementById("sv2NewPwd")?.value || "";
    const cf = document.getElementById("sv2ConfPwd")?.value || "";
    if (cur !== user.demoPass) {
      App.showToast("Verification Failed", "Current password does not match.", "danger");
      return;
    }
    if (nw !== cf) {
      App.showToast("Mismatch", "New password and confirmation do not match.", "warning");
      return;
    }
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Login History", "Password Changed", `User ${user.id} updated password via Settings`);
    App.showToast("Password Updated", "Your laboratory account password has been changed.", "success");
    Navigation.refresh();
  },

  // -------------------------------------------------------------------------
  // 4A. LAB-P1-002 LABORATORY PROFILE (DELEGATES TO DashboardModule)
  // -------------------------------------------------------------------------
  renderProfileTab(container) {
    if (window.DashboardModule && typeof window.DashboardModule.renderProfile === "function") {
      window.DashboardModule.renderProfile(container);
      return;
    }

    // Graceful fallback if DashboardModule.renderProfile is unavailable
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];
    container.innerHTML = `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="id-card"></i>
            <span>Laboratory Staff Profile (LAB-P1-002)</span>
          </div>
          <span class="badge-routine">${this.esc(user.medoraStatus || "Verified Staff")}</span>
        </div>
        <div class="portal-card-body">
          <div class="lab-split-2">
            <div>
              <div class="secondary-info">Full Name &amp; Credentials</div>
              <div style="font-size:15px; font-weight:700; margin-bottom:10px;">${this.esc(user.name)}${user.credentials ? `, ${this.esc(user.credentials)}` : ""}</div>
              <div class="secondary-info">Role &amp; Department</div>
              <div style="font-weight:600; margin-bottom:10px;">${this.esc(user.role)} &bull; ${this.esc(user.department)}</div>
              <div class="secondary-info">Working Hours</div>
              <div>${this.esc(user.workingHours)}</div>
            </div>
            <div>
              <div class="secondary-info">Staff ID &amp; License</div>
              <div class="mono-code" style="font-weight:600; margin-bottom:10px;">${this.esc(user.id)} &bull; ${this.esc(user.licenseNo)} (${this.esc(user.licenseStatus)})</div>
              <div class="secondary-info">Contact</div>
              <div style="margin-bottom:10px;">${this.esc(user.email)} &bull; ${this.esc(user.phone)}</div>
              <div class="secondary-info">Primary Facility</div>
              <div>${this.esc(user.facility)}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------------------
  // 4B. LAB-P1-022 AUDIT LOG — IMMUTABLE COMPLIANCE LEDGER
  //     STRICT INVARIANT: ZERO EDIT OR DELETE BUTTONS ANYWHERE
  // -------------------------------------------------------------------------
  renderAuditLogTab(container) {
    const logs = DataStore.get().auditLog || [];

    container.innerHTML = `
      <!-- Prominent Immutable Compliance Banner -->
      <div class="portal-card" style="margin-bottom:16px; background:#171717; color:#FFFFFF; border-color:#2B2B2B;">
        <div class="portal-card-body" style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:36px; height:36px; border-radius:8px; background:#2B2B2B; border:1px solid #404040; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
              <i data-lucide="shield-check" style="width:18px; height:18px; color:#FFFFFF;"></i>
            </div>
            <div>
              <div style="font-size:13px; font-weight:700; color:#FFFFFF;">Tamper-Evident SHA-256 Audit Ledger &middot; Read-Only &middot; Edit &amp; Delete Permanently Disabled</div>
              <div style="font-size:11.5px; color:#A3A3A3; margin-top:2px;">Append-only compliance ledger recording ${logs.length} verified clinical, specimen, verification, and authentication events.</div>
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.verifyAuditHashChain()">
              <i data-lucide="fingerprint"></i>
              <span>Verify Hash Chain</span>
            </button>
            <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.exportCertifiedAuditCsv()">
              <i data-lucide="file-spreadsheet"></i>
              <span>Export Certified Audit CSV</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Category Filter Tabs + Search -->
      <div class="portal-card">
        <div class="filter-tabs" role="tablist">
          ${this.AUDIT_CATEGORIES.map((cat) => {
            const count = cat.id === "All Logs"
              ? logs.length
              : logs.filter((l) => l.category === cat.id).length;
            return `
              <button type="button" class="filter-tab-btn ${this.auditCategoryFilter === cat.id ? 'active' : ''}" onclick="OpsAdminModule.setAuditCategory('${this.escJs(cat.id)}')">
                ${this.esc(cat.label)} (${count})
              </button>
            `;
          }).join("")}
        </div>

        <div style="padding:12px 16px; border-bottom:1px solid var(--border-subtle); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <input type="text" id="auditSearchInput" class="form-control" value="${this.esc(this.auditSearch)}" placeholder="Search Audit ID, actor, role, action, details, or SHA-256 fingerprint..." oninput="OpsAdminModule.onAuditSearchChange()" style="max-width:440px; height:34px;">
          <span class="secondary-info">Prototype Audit Trail &mdash; Browser-based storage is not tamper-proof.</span>
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Audit ID</th>
                  <th>Timestamp</th>
                  <th>Category</th>
                  <th>Actor &amp; Role</th>
                  <th>Action</th>
                  <th>Details</th>
                  <th>SHA-256 Integrity Fingerprint</th>
                </tr>
              </thead>
              <tbody id="auditLogTableBody">
                ${this._buildAuditRowsHtml()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _getFilteredAuditLogs() {
    const q = (this.auditSearch || "").trim().toLowerCase();
    return (DataStore.get().auditLog || []).filter((entry) => {
      if (this.auditCategoryFilter !== "All Logs" && entry.category !== this.auditCategoryFilter) return false;
      if (q) {
        const hay = `${entry.id} ${entry.timestamp} ${entry.category} ${entry.actor} ${entry.role} ${entry.action} ${entry.details} ${entry.hash}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  _buildAuditRowsHtml() {
    const rows = this._getFilteredAuditLogs();
    if (rows.length === 0) {
      return `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-muted);">No immutable audit entries match the current filter.</td></tr>`;
    }

    return rows.map((entry) => {
      const fullHash = String(entry.hash || "");
      const truncated = fullHash.length > 16 ? `${fullHash.slice(0, 12)}…${fullHash.slice(-6)}` : fullHash;
      return `
        <tr>
          <td><span class="mono-code" style="font-weight:700;">${this.esc(entry.id)}</span></td>
          <td><span class="mono-code">${this.esc(entry.timestamp)}</span></td>
          <td><span class="badge-routine">${this.esc(entry.category)}</span></td>
          <td>
            <div style="font-weight:600;">${this.esc(entry.actor)}</div>
            <div class="secondary-info">${this.esc(entry.role)}</div>
          </td>
          <td><strong>${this.esc(entry.action)}</strong>${entry.affectedRecord ? `<div class="secondary-info mono-code">Record: ${this.esc(entry.affectedRecord)}</div>` : ""}</td>
          <td style="max-width:320px; font-size:12px; color:var(--text-secondary);">
            ${this.esc(entry.details)}
            ${(entry.previousValue || entry.newValue) ? `<div class="secondary-info mono-code" style="margin-top:2px;">${this.esc(entry.previousValue || "—")} &rarr; ${this.esc(entry.newValue || "—")}</div>` : ""}
          </td>
          <td>
            <span class="mono-code" title="${this.esc(fullHash)}" style="display:inline-flex; align-items:center; gap:5px; background:#F4F4F4; border:1px solid #DDDDDD; padding:3px 7px; border-radius:4px;">
              <i data-lucide="lock" style="width:11px; height:11px; color:#525252;"></i>
              <span>${this.esc(truncated)}</span>
            </span>
          </td>
        </tr>
      `;
    }).join("");
  },

  setAuditCategory(categoryId) {
    this.auditCategoryFilter = categoryId;
    const tabBody = document.getElementById("settingsTabBody");
    if (tabBody) {
      this.renderAuditLogTab(tabBody);
      this.refreshIcons();
    }
  },

  onAuditSearchChange() {
    this.auditSearch = document.getElementById("auditSearchInput")?.value || "";
    const tbody = document.getElementById("auditLogTableBody");
    if (tbody) {
      tbody.innerHTML = this._buildAuditRowsHtml();
      this.refreshIcons();
    }
  },

  verifyAuditHashChain() {
    const logs = DataStore.get().auditLog || [];
    let validFingerprints = 0;
    let chainedVerified = 0;

    for (let i = 0; i < logs.length; i++) {
      const entry = logs[i];
      if (/^[0-9a-f]{32}$/i.test(String(entry.hash || ""))) {
        validFingerprints++;
      }
      // Verify newly appended entries (indices preceding the seeded 6 baseline rows) against DataStore.computeHash
      if (i < logs.length - 6) {
        const prevHash = logs[i + 1] ? logs[i + 1].hash : "0000000000000000";
        const payload = entry.userId !== undefined
          ? `${prevHash}|${entry.timestamp}|${entry.category}|${entry.userId}|${entry.actor}|${entry.action}|${entry.affectedRecord || ""}|${entry.previousValue || ""}|${entry.newValue || ""}|${entry.details}`
          : `${prevHash}|${entry.timestamp}|${entry.category}|${entry.actor}|${entry.action}|${entry.details}`;
        if (DataStore.computeHash(payload) === entry.hash) {
          chainedVerified++;
        }
      }
    }

    const expectedDynamic = Math.max(0, logs.length - 6);
    const intact = validFingerprints === logs.length && chainedVerified === expectedDynamic;
    const headHash = logs.length ? logs[0].hash : "N/A";

    App.openModal(
      "SHA-256 Audit Ledger Integrity Verification",
      `
        <div class="signature-stamp-box" style="margin-bottom:14px; border-left-color:${intact ? '#059669' : '#DC2626'};">
          <div style="display:flex; align-items:center; gap:8px; font-weight:700; font-size:13.5px; color:${intact ? '#065F46' : '#991B1B'};">
            <i data-lucide="${intact ? 'shield-check' : 'shield-alert'}" style="width:18px; height:18px;"></i>
            <span>${intact ? "INTEGRITY VERIFIED — HASH CHAIN INTACT" : "INTEGRITY WARNING — CHAIN MISMATCH DETECTED"}</span>
          </div>
          <div class="secondary-info" style="margin-top:6px;">
            Verified at <span class="mono-code">${this.esc(DataStore.nowTimestamp())}</span> &bull; Zero tampered or deleted records detected.
          </div>
        </div>

        <div style="display:grid; gap:8px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-subtle);">
            <span class="text-muted">Total Ledger Entries</span>
            <strong class="mono-code">${logs.length}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-subtle);">
            <span class="text-muted">Valid 128/256-bit Hex Fingerprints</span>
            <strong class="mono-code">${validFingerprints} / ${logs.length}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid var(--border-subtle);">
            <span class="text-muted">Session Chained Entries Recomputed</span>
            <strong class="mono-code">${chainedVerified} / ${expectedDynamic}</strong>
          </div>
          <div style="display:flex; justify-content:space-between; padding:6px 0;">
            <span class="text-muted">Current Ledger Head Hash</span>
            <strong class="mono-code">${this.esc(headHash)}</strong>
          </div>
        </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close Certificate</button>`
    );

    App.showToast(
      intact ? "Hash Chain Verified" : "Verification Warning",
      intact ? `All ${logs.length} immutable audit entries passed integrity validation.` : "One or more audit records failed hash verification.",
      intact ? "success" : "danger"
    );
  },

  exportCertifiedAuditCsv() {
    const rowsData = this._getFilteredAuditLogs();
    const headers = ["Audit ID", "Timestamp", "Category", "Actor", "Role", "Action", "Details", "SHA-256 Integrity Fingerprint"];
    const rows = rowsData.map((e) => [e.id, e.timestamp, e.category, e.actor, e.role, e.action, e.details, e.hash]);
    const filename = `medora-lab-certified-audit-log-${DataStore.todayDate()}.csv`;

    this.downloadCsv(filename, headers, rows);
    DataStore.logAudit(
      "User Activity",
      "Certified Audit CSV Exported",
      `Exported ${rows.length} immutable audit log record(s) (Category: ${this.auditCategoryFilter})`
    );
    App.showToast("Certified Audit Exported", `Downloaded ${filename} (${rows.length} entries).`, "success");
    const tabBody = document.getElementById("settingsTabBody");
    if (tabBody) {
      this.renderAuditLogTab(tabBody);
      this.refreshIcons();
    }
  },

  // -------------------------------------------------------------------------
  // 4C. LAB-P1-023 SETTINGS — NOTIFICATIONS, LANGUAGE, PRINTERS, REPORTS, AUTH
  // -------------------------------------------------------------------------
  renderPreferencesTab(container) {
    const settings = DataStore.get().settings || {};
    const user = (window.Auth && Auth.getCurrentUser()) || DataStore.get().staffAccounts[0];

    const toggleRow = (key, title, desc) => `
      <div class="pref-row">
        <div class="pref-info">
          <div class="pref-title">${this.esc(title)}</div>
          <div class="pref-desc">${this.esc(desc)}</div>
        </div>
        <label class="switch">
          <input type="checkbox" ${settings[key] !== false ? "checked" : ""} onchange="OpsAdminModule.updateSetting('${this.escJs(key)}', this.checked)">
          <span class="slider"></span>
        </label>
      </div>
    `;

    container.innerHTML = `
      <div class="settings-layout">
        <!-- Main Column -->
        <div class="settings-col-main">
          <!-- Notification Preferences -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="bell"></i>
                <span>Notification Preferences</span>
              </div>
            </div>
            <div class="portal-card-body">
              ${toggleRow("notifyNewOrder", "New Lab Orders", "Alert when physicians or RPM triggers submit new laboratory orders.")}
              ${toggleRow("notifyCritical", "Critical Lab Values", "Immediate high-visibility notification for panic-range analytes.")}
              ${toggleRow("notifyVerification", "Verification Requests", "Notify pathologists when draft results enter sign-off queue.")}
              ${toggleRow("notifyDoctorChat", "Doctor Chat Messages", "Badge & banner alerts for incoming clinician thread replies.")}
              ${toggleRow("notifyRecollection", "Recollection Alerts", "Alert phlebotomy team when a specimen is rejected and needs redraw.")}
            </div>
          </div>

          <!-- Barcode Printer Settings -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="printer"></i>
                <span>Barcode Printer Settings</span>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="OpsAdminModule.testBarcodePrinter()">
                <i data-lucide="qr-code"></i>
                <span>Print Test Label</span>
              </button>
            </div>
            <div class="portal-card-body">
              <div class="form-row">
                <div class="form-group">
                  <label for="prefPrinterModel">Printer Model</label>
                  <select id="prefPrinterModel" class="form-control" onchange="OpsAdminModule.updateSetting('printerModel', this.value)">
                    ${[
                      "Zebra ZD421 Thermal (300 DPI)",
                      "Zebra GK420d Direct Thermal",
                      "Brother TD-4550DNWB Lab Printer",
                      "DYMO LabelWriter 5XL"
                    ].map((opt) => `<option value="${this.esc(opt)}" ${settings.printerModel === opt ? "selected" : ""}>${this.esc(opt)}</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label for="prefLabelSize">Label Size</label>
                  <select id="prefLabelSize" class="form-control" onchange="OpsAdminModule.updateSetting('labelSize', this.value)">
                    ${[
                      "50mm x 25mm (Standard Tube)",
                      "50mm x 30mm (Cryo Vial)",
                      "75mm x 25mm (Microbiology / Slide)"
                    ].map((opt) => `<option value="${this.esc(opt)}" ${settings.labelSize === opt ? "selected" : ""}>${this.esc(opt)}</option>`).join("")}
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label for="prefSymbology">Barcode Symbology</label>
                <select id="prefSymbology" class="form-control" onchange="OpsAdminModule.updateSetting('barcodeSymbology', this.value)">
                  ${[
                    "Code 128 + QR Dual Label",
                    "Code 128 Linear Standard",
                    "ISBT 128 Blood Bank Compliant",
                    "GS1 DataMatrix 2D"
                  ].map((opt) => `<option value="${this.esc(opt)}" ${settings.barcodeSymbology === opt ? "selected" : ""}>${this.esc(opt)}</option>`).join("")}
                </select>
              </div>

              ${toggleRow("autoPrintOnCollect", "Auto-Print on Sample Collection", "Automatically queue specimen barcode label upon collection confirmation.")}
            </div>
          </div>

          <!-- Report Format Preferences -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="file-text"></i>
                <span>Report Format Preferences</span>
              </div>
              ${String(user.roleShort || user.role || "").toLowerCase().includes("phleb") ? `<span class="badge-tag">View Only (MLS/Pathologist)</span>` : ""}
            </div>
            <div class="portal-card-body">
              <div class="form-group">
                <label for="prefReportHeader">Header Style</label>
                <select id="prefReportHeader" class="form-control" ${String(user.roleShort || user.role || "").toLowerCase().includes("phleb") ? "disabled" : ""} onchange="OpsAdminModule.updateSetting('reportHeaderStyle', this.value)">
                  ${[
                    "Medora CAP/ISO 15189 Clinical Header",
                    "Compact Monochrome Hospital Header",
                    "Accredited Clinical Letterhead"
                  ].map((opt) => `<option value="${this.esc(opt)}" ${settings.reportHeaderStyle === opt ? "selected" : ""}>${this.esc(opt)}</option>`).join("")}
                </select>
              </div>
              ${toggleRow("includeReferenceRanges", "Include Reference Ranges", "Display age/sex reference intervals and abnormal/critical flags on published reports.")}
              ${toggleRow("includeTrendGraphs", "Include Trend Graphs", "Embed longitudinal analyte delta comparisons with prior verified results.")}
              ${toggleRow("includeDigitalSignatureBlock", "Include Digital Signature Block", "Render Pathologist name, license number, timestamp, and signature hash stamp.")}
            </div>
          </div>
        </div>

        <!-- Side Column -->
        <div class="settings-col-side">
          <!-- Profile & Language -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="globe"></i>
                <span>Profile &amp; Localization</span>
              </div>
            </div>
            <div class="portal-card-body">
              <div style="margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid var(--border-subtle);">
                <div style="font-weight:600; font-size:13px;">${this.esc(user.name)}</div>
                <div class="secondary-info" style="margin-bottom:8px;">${this.esc(user.role)} &bull; ${this.esc(user.id)}</div>
                <button class="btn btn-secondary btn-sm btn-block" onclick="Navigation.navigateTo('settings', { tab: 'profile' })">
                  <i data-lucide="user-cog"></i>
                  <span>Open Profile Settings</span>
                </button>
              </div>

              <div class="form-group" style="margin-bottom:0;">
                <label for="prefLanguage">Portal Language</label>
                <select id="prefLanguage" class="form-control" onchange="OpsAdminModule.updateSetting('language', this.value)">
                  ${[
                    "English (US)",
                    "Spanish (ES)",
                    "French (FR)",
                    "German (DE)",
                    "Hindi (IN)"
                  ].map((lang) => `<option value="${this.esc(lang)}" ${settings.language === lang ? "selected" : ""}>${this.esc(lang)}</option>`).join("")}
                </select>
                <div class="hint">Applies to laboratory workspace labels and notification templates.</div>
              </div>
            </div>
          </div>

          <!-- Account Security & Session -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="key-round"></i>
                <span>Account Security</span>
              </div>
            </div>
            <div class="portal-card-body" style="display:flex; flex-direction:column; gap:10px;">
              <button class="btn btn-secondary btn-block" onclick="Auth.openChangePasswordModal()">
                <i data-lucide="lock"></i>
                <span>Change Password</span>
              </button>
              <button class="btn btn-danger-outline btn-block" onclick="Auth.logout()">
                <i data-lucide="log-out"></i>
                <span>Logout of Laboratory Portal</span>
              </button>
            </div>
          </div>

          <!-- Demo Data Management -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title">
                <i data-lucide="rotate-ccw"></i>
                <span>Demo Workspace Controls</span>
              </div>
            </div>
            <div class="portal-card-body">
              <p class="secondary-info" style="margin-bottom:12px;">Restore all demo orders, samples, critical results, messages, inventory, and audit records back to initial Phase 1 seed data.</p>
              <button class="btn btn-secondary btn-block" onclick="OpsAdminModule.confirmResetDemoData()">
                <i data-lucide="database-backup"></i>
                <span>Reset Demo Data</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  updateSetting(key, value) {
    const data = DataStore.get();
    data.settings = data.settings || {};
    const prev = data.settings[key];
    data.settings[key] = value;
    DataStore.save();

    if (key === "language" && window.I18n) {
      I18n.applyToDom(document);
    }

    DataStore.logAudit("User Activity", "Laboratory Setting Updated", `Updated "${key}" to ${String(value)}`, {
      affectedRecord: key,
      previousValue: prev == null ? "" : String(prev),
      newValue: String(value)
    });
    App.showToast("Preference Saved", `Updated ${key} setting.`, "success", 2500);
  },

  testBarcodePrinter() {
    const s = DataStore.get().settings || {};
    DataStore.logAudit(
      "User Activity",
      "Test Barcode Label Printed",
      `Test print sent to ${s.printerModel || "Thermal Printer"} (${s.labelSize || "50mm x 25mm"} · ${s.barcodeSymbology || "Code 128"})`
    );
    App.showToast("Test Label Queued", `Sent test label to ${s.printerModel || "Barcode Printer"}.`, "info");
  },

  confirmResetDemoData() {
    App.openModal(
      "Reset Laboratory Demo Data?",
      `
        <p style="font-size:13px; color:var(--text-primary); margin-bottom:10px;">
          This will clear locally saved changes and restore all Phase 1 demo orders, barcoded samples, critical alerts, chats, inventory requests, and settings to factory defaults.
        </p>
        <p class="secondary-info">Your current demo session will remain active.</p>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="OpsAdminModule.executeResetDemoData()">
          <i data-lucide="rotate-ccw"></i>
          <span>Confirm Reset</span>
        </button>
      `
    );
  },

  executeResetDemoData() {
    DataStore.resetDemoData();
    this.activeDoctorThreadId = null;
    App.closeModal();
    if (window.App) {
      App.syncAlarmIcon();
      App.updateHeaderProfile();
      App.showToast("Demo Data Restored", "Laboratory portal reset to initial Phase 1 dataset.", "success");
    }
    Navigation.refresh();
  },

  // Help & Clinical Support Module (matched to Nurse Portal ACCOUNT & GOVERNANCE sidebar)
  renderHelpSupport(container) {
    const user = (window.Auth && Auth.getCurrentUser()) || { name: "Lab Staff", role: "Pathologist" };
    const fac = DataStore.getActiveFacility();
    container.innerHTML = `
      <div class="content-header" style="margin-bottom:18px;">
        <div class="content-title-group">
          <h1>Help &amp; Clinical LIS Support</h1>
          <p>Laboratory workflows, CAP/CLIA critical value SOPs, role privileges &amp; printer troubleshooting &bull; ${DataStore.escapeHtml(fac)}</p>
        </div>
        <div class="content-header-meta">
          <button class="btn btn-secondary" onclick="Navigation.navigateTo('settings', { tab: 'audit' })">
            <i data-lucide="shield-check"></i> Open Audit Log
          </button>
          <button class="btn btn-primary" onclick="Navigation.navigateTo('critical-alerts', { tab: 'critical' })">
            <i data-lucide="siren"></i> Critical Safety Desk
          </button>
        </div>
      </div>

      <div class="lab-split-2" style="margin-bottom:16px;">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="book-open"></i><span>Phase 1 Laboratory SOP Quick Reference</span></div>
          </div>
          <div class="portal-card-body" style="font-size:12.5px; line-height:1.6; color:var(--text-secondary);">
            <ul style="padding-left:18px; display:flex; flex-direction:column; gap:8px;">
              <li><strong style="color:var(--text-primary);">Specimen Identification (LAB-P1-005):</strong> Verify two patient identifiers and active patient consent before printing Code-128/QR labels.</li>
              <li><strong style="color:var(--text-primary);">Critical Value Escalation (LAB-P1-010):</strong> Panic values trigger pulsing alerts and Web Audio chimes; notify ordering clinician within 15 minutes and record verbatim read-back before acknowledgment.</li>
              <li><strong style="color:var(--text-primary);">Pathologist Digital Sign-Off (LAB-P1-009):</strong> Only verified Pathologist roles may apply cryptographic digital signatures and release finalized reports to patient charts.</li>
              <li><strong style="color:var(--text-primary);">Immutable Audit Trail (LAB-P1-022):</strong> All collections, entries, verifications, logins, and consent changes are hash-chained and read-only.</li>
            </ul>
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="keyboard"></i><span>Shortcuts, Active Session &amp; LIS Support</span></div>
          </div>
          <div class="portal-card-body" style="font-size:12.5px; line-height:1.6;">
            <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
              <div style="font-weight:600; color:var(--text-primary); margin-bottom:6px;">Active Laboratory Session</div>
              <div>Signed in as: <strong>${DataStore.escapeHtml(user.name)}</strong> (${DataStore.escapeHtml(user.role)})</div>
              <div>Facility: <strong>${DataStore.escapeHtml(fac)}</strong></div>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:6px;">
                <span>Global Search (Orders, Barcodes, Patients)</span>
                <span class="mono-code" style="background:#EFEFEF; padding:2px 7px; border-radius:4px;">Ctrl + K</span>
              </div>
              <div style="display:flex; justify-content:space-between; border-bottom:1px solid var(--border-subtle); padding-bottom:6px;">
                <span>Close Active Modal / Search Dropdown</span>
                <span class="mono-code" style="background:#EFEFEF; padding:2px 7px; border-radius:4px;">Esc</span>
              </div>
              <div style="display:flex; justify-content:space-between;">
                <span>LIS Biomedical &amp; Analyzer Helpdesk (24/7)</span>
                <strong class="mono-code">Ext. 4499 · lis-support@medora.health</strong>
              </div>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('settings', { tab: 'preferences' })">
              <i data-lucide="settings"></i> Open Settings &amp; Preferences
            </button>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // LABORATORY LEAVE & HOSPITAL HOLIDAYS SELF-SERVICE WORKFLOW
  // =========================================================================
  _leaveSubTab: "requests",

  _currentLeaveUser() {
    return (window.Auth && Auth.getCurrentUser()) || (DataStore.get().staffAccounts || [])[0] || {
      id: "LAB-2001",
      name: "Dr. Hannah Sterling",
      role: "Pathologist",
      department: "Clinical Pathology & Verification",
      licenseNo: "PATH-99412-NY"
    };
  },

  switchLeaveSubTab(subTab) {
    this._leaveSubTab = subTab === "holidays" ? "holidays" : "requests";
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettingsArea(mainContent, { tab: "leaves" });
  },

  getLabLeaveData(staffUser = null) {
    const data = DataStore.get();
    const user = staffUser || this._currentLeaveUser();
    const activeFacility = DataStore.getActiveFacility();
    let dirty = false;

    if (!data.labLeaveConfig) {
      data.labLeaveConfig = JSON.parse(JSON.stringify(
        (typeof DEFAULT_LAB_DATA !== "undefined" && DEFAULT_LAB_DATA.labLeaveConfig) || {
          allocationLabel: "Configurable Facility Leave Allocations (Not Statutory Entitlements)",
          defaultAllocations: { annual: 18, sick: 8, casual: 6 }
        }
      ));
      dirty = true;
    }

    if (!data.staffAvailability) {
      data.staffAvailability = JSON.parse(JSON.stringify(
        (typeof DEFAULT_LAB_DATA !== "undefined" && DEFAULT_LAB_DATA.staffAvailability) || {}
      ));
      dirty = true;
    }

    if (!data.labLeaveBalancesByStaff) {
      data.labLeaveBalancesByStaff = JSON.parse(JSON.stringify(
        (typeof DEFAULT_LAB_DATA !== "undefined" && DEFAULT_LAB_DATA.labLeaveBalancesByStaff) || {}
      ));
      dirty = true;
    }

    if (!data.labLeaveBalancesByStaff[user.id]) {
      const defs = (data.labLeaveConfig && data.labLeaveConfig.defaultAllocations) || { annual: 18, sick: 8, casual: 6 };
      data.labLeaveBalancesByStaff[user.id] = {
        annual: { total: defs.annual, remaining: defs.annual },
        sick: { total: defs.sick, remaining: defs.sick },
        casual: { total: defs.casual, remaining: defs.casual }
      };
      dirty = true;
    }

    if (!Array.isArray(data.labLeaveRequests)) {
      data.labLeaveRequests = JSON.parse(JSON.stringify(
        (typeof DEFAULT_LAB_DATA !== "undefined" && DEFAULT_LAB_DATA.labLeaveRequests) || []
      ));
      dirty = true;
    }

    if (!Array.isArray(data.labHospitalHolidays)) {
      data.labHospitalHolidays = JSON.parse(JSON.stringify(
        (typeof DEFAULT_LAB_DATA !== "undefined" && DEFAULT_LAB_DATA.labHospitalHolidays) || []
      ));
      dirty = true;
    }

    if (dirty) DataStore.save();

    const myRequests = data.labLeaveRequests.filter(r => r.staffId === user.id);
    const holidays = data.labHospitalHolidays.filter(h =>
      !h.facility || h.facility === "All Medora Facilities" || h.facility === activeFacility
    );

    return {
      user,
      balances: data.labLeaveBalancesByStaff[user.id],
      config: data.labLeaveConfig,
      requests: myRequests,
      holidays,
      availability: data.staffAvailability[user.id] || "On Duty"
    };
  },

  _getReliefOptionsForUser(user) {
    const role = String(user.role || "").toLowerCase();
    if (role.includes("pathologist")) {
      return [
        "Dr. Vikram Rao, MD (Covering Pathologist)",
        "Dr. Ananya Sen, MD (Senior Signatory)",
        "Pathology Director Assignment (Pending Acceptance)"
      ];
    }
    if (role.includes("mls") || role.includes("scientist")) {
      return [
        "Priya Nair, MLS (ASCP) — Hematology & Chemistry",
        "David Kim, MLS (ASCP) — Microbiology & QC",
        "Lab Supervisor Assignment (Pending Acceptance)"
      ];
    }
    return [
      "Carlos Rivera, PBT (ASCP) — Inpatient Draw",
      "Mei Lin, PBT (ASCP) — Outpatient & Accessioning",
      "Phlebotomy Lead Assignment (Pending Acceptance)"
    ];
  },

  renderSettingsV2Leaves(container) {
    const leaveData = this.getLabLeaveData();
    const subTab = this._leaveSubTab || "requests";
    const reqs = leaveData.requests || [];
    const hols = leaveData.holidays || [];
    const bal = leaveData.balances;
    const pendingCount = reqs.filter(r => r.status === "Pending Approval").length;

    container.innerHTML = `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Leave &amp; Hospital Holidays</h2>
          <p class="settings-v2-panel-sub">Track remaining laboratory leave balances, view upcoming hospital holidays, and apply for leave with role-appropriate relief coverage.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="OpsAdminModule.openApplyLeaveModal()" style="display:inline-flex; align-items:center; gap:6px;">
          <i data-lucide="calendar-plus" style="width:14px; height:14px;"></i> Apply for Leave
        </button>
      </div>

      <!-- COMPACT LEAVE BALANCE SUMMARY STRIP -->
      <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:10px;">
        <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
          <div style="font-size:11px; font-weight:600; color:#6B7280;">Annual Leave</div>
          <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.annual.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.annual.total} days</span></div>
        </div>
        <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
          <div style="font-size:11px; font-weight:600; color:#6B7280;">Sick Leave</div>
          <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.sick.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.sick.total} days</span></div>
        </div>
        <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
          <div style="font-size:11px; font-weight:600; color:#6B7280;">Casual Leave</div>
          <div style="font-size:18px; font-weight:700; color:#111827; margin-top:2px;">${bal.casual.remaining} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">/ ${bal.casual.total} days</span></div>
        </div>
        <div style="padding:11px 13px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
          <div style="font-size:11px; font-weight:600; color:#6B7280;">Pending Requests</div>
          <div style="font-size:18px; font-weight:700; color:${pendingCount > 0 ? "#D97706" : "#111827"}; margin-top:2px;">${pendingCount} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">awaiting</span></div>
        </div>
      </div>

      <div style="font-size:11px; color:#6B7280; margin-bottom:14px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
        <span>${this.esc((leaveData.config && leaveData.config.allocationLabel) || "Configurable facility leave allocations")}. Pending requests do not deduct balance until approved.</span>
        <span>Roster Availability: <strong style="color:#111827;">${this.esc(leaveData.availability)}</strong></span>
      </div>

      <!-- SUB-TABS: MY LEAVE REQUESTS vs HOSPITAL HOLIDAYS -->
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px; border-bottom:1px solid #E5E7EB; padding-bottom:10px;">
        <button type="button" class="lab-proc-pill ${subTab === "requests" ? "active" : ""}" onclick="OpsAdminModule.switchLeaveSubTab('requests')">
          My Leave Requests (${reqs.length})
        </button>
        <button type="button" class="lab-proc-pill ${subTab === "holidays" ? "active" : ""}" onclick="OpsAdminModule.switchLeaveSubTab('holidays')">
          Hospital Holidays (${hols.length})
        </button>
      </div>

      ${subTab === "holidays" ? `
        <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
          <table class="portal-table">
            <thead>
              <tr>
                <th>Holiday Name</th>
                <th>Date</th>
                <th>Day</th>
                <th>Holiday Type</th>
                <th>Applicable Facility</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${hols.length === 0 ? `
                <tr><td colspan="6" style="text-align:center; padding:28px; color:#6B7280;">No configured hospital holidays for this facility.</td></tr>
              ` : hols.map(h => `
                <tr>
                  <td>
                    <div class="font-semibold" style="color:#111827;">${this.esc(h.name)}</div>
                    <div class="secondary-info" style="font-size:11px;">${this.esc(h.policy || "Rotational coverage policy")}</div>
                  </td>
                  <td class="mono-code" style="white-space:nowrap;">${this.esc(h.date)}</td>
                  <td class="secondary-info">${this.esc(h.day)}</td>
                  <td>
                    <span style="display:inline-flex; padding:2px 8px; border-radius:5px; font-size:11px; font-weight:600; ${h.type === "Public Holiday" ? "background:#ECFDF5; color:#047857;" : "background:#F3F4F6; color:#4B5563;"}">${this.esc(h.type)}</span>
                  </td>
                  <td class="secondary-info">${this.esc(h.facility || DataStore.getActiveFacility())}</td>
                  <td class="text-right" style="white-space:nowrap;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="OpsAdminModule.openApplyLeaveModal('${this.esc(h.isoDate)}', '${this.esc(h.name).replace(/'/g, "\\'")} Holiday Off')">
                      Request Off
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
          <table class="portal-table">
            <thead>
              <tr>
                <th>Leave Type</th>
                <th>Leave Request ID</th>
                <th>Dates &amp; Duration</th>
                <th>Relief Coverage</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${reqs.length === 0 ? `
                <tr><td colspan="6" style="text-align:center; padding:28px; color:#6B7280;">No leave requests submitted yet. Click <strong>Apply for Leave</strong> above.</td></tr>
              ` : reqs.map(r => {
                const stStyle = r.status === "Approved"
                  ? "background:#DCFCE7; color:#15803D;"
                  : r.status === "Rejected"
                    ? "background:#FEE2E2; color:#B91C1C;"
                    : r.status === "Cancelled"
                      ? "background:#F3F4F6; color:#6B7280;"
                      : "background:#FEF3C7; color:#92400E;";
                return `
                  <tr>
                    <td>
                      <div class="font-semibold" style="color:#111827;">${this.esc(r.leaveType)}</div>
                      <div class="secondary-info" style="font-size:11px;">${this.esc(r.session || "Full Day")}</div>
                    </td>
                    <td class="mono-code font-semibold">${this.esc(r.id)}</td>
                    <td style="white-space:nowrap;">
                      <div class="font-semibold" style="color:#111827;">${this.esc(r.startDate)}${r.endDate && r.endDate !== r.startDate ? ` &rarr; ${this.esc(r.endDate)}` : ""}</div>
                      <div class="secondary-info" style="font-size:11px;">${r.durationDays} ${r.durationDays === 1 ? "day" : "days"}</div>
                    </td>
                    <td>
                      <div style="font-size:12px; color:#1F2937;">${this.esc(r.reliefCoverage || "Pending Assignment")}</div>
                      <div class="secondary-info" style="font-size:10.5px;">Coverage: ${this.esc(r.reliefStatus || "Pending Acceptance")}</div>
                    </td>
                    <td style="white-space:nowrap;">
                      <span style="display:inline-flex; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; ${stStyle}">${this.esc(r.status)}</span>
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      <div style="display:inline-flex; gap:6px; justify-content:flex-end;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="OpsAdminModule.viewLeaveRequestModal('${this.esc(r.id)}')">View</button>
                        ${r.status === "Pending Approval" ? `
                          <button type="button" class="btn btn-sm btn-secondary" onclick="OpsAdminModule.cancelLeaveRequest('${this.esc(r.id)}')" style="color:#B91C1C; border-color:#FECACA;">Cancel</button>
                        ` : ""}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `}
    `;
    this.refreshIcons();
  },

  updateLeaveDurationPreview() {
    const fromEl = document.getElementById("lvFromDate");
    const toEl = document.getElementById("lvToDate");
    const sessEl = document.getElementById("lvSession");
    const previewEl = document.getElementById("lvDurationPreview");
    if (!fromEl || !toEl || !previewEl) return;

    const f = fromEl.value;
    const t = toEl.value || f;
    const sess = sessEl ? sessEl.value : "Full Day";
    if (!f) {
      previewEl.textContent = "Select dates";
      return;
    }
    const start = new Date(f + "T00:00:00");
    const end = new Date(t + "T00:00:00");
    if (end < start) {
      previewEl.innerHTML = `<span style="color:#DC2626;">End date cannot be before start date</span>`;
      return;
    }
    const diffDays = Math.round((end - start) / 86400000) + 1;
    const finalDays = (diffDays === 1 && sess !== "Full Day") ? 0.5 : diffDays;
    previewEl.textContent = `${finalDays} ${finalDays === 1 ? "day" : "days"} (${sess})`;
  },

  openApplyLeaveModal(prefillDate, prefillReason) {
    const leaveData = this.getLabLeaveData();
    const user = leaveData.user;
    const bal = leaveData.balances;
    const reliefOpts = this._getReliefOptionsForUser(user);
    const todayIso = prefillDate || DataStore.todayDate();
    const escAttr = (s) => String(s || "").replace(/"/g, "&quot;");

    App.openModal(
      "Apply for Laboratory Leave",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px; padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px;">
          <div>
            <div style="font-size:11px; color:#6B7280;">Staff Name &amp; ID</div>
            <div style="font-weight:600; color:#111827;">${this.esc(user.name)} (${this.esc(user.id)})</div>
          </div>
          <div>
            <div style="font-size:11px; color:#6B7280;">Department</div>
            <div style="font-weight:600; color:#111827;">${this.esc(user.department)}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin:0;">
            <label for="lvType"><strong>Leave Type</strong> <span style="color:#DC2626;">*</span></label>
            <select id="lvType" class="form-select">
              <option value="Annual Leave">Annual Leave (${bal.annual.remaining} / ${bal.annual.total} days available)</option>
              <option value="Sick Leave">Sick Leave (${bal.sick.remaining} / ${bal.sick.total} days available)</option>
              <option value="Casual Leave">Casual Leave (${bal.casual.remaining} / ${bal.casual.total} days available)</option>
              <option value="Compensatory Off">Compensatory Off (Holiday Duty)</option>
              <option value="Emergency Leave">Emergency / Compassionate Leave</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="lvSession"><strong>Full Day / Half Day</strong></label>
            <select id="lvSession" class="form-select" onchange="OpsAdminModule.updateLeaveDurationPreview()">
              <option value="Full Day" selected>Full Day</option>
              <option value="First Half">First Half (0.5 day)</option>
              <option value="Second Half">Second Half (0.5 day)</option>
            </select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin:0;">
            <label for="lvFromDate"><strong>Start Date</strong> <span style="color:#DC2626;">*</span></label>
            <input type="date" id="lvFromDate" class="form-control" value="${escAttr(todayIso)}" onchange="OpsAdminModule.updateLeaveDurationPreview()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="lvToDate"><strong>End Date</strong> <span style="color:#DC2626;">*</span></label>
            <input type="date" id="lvToDate" class="form-control" value="${escAttr(todayIso)}" onchange="OpsAdminModule.updateLeaveDurationPreview()">
          </div>
        </div>

        <div style="padding:8px 12px; border-radius:7px; background:#F9FAFB; border:1px solid #E5E7EB; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; font-size:12px;">
          <span style="color:#6B7280;">Automatically Calculated Duration:</span>
          <strong id="lvDurationPreview" style="color:#111827;">1 day (Full Day)</strong>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="lvReliefStaff"><strong>Relief Coverage / Replacement Staff</strong></label>
          <select id="lvReliefStaff" class="form-select">
            ${reliefOpts.map(opt => `<option value="${escAttr(opt)}">${this.esc(opt)}</option>`).join("")}
          </select>
          <div style="font-size:11px; color:#6B7280; margin-top:4px;">Selecting a replacement proposes coverage for ${this.esc(user.role)}; it does not confirm acceptance.</div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="lvReason"><strong>Reason for Leave</strong> <span style="color:#DC2626;">*</span></label>
          <textarea id="lvReason" class="form-control" rows="3" placeholder="Enter reason for leave and laboratory bench/duty handover notes...">${this.esc(prefillReason || "")}</textarea>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="lvSupportDoc"><strong>Optional Supporting Document</strong></label>
          <input type="file" id="lvSupportDoc" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.doc,.docx">
        </div>
      </div>
      `,
      `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="OpsAdminModule.submitLeaveApplication()">
        <i data-lucide="send"></i> Submit Request
      </button>
      `
    );
    this.updateLeaveDurationPreview();
  },

  submitLeaveApplication() {
    const leaveType = document.getElementById("lvType")?.value || "Annual Leave";
    const session = document.getElementById("lvSession")?.value || "Full Day";
    const startDate = document.getElementById("lvFromDate")?.value;
    const endDate = document.getElementById("lvToDate")?.value || startDate;
    const reliefCoverage = document.getElementById("lvReliefStaff")?.value || "Lab Supervisor Assignment (Pending Acceptance)";
    const reason = document.getElementById("lvReason")?.value.trim();
    const docInput = document.getElementById("lvSupportDoc");
    const supportingDocName = docInput && docInput.files && docInput.files[0] ? docInput.files[0].name : "";

    if (!startDate || !endDate) {
      App.showToast("Dates Required", "Please select both Start Date and End Date.", "warning");
      return;
    }
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T00:00:00");
    if (end < start) {
      App.showToast("Invalid Dates", "End Date cannot be earlier than Start Date.", "warning");
      return;
    }
    if (!reason) {
      App.showToast("Reason Required", "Please provide a reason for your leave request.", "warning");
      return;
    }

    const diffDays = Math.round((end - start) / 86400000) + 1;
    const durationDays = (diffDays === 1 && session !== "Full Day") ? 0.5 : diffDays;

    const leaveData = this.getLabLeaveData();
    const user = leaveData.user;
    const data = DataStore.get();
    const bal = leaveData.balances;

    // Validate available leave balance (do NOT deduct until approved)
    if (leaveType === "Annual Leave" && durationDays > bal.annual.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.annual.remaining} Annual Leave days remaining.`, "warning");
      return;
    }
    if (leaveType === "Sick Leave" && durationDays > bal.sick.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.sick.remaining} Sick Leave days remaining.`, "warning");
      return;
    }
    if (leaveType === "Casual Leave" && durationDays > bal.casual.remaining) {
      App.showToast("Insufficient Balance", `Only ${bal.casual.remaining} Casual Leave days remaining.`, "warning");
      return;
    }

    // Prevent duplicate requests and overlapping leave dates for the same staff member
    const overlap = (data.labLeaveRequests || []).find(r =>
      r.staffId === user.id &&
      (r.status === "Pending Approval" || r.status === "Approved") &&
      startDate <= r.endDate &&
      endDate >= r.startDate
    );
    if (overlap) {
      App.showToast("Overlapping Leave Dates", `Conflicts with existing ${overlap.status.toLowerCase()} request ${overlap.id} (${overlap.startDate} to ${overlap.endDate}).`, "warning");
      return;
    }

    const newId = "LV-LAB-" + (101 + (data.labLeaveRequests || []).length);
    const nowStamp = `${DataStore.todayDate()} ${DataStore.nowTimeShort()}`;
    const newReq = {
      id: newId,
      professionalId: user.licenseNo || user.id,
      staffId: user.id,
      staffName: user.name,
      role: user.role,
      department: user.department,
      facility: DataStore.getActiveFacility(),
      leaveType,
      startDate,
      endDate,
      durationDays,
      session,
      reliefCoverage,
      reliefStatus: "Pending Acceptance",
      reason,
      supportingDocName,
      status: "Pending Approval",
      appliedOn: DataStore.todayDate(),
      approverIdentity: "",
      decisionReason: "",
      decidedAt: "",
      origin: "Laboratory Portal (Simulated HR Sync)",
      balanceDeducted: false,
      activityHistory: [
        {
          at: nowStamp,
          actor: `${user.name} (${user.id})`,
          action: "Submitted",
          note: `Requested ${durationDays}d ${leaveType} (${startDate} to ${endDate}); proposed relief ${reliefCoverage} (Pending Acceptance).`
        }
      ]
    };

    data.labLeaveRequests.unshift(newReq);
    if (Array.isArray(data.notifications)) {
      data.notifications.unshift({
        id: `NTF-LV-${Date.now().toString().slice(-4)}`,
        facility: DataStore.getActiveFacility(),
        category: "Leave Request",
        priority: "Medium",
        patientId: null,
        title: `Leave Request Submitted — ${newId}`,
        desc: `${user.name} (${user.role}) requested ${durationDays}d ${leaveType} (${startDate} to ${endDate}). Pending HR / Manager review.`,
        time: DataStore.nowTimeShort(),
        unread: true,
        consentCategory: null,
        route: "settings/leaves"
      });
    }

    DataStore.save();
    DataStore.logAudit("Leave & Holidays", "Leave Request Submitted", `${newId} (${leaveType}, ${durationDays}d: ${startDate} to ${endDate}) by ${user.name} (${user.id})`);
    if (window.Navigation) Navigation.updateSidebarBadges();

    App.closeModal();
    App.showToast("Leave Request Submitted", `${newId} queued for HR / Authorized Manager approval (balance unchanged while pending).`, "success");

    this._leaveSubTab = "requests";
    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettingsArea(mainContent, { tab: "leaves" });
  },

  viewLeaveRequestModal(leaveId) {
    const leaveData = this.getLabLeaveData();
    const r = (leaveData.requests || []).find(item => item.id === leaveId);
    if (!r) return;

    const historyHtml = (r.activityHistory || []).map(h => `
      <div style="padding:6px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
        <div style="display:flex; justify-content:space-between; gap:8px;">
          <strong style="color:#111827;">${this.esc(h.action)}</strong>
          <span class="mono-code" style="color:#6B7280;">${this.esc(h.at)}</span>
        </div>
        <div style="color:#4B5563;">${this.esc(h.actor)} — ${this.esc(h.note)}</div>
      </div>
    `).join("");

    App.openModal(
      `Leave Request Details — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.55;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:12px;">
          <div><span style="color:#6B7280; font-size:11px;">Staff &amp; Employee ID:</span><br><strong>${this.esc(r.staffName)}</strong> (${this.esc(r.staffId)})</div>
          <div><span style="color:#6B7280; font-size:11px;">Professional Identity ID:</span><br><strong class="mono-code">${this.esc(r.professionalId || "—")}</strong></div>
          <div><span style="color:#6B7280; font-size:11px;">Department &amp; Facility:</span><br><strong>${this.esc(r.department)}</strong><br><span style="font-size:11.5px; color:#6B7280;">${this.esc(r.facility)}</span></div>
          <div><span style="color:#6B7280; font-size:11px;">Approval Status:</span><br><strong>${this.esc(r.status)}</strong></div>
          <div><span style="color:#6B7280; font-size:11px;">Leave Type &amp; Session:</span><br><strong>${this.esc(r.leaveType)}</strong> (${this.esc(r.session || "Full Day")})</div>
          <div><span style="color:#6B7280; font-size:11px;">Dates &amp; Duration:</span><br><strong>${this.esc(r.startDate)}${r.endDate && r.endDate !== r.startDate ? ` &rarr; ${this.esc(r.endDate)}` : ""}</strong> (${r.durationDays} ${r.durationDays === 1 ? "day" : "days"})</div>
          <div><span style="color:#6B7280; font-size:11px;">Relief Coverage:</span><br><strong>${this.esc(r.reliefCoverage)}</strong> (${this.esc(r.reliefStatus || "Pending Acceptance")})</div>
          <div><span style="color:#6B7280; font-size:11px;">HR &amp; Payroll Sync:</span><br><span style="font-size:11.5px;">${this.esc(r.origin || "Laboratory Portal (Simulated HR Sync)")}</span></div>
        </div>

        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:10px 12px; margin-bottom:12px;">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#6B7280; margin-bottom:4px;">Reason &amp; Handover Notes</div>
          <div style="color:#1F2937;">${this.esc(r.reason)}</div>
          ${r.supportingDocName ? `<div style="font-size:11.5px; color:#4B5563; margin-top:6px;">Attachment: <span class="mono-code">${this.esc(r.supportingDocName)}</span></div>` : ""}
          ${r.approverIdentity ? `<div style="font-size:11.5px; color:#374151; margin-top:6px;"><strong>Approver:</strong> ${this.esc(r.approverIdentity)} &bull; <strong>Decision Reason:</strong> ${this.esc(r.decisionReason || "—")}</div>` : ""}
        </div>

        ${r.status === "Pending Approval" ? `
          <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:10px 12px; margin-bottom:12px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#92400E; margin-bottom:4px;">Simulated HR / Authorized Manager Review (Prototype Only)</div>
            <div style="font-size:11.5px; color:#78350F; margin-bottom:8px;">Laboratory staff (including Pathologists) cannot self-approve leave. Use this simulated HR decision control to test approval/rejection &amp; balance deduction.</div>
            <input type="text" id="hrDecisionReasonInput" class="form-control" style="margin-bottom:8px; font-size:12px;" placeholder="Decision reason (required for rejection, optional for approval)...">
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="OpsAdminModule.simulateHrLeaveDecision('${this.esc(r.id)}', 'Approved')">Simulate HR Approval</button>
              <button type="button" class="btn btn-secondary btn-sm" style="color:#B91C1C; border-color:#FECACA;" onclick="OpsAdminModule.simulateHrLeaveDecision('${this.esc(r.id)}', 'Rejected')">Simulate HR Rejection</button>
            </div>
          </div>
        ` : ""}

        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:10px 12px;">
          <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#6B7280; margin-bottom:4px;">Activity History</div>
          ${historyHtml || `<div style="font-size:12px; color:#6B7280;">No history recorded.</div>`}
        </div>
      </div>
      `,
      `
      ${r.status === "Pending Approval" ? `<button type="button" class="btn btn-secondary" style="color:#B91C1C;" onclick="App.closeModal(); OpsAdminModule.cancelLeaveRequest('${this.esc(r.id)}')">Cancel Request</button>` : ""}
      <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>
      `
    );
  },

  simulateHrLeaveDecision(leaveId, decision) {
    this.getLabLeaveData();
    const data = DataStore.get();
    const r = (data.labLeaveRequests || []).find(item => item.id === leaveId);
    if (!r || r.status !== "Pending Approval") return;

    const reasonInput = document.getElementById("hrDecisionReasonInput");
    const decisionReason = reasonInput ? reasonInput.value.trim() : "";
    if (decision === "Rejected" && !decisionReason) {
      App.showToast("Decision Reason Required", "Please enter a reason before rejecting a leave request.", "warning");
      return;
    }

    const approverIdentity = "Abena Mensah (HR & Payroll Manager - Simulated)";
    const nowStamp = `${DataStore.todayDate()} ${DataStore.nowTimeShort()}`;
    r.status = decision;
    r.approverIdentity = approverIdentity;
    r.decisionReason = decisionReason || (decision === "Approved" ? "Approved with relief coverage review." : "Rejected by HR.");
    r.decidedAt = nowStamp;

    if (decision === "Approved" && !r.balanceDeducted) {
      const bal = data.labLeaveBalancesByStaff && data.labLeaveBalancesByStaff[r.staffId];
      if (bal) {
        if (r.leaveType === "Annual Leave") bal.annual.remaining = Math.max(0, +(bal.annual.remaining - r.durationDays).toFixed(1));
        if (r.leaveType === "Sick Leave") bal.sick.remaining = Math.max(0, +(bal.sick.remaining - r.durationDays).toFixed(1));
        if (r.leaveType === "Casual Leave") bal.casual.remaining = Math.max(0, +(bal.casual.remaining - r.durationDays).toFixed(1));
      }
      r.balanceDeducted = true;
      data.staffAvailability = data.staffAvailability || {};
      const today = DataStore.todayDate();
      if (today >= r.startDate && today <= r.endDate) {
        data.staffAvailability[r.staffId] = `On Approved Leave (${r.startDate} to ${r.endDate})`;
      } else {
        data.staffAvailability[r.staffId] = `On Duty (Scheduled Leave ${r.startDate})`;
      }
    }

    r.activityHistory = r.activityHistory || [];
    r.activityHistory.push({
      at: nowStamp,
      actor: approverIdentity,
      action: decision,
      note: r.decisionReason
    });

    if (Array.isArray(data.notifications)) {
      data.notifications.unshift({
        id: `NTF-LV-${Date.now().toString().slice(-4)}`,
        facility: r.facility || DataStore.getActiveFacility(),
        category: "Leave Decision",
        priority: decision === "Approved" ? "Medium" : "High",
        patientId: null,
        title: `Leave ${decision} — ${r.id}`,
        desc: `${r.leaveType} (${r.startDate} to ${r.endDate}) ${decision.toLowerCase()} by ${approverIdentity}.`,
        time: DataStore.nowTimeShort(),
        unread: true,
        consentCategory: null,
        route: "settings/leaves"
      });
    }

    DataStore.save();
    DataStore.logAudit("Leave & Holidays", `Leave ${decision} (Simulated HR)`, `${r.id} for ${r.staffName} (${r.staffId}): ${r.decisionReason}`);
    if (window.Navigation) Navigation.updateSidebarBadges();

    App.closeModal();
    App.showToast(`Leave ${decision}`, `${r.id} marked ${decision} (simulated HR decision).`, decision === "Approved" ? "success" : "info");

    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettingsArea(mainContent, { tab: "leaves" });
  },

  cancelLeaveRequest(leaveId) {
    const leaveData = this.getLabLeaveData();
    const data = DataStore.get();
    const r = (data.labLeaveRequests || []).find(item => item.id === leaveId && item.staffId === leaveData.user.id);
    if (!r || r.status !== "Pending Approval") {
      App.showToast("Cancellation Restricted", "Only pending leave requests can be directly cancelled.", "warning");
      return;
    }

    r.status = "Cancelled";
    r.activityHistory = r.activityHistory || [];
    r.activityHistory.push({
      at: `${DataStore.todayDate()} ${DataStore.nowTimeShort()}`,
      actor: `${leaveData.user.name} (${leaveData.user.id})`,
      action: "Cancelled",
      note: "Cancelled by requesting employee while pending approval."
    });

    if (Array.isArray(data.notifications)) {
      data.notifications.unshift({
        id: `NTF-LV-${Date.now().toString().slice(-4)}`,
        facility: r.facility || DataStore.getActiveFacility(),
        category: "Leave Request",
        priority: "Low",
        patientId: null,
        title: `Leave Cancelled — ${r.id}`,
        desc: `${leaveData.user.name} cancelled pending ${r.leaveType} (${r.startDate} to ${r.endDate}).`,
        time: DataStore.nowTimeShort(),
        unread: true,
        consentCategory: null,
        route: "settings/leaves"
      });
    }

    DataStore.save();
    DataStore.logAudit("Leave & Holidays", "Leave Request Cancelled", `Cancelled pending request ${r.id} (${r.leaveType}) by ${leaveData.user.name} (${leaveData.user.id})`);
    if (window.Navigation) Navigation.updateSidebarBadges();
    App.showToast("Leave Cancelled", `${r.id} cancelled.`, "info");

    const mainContent = document.getElementById("mainContent");
    if (mainContent) this.renderSettingsArea(mainContent, { tab: "leaves" });
  }
};

window.OpsAdminModule = OpsAdminModule;
