/**
 * TASKS-ALERTS.JS — MODULE 14 (HEALTH ALERTS) & MODULE 15 (ASSIGNED TASKS)
 * Task IDs: CHW-P1-014 & CHW-P1-015
 *
 * Internal tabs: My Tasks | Health Alerts | History
 * - CHW acknowledgement does NOT resolve an alert or stop escalation.
 * - Offline escalations are never shown as delivered.
 */

const TasksAlerts = {
  _tab: "tasks", // tasks | alerts | history
  _taskFilter: "today", // today | upcoming | overdue | inprogress | completed | all
  _taskSearch: "",
  _taskType: "",
  _taskPrio: "",
  _alertFilters: { search: "", category: "", priority: "", status: "" },
  _historyMode: "alerts", // alerts | tasks

  _prioMeta(p) {
    const k = (p || "").toLowerCase();
    if (k === "critical" || k === "urgent") return { cls: "danger", icon: "alert-octagon", label: "Critical" };
    if (k === "high") return { cls: "warning", icon: "alert-triangle", label: "High" };
    if (k === "medium") return { cls: "warning", icon: "alert-circle", label: "Medium" };
    return { cls: "info", icon: "info", label: "Low" };
  },

  _alertStatusPill(s) {
    if (s === "Resolved") return "success";
    if (s === "Escalated") return "danger";
    if (s === "Acknowledged" || s === "In Progress") return "warning";
    return "danger";
  },

  _taskStatusPill(s) {
    if (s === "Completed") return "success";
    if (s === "Unable to Complete" || s === "Cancelled") return "danger";
    if (s === "In Progress" || s === "Reschedule Requested") return "warning";
    return "neutral";
  },

  _pendingFiles: [],

  render(container, tab = "tasks", alertId = "") {
    if (!container) return;
    if (tab === "alert" && alertId) {
      this.renderAlertDetails(container, alertId);
      return;
    }
    if (tab === "task" && alertId) {
      this.renderTaskDetails(container, alertId);
      return;
    }
    if (["tasks", "alerts", "reviews", "history"].includes(tab)) this._tab = tab;

    const criticalAlerts = DataStore.getAlerts().filter(a => a.status !== "Resolved" && (a.priority === "Critical" || a.severity === "Urgent"));
    const esc = DataStore.escapeHtml;

    const emergencyBanner = criticalAlerts.length ? `
      <div class="alert-box danger" style="margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:8px;">
          <i data-lucide="alert-octagon"></i>
          <span><strong>${criticalAlerts.length} Critical Alert(s) Active:</strong> Immediate review required. ${DataStore.isEffectivelyOffline() ? "Offline — call supervisor directly if urgent." : ""}</span>
        </div>
        <button type="button" class="btn btn-danger" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#tasks-alerts/alert/${esc(criticalAlerts[0].id)}'">Open Critical Alert</button>
      </div>
    ` : "";

    let bodyHtml = "";
    if (this._tab === "tasks") bodyHtml = this._renderTasksTab();
    else if (this._tab === "alerts") bodyHtml = this._renderAlertsTab();
    else if (this._tab === "reviews") bodyHtml = this._renderReviewsTab();
    else bodyHtml = this._renderHistoryTab();

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Tasks &amp; Alerts</h1>
            <p class="body-text">Assigned tasks, patient health alerts, and audit history.</p>
          </div>
          <span class="chw-demo-tag">Simulated Routing</span>
        </div>

        ${emergencyBanner}

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'tasks' ? 'active' : ''}" onclick="TasksAlerts.switchTab('tasks')">My Tasks</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'alerts' ? 'active' : ''}" onclick="TasksAlerts.switchTab('alerts')">Health Alerts</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'reviews' ? 'active' : ''}" onclick="TasksAlerts.switchTab('reviews')">Supervisor Review</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'history' ? 'active' : ''}" onclick="TasksAlerts.switchTab('history')">History</button>
        </div>

        ${bodyHtml}
      </div>
    `;

    this._bindEvents(container);
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    window.location.hash = `#tasks-alerts/${tab}`;
  },

  // --------------------------------------------------------------------------
  // 1. MY TASKS (CHW-P1-015)
  // --------------------------------------------------------------------------
  _renderTasksTab() {
    const today = DataStore.todayISO();
    const all = DataStore.getTasks();
    const types = Array.from(new Set(all.map(t => t.taskType || "Task"))).sort();
    const esc = DataStore.escapeHtml;

    const list = all.filter(t => {
      const overdue = DataStore.isTaskOverdue(t);
      if (this._taskFilter === "today" && !(t.dueDate === today && t.status !== "Completed")) return false;
      if (this._taskFilter === "upcoming" && !(t.dueDate > today && t.status !== "Completed")) return false;
      if (this._taskFilter === "overdue" && !overdue) return false;
      if (this._taskFilter === "inprogress" && t.status !== "In Progress") return false;
      if (this._taskFilter === "completed" && t.status !== "Completed") return false;
      if (this._taskType && (t.taskType || "Task") !== this._taskType) return false;
      if (this._taskPrio && t.priority !== this._taskPrio) return false;
      if (this._taskSearch) {
        const q = this._taskSearch.toLowerCase();
        if (!`${t.name} ${t.patientName || ""} ${t.id}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const rows = list.length
      ? list.map(t => {
          const overdue = DataStore.isTaskOverdue(t);
          const pm = this._prioMeta(t.priority);
          return `
            <tr class="${overdue ? 'is-overdue' : ''}">
              <td><strong>${esc(t.name)}</strong><br><span class="secondary-info font-mono">${esc(t.id)}</span></td>
              <td>${esc(t.patientName || "—")}</td>
              <td>${esc(t.taskType || "Task")}</td>
              <td>${esc(t.assignedBy || "Care Team")}</td>
              <td>${esc(t.dueDate)} ${esc(t.dueTime || "")}${overdue ? `<br><span class="chw-pill danger" style="margin-top:3px;">Overdue</span>` : ""}</td>
              <td><span class="chw-pill ${pm.cls}"><i data-lucide="${pm.icon}" style="width:12px; height:12px;"></i>${esc(t.priority)}</span></td>
              <td><span class="chw-pill ${this._taskStatusPill(t.status)}">${esc(t.status)}</span></td>
              <td>
                <div class="chw-visit-actions">
                  <button type="button" class="btn btn-secondary" style="padding:5px 9px; font-size:11.5px;" onclick="window.location.hash='#tasks-alerts/task/${esc(t.id)}'">Details</button>
                  ${t.status !== "Completed" ? `
                    <button type="button" class="btn btn-primary" style="padding:5px 9px; font-size:11.5px;" onclick="TasksAlerts.startTask('${esc(t.id)}')">Start Task</button>
                  ` : `<span class="secondary-info">Done</span>`}
                </div>
              </td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="8"><div class="chw-empty-state"><strong>No tasks match this filter</strong></div></td></tr>`;

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${[["today", "Today"], ["overdue", "Overdue"], ["upcoming", "Upcoming"], ["inprogress", "In Progress"], ["completed", "Completed"], ["all", "All"]].map(([id, lbl]) =>
          `<button type="button" class="btn ${this._taskFilter === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="TasksAlerts.setTaskFilter('${id}')">${lbl}</button>`
        ).join("")}
      </div>
      <div class="chw-filter-bar" style="grid-template-columns: 1.5fr 1fr 1fr;">
        <input type="text" id="taTaskSearch" placeholder="Search patient or task..." value="${esc(this._taskSearch)}">
        <select id="taTaskType"><option value="">All Task Types</option>${types.map(x => `<option value="${esc(x)}" ${this._taskType === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <select id="taTaskPrio"><option value="">All Priorities</option>${["High", "Medium", "Low"].map(p => `<option value="${p}" ${this._taskPrio === p ? "selected" : ""}>${p}</option>`).join("")}</select>
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Task Name</th><th>Patient</th><th>Type</th><th>Assigned By</th><th>Due</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">
        ${list.map(t => `
          <div class="chw-hh-card ${DataStore.isTaskOverdue(t) ? 'is-overdue' : ''}">
            <div class="chw-hh-card-head">
              <div><strong>${esc(t.name)}</strong><div class="secondary-info">${esc(t.patientName)} &bull; ${esc(t.taskType || "Task")}</div></div>
              <span class="chw-pill ${this._taskStatusPill(t.status)}">${esc(t.status)}</span>
            </div>
            <div class="chw-hh-card-meta"><div><strong>Due:</strong> ${esc(t.dueDate)}</div><div><strong>Priority:</strong> ${esc(t.priority)}</div></div>
            ${t.status !== "Completed" ? `<div class="chw-visit-actions"><button type="button" class="btn btn-primary" onclick="TasksAlerts.startTask('${esc(t.id)}')">Start Task</button><button type="button" class="btn btn-secondary" onclick="TasksAlerts.openTaskActionModal('${esc(t.id)}')">Update</button></div>` : ""}
          </div>
        `).join("")}
      </div>
    `;
  },

  setTaskFilter(f) {
    this._taskFilter = f;
    this.render(document.getElementById("mainContent"), "tasks");
  },

  startTask(taskId) {
    const t = DataStore.getTaskById(taskId);
    if (!t) return;
    DataStore.updateTask(taskId, "In Progress", { remarks: "Started from My Tasks." });
    if (t.smartLink) {
      window.location.hash = t.smartLink;
    } else if (t.sourceVisitId) {
      window.location.hash = `#visits/view/${encodeURIComponent(t.sourceVisitId)}`;
    } else if (t.patientId) {
      window.location.hash = `#patients/view/${encodeURIComponent(t.patientId)}`;
    } else {
      this.openTaskActionModal(taskId);
    }
  },

  openTaskActionModal(taskId) {
    const t = DataStore.getTaskById(taskId);
    if (!t) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Update Task — ${t.name}`,
      `
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="tkStatus">Action / Status</label>
          <select id="tkStatus">
            <option value="Completed">Complete Task</option>
            <option value="Unable to Complete">Unable to Complete</option>
            <option value="Reschedule Requested">Request Reschedule</option>
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="tkReason">Reason (required if Unable to Complete)</label>
          <select id="tkReason">
            <option value="">Select reason if unable...</option>
            <option>Patient unavailable</option>
            <option>Patient refused</option>
            <option>Incorrect address</option>
            <option>Equipment unavailable</option>
            <option>Unable to contact</option>
            <option>Requires assistance</option>
            <option>Other</option>
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="tkOutcome">Outcome / Remarks</label>
          <input type="text" id="tkOutcome" placeholder="Required documentation for completion">
        </div>
        <div class="chw-form-field">
          <label for="tkDate">Proposed Follow-up Date (optional)</label>
          <input type="date" id="tkDate">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="TasksAlerts.submitTaskUpdate('${esc(taskId)}')">Save</button>
      `
    );
  },

  submitTaskUpdate(taskId) {
    const status = document.getElementById("tkStatus")?.value || "Completed";
    const unableReason = document.getElementById("tkReason")?.value || "";
    const outcome = (document.getElementById("tkOutcome")?.value || "").trim();
    const followUpDate = document.getElementById("tkDate")?.value || "";
    if (status === "Unable to Complete" && !unableReason) {
      App.showToast("Reason Required", "Please select a reason.", "warning");
      return;
    }
    if (status === "Completed" && !outcome) {
      App.showToast("Documentation Required", "Add a brief outcome note before completing.", "warning");
      return;
    }
    DataStore.updateTask(taskId, status, { outcome, unableReason, followUpDate });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Task Updated", `Task marked ${status}.`, "success");
    this.render(document.getElementById("mainContent"), "tasks");
  },

  // --------------------------------------------------------------------------
  // 2. HEALTH ALERTS (CHW-P1-014)
  // --------------------------------------------------------------------------
  _renderAlertsTab() {
    const f = this._alertFilters;
    const esc = DataStore.escapeHtml;
    let list = DataStore.getAlerts();
    if (f.category) list = list.filter(a => (a.category || a.type) === f.category);
    if (f.priority) list = list.filter(a => (a.priority || a.severity) === f.priority);
    if (f.status) list = list.filter(a => a.status === f.status);
    if (f.search) {
      const q = f.search.toLowerCase();
      list = list.filter(a => `${a.patientName} ${a.title} ${a.detail}`.toLowerCase().includes(q));
    }

    const rows = list.length
      ? list.map(a => {
          const pm = this._prioMeta(a.priority || a.severity);
          return `
            <tr class="${a.priority === 'Critical' && a.status !== 'Resolved' ? 'is-overdue' : ''}">
              <td><strong>${esc(a.patientName)}</strong></td>
              <td>${esc(a.category || a.type)}</td>
              <td style="max-width:240px;">${esc(a.title)}<br><span class="secondary-info">${esc(a.detail)}</span></td>
              <td><span class="chw-pill ${pm.cls}"><i data-lucide="${pm.icon}" style="width:12px; height:12px;"></i>${pm.label}</span></td>
              <td>${esc(a.createdAt)}</td>
              <td><span class="chw-pill ${this._alertStatusPill(a.status)}">${esc(a.status)}</span></td>
              <td><button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#tasks-alerts/alert/${esc(a.id)}'">View Details</button></td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="7"><div class="chw-empty-state"><strong>No alerts match your filters</strong></div></td></tr>`;

    return `
      <div class="chw-filter-bar">
        <input type="text" id="alSearch" placeholder="Search patient or alert..." value="${esc(f.search)}">
        <select id="alCat"><option value="">All Categories</option>${["Abnormal Vitals", "Missed Medication", "Emergency Alerts", "Abnormal Screening Results", "Care Program Concerns", "Overdue Critical Follow-ups"].map(c => `<option value="${c}" ${f.category === c ? "selected" : ""}>${c}</option>`).join("")}</select>
        <select id="alPrio"><option value="">All Priorities</option>${["Critical", "High", "Medium", "Low"].map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        <select id="alStatus"><option value="">All Statuses</option>${["New", "Acknowledged", "In Progress", "Escalated", "Resolved"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Patient</th><th>Alert Type</th><th>Description</th><th>Priority</th><th>Generated</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">
        ${list.map(a => `
          <div class="chw-hh-card ${a.priority === 'Critical' && a.status !== 'Resolved' ? 'is-overdue' : ''}">
            <div class="chw-hh-card-head">
              <div><strong>${esc(a.patientName)}</strong><div class="secondary-info">${esc(a.category || a.type)}</div></div>
              <span class="chw-pill ${this._alertStatusPill(a.status)}">${esc(a.status)}</span>
            </div>
            <div style="font-size:12.5px; margin-bottom:8px;">${esc(a.title)} — ${esc(a.detail)}</div>
            <button type="button" class="btn btn-secondary" style="width:100%;" onclick="window.location.hash='#tasks-alerts/alert/${esc(a.id)}'">View Details</button>
          </div>
        `).join("")}
      </div>
    `;
  },

  renderAlertDetails(container, id) {
    const a = DataStore.getAlertById(id);
    if (!a) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Alert not found</strong><button class="btn btn-secondary" onclick="TasksAlerts.switchTab('alerts')">Back</button></div>`;
      return;
    }
    const pt = a.patientId ? DataStore.getPatientById(a.patientId) : null;
    const pm = this._prioMeta(a.priority || a.severity);
    const esc = DataStore.escapeHtml;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="TasksAlerts.switchTab('alerts')">
              <i data-lucide="arrow-left"></i><span>Back to Health Alerts</span>
            </button>
            <h1 class="page-heading">${esc(a.title)}</h1>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              <span class="chw-pill ${pm.cls}"><i data-lucide="${pm.icon}" style="width:12px; height:12px;"></i>${pm.label}</span>
              <span class="chw-pill ${this._alertStatusPill(a.status)}">${esc(a.status)}</span>
              <span class="chw-pill neutral">${esc(a.category || a.type)}</span>
            </div>
          </div>
          <div class="chw-visit-actions">
            ${a.status !== "Resolved" ? `
              <button type="button" class="btn btn-secondary" onclick="TasksAlerts.ack('${esc(a.id)}')">Acknowledge</button>
              <button type="button" class="btn btn-danger" onclick="TasksAlerts.openEscalateModal('${esc(a.id)}')">Escalate</button>
            ` : ""}
          </div>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-form-grid">
            <div class="chw-info-tile"><div class="label">Patient</div><div class="value">${esc(a.patientName)}</div><div class="sub font-mono">${esc(a.patientId || "—")} ${pt ? `&bull; ${esc(pt.dobOrAge)} / ${esc(pt.gender)}` : ""}</div></div>
            <div class="chw-info-tile"><div class="label">Contact &amp; Household</div><div class="value">${esc(pt?.mobile || "—")}</div><div class="sub">Household: ${esc(a.householdId || pt?.householdId || "—")}</div></div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Triggering Observation / Reading</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(a.trigger || a.detail)}</div></div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Approved Recommended Actions</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(a.recommendedActions || "Review patient status and escalate to assigned healthcare team if needed.")}</div></div>
          </div>
          <div class="chw-visit-actions" style="margin-top:12px; padding-top:12px; border-top:1px solid var(--border-color);">
            ${pt?.mobile ? `<a class="btn btn-secondary" href="tel:${esc(pt.mobile)}">Call Patient</a>` : ""}
            ${a.patientId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#patients/view/${esc(a.patientId)}'">View Patient</button>` : ""}
            ${a.patientId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#health-checks/vitals/${esc(a.patientId)}'">Recheck Vitals</button>` : ""}
            ${a.patientId ? `<button type="button" class="btn btn-secondary" onclick="Referrals.startNew('${esc(a.patientId)}', 'From Alert ${esc(a.id)}')">Create Referral</button>` : ""}
            ${a.status !== "Resolved" ? `<button type="button" class="btn btn-secondary" onclick="TasksAlerts.openActionModal('${esc(a.id)}')">Record Action Taken</button>` : ""}
            ${a.status !== "Resolved" ? `<button type="button" class="btn btn-secondary" onclick="TasksAlerts.openResolveModal('${esc(a.id)}')">Resolve (Authorized)</button>` : ""}
          </div>
        </div>

        <div class="chw-settings-panel">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Audit &amp; Escalation History</h2>
          ${(a.history || []).map(h => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(h.action)}</div>
                <div class="chw-list-meta">${esc(h.detail)}</div>
                <div class="secondary-info">${esc(h.timestamp)} &bull; ${esc(h.by)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  ack(alertId) {
    DataStore.acknowledgeAlert(alertId);
    App.updateSyncUI();
    App.showToast("Acknowledged", "Alert acknowledged (remains active until authorized resolution).", "info");
    this.renderAlertDetails(document.getElementById("mainContent"), alertId);
  },

  openActionModal(alertId) {
    const esc = DataStore.escapeHtml;
    App.openModal("Record Action Taken", `<div class="chw-form-field"><label for="alActInp">Action Details *</label><input type="text" id="alActInp" placeholder="Describe action taken"></div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="TasksAlerts.submitAction('${esc(alertId)}')">Save</button>`);
  },

  submitAction(alertId) {
    const text = (document.getElementById("alActInp")?.value || "").trim();
    if (!text) return;
    DataStore.recordAlertAction(alertId, text);
    App.closeModal();
    App.updateSyncUI();
    this.renderAlertDetails(document.getElementById("mainContent"), alertId);
  },

  openEscalateModal(alertId) {
    const offline = DataStore.isEffectivelyOffline();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Escalate Alert",
      `
      ${offline ? `<div class="alert-box danger" style="margin-bottom:10px;"><i data-lucide="wifi-off"></i><span><strong>Offline:</strong> Escalation will be queued and <strong>not delivered</strong> yet. Call supervisor directly if urgent.</span></div>` : ""}
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="aeRecip">Receiving Team</label><select id="aeRecip"><option>Dr. Rajesh Kulkarni (Assigned Supervisor)</option><option>Medora Triage Team</option><option>On-Call Nurse Desk</option></select></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="aeRemarks">Remarks *</label><input type="text" id="aeRemarks" placeholder="Supporting observations"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-danger" onclick="TasksAlerts.confirmEscalate('${esc(alertId)}')">Submit Escalation</button>`
    );
  },

  confirmEscalate(alertId) {
    const recipient = document.getElementById("aeRecip")?.value || "Supervisor";
    const remarks = (document.getElementById("aeRemarks")?.value || "").trim();
    if (!remarks) { App.showToast("Remarks Required", "Add brief observations.", "warning"); return; }
    const res = DataStore.escalateAlert(alertId, { recipient, remarks });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Escalation Updated", res.deliveryStatus, res.deliveryStatus.includes("Offline") ? "warning" : "success");
    this.renderAlertDetails(document.getElementById("mainContent"), alertId);
  },

  openResolveModal(alertId) {
    const esc = DataStore.escapeHtml;
    App.openModal("Resolve Alert (Authorized Users)", `<div class="chw-form-field"><label for="arRemarks">Resolution Remarks *</label><input type="text" id="arRemarks" placeholder="Required resolution summary"></div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="TasksAlerts.confirmResolve('${esc(alertId)}')">Resolve</button>`);
  },

  confirmResolve(alertId) {
    const remarks = (document.getElementById("arRemarks")?.value || "").trim();
    if (!remarks) { App.showToast("Remarks Required", "Resolution remarks are required.", "warning"); return; }
    DataStore.resolveAlert(alertId, remarks);
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Resolved", "Alert marked Resolved with audit log.", "success");
    this.renderAlertDetails(document.getElementById("mainContent"), alertId);
  },

  // --------------------------------------------------------------------------
  // 3. HISTORY TAB (SEPARATE TASK / ALERT FILTER)
  // --------------------------------------------------------------------------
  _renderHistoryTab() {
    const esc = DataStore.escapeHtml;
    const isAlerts = this._historyMode === "alerts";
    const items = isAlerts
      ? DataStore.getAlerts().flatMap(a => (a.history || []).map(h => ({ who: a.patientName, title: a.title, action: h.action, detail: h.detail, time: h.timestamp, by: h.by })))
      : DataStore.getTasks().flatMap(t => (t.history || []).map(h => ({ who: t.patientName, title: t.name, action: h.action, detail: h.detail, time: h.timestamp, by: h.by })));

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        <button type="button" class="btn ${isAlerts ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 12px; font-size:12px;" onclick="TasksAlerts.setHistoryMode('alerts')">Alert History</button>
        <button type="button" class="btn ${!isAlerts ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 12px; font-size:12px;" onclick="TasksAlerts.setHistoryMode('tasks')">Task History</button>
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Patient</th><th>Item</th><th>Event</th><th>Details</th><th>Time</th><th>By</th></tr></thead>
          <tbody>
            ${items.length ? items.map(x => `<tr><td>${esc(x.who)}</td><td>${esc(x.title)}</td><td><strong>${esc(x.action)}</strong></td><td>${esc(x.detail)}</td><td>${esc(x.time)}</td><td>${esc(x.by)}</td></tr>`).join("") : `<tr><td colspan="6"><div class="chw-empty-state"><strong>No history entries yet</strong></div></td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  },

  setHistoryMode(m) {
    this._historyMode = m;
    this.render(document.getElementById("mainContent"), "history");
  },

  // --------------------------------------------------------------------------
  // 4. TASK DETAILS, PROGRESS UPDATES, COMMENTS & ATTACHMENTS (CHW-P1-016)
  // --------------------------------------------------------------------------
  renderTaskDetails(container, taskId) {
    const t = DataStore.getTaskById(taskId);
    if (!t) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Task not found</strong><button class="btn btn-secondary" onclick="TasksAlerts.switchTab('tasks')">Back</button></div>`;
      return;
    }
    const esc = DataStore.escapeHtml;
    const dp = t.draftProgress || {};
    const overdue = DataStore.isTaskOverdue(t);

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="TasksAlerts.switchTab('tasks')">
              <i data-lucide="arrow-left"></i><span>Back to My Tasks</span>
            </button>
            <h1 class="page-heading">${esc(t.name)}</h1>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              <span class="font-mono secondary-info">${esc(t.id)}</span>
              <span class="chw-pill ${this._taskStatusPill(t.status)}">${esc(t.status)}</span>
              ${overdue ? `<span class="chw-pill danger">Overdue</span>` : ""}
              <span class="chw-pill ${t.syncStatus === 'Pending Sync' ? 'warning' : 'success'}">${esc(t.syncStatus || 'Synced')}</span>
            </div>
          </div>
          <div class="chw-visit-actions">
            ${t.patientId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#patients/view/${esc(t.patientId)}'">View Patient</button>` : ""}
            ${t.status !== "Completed" ? `<button type="button" class="btn btn-primary" onclick="TasksAlerts.startTask('${esc(t.id)}')">Start Task</button>` : ""}
          </div>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-form-grid">
            <div class="chw-info-tile"><div class="label">Patient</div><div class="value">${esc(t.patientName || "—")}</div><div class="sub font-mono">${esc(t.patientId || "—")}</div></div>
            <div class="chw-info-tile"><div class="label">Assigned By &amp; Due</div><div class="value">${esc(t.assignedBy || "Care Team")}</div><div class="sub">Due: ${esc(t.dueDate)} ${esc(t.dueTime || "")}</div></div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Instructions</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(t.instructions || "Complete assigned task and record progress below.")}</div></div>
          </div>
        </div>

        ${t.status !== "Completed" ? `
          <div class="chw-settings-panel" style="margin-bottom:14px;">
            <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Update Progress</h2>
            <div class="chw-form-grid">
              <div class="chw-form-field">
                <label for="tpStatus">Updated Status</label>
                <select id="tpStatus">
                  ${["In Progress", "Assigned", "Unable to Complete", "Reschedule Requested", "Completed"].map(s => `<option value="${s}" ${(dp.status || t.status) === s ? "selected" : ""}>${s}</option>`).join("")}
                </select>
              </div>
              <div class="chw-form-field">
                <label for="tpFollowDate">Follow-up Date (optional)</label>
                <input type="date" id="tpFollowDate" value="${esc(dp.followUpDate || "")}">
              </div>
              <div class="chw-form-field" style="grid-column:1 / -1;">
                <label for="tpWork">Work Completed *</label>
                <input type="text" id="tpWork" value="${esc(dp.workCompleted || "")}" placeholder="What was completed?">
              </div>
              <div class="chw-form-field">
                <label for="tpObs">Observations</label>
                <input type="text" id="tpObs" value="${esc(dp.observations || "")}" placeholder="Optional">
              </div>
              <div class="chw-form-field">
                <label for="tpDiff">Difficulties Encountered</label>
                <input type="text" id="tpDiff" value="${esc(dp.difficulties || "")}" placeholder="Optional">
              </div>
              <div class="chw-form-field" style="grid-column:1 / -1;">
                <label for="tpNext">Next Action</label>
                <input type="text" id="tpNext" value="${esc(dp.nextAction || "")}" placeholder="Optional">
              </div>
              <div class="chw-form-field" style="grid-column:1 / -1;">
                <label for="tpFiles">Attachments (JPG, PNG, PDF — max 5MB each)</label>
                <input type="file" id="tpFiles" accept="image/jpeg,image/png,application/pdf" capture="environment" multiple>
                <div id="tpFileList" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
                  ${this._pendingFiles.map((f, i) => `
                    <span class="chw-pill neutral">${esc(f.name)} (${Math.round(f.size / 1024)} KB)
                      <button type="button" style="border:none; background:none; cursor:pointer; font-weight:700;" onclick="TasksAlerts.removePendingFile(${i}, '${esc(t.id)}')">&times;</button>
                    </span>
                  `).join("")}
                </div>
                <label class="checkbox-label" style="margin-top:6px;"><input type="checkbox" id="tpConsent"><span>I confirm patient consent/authorization for any attached photo or document.</span></label>
              </div>
            </div>
            <div class="chw-wizard-footer">
              <button type="button" class="btn btn-secondary" onclick="TasksAlerts.submitProgress('${esc(t.id)}', true)">Save Draft</button>
              <div class="chw-visit-actions">
                <button type="button" class="btn btn-secondary" onclick="TasksAlerts.submitProgress('${esc(t.id)}', false, false)">Save Progress</button>
                <button type="button" class="btn btn-primary" onclick="TasksAlerts.submitProgress('${esc(t.id)}', false, true)">Complete Task</button>
              </div>
            </div>
          </div>
        ` : ""}

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Comments &amp; Activity Updates</h2>
          <div style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
            <input type="text" id="tcInput" class="chw-input no-icon" style="flex:1; min-width:200px;" placeholder="Add a comment or reply...">
            <button type="button" class="btn btn-primary" onclick="TasksAlerts.postComment('${esc(t.id)}')">Post</button>
          </div>
          ${(t.comments || []).length ? (t.comments || []).map(c => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(c.author)} <span class="secondary-info">(${esc(c.role)})</span></div>
                <div class="chw-list-meta">${esc(c.text)}</div>
                <div class="secondary-info">${esc(c.timestamp)} &bull; ${esc(c.syncStatus)}</div>
              </div>
            </div>
          `).join("") : `<div class="secondary-info">No comments yet.</div>`}
        </div>

        <div class="chw-settings-panel">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Task Activity Timeline</h2>
          ${(t.history || []).length ? (t.history || []).map(h => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(h.action)}</div>
                <div class="chw-list-meta">${esc(h.detail)}</div>
                <div class="secondary-info">${esc(h.timestamp)} &bull; ${esc(h.by)}</div>
              </div>
            </div>
          `).join("") : `<div class="secondary-info">No activity recorded yet.</div>`}
        </div>
      </div>
    `;

    document.getElementById("tpFiles")?.addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      const allowed = ["image/jpeg", "image/png", "application/pdf"];
      Consent.requestPhotoConsent({
        patientId: t.patientId || "",
        patientName: t.patientName || "Patient",
        purpose: "Follow-up evidence",
        onGiven: () => {
          files.forEach(file => {
            if (!allowed.includes(file.type)) {
              App.showToast("Invalid File", `${file.name} must be JPG, PNG, or PDF.`, "warning");
              return;
            }
            if (file.size > 5 * 1024 * 1024) {
              App.showToast("File Too Large", `${file.name} exceeds the 5MB limit.`, "warning");
              return;
            }
            if (!this._pendingFiles.some(x => x.name === file.name && x.size === file.size)) {
              this._pendingFiles.push({ name: file.name, type: file.type, size: file.size });
            }
          });
          this.renderTaskDetails(container, taskId);
        },
        onDeclined: () => {
          e.target.value = "";
        }
      });
    });

    if (window.lucide) lucide.createIcons();
  },

  removePendingFile(idx, taskId) {
    this._pendingFiles.splice(idx, 1);
    this.renderTaskDetails(document.getElementById("mainContent"), taskId);
  },

  submitProgress(taskId, isDraft, forceComplete = false) {
    const workCompleted = (document.getElementById("tpWork")?.value || "").trim();
    const status = forceComplete ? "Completed" : (document.getElementById("tpStatus")?.value || "In Progress");
    if (!isDraft && !workCompleted) {
      App.showToast("Documentation Required", "Please describe the work completed.", "warning");
      return;
    }
    if (this._pendingFiles.length > 0 && !document.getElementById("tpConsent")?.checked) {
      App.showToast("Consent Required", "Confirm patient consent/authorization for attached files.", "warning");
      return;
    }
    DataStore.saveTaskProgress(taskId, {
      status,
      workCompleted,
      observations: (document.getElementById("tpObs")?.value || "").trim(),
      difficulties: (document.getElementById("tpDiff")?.value || "").trim(),
      nextAction: (document.getElementById("tpNext")?.value || "").trim(),
      followUpDate: document.getElementById("tpFollowDate")?.value || "",
      attachments: this._pendingFiles.slice(),
      isDraft
    });
    if (!isDraft) this._pendingFiles = [];
    App.updateSyncUI();
    App.showToast(isDraft ? "Draft Saved" : (status === "Completed" ? "Task Completed" : "Progress Saved"), "Task timeline updated.", "success");
    this.renderTaskDetails(document.getElementById("mainContent"), taskId);
  },

  postComment(taskId) {
    const inp = document.getElementById("tcInput");
    const text = (inp?.value || "").trim();
    if (!text) return;
    DataStore.addTaskComment(taskId, { text });
    if (inp) inp.value = "";
    App.updateSyncUI();
    App.showToast("Comment Posted", "Added to task conversation.", "success");
    this.renderTaskDetails(document.getElementById("mainContent"), taskId);
  },

  // --------------------------------------------------------------------------
  // 5. SUPERVISOR REVIEW TAB (CHW-P1-027)
  // --------------------------------------------------------------------------
  _reviewFilter: "all",

  _renderReviewsTab() {
    const all = DataStore.getSupervisorReviews();
    const esc = DataStore.escapeHtml;
    const list = all.filter(r => {
      if (this._reviewFilter === "pending") return ["Pending Review", "Pending Sync", "Resubmitted"].includes(r.status);
      if (this._reviewFilter === "approved") return r.status === "Approved";
      if (this._reviewFilter === "correction") return r.status === "Correction Required";
      if (this._reviewFilter === "rejected") return r.status === "Rejected";
      return true;
    });

    const pillCls = (s) => s === "Approved" ? "success" : (s === "Rejected" || s === "Correction Required" ? "danger" : "warning");

    return `
      <div class="alert-box info" style="margin-bottom:12px;">
        <i data-lucide="info"></i>
        <span>Supervisor review never delays emergency alerts, urgent referrals, or required escalations. CHWs cannot approve their own submissions.</span>
      </div>
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${[["all", "All"], ["pending", "Pending"], ["approved", "Approved"], ["correction", "Correction Required"], ["rejected", "Rejected"]].map(([id, lbl]) =>
          `<button type="button" class="btn ${this._reviewFilter === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="TasksAlerts._reviewFilter='${id}'; TasksAlerts.render(document.getElementById('mainContent'), 'reviews');">${lbl}</button>`
        ).join("")}
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Activity ID</th><th>Patient</th><th>Type</th><th>Submitted</th><th>Supervisor</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead>
          <tbody>
            ${list.length ? list.map(r => `
              <tr>
                <td class="font-mono" style="font-size:12px;">${esc(r.activityId)}</td>
                <td><strong>${esc(r.patientName)}</strong></td>
                <td>${esc(r.activityType)}</td>
                <td>${esc(r.submittedDate)}</td>
                <td>${esc(r.supervisorName)}</td>
                <td><span class="chw-pill ${pillCls(r.status)}">${esc(r.status)}</span></td>
                <td style="max-width:200px;">${esc(r.supervisorRemarks || "—")}</td>
                <td>
                  ${r.status === "Correction Required" || r.status === "Rejected"
                    ? `<button type="button" class="btn btn-primary" style="padding:4px 9px; font-size:11.5px;" onclick="TasksAlerts.openResubmitReviewModal('${esc(r.id)}')">Edit &amp; Resubmit</button>`
                    : `<button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="TasksAlerts.viewReviewDetails('${esc(r.id)}')">View Details</button>`}
                </td>
              </tr>
            `).join("") : `<tr><td colspan="8"><div class="chw-empty-state"><strong>No review submissions found</strong></div></td></tr>`}
          </tbody>
        </table>
      </div>
    `;
  },

  viewReviewDetails(reviewId) {
    const r = DataStore.getSupervisorReviews().find(x => x.id === reviewId);
    if (!r) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Review Details — ${r.id}`,
      `<div class="chw-form-grid" style="font-size:13px;">
        <div><div class="secondary-info">Original</div><div>${esc(r.originalSummary)}</div></div>
        <div><div class="secondary-info">Updated</div><div>${esc(r.updatedSummary)}</div></div>
        <div style="grid-column:1 / -1;"><div class="secondary-info">Supervisor Remarks</div><strong>${esc(r.supervisorRemarks || "—")}</strong></div>
        <div style="grid-column:1 / -1;"><div class="secondary-info">Version</div>v${r.version || 1} &bull; Status: <strong>${esc(r.status)}</strong></div>
      </div>`,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  openResubmitReviewModal(reviewId) {
    const r = DataStore.getSupervisorReviews().find(x => x.id === reviewId);
    if (!r) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Edit & Resubmit for Supervisor Review",
      `
      <div class="alert-box warning" style="margin-bottom:10px;"><i data-lucide="alert-circle"></i><span><strong>Supervisor Remarks:</strong> ${esc(r.supervisorRemarks)}</span></div>
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="srUpd">Updated Information *</label><input type="text" id="srUpd" value="${esc(r.updatedSummary)}"></div>
        <div class="chw-form-field" style="grid-column:1 / -1;"><label for="srCmt">CHW Comments</label><input type="text" id="srCmt" value="${esc(r.comments || "")}"></div>
      </div>`,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button class="btn btn-primary" onclick="TasksAlerts.confirmResubmitReview('${esc(reviewId)}')">Resubmit</button>`
    );
  },

  confirmResubmitReview(reviewId) {
    const upd = (document.getElementById("srUpd")?.value || "").trim();
    const cmt = (document.getElementById("srCmt")?.value || "").trim();
    if (!upd) return;
    DataStore.resubmitSupervisorReview(reviewId, { updatedSummary: upd, comments: cmt });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Resubmitted", "Original submission preserved and sent back to supervisor (simulated).", "success");
    this.render(document.getElementById("mainContent"), "reviews");
  },

  _bindEvents(container) {
    document.getElementById("taTaskSearch")?.addEventListener("input", (e) => { this._taskSearch = e.target.value; this.render(container, "tasks"); });
    document.getElementById("taTaskType")?.addEventListener("change", (e) => { this._taskType = e.target.value; this.render(container, "tasks"); });
    document.getElementById("taTaskPrio")?.addEventListener("change", (e) => { this._taskPrio = e.target.value; this.render(container, "tasks"); });
    document.getElementById("alSearch")?.addEventListener("input", (e) => { this._alertFilters.search = e.target.value; this.render(container, "alerts"); });
    document.getElementById("alCat")?.addEventListener("change", (e) => { this._alertFilters.category = e.target.value; this.render(container, "alerts"); });
    document.getElementById("alPrio")?.addEventListener("change", (e) => { this._alertFilters.priority = e.target.value; this.render(container, "alerts"); });
    document.getElementById("alStatus")?.addEventListener("change", (e) => { this._alertFilters.status = e.target.value; this.render(container, "alerts"); });
  }
};

window.TasksAlerts = TasksAlerts;
