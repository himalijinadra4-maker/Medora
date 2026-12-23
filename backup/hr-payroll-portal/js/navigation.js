/**
 * NAVIGATION.JS — Routing, 10-Module Sidebar Control & Context Preservation
 * Medora HR & Payroll Administrator Portal
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _sessionTag: "hr_" + Date.now(),
  _ignorePopstate: false,
  _pendingNav: null,
  dirtyState: {
    dirty: false,
    draftHandler: null
  },
  context: {
    selectedStaffId: "",
    selectedRunId: ""
  },

  PAGE_TITLES: {
    dashboard: "Dashboard",
    recruitment: "Recruitment & Hiring",
    staff: "Staff Directory",
    employment: "Employment Management",
    licences: "Licence & CPD Compliance",
    compensation: "Compensation & Salary Structure",
    payroll: "Payroll Management",
    attendance: "Attendance Management",
    rostering: "Duty Roster",
    leave: "Leave Management",
    documents: "Document Management",
    reports: "Reports & Analytics",
    ess: "Employee Self-Service",
    exit: "Exit & Clearance",
    "my-duty-roster": "My Duty Roster",
    settings: "Settings",
    help: "Help & Support"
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
    const sidebar = document.getElementById("sidebar");
    const toggleBtns = [
      document.getElementById("sidebarToggleBtn"),
      document.getElementById("headerSidebarToggle"),
      document.getElementById("sidebarBottomCollapseBtn")
    ];
    toggleBtns.forEach(btn => {
      if (btn && sidebar) {
        btn.addEventListener("click", () => sidebar.classList.toggle("collapsed"));
      }
    });

    const mobileToggle = document.getElementById("mobileSidebarToggle");
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener("click", () => sidebar.classList.toggle("mobile-open"));
    }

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

  _parseRoute(pageOrRoute, params = {}) {
    let raw = String(pageOrRoute || "dashboard").replace(/^#/, "").trim();
    if (!raw || raw === "login") raw = "dashboard";

    const parsedParams = Object.assign({}, params);
    let hashRoute = raw;
    if (raw.includes("?")) {
      const [routePart, qsPart] = raw.split("?");
      hashRoute = routePart;
      const qs = new URLSearchParams(qsPart);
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

    if (!this.PAGE_TITLES[page]) page = "dashboard";
    if (subTab) parsedParams.tab = subTab;

    let hash = page;
    if (subTab) hash += "/" + subTab;
    const extra = Object.assign({}, parsedParams);
    delete extra.tab;
    const keys = Object.keys(extra).filter(k => extra[k] !== undefined && extra[k] !== null && extra[k] !== "").sort();
    if (keys.length > 0) {
      const qs = new URLSearchParams();
      keys.forEach(k => qs.set(k, String(extra[k])));
      hash += "?" + qs.toString();
    }
    return { hash, page, tab: subTab, params: parsedParams };
  },

  _isPageAuthorized(page) {
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (user && user.canAccessESSOnly && !["ess", "settings", "help"].includes(page)) return false;
    return true;
  },

  _computeEntryLabel(page, tab, params = {}) {
    if (page === "dashboard") return "Dashboard";
    if (page === "staff") {
      if (params.action === "add") return "Employee Onboarding";
      if (params.staffId) return "Employee Details";
      return "Staff Directory";
    }
    if (page === "payroll") {
      if (tab === "payslips") return "Payslips";
      if (tab === "runs") return "Payroll Runs";
      return "Payroll";
    }
    if (page === "leave") {
      if (tab === "requests" && window.RosteringAttendanceLeaveModule && RosteringAttendanceLeaveModule.leaveState.status === "Pending") {
        return "Pending Leave";
      }
      return "Leave Management";
    }
    if (page === "rostering") return "Duty Roster";
    if (page === "documents") return "Documents";
    if (page === "reports") return "Reports";
    return this.PAGE_TITLES[page] || "Previous Screen";
  },

  _captureModuleSnapshot() {
    const main = document.getElementById("mainContent");
    const snap = {
      scrollTop: main ? main.scrollTop : 0,
      activeFacility: window.DataStore ? DataStore.getActiveFacility() : ""
    };
    if (window.StaffLicencesModule) {
      snap.staffLicences = {
        staffView: StaffLicencesModule.staffView,
        staffState: Object.assign({}, StaffLicencesModule.staffState || {}),
        licenceState: Object.assign({}, StaffLicencesModule.licenceState || {}),
        docState: Object.assign({}, StaffLicencesModule.docState || {}),
        onboarding: StaffLicencesModule.onboarding ? JSON.parse(JSON.stringify(StaffLicencesModule.onboarding)) : null
      };
    }
    if (window.PayrollModule) {
      snap.payroll = {
        tab: PayrollModule.state.tab,
        selectedRunId: PayrollModule.state.selectedRunId,
        integratedPeriod: PayrollModule.state.integratedPeriod,
        integratedSource: PayrollModule.state.integratedSource,
        bulk: Object.assign({}, PayrollModule.state.bulk || {}, {
          selectedIds: PayrollModule.state.bulk?.selectedIds ? Array.from(PayrollModule.state.bulk.selectedIds) : []
        })
      };
    }
    if (window.RosteringAttendanceLeaveModule) {
      const rs = RosteringAttendanceLeaveModule.rosterState;
      snap.ral = {
        rosterState: Object.assign({}, rs, {
          selectedDepts: (rs.selectedDepts || []).slice(),
          selectedStaffIds: (rs.selectedStaffIds || []).slice(),
          gen: Object.assign({}, rs.gen || {})
        }),
        attendanceState: Object.assign({}, RosteringAttendanceLeaveModule.attendanceState || {}),
        leaveState: Object.assign({}, RosteringAttendanceLeaveModule.leaveState || {})
      };
    }
    if (window.RecruitmentExitModule) {
      snap.recExit = {
        recTab: RecruitmentExitModule.recTab,
        empFilterStatus: RecruitmentExitModule.empFilterStatus,
        empFilterType: RecruitmentExitModule.empFilterType,
        exitTab: RecruitmentExitModule.exitTab,
        exitFilterStage: RecruitmentExitModule.exitFilterStage,
        exitSearch: RecruitmentExitModule.exitSearch
      };
    }
    if (window.CompEssDocsModule) {
      snap.compEssDocs = {
        docFilterCat: CompEssDocsModule.docFilterCat,
        docFilterStatus: CompEssDocsModule.docFilterStatus,
        docSearch: CompEssDocsModule.docSearch,
        essTab: CompEssDocsModule.essTab
      };
    }
    if (window.ReportsAdminModule) {
      snap.reportsAdmin = {
        reportState: Object.assign({}, ReportsAdminModule.reportState || {}),
        settingsTab: ReportsAdminModule.settingsTab
      };
    }
    if (window.MyDutyRosterModule) {
      snap.myDutyRoster = Object.assign({}, MyDutyRosterModule.state || {});
    }
    const drawerOv = document.getElementById("hrDrawerOverlay");
    if (drawerOv && !drawerOv.classList.contains("hidden") && window.App && App._activeDrawerOpts && App._activeDrawerOpts.descriptor) {
      snap.openDrawerDescriptor = Object.assign({}, App._activeDrawerOpts.descriptor);
      snap.drawerStackDescriptors = (App._drawerStack || []).map(d => d.descriptor).filter(Boolean);
    }
    return snap;
  },

  _restoreModuleSnapshot(entry) {
    const snap = entry && entry.snapshot;
    if (!snap) return;
    if (snap.staffLicences && window.StaffLicencesModule) {
      StaffLicencesModule.staffView = snap.staffLicences.staffView || "directory";
      Object.assign(StaffLicencesModule.staffState, snap.staffLicences.staffState || {});
      Object.assign(StaffLicencesModule.licenceState, snap.staffLicences.licenceState || {});
      Object.assign(StaffLicencesModule.docState, snap.staffLicences.docState || {});
      if (snap.staffLicences.onboarding) StaffLicencesModule.onboarding = snap.staffLicences.onboarding;
    }
    if (snap.payroll && window.PayrollModule) {
      PayrollModule.state.tab = snap.payroll.tab;
      PayrollModule.state.selectedRunId = snap.payroll.selectedRunId;
      PayrollModule.state.integratedPeriod = snap.payroll.integratedPeriod;
      PayrollModule.state.integratedSource = snap.payroll.integratedSource;
      if (snap.payroll.bulk) {
        Object.assign(PayrollModule.state.bulk, snap.payroll.bulk, {
          selectedIds: new Set(snap.payroll.bulk.selectedIds || [])
        });
      }
    }
    if (snap.ral && window.RosteringAttendanceLeaveModule) {
      if (snap.ral.rosterState) Object.assign(RosteringAttendanceLeaveModule.rosterState, snap.ral.rosterState);
      if (snap.ral.attendanceState) Object.assign(RosteringAttendanceLeaveModule.attendanceState, snap.ral.attendanceState);
      if (snap.ral.leaveState) Object.assign(RosteringAttendanceLeaveModule.leaveState, snap.ral.leaveState);
    }
    if (snap.recExit && window.RecruitmentExitModule) {
      Object.assign(RecruitmentExitModule, snap.recExit);
    }
    if (snap.compEssDocs && window.CompEssDocsModule) {
      Object.assign(CompEssDocsModule, snap.compEssDocs);
    }
    if (snap.reportsAdmin && window.ReportsAdminModule) {
      if (snap.reportsAdmin.reportState) Object.assign(ReportsAdminModule.reportState, snap.reportsAdmin.reportState);
      if (snap.reportsAdmin.settingsTab) ReportsAdminModule.settingsTab = snap.reportsAdmin.settingsTab;
    }
    if (snap.myDutyRoster && window.MyDutyRosterModule) {
      Object.assign(MyDutyRosterModule.state, snap.myDutyRoster);
    }
  },

  _reopenDrawerFromDescriptor(desc, pushStep = false) {
    if (!desc) return;
    if (desc.type === "leave" && window.RosteringAttendanceLeaveModule) {
      RosteringAttendanceLeaveModule.openLeaveApprovalDrawer(desc.leaveId, { pushStep });
    } else if (desc.type === "employee" && window.StaffLicencesModule) {
      StaffLicencesModule.openEmployeeDrawer(desc.staffId, desc.section || "employment", { pushStep });
    }
  },

  _saveCurrentSnapshot() {
    if (this._historyIndex >= 0 && this._historyStack[this._historyIndex]) {
      const entry = this._historyStack[this._historyIndex];
      const snap = this._captureModuleSnapshot();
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
      if (el.closest && el.closest(".hr-filter-bar, .hr-tabs, .medora-back-bar, thead")) return true;
      const meta = `${el.id || ""} ${el.name || ""} ${el.className || ""} ${el.placeholder || ""}`.toLowerCase();
      if (el.type === "search" || /search|filter|sort|pagesize|selectall|hospital|facility|reporttype/.test(meta)) return true;
      if (el.closest && el.closest(".hr-card") && el.closest(".hr-card").querySelector(".hr-filter-bar")?.contains(el)) return true;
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
    this._sessionTag = "hr_" + Date.now();
    this.clearDirty();
  },

  _isAuthValid() {
    if (window.Auth && typeof Auth.isAuthenticated === "function") {
      return Auth.isAuthenticated();
    }
    return true;
  },

  handleHashChange() {
    if (!this._isAuthValid()) {
      this.resetHistory();
      if (window.Auth && Auth.showAuthGate) Auth.showAuthGate("login");
      return;
    }
    if (this._suppressHashChange) {
      this._suppressHashChange = false;
      return;
    }
    const route = this._parseRoute(window.location.hash);
    if (route.params.staffId) this.context.selectedStaffId = route.params.staffId;
    if (route.params.runId) this.context.selectedRunId = route.params.runId;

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
    if (!this._isAuthValid()) {
      this.resetHistory();
      if (window.Auth && Auth.showAuthGate) Auth.showAuthGate("login");
      try { window.history.replaceState(null, "", "#login"); } catch (_) {}
      return;
    }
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
    if (entry.params.staffId) this.context.selectedStaffId = entry.params.staffId;
    if (entry.params.runId) this.context.selectedRunId = entry.params.runId;
    this.currentPage = entry.page;
    this.currentTab = entry.tab;
    this.currentParams = Object.assign({}, entry.params);
    if (window.App && App.closeDrawer) App.closeDrawer();

    this.renderPage(entry.page, entry.params, isRestoring ? { scrollTop: entry.scrollTop || 0 } : {});

    if (isRestoring && entry.snapshot && entry.snapshot.openDrawerDescriptor) {
      const stackDescs = entry.snapshot.drawerStackDescriptors || [];
      stackDescs.forEach((d, idx2) => this._reopenDrawerFromDescriptor(d, idx2 > 0));
      this._reopenDrawerFromDescriptor(entry.snapshot.openDrawerDescriptor, stackDescs.length > 0);
    }
  },

  navigateTo(pageOrRoute, params = {}) {
    if (!this._isAuthValid()) return;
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

  refresh(opts = {}) {
    if (!this._isAuthValid()) return;
    this.updateSidebarBadges();
    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    const scrollTop = cur ? (document.getElementById("mainContent")?.scrollTop || 0) : 0;
    this.renderPage(this.currentPage, this.currentParams, { scrollTop, preserveDirty: Boolean(opts && opts.preserveDirty) });
  },

  _findPreviousAuthorizedIndex() {
    for (let i = this._historyIndex - 1; i >= 0; i--) {
      const item = this._historyStack[i];
      if (item && this._isPageAuthorized(item.page)) return i;
    }
    return -1;
  },

  _getParentFallback(page, params = {}) {
    if (page === "staff" && (params.action === "add" || params.staffId)) {
      return { route: "staff", label: "Back to Staff Directory" };
    }
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (user && user.canAccessESSOnly) return { route: "ess", label: "Back to Employee Self-Service" };
    return { route: "dashboard", label: "Back to Dashboard" };
  },

  getBackBarHtml() {
    if (!this._isAuthValid()) return "";
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (this.currentPage === "dashboard" || (this.currentPage === "ess" && user && user.canAccessESSOnly)) {
      return "";
    }
    const prevIdx = this._findPreviousAuthorizedIndex();
    let label = "Back";
    if (prevIdx >= 0 && this._historyStack[prevIdx]) {
      const prev = this._historyStack[prevIdx];
      label = prev.label ? `Back to ${prev.label}` : "Back";
    } else {
      label = this._getParentFallback(this.currentPage, this.currentParams).label;
    }
    return `
      <div id="medoraGlobalBackBar" class="medora-back-bar no-print">
        <button type="button" id="globalBackBtn" class="medora-back-btn" onclick="Navigation.goBack()">
          <i data-lucide="arrow-left"></i>
          <span>${DataStore.escapeHtml ? DataStore.escapeHtml(label) : label}</span>
        </button>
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
    if (!this._isAuthValid()) return;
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

  updateSidebarBadges() {
    if (!window.DataStore) return;
    const counts = DataStore.getDashboardCounts();
    const setBadge = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = String(val);
      el.style.display = val > 0 ? "inline-flex" : "none";
    };
    setBadge("navBadgeLicences", counts.pendingLicenceRenewals);
    setBadge("navBadgeRostering", counts.rosterConflicts);
    setBadge("navBadgeAttendance", counts.openExceptions);
    setBadge("navBadgeLeave", counts.pendingLeaves);

    const notifs = (DataStore.get().notifications || []).filter(n => n.unread).length;
    const headerBadge = document.getElementById("headerNotifBadge");
    if (headerBadge) {
      headerBadge.textContent = String(notifs);
      headerBadge.style.display = notifs > 0 ? "inline-flex" : "none";
    }
  },

  renderTabs(tabs, activeTab, baseRoute) {
    return `
      <div class="hr-tabs no-print">
        ${tabs.map(t => `
          <button type="button" class="hr-tab-btn ${t.id === activeTab ? 'active' : ''}" onclick="Navigation.navigateTo('${baseRoute}', { tab: '${t.id}' })">
            ${t.icon ? `<i data-lucide="${t.icon}" style="width:14px;height:14px;"></i>` : ""}
            <span>${DataStore.escapeHtml(t.label)}</span>
            ${t.badge ? `<span class="hr-badge ${t.badgeTone || 'hr-badge-neutral'}" style="padding:1px 7px; font-size:10.5px;">${t.badge}</span>` : ""}
          </button>
        `).join("")}
      </div>
    `;
  },

  renderPage(page, params = {}, opts = {}) {
    if (!this._isAuthValid()) return;
    document.querySelectorAll(".sidebar-nav .nav-item").forEach(item => {
      item.classList.toggle("active", item.getAttribute("data-page") === page);
    });

    const main = document.getElementById("mainContent");
    if (!main) return;

    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (user && user.canAccessESSOnly && !["ess", "my-duty-roster", "settings", "help"].includes(page)) {
      main.innerHTML = `
        <div class="hr-banner-notice hr-banner-red">
          <span><strong>Access Restricted (${DataStore.escapeHtml(user.role)}):</strong> Employees can only access their own HR &amp; Payroll records in <strong>Employee Self-Service</strong>.</span>
          <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('ess')">Go to Employee Self-Service</button>
        </div>
      `;
      return;
    }

    switch (page) {
      case "dashboard":
        if (window.DashboardModule) DashboardModule.render(main, params);
        break;
      case "recruitment":
        if (window.RecruitmentExitModule) RecruitmentExitModule.renderRecruitmentPage(main, params);
        break;
      case "staff":
        if (window.StaffLicencesModule) StaffLicencesModule.renderStaffPage(main, params);
        break;
      case "employment":
        if (window.RecruitmentExitModule) RecruitmentExitModule.renderEmploymentPage(main, params);
        break;
      case "licences":
        if (window.StaffLicencesModule) StaffLicencesModule.renderLicencesPage(main, params);
        break;
      case "compensation":
        if (window.CompEssDocsModule) CompEssDocsModule.renderCompensationPage(main, params);
        break;
      case "payroll":
        if (window.PayrollModule) PayrollModule.render(main, params);
        break;
      case "attendance":
        if (window.RosteringAttendanceLeaveModule) RosteringAttendanceLeaveModule.renderAttendancePage(main, params);
        break;
      case "rostering":
        if (window.RosteringAttendanceLeaveModule) RosteringAttendanceLeaveModule.renderRosteringPage(main, params);
        break;
      case "leave":
        if (window.RosteringAttendanceLeaveModule) RosteringAttendanceLeaveModule.renderLeavePage(main, params);
        break;
      case "documents":
        if (window.CompEssDocsModule) CompEssDocsModule.renderDocumentsPage(main, params);
        break;
      case "reports":
        if (window.ReportsAdminModule) ReportsAdminModule.renderReportsPage(main, params);
        break;
      case "ess":
        if (window.CompEssDocsModule) CompEssDocsModule.renderESSPage(main, params);
        break;
      case "exit":
        if (window.RecruitmentExitModule) RecruitmentExitModule.renderExitPage(main, params);
        break;
      case "my-duty-roster":
        if (window.MyDutyRosterModule) MyDutyRosterModule.renderPage(main, params);
        break;
      case "settings":
        if (window.ReportsAdminModule) ReportsAdminModule.renderSettingsPage(main, params);
        break;
      case "help":
        if (window.ReportsAdminModule) ReportsAdminModule.renderHelpPage(main, params);
        break;
      default:
        if (window.DashboardModule) DashboardModule.render(main, params);
    }

    this.ensureBackBar();
    if (window.lucide) lucide.createIcons();
    this.updateSidebarBadges();
    if (typeof opts.scrollTop === "number") main.scrollTop = opts.scrollTop;
    else main.scrollTop = 0;
  }
};

window.Navigation = Navigation;
