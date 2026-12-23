/**
 * LAYOUT.JS — Reusable Medora Insurance Claims Portal Application Shell
 * Supports Dashboard, Settings, Help & Support, and future 28 modules.
 */
const AppLayout = {
  session: null,
  currentPage: "dashboard",
  currentSubTab: null,
  settingsTab: "profile",

  GROUPS: {
    dashboard: { title: "Claims Dashboard", breadcrumb: "Dashboard", tabs: null },
    verification: {
      title: "Check Insurance",
      breadcrumb: "Check Insurance",
      defaultTab: "eligibility",
      tabs: [
        { id: "eligibility", label: "Check Insurance", icon: "shield-check", title: "Check Insurance" },
        { id: "policy", label: "Policy Details", icon: "file-text", title: "Policy Details" }
      ]
    },
    preauth: {
      title: "Pre-Approval",
      breadcrumb: "Pre-Approval",
      defaultTab: "request",
      tabs: [
        { id: "request", label: "Request Approval", icon: "file-check-2", title: "Request Approval" },
        { id: "track", label: "Track Approval", icon: "activity", title: "Track Approval" },
        { id: "emergency", label: "Emergency Treatment", icon: "siren", title: "Emergency Treatment" },
        { id: "retrospective", label: "Approval After Treatment", icon: "file-clock", title: "Approval After Treatment" }
      ]
    },
    copayment: { title: "Copayment", breadcrumb: "Copayment", tabs: null },
    claims: {
      title: "Claims",
      breadcrumb: "Claims",
      defaultTab: "creation",
      tabs: [
        { id: "creation", label: "Create Claim", icon: "file-plus-2", title: "Create Claim" },
        { id: "validation", label: "Check Claim", icon: "clipboard-check", title: "Check Claim" },
        { id: "submission", label: "Submit Claim", icon: "send", title: "Submit Claim" },
        { id: "tracking", label: "Track Claim", icon: "activity", title: "Track Claim" },
        { id: "rejection", label: "Rejected Claims", icon: "shield-x", title: "Rejected Claims" },
        { id: "appeals", label: "Appeals", icon: "scale", title: "Appeals" },
        { id: "history", label: "Claims History", icon: "history", title: "Claims History" }
      ]
    },
    reconciliation: {
      title: "Payment Matching",
      breadcrumb: "Payment Matching",
      defaultTab: "overview",
      tabs: [
        { id: "overview", label: "Overview", icon: "layout-grid", title: "Payment Matching" },
        { id: "remittance", label: "Process Payment Details", icon: "file-spreadsheet", title: "Process Payment Details" },
        { id: "reconcile", label: "Match Payment", icon: "landmark", title: "Match Payment" },
        { id: "discrepancies", label: "Payment Differences", icon: "alert-triangle", title: "Payment Differences" },
        { id: "adjustments", label: "Payment Adjustments", icon: "sliders", title: "Payment Adjustments" },
        { id: "refunds", label: "Refunds", icon: "rotate-ccw", title: "Refunds" },
        { id: "history", label: "Matching History", icon: "history", title: "Matching History" }
      ]
    },
    "reports-audit": {
      title: "Reports & Activity",
      breadcrumb: "Reports & Activity",
      defaultTab: "reports",
      hideTabBar: true,
      tabs: [
        { id: "reports", label: "Claims Reports", icon: "bar-chart-3", title: "Claims Reports" },
        { id: "audit", label: "Activity Log", icon: "shield-alert", title: "Activity Log" }
      ]
    },
    settings: { title: "Settings", breadcrumb: "Settings", tabs: null },
    help: { title: "Help & Support", breadcrumb: "Help & Support", tabs: null }
  },

  ALIASES: {
    eligibility: { page: "verification", tab: "eligibility" },
    policy: { page: "verification", tab: "policy" },
    "preauth-status": { page: "preauth", tab: "track" },
    emergency: { page: "preauth", tab: "emergency" },
    retrospective: { page: "preauth", tab: "retrospective" },
    "claim-creation": { page: "claims", tab: "creation" },
    "claim-validation": { page: "claims", tab: "validation" },
    "claim-submission": { page: "claims", tab: "submission" },
    "claim-tracking": { page: "claims", tab: "tracking" },
    rejection: { page: "claims", tab: "rejection" },
    appeals: { page: "claims", tab: "appeals" },
    remittance: { page: "reconciliation", tab: "remittance" },
    reconcile: { page: "reconciliation", tab: "reconcile" },
    discrepancies: { page: "reconciliation", tab: "discrepancies" },
    adjustments: { page: "reconciliation", tab: "adjustments" },
    reports: { page: "reports-audit", tab: "reports" },
    audit: { page: "reports-audit", tab: "audit" },
    "audit-trail": { page: "reports-audit", tab: "audit" }
  },

  getModuleContainer() {
    return document.getElementById("moduleTabBody") || document.getElementById("mainContent");
  },

  init() {
    this.session = SessionManager.requireAuth();
    if (!this.session) return;

    SessionManager.initIdleMonitor();
    this.populateUserUI();
    this.renderNotifications();
    this.applySidebarPrefs();
    this.bindShellEvents();

    this.navigateFromHash(false);
  },

  navigateFromHash(updateHash = false) {
    const raw = (window.location.hash || "#dashboard").replace("#", "");
    const [rawPage, rawTab] = raw.split("/");
    this.navigate(rawPage || "dashboard", updateHash, rawTab || null);
  },

  populateUserUI() {
    const s = this.session;
    const setText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setText("headerUserAvatar", s.avatarInitials);
    setText("headerUserName", s.name);
    setText("headerUserRole", `${s.role} • ${s.employeeId}`);
    setText("dropdownUserName", s.name);
    setText("dropdownUserId", `Employee ID: ${s.employeeId}`);
    setText("dropdownUserDept", s.department);
  },

  applySidebarPrefs() {
    const prefs = SessionManager.getPreferences();
    const sidebar = document.getElementById("sidebar");
    if (sidebar && prefs.sidebarCollapsed) {
      sidebar.classList.add("collapsed");
    }
  },

  bindShellEvents() {
    const toggleSidebar = () => {
      const sidebar = document.getElementById("sidebar");
      if (!sidebar) return;
      if (window.innerWidth <= 900) {
        sidebar.classList.toggle("mobile-open");
      } else {
        const collapsed = sidebar.classList.toggle("collapsed");
        SessionManager.savePreferences({ sidebarCollapsed: collapsed });
      }
    };

    const headerToggle = document.getElementById("headerSidebarToggle");
    const mobileToggle = document.getElementById("mobileSidebarToggle");
    const sidebarToggle = document.getElementById("sidebarToggleBtn");
    const bottomToggle = document.getElementById("sidebarBottomCollapseBtn");
    if (headerToggle) headerToggle.addEventListener("click", toggleSidebar);
    if (mobileToggle) mobileToggle.addEventListener("click", toggleSidebar);
    if (sidebarToggle) sidebarToggle.addEventListener("click", toggleSidebar);
    if (bottomToggle) bottomToggle.addEventListener("click", toggleSidebar);

    // Sidebar Navigation
    document.querySelectorAll(".nav-item[data-page]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const page = btn.getAttribute("data-page");
        this.navigate(page);
        if (window.innerWidth <= 900) {
          document.getElementById("sidebar")?.classList.remove("mobile-open");
        }
      });
    });

    // Notification Dropdown
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const profileBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown?.classList.add("hidden");
        notifDropdown.classList.toggle("hidden");
      });
    }

    if (profileBtn && profileDropdown) {
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        notifDropdown?.classList.add("hidden");
        profileDropdown.classList.toggle("hidden");
      });
    }

    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        notifDropdown?.classList.add("hidden");
        profileDropdown?.classList.add("hidden");
        onlineMenu.classList.toggle("hidden");
      });
    }

    document.addEventListener("click", () => {
      notifDropdown?.classList.add("hidden");
      profileDropdown?.classList.add("hidden");
      onlineMenu?.classList.add("hidden");
      document.getElementById("searchDropdown")?.classList.add("hidden");
    });

    // Global Search (Ctrl+K)
    const globalSearch = document.getElementById("globalSearchInput");
    const searchDrop = document.getElementById("searchDropdown");
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        globalSearch?.focus();
      }
    });
    if (globalSearch && searchDrop) {
      globalSearch.addEventListener("input", () => {
        const q = globalSearch.value.trim().toLowerCase();
        if (!q) { searchDrop.classList.add("hidden"); return; }
        const claims = (typeof ClaimCreationData !== "undefined" ? ClaimCreationData.getCreatedClaims() : []).slice(0, 50);
        const matches = claims.filter(c => `${c.claimId} ${c.patientName} ${c.patientId} ${c.policyId} ${c.insuranceProvider}`.toLowerCase().includes(q)).slice(0, 6);
        searchDrop.innerHTML = matches.length
          ? matches.map(c => `<div class="search-item" style="padding:8px 12px;cursor:pointer;border-bottom:1px solid #F3F4F6;font-size:12.5px;" onclick="AppLayout.navigate('claims', true, 'tracking'); document.getElementById('searchDropdown').classList.add('hidden');"><strong>${Utils.escapeHtml(c.claimId)}</strong> &mdash; ${Utils.escapeHtml(c.patientName)} <span style="color:#6B7280;">(${Utils.escapeHtml(c.insuranceProvider)})</span></div>`).join("")
          : `<div style="padding:10px 12px;font-size:12.5px;color:#6B7280;">No matching claims found.</div>`;
        searchDrop.classList.remove("hidden");
      });
    }

    document.getElementById("dropdownMarkAllRead")?.addEventListener("click", (e) => {
      e.stopPropagation();
      InsuranceData.notifications.forEach(n => { n.unread = false; });
      this.renderNotifications();
      Utils.showToast("All notifications marked as read.", "info");
    });

    // Profile Dropdown Actions
    document.getElementById("menuMyProfile")?.addEventListener("click", (e) => {
      e.preventDefault();
      profileDropdown?.classList.add("hidden");
      this.settingsTab = "profile";
      this.navigate("settings");
    });

    document.getElementById("menuSettings")?.addEventListener("click", (e) => {
      e.preventDefault();
      profileDropdown?.classList.add("hidden");
      this.settingsTab = "notifications";
      this.navigate("settings");
    });

    document.getElementById("headerChangePwdBtn")?.addEventListener("click", () => {
      profileDropdown?.classList.add("hidden");
      this.openChangePasswordModal();
    });

    document.getElementById("headerLogoutBtn")?.addEventListener("click", () => {
      profileDropdown?.classList.add("hidden");
      this.confirmLogout();
    });

    document.getElementById("sidebarLogoutBtn")?.addEventListener("click", () => {
      this.confirmLogout();
    });

    document.getElementById("modalCloseBtn")?.addEventListener("click", () => this.closeModal());
    document.getElementById("modalOverlay")?.addEventListener("click", (e) => {
      if (e.target.id === "modalOverlay") this.closeModal();
    });

    window.addEventListener("hashchange", () => {
      this.navigateFromHash(false);
    });
  },

  renderNotifications() {
    const list = document.getElementById("headerNotifList");
    const badge = document.getElementById("headerNotifBadge");
    if (!list || !badge) return;

    const unreadCount = InsuranceData.notifications.filter(n => n.unread).length;
    badge.textContent = unreadCount;
    badge.style.display = unreadCount > 0 ? "inline-flex" : "none";

    list.innerHTML = InsuranceData.notifications.map(n => `
      <div class="notif-item ${n.unread ? "unread" : ""}">
        <div class="notif-item-title">${Utils.escapeHtml(n.title)}</div>
        <div class="notif-item-time">${Utils.escapeHtml(n.time)}</div>
      </div>
    `).join("");
  },

  navigate(page, updateHash = true, subTab = null) {
    if (this.ALIASES[page]) {
      const alias = this.ALIASES[page];
      page = alias.page;
      subTab = subTab || alias.tab;
    }
    if (!this.GROUPS[page]) page = "dashboard";

    const group = this.GROUPS[page];
    const activeTab = group.tabs ? (group.tabs.some(t => t.id === subTab) ? subTab : group.defaultTab) : null;

    this.currentPage = page;
    this.currentSubTab = activeTab;
    if (updateHash) {
      window.location.hash = activeTab ? `#${page}/${activeTab}` : `#${page}`;
    }

    document.querySelectorAll(".nav-item[data-page]").forEach(el => {
      el.classList.toggle("active", el.getAttribute("data-page") === page);
    });

    const tabObj = group.tabs ? group.tabs.find(t => t.id === activeTab) : null;
    const titleEl = document.getElementById("headerPageTitle");
    const crumbEl = document.getElementById("headerBreadcrumbCurrent");
    if (titleEl) titleEl.textContent = tabObj ? tabObj.title : group.title;
    if (crumbEl) crumbEl.textContent = tabObj ? `${group.breadcrumb} / ${tabObj.label}` : group.breadcrumb;

    const main = document.getElementById("mainContent");
    if (!main) return;
    main.setAttribute("data-page", page);

    if (typeof PermissionsService !== "undefined" && !PermissionsService.canAccessPage(page, activeTab)) {
      if (typeof AuditService !== "undefined") {
        AuditService.logAuditEvent({
          module: "Claims Permissions",
          category: "Security",
          action: "Unauthorized Page Access Blocked",
          entityType: "Route",
          entityId: activeTab ? `${page}/${activeTab}` : page,
          newState: "Denied",
          outcome: "Blocked",
          remarks: `Blocked access to ${page}${activeTab ? "/" + activeTab : ""}`
        });
      }
      main.innerHTML = `
        <div class="ins-card" style="max-width:520px;margin:40px auto;text-align:center;padding:32px;">
          <i data-lucide="shield-ban" style="width:40px;height:40px;color:#dc2626;margin-bottom:10px;"></i>
          <h2 style="margin:0 0 8px;">Access Denied</h2>
          <p style="color:#64748b;margin-bottom:18px;">You do not have permission to access this module or perform this action.</p>
          <div style="display:flex;justify-content:center;gap:10px;">
            <button type="button" class="ins-btn ins-btn-secondary" onclick="history.back()">Back</button>
            <button type="button" class="ins-btn ins-btn-primary" onclick="AppLayout.navigate('dashboard')">Return to Dashboard</button>
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    if (group.tabs && !group.hideTabBar) {
      main.innerHTML = `
        <div class="ins-module-tabs elig-no-print" role="tablist">
          ${group.tabs.map(t => `
            <button type="button" class="ins-module-tab ${t.id === activeTab ? "active" : ""}" role="tab" aria-selected="${t.id === activeTab}" onclick="AppLayout.navigate('${page}', true, '${t.id}')">
              <i data-lucide="${t.icon}"></i>
              <span>${t.label}</span>
            </button>
          `).join("")}
        </div>
        <div id="moduleTabBody"></div>
      `;
    } else {
      main.innerHTML = "";
    }

    const target = this.getModuleContainer();

    try {
      if (page === "dashboard") {
        ClaimsDashboard.render(target);
      } else if (page === "verification") {
        if (activeTab === "policy") PolicyModule.render(target);
        else EligibilityModule.render(target);
      } else if (page === "preauth") {
        if (activeTab === "track") PreAuthStatusModule.render(target);
        else if (activeTab === "emergency") EmergencyModule.render(target);
        else if (activeTab === "retrospective") RetrospectiveAuthModule.render(target);
        else PreAuthModule.render(target);
      } else if (page === "copayment") {
        CopaymentModule.render(target);
      } else if (page === "claims") {
        if (activeTab === "validation") {
          ClaimValidationModule.render(target);
        } else if (activeTab === "submission") {
          ClaimSubmissionModule.render(target);
        } else if (activeTab === "tracking") {
          ClaimTrackingModule.render(target);
        } else if (activeTab === "rejection") {
          RejectionModule.render(target);
        } else if (activeTab === "appeals") {
          AppealsModule.render(target);
        } else if (activeTab === "history") {
          ClaimsHistoryModule.render(target);
        } else {
          ClaimCreationModule.render(target);
        }
      } else if (page === "reconciliation") {
        if (activeTab === "refunds") {
          RefundModule.render(target);
        } else if (activeTab === "remittance") {
          RemittanceModule.render(target);
        } else {
          PaymentReconciliationModule.render(target, activeTab);
        }
      } else if (page === "reports-audit") {
        if (activeTab === "audit") {
          AuditTrailModule.render(target);
        } else {
          ReportsModule.render(target);
        }
      } else if (page === "settings") {
        this.renderSettings(target);
      } else if (page === "help") {
        this.renderHelp(target);
      }
    } catch (err) {
      if (target) {
        target.innerHTML = `
          <div class="ins-card" style="max-width:520px;margin:32px auto;text-align:center;padding:28px;">
            <i data-lucide="alert-triangle" style="width:36px;height:36px;color:#d97706;margin-bottom:10px;"></i>
            <h3 style="margin:0 0 8px;">Unable to load this section</h3>
            <p style="color:#64748b;margin-bottom:16px;">Something went wrong while loading this screen. Please try again or return to Dashboard.</p>
            <div style="display:flex;justify-content:center;gap:8px;">
              <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.navigate('dashboard')">Return to Dashboard</button>
              <button type="button" class="ins-btn ins-btn-primary" onclick="location.reload()">Reload</button>
            </div>
          </div>
        `;
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  openModal(title, bodyHtml, footerHtml) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = bodyHtml;
    document.getElementById("modalFooter").innerHTML = footerHtml;
    document.getElementById("modalOverlay").classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    document.getElementById("modalOverlay")?.classList.add("hidden");
  },

  confirmLogout() {
    this.openModal(
      "Confirm Logout",
      `<p>Are you sure you want to log out of the Medora Insurance Claims Portal?</p>`,
      `
        <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
        <button type="button" class="ins-btn ins-btn-danger" onclick="AppLayout.performLogout()">Logout</button>
      `
    );
  },

  performLogout() {
    SessionManager.clearSession();
    window.location.href = "index.html";
  },

  openChangePasswordModal() {
    this.openModal(
      "Change Password",
      `
        <div id="changePwdAlert"></div>
        <form id="changePwdModalForm" novalidate>
          <div class="ins-form-group">
            <label class="ins-label" for="modalCurrPwd">Current Password</label>
            <input type="password" id="modalCurrPwd" class="ins-input" placeholder="Enter current password">
          </div>
          <div class="ins-form-group">
            <label class="ins-label" for="modalNewPwd">New Password</label>
            <input type="password" id="modalNewPwd" class="ins-input" placeholder="Minimum 8 characters">
          </div>
          <div class="ins-form-group" style="margin-bottom:0;">
            <label class="ins-label" for="modalConfirmPwd">Confirm Password</label>
            <input type="password" id="modalConfirmPwd" class="ins-input" placeholder="Re-enter new password">
          </div>
        </form>
      `,
      `
        <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
        <button type="button" class="ins-btn ins-btn-primary" onclick="AppLayout.submitModalPassword()">Save Changes</button>
      `
    );
  },

  submitModalPassword() {
    const curr = document.getElementById("modalCurrPwd")?.value || "";
    const next = document.getElementById("modalNewPwd")?.value || "";
    const conf = document.getElementById("modalConfirmPwd")?.value || "";
    const alertSlot = document.getElementById("changePwdAlert");

    const showErr = (msg) => {
      if (alertSlot) {
        alertSlot.innerHTML = `<div class="ins-alert ins-alert-error"><i data-lucide="alert-circle"></i><span>${Utils.escapeHtml(msg)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
    };

    const account = InsuranceData.accounts.find(a => a.employeeId === this.session.employeeId);
    if (!account || curr !== SessionManager.getEffectivePassword(account)) {
      showErr("Current password is incorrect.");
      return;
    }
    if (next.length < 8) {
      showErr("New password must be at least 8 characters.");
      return;
    }
    if (next !== conf) {
      showErr("New password and confirm password do not match.");
      return;
    }

    SessionManager.setPasswordOverride(account.employeeId, next);
    this.closeModal();
    Utils.showToast("Password changed successfully.", "success");
  },

  renderSettings(container) {
    const s = this.session;
    const prefs = SessionManager.getPreferences();
    const navItems = [
      { id: "profile", label: "Profile Settings", icon: "user" },
      { id: "notifications", label: "Notification Preferences", icon: "bell" },
      { id: "appearance", label: "Appearance", icon: "sliders" },
      { id: "language", label: "Language", icon: "globe" },
      { id: "password", label: "Change Password", icon: "lock" },
      { id: "adapters", label: "Insurance Integrations", icon: "plug" },
      { id: "permissions", label: "User Permissions", icon: "shield-check" }
    ];

    let rightPanelHtml = "";
    if (this.settingsTab === "profile") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Profile Settings</h2>
            <p class="settings-v2-panel-sub">Institutional contact details, employee credentials, and department assignment</p>
          </div>
        </div>
        <div class="settings-v2-form-grid">
          <div class="settings-v2-field">
            <label>Employee Name</label>
            <input type="text" value="${Utils.escapeHtml(s.name)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label>Medora Employee ID (Read-only)</label>
            <input type="text" value="${Utils.escapeHtml(s.employeeId)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label>Institutional Email</label>
            <input type="email" value="${Utils.escapeHtml(s.email)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label>Role</label>
            <input type="text" value="${Utils.escapeHtml(s.role)}" readonly>
          </div>
          <div class="settings-v2-field">
            <label>Assigned Hospital / Facility</label>
            <input type="text" value="Medora Hospital" readonly>
          </div>
          <div class="settings-v2-field">
            <label>Department</label>
            <input type="text" value="${Utils.escapeHtml(s.department)}" readonly>
          </div>
        </div>
      `;
    } else if (this.settingsTab === "password") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Change Password</h2>
            <p class="settings-v2-panel-sub">Update your portal account password</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="AppLayout.submitSettingsPassword()">Save Changes</button>
        </div>
        <div id="settingsPwdAlert" style="max-width:460px;"></div>
        <div class="settings-v2-form-grid" style="grid-template-columns:1fr;max-width:460px;">
          <div class="settings-v2-field">
            <label for="setCurrPwd">Current Password *</label>
            <input type="password" id="setCurrPwd" placeholder="Enter current password">
          </div>
          <div class="settings-v2-field">
            <label for="setNewPwd">New Password *</label>
            <input type="password" id="setNewPwd" placeholder="Minimum 8 characters">
          </div>
          <div class="settings-v2-field">
            <label for="setConfPwd">Confirm New Password *</label>
            <input type="password" id="setConfPwd" placeholder="Re-enter new password">
          </div>
        </div>
      `;
    } else if (this.settingsTab === "notifications") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Notification Preferences</h2>
            <p class="settings-v2-panel-sub">Configure claim status alerts, settlement updates, and session reminders</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="AppLayout.saveNotifPrefs()">Save Preferences</button>
        </div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          <label class="ins-checkbox-label">
            <input type="checkbox" id="prefEmailAlerts" ${prefs.emailAlerts ? "checked" : ""}>
            <span>Email alerts for TPA status updates &amp; settlement advices</span>
          </label>
          <label class="ins-checkbox-label">
            <input type="checkbox" id="prefClaimAlerts" ${prefs.claimStatusAlerts ? "checked" : ""}>
            <span>In-portal notifications for rejected or delayed claims</span>
          </label>
          <label class="ins-checkbox-label">
            <input type="checkbox" id="prefExpiryWarn" ${prefs.sessionExpiryWarning ? "checked" : ""}>
            <span>Show session expiration notification on inactivity</span>
          </label>
        </div>
      `;
    } else if (this.settingsTab === "appearance") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Appearance</h2>
            <p class="settings-v2-panel-sub">Adjust table spacing and display density</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="AppLayout.saveAppearancePrefs()">Save Appearance</button>
        </div>
        <div class="settings-v2-form-grid" style="grid-template-columns:1fr;max-width:420px;">
          <div class="settings-v2-field">
            <label for="prefDensity">Table Density</label>
            <select id="prefDensity">
              <option value="comfortable" ${prefs.density === "comfortable" ? "selected" : ""}>Comfortable (Default)</option>
              <option value="compact" ${prefs.density === "compact" ? "selected" : ""}>Compact Enterprise</option>
            </select>
          </div>
        </div>
      `;
    } else if (this.settingsTab === "language") {
      rightPanelHtml = `
        <div class="settings-v2-panel-header">
          <div>
            <h2 class="settings-v2-panel-title">Language &amp; Regional Preferences</h2>
            <p class="settings-v2-panel-sub">Select portal language and currency formatting</p>
          </div>
          <button type="button" class="settings-v2-save-btn" onclick="AppLayout.saveLanguagePrefs()">Save Language</button>
        </div>
        <div class="settings-v2-form-grid" style="grid-template-columns:1fr;max-width:420px;">
          <div class="settings-v2-field">
            <label for="prefLanguage">Portal Language</label>
            <select id="prefLanguage">
              <option value="en-IN" ${prefs.language === "en-IN" ? "selected" : ""}>English (India — ₹ INR)</option>
              <option value="en-US" ${prefs.language === "en-US" ? "selected" : ""}>English (International)</option>
            </select>
          </div>
        </div>
      `;
    } else if (this.settingsTab === "adapters") {
      rightPanelHtml = `<div id="settingsAdaptersMount"></div>`;
    } else if (this.settingsTab === "permissions") {
      rightPanelHtml = `<div id="settingsPermissionsMount"></div>`;
    }

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 18px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Settings &amp; Preferences</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Manage your Insurance Officer profile, notification preferences, security credentials, integrations, and permissions.</p>
        </div>
      </div>

      <div class="settings-v2-banner">
        <div class="settings-v2-banner-left">
          <div class="settings-v2-avatar">${Utils.escapeHtml(s.avatarInitials || "IO")}</div>
          <div>
            <div class="settings-v2-name-row">
              <span class="settings-v2-name">${Utils.escapeHtml(s.name)}</span>
              <span class="settings-v2-badge-green">&bull; Active</span>
              <span class="settings-v2-badge-role">${Utils.escapeHtml(s.role)}</span>
            </div>
            <div class="settings-v2-meta">
              Employee ID: <strong>${Utils.escapeHtml(s.employeeId)}</strong> &middot; ${Utils.escapeHtml(s.email)}
            </div>
            <div class="settings-v2-meta" style="margin-top:2px;">
              Assigned Hospital: <strong>Medora Hospital</strong> &middot; Department of <strong>${Utils.escapeHtml(s.department)}</strong>
            </div>
          </div>
        </div>
      </div>

      <div class="settings-v2-grid">
        <aside class="settings-v2-nav">
          <div class="settings-v2-nav-title">PERSONAL &amp; PORTAL PREFERENCES</div>
          ${navItems.map(item => `
            <button type="button" class="settings-v2-nav-item ${this.settingsTab === item.id ? "active" : ""}" onclick="AppLayout.switchSettingsTab('${item.id}')">
              <span class="settings-v2-nav-item-left">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
              </span>
              <i data-lucide="chevron-right" class="settings-v2-nav-chevron"></i>
            </button>
          `).join("")}
          <div class="settings-v2-nav-divider"></div>
          <button type="button" class="settings-v2-logout" onclick="AppLayout.openLogoutModal()">
            <i data-lucide="log-out"></i>
            <span>Logout</span>
          </button>
        </aside>

        <section class="settings-v2-panel">
          ${rightPanelHtml}
        </section>
      </div>
    `;
    if (this.settingsTab === "adapters" && typeof InsurerAdaptersModule !== "undefined") {
      InsurerAdaptersModule.render(document.getElementById("settingsAdaptersMount"));
    } else if (this.settingsTab === "permissions" && typeof PermissionsModule !== "undefined") {
      PermissionsModule.render(document.getElementById("settingsPermissionsMount"));
    }
    if (window.MedoraSettingsV2 && container) {
      let host = container.querySelector("#medoraHrSettingsV2Mount");
      if (!host) {
        host = document.createElement("div");
        host.id = "medoraHrSettingsV2Mount";
        host.style.marginTop = "18px";
        container.appendChild(host);
        window.MedoraSettingsV2.render(host, {
          name: s.name || "Insurance Officer",
          accountId: s.employeeId || s.id || "",
          employeeId: s.employeeId || s.id || "",
          role: s.role || "Insurance Officer",
          department: s.department || "Insurance & TPA",
          email: s.email || ""
        }, { portal: "insurance" });
      }
    }
    if (window.lucide) lucide.createIcons();
  },

  setOnlineStatus(status) {
    const dot = document.getElementById("headerOnlineDot");
    const text = document.getElementById("headerOnlineText");
    const menu = document.getElementById("headerOnlineMenu");
    if (dot) dot.style.background = status === "Online" ? "#10B981" : "#9CA3AF";
    if (text) text.textContent = status;
    menu?.classList.add("hidden");
    Utils.showToast(`Status switched to ${status}.`, "info");
  },

  switchSettingsTab(tab) {
    this.settingsTab = tab;
    this.renderSettings(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  submitSettingsPassword() {
    const curr = document.getElementById("setCurrPwd")?.value || "";
    const next = document.getElementById("setNewPwd")?.value || "";
    const conf = document.getElementById("setConfPwd")?.value || "";
    const slot = document.getElementById("settingsPwdAlert");
    const showErr = (msg) => {
      if (slot) slot.innerHTML = `<div class="ins-alert ins-alert-error"><i data-lucide="alert-circle"></i><span>${Utils.escapeHtml(msg)}</span></div>`;
      if (window.lucide) lucide.createIcons();
    };
    const account = InsuranceData.accounts.find(a => a.employeeId === this.session.employeeId);
    if (!account || curr !== SessionManager.getEffectivePassword(account)) {
      showErr("Current password is incorrect.");
      return;
    }
    if (next.length < 8) {
      showErr("New password must be at least 8 characters.");
      return;
    }
    if (next !== conf) {
      showErr("New password and confirm password do not match.");
      return;
    }
    SessionManager.setPasswordOverride(account.employeeId, next);
    if (slot) slot.innerHTML = `<div class="ins-alert ins-alert-success"><i data-lucide="check-circle-2"></i><span>Password updated successfully.</span></div>`;
    Utils.showToast("Password changed successfully.", "success");
    if (window.lucide) lucide.createIcons();
  },

  saveNotifPrefs() {
    SessionManager.savePreferences({
      emailAlerts: document.getElementById("prefEmailAlerts")?.checked,
      claimStatusAlerts: document.getElementById("prefClaimAlerts")?.checked,
      sessionExpiryWarning: document.getElementById("prefExpiryWarn")?.checked
    });
    Utils.showToast("Notification preferences saved.", "success");
  },

  saveAppearancePrefs() {
    SessionManager.savePreferences({
      density: document.getElementById("prefDensity")?.value || "comfortable"
    });
    Utils.showToast("Appearance preferences saved.", "success");
  },

  saveLanguagePrefs() {
    SessionManager.savePreferences({
      language: document.getElementById("prefLanguage")?.value || "en-IN"
    });
    Utils.showToast("Language preferences saved.", "success");
  },

  renderHelp(container) {
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Help &amp; Support</h1>
          <p>Guidance for login, MFA verification, and using the Insurance Claims Dashboard.</p>
        </div>
      </div>

      <div class="dash-mid-grid">
        <div class="ins-card">
          <div class="ins-card-header">
            <h3 class="ins-card-title">Frequently Asked Questions</h3>
          </div>
          <div class="faq-item">
            <div class="faq-q">How are Pending, Approved, Rejected, and Completed claims counted?</div>
            <div class="faq-a">Each claim has one mutually exclusive status. Total Claims equals Pending + Approved + Rejected + Completed. Completed claims are settled and closed, and are not counted again under Approved.</div>
          </div>
          <div class="faq-item">
            <div class="faq-q">How does the global Date Range filter work?</div>
            <div class="faq-a">The top Date Range filter updates all KPI cards, the Financial Summary, the Claim Status Overview donut chart, and the Claims Table together. Table-specific filters narrow only the table rows.</div>
          </div>
          <div class="faq-item">
            <div class="faq-q">Why can I only view claim details?</div>
            <div class="faq-a">INS-P1-001 provides read-only monitoring of hospital insurance claims. Claim creation, adjudication, and settlement workflows will be enabled in upcoming modules.</div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:14px;">
          <div class="ins-card">
            <div class="ins-card-header">
              <h3 class="ins-card-title">Login Assistance</h3>
            </div>
            <p style="font-size:12.5px; color:#4B5563; line-height:1.55;">
              Use your Medora Employee ID or official email, followed by the 6-digit OTP verification. If your session times out after 15 minutes of inactivity, sign in again to continue.
            </p>
          </div>

          <div class="ins-card">
            <div class="ins-card-header">
              <h3 class="ins-card-title">Insurance Claims Dashboard Guidance</h3>
            </div>
            <p style="font-size:12.5px; color:#4B5563; line-height:1.55;">
              Click any of the five KPI cards to filter the claims table by status. Click <strong>Total Claims</strong> to reset the status filter. Use <strong>View Details</strong> on any row to inspect patient, insurance, and status history.
            </p>
          </div>

          <div class="ins-card">
            <div class="ins-card-header">
              <h3 class="ins-card-title">Contact Hospital IT Support</h3>
            </div>
            <p style="font-size:12.5px; color:#4B5563; line-height:1.6;">
              <strong>IT Service Desk:</strong> Ext. 4400<br>
              <strong>Email:</strong> it-support@medora.org<br>
              <strong>Hours:</strong> 24/7 Hospital Operations Support
            </p>
          </div>
        </div>
      </div>
    `;
  }
};

document.addEventListener("DOMContentLoaded", () => AppLayout.init());
