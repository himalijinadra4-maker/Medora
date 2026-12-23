/**
 * HELP.JS — DLEAD-P1-008: HELP & SUPPORT
 * Internal tabs: User Guide | FAQs | My Tickets
 * Primary button: + Raise Support Ticket
 */

const HelpModule = {
  _tab: "guide", // guide | faqs | tickets
  _guideSearch: "",

  GUIDE_TOPICS: [
    {
      title: "1. Understanding the Dashboard",
      module: "Dashboard",
      steps: [
        "Open Dashboard from the left sidebar to view your assigned department only.",
        "Click any KPI card (Staff On Duty, Patients Waiting, Pending Tasks, Active Alerts, Available Beds, Bed Occupancy %) to jump directly to that section.",
        "Use Refresh in the top-right corner to update counts from live department records."
      ]
    },
    {
      title: "2. Managing Staff",
      module: "Staff Management",
      steps: [
        "Go to Staff Management → Staff Members to view all HR-assigned employees in your department.",
        "Filter by search, designation, shift, or availability.",
        "Use View Profile, Assign Duty, Change Assignment, or View Schedule on any active staff row."
      ]
    },
    {
      title: "3. Creating Duty Rosters",
      module: "Staff Management",
      steps: [
        "Open Staff Management → Duty Roster and choose Daily or Weekly view.",
        "Click any schedule cell to assign or update a shift, or use Copy Previous Week to start quickly.",
        "Click Save Draft to save progress, then click Publish Roster to check for conflicts and sync schedules to staff portals."
      ]
    },
    {
      title: "4. Assigning Shifts",
      module: "Staff Management",
      steps: [
        "Open Staff Management → Shift Allocation.",
        "Select one or more active staff members, choose a date range, HR-configured shift, working area, and optional weekly off.",
        "Click Review & Confirm Allocation. The system automatically blocks overlapping shifts, approved leave, and HR rule violations."
      ]
    },
    {
      title: "5. Assigning and Monitoring Tasks",
      module: "Tasks",
      steps: [
        "Open Tasks from the sidebar and click + Assign Task.",
        "Enter the task title, category, ward/area, select an active staff member, set priority and deadline, and confirm.",
        "Use Reassign, Escalate, Update Status, or Mark Completed as work progresses. Overdue tasks are highlighted automatically."
      ]
    },
    {
      title: "6. Managing Rooms and Equipment",
      module: "Resources & Schedule",
      steps: [
        "Open Resources & Schedule and select Rooms, Equipment, or Allocations.",
        "Click Allocate Resource, choose the resource type, available item, staff/clinic, and start/end times.",
        "Use Release or Return when finished, or Report Issue to flag faulty equipment for Maintenance."
      ]
    },
    {
      title: "7. Scheduling Clinics",
      module: "Resources & Schedule",
      steps: [
        "Open Resources & Schedule → Schedule → Clinic Schedule and click + Schedule Clinic.",
        "Select clinic name, available doctor, supporting staff, room, timings, and appointment capacity.",
        "To reschedule or cancel an existing clinic, review affected appointments and confirm coordination with Reception."
      ]
    },
    {
      title: "8. Escalating Incidents",
      module: "Incidents",
      steps: [
        "Open Incidents and click + Report Incident.",
        "Select the incident type, priority, location, and describe what happened objectively.",
        "Critical incidents escalate immediately according to hospital policy. Use Add Follow-up or Send Reminder to track response."
      ]
    },
    {
      title: "9. Updating Personal Settings",
      module: "Settings",
      steps: [
        "Open Settings from the bottom of the sidebar or My Profile from the top-right header menu.",
        "Update your personal contact details, notification toggles, language preferences, or password.",
        "Employee ID, designation, department, hospital, and assigned shifts are synced with HR and cannot be edited here."
      ]
    }
  ],

  FAQ_ITEMS: [
    {
      q: "Why can I not edit my department, designation, or assigned shifts?",
      a: "Role, department, hospital, and shift assignments are managed by HR & Payroll Administration and remain read-only in the Department Lead Portal."
    },
    {
      q: "Why am I blocked from assigning a shift to a staff member?",
      a: "The system prevents assigning shifts to inactive employees, staff on HR-approved leave, overlapping shifts, or schedules that violate HR rest rules (such as Night-to-Morning turnaround)."
    },
    {
      q: "Can I close or resolve an incident myself?",
      a: "No. Department Leads are responsible for reporting, escalating, and adding follow-up notes. Formal investigation, resolution, and closure are handled by Clinical Safety or Compliance teams."
    },
    {
      q: "Can I disable critical safety notifications?",
      a: "No. Critical safety notifications and mandatory MFA security alerts are always enforced to protect patient safety and account security."
    },
    {
      q: "What should I avoid putting in a Support Ticket?",
      a: "Never include confidential patient information (such as patient names, MRNs, dates of birth, or clinical notes) in support tickets."
    }
  ],

  TICKET_CATEGORIES: [
    "Login and account issues",
    "Staff management",
    "Task management",
    "Resource management",
    "Scheduling issues",
    "Technical issues",
    "Other"
  ],

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["guide", "faqs", "tickets"].includes(params.tab)) {
      this._tab = params.tab;
    }

    const tabs = [
      { id: "guide", label: "User Guide" },
      { id: "faqs", label: "FAQs" },
      { id: "tickets", label: "My Tickets" }
    ];

    let bodyHtml = "";
    if (this._tab === "guide") bodyHtml = this._renderUserGuide();
    else if (this._tab === "faqs") bodyHtml = this._renderFaqs();
    else if (this._tab === "tickets") bodyHtml = this._renderMyTickets();

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <h1>Help &amp; Support</h1>
          <p>Step-by-step user guides, FAQs, and support ticket tracking.</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
            <i data-lucide="arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary" onclick="HelpModule.openRaiseTicketModal()">
            <i data-lucide="plus"></i> Raise Support Ticket
          </button>
        </div>
      </div>

      <div class="dl-tabs-bar">
        ${tabs.map(t => `
          <button type="button" class="cp-pill ${this._tab === t.id ? "active" : ""}" onclick="HelpModule.switchTab('${t.id}')">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div id="helpBody">
        ${bodyHtml}
      </div>
    `;
  },

  switchTab(tabId) {
    this._tab = tabId;
    this.render(document.getElementById("mainContent"), { tab: tabId });
    if (window.lucide) lucide.createIcons();
  },

  _renderUserGuide() {
    const q = this._guideSearch.trim().toLowerCase();
    const topics = this.GUIDE_TOPICS.filter(t =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.module.toLowerCase().includes(q) ||
      t.steps.some(s => s.toLowerCase().includes(q))
    );

    return `
      <div style="display:grid; grid-template-columns: 2fr 1fr; gap: 16px; align-items: start;">
        <div class="portal-card">
          <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
            <div class="portal-card-title"><i data-lucide="book-open"></i> Step-by-Step User Guide</div>
            <input type="text" class="form-control" style="max-width:260px;" placeholder="Search help topics..." value="${this._esc(this._guideSearch)}" oninput="HelpModule.updateGuideSearch(this.value)">
          </div>
          <div class="portal-card-body">
            ${topics.length === 0 ? `
              <p style="text-align:center; padding:20px; color:var(--text-muted);">No help topics match your search.</p>
            ` : topics.map(t => `
              <div style="padding-bottom:14px; margin-bottom:14px; border-bottom:1px solid var(--border-subtle);">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                  <strong style="font-size:13.5px; color:var(--text-primary);">${this._esc(t.title)}</strong>
                  <span style="font-size:11px; color:var(--text-secondary); background:var(--bg-surface-secondary); padding:2px 8px; border-radius:4px;">${this._esc(t.module)}</span>
                </div>
                <ol style="padding-left:18px; margin:0; font-size:12.5px; color:var(--text-secondary); line-height:1.55;">
                  ${t.steps.map(s => `<li style="margin-bottom:3px;">${this._esc(s)}</li>`).join("")}
                </ol>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="portal-card" style="align-self:start;">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="phone"></i> Hospital Support Contacts</div>
          </div>
          <div class="portal-card-body p-0">
            <div style="padding:12px 16px; border-bottom:1px solid var(--border-color);">
              <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">IT Service Desk</div>
              <div style="font-weight:700; font-size:14px; color:var(--text-primary); margin-top:2px;">Extension: 4400</div>
            </div>
            <div style="padding:12px 16px; border-bottom:1px solid var(--border-color);">
              <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">HR &amp; Roster Support</div>
              <div style="font-weight:600; font-size:13px; color:var(--text-primary); margin-top:2px;">Ext: 4415 &bull; Staff &amp; Leave Sync</div>
            </div>
            <div style="padding:12px 16px;">
              <div style="font-size:11px; text-transform:uppercase; color:var(--text-muted); font-weight:600;">Hospital Administration</div>
              <div style="font-weight:600; font-size:13px; color:var(--text-primary); margin-top:2px;">Ext: 2100 &bull; Department Operations</div>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  updateGuideSearch(val) {
    this._guideSearch = val;
    const body = document.getElementById("helpBody");
    if (body) body.innerHTML = this._renderUserGuide();
    if (window.lucide) lucide.createIcons();
  },

  _renderFaqs() {
    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="help-circle"></i> Frequently Asked Questions</div>
        </div>
        <div class="portal-card-body">
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${this.FAQ_ITEMS.map((item, idx) => `
              <details ${idx === 0 ? "open" : ""} style="border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; background:var(--bg-surface-secondary);">
                <summary style="cursor:pointer; font-weight:600; font-size:13px; color:var(--text-primary);">${this._esc(item.q)}</summary>
                <p style="margin:8px 0 0; font-size:12.5px; color:var(--text-secondary); line-height:1.5;">${this._esc(item.a)}</p>
              </details>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  _renderMyTickets() {
    const tickets = DataStore.getSupportTickets();
    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="ticket"></i> My Support Tickets</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="HelpModule.openRaiseTicketModal()">+ Raise Support Ticket</button>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Ticket ID</th>
                  <th style="padding:10px 12px;">Subject</th>
                  <th style="padding:10px 12px;">Category</th>
                  <th style="padding:10px 12px;">Created Date</th>
                  <th style="padding:10px 12px;">Priority</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${tickets.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No support tickets raised yet.</td></tr>
                ` : tickets.map(t => {
                  const canReopen = ["Resolved", "Closed"].includes(t.status);
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(t.id)}</td>
                      <td style="padding:10px 12px;">
                        <div style="font-weight:600; color:var(--text-primary);">${this._esc(t.subject)}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">Module: ${this._esc(t.relatedModule)}</div>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(t.category)}</td>
                      <td style="padding:10px 12px; white-space:nowrap;">${new Date(t.createdAt).toLocaleDateString()}</td>
                      <td style="padding:10px 12px;">${this._esc(t.priority)}</td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${t.status === 'Resolved' || t.status === 'Closed' ? 'dl-shift-general' : 'dl-shift-morning'}">${this._esc(t.status)}</span>
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="HelpModule.viewTicketModal('${t.id}')">View Ticket</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="HelpModule.viewTicketModal('${t.id}')">View Response</button>
                          ${!canReopen ? `<button type="button" class="btn btn-sm btn-secondary" onclick="HelpModule.openReplyModal('${t.id}')">Add Reply</button>` : ""}
                          ${canReopen ? `<button type="button" class="btn btn-sm btn-primary" onclick="HelpModule.reopenTicket('${t.id}')">Reopen Ticket</button>` : ""}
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

  openRaiseTicketModal() {
    App.openModal(
      "Raise Support Ticket",
      `
      <div id="ticketFormErr"></div>
      <div class="alert-box warning" style="margin-bottom:12px;">
        <i data-lucide="shield-alert"></i>
        <span>Do not include confidential patient information (names, MRNs, or clinical records) in support tickets.</span>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>Issue Category *</label>
          <select id="tkCategory" class="form-control">
            ${this.TICKET_CATEGORIES.map(c => `<option value="${this._esc(c)}">${this._esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Related Module *</label>
          <select id="tkModule" class="form-control">
            <option value="Dashboard">Dashboard</option>
            <option value="Staff Management">Staff Management</option>
            <option value="Tasks">Tasks</option>
            <option value="Resources & Schedule">Resources &amp; Schedule</option>
            <option value="Incidents">Incidents</option>
            <option value="Settings">Settings</option>
            <option value="Authentication & MFA">Authentication &amp; MFA</option>
          </select>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Subject *</label>
          <input type="text" id="tkSubject" class="form-control" placeholder="Brief summary of the issue">
        </div>
        <div class="form-group">
          <label>Priority *</label>
          <select id="tkPriority" class="form-control">
            <option value="Low">Low</option>
            <option value="Normal" selected>Normal</option>
            <option value="High">High</option>
            <option value="Urgent">Urgent</option>
          </select>
        </div>
        <div class="form-group">
          <label>Attachment (Optional)</label>
          <input type="file" id="tkFile" class="form-control">
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Description *</label>
          <textarea id="tkDesc" class="form-control" rows="3" placeholder="Describe your issue without patient identifiers..."></textarea>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label class="checkbox-label">
            <input type="checkbox" id="tkNoPhiCheck">
            <span>I confirm this request contains no confidential patient information.</span>
          </label>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="HelpModule.submitTicket()">Submit Ticket</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  _containsPotentialPhi(text) {
    const t = String(text || "");
    return /\b(mrn|ssn|dob|patient\s*id|patient\s*name)\b/i.test(t) || /\b\d{3}-\d{2}-\d{4}\b/.test(t);
  },

  submitTicket() {
    const category = document.getElementById("tkCategory")?.value;
    const relatedModule = document.getElementById("tkModule")?.value;
    const subject = (document.getElementById("tkSubject")?.value || "").trim();
    const priority = document.getElementById("tkPriority")?.value;
    const description = (document.getElementById("tkDesc")?.value || "").trim();
    const noPhi = Boolean(document.getElementById("tkNoPhiCheck")?.checked);
    const fileInput = document.getElementById("tkFile");
    const attachmentName = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0].name : "";
    const err = document.getElementById("ticketFormErr");

    const showErr = (msg) => {
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(msg)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
    };

    if (!subject || !description) {
      showErr("Subject and Description are required.");
      return;
    }
    if (!noPhi) {
      showErr("Please confirm that no confidential patient information is included.");
      return;
    }
    if (this._containsPotentialPhi(`${subject} ${description}`)) {
      showErr("Potential patient identifier (MRN/SSN/DOB/Patient ID) detected. Please remove confidential patient information before submitting.");
      return;
    }

    const ticket = DataStore.createSupportTicket({ category, relatedModule, subject, description, priority, attachmentName });
    App.closeModal();
    App.showToast("Ticket Created", `Support ticket ${ticket.id} submitted.`, "success");
    this.switchTab("tickets");
  },

  viewTicketModal(ticketId) {
    const t = DataStore.getSupportTickets().find(x => x.id === ticketId);
    if (!t) return;
    const canReopen = ["Resolved", "Closed"].includes(t.status);

    App.openModal(
      `Support Ticket — ${t.id}`,
      `
      <div style="font-size:13px; line-height:1.55;">
        <div style="background:var(--bg-surface-secondary); padding:12px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:12px;">
          <div style="font-weight:700; font-size:14px; color:var(--text-primary);">${this._esc(t.subject)}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
            <strong>Category:</strong> ${this._esc(t.category)} &bull;
            <strong>Module:</strong> ${this._esc(t.relatedModule)} &bull;
            <strong>Priority:</strong> ${this._esc(t.priority)} &bull;
            <strong>Status:</strong> ${this._esc(t.status)}
          </div>
          ${t.attachmentName ? `<div style="font-size:12px; color:var(--text-secondary); margin-top:3px;"><strong>Attachment:</strong> ${this._esc(t.attachmentName)}</div>` : ""}
        </div>

        <strong style="display:block; margin-bottom:6px;">Conversation</strong>
        <div style="max-height:180px; overflow-y:auto; display:flex; flex-direction:column; gap:8px; margin-bottom:12px;">
          ${(t.messages || []).map(m => `
            <div style="padding:8px 10px; border-radius:6px; border:1px solid var(--border-color); background:${m.role === 'Support' ? '#F8FAF9' : '#FFFFFF'};">
              <div style="font-size:11px; color:var(--text-muted); margin-bottom:2px;">
                <strong>${this._esc(m.sender)}</strong> &bull; ${new Date(m.time).toLocaleString()}
              </div>
              <div style="font-size:12.5px; color:var(--text-primary);">${this._esc(m.text)}</div>
            </div>
          `).join("")}
        </div>

        <strong style="display:block; margin-bottom:6px;">Status History</strong>
        <ul style="padding-left:16px; font-size:12px; color:var(--text-secondary); max-height:100px; overflow-y:auto; margin:0;">
          ${(t.history || []).map(h => `<li><strong>${new Date(h.time).toLocaleString()}</strong> — ${this._esc(h.status)}: ${this._esc(h.note)}</li>`).join("")}
        </ul>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${!canReopen ? `<button type="button" class="btn btn-primary" onclick="App.closeModal(); HelpModule.openReplyModal('${t.id}')">Add Reply</button>` : `<button type="button" class="btn btn-primary" onclick="App.closeModal(); HelpModule.reopenTicket('${t.id}')">Reopen Ticket</button>`}
      `
    );
  },

  openReplyModal(ticketId) {
    App.openModal(
      `Add Reply — ${ticketId}`,
      `<div class="form-group"><label>Reply Message *</label><textarea id="tkReplyText" class="form-control" rows="3" placeholder="Enter your reply (no confidential patient info)..."></textarea></div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-primary" onclick="HelpModule.submitReply('${ticketId}')">Send Reply</button>`
    );
  },

  submitReply(ticketId) {
    const txt = (document.getElementById("tkReplyText")?.value || "").trim();
    if (!txt) return;
    if (this._containsPotentialPhi(txt)) {
      App.showToast("Blocked", "Remove confidential patient identifiers before sending.", "error");
      return;
    }
    DataStore.replyToSupportTicket(ticketId, txt);
    App.closeModal();
    App.showToast("Reply Added", "Your reply was added to the support ticket.", "success");
    this.viewTicketModal(ticketId);
    if (window.lucide) lucide.createIcons();
  },

  reopenTicket(ticketId) {
    DataStore.reopenSupportTicket(ticketId);
    App.showToast("Ticket Reopened", `Ticket ${ticketId} has been reopened.`, "info");
    this.render(document.getElementById("mainContent"), { tab: "tickets" });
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

window.HelpModule = HelpModule;
