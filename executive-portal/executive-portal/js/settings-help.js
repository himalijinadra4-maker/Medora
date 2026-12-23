/**
 * SETTINGS-HELP.JS — Settings & Preferences (Reception Reference Layout) + Help & Support
 * Medora Executive – Group Owner (BI Command Centre)
 */

const SettingsHelpModule = {
  renderSettings(container, subTab = "") {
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
            name: prof.name || "Executive",
            accountId: prof.employeeId || prof.id || "",
            employeeId: prof.employeeId || prof.id || "",
            role: prof.role || "Executive",
            department: prof.department || "Executive Leadership",
            email: prof.email || ""
          }, { portal: "executive-portal" });
        }
      } catch (_e) {}
    }, 0);
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const prefs = db.preferences || { language: "English (International)", notifications: {} };
    const notifs = prefs.notifications || {};
    const scopes = DataStore.getAuthorizedScopes(user).map(s => s.label).join(", ");
    const hasAuditAccess = user.tier >= 2;
    const initials = user.avatarInitials || (user.name || "EX").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

    const navItems = [
      { id: "profile", label: "Profile Settings", icon: "user" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "language", label: "Language", icon: "globe" },
      { id: "password", label: "Change Password", icon: "lock" }
    ];
    if (hasAuditAccess) {
      navItems.push({ id: "audit", label: "Audit Log", icon: "shield-check" });
    }

    const validIds = navItems.map(i => i.id);
    const activeTab = validIds.includes(subTab) ? subTab : "profile";

    let rightPanelHtml = "";

    if (activeTab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Profile Settings</h2>
            <p class="settings-v2-panel-sub">Executive account details, institutional contact information, and read-only governance scope</p>
          </div>
          <button type="submit" form="execProfileForm" class="settings-v2-save-btn">
            Save Profile Settings
          </button>
        </div>

        <form id="execProfileForm" class="settings-v2-form-grid" onsubmit="SettingsHelpModule.saveProfileSettings(event)">
          <div class="settings-v2-field">
            <label for="setExecFullName">Full Legal Name *</label>
            <input type="text" id="setExecFullName" value="${DataStore.escapeHtml(user.name)}" required>
          </div>
          <div class="settings-v2-field">
            <label for="setExecAccountId">Account ID (Read-only)</label>
            <input type="text" id="setExecAccountId" value="${DataStore.escapeHtml(user.id)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setExecEmail">Institutional Email *</label>
            <input type="email" id="setExecEmail" value="${DataStore.escapeHtml(user.email)}" required>
          </div>
          <div class="settings-v2-field">
            <label for="setExecRole">Assigned Role (Read-only)</label>
            <input type="text" id="setExecRole" value="${DataStore.escapeHtml(user.role)}" readonly>
          </div>

          <div class="settings-v2-field">
            <label for="setExecTier">Access Tier (Read-only)</label>
            <input type="text" id="setExecTier" value="${DataStore.escapeHtml(user.tierLabel)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label for="setExecMfa">MFA Status (Read-only)</label>
            <input type="text" id="setExecMfa" value="Mandatory (OTP Verified)" readonly>
          </div>

          <div class="settings-v2-field" style="grid-column: 1 / -1;">
            <label for="setExecScopes">Authorized Group / Facility Scopes (Read-only)</label>
            <input type="text" id="setExecScopes" value="${DataStore.escapeHtml(scopes)}" readonly>
          </div>
        </form>
      `;
    } else if (activeTab === "notifications") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Mandatory urgent operational alerts remain locked ON per Medora executive safety policy</p>
          </div>
          <button type="submit" form="notifPrefsForm" class="settings-v2-save-btn">
            Save Preferences
          </button>
        </div>

        <form id="notifPrefsForm" onsubmit="SettingsHelpModule.saveNotificationPrefs(event)">
          <div style="display:flex; flex-direction:column; gap:12px; font-size:13px;">
            <label style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:8px;">
              <span><strong>Urgent Operational Alerts</strong> (Locked ON &mdash; Mandatory Policy)</span>
              <input type="checkbox" id="prefUrgent" checked disabled>
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; cursor:pointer;">
              <span>High-Severity Escalation Alerts</span>
              <input type="checkbox" id="prefHigh" ${notifs.highSeverityEscalations !== false ? 'checked' : ''}>
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; cursor:pointer;">
              <span>5-Minute Morning Review Digest</span>
              <input type="checkbox" id="prefDigest" ${notifs.dailyMorningDigest !== false ? 'checked' : ''}>
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; cursor:pointer;">
              <span>Compliance Due-Date Reminders</span>
              <input type="checkbox" id="prefCompliance" ${notifs.complianceDueReminders !== false ? 'checked' : ''}>
            </label>
            <label style="display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; cursor:pointer;">
              <span>Financial Reconciliation Notices</span>
              <input type="checkbox" id="prefFinance" ${notifs.financialReconciliationAlerts !== false ? 'checked' : ''}>
            </label>
          </div>
        </form>
      `;
    } else if (activeTab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language</h2>
            <p class="settings-v2-panel-sub">Regional display language and executive session controls</p>
          </div>
          <button type="submit" form="langPrefsForm" class="settings-v2-save-btn">
            Save Language
          </button>
        </div>

        <form id="langPrefsForm" onsubmit="SettingsHelpModule.saveLanguagePref(event)" class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label for="prefLanguageSelect">Portal Display Language</label>
            <select id="prefLanguageSelect">
              ${["English (International)", "English (US)", "French (Français)"].map(l =>
                `<option value="${l}" ${prefs.language === l ? 'selected' : ''}>${l}</option>`
              ).join("")}
            </select>
          </div>
          <div class="settings-v2-field">
            <label>Reporting Currency (Read-only)</label>
            <input type="text" value="GHS (Ghanaian Cedi)" readonly>
          </div>
        </form>

        <div style="margin-top:22px; padding-top:16px; border-top:1px solid #E5E7EB; display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="Auth.expireSession('Session expired (simulated). Please sign in again.')">Simulate Session Expiry</button>
        </div>
      `;
    } else if (activeTab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password</h2>
            <p class="settings-v2-panel-sub">Update your simulated executive credential (MFA/OTP remains mandatory on sign-in)</p>
          </div>
          <button type="submit" form="panelChangePwdForm" class="settings-v2-save-btn">
            Update Password
          </button>
        </div>

        <form id="panelChangePwdForm" onsubmit="SettingsHelpModule.handlePanelPasswordChange(event)" class="settings-v2-form-grid">
          <div class="settings-v2-field" style="grid-column: 1 / -1; max-width: 420px;">
            <label for="panelCpCurrent">Current Password *</label>
            <input type="password" id="panelCpCurrent" required>
          </div>
          <div class="settings-v2-field">
            <label for="panelCpNew">New Password (min 8 chars) *</label>
            <input type="password" id="panelCpNew" minlength="8" required>
          </div>
          <div class="settings-v2-field">
            <label for="panelCpConfirm">Confirm New Password *</label>
            <input type="password" id="panelCpConfirm" minlength="8" required>
          </div>
        </form>
        <div id="panelCpError" class="hidden" style="color:#DC2626; font-size:12.5px; margin-top:12px;"></div>
      `;
    } else if (activeTab === "audit" && hasAuditAccess) {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Audit Log</h2>
            <p class="settings-v2-panel-sub">Read-only local session audit trail (${(db.auditLog || []).length} events)</p>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Timestamp</th><th>Area</th><th>Action</th><th>Detail</th><th>Actor</th></tr></thead>
            <tbody>
              ${(db.auditLog || []).length === 0 ? `
                <tr><td colspan="5" style="text-align:center; padding:20px; color:#6B7280;">No audit events recorded yet.</td></tr>
              ` : (db.auditLog || []).slice(0, 30).map(a => `
                <tr>
                  <td style="white-space:nowrap;">${DataStore.formatDateTime(a.timestamp)}</td>
                  <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(a.area)}</span></td>
                  <td><strong>${DataStore.escapeHtml(a.action)}</strong></td>
                  <td>${DataStore.escapeHtml(a.detail)}</td>
                  <td>${DataStore.escapeHtml(a.actor)}</td>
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
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Manage executive profile, notification preferences, display language, security credentials and session logout.</p>
        </div>
      </div>

      <!-- FULL-WIDTH PROFILE SUMMARY CARD -->
      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">${DataStore.escapeHtml(initials)}</div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${DataStore.escapeHtml(user.name)}</span>
              <span class="settings-v2-badge-green">&bull; MFA Verified</span>
              <span class="settings-v2-badge-role">${DataStore.escapeHtml(user.roleShort)}</span>
            </div>
            <div class="settings-v2-meta">
              ${DataStore.escapeHtml(user.role)} &middot; Account ID: <strong>${DataStore.escapeHtml(user.id)}</strong> &middot; ${DataStore.escapeHtml(user.tierLabel)}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Authorized Group / Facility Scope: <strong>${DataStore.escapeHtml(scopes)}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- TWO-COLUMN SETTINGS WORKSPACE -->
      <div class="settings-v2-grid">
        <aside class="settings-v2-nav" aria-label="Settings Navigation">
          <div class="settings-v2-nav-title">ACCOUNT &amp; GOVERNANCE</div>
          ${navItems.map(item => `
            <button type="button" class="settings-v2-nav-item ${activeTab === item.id ? 'active' : ''}" data-settings-nav="${item.id}" onclick="Navigation.navigateTo('settings/${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${DataStore.escapeHtml(item.label)}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button type="button" class="settings-v2-logout" id="settingsLogoutBtn" onclick="Auth.logout()">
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
  },

  saveProfileSettings(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    if (!user) return;
    const newName = (document.getElementById("setExecFullName").value || "").trim();
    const newEmail = (document.getElementById("setExecEmail").value || "").trim();
    if (!newName || !newEmail) return;
    user.name = newName;
    user.email = newEmail;
    user.avatarInitials = newName.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
    DataStore.save();
    DataStore.logAudit("Settings", "Profile Settings Updated", `Updated executive profile for ${user.id}`, user.name);
    if (window.App) App.syncRoleAndScopeUI(user);
    App.showToast("Profile Saved", "Executive profile settings updated.", "success");
    Navigation.handleHashChange();
  },

  saveNotificationPrefs(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    db.preferences = db.preferences || {};
    db.preferences.notifications = {
      urgentOperationalAlerts: true,
      highSeverityEscalations: document.getElementById("prefHigh").checked,
      dailyMorningDigest: document.getElementById("prefDigest").checked,
      complianceDueReminders: document.getElementById("prefCompliance").checked,
      financialReconciliationAlerts: document.getElementById("prefFinance").checked
    };
    DataStore.save();
    DataStore.logAudit("Settings", "Notification Preferences Saved", "Mandatory urgent alerts preserved ON.", user.name);
    App.showToast("Preferences Saved", "Notification preferences updated (urgent operational alerts remain locked ON).", "success");
  },

  saveLanguagePref(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    db.preferences = db.preferences || {};
    const lang = document.getElementById("prefLanguageSelect").value;
    db.preferences.language = lang;
    DataStore.save();
    DataStore.logAudit("Settings", "Language Preference Saved", `Language set to ${lang}`, user.name);
    App.showToast("Language Saved", `Display language preference saved (${lang}).`, "success");
  },

  handlePanelPasswordChange(e) {
    e.preventDefault();
    const cur = document.getElementById("panelCpCurrent").value;
    const nw = document.getElementById("panelCpNew").value;
    const cf = document.getElementById("panelCpConfirm").value;
    const err = document.getElementById("panelCpError");
    const user = Auth.getCurrentUser();
    if (!user) return;

    if (cur !== user.demoPass) {
      err.textContent = "Current password does not match.";
      err.classList.remove("hidden");
      return;
    }
    if (nw !== cf) {
      err.textContent = "New passwords do not match.";
      err.classList.remove("hidden");
      return;
    }
    err.classList.add("hidden");
    user.demoPass = nw;
    DataStore.save();
    DataStore.logAudit("Authentication", "Password Changed", `Demo password updated for ${user.id}`, user.name);
    App.showToast("Password Updated", "Demo password updated for your executive account.", "success");
    e.target.reset();
  },

  renderHelp(container) {
    const db = DataStore.get();
    const contact = db.supportContact || {};
    const tickets = db.supportTickets || [];
    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Help &amp; Support</h1>
          <p class="hr-page-subtitle">Executive BI Command Centre guidance, Medora helpdesk contacts, and demo support requests</p>
        </div>
      </div>

      <div class="exec-two-col">
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Executive Portal Quick Guide</h3></div>
          <div style="font-size:12px; color:#374151; line-height:1.6;">
            <p style="margin-bottom:8px;"><strong>1. Dashboard (Executive Command Centre):</strong> 5-minute morning review with Yesterday's Performance, Today's Priorities, 15m/4h freshness indicators, and 8 drill-down BI views.</p>
            <p style="margin-bottom:8px;"><strong>2. Operational Alerts:</strong> Tier-enforced non-clinical alert inbox with escalation history and demo policy rules.</p>
            <p style="margin-bottom:8px;"><strong>3. Employer Health:</strong> Tenant-isolated, anonymized workforce health aggregates with small-cohort suppression (n &lt; ${DataStore.SMALL_COHORT_THRESHOLD}).</p>
            <p style="margin-bottom:12px;"><strong>4. Financial Reports:</strong> Reconciled group &amp; branch revenue rollups with non-additive subscription and referral attribution views.</p>
            <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
              <strong>${DataStore.escapeHtml(contact.deskName || "Medora Executive Helpdesk")}</strong><br>
              Email: <a href="mailto:${DataStore.escapeHtml(contact.email || "exec-support@medora-group.demo")}">${DataStore.escapeHtml(contact.email || "exec-support@medora-group.demo")}</a><br>
              Phone: ${DataStore.escapeHtml(contact.phone || "+233 30 255 0199")}<br>
              Hours: ${DataStore.escapeHtml(contact.hours || "24/7 Critical Ops")}
            </div>
          </div>
        </div>

        <div class="hr-card">
          <div class="hr-card-header">
            <div>
              <h3 class="hr-card-title">Submit Support Request (Demo Queue)</h3>
              <p class="hr-card-subtitle">Simulated local support queue &mdash; no live ticketing backend connected</p>
            </div>
          </div>
          <form onsubmit="SettingsHelpModule.submitTicket(event)">
            <div class="hr-auth-field">
              <label>Subject</label>
              <input type="text" id="helpTicketSubject" class="form-control" placeholder="e.g., Branch telemetry sync inquiry" required>
            </div>
            <div class="hr-auth-field">
              <label>Details</label>
              <textarea id="helpTicketBody" class="form-control" rows="3" placeholder="Describe the issue..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Submit Demo Ticket</button>
          </form>
          ${tickets.length ? `
            <div style="margin-top:14px; border-top:1px solid #E5E7EB; padding-top:10px;">
              <div style="font-size:11.5px; font-weight:600; margin-bottom:6px;">Recent Demo Tickets (${tickets.length})</div>
              ${tickets.slice(0, 3).map(t => `<div style="font-size:12px; margin-bottom:4px;"><code>${DataStore.escapeHtml(t.id)}</code> &bull; ${DataStore.escapeHtml(t.subject)} <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(t.status)}</span></div>`).join("")}
            </div>
          ` : ""}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  submitTicket(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    db.supportTickets = db.supportTickets || [];
    db.supportTickets.unshift({
      id: DataStore.uid("SUP"),
      subject: document.getElementById("helpTicketSubject").value.trim(),
      body: document.getElementById("helpTicketBody").value.trim(),
      status: "Queued (Demo)",
      createdAt: DataStore.nowIso(),
      by: user.name
    });
    DataStore.save();
    App.showToast("Ticket Submitted", "Support request logged in local demo queue.", "success");
    Navigation.handleHashChange();
  }
};

window.SettingsHelpModule = SettingsHelpModule;
