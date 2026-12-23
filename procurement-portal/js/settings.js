/**
 * SETTINGS.JS — PROFILE, SHIFT, LEAVE, NOTIFICATIONS, LANGUAGE, PASSWORD & LOGOUT
 * Reuses Nurse Portal settings-v2 monochrome layout.
 */

const SettingsModule = {
  _activeTab: "profile",
  _leaveSubTab: "requests",

  switchTab(tab) {
    this._activeTab = tab;
    Navigation.navigateTo("settings", { tab });
  },

  switchLeaveSubTab(subTab) {
    this._leaveSubTab = subTab === "holidays" ? "holidays" : "requests";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "leaves" });
  },

  render(container, params = {}) {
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
            name: prof.name || "Procurement Officer",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "Procurement Officer",
            department: prof.department || "Procurement & Supply Chain",
            email: prof.email || ""
          }, { portal: "procurement-portal" });
        }
      } catch (_e) {}
    }, 0);
    if (!container) return;
    const validTabs = ["profile", "procurement", "leaves", "notifications", "language", "password"];
    const tab = validTabs.includes(params.tab) ? params.tab : (validTabs.includes(this._activeTab) ? this._activeTab : "profile");
    this._activeTab = tab;

    const user = (window.Auth && Auth.getCurrentUser()) || {};
    const esc = DataStore.escapeHtml;

    const navItems = [
      { id: "profile", label: "Profile & Shift", icon: "user" },
      ...(user.canConfigurePreferences !== false ? [{ id: "procurement", label: "Procurement Preferences", icon: "sliders-horizontal" }] : []),
      { id: "leaves", label: "Leave Management", icon: "calendar-days" },
      { id: "notifications", label: "Notifications", icon: "bell" },
      { id: "language", label: "Language Preferences", icon: "globe" },
      { id: "password", label: "Change Password", icon: "lock" }
    ];

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Dashboard")}

      <div class="page-header" style="margin-bottom:16px;">
        <h1 style="font-size:20px; font-weight:700; color:#111827;">Profile &amp; Settings</h1>
        <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Manage your personal information, assigned shift, leave requests, preferences, and password.</p>
      </div>

      <!-- Profile Banner -->
      <div class="settings-v2-banner" style="margin-bottom:16px;">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">${esc(DataStore.initials(user.name))}</div>
          <div>
            <div class="settings-v2-name-row">
              <div class="settings-v2-name">${esc(user.name)}</div>
              <span class="settings-v2-badge-role">${esc(user.role || "Procurement & Supply Chain Officer")}</span>
              <span class="settings-v2-badge-green">${esc(user.status || "Active")}</span>
            </div>
            <div class="settings-v2-meta">
              Employee ID: <strong>${esc(user.id)}</strong> &bull; ${esc(user.department)} &bull; Medora Hospital
            </div>
          </div>
        </div>
      </div>

      <!-- Two-Column Settings V2 Grid -->
      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">Account Settings</div>
          ${navItems.map(item => `
            <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" onclick="SettingsModule.switchTab('${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${esc(item.label)}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button type="button" class="settings-v2-nav-item settings-v2-logout" onclick="Auth.confirmLogout()">
            <span class="settings-v2-nav-item-left">
              <i data-lucide="log-out"></i>
              <span>Sign Out</span>
            </span>
          </button>
        </aside>

        <section class="settings-v2-panel">
          ${this.renderTabContent(tab, user)}
        </section>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  renderTabContent(tab, user) {
    if (tab === "procurement") return this.renderProcurementPrefsTab();
    if (tab === "leaves") return this.renderLeavesTab();
    if (tab === "notifications") return this.renderNotificationsTab();
    if (tab === "language") return this.renderLanguageTab();
    if (tab === "password") return this.renderPasswordTab();
    return this.renderProfileTab(user);
  },

  renderProcurementPrefsTab() {
    const cfg = DataStore.getConfig();
    const esc = DataStore.escapeHtml;
    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Procurement Preferences &amp; Approval Rules</h2>
          <p class="settings-v2-panel-sub">Configure amount ranges, approval levels, assigned approvers, pharmaceutical rules, and tender review requirements.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveProcurementPrefs()">Save Rules</button>
      </div>

      <div class="settings-v2-form-grid">
        <div class="settings-v2-field">
          <label for="cfgFacilityType">Facility Governance Type</label>
          <select id="cfgFacilityType" class="form-control" data-no-search="true">
            <option ${cfg.facilityType === "Private Hospital" ? "selected" : ""}>Private Hospital</option>
            <option ${cfg.facilityType === "Private Multi-Specialty" ? "selected" : ""}>Private Multi-Specialty</option>
            <option ${cfg.facilityType === "Public / Government" ? "selected" : ""}>Public / Government</option>
          </select>
        </div>
        <div class="settings-v2-field">
          <label for="cfgStdLimit">Standard Approval Limit (${esc(cfg.currencySymbol || "₹")})</label>
          <input type="number" id="cfgStdLimit" class="form-control" value="${Number(cfg.standardApprovalLimit || 50000)}">
        </div>
        <div class="settings-v2-field">
          <label for="cfgHighLimit">High-Value Threshold (${esc(cfg.currencySymbol || "₹")})</label>
          <input type="number" id="cfgHighLimit" class="form-control" value="${Number(cfg.highValueThreshold || 250000)}">
        </div>
        <div class="settings-v2-field">
          <label for="cfgTenderLimit">Tender Review Threshold (${esc(cfg.currencySymbol || "₹")})</label>
          <input type="number" id="cfgTenderLimit" class="form-control" value="${Number(cfg.tenderReviewThreshold || 500000)}">
        </div>
        <div class="settings-v2-field">
          <label for="cfgApprover1">Level 1 Assigned Approver</label>
          <input type="text" id="cfgApprover1" class="form-control" value="${esc(cfg.assignedApprovers?.level1 || "")}">
        </div>
        <div class="settings-v2-field">
          <label for="cfgApprover2">Level 2 Assigned Approver</label>
          <input type="text" id="cfgApprover2" class="form-control" value="${esc(cfg.assignedApprovers?.level2 || "")}">
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-top:16px;">
        ${this.renderToggleRow("cfgTenderReq", "Require Tender Committee Review (Above Threshold)", "Only apply tender review when requests exceed the configured tender threshold.", Boolean(cfg.tenderReviewRequired), false)}
        ${this.renderToggleRow("cfgPharmaDouble", "Pharmaceutical Purchase Extra Check", "Require secondary verification on high-value pharmaceutical purchases.", Boolean(cfg.pharmaDoubleReview), false)}
        ${this.renderToggleRow("cfgNoSelf", "Prevent Self-Approval", "Block users from approving their own purchase requests.", Boolean(cfg.preventSelfApproval), false)}
        ${this.renderToggleRow("cfgApprovalSend", "Require PO Approval Before Supplier Dispatch", "Purchase orders cannot be sent to suppliers until approved.", Boolean(cfg.requireApprovalBeforeSupplierSend), false)}
      </div>
    `;
  },

  saveProcurementPrefs() {
    const d = DataStore.get();
    d.procurementConfig = Object.assign({}, d.procurementConfig, {
      facilityType: document.getElementById("cfgFacilityType")?.value || "Private Hospital",
      standardApprovalLimit: Number(document.getElementById("cfgStdLimit")?.value || 50000),
      highValueThreshold: Number(document.getElementById("cfgHighLimit")?.value || 250000),
      tenderReviewThreshold: Number(document.getElementById("cfgTenderLimit")?.value || 500000),
      tenderReviewRequired: Boolean(document.getElementById("cfgTenderReq")?.checked),
      pharmaDoubleReview: Boolean(document.getElementById("cfgPharmaDouble")?.checked),
      preventSelfApproval: Boolean(document.getElementById("cfgNoSelf")?.checked),
      requireApprovalBeforeSupplierSend: Boolean(document.getElementById("cfgApprovalSend")?.checked),
      assignedApprovers: {
        level1: document.getElementById("cfgApprover1")?.value || "",
        level2: document.getElementById("cfgApprover2")?.value || "",
        level3: d.procurementConfig?.assignedApprovers?.level3 || "Medora Tender Committee"
      }
    });
    DataStore.save();
    DataStore.logActivity("Procurement Rules Updated", "Approval thresholds and governance preferences saved.");
    App.showToast("Rules Saved", "Procurement Preferences updated successfully.", "success");
  },

  renderProfileTab(user) {
    const esc = DataStore.escapeHtml;
    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Personal &amp; Professional Information</h2>
          <p class="settings-v2-panel-sub">Review your contact details, role, department, and assigned shift at Medora Hospital.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveProfile()">
          Save Changes
        </button>
      </div>

      <div class="settings-v2-form-grid">
        <div class="settings-v2-field">
          <label for="profName">Full Name</label>
          <input type="text" id="profName" class="form-control" value="${esc(user.name)}">
        </div>
        <div class="settings-v2-field">
          <label for="profEmpId">Employee ID</label>
          <input type="text" id="profEmpId" class="form-control" value="${esc(user.id)}" disabled>
        </div>
        <div class="settings-v2-field">
          <label for="profEmail">Email Address</label>
          <input type="email" id="profEmail" class="form-control" value="${esc(user.email)}">
        </div>
        <div class="settings-v2-field">
          <label for="profPhone">Mobile Number</label>
          <input type="text" id="profPhone" class="form-control" value="${esc(user.phone)}">
        </div>
        <div class="settings-v2-field">
          <label for="profEmergency">Emergency Contact</label>
          <input type="text" id="profEmergency" class="form-control" value="${esc(user.emergencyContact || "")}">
        </div>
        <div class="settings-v2-field">
          <label for="profAddress">Address</label>
          <input type="text" id="profAddress" class="form-control" value="${esc(user.address || "")}">
        </div>
      </div>

      <div style="margin-top:22px; padding-top:18px; border-top:1px solid #E5E7EB;">
        <h3 style="font-size:14px; font-weight:700; color:#111827; margin-bottom:12px;">Professional &amp; Shift Details</h3>
        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label>Role</label>
            <input type="text" class="form-control" value="${esc(user.role || "Procurement & Supply Chain Officer")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Department</label>
            <input type="text" class="form-control" value="${esc(user.department || "Procurement & Supply Chain")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Title</label>
            <input type="text" class="form-control" value="${esc(user.title || "Procurement & Supply Chain Officer")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Qualifications</label>
            <input type="text" class="form-control" value="${esc(user.qualifications || "—")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Assigned Shift</label>
            <input type="text" class="form-control" value="${esc(user.shift || "Day Shift (09:00 – 17:30)")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Work Days</label>
            <input type="text" class="form-control" value="${esc(user.workDays || "Monday – Saturday")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Reporting Manager</label>
            <input type="text" class="form-control" value="${esc(user.reportingTo || "Director of Operations")}" disabled>
          </div>
          <div class="settings-v2-field">
            <label>Joining Date</label>
            <input type="text" class="form-control" value="${esc(user.joiningDate || "—")}" disabled>
          </div>
        </div>
      </div>
    `;
  },

  saveProfile() {
    const user = Auth.getCurrentUser();
    if (!user) return;
    const name = (document.getElementById("profName")?.value || "").trim();
    const email = (document.getElementById("profEmail")?.value || "").trim();
    const phone = (document.getElementById("profPhone")?.value || "").trim();
    const emergencyContact = (document.getElementById("profEmergency")?.value || "").trim();
    const address = (document.getElementById("profAddress")?.value || "").trim();

    if (!name || !email) {
      App.showToast("Missing Details", "Full name and email address are required.", "warning");
      return;
    }

    user.name = name;
    user.email = email;
    user.phone = phone;
    user.emergencyContact = emergencyContact;
    user.address = address;
    DataStore.save();
    Auth.setSession(user);
    DataStore.logActivity("Profile Updated", `Updated personal details for ${user.id}.`);
    App.updateHeaderProfile();
    App.showToast("Profile Saved", "Your personal information has been updated.", "success");
    this.render(document.getElementById("mainContent"), { tab: "profile" });
  },

  // --- LEAVE MANAGEMENT ---
  renderLeavesTab() {
    const d = DataStore.get();
    const bal = d.leaveBalances || { annual: { remaining: 14, total: 18 }, sick: { remaining: 9, total: 10 }, casual: { remaining: 6, total: 8 } };
    const reqs = d.leaveRequests || [];
    const hols = d.holidays || [];
    const sub = this._leaveSubTab || "requests";
    const esc = DataStore.escapeHtml;

    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Leave Management &amp; Holidays</h2>
          <p class="settings-v2-panel-sub">View remaining leave balances, submit leave requests, and check upcoming Medora Hospital holidays.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.openApplyLeaveModal()">
          Apply for Leave
        </button>
      </div>

      <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:12px; margin-bottom:18px;">
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px;">
          <div style="font-size:11.5px; color:#6B7280; font-weight:600;">Annual Leave</div>
          <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${bal.annual.remaining} <span style="font-size:12px; font-weight:500; color:#6B7280;">/ ${bal.annual.total} days</span></div>
        </div>
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px;">
          <div style="font-size:11.5px; color:#6B7280; font-weight:600;">Sick Leave</div>
          <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${bal.sick.remaining} <span style="font-size:12px; font-weight:500; color:#6B7280;">/ ${bal.sick.total} days</span></div>
        </div>
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px;">
          <div style="font-size:11.5px; color:#6B7280; font-weight:600;">Casual Leave</div>
          <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${bal.casual.remaining} <span style="font-size:12px; font-weight:500; color:#6B7280;">/ ${bal.casual.total} days</span></div>
        </div>
      </div>

      <div style="display:flex; gap:8px; margin-bottom:14px;">
        <button type="button" class="btn btn-sm ${sub === "requests" ? "btn-primary" : "btn-secondary"}" onclick="SettingsModule.switchLeaveSubTab('requests')">My Leave Requests (${reqs.length})</button>
        <button type="button" class="btn btn-sm ${sub === "holidays" ? "btn-primary" : "btn-secondary"}" onclick="SettingsModule.switchLeaveSubTab('holidays')">Hospital Holidays (${hols.length})</button>
      </div>

      ${sub === "requests" ? `
        <div style="overflow-x:auto; border:1px solid #E5E7EB; border-radius:8px;">
          <table class="data-table" style="width:100%; border-collapse:collapse;">
            <thead>
              <tr style="background:#F9FAFB; text-align:left;">
                <th style="padding:10px 12px;">Request ID</th>
                <th style="padding:10px 12px;">Leave Type</th>
                <th style="padding:10px 12px;">Dates</th>
                <th style="padding:10px 12px;">Days</th>
                <th style="padding:10px 12px;">Status</th>
                <th style="padding:10px 12px;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${reqs.length === 0 ? `<tr><td colspan="6" style="padding:24px; text-align:center; color:#6B7280;">No leave requests yet.</td></tr>` : reqs.map(r => `
                <tr style="border-top:1px solid #F3F4F6;">
                  <td style="padding:10px 12px; font-weight:600;">${esc(r.id)}</td>
                  <td style="padding:10px 12px;">${esc(r.type)}</td>
                  <td style="padding:10px 12px;">${esc(r.fromDate)} to ${esc(r.toDate)}</td>
                  <td style="padding:10px 12px;">${esc(r.days)}</td>
                  <td style="padding:10px 12px;">
                    <span class="proc-badge ${r.status === "Approved" ? "proc-badge-green" : r.status === "Pending" ? "proc-badge-amber" : "proc-badge-gray"}">${esc(r.status)}</span>
                  </td>
                  <td style="padding:10px 12px;">
                    ${r.status === "Pending" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="SettingsModule.cancelLeave('${esc(r.id)}')">Cancel</button>` : `<span style="color:#9CA3AF; font-size:11.5px;">—</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `
        <div style="overflow-x:auto; border:1px solid #E5E7EB; border-radius:8px;">
          <table class="data-table" style="width:100%; border-collapse:collapse;">
            <thead>
              <tr style="background:#F9FAFB; text-align:left;">
                <th style="padding:10px 12px;">Date</th>
                <th style="padding:10px 12px;">Holiday</th>
                <th style="padding:10px 12px;">Type</th>
              </tr>
            </thead>
            <tbody>
              ${hols.map(h => `
                <tr style="border-top:1px solid #F3F4F6;">
                  <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace;">${esc(h.date)}</td>
                  <td style="padding:10px 12px; font-weight:600;">${esc(h.name)}</td>
                  <td style="padding:10px 12px;"><span class="proc-badge proc-badge-gray">${esc(h.type)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `}
    `;
  },

  openApplyLeaveModal() {
    const today = new Date().toISOString().slice(0, 10);
    App.openModal(
      "Apply for Leave",
      `
        <div class="form-group" style="margin-bottom:12px;">
          <label for="lvType" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Leave Type</label>
          <select id="lvType" class="form-control" data-no-search="true">
            <option value="Annual Leave">Annual Leave</option>
            <option value="Sick Leave">Sick Leave</option>
            <option value="Casual Leave">Casual Leave</option>
          </select>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:12px;">
          <div>
            <label for="lvFrom" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">From Date</label>
            <input type="date" id="lvFrom" class="form-control" value="${today}">
          </div>
          <div>
            <label for="lvTo" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">To Date</label>
            <input type="date" id="lvTo" class="form-control" value="${today}">
          </div>
        </div>
        <div class="form-group">
          <label for="lvReason" style="display:block; font-size:12px; font-weight:600; margin-bottom:5px;">Reason</label>
          <textarea id="lvReason" class="form-control" rows="3" placeholder="Brief reason for your leave request"></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="SettingsModule.submitLeave()">Submit Request</button>
      `
    );
  },

  submitLeave() {
    const type = document.getElementById("lvType")?.value || "Annual Leave";
    const fromDate = document.getElementById("lvFrom")?.value || "";
    const toDate = document.getElementById("lvTo")?.value || "";
    const reason = (document.getElementById("lvReason")?.value || "").trim();

    if (!fromDate || !toDate || toDate < fromDate) {
      App.showToast("Invalid Dates", "Please select a valid date range.", "warning");
      return;
    }

    const diffDays = Math.round((new Date(toDate) - new Date(fromDate)) / 86400000) + 1;
    const d = DataStore.get();
    const id = "LV-" + Math.floor(400 + Math.random() * 500);
    d.leaveRequests.unshift({
      id,
      type,
      fromDate,
      toDate,
      days: diffDays,
      session: "Full Day",
      reason: reason || "Personal leave request",
      status: "Pending",
      appliedAt: new Date().toISOString().slice(0, 10)
    });
    if (type === "Annual Leave" && d.leaveBalances.annual.remaining >= diffDays) d.leaveBalances.annual.remaining -= diffDays;
    if (type === "Sick Leave" && d.leaveBalances.sick.remaining >= diffDays) d.leaveBalances.sick.remaining -= diffDays;
    if (type === "Casual Leave" && d.leaveBalances.casual.remaining >= diffDays) d.leaveBalances.casual.remaining -= diffDays;
    DataStore.save();
    DataStore.logActivity("Leave Applied", `Submitted ${id} (${type}, ${diffDays} day(s)).`);
    App.closeModal();
    App.showToast("Leave Submitted", `Request ${id} submitted for review.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "leaves" });
  },

  cancelLeave(leaveId) {
    const d = DataStore.get();
    const req = (d.leaveRequests || []).find(r => r.id === leaveId);
    if (!req || req.status !== "Pending") return;
    req.status = "Cancelled";
    if (req.type === "Annual Leave") d.leaveBalances.annual.remaining = Math.min(d.leaveBalances.annual.total, d.leaveBalances.annual.remaining + req.days);
    if (req.type === "Sick Leave") d.leaveBalances.sick.remaining = Math.min(d.leaveBalances.sick.total, d.leaveBalances.sick.remaining + req.days);
    if (req.type === "Casual Leave") d.leaveBalances.casual.remaining = Math.min(d.leaveBalances.casual.total, d.leaveBalances.casual.remaining + req.days);
    DataStore.save();
    DataStore.logActivity("Leave Cancelled", `Cancelled leave request ${leaveId}.`);
    App.showToast("Leave Cancelled", `${leaveId} has been cancelled.`, "info");
    this.render(document.getElementById("mainContent"), { tab: "leaves" });
  },

  // --- NOTIFICATION PREFERENCES ---
  renderNotificationsTab() {
    const p = DataStore.get().preferences || {};
    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Notification Preferences</h2>
          <p class="settings-v2-panel-sub">Choose how you would like to receive updates and reminders.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveNotifications()">Save Changes</button>
      </div>

      <div style="display:flex; flex-direction:column; gap:12px;">
        ${this.renderToggleRow("prefInApp", "In-App Notifications", "Show updates inside the bell dropdown and notifications page.", p.inApp !== false, false)}
        ${this.renderToggleRow("prefEmail", "Email Notifications", "Send summaries and account notices to your registered email.", Boolean(p.email), false)}
        ${this.renderToggleRow("prefSms", "SMS Alerts", "Receive text messages for important account notices.", Boolean(p.sms), false)}
        ${this.renderToggleRow("prefShift", "Shift Reminders", "Get reminded before your assigned shift starts.", p.shiftReminders !== false, false)}
        ${this.renderToggleRow("prefGeneral", "Hospital Announcements", "Receive general notices from Medora Hospital.", p.generalAnnouncements !== false, false)}
        ${this.renderToggleRow("prefSecurity", "Account & Security Alerts (Required)", "Password changes and sign-in alerts cannot be turned off.", true, true)}
      </div>
    `;
  },

  renderToggleRow(id, title, desc, checked, disabled) {
    return `
      <label style="display:flex; align-items:center; justify-content:space-between; gap:16px; padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; background:${disabled ? "#F9FAFB" : "#FFFFFF"}; cursor:${disabled ? "not-allowed" : "pointer"};">
        <div>
          <div style="font-size:13px; font-weight:600; color:#111827;">${title}</div>
          <div style="font-size:12px; color:#6B7280; margin-top:2px;">${desc}</div>
        </div>
        <input type="checkbox" id="${id}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""} style="width:17px; height:17px; accent-color:#303030; flex-shrink:0;">
      </label>
    `;
  },

  saveNotifications() {
    const d = DataStore.get();
    d.preferences = Object.assign({}, d.preferences, {
      inApp: Boolean(document.getElementById("prefInApp")?.checked),
      email: Boolean(document.getElementById("prefEmail")?.checked),
      sms: Boolean(document.getElementById("prefSms")?.checked),
      shiftReminders: Boolean(document.getElementById("prefShift")?.checked),
      generalAnnouncements: Boolean(document.getElementById("prefGeneral")?.checked),
      mandatorySecurityAlerts: true
    });
    DataStore.save();
    DataStore.logActivity("Preferences Updated", "Saved notification preferences.");
    App.showToast("Preferences Saved", "Your notification settings have been updated.", "success");
  },

  // --- LANGUAGE PREFERENCES ---
  renderLanguageTab() {
    const p = DataStore.get().preferences || {};
    const opt = (list, cur) => list.map(v => `<option value="${v}" ${v === cur ? "selected" : ""}>${v}</option>`).join("");
    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Language &amp; Display Preferences</h2>
          <p class="settings-v2-panel-sub">Set your preferred language, date format, time format, and time zone.</p>
        </div>
        <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveLanguage()">Save Changes</button>
      </div>

      <div class="settings-v2-form-grid">
        <div class="settings-v2-field">
          <label for="langSelect">Display Language</label>
          <select id="langSelect" class="form-control" data-no-search="true">
            ${opt(["English (US)", "English (UK)", "Hindi", "Gujarati", "Marathi"], p.language || "English (US)")}
          </select>
        </div>
        <div class="settings-v2-field">
          <label for="dateFmtSelect">Date Format</label>
          <select id="dateFmtSelect" class="form-control" data-no-search="true">
            ${opt(["DD MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"], p.dateFormat || "DD MMM YYYY")}
          </select>
        </div>
        <div class="settings-v2-field">
          <label for="timeFmtSelect">Time Format</label>
          <select id="timeFmtSelect" class="form-control" data-no-search="true">
            ${opt(["12-hour", "24-hour"], p.timeFormat || "12-hour")}
          </select>
        </div>
        <div class="settings-v2-field">
          <label for="tzSelect">Time Zone</label>
          <select id="tzSelect" class="form-control" data-no-search="true">
            ${opt(["Asia/Kolkata (IST)", "UTC", "Asia/Dubai (GST)", "Europe/London (GMT)"], p.timezone || "Asia/Kolkata (IST)")}
          </select>
        </div>
      </div>
    `;
  },

  saveLanguage() {
    const d = DataStore.get();
    d.preferences = Object.assign({}, d.preferences, {
      language: document.getElementById("langSelect")?.value || "English (US)",
      dateFormat: document.getElementById("dateFmtSelect")?.value || "DD MMM YYYY",
      timeFormat: document.getElementById("timeFmtSelect")?.value || "12-hour",
      timezone: document.getElementById("tzSelect")?.value || "Asia/Kolkata (IST)"
    });
    DataStore.save();
    DataStore.logActivity("Language Updated", `Display language set to ${d.preferences.language}.`);
    App.showToast("Preferences Saved", "Language and display settings updated.", "success");
  },

  // --- CHANGE PASSWORD ---
  renderPasswordTab() {
    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">Change Password</h2>
          <p class="settings-v2-panel-sub">Update your sign-in password regularly to keep your account secure.</p>
        </div>
      </div>

      <div id="changePwAlert"></div>

      <form onsubmit="SettingsModule.handleChangePassword(event)" style="max-width:460px;">
        <div class="proc-auth-field">
          <label for="curPwInput">Current Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="key-round" class="proc-field-icon"></i>
            <input type="password" id="curPwInput" class="proc-auth-input has-toggle" placeholder="Enter current password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('curPwInput', this)"><i data-lucide="eye"></i></button>
          </div>
        </div>

        <div class="proc-auth-field">
          <label for="newPwInput">New Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="lock" class="proc-field-icon"></i>
            <input type="password" id="newPwInput" class="proc-auth-input has-toggle" oninput="SettingsModule.updatePwHints()" placeholder="Enter new password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('newPwInput', this)"><i data-lucide="eye"></i></button>
          </div>
        </div>

        <div class="proc-auth-field">
          <label for="confirmPwInput">Confirm New Password</label>
          <div class="proc-input-wrap">
            <i data-lucide="lock" class="proc-field-icon"></i>
            <input type="password" id="confirmPwInput" class="proc-auth-input has-toggle" placeholder="Re-enter new password" required>
            <button type="button" class="proc-pw-toggle" onclick="Auth.togglePasswordVisibility('confirmPwInput', this)"><i data-lucide="eye"></i></button>
          </div>
        </div>

        <ul class="proc-pw-rules" id="settingsPwRules">
          <li data-rule="length">At least 8 characters</li>
          <li data-rule="upper">One uppercase letter (A–Z)</li>
          <li data-rule="lower">One lowercase letter (a–z)</li>
          <li data-rule="number">One number (0–9)</li>
          <li data-rule="special">One special character (!@#$...)</li>
        </ul>

        <button type="submit" class="settings-v2-save-btn">Save Changes</button>
      </form>
    `;
  },

  updatePwHints() {
    const pw = document.getElementById("newPwInput")?.value || "";
    const checks = Auth.validatePassword(pw);
    Object.keys(checks).forEach(k => {
      const li = document.querySelector(`#settingsPwRules li[data-rule="${k}"]`);
      if (li) li.classList.toggle("ok", checks[k]);
    });
  },

  handleChangePassword(e) {
    e.preventDefault();
    const alertBox = document.getElementById("changePwAlert");
    const showAlert = (type, msg) => {
      if (alertBox) {
        alertBox.innerHTML = `<div class="proc-auth-alert ${type}" style="max-width:460px;"><span>${DataStore.escapeHtml(msg)}</span></div>`;
      }
    };

    const user = Auth.getCurrentUser();
    const cur = document.getElementById("curPwInput")?.value || "";
    const next = document.getElementById("newPwInput")?.value || "";
    const conf = document.getElementById("confirmPwInput")?.value || "";

    if (!user || cur !== user.password) {
      showAlert("error", "Your current password is incorrect.");
      return;
    }
    if (next === cur) {
      showAlert("warning", "Your new password must be different from your current password.");
      return;
    }
    if (!Auth.isPasswordStrong(next)) {
      showAlert("error", "Your new password does not meet all security requirements.");
      return;
    }
    if (next !== conf) {
      showAlert("error", "New password and confirmation do not match.");
      return;
    }

    user.password = next;
    DataStore.save();
    DataStore.logActivity("Password Changed", `Password updated from Settings for ${user.id}.`);
    showAlert("success", "Password changed successfully. Use your new password the next time you sign in.");
    App.showToast("Password Updated", "Your password has been saved.", "success");
    document.getElementById("curPwInput").value = "";
    document.getElementById("newPwInput").value = "";
    document.getElementById("confirmPwInput").value = "";
    this.updatePwHints();
  }
};

window.SettingsModule = SettingsModule;
