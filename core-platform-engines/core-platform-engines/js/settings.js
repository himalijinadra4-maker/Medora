/**
 * SETTINGS.JS — SETTINGS & PREFERENCES (INCLUDING PROFILE)
 * Reuses the exact Nurse Portal settings-v2-* layout and internal tab structure:
 * profile | leaves | notifications | language | password | audit
 */

const SettingsModule = {
  _section: "profile",
  _auditFilters: { search: "", dateFrom: "", dateTo: "", portal: "all", activityType: "all", facility: "all" },

  setAuditFilter(key, val) {
    this._auditFilters[key] = val;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "audit" });
  },

  verifyAuditIntegrity() {
    if (!window.CoreAuditEngine) return;
    const res = CoreAuditEngine.verifyIntegrity();
    App.showToast(
      res.valid ? "Audit Chain Intact" : "Integrity Issue Detected",
      res.valid
        ? `Verified ${res.checked} append-only records (Retention: ${res.retentionYears} yrs, Queued offline: ${res.queuedOffline}).`
        : `Hash mismatch detected at ${res.brokenAt}.`,
      res.valid ? "success" : "danger"
    );
  },

  downloadAuditCsv() {
    if (!window.CoreAuditEngine) return;
    const csv = CoreAuditEngine.exportCsv(this._auditFilters);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    App.showToast("Report Downloaded", "Authorized audit CSV report generated.", "success");
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "audit" });
  },

  openAuditDetail(eventId) {
    if (!window.CoreAuditEngine) return;
    const e = CoreAuditEngine.getEventById(eventId);
    if (!e) return;
    const integrity = CoreAuditEngine.verifyIntegrity();
    App.openModal(
      `Audit Event Details — ${e.eventId}`,
      `
        <div style="font-size:12.5px; line-height:1.65; color:#374151;">
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div><strong>User:</strong> ${DataStore.escapeHtml(e.user)} (${DataStore.escapeHtml(e.role)})</div>
            <div><strong>Timestamp:</strong> ${DataStore.escapeHtml(e.timestamp)}</div>
            <div><strong>Portal:</strong> ${DataStore.escapeHtml(e.portal)}</div>
            <div><strong>Module:</strong> ${DataStore.escapeHtml(e.module)}</div>
            <div><strong>Context / Facility:</strong> ${DataStore.escapeHtml(e.facility)}</div>
            <div><strong>Integrity Status:</strong> ${integrity.valid ? 'Verified (Hash-Chain Intact)' : 'Mismatch'}</div>
          </div>
          <div style="margin-bottom:8px;"><strong>Action:</strong> ${DataStore.escapeHtml(e.action)}</div>
          <div style="margin-bottom:8px;"><strong>Record Reference:</strong> <code>${DataStore.escapeHtml(e.recordRef)}</code></div>
          <div style="margin-bottom:8px;"><strong>Reason:</strong> ${DataStore.escapeHtml(e.reason || "—")}</div>
          <div style="margin-bottom:8px;"><strong>Details:</strong> ${DataStore.escapeHtml(e.details || "—")}</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-top:10px;">
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px 10px;">
              <div style="font-size:11px; font-weight:700; color:#6B7280;">Previous Value</div>
              <div>${DataStore.escapeHtml(e.prevValue || "—")}</div>
            </div>
            <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px 10px;">
              <div style="font-size:11px; font-weight:700; color:#6B7280;">Updated Value</div>
              <div>${DataStore.escapeHtml(e.newValue || "—")}</div>
            </div>
          </div>
          <div style="margin-top:10px; font-size:11px; color:#6B7280;">
            Demo simulation hash: <code>${DataStore.escapeHtml(e.hash || "queued-offline")}</code> (Append-only; edit/delete disabled).
          </div>
        </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  switchSection(section) {
    this._section = section;
    if (window.Navigation) {
      Navigation.navigateTo("settings", { tab: section });
    }
  },

  saveProfile() {
    const name = (document.getElementById("setProfileFullName")?.value || "").trim();
    const email = (document.getElementById("setProfileEmail")?.value || "").trim();
    const phone = (document.getElementById("setProfilePhone")?.value || "").trim();
    const department = (document.getElementById("setProfileDepartment")?.value || "").trim();
    const workingHours = (document.getElementById("setProfileShift")?.value || "").trim();
    const qualifications = (document.getElementById("setProfileQualifications")?.value || "").trim();

    if (!name || !email) {
      App.showToast("Validation", "Full name and institutional email are required.", "warning");
      return;
    }

    DataStore.updateProfile({ name, email, phone, department, workingHours, qualifications });
    DataStore.logActivity("Profile Updated", `Updated profile details for ${name}.`, "profile");
    if (window.App) {
      App.updateHeaderProfile();
      App.showToast("Profile Saved", "Your profile settings have been updated.", "success");
    }
    this.render(document.getElementById("mainContent"), { tab: "profile" });
  },

  saveNotifications() {
    DataStore.updateSettings({
      notifySyncFailures: Boolean(document.getElementById("toggleNotifySync")?.checked),
      notifyConflictResolution: Boolean(document.getElementById("toggleNotifyConflict")?.checked),
      notifySchemaDrift: Boolean(document.getElementById("toggleNotifySchema")?.checked),
      notifyOfflineMode: Boolean(document.getElementById("toggleNotifyOffline")?.checked),
      digestFrequency: document.getElementById("selectDigestFreq")?.value || "Daily Summary"
    });
    DataStore.logActivity("Notifications Updated", "Updated notification preferences.", "settings");
    App.showToast("Preferences Saved", "Notification preferences updated.", "success");
  },

  saveLanguage() {
    DataStore.updateSettings({
      language: document.getElementById("selectLanguage")?.value || "English (US)",
      timezone: document.getElementById("selectTimezone")?.value || "Asia/Kolkata (IST)",
      dateFormat: document.getElementById("selectDateFormat")?.value || "DD MMM YYYY",
      compactTables: Boolean(document.getElementById("toggleCompactTables")?.checked),
      hideSensitiveIds: Boolean(document.getElementById("toggleHideIds")?.checked)
    });
    DataStore.logActivity("Language Updated", "Updated language and display preferences.", "settings");
    App.showToast("Language Saved", "Regional and display preferences updated.", "success");
  },

  savePlatformPrefs() {
    if (!window.CoreSharedServices) return;
    const res = CoreSharedServices.updateConfig({
      defaultLanguage: document.getElementById("platLang")?.value || "English (US)",
      dateFormat: document.getElementById("platDateFmt")?.value || "DD MMM YYYY",
      timezone: document.getElementById("platTz")?.value || "Asia/Kolkata (IST)",
      defaultReportFormat: document.getElementById("platRptFmt")?.value || "PDF"
    });
    App.showToast(res.queued ? "Queued Offline" : "Platform Defaults Saved", res.message || "Platform preferences updated.", res.ok ? "success" : "warning");
    this.render(document.getElementById("mainContent"), { tab: "platform" });
  },

  savePassword() {
    const cur = document.getElementById("pwdCurrent")?.value || "";
    const next = document.getElementById("pwdNew")?.value || "";
    const confirm = document.getElementById("pwdConfirm")?.value || "";
    if (!cur || !next || !confirm) {
      App.showToast("Validation", "Please fill in all password fields.", "warning");
      return;
    }
    if (next.length < 8) {
      App.showToast("Validation", "New password must be at least 8 characters.", "warning");
      return;
    }
    if (next !== confirm) {
      App.showToast("Validation", "New password and confirmation do not match.", "warning");
      return;
    }
    DataStore.logActivity("Password Changed", "Account password updated (demo mode).", "security");
    App.showToast("Password Updated", "Password updated in demo session.", "success");
    this.render(document.getElementById("mainContent"), { tab: "password" });
  },

  handleAvatarUpload(input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      DataStore.updateProfile({ photo: e.target.result });
      App.updateHeaderProfile();
      App.showToast("Photo Updated", "Profile picture updated.", "success");
      this.render(document.getElementById("mainContent"), { tab: this._section });
    };
    reader.readAsDataURL(file);
  },

  render(container, params = {}) {
    if (!container) return;

    let requestedTab = params.tab || this._section || "profile";
    if (requestedTab === "preferences") requestedTab = "profile";
    if (!["profile", "leaves", "notifications", "language", "platform", "password", "audit"].includes(requestedTab)) {
      requestedTab = "profile";
    }
    this._section = requestedTab;

    const data = DataStore.get();
    const prof = DataStore.getProfile();
    const settings = DataStore.getSettings();
    const activeHosp = DataStore.getActiveHospital();
    const initials = (prof.name || "PA").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "PA";

    const navItems = [
      { id: "profile", label: "Profile Settings", icon: "user" },
      { id: "leaves", label: "Leave & Holidays", icon: "calendar-days" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "language", label: "Language", icon: "globe" },
      { id: "platform", label: "Platform Preferences", icon: "sliders" },
      { id: "password", label: "Change Password", icon: "lock" },
      { id: "audit", label: "Audit Log", icon: "shield-check" }
    ];

    let rightPanelHtml = "";

    if (requestedTab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Profile Settings</h2>
            <p class="settings-v2-panel-sub">Platform team credentials, contact details, working hours and role status</p>
          </div>
          <button class="settings-v2-save-btn" onclick="SettingsModule.saveProfile()">
            Save Profile Settings
          </button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="setProfileFullName">Full Legal Name *</label>
            <input type="text" id="setProfileFullName" value="${DataStore.escapeHtml(prof.name)}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfileStaffId">Medora Staff ID (Read-only)</label>
            <input type="text" id="setProfileStaffId" value="${DataStore.escapeHtml(prof.id)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileEmail">Institutional Email *</label>
            <input type="email" id="setProfileEmail" value="${DataStore.escapeHtml(prof.email)}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfilePhone">Contact Number *</label>
            <input type="text" id="setProfilePhone" value="${DataStore.escapeHtml(prof.phone)}">
          </div>

          <div class="settings-v2-field">
            <label for="setProfileHospital">Assigned Hospital / Facility (Read-only)</label>
            <input type="text" id="setProfileHospital" value="${DataStore.escapeHtml(activeHosp)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileDepartment">Department *</label>
            <input type="text" id="setProfileDepartment" value="${DataStore.escapeHtml(prof.department)}">
          </div>

          <div class="settings-v2-field">
            <label for="setProfileShift">Working Hours *</label>
            <input type="text" id="setProfileShift" value="${DataStore.escapeHtml(prof.workingHours)}">
          </div>
          <div class="settings-v2-field">
            <label for="setProfileStatus">Affiliation Status (Read-only)</label>
            <input type="text" id="setProfileStatus" value="${DataStore.escapeHtml(prof.status || 'Active')}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setProfileLicense">Platform Credential ID (Read-only)</label>
            <input type="text" id="setProfileLicense" value="${DataStore.escapeHtml(prof.licenseNo)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setProfileQualifications">Qualifications *</label>
            <input type="text" id="setProfileQualifications" value="${DataStore.escapeHtml(prof.qualifications)}">
          </div>
        </div>
      `;
    } else if (requestedTab === "leaves") {
      const leaves = data.leaves || { balances: { annual: 14, sick: 6, casual: 4 }, requests: [], holidays: [] };
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Leave &amp; Holidays</h2>
            <p class="settings-v2-panel-sub">View leave balances, submitted requests, and upcoming hospital holidays</p>
          </div>
        </div>

        <div class="core-leave-grid">
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB;">
            <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Annual Leave</div>
            <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${leaves.balances.annual} days</div>
          </div>
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB;">
            <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Sick Leave</div>
            <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${leaves.balances.sick} days</div>
          </div>
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; background:#F9FAFB;">
            <div style="font-size:11px; color:#6B7280; font-weight:600; text-transform:uppercase;">Casual Leave</div>
            <div style="font-size:20px; font-weight:700; color:#111827; margin-top:4px;">${leaves.balances.casual} days</div>
          </div>
        </div>

        <div style="font-size:12.5px; font-weight:700; color:#111827; margin-bottom:8px;">Upcoming Holidays</div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Holiday</th>
                <th>Date</th>
                <th>Day</th>
              </tr>
            </thead>
            <tbody>
              ${(leaves.holidays || []).map(h => `
                <tr>
                  <td style="font-weight:600;">${DataStore.escapeHtml(h.name)}</td>
                  <td>${DataStore.escapeHtml(h.date)}</td>
                  <td style="color:#6B7280;">${DataStore.escapeHtml(h.day)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (requestedTab === "notifications") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Choose which platform status alerts appear in your notification feed</p>
          </div>
          <button class="settings-v2-save-btn" onclick="SettingsModule.saveNotifications()">
            Save Preferences
          </button>
        </div>

        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Background Sync Failures</div>
              <div style="font-size:12px; color:#6B7280;">Notify when a background sync pass encounters an error</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleNotifySync" ${settings.notifySyncFailures ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Conflict Resolutions (Server Wins)</div>
              <div style="font-size:12px; color:#6B7280;">Notify when server data overrides an older local version</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleNotifyConflict" ${settings.notifyConflictResolution ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Schema Integrity Checks</div>
              <div style="font-size:12px; color:#6B7280;">Alert if a FHIR R4 reference check reports a missing target</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleNotifySchema" ${settings.notifySchemaDrift ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; padding-bottom:12px; border-bottom:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Offline Read-Only Mode Changes</div>
              <div style="font-size:12px; color:#6B7280;">Show status notice when connectivity switches offline or online</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleNotifyOffline" ${settings.notifyOfflineMode ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>

          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; font-size:12px; color:#4B5563;">
            <strong>Mandatory Clinical Safety Notifications:</strong> Always enabled and cannot be turned off through personal preferences.
          </div>

          <div class="settings-v2-field" style="max-width:280px;">
            <label for="selectDigestFreq">Summary Digest Frequency</label>
            <select id="selectDigestFreq" data-no-search="true">
              <option value="Real-time" ${settings.digestFrequency === "Real-time" ? "selected" : ""}>Real-time</option>
              <option value="Daily Summary" ${settings.digestFrequency === "Daily Summary" ? "selected" : ""}>Daily Summary</option>
              <option value="Weekly Summary" ${settings.digestFrequency === "Weekly Summary" ? "selected" : ""}>Weekly Summary</option>
            </select>
          </div>
        </div>
      `;
    } else if (requestedTab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language &amp; Display</h2>
            <p class="settings-v2-panel-sub">Regional language, timezone, date formatting and table display preferences</p>
          </div>
          <button class="settings-v2-save-btn" onclick="SettingsModule.saveLanguage()">
            Save Settings
          </button>
        </div>

        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="selectLanguage">Display Language</label>
            <select id="selectLanguage" data-no-search="true">
              <option value="English (US)" ${settings.language === "English (US)" ? "selected" : ""}>English (US)</option>
              <option value="English (UK)" ${settings.language === "English (UK)" ? "selected" : ""}>English (UK)</option>
              <option value="English (IN)" ${settings.language === "English (IN)" ? "selected" : ""}>English (India)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="selectTimezone">Timezone</label>
            <select id="selectTimezone" data-no-search="true">
              <option value="Asia/Kolkata (IST)" ${settings.timezone === "Asia/Kolkata (IST)" ? "selected" : ""}>Asia/Kolkata (IST)</option>
              <option value="UTC" ${settings.timezone === "UTC" ? "selected" : ""}>UTC</option>
              <option value="America/New_York (EST)" ${settings.timezone === "America/New_York (EST)" ? "selected" : ""}>America/New_York (EST)</option>
            </select>
          </div>

          <div class="settings-v2-field">
            <label for="selectDateFormat">Date Format</label>
            <select id="selectDateFormat" data-no-search="true">
              <option value="DD MMM YYYY" ${settings.dateFormat === "DD MMM YYYY" ? "selected" : ""}>DD MMM YYYY</option>
              <option value="YYYY-MM-DD" ${settings.dateFormat === "YYYY-MM-DD" ? "selected" : ""}>YYYY-MM-DD (ISO)</option>
              <option value="MM/DD/YYYY" ${settings.dateFormat === "MM/DD/YYYY" ? "selected" : ""}>MM/DD/YYYY</option>
            </select>
          </div>
        </div>

        <div style="margin-top:16px; display:flex; flex-direction:column; gap:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Compact Tables</div>
              <div style="font-size:12px; color:#6B7280;">Use tighter vertical spacing in summary tables</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleCompactTables" ${settings.compactTables ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding-top:12px; border-top:1px solid #E5E7EB;">
            <div>
              <div style="font-weight:600; font-size:13px; color:#111827;">Mask Patient Identifiers</div>
              <div style="font-size:12px; color:#6B7280;">Hide sensitive identifiers in quick previews</div>
            </div>
            <label class="switch">
              <input type="checkbox" id="toggleHideIds" ${settings.hideSensitiveIds ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
        </div>
      `;
    } else if (requestedTab === "platform") {
      const cfg = window.CoreSharedServices ? CoreSharedServices.getConfig() : { defaultLanguage: "English (US)", dateFormat: "DD MMM YYYY", timeFormat: "24-hour", timezone: "Asia/Kolkata (IST)", defaultReportFormat: "PDF", history: [] };
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Platform Preferences</h2>
            <p class="settings-v2-panel-sub">Centralized defaults for authorized administrators. Mandatory clinical safety alerts cannot be disabled.</p>
          </div>
          <button class="settings-v2-save-btn" onclick="SettingsModule.savePlatformPrefs()">
            Save Platform Defaults
          </button>
        </div>
        <div class="settings-v2-form-grid" style="margin-bottom:16px;">
          <div class="settings-v2-field">
            <label for="platLang">Default Language</label>
            <select id="platLang" data-no-search="true">
              <option value="English (US)" ${cfg.defaultLanguage === "English (US)" ? "selected" : ""}>English (US)</option>
              <option value="English (UK)" ${cfg.defaultLanguage === "English (UK)" ? "selected" : ""}>English (UK)</option>
              <option value="English (IN)" ${cfg.defaultLanguage === "English (IN)" ? "selected" : ""}>English (India)</option>
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="platDateFmt">Date Format</label>
            <select id="platDateFmt" data-no-search="true">
              <option value="DD MMM YYYY" ${cfg.dateFormat === "DD MMM YYYY" ? "selected" : ""}>DD MMM YYYY</option>
              <option value="YYYY-MM-DD" ${cfg.dateFormat === "YYYY-MM-DD" ? "selected" : ""}>YYYY-MM-DD</option>
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="platTz">Time Zone</label>
            <select id="platTz" data-no-search="true">
              <option value="Asia/Kolkata (IST)" ${cfg.timezone === "Asia/Kolkata (IST)" ? "selected" : ""}>Asia/Kolkata (IST)</option>
              <option value="UTC" ${cfg.timezone === "UTC" ? "selected" : ""}>UTC</option>
              <option value="Africa/Accra (GMT)" ${cfg.timezone === "Africa/Accra (GMT)" ? "selected" : ""}>Africa/Accra (GMT)</option>
            </select>
          </div>
          <div class="settings-v2-field">
            <label for="platRptFmt">Default Report Format</label>
            <select id="platRptFmt" data-no-search="true">
              <option value="PDF" ${cfg.defaultReportFormat === "PDF" ? "selected" : ""}>PDF</option>
              <option value="Excel / CSV" ${cfg.defaultReportFormat === "Excel / CSV" ? "selected" : ""}>Excel / CSV</option>
            </select>
          </div>
        </div>
        <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:6px;">Configuration Change History</div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead><tr><th>Timestamp</th><th>Updated By</th><th>Setting</th><th>Summary</th></tr></thead>
            <tbody>
              ${(cfg.history || []).slice(0, 6).map(h => `
                <tr>
                  <td style="white-space:nowrap; font-size:11.5px;">${DataStore.escapeHtml(h.timestamp)}</td>
                  <td style="font-weight:600;">${DataStore.escapeHtml(h.actor)}</td>
                  <td><code style="font-size:11px;">${DataStore.escapeHtml(h.field)}</code></td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(h.value)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (requestedTab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password</h2>
            <p class="settings-v2-panel-sub">Update your account password (minimum 8 characters)</p>
          </div>
          <button class="settings-v2-save-btn" onclick="SettingsModule.savePassword()">
            Update Password
          </button>
        </div>

        <div class="settings-v2-form-grid" style="grid-template-columns: 1fr; max-width:420px;">
          <div class="settings-v2-field">
            <label for="pwdCurrent">Current Password *</label>
            <input type="password" id="pwdCurrent" placeholder="Enter current password">
          </div>
          <div class="settings-v2-field">
            <label for="pwdNew">New Password *</label>
            <input type="password" id="pwdNew" placeholder="Minimum 8 characters">
          </div>
          <div class="settings-v2-field">
            <label for="pwdConfirm">Confirm New Password *</label>
            <input type="password" id="pwdConfirm" placeholder="Re-enter new password">
          </div>
        </div>
      `;
    } else if (requestedTab === "audit") {
      const f = this._auditFilters;
      const logs = window.CoreAuditEngine ? CoreAuditEngine.getEvents(f) : [];
      rightPanelHtml = `
        <div class="settings-v2-panel-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <h2 class="settings-v2-panel-title">Audit Log</h2>
            <p class="settings-v2-panel-sub">Immutable append-only activity log &middot; 7-year retention policy (demo hash-chain simulation; no edit or delete)</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="SettingsModule.verifyAuditIntegrity()">
              <i data-lucide="shield-check"></i> Verify Integrity
            </button>
            <button type="button" class="btn btn-sm btn-primary" onclick="SettingsModule.downloadAuditCsv()">
              <i data-lucide="download"></i> Download Report
            </button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(145px, 1fr)); gap:8px; margin-bottom:12px;">
          <input type="text" class="form-control" style="height:32px; font-size:12px;" placeholder="Search ref, user, action..." value="${DataStore.escapeHtml(f.search)}" oninput="SettingsModule.setAuditFilter('search', this.value)">
          <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 6px; font-size:12px;" onchange="SettingsModule.setAuditFilter('portal', this.value)">
            <option value="all" ${f.portal === "all" ? "selected" : ""}>All Portals</option>
            <option value="Core Platform Engines" ${f.portal === "Core Platform Engines" ? "selected" : ""}>Core Platform Engines</option>
            <option value="Identity Steward" ${f.portal === "Identity Steward" ? "selected" : ""}>Identity Steward</option>
            <option value="Nurse Portal" ${f.portal === "Nurse Portal" ? "selected" : ""}>Nurse Portal</option>
          </select>
          <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 6px; font-size:12px;" onchange="SettingsModule.setAuditFilter('activityType', this.value)">
            <option value="all" ${f.activityType === "all" ? "selected" : ""}>All Activity Types</option>
            <option value="Context Switch" ${f.activityType === "Context Switch" ? "selected" : ""}>Context Switch</option>
            <option value="Affiliation" ${f.activityType === "Affiliation" ? "selected" : ""}>Affiliation</option>
            <option value="Consent" ${f.activityType === "Consent" ? "selected" : ""}>Consent</option>
            <option value="Critical Alert" ${f.activityType === "Critical Alert" ? "selected" : ""}>Critical Alert</option>
            <option value="Report" ${f.activityType === "Report" ? "selected" : ""}>Report</option>
          </select>
          <input type="date" class="form-control" style="height:32px; font-size:12px;" value="${f.dateFrom}" onchange="SettingsModule.setAuditFilter('dateFrom', this.value)" title="From date">
          <input type="date" class="form-control" style="height:32px; font-size:12px;" value="${f.dateTo}" onchange="SettingsModule.setAuditFilter('dateTo', this.value)" title="To date">
        </div>

        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Event ID</th>
                <th>Date &amp; Time</th>
                <th>User</th>
                <th>Role</th>
                <th>Module</th>
                <th>Action</th>
                <th>Record Reference</th>
                <th>Status</th>
                <th style="text-align:right;">Details</th>
              </tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `
                <tr><td colspan="9" style="text-align:center; padding:22px; color:#6B7280;">No matching audit events found.</td></tr>
              ` : logs.map(entry => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap; font-size:11.5px;">${DataStore.escapeHtml(entry.eventId)}</td>
                  <td style="white-space:nowrap; font-size:11px; color:#4B5563;">${DataStore.escapeHtml(entry.timestamp.slice(0, 16).replace("T", " "))}</td>
                  <td style="font-weight:600; white-space:nowrap; font-size:12px;">${DataStore.escapeHtml(entry.user)}</td>
                  <td style="font-size:11px; color:#4B5563; white-space:nowrap;">${DataStore.escapeHtml(entry.role)}</td>
                  <td style="font-size:11px; white-space:nowrap;">${DataStore.escapeHtml(entry.module)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(entry.action)}</td>
                  <td><code style="font-size:11px; background:#F3F4F6; padding:1px 5px; border-radius:4px;">${DataStore.escapeHtml(entry.recordRef)}</code></td>
                  <td><span class="dash-v2-status-pill ${entry.status === 'Verified' ? 'ready' : 'pending'}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(entry.status)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="SettingsModule.openAuditDetail('${entry.eventId}')">View Details</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Settings &amp; Preferences</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Manage profile details, notification preferences, regional language, password and audit log.</p>
        </div>
      </div>

      <!-- TOP PROFILE SUMMARY BANNER CARD (MATCHING NURSE PORTAL) -->
      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">
            ${prof.photo ? `<img src="${prof.photo}" alt="${DataStore.escapeHtml(prof.name)}">` : initials}
          </div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${DataStore.escapeHtml(prof.name)}</span>
              <span class="settings-v2-badge-green">&bull; Active</span>
              <span class="settings-v2-badge-role">${DataStore.escapeHtml(prof.roleLabel || 'Platform Architect')}</span>
            </div>
            <div class="settings-v2-meta">
              ${DataStore.escapeHtml(prof.title)} &middot; Staff ID: <strong>${DataStore.escapeHtml(prof.id)}</strong> &middot; Hours: ${DataStore.escapeHtml(prof.workingHours)}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Assigned Hospital / Facility: <strong>${DataStore.escapeHtml(activeHosp)}</strong> &middot; <strong>${DataStore.escapeHtml(prof.department)}</strong>
            </div>
          </div>
        </div>
        <div>
          <input type="file" id="coreAvatarUploadInput" accept="image/*" style="display:none;" onchange="SettingsModule.handleAvatarUpload(this)">
          <button class="settings-v2-upload-btn" onclick="document.getElementById('coreAvatarUploadInput').click()">
            Upload Profile Picture
          </button>
        </div>
      </div>

      <!-- TWO-COLUMN PREFERENCES WORKSPACE -->
      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">PERSONAL &amp; PORTAL PREFERENCES</div>
          ${navItems.map(item => `
            <button class="settings-v2-nav-item ${requestedTab === item.id ? 'active' : ''}" onclick="SettingsModule.switchSection('${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button class="settings-v2-logout" onclick="Auth.logout()">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </aside>

        <section class="settings-v2-panel">
          ${rightPanelHtml}
        </section>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }
};

window.SettingsModule = SettingsModule;
