/**
 * NAVIGATION.JS — 11-Module Sidebar Router & Cross-Module Context Preservation
 * Medora Medical Director Portal
 */

const Navigation = {
  currentPage: "dashboard",
  currentTab: "",
  currentParams: {},
  _initialized: false,
  _historyStack: [],
  _historyIndex: -1,
  _sessionTag: "mdir_" + Date.now(),
  _ignorePopstate: false,
  _pendingNav: null,
  dirtyState: {
    dirty: false,
    draftHandler: null
  },

  context: {
    selectedPatientId: "",
    selectedDepartment: "",
    selectedIncidentId: "",
    selectedRequestId: "",
    selectedPolicyId: "",
    selectedAuditId: ""
  },

  PAGE_TITLES: {
    dashboard: "Dashboard",
    approvals: "Clinical Approvals",
    policies: "Clinical Protocols & Guidelines",
    audits: "Clinical Audits",
    access: "Special Access Requests",
    consent: "Consent Management",
    incidents: "Incident Management & CAPA",
    departments: "Department Oversight",
    quality: "Quality Improvement",
    reports: "Reports",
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

  _computeEntryLabel(page, tab, params = {}) {
    if (page === "dashboard") return "Dashboard";
    if (page === "approvals") {
      if (params.requestId && params.docIdx !== undefined) return `Supporting Document`;
      if (params.requestId) return `Clinical Approval (${params.requestId})`;
      return "Approvals";
    }
    if (page === "policies") {
      return params.policyId ? `Policy (${params.policyId})` : "Clinical Policies";
    }
    if (page === "audits") return "Clinical Audits";
    if (page === "access") return params.requestId ? `Access Request (${params.requestId})` : "Special Access Requests";
    if (page === "consent") return params.consentId ? `Consent (${params.consentId})` : "Consent Management";
    if (page === "incidents") return params.incidentId ? `Incident (${params.incidentId})` : "Incident Review";
    if (page === "departments") return "Department Oversight";
    if (page === "quality") return params.planId ? `Quality Plan (${params.planId})` : "Quality Improvement";
    if (page === "reports") return "Reports";
    return this.PAGE_TITLES[page] || "Previous Screen";
  },

  _captureModuleSnapshot() {
    const main = document.getElementById("mainContent");
    const snap = {
      scrollTop: main ? main.scrollTop : 0,
      activeFacility: window.DataStore ? DataStore.getActiveFacility() : ""
    };
    if (window.ApprovalsPoliciesAuditsModule) {
      snap.apa = {
        approvalFilters: Object.assign({}, ApprovalsPoliciesAuditsModule.approvalFilters || {}),
        auditFilters: Object.assign({}, ApprovalsPoliciesAuditsModule.auditFilters || {})
      };
    }
    if (window.DepartmentsQualityModule) {
      snap.dq = {
        _deptAttentionOnly: Boolean(DepartmentsQualityModule._deptAttentionOnly)
      };
    }
    if (window.ReportsSettingsHelpModule) {
      snap.rsh = {
        reportFilters: Object.assign({}, ReportsSettingsHelpModule.reportFilters || {})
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
    if (snap.apa && window.ApprovalsPoliciesAuditsModule) {
      if (snap.apa.approvalFilters) Object.assign(ApprovalsPoliciesAuditsModule.approvalFilters, snap.apa.approvalFilters);
      if (snap.apa.auditFilters) Object.assign(ApprovalsPoliciesAuditsModule.auditFilters, snap.apa.auditFilters);
    }
    if (snap.dq && window.DepartmentsQualityModule) {
      DepartmentsQualityModule._deptAttentionOnly = Boolean(snap.dq._deptAttentionOnly);
    }
    if (snap.rsh && window.ReportsSettingsHelpModule && snap.rsh.reportFilters) {
      Object.assign(ReportsSettingsHelpModule.reportFilters, snap.rsh.reportFilters);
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
      if (el.closest && el.closest(".hr-filter-bar, .hr-tabs, .medora-back-bar, thead")) return true;
      const meta = `${el.id || ""} ${el.name || ""} ${el.className || ""} ${el.placeholder || ""}`.toLowerCase();
      if (el.type === "search" || /search|filter|sort|pagesize|facility|reporttype/.test(meta)) return true;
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
    this._sessionTag = "mdir_" + Date.now();
    this.clearDirty();
  },

  _isAuthValid() {
    return !(window.Auth && typeof Auth.isAuthenticated === "function" && !Auth.isAuthenticated());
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
    const params = route.params;
    if (params.patientId) this.context.selectedPatientId = params.patientId;
    if (params.dept) this.context.selectedDepartment = params.dept;
    if (params.incidentId) this.context.selectedIncidentId = params.incidentId;
    if (params.requestId) this.context.selectedRequestId = params.requestId;
    if (params.policyId) this.context.selectedPolicyId = params.policyId;
    if (params.auditId) this.context.selectedAuditId = params.auditId;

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
    const params = entry.params || {};
    if (params.patientId) this.context.selectedPatientId = params.patientId;
    if (params.dept) this.context.selectedDepartment = params.dept;
    if (params.incidentId) this.context.selectedIncidentId = params.incidentId;
    if (params.requestId) this.context.selectedRequestId = params.requestId;
    if (params.policyId) this.context.selectedPolicyId = params.policyId;
    if (params.auditId) this.context.selectedAuditId = params.auditId;
    this.currentPage = entry.page;
    this.currentTab = entry.tab;
    this.currentParams = Object.assign({}, entry.params);
    if (window.App && App.closeDrawer) App.closeDrawer();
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
    if (page === "approvals" && params.requestId && params.docIdx !== undefined) {
      return { route: `approvals?requestId=${params.requestId}`, label: `Back to Clinical Approval (${params.requestId})` };
    }
    if (page === "approvals" && params.requestId) return { route: "approvals", label: "Back to Approvals" };
    if (page === "policies" && params.policyId) return { route: "policies", label: "Back to Clinical Policies" };
    if (page === "access" && params.requestId) return { route: "access", label: "Back to Special Access Requests" };
    if (page === "incidents" && params.incidentId) return { route: "incidents", label: "Back to Incident Review" };
    if (page === "quality" && params.planId) return { route: "quality?tab=plans", label: "Back to Quality Improvement" };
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

  updateSidebarBadges() {
    if (!window.DataStore) return;
    const counts = DataStore.getDashboardCounts();
    const setBadge = (id, val) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = String(val);
      el.style.display = val > 0 ? "inline-flex" : "none";
    };
    setBadge("navBadgeApprovals", counts.pendingApprovals);
    setBadge("navBadgePolicies", counts.pendingPolicyReviews);
    setBadge("navBadgeAudits", counts.overdueFollowUps);
    setBadge("navBadgeAccess", counts.pendingAccess);
    setBadge("navBadgeConsent", counts.pendingConsents);
    setBadge("navBadgeIncidents", counts.openIncidents);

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
            ${t.badge !== undefined && t.badge !== null && t.badge !== "" ? `<span class="hr-badge ${t.badgeTone || 'hr-badge-neutral'}" style="padding:1px 7px; font-size:10.5px;">${t.badge}</span>` : ""}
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

    switch (page) {
      case "dashboard":
        if (window.DashboardModule) DashboardModule.render(main, params);
        break;
      case "approvals":
        if (window.ApprovalsPoliciesAuditsModule) ApprovalsPoliciesAuditsModule.renderApprovalsPage(main, params);
        break;
      case "policies":
        if (window.ApprovalsPoliciesAuditsModule) ApprovalsPoliciesAuditsModule.renderPoliciesPage(main, params);
        break;
      case "audits":
        if (window.ApprovalsPoliciesAuditsModule) ApprovalsPoliciesAuditsModule.renderAuditsPage(main, params);
        break;
      case "access":
        if (window.AccessIncidentsModule) AccessIncidentsModule.renderAccessPage(main, params);
        break;
      case "consent":
        if (window.ConsentManagementModule) ConsentManagementModule.renderConsentPage(main, params);
        break;
      case "incidents":
        if (window.AccessIncidentsModule) AccessIncidentsModule.renderIncidentsPage(main, params);
        break;
      case "departments":
        if (window.DepartmentsQualityModule) DepartmentsQualityModule.renderDepartmentsPage(main, params);
        break;
      case "quality":
        if (window.DepartmentsQualityModule) DepartmentsQualityModule.renderQualityPage(main, params);
        break;
      case "reports":
        if (window.ReportsSettingsHelpModule) ReportsSettingsHelpModule.renderReportsPage(main, params);
        break;
      case "my-duty-roster":
        if (window.MyDutyRosterModule) MyDutyRosterModule.renderPage(main, params);
        break;
      case "settings":
        if (window.ReportsSettingsHelpModule) ReportsSettingsHelpModule.renderSettingsPage(main, params);
        break;
      case "help":
        if (window.ReportsSettingsHelpModule) ReportsSettingsHelpModule.renderHelpPage(main, params);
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
