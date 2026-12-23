/**
 * INCIDENTS.JS — DLEAD-P1-007: INCIDENT ESCALATION (CRITICAL)
 * Internal tabs: All Incidents | Pending Escalation | Follow-up | Closed
 * Strict Role Restrictions: Reporting, Escalation, and Follow-up ONLY.
 * No investigation, RCA, disciplinary action, closure, deletion, or editing of original submission.
 */

const IncidentsModule = {
  _tab: "all", // all | pending | follow-up | closed
  _search: "",
  _typeFilter: "All",
  _priorityFilter: "All",
  _statusFilter: "All",
  _dateFrom: "",
  _dateTo: "",

  CATEGORIES: [
    "Clinical incident",
    "Patient safety",
    "Medication incident",
    "Equipment failure",
    "Staff shortage",
    "Operational issue",
    "Infection control",
    "Security incident",
    "Other"
  ],

  RECIPIENTS: [
    "Medical Director / Clinical Safety",
    "Clinical Safety / Compliance",
    "Clinical Safety / Pharmacy Lead",
    "Biomedical / Maintenance",
    "Hospital Administration",
    "Infection Control / Compliance",
    "Security Team"
  ],

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["all", "pending", "follow-up", "closed"].includes(params.tab)) {
      this._tab = params.tab;
    }

    const dept = DataStore.getAssignedDepartment();
    const tabs = [
      { id: "all", label: "All Incidents" },
      { id: "pending", label: "Pending Escalation" },
      { id: "follow-up", label: "Follow-up" },
      { id: "closed", label: "Closed" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <h1>Incidents</h1>
          <p>
            ${this._esc(dept)} &bull; Report incidents, trigger policy-based escalation, and track follow-up
          </p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
            <i data-lucide="arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary" onclick="IncidentsModule.openReportIncidentModal()">
            <i data-lucide="plus"></i> Report Incident
          </button>
        </div>
      </div>

      <div class="dl-tabs-bar">
        ${tabs.map(t => `
          <button type="button" class="cp-pill ${this._tab === t.id ? "active" : ""}" onclick="IncidentsModule.switchTab('${t.id}')">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div id="incidentsBody">
        ${this._renderIncidentTableCard()}
      </div>
    `;
  },

  switchTab(tabId) {
    this._tab = tabId;
    this.render(document.getElementById("mainContent"), { tab: tabId });
    if (window.lucide) lucide.createIcons();
  },

  _renderIncidentTableCard() {
    const incidents = SharedService.get().incidents || [];
    const q = this._search.trim().toLowerCase();

    const filtered = incidents.filter(i => {
      if (this._tab === "pending" && i.status !== "Reported") return false;
      if (this._tab === "follow-up" && !["Escalated", "Acknowledged", "Under Review"].includes(i.status)) return false;
      if (this._tab === "closed" && !["Resolved", "Closed"].includes(i.status)) return false;

      if (q && !i.id.toLowerCase().includes(q) && !i.title.toLowerCase().includes(q) && !i.location.toLowerCase().includes(q)) return false;
      if (this._typeFilter !== "All" && i.incidentType !== this._typeFilter) return false;
      if (this._priorityFilter !== "All" && i.priority !== this._priorityFilter) return false;
      if (this._statusFilter !== "All" && i.status !== this._statusFilter) return false;
      const dPart = String(i.dateTime || "").slice(0, 10);
      if (this._dateFrom && dPart < this._dateFrom) return false;
      if (this._dateTo && dPart > this._dateTo) return false;
      return true;
    });

    return `
      <div class="portal-card">
        <div style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:10px; background:var(--bg-surface-secondary);">
          <input type="text" class="form-control" placeholder="Search ID, title, location..." value="${this._esc(this._search)}" oninput="IncidentsModule.updateFilter('search', this.value)">
          <select class="form-control" onchange="IncidentsModule.updateFilter('type', this.value)">
            <option value="All">Type: All</option>
            ${this.CATEGORIES.map(c => `<option value="${this._esc(c)}" ${this._typeFilter === c ? "selected" : ""}>${this._esc(c)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="IncidentsModule.updateFilter('priority', this.value)">
            ${["All", "Low", "Medium", "High", "Critical"].map(p => `<option value="${p}" ${this._priorityFilter === p ? "selected" : ""}>Priority: ${p}</option>`).join("")}
          </select>
          <select class="form-control" onchange="IncidentsModule.updateFilter('status', this.value)">
            ${["All", "Reported", "Escalated", "Acknowledged", "Under Review", "Resolved", "Closed"].map(s => `<option value="${s}" ${this._statusFilter === s ? "selected" : ""}>Status: ${s}</option>`).join("")}
          </select>
          <input type="date" class="form-control" value="${this._dateFrom}" onchange="IncidentsModule.updateFilter('dateFrom', this.value)">
          <input type="date" class="form-control" value="${this._dateTo}" onchange="IncidentsModule.updateFilter('dateTo', this.value)">
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Incident ID</th>
                  <th style="padding:10px 12px;">Incident Type</th>
                  <th style="padding:10px 12px;">Location</th>
                  <th style="padding:10px 12px;">Reported By</th>
                  <th style="padding:10px 12px;">Reported Date &amp; Time</th>
                  <th style="padding:10px 12px;">Priority</th>
                  <th style="padding:10px 12px;">Escalated To</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:26px; color:var(--text-muted);">No incidents found.</td></tr>
                ` : filtered.map(i => {
                  const unack = !i.acknowledged && i.status !== "Closed";
                  return `
                    <tr class="${i.priority === 'Critical' ? 'dl-row-urgent' : unack ? 'dl-row-delayed' : ''}" style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(i.id)}</td>
                      <td style="padding:10px 12px;">
                        <div style="font-weight:600; color:var(--text-primary);">${this._esc(i.incidentType)}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${this._esc(i.title)}</div>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(i.location)}</td>
                      <td style="padding:10px 12px; font-size:12px;">${this._esc(i.reportedBy)}</td>
                      <td style="padding:10px 12px; white-space:nowrap; font-size:12px;">${this._esc(String(i.dateTime).replace("T", " "))}</td>
                      <td style="padding:10px 12px;">
                        <span style="font-size:11px; font-weight:700; padding:2px 7px; border-radius:4px; ${i.priority === 'Critical' ? 'background:#FEE2E2; color:#B91C1C;' : i.priority === 'High' ? 'background:#FEF3C7; color:#92400E;' : 'background:#F3F4F6; color:#374151;'}">${this._esc(i.priority)}</span>
                      </td>
                      <td style="padding:10px 12px; font-size:12px;">
                        ${this._esc(i.escalatedTo)}
                        ${unack ? `<div style="font-size:10.5px; font-weight:700; color:#B91C1C;">UNACKNOWLEDGED</div>` : ""}
                      </td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${i.acknowledged ? 'dl-shift-general' : 'dl-shift-evening'}">${this._esc(i.status)}</span>
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="IncidentsModule.viewIncidentDetails('${i.id}')">View Status</button>
                          ${!["Resolved", "Closed"].includes(i.status) ? `
                            <button type="button" class="btn btn-sm btn-secondary" onclick="IncidentsModule.openFollowUpModal('${i.id}')">Add Follow-up</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="IncidentsModule.sendReminder('${i.id}')">Send Reminder</button>
                            <button type="button" class="btn btn-sm btn-primary" onclick="IncidentsModule.openReEscalateModal('${i.id}')">${i.status === "Reported" ? "Escalate" : "Re-escalate"}</button>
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
    if (key === "type") this._typeFilter = val;
    if (key === "priority") this._priorityFilter = val;
    if (key === "status") this._statusFilter = val;
    if (key === "dateFrom") this._dateFrom = val;
    if (key === "dateTo") this._dateTo = val;
    const body = document.getElementById("incidentsBody");
    if (body) body.innerHTML = this._renderIncidentTableCard();
    if (window.lucide) lucide.createIcons();
  },

  openReportIncidentModal() {
    const today = SharedService.todayIso();
    const employees = SharedService.getEmployees().filter(e => e.active);
    const defaultRecip = SharedService.getDefaultEscalationRecipient(this.CATEGORIES[0]);

    App.openModal(
      "Report & Escalate Incident",
      `
      <div id="incFormErr"></div>
      <div class="alert-box info" style="margin-bottom:12px;">
        <i data-lucide="shield-alert"></i>
        <span>Submitted incidents are immutable. Investigation, resolution, and closure are handled by Clinical Safety / Compliance teams.</span>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>Incident Type *</label>
          <select id="inType" class="form-control" onchange="IncidentsModule.syncPolicyRecipient()">
            ${this.CATEGORIES.map(c => `<option value="${this._esc(c)}">${this._esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Priority *</label>
          <select id="inPriority" class="form-control">
            <option value="Low">Low</option>
            <option value="Medium" selected>Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical (Immediate Escalation)</option>
          </select>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Incident Title *</label>
          <input type="text" id="inTitle" class="form-control" placeholder="Brief summary of incident">
        </div>
        <div class="form-group">
          <label>Date &amp; Time *</label>
          <input type="datetime-local" id="inDateTime" class="form-control" value="${today}T12:00">
        </div>
        <div class="form-group">
          <label>Ward / Location *</label>
          <select id="inLocation" class="form-control">
            ${SharedService.DEPARTMENT_AREAS.map(a => `<option value="${this._esc(a)}">${this._esc(a)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Related Patient (Optional / Restricted)</label>
          <input type="text" id="inPatient" class="form-control" placeholder="Token / Masked ID only if needed">
        </div>
        <div class="form-group">
          <label>Staff Involved (If Applicable)</label>
          <select id="inStaff" class="form-control">
            <option value="">None / Not Applicable</option>
            ${employees.map(e => `<option value="${this._esc(e.name)}">${this._esc(e.name)} (${this._esc(e.designation)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Incident Description *</label>
          <textarea id="inDesc" class="form-control" rows="2" placeholder="Describe what happened objectively..."></textarea>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Immediate Action Taken</label>
          <input type="text" id="inAction" class="form-control" placeholder="Immediate safety or containment step taken">
        </div>
        <div class="form-group">
          <label>Authorized Escalation Recipient (Policy Routed)</label>
          <select id="inRecipient" class="form-control">
            ${this.RECIPIENTS.map(r => `<option value="${this._esc(r)}" ${r === defaultRecip ? "selected" : ""}>${this._esc(r)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Supporting Attachment</label>
          <input type="file" id="inAttachment" class="form-control">
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label class="checkbox-label">
            <input type="checkbox" id="inEscalateNow" checked>
            <span>Escalate immediately according to hospital policy</span>
          </label>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="IncidentsModule.submitReportIncident()">Submit &amp; Escalate</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  syncPolicyRecipient() {
    const t = document.getElementById("inType")?.value;
    const recipSel = document.getElementById("inRecipient");
    if (!t || !recipSel) return;
    recipSel.value = SharedService.getDefaultEscalationRecipient(t);
  },

  submitReportIncident() {
    const fileInput = document.getElementById("inAttachment");
    const attachmentName = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0].name : "";
    const res = SharedService.reportIncident({
      incidentType: document.getElementById("inType")?.value,
      priority: document.getElementById("inPriority")?.value,
      title: (document.getElementById("inTitle")?.value || "").trim(),
      dateTime: document.getElementById("inDateTime")?.value,
      location: document.getElementById("inLocation")?.value,
      relatedPatient: (document.getElementById("inPatient")?.value || "").trim(),
      staffInvolved: document.getElementById("inStaff")?.value,
      description: (document.getElementById("inDesc")?.value || "").trim(),
      immediateAction: (document.getElementById("inAction")?.value || "").trim(),
      escalatedTo: document.getElementById("inRecipient")?.value,
      attachmentName,
      escalateImmediately: Boolean(document.getElementById("inEscalateNow")?.checked)
    });

    if (!res.ok) {
      const err = document.getElementById("incFormErr");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    App.closeModal();
    App.showToast("Incident Submitted", `${res.incident.id} recorded (${res.incident.status}).`, res.incident.priority === "Critical" ? "warning" : "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  openFollowUpModal(incId) {
    App.openModal(
      `Add Follow-up — ${incId}`,
      `<div id="fuErr"></div>
       <div class="form-group">
         <label>Follow-up Note *</label>
         <textarea id="fuNote" class="form-control" rows="3" placeholder="Enter operational follow-up update..."></textarea>
       </div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-primary" onclick="IncidentsModule.submitFollowUp('${incId}')">Save Follow-up</button>`
    );
  },

  submitFollowUp(incId) {
    const note = document.getElementById("fuNote")?.value || "";
    const res = SharedService.addIncidentFollowUp(incId, note);
    if (!res.ok) {
      const err = document.getElementById("fuErr");
      if (err) err.innerHTML = `<div class="alert-box error"><span>${this._esc(res.message)}</span></div>`;
      return;
    }
    App.closeModal();
    App.showToast("Follow-up Added", "Follow-up note recorded in audit timeline.", "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  sendReminder(incId) {
    SharedService.sendIncidentReminder(incId);
    App.showToast("Reminder Sent", "Authorized escalation recipient notified.", "info");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  openReEscalateModal(incId) {
    const inc = (SharedService.get().incidents || []).find(i => i.id === incId);
    if (!inc) return;
    App.openModal(
      `${inc.status === "Reported" ? "Escalate" : "Re-escalate"} Incident — ${inc.id}`,
      `
      <div class="form-group">
        <label>Authorized Escalation Recipient *</label>
        <select id="reRecipient" class="form-control">
          ${this.RECIPIENTS.map(r => `<option value="${this._esc(r)}" ${inc.escalatedTo === r ? "selected" : ""}>${this._esc(r)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Escalation Note</label>
        <textarea id="reNote" class="form-control" rows="2" placeholder="Reason for escalation / urgency..."></textarea>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="IncidentsModule.submitReEscalate('${inc.id}')">Confirm Escalation</button>
      `
    );
  },

  submitReEscalate(incId) {
    const recip = document.getElementById("reRecipient")?.value;
    const note = document.getElementById("reNote")?.value || "";
    SharedService.escalateIncident(incId, recip, note);
    App.closeModal();
    App.showToast("Incident Escalated", `Escalated to ${recip}.`, "warning");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  viewIncidentDetails(incId) {
    const i = (SharedService.get().incidents || []).find(x => x.id === incId);
    if (!i) return;
    App.openModal(
      `Incident Details — ${i.id}`,
      `
      <div style="font-size:13px; line-height:1.55;">
        <div style="background:var(--bg-surface-secondary); padding:12px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:12px;">
          <div style="font-weight:700; font-size:14px; color:var(--text-primary);">${this._esc(i.title)}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
            <strong>Type:</strong> ${this._esc(i.incidentType)} &bull;
            <strong>Priority:</strong> ${this._esc(i.priority)} &bull;
            <strong>Location:</strong> ${this._esc(i.location)}
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
            <strong>Escalated To:</strong> ${this._esc(i.escalatedTo)} &bull;
            <strong>Status:</strong> ${this._esc(i.status)} (${i.acknowledged ? "Acknowledged" : "Unacknowledged"}) &bull;
            <strong>SLA Deadline:</strong> ${new Date(i.escalationDeadline).toLocaleString()}
          </div>
        </div>
        <p style="margin-bottom:6px;"><strong>Description (Immutable):</strong> ${this._esc(i.description)}</p>
        ${i.immediateAction ? `<p style="margin-bottom:6px;"><strong>Immediate Action:</strong> ${this._esc(i.immediateAction)}</p>` : ""}
        ${i.attachmentName ? `<p style="margin-bottom:6px;"><strong>Attachment:</strong> ${this._esc(i.attachmentName)}</p>` : ""}

        <div style="margin-top:10px; border-top:1px solid var(--border-color); padding-top:10px;">
          <strong>Follow-up Notes</strong>
          ${(i.followUps || []).length === 0 ? `<p style="color:var(--text-muted); font-size:12px;">No follow-up notes yet.</p>` : `
            <ul style="padding-left:16px; font-size:12px;">
              ${i.followUps.map(f => `<li><strong>${new Date(f.time).toLocaleString()}</strong> (${this._esc(f.author)}): ${this._esc(f.note)}</li>`).join("")}
            </ul>
          `}
        </div>

        <div style="margin-top:10px; border-top:1px solid var(--border-color); padding-top:10px;">
          <strong>Complete Audit Timeline</strong>
          <ul style="padding-left:16px; font-size:12px; color:var(--text-secondary); max-height:130px; overflow-y:auto;">
            ${(i.timeline || []).map(ev => `<li><strong>${new Date(ev.time).toLocaleString()}</strong> — ${this._esc(ev.action)} <em>(${this._esc(ev.actor)})</em></li>`).join("")}
          </ul>
        </div>

        <p style="font-size:11px; color:var(--text-muted); margin:10px 0 0 0;">
          Note: Investigation, root cause analysis, and incident closure are restricted to authorized Clinical Safety / Compliance teams.
        </p>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.IncidentsModule = IncidentsModule;
