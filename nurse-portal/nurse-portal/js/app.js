/**
 * APP.JS — APPLICATION INITIALIZATION, TOAST SYSTEM, GLOBAL SEARCH & MODALS
 * Nurse Portal — Hospital Management System
 */

const App = {
  init() {
    // 1. Initialize Authentication (starts at Login view if not signed in)
    if (window.Auth) {
      Auth.init();
    }

    // 2. Setup Top Header controls
    this.bindHeaderControls();
    this.updateHeaderProfile();

    // 3. Setup Global Search
    this.bindGlobalSearch();

    // 4. Setup Modal listeners
    this.bindModalEvents();

    // 5. Auto-enhance all <select> dropdowns with search
    this.initSelectEnhancer();

    // 6. Initial Lucide icons render
    if (window.lucide) {
      lucide.createIcons();
    }
  },

  bindHeaderControls() {
    // Active Hospital Display (Single Hospital)
    const bannerText = document.getElementById("activeFacilityNameText");
    if (bannerText && window.DataStore) {
      bannerText.textContent = DataStore.getActiveHospital();
    }

    // Header Notification Bell & Dropdown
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
        if (window.TasksModule) {
          TasksModule.markAllNotifsRead();
        }
        this.renderHeaderNotifList();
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

    // Online / Offline Status Dropdown
    const onlineBtn = document.getElementById("headerOnlineStatusBtn");
    const onlineMenu = document.getElementById("headerOnlineMenu");
    const savedStatus = localStorage.getItem("medora_nurse_online_status") || "Online";
    this.setOnlineStatus(savedStatus, true);
    if (onlineBtn && onlineMenu) {
      onlineBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onlineMenu.classList.toggle("hidden");
      });
    }

    // Close popups on click outside
    document.addEventListener("click", () => {
      if (notifDropdown) notifDropdown.classList.add("hidden");
      if (profileDropdown) profileDropdown.classList.add("hidden");
      if (onlineMenu) onlineMenu.classList.add("hidden");
      const searchDropdown = document.getElementById("searchDropdown");
      if (searchDropdown) searchDropdown.classList.add("hidden");
    });

    // Quick Help Button
    const helpBtn = document.getElementById("quickHelpBtn");
    if (helpBtn) {
      helpBtn.addEventListener("click", () => {
        this.showHelpModal();
      });
    }
  },

  setOnlineStatus(status, silent = false) {
    const isOnline = status !== "Offline";
    const label = isOnline ? "Online" : "Offline";
    localStorage.setItem("medora_nurse_online_status", label);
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

  switchFacilityContext(newHosp) {
    if (!newHosp || !window.DataStore) return;
    DataStore.setActiveHospital(newHosp);
    DataStore.logActivity("Facility Switched", `Nurse workspace context safely switched to ${newHosp}`, "facility");

    // 1. Update Persistent On-Screen Context Banner
    const bannerText = document.getElementById("activeFacilityNameText");
    if (bannerText) bannerText.textContent = newHosp;

    const hospitalSelect = document.getElementById("hospitalSelect");
    if (hospitalSelect) hospitalSelect.value = newHosp;

    // 2. Play Audible Alert Chime on Switch (Mandatory Safety Specification per NUR-P1-004)
    this.playFacilitySwitchChime();

    // 3. Show Liability Toast
    this.showToast("Facility Context Switched", `Active context is now ${newHosp}. Patient list, orders, and rosters safely re-scoped.`, "info");

    // 4. Update Navigation Badges & Re-render current page
    if (window.Navigation) {
      Navigation.updateSidebarBadges();
      Navigation.handleHashChange();
    }
  },

  playFacilitySwitchChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Two-tone medical confirmation chime: 660Hz -> 880Hz
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(660, now);
      gain1.gain.setValueAtTime(0.12, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.14);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(880, now + 0.11);
      gain2.gain.setValueAtTime(0.15, now + 0.11);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.11);
      osc2.stop(now + 0.32);
    } catch (e) {
      console.warn("Audible alert not supported in current environment:", e);
    }
  },

  updateHeaderProfile() {
    if (!window.DataStore) return;
    const data = DataStore.get();
    if (!data || !data.nurseProfile) return;
    const prof = data.nurseProfile;

    const nameEl = document.querySelector("#profilePillBtn .name");
    const roleEl = document.querySelector("#profilePillBtn .role");
    const avatarEl = document.querySelector("#profilePillBtn .nurse-avatar-header");
    const pName = document.querySelector(".p-header .p-name");
    const pId = document.querySelector(".p-header .p-id");
    const pDept = document.querySelector(".p-header .p-dept");

    if (nameEl) nameEl.textContent = prof.name;
    if (roleEl) roleEl.innerHTML = `RN &bull; ${prof.id}`;
    if (pName) pName.textContent = `${prof.name}, RN`;
    if (pId) pId.textContent = `Staff ID: ${prof.id}`;
    if (pDept) pDept.textContent = prof.department;

    if (avatarEl) {
      if (prof.photo) {
        avatarEl.innerHTML = `<img src="${prof.photo}" alt="${prof.name}" style="width:100%; height:100%; border-radius:50%; object-fit:cover;">`;
      } else {
        const initials = (prof.name || "Sarah Johnson").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() || "RN";
        avatarEl.textContent = initials;
      }
    }
  },

  renderHeaderNotifList() {
    const list = document.getElementById("headerNotifList");
    if (!list || !window.DataStore) return;
    const notifs = DataStore.getFilteredNotifications().slice(0, 4);

    if (notifs.length === 0) {
      list.innerHTML = `<div style="padding:16px; text-align:center; color:var(--text-muted); font-size:12px;">No notifications.</div>`;
      return;
    }

    list.innerHTML = notifs.map(n => `
      <div class="notif-item ${n.unread ? 'unread' : ''}">
        <div class="notif-dot" style="background:${n.critical ? 'var(--danger)' : 'var(--accent)'}"></div>
        <div class="notif-content">
          <div class="notif-title">${n.title}</div>
          <div class="notif-desc">${n.desc}</div>
          <div class="notif-time">${n.time} &bull; ${n.type}</div>
        </div>
      </div>
    `).join("");
  },

  bindGlobalSearch() {
    const input = document.getElementById("globalSearchInput");
    const dropdown = document.getElementById("searchDropdown");
    if (!input || !dropdown) return;

    // Keyboard shortcut: Ctrl+K or Cmd+K to focus search input
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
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

      if (!window.DataStore) return;
      const patients = DataStore.getFilteredPatients();
      const tasks = DataStore.getFilteredTasks();
      const appointments = (DataStore.getAppointments ? DataStore.getAppointments() : []).filter(a =>
        (a.patientName && a.patientName.toLowerCase().includes(q)) ||
        (a.doctor && a.doctor.toLowerCase().includes(q)) ||
        (a.type && a.type.toLowerCase().includes(q))
      );

      const matchedPatients = patients.filter(p =>
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.room.toLowerCase().includes(q)
      );

      const matchedTasks = tasks.filter(t =>
        (t.title || "").toLowerCase().includes(q) ||
        (t.patientName || "").toLowerCase().includes(q)
      );

      if (matchedPatients.length === 0 && matchedTasks.length === 0 && appointments.length === 0) {
        dropdown.innerHTML = `<div style="padding:14px; text-align:center; color:var(--text-muted); font-size:12px;">No matching records found.</div>`;
        dropdown.classList.remove("hidden");
        return;
      }

      let html = "";
      if (matchedPatients.length > 0) {
        html += `<div style="padding:6px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Patients (${matchedPatients.length})</div>`;
        html += matchedPatients.slice(0, 3).map(p => {
          const isRestricted = p.consentRestricted && !(localStorage.getItem('medora_breakglass_patient_' + p.id) || sessionStorage.getItem('medora_breakglass_patient_' + p.id));
          const diagDisplay = isRestricted ? 'Consent Restricted' : (p.primaryDiagnosis || 'Inpatient Care');
          return `
          <div class="search-item" onclick="Navigation.navigateTo('patient-detail', { id: '${p.id}' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <div class="patient-avatar-sm">${(p.name || "PT").split(" ").map(n=>n[0]).join("")}</div>
            <div>
              <div style="font-weight:600; font-size:12px;">${p.name} <span class="secondary-info">(${p.id})</span></div>
              <div class="secondary-info">Room: ${p.room || p.ward || 'Ward Assigned'} &bull; ${diagDisplay}</div>
            </div>
          </div>
        `;
        }).join("");
      }

      if (matchedTasks.length > 0) {
        html += `<div style="padding:8px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Clinical Tasks (${matchedTasks.length})</div>`;
        html += matchedTasks.slice(0, 3).map(t => `
          <div class="search-item" onclick="Navigation.navigateTo('tasks-inpatient', { tab: 'tasks' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <i data-lucide="check-square" style="width:14px; height:14px; color:var(--text-primary);"></i>
            <div>
              <div style="font-weight:600; font-size:12px;">${t.title || 'Nursing Task'}</div>
              <div class="secondary-info">${t.patientName || t.patientId || 'Ward Patient'} &bull; Due: ${t.dueDate || 'Today'}</div>
            </div>
          </div>
        `).join("");
      }

      if (appointments.length > 0) {
        html += `<div style="padding:8px 14px 2px; font-size:10.5px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Appointments (${appointments.length})</div>`;
        html += appointments.slice(0, 2).map(a => `
          <div class="search-item" onclick="Navigation.navigateTo('patient-detail', { id: '${a.patientId || ""}' }); document.getElementById('searchDropdown').classList.add('hidden');">
            <i data-lucide="calendar" style="width:14px; height:14px; color:var(--text-primary);"></i>
            <div>
              <div style="font-weight:600; font-size:12px;">${a.patientName || 'Patient'} &bull; ${a.time || a.scheduledTime || 'Today'}</div>
              <div class="secondary-info">${a.doctor || a.assignedDoctor || 'Attending Physician'} (${a.consultationType || a.type || a.department || 'Clinical Visit'})</div>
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
      if (input.value.trim()) {
        dropdown.classList.remove("hidden");
      }
    });
  },

  _modalStack: [],
  _activeModalOpts: null,

  // Modal Dialogs
  bindModalEvents() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalCloseBtn");

    if (closeBtn && overlay) {
      closeBtn.addEventListener("click", () => this.closeModal());
    }

    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          this.closeModal();
        }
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
    if (bodyEl) this.enhanceAllSelects(bodyEl);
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

  initSelectEnhancer() {
    if (!this._searchableDropdownBound) {
      this._searchableDropdownBound = true;
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".searchable-dd")) {
          document.querySelectorAll(".searchable-dd-menu").forEach(m => m.classList.add("hidden"));
        }
      });
    }
    this.enhanceAllSelects(document);
    if (this._selectObserver || typeof MutationObserver === "undefined") return;
    let rafPending = false;
    this._selectObserver = new MutationObserver(() => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        this.enhanceAllSelects(document);
      });
    });
    this._selectObserver.observe(document.body, { childList: true, subtree: true });
  },

  enhanceAllSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    const selects = root.querySelectorAll("select");
    let count = 0;
    selects.forEach((sel) => {
      if (sel.dataset.searchableEnhanced || sel.dataset.noSearch || sel.closest(".searchable-dd")) return;
      if (sel.offsetParent === null && !sel.closest("#modalOverlay")) return;
      sel.dataset.searchableEnhanced = "1";
      count++;

      const ddId = "sdd_" + (sel.id || Math.random().toString(36).slice(2, 9));
      const parentWrapper = sel.closest(".header-select-wrapper");
      if (parentWrapper) {
        parentWrapper.style.padding = "0";
        parentWrapper.style.border = "none";
        parentWrapper.style.background = "transparent";
        parentWrapper.querySelectorAll(":scope > svg, :scope > i").forEach(ic => ic.style.display = "none");
      }

      const inFormGroup = !!sel.closest(".form-group");
      const selWidth = sel.style.width
        ? sel.style.width
        : (parentWrapper && parentWrapper.style.width ? parentWrapper.style.width : (inFormGroup ? "100%" : "auto"));
      const minW = sel.style.minWidth || (parentWrapper ? "190px" : "150px");

      sel.style.display = "none";

      const dd = document.createElement("div");
      dd.className = "searchable-dd";
      dd.id = ddId;
      dd.style.cssText = `position:relative; width:${selWidth}; min-width:${minW}; display:inline-block;`;

      const selectedOpt = sel.options[sel.selectedIndex] || sel.options[0];
      const currentText = selectedOpt ? selectedOpt.textContent.trim() : "Select...";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "searchable-dd-btn";
      btn.style.cssText = "width:100%; min-height:34px; padding:5px 10px; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; font-size:12.5px; font-weight:500; display:flex; align-items:center; justify-content:space-between; gap:6px; cursor:pointer; font-family:inherit; text-align:left;";
      const labelSpan = document.createElement("span");
      labelSpan.style.cssText = "overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;";
      labelSpan.textContent = currentText;
      const chev = document.createElement("span");
      chev.innerHTML = "&#9662;";
      chev.style.cssText = "font-size:11px; color:#6B7280; flex-shrink:0;";
      btn.appendChild(labelSpan);
      btn.appendChild(chev);

      const menu = document.createElement("div");
      menu.className = "searchable-dd-menu hidden";
      menu.id = ddId + "_menu";
      menu.style.cssText = "position:absolute; top:calc(100% + 4px); left:0; min-width:max(100%, 240px); max-width:340px; background:#FFFFFF; border:1px solid #D1D5DB; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.14); z-index:700; overflow:hidden;";

      const searchWrap = document.createElement("div");
      searchWrap.style.cssText = "padding:8px; border-bottom:1px solid #E5E7EB; background:#F9FAFB;";
      const searchInput = document.createElement("input");
      searchInput.type = "text";
      searchInput.id = ddId + "_search";
      searchInput.placeholder = "Search...";
      searchInput.style.cssText = "width:100%; height:30px; padding:0 9px; font-size:12px; border:1px solid #D1D5DB; border-radius:6px; outline:none; background:#FFFFFF; color:#111827; font-family:inherit;";
      searchInput.addEventListener("click", (ev) => ev.stopPropagation());
      searchInput.addEventListener("input", () => this.filterSearchableDropdown(ddId, searchInput.value));
      searchWrap.appendChild(searchInput);

      const listDiv = document.createElement("div");
      listDiv.className = "searchable-dd-list";
      listDiv.id = ddId + "_list";
      listDiv.style.cssText = "max-height:230px; overflow-y:auto; padding:4px;";

      Array.from(sel.options).forEach((opt) => {
        const optBtn = document.createElement("button");
        optBtn.type = "button";
        optBtn.className = "searchable-dd-opt";
        const txt = opt.textContent.trim();
        optBtn.setAttribute("data-search", txt.toLowerCase());
        const isSel = opt.value === sel.value;
        optBtn.style.cssText = `width:100%; text-align:left; padding:7px 10px; border:none; border-radius:5px; background:${isSel ? '#EFF6FF' : 'transparent'}; color:${isSel ? '#1D4ED8' : '#111827'}; font-weight:${isSel ? '600' : '400'}; font-size:12px; cursor:pointer; font-family:inherit; display:flex; align-items:center;`;
        optBtn.textContent = txt;
        optBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          sel.value = opt.value;
          labelSpan.textContent = txt;
          menu.classList.add("hidden");
          listDiv.querySelectorAll(".searchable-dd-opt").forEach(b => {
            b.style.background = "transparent";
            b.style.color = "#111827";
            b.style.fontWeight = "400";
          });
          optBtn.style.background = "#EFF6FF";
          optBtn.style.color = "#1D4ED8";
          optBtn.style.fontWeight = "600";
          sel.dispatchEvent(new Event("change", { bubbles: true }));
        });
        listDiv.appendChild(optBtn);
      });

      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const rect = btn.getBoundingClientRect();
        if (window.innerWidth - rect.left < 260) {
          menu.style.left = "auto";
          menu.style.right = "0";
        } else {
          menu.style.left = "0";
          menu.style.right = "auto";
        }
        this.toggleSearchableDropdown(ddId);
      });

      menu.appendChild(searchWrap);
      menu.appendChild(listDiv);
      dd.appendChild(btn);
      dd.appendChild(menu);
      sel.insertAdjacentElement("afterend", dd);
    });
  },

  closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) overlay.classList.add("hidden");
    this._modalStack = [];
    this._activeModalOpts = null;
    const stepBack = document.getElementById("modalStepBackBtn");
    if (stepBack) stepBack.remove();
  },

  // Searchable Patient Dropdown Helper
  _searchableDropdownBound: false,
  renderSearchablePatientSelect({ id, patients, selectedId = "all", includeAll = true, width = "230px", onSelect }) {
    if (!this._searchableDropdownBound) {
      this._searchableDropdownBound = true;
      document.addEventListener("click", (e) => {
        if (!e.target.closest(".searchable-dd")) {
          document.querySelectorAll(".searchable-dd-menu").forEach(m => m.classList.add("hidden"));
        }
      });
    }
    const list = patients || [];
    const selPt = list.find(p => p.id === selectedId);
    const currentLabel = selectedId === "all" && includeAll
      ? `All Patients (${list.length})`
      : (selPt ? `${selPt.name} (${selPt.room || selPt.id})` : `Select Patient`);
    const escAttr = (s) => String(s || "").replace(/"/g, "&quot;");

    return `
      <div class="searchable-dd" id="${id}" style="position:relative; width:${width};">
        <button type="button" onclick="App.toggleSearchableDropdown('${id}')" style="width:100%; height:34px; padding:0 10px; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; font-size:12.5px; font-weight:500; display:flex; align-items:center; justify-content:space-between; gap:6px; cursor:pointer; font-family:inherit;">
          <span style="display:flex; align-items:center; gap:6px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            <i data-lucide="user" style="width:14px; height:14px; color:#6B7280; flex-shrink:0;"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${currentLabel}</span>
          </span>
          <i data-lucide="chevron-down" style="width:14px; height:14px; color:#6B7280; flex-shrink:0;"></i>
        </button>
        <div class="searchable-dd-menu hidden" id="${id}_menu" style="position:absolute; top:calc(100% + 4px); right:0; min-width:260px; width:100%; background:#FFFFFF; border:1px solid #D1D5DB; border-radius:8px; box-shadow:0 10px 25px rgba(0,0,0,0.12); z-index:600; overflow:hidden;">
          <div style="padding:8px; border-bottom:1px solid #E5E7EB; background:#F9FAFB;">
            <input type="text" id="${id}_search" placeholder="Search patient name, ID, room..." oninput="App.filterSearchableDropdown('${id}', this.value)" onclick="event.stopPropagation()" style="width:100%; height:30px; padding:0 9px; font-size:12px; border:1px solid #D1D5DB; border-radius:6px; outline:none; background:#FFFFFF; color:#111827; font-family:inherit;" />
          </div>
          <div class="searchable-dd-list" id="${id}_list" style="max-height:240px; overflow-y:auto; padding:4px;">
            ${includeAll ? `
              <button type="button" class="searchable-dd-opt" data-search="all patients" onclick="App.selectSearchableDropdown('${id}'); ${escAttr(onSelect('all'))}" style="width:100%; text-align:left; padding:7px 10px; border:none; border-radius:5px; background:${selectedId === 'all' ? '#EFF6FF' : 'transparent'}; color:${selectedId === 'all' ? '#1D4ED8' : '#111827'}; font-weight:${selectedId === 'all' ? '600' : '500'}; font-size:12px; cursor:pointer; font-family:inherit;">
                All Patients (${list.length})
              </button>
            ` : ''}
            ${list.map(p => {
              const isSel = p.id === selectedId;
              const label = `${p.name} (${p.room || p.id})`;
              const searchKey = `${p.name} ${p.id} ${p.room || ''}`.toLowerCase();
              return `
                <button type="button" class="searchable-dd-opt" data-search="${escAttr(searchKey)}" onclick="App.selectSearchableDropdown('${id}'); ${escAttr(onSelect(p.id))}" style="width:100%; text-align:left; padding:7px 10px; border:none; border-radius:5px; background:${isSel ? '#EFF6FF' : 'transparent'}; color:${isSel ? '#1D4ED8' : '#111827'}; font-weight:${isSel ? '600' : '400'}; font-size:12px; cursor:pointer; font-family:inherit; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <span>${p.name}</span>
                  <span style="font-size:11px; color:#6B7280;">${p.room || p.id}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  toggleSearchableDropdown(id) {
    const dd = document.getElementById(id);
    const menu = document.getElementById(id + "_menu");
    if (!menu || !dd) return;
    const isHidden = menu.classList.contains("hidden");
    document.querySelectorAll(".searchable-dd-menu").forEach(m => m.classList.add("hidden"));
    if (isHidden) {
      const btn = dd.querySelector("button") || dd;
      const rect = btn.getBoundingClientRect();
      const menuW = Math.max(rect.width, 250);
      menu.style.position = "fixed";
      menu.style.zIndex = "9999";
      menu.style.minWidth = menuW + "px";
      menu.style.width = menuW + "px";
      menu.style.right = "auto";
      menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - menuW - 12)) + "px";
      if (window.innerHeight - rect.bottom < 270 && rect.top > 270) {
        menu.style.top = "auto";
        menu.style.bottom = (window.innerHeight - rect.top + 4) + "px";
      } else {
        menu.style.bottom = "auto";
        menu.style.top = (rect.bottom + 4) + "px";
      }
      menu.classList.remove("hidden");
      const inp = document.getElementById(id + "_search");
      if (inp) {
        inp.value = "";
        this.filterSearchableDropdown(id, "");
        setTimeout(() => inp.focus(), 10);
      }
    }
  },

  selectSearchableDropdown(id) {
    const menu = document.getElementById(id + "_menu");
    if (menu) menu.classList.add("hidden");
  },

  filterSearchableDropdown(id, query) {
    const listEl = document.getElementById(id + "_list");
    if (!listEl) return;
    const q = (query || "").trim().toLowerCase();
    listEl.querySelectorAll(".searchable-dd-opt").forEach(btn => {
      const key = btn.getAttribute("data-search") || "";
      btn.style.display = (!q || key.includes(q)) ? "flex" : "none";
    });
  },

  // Toast Notification System
  showToast(title, desc, type = "info", duration = 4000) {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const iconMap = {
      "success": "check-circle",
      "danger": "alert-circle",
      "warning": "alert-triangle",
      "info": "info"
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i data-lucide="${iconMap[type] || 'info'}"></i>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-desc">${desc}</div>
      </div>
      <button class="toast-close" title="Dismiss"><i data-lucide="x"></i></button>
    `;

    container.appendChild(toast);
    if (window.lucide) lucide.createIcons();

    // Dismiss button
    const closeBtn = toast.querySelector(".toast-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        toast.remove();
      });
    }

    // Auto remove
    setTimeout(() => {
      if (toast.parentNode) {
        toast.style.opacity = "0";
        toast.style.transition = "opacity 0.2s ease";
        setTimeout(() => toast.remove(), 200);
      }
    }, duration);
  },

  showHelpModal() {
    this.openModal(
      "Nurse Portal Quick Guide & System Shortcuts",
      `
      <div style="font-size:13px; line-height:1.6; color:var(--text-secondary);">
        <h4 style="color:var(--text-primary); font-size:14px; margin-bottom:6px;">Workspace Navigation Overview</h4>
        <p style="margin-bottom:12px;">This portal provides nurses with real-time patient queue oversight, medication administration schedules (MAR), physiological vital trends with Chart.js, doctor order execution, and clinical documentation.</p>

        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <strong style="color:var(--text-primary);">Key Clinical Features:</strong>
          <ul style="padding-left:18px; margin-top:4px;">
            <li><strong>Sidebar:</strong> Expandable with category labels or compact icon-only mode.</li>
            <li><strong>Single-Hospital Scope:</strong> Dedicated ward, bedside tasks, MAR, and shift handover workspace for your hospital.</li>
            <li><strong>Interactive Actions:</strong> Record Vitals, MAR dosage logs (Given/Held/Missed/Refused), and Acknowledge/Escalate critical alarms.</li>
            <li><strong>Patient Detail:</strong> 10 comprehensive clinical tabs including Demographics, Diagnoses, Care Plans, and RPM feeds.</li>
          </ul>
        </div>
        <div class="secondary-info">Medora Healthcare Systems &bull; Version 2.4.0 (Stable Prototype)</div>
      </div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Got it</button>`
    );
  }
};

window.App = App;

// Initialize Application when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
