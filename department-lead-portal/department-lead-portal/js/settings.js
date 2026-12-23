/**
 * SETTINGS.JS — DLEAD-P1-008: PERSONAL SETTINGS & MY PROFILE
 * Reuses Medora Nurse Portal settings-v2 layout and components.
 * Internal sections: My Profile | Notification Preferences | Language Preferences | Change Password
 */

const SettingsModule = {
  _activeTab: "profile",
  _leaveSubTab: "requests", // requests | history
  _shiftFilter: "weekly",   // today | upcoming | weekly | calendar | previous | off | leave
  _calendarMonth: "",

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
            name: prof.name || "Department Lead",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "Department Lead",
            department: prof.department || "Department Operations",
            email: prof.email || ""
          }, { portal: "department-lead-portal" });
        }
      } catch (_e) {}
    }, 0);
    if (!container) return;

    let tab = params.tab || this._activeTab || "profile";
    if (tab === "preferences" || tab === "security") tab = "profile";
    if (!["profile", "my-shifts", "notifications", "language", "password"].includes(tab)) {
      tab = "profile";
    }
    this._activeTab = tab;
    if (!this._calendarMonth) this._calendarMonth = new Date().toISOString().slice(0, 7);

    const prof = DataStore.getProfile();
    const settings = DataStore.getSettings();
    const activeHosp = DataStore.getActiveHospital();
    const initials = (prof.name || "DP").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "DL";

    const navItems = [
      { id: "profile", label: "My Profile", icon: "user" },
      { id: "my-shifts", label: "My Shifts", icon: "calendar-clock" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "language", label: "Language Preferences", icon: "globe" },
      { id: "password", label: "Change Password", icon: "key-round" }
    ];

    let rightPanelHtml = "";

    if (tab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">My Profile</h2>
            <p class="settings-v2-panel-sub">Personal contact details. Employee ID, designation, department, hospital, and assigned shifts are synchronized with HR and remain read-only.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveProfile()">
            Save Changes
          </button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="setProfileFullName">Full Name *</label>
            <input type="text" id="setProfileFullName" value="${this._esc(prof.name)}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfileEmpId">Employee ID (Read-only)</label>
            <input type="text" id="setProfileEmpId" value="${this._esc(prof.id)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileEmail">Email Address *</label>
            <input type="email" id="setProfileEmail" value="${this._esc(prof.email)}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfilePhone">Mobile Number *</label>
            <input type="text" id="setProfilePhone" value="${this._esc(prof.phone)}">
          </div>

          <div class="settings-v2-field">
            <label for="setProfileDesignation">Designation (HR Synced &bull; Read-only)</label>
            <input type="text" id="setProfileDesignation" value="${this._esc(prof.designation || prof.role)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileDept">Department (HR Synced &bull; Read-only)</label>
            <input type="text" id="setProfileDept" value="${this._esc(prof.department)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileHospital">Hospital Name (Read-only)</label>
            <input type="text" id="setProfileHospital" value="${this._esc(activeHosp)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileShifts">Assigned Shifts (HR Synced &bull; Read-only)</label>
            <input type="text" id="setProfileShifts" value="${this._esc(prof.assignedShifts)}" readonly>
          </div>

          <div class="settings-v2-field" style="grid-column: 1 / -1;">
            <label for="setProfileAuthority">Reporting Authority (Read-only)</label>
            <input type="text" id="setProfileAuthority" value="${this._esc(prof.reportingAuthority || "Medical Director")}" readonly>
          </div>
        </div>

        ${this._renderMyLeaveSection()}
      `;
    } else if (tab === "my-shifts") {
      rightPanelHtml = this._renderMyShiftsPanel();
    } else if (tab === "notifications") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Choose which department updates you receive. Critical safety notifications cannot be disabled.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveNotifications()">
            Save Changes
          </button>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Critical Safety Notifications (Always Enforced)</div>
            <div class="pref-desc">Critical patient safety alerts, emergency escalations, and mandatory security notices.</div>
          </div>
          <label class="switch">
            <input type="checkbox" checked disabled>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Task Assignments and Updates</div>
            <div class="pref-desc">Alerts when tasks are updated, completed, or reassigned by staff.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleTaskAssign" ${settings.notifTaskAssignments ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Overdue Tasks</div>
            <div class="pref-desc">Notifications when department tasks pass their scheduled due time.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleOverdueTasks" ${settings.notifOverdueTasks ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Staff Schedule Changes</div>
            <div class="pref-desc">Updates on duty roster drafts, published schedules, and shift allocations.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleSchedChanges" ${settings.notifScheduleChanges ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Leave Updates</div>
            <div class="pref-desc">Notifications when HR updates employee leave requests or coverage needs.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleLeaveUpdates" ${settings.notifLeaveUpdates ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Resource Availability</div>
            <div class="pref-desc">Alerts for room bookings, equipment returns, and maintenance status changes.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleResourceAvail" ${settings.notifResourceAvailability ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Clinic Schedule Changes</div>
            <div class="pref-desc">Notifications when department clinic schedules are created, rescheduled, or cancelled.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleClinicChanges" ${settings.notifClinicChanges ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Incident Escalation Updates</div>
            <div class="pref-desc">Updates when escalated incidents are acknowledged or receive follow-up responses.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleIncidentUpdates" ${settings.notifIncidentUpdates ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>

        <div class="pref-row">
          <div class="pref-info">
            <div class="pref-title">Support Ticket Updates</div>
            <div class="pref-desc">Notifications when IT or Hospital Support replies to your raised support tickets.</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="toggleSupportTickets" ${settings.notifSupportTickets ? "checked" : ""}>
            <span class="slider"></span>
          </label>
        </div>
      `;
    } else if (tab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language Preferences</h2>
            <p class="settings-v2-panel-sub">Select your preferred portal language, date/time format, and display density.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.saveLanguage()">
            Save Changes
          </button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="setPreferredLang">Preferred Language</label>
            <select id="setPreferredLang">
              <option value="English (US)" ${settings.preferredLanguage === "English (US)" ? "selected" : ""}>English (US)</option>
              <option value="English (UK)" ${settings.preferredLanguage === "English (UK)" ? "selected" : ""}>English (UK)</option>
              <option value="Español (Spanish)" ${settings.preferredLanguage === "Español (Spanish)" ? "selected" : ""}>Español (Spanish)</option>
              <option value="Français (French)" ${settings.preferredLanguage === "Français (French)" ? "selected" : ""}>Français (French)</option>
              <option value="Deutsch (German)" ${settings.preferredLanguage === "Deutsch (German)" ? "selected" : ""}>Deutsch (German)</option>
              <option value="हिन्दी (Hindi)" ${settings.preferredLanguage === "हिन्दी (Hindi)" ? "selected" : ""}>हिन्दी (Hindi)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setTimeFormat">Time Format</label>
            <select id="setTimeFormat">
              <option value="12-hour" ${settings.timeFormat === "12-hour" ? "selected" : ""}>12-hour (e.g. 02:30 PM)</option>
              <option value="24-hour" ${settings.timeFormat === "24-hour" ? "selected" : ""}>24-hour (e.g. 14:30)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setDateFormat">Date Format</label>
            <select id="setDateFormat">
              <option value="MM/DD/YYYY" ${settings.dateFormat === "MM/DD/YYYY" ? "selected" : ""}>MM/DD/YYYY</option>
              <option value="DD/MM/YYYY" ${settings.dateFormat === "DD/MM/YYYY" ? "selected" : ""}>DD/MM/YYYY</option>
              <option value="YYYY-MM-DD" ${settings.dateFormat === "YYYY-MM-DD" ? "selected" : ""}>YYYY-MM-DD</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="setDisplayDensity">Display Density</label>
            <select id="setDisplayDensity">
              <option value="Comfortable" ${settings.displayDensity === "Comfortable" ? "selected" : ""}>Comfortable</option>
              <option value="Compact" ${settings.displayDensity === "Compact" ? "selected" : ""}>Compact</option>
            </select>
          </div>
        </div>
      `;
    } else if (tab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password</h2>
            <p class="settings-v2-panel-sub">Update your personal login password. Minimum 8 characters with uppercase, lowercase, number, and symbol.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.submitChangePassword()">
            Save Changes
          </button>
        </div>

        <div style="background:#F8FAF9; border:1px solid #E5E7EB; border-radius:8px; padding:12px 16px; margin-bottom:18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:12.5px;">
          <div>
            <span style="color:#6B7280;">Last Password Update:</span>
            <strong style="color:#15803D; margin-left:6px;">${this._esc(settings.passwordLastChanged)}</strong>
          </div>
        </div>

        <div id="changePasswordFeedback"></div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field" style="grid-column: 1 / -1;">
            <label for="cpCurrentPassword">Current Password *</label>
            <div class="password-input-wrap">
              <input type="password" id="cpCurrentPassword" placeholder="Enter current password">
              <button type="button" class="password-toggle-btn" onclick="SettingsModule.togglePass('cpCurrentPassword', this)" aria-label="Show or hide current password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="cpNewPassword">New Password *</label>
            <div class="password-input-wrap">
              <input type="password" id="cpNewPassword" placeholder="Enter new password">
              <button type="button" class="password-toggle-btn" onclick="SettingsModule.togglePass('cpNewPassword', this)" aria-label="Show or hide new password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>

          <div class="settings-v2-field">
            <label for="cpConfirmPassword">Confirm New Password *</label>
            <div class="password-input-wrap">
              <input type="password" id="cpConfirmPassword" placeholder="Re-enter new password">
              <button type="button" class="password-toggle-btn" onclick="SettingsModule.togglePass('cpConfirmPassword', this)" aria-label="Show or hide confirm password">
                <i data-lucide="eye"></i>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1>Settings</h1>
          <p>Manage your personal profile, notification preferences, language, and password.</p>
        </div>
        <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
          <i data-lucide="arrow-left"></i> Back
        </button>
      </div>

      <!-- TOP PROFILE SUMMARY BANNER CARD -->
      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${prof.photo ? `<img src="${prof.photo}" alt="${this._esc(prof.name)}">` : initials}
          </div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${this._esc(prof.name)}</span>
              <span class="settings-v2-badge-green">&bull; ${this._esc(prof.status)}</span>
              <span class="settings-v2-badge-role">${this._esc(prof.designation || prof.role)}</span>
            </div>
            <div class="settings-v2-meta">
              Employee ID: <strong>${this._esc(prof.id)}</strong> &middot; Shift: ${this._esc(prof.assignedShifts)}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Hospital: <strong>${this._esc(activeHosp)}</strong> &middot; Department: <strong>${this._esc(prof.department)}</strong> &middot; Reports to: <strong>${this._esc(prof.reportingAuthority || "Medical Director")}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="leadAvatarUploadInput" accept="image/*" style="display:none;" onchange="SettingsModule.handleAvatarUpload(this)">
          <button type="button" class="settings-v2-upload-btn" onclick="document.getElementById('leadAvatarUploadInput').click()">
            Upload Profile Photo
          </button>
        </div>
      </div>

      <!-- TWO-COLUMN PREFERENCES WORKSPACE -->
      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">PERSONAL SETTINGS</div>
          ${navItems.map(item => `
            <button type="button" class="settings-v2-nav-item ${tab === item.id ? "active" : ""}" onclick="Navigation.navigateTo('settings', { tab: '${item.id}' })">
              <i data-lucide="${item.icon}"></i>
              <span>${item.label}</span>
            </button>
          `).join("")}
        </aside>

        <section class="settings-v2-panel">
          ${rightPanelHtml}
        </section>
      </div>
    `;
  },

  togglePass(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPass = input.type === "password";
    input.type = isPass ? "text" : "password";
    btn.innerHTML = `<i data-lucide="${isPass ? "eye-off" : "eye"}"></i>`;
    if (window.lucide) lucide.createIcons();
  },

  handleAvatarUpload(input) {
    if (!input || !input.files || !input.files[0]) return;
    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = (e) => {
      DataStore.updateProfile({ photo: e.target.result });
      if (window.App) {
        App.updateHeaderProfile();
        App.showToast("Profile Photo Updated", "Your profile photo has been updated.", "success");
      }
      this.render(document.getElementById("mainContent"), { tab: this._activeTab });
      if (window.lucide) lucide.createIcons();
    };
    reader.readAsDataURL(file);
  },

  saveProfile() {
    const name = (document.getElementById("setProfileFullName")?.value || "").trim();
    const email = (document.getElementById("setProfileEmail")?.value || "").trim();
    const phone = (document.getElementById("setProfilePhone")?.value || "").trim();

    if (!name || !email || !phone) {
      if (window.App) App.showToast("Validation Error", "Full Name, Email Address, and Mobile Number are required.", "error");
      return;
    }

    DataStore.updateProfile({ name, email, phone });
    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Profile Saved", "Your personal profile details have been updated.", "success");
    }
    this.render(document.getElementById("mainContent"), { tab: "profile" });
    if (window.lucide) lucide.createIcons();
  },

  saveNotifications() {
    DataStore.updateSettings({
      notifCriticalSafety: true,
      notifTaskAssignments: Boolean(document.getElementById("toggleTaskAssign")?.checked),
      notifOverdueTasks: Boolean(document.getElementById("toggleOverdueTasks")?.checked),
      notifScheduleChanges: Boolean(document.getElementById("toggleSchedChanges")?.checked),
      notifLeaveUpdates: Boolean(document.getElementById("toggleLeaveUpdates")?.checked),
      notifResourceAvailability: Boolean(document.getElementById("toggleResourceAvail")?.checked),
      notifClinicChanges: Boolean(document.getElementById("toggleClinicChanges")?.checked),
      notifIncidentUpdates: Boolean(document.getElementById("toggleIncidentUpdates")?.checked),
      notifSupportTickets: Boolean(document.getElementById("toggleSupportTickets")?.checked)
    });
    if (window.App) App.showToast("Preferences Saved", "Your notification preferences have been updated.", "success");
  },

  saveLanguage() {
    const preferredLanguage = document.getElementById("setPreferredLang")?.value || "English (US)";
    const timeFormat = document.getElementById("setTimeFormat")?.value || "12-hour";
    const dateFormat = document.getElementById("setDateFormat")?.value || "MM/DD/YYYY";
    const displayDensity = document.getElementById("setDisplayDensity")?.value || "Comfortable";

    DataStore.updateSettings({ preferredLanguage, timeFormat, dateFormat, displayDensity });
    if (window.App) App.showToast("Language Updated", `Preferences saved (${preferredLanguage}).`, "success");
  },

  submitChangePassword() {
    const currentPass = document.getElementById("cpCurrentPassword")?.value || "";
    const newPass = document.getElementById("cpNewPassword")?.value || "";
    const confirmPass = document.getElementById("cpConfirmPassword")?.value || "";
    const fb = document.getElementById("changePasswordFeedback");

    const res = AuthService.changePassword(currentPass, newPass, confirmPass);
    if (!res.ok) {
      if (fb) {
        fb.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    if (window.App) App.showToast("Password Updated", res.message, "success");
    this.render(document.getElementById("mainContent"), { tab: "password" });
    const newFb = document.getElementById("changePasswordFeedback");
    if (newFb) {
      newFb.innerHTML = `<div class="alert-box success"><i data-lucide="check-circle-2"></i><span>${this._esc(res.message)}</span></div>`;
    }
    if (window.lucide) lucide.createIcons();
  },

  /* ========================================================================
     1. PROFILE PAGE — MY LEAVE (NURSE PORTAL DESIGN)
     ======================================================================== */
  _renderMyLeaveSection() {
    const ld = DataStore.getPersonalLeaveData();
    const bal = ld.balances;
    const reqs = ld.requests || [];
    const pendingCount = reqs.filter(r => r.status === "Pending").length;
    const subTab = this._leaveSubTab || "requests";
    const visibleRows = subTab === "requests"
      ? reqs.filter(r => r.status === "Pending")
      : reqs;

    return `
      <div style="border-top:1px solid #E5E7EB; margin-top:24px; padding-top:20px;">
        <div class="settings-v2-panel-header" style="margin-bottom:14px;">
          <div>
            <h2 class="settings-v2-panel-title">My Leave</h2>
            <p class="settings-v2-panel-sub">Personal leave balances, leave applications, and HR approval tracking. Department Leads cannot approve their own leave.</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="SettingsModule.openApplyLeaveModal()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="calendar-plus" style="width:14px; height:14px;"></i> Apply for Leave
          </button>
        </div>

        <!-- LEAVE BALANCE STRIP (MATCHING NURSE PORTAL) -->
        <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:16px;">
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
            <div style="font-size:18px; font-weight:700; color:${pendingCount > 0 ? '#D97706' : '#111827'}; margin-top:2px;">${pendingCount} <span style="font-size:11.5px; font-weight:500; color:#6B7280;">awaiting HR</span></div>
          </div>
        </div>

        <!-- SUB-TABS: MY LEAVE REQUESTS vs LEAVE HISTORY -->
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:14px; border-bottom:1px solid #E5E7EB; padding-bottom:10px;">
          <button type="button" class="cp-pill ${subTab === 'requests' ? 'active' : ''}" onclick="SettingsModule.switchLeaveSubTab('requests')">
            My Leave Requests (${pendingCount})
          </button>
          <button type="button" class="cp-pill ${subTab === 'history' ? 'active' : ''}" onclick="SettingsModule.switchLeaveSubTab('history')">
            Leave History (${reqs.length})
          </button>
        </div>

        <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
          <table class="cp-table">
            <thead>
              <tr>
                <th style="padding:10px 14px;">Leave Type</th>
                <th style="padding:10px 14px;">Dates &amp; Duration</th>
                <th style="padding:10px 14px;">HR Workflow</th>
                <th style="padding:10px 14px;">Status</th>
                <th style="padding:10px 14px; text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${visibleRows.length === 0 ? `
                <tr><td colspan="5" style="text-align:center; padding:24px; color:#6B7280;">No ${subTab === 'requests' ? 'pending leave requests' : 'leave history records'} found.</td></tr>
              ` : visibleRows.map(r => {
                const stStyle = r.status === "Approved"
                  ? "background:#DCFCE7; color:#15803D;"
                  : r.status === "Rejected"
                    ? "background:#FEE2E2; color:#B91C1C;"
                    : r.status === "Cancelled"
                      ? "background:#F3F4F6; color:#6B7280;"
                      : "background:#FEF3C7; color:#92400E;";
                return `
                  <tr style="cursor:default;">
                    <td style="padding:11px 14px;">
                      <div style="font-weight:600; font-size:12.5px; color:#111827;">${this._esc(r.type)}</div>
                      <div class="cp-patient-meta">${this._esc(r.id)} &bull; ${this._esc(r.session)}</div>
                    </td>
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <div style="font-weight:600; font-size:12.5px; color:#111827;">${this._esc(r.fromDate)}${r.toDate && r.toDate !== r.fromDate ? ` &rarr; ${this._esc(r.toDate)}` : ''}</div>
                      <div class="cp-patient-meta">${r.days} ${r.days === 1 ? 'day' : 'days'}</div>
                    </td>
                    <td style="padding:11px 14px; font-size:12px; color:#4B5563;">${this._esc(r.approverNote)}</td>
                    <td style="padding:11px 14px; white-space:nowrap;">
                      <span style="display:inline-flex; padding:3px 8px; border-radius:6px; font-size:11px; font-weight:600; ${stStyle}">${this._esc(r.status)}</span>
                    </td>
                    <td style="padding:11px 14px; text-align:right; white-space:nowrap;">
                      <div style="display:inline-flex; gap:6px;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="SettingsModule.viewPersonalLeaveModal('${r.id}')">View</button>
                        ${r.status === "Pending" ? `
                          <button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C; border-color:#FECACA;" onclick="SettingsModule.cancelPersonalLeave('${r.id}')">Cancel</button>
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
    `;
  },

  switchLeaveSubTab(tab) {
    this._leaveSubTab = tab;
    this.render(document.getElementById("mainContent"), { tab: "profile" });
    if (window.lucide) lucide.createIcons();
  },

  openApplyLeaveModal() {
    const ld = DataStore.getPersonalLeaveData();
    const bal = ld.balances;
    const todayIso = new Date().toISOString().split("T")[0];

    App.openModal(
      "Apply for Leave",
      `
      <div id="plvErr"></div>
      <div style="font-size:13px; line-height:1.5;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin:0;">
            <label for="plvType"><strong>Leave Type *</strong></label>
            <select id="plvType" class="form-control">
              <option value="Annual Leave">Annual Leave (${bal.annual.remaining} days left)</option>
              <option value="Sick Leave">Sick Leave (${bal.sick.remaining} days left)</option>
              <option value="Casual Leave">Casual Leave (${bal.casual.remaining} days left)</option>
              <option value="Emergency Leave">Emergency Leave</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label for="plvSession"><strong>Full Day / Half Day</strong></label>
            <select id="plvSession" class="form-control" onchange="SettingsModule.updateLeaveDurationPreview()">
              <option value="Full Day" selected>Full Day</option>
              <option value="Half Day (Morning)">Half Day (0.5 day)</option>
              <option value="Half Day (Afternoon)">Half Day (0.5 day)</option>
            </select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div class="form-group" style="margin:0;">
            <label for="plvFrom"><strong>Start Date *</strong></label>
            <input type="date" id="plvFrom" class="form-control" value="${todayIso}" onchange="SettingsModule.updateLeaveDurationPreview()">
          </div>
          <div class="form-group" style="margin:0;">
            <label for="plvTo"><strong>End Date *</strong></label>
            <input type="date" id="plvTo" class="form-control" value="${todayIso}" onchange="SettingsModule.updateLeaveDurationPreview()">
          </div>
        </div>

        <div style="padding:8px 12px; border-radius:7px; background:#F9FAFB; border:1px solid #E5E7EB; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; font-size:12px;">
          <span style="color:#6B7280;">Total Days (Auto-calculated):</span>
          <strong id="plvDurationPreview" style="color:#111827;">1 day (Full Day)</strong>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="plvReason"><strong>Reason *</strong></label>
          <textarea id="plvReason" class="form-control" rows="2" placeholder="Enter reason for leave and coverage notes..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom:0;">
          <label for="plvDoc"><strong>Supporting Document (Optional)</strong></label>
          <input type="file" id="plvDoc" class="form-control">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="SettingsModule.submitPersonalLeave()">Submit Request</button>
      `
    );
    this.updateLeaveDurationPreview();
  },

  _calcLeaveDays() {
    const f = document.getElementById("plvFrom")?.value;
    const t = document.getElementById("plvTo")?.value || f;
    const sess = document.getElementById("plvSession")?.value || "Full Day";
    if (!f) return { valid: false, days: 0 };
    const start = new Date(f + "T00:00:00");
    const end = new Date(t + "T00:00:00");
    if (end < start) return { valid: false, days: 0 };
    const diff = Math.round((end - start) / 86400000) + 1;
    const days = (diff === 1 && sess !== "Full Day") ? 0.5 : diff;
    return { valid: true, days, sess, f, t };
  },

  updateLeaveDurationPreview() {
    const preview = document.getElementById("plvDurationPreview");
    if (!preview) return;
    const res = this._calcLeaveDays();
    if (!res.valid) {
      preview.innerHTML = `<span style="color:#DC2626;">End date cannot be before start date</span>`;
      return;
    }
    preview.textContent = `${res.days} ${res.days === 1 ? "day" : "days"} (${res.sess})`;
  },

  submitPersonalLeave() {
    const type = document.getElementById("plvType")?.value || "Annual Leave";
    const reason = (document.getElementById("plvReason")?.value || "").trim();
    const fileInput = document.getElementById("plvDoc");
    const attachmentName = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0].name : "";
    const calc = this._calcLeaveDays();
    const err = document.getElementById("plvErr");

    if (!calc.valid || !reason) {
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>Please enter valid dates and a reason for leave.</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    const req = DataStore.applyPersonalLeave({
      type,
      fromDate: calc.f,
      toDate: calc.t,
      session: calc.sess,
      days: calc.days,
      reason,
      attachmentName
    });

    App.closeModal();
    App.showToast("Leave Submitted", `Leave request ${req.id} submitted to HR for approval.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "profile" });
    if (window.lucide) lucide.createIcons();
  },

  viewPersonalLeaveModal(leaveId) {
    const r = DataStore.getPersonalLeaveData().requests.find(x => x.id === leaveId);
    if (!r) return;
    App.openModal(
      `Leave Request — ${r.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <p><strong>Leave Type:</strong> ${this._esc(r.type)} (${this._esc(r.session)})<br>
        <strong>Period:</strong> ${this._esc(r.fromDate)} to ${this._esc(r.toDate)} (${r.days} ${r.days === 1 ? 'day' : 'days'})<br>
        <strong>Status:</strong> ${this._esc(r.status)}<br>
        <strong>Applied On:</strong> ${this._esc(r.appliedOn)}<br>
        <strong>HR Workflow:</strong> ${this._esc(r.approverNote)}<br>
        <strong>Reason:</strong> ${this._esc(r.reason)}
        ${r.attachmentName ? `<br><strong>Document:</strong> ${this._esc(r.attachmentName)}` : ""}</p>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${r.status === "Pending" ? `<button type="button" class="btn btn-danger" onclick="App.closeModal(); SettingsModule.cancelPersonalLeave('${r.id}')">Cancel Request</button>` : ""}
      `
    );
  },

  cancelPersonalLeave(leaveId) {
    DataStore.cancelPersonalLeave(leaveId);
    App.showToast("Leave Cancelled", `Leave request ${leaveId} cancelled.`, "info");
    this.render(document.getElementById("mainContent"), { tab: "profile" });
    if (window.lucide) lucide.createIcons();
  },

  /* ========================================================================
     2. SETTINGS PAGE — MY SHIFTS (NURSE PORTAL DUTY ROSTER DESIGN)
     ======================================================================== */
  _renderMyShiftsPanel() {
    const allShifts = DataStore.getPersonalShifts(14, 21);
    const todayIso = new Date().toISOString().slice(0, 10);
    const weekStart = window.SharedService ? SharedService.getWeekStart(todayIso) : todayIso;
    const weekEnd = window.SharedService ? SharedService.addDays(weekStart, 6) : todayIso;

    const filterBtns = [
      { id: "today", label: "Today's Shift" },
      { id: "upcoming", label: "Upcoming Shifts" },
      { id: "weekly", label: "Weekly Schedule" },
      { id: "calendar", label: "Monthly Calendar" },
      { id: "previous", label: "Previous Shifts" },
      { id: "off", label: "Weekly Off" },
      { id: "leave", label: "Approved Leave" }
    ];

    let rows = allShifts;
    if (this._shiftFilter === "today") rows = allShifts.filter(s => s.date === todayIso);
    else if (this._shiftFilter === "upcoming") rows = allShifts.filter(s => s.date >= todayIso && s.kind === "shift");
    else if (this._shiftFilter === "weekly") rows = allShifts.filter(s => s.date >= weekStart && s.date <= weekEnd);
    else if (this._shiftFilter === "previous") rows = allShifts.filter(s => s.date < todayIso && s.kind === "shift").reverse();
    else if (this._shiftFilter === "off") rows = allShifts.filter(s => s.kind === "off");
    else if (this._shiftFilter === "leave") rows = allShifts.filter(s => s.kind === "leave");

    return `
      <div class="settings-v2-panel-header">
        <div>
          <h2 class="settings-v2-panel-title">My Shifts</h2>
          <p class="settings-v2-panel-sub">Your HR-approved shifts, weekly schedule, and approved leaves. Personal schedules are read-only here.</p>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px;">
        ${filterBtns.map(b => `
          <button type="button" class="cp-pill ${this._shiftFilter === b.id ? "active" : ""}" onclick="SettingsModule.setShiftFilter('${b.id}')">
            ${b.label}
          </button>
        `).join("")}
      </div>

      ${this._shiftFilter === "calendar" ? this._renderMyShiftsCalendar(allShifts, todayIso) : `
        <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
          <table class="cp-table">
            <thead>
              <tr>
                <th style="padding:10px 12px;">Date</th>
                <th style="padding:10px 12px;">Shift Name</th>
                <th style="padding:10px 12px;">Start &amp; End Time</th>
                <th style="padding:10px 12px;">Department &amp; Area</th>
                <th style="padding:10px 12px;">Responsibilities</th>
                <th style="padding:10px 12px;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length === 0 ? `
                <tr><td colspan="6" style="text-align:center; padding:24px; color:#6B7280;">No shifts found for this view.</td></tr>
              ` : rows.map(s => {
                const badgeCls = s.kind === "leave" ? "mdr-chip-amber" : s.kind === "off" ? "mdr-chip" : "mdr-chip-green";
                return `
                  <tr style="cursor:default;">
                    <td style="padding:10px 12px; white-space:nowrap;">
                      <strong>${this._esc(s.date)}</strong>
                      ${s.date === todayIso ? `<span class="mdr-chip mdr-chip-dark" style="margin-left:4px; padding:1px 6px; font-size:10px;">Today</span>` : ""}
                    </td>
                    <td style="padding:10px 12px; font-weight:600; color:#111827;">${this._esc(s.shiftName)}</td>
                    <td style="padding:10px 12px; white-space:nowrap; font-family:'JetBrains Mono', monospace; font-size:11.5px;">${this._esc(s.startTime)}${s.endTime !== "—" ? ` – ${this._esc(s.endTime)}` : ""}</td>
                    <td style="padding:10px 12px;">
                      <div style="font-weight:600; font-size:12px;">${this._esc(s.department)}</div>
                      <div style="font-size:11px; color:#6B7280;">${this._esc(s.area)}</div>
                    </td>
                    <td style="padding:10px 12px; font-size:12px; color:#4B5563;">${this._esc(s.responsibilities)}</td>
                    <td style="padding:10px 12px; white-space:nowrap;">
                      <span class="mdr-chip ${badgeCls}">${this._esc(s.status)}</span>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `}
    `;
  },

  _renderMyShiftsCalendar(allShifts, todayIso) {
    const ym = this._calendarMonth || todayIso.slice(0, 7);
    const [year, month] = ym.split("-").map(Number);
    const firstDt = new Date(Date.UTC(year, month - 1, 1));
    const firstWeekday = (firstDt.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const monthLabel = firstDt.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
    const prevYm = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
    const nextYm = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);

    const ld = DataStore.getPersonalLeaveData();
    const approvedLeaves = ld.requests.filter(r => r.status === "Approved");
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ empty: true });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`;
      const match = allShifts.find(s => s.date === iso);
      const leave = approvedLeaves.find(lv => iso >= lv.fromDate && iso <= lv.toDate);
      const wd = new Date(iso + "T00:00:00").getDay();
      const item = leave
        ? { cls: "leave", label: leave.type }
        : match
          ? { cls: match.kind === "off" ? "dayoff" : "shift", label: match.shiftName }
          : (wd === 0 || wd === 6)
            ? { cls: "dayoff", label: "Weekly Off" }
            : { cls: "shift", label: "Day Lead Shift" };
      cells.push({ empty: false, day: d, iso, item });
    }

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
        <div style="font-size:14px; font-weight:700; color:#111827;">${this._esc(monthLabel)}</div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsModule.setCalendarMonth('${prevYm}')">&larr; Prev Month</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsModule.setCalendarMonth('${todayIso.slice(0, 7)}')">Current Month</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="SettingsModule.setCalendarMonth('${nextYm}')">Next Month &rarr;</button>
        </div>
      </div>
      <div class="mdr-cal-grid">
        ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(h => `<div class="mdr-cal-head">${h}</div>`).join("")}
        ${cells.map(c => {
          if (c.empty) return `<div class="mdr-cal-cell outside"></div>`;
          const isToday = c.iso === todayIso;
          return `
            <div class="mdr-cal-cell ${isToday ? "today" : ""}">
              <div class="mdr-cal-day">
                <span>${c.day}</span>
                ${isToday ? `<span class="mdr-chip mdr-chip-dark" style="padding:0 5px; font-size:9.5px;">Today</span>` : ""}
              </div>
              <div class="mdr-cal-item ${c.item.cls}" title="${this._esc(c.item.label)}">${this._esc(c.item.label)}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  setShiftFilter(f) {
    this._shiftFilter = f;
    this.render(document.getElementById("mainContent"), { tab: "my-shifts" });
    if (window.lucide) lucide.createIcons();
  },

  setCalendarMonth(ym) {
    this._calendarMonth = ym;
    this.render(document.getElementById("mainContent"), { tab: "my-shifts" });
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

window.settingsModule = SettingsModule;
window.SettingsModule = SettingsModule;
