/**
 * CONNECTED-LAB-UI.JS — Unified Connected Doctor -> Nurse (IPD) & Lab Technician (OPD) UI
 * Connects SharedLabFlow ("medora_shared_lab_orders_v1") directly into Laboratory Portal views:
 * - Lab Dashboard overview + quick jump cards
 * - Incoming Lab Orders & Work Queue
 * - Pending Collection (OPD direct draw -> Direct to Processing)
 * - Sample Receiving (IPD samples In Transit from Nurse)
 * - Sample Verification (Accept -> Processing | Reject -> Recollection Required to Nurse)
 * - Sample Rejection / Recollection
 * - Test Processing -> Result Entry -> Authorized Result Verification -> Published Report
 * - Critical Results & Final Reports (with Doctor Report View)
 */

const ConnectedLabUI = {
  _subscribed: false,
  _search: "",
  _selectedOrderId: "",
  _recvFilter: "all", // all | receive | verify

  init() {
    if (this._subscribed || !window.SharedLabFlow) return;
    this._subscribed = true;
    SharedLabFlow.onChange(() => {
      if (window.Navigation && Navigation.updateSidebarBadges) {
        Navigation.updateSidebarBadges();
      }
      if (window.Navigation && !document.querySelector(".modal-overlay:not(.hidden)")) {
        this.enhancePage(Navigation.currentPage, Navigation.currentParams || {});
      }
    });
  },

  _getCurrentUser() {
    try {
      if (window.Auth && Auth.getCurrentUser) return Auth.getCurrentUser();
    } catch (e) {}
    return null;
  },

  _getRoleCaps() {
    const u = this._getCurrentUser() || {};
    const roleStr = String(u.roleShort || u.role || "").toLowerCase();
    const isPhleb = roleStr.includes("phleb");
    const canVerify = Boolean(u.canVerifyResults);
    const canProcess = !isPhleb;
    return { user: u, isPhleb, canVerify, canProcess };
  },

  _getCurrentTechName() {
    const u = this._getCurrentUser();
    if (u && u.name) return u.credentials ? `${u.name}, ${u.credentials.split(" ")[0]}` : u.name;
    return "Marcus Chen, MLS";
  },

  _getCounts() {
    const orders = window.SharedLabFlow ? SharedLabFlow.getOrders() : [];
    const ipdInTransit = orders.filter(o => o.orderStatus === "In Transit" || o.sampleStatus === "Sent to Lab").length;
    const receivedVerify = orders.filter(o =>
      o.orderStatus === "Received" ||
      o.sampleStatus === "Received" ||
      (o.careSetting === "OPD" && o.sampleStatus === "Collected")
    ).length;
    return {
      all: orders.length,
      opdPending: orders.filter(o => o.careSetting === "OPD" && (o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered")).length,
      ipdInTransit,
      receivedVerify,
      recvAndVerify: ipdInTransit + receivedVerify,
      rejected: orders.filter(o => o.sampleStatus === "Rejected" || o.sampleStatus === "Recollection Required" || (o.recollectCount || 0) > 0).length,
      processing: orders.filter(o => o.orderStatus === "Processing").length,
      resultEntry: orders.filter(o => o.orderStatus === "Processing" || o.orderStatus === "Result Entered").length,
      awaitingVerify: orders.filter(o => o.orderStatus === "Awaiting Verification" || o.orderStatus === "Verified").length,
      critical: orders.filter(o => o.isCritical && !o.criticalAcknowledged).length,
      published: orders.filter(o => o.orderStatus === "Published").length
    };
  },

  enhancePage(page, params = {}) {
    this.init();
    if (!window.SharedLabFlow) return;

    const mainContent = document.getElementById("mainContent");
    if (!mainContent) return;

    if (page === "dashboard") {
      this._mountDashboardPanel(mainContent);
    } else if (page === "orders-queue") {
      document.getElementById("connectedOrdersHost")?.remove();
    } else if (page === "samples") {
      const samplesTabBody = document.getElementById("samplesTabBody");
      const rawTab = params.tab || "pending-collection";
      const mappedTab = rawTab === "collection" ? "pending-collection" : (rawTab === "sample-verification" || rawTab === "receiving-verification" ? "receiving" : rawTab);
      if (samplesTabBody && ["pending-collection", "receiving", "rejections"].includes(mappedTab)) {
        this.renderSampleFlowTab(samplesTabBody, mappedTab, params);
      }
    } else if (page === "testing-results") {
      document.getElementById("connectedTestingHost")?.remove();
    } else if (page === "reports-catalogue") {
      document.getElementById("connectedFinalReportsHost")?.remove();
    } else if (page === "critical-alerts" || (page === "communications" && (params.tab === "critical" || params.tab === "alerts"))) {
      const critHost = document.getElementById("commsTabBody") || mainContent;
      this._mountCriticalPanel(critHost);
    }

    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // 1. LAB DASHBOARD CONNECTED OVERVIEW BANNER
  // =========================================================================
  _mountDashboardPanel(mainContent) {
    const c = this._getCounts();
    const caps = this._getRoleCaps();
    let host = document.getElementById("connectedLabDashHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "connectedLabDashHost";
      const kpiGrid = mainContent.querySelector(".dash-v2-kpi-grid") || mainContent.firstElementChild;
      if (kpiGrid && kpiGrid.parentNode) {
        kpiGrid.parentNode.insertBefore(host, kpiGrid.nextSibling);
      } else {
        mainContent.prepend(host);
      }
    }

    const allCards = [
      { route: "orders-queue", tab: "orders", label: "Incoming Orders", val: c.all, roles: ["phleb", "mls", "path"] },
      { route: "samples", tab: "pending-collection", label: "OPD Pending Collection", val: c.opdPending, roles: ["phleb", "mls", "path"] },
      { route: "samples", tab: "receiving", label: "IPD Samples To Receive", val: c.ipdInTransit, roles: ["phleb", "mls", "path"] },
      { route: "samples", tab: "receiving", label: "Check Sample", val: c.receivedVerify, roles: ["phleb", "mls", "path"] },
      { route: "samples", tab: "rejections", label: "Rejected / Recollect", val: c.rejected, roles: ["phleb", "mls", "path"] },
      { route: "testing-results", tab: "processing", label: "Testing in Progress", val: c.processing, roles: ["mls", "path"] },
      { route: "testing-results", tab: "verification", label: "Results To Review", val: c.awaitingVerify, roles: ["path", "mls"] },
      { route: "reports-catalogue", tab: "lab-reports", label: "Published Reports", val: c.published, roles: ["path", "mls", "phleb"] }
    ];
    const roleTag = caps.isPhleb ? "phleb" : (caps.canVerify ? "path" : "mls");
    const roleCards = allCards.filter(item => item.roles.includes(roleTag));
    const roleHeading = caps.isPhleb
      ? "Phlebotomy & Sample Intake Queue"
      : (caps.canVerify ? "Pathologist Review & Critical Queue" : "Testing & Result Queue");

    host.innerHTML = `
      <div class="portal-card" style="margin: 14px 0 16px; border:1px solid #E5E7EB; background:#FFFFFF;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div class="portal-card-title" style="display:flex; align-items:center; gap:8px;">
            <i data-lucide="git-merge"></i>
            <span>${roleHeading}</span>
            <span style="font-size:11px; padding:2px 8px; border-radius:999px; background:#F3F4F6; color:#111827; font-weight:600;">${c.all} Connected Orders</span>
          </div>
        </div>
        <div class="portal-card-body" style="padding:12px 16px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
            ${roleCards.map(item => `
              <button type="button" class="btn btn-secondary" style="display:flex; flex-direction:column; align-items:flex-start; padding:10px 12px; height:auto; text-align:left; border-color:#E5E7EB; background:#FFFFFF;" onclick="Navigation.navigateTo('${item.route}', { tab: '${item.tab}' })">
                <span style="font-size:11px; color:#6B7280;">${item.label}</span>
                <strong style="font-size:18px; color:#111827;">${item.val}</strong>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // 2. DEDICATED CONNECTED SAMPLE SCREENS (SIMPLIFIED 4-TAB WORKFLOW)
  // =========================================================================
  selectSampleOrder(orderId) {
    this._selectedOrderId = orderId || "";
    const body = document.getElementById("samplesTabBody");
    if (body) {
      this.renderSampleFlowTab(body, (window.Navigation && Navigation.currentTab) || "pending-collection", (window.Navigation && Navigation.currentParams) || {});
    }
  },

  setRecvFilter(filterKey) {
    this._recvFilter = filterKey || "all";
    const body = document.getElementById("samplesTabBody");
    if (body) {
      this.renderSampleFlowTab(body, "receiving", (window.Navigation && Navigation.currentParams) || {});
    }
  },

  setSampleSearch(q) {
    this._search = q || "";
    const body = document.getElementById("samplesTabBody");
    if (body) {
      this.renderSampleFlowTab(body, (window.Navigation && Navigation.currentTab) || "pending-collection", (window.Navigation && Navigation.currentParams) || {});
    }
  },

  renderSampleFlowTab(body, subTab, params = {}) {
    this.init();
    if (params.orderId) this._selectedOrderId = params.orderId;
    const orders = SharedLabFlow.getOrders();
    const q = (this._search || "").trim().toLowerCase();
    const matchesSearch = (o) => {
      if (!q) return true;
      return `${o.id} ${o.barcode || ""} ${o.patientName} ${o.mrn} ${o.testName} ${o.sampleType}`.toLowerCase().includes(q);
    };

    let list = [];
    let title = "";
    let subtitle = "";
    let emptyMsg = "";
    let icon = "syringe";

    if (subTab === "pending-collection") {
      list = orders.filter(o => o.careSetting === "OPD" && (o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered") && matchesSearch(o));
      title = "Pending Collection (OPD)";
      subtitle = "Collect Sample → Print Label → Check Sample → Testing (no duplicate receiving needed for samples drawn in the lab).";
      emptyMsg = "No OPD samples waiting for collection.";
      icon = "syringe";
    } else if (subTab === "receiving" || subTab === "sample-verification") {
      const inTransitList = orders.filter(o => o.orderStatus === "In Transit" || o.sampleStatus === "Sent to Lab");
      const verifyList = orders.filter(o =>
        o.orderStatus === "Received" ||
        o.sampleStatus === "Received" ||
        (o.careSetting === "OPD" && o.sampleStatus === "Collected")
      );
      const rf = this._recvFilter || "all";
      const merged = rf === "receive"
        ? inTransitList
        : (rf === "verify" ? verifyList : [...inTransitList, ...verifyList]);
      list = merged.filter(matchesSearch);
      title = "Receiving & Verification";
      subtitle = "From Ward Nurse (IPD): Receive Sample → Check Sample → Accept for Testing or Reject. OPD samples collected in the lab go straight to Check Sample.";
      emptyMsg = "No samples waiting to be received or checked.";
      icon = "shield-check";
    } else {
      list = orders.filter(o => (o.sampleStatus === "Rejected" || o.sampleStatus === "Recollection Required" || (o.recollectCount || 0) > 0) && matchesSearch(o));
      title = "Rejection & Recollection";
      subtitle = "Rejected samples keep their full history and request a new sample from the Ward Nurse (IPD) or Lab (OPD).";
      emptyMsg = "No rejected samples or recollection requests.";
      icon = "alert-octagon";
    }

    const selectedOrder = this._selectedOrderId ? orders.find(o => o.id === this._selectedOrderId) : null;
    const isRecvTab = subTab === "receiving" || subTab === "sample-verification";
    const inTransitCnt = orders.filter(o => o.orderStatus === "In Transit" || o.sampleStatus === "Sent to Lab").length;
    const verifyCnt = orders.filter(o => o.orderStatus === "Received" || o.sampleStatus === "Received" || (o.careSetting === "OPD" && o.sampleStatus === "Collected")).length;

    body.innerHTML = `
      <div class="lab-filter-bar" style="margin-bottom:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          ${isRecvTab ? `
            <button type="button" class="btn btn-sm ${this._recvFilter === 'all' ? 'btn-primary' : 'btn-secondary'}" onclick="ConnectedLabUI.setRecvFilter('all')">All (${inTransitCnt + verifyCnt})</button>
            <button type="button" class="btn btn-sm ${this._recvFilter === 'receive' ? 'btn-primary' : 'btn-secondary'}" onclick="ConnectedLabUI.setRecvFilter('receive')">1. Receive Sample (${inTransitCnt})</button>
            <button type="button" class="btn btn-sm ${this._recvFilter === 'verify' ? 'btn-primary' : 'btn-secondary'}" onclick="ConnectedLabUI.setRecvFilter('verify')">2. Check Sample (${verifyCnt})</button>
          ` : `<span class="secondary-info">Showing <strong>${list.length}</strong> sample(s)</span>`}
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex:1; max-width:340px;">
          <input type="search" data-nav-safe="true" class="form-control" placeholder="Search order ID, barcode, patient, test..." value="${SharedLabFlow.esc(this._search || "")}" oninput="ConnectedLabUI.setSampleSearch(this.value)">
        </div>
      </div>

      ${selectedOrder ? `
        <div style="background:#F9FAFB; border:1px solid #D1D5DB; border-left:4px solid #111827; border-radius:7px; padding:10px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
          <div style="font-size:12.5px;">
            <strong>Selected Order:</strong> <span class="mono-code">${SharedLabFlow.esc(selectedOrder.id)}</span> &bull;
            <strong>${SharedLabFlow.esc(selectedOrder.patientName)}</strong> (${SharedLabFlow.esc(selectedOrder.mrn)}) &bull;
            ${SharedLabFlow.esc(selectedOrder.testName)} &bull;
            Barcode: <span class="mono-code">${SharedLabFlow.esc(selectedOrder.barcode)}</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${SharedLabFlow.esc(selectedOrder.id)}', true)"><i data-lucide="printer"></i> ${selectedOrder.collectedAt || selectedOrder.recollectCount > 0 ? "Reprint Label" : "Print Sample Label"}</button>
            <button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${SharedLabFlow.esc(selectedOrder.id)}')"><i data-lucide="arrow-right"></i> Open Order</button>
          </div>
        </div>
      ` : ""}

      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div class="portal-card-title">
              <i data-lucide="${icon}"></i>
              <span>${title} (${list.length})</span>
            </div>
            <div class="secondary-info" style="margin-top:2px;">${subtitle}</div>
          </div>
        </div>
        <div class="portal-card-body p-0">
          ${this._renderConnectedTable(list, subTab, emptyMsg)}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // 3. INCOMING LAB ORDERS & WORK QUEUE PANEL
  // =========================================================================
  _mountOrdersPanel(tabBody, mode) {
    const orders = SharedLabFlow.getOrders();
    const list = mode === "workqueue"
      ? [...orders].filter(o => o.orderStatus !== "Published").sort((a, b) => (a.priority === "STAT" ? -1 : 1) - (b.priority === "STAT" ? -1 : 1))
      : orders;

    let host = document.getElementById("connectedOrdersHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "connectedOrdersHost";
      tabBody.prepend(host);
    }

    host.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <div class="portal-card-title">
              <i data-lucide="git-branch"></i>
              <span>${mode === "workqueue" ? "Connected Active Work Queue" : "Incoming Doctor Lab Orders (IPD Nurse + OPD Lab Tech)"} (${list.length})</span>
            </div>
            <div class="secondary-info">Live order synchronization across Doctor &rarr; Nurse (IPD) / Lab Technician (OPD)</div>
          </div>
        </div>
        <div class="portal-card-body p-0">
          ${this._renderConnectedTable(list, "orders", "No connected lab orders.")}
        </div>
      </div>
    `;
  },

  // =========================================================================
  // 4. TEST PROCESSING, RESULT ENTRY & RESULT VERIFICATION PANELS
  // =========================================================================
  _mountTestingPanel(tabBody, activeTab) {
    const orders = SharedLabFlow.getOrders();
    let list = [];
    let title = "";
    let emptyMsg = "";

    if (activeTab === "processing") {
      list = orders.filter(o => o.orderStatus === "Processing");
      title = "Connected Test Processing Bench Queue";
      emptyMsg = "No connected orders currently in Processing. Receive & verify an IPD specimen or directly collect an OPD specimen.";
    } else if (activeTab === "entry") {
      list = orders.filter(o => o.orderStatus === "Processing" || o.orderStatus === "Result Entered");
      title = "Connected Result Entry Queue";
      emptyMsg = "No Processing orders awaiting result entry.";
    } else {
      list = orders.filter(o => o.orderStatus === "Awaiting Verification" || o.orderStatus === "Verified");
      title = "Connected Authorized Result Verification Queue";
      emptyMsg = "No results currently awaiting Pathologist Verification.";
    }

    let host = document.getElementById("connectedTestingHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "connectedTestingHost";
      tabBody.prepend(host);
    }

    host.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="microscope"></i>
            <span>${title} (${list.length})</span>
          </div>
          <span class="secondary-info">Live Flow A (IPD Verified) + Flow B (OPD Direct Collection)</span>
        </div>
        <div class="portal-card-body p-0">
          ${this._renderConnectedTable(list, activeTab, emptyMsg)}
        </div>
      </div>
    `;
  },

  // =========================================================================
  // 5. FINAL REPORTS & CRITICAL RESULTS PANELS
  // =========================================================================
  _mountFinalReportsPanel(tabBody) {
    const published = SharedLabFlow.getOrders().filter(o => o.orderStatus === "Published");
    let host = document.getElementById("connectedFinalReportsHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "connectedFinalReportsHost";
      tabBody.prepend(host);
    }

    host.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="file-check-2"></i>
            <span>Published Connected Reports — Available in Doctor &amp; Nurse Portals (${published.length})</span>
          </div>
          <span class="secondary-info">Digitally verified &amp; published</span>
        </div>
        <div class="portal-card-body p-0">
          ${this._renderConnectedTable(published, "published", "No published reports yet. Verify and publish a result to display it here and in Nurse/Doctor portals.")}
        </div>
      </div>
    `;
  },

  _mountCriticalPanel(hostParent) {
    const crits = SharedLabFlow.getOrders().filter(o => o.isCritical);
    let host = document.getElementById("connectedCriticalHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "connectedCriticalHost";
      hostParent.prepend(host);
    }

    host.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px; border-left:4px solid #DC2626;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title" style="color:#991B1B;">
            <i data-lucide="siren"></i>
            <span>Connected Critical Results Escalation Queue (${crits.length})</span>
          </div>
          <span class="secondary-info">Immediate ordering physician notification required</span>
        </div>
        <div class="portal-card-body p-0">
          ${this._renderConnectedTable(crits, "critical", "No critical values flagged in Shared Lab Flow.")}
        </div>
      </div>
    `;
  },

  // =========================================================================
  // UNIFIED CONNECTED TABLE RENDERER
  // =========================================================================
  _renderConnectedTable(list, context, emptyMsg) {
    if (!list.length) {
      return `<div style="padding:28px; text-align:center; color:var(--text-muted); font-size:13px;">${SharedLabFlow.esc(emptyMsg)}</div>`;
    }

    return `
      <div class="table-responsive">
        <table class="portal-table data-table">
          <thead>
            <tr>
              <th>Order &amp; Barcode</th>
              <th>Flow / Collector</th>
              <th>Patient &amp; Test</th>
              <th>Order Status</th>
              <th>Sample Status</th>
              <th class="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(o => {
              const id = SharedLabFlow.esc(o.id);
              const caps = this._getRoleCaps();
              const isCrit = o.priority === "STAT" || o.isCritical || o.sampleStatus === "Recollection Required";
              let cta = `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">Open Order</button>`;

              if (o.careSetting === "OPD" && (o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered")) {
                cta = `<button type="button" class="btn btn-sm btn-primary" onclick="ConnectedLabUI.selectSampleOrder('${id}'); ConnectedLabUI.openOpdCollectModal('${id}')"><i data-lucide="syringe"></i> Collect Sample</button>`;
              } else if (o.orderStatus === "In Transit" || o.sampleStatus === "Sent to Lab") {
                cta = `<button type="button" class="btn btn-sm btn-primary" onclick="ConnectedLabUI.selectSampleOrder('${id}'); ConnectedLabUI.openReceiveModal('${id}')"><i data-lucide="package-check"></i> Receive Sample</button>`;
              } else if (o.orderStatus === "Received" || o.sampleStatus === "Received" || (o.careSetting === "OPD" && o.sampleStatus === "Collected")) {
                cta = `<button type="button" class="btn btn-sm btn-primary" onclick="ConnectedLabUI.selectSampleOrder('${id}'); ConnectedLabUI.openVerifySampleModal('${id}')"><i data-lucide="shield-check"></i> Check Sample</button>`;
              } else if (o.orderStatus === "Processing") {
                cta = caps.canProcess
                  ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="file-edit"></i> Enter Results</button>`
                  : `<span class="badge-tag" title="Medical Lab Scientist or Pathologist required for result entry">In Testing</span>`;
              } else if (o.orderStatus === "Result Entered") {
                cta = caps.canProcess
                  ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="send"></i> Submit for Review</button>`
                  : `<span class="badge-tag">Awaiting MLS Submit</span>`;
              } else if (o.orderStatus === "Awaiting Verification" || o.orderStatus === "Verified") {
                cta = caps.canVerify
                  ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="check-circle-2"></i> Review Results</button>`
                  : `<span class="badge-tag" title="Authorized Pathologist signature required">Pathologist Review Pending</span>`;
              } else if (o.orderStatus === "Published") {
                cta = `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="file-text"></i> View Report</button>`;
              }

              const isSelected = this._selectedOrderId === o.id;
              return `
                <tr class="${isCrit ? "critical-row-highlight" : ""}" style="${isSelected ? "background:#F3F4F6; outline:1px solid #9CA3AF;" : ""}" data-order-id="${id}">
                  <td>
                    <div class="mono-code" style="font-weight:700; color:#111827;">${id}</div>
                    <div class="mono-code secondary-info">${SharedLabFlow.esc(o.barcode)}</div>
                    <div class="secondary-info">${SharedLabFlow.esc(o.priority)} &bull; ${SharedLabFlow.esc(o.orderedAt)}</div>
                  </td>
                  <td>
                    <span class="badge-tag" style="font-weight:700;">${o.careSetting === "IPD" ? "IPD" : "OPD"}</span>
                    <div class="secondary-info" style="margin-top:3px;">Collector: <strong>${SharedLabFlow.esc(o.assignedCollector)}</strong></div>
                    ${o.careSetting === "OPD" && o.sampleStatus === "Collected" ? `<div class="secondary-info" style="color:#166534;">Direct Lab Draw &bull; Ready to Verify</div>` : ""}
                  </td>
                  <td>
                    <div style="font-weight:600; color:#111827;">${SharedLabFlow.esc(o.patientName)} <span class="mono-code secondary-info">(${SharedLabFlow.esc(o.mrn)})</span></div>
                    <div style="font-size:12.5px; font-weight:500;">${SharedLabFlow.esc(o.testName)}</div>
                    <div class="secondary-info">${SharedLabFlow.esc(o.sampleType)} ${o.resultValue ? ` &bull; <strong>Result: ${SharedLabFlow.esc(o.resultValue)}</strong>` : ""}</div>
                  </td>
                  <td>
                    ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
                    ${o.canisterCode && o.orderStatus === "In Transit" ? `<div class="secondary-info" style="margin-top:3px;">${SharedLabFlow.esc(o.transportMethod)} (${SharedLabFlow.esc(o.canisterCode)})</div>` : ""}
                  </td>
                  <td>
                    ${SharedLabFlow.renderStatusPill(o.sampleStatus, "sample")}
                    ${o.rejectionReason ? `<div class="secondary-info" style="color:#991B1B; margin-top:3px;">${SharedLabFlow.esc(o.rejectionReason)}</div>` : ""}
                  </td>
                  <td class="text-right" style="white-space:nowrap;">
                    <div class="lab-row-actions">
                      ${cta}
                      ${o.isCritical && !o.criticalAcknowledged ? `<button type="button" class="btn btn-sm btn-critical" onclick="ConnectedLabUI.ackCriticalAction('${id}')">Acknowledge Critical Result</button>` : ""}
                      <button type="button" class="btn btn-sm btn-secondary" title="Print / Reprint Sample Label" onclick="ConnectedLabUI.selectSampleOrder('${id}'); ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="qr-code"></i></button>
                      <button type="button" class="btn btn-sm btn-secondary" title="Open Order Workspace" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="eye"></i></button>
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  // =========================================================================
  // INTERACTIVE WORKFLOW MODALS
  // =========================================================================
  openOpdCollectModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    this._selectedOrderId = o.id;
    const tech = this._getCurrentTechName();
    App.openModal(
      `Collect Sample (OPD) — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px; color:#374151;">
            <strong>Steps:</strong> Verify Patient &rarr; Collect Sample &rarr; Print Sample Label &rarr; Check Sample &rarr; Start Testing (no duplicate receiving needed).
          </div>
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; DOB: <strong>${SharedLabFlow.esc(o.patientDob)}</strong></div>
            <div><strong>Requested Test:</strong> ${SharedLabFlow.esc(o.testName)} ${o.fastingRequired ? `<span class="badge-tag" style="margin-left:6px; background:#FEF3C7; color:#92400E;">Fasting Required</span>` : ""}</div>
            <div><strong>Required Sample:</strong> ${SharedLabFlow.esc(o.sampleType)} (${SharedLabFlow.esc(o.tubeType)}) &bull; <strong>Consent:</strong> ${SharedLabFlow.esc(o.consentStatus || "Verified")}</div>
          </div>
          ${o.consentStatus === "Denied" ? `<div style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; margin-bottom:10px; font-weight:600;">Consent denied — update patient consent before collecting this sample.</div>` : ""}
          <div style="font-weight:700; margin-bottom:6px;">Required Patient &amp; Sample Checks:</div>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:8px;">
            <input type="checkbox" id="opdIdCheckName">
            <span>Confirmed Patient Name (<strong>${SharedLabFlow.esc(o.patientName)}</strong>) &amp; MRN (<code>${SharedLabFlow.esc(o.mrn)}</code>)</span>
          </label>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:8px;">
            <input type="checkbox" id="opdIdCheckDob">
            <span>Confirmed Date of Birth (<strong>${SharedLabFlow.esc(o.patientDob)}</strong>) &amp; Test Match</span>
          </label>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:8px;">
            <input type="checkbox" id="opdSpecimenCheck">
            <span>Correct Tube / Container Selected (${SharedLabFlow.esc(o.tubeType)})</span>
          </label>
          ${o.fastingRequired ? `
            <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:8px;">
              <input type="checkbox" id="opdFastingCheck">
              <span>Confirmed Patient Fasting (8–12 hrs)</span>
            </label>
          ` : ""}
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:12px;">
            <input type="checkbox" id="opdConsentCheck">
            <span>Confirmed Patient Consent for Sample Collection</span>
          </label>
          <div class="form-row">
            <div class="form-group">
              <label>Collection Site</label>
              <input type="text" id="opdCollectSite" class="form-control" value="Right median cubital vein">
            </div>
            <div class="form-group">
              <label>Sample Barcode</label>
              <input type="text" class="form-control mono-code" value="${SharedLabFlow.esc(o.barcode)}" disabled>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label>Collected By</label>
            <input type="text" id="opdCollectTech" class="form-control" value="${SharedLabFlow.esc(tech)}" readonly>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="printer"></i> Print Sample Label</button>
        <button class="btn btn-primary" ${o.consentStatus === "Denied" ? "disabled" : ""} onclick="ConnectedLabUI.confirmOpdCollect('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="check-circle"></i> Collect Sample &amp; Print Label
        </button>
      `,
      { onRestore: () => ConnectedLabUI.openOpdCollectModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmOpdCollect(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    const dobVerified = Boolean(document.getElementById("opdIdCheckDob")?.checked);
    const mrnVerified = Boolean(document.getElementById("opdIdCheckName")?.checked);
    const specimenConfirmed = Boolean(document.getElementById("opdSpecimenCheck")?.checked);
    const fastingChecked = o && o.fastingRequired ? Boolean(document.getElementById("opdFastingCheck")?.checked) : true;
    const consentVerified = Boolean(document.getElementById("opdConsentCheck")?.checked);
    const site = document.getElementById("opdCollectSite")?.value.trim() || "Right median cubital vein";
    const techName = this._getCurrentTechName();

    const res = SharedLabFlow.labCollectOpdSample(orderId, { techName, dobVerified, mrnVerified, consentVerified, fastingChecked, specimenConfirmed, site });
    if (!res.ok) {
      App.showToast("Check Required", res.error, "error");
      return;
    }
    this._selectedOrderId = orderId;
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    App.showToast("Sample Collected", `${res.order.barcode} collected and ready for sample checks.`, "success");
    Navigation.navigateTo("samples", { tab: "receiving" });
    this.openBarcodeModal(orderId, false);
  },

  openReceiveModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    this._selectedOrderId = o.id;
    const tech = this._getCurrentTechName();
    App.openModal(
      `Receive Sample — ${o.barcode}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; Ward: ${SharedLabFlow.esc(o.wardOrClinic)}</div>
            <div><strong>Sent By Nurse:</strong> ${SharedLabFlow.esc(o.sentToLabBy || o.collectedBy)} at ${SharedLabFlow.esc(o.sentToLabAt)}</div>
            <div><strong>Transport:</strong> ${SharedLabFlow.esc(o.transportMethod)} (${SharedLabFlow.esc(o.canisterCode || "-")})</div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Received By</label>
              <input type="text" id="recTechName" class="form-control" value="${SharedLabFlow.esc(tech)}" readonly>
            </div>
            <div class="form-group">
              <label>Receiving Bench / Rack</label>
              <input type="text" id="recStorageLoc" class="form-control" value="Central Intake Rack R1 · Bay 04">
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="ConnectedLabUI.confirmReceive('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="package-check"></i> Confirm Receipt &amp; Check Sample
        </button>
      `,
      { onRestore: () => ConnectedLabUI.openReceiveModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmReceive(orderId) {
    const techName = this._getCurrentTechName();
    const storageLocation = document.getElementById("recStorageLoc")?.value.trim() || "Central Intake Rack R1";
    const res = SharedLabFlow.labReceiveSample(orderId, { techName, storageLocation });
    if (!res.ok) {
      App.showToast("Cannot Receive Sample", res.error, "error");
      return;
    }
    this._selectedOrderId = orderId;
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    App.showToast("Sample Received", `${res.order.barcode} received. Continue to sample check.`, "success");
    Navigation.navigateTo("samples", { tab: "receiving" });
    this.openVerifySampleModal(orderId);
  },

  openVerifySampleModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    this._selectedOrderId = o.id;
    const tech = this._getCurrentTechName();
    App.openModal(
      `Check Sample — ${o.barcode}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; DOB: <strong>${SharedLabFlow.esc(o.patientDob)}</strong></div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)} (${SharedLabFlow.esc(o.careSetting)})</div>
            <div><strong>Sample Type:</strong> ${SharedLabFlow.esc(o.sampleType)} &bull; <strong>Volume:</strong> ${SharedLabFlow.esc(o.collectedVolume || "5.0 mL")}</div>
            <div><strong>Barcode:</strong> <code>${SharedLabFlow.esc(o.barcode)}</code> &bull; <strong>Location:</strong> ${SharedLabFlow.esc(o.storageLocation)}</div>
          </div>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:8px;">
            <input type="checkbox" id="verifyPatientCheck">
            <span>Confirmed patient name, ID, and sample barcode match</span>
          </label>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-bottom:12px;">
            <input type="checkbox" id="verifySpecimenCheck">
            <span>Sample condition is acceptable (correct tube, enough sample, no clots or hemolysis)</span>
          </label>
          <div class="form-group">
            <label>Decision</label>
            <select id="verifyDecision" class="form-control" onchange="document.getElementById('verifyRejectBox').style.display = this.value === 'Reject' ? 'block' : 'none';">
              <option value="Accept">Accept Sample &rarr; Start Testing</option>
              <option value="Reject">Reject Sample &rarr; Request Recollection</option>
            </select>
          </div>
          <div id="verifyRejectBox" style="display:none; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div class="form-group">
              <label>Rejection Reason *</label>
              <select id="verifyRejectReason" class="form-control">
                ${SharedLabFlow.REJECTION_REASONS.map(r => `<option value="${SharedLabFlow.esc(r)}">${SharedLabFlow.esc(r)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Recollection Instructions</label>
              <textarea id="verifyRejectNotes" class="form-control" placeholder="e.g., Sample hemolyzed; please collect a fresh sample."></textarea>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Checked By</label>
              <input type="text" id="verifyTechName" class="form-control" value="${SharedLabFlow.esc(tech)}" readonly>
            </div>
            <div class="form-group">
              <label>Analyzer (if Accepted)</label>
              <input type="text" id="verifyAnalyzer" class="form-control" value="Cobas c503 / Sysmex XN-1000">
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="printer"></i> Reprint Label</button>
        <button class="btn btn-primary" onclick="ConnectedLabUI.confirmVerifySample('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="check-circle"></i> Confirm Decision
        </button>
      `,
      { onRestore: () => ConnectedLabUI.openVerifySampleModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmVerifySample(orderId) {
    const decision = document.getElementById("verifyDecision")?.value || "Accept";
    const patientConfirmed = Boolean(document.getElementById("verifyPatientCheck")?.checked);
    const specimenConfirmed = Boolean(document.getElementById("verifySpecimenCheck")?.checked);
    const techName = this._getCurrentTechName();
    const rejectionReason = document.getElementById("verifyRejectReason")?.value || "";
    const rejectionNotes = document.getElementById("verifyRejectNotes")?.value.trim() || "";
    const analyzer = document.getElementById("verifyAnalyzer")?.value.trim() || "Cobas c503";

    const res = SharedLabFlow.labVerifySample(orderId, {
      techName,
      decision,
      patientConfirmed,
      specimenConfirmed,
      rejectionReason,
      rejectionNotes,
      requireRecollection: true,
      analyzer
    });
    if (!res.ok) {
      App.showToast("Check Required", res.error, "error");
      return;
    }
    this._selectedOrderId = orderId;
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    if (decision === "Accept") {
      App.showToast("Sample Accepted", `${res.order.barcode} sent to Testing.`, "success");
      if (window.OrdersSamplesModule) {
        OrdersSamplesModule.openOrderWorkspace(orderId);
      } else {
        Navigation.navigateTo("testing-results", { tab: "processing" });
      }
    } else {
      App.showToast("Sample Rejected", `${res.order.id} moved to Rejection & Recollection.`, "danger");
      Navigation.navigateTo("samples", { tab: "rejections" });
    }
  },

  _evalConnectedAnalyteFlag(a, val) {
    const raw = String(val == null ? "" : val).trim();
    if (!raw) return "Pending";
    if (a.mode === "qualitative") {
      const low = raw.toLowerCase();
      if (["positive", "reactive", "detected", "critical"].some(k => low.includes(k))) return "Abnormal (Text)";
      return "Normal (Text)";
    }
    const num = Number(raw);
    if (Number.isNaN(num)) return "Invalid Number";
    if (a.critHigh != null && a.critHigh >= 0 && num > a.critHigh) return "Critical High";
    if (a.critLow != null && a.critLow >= 0 && num < a.critLow) return "Critical Low";
    if (a.refMax != null && num > a.refMax) return "High";
    if (a.refMin != null && num < a.refMin) return "Low";
    return "Normal";
  },

  onConnAnalyteInput(idx, val) {
    const rows = this._modalAnalytes || [];
    const a = rows[idx];
    if (!a) return;
    a.value = val;
    a.flag = this._evalConnectedAnalyteFlag(a, val);
    const cell = document.getElementById(`connAnalyteFlag_${idx}`);
    if (cell) {
      cell.innerHTML = `<span class="badge-tag" style="font-size:11px; ${String(a.flag).includes('Critical') ? 'background:#FEE2E2;color:#991B1B;' : String(a.flag).includes('Invalid') ? 'background:#FEF3C7;color:#92400E;' : ''}">${SharedLabFlow.esc(a.flag)}</span>`;
    }
  },

  openResultEntryModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const caps = this._getRoleCaps();
    if (!caps.canProcess) {
      App.showToast("Role Restriction", "Phlebotomy staff cannot enter test results or change Quality Control (QC).", "warning");
      return;
    }
    const tech = this._getCurrentTechName();
    const catalogue = window.DataStore ? (DataStore.get().testCatalogue || []) : [];
    const analytes = SharedLabFlow.resolveAnalytesForOrder(o, catalogue);
    this._modalAnalytes = analytes;
    const priorSamePatient = (SharedLabFlow.getOrders() || []).filter(p => p.id !== o.id && p.mrn === o.mrn && p.resultValue).slice(0, 1)[0];
    App.openModal(
      `Enter Test Results — ${o.testName} (${o.id})`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
              <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; Barcode: <code>${SharedLabFlow.esc(o.barcode)}</code></div>
              <span class="badge-tag" style="background:${o.qcPassed ? "#DCFCE7" : "#FEF3C7"}; color:${o.qcPassed ? "#166534" : "#92400E"}; font-weight:700;">
                ${o.qcPassed ? "QC Passed" : "QC Pending"}
              </span>
            </div>
            <div><strong>Analyzer:</strong> ${SharedLabFlow.esc(o.analyzer || "Cobas c503")}</div>
            ${priorSamePatient ? `<div class="secondary-info" style="margin-top:4px;">Compare Previous Result (${SharedLabFlow.esc(priorSamePatient.testName)}): <strong>${SharedLabFlow.esc(priorSamePatient.resultValue)}</strong></div>` : ""}
          </div>
          <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:12px;">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Test / Analyte</th>
                  <th>Test Result</th>
                  <th>Unit</th>
                  <th>Reference Range</th>
                  <th>Result Status</th>
                </tr>
              </thead>
              <tbody>
                ${analytes.map((a, idx) => `
                  <tr>
                    <td><strong>${SharedLabFlow.esc(a.name)}</strong></td>
                    <td>
                      <input type="text" id="connAnalyteVal_${idx}" class="form-control mono-code" style="height:32px; min-width:110px;"
                             value="${SharedLabFlow.esc(a.value || "")}"
                             placeholder="${a.mode === "qualitative" ? "e.g., Negative" : "Enter number..."}"
                             oninput="ConnectedLabUI.onConnAnalyteInput(${idx}, this.value)">
                    </td>
                    <td class="mono-code secondary-info">${SharedLabFlow.esc(a.unit || "—")}</td>
                    <td class="mono-code secondary-info">${SharedLabFlow.esc(a.refRange || "—")}</td>
                    <td id="connAnalyteFlag_${idx}"><span class="badge-tag" style="font-size:11px;">${SharedLabFlow.esc(a.flag || "Pending")}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:10px 12px; margin-bottom:12px;">
            <label class="checkbox-label" style="display:flex; align-items:center; gap:8px; margin:0; font-weight:600;">
              <input type="checkbox" id="entryQcPassedCheck" ${o.qcPassed ? "checked" : ""}>
              <span>Quality Control (QC) Passed for This Run</span>
            </label>
          </div>
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0;">
              <label>Entered By</label>
              <input type="text" id="entryTechName" class="form-control" value="${SharedLabFlow.esc(tech)}" readonly>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label>Result Notes (Optional)</label>
              <input type="text" id="entryNotes" class="form-control" value="${SharedLabFlow.esc(o.resultNotes || "")}" placeholder="Optional note or comparison check...">
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-secondary" onclick="ConnectedLabUI.confirmResultEntry('${SharedLabFlow.esc(o.id)}', false)"><i data-lucide="save"></i> Save Draft</button>
        <button class="btn btn-primary" onclick="ConnectedLabUI.confirmResultEntry('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="send"></i> Submit for Review</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmResultEntry(orderId, submitForVerification = true) {
    const caps = this._getRoleCaps();
    if (!caps.canProcess) {
      App.showToast("Role Restriction", "Phlebotomy staff cannot enter test results.", "warning");
      return;
    }
    const analytes = (this._modalAnalytes || []).map((a, idx) => {
      const val = document.getElementById(`connAnalyteVal_${idx}`)?.value?.trim() || "";
      const flag = this._evalConnectedAnalyteFlag(a, val);
      return { ...a, value: val, flag };
    });
    const techName = this._getCurrentTechName();
    const qcPassed = Boolean(document.getElementById("entryQcPassedCheck")?.checked);
    const clinicalNotes = document.getElementById("entryNotes")?.value.trim() || "";

    const res = SharedLabFlow.labEnterResult(orderId, {
      techName,
      analytes,
      clinicalNotes,
      qcPassed,
      submitForVerification: Boolean(submitForVerification)
    });
    if (!res.ok) {
      App.showToast("Check Required", res.error, "error");
      return;
    }
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    if (res.order.isCritical && window.App && App.playCriticalAlarm) App.playCriticalAlarm();
    App.showToast(
      submitForVerification ? "Submitted for Review" : "Draft Saved",
      `${res.order.id} updated.`,
      res.order.isCritical ? "danger" : "success"
    );
    if (submitForVerification) {
      Navigation.navigateTo("testing-results", { tab: "verification" });
    } else {
      Navigation.refresh();
    }
  },

  submitForVerifyAction(orderId) {
    const caps = this._getRoleCaps();
    if (!caps.canProcess) {
      App.showToast("Role Restriction", "Authorized laboratory staff required to submit results.", "warning");
      return;
    }
    const res = SharedLabFlow.labSubmitForVerification(orderId, { techName: this._getCurrentTechName() });
    if (!res.ok) {
      App.showToast("Cannot Submit", res.error, "error");
      return;
    }
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.showToast("Submitted for Review", `${orderId} is now waiting for Pathologist review.`, "success");
    Navigation.navigateTo("testing-results", { tab: "verification" });
  },

  openResultVerificationModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const caps = this._getRoleCaps();
    if (!caps.canVerify) {
      App.showToast("Pathologist Review Required", "Only a Pathologist can approve and publish lab reports.", "warning");
      return;
    }
    const verifier = this._getCurrentTechName();
    App.openModal(
      `Review & Publish Report — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.6;">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:12px; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
              <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; Doctor: ${SharedLabFlow.esc(o.orderedBy)}</div>
              <span class="badge-tag" style="background:${o.qcPassed ? "#DCFCE7" : "#FEE2E2"}; color:${o.qcPassed ? "#166534" : "#991B1B"}; font-weight:700;">
                ${o.qcPassed ? "QC Passed" : "QC Not Passed"}
              </span>
            </div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)}</div>
            <div style="margin-top:6px; font-size:14px;">
              <strong>Test Result:</strong> <span style="color:${o.isCritical ? "#B91C1C" : "#111827"}; font-weight:700;">${SharedLabFlow.esc(o.resultValue)}</span>
              <span class="badge-tag" style="margin-left:6px;">${SharedLabFlow.esc(o.resultFlag)}</span>
            </div>
            <div class="secondary-info">Reference Range: ${SharedLabFlow.esc(o.refRange)} &bull; Entered By: ${SharedLabFlow.esc(o.enteredBy)}</div>
          </div>
          ${!o.qcPassed ? `<div style="background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:8px 10px; border-radius:6px; margin-bottom:10px; font-weight:600;">Quality Control (QC) has not passed. This report cannot be approved until QC passes or the result is returned.</div>` : ""}
          <div class="form-group">
            <label>Verified By</label>
            <input type="text" id="verifySignatory" class="form-control" value="${SharedLabFlow.esc(verifier)}" readonly>
          </div>
          <div class="form-group">
            <label>Decision</label>
            <select id="verifyActionSelect" class="form-control">
              <option value="verify_publish">Approve &amp; Publish Report</option>
              <option value="verify">Approve Result Only (Hold Report)</option>
              <option value="return">Return for Correction</option>
            </select>
          </div>
          <label class="checkbox-label" style="display:flex; gap:8px; margin-top:10px; font-weight:600;">
            <input type="checkbox" id="connVerifyAttestCheck">
            <span>I confirm I have reviewed the results, Quality Control (QC) status, and critical alerts for this patient.</span>
          </label>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="ConnectedLabUI.confirmResultVerify('${SharedLabFlow.esc(o.id)}')">
          <i data-lucide="shield-check"></i> Approve &amp; Publish
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmResultVerify(orderId) {
    const caps = this._getRoleCaps();
    if (!caps.canVerify) {
      App.showToast("Role Restriction", "Only an authorized Pathologist can verify or publish diagnostic reports.", "warning");
      return;
    }
    const verifierName = this._getCurrentTechName();
    const action = document.getElementById("verifyActionSelect")?.value || "verify_publish";
    const attestConfirmed = Boolean(document.getElementById("connVerifyAttestCheck")?.checked);
    const res = SharedLabFlow.labVerifyResult(orderId, { verifierName, action, attestConfirmed, canVerify: caps.canVerify });
    if (!res.ok) {
      App.showToast("Cannot Publish Report", res.error, "error");
      return;
    }
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    App.showToast(
      action === "return" ? "Returned for Correction" : action === "verify" ? "Results Approved" : "Report published successfully",
      action === "verify_publish"
        ? `Final report for ${res.order.id} is ready to view in the patient's record.`
        : `${res.order.id} updated (${res.order.orderStatus}).`,
      "success"
    );
    Navigation.refresh();
  },

  ackCriticalAction(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    App.openModal(
      `Critical Value Callback & Read-Back — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:8px; padding:12px; margin-bottom:12px; color:#991B1B;">
            <div><strong>CRITICAL VALUE:</strong> ${SharedLabFlow.esc(o.testName)} = <strong>${SharedLabFlow.esc(o.resultValue)}</strong> (${SharedLabFlow.esc(o.resultFlag)})</div>
            <div>Patient: <strong>${SharedLabFlow.esc(o.patientName)}</strong> (${SharedLabFlow.esc(o.mrn)})</div>
          </div>
          <div class="form-group">
            <label>Physician / Provider Notified *</label>
            <input type="text" id="connCritRecipient" class="form-control" value="${SharedLabFlow.esc(o.orderedBy || "")}">
          </div>
          <div class="form-group">
            <label>Callback Read-Back Notes</label>
            <input type="text" id="connCritNotes" class="form-control" placeholder="Record read-back confirmation and time spoken...">
          </div>
          <label class="checkbox-label" style="display:flex; gap:8px; font-weight:600;">
            <input type="checkbox" id="connCritReadBackCheck">
            <span>Confirmed verbal critical value notification and read-back verification with the receiving provider.</span>
          </label>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="ConnectedLabUI.confirmCriticalAck('${SharedLabFlow.esc(o.id)}')">Log Critical Callback</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmCriticalAck(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const recipient = document.getElementById("connCritRecipient")?.value.trim();
    const readBack = Boolean(document.getElementById("connCritReadBackCheck")?.checked);
    const notes = document.getElementById("connCritNotes")?.value.trim() || "Confirmed critical value read-back";
    if (!recipient || !readBack) {
      App.showToast("Read-Back Required", "Enter receiving provider and confirm verbal read-back before logging.", "warning");
      return;
    }
    SharedLabFlow.labAcknowledgeCritical(orderId, {
      techName: this._getCurrentTechName(),
      notifiedDoctor: recipient,
      notes
    });
    App.closeModal();
    App.showToast("Critical Result Acknowledged", `Doctor callback logged with ${recipient} for ${o.id}.`, "success");
    this.enhancePage(Navigation.currentPage, Navigation.currentParams);
  },

  openBarcodeModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    this._selectedOrderId = o.id;
    const isCollectedOpd = o.careSetting === "OPD" && o.sampleStatus === "Collected";
    App.openModal(
      `Specimen Barcode & Label — ${o.barcode}`,
      `
        <div style="border:2px solid #111827; border-radius:10px; padding:14px; background:#FFFFFF; max-width:440px; margin:0 auto;">
          <div style="display:flex; justify-content:space-between; border-bottom:1px solid #E5E7EB; padding-bottom:8px; margin-bottom:10px;">
            <div>
              <div style="font-size:10px; font-weight:700; color:#6B7280;">${SharedLabFlow.esc(o.facility)} · ${SharedLabFlow.esc(o.careSetting)}</div>
              <div style="font-size:15px; font-weight:700;">${SharedLabFlow.esc(o.patientName)}</div>
              <div class="mono-code" style="font-size:11px;">${SharedLabFlow.esc(o.mrn)} · DOB ${SharedLabFlow.esc(o.patientDob)}</div>
            </div>
            <span class="badge-tag">${SharedLabFlow.esc(o.priority)}</span>
          </div>
          <div style="font-size:12px; margin-bottom:10px;">
            <div><strong>Order:</strong> <code>${SharedLabFlow.esc(o.id)}</code> &bull; <strong>Collector:</strong> ${SharedLabFlow.esc(o.assignedCollector)}</div>
            <div><strong>Test:</strong> ${SharedLabFlow.esc(o.testName)}</div>
            <div><strong>Sample:</strong> ${SharedLabFlow.esc(o.tubeType)}</div>
          </div>
          <div style="display:flex; gap:10px; align-items:center; border:1px solid #E5E7EB; border-radius:6px; padding:8px; background:#FAFAFA;">
            <div style="flex:1; text-align:center;">
              ${SharedLabFlow.renderBarcodeSvg(o.barcode)}
              <div class="mono-code" style="font-weight:700; margin-top:4px;">${SharedLabFlow.esc(o.barcode)}</div>
            </div>
            <div style="border-left:1px solid #E5E7EB; padding-left:8px;">
              ${SharedLabFlow.renderQrSvg(`${o.barcode}|${o.id}|${o.mrn}`)}
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        ${isCollectedOpd ? `<button class="btn btn-secondary" onclick="App.closeModal(); ConnectedLabUI.openVerifySampleModal('${SharedLabFlow.esc(o.id)}')"><i data-lucide="shield-check"></i> Verify Specimen</button>` : ""}
        <button class="btn btn-primary" onclick="window.print()"><i data-lucide="printer"></i> ${o.collectedAt || o.recollectCount > 0 ? "Reprint Label" : "Print Label"}</button>
      `,
      { pushStep, onRestore: () => ConnectedLabUI.openBarcodeModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  openOrderDetailsModal(orderId, pushStep = false) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    this._selectedOrderId = o.id;
    App.openModal(
      `Connected Lab Order — ${o.id}`,
      `
        <div style="font-size:13px; line-height:1.55;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; flex-wrap:wrap; gap:8px;">
            <strong>${SharedLabFlow.esc(o.testName)}</strong>
            <div style="display:flex; gap:6px;">
              ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
              ${SharedLabFlow.renderStatusPill(o.sampleStatus, "sample")}
            </div>
          </div>
          <div style="margin-bottom:12px;">${SharedLabFlow.renderPipelineBar(o)}</div>
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)}) &bull; DOB ${SharedLabFlow.esc(o.patientDob)}</div>
            <div><strong>Care Setting:</strong> ${SharedLabFlow.esc(o.careSetting)} (${SharedLabFlow.esc(o.wardOrClinic)}) &bull; <strong>Doctor:</strong> ${SharedLabFlow.esc(o.orderedBy)}</div>
            <div><strong>Barcode:</strong> <code>${SharedLabFlow.esc(o.barcode)}</code> &bull; <strong>Tube:</strong> ${SharedLabFlow.esc(o.tubeType)}</div>
          </div>
          <div style="font-weight:700; margin-bottom:6px; font-size:12px;">Chain of Custody &amp; Lifecycle Timeline:</div>
          <div style="max-height:190px; overflow-y:auto; border:1px solid #E5E7EB; border-radius:6px; padding:8px 10px;">
            ${(o.timeline || []).map(t => `
              <div style="padding:5px 0; border-bottom:1px dashed #F3F4F6; font-size:11.5px;">
                <span class="mono-code" style="color:#6B7280;">${SharedLabFlow.esc(t.at)}</span> &bull;
                <strong>${SharedLabFlow.esc(t.actor)}:</strong> ${SharedLabFlow.esc(t.event)}
              </div>
            `).join("")}
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="ConnectedLabUI.openBarcodeModal('${SharedLabFlow.esc(o.id)}', true)"><i data-lucide="printer"></i> ${o.collectedAt || o.recollectCount > 0 ? "Reprint Label" : "Print Label"}</button>
      `,
      { pushStep, onRestore: () => ConnectedLabUI.openOrderDetailsModal(orderId) }
    );
    if (window.lucide) lucide.createIcons();
  },

  openDoctorReportModal(orderId) {
    const o = SharedLabFlow.getOrderById(orderId);
    if (!o) return;
    const rows = Array.isArray(o.analytes) && o.analytes.length > 0
      ? o.analytes.map(a => `
          <tr>
            <td><strong>${SharedLabFlow.esc(a.name)}</strong></td>
            <td style="font-weight:700; color:${String(a.flag || '').toLowerCase().includes('critical') ? '#B91C1C' : '#111827'};">${SharedLabFlow.esc(a.value || '—')} ${SharedLabFlow.esc(a.unit || '')}</td>
            <td>${SharedLabFlow.esc(a.refRange || '—')}</td>
            <td><span class="badge-tag">${SharedLabFlow.esc(a.flag || 'Pending')}</span></td>
          </tr>
        `).join("")
      : `
          <tr>
            <td><strong>${SharedLabFlow.esc(o.testName)}</strong></td>
            <td style="font-weight:700; color:${o.isCritical ? '#B91C1C' : '#111827'};">${SharedLabFlow.esc(o.resultValue)}</td>
            <td>${SharedLabFlow.esc(o.refRange)}</td>
            <td><span class="badge-tag">${SharedLabFlow.esc(o.resultFlag || 'Pending')}</span></td>
          </tr>
        `;
    App.openModal(
      `Final Lab Report — ${o.id}`,
      `
        <div style="border:1px solid #D1D5DB; border-radius:10px; padding:16px; background:#FFFFFF; font-size:13px; line-height:1.6;">
          <div style="display:flex; justify-content:space-between; border-bottom:2px solid #111827; padding-bottom:10px; margin-bottom:12px;">
            <div>
              <div style="font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase;">MEDORA HOSPITAL · FINAL LAB REPORT</div>
              <div style="font-size:16px; font-weight:700;">${SharedLabFlow.esc(o.testName)}</div>
              <div class="secondary-info">Doctor: <strong>${SharedLabFlow.esc(o.orderedBy)}</strong></div>
            </div>
            ${SharedLabFlow.renderStatusPill(o.orderStatus, "order")}
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; background:#F9FAFB; padding:10px; border-radius:6px; margin-bottom:12px; font-size:12px;">
            <div><strong>Patient:</strong> ${SharedLabFlow.esc(o.patientName)} (${SharedLabFlow.esc(o.mrn)})</div>
            <div><strong>Barcode:</strong> <code>${SharedLabFlow.esc(o.barcode)}</code></div>
            <div><strong>Collected:</strong> ${SharedLabFlow.esc(o.collectedAt)} (${SharedLabFlow.esc(o.collectedBy)})</div>
            <div><strong>Published:</strong> ${SharedLabFlow.esc(o.publishedAt)}</div>
          </div>
          <table class="portal-table" style="margin-bottom:12px;">
            <thead><tr><th>Test / Analyte</th><th>Test Result</th><th>Reference Range</th><th>Result Status</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          ${o.resultNotes ? `<div style="font-size:12px; margin-bottom:8px;"><strong>Result Notes:</strong> ${SharedLabFlow.esc(o.resultNotes)}</div>` : ""}
          <div style="font-size:12px; color:#374151; border-top:1px solid #E5E7EB; padding-top:8px;">
            <strong>Verified By:</strong> ${SharedLabFlow.esc(o.verifiedBy)} &bull; <strong>Entered By:</strong> ${SharedLabFlow.esc(o.enteredBy || o.assignedTech)}
            <div class="secondary-info" style="margin-top:4px;">Demo Note: This report will be available in the patient's medical record.</div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="window.print()"><i data-lucide="printer"></i> Print Report</button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  openSimulateDoctorOrderModal() {
    App.openModal(
      "Doctor Portal — Create Connected Lab Order",
      `
        <form id="labSimDocForm" onsubmit="ConnectedLabUI.submitDoctorOrder(event)">
          <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
            <strong>IPD Order (Flow A):</strong> Appears in Nurse Portal Lab Collection Tasks.<br>
            <strong>OPD Order (Flow B):</strong> Appears in Lab Portal Pending Collection (moves directly into Processing upon collection).
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Care Setting</label>
              <select id="labSimSetting" class="form-control">
                <option value="OPD">OPD Walk-in Patient (Flow B &rarr; Lab Direct)</option>
                <option value="IPD">IPD Ward Patient (Flow A &rarr; Nurse Collects)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Priority</label>
              <select id="labSimPriority" class="form-control">
                <option value="STAT">STAT</option>
                <option value="Urgent">Urgent</option>
                <option value="Routine">Routine</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Patient Name</label>
              <input type="text" id="labSimPatient" class="form-control" value="Ananya Verma" required>
            </div>
            <div class="form-group">
              <label>Ward / OPD Location</label>
              <input type="text" id="labSimLoc" class="form-control" value="OPD Phlebotomy Bay 2">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Test Name</label>
              <input type="text" id="labSimTest" class="form-control" value="D-Dimer Quantitative" required>
            </div>
            <div class="form-group">
              <label>Sample Type</label>
              <input type="text" id="labSimSample" class="form-control" value="Sodium Citrate Plasma (Light Blue Top)" required>
            </div>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('labSimDocForm').requestSubmit()">
          <i data-lucide="plus"></i> Submit Doctor Order
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  submitDoctorOrder(e) {
    e.preventDefault();
    const careSetting = document.getElementById("labSimSetting")?.value || "OPD";
    const priority = document.getElementById("labSimPriority")?.value || "Routine";
    const patientName = document.getElementById("labSimPatient")?.value.trim() || "Patient";
    const wardOrClinic = document.getElementById("labSimLoc")?.value.trim() || "";
    const testName = document.getElementById("labSimTest")?.value.trim() || "D-Dimer";
    const sampleType = document.getElementById("labSimSample")?.value.trim() || "Citrate Plasma";

    const res = SharedLabFlow.createDoctorOrder({
      patientName,
      careSetting,
      wardOrClinic: careSetting === "IPD" && wardOrClinic.includes("OPD") ? "Ward 2 · Bed 212-A" : wardOrClinic,
      testName,
      sampleType,
      tubeType: sampleType,
      priority
    });

    App.closeModal();
    App.showToast(
      "Doctor Lab Order Queued",
      careSetting === "IPD"
        ? `${res.order.id} routed to Nurse Portal Lab Collection Tasks.`
        : `${res.order.id} added to Lab OPD Pending Collection Queue.`,
      "success"
    );
    this.enhancePage(Navigation.currentPage, Navigation.currentParams);
  }
};

window.ConnectedLabUI = ConnectedLabUI;
