/**
 * APP.JS — INITIALIZATION, HEADER CONTROLS, GLOBAL SEARCH, MODALS & TOASTS
 * Procurement & Supply Chain Officer Portal — Medora Hospital
 */

const App = {
  init() {
    this.bindHeaderControls();
    this.bindGlobalSearch();
    this.bindModalEvents();

    if (window.Auth) {
      Auth.init();
    }

    if (window.lucide) {
      lucide.createIcons();
    }
  },

  bindHeaderControls() {
    // Fixed Single Hospital Name
    const hospEl = document.getElementById("activeFacilityNameText");
    if (hospEl) hospEl.textContent = "Medora Hospital";

    // Notification dropdown
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllBtn = document.getElementById("dropdownMarkAllRead");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
        document.getElementById("profileDropdown")?.classList.add("hidden");
        document.getElementById("headerOnlineMenu")?.classList.add("hidden");
      });
    }

    if (markAllBtn) {
      markAllBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        DataStore.markAllNotificationsRead();
        this.updateNotifBadge();
        this.renderHeaderNotifList();
      });
    }

    // Profile dropdown
    const profileBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profileBtn && profileDropdown) {
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
        notifDropdown?.classList.add("hidden");
        document.getElementById("headerOnlineMenu")?.classList.add("hidden");
      });
    }

    // Logout button in profile dropdown
    const logoutBtn = document.getElementById("headerLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();
        profileDropdown?.classList.add("hidden");
        if (window.Auth) Auth.confirmLogout();
      });
    }

    // Online / Offline dropdown
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    const savedStatus = localStorage.getItem("medora_procurement_online_status") || "Online";
    this.setOnlineStatus(savedStatus, true);
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onlineMenu.classList.toggle("hidden");
        notifDropdown?.classList.add("hidden");
        profileDropdown?.classList.add("hidden");
      });
    }

    // Close popups on outside click
    document.addEventListener("click", () => {
      notifDropdown?.classList.add("hidden");
      profileDropdown?.classList.add("hidden");
      onlineMenu?.classList.add("hidden");
      document.getElementById("searchDropdown")?.classList.add("hidden");
    });
  },

  setOnlineStatus(status, silent = false) {
    const isOnline = status !== "Offline";
    const label = isOnline ? "Online" : "Offline";
    localStorage.setItem("medora_procurement_online_status", label);
    const dot = document.getElementById("headerOnlineDot");
    const text = document.getElementById("headerOnlineText");
    if (dot) dot.style.background = isOnline ? "#10B981" : "#9CA3AF";
    if (text) text.textContent = label;
    document.getElementById("headerOnlineMenu")?.classList.add("hidden");
    if (!silent) {
      this.showToast("Status Updated", `You are now ${label}.`, isOnline ? "success" : "info");
    }
  },

  updateHeaderProfile() {
    if (!window.Auth) return;
    const user = Auth.getCurrentUser();
    if (!user) return;
    const nameEl = document.getElementById("headerProfileName");
    const roleEl = document.getElementById("headerProfileRole");
    const avEl = document.getElementById("headerAvatar");
    const dName = document.getElementById("dropProfileName");
    const dId = document.getElementById("dropProfileId");
    const dDept = document.getElementById("dropProfileDept");

    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = user.id;
    if (avEl) avEl.textContent = DataStore.initials(user.name);
    if (dName) dName.textContent = user.name;
    if (dId) dId.textContent = `Employee ID: ${user.id}`;
    if (dDept) dDept.textContent = user.role || "Procurement & Supply Chain Officer";
  },

  updateNotifBadge() {
    const badge = document.getElementById("headerNotifBadge");
    if (!badge) return;
    const count = DataStore.getNotifications().filter(n => n.unread).length;
    badge.textContent = count;
    badge.style.display = count > 0 ? "" : "none";
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list) return;
    const notifs = DataStore.getNotifications().slice(0, 4);
    const esc = DataStore.escapeHtml;
    if (notifs.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications.</div>`;
      return;
    }
    list.innerHTML = notifs.map(n => `
      <div class="notif-item ${n.unread ? "unread" : ""}" onclick="DataStore.markNotificationRead('${esc(n.id)}'); App.updateNotifBadge(); App.renderHeaderNotifList();">
        <div class="notif-dot" style="background:${n.unread ? "#111827" : "#D1D5DB"}"></div>
        <div class="notif-content">
          <div class="notif-title">${esc(n.title)}</div>
          <div class="notif-desc">${esc(n.desc)}</div>
          <div class="notif-time">${esc(n.time)} &bull; ${esc(n.type)}</div>
        </div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    const items = [
      { label: "Dashboard", desc: "Procurement overview and daily alerts", page: "dashboard", tab: "", icon: "layout-dashboard" },
      { label: "Purchase Requests", desc: "View, filter, and create purchase requests", page: "procurement", tab: "requests", icon: "clipboard-list" },
      { label: "Purchase Orders", desc: "Create, approve, send, and print purchase orders", page: "procurement", tab: "orders", icon: "shopping-bag" },
      { label: "Goods Received (GRN)", desc: "Record deliveries and match against POs", page: "procurement", tab: "grn", icon: "package-check" },
      { label: "Tender Reviews", desc: "Committee reviews for high-value purchases", page: "procurement", tab: "tenders", icon: "scale" },
      { label: "Stock Overview", desc: "Multi-branch inventory and item details", page: "inventory", tab: "overview", icon: "boxes" },
      { label: "Stock Requests", desc: "Incoming and outgoing internal stock requests", page: "inventory", tab: "requests", icon: "clipboard-plus" },
      { label: "Stock Transfers", desc: "Reserve, dispatch, and receive transfers", page: "inventory", tab: "transfers", icon: "truck" },
      { label: "Price Management", desc: "Centralized group-level pricing", page: "inventory", tab: "pricing", icon: "tags" },
      { label: "Stock History", desc: "Immutable stock movement ledger", page: "inventory", tab: "history", icon: "history" },
      { label: "Medicine Verification", desc: "Anti-counterfeit barcode/GS1/registry check", page: "inventory", tab: "verification", icon: "shield-check" },
      { label: "Reports", desc: "Spend, supplier, valuation, PPA & cold chain", page: "reports", tab: "", icon: "file-bar-chart" },
      { label: "Forecast & Reorder", desc: "Demand forecast & reorder suggestions", page: "inventory", tab: "forecast", icon: "trending-up" },
      { label: "Business Customers", desc: "Verified wholesale customer registry", page: "wholesale", tab: "customers", icon: "building-2" },
      { label: "Wholesale Orders", desc: "Batch-tracked wholesale sales orders", page: "wholesale", tab: "orders", icon: "package" },
      { label: "Wholesale Pricing", desc: "Bulk wholesale pricing & discounts", page: "wholesale", tab: "pricing", icon: "badge-percent" },
      { label: "Wholesale Reports", desc: "FDA & distribution reports", page: "wholesale", tab: "reports", icon: "file-text" },
      { label: "Procurement Preferences", desc: "Approval thresholds and governance rules", page: "settings", tab: "procurement", icon: "sliders-horizontal" },
      { label: "My Profile", desc: "Personal details, employee ID & department", page: "settings", tab: "profile", icon: "user" },
      { label: "Leave Management", desc: "Leave balances, requests & hospital holidays", page: "settings", tab: "leaves", icon: "calendar-days" },
      { label: "Notification Preferences", desc: "Manage alerts and reminders", page: "settings", tab: "notifications", icon: "bell" },
      { label: "Language Preferences", desc: "Language, date & time format", page: "settings", tab: "language", icon: "globe" },
      { label: "Change Password", desc: "Update your account password", page: "settings", tab: "password", icon: "lock" },
      { label: "Notifications", desc: "View all recent updates", page: "notifications", tab: "", icon: "bell" },
      { label: "Help & Support", desc: "Quick guide, FAQs & support requests", page: "help", tab: "guide", icon: "help-circle" }
    ];

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (window.Auth && !Auth.isAuthenticated()) return;
        e.preventDefault();
        input.focus();
        input.select();
      }
    });

    input.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const matches = items.filter(it =>
        it.label.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q)
      );
      if (matches.length === 0) {
        dropdown.innerHTML = `<div style="padding:14px; text-align:center; color:var(--text-muted); font-size:12px;">No matching pages found.</div>`;
      } else {
        dropdown.innerHTML = matches.map(m => `
          <div class="search-item" onclick="Navigation.navigateTo('${m.page}', { tab: '${m.tab}' }); document.getElementById('searchDropdown').classList.add('hidden'); document.getElementById('globalSearchInput').value='';">
            <i data-lucide="${m.icon}" style="width:15px; height:15px; color:#374151; flex-shrink:0;"></i>
            <div>
              <div style="font-weight:600; font-size:12.5px; color:#111827;">${m.label}</div>
              <div class="secondary-info">${m.desc}</div>
            </div>
          </div>
        `).join("");
      }
      dropdown.classList.remove("hidden");
      if (window.lucide) lucide.createIcons();
    });

    input.addEventListener("click", (e) => {
      e.stopPropagation();
      if (input.value.trim()) dropdown.classList.remove("hidden");
    });
  },

  bindModalEvents() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlay && !overlay.classList.contains("hidden")) {
        this.closeModal();
      }
    });
  },

  openModal(title, bodyHtml, footerHtml = "") {
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) footerEl.innerHTML = footerHtml;
    if (overlay) overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    document.getElementById("modalOverlay")?.classList.add("hidden");
  },

  showToast(title, desc, type = "info", duration = 3800) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const iconMap = {
      success: "check-circle",
      danger: "alert-circle",
      warning: "alert-triangle",
      info: "info"
    };
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || "info"}"></i>
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-desc">${DataStore.escapeHtml(desc)}</div>
      </div>
      <button type="button" class="toast-close" title="Dismiss"><i data-lucide="x"></i></button>
    `;
    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();
    toast.querySelector(".toast-close")?.addEventListener("click", () => toast.remove());
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.2s ease";
        setTimeout(() => toast.remove(), 200);
      }
    }, duration);
  }
};

window.App = App;
document.addEventListener("DOMContentLoaded", () => App.init());
