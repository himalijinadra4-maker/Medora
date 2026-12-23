/**
 * NAVIGATION.JS — ROUTING & SIDEBAR CONTROLLER
 * Core Platform Engines — Reuses Nurse Portal Navigation pattern.
 * Sidebar contains only: Dashboard, Settings, Help & Support.
 * Profile is accessible through the navbar dropdown -> #settings/profile.
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _sessionTag: "core_" + Date.now(),

  PAGE_TITLES: {
    "dashboard": "Core Platform Engines Overview",
    "professionals": "Professionals",
    "consent": "Consent & Privacy",
    "data-management": "Data Management",
    "settings": "Settings & Preferences",
    "help": "Help & Support"
  },

  LEGACY_MAP: {
    "profile": { page: "settings", tab: "profile" },
    "audit": { page: "settings", tab: "audit" },
    "preferences": { page: "settings", tab: "profile" }
  },

  init() {
    if (!this._initialized) {
      this._initialized = true;
      this.bindEvents();
      window.addEventListener("hashchange", () => this.handleHashChange());
      window.addEventListener("popstate", () => this.handleHashChange());
    }
    this.updateNotificationBadge();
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

    const hash = subTab ? `${page}/${subTab}` : page;
    return { hash, page, tab: subTab, params: parsedParams };
  },

  handleHashChange() {
    const route = this._parseRoute(window.location.hash);
    this.currentPage = route.page;
    this.currentTab = route.tab;
    this.currentParams = Object.assign({}, route.params);
    this.renderPage(route.page, route.params);
  },

  navigateTo(pageOrRoute, params = {}) {
    const route = this._parseRoute(pageOrRoute, params);
    this.currentPage = route.page;
    this.currentTab = route.tab;
    this.currentParams = Object.assign({}, route.params);
    try {
      window.history.pushState({ medoraCoreTag: this._sessionTag }, "", "#" + route.hash);
    } catch (_) {
      window.location.hash = route.hash;
    }
    this.renderPage(route.page, route.params);
  },

  updateNotificationBadge() {
    if (!window.DataStore) return;
    const unreadCount = DataStore.getNotifications().filter(n => n.unread).length;
    const badge = document.getElementById("headerNotifBadge");
    if (badge) badge.textContent = unreadCount;
  },

  renderPage(page, params = {}) {
    const navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    navItems.forEach(item => {
      const itemPage = item.getAttribute("data-page");
      item.classList.toggle("active", itemPage === page);
    });

    const mainContent = document.getElementById("mainContent");
    if (!mainContent) return;
    mainContent.innerHTML = "";
    this.updateNotificationBadge();

    switch (page) {
      case "dashboard":
        if (window.Dashboard) Dashboard.render(mainContent);
        break;
      case "professionals":
        if (window.ProfessionalsModule) ProfessionalsModule.render(mainContent, params);
        break;
      case "consent":
        if (window.ConsentModule) ConsentModule.render(mainContent, params);
        break;
      case "data-management":
        if (window.DataManagementModule) DataManagementModule.render(mainContent, params);
        break;
      case "settings":
        if (window.SettingsModule) SettingsModule.render(mainContent, params);
        break;
      case "help":
        if (window.HelpModule) HelpModule.render(mainContent, params);
        break;
      default:
        if (window.Dashboard) Dashboard.render(mainContent);
        break;
    }

    if (window.lucide) lucide.createIcons();
  }
};

window.Navigation = Navigation;
