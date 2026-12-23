/**
 * NAVIGATION.JS — Hash Router, Role Sidebar & Route/Scope Access Guards
 * Medora Executive – Group Owner (BI Command Centre)
 */

const Navigation = {
  currentPage: "command-centre",
  currentTab: "",
  currentParams: {},
  _initialized: false,

  PAGE_TITLES: {
    "command-centre": "Executive Command Centre",
    "alerts": "Operational Alerts",
    "employer-health": "Employer Health",
    "financial-reports": "Financial Reports",
    "settings": "Settings & Preferences",
    "help-support": "Help & Support"
  },

  init() {
    if (!this._initialized) {
      this._initialized = true;
      this.bindEvents();
      window.addEventListener("hashchange", () => this.handleHashChange());
    }
    this.updateSidebarBadges();
    this.handleHashChange();
  },

  resetHistory() {
    this.currentPage = "command-centre";
    this.currentTab = "";
    this.currentParams = {};
  },

  bindEvents() {
    const sidebar = document.getElementById("sidebar");
    [
      document.getElementById("sidebarToggleBtn"),
      document.getElementById("headerSidebarToggle"),
      document.getElementById("sidebarBottomCollapseBtn")
    ].forEach(btn => {
      if (btn && sidebar) {
        btn.addEventListener("click", () => sidebar.classList.toggle("collapsed"));
      }
    });

    const mobileToggle = document.getElementById("mobileSidebarToggle");
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener("click", () => sidebar.classList.toggle("mobile-open"));
    }

    document.querySelectorAll(".sidebar-nav .nav-item").forEach(item => {
      item.addEventListener("click", (e) => {
        const page = item.getAttribute("data-page");
        if (page) {
          e.preventDefault();
          this.navigateTo(page);
          if (window.innerWidth <= 1024 && sidebar) sidebar.classList.remove("mobile-open");
        }
      });
    });
  },

  applyRoleSidebar(user) {
    const allowed = user ? (user.allowedPages || []) : [];
    document.querySelectorAll("#sidebarNav .nav-item[data-page]").forEach(el => {
      const page = el.getAttribute("data-page");
      el.style.display = allowed.includes(page) ? "" : "none";
    });
    const subEl = document.getElementById("sidebarRoleSub");
    if (subEl && user) {
      subEl.textContent = user.tier === 3 ? "GROUP OWNER BI" : (user.tier === 2 ? "REGIONAL EXEC" : "EMPLOYER HEALTH");
    }
  },

  _parseRoute(pageOrRoute, params = {}) {
    let raw = String(pageOrRoute || "command-centre").replace(/^#/, "").trim();
    if (!raw || raw === "login") {
      const u = window.Auth ? Auth.getCurrentUser() : null;
      raw = (u && u.defaultRoute) ? u.defaultRoute : "command-centre";
    }
    const parsedParams = Object.assign({}, params);
    let hashRoute = raw;
    if (raw.includes("?")) {
      const [routePart, qsPart] = raw.split("?");
      hashRoute = routePart;
      const qs = new URLSearchParams(qsPart);
      for (const [k, v] of qs.entries()) {
        if (parsedParams[k] === undefined) parsedParams[k] = v;
      }
    }

    let page = hashRoute;
    let subTab = parsedParams.tab || "";
    if (hashRoute.includes("/")) {
      const segs = hashRoute.split("/");
      page = segs[0];
      if (!subTab) subTab = segs[1] || "";
    }
    if (page === "help") page = "help-support";

    if (!this.PAGE_TITLES[page]) {
      const u = window.Auth ? Auth.getCurrentUser() : null;
      page = (u && u.defaultRoute) ? u.defaultRoute : "command-centre";
    }
    if (subTab) parsedParams.tab = subTab;

    let hash = page + (subTab ? "/" + subTab : "");
    const extra = Object.assign({}, parsedParams);
    delete extra.tab;
    const keys = Object.keys(extra).filter(k => extra[k] !== undefined && extra[k] !== null && extra[k] !== "").sort();
    if (keys.length) {
      const qs = new URLSearchParams();
      keys.forEach(k => qs.set(k, extra[k]));
      hash += "?" + qs.toString();
    }
    return { page, tab: subTab, params: parsedParams, hash };
  },

  navigateTo(pageOrRoute, params = {}) {
    if (!window.Auth || !Auth.isAuthenticated()) {
      if (window.Auth) Auth.showAuthGate("login");
      return;
    }
    const parsed = this._parseRoute(pageOrRoute, params);
    if (window.location.hash !== "#" + parsed.hash) {
      window.location.hash = "#" + parsed.hash;
      return;
    }
    this._renderRoute(parsed);
  },

  handleHashChange() {
    if (!window.Auth || !Auth.isAuthenticated()) {
      const raw = (window.location.hash || "").replace(/^#/, "").trim();
      if (raw && raw !== "login" && window.Auth) {
        Auth.authBanner = { type: "error", text: `Access Denied: Sign in with MFA to access "#${raw}".` };
        Auth.showAuthGate("login");
      }
      return;
    }
    const parsed = this._parseRoute(window.location.hash);
    this._renderRoute(parsed);
  },

  _renderRoute(parsed) {
    const user = Auth.getCurrentUser();
    if (!user) return;

    this.currentPage = parsed.page;
    this.currentTab = parsed.tab || "";
    this.currentParams = parsed.params || {};

    // Flat sidebar active highlight (Dashboard stays active across all 8 BI views)
    document.querySelectorAll(".sidebar-nav .nav-item").forEach(el => {
      el.classList.toggle("active", el.getAttribute("data-page") === parsed.page);
    });

    const main = document.getElementById("mainContent");
    if (!main) return;

    // Role Route Guard
    if (!(user.allowedPages || []).includes(parsed.page)) {
      main.innerHTML = `
        <div class="hr-card" style="max-width:640px; margin:32px auto; text-align:center; padding:32px;">
          <div style="width:48px; height:48px; border-radius:50%; background:#FEF2F2; color:#DC2626; display:flex; align-items:center; justify-content:center; margin:0 auto 14px;">
            <i data-lucide="shield-x"></i>
          </div>
          <h2 style="font-size:18px; font-weight:700; color:#111827; margin-bottom:8px;">Access Denied — Unauthorized Route</h2>
          <p style="font-size:13px; color:#6B7280; margin-bottom:18px;">
            Your role (<strong>${DataStore.escapeHtml(user.role)}</strong>) does not have permission to access <code>#${DataStore.escapeHtml(parsed.page)}</code>.
          </p>
          <button type="button" class="btn btn-primary" onclick="Navigation.navigateTo('${DataStore.escapeHtml(user.defaultRoute || 'employer-health')}')">
            Return to Authorized Workspace
          </button>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    // Scope URL parameter guard
    if (parsed.params.scope && !DataStore.isScopeAuthorized(user, parsed.params.scope)) {
      App.showToast("Scope Access Denied", `Scope "${parsed.params.scope}" is outside your authorized boundaries.`, "error");
    }

    if (parsed.page === "command-centre" && window.DashboardModule) {
      DashboardModule.render(main, parsed.tab, parsed.params);
    } else if (parsed.page === "alerts" && window.AlertsModule) {
      AlertsModule.render(main, parsed.tab, parsed.params);
    } else if (parsed.page === "employer-health" && window.EmployerHealthModule) {
      EmployerHealthModule.render(main, parsed.tab, parsed.params);
    } else if (parsed.page === "financial-reports" && window.FinancialReportsModule) {
      FinancialReportsModule.render(main, parsed.tab, parsed.params);
    } else if (parsed.page === "settings" && window.SettingsHelpModule) {
      SettingsHelpModule.renderSettings(main, parsed.tab, parsed.params);
    } else if (parsed.page === "help-support" && window.SettingsHelpModule) {
      SettingsHelpModule.renderHelp(main);
    }

    if (window.App) App.renderUrgentBanner();
    this.updateSidebarBadges();
    if (window.lucide) lucide.createIcons();
  },

  updateSidebarBadges() {
    const user = window.Auth ? Auth.getCurrentUser() : null;
    if (!user || !window.DataStore) return;
    const scope = DataStore.getActiveScope(user);
    const activeAlerts = DataStore.getVisibleAlerts(user, scope).filter(a => a.status !== "Resolved");
    const badge = document.getElementById("navBadgeAlerts");
    if (badge) {
      badge.textContent = String(activeAlerts.length);
      badge.style.display = activeAlerts.length > 0 ? "" : "none";
    }
    const headerBadge = document.getElementById("headerNotifBadge");
    if (headerBadge) {
      headerBadge.textContent = String(activeAlerts.length);
      headerBadge.style.display = activeAlerts.length > 0 ? "" : "none";
    }
  }
};

window.Navigation = Navigation;
