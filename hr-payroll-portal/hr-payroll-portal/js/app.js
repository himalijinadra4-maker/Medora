/**
 * APP.JS — Global Application Shell, Facility Selector, Protected Global Search,
 * Notifications, Profile Dropdown, Modals, Compact Drawer & Toasts
 */

const App = {
  init() {
    this.bindHeaderControls();
    this.bindGlobalSearch();
    this.bindModalEvents();
    if (window.Auth) Auth.init();
    if (window.lucide) lucide.createIcons();
  },

  syncFacilitySelector() {
    const badge = document.getElementById("facilityBadgeName");
    if (badge && window.DataStore) {
      badge.textContent = DataStore.getActiveFacility();
    }
  },

  bindHeaderControls() {
    this.syncFacilitySelector();

    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAll = document.getElementById("dropdownMarkAllRead");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
      });
    }

    if (markAll) {
      markAll.addEventListener("click", (e) => {
        e.stopPropagation();
        (DataStore.get().notifications || []).forEach(n => { n.unread = false; });
        DataStore.save();
        this.renderHeaderNotifList();
        Navigation.updateSidebarBadges();
        this.showToast("Notifications Read", "All alerts marked as read.", "success");
      });
    }

    const profileBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profileBtn && profileDropdown) {
      profileBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
      });
    }

    const changePwdBtn = document.getElementById("headerChangePwdBtn");
    if (changePwdBtn) {
      changePwdBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.openChangePasswordModal();
      });
    }

    const logoutBtn = document.getElementById("headerLogoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", () => {
        if (profileDropdown) profileDropdown.classList.add("hidden");
        Auth.logout();
      });
    }

    // Online / Offline Status Dropdown (Matched to Nurse Portal)
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    const savedStatus = localStorage.getItem("medora_hr_online_status") || "Online";
    this.setOnlineStatus(savedStatus, true);
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onlineMenu.classList.toggle("hidden");
      });
    }

    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      if (onlineMenu) onlineMenu.classList.add("hidden");
      const sd = document.getElementById("searchDropdown");
      if (sd) sd.classList.add("hidden");
    });
  },

  setOnlineStatus(status, silent = false) {
    const isOnline = status !== "Offline";
    const label = isOnline ? "Online" : "Offline";
    localStorage.setItem("medora_hr_online_status", label);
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
    if (!window.Auth) return;
    const user = Auth.getCurrentUser();
    if (!user) return;
    const initials = user.name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
    const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setText("headerUserAvatar", initials);
    setText("headerUserName", user.name);
    setText("headerUserRole", `${user.roleShort} • ${user.id}`);
    setText("dropdownUserName", user.name);
    setText("dropdownUserId", `Staff ID: ${user.id}`);
    setText("dropdownUserDept", user.department);
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list) return;
    const notifs = (DataStore.get().notifications || []).slice(0, 6);
    if (notifs.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:#6B7280; font-size:12px;">No notifications.</div>`;
      return;
    }
    list.innerHTML = notifs.map(n => `
      <div class="notif-item ${n.unread ? 'unread' : ''}" style="cursor:pointer;" onclick="Navigation.navigateTo('${n.route || 'dashboard'}'); document.getElementById('headerNotifDropdown').classList.add('hidden');">
        <div class="notif-dot" style="background:${n.priority === 'Critical' ? '#DC2626' : (n.priority === 'Warning' ? '#D97706' : '#303030')}"></div>
        <div class="notif-content">
          <div class="notif-title">${DataStore.escapeHtml(n.title)}</div>
          <div class="notif-desc">${DataStore.escapeHtml(n.desc)}</div>
          <div class="notif-time">${DataStore.escapeHtml(n.time)} &bull; ${DataStore.escapeHtml(n.category)}</div>
        </div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.focus();
        input.select();
      } else if (e.key === "Escape") {
        dropdown.classList.add("hidden");
        this.closeModal();
        this.closeDrawer();
      }
    });

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }
      const db = DataStore.get();
      const results = [];

      // Protect salary/compensation info in global search results!
      db.staffRecords.filter(s =>
        s.fullName.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.mpiId.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      ).slice(0, 4).forEach(s => {
        results.push({
          title: `${s.fullName} (${s.id})`,
          sub: `${s.department} • ${s.designation} (Compensation hidden in search)`,
          route: `staff?staffId=${s.id}`
        });
      });

      db.licences.filter(l =>
        l.licenceNumber.toLowerCase().includes(q) ||
        l.regulator.toLowerCase().includes(q)
      ).slice(0, 3).forEach(l => {
        results.push({
          title: `Licence ${l.licenceNumber}`,
          sub: `${l.regulator} • Deadline ${l.actualRegulatoryDeadline}`,
          route: `licences?staffId=${l.staffId}`
        });
      });

      db.payrollRuns.filter(r =>
        r.id.toLowerCase().includes(q) ||
        r.periodLabel.toLowerCase().includes(q)
      ).slice(0, 2).forEach(r => {
        results.push({
          title: `Payroll Run ${r.id}`,
          sub: `${r.periodLabel} • ${r.status}`,
          route: `payroll?tab=runs&runId=${r.id}`
        });
      });

      if (results.length === 0) {
        dropdown.innerHTML = `<div style="padding:12px; font-size:12px; color:#6B7280;">No matching HR records found.</div>`;
      } else {
        dropdown.innerHTML = results.map(r => `
          <div style="padding:9px 12px; cursor:pointer; border-bottom:1px solid #F3F4F6;" onclick="Navigation.navigateTo('${r.route}'); document.getElementById('searchDropdown').classList.add('hidden');">
            <div style="font-size:12.5px; font-weight:600; color:#111827;">${DataStore.escapeHtml(r.title)}</div>
            <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(r.sub)}</div>
          </div>
        `).join("");
      }
      dropdown.classList.remove("hidden");
    });

    input.addEventListener("click", (e) => e.stopPropagation());
  },

  _modalStack: [],
  _activeModalOpts: null,
  _drawerStack: [],
  _activeDrawerOpts: null,

  bindModalEvents() {
    const closeBtn = document.getElementById("modalCloseBtn");
    const overlay = document.getElementById("modalOverlay");
    if (closeBtn) closeBtn.addEventListener("click", () => this.closeModal());
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) this.closeModal();
      });
    }
  },

  openModal(title, bodyHtml, footerHtml = "", opts = {}) {
    const ov = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    const isOpen = ov && !ov.classList.contains("hidden");
    if (opts && opts.pushStep && isOpen && !opts._isRestoring) {
      this._modalStack.push({
        title: titleEl ? titleEl.textContent : "",
        bodyHtml: bodyEl ? bodyEl.innerHTML : "",
        footerHtml: footerEl ? footerEl.innerHTML : "",
        onBack: (this._activeModalOpts && this._activeModalOpts.onRestore) || opts.onBack || null
      });
    } else if (!opts || !opts._isRestoring) {
      this._modalStack = [];
    }
    this._activeModalOpts = opts || null;

    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) footerEl.innerHTML = footerHtml;

    const headerEl = ov ? ov.querySelector(".modal-header") : null;
    if (headerEl) {
      const oldBack = headerEl.querySelector("#modalStepBackBtn");
      if (oldBack) oldBack.remove();
      if (this._modalStack.length > 0) {
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.id = "modalStepBackBtn";
        backBtn.className = "medora-overlay-back-btn";
        backBtn.innerHTML = `<i data-lucide="arrow-left"></i><span>Back</span>`;
        backBtn.addEventListener("click", () => this.goBackModal());
        headerEl.insertBefore(backBtn, titleEl || headerEl.firstChild);
      }
    }

    if (ov) ov.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  goBackModal() {
    if (!this._modalStack.length) {
      this.closeModal();
      return;
    }
    const prev = this._modalStack.pop();
    if (typeof prev.onBack === "function") prev.onBack();
    else this.openModal(prev.title, prev.bodyHtml, prev.footerHtml, { _isRestoring: true });
  },

  closeModal() {
    const ov = document.getElementById("modalOverlay");
    if (ov) ov.classList.add("hidden");
    this._modalStack = [];
    this._activeModalOpts = null;
    const stepBack = document.getElementById("modalStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  openDrawer(eyebrow, title, bodyHtml, footerHtml = "", opts = {}) {
    const ov = document.getElementById("hrDrawerOverlay");
    const eyEl = document.getElementById("hrDrawerEyebrow");
    const titleEl = document.getElementById("hrDrawerTitle");
    const bodyEl = document.getElementById("hrDrawerBody");
    const footerEl = document.getElementById("hrDrawerFooter");
    const isOpen = ov && !ov.classList.contains("hidden");
    if (opts && opts.pushStep && isOpen && !opts._isRestoring) {
      this._drawerStack.push({
        eyebrow: eyEl ? eyEl.textContent : "",
        title: titleEl ? titleEl.textContent : "",
        bodyHtml: bodyEl ? bodyEl.innerHTML : "",
        footerHtml: footerEl ? footerEl.innerHTML : "",
        onBack: (this._activeDrawerOpts && this._activeDrawerOpts.onRestore) || opts.onBack || null,
        descriptor: this._activeDrawerOpts ? this._activeDrawerOpts.descriptor : null
      });
    } else if (!opts || !opts._isRestoring) {
      this._drawerStack = [];
    }
    this._activeDrawerOpts = opts || null;

    if (eyEl) eyEl.textContent = eyebrow;
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) footerEl.innerHTML = footerHtml;

    const headerEl = ov ? ov.querySelector(".hr-drawer-header") : null;
    if (headerEl) {
      const oldBack = headerEl.querySelector("#drawerStepBackBtn");
      if (oldBack) oldBack.remove();
      if (this._drawerStack.length > 0) {
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.id = "drawerStepBackBtn";
        backBtn.className = "medora-overlay-back-btn";
        backBtn.innerHTML = `<i data-lucide="arrow-left"></i><span>Back</span>`;
        backBtn.addEventListener("click", () => this.goBackDrawer());
        headerEl.insertBefore(backBtn, headerEl.firstChild);
      }
    }

    if (ov) ov.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  goBackDrawer() {
    if (!this._drawerStack.length) {
      this.closeDrawer();
      return;
    }
    const prev = this._drawerStack.pop();
    if (typeof prev.onBack === "function") prev.onBack();
    else this.openDrawer(prev.eyebrow, prev.title, prev.bodyHtml, prev.footerHtml, { _isRestoring: true, onRestore: null, descriptor: prev.descriptor || null });
  },

  closeDrawer() {
    const ov = document.getElementById("hrDrawerOverlay");
    if (ov) ov.classList.add("hidden");
    this._drawerStack = [];
    this._activeDrawerOpts = null;
    const stepBack = document.getElementById("drawerStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  showToast(title, message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-message">${DataStore.escapeHtml(message)}</div>
      </div>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3600);
  }
};

window.App = App;
document.addEventListener("DOMContentLoaded", () => App.init());
