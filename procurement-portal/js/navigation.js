/**
 * NAVIGATION.JS — ROUTING, AUTH GUARD, SIDEBAR COLLAPSE & BACK BUTTONS
 * Procurement & Supply Chain Officer Portal — Medora Hospital
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,

  PAGE_TITLES: {
    "dashboard": "Dashboard",
    "procurement": "Procurement",
    "inventory": "Inventory",
    "wholesale": "Wholesale",
    "reports": "Reports",
    "settings": "Settings & Profile",
    "help": "Help & Support",
    "notifications": "Notifications"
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
          if (window.innerWidth <= 1024) {
            sidebar.classList.toggle("mobile-open");
          } else {
            sidebar.classList.toggle("collapsed");
          }
        });
      }
    });

    document.querySelectorAll(".sidebar-nav .nav-item").forEach(item => {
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

  updateSidebarBadges() {
    const badge = document.getElementById("navBadgeProcurement");
    if (!badge || !window.DataStore || !DataStore.getDashboardCounts) return;
    const c = DataStore.getDashboardCounts();
    const total = c.pendingPRs + c.pendingTenders;
    badge.textContent = total;
    badge.style.display = total > 0 ? "" : "none";
  },

  parseHash(rawHash) {
    const clean = String(rawHash || "dashboard").replace(/^#/, "").trim();
    if (!clean || clean === "login") return { page: "dashboard", tab: "" };
    const [route] = clean.split("?");
    const segs = route.split("/");
    let page = segs[0] || "dashboard";
    let tab = segs[1] || "";

    if (page === "profile") {
      page = "settings";
      tab = "profile";
    }
    if (!this.PAGE_TITLES[page]) {
      page = "dashboard";
    }
    return { page, tab };
  },

  navigateTo(page, params = {}) {
    if (window.Auth && !Auth.isAuthenticated()) {
      Auth.showAuthGate("login", { type: "warning", text: "Please sign in to access this page." });
      return;
    }
    const tab = params.tab || "";
    const targetHash = tab ? `${page}/${tab}` : page;
    if (page === "procurement" && window.ProcurementModule && params.filterStatus) {
      ProcurementModule._prFilters.status = params.filterStatus;
    }
    if (window.location.hash.replace(/^#/, "") === targetHash) {
      this.renderPage(page, params);
      return;
    }
    this._pendingParams = params;
    window.location.hash = targetHash;
  },

  handleHashChange() {
    if (window.Auth && !Auth.isAuthenticated()) {
      Auth.showAuthGate("login");
      return;
    }
    const { page, tab } = this.parseHash(window.location.hash);
    const params = Object.assign({}, this._pendingParams || {}, { tab: tab || (this._pendingParams && this._pendingParams.tab) || "" });
    this._pendingParams = null;
    this.currentPage = page;
    this.currentTab = params.tab || "";
    this.currentParams = params;
    this.renderPage(page, params);
  },

  goBack(fallbackPage = "dashboard", fallbackTab = "") {
    this.navigateTo(fallbackPage, { tab: fallbackTab });
  },

  getBackBarHtml(label = "Back to Dashboard", onClick = "Navigation.goBack()") {
    return `
      <div class="medora-back-bar no-print" style="margin-bottom:14px;">
        <button type="button" class="medora-back-btn" onclick="${onClick}">
          <i data-lucide="arrow-left"></i>
          <span>${DataStore.escapeHtml(label)}</span>
        </button>
      </div>
    `;
  },

  renderPage(page, params = {}) {
    this.updateSidebarBadges();
    document.querySelectorAll(".sidebar-nav .nav-item").forEach(item => {
      item.classList.toggle("active", item.getAttribute("data-page") === page);
    });

    const main = document.getElementById("mainContent");
    if (!main) return;
    main.scrollTop = 0;

    switch (page) {
      case "dashboard":
        if (window.Dashboard) Dashboard.render(main);
        break;
      case "procurement":
        if (window.ProcurementModule) ProcurementModule.render(main, params);
        break;
      case "inventory":
        if (window.InventoryModule) InventoryModule.render(main, params);
        break;
      case "wholesale":
        if (window.WholesaleModule) WholesaleModule.render(main, params);
        break;
      case "reports":
        if (window.ReportsModule) ReportsModule.render(main, params);
        break;
      case "settings":
        if (window.SettingsModule) SettingsModule.render(main, params);
        break;
      case "help":
        if (window.HelpModule) HelpModule.render(main, params);
        break;
      case "notifications":
        this.renderNotificationsPage(main);
        break;
      default:
        if (window.Dashboard) Dashboard.render(main);
        break;
    }

    if (window.lucide) lucide.createIcons();
  },

  renderNotificationsPage(container) {
    const notifs = DataStore.getNotifications();
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${this.getBackBarHtml("Back to Dashboard")}
      <div class="page-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; color:#111827;">Notifications</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Recent account, security, and procurement updates for Medora Hospital.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="DataStore.markAllNotificationsRead(); App.updateNotifBadge(); Navigation.renderNotificationsPage(document.getElementById('mainContent'));">
          Mark all as read
        </button>
      </div>
      <div class="proc-section-card">
        ${notifs.length === 0 ? `<div style="padding:36px; text-align:center; color:#6B7280;">No notifications yet.</div>` : notifs.map(n => `
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:14px 18px; border-bottom:1px solid #F3F4F6; background:${n.unread ? "#F9FAFB" : "#FFFFFF"};">
            <div style="display:flex; align-items:flex-start; gap:10px;">
              <span style="width:8px; height:8px; border-radius:50%; margin-top:5px; flex-shrink:0; background:${n.critical ? "#DC2626" : (n.unread ? "#111827" : "#D1D5DB")};"></span>
              <div>
                <div style="font-size:13px; font-weight:${n.unread ? "700" : "500"}; color:#111827;">${esc(n.title)}</div>
                <div style="font-size:12.5px; color:#4B5563; margin-top:2px;">${esc(n.desc)}</div>
                <div style="font-size:11.5px; color:#9CA3AF; margin-top:4px;">${esc(n.time)} &bull; ${esc(n.type)}</div>
              </div>
            </div>
            ${n.unread ? `<button type="button" class="btn btn-sm btn-secondary" onclick="DataStore.markNotificationRead('${esc(n.id)}'); App.updateNotifBadge(); Navigation.renderNotificationsPage(document.getElementById('mainContent'));">Mark read</button>` : ""}
          </div>
        `).join("")}
      </div>
    `;
  }
};

window.Navigation = Navigation;
