/**
 * NAVIGATION.JS — HASH ROUTER WITH STRICT AUTH GUARD
 * Medora Community Health Worker (CHW) Portal
 */

const Navigation = {
  _initialized: false,

  init() {
    if (this._initialized) return;
    this._initialized = true;
    this._bindSidebarControls();
    window.addEventListener("hashchange", () => this.handleRoute());
    this.handleRoute();
  },

  _bindSidebarControls() {
    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const mobileToggle = document.getElementById("mobileSidebarToggle");

    const closeMobileDrawer = () => {
      sidebar?.classList.remove("mobile-open");
      backdrop?.classList.add("hidden");
    };

    const desktopToggles = [
      document.getElementById("sidebarToggleBtn"),
      document.getElementById("headerSidebarToggle"),
      document.getElementById("sidebarBottomCollapseBtn")
    ];

    desktopToggles.forEach(btn => {
      btn?.addEventListener("click", () => {
        if (window.innerWidth <= 1024) {
          closeMobileDrawer();
        } else {
          sidebar?.classList.toggle("collapsed");
        }
      });
    });

    mobileToggle?.addEventListener("click", () => {
      const opening = !sidebar?.classList.contains("mobile-open");
      sidebar?.classList.toggle("mobile-open", opening);
      backdrop?.classList.toggle("hidden", !opening);
    });

    backdrop?.addEventListener("click", closeMobileDrawer);

    document.querySelectorAll(".sidebar-nav a.nav-item").forEach(link => {
      link.addEventListener("click", () => {
        if (window.innerWidth <= 1024) closeMobileDrawer();
      });
    });
  },

  handleRoute() {
    if (!window.Auth || !Auth.isAuthenticated()) {
      const loginView = document.getElementById("loginView");
      if (loginView && loginView.classList.contains("hidden")) {
        Auth.showLoginView("login");
      }
      return;
    }

    const raw = (window.location.hash || "#dashboard").replace(/^#/, "");
    const parts = raw.split("/").filter(Boolean);
    const page = parts[0] || "dashboard";
    const sub = parts[1] || "";
    const arg = parts[2] || "";
    const container = document.getElementById("mainContent");

    // Highlight active sidebar item (profile lives under dropdown)
    document.querySelectorAll(".sidebar-nav a.nav-item").forEach(item => {
      const itemPage = item.getAttribute("data-page");
      item.classList.toggle("active", itemPage === page);
    });

    if (page === "households") {
      if (sub === "new") {
        Households.renderForm(container, null);
      } else if (sub === "edit" && arg) {
        Households.renderForm(container, decodeURIComponent(arg));
      } else if (sub === "view" && arg) {
        Households.renderDetails(container, decodeURIComponent(arg));
      } else {
        Households.renderList(container);
      }
    } else if (page === "patients") {
      if (sub === "new") {
        Patients.renderForm(container, null);
      } else if (sub === "edit" && arg) {
        Patients.renderForm(container, decodeURIComponent(arg));
      } else if (sub === "view" && arg) {
        Patients.renderDetails(container, decodeURIComponent(arg));
      } else {
        Patients.renderList(container);
      }
    } else if (page === "visits") {
      if (sub === "view" && arg) {
        Visits.renderDetails(container, decodeURIComponent(arg));
      } else if (sub === "record" && arg) {
        Visits.renderRecordForm(container, decodeURIComponent(arg));
      } else {
        Visits.renderList(container, sub);
      }
    } else if (page === "health-checks") {
      HealthChecks.render(container, sub || "vitals", arg ? decodeURIComponent(arg) : "");
    } else if (page === "care-programs") {
      CarePrograms.render(container, sub || "programs", arg ? decodeURIComponent(arg) : "");
    } else if (page === "referrals") {
      Referrals.render(container, sub || "active", arg ? decodeURIComponent(arg) : "");
    } else if (page === "tasks-alerts") {
      TasksAlerts.render(container, sub || "tasks", arg ? decodeURIComponent(arg) : "");
    } else if (page === "messages") {
      Messages.render(container, sub || "messages");
    } else if (page === "reports") {
      Reports.render(container, sub || "activity");
    } else if (page === "consent") {
      Consent.renderManagementPage(container, sub || "all");
    } else if (page === "sync-centre") {
      SyncCentre.render(container, sub || "pending");
    } else if (page === "profile") {
      Pages.renderProfile(container);
    } else if (page === "settings") {
      Pages.renderSettings(container, sub || "notifications");
    } else if (page === "help") {
      Pages.renderHelp(container);
    } else {
      if (page !== "dashboard") {
        history.replaceState(null, "", "#dashboard");
        document.querySelectorAll(".sidebar-nav a.nav-item").forEach(item => {
          item.classList.toggle("active", item.getAttribute("data-page") === "dashboard");
        });
      }
      Dashboard.render(container, sub);
    }

    if (window.App) App.updateSyncUI();
  }
};

window.Navigation = Navigation;
