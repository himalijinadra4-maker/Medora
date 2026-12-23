/**
 * APP.JS — GLOBAL APPLICATION SHELL, FACILITY SWITCHER, CTRL+K SEARCH,
 * NOTIFICATION BELL, MODALS, TOASTS & WEB AUDIO CRITICAL ALARM ENGINE
 * Medora Laboratory Portal
 */

const App = {
  init() {
    this.bindHeaderControls();
    this.bindGlobalSearch();
    this.bindModalEvents();
    this.initSearchableSelects();

    if (window.Auth) {
      Auth.init();
    }
    if (window.lucide) {
      lucide.createIcons();
    }
  },

  bindHeaderControls() {
    const label = document.getElementById("headerFacilityLabel");
    if (label && window.DataStore) {
      label.textContent = DataStore.getActiveFacility();
    }

    // Notification Bell Dropdown
    const notifBtn = document.getElementById("headerNotifBtn");
    const notifDropdown = document.getElementById("headerNotifDropdown");
    const markAllReadBtn = document.getElementById("dropdownMarkAllRead");

    if (notifBtn && notifDropdown) {
      notifBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.renderHeaderNotifList();
        notifDropdown.classList.toggle("hidden");
      });
    }

    if (markAllReadBtn) {
      markAllReadBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const notifs = DataStore.getNotifications();
        notifs.forEach(n => { n.unread = false; });
        DataStore.save();
        this.renderHeaderNotifList();
        Navigation.updateSidebarBadges();
        this.showToast("Notifications Updated", "All facility notifications marked as read.", "success");
      });
    }

    // Profile Dropdown
    const profilePillBtn = document.getElementById("profilePillBtn");
    const profileDropdown = document.getElementById("profileDropdown");
    if (profilePillBtn && profileDropdown) {
      profilePillBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle("hidden");
      });
    }

    // Change Password & Sign Out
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

    // Staff Availability (Online / Offline) Dropdown
    const statusBtn = document.getElementById("headerStatusBtn");
    const statusDropdown = document.getElementById("headerStatusDropdown");
    if (statusBtn && statusDropdown) {
      statusBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (notifDropdown) notifDropdown.classList.add("hidden");
        if (profileDropdown) profileDropdown.classList.add("hidden");
        statusDropdown.classList.toggle("hidden");
      });
    }
    const savedStatus = localStorage.getItem("medora_lab_availability_status") || "online";
    this.setAvailabilityStatus(savedStatus, true);

    // Close popups on outside click
    document.addEventListener("click", () => {
      if (statusDropdown) statusDropdown.classList.add("hidden");
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      const searchDropdown = document.getElementById("searchDropdown");
      if (searchDropdown) searchDropdown.classList.add("hidden");
    });
  },

  setAvailabilityStatus(status, silent = false) {
    const normalized = status === "offline" ? "offline" : "online";
    const dot = document.getElementById("headerStatusDot");
    const text = document.getElementById("headerStatusText");
    const dropdown = document.getElementById("headerStatusDropdown");
    if (dot) {
      dot.classList.remove("online", "offline");
      dot.classList.add(normalized);
    }
    if (text) {
      text.textContent = normalized === "online" ? "Online" : "Offline";
    }
    document.querySelectorAll(".header-status-option").forEach(btn => {
      btn.classList.toggle("active", btn.getAttribute("data-status") === normalized);
    });
    if (dropdown) dropdown.classList.add("hidden");
    try {
      localStorage.setItem("medora_lab_availability_status", normalized);
    } catch (_) {}
    if (!silent) {
      this.showToast("Availability Updated", `Status set to ${normalized === "online" ? "Online" : "Offline"}.`, "info");
    }
  },

  switchFacilityContext(newFac) {
    if (!newFac) return;
    DataStore.setActiveFacility(newFac);
    DataStore.logAudit("User Activity", "Facility Context Switched", `Active LIS facility switched to ${newFac}`);
    const bannerText = document.getElementById("activeFacilityNameText");
    if (bannerText) bannerText.textContent = newFac;
    this.showToast("Facility Switched", `Workspace re-scoped to ${newFac}.`, "info");
    Navigation.refresh();
  },

  updateHeaderProfile() {
    if (!window.Auth) return;
    const user = Auth.getCurrentUser();
    if (!user) return;
    const initials = (user.name || "Lab").replace(/^Dr\.\s*/i, "").split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();

    const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setText("headerUserName", user.name);
    setText("headerUserRole", `${user.roleShort} • ${user.id}`);
    setText("dropdownUserName", `${user.name}${user.credentials ? ', ' + user.credentials : ''}`);
    setText("dropdownUserId", `Staff ID: ${user.id} • ${user.licenseNo}`);
    setText("dropdownUserDept", user.department);
    setText("headerLabDept", user.department.split("&")[0].trim());
    setText("headerLabHours", `(${user.workingHours.split("(")[0].trim()})`);
    setText("activeRoleBadge", user.roleBadge || user.role.toUpperCase());

    const avatarEl = document.getElementById("headerUserAvatar");
    if (avatarEl) {
      if (user.photo) {
        avatarEl.innerHTML = `<img src="${user.photo}" alt="${DataStore.escapeHtml(user.name)}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
      } else {
        avatarEl.textContent = initials;
      }
    }
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list) return;
    const notifs = DataStore.getNotifications().slice(0, 5);
    if (notifs.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications for this facility.</div>`;
      return;
    }
    list.innerHTML = notifs.map(n => {
      const patient = DataStore.getPatientById(n.patientId);
      const masked = n.consentCategory && !DataStore.canViewConsent(patient, n.consentCategory);
      const desc = masked ? "[Details masked per active patient consent preferences]" : n.desc;
      return `
        <div class="notif-item ${n.unread ? 'unread' : ''}" style="cursor:pointer;" onclick="Navigation.navigateTo('${n.route || 'communications/notifications'}'); document.getElementById('headerNotifDropdown').classList.add('hidden');">
          <div class="notif-dot" style="background:${n.priority === 'Critical' ? '#DC2626' : '#303030'}"></div>
          <div class="notif-content">
            <div class="notif-title">${DataStore.escapeHtml(n.title)}</div>
            <div class="notif-desc">${DataStore.escapeHtml(desc)}</div>
            <div class="notif-time">${DataStore.escapeHtml(n.time)} &bull; ${DataStore.escapeHtml(n.category)}</div>
          </div>
        </div>
      `;
    }).join("");
  },

  // Acoustic alarm disabled per user configuration
  syncAlarmIcon() {},
  playCriticalAlarm() {},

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
      }
    });

    input.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) {
        dropdown.classList.add("hidden");
        return;
      }

      const orders = DataStore.getOrders().filter(o =>
        o.id.toLowerCase().includes(q) || o.patientName.toLowerCase().includes(q) || o.testName.toLowerCase().includes(q)
      );
      const samples = DataStore.getSamples().filter(s =>
        s.id.toLowerCase().includes(q) || s.barcode.toLowerCase().includes(q) || s.patientName.toLowerCase().includes(q)
      );
      const patients = DataStore.getPatients().filter(p =>
        p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q)
      );

      if (!orders.length && !samples.length && !patients.length) {
        dropdown.innerHTML = `<div style="padding:14px; text-align:center; color:var(--text-muted); font-size:12px;">No matching lab orders, barcodes, or patients found.</div>`;
        dropdown.classList.remove("hidden");
        return;
      }

      let html = "";
      if (orders.length) {
        html += `<div style="padding:6px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Lab Orders (${orders.length})</div>`;
        html += orders.slice(0, 3).map(o => `
          <div class="search-item" onclick="Navigation.navigateTo('orders-queue', { tab: 'orders' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <i data-lucide="clipboard-list" style="width:14px; height:14px;"></i>
            <div>
              <div style="font-weight:600; font-size:12px;">${DataStore.escapeHtml(o.id)} &bull; ${DataStore.escapeHtml(o.patientName)}</div>
              <div class="secondary-info">${DataStore.escapeHtml(o.testName)} (${DataStore.escapeHtml(o.priority)})</div>
            </div>
          </div>
        `).join("");
      }
      if (samples.length) {
        html += `<div style="padding:8px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Barcoded Samples (${samples.length})</div>`;
        html += samples.slice(0, 3).map(s => `
          <div class="search-item" onclick="Navigation.navigateTo('samples', { tab: 'management' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <i data-lucide="test-tube-2" style="width:14px; height:14px;"></i>
            <div>
              <div style="font-weight:600; font-size:12px;" class="mono-code">${DataStore.escapeHtml(s.barcode)}</div>
              <div class="secondary-info">${DataStore.escapeHtml(s.patientName)} &bull; ${DataStore.escapeHtml(s.status)}</div>
            </div>
          </div>
        `).join("");
      }
      if (patients.length) {
        html += `<div style="padding:8px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Patients (${patients.length})</div>`;
        html += patients.slice(0, 3).map(p => `
          <div class="search-item" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${p.id}' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <i data-lucide="user" style="width:14px; height:14px;"></i>
            <div>
              <div style="font-weight:600; font-size:12px;">${DataStore.escapeHtml(p.name)} (${DataStore.escapeHtml(p.mrn)})</div>
              <div class="secondary-info">${DataStore.escapeHtml(p.visitType)} &bull; ${DataStore.escapeHtml(p.orderingDoctor)}</div>
            </div>
          </div>
        `).join("");
      }

      dropdown.innerHTML = html;
      dropdown.classList.remove("hidden");
      if (window.lucide) lucide.createIcons();
    });

    input.addEventListener("click", (e) => {
      e.stopPropagation();
      if (input.value.trim()) dropdown.classList.remove("hidden");
    });
  },

  _modalStack: [],
  _activeModalOpts: null,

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
      const existingBack = headerEl.querySelector("#modalStepBackBtn");
      if (existingBack) existingBack.remove();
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
    this.enhanceSelects(overlay || document);
    if (window.lucide) lucide.createIcons();
  },

  goBackModal() {
    if (!this._modalStack.length) {
      this.closeModal();
      return;
    }
    const prev = this._modalStack.pop();
    if (typeof prev.onBack === "function") {
      prev.onBack();
    } else {
      this.openModal(prev.title, prev.bodyHtml, prev.footerHtml, { _isRestoring: true });
    }
  },

  closeModal() {
    this.closeAllSelectMenus();
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
    this._modalStack = [];
    this._activeModalOpts = null;
    const stepBack = document.getElementById("modalStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  /* =========================================================================
     GLOBAL SEARCHABLE DROPDOWN ENGINE (UPGRADES EVERY <select>)
     ========================================================================= */
  _activeSelectMenu: null,
  _selectObserver: null,

  initSearchableSelects() {
    this.enhanceSelects(document);

    if (!this._selectObserver && window.MutationObserver) {
      let timer = null;
      this._selectObserver = new MutationObserver(() => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          this.enhanceSelects(document);
        }, 15);
      });
      this._selectObserver.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener("click", (e) => {
      if (this._activeSelectMenu && !e.target.closest(".lab-ss-menu") && !e.target.closest(".lab-ss-wrap")) {
        this.closeAllSelectMenus();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this._activeSelectMenu) {
        this.closeAllSelectMenus();
      }
    });

    window.addEventListener("resize", () => this.closeAllSelectMenus());
    document.addEventListener("scroll", (e) => {
      if (this._activeSelectMenu && !e.target.closest?.(".lab-ss-menu")) {
        this.closeAllSelectMenus();
      }
    }, true);
  },

  closeAllSelectMenus() {
    if (this._activeSelectMenu) {
      this._activeSelectMenu.classList.add("hidden");
      if (this._activeSelectMenu.parentNode === document.body) {
        this._activeSelectMenu.remove();
      }
      this._activeSelectMenu = null;
    }
  },

  enhanceSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    const selects = root.querySelectorAll("select:not([data-ss-upgraded]):not([multiple])");
    selects.forEach((select) => {
      // Skip if inside our own menu or already has wrapper
      if (select.closest(".lab-ss-menu") || select.dataset.ssUpgraded === "1") return;
      select.dataset.ssUpgraded = "1";
      select.classList.add("lab-ss-native-hidden");

      const wrap = document.createElement("div");
      wrap.className = "lab-ss-wrap";
      if (select.style.width) wrap.style.width = select.style.width;
      if (select.style.minWidth) wrap.style.minWidth = select.style.minWidth;

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "lab-ss-trigger";
      if (select.disabled) trigger.disabled = true;

      const labelSpan = document.createElement("span");
      labelSpan.className = "lab-ss-trigger-label";

      const chev = document.createElement("span");
      chev.className = "lab-ss-chevron";
      chev.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;

      trigger.appendChild(labelSpan);
      trigger.appendChild(chev);
      wrap.appendChild(trigger);
      select.parentNode.insertBefore(wrap, select.nextSibling);

      const syncLabel = () => {
        const opt = select.options[select.selectedIndex];
        labelSpan.textContent = opt ? opt.textContent.trim() : "Select...";
        trigger.disabled = !!select.disabled;
      };
      syncLabel();

      select.addEventListener("change", syncLabel);

      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (select.disabled) return;

        // Toggle if already open for this trigger
        if (this._activeSelectMenu && this._activeSelectMenu._ownerSelect === select) {
          this.closeAllSelectMenus();
          return;
        }
        this.closeAllSelectMenus();

        const menu = document.createElement("div");
        menu.className = "lab-ss-menu";
        menu._ownerSelect = select;

        const searchBox = document.createElement("div");
        searchBox.className = "lab-ss-search-box";
        searchBox.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`;

        const searchInput = document.createElement("input");
        searchInput.type = "text";
        searchInput.className = "lab-ss-search-input";
        searchInput.placeholder = "Search options...";
        searchBox.appendChild(searchInput);

        const listEl = document.createElement("div");
        listEl.className = "lab-ss-options";

        const renderOptions = (query = "") => {
          const q = query.trim().toLowerCase();
          listEl.innerHTML = "";
          const opts = Array.from(select.options);
          const filtered = opts.filter(o => !q || o.textContent.toLowerCase().includes(q));
          if (!filtered.length) {
            listEl.innerHTML = `<div class="lab-ss-empty">No matching options</div>`;
            return;
          }
          filtered.forEach((opt) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "lab-ss-option" + (opt.value === select.value ? " selected" : "");
            btn.textContent = opt.textContent.trim();
            if (opt.disabled) {
              btn.disabled = true;
              btn.style.opacity = "0.5";
            }
            btn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              if (opt.disabled) return;
              select.value = opt.value;
              syncLabel();
              this.closeAllSelectMenus();
              select.dispatchEvent(new Event("change", { bubbles: true }));
            });
            listEl.appendChild(btn);
          });
        };

        renderOptions("");
        searchInput.addEventListener("input", () => renderOptions(searchInput.value));
        searchInput.addEventListener("keydown", (ev) => {
          if (ev.key === "Escape") {
            this.closeAllSelectMenus();
            trigger.focus();
          } else if (ev.key === "Enter") {
            ev.preventDefault();
            const firstOpt = listEl.querySelector(".lab-ss-option:not(:disabled)");
            if (firstOpt) firstOpt.click();
          }
        });

        menu.appendChild(searchBox);
        menu.appendChild(listEl);
        document.body.appendChild(menu);
        this._activeSelectMenu = menu;

        // Position menu relative to trigger with viewport bounds check
        const rect = trigger.getBoundingClientRect();
        const menuWidth = Math.max(rect.width, 230);
        menu.style.width = `${Math.min(menuWidth, window.innerWidth - 20)}px`;
        let left = rect.left;
        if (left + menuWidth > window.innerWidth - 10) {
          left = Math.max(10, window.innerWidth - menuWidth - 10);
        }
        menu.style.left = `${left}px`;

        const spaceBelow = window.innerHeight - rect.bottom - 10;
        const menuHeight = Math.min(290, menu.scrollHeight || 260);
        if (spaceBelow < 180 && rect.top > spaceBelow) {
          menu.style.top = `${Math.max(10, rect.top - menuHeight - 4)}px`;
        } else {
          menu.style.top = `${rect.bottom + 4}px`;
        }

        setTimeout(() => searchInput.focus(), 0);
      });
    });
  },

  showToast(title, desc, type = "info", duration = 4000) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const iconMap = { success: "check-circle", danger: "alert-circle", warning: "alert-triangle", info: "info" };
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || 'info'}"></i>
      <div class="toast-content">
        <div class="toast-title">${DataStore.escapeHtml(title)}</div>
        <div class="toast-desc">${DataStore.escapeHtml(desc)}</div>
      </div>
      <button class="toast-close" title="Dismiss"><i data-lucide="x"></i></button>
    `;
    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();
    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) closeBtn.addEventListener("click", () => toast.remove());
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
