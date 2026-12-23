/**
 * APP.JS — APPLICATION SHELL, SYNC STATUS, OFFLINE BANNER, TOASTS & MODALS
 * Medora Community Health Worker (CHW) Portal
 */

const App = {
  _syncing: false,

  init() {
    this._bindHeaderControls();
    this._bindModalEvents();
    this._bindConnectivityEvents();
    this.updateSyncUI();

    if (window.Auth) Auth.init();
    if (window.Navigation) Navigation.init();
    if (window.lucide) lucide.createIcons();
  },

  _bindHeaderControls() {
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllBtn = document.getElementById("dropdownMarkAllRead");
    const profilePill = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    const syncBtn = document.getElementById("headerSyncBtn");
    const syncMenu = document.getElementById("headerSyncMenu");
    const syncNowBtn = document.getElementById("syncNowBtn");
    const toggleOfflineBtn = document.getElementById("toggleDemoOfflineBtn");

    const closeAllMenus = () => {
      notifDropdown?.classList.add("hidden");
      profileDropdown?.classList.add("hidden");
      syncMenu?.classList.add("hidden");
    };

    notifBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = notifDropdown.classList.contains("hidden");
      closeAllMenus();
      if (willOpen) {
        this.renderNotifications();
        notifDropdown.classList.remove("hidden");
      }
    });

    markAllBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      DataStore.markAllNotificationsRead();
      this.renderNotifications();
      this.showToast("Done", "All notifications marked as read.", "success");
    });

    if (profilePill && profileDropdown) {
      const toggle = (e) => {
        e.stopPropagation();
        const willOpen = profileDropdown.classList.contains("hidden");
        closeAllMenus();
        if (willOpen) profileDropdown.classList.remove("hidden");
      };
      profilePill.addEventListener("click", toggle);
      profilePill.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggle(e);
        }
      });
    }

    syncBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = syncMenu.classList.contains("hidden");
      closeAllMenus();
      if (willOpen) {
        this.updateSyncUI();
        syncMenu.classList.remove("hidden");
      }
    });

    syncMenu?.addEventListener("click", (e) => e.stopPropagation());

    syncNowBtn?.addEventListener("click", () => this.triggerSync());

    toggleOfflineBtn?.addEventListener("click", () => {
      const currentlySimOffline = DataStore.getSyncState().simulatedOffline;
      DataStore.setSimulatedOffline(!currentlySimOffline);
      this.updateSyncUI();
      this.showToast(
        !currentlySimOffline ? "Offline Mode (Simulated)" : "Back Online (Simulated)",
        !currentlySimOffline
          ? "Changes will be queued locally until you reconnect."
          : "You can now sync queued changes.",
        !currentlySimOffline ? "warning" : "success"
      );
      if (window.Navigation) Navigation.handleRoute();
    });

    document.addEventListener("click", closeAllMenus);
  },

  _bindConnectivityEvents() {
    window.addEventListener("online", () => {
      this.updateSyncUI();
      this.showToast("Connection Restored", "You are back online. Tap Sync Now to upload pending changes.", "success");
    });
    window.addEventListener("offline", () => {
      this.updateSyncUI();
      this.showToast("You Are Offline", "Showing saved records. New changes will be queued.", "warning");
    });
  },

  async triggerSync() {
    if (this._syncing) return;
    this._syncing = true;
    const syncNowBtn = document.getElementById("syncNowBtn");
    if (syncNowBtn) {
      syncNowBtn.disabled = true;
      syncNowBtn.innerHTML = `<i data-lucide="loader-2" class="spin" style="width:14px; height:14px;"></i><span>Syncing...</span>`;
    }
    this.updateSyncUI(true);

    const res = await DataStore.performSimulatedSync();
    this._syncing = false;
    this.updateSyncUI();

    if (syncNowBtn) {
      syncNowBtn.disabled = false;
      syncNowBtn.innerHTML = `<i data-lucide="refresh-cw" style="width:14px; height:14px;"></i><span>Sync Now</span>`;
    }

    this.showToast(res.ok ? "Sync Complete" : "Sync Failed", res.message, res.ok ? "success" : "warning");
    if (window.Navigation) Navigation.handleRoute();
    if (window.lucide) lucide.createIcons();
  },

  updateSyncUI(forceSyncing = false) {
    const state = DataStore.getSyncState();
    const offline = DataStore.isEffectivelyOffline();
    const pending = DataStore.getPendingCount();
    const outdated = DataStore.isDataOutdated();

    const btn = document.getElementById("headerSyncBtn");
    const dot = document.getElementById("headerSyncDot");
    const text = document.getElementById("headerSyncText");
    const pill = document.getElementById("headerSyncPendingPill");
    const navBadge = document.getElementById("navBadgePendingSync");

    let label = "Online";
    let popTitle = "Online & Up to Date";
    let dotColor = "#10B981";
    btn?.classList.remove("is-offline", "is-failed");

    if (forceSyncing || state.status === "Syncing") {
      label = "Syncing";
      popTitle = "Syncing Changes...";
      dotColor = "#3B82F6";
    } else if (offline) {
      label = "Offline";
      popTitle = "Offline Mode";
      dotColor = "#D97706";
      btn?.classList.add("is-offline");
    } else if (state.lastError) {
      label = "Sync Failed";
      popTitle = "Sync Failed";
      dotColor = "#DC2626";
      btn?.classList.add("is-failed");
    } else if ((state.conflicts || []).length > 0) {
      label = "Conflict";
      popTitle = "Conflict Detected";
      dotColor = "#DC2626";
      btn?.classList.add("is-failed");
    } else if (pending > 0) {
      label = "Pending";
      popTitle = `${pending} Pending Upload(s)`;
      dotColor = "#F59E0B";
    }

    if (dot) dot.style.background = dotColor;
    if (text) text.textContent = label;
    if (pill) {
      pill.textContent = String(pending);
      pill.classList.toggle("hidden", pending === 0);
    }
    if (navBadge) {
      navBadge.textContent = String(pending);
      navBadge.classList.toggle("hidden", pending === 0);
    }

    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    set("syncPopStateLabel", popTitle);
    set("syncPopLastTime", `Last synced: ${DataStore.formatDateTime(state.lastSyncedAt)}`);
    set("syncPopPending", String(pending));
    set("syncPopConnMode", offline ? "Offline" : "Online");

    const warn = document.getElementById("syncPopWarning");
    if (warn) {
      if (state.lastError) {
        warn.textContent = state.lastError;
        warn.classList.remove("hidden");
      } else if (outdated) {
        warn.textContent = "Saved data is more than 1 hour old. Sync when connected.";
        warn.classList.remove("hidden");
      } else {
        warn.classList.add("hidden");
      }
    }

    const toggleBtn = document.getElementById("toggleDemoOfflineBtn");
    if (toggleBtn) {
      toggleBtn.textContent = state.simulatedOffline ? "Switch Online" : "Switch Offline";
    }

    const banner = document.getElementById("offlineBanner");
    const bannerMeta = document.getElementById("offlineBannerMeta");
    const bannerText = document.getElementById("offlineBannerText");
    if (banner) {
      banner.classList.toggle("hidden", !offline);
      if (bannerText) {
        bannerText.textContent = pending > 0
          ? `Showing saved records. ${pending} change(s) queued for sync.`
          : "Showing saved records. New changes will be queued for sync.";
      }
      if (bannerMeta) {
        bannerMeta.textContent = `Last updated: ${DataStore.formatDateTime(state.lastSyncedAt)}`;
      }
    }
  },

  syncProfileUI() {
    const prof = DataStore.getProfile();
    const initials = (prof.name || "CW")
      .split(" ")
      .filter(Boolean)
      .map(n => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    set("headerAvatar", initials);
    set("headerUserName", prof.name);
    set("headerUserRole", `${prof.role} • ${prof.id}`);
    set("dropdownUserName", prof.name);
    set("dropdownUserId", `Staff ID: ${prof.id}`);
    set("dropdownUserArea", prof.area);
    set("activeFacilityNameText", prof.facility);
  },

  renderNotifications() {
    const list = document.getElementById("headerNotifList");
    const badge = document.getElementById("headerNotifBadge");
    if (!list) return;

    const notifs = DataStore.getNotifications();
    const activeAlerts = DataStore.getAlerts().filter(a => a.status !== "Resolved").slice(0, 3);
    const unreadCount = notifs.filter(n => n.unread).length + activeAlerts.filter(a => a.status === "New").length;

    if (badge) {
      badge.textContent = String(unreadCount);
      badge.classList.toggle("hidden", unreadCount === 0);
    }

    if (notifs.length === 0 && activeAlerts.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications yet.</div>`;
      return;
    }

    const alertsHtml = activeAlerts.map(a => `
      <a href="#tasks-alerts/alert/${DataStore.escapeHtml(a.id)}" class="notif-item unread" style="text-decoration:none; color:inherit;">
        <div class="notif-dot" style="background:${a.priority === 'Critical' ? '#DC2626' : '#D97706'}"></div>
        <div class="notif-content">
          <div class="notif-title">${DataStore.escapeHtml(a.title)}</div>
          <div class="notif-desc">${DataStore.escapeHtml(a.patientName)} &bull; ${DataStore.escapeHtml(a.status)}</div>
          <div class="notif-time">${DataStore.escapeHtml(a.createdAt)} &bull; ${DataStore.escapeHtml(a.priority || a.severity)}</div>
        </div>
      </a>
    `).join("");

    const notifsHtml = notifs.map(n => `
      <div class="notif-item ${n.unread ? 'unread' : ''}">
        <div class="notif-dot" style="background:${n.unread ? 'var(--accent)' : '#D1D5DB'}"></div>
        <div class="notif-content">
          <div class="notif-title">${DataStore.escapeHtml(n.title)}</div>
          <div class="notif-desc">${DataStore.escapeHtml(n.desc)}</div>
          <div class="notif-time">${DataStore.escapeHtml(n.time)} &bull; ${DataStore.escapeHtml(n.type)}</div>
        </div>
      </div>
    `).join("");

    list.innerHTML = alertsHtml + notifsHtml + `
      <div style="padding:8px 12px; border-top:1px solid var(--border-color); text-align:center;">
        <a href="#tasks-alerts/alerts" class="text-link" style="font-weight:600;">View All Alerts</a>
      </div>
    `;
  },

  _bindModalEvents() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeModal();
    });
  },

  openModal(title, bodyHtml, footerHtml = "") {
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    if (!overlay || !titleEl || !bodyEl || !footerEl) return;

    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    footerEl.innerHTML = footerHtml;
    overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    document.getElementById("modalOverlay")?.classList.add("hidden");
  },

  showToast(title, desc, type = "info", duration = 3500) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const icons = {
      success: "check-circle",
      danger: "alert-circle",
      warning: "alert-triangle",
      info: "info"
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${icons[type] || 'info'}"></i>
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-desc">${DataStore.escapeHtml(desc)}</div>
      </div>
      <button type="button" class="toast-close" title="Dismiss" aria-label="Dismiss"><i data-lucide="x"></i></button>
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

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
