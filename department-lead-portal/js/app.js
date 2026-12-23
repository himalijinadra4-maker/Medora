/**
 * APP.JS — APPLICATION INITIALIZATION, HEADER CONTROLS, SEARCH, MODALS & TOASTS
 * Department Lead Portal — Medora Hospital Management System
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
    const bannerText = document.getElementById("activeFacilityNameText");
    if (bannerText && window.DataStore) {
      bannerText.textContent = DataStore.getActiveHospital();
    }

    // Notification dropdown
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllReadBtn = document.getElementById("dropdownMarkAllRead");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
        const profileDropdown = document.getElementById("profileDropdown");
        if (profileDropdown) profileDropdown.classList.add("hidden");
        const onlineMenu = document.getElementById("headerOnlineMenu");
        if (onlineMenu) onlineMenu.classList.add("hidden");
      });
    }

    if (markAllReadBtn) {
      markAllReadBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        DataStore.markAllNotificationsRead();
        this.renderHeaderNotifList();
      });
    }

    // Profile dropdown
    const profilePillBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profilePillBtn && profileDropdown) {
      profilePillBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
        if (notifDropdown) notifDropdown.classList.add("hidden");
        const onlineMenu = document.getElementById("headerOnlineMenu");
        if (onlineMenu) onlineMenu.classList.add("hidden");
      });
    }

    // Online / Offline status
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    const savedStatus = localStorage.getItem("medora_dl_online_status") || "Online";
    this.setOnlineStatus(savedStatus, true);
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onlineMenu.classList.toggle("hidden");
        if (notifDropdown) notifDropdown.classList.add("hidden");
        if (profileDropdown) profileDropdown.classList.add("hidden");
      });
    }

    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      if (onlineMenu) onlineMenu.classList.add("hidden");
      const searchDropdown = document.getElementById("searchDropdown");
      if (searchDropdown) searchDropdown.classList.add("hidden");
    });
  },

  setOnlineStatus(status, silent = false) {
    const isOnline = status !== "Offline";
    const label = isOnline ? "Online" : "Offline";
    localStorage.setItem("medora_dl_online_status", label);
    const dot = document.getElementById("headerOnlineDot");
    const text = document.getElementById("headerOnlineText");
    const menu = document.getElementById("headerOnlineMenu");
    if (dot) dot.style.background = isOnline ? "#10B981" : "#9CA3AF";
    if (text) text.textContent = label;
    if (menu) menu.classList.add("hidden");
    if (!silent) {
      this.showToast("Status Updated", `You are now ${label}.`, isOnline ? "success" : "info");
    }
  },

  updateHeaderProfile() {
    if (!window.DataStore) return;
    const prof = DataStore.getProfile();
    if (!prof) return;

    const nameEl = document.getElementById("headerProfileName");
    const roleEl = document.getElementById("headerProfileRole");
    const avatarEl = document.getElementById("headerAvatar");
    const dName = document.getElementById("dropdownProfileName");
    const dId = document.getElementById("dropdownProfileId");
    const dDept = document.getElementById("dropdownProfileDept");

    if (nameEl) nameEl.textContent = prof.name;
    if (roleEl) roleEl.innerHTML = `Dept Lead &bull; ${prof.id}`;
    if (dName) dName.textContent = prof.name;
    if (dId) dId.textContent = `Employee ID: ${prof.id}`;
    if (dDept) dDept.textContent = prof.department;

    if (avatarEl) {
      if (prof.photo) {
        avatarEl.innerHTML = `<img src="${prof.photo}" alt="${prof.name}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
      } else {
        const initials = (prof.name || "DP").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "DL";
        avatarEl.textContent = initials;
      }
    }
  },

  renderHeaderNotifList() {
    const listEl = document.getElementById("headerNotifList");
    const badgeEl = document.getElementById("headerNotifBadge");
    if (!listEl || !window.DataStore) return;

    const notifs = DataStore.getNotifications();
    const unreadCount = notifs.filter(n => !n.read).length;

    if (badgeEl) {
      badgeEl.textContent = unreadCount;
      badgeEl.classList.toggle("hidden", unreadCount === 0);
    }

    if (notifs.length === 0) {
      listEl.innerHTML = `<div style="padding:18px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications</div>`;
      return;
    }

    listEl.innerHTML = notifs.map(n => `
      <div class="notif-item ${n.read ? "" : "unread"}" style="padding:10px 14px; border-bottom:1px solid var(--border-subtle);">
        <div style="font-weight:600; font-size:12px; color:var(--text-primary);">${n.title}</div>
        <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${n.message}</div>
        <div style="font-size:10.5px; color:var(--text-muted); margin-top:4px;">${n.time}</div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    const quickItems = [
      { label: "Dashboard", sub: "Department overview, KPIs, queue & alerts", route: "dashboard" },
      { label: "Staff Management", sub: "Department employees & assignments", route: "staff-management/staff-members" },
      { label: "Duty Roster", sub: "Weekly & daily department roster", route: "staff-management/duty-roster" },
      { label: "Shift Allocation", sub: "Individual & bulk shift scheduling", route: "staff-management/shift-allocation" },
      { label: "Leave Status", sub: "HR leave status & replacement coverage", route: "staff-management/leave-status" },
      { label: "Tasks", sub: "Assign, reassign & escalate department tasks", route: "tasks/all" },
      { label: "Resources & Schedule — Rooms", sub: "Department room availability & allocation", route: "resources-schedule/rooms" },
      { label: "Resources & Schedule — Equipment", sub: "Equipment availability & returns", route: "resources-schedule/equipment" },
      { label: "Resources & Schedule — Allocations", sub: "Resource bookings & history", route: "resources-schedule/allocations" },
      { label: "Schedule Coordination", sub: "Staff schedule, clinics & resource calendar", route: "resources-schedule/schedule" },
      { label: "Incidents", sub: "Report & escalate department incidents", route: "incidents/all" },
      { label: "My Profile & Leave", sub: "Personal profile, leave balance & leave requests", route: "settings/profile" },
      { label: "My Shifts", sub: "Personal HR-approved shifts & monthly calendar", route: "settings/my-shifts" },
      { label: "Notification Preferences", sub: "Manage alert preferences", route: "settings/notifications" },
      { label: "Language Preferences", sub: "Language, time & date format", route: "settings/language" },
      { label: "Change Password", sub: "Update your login password", route: "settings/password" },
      { label: "Help & Support — User Guide", sub: "Step-by-step portal instructions", route: "help/guide" },
      { label: "Help & Support — FAQs", sub: "Common questions & answers", route: "help/faqs" },
      { label: "Help & Support — My Tickets", sub: "Raise & track support tickets", route: "help/tickets" }
    ];

    const renderResults = (query) => {
      const q = String(query || "").trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const matches = quickItems.filter(
        item => item.label.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)
      );

      if (matches.length === 0) {
        dropdown.innerHTML = `<div style="padding:12px 14px; font-size:12px; color:var(--text-muted);">No matching pages found.</div>`;
      } else {
        dropdown.innerHTML = matches.map(m => `
          <button type="button" class="search-result-item" data-route="${m.route}" style="width:100%; text-align:left; background:transparent; border:none; padding:9px 14px; cursor:pointer; display:block; border-bottom:1px solid var(--border-subtle);">
            <div style="font-size:12.5px; font-weight:600; color:var(--text-primary);">${m.label}</div>
            <div style="font-size:11px; color:var(--text-secondary);">${m.sub}</div>
          </button>
        `).join("");

        dropdown.querySelectorAll(".search-result-item").forEach(btn => {
          btn.addEventListener("click", () => {
            const route = btn.getAttribute("data-route");
            dropdown.classList.add("hidden");
            input.value = "";
            if (window.Navigation) Navigation.navigateTo(route);
          });
        });
      }
      dropdown.classList.remove("hidden");
    };

    input.addEventListener("input", (e) => renderResults(e.target.value));
    input.addEventListener("click", (e) => e.stopPropagation());

    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        if (window.Auth && Auth.isAuthenticated()) {
          e.preventDefault();
          input.focus();
        }
      }
    });
  },

  bindModalEvents() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalCloseBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeModal());
    }
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
  },

  openModal(title, bodyHtml, footerHtml = "") {
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");

    if (titleEl) titleEl.textContent = title || "";
    if (bodyEl) bodyEl.innerHTML = bodyHtml || "";
    if (footerEl) footerEl.innerHTML = footerHtml || "";
    if (overlay) overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
  },

  showToast(title, message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 3500);
  }
};

window.App = App;

document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
