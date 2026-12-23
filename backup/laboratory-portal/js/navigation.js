/**
 * NAVIGATION.JS — ROUTING, 10-MODULE SIDEBAR CONTROL & INTERNAL TAB BAR
 * Medora Laboratory Portal — Matched 1:1 with Medora Nurse Portal Shell
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _sessionTag: "lab_" + Date.now(),
  _ignorePopstate: false,
  _pendingNav: null,
  dirtyState: {
    dirty: false,
    draftHandler: null
  },

  PAGE_TITLES: {
    "dashboard": "Laboratory Overview",
    "orders-queue": "Orders, Work Queue & Appointments",
    "samples": "Sample Collection & Management",
    "testing-results": "Test Processing, Result Entry & Verification",
    "critical-alerts": "Critical Results & Clinical Alerts",
    "reports-catalogue": "Laboratory Reports & Test Catalogue",
    "patients-care": "Patient Context & Care Programs",
    "communications": "Doctor & Patient Communications",
    "operations": "Inventory & Billing Status",
    "consent": "Consent Management",
    "my-duty-roster": "My Duty Roster",
    "settings": "Settings, Lab Profile & Audit Log",
    "help": "Help & Support"
  },

  // Direct shortcut route aliases for deep linking any of the 27 LAB-P1 screens
  SHORTCUT_MAP: {
    "profile": { page: "settings", tab: "profile" },
    "orders": { page: "orders-queue", tab: "orders" },
    "workqueue": { page: "orders-queue", tab: "workqueue" },
    "appointments": { page: "orders-queue", tab: "appointments" },
    "collection": { page: "samples", tab: "pending-collection" },
    "pending-collection": { page: "samples", tab: "pending-collection" },
    "receiving": { page: "samples", tab: "receiving" },
    "sample-verification": { page: "samples", tab: "receiving" },
    "rejections": { page: "samples", tab: "rejections" },
    "sample-management": { page: "samples", tab: "management" },
    "processing": { page: "testing-results", tab: "processing" },
    "result-entry": { page: "testing-results", tab: "entry" },
    "verification": { page: "testing-results", tab: "verification" },
    "critical-alerts": { page: "communications", tab: "critical" },
    "critical": { page: "communications", tab: "critical" },
    "alerts": { page: "communications", tab: "alerts" },
    "lab-reports": { page: "reports-catalogue", tab: "lab-reports" },
    "ops-reports": { page: "reports-catalogue", tab: "ops-reports" },
    "catalogue": { page: "reports-catalogue", tab: "catalogue" },
    "patients": { page: "patients-care", tab: "patients" },
    "care-programs": { page: "patients-care", tab: "care-programs" },
    "doctor-chat": { page: "communications", tab: "doctors" },
    "patient-comms": { page: "communications", tab: "patients" },
    "notifications": { page: "communications", tab: "notifications" },
    "inventory": { page: "operations", tab: "inventory" },
    "billing": { page: "operations", tab: "billing" },
    "audit": { page: "settings", tab: "audit" },
    "preferences": { page: "settings", tab: "preferences" }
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
        btn.addEventListener("click", () => {
          sidebar.classList.toggle("collapsed");
        });
      }
    });

    const mobileToggle = document.getElementById("mobileSidebarToggle");
    if (mobileToggle && sidebar) {
      mobileToggle.addEventListener("click", () => {
        sidebar.classList.toggle("mobile-open");
      });
    }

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

    if (this.SHORTCUT_MAP[page]) {
      const mapped = this.SHORTCUT_MAP[page];
      page = mapped.page;
      if (!subTab) subTab = mapped.tab;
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

  _computeEntryLabel(page, tab, params = {}) {
    if (page === "dashboard") return "Dashboard";
    if (page === "orders-queue") {
      if (params.workspaceOrderId) {
        return params.stage === "collect" ? `Sample Collection (${params.workspaceOrderId})` : `Order Details (${params.workspaceOrderId})`;
      }
      if (tab === "workqueue") return "Work Queue";
      if (tab === "appointments") return "Appointments";
      return "Orders";
    }
    if (page === "samples") {
      if (params.orderId) return `Sample Collection (${params.orderId})`;
      if (params.patientId) return "Patient Samples";
      if (tab === "receiving" || tab === "sample-verification") return "Receiving & Verification";
      if (tab === "rejections") return "Rejection & Recollection";
      if (tab === "management") return "Tracking & Storage";
      return "Pending Collection (OPD)";
    }
    if (page === "testing-results") {
      if (tab === "entry") return params.orderId ? `Result Entry (${params.orderId})` : "Result Entry";
      if (tab === "verification") return "Result Verification";
      return "Test Processing";
    }
    if (page === "reports-catalogue") {
      if (tab === "catalogue") return "Test Catalogue";
      if (tab === "ops-reports") return "Operational Reports";
      return "Final Reports";
    }
    if (page === "patients-care") return tab === "care-programs" ? "Care Programs" : "Patients";
    return this.PAGE_TITLES[page] || "Previous Screen";
  },

  _captureModuleSnapshot() {
    const main = document.getElementById("mainContent");
    const snap = {
      scrollTop: main ? main.scrollTop : 0,
      activeFacility: window.DataStore ? DataStore.getActiveFacility() : ""
    };
    if (window.OrdersSamplesModule) {
      snap.ordersSamples = {
        orderFilters: Object.assign({}, OrdersSamplesModule.orderFilters || {}),
        _orderPage: OrdersSamplesModule._orderPage || 1,
        workQueueFilter: OrdersSamplesModule.workQueueFilter,
        apptFilters: Object.assign({}, OrdersSamplesModule.apptFilters || {}),
        sampleFilters: Object.assign({}, OrdersSamplesModule.sampleFilters || {}),
        selectedCollectionOrderId: OrdersSamplesModule.selectedCollectionOrderId,
        _collectionPatientSearch: OrdersSamplesModule._collectionPatientSearch || ""
      };
    }
    if (window.TestingResultsModule) {
      snap.testingResults = {
        _selectedEntryPatientId: TestingResultsModule._selectedEntryPatientId,
        _selectedEntryOrderId: TestingResultsModule._selectedEntryOrderId,
        _entryPatientSearch: TestingResultsModule._entryPatientSearch || "",
        _selectedVerifyPatientId: TestingResultsModule._selectedVerifyPatientId,
        _selectedVerifyResultId: TestingResultsModule._selectedVerifyResultId,
        _verifyShowHistory: Boolean(TestingResultsModule._verifyShowHistory),
        _verifyPatientSearch: TestingResultsModule._verifyPatientSearch || ""
      };
    }
    if (window.ConnectedLabUI) {
      snap.connectedLab = {
        _selectedOrderId: ConnectedLabUI._selectedOrderId || "",
        _recvFilter: ConnectedLabUI._recvFilter || "all",
        _search: ConnectedLabUI._search || ""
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
    if (snap.ordersSamples && window.OrdersSamplesModule) {
      Object.assign(OrdersSamplesModule.orderFilters, snap.ordersSamples.orderFilters || {});
      OrdersSamplesModule._orderPage = snap.ordersSamples._orderPage || 1;
      OrdersSamplesModule.workQueueFilter = snap.ordersSamples.workQueueFilter;
      Object.assign(OrdersSamplesModule.apptFilters, snap.ordersSamples.apptFilters || {});
      Object.assign(OrdersSamplesModule.sampleFilters, snap.ordersSamples.sampleFilters || {});
      OrdersSamplesModule.selectedCollectionOrderId = snap.ordersSamples.selectedCollectionOrderId;
      OrdersSamplesModule._collectionPatientSearch = snap.ordersSamples._collectionPatientSearch || "";
    }
    if (snap.testingResults && window.TestingResultsModule) {
      TestingResultsModule._selectedEntryPatientId = snap.testingResults._selectedEntryPatientId;
      TestingResultsModule._selectedEntryOrderId = snap.testingResults._selectedEntryOrderId;
      TestingResultsModule._entryPatientSearch = snap.testingResults._entryPatientSearch || "";
      TestingResultsModule._selectedVerifyPatientId = snap.testingResults._selectedVerifyPatientId;
      TestingResultsModule._selectedVerifyResultId = snap.testingResults._selectedVerifyResultId;
      TestingResultsModule._verifyShowHistory = snap.testingResults._verifyShowHistory;
      TestingResultsModule._verifyPatientSearch = snap.testingResults._verifyPatientSearch || "";
    }
    if (snap.connectedLab && window.ConnectedLabUI) {
      ConnectedLabUI._selectedOrderId = snap.connectedLab._selectedOrderId || "";
      ConnectedLabUI._recvFilter = snap.connectedLab._recvFilter || "all";
      ConnectedLabUI._search = snap.connectedLab._search || "";
    }
    if (snap.myDutyRoster && window.MyDutyRosterModule) {
      Object.assign(MyDutyRosterModule.state, snap.myDutyRoster);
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
      if (el.closest && el.closest(".lab-filter-bar, .portal-tabs, .lab-ss-wrap, .lab-ss-menu, .medora-back-bar, thead")) return true;
      const meta = `${el.id || ""} ${el.name || ""} ${el.className || ""} ${el.placeholder || ""}`.toLowerCase();
      if (el.type === "search" || /search|filter|sort|pagesize|hospital|facility|verifyshowhistory/.test(meta)) return true;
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
        `<p style="font-size:13.5px; color:var(--text-secondary, #4B5563); margin:0;">${hasDraft ? "You have unsaved changes. Save a draft or discard changes before leaving this page?" : "You have unsaved changes on this screen. Leave without saving or stay to finish?"}</p>`,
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
    this._sessionTag = "lab_" + Date.now();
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
    this.currentPage = entry.page;
    this.currentTab = entry.tab;
    this.currentParams = Object.assign({}, entry.params);
    this.renderPage(entry.page, entry.params, isRestoring ? { scrollTop: entry.scrollTop || 0 } : {});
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

  refresh() {
    if (!this._isAuthValid()) return;
    this.updateSidebarBadges();
    const cur = this._historyIndex >= 0 ? this._historyStack[this._historyIndex] : null;
    const scrollTop = cur ? (document.getElementById("mainContent")?.scrollTop || 0) : 0;
    this.renderPage(this.currentPage, this.currentParams, { scrollTop });
  },

  _findPreviousAuthorizedIndex() {
    return this._historyIndex > 0 ? this._historyIndex - 1 : -1;
  },

  _getParentFallback(page, params = {}) {
    if (page === "orders-queue" && params.workspaceOrderId) {
      return { route: "orders-queue/orders", label: "Back to Orders" };
    }
    if (page === "samples" && (params.orderId || params.patientId)) {
      return { route: "samples/collection", label: "Back to Sample Collection" };
    }
    if (page === "testing-results" && (params.orderId || params.patientId || params.resultId)) {
      return { route: `testing-results/${params.tab || "entry"}`, label: "Back to Patient List" };
    }
    if (page === "orders-queue" && params.workspaceOrderId) {
      return { route: "orders-queue/orders", label: "Back to Orders" };
    }
    return { route: "dashboard", label: "Back to Dashboard" };
  },

  getBackBarHtml() {
    if (!this._isAuthValid()) return "";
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

  renderTabs(tabs, activeTab, moduleRoute) {
    if (!tabs || tabs.length <= 1) return "";
    return `
      <div class="portal-tabs">
        ${tabs.map(t => `
          <button class="portal-tab ${t.id === activeTab ? 'active' : ''}" onclick="Navigation.navigateTo('${moduleRoute}', { tab: '${t.id}' })">
            ${t.icon ? `<i data-lucide="${t.icon}"></i>` : ''}
            <span>${DataStore.escapeHtml(t.label)}</span>
            ${t.badge !== undefined && t.badge !== null && t.badge !== "" ? `<span class="portal-tab-badge">${DataStore.escapeHtml(t.badge)}</span>` : ''}
          </button>
        `).join("")}
      </div>
    `;
  },

  updateSidebarBadges() {
    if (!window.DataStore) return;
    const orders = DataStore.getOrders();
    const samples = DataStore.getSamples();
    const results = DataStore.getResults();
    const criticals = DataStore.getCriticalResults().filter(c => c.status !== "Acknowledged");
    const alerts = DataStore.getClinicalAlerts().filter(a => !a.acknowledged);
    const notifs = DataStore.getNotifications().filter(n => n.unread);
    const consentReqs = (DataStore.get().consentRequests || []).filter(c => c.status === "Pending Patient Approval");

    const shared = window.SharedLabFlow ? SharedLabFlow.getOrders() : [];
    const shPendingSamples = shared.filter(o =>
      (o.careSetting === "OPD" && o.orderStatus === "Pending Collection") ||
      o.orderStatus === "In Transit" ||
      o.orderStatus === "Received"
    ).length;
    const shOpenOrders = shared.filter(o => o.orderStatus !== "Published").length;
    const shVerify = shared.filter(o => o.orderStatus === "Awaiting Verification" || o.orderStatus === "Verified").length;

    const openOrders = orders.filter(o => !["Verified & Published", "Rejected", "Cancelled"].includes(o.status)).length + shOpenOrders;
    const activeSamples = samples.filter(s => ["Pending Collection", "Collected", "Rejected"].includes(s.status)).length + shPendingSamples;
    const pendingVerify = results.filter(r => r.status === "Pending Verification" || r.status === "Draft").length + shVerify;
    const criticalCount = criticals.length + alerts.length;

    const setBadge = (id, val, pad = true) => {
      const el = document.getElementById(id);
      if (el) el.textContent = pad ? String(val).padStart(2, "0") : String(val);
    };

    setBadge("navBadgeOrders", openOrders);
    setBadge("navBadgeSamples", activeSamples);
    setBadge("navBadgeVerify", pendingVerify);
    setBadge("navBadgeConsent", consentReqs.length);
    setBadge("navBadgeComms", notifs.length + criticalCount);
    setBadge("headerNotifBadge", notifs.length, false);
  },

  renderPage(page, params = {}, opts = {}) {
    if (!this._isAuthValid()) return;
    const navItems = document.querySelectorAll(".sidebar-nav .nav-item");
    navItems.forEach(item => {
      const itemPage = item.getAttribute("data-page");
      item.classList.toggle("active", itemPage === page);
    });

    const mainContent = document.getElementById("mainContent");
    if (!mainContent) return;
    mainContent.innerHTML = "";
    this.updateSidebarBadges();

    try {
      switch (page) {
        case "dashboard":
          DashboardModule.renderDashboard(mainContent, params);
          break;
        case "orders-queue":
          OrdersSamplesModule.renderOrdersQueue(mainContent, params);
          break;
        case "samples":
          OrdersSamplesModule.renderSamples(mainContent, params);
          break;
        case "testing-results":
          TestingResultsModule.renderTestingResults(mainContent, params);
          break;
        case "critical-alerts":
          OpsAdminModule.renderCommunications(mainContent, { tab: params.tab === "alerts" ? "alerts" : "critical" });
          break;
        case "reports-catalogue":
          TestingResultsModule.renderReportsCatalogue(mainContent, params);
          break;
        case "patients-care":
          SafetyClinicalModule.renderPatientsCare(mainContent, params);
          break;
        case "communications":
          OpsAdminModule.renderCommunications(mainContent, params);
          break;
        case "operations":
          OpsAdminModule.renderOperations(mainContent, params);
          break;
        case "consent":
          SafetyClinicalModule.renderConsentStandalone(mainContent, params);
          break;
        case "settings":
          OpsAdminModule.renderSettingsArea(mainContent, params);
          break;
        case "my-duty-roster":
          if (window.MyDutyRosterModule) MyDutyRosterModule.renderPage(mainContent, params);
          break;
        case "help":
          OpsAdminModule.renderHelpSupport(mainContent, params);
          break;
        default:
          DashboardModule.renderDashboard(mainContent, params);
      }
    } catch (err) {
      console.error("Laboratory Portal render error:", page, err);
      mainContent.innerHTML = `
        <div class="portal-card" style="padding:24px; margin:16px 0;">
          <h3 style="margin-bottom:8px;">Unable to render module view</h3>
          <p style="margin-bottom:14px;">${DataStore.escapeHtml(err.message)}</p>
          <button class="btn btn-primary" onclick="Navigation.navigateTo('dashboard')">Return to Laboratory Dashboard</button>
        </div>
      `;
    }

    if (window.ConnectedLabUI) {
      ConnectedLabUI.enhancePage(page, params);
    }
    this.ensureBackBar();
    if (window.lucide) lucide.createIcons();
    if (window.I18n) I18n.applyToDom(document);
    mainContent.scrollTop = typeof opts.scrollTop === "number" ? opts.scrollTop : 0;
  }
};

window.Navigation = Navigation;
