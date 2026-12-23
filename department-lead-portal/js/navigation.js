/**
 * NAVIGATION.JS — ROUTING, AUTH GUARD & MINIMAL SIDEBAR CONTROLLER
 * Department Lead Portal — Medora Hospital Management System
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _ignorePopstate: false,

  PAGE_TITLES: {
    "dashboard": "Department Lead Dashboard",
    "staff-management": "Staff Management",
    "tasks": "Tasks",
    "resources-schedule": "Resources & Schedule",
    "incidents": "Incidents",
    "settings": "Settings & Preferences",
    "help": "Help & Support"
  },

  LEGACY_MAP: {
    "staff": { page: "staff-management", tab: "staff-members" },
    "duty-roster": { page: "staff-management", tab: "duty-roster" },
    "shift-allocation": { page: "staff-management", tab: "shift-allocation" },
    "leave-status": { page: "staff-management", tab: "leave-status" },
    "resources": { page: "resources-schedule", tab: "rooms" },
    "schedule": { page: "resources-schedule", tab: "schedule" },
    "profile": { page: "settings", tab: "profile" },
    "security": { page: "settings", tab: "security" },
    "change-password": { page: "settings", tab: "password" }
  },

  init() {
    if (!window.Auth || !Auth.isAuthenticated()) {
      if (window.Auth) Auth.enforceRouteGuard();
      return;
    }

    if (!this._initialized) {
      this._initialized = true;
      this.bindEvents();
      window.addEventListener("hashchange", () => this.handleHashChange());
      window.addEventListener("popstate", (e) => this.handlePopState(e));
    }
    this.handleHashChange();
  },

  bindEvents() {
    const sidebar = document.getElementById("sidebar");
    const toggleBtns = [
      document.getElementById("sidebarToggleBtn"),
      document.getElementById("headerSidebarToggle"),
      document.getElementById("sidebarBottomCollapseBtn")
    ];

    toggleBtns.forEach(btn => {
      if (btn && sidebar) {
        btn.addEventListener("click", () => {
          sidebar.classList.toggle("collapsed");
        });
      }
    });

    const navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    navItems.forEach(item => {
      item.addEventListener("click", (e) => {
        const page = item.getAttribute("data-page");
        if (page) {
          e.preventDefault();
          this.navigateTo(page);
          if (window.innerWidth <= 1024 && sidebar) {
            sidebar.classList.remove("mobile-open");
          }
        }
      });
    });
  },

  _parseRoute(pageOrRoute, params = {}) {
    let raw = String(pageOrRoute || "dashboard").replace(/^#/, "").trim();
    if (!raw || raw === "login") raw = "dashboard";

    const parsedParams = Object.assign({}, params);
    let hashRoute = raw;
    if (raw.includes("?")) {
      const parts = raw.split("?");
      hashRoute = parts[0];
      const qs = new URLSearchParams(parts[1]);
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

    if (this.LEGACY_MAP[page]) {
      const mapped = this.LEGACY_MAP[page];
      page = mapped.page;
      if (!subTab) subTab = mapped.tab;
    }

    if (!this.PAGE_TITLES[page]) {
      page = "dashboard";
    }
    if (subTab) parsedParams.tab = subTab;

    let hash = page;
    if (subTab) hash += "/" + subTab;

    return { page, subTab, params: parsedParams, hash };
  },

  navigateTo(pageOrRoute, params = {}) {
    if (!window.Auth || !Auth.enforceRouteGuard()) return;

    const target = this._parseRoute(pageOrRoute, params);
    const currentHash = String(window.location.hash || "").replace(/^#/, "");

    if (currentHash !== target.hash) {
      this._ignorePopstate = true;
      window.location.hash = target.hash;
      this._ignorePopstate = false;
    }

    this._pushHistory(target.hash);
    this._renderRoute(target.page, target.params);
  },

  handleHashChange() {
    if (!window.Auth || !Auth.enforceRouteGuard()) return;
    const raw = String(window.location.hash || "").replace(/^#/, "");
    if (!raw || raw === "login") {
      this.navigateTo("dashboard");
      return;
    }
    const target = this._parseRoute(raw);
    this._pushHistory(target.hash);
    this._renderRoute(target.page, target.params);
  },

  handlePopState() {
    if (this._ignorePopstate) return;
    if (!window.Auth || !Auth.enforceRouteGuard()) return;
    this.handleHashChange();
  },

  _pushHistory(hash) {
    if (this._historyStack[this._historyIndex] === hash) return;
    this._historyStack = this._historyStack.slice(0, this._historyIndex + 1);
    this._historyStack.push(hash);
    this._historyIndex = this._historyStack.length - 1;
  },

  canGoBack() {
    return this._historyIndex > 0;
  },

  goBack() {
    if (!window.Auth || !Auth.enforceRouteGuard()) return;
    if (this._historyIndex > 0) {
      this._historyIndex -= 1;
      const prevHash = this._historyStack[this._historyIndex];
      const target = this._parseRoute(prevHash);
      this._ignorePopstate = true;
      window.location.hash = target.hash;
      this._ignorePopstate = false;
      this._renderRoute(target.page, target.params);
    } else {
      this.navigateTo("dashboard");
    }
  },

  _renderRoute(page, params = {}) {
    if (!window.Auth || !Auth.enforceRouteGuard()) return;

    this.currentPage = page;
    this.currentTab = params.tab || "";
    this.currentParams = params;

    document.querySelectorAll(".sidebar-nav .nav-item").forEach(el => {
      el.classList.toggle("active", el.getAttribute("data-page") === page);
    });

    const mainContent = document.getElementById("mainContent");
    if (!mainContent) return;

    document.title = `${this.PAGE_TITLES[page] || "Department Lead Portal"} — Medora`;

    switch (page) {
      case "dashboard":
        if (window.DashboardModule) DashboardModule.render(mainContent);
        break;
      case "staff-management":
        if (window.StaffManagementModule) StaffManagementModule.render(mainContent, params);
        break;
      case "tasks":
        if (window.TasksMgmtModule) TasksMgmtModule.render(mainContent, params);
        break;
      case "resources-schedule":
        if (window.ResourcesScheduleModule) ResourcesScheduleModule.render(mainContent, params);
        break;
      case "incidents":
        if (window.IncidentsModule) IncidentsModule.render(mainContent, params);
        break;
      case "settings":
        if (window.SettingsModule) SettingsModule.render(mainContent, params);
        break;
      case "help":
        if (window.HelpModule) HelpModule.render(mainContent, params);
        break;
      default:
        if (window.DashboardModule) DashboardModule.render(mainContent);
    }

    mainContent.scrollTop = 0;
    if (window.lucide) lucide.createIcons();
  }
};

window.Navigation = Navigation;
