/**
 * TASKS-MGMT.JS — DLEAD-P1-004: TASK MANAGEMENT
 * Internal tabs: All Tasks | Assigned by Me | Escalated | Completed
 * No KPI cards inside Tasks module.
 */

const TasksMgmtModule = {
  _tab: "all", // all | assigned-by-me | escalated | completed
  _search: "",
  _staffFilter: "All",
  _priorityFilter: "All",
  _statusFilter: "All",
  _dateFrom: "",
  _dateTo: "",

  CATEGORIES: [
    "Clinical Operations",
    "Staffing & Coverage",
    "Equipment & Safety",
    "Queue & Patient Flow",
    "Documentation & Compliance"
  ],

  ESCALATION_RECIPIENTS: [
    "Medical Director",
    "Clinical Safety Lead",
    "Hospital Administration",
    "Biomedical Engineering",
    "Nursing Supervisor"
  ],

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["all", "assigned-by-me", "escalated", "completed"].includes(params.tab)) {
      this._tab = params.tab;
    }

    const dept = DataStore.getAssignedDepartment();
    const tabs = [
      { id: "all", label: "All Tasks" },
      { id: "assigned-by-me", label: "Assigned by Me" },
      { id: "escalated", label: "Escalated" },
      { id: "completed", label: "Completed" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <h1>Tasks</h1>
          <p>
            ${this._esc(dept)} &bull; Assign, track, reassign, and escalate department tasks
          </p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
            <i data-lucide="arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary" onclick="TasksMgmtModule.openAssignTaskModal()">
            <i data-lucide="plus"></i> Assign Task
          </button>
        </div>
      </div>

      <div class="dl-tabs-bar">
        ${tabs.map(t => `
          <button type="button" class="cp-pill ${this._tab === t.id ? "active" : ""}" onclick="TasksMgmtModule.switchTab('${t.id}')">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div id="tasksMgmtBody">
        ${this._renderTaskTableCard()}
      </div>
    `;
  },

  switchTab(tabId) {
    this._tab = tabId;
    this.render(document.getElementById("mainContent"), { tab: tabId });
    if (window.lucide) lucide.createIcons();
  },

  _renderTaskTableCard() {
    const data = SharedService.get();
    const employees = SharedService.getEmployees().filter(e => e.active);
    const prof = DataStore.getProfile();
    const q = this._search.trim().toLowerCase();

    const filtered = (data.tasks || []).filter(t => {
      if (this._tab === "assigned-by-me" && !String(t.assignedBy || "").includes(prof.id)) return false;
      if (this._tab === "escalated" && !t.escalated) return false;
      if (this._tab === "completed" && t.status !== "Completed") return false;

      if (q && !t.taskName.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q) && !t.assignedStaff.toLowerCase().includes(q)) return false;
      if (this._staffFilter !== "All" && t.assignedStaffId !== this._staffFilter) return false;
      if (this._priorityFilter !== "All" && t.priority !== this._priorityFilter) return false;
      if (this._statusFilter !== "All" && t.status !== this._statusFilter) return false;
      if (this._dateFrom && t.dueDate < this._dateFrom) return false;
      if (this._dateTo && t.dueDate > this._dateTo) return false;
      return true;
    });

    return `
      <div class="portal-card">
        <div style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; background:var(--bg-surface-secondary);">
          <input type="text" class="form-control" placeholder="Search task or ID..." value="${this._esc(this._search)}" oninput="TasksMgmtModule.updateFilter('search', this.value)">
          <select class="form-control" onchange="TasksMgmtModule.updateFilter('staff', this.value)">
            <option value="All">Staff: All</option>
            ${employees.map(e => `<option value="${e.id}" ${this._staffFilter === e.id ? "selected" : ""}>${this._esc(e.name)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="TasksMgmtModule.updateFilter('priority', this.value)">
            ${["All", "Low", "Normal", "High", "Urgent"].map(p => `<option value="${p}" ${this._priorityFilter === p ? "selected" : ""}>Priority: ${p}</option>`).join("")}
          </select>
          <select class="form-control" onchange="TasksMgmtModule.updateFilter('status', this.value)">
            ${["All", "Assigned", "In Progress", "Completed", "On Hold", "Cancelled"].map(s => `<option value="${s}" ${this._statusFilter === s ? "selected" : ""}>Status: ${s}</option>`).join("")}
          </select>
          <input type="date" class="form-control" title="Due from" value="${this._dateFrom}" onchange="TasksMgmtModule.updateFilter('dateFrom', this.value)">
          <input type="date" class="form-control" title="Due to" value="${this._dateTo}" onchange="TasksMgmtModule.updateFilter('dateTo', this.value)">
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Task ID</th>
                  <th style="padding:10px 12px;">Task Name</th>
                  <th style="padding:10px 12px;">Assigned To</th>
                  <th style="padding:10px 12px;">Priority</th>
                  <th style="padding:10px 12px;">Due Date &amp; Time</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:26px; color:var(--text-muted);">No tasks match the selected filters.</td></tr>
                ` : filtered.map(t => {
                  const overdue = SharedService.isTaskOverdue(t);
                  return `
                    <tr class="${overdue ? "dl-row-delayed" : ""}" style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(t.id)}</td>
                      <td style="padding:10px 12px;">
                        <div style="font-weight:600; color:var(--text-primary);">${this._esc(t.taskName)}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">
                          ${this._esc(t.category)} &bull; ${this._esc(t.wardArea)}
                          ${t.escalated ? ` &bull; <strong style="color:#B91C1C;">Escalated</strong>` : ""}
                        </div>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(t.assignedStaff)}</td>
                      <td style="padding:10px 12px;">
                        <span style="font-size:11px; font-weight:600; padding:2px 7px; border-radius:4px; ${t.priority === 'Urgent' ? 'background:#FEE2E2; color:#B91C1C;' : t.priority === 'High' ? 'background:#FEF3C7; color:#92400E;' : 'background:#F3F4F6; color:#374151;'}">${this._esc(t.priority)}</span>
                      </td>
                      <td style="padding:10px 12px; white-space:nowrap;">
                        ${this._esc(t.dueDate)} ${this._esc(t.dueTime)}
                        ${overdue ? `<div style="font-size:10.5px; font-weight:700; color:#B91C1C;">OVERDUE</div>` : ""}
                      </td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${t.status === 'Completed' ? 'dl-shift-general' : t.status === 'Cancelled' ? 'dl-shift-off' : t.status === 'On Hold' ? 'dl-shift-evening' : 'dl-shift-morning'}">${this._esc(t.status)}</span>
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="TasksMgmtModule.viewTaskDetails('${t.id}')">View Details</button>
                          ${!["Completed", "Cancelled"].includes(t.status) ? `
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksMgmtModule.openEditTaskModal('${t.id}')">Edit</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksMgmtModule.openReassignModal('${t.id}')">Reassign</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksMgmtModule.openEscalateModal('${t.id}')">Escalate</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="TasksMgmtModule.openUpdateStatusModal('${t.id}')">Update Status</button>
                            <button type="button" class="btn btn-sm btn-primary" onclick="TasksMgmtModule.markCompleted('${t.id}')">Mark Completed</button>
                            <button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C;" onclick="TasksMgmtModule.cancelTask('${t.id}')">Cancel</button>
                          ` : ""}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  updateFilter(key, val) {
    if (key === "search") this._search = val;
    if (key === "staff") this._staffFilter = val;
    if (key === "priority") this._priorityFilter = val;
    if (key === "status") this._statusFilter = val;
    if (key === "dateFrom") this._dateFrom = val;
    if (key === "dateTo") this._dateTo = val;
    const body = document.getElementById("tasksMgmtBody");
    if (body) body.innerHTML = this._renderTaskTableCard();
    if (window.lucide) lucide.createIcons();
  },

  openAssignTaskModal(existingTask = null) {
    const employees = SharedService.getEmployees().filter(e => e.active);
    const today = SharedService.todayIso();
    const isEdit = Boolean(existingTask);
    const t = existingTask || {};

    App.openModal(
      isEdit ? `Edit Task — ${t.id}` : "Assign New Task",
      `
      <div id="taskFormError"></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Task Title *</label>
          <input type="text" id="tfTitle" class="form-control" placeholder="e.g. Check Telemetry Bay 1 monitors" value="${this._esc(t.taskName || "")}">
        </div>
        <div class="form-group">
          <label>Task Category *</label>
          <select id="tfCategory" class="form-control">
            ${this.CATEGORIES.map(c => `<option value="${this._esc(c)}" ${t.category === c ? "selected" : ""}>${this._esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Ward / Working Area *</label>
          <select id="tfArea" class="form-control">
            ${SharedService.DEPARTMENT_AREAS.map(a => `<option value="${this._esc(a)}" ${t.wardArea === a ? "selected" : ""}>${this._esc(a)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Assigned Staff * (Searchable)</label>
          <input type="text" class="form-control" placeholder="Filter staff list..." oninput="TasksMgmtModule.filterSelectOptions('tfStaffId', this.value)" style="margin-bottom:6px;">
          <select id="tfStaffId" class="form-control" ${isEdit ? "disabled" : ""}>
            ${employees.map(e => `<option value="${e.id}" ${t.assignedStaffId === e.id ? "selected" : ""}>${this._esc(e.name)} — ${this._esc(e.designation)} (${this._esc(e.assignedArea)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Priority *</label>
          <select id="tfPriority" class="form-control">
            ${["Low", "Normal", "High", "Urgent"].map(p => `<option value="${p}" ${(t.priority || "Normal") === p ? "selected" : ""}>${p}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Related Patient (Optional, Consent-Scoped)</label>
          <input type="text" id="tfPatient" class="form-control" placeholder="Token / Name if authorized" value="${this._esc(t.relatedPatient || "")}">
        </div>
        <div class="form-group">
          <label>Due Date *</label>
          <input type="date" id="tfDueDate" class="form-control" value="${t.dueDate || today}">
        </div>
        <div class="form-group">
          <label>Due Time *</label>
          <input type="time" id="tfDueTime" class="form-control" value="${t.dueTime || "16:00"}">
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Description</label>
          <textarea id="tfDesc" class="form-control" rows="2">${this._esc(t.description || "")}</textarea>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Instructions</label>
          <input type="text" id="tfInstructions" class="form-control" placeholder="Optional step-by-step instructions" value="${this._esc(t.instructions || "")}">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="TasksMgmtModule.submitTaskForm('${isEdit ? t.id : ""}')">
          ${isEdit ? "Save Changes" : "Confirm Assignment"}
        </button>
      `
    );
  },

  filterSelectOptions(selectId, query) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const q = String(query || "").trim().toLowerCase();
    Array.from(sel.options).forEach(opt => {
      opt.hidden = q && !opt.text.toLowerCase().includes(q);
    });
  },

  openEditTaskModal(taskId) {
    const t = SharedService.get().tasks.find(x => x.id === taskId);
    if (t) this.openAssignTaskModal(t);
  },

  submitTaskForm(editId = "") {
    const taskName = (document.getElementById("tfTitle")?.value || "").trim();
    const category = document.getElementById("tfCategory")?.value;
    const wardArea = document.getElementById("tfArea")?.value;
    const assignedStaffId = document.getElementById("tfStaffId")?.value;
    const priority = document.getElementById("tfPriority")?.value;
    const relatedPatient = (document.getElementById("tfPatient")?.value || "").trim();
    const dueDate = document.getElementById("tfDueDate")?.value;
    const dueTime = document.getElementById("tfDueTime")?.value;
    const description = (document.getElementById("tfDesc")?.value || "").trim();
    const instructions = (document.getElementById("tfInstructions")?.value || "").trim();

    if (!taskName || !dueDate || !dueTime) {
      const err = document.getElementById("taskFormError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>Task title, due date, and due time are required.</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    const res = editId
      ? SharedService.updateTask(editId, { taskName, category, wardArea, priority, relatedPatient, dueDate, dueTime, description, instructions })
      : SharedService.createTask({ taskName, category, wardArea, assignedStaffId, priority, relatedPatient, dueDate, dueTime, description, instructions });

    if (!res.ok) {
      const err = document.getElementById("taskFormError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    App.closeModal();
    App.showToast(editId ? "Task Updated" : "Task Assigned", `Task ${editId ? "updated" : "assigned"} and synced to staff portal.`, "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  openReassignModal(taskId) {
    const t = SharedService.get().tasks.find(x => x.id === taskId);
    if (!t) return;
    const candidates = SharedService.getEmployees().filter(e => e.active && e.id !== t.assignedStaffId);

    App.openModal(
      `Reassign Task — ${t.id}`,
      `
      <div id="reassignError"></div>
      <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:12px;">
        Current Assignee: <strong>${this._esc(t.assignedStaff)}</strong>. Both previous and new assignees will be notified.
      </p>
      <div class="form-group">
        <label>Replacement Staff *</label>
        <select id="raStaffId" class="form-control">
          ${candidates.map(e => `<option value="${e.id}">${this._esc(e.name)} (${this._esc(e.designation)})</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Reason for Reassignment *</label>
        <textarea id="raReason" class="form-control" rows="2" placeholder="Enter reason..."></textarea>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="TasksMgmtModule.submitReassign('${t.id}')">Confirm Reassignment</button>
      `
    );
  },

  submitReassign(taskId) {
    const newId = document.getElementById("raStaffId")?.value;
    const reason = document.getElementById("raReason")?.value || "";
    const res = SharedService.reassignTask(taskId, newId, reason);
    if (!res.ok) {
      const err = document.getElementById("reassignError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }
    App.closeModal();
    App.showToast("Task Reassigned", "Previous and new assignees notified.", "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  openEscalateModal(taskId) {
    const t = SharedService.get().tasks.find(x => x.id === taskId);
    if (!t) return;
    App.openModal(
      `Escalate Task — ${t.id}`,
      `
      <div id="escalateError"></div>
      <div class="form-group">
        <label>Authorized Escalation Recipient *</label>
        <select id="esRecipient" class="form-control">
          ${this.ESCALATION_RECIPIENTS.map(r => `<option value="${this._esc(r)}">${this._esc(r)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Escalation Priority *</label>
        <select id="esPriority" class="form-control">
          <option value="High">High</option>
          <option value="Urgent" selected>Urgent</option>
        </select>
      </div>
      <div class="form-group">
        <label>Escalation Reason *</label>
        <textarea id="esReason" class="form-control" rows="2" placeholder="Explain why escalation is needed..."></textarea>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="TasksMgmtModule.submitEscalate('${t.id}')">Escalate Task</button>
      `
    );
  },

  submitEscalate(taskId) {
    const recipient = document.getElementById("esRecipient")?.value;
    const priority = document.getElementById("esPriority")?.value;
    const reason = document.getElementById("esReason")?.value || "";
    const res = SharedService.escalateTask(taskId, recipient, reason, priority);
    if (!res.ok) {
      const err = document.getElementById("escalateError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }
    App.closeModal();
    App.showToast("Task Escalated", `Escalated to ${recipient}.`, "info");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  openUpdateStatusModal(taskId) {
    const t = SharedService.get().tasks.find(x => x.id === taskId);
    if (!t) return;
    App.openModal(
      `Update Status — ${t.id}`,
      `
      <div class="form-group">
        <label>Status *</label>
        <select id="usStatus" class="form-control">
          ${["Assigned", "In Progress", "On Hold", "Completed", "Cancelled"].map(s => `<option value="${s}" ${t.status === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Progress Note (Optional)</label>
        <input type="text" id="usNote" class="form-control" placeholder="Brief update...">
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="TasksMgmtModule.submitStatus('${t.id}')">Update</button>
      `
    );
  },

  submitStatus(taskId) {
    const status = document.getElementById("usStatus")?.value;
    const note = document.getElementById("usNote")?.value || "";
    SharedService.setTaskStatus(taskId, status, note);
    App.closeModal();
    App.showToast("Status Updated", `Task marked as ${status}.`, "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  markCompleted(taskId) {
    SharedService.setTaskStatus(taskId, "Completed", "Marked completed by Department Lead");
    App.showToast("Task Completed", "Task marked as Completed.", "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  cancelTask(taskId) {
    SharedService.setTaskStatus(taskId, "Cancelled", "Cancelled by Department Lead");
    App.showToast("Task Cancelled", "Task status set to Cancelled.", "info");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  viewTaskDetails(taskId) {
    const t = SharedService.get().tasks.find(x => x.id === taskId);
    if (!t) return;
    App.openModal(
      `Task Details — ${t.id}`,
      `
      <div style="font-size:13px; line-height:1.55;">
        <div style="background:var(--bg-surface-secondary); padding:12px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:12px;">
          <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-bottom:4px;">${this._esc(t.taskName)}</div>
          <div style="color:var(--text-secondary); font-size:12px;">
            <strong>Category:</strong> ${this._esc(t.category)} &bull;
            <strong>Area:</strong> ${this._esc(t.wardArea)} &bull;
            <strong>Priority:</strong> ${this._esc(t.priority)} &bull;
            <strong>Status:</strong> ${this._esc(t.status)}
          </div>
          <div style="color:var(--text-secondary); font-size:12px; margin-top:4px;">
            <strong>Assigned To:</strong> ${this._esc(t.assignedStaff)} &bull;
            <strong>Due:</strong> ${this._esc(t.dueDate)} ${this._esc(t.dueTime)}
            ${t.relatedPatient ? ` &bull; <strong>Patient:</strong> ${t.consentRestricted ? "Restricted (Consent Protected)" : this._esc(t.relatedPatient)}` : ""}
          </div>
        </div>
        ${t.description ? `<p style="margin-bottom:8px;"><strong>Description:</strong> ${this._esc(t.description)}</p>` : ""}
        ${t.instructions ? `<p style="margin-bottom:8px;"><strong>Instructions:</strong> ${this._esc(t.instructions)}</p>` : ""}
        ${t.escalated ? `<div class="alert-box warning"><span><strong>Escalated to ${this._esc(t.escalationRecipient)}:</strong> ${this._esc(t.escalationReason)} (${this._esc(t.escalationFollowUp)})</span></div>` : ""}
        ${t.completedAt ? `<p style="color:#15803D;"><strong>Completed:</strong> ${new Date(t.completedAt).toLocaleString()} by ${this._esc(t.completedBy)}</p>` : ""}

        <div style="margin-top:12px; border-top:1px solid var(--border-color); padding-top:10px;">
          <strong>Add Comment</strong>
          <div style="display:flex; gap:8px; margin-top:6px;">
            <input type="text" id="tdNewComment" class="form-control" placeholder="Write a comment or follow-up...">
            <button type="button" class="btn btn-secondary" onclick="TasksMgmtModule.postComment('${t.id}')">Post</button>
          </div>
        </div>

        <div style="margin-top:12px;">
          <strong>Activity Timeline</strong>
          <ul style="padding-left:16px; margin-top:6px; font-size:12px; color:var(--text-secondary); max-height:140px; overflow-y:auto;">
            ${(t.timeline || []).map(ev => `<li style="margin-bottom:4px;"><strong>${new Date(ev.time).toLocaleString()}</strong> — ${this._esc(ev.action)} <em>(${this._esc(ev.actor)})</em></li>`).join("")}
          </ul>
        </div>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  postComment(taskId) {
    const txt = document.getElementById("tdNewComment")?.value || "";
    if (!txt.trim()) return;
    SharedService.addTaskComment(taskId, txt);
    this.viewTaskDetails(taskId);
    if (window.lucide) lucide.createIcons();
  },

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.TasksMgmtModule = TasksMgmtModule;
