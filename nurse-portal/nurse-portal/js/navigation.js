/**
 * NAVIGATION.JS — ROUTING, SIDEBAR CONTROL & GROUPED MODULE TAB CONTROLLER
 * Medora Nurse Portal — Reception Portal Monochrome Design System
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _sessionTag: "nur_" + Date.now(),
  _ignorePopstate: false,
  _pendingNav: null,
  dirtyState: {
    dirty: false,
    draftHandler: null
  },

  // 10 Primary Module Titles
  PAGE_TITLES: {
    "dashboard": "Nursing Overview",
    "patients": "Patients & Clinical Records",
    "patient-detail": "Patient Clinical Profile",
    "clinical-care": "Clinical Care & Vitals",
    "medication-laboratory": "Lab Orders",
    "care-monitoring": "Care Plans & Monitoring",
    "tasks-inpatient": "Tasks & Inpatient Care",
    "shift-handover": "Shift Handover",
    "critical-alerts": "Critical Alerts & Escalations",
    "messages-alerts": "Messages & Clinical Alerts",
    "consent": "Consent Management",
    "my-duty-roster": "My Duty Roster",
    "settings": "Settings & Preferences",
    "help": "Help & Clinical Support"
  },

  // Legacy Route Mapping to Combined Modules & Internal Tabs
  LEGACY_MAP: {
    "queue": { page: "patients", tab: "my-patients" },
    "appointments": { page: "patients", tab: "my-patients" },
    "appointments-queue": { page: "patients", tab: "my-patients" },
    "vitals": { page: "clinical-care", tab: "vitals" },
    "assessment": { page: "patients", tab: "assessment" },
    "doctor-orders": { page: "tasks-inpatient", tab: "doctor-orders" },
    "medications": { page: "tasks-inpatient", tab: "tasks" },
    "laboratory": { page: "medication-laboratory", tab: "laboratory" },
    "careplans": { page: "care-monitoring", tab: "careplans" },
    "care-programs": { page: "care-monitoring", tab: "care-programs" },
    "rpm": { page: "care-monitoring", tab: "careplans" },
    "education": { page: "care-monitoring", tab: "careplans" },
    "tasks": { page: "tasks-inpatient", tab: "tasks" },
    "admissions": { page: "tasks-inpatient", tab: "admissions" },
    "discharge": { page: "patients", tab: "my-patients" },
    "shift": { page: "shift-handover", tab: "outgoing" },
    "messaging": { page: "messages-alerts", tab: "messages" },
    "notifications": { page: "messages-alerts", tab: "notifications" },
    "emergency": { page: "critical-alerts", tab: "" },
    "telemedicine": { page: "messages-alerts", tab: "messages" },
    "referrals": { page: "messages-alerts", tab: "messages" },
    "documents": { page: "patients", tab: "documents" },
    "profile": { page: "settings", tab: "profile" },
    "audit": { page: "settings", tab: "audit" }
  },

  init() {
    if (!this._initialized) {
      this._initialized = true;
      this.bindEvents();
      this._attachDirtyMonitor();
      window.addEventListener("hashchange", () => this.handleHashChange());
      window.addEventListener("popstate", (e) => this.handlePopState(e));
    }
    this.updateSidebarBadges();
    this.handleHashChange();
  },

  bindEvents() {
    // Sidebar toggle (desktop button & header button)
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

    // Mobile sidebar toggle
    const mobileToggle = document.getElementById("mobileSidebarToggle");
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
      });
    }

    // Nav items click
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

    let hash = page;
    if (subTab) hash += "/" + subTab;
    const extraParams = Object.assign({}, parsedParams);
    delete extraParams.tab;
    const extraKeys = Object.keys(extraParams).filter(k => extraParams[k] !== undefined && extraParams[k] !== null && extraParams[k] !== "").sort();
    if (extraKeys.length > 0) {
      const qs = new URLSearchParams();
      extraKeys.forEach(k => qs.set(k, String(extraParams[k])));
      hash += "?" + qs.toString();
    }

    return { hash, page, tab: subTab, params: parsedParams };
  },

  _computeEntryLabel(page, tab, params = {}) {
    if (page === "dashboard") return "Dashboard";
    if (page === "patients") {
      if (tab === "assessment") return "Nursing Assessment";
      if (tab === "documents") return "Clinical Documents";
      return "Patients";
    }
    if (page === "patient-detail") {
      const pt = window.DataStore && params.id
        ? (typeof DataStore.getPatientById === "function"
            ? DataStore.getPatientById(params.id)
            : (DataStore.get().patients || []).find(p => p.id === params.id))
        : null;
      return pt ? `Patient Details (${pt.name})` : "Patient Details";
    }
    if (page === "clinical-care") {
      return tab === "med-round" ? "Ward Med Round" : (params.patientId ? "Record Vitals" : "Vital Signs");
    }
    if (page === "tasks-inpatient") {
      if (tab === "doctor-orders") return "Doctor Orders";
      if (tab === "admissions") return "Admissions";
      return "Today's Tasks";
    }
    if (page === "medication-laboratory") {
      return tab === "lab-results" ? "Lab Results" : "Lab Orders";
    }
    if (page === "care-monitoring") {
      if (params.planId) return "Care Plan Details";
      return tab === "care-programs" ? "Care Programs" : "Care Plans";
    }
    if (page === "shift-handover") return "Shift Handover";
    return this.PAGE_TITLES[page] || "Previous Screen";
  },

  _captureModuleSnapshot(page, params = {}) {
    const main = document.getElementById("mainContent");
    const snap = {
      scrollTop: main ? main.scrollTop : 0,
      windowScrollY: window.scrollY || 0,
      activeHospital: window.DataStore ? DataStore.getActiveHospital() : ""
    };
    if (window.Dashboard) {
      snap.dashboard = {
        queueFilter: Dashboard.queueFilter,
        secondaryFilter: Dashboard.secondaryFilter,
        queueSearch: Dashboard.queueSearch,
        showMoreFilters: Dashboard.showMoreFilters
      };
    }
    if (window.PatientsModule) {
      snap.patients = {
        currentTab: PatientsModule.currentTab,
        patientSearchTerm: PatientsModule.patientSearchTerm,
        patientFilterDept: PatientsModule.patientFilterDept,
        currentPatientDetailId: PatientsModule.currentPatientDetailId
      };
    }
    if (window.ClinicalModule) {
      snap.clinical = {
        vitalsListSearch: ClinicalModule.vitalsListSearch,
        vitalsListFilter: ClinicalModule.vitalsListFilter,
        assessmentListSearch: ClinicalModule.assessmentListSearch,
        activeCarePlanTab: ClinicalModule.activeCarePlanTab,
        carePlanSearchQuery: ClinicalModule.carePlanSearchQuery,
        selectedCarePlanId: ClinicalModule.selectedCarePlanId,
        activeDoctorOrderTab: ClinicalModule.activeDoctorOrderTab,
        activeLabTab: ClinicalModule.activeLabTab,
        activeMedFilter: ClinicalModule.activeMedFilter,
        activeMedPatient: ClinicalModule.activeMedPatient
      };
    }
    if (window.TasksModule) {
      snap.tasks = {
        taskActiveTab: TasksModule.taskActiveTab,
        taskTypeFilter: TasksModule.taskTypeFilter,
        taskSortBy: TasksModule.taskSortBy,
        activeChatContactId: TasksModule.activeChatContactId,
        selectedCareProgramId: TasksModule.selectedCareProgramId
      };
    }
    if (window.ShiftHandoverModule) {
      snap.handover = {
        _currentTab: ShiftHandoverModule._currentTab,
        _selectedOutgoingWard: ShiftHandoverModule._selectedOutgoingWard,
        _selectedOutgoingShift: ShiftHandoverModule._selectedOutgoingShift,
        _activeDraftId: ShiftHandoverModule._activeDraftId,
        _expandedPatientId: ShiftHandoverModule._expandedPatientId,
        _activeReviewId: ShiftHandoverModule._activeReviewId,
        _activeHistoryDetailId: ShiftHandoverModule._activeHistoryDetailId,
        _historyFilterStatus: ShiftHandoverModule._historyFilterStatus
      };
    }
    if (window.MyDutyRosterModule) {
      snap.myDutyRoster = Object.assign({}, MyDutyRosterModule.state || {});
    }
    return snap;
  },

  _restoreModuleSnapshot(entry) {
    const snap = entry && entry.snapshot;
    if (!snap) return;
    if (snap.dashboard && window.Dashboard) Object.assign(Dashboard, snap.dashboard);
    if (snap.patients && window.PatientsModule) Object.assign(PatientsModule, snap.patients);
    if (snap.clinical && window.ClinicalModule) Object.assign(ClinicalModule, snap.clinical);
    if (snap.tasks && window.TasksModule) Object.assign(TasksModule, snap.tasks);
    if (snap.handover && window.ShiftHandoverModule) Object.assign(ShiftHandoverModule, snap.handover);
    if (snap.myDutyRoster && window.MyDutyRosterModule) Object.assign(MyDutyRosterModule.state, snap.myDutyRoster);
  },

  _saveCurrentSnapshot() {
    if (this._historyIndex >= 0 && this._historyStack[this._historyIndex]) {
      const entry = this._historyStack[this._historyIndex];
      const snap = this._captureModuleSnapshot(this.currentPage, this.currentParams);
      entry.snapshot = snap;
      entry.scrollTop = snap.scrollTop;
      entry.label = this._computeEntryLabel(entry.page, entry.tab, entry.params);
    }
  },

  _attachDirtyMonitor() {
    if (this._dirtyMonitorBound) return;
    this._dirtyMonitorBound = true;
    const isFilterCtrl = (el) => {
      if (!el) return true;
      if (el.dataset && (el.dataset.ignoreDirty === "true" || el.dataset.navSafe === "true")) return true;
      if (el.closest && el.closest(".cm-filter-bar, .consent-filter-pills, .portal-tabs, .searchable-dd, .medora-back-bar, thead")) return true;
      const meta = `${el.id || ""} ${el.name || ""} ${el.className || ""} ${el.placeholder || ""}`.toLowerCase();
      if (el.type === "search" || /search|filter|sort|pagesize|selectall|hospital|facility|shiftselector|nurse.*selector/.test(meta)) return true;
      return false;
    };
    const onMutate = (e) => {
      const main = document.getElementById("mainContent");
      if (!main || !main.contains(e.target)) return;
      if (isFilterCtrl(e.target)) return;
      this.dirtyState.dirty = true;
    };
    document.addEventListener("input", onMutate, true);
    document.addEventListener("change", onMutate, true);
    document.addEventListener("submit", (e) => {
      const main = document.getElementById("mainContent");
      if (main && main.contains(e.target)) this.clearDirty();
    }, true);
  },

  markDirty(draftHandler) {
    this.dirtyState.dirty = true;
    if (typeof draftHandler === "function") this.dirtyState.draftHandler = draftHandler;
  },

  setDraftHandler(draftHandler) {
    this.dirtyState.draftHandler = typeof draftHandler === "function" ? draftHandler : null;
  },

  clearDirty() {
    this.dirtyState.dirty = false;
    this.dirtyState.draftHandler = null;
  },

  confirmLeaveIfDirty(onProceed, onCancel) {
    if (!this.dirtyState.dirty) {
      if (typeof onProceed === "function") onProceed();
      return;
    }
    this._pendingNav = { onProceed, onCancel };
    const hasDraft = typeof this.dirtyState.draftHandler === "function";
    // Auto-save draft silently for urgent clinical alert navigation so nurse can resume uninterrupted
    if (this._urgentBypassDirty) {
      if (hasDraft) {
        try { this.dirtyState.draftHandler(); } catch (e) {}
      }
      this._lastInterruptedEntry = this._historyStack[this._historyIndex] || null;
      this.clearDirty();
      if (typeof onProceed === "function") onProceed();
      return;
    }
    if (window.App && typeof App.openModal === "function") {
      App.openModal(
        "Unsaved Changes",
        `<p style="font-size:13.5px; color:var(--text-secondary, #4B5563); margin:0;">You have unsaved changes. Would you like to save a draft or discard them before leaving this page?</p>`,
        `
          <button type="button" class="btn btn-secondary" onclick="Navigation._resolveDirtyGuard('stay')">Continue Editing</button>
          <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="Navigation._resolveDirtyGuard('discard')">Discard Changes</button>
          ${hasDraft ? `<button type="button" class="btn btn-primary" onclick="Navigation._resolveDirtyGuard('save')">Save Draft and Go Back</button>` : ""}
        `
      );
    } else if (confirm("You have unsaved changes. Discard changes and leave this page?")) {
      this.clearDirty();
      if (typeof onProceed === "function") onProceed();
    } else if (typeof onCancel === "function") {
      onCancel();
    }
  },

  navigateToUrgent(pageOrRoute, params = {}) {
    this._urgentBypassDirty = true;
    try {
      this.navigateTo(pageOrRoute, params);
    } finally {
      this._urgentBypassDirty = false;
    }
  },

  resumeInterruptedTask() {
    if (this._lastInterruptedEntry) {
      const target = this._lastInterruptedEntry;
      this._lastInterruptedEntry = null;
      this.navigateTo(target.page, target.params || {});
    }
  },

  _resolveDirtyGuard(action) {
    const pending = this._pendingNav;
    this._pendingNav = null;
    if (action === "stay") {
      if (window.App) App.closeModal();
      if (pending && typeof pending.onCancel === "function") pending.onCancel();
      return;
    }
    if (action === "save" && typeof this.dirtyState.draftHandler === "function") {
      try { this.dirtyState.draftHandler(); } catch (err) { console.warn("Draft save failed", err); }
    }
    this.clearDirty();
    if (window.App) App.closeModal();
    if (pending && typeof pending.onProceed === "function") pending.onProceed();
  },

  resetHistory() {
    this._historyStack = [];
    this._historyIndex = -1;
    this._sessionTag = "nur_" + Date.now();
    this.clearDirty();
  },

  handleHashChange() {
    if (this._suppressHashChange) {
      this._suppressHashChange = false;
      return;
    }
    const route = this._parseRoute(window.location.hash);
    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    if (cur && cur.hash === route.hash && window.history.state && window.history.state.medoraSessionTag === this._sessionTag) {
      if (this._lastPopHash === route.hash && (Date.now() - (this._lastPopAt || 0)) < 300) {
        return;
      }
      this._activateEntry(this._historyIndex, false);
      return;
    }
    const proceed = () => {
      if (cur) this._saveCurrentSnapshot();
      if (this._historyIndex === -1) {
        this._historyStack = [{
          hash: route.hash,
          page: route.page,
          tab: route.tab,
          params: Object.assign({}, route.params),
          label: this._computeEntryLabel(route.page, route.tab, route.params),
          scrollTop: 0,
          snapshot: null
        }];
        this._historyIndex = 0;
      } else {
        this._historyStack = this._historyStack.slice(0, this._historyIndex + 1);
        this._historyStack.push({
          hash: route.hash,
          page: route.page,
          tab: route.tab,
          params: Object.assign({}, route.params),
          label: this._computeEntryLabel(route.page, route.tab, route.params),
          scrollTop: 0,
          snapshot: null
        });
        this._historyIndex = this._historyStack.length - 1;
      }
      try {
        window.history.replaceState({ medoraNavIdx: this._historyIndex, medoraSessionTag: this._sessionTag }, "", "#" + route.hash);
      } catch (_) {}
      this._activateEntry(this._historyIndex, false);
    };

    if (cur && this.dirtyState.dirty) {
      this.confirmLeaveIfDirty(proceed, () => {
        try {
          window.history.replaceState({ medoraNavIdx: this._historyIndex, medoraSessionTag: this._sessionTag }, "", "#" + cur.hash);
        } catch (_) {}
      });
    } else {
      proceed();
    }
  },

  handlePopState(e) {
    if (this._ignorePopstate) {
      this._ignorePopstate = false;
      return;
    }
    this._lastPopHash = this._parseRoute(window.location.hash).hash;
    this._lastPopAt = Date.now();
    const st = e && e.state;
    let targetIdx = -1;
    if (st && st.medoraSessionTag === this._sessionTag && typeof st.medoraNavIdx === "number" && this._historyStack[st.medoraNavIdx]) {
      targetIdx = st.medoraNavIdx;
    } else {
      const route = this._parseRoute(window.location.hash);
      const found = this._historyStack.findIndex(item => item.hash === route.hash);
      if (found >= 0) targetIdx = found;
    }

    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    if (cur && this.dirtyState.dirty) {
      this.confirmLeaveIfDirty(
        () => {
          if (targetIdx >= 0) this._activateEntry(targetIdx, true);
          else this.handleHashChange();
        },
        () => {
          this._ignorePopstate = true;
          try {
            window.history.pushState({ medoraNavIdx: this._historyIndex, medoraSessionTag: this._sessionTag }, "", "#" + cur.hash);
          } catch (_) {}
        }
      );
      return;
    }

    if (targetIdx >= 0) {
      this._activateEntry(targetIdx, true);
    } else {
      this.handleHashChange();
    }
  },

  _activateEntry(idx, isRestoring = false) {
    const entry = this._historyStack[idx];
    if (!entry) return;
    if (this._historyIndex >= 0 && this._historyIndex !== idx && isRestoring && idx > this._historyIndex) {
      this._saveCurrentSnapshot();
    }
    this._historyIndex = idx;
    this.clearDirty();
    if (isRestoring && entry.snapshot) {
      this._restoreModuleSnapshot(entry);
    }
    this.currentPage = entry.page;
    this.currentTab = entry.tab;
    this.currentParams = Object.assign({}, entry.params);
    this.renderPage(entry.page, entry.params, isRestoring ? { scrollTop: entry.scrollTop || 0 } : {});
  },

  navigateTo(pageOrRoute, params = {}) {
    const route = this._parseRoute(pageOrRoute, params);
    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    if (cur && cur.hash === route.hash) {
      this._activateEntry(this._historyIndex, false);
      return;
    }
    this.confirmLeaveIfDirty(() => {
      if (cur) this._saveCurrentSnapshot();
      this._historyStack = this._historyStack.slice(0, this._historyIndex + 1);
      this._historyStack.push({
        hash: route.hash,
        page: route.page,
        tab: route.tab,
        params: Object.assign({}, route.params),
        label: this._computeEntryLabel(route.page, route.tab, route.params),
        scrollTop: 0,
        snapshot: null
      });
      this._historyIndex = this._historyStack.length - 1;
      try {
        window.history.pushState({ medoraNavIdx: this._historyIndex, medoraSessionTag: this._sessionTag }, "", "#" + route.hash);
      } catch (_) {
        this._suppressHashChange = true;
        window.location.hash = route.hash;
      }
      this._activateEntry(this._historyIndex, false);
    });
  },

  go(pageOrRoute, params = {}) {
    this.navigateTo(pageOrRoute, params);
  },

  navigate(pageOrRoute, params = {}) {
    this.navigateTo(pageOrRoute, params);
  },

  refresh() {
    this.updateSidebarBadges();
    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    const scrollTop = cur ? (document.getElementById("mainContent")?.scrollTop || 0) : 0;
    this.renderPage(this.currentPage, this.currentParams, { scrollTop, preserveDirty: true });
  },

  _findPreviousAuthorizedIndex() {
    return this._historyIndex > 0 ? this._historyIndex - 1 : -1;
  },

  _getParentFallback(page, params = {}) {
    if (page === "patient-detail") return { route: "patients", label: "Back to Patients" };
    if (page === "clinical-care" && params.patientId) return { route: "clinical-care/vitals", label: "Back to Vital Signs" };
    if (page === "care-monitoring" && params.planId) return { route: "care-monitoring/careplans", label: "Back to Care Plans" };
    if (page === "shift-handover") return { route: "dashboard", label: "Back to Dashboard" };
    return { route: "dashboard", label: "Back to Dashboard" };
  },

  getBackBarHtml() {
    if (this.currentPage === "dashboard") return "";
    const prevIdx = this._findPreviousAuthorizedIndex();
    let label = "Back";
    if (prevIdx >= 0 && this._historyStack[prevIdx]) {
      const prev = this._historyStack[prevIdx];
      label = prev.label ? `Back to ${prev.label}` : "Back";
    } else {
      label = this._getParentFallback(this.currentPage, this.currentParams).label;
    }
    return `
      <div id="medoraGlobalBackBar" class="medora-back-bar no-print" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <button type="button" id="globalBackBtn" class="medora-back-btn" onclick="Navigation.goBack()">
          <i data-lucide="arrow-left"></i>
          <span>${DataStore.escapeHtml ? DataStore.escapeHtml(label) : label}</span>
        </button>
        ${this._lastInterruptedEntry ? `
          <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.resumeInterruptedTask()">
            <i data-lucide="rotate-ccw" style="width:13px; height:13px;"></i> Resume Previous Task (${DataStore.escapeHtml ? DataStore.escapeHtml(this._lastInterruptedEntry.label || 'Draft') : 'Draft'})
          </button>
        ` : ""}
      </div>
    `;
  },

  ensureBackBar() {
    const main = document.getElementById("mainContent");
    if (!main) return;
    const existing = main.querySelector("#medoraGlobalBackBar");
    if (existing) existing.remove();
    const html = this.getBackBarHtml();
    if (html) {
      main.insertAdjacentHTML("afterbegin", html);
      if (window.lucide) lucide.createIcons();
    }
  },

  goBack() {
    const prevIdx = this._findPreviousAuthorizedIndex();
    this.confirmLeaveIfDirty(() => {
      if (prevIdx >= 0) {
        if (window.history.state && window.history.state.medoraSessionTag === this._sessionTag && window.history.state.medoraNavIdx === this._historyIndex && prevIdx === this._historyIndex - 1) {
          window.history.back();
        } else {
          this._activateEntry(prevIdx, true);
          try {
            const targetEntry = this._historyStack[prevIdx];
            window.history.replaceState({ medoraNavIdx: prevIdx, medoraSessionTag: this._sessionTag }, "", "#" + targetEntry.hash);
          } catch (_) {}
        }
      } else {
        const fb = this._getParentFallback(this.currentPage, this.currentParams);
        this.navigateTo(fb.route);
      }
    });
  },

  // Helper to Render Consistent Monochrome Internal Tabs Bar
  renderTabs(tabs, activeTab, moduleRoute) {
    if (!tabs || tabs.length <= 1) return "";
    return `
      <div class="portal-tabs">
        ${tabs.map(t => `
          <button class="portal-tab ${t.id === activeTab ? 'active' : ''}" onclick="Navigation.navigateTo('${moduleRoute}', { tab: '${t.id}' })">
            ${t.icon ? `<i data-lucide="${t.icon}"></i>` : ''}
            <span>${t.label}</span>
            ${t.badge !== undefined && t.badge !== null && t.badge !== "" ? `<span class="portal-tab-badge">${t.badge}</span>` : ''}
          </button>
        `).join('')}
      </div>
    `;
  },

  updateSidebarBadges() {
    if (!window.DataStore) return;
    const patients = DataStore.getFilteredPatients();
    const tasks = DataStore.getFilteredTasks().filter(t => t.status !== "Completed");
    const labs = window.NurseLabFlow
      ? new Array(NurseLabFlow.getPendingCollectionCount())
      : (DataStore.getFilteredLabOrders ? DataStore.getFilteredLabOrders().filter(l => l.status !== "Completed") : []);
    const alerts = DataStore.getFilteredCriticalAlerts().filter(a => !a.acknowledged);
    const notifs = DataStore.getFilteredNotifications().filter(n => n.unread);
    const vitalsPending = patients.filter(p => p.vitalsPending);
    const inQueue = patients.filter(p => p.status !== "Completed");
    const consentRecords = DataStore.getFilteredConsentRecords ? DataStore.getFilteredConsentRecords() : [];
    const consentBadgeCount = consentRecords.filter(r => r.consentStatus !== "Verified Valid").length;

    const elPatients = document.getElementById("navBadgePatients");
    const elQueue = document.getElementById("navBadgeQueue");
    const elVitals = document.getElementById("navBadgeVitals");
    const elMeds = document.getElementById("navBadgeMeds");
    const elTasks = document.getElementById("navBadgeTasks");
    const elCritical = document.getElementById("navBadgeCritical");
    const elAlerts = document.getElementById("navBadgeAlerts");
    const elConsent = document.getElementById("navBadgeConsent");
    const elHeaderNotif = document.getElementById("headerNotifBadge");

    if (elPatients) elPatients.textContent = patients.length;
    if (elQueue) elQueue.textContent = String(inQueue.length).padStart(2, "0");
    if (elVitals) elVitals.textContent = String(vitalsPending.length).padStart(2, "0");
    if (elMeds) elMeds.textContent = String(labs.length).padStart(2, "0");
    if (elTasks) elTasks.textContent = String(tasks.length).padStart(2, "0");
    if (elCritical) elCritical.textContent = String(alerts.length).padStart(2, "0");
    if (elAlerts) elAlerts.textContent = String(alerts.length).padStart(2, "0");
    if (elConsent) elConsent.textContent = String(consentBadgeCount).padStart(2, "0");
    if (elHeaderNotif) elHeaderNotif.textContent = notifs.length;
  },

  renderPage(page, params = {}, opts = {}) {
    // 1. Highlight exactly one active primary sidebar item
    const navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    navItems.forEach(item => {
      const itemPage = item.getAttribute("data-page");
      if (
        itemPage === page ||
        (page === "patient-detail" && itemPage === "patients") ||
        (page === "shift-handover" && itemPage === "tasks-inpatient")
      ) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });

    // 2. Clear & Prepare main content container
    const mainContent = document.getElementById("mainContent");
    if (!mainContent) return;
    mainContent.innerHTML = "";
    this.updateSidebarBadges();

    // 3. Dispatch to the grouped module renderers
    try {
      switch (page) {
        case "dashboard":
          Dashboard.render(mainContent);
          break;

        case "patients":
          if (window.PatientsModule) {
            PatientsModule.render(mainContent, params);
          }
          break;

        case "patient-detail":
          if (window.PatientsModule) {
            PatientsModule.renderDetail(mainContent, params.id || "PT-1001", params.subTab);
          }
          break;

        case "appointments-queue":
          if (window.PatientsModule) {
            PatientsModule.renderAppointmentsQueue(mainContent, params);
          }
          break;

        case "clinical-care":
          if (window.ClinicalModule) {
            ClinicalModule.renderClinicalCare(mainContent, params);
          }
          break;

        case "medication-laboratory":
          if (window.ClinicalModule) {
            ClinicalModule.renderMedicationLaboratory(mainContent, params);
          }
          break;

        case "care-monitoring":
          if (window.TasksModule) {
            TasksModule.renderCareMonitoring(mainContent, params);
          }
          break;

        case "tasks-inpatient":
          if (window.TasksModule) {
            TasksModule.renderTasksInpatient(mainContent, params);
          }
          break;

        case "shift-handover":
          if (window.ShiftHandoverModule) {
            ShiftHandoverModule.renderPage(mainContent, params);
          }
          break;

        case "critical-alerts":
          if (window.TasksModule) {
            TasksModule.renderCriticalAlertsPage(mainContent, params);
          }
          break;

        case "messages-alerts":
          if (window.TasksModule) {
            TasksModule.renderMessagesAlerts(mainContent, params);
          }
          break;

        case "consent":
          if (window.TasksModule) {
            TasksModule.renderConsent(mainContent, false);
          }
          break;

        case "help":
          if (window.TasksModule) {
            TasksModule.renderHelp(mainContent, params);
          }
          break;

        case "settings":
          if (window.TasksModule) {
            TasksModule.renderSettings(mainContent, params);
          }
          break;

        case "my-duty-roster":
          if (window.MyDutyRosterModule) {
            MyDutyRosterModule.renderPage(mainContent, params);
          }
          break;

        default:
          Dashboard.render(mainContent);
          break;
      }
    } catch (err) {
      console.error("Render error for page " + page, err);
      mainContent.innerHTML = `
        <div style="padding: 24px; background: #FFFFFF; border-radius: 6px; border: 1px solid var(--border-color); margin: 20px;">
          <h3 style="color: var(--text-primary); margin-bottom: 8px;">Notice: Unable to render module view</h3>
          <p style="color: var(--text-secondary); margin-bottom: 16px;">${err.message}</p>
          <button class="btn btn-primary" onclick="Navigation.navigateTo('dashboard')">Return to Nursing Overview</button>
        </div>
      `;
    }

    // Inject consistent top-left Back bar on non-root screens
    this.ensureBackBar();

    // Refresh Lucide Icons
    if (window.lucide) {
      lucide.createIcons();
    }
    // Restore previous scroll position or scroll to top
    if (typeof opts.scrollTop === "number") {
      mainContent.scrollTop = opts.scrollTop;
    } else {
      mainContent.scrollTop = 0;
    }
  }
};

window.Navigation = Navigation;