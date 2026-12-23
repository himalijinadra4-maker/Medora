/**
 * APP.JS — Global Application Shell, Facility Selector, Global Search,
 * Notifications, Profile Dropdown, Modals, Compact Drawer & Toasts
 * Medora Medical Director Portal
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
        // Critical mandatory safety alerts are NOT silently dismissed
        (DataStore.get().notifications || []).forEach(n => {
          if (!n.mandatory && n.priority !== "Critical") n.unread = false;
        });
        DataStore.save();
        this.renderHeaderNotifList();
        Navigation.updateSidebarBadges();
        this.showToast("Non-Critical Read", "Non-critical notifications marked read. Critical patient safety alerts remain active until resolved.", "info");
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

    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      const sd = document.getElementById("searchDropdown");
      if (sd) sd.classList.add("hidden");
    });
  },

  updateHeaderProfile() {
    if (!window.Auth) return;
    const user = Auth.getCurrentUser();
    if (!user) return;
    const initials = user.avatarInitials || user.name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
    const avatarEl = document.getElementById("headerUserAvatar");
    if (avatarEl) {
      if (user.avatarPhotoDataUrl) {
        avatarEl.innerHTML = `<img src="${user.avatarPhotoDataUrl}" alt="${DataStore.escapeHtml(user.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
      } else {
        avatarEl.textContent = initials;
      }
    }
    const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setText("headerUserName", user.name);
    setText("headerUserRole", `${user.roleShort} • ${user.id}`);
    setText("dropdownUserName", user.name);
    setText("dropdownUserId", `Staff ID: ${user.id}`);
    setText("dropdownUserDept", user.department);
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list) return;
    const notifs = (DataStore.get().notifications || []).slice(0, 7);
    if (notifs.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:#6B7280; font-size:12px;">No governance alerts.</div>`;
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

      db.clinicalApprovals.filter(r =>
        r.id.toLowerCase().includes(q) || r.reference.toLowerCase().includes(q) || r.department.toLowerCase().includes(q)
      ).slice(0, 3).forEach(r => {
        results.push({ title: `${r.id} — ${r.reference}`, sub: `${r.type} • ${r.department} • ${r.status}`, route: `approvals?requestId=${r.id}` });
      });

      db.clinicalPolicies.filter(p =>
        p.id.toLowerCase().includes(q) || p.title.toLowerCase().includes(q) || p.department.toLowerCase().includes(q)
      ).slice(0, 3).forEach(p => {
        results.push({ title: `${p.id} — ${p.title}`, sub: `${p.category} v${p.currentVersion} • ${p.status}`, route: `policies?policyId=${p.id}` });
      });

      db.clinicalIncidents.filter(i =>
        i.id.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || i.department.toLowerCase().includes(q)
      ).slice(0, 3).forEach(i => {
        results.push({ title: `${i.id} — ${i.category}`, sub: `${i.department} • ${i.severity} • ${i.investigationStatus}`, route: `incidents?incidentId=${i.id}` });
      });

      db.departments.filter(d =>
        d.name.toLowerCase().includes(q) || d.head.toLowerCase().includes(q)
      ).slice(0, 2).forEach(d => {
        results.push({ title: `Department: ${d.name}`, sub: `${d.head} • ${d.status}`, route: `departments?dept=${encodeURIComponent(d.name)}` });
      });

      (db.consentRecords || []).filter(c =>
        c.id.toLowerCase().includes(q) || c.patientName.toLowerCase().includes(q) || c.consentType.toLowerCase().includes(q) || c.relatedService.toLowerCase().includes(q)
      ).slice(0, 2).forEach(c => {
        results.push({ title: `${c.id} — ${c.consentType}`, sub: `${c.patientName} • ${c.consentStatus}`, route: `consent?consentId=${c.id}` });
      });

      if (results.length === 0) {
        dropdown.innerHTML = `<div style="padding:12px; font-size:12px; color:#6B7280;">No matching clinical governance records found.</div>`;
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
    const overlay = document.getElementById("modalOverlay");
    const titleEl = document.getElementById("modalTitle");
    const bodyEl = document.getElementById("modalBody");
    const footerEl = document.getElementById("modalFooter");
    const isOpen = overlay && !overlay.classList.contains("hidden");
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

    const headerEl = overlay ? overlay.querySelector(".modal-header") : null;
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

    if (overlay) overlay.classList.remove("hidden");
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
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
    this._modalStack = [];
    this._activeModalOpts = null;
    const stepBack = document.getElementById("modalStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  openDrawer(title, bodyHtml, footerHtml = "", eyebrow = "Details", opts = {}) {
    const overlay = document.getElementById("mdirDrawerOverlay");
    const titleEl = document.getElementById("mdirDrawerTitle");
    const eyebrowEl = document.getElementById("mdirDrawerEyebrow");
    const bodyEl = document.getElementById("mdirDrawerBody");
    const footerEl = document.getElementById("mdirDrawerFooter");
    const isOpen = overlay && !overlay.classList.contains("hidden");
    if (opts && opts.pushStep && isOpen && !opts._isRestoring) {
      this._drawerStack.push({
        eyebrow: eyebrowEl ? eyebrowEl.textContent : "",
        title: titleEl ? titleEl.textContent : "",
        bodyHtml: bodyEl ? bodyEl.innerHTML : "",
        footerHtml: footerEl ? footerEl.innerHTML : "",
        onBack: (this._activeDrawerOpts && this._activeDrawerOpts.onRestore) || opts.onBack || null
      });
    } else if (!opts || !opts._isRestoring) {
      this._drawerStack = [];
    }
    this._activeDrawerOpts = opts || null;

    if (eyebrowEl) eyebrowEl.textContent = eyebrow;
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = bodyHtml;
    if (footerEl) footerEl.innerHTML = footerHtml;

    const headerEl = overlay ? overlay.querySelector(".hr-drawer-header") : null;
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

    if (overlay) overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  goBackDrawer() {
    if (!this._drawerStack.length) {
      this.closeDrawer();
      return;
    }
    const prev = this._drawerStack.pop();
    if (typeof prev.onBack === "function") prev.onBack();
    else this.openDrawer(prev.title, prev.bodyHtml, prev.footerHtml, prev.eyebrow, { _isRestoring: true });
  },

  closeDrawer() {
    const overlay = document.getElementById("mdirDrawerOverlay");
    if (overlay) overlay.classList.add("hidden");
    this._drawerStack = [];
    this._activeDrawerOpts = null;
    const stepBack = document.getElementById("drawerStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  showToast(title, message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.innerHTML = `
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-message">${DataStore.escapeHtml(message)}</div>
      </div>
    `;
    container.appendChild(el);
    setTimeout(() => {
      el.classList.add("fade-out");
      setTimeout(() => el.remove(), 250);
    }, 3600);
  }
};

window.App = App;
document.addEventListener("DOMContentLoaded", () => App.init());
