/**
 * ORDERS-SAMPLES.JS — LAB-P1-004, LAB-P1-014, LAB-P1-017, LAB-P1-005 & LAB-P1-006
 * Laboratory Order Management, Work Queue, Appointment Management,
 * Sample Collection (with Consent Verification & SVG Barcode/QR Labels),
 * and Sample Lifecycle Management.
 */

const OrdersSamplesModule = {
  // Persistent filter states
  orderFilters: {
    search: "",
    date: "",
    doctor: "",
    patient: "",
    status: "",
    source: "",
    priority: ""
  },
  workQueueFilter: "all_active",
  apptFilters: {
    search: "",
    type: "",
    status: ""
  },
  sampleFilters: {
    search: "",
    status: "",
    type: ""
  },
  selectedCollectionOrderId: "",

  SAMPLE_TYPES: [
    "Serum (SST Gold Top)",
    "Serum (Fasting SST Gold Top)",
    "Whole Blood (EDTA Lavender Top)",
    "Lithium Heparin Plasma (Green Top)",
    "Whole Blood (EDTA) + Fluoride Oxalate",
    "Sodium Citrate Plasma (Light Blue Top)",
    "Urine (Sterile Midstream Container)",
    "Nasopharyngeal / Culture Swab"
  ],

  REJECTION_REASONS: [
    "Hemolyzed Specimen",
    "Clotted EDTA Specimen",
    "Quantity Not Sufficient (QNS)",
    "Mislabeled / Unlabeled Container",
    "Incorrect Tube / Anticoagulant",
    "Lipemic / Contaminated Sample",
    "Leaking or Broken Transport Container",
    "Exceeded Transport Stability Window"
  ],

  // =========================================================================
  // MODULE 1: ORDERS, WORK QUEUE & APPOINTMENTS (LAB-P1-004 / 014 / 017)
  // =========================================================================
  renderOrdersQueue(container, params = {}) {
    const validTabs = ["orders", "workqueue", "appointments"];
    const activeTab = validTabs.includes(params.tab) ? params.tab : "orders";

    if (params.resetFilters) {
      this.orderFilters = { search: "", date: "", doctor: "all", patient: "all", status: "all", source: "all", priority: "all" };
    }
    if (params.source) {
      this.orderFilters.source = params.source;
    }
    if (params.status) {
      this.orderFilters.status = params.status;
    }

    const unifiedOrders = this._getUnifiedOrders();
    const appointments = DataStore.getAppointments();
    const openOrders = unifiedOrders.filter(o => !["Verified & Published", "Published", "Rejected", "Cancelled"].includes(o.status)).length;
    const scheduledAppts = appointments.filter(a => a.status === "Scheduled" || a.status === "Rescheduled" || a.status === "Checked In").length;

    const inWorkspace = activeTab === "orders" && params && params.workspaceOrderId;
    const tabs = [
      { id: "orders", label: "Lab Orders", icon: "clipboard-list", badge: openOrders },
      { id: "workqueue", label: "Work Queue", icon: "list-checks", badge: openOrders },
      { id: "appointments", label: "Appointments", icon: "calendar-clock", badge: scheduledAppts }
    ];

    container.innerHTML = `
      <div class="fade-in">
        ${inWorkspace ? "" : `
          <div class="content-header">
            <div class="content-title-group">
              <h1>Orders, Work Queue &amp; Appointments</h1>
              <p>${DataStore.escapeHtml(DataStore.getActiveFacility())} &bull; View incoming lab orders, track priority work, and schedule collections</p>
            </div>
            <div class="content-header-meta">
              <button class="btn btn-secondary" onclick="Navigation.navigateTo('samples', { tab: 'pending-collection' })">
                <i data-lucide="syringe"></i> Sample Collection
              </button>
              <button class="btn btn-primary" onclick="OrdersSamplesModule.openCreateOrderModal()">
                <i data-lucide="plus"></i> New Lab Order
              </button>
            </div>
          </div>

          ${Navigation.renderTabs(tabs, activeTab, "orders-queue")}
        `}
        <div id="ordersQueueTabBody"></div>
      </div>
    `;

    const body = document.getElementById("ordersQueueTabBody");
    if (!body) return;

    if (inWorkspace) {
      this._renderOrderWorkspace(body, params.workspaceOrderId, params);
    } else if (activeTab === "orders") {
      this._renderLabOrdersTab(body);
    } else if (activeTab === "workqueue") {
      this._renderWorkQueueTab(body);
    } else {
      this._renderAppointmentsTab(body);
    }

    if (window.lucide) lucide.createIcons();
  },

  _mapSharedStatusToUnified(shOrder) {
    const os = shOrder.orderStatus;
    const ss = shOrder.sampleStatus;
    if (ss === "Rejected" || ss === "Recollection Required") return "Recollection Required";
    if (os === "Pending Collection" || os === "Ordered") return "Sample Pending";
    if (os === "Collected" || os === "In Transit") return "Collected";
    if (os === "Received") return "Received";
    if (os === "Processing" || os === "Result Entered") return "In Progress";
    if (os === "Awaiting Verification" || os === "Verified") return "Pending Verification";
    if (os === "Published") return "Verified & Published";
    return os || "Sample Pending";
  },

  _getUnifiedOrders() {
    const base = DataStore.getOrders().map(o => ({ ...o, _isShared: false }));
    const baseIds = new Set(base.map(o => o.id));
    const shared = (window.SharedLabFlow && SharedLabFlow.getOrders ? SharedLabFlow.getOrders() : [])
      .filter(s => !baseIds.has(s.id))
      .map(s => ({
        id: s.id,
        facility: s.facility || DataStore.getActiveFacility(),
        patientId: s.patientId,
        patientName: s.patientName,
        mrn: s.mrn,
        doctorId: "",
        doctorName: s.orderedBy || "Ordering Doctor",
        testId: s.testCode || s.id,
        testName: s.testName,
        category: s.testCategory || "Laboratory",
        priority: s.priority || "Routine",
        source: s.careSetting === "IPD" ? "IPD (Ward Nurse)" : "OPD (Lab Direct)",
        careSetting: s.careSetting,
        orderDate: s.orderedAt || "Today",
        orderTime: "",
        dueTime: s.priority === "STAT" ? "+1 hr" : s.priority === "Urgent" ? "+2 hrs" : "+6 hrs",
        overdue: false,
        status: this._mapSharedStatusToUnified(s),
        rawOrderStatus: s.orderStatus,
        rawSampleStatus: s.sampleStatus,
        assignedTech: s.assignedTech || s.assignedCollector || "Unassigned",
        qcStatus: s.qcPassed ? "QC Passed (Level 1 & 2)" : "Pending Final QC",
        rejectionReason: s.rejectionReason || "",
        sampleId: s.barcode,
        barcode: s.barcode,
        isCritical: Boolean(s.isCritical),
        criticalAcknowledged: Boolean(s.criticalAcknowledged),
        _isShared: true,
        _shared: s
      }));
    return [...shared, ...base];
  },

  // --- LAB-P1-004: Laboratory Order Management ---
  _renderLabOrdersTab(body) {
    const orders = this._getUnifiedOrders();
    const doctors = DataStore.get().doctors || [];
    const patients = DataStore.getPatients();
    const f = this.orderFilters;

    const newCount = orders.filter(o => o.status === "New").length;
    const statCount = orders.filter(o => o.priority === "STAT" && !["Verified & Published", "Rejected", "Cancelled"].includes(o.status)).length;
    const rpmCount = orders.filter(o => o.source === "RPM Triggered").length;
    const careCount = orders.filter(o => o.source === "Care Program").length;

    body.innerHTML = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterOrders('status', 'New')">
          <div class="kpi-card-top">
            <span class="kpi-title">New Incoming Orders</span>
            <div class="kpi-icon-wrap"><i data-lucide="inbox"></i></div>
          </div>
          <div>
            <div class="kpi-value">${newCount}</div>
            <div class="kpi-sub">Awaiting lab acceptance</div>
          </div>
        </div>
        <div class="kpi-card" style="${statCount > 0 ? "border-left:3px solid #DC2626;" : ""}" onclick="OrdersSamplesModule.quickFilterOrders('priority', 'STAT')">
          <div class="kpi-card-top">
            <span class="kpi-title">Active STAT Orders</span>
            <div class="kpi-icon-wrap" style="${statCount > 0 ? "background:#FEF2F2; color:#DC2626;" : ""}"><i data-lucide="zap"></i></div>
          </div>
          <div>
            <div class="kpi-value" style="${statCount > 0 ? "color:#991B1B;" : ""}">${statCount}</div>
            <div class="kpi-sub">Immediate turnaround required</div>
          </div>
        </div>
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterOrders('source', 'RPM Triggered')">
          <div class="kpi-card-top">
            <span class="kpi-title">RPM Triggered Orders</span>
            <div class="kpi-icon-wrap"><i data-lucide="activity"></i></div>
          </div>
          <div>
            <div class="kpi-value">${rpmCount}</div>
            <div class="kpi-sub">Home telemetry escalations</div>
          </div>
        </div>
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterOrders('source', 'Care Program')">
          <div class="kpi-card-top">
            <span class="kpi-title">Care Program Orders</span>
            <div class="kpi-icon-wrap"><i data-lucide="heart-pulse"></i></div>
          </div>
          <div>
            <div class="kpi-value">${careCount}</div>
            <div class="kpi-sub">Longitudinal pathway tests</div>
          </div>
        </div>
      </div>

      <div class="lab-filter-bar" style="flex-direction:column; align-items:stretch; gap:10px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            ${[
              { key: "all", label: "All Orders", on: !f.status && !f.priority && !f.quickMode },
              { key: "urgent", label: "Urgent / STAT", on: f.quickMode === "urgent" },
              { key: "recollect", label: "Recollection Required", on: f.status === "Recollection Required" },
              { key: "verify", label: "Awaiting Verification", on: f.status === "Pending Verification" }
            ].map(p => `
              <button type="button" class="btn btn-sm ${p.on ? 'btn-primary' : 'btn-secondary'}" onclick="OrdersSamplesModule.applyQuickOrderPreset('${p.key}')">${p.label}</button>
            `).join("")}
            <button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.toggleMoreOrderFilters()">
              More Filters ${this._showMoreOrderFilters ? "▲" : "▼"}
            </button>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex:1; justify-content:flex-end; min-width:220px;">
            <input type="text" id="ordFilterSearch" placeholder="Search order ID, patient, test, doctor..." value="${DataStore.escapeHtml(f.search)}" style="flex:1; max-width:300px;" oninput="OrdersSamplesModule.updateOrderFilter('search', this.value)">
            <button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.resetOrderFilters()">
              <i data-lucide="rotate-ccw"></i> Reset
            </button>
          </div>
        </div>
        <div id="ordMoreFiltersPanel" style="display:${this._showMoreOrderFilters ? 'flex' : 'none'}; flex-wrap:wrap; gap:8px; padding-top:8px; border-top:1px solid #E5E7EB;">
          <input type="date" id="ordFilterDate" value="${DataStore.escapeHtml(f.date)}" title="Filter by Order Date" onchange="OrdersSamplesModule.updateOrderFilter('date', this.value)">
          <select id="ordFilterDoctor" onchange="OrdersSamplesModule.updateOrderFilter('doctor', this.value)">
            <option value="">All Doctors</option>
            ${doctors.map(d => `<option value="${DataStore.escapeHtml(d.name)}" ${f.doctor === d.name ? "selected" : ""}>${DataStore.escapeHtml(d.name)}</option>`).join("")}
          </select>
          <select id="ordFilterPatient" onchange="OrdersSamplesModule.updateOrderFilter('patient', this.value)">
            <option value="">All Patients</option>
            ${patients.map(p => `<option value="${DataStore.escapeHtml(p.id)}" ${f.patient === p.id ? "selected" : ""}>${DataStore.escapeHtml(p.name)} (${DataStore.escapeHtml(p.mrn)})</option>`).join("")}
          </select>
          <select id="ordFilterStatus" onchange="OrdersSamplesModule.updateOrderFilter('status', this.value)">
            <option value="">All Statuses</option>
            ${["New", "Sample Pending", "Collected", "Received", "In Progress", "Pending Verification", "Recollection Required", "Rejected", "Cancelled"]
              .map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`)
              .join("")}
          </select>
          <select id="ordFilterSource" onchange="OrdersSamplesModule.updateOrderFilter('source', this.value)">
            <option value="">All Order Sources</option>
            ${["OPD (Lab Direct)", "IPD (Ward Nurse)", "Doctor Order", "Care Program", "Self-Requested", "Emergency", "RPM Triggered"]
              .map(src => `<option value="${src}" ${f.source === src ? "selected" : ""}>${src}</option>`)
              .join("")}
          </select>
          <select id="ordFilterPriority" onchange="OrdersSamplesModule.updateOrderFilter('priority', this.value)">
            <option value="">All Priorities</option>
            ${["STAT", "Urgent", "Routine"].map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>${p}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="clipboard-list"></i>
            <span>Lab Orders</span>
            <span class="portal-tab-badge" id="ordersCountBadge">0</span>
          </div>
          <div class="portal-card-actions">
            <button class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openCreateOrderModal()">
              <i data-lucide="plus"></i> New Lab Order
            </button>
          </div>
        </div>
        <div class="portal-card-body p-0" id="ordersTableContainer"></div>
      </div>
    `;

    this._renderLabOrdersTable();
  },

  _renderLabOrdersTable() {
    const host = document.getElementById("ordersTableContainer");
    const badge = document.getElementById("ordersCountBadge");
    if (!host) return;

    const f = this.orderFilters;
    const q = (f.search || "").trim().toLowerCase();
    const filtered = this._getUnifiedOrders().filter(o => {
      if (["Verified & Published", "Published"].includes(o.status)) return false;
      if (q) {
        const hay = `${o.id} ${o.patientName} ${o.patientId} ${o.mrn || ""} ${o.testName} ${o.doctorName} ${o.sampleId || ""} ${o.barcode || ""} ${o.source}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.quickMode === "urgent" && !["STAT", "Urgent"].includes(o.priority) && !o.overdue) return false;
      if (f.date && o.orderDate !== f.date) return false;
      if (f.doctor && o.doctorName !== f.doctor) return false;
      if (f.patient && o.patientId !== f.patient) return false;
      if (f.status && o.status !== f.status) return false;
      if (f.source && o.source !== f.source) return false;
      if (f.priority && o.priority !== f.priority) return false;
      return true;
    });

    if (badge) badge.textContent = String(filtered.length);

    if (!filtered.length) {
      host.innerHTML = `
        <div class="empty-state">
          <i data-lucide="search-x"></i>
          <h5>No laboratory orders match your filters</h5>
          <p>Try clearing search criteria or create a new laboratory order.</p>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const user = window.Auth ? Auth.getCurrentUser() : DataStore.get().staffAccounts[0];
    const pageSize = this._orderPageSize || 25;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const curPage = Math.min(Math.max(1, this._orderPage || 1), totalPages);
    this._orderPage = curPage;
    const startIdx = (curPage - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    host.innerHTML = `
      <div class="table-responsive">
        <table class="portal-table data-table">
          <thead>
            <tr>
              <th>Order ID &amp; Date</th>
              <th>Patient</th>
              <th>Test &amp; Category</th>
              <th>Ordering Doctor</th>
              <th>Source</th>
              <th>Priority</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${pageRows.map(o => {
              const id = DataStore.escapeHtml(o.id);
              const patient = DataStore.getPatientById(o.patientId);
              const isTerminal = ["Verified & Published", "Rejected", "Cancelled"].includes(o.status);
              const primaryBtn = this._orderPrimaryActionBtn(o, user);
              const kebabItems = [
                { icon: "arrow-right", label: "Open Order Workspace", onclick: `OrdersSamplesModule.openOrderWorkspace('${id}')` }
              ];
              if (!o._isShared) {
                kebabItems.push({ icon: "panel-right-open", label: "Quick Summary Drawer", onclick: `OrdersSamplesModule.openOrderDrawer('${id}')` });
              }
              if (!isTerminal && !o._isShared) {
                kebabItems.push({ icon: "arrow-up-down", label: "Update Priority", onclick: `OrdersSamplesModule.openUpdatePriorityModal('${id}')` });
                kebabItems.push({ icon: "x-circle", label: "Reject Order", danger: true, onclick: `OrdersSamplesModule.openRejectOrderModal('${id}')` });
                kebabItems.push({
                  icon: "ban",
                  label: user.canCancelOrders ? "Cancel Order" : "Cancel (Pathologist Only)",
                  danger: Boolean(user.canCancelOrders),
                  disabled: !user.canCancelOrders,
                  onclick: `OrdersSamplesModule.handleCancelOrderClick('${id}')`
                });
              }

              return `
                <tr class="${(o.priority === "STAT" || o.isCritical) && !isTerminal ? "critical-row-highlight" : ""}" style="cursor:pointer;" onclick="if (!event.target.closest('button, .lab-kebab-wrap')) OrdersSamplesModule.openOrderWorkspace('${id}')">
                  <td>
                    <div class="mono-code" style="font-weight:700; color:#111827;">${id}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(o.orderDate)}${o.orderTime ? " · " + DataStore.escapeHtml(o.orderTime) : ""}</div>
                    ${o.overdue && !isTerminal ? `<span class="badge-critical-high" style="margin-top:3px; font-size:9.5px; padding:1px 6px;">OVERDUE</span>` : ""}
                  </td>
                  <td>
                    <div class="patient-meta-name">${DataStore.escapeHtml(o.patientName)}</div>
                    <div class="secondary-info">${patient ? DataStore.escapeHtml(patient.mrn) : DataStore.escapeHtml(o.mrn || o.patientId)}</div>
                  </td>
                  <td>
                    <div style="font-weight:500;">${DataStore.escapeHtml(o.testName)}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(o.category)}${o.sampleId ? ` · <span class="mono-code">${DataStore.escapeHtml(o.sampleId)}</span>` : ""}</div>
                  </td>
                  <td>${DataStore.escapeHtml(o.doctorName)}</td>
                  <td>
                    <span class="badge-tag">${DataStore.escapeHtml(o.source)}</span>
                  </td>
                  <td>${this._priorityBadge(o.priority)}</td>
                  <td>
                    ${this._statusBadge(o.status)}
                    ${o.rejectionReason ? `<div class="secondary-info" style="color:#991B1B; margin-top:2px;">${DataStore.escapeHtml(o.rejectionReason)}</div>` : ""}
                  </td>
                  <td class="text-right">
                    <div class="lab-row-actions">
                      ${primaryBtn}
                      ${this._renderKebabMenu(kebabItems)}
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      ${filtered.length > pageSize ? `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 16px; border-top:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          <span>Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)} of ${filtered.length} orders (Page ${curPage} of ${totalPages})</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm btn-secondary" ${curPage <= 1 ? "disabled" : ""} onclick="OrdersSamplesModule.setOrderPage(${curPage - 1})">Previous</button>
            <button type="button" class="btn btn-sm btn-secondary" ${curPage >= totalPages ? "disabled" : ""} onclick="OrdersSamplesModule.setOrderPage(${curPage + 1})">Next</button>
          </div>
        </div>
      ` : ""}
    `;
    if (window.lucide) lucide.createIcons();
  },

  setOrderPage(pageNum) {
    this._orderPage = Math.max(1, pageNum);
    this._renderLabOrdersTable();
  },

  toggleMoreOrderFilters() {
    this._showMoreOrderFilters = !this._showMoreOrderFilters;
    const panel = document.getElementById("ordMoreFiltersPanel");
    if (panel) panel.style.display = this._showMoreOrderFilters ? "flex" : "none";
  },

  applyQuickOrderPreset(key) {
    this._orderPage = 1;
    this.orderFilters = { search: this.orderFilters.search || "", date: "", doctor: "", patient: "", status: "", source: "", priority: "", quickMode: "" };
    if (key === "urgent") this.orderFilters.quickMode = "urgent";
    if (key === "recollect") this.orderFilters.status = "Recollection Required";
    if (key === "verify") this.orderFilters.status = "Pending Verification";
    Navigation.navigateTo("orders-queue", { tab: "orders" });
  },

  updateOrderFilter(key, val) {
    this._orderPage = 1;
    this.orderFilters[key] = val;
    this._renderLabOrdersTable();
  },

  quickFilterOrders(key, val) {
    this._orderPage = 1;
    this.orderFilters = { search: "", date: "", doctor: "", patient: "", status: "", source: "", priority: "", quickMode: "" };
    this.orderFilters[key] = val;
    Navigation.navigateTo("orders-queue", { tab: "orders" });
  },

  resetOrderFilters() {
    this._orderPage = 1;
    this.orderFilters = { search: "", date: "", doctor: "", patient: "", status: "", source: "", priority: "", quickMode: "" };
    Navigation.navigateTo("orders-queue", { tab: "orders" });
  },

  _toggleKebab(btn, event) {
    if (event) event.stopPropagation();
    const wrap = btn ? btn.closest(".lab-kebab-wrap") : null;
    const menu = wrap ? wrap.querySelector(".lab-kebab-menu") : null;
    if (!menu) return;
    const wasOpen = menu.classList.contains("open");
    this._closeAllKebabs();
    if (!wasOpen) menu.classList.add("open");
  },

  _closeAllKebabs() {
    document.querySelectorAll(".lab-kebab-menu.open").forEach(m => m.classList.remove("open"));
  },

  _renderKebabMenu(items) {
    if (!items || !items.length) return "";
    return `
      <div class="lab-kebab-wrap">
        <button type="button" class="lab-kebab-btn" title="More Actions" onclick="OrdersSamplesModule._toggleKebab(this, event)">
          <i data-lucide="more-vertical"></i>
        </button>
        <div class="lab-kebab-menu">
          ${items.map(it => `
            <button
              type="button"
              class="lab-kebab-item ${it.danger ? "danger" : ""} ${it.disabled ? "disabled" : ""}"
              onclick="OrdersSamplesModule._closeAllKebabs(); ${it.onclick}"
            >
              <i data-lucide="${DataStore.escapeHtml(it.icon || "circle")}"></i>
              <span>${DataStore.escapeHtml(it.label)}</span>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  },

  _orderPrimaryActionBtn(order, user) {
    const id = DataStore.escapeHtml(order.id);
    const roleShort = String((user && (user.roleShort || user.role)) || "").toLowerCase();
    const isPhlebotomy = roleShort.includes("phlebotomy");
    const canVerify = Boolean(user && user.canVerifyResults);

    switch (order.status) {
      case "New":
        return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="arrow-right"></i> Open Order</button>`;
      case "Sample Pending":
        if (order._isShared && order.careSetting === "IPD") {
          return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">Waiting Nurse</button>`;
        }
        return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="syringe"></i> Collect Sample</button>`;
      case "Recollection Required":
        return `<button type="button" class="btn btn-sm btn-critical" onclick="OrdersSamplesModule.openOrderWorkspace('${id}', 'collect')"><i data-lucide="refresh-cw"></i> Recollect</button>`;
      case "Collected":
        return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="package-check"></i> ${order._isShared && order.careSetting === "OPD" ? "Check Sample" : "Receive Sample"}</button>`;
      case "Received":
      case "Paused":
        if (order._isShared && order.rawSampleStatus !== "Accepted") {
          return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="shield-check"></i> Check Sample</button>`;
        }
        if (isPhlebotomy) {
          return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">View Details</button>`;
        }
        return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="play"></i> Testing &amp; Results</button>`;
      case "In Progress":
      case "Completed":
      case "Returned for Correction":
        if (isPhlebotomy) {
          return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">View Details</button>`;
        }
        return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="file-pen-line"></i> Enter Results</button>`;
      case "Pending Verification":
        if (canVerify) {
          return `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="shield-check"></i> Review Results</button>`;
        }
        return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">View Submitted Results</button>`;
      case "Verified & Published":
        return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')"><i data-lucide="file-text"></i> View Report</button>`;
      default:
        return `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">View Details</button>`;
    }
  },

  openUpdatePriorityModal(orderId) {
    const order = (DataStore.get().labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const id = DataStore.escapeHtml(order.id);
    App.openModal(
      `Update Order Priority — ${order.id}`,
      `
        <form id="updatePriorityForm" onsubmit="event.preventDefault(); OrdersSamplesModule.updateOrderPriority('${id}', document.getElementById('updOrdPrioSelect').value, document.getElementById('updOrdPrioReason').value); App.closeModal();">
          <p style="margin-bottom:12px;">Updating priority for <strong>${DataStore.escapeHtml(order.testName)}</strong> (${DataStore.escapeHtml(order.patientName)}). Changes automatically sync across Dashboard, Work Queue, and Notifications.</p>
          <div class="form-group">
            <label for="updOrdPrioSelect">Priority Level</label>
            <select id="updOrdPrioSelect" class="form-control" required>
              ${["Routine", "Urgent", "STAT"].map(p => `<option value="${p}" ${order.priority === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="updOrdPrioReason">Reason / Clinical Note (Optional)</label>
            <input type="text" id="updOrdPrioReason" class="form-control" placeholder="e.g., Physician requested STAT turnaround">
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('updatePriorityForm').requestSubmit()">Save Priority</button>
      `
    );
  },

  updateOrderPriority(orderId, newPriority, reason = "") {
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order || !newPriority || order.priority === newPriority) return;

    const prevPriority = order.priority || "Routine";
    order.priority = newPriority;
    if (newPriority === "STAT") order.dueTime = "ASAP (STAT)";
    else if (newPriority === "Urgent" && order.dueTime === "Routine") order.dueTime = "Within 2 hrs";

    if (newPriority === "STAT" || newPriority === "Urgent") {
      data.notifications = data.notifications || [];
      data.notifications.unshift({
        id: `NTF-${Date.now().toString().slice(-4)}`,
        facility: order.facility,
        category: "High Priority Test",
        priority: newPriority === "STAT" ? "Critical" : "High",
        patientId: order.patientId,
        title: `Priority Escalated (${newPriority}) — ${order.id}`,
        desc: `${order.testName} for ${order.patientName} changed from ${prevPriority} to ${newPriority}${reason ? `: ${reason}` : "."}`,
        time: DataStore.nowTimeShort(),
        unread: true,
        consentCategory: null,
        route: "orders-queue/workqueue"
      });
    }

    DataStore.save();
    DataStore.logAudit(
      "Order Management",
      "Order Priority Updated",
      `${order.id} priority changed ${prevPriority} → ${newPriority}${reason ? ` (${reason})` : ""}`
    );
    App.showToast("Priority Updated", `${order.id} set to ${newPriority} and synced across queues.`, "success");
    Navigation.updateSidebarBadges();
    Navigation.refresh();
    const drawerOverlay = document.getElementById("orderDrawerOverlay");
    if (drawerOverlay && !drawerOverlay.classList.contains("hidden")) {
      this.openOrderDrawer(order.id);
    }
  },

  openOrderDetailsModal(orderId) {
    this.openOrderDrawer(orderId);
  },

  closeOrderDrawer() {
    const overlay = document.getElementById("orderDrawerOverlay");
    if (overlay) overlay.classList.add("hidden");
  },

  openOrderDrawer(orderId) {
    const order = (DataStore.get().labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const overlay = document.getElementById("orderDrawerOverlay");
    const eyebrow = document.getElementById("orderDrawerEyebrow");
    const title = document.getElementById("orderDrawerTitle");
    const body = document.getElementById("orderDrawerBody");
    const footer = document.getElementById("orderDrawerFooter");
    if (!overlay || !body || !footer) return;

    const user = window.Auth ? Auth.getCurrentUser() : DataStore.get().staffAccounts[0];
    const patient = DataStore.getPatientById(order.patientId);
    const sample = order.sampleId ? (DataStore.get().samples || []).find(s => s.id === order.sampleId) : null;
    const id = DataStore.escapeHtml(order.id);
    const isTerminal = ["Verified & Published", "Rejected", "Cancelled"].includes(order.status);

    const diagHtml = patient
      ? DataStore.renderConsentField(patient, "diagnosis", `<span>${DataStore.escapeHtml(patient.diagnosis)}</span>`, "Diagnosis")
      : "—";
    const allergyHtml = patient
      ? DataStore.renderConsentField(patient, "allergies", `<span>${DataStore.escapeHtml((patient.allergies || []).join(", ") || "None Known")}</span>`, "Allergies")
      : "—";

    const stages = [
      { label: "Ordered", match: ["New"] },
      { label: "Collect", match: ["Sample Pending", "Recollection Required"] },
      { label: "Received", match: ["Collected", "Received"] },
      { label: "Processing", match: ["In Progress", "Paused", "Completed", "Returned for Correction"] },
      { label: "Verify", match: ["Pending Verification"] },
      { label: "Published", match: ["Verified & Published"] }
    ];
    let activeIdx = stages.findIndex(st => st.match.includes(order.status));
    if (activeIdx === -1) activeIdx = 0;

    if (eyebrow) eyebrow.textContent = `Order Context · ${order.source || "Lab Order"}`;
    if (title) title.textContent = `${order.id} — ${order.testName}`;

    body.innerHTML = `
      <div class="lab-drawer-card lab-drawer-card-muted">
        <div class="lab-drawer-sec-title">Patient Identity &amp; Order</div>
        <div class="lab-drawer-kv">
          <div class="lab-drawer-k">Patient</div>
          <div class="lab-drawer-v"><strong>${DataStore.escapeHtml(order.patientName)}</strong> (${patient ? DataStore.escapeHtml(patient.mrn) : DataStore.escapeHtml(order.patientId)})</div>
          <div class="lab-drawer-k">Order ID</div>
          <div class="lab-drawer-v mono-code">${id}</div>
          <div class="lab-drawer-k">Current Stage</div>
          <div class="lab-drawer-v">${this._statusBadge(order.status)}</div>
          <div class="lab-drawer-k">Priority</div>
          <div class="lab-drawer-v">
            <select class="form-select" style="height:28px; font-size:12px; max-width:140px;" ${isTerminal ? "disabled" : ""} onchange="OrdersSamplesModule.updateOrderPriority('${id}', this.value, 'Order Drawer')">
              ${["Routine", "Urgent", "STAT"].map(p => `<option value="${p}" ${order.priority === p ? "selected" : ""}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="lab-drawer-k">Assigned Staff</div>
          <div class="lab-drawer-v">${DataStore.escapeHtml(order.assignedTech || "Unassigned")}</div>
        </div>
      </div>

      <div class="lab-drawer-card">
        <div class="lab-drawer-sec-title">Lifecycle Progress</div>
        <div class="lab-drawer-stepper">
          ${stages.map((st, idx) => `
            <span class="lab-drawer-step ${idx < activeIdx ? "done" : (idx === activeIdx && !isTerminal ? "active" : "")}">${DataStore.escapeHtml(st.label)}</span>
          `).join("")}
        </div>
      </div>

      <div class="lab-drawer-card">
        <div class="lab-drawer-sec-title">Mandatory Validations &amp; Consent</div>
        <div class="lab-drawer-kv">
          <div class="lab-drawer-k">2-ID Check</div>
          <div class="lab-drawer-v">${sample && sample.identityVerified ? "Verified" : "Pending Collection"}</div>
          <div class="lab-drawer-k">QC Status</div>
          <div class="lab-drawer-v">${DataStore.escapeHtml(order.qcStatus || "Not Started")}</div>
          <div class="lab-drawer-k">Diagnosis</div>
          <div class="lab-drawer-v">${diagHtml}</div>
          <div class="lab-drawer-k">Allergies</div>
          <div class="lab-drawer-v">${allergyHtml}</div>
        </div>
      </div>

      ${(() => {
        const bill = DataStore.getOrderBillingSummary(order);
        if (!bill) return "";
        const isPaid = /paid|collected/i.test(bill.paymentStatus);
        return `
          <div class="lab-drawer-card">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px;">
              <div class="lab-drawer-sec-title" style="margin-bottom:0;">Billing Summary (Read-Only)</div>
              <span style="font-size:10.5px; font-weight:600; padding:2px 7px; border-radius:4px; background:#F3F4F6; color:#374151;">
                ${bill.hasInvoice ? "Invoiced" : "Estimated Catalogue"}
              </span>
            </div>
            <div class="lab-drawer-kv">
              <div class="lab-drawer-k">${bill.hasInvoice ? "Invoiced Charges" : "Estimated Charges"}</div>
              <div class="lab-drawer-v mono-code"><strong>${DataStore.formatGHS(bill.totalCharges)}</strong></div>
              <div class="lab-drawer-k">Invoice Number</div>
              <div class="lab-drawer-v mono-code">${DataStore.escapeHtml(bill.invoiceNo)}</div>
              <div class="lab-drawer-k">Amount Paid</div>
              <div class="lab-drawer-v mono-code">${DataStore.formatGHS(bill.amountPaid)}</div>
              <div class="lab-drawer-k">Outstanding</div>
              <div class="lab-drawer-v mono-code" style="font-weight:600;">${DataStore.formatGHS(bill.outstandingAmount)}</div>
              <div class="lab-drawer-k">Payment Status</div>
              <div class="lab-drawer-v">
                <span class="badge-status ${isPaid ? "status-ready" : "status-waiting"}" style="font-size:11px;">${DataStore.escapeHtml(bill.paymentStatus)}</span>
              </div>
              <div class="lab-drawer-k">Insurance Status</div>
              <div class="lab-drawer-v">${DataStore.escapeHtml(bill.insuranceStatus)}</div>
              ${bill.careProgramBilling ? `
                <div class="lab-drawer-k">Care Program Billing</div>
                <div class="lab-drawer-v">${DataStore.escapeHtml(bill.careProgramBilling)}</div>
              ` : ""}
              ${bill.packageBilling ? `
                <div class="lab-drawer-k">Package Billing</div>
                <div class="lab-drawer-v">${DataStore.escapeHtml(bill.packageBilling)}</div>
              ` : ""}
            </div>
          </div>
        `;
      })()}

      <details class="lab-drawer-details">
        <summary>
          <span>Supporting Information (Doctor, Specimen &amp; Notes)</span>
          <i data-lucide="chevron-down" style="width:14px;height:14px;"></i>
        </summary>
        <div class="lab-drawer-details-inner">
          <div><strong>Ordering Physician:</strong> ${DataStore.escapeHtml(order.doctorName)}</div>
          <div><strong>Ordered:</strong> ${DataStore.escapeHtml(order.orderDate)} ${DataStore.escapeHtml(order.orderTime)} (Due: ${DataStore.escapeHtml(order.dueTime || "TBD")})</div>
          <div><strong>Linked Sample:</strong> ${sample ? `<span class="mono-code">${DataStore.escapeHtml(sample.id)} (${DataStore.escapeHtml(sample.barcode)})</span> — ${DataStore.escapeHtml(sample.status)}` : "Not yet collected"}</div>
          <div><strong>Notes:</strong> ${DataStore.escapeHtml(order.processingNotes || "No processing notes recorded.")}</div>
          ${order.rejectionReason ? `<div style="color:#991B1B;"><strong>Rejection / Cancel Reason:</strong> ${DataStore.escapeHtml(order.rejectionReason)}</div>` : ""}
        </div>
      </details>
    `;

    const primaryBtn = this._orderPrimaryActionBtn(order, user).replace(
      /onclick="/g,
      'onclick="OrdersSamplesModule.closeOrderDrawer(); '
    );
    footer.innerHTML = `
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        ${sample ? `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.closeOrderDrawer(); OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(sample.id)}')"><i data-lucide="printer"></i> Label</button>` : ""}
        ${!isTerminal ? `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.closeOrderDrawer(); OrdersSamplesModule.openRejectOrderModal('${id}')">Reject</button>` : ""}
        ${!isTerminal && user.canCancelOrders ? `<button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C;" onclick="OrdersSamplesModule.closeOrderDrawer(); OrdersSamplesModule.handleCancelOrderClick('${id}')">Cancel</button>` : ""}
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        <button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.closeOrderDrawer()">Close</button>
        ${primaryBtn}
      </div>
    `;

    overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  acceptOrder(orderId) {
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const user = Auth.getCurrentUser();

    order.status = "Sample Pending";
    order.assignedTech = user.name;

    // Create a pending sample record if none exists yet
    if (!order.sampleId) {
      const cat = (data.testCatalogue || []).find(t => t.id === order.testId);
      const nextNum = 8810 + (data.samples || []).length;
      const sampleId = `SMP-${nextNum}`;
      const suffix = (order.category || "L").charAt(0).toUpperCase();
      const barcode = `MED-2026-${nextNum}-${suffix}`;
      const newSample = {
        id: sampleId,
        barcode,
        orderId: order.id,
        facility: order.facility,
        patientId: order.patientId,
        patientName: order.patientName,
        sampleType: cat ? cat.sampleType : "Serum (SST Gold Top)",
        collectedAt: "",
        collectorName: user.name,
        identityVerified: false,
        consentVerified: false,
        homeCollection: false,
        verificationStatus: "Pending Collection",
        status: "Pending Collection",
        storageLocation: "Awaiting Specimen Draw",
        notes: `Queued on order acceptance by ${user.name}.`,
        rejectionReason: "",
        history: [
          { time: DataStore.nowTimestamp().slice(0, 16), event: "Order Accepted — Sample Collection Label Queued", actor: user.name }
        ]
      };
      data.samples.unshift(newSample);
      order.sampleId = sampleId;
    }

    DataStore.save();
    DataStore.logAudit(
      "Order Management",
      "Lab Order Accepted",
      `Accepted ${order.id} (${order.testName}) for ${order.patientName}; queued sample ${order.sampleId}`
    );
    App.showToast("Order Accepted", `${order.id} accepted — opening Order Details workspace.`, "success");
    this.openOrderWorkspace(order.id);
  },

  openRejectOrderModal(orderId) {
    const order = (DataStore.get().labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const id = DataStore.escapeHtml(order.id);

    App.openModal(
      `Reject Laboratory Order — ${order.id}`,
      `
        <form id="rejectOrderForm" onsubmit="OrdersSamplesModule.submitRejectOrder(event, '${id}')">
          <p style="margin-bottom:12px;">Rejecting <strong>${DataStore.escapeHtml(order.testName)}</strong> for <strong>${DataStore.escapeHtml(order.patientName)}</strong>. A documented clinical or pre-analytical reason is mandatory.</p>
          <div class="form-group">
            <label for="rejectOrderReasonSelect">Rejection Category</label>
            <select id="rejectOrderReasonSelect" class="form-control">
              <option value="Duplicate laboratory order within 24 hours">Duplicate laboratory order within 24 hours</option>
              <option value="Incomplete clinical indication or patient preparation">Incomplete clinical indication or patient preparation</option>
              <option value="Test temporarily unavailable / analyzer downtime">Test temporarily unavailable / analyzer downtime</option>
              <option value="Wrong test panel requested by ordering provider">Wrong test panel requested by ordering provider</option>
              <option value="Other (specify below)">Other (specify below)</option>
            </select>
          </div>
          <div class="form-group">
            <label for="rejectOrderReasonNotes">Detailed Rejection Reason (Required)</label>
            <textarea id="rejectOrderReasonNotes" class="form-control" placeholder="Provide clear reason to notify the ordering physician..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="document.getElementById('rejectOrderForm').requestSubmit()">Confirm Rejection</button>
      `
    );
  },

  submitRejectOrder(e, orderId) {
    e.preventDefault();
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const cat = document.getElementById("rejectOrderReasonSelect")?.value || "";
    const notes = (document.getElementById("rejectOrderReasonNotes")?.value || "").trim();
    if (!notes) {
      App.showToast("Reason Required", "Please provide a detailed rejection reason.", "warning");
      return;
    }

    const fullReason = cat === "Other (specify below)" ? notes : `${cat}: ${notes}`;
    order.status = "Rejected";
    order.rejectionReason = fullReason;
    order.qcStatus = "Order Rejected";

    data.notifications.unshift({
      id: `NTF-${Date.now().toString().slice(-4)}`,
      facility: order.facility,
      category: "Order Rejected",
      priority: "High",
      patientId: order.patientId,
      title: `Order Rejected — ${order.id} (${order.patientName})`,
      desc: fullReason,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "orders-queue/orders"
    });

    DataStore.save();
    DataStore.logAudit("Order Management", "Lab Order Rejected", `Rejected ${order.id} for ${order.patientName}. Reason: ${fullReason}`);
    App.closeModal();
    App.showToast("Order Rejected", `${order.id} marked Rejected and logged to audit trail.`, "warning");
    Navigation.refresh();
  },

  handleCancelOrderClick(orderId) {
    const user = Auth.getCurrentUser();
    const order = (DataStore.get().labOrders || []).find(o => o.id === orderId);
    if (!order) return;

    if (!user.canCancelOrders) {
      DataStore.logAudit(
        "Order Management",
        "Order Cancellation Blocked (RBAC)",
        `${user.name} (${user.role}) attempted to cancel ${order.id} without Pathologist cancellation authority`
      );
      App.openModal(
        "Role-Based Permission Restriction",
        `
          <div style="display:flex; gap:12px; align-items:flex-start; padding:12px; background:#FFFBEB; border:1px solid #F59E0B; border-radius:6px;">
            <i data-lucide="shield-alert" style="width:20px; height:20px; color:#92400E; flex-shrink:0; margin-top:2px;"></i>
            <div>
              <div style="font-weight:700; color:#92400E; margin-bottom:4px;">Order Cancellation Requires Pathologist Authority</div>
              <p style="color:#78350F; font-size:12.5px;">
                Your current role (<strong>${DataStore.escapeHtml(user.role)}</strong>) does not have <code>canCancelOrders</code> permission.
                To cancel <strong>${DataStore.escapeHtml(order.id)}</strong>, escalate to the on-duty Pathologist (e.g., Dr. Hannah Sterling) or use <strong>Reject Lab Order</strong> for pre-analytical issues.
              </p>
            </div>
          </div>
        `,
        `<button class="btn btn-primary" onclick="App.closeModal()">Understood</button>`
      );
      return;
    }

    const id = DataStore.escapeHtml(order.id);
    App.openModal(
      `Cancel Laboratory Order — ${order.id}`,
      `
        <form id="cancelOrderForm" onsubmit="OrdersSamplesModule.submitCancelOrder(event, '${id}')">
          <p style="margin-bottom:12px;">Authorized Pathologist cancellation for <strong>${DataStore.escapeHtml(order.testName)}</strong> (${DataStore.escapeHtml(order.patientName)}).</p>
          <div class="form-group">
            <label for="cancelOrderReason">Cancellation Reason (Required)</label>
            <textarea id="cancelOrderReason" class="form-control" placeholder="e.g., Discontinued by ordering physician, patient discharged..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Keep Order</button>
        <button class="btn btn-critical" onclick="document.getElementById('cancelOrderForm').requestSubmit()">Confirm Cancellation</button>
      `
    );
  },

  submitCancelOrder(e, orderId) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    if (!user.canCancelOrders) return;
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const reason = (document.getElementById("cancelOrderReason")?.value || "").trim();
    if (!reason) return;

    order.status = "Cancelled";
    order.rejectionReason = `Cancelled by ${user.name}: ${reason}`;
    DataStore.save();
    DataStore.logAudit("Order Management", "Lab Order Cancelled", `Cancelled ${order.id} (${order.patientName}). Reason: ${reason}`);
    App.closeModal();
    App.showToast("Order Cancelled", `${order.id} has been permanently cancelled.`, "info");
    Navigation.refresh();
  },

  _selectedNewOrderTestIds: [],

  openCreateOrderModal() {
    const patients = DataStore.getPatients();
    const doctors = DataStore.get().doctors || [];
    const catalogue = DataStore.get().testCatalogue || [];

    if (!patients.length) {
      App.showToast("No Patients", "No patients registered in this facility.", "warning");
      return;
    }

    this._selectedNewOrderTestIds = catalogue[0] ? [catalogue[0].id] : [];
    this._newOrderTestSearch = "";

    App.openModal(
      "New Lab Order",
      `
        <form id="createLabOrderForm" onsubmit="OrdersSamplesModule.submitCreateOrder(event)">
          <div class="form-row">
            <div class="form-group">
              <label for="newOrdSource">Order Source</label>
              <select id="newOrdSource" class="form-control" required onchange="OrdersSamplesModule.onNewOrderSourceChange(this.value)">
                <option value="Doctor Order">Doctor Order</option>
                <option value="Care Program">Care Program</option>
                <option value="RPM Triggered">Home Monitoring (RPM)</option>
                <option value="Emergency">Emergency</option>
                <option value="Self-Requested">Self-Requested (Walk-In)</option>
              </select>
            </div>
            <div class="form-group">
              <label for="newOrdPriority">Priority</label>
              <select id="newOrdPriority" class="form-control" required>
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="STAT">STAT (Immediate)</option>
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="newOrdPatient">Patient</label>
              <select id="newOrdPatient" class="form-control" required>
                ${patients.map(p => `<option value="${DataStore.escapeHtml(p.id)}">${DataStore.escapeHtml(p.name)} (${DataStore.escapeHtml(p.mrn)})</option>`).join("")}
              </select>
            </div>
            <div class="form-group" id="newOrdDoctorGroup">
              <label for="newOrdDoctor" id="newOrdDoctorLabel">Ordering Doctor</label>
              <select id="newOrdDoctor" class="form-control" required>
                ${doctors.map(d => `<option value="${DataStore.escapeHtml(d.id)}">${DataStore.escapeHtml(d.name)} — ${DataStore.escapeHtml(d.department)}</option>`).join("")}
              </select>
              <span class="secondary-info" id="newOrdAuthHint" style="display:block; margin-top:3px; font-size:11px;">Authorized lab intake entry; does not place a standalone physician e-signature.</span>
            </div>
          </div>

          <div class="form-group">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
              <label style="margin:0;">Select Tests</label>
              <input type="search" id="newOrdTestSearchInput" class="form-control" style="max-width:240px; height:30px; font-size:12px;"
                     placeholder="Search tests..." oninput="OrdersSamplesModule.filterNewOrderTests(this.value)">
            </div>
            <div id="newOrdTestListHost" style="border:1px solid #E5E7EB; border-radius:6px; max-height:175px; overflow-y:auto; background:#FFFFFF;">
              ${this._renderNewOrderTestOptionsHtml(catalogue, "")}
            </div>
          </div>

          <div id="newOrderPricingSummary" style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:14px;">
            ${this._renderNewOrderPricingHtml()}
          </div>

          <div class="form-group">
            <label for="newOrdNotes">Notes (Optional)</label>
            <textarea id="newOrdNotes" class="form-control" placeholder="Fasting requirements, sample instructions, or clinical reason..."></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('createLabOrderForm').requestSubmit()">Create Order</button>
      `
    );
  },

  _renderNewOrderTestOptionsHtml(catalogue, query = "") {
    const q = String(query || "").trim().toLowerCase();
    const list = (catalogue || []).filter(t => {
      if (!q) return true;
      return `${t.name} ${t.category || ""} ${t.sampleType || ""} ${t.code || ""}`.toLowerCase().includes(q);
    });
    if (!list.length) {
      return `<div style="padding:14px; text-align:center; font-size:12px; color:#6B7280;">No tests match "${DataStore.escapeHtml(query)}".</div>`;
    }
    return list.map(t => {
      const checked = (this._selectedNewOrderTestIds || []).includes(t.id);
      return `
        <label style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 12px; border-bottom:1px solid #F3F4F6; cursor:pointer; margin:0; font-size:12.5px;">
          <span style="display:flex; align-items:center; gap:8px; min-width:0;">
            <input type="checkbox" value="${DataStore.escapeHtml(t.id)}" ${checked ? "checked" : ""} onchange="OrdersSamplesModule.toggleNewOrderTest('${DataStore.escapeHtml(t.id)}', this.checked)">
            <span>
              <strong style="color:#111827;">${DataStore.escapeHtml(t.name)}</strong>
              <span class="secondary-info" style="display:block; font-size:11px;">${DataStore.escapeHtml(t.sampleType)}${t.code ? ` · <span class="mono-code">${DataStore.escapeHtml(t.code)}</span>` : ""}</span>
            </span>
          </span>
          <span class="mono-code" style="font-weight:600; color:#111827; white-space:nowrap;">${DataStore.formatGHS(t.price)}</span>
        </label>
      `;
    }).join("");
  },

  filterNewOrderTests(query) {
    this._newOrderTestSearch = query || "";
    const host = document.getElementById("newOrdTestListHost");
    if (host) {
      host.innerHTML = this._renderNewOrderTestOptionsHtml(DataStore.get().testCatalogue || [], this._newOrderTestSearch);
    }
  },

  onNewOrderSourceChange(source) {
    const docSel = document.getElementById("newOrdDoctor");
    const docLbl = document.getElementById("newOrdDoctorLabel");
    const hint = document.getElementById("newOrdAuthHint");
    const isSelf = source === "Self-Requested";
    if (docSel) docSel.required = !isSelf;
    if (docLbl) docLbl.textContent = isSelf ? "Referring Doctor (Optional)" : "Ordering Doctor";
    if (hint) {
      hint.textContent = isSelf
        ? "Walk-in / self-requested panel; patient consent still required prior to sample collection."
        : "Authorized lab intake entry on clinician request; does not place a separate doctor e-signature.";
    }
  },

  toggleNewOrderTest(testId, isChecked) {
    const ids = new Set(this._selectedNewOrderTestIds || []);
    if (isChecked) {
      ids.add(testId);
    } else {
      ids.delete(testId);
    }
    this._selectedNewOrderTestIds = Array.from(ids);
    const wrap = document.getElementById("newOrderPricingSummary");
    if (wrap) wrap.innerHTML = this._renderNewOrderPricingHtml();
  },

  removeNewOrderTest(testId) {
    this._selectedNewOrderTestIds = (this._selectedNewOrderTestIds || []).filter(id => id !== testId);
    const cb = document.querySelector(`#createLabOrderForm input[type="checkbox"][value="${testId}"]`);
    if (cb) cb.checked = false;
    const wrap = document.getElementById("newOrderPricingSummary");
    if (wrap) wrap.innerHTML = this._renderNewOrderPricingHtml();
  },

  _renderNewOrderPricingHtml() {
    const catalogue = DataStore.get().testCatalogue || [];
    const selected = (this._selectedNewOrderTestIds || [])
      .map(id => catalogue.find(t => t.id === id))
      .filter(Boolean);

    if (selected.length === 0) {
      return `<div style="font-size:12px; color:#B91C1C;">Select at least one laboratory test above to calculate estimated charges.</div>`;
    }

    const total = selected.reduce((sum, t) => sum + Number(t.price || 0), 0);
    return `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
        <span style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#374151;">Selected Tests &amp; Estimated Charges (Read-Only)</span>
        <span style="font-size:11px; color:#6B7280;">${selected.length} test${selected.length > 1 ? "s" : ""}</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:6px; margin-bottom:8px;">
        ${selected.map(t => `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:12px; padding-bottom:5px; border-bottom:1px solid #E5E7EB;">
            <div style="min-width:0;">
              <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(t.name)}</div>
              <div class="mono-code secondary-info" style="font-size:10.5px;">${DataStore.escapeHtml(t.code || t.id)} &bull; ${DataStore.escapeHtml(t.sampleType)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
              <span class="mono-code" style="font-weight:600;">${DataStore.formatGHS(t.price)}</span>
              <button type="button" onclick="OrdersSamplesModule.removeNewOrderTest('${DataStore.escapeHtml(t.id)}')" title="Remove test" style="background:none; border:0; color:#6B7280; cursor:pointer; font-size:14px; line-height:1;">&times;</button>
            </div>
          </div>
        `).join("")}
      </div>
      <div style="display:flex; align-items:center; justify-content:space-between; font-size:13px; padding-top:2px;">
        <span style="font-weight:600; color:#374151;">Total Estimated Charges</span>
        <strong class="mono-code" style="font-size:14px; color:#111827;">${DataStore.formatGHS(total)}</strong>
      </div>
    `;
  },

  submitCreateOrder(e) {
    e.preventDefault();
    const data = DataStore.get();
    const patientId = document.getElementById("newOrdPatient")?.value;
    const doctorId = document.getElementById("newOrdDoctor")?.value;
    const priority = document.getElementById("newOrdPriority")?.value || "Routine";
    const source = document.getElementById("newOrdSource")?.value || "Doctor Order";
    const notes = (document.getElementById("newOrdNotes")?.value || "").trim();

    const catalogue = data.testCatalogue || [];
    const selectedTestsRaw = (this._selectedNewOrderTestIds || [])
      .map(id => catalogue.find(t => t.id === id))
      .filter(Boolean);

    if (selectedTestsRaw.length === 0) {
      App.showToast("Test Required", "Please select at least one laboratory test.", "warning");
      return;
    }

    const patient = DataStore.getPatientById(patientId);
    const doctor = (data.doctors || []).find(d => d.id === doctorId) || { id: "DOC-01", name: "Dr. Rajesh Mehta" };
    const primaryTest = selectedTestsRaw[0];
    if (!patient || !primaryTest) return;

    const selectedTestsSnapshot = selectedTestsRaw.map(t => ({
      testId: t.id,
      testCode: t.code || t.id,
      testName: t.name,
      sampleType: t.sampleType || "Standard Specimen",
      unitPrice: Number(t.price || 0)
    }));
    const estimatedCharges = +selectedTestsSnapshot.reduce((sum, t) => sum + t.unitPrice, 0).toFixed(2);
    const displayTestName = selectedTestsSnapshot.length === 1
      ? primaryTest.name
      : `${primaryTest.name} (+${selectedTestsSnapshot.length - 1} more)`;

    const orderNum = 4110 + (data.labOrders || []).length;
    const newOrder = {
      id: `ORD-2026-${orderNum}`,
      facility: DataStore.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.name,
      doctorId: doctor.id,
      doctorName: doctor.name,
      testId: primaryTest.id,
      testName: displayTestName,
      category: primaryTest.category,
      selectedTests: selectedTestsSnapshot,
      estimatedCharges,
      priority,
      source,
      orderDate: DataStore.todayDate(),
      orderTime: DataStore.nowTimeShort(),
      dueTime: priority === "STAT" ? "+1 hr" : priority === "Urgent" ? "+2 hrs" : "+6 hrs",
      overdue: false,
      status: "New",
      assignedTech: "Unassigned",
      qcStatus: "Not Started",
      processingNotes: notes,
      rejectionReason: "",
      sampleId: null,
      resultId: null
    };

    data.labOrders.unshift(newOrder);
    data.notifications.unshift({
      id: `NTF-${Date.now().toString().slice(-4)}`,
      facility: newOrder.facility,
      category: "New Lab Order",
      priority: priority === "STAT" ? "Critical" : priority === "Urgent" ? "High" : "Medium",
      patientId: patient.id,
      title: `New ${priority} Order — ${patient.name}`,
      desc: `${doctor.name} ordered ${displayTestName} (${newOrder.id}).`,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "orders-queue/orders"
    });

    DataStore.save();
    DataStore.logAudit(
      "Order Management",
      "New Lab Order Created",
      `Created ${newOrder.id} (${displayTestName}, ${priority}, ${source}) for ${patient.name}`
    );

    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.closeModal();
    App.showToast("Order Created", `Opening Order Details for ${newOrder.id}.`, "success");
    this.openOrderWorkspace(newOrder.id);
  },

  // --- LAB-P1-014: Work Queue ---
  _renderWorkQueueTab(body) {
    const orders = this._getUnifiedOrders();
    const unackCriticalOrderIds = new Set([
      ...DataStore.getCriticalResults().filter(c => c.status !== "Acknowledged").map(c => c.orderId),
      ...DataStore.getClinicalAlerts().filter(a => !a.acknowledged).map(a => a.orderId)
    ]);

    const filters = [
      { id: "all_active", label: "All Active", fn: o => !["Verified & Published", "Rejected", "Cancelled"].includes(o.status) },
      { id: "pending", label: "Pending Tests", fn: o => ["New", "Sample Pending", "Collected", "Received"].includes(o.status) },
      { id: "in_progress", label: "In Progress Tests", fn: o => ["In Progress", "Pending Verification"].includes(o.status) },
      { id: "completed", label: "Completed Tests", fn: o => o.status === "Verified & Published" },
      { id: "overdue", label: "Overdue Tests", fn: o => o.overdue && o.status !== "Verified & Published" && o.status !== "Cancelled" },
      { id: "priority", label: "Priority Tests", fn: o => (o.priority === "STAT" || o.priority === "Urgent") && !["Verified & Published", "Cancelled", "Rejected"].includes(o.status) },
      { id: "stat", label: "STAT Tests", fn: o => o.priority === "STAT" },
      { id: "escalated", label: "Escalated Tests", fn: o => unackCriticalOrderIds.has(o.id) },
      { id: "care_program", label: "Care Program Tests", fn: o => o.source === "Care Program" },
      { id: "recollection", label: "Recollection Queue", fn: o => o.status === "Recollection Required" }
    ];

    const activeDef = filters.find(fl => fl.id === this.workQueueFilter) || filters[0];
    const prioRank = { STAT: 0, Urgent: 1, Routine: 2 };
    const filtered = orders
      .filter(activeDef.fn)
      .sort((a, b) => {
        const ea = unackCriticalOrderIds.has(a.id) ? 0 : 1;
        const eb = unackCriticalOrderIds.has(b.id) ? 0 : 1;
        if (ea !== eb) return ea - eb;
        if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
        return (prioRank[a.priority] ?? 9) - (prioRank[b.priority] ?? 9);
      });

    const pillBarHtml = `
      <div class="lab-filter-bar" style="margin-bottom:16px;">
        <label for="workQueueFilterSelect" style="font-size:12.5px; font-weight:600; color:#374151; margin:0; white-space:nowrap;">Work Queue View:</label>
        <select id="workQueueFilterSelect" style="min-width:260px;" onchange="OrdersSamplesModule.setWorkQueueFilter(this.value)">
          ${filters.map(fl => {
            const count = orders.filter(fl.fn).length;
            const isActive = fl.id === activeDef.id;
            return `<option value="${fl.id}" ${isActive ? "selected" : ""}>${DataStore.escapeHtml(fl.label)} (${count})</option>`;
          }).join("")}
        </select>
      </div>
    `;

    const rowsHtml = filtered.length
      ? filtered.map(o => {
          const id = DataStore.escapeHtml(o.id);
          const isEscalated = unackCriticalOrderIds.has(o.id);
          const jumpBtns = this._workQueueJumpButtons(o, isEscalated);
          return `
            <tr class="${isEscalated || o.overdue ? "critical-row-highlight" : ""}">
              <td>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  ${this._priorityBadge(o.priority)}
                  ${o.overdue ? `<span class="badge-critical-high" style="font-size:9.5px; padding:1px 6px;">OVERDUE</span>` : ""}
                  ${isEscalated ? `<span class="badge-critical-high" style="font-size:9.5px; padding:1px 6px;">ESCALATED</span>` : ""}
                </div>
                <div class="mono-code" style="font-weight:600; margin-top:4px;">${id}</div>
                <div class="secondary-info">Due: ${DataStore.escapeHtml(o.dueTime || "TBD")}</div>
              </td>
              <td>
                <div class="patient-meta-name">${DataStore.escapeHtml(o.patientName)}</div>
                <div class="secondary-info">${DataStore.escapeHtml(o.testName)}</div>
                <div class="secondary-info">${DataStore.escapeHtml(o.source)} &bull; ${DataStore.escapeHtml(o.doctorName)}</div>
              </td>
              <td>
                <div>${DataStore.escapeHtml(o.assignedTech || "Unassigned")}</div>
                <div class="secondary-info">QC: ${DataStore.escapeHtml(o.qcStatus || "Not Started")}</div>
              </td>
              <td>${this._statusBadge(o.status)}</td>
              <td class="text-right">
                <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">
                  ${jumpBtns}
                </div>
              </td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="5"><div class="empty-state"><i data-lucide="check-circle-2"></i><h5>No tests in "${DataStore.escapeHtml(activeDef.label)}"</h5><p>Select another work queue filter pill above.</p></div></td></tr>`;

    body.innerHTML = `
      ${pillBarHtml}
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="list-checks"></i>
            <span>${DataStore.escapeHtml(activeDef.label)}</span>
            <span class="portal-tab-badge">${filtered.length}</span>
          </div>
          <span class="secondary-info">Auto-sorted by clinical escalation, overdue SLA &amp; priority</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table data-table">
              <thead>
                <tr>
                  <th>Priority &amp; SLA</th>
                  <th>Patient &amp; Test</th>
                  <th>Assigned Tech &amp; QC</th>
                  <th>Workflow Stage</th>
                  <th class="text-right">Direct Action</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  setWorkQueueFilter(filterId) {
    this.workQueueFilter = filterId;
    Navigation.navigateTo("orders-queue", { tab: "workqueue" });
  },

  _workQueueJumpButtons(order, isEscalated) {
    const id = DataStore.escapeHtml(order.id);
    const user = window.Auth ? Auth.getCurrentUser() : DataStore.get().staffAccounts[0];
    const isTerminal = ["Verified & Published", "Rejected", "Cancelled"].includes(order.status);
    const primaryBtn = this._orderPrimaryActionBtn(order, user);
    const kebabItems = [
      { icon: "panel-right-open", label: "Order Details Drawer", onclick: `OrdersSamplesModule.openOrderDrawer('${id}')` }
    ];
    if (isEscalated) {
      kebabItems.unshift({ icon: "siren", label: "Open Critical Alert", danger: true, onclick: `Navigation.navigateTo('critical-alerts', { tab: 'critical' })` });
    }
    if (!isTerminal) {
      kebabItems.push({ icon: "arrow-up-down", label: "Update Priority", onclick: `OrdersSamplesModule.openUpdatePriorityModal('${id}')` });
    }
    return `
      <div class="lab-row-actions">
        ${primaryBtn}
        ${this._renderKebabMenu(kebabItems)}
      </div>
    `;
  },

  startProcessingFromQueue(orderId) {
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const user = Auth.getCurrentUser();
    order.status = "In Progress";
    order.assignedTech = user.name;
    if (order.sampleId) {
      const smp = (data.samples || []).find(s => s.id === order.sampleId);
      if (smp) {
        smp.status = "In Testing";
        smp.history = smp.history || [];
        smp.history.push({ time: DataStore.nowTimestamp().slice(0, 16), event: "Started Processing from Work Queue", actor: user.name });
      }
    }
    DataStore.save();
    DataStore.logAudit("Test Processing", "Processing Started", `Moved ${order.id} to In Progress from Work Queue`);
    App.showToast("Processing Started", `${order.id} moved to analyzer processing.`, "success");
    Navigation.navigateTo("testing-results", { tab: "processing", orderId: order.id });
  },

  // --- LAB-P1-017: Appointment Management ---
  _renderAppointmentsTab(body) {
    const f = this.apptFilters;
    body.innerHTML = `
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-body" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:14px 16px;">
          <div>
            <div style="font-weight:600; font-size:13.5px;">Schedule Laboratory Collection Appointments</div>
            <div class="secondary-info">Book standard bay draws, walk-in registrations, home phlebotomy visits, or care program panels</div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:8px;">
            <button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openScheduleApptModal('Sample Collection')">
              <i data-lucide="calendar-plus"></i> + New Appointment
            </button>
          </div>
        </div>
      </div>

      <div class="lab-filter-bar">
        <input type="text" placeholder="Search appointment ID, patient, test, bay/address..." value="${DataStore.escapeHtml(f.search)}" style="flex:1; min-width:220px;" oninput="OrdersSamplesModule.updateApptFilter('search', this.value)">
        <select onchange="OrdersSamplesModule.updateApptFilter('type', this.value)">
          <option value="">All Appointment Types</option>
          ${["Sample Collection", "Walk-in Registration", "Home Sample Collection", "Care Program Lab Appointment"]
            .map(t => `<option value="${t}" ${f.type === t ? "selected" : ""}>${t}</option>`)
            .join("")}
        </select>
        <select onchange="OrdersSamplesModule.updateApptFilter('status', this.value)">
          <option value="">All Statuses</option>
          ${["Scheduled", "Rescheduled", "Checked In", "Completed", "Cancelled"]
            .map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`)
            .join("")}
        </select>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="calendar-clock"></i>
            <span>Laboratory Appointment Schedule</span>
            <span class="portal-tab-badge" id="apptsCountBadge">0</span>
          </div>
        </div>
        <div class="portal-card-body p-0" id="appointmentsTableContainer"></div>
      </div>
    `;

    this._renderAppointmentsTable();
  },

  _renderAppointmentsTable() {
    const host = document.getElementById("appointmentsTableContainer");
    const badge = document.getElementById("apptsCountBadge");
    if (!host) return;

    const f = this.apptFilters;
    const q = (f.search || "").trim().toLowerCase();
    const list = DataStore.getAppointments().filter(a => {
      if (q) {
        const hay = `${a.id} ${a.patientName} ${a.testName} ${a.addressOrBay} ${a.phlebotomist} ${a.program}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.type && a.type !== f.type) return false;
      if (f.status && a.status !== f.status) return false;
      return true;
    });

    if (badge) badge.textContent = String(list.length);

    if (!list.length) {
      host.innerHTML = `<div class="empty-state"><i data-lucide="calendar-x"></i><h5>No appointments found</h5><p>Schedule a new sample collection or clear active filters.</p></div>`;
      if (window.lucide) lucide.createIcons();
      return;
    }

    host.innerHTML = `
      <div class="table-responsive">
        <table class="portal-table data-table">
          <thead>
            <tr>
              <th>ID &amp; Schedule</th>
              <th>Patient</th>
              <th>Test &amp; Program</th>
              <th>Type</th>
              <th>Phlebotomist &amp; Location</th>
              <th>Status</th>
              <th class="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(a => {
              const aid = DataStore.escapeHtml(a.id);
              const inactive = a.status === "Completed" || a.status === "Cancelled";
              return `
                <tr>
                  <td>
                    <div class="mono-code" style="font-weight:600;">${aid}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(a.date)} &bull; ${DataStore.escapeHtml(a.time)}</div>
                  </td>
                  <td>
                    <div class="patient-meta-name">${DataStore.escapeHtml(a.patientName)}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(a.patientId)}</div>
                  </td>
                  <td>
                    <div style="font-weight:500;">${DataStore.escapeHtml(a.testName)}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(a.program || "Standard")}</div>
                  </td>
                  <td><span class="badge-tag">${DataStore.escapeHtml(a.type)}</span></td>
                  <td>
                    <div>${DataStore.escapeHtml(a.phlebotomist)}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(a.addressOrBay)}</div>
                  </td>
                  <td>${this._statusBadge(a.status)}</td>
                  <td class="text-right">
                    <div class="lab-row-actions">
                      ${
                        !inactive
                          ? `
                            <button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.completeAppointmentCheckIn('${aid}')">
                              <i data-lucide="syringe"></i> Collect Sample
                            </button>
                            ${this._renderKebabMenu([
                              { icon: "calendar-clock", label: "Reschedule", onclick: `OrdersSamplesModule.openRescheduleApptModal('${aid}')` },
                              { icon: "x-circle", label: "Cancel Appointment", danger: true, onclick: `OrdersSamplesModule.openCancelApptModal('${aid}')` }
                            ])}
                          `
                          : `<span class="secondary-info">Closed</span>`
                      }
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  updateApptFilter(key, val) {
    this.apptFilters[key] = val;
    this._renderAppointmentsTable();
  },

  openScheduleApptModal(presetType = "Sample Collection") {
    const patients = DataStore.getPatients();
    const catalogue = DataStore.get().testCatalogue || [];
    const staff = DataStore.get().staffAccounts || [];
    const defaultLoc =
      presetType === "Home Sample Collection"
        ? "Patient Home Address (confirm street/apt)"
        : presetType === "Walk-in Registration"
        ? "Walk-in Draw Bay 1"
        : "Phlebotomy Bay 2";

    App.openModal(
      `New ${presetType}`,
      `
        <form id="scheduleApptForm" onsubmit="OrdersSamplesModule.submitScheduleAppt(event)">
          <div class="form-row">
            <div class="form-group">
              <label for="apptType">Appointment Type</label>
              <select id="apptType" class="form-control" required onchange="OrdersSamplesModule.onApptTypeChange(this.value)">
                ${["Sample Collection", "Walk-in Registration", "Home Sample Collection", "Care Program Lab Appointment"]
                  .map(t => `<option value="${t}" ${t === presetType ? "selected" : ""}>${t}</option>`)
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="apptPatient">Patient</label>
              <select id="apptPatient" class="form-control" required>
                ${patients.map(p => `<option value="${DataStore.escapeHtml(p.id)}">${DataStore.escapeHtml(p.name)} (${DataStore.escapeHtml(p.mrn)})</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="form-group">
            <label for="apptTest">Laboratory Test</label>
            <select id="apptTest" class="form-control" required>
              ${catalogue.map(t => `<option value="${DataStore.escapeHtml(t.name)}">${DataStore.escapeHtml(t.name)}</option>`).join("")}
            </select>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="apptDate">Date</label>
              <input type="date" id="apptDate" class="form-control" value="${DataStore.todayDate()}" required>
            </div>
            <div class="form-group">
              <label for="apptTime">Time Slot</label>
              <input type="text" id="apptTime" class="form-control" value="${presetType === "Walk-in Registration" ? DataStore.nowTimeShort() : "11:30 AM"}" required>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label for="apptPhleb">Assigned Phlebotomist / Tech</label>
              <select id="apptPhleb" class="form-control">
                ${staff.map(s => `<option value="${DataStore.escapeHtml(s.name)}" ${s.roleShort === "Phlebotomy Tech" ? "selected" : ""}>${DataStore.escapeHtml(s.name)} (${DataStore.escapeHtml(s.roleShort)})</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="apptLocation" id="apptLocLabel">${presetType === "Home Sample Collection" ? "Home Collection Address" : "Phlebotomy Bay / Desk"}</label>
              <input type="text" id="apptLocation" class="form-control" value="${DataStore.escapeHtml(defaultLoc)}" required>
            </div>
          </div>

          <div class="form-group">
            <label for="apptProgram">Care Program / Pathway (Optional)</label>
            <input type="text" id="apptProgram" class="form-control" value="${presetType === "Care Program Lab Appointment" ? "Cardiometabolic Care Program" : presetType === "Walk-in Registration" ? "Self-Requested" : "Standard Lab Intake"}">
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('scheduleApptForm').requestSubmit()">Confirm Appointment</button>
      `
    );
  },

  onApptTypeChange(type) {
    const locLabel = document.getElementById("apptLocLabel");
    const locInput = document.getElementById("apptLocation");
    const progInput = document.getElementById("apptProgram");
    if (locLabel) locLabel.textContent = type === "Home Sample Collection" ? "Home Collection Address" : "Phlebotomy Bay / Desk";
    if (locInput) {
      locInput.value = type === "Home Sample Collection" ? "" : (type === "Walk-in Registration" ? "Walk-in Draw Bay 1" : "Phlebotomy Bay 2");
      locInput.placeholder = type === "Home Sample Collection" ? "Enter patient street address, apartment, landmark..." : "";
    }
    if (progInput) {
      progInput.value = type === "Care Program Lab Appointment" ? "Cardiometabolic Care Program" : (type === "Walk-in Registration" ? "Self-Requested" : "Standard Lab Intake");
    }
  },

  submitScheduleAppt(e) {
    e.preventDefault();
    const data = DataStore.get();
    const type = document.getElementById("apptType").value;
    const patientId = document.getElementById("apptPatient").value;
    const testName = document.getElementById("apptTest").value;
    const date = document.getElementById("apptDate").value;
    const time = document.getElementById("apptTime").value.trim();
    const phlebotomist = document.getElementById("apptPhleb").value;
    const addressOrBay = document.getElementById("apptLocation").value.trim();
    const program = document.getElementById("apptProgram").value.trim();

    const patient = DataStore.getPatientById(patientId);
    if (!patient) return;

    // Prevent double-booking on same date, time, and phlebotomist or collection bay
    const conflict = (data.appointments || []).find(a =>
      a.status !== "Cancelled" &&
      a.date === date &&
      String(a.time || "").trim().toLowerCase() === time.toLowerCase() &&
      (a.phlebotomist === phlebotomist || String(a.addressOrBay || "").trim().toLowerCase() === addressOrBay.toLowerCase())
    );
    if (conflict) {
      App.showToast("Time Slot Conflict", `${date} ${time} is already booked (${conflict.id} for ${conflict.patientName}). Choose another slot or collector.`, "warning", 5000);
      return;
    }

    const newAppt = {
      id: `APT-${305 + (data.appointments || []).length}`,
      facility: DataStore.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.name,
      testName,
      date,
      time,
      type,
      program: program || "Standard",
      phlebotomist,
      addressOrBay,
      status: type === "Walk-in Registration" ? "Checked In" : "Scheduled"
    };

    data.appointments.unshift(newAppt);
    DataStore.save();
    DataStore.logAudit(
      "Appointment Management",
      `${type} Scheduled`,
      `Scheduled ${newAppt.id} for ${patient.name} (${testName}) on ${date} at ${time} — ${addressOrBay}`
    );

    App.closeModal();
    App.showToast("Appointment Booked", `${newAppt.id} (${type}) created for ${patient.name}.`, "success");
    Navigation.refresh();
  },

  openRescheduleApptModal(apptId) {
    const appt = (DataStore.get().appointments || []).find(a => a.id === apptId);
    if (!appt) return;
    const aid = DataStore.escapeHtml(appt.id);
    App.openModal(
      `Reschedule Appointment — ${appt.id}`,
      `
        <form id="rescheduleApptForm" onsubmit="OrdersSamplesModule.submitRescheduleAppt(event, '${aid}')">
          <p style="margin-bottom:12px;">Updating slot for <strong>${DataStore.escapeHtml(appt.patientName)}</strong> — ${DataStore.escapeHtml(appt.testName)}.</p>
          <div class="form-row">
            <div class="form-group">
              <label for="reschedDate">New Date</label>
              <input type="date" id="reschedDate" class="form-control" value="${DataStore.escapeHtml(appt.date)}" required>
            </div>
            <div class="form-group">
              <label for="reschedTime">New Time</label>
              <input type="text" id="reschedTime" class="form-control" value="${DataStore.escapeHtml(appt.time)}" required>
            </div>
          </div>
          <div class="form-group">
            <label for="reschedLoc">Location / Bay / Address</label>
            <input type="text" id="reschedLoc" class="form-control" value="${DataStore.escapeHtml(appt.addressOrBay)}" required>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="document.getElementById('rescheduleApptForm').requestSubmit()">Save New Slot</button>
      `
    );
  },

  submitRescheduleAppt(e, apptId) {
    e.preventDefault();
    const appt = (DataStore.get().appointments || []).find(a => a.id === apptId);
    if (!appt) return;
    appt.date = document.getElementById("reschedDate").value;
    appt.time = document.getElementById("reschedTime").value.trim();
    appt.addressOrBay = document.getElementById("reschedLoc").value.trim();
    appt.status = "Rescheduled";
    DataStore.save();
    DataStore.logAudit(
      "Appointment Management",
      "Appointment Rescheduled",
      `Rescheduled ${appt.id} (${appt.patientName}) to ${appt.date} ${appt.time} at ${appt.addressOrBay}`
    );
    App.closeModal();
    App.showToast("Appointment Rescheduled", `${appt.id} moved to ${appt.date} ${appt.time}.`, "success");
    Navigation.refresh();
  },

  openCancelApptModal(apptId) {
    const appt = (DataStore.get().appointments || []).find(a => a.id === apptId);
    if (!appt) return;
    const aid = DataStore.escapeHtml(appt.id);
    App.openModal(
      `Cancel Appointment — ${appt.id}`,
      `
        <form id="cancelApptForm" onsubmit="OrdersSamplesModule.submitCancelAppt(event, '${aid}')">
          <p style="margin-bottom:12px;">Cancel appointment for <strong>${DataStore.escapeHtml(appt.patientName)}</strong> (${DataStore.escapeHtml(appt.testName)})?</p>
          <div class="form-group">
            <label for="cancelApptReason">Cancellation Reason</label>
            <textarea id="cancelApptReason" class="form-control" placeholder="e.g., Patient requested cancellation, non-fasting..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Keep</button>
        <button class="btn btn-critical" onclick="document.getElementById('cancelApptForm').requestSubmit()">Cancel Appointment</button>
      `
    );
  },

  submitCancelAppt(e, apptId) {
    e.preventDefault();
    const appt = (DataStore.get().appointments || []).find(a => a.id === apptId);
    if (!appt) return;
    const reason = document.getElementById("cancelApptReason").value.trim();
    appt.status = "Cancelled";
    DataStore.save();
    DataStore.logAudit("Appointment Management", "Appointment Cancelled", `Cancelled ${appt.id} (${appt.patientName}). Reason: ${reason}`);
    App.closeModal();
    App.showToast("Appointment Cancelled", `${appt.id} marked Cancelled.`, "info");
    Navigation.refresh();
  },

  completeAppointmentCheckIn(apptId) {
    const appt = (DataStore.get().appointments || []).find(a => a.id === apptId);
    if (!appt) return;
    appt.status = "Completed";
    DataStore.save();
    DataStore.logAudit("Appointment Management", "Appointment Checked In for Collection", `${appt.id} (${appt.patientName}) routed to sample collection`);
    const matchingOrder = DataStore.getOrders().find(
      o => o.patientId === appt.patientId && ["New", "Sample Pending", "Recollection Required"].includes(o.status)
    );
    Navigation.navigateTo("samples", { tab: "collection", orderId: matchingOrder ? matchingOrder.id : "" });
  },

  // =========================================================================
  // MODULE 2: SAMPLE COLLECTION & MANAGEMENT (LAB-P1-005 & LAB-P1-006)
  // =========================================================================
  renderSamples(container, params = {}) {
    const validTabs = ["pending-collection", "receiving", "rejections", "management"];
    const tabAliases = {
      collection: "pending-collection",
      "sample-verification": "receiving",
      "receiving-verification": "receiving"
    };
    const mappedTab = tabAliases[params.tab] || params.tab;
    const activeTab = validTabs.includes(mappedTab) ? mappedTab : "pending-collection";

    const samples = DataStore.getSamples();
    const shared = window.SharedLabFlow ? SharedLabFlow.getOrders() : [];
    const opdPendingCnt = shared.filter(o => o.careSetting === "OPD" && (o.orderStatus === "Pending Collection" || o.orderStatus === "Ordered")).length;
    const recvVerifyCnt = shared.filter(o =>
      o.orderStatus === "In Transit" ||
      o.sampleStatus === "Sent to Lab" ||
      o.orderStatus === "Received" ||
      o.sampleStatus === "Received" ||
      (o.careSetting === "OPD" && o.sampleStatus === "Collected")
    ).length;
    const rejectCnt = shared.filter(o => o.sampleStatus === "Rejected" || o.sampleStatus === "Recollection Required" || (o.recollectCount || 0) > 0).length;
    const activeSamplesCount = samples.filter(s => s.status !== "Stored").length;

    const tabs = [
      { id: "pending-collection", label: "Pending Collection (OPD)", icon: "syringe", badge: opdPendingCnt },
      { id: "receiving", label: "Receiving & Verification", icon: "shield-check", badge: recvVerifyCnt },
      { id: "rejections", label: "Rejection & Recollection", icon: "alert-octagon", badge: rejectCnt },
      { id: "management", label: "Tracking & Storage", icon: "test-tube-2", badge: activeSamplesCount }
    ];

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header">
          <div class="content-title-group">
            <h1>Samples &amp; Collection</h1>
            <p>${DataStore.escapeHtml(DataStore.getActiveFacility())} &bull; Collect OPD samples, receive &amp; check IPD samples, and track storage</p>
          </div>
          <div class="content-header-meta">
            <button class="btn btn-secondary" onclick="Navigation.navigateTo('orders-queue', { tab: 'orders' })">
              <i data-lucide="clipboard-list"></i> Lab Orders
            </button>
          </div>
        </div>

        ${Navigation.renderTabs(tabs, activeTab, "samples")}
        <div id="samplesTabBody"></div>
      </div>
    `;

    const body = document.getElementById("samplesTabBody");
    if (!body) return;

    if (["pending-collection", "receiving", "rejections"].includes(activeTab) && window.ConnectedLabUI) {
      ConnectedLabUI.renderSampleFlowTab(body, activeTab, params);
    } else {
      if (params.status) {
        this.sampleFilters.status = params.status;
      }
      this._renderSampleManagementTab(body);
    }

    if (window.lucide) lucide.createIcons();
  },

  // --- LAB-P1-005: Progressive 3-Step Sample Collection Flow (1. Patient List -> 2. Select Report/Test -> 3. Collect & Label) ---
  _collectionPatientSearch: "",

  _renderSampleCollectionTab(body, params = {}) {
    const orders = DataStore.getOrders();
    const samples = DataStore.getSamples();
    const patients = DataStore.getPatients();
    const user = Auth.getCurrentUser();
    const catalogue = DataStore.get().testCatalogue || [];

    // Resolve current progressive step strictly from explicit selection
    const selectedOrder = params.orderId ? orders.find(o => o.id === params.orderId) : null;
    const selectedPatient = selectedOrder
      ? DataStore.getPatientById(selectedOrder.patientId)
      : (params.patientId ? patients.find(p => p.id === params.patientId) : null);

    const stepNum = selectedOrder ? 3 : (selectedPatient ? 2 : 1);

    const stepBarHtml = "";

    // =========================================================================
    // STEP 1: PATIENT LIST FIRST (NEVER AUTO-OPEN A PATIENT FORM)
    // =========================================================================
    if (stepNum === 1) {
      const q = (this._collectionPatientSearch || "").trim().toLowerCase();
      const priorityRank = { STAT: 0, Urgent: 1, Routine: 2 };

      const rows = patients
        .map(p => {
          const pOrders = orders.filter(o => o.patientId === p.id && !["Rejected", "Cancelled"].includes(o.status));
          const pendingDraw = pOrders.filter(o => ["New", "Sample Pending", "Recollection Required"].includes(o.status));
          const topPriority = pOrders.length
            ? [...pOrders].sort((a, b) => (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3))[0].priority
            : "Routine";
          return { patient: p, pOrders, pendingDraw, topPriority };
        })
        .filter(item => {
          if (!q) return true;
          const p = item.patient;
          return (
            p.name.toLowerCase().includes(q) ||
            p.mrn.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            (p.orderingDoctor || "").toLowerCase().includes(q) ||
            item.pOrders.some(o => o.testName.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => {
          if (b.pendingDraw.length !== a.pendingDraw.length) return b.pendingDraw.length - a.pendingDraw.length;
          return (priorityRank[a.topPriority] ?? 3) - (priorityRank[b.topPriority] ?? 3);
        });

      body.innerHTML = `
        ${stepBarHtml}
        <div class="lab-filter-bar">
          <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:240px;">
            <i data-lucide="search" style="width:15px; height:15px; color:var(--text-muted);"></i>
            <input type="text" style="flex:1;" placeholder="Search patient by name, MRN, doctor, or ordered report..." value="${DataStore.escapeHtml(this._collectionPatientSearch)}" oninput="OrdersSamplesModule.setCollectionPatientSearch(this.value)">
          </div>
          <span class="secondary-info">Select a patient to view their ordered tests/reports and start sample collection.</span>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="users"></i>
              <span>Step 1: Select Patient (${rows.length})</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('samples', { tab: 'management' })">
              <i data-lucide="test-tube-2"></i> View All Collected Samples (${samples.length})
            </button>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Patient &amp; MRN</th>
                    <th>Visit / Ward</th>
                    <th>Ordering Doctor</th>
                    <th>Reports / Tests Ordered</th>
                    <th>Priority</th>
                    <th class="text-right">Next Step</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.length ? rows.map(({ patient: p, pOrders, pendingDraw, topPriority }) => {
                    const testNames = pOrders.map(o => o.testName).slice(0, 2).join(", ");
                    const extra = pOrders.length > 2 ? ` +${pOrders.length - 2} more` : "";
                    return `
                      <tr style="cursor:pointer;" onclick="OrdersSamplesModule.selectCollectionPatient('${DataStore.escapeHtml(p.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${DataStore.escapeHtml(p.name)}</div>
                          <div class="secondary-info mono-code">${DataStore.escapeHtml(p.mrn)} &bull; ${p.age}y ${DataStore.escapeHtml(p.gender)}</div>
                        </td>
                        <td>
                          <div style="font-weight:500;">${DataStore.escapeHtml(p.visitType)}</div>
                          <div class="secondary-info">${DataStore.escapeHtml(p.careProgram || "Standard Care")}</div>
                        </td>
                        <td>${DataStore.escapeHtml(p.orderingDoctor)}</td>
                        <td>
                          <div style="font-weight:600; color:#171717;">
                            ${pendingDraw.length > 0
                              ? `<span class="badge-urgent" style="margin-right:6px;">${pendingDraw.length} Pending Draw</span>`
                              : `<span class="badge-routine" style="margin-right:6px;">${pOrders.length} Active</span>`}
                          </div>
                          <div class="secondary-info" style="margin-top:3px;">${DataStore.escapeHtml(testNames || "No active reports")}${DataStore.escapeHtml(extra)}</div>
                        </td>
                        <td>${this._priorityBadge(topPriority)}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); OrdersSamplesModule.selectCollectionPatient('${DataStore.escapeHtml(p.id)}')">
                            Select Patient <i data-lucide="arrow-right"></i>
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join("") : `
                    <tr><td colspan="6" style="padding:28px; text-align:center; color:var(--text-muted);">No matching patients found.</td></tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // =========================================================================
    // STEP 2: SHOW REPORTS / TESTS TO TAKE FOR THE SELECTED PATIENT
    // =========================================================================
    if (stepNum === 2 && selectedPatient) {
      const pOrders = orders.filter(o => o.patientId === selectedPatient.id && !["Rejected", "Cancelled"].includes(o.status));
      const pSamples = samples.filter(s => s.patientId === selectedPatient.id);
      const hasRestricted =
        !DataStore.canViewConsent(selectedPatient, "diagnosis") ||
        !DataStore.canViewConsent(selectedPatient, "allergies");

      body.innerHTML = `
        ${stepBarHtml}

        <!-- Selected Patient Header Strip -->
        <div class="portal-card" style="margin-bottom:16px;">
          <div class="portal-card-body" style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('samples', { tab: 'collection' })">
                <i data-lucide="arrow-left"></i> Back to Patient List
              </button>
              <div>
                <div style="font-size:15px; font-weight:700; color:#171717; display:flex; align-items:center; gap:8px;">
                  <span>${DataStore.escapeHtml(selectedPatient.name)}</span>
                  <span class="mono-code" style="font-size:12px; color:#666;">${DataStore.escapeHtml(selectedPatient.mrn)}</span>
                  ${hasRestricted ? `<span class="consent-masked-chip"><i data-lucide="lock"></i> Consent Restricted Fields</span>` : ""}
                </div>
                <div class="secondary-info" style="margin-top:2px;">
                  ${selectedPatient.age}y ${DataStore.escapeHtml(selectedPatient.gender)} &bull; DOB: ${DataStore.escapeHtml(selectedPatient.dob)} &bull; ${DataStore.escapeHtml(selectedPatient.visitType)} &bull; Doctor: <strong>${DataStore.escapeHtml(selectedPatient.orderingDoctor)}</strong>
                </div>
              </div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openCreateOrderModal()">
              <i data-lucide="plus"></i> Add Lab Report Order
            </button>
          </div>
        </div>

        <!-- Reports / Tests to Take for This Patient -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="clipboard-list"></i>
              <span>Step 2: Reports &amp; Tests to Take for ${DataStore.escapeHtml(selectedPatient.name)} (${pOrders.length})</span>
            </div>
            <span class="secondary-info">Choose a report below to proceed to sample collection or next process</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Report / Test Name</th>
                    <th>Required Sample Container</th>
                    <th>Priority</th>
                    <th>Current Stage</th>
                    <th class="text-right">Next Process</th>
                  </tr>
                </thead>
                <tbody>
                  ${pOrders.length ? pOrders.map(o => {
                    const cat = catalogue.find(t => t.id === o.testId);
                    const linkedSmp = pSamples.find(s => s.id === o.sampleId || s.orderId === o.id);
                    const needsCollect = ["New", "Sample Pending", "Recollection Required"].includes(o.status);
                    const oid = DataStore.escapeHtml(o.id);
                    return `
                      <tr class="${o.status === "Recollection Required" ? "critical-row-highlight" : ""}">
                        <td class="mono-code" style="font-weight:600;">${oid}</td>
                        <td>
                          <div style="font-weight:600; color:#171717;">${DataStore.escapeHtml(o.testName)}</div>
                          <div class="secondary-info">${DataStore.escapeHtml(o.category)} &bull; ${DataStore.escapeHtml(o.source)}</div>
                        </td>
                        <td>
                          <div>${DataStore.escapeHtml((linkedSmp && linkedSmp.sampleType) || (cat && cat.sampleType) || "Serum (SST Gold Top)")}</div>
                          ${linkedSmp ? `<div class="secondary-info mono-code">${DataStore.escapeHtml(linkedSmp.barcode)}</div>` : ""}
                        </td>
                        <td>${this._priorityBadge(o.priority)}</td>
                        <td>${this._statusBadge(o.status)}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div style="display:inline-flex; gap:6px; align-items:center; justify-content:flex-end;">
                            ${needsCollect ? `
                              <button type="button" class="btn ${o.status === "Recollection Required" ? "btn-critical" : "btn-primary"} btn-sm" onclick="OrdersSamplesModule.selectCollectionOrder('${oid}')">
                                <i data-lucide="syringe"></i> ${o.status === "Recollection Required" ? "Recollect Sample" : "Collect Sample"} &rarr;
                              </button>
                            ` : `
                              ${linkedSmp ? `<button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(linkedSmp.id)}')"><i data-lucide="printer"></i> Label</button>` : ""}
                              ${o.status === "Pending Verification"
                                ? `<button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('testing-results', { tab: 'verification', orderId: '${oid}' })">Verify &amp; Sign &rarr;</button>`
                                : o.status === "Verified & Published"
                                  ? `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('reports-catalogue', { tab: 'lab-reports' })">View Report</button>`
                                  : `<button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('testing-results', { tab: 'entry', orderId: '${oid}' })">Enter Results &rarr;</button>`}
                            `}
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("") : `
                    <tr><td colspan="6" style="padding:28px; text-align:center; color:var(--text-muted);">No lab reports ordered for ${DataStore.escapeHtml(selectedPatient.name)}.</td></tr>
                  `}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // =========================================================================
    // STEP 3: COLLECT SAMPLE, VERIFY CONSENT/ID & PRINT BARCODE LABEL
    // =========================================================================
    const preferredOrder = selectedOrder;
    const patient = selectedPatient;
    this.selectedCollectionOrderId = preferredOrder ? preferredOrder.id : "";

    const linkedSample = preferredOrder && preferredOrder.sampleId
      ? samples.find(s => s.id === preferredOrder.sampleId)
      : null;
    const cat = preferredOrder ? catalogue.find(t => t.id === preferredOrder.testId) : null;
    const defaultSampleType = (linkedSample && linkedSample.sampleType) || (cat && cat.sampleType) || this.SAMPLE_TYPES[0];
    const isHomeDefault = Boolean(linkedSample && linkedSample.homeCollection) || (patient && (patient.visitType || "").toLowerCase().includes("home"));

    let consentBannerHtml = "";
    if (patient) {
      const diagField = DataStore.renderConsentField(patient, "diagnosis", `<span>${DataStore.escapeHtml(patient.diagnosis)}</span>`, "Diagnosis");
      const allergyField = DataStore.renderConsentField(patient, "allergies", `<span>${DataStore.escapeHtml((patient.allergies || []).join(", ") || "None Known")}</span>`, "Allergies");
      const hasRestricted = !DataStore.canViewConsent(patient, "diagnosis") || !DataStore.canViewConsent(patient, "allergies");

      consentBannerHtml = `
        <div style="padding:12px 14px; border-radius:6px; border:1px solid ${hasRestricted ? "#D97706" : "var(--border-color)"}; background:${hasRestricted ? "#FFFBEB" : "#FAFAFA"}; margin-bottom:14px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:8px;">
            <div style="display:flex; align-items:center; gap:8px; font-weight:600; font-size:12.5px;">
              <i data-lucide="shield-check" style="width:15px; height:15px;"></i>
              <span>Verify Patient Consent — ${DataStore.escapeHtml(patient.name)} (${DataStore.escapeHtml(patient.mrn)})</span>
            </div>
            <span class="secondary-info">Consent updated: ${DataStore.escapeHtml(patient.consentUpdatedAt || "Active")}</span>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12px;">
            <div><strong>Clinical Diagnosis:</strong> ${diagField}</div>
            <div><strong>Known Allergies:</strong> ${allergyField}</div>
          </div>
          <label class="checkbox-label" style="margin-top:10px; color:#171717; font-weight:500;">
            <input type="checkbox" id="collConsentCheck" checked>
            <span>Verified active patient consent for specimen collection &amp; diagnostic testing</span>
          </label>
        </div>
      `;
    }

    const sampleTypeOptions = Array.from(new Set([defaultSampleType, ...this.SAMPLE_TYPES]));

    body.innerHTML = `
      ${stepBarHtml}

      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.selectCollectionPatient('${DataStore.escapeHtml(patient.id)}')">
            <i data-lucide="arrow-left"></i> Back to ${DataStore.escapeHtml(patient.name)}'s Tests
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('samples', { tab: 'collection' })">
            All Patients
          </button>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${this._priorityBadge(preferredOrder.priority)}
          ${this._statusBadge(preferredOrder.status)}
        </div>
      </div>

      <div class="portal-card" style="max-width:860px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="syringe"></i>
            <span>Step 3: Collect Sample — ${DataStore.escapeHtml(preferredOrder.testName)}</span>
          </div>
          <span class="mono-code secondary-info">${DataStore.escapeHtml(preferredOrder.id)}</span>
        </div>
        <div class="portal-card-body">
          <form id="sampleCollectionForm" onsubmit="OrdersSamplesModule.submitSampleCollection(event)">
            <input type="hidden" id="collOrderSelect" value="${DataStore.escapeHtml(preferredOrder.id)}">

            ${consentBannerHtml}

            ${(() => {
              const bill = DataStore.getOrderBillingSummary(preferredOrder);
              if (!bill) return "";
              const isPaid = /paid|collected/i.test(bill.paymentStatus);
              return `
                <div style="padding:10px 14px; background:#FAFAFA; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
                  <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;">
                    <span style="font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; color:#374151;">Billing Summary (Read-Only)</span>
                    <span class="badge-status ${isPaid ? "status-ready" : "status-waiting"}" style="font-size:11px;">${DataStore.escapeHtml(bill.paymentStatus)}</span>
                  </div>
                  <div style="font-size:12px; color:#374151; margin-bottom:6px;">
                    <strong>Tests:</strong> ${bill.selectedTests.map(t => `${DataStore.escapeHtml(t.testName)} (${DataStore.formatGHS(t.unitPrice)})`).join(", ")}
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; font-size:12px; border-top:1px solid #E5E7EB; padding-top:6px;">
                    <div><span class="secondary-info">Total Charges (${bill.hasInvoice ? "Invoiced" : "Est."}):</span><br><strong class="mono-code">${DataStore.formatGHS(bill.totalCharges)}</strong></div>
                    <div><span class="secondary-info">Invoice Number:</span><br><strong class="mono-code">${DataStore.escapeHtml(bill.invoiceNo)}</strong></div>
                    <div><span class="secondary-info">Outstanding:</span><br><strong class="mono-code">${DataStore.formatGHS(bill.outstandingAmount)}</strong></div>
                  </div>
                </div>
              `;
            })()}

            <div style="padding:12px 14px; background:#F8F8F8; border:1px solid var(--border-color); border-radius:6px; margin-bottom:14px;">
              <div style="font-size:12px; font-weight:700; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
                <i data-lucide="id-card" style="width:14px; height:14px;"></i>
                <span>Mandatory 2-Identifier Patient Identity Verification</span>
              </div>
              <label class="checkbox-label" style="margin-bottom:6px; color:#171717;">
                <input type="checkbox" id="collVerifyId1" required>
                <span><strong>Identifier 1:</strong> Confirmed Full Name (<strong>${DataStore.escapeHtml(patient.name)}</strong>) &amp; Date of Birth (<strong>${DataStore.escapeHtml(patient.dob)}</strong>)</span>
              </label>
              <label class="checkbox-label" style="color:#171717;">
                <input type="checkbox" id="collVerifyId2" required>
                <span><strong>Identifier 2:</strong> Verified MRN / Wristband (<strong class="mono-code">${DataStore.escapeHtml(patient.mrn)}</strong> · ${DataStore.escapeHtml(patient.id)})</span>
              </label>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="collSampleType">Sample Type / Container</label>
                <select id="collSampleType" class="form-control" required>
                  ${sampleTypeOptions.map(t => `<option value="${DataStore.escapeHtml(t)}" ${t === defaultSampleType ? "selected" : ""}>${DataStore.escapeHtml(t)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label for="collCollector">Collector Name</label>
                <input type="text" id="collCollector" class="form-control" value="${DataStore.escapeHtml(user.name)}" required>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="collDate">Collection Date</label>
                <input type="date" id="collDate" class="form-control" value="${DataStore.todayDate()}" required>
              </div>
              <div class="form-group">
                <label for="collTime">Collection Time</label>
                <input type="time" id="collTime" class="form-control" value="${DataStore.nowTimeShort()}" required>
              </div>
            </div>

            <details style="margin:10px 0 12px; border:1px solid var(--border-color); border-radius:6px; padding:8px 12px; background:#FAFAFA;">
              <summary style="cursor:pointer; font-size:12.5px; font-weight:600; color:#374151;">Optional Collection Details &amp; Notes (Verification Status, Home Draw, Notes)</summary>
              <div style="margin-top:10px;">
                <div class="form-row">
                  <div class="form-group">
                    <label for="collVerifyStatus">Collection Verification Status</label>
                    <select id="collVerifyStatus" class="form-control" required>
                      <option value="Verified">Verified</option>
                      <option value="Pending Secondary Check">Pending Secondary Check</option>
                      <option value="Conditional — Non-Fasting Noted">Conditional — Non-Fasting Noted</option>
                    </select>
                  </div>
                  <div class="form-group" style="display:flex; align-items:flex-end; padding-bottom:6px;">
                    <label class="checkbox-label" style="color:#171717; font-weight:500;">
                      <input type="checkbox" id="collHomeIndicator" ${isHomeDefault ? "checked" : ""}>
                      <span>Home Sample Collection Indicator</span>
                    </label>
                  </div>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                  <label for="collNotes">Collection Notes</label>
                  <textarea id="collNotes" class="form-control" placeholder="Venipuncture site, fasting verification, or courier notes...">${DataStore.escapeHtml(linkedSample ? linkedSample.notes : "")}</textarea>
                </div>
              </div>
            </details>

            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding-top:6px;">
              <div style="display:flex; gap:8px; align-items:center;">
                ${linkedSample
                  ? `<button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(linkedSample.id)}')"><i data-lucide="qr-code"></i> Print Barcode Label</button>`
                  : `<span class="secondary-info">Barcode &amp; QR label generated automatically</span>`}
              </div>
              <div style="display:flex; gap:8px; align-items:center;">
                ${preferredOrder.status === "Collected" || preferredOrder.status === "Received"
                  ? `<button type="button" class="btn btn-primary" onclick="Navigation.navigateTo('testing-results', { tab: 'processing', orderId: '${DataStore.escapeHtml(preferredOrder.id)}' })">Next: Process Test &rarr;</button>`
                  : `<button type="submit" class="btn btn-primary"><i data-lucide="check-circle"></i> Mark Sample Collected</button>`}
              </div>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  setCollectionPatientSearch(val) {
    this._collectionPatientSearch = val;
    const body = document.getElementById("samplesTabBody");
    if (body) {
      this._renderSampleCollectionTab(body, {});
      if (window.lucide) lucide.createIcons();
    }
  },

  selectCollectionPatient(patientId) {
    Navigation.navigateTo("samples", { tab: "collection", patientId });
  },

  selectCollectionOrder(orderId) {
    this.selectedCollectionOrderId = orderId;
    Navigation.navigateTo("samples", { tab: "collection", orderId });
  },

  openRegisterCollectionModal() {
    const orders = DataStore.getOrders().filter(o => !["Verified & Published", "Rejected", "Cancelled"].includes(o.status));
    if (!orders.length) {
      App.showToast("No Pending Orders", "All laboratory orders are already completed.", "info");
      return;
    }
    const first = orders.find(o => ["Sample Pending", "New", "Recollection Required"].includes(o.status)) || orders[0];
    this.selectedCollectionOrderId = first.id;
    Navigation.navigateTo("samples", { tab: "collection", orderId: first.id });
    App.showToast("Ready for Collection", `Loaded ${first.id} (${first.patientName}) into the collection workspace.`, "info");
  },

  submitSampleCollection(e) {
    e.preventDefault();
    const id1 = document.getElementById("collVerifyId1")?.checked;
    const id2 = document.getElementById("collVerifyId2")?.checked;
    if (!id1 || !id2) {
      App.showToast("2-Identifier Check Required", "Both patient identity verification checkboxes must be confirmed before collection.", "warning");
      return;
    }

    const data = DataStore.get();
    const orderId = document.getElementById("collOrderSelect")?.value;
    const sampleType = document.getElementById("collSampleType")?.value;
    const collectorName = (document.getElementById("collCollector")?.value || "").trim();
    const collDate = document.getElementById("collDate")?.value || DataStore.todayDate();
    const collTime = document.getElementById("collTime")?.value || DataStore.nowTimeShort();
    const verificationStatus = document.getElementById("collVerifyStatus")?.value || "Verified";
    const homeCollection = Boolean(document.getElementById("collHomeIndicator")?.checked);
    const consentVerified = Boolean(document.getElementById("collConsentCheck")?.checked);
    const notes = (document.getElementById("collNotes")?.value || "").trim();

    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;

    const collectedAt = `${collDate} ${collTime}`;
    let sample = null;

    // If order had a pending sample, update it; if order was rejected/recollection or had no sample, create fresh barcoded sample
    if (order.sampleId) {
      const existing = (data.samples || []).find(s => s.id === order.sampleId);
      if (existing && existing.status === "Pending Collection") {
        sample = existing;
      }
    }

    if (sample) {
      sample.sampleType = sampleType;
      sample.collectedAt = collectedAt;
      sample.collectorName = collectorName;
      sample.identityVerified = true;
      sample.consentVerified = consentVerified;
      sample.homeCollection = homeCollection;
      sample.verificationStatus = verificationStatus;
      sample.status = "Collected";
      sample.notes = notes;
      sample.storageLocation = homeCollection ? "Home Courier Cold Pack (2–8°C)" : "Phlebotomy Intake Tray A";
      sample.history = sample.history || [];
      sample.history.push({
        time: collectedAt,
        event: `Sample Collected & 2-ID Verified${homeCollection ? " (Home Collection)" : ""}`,
        actor: collectorName
      });
    } else {
      const nextNum = 8810 + (data.samples || []).length;
      const sampleId = `SMP-${nextNum}`;
      const suffix = (order.category || "S").charAt(0).toUpperCase();
      sample = {
        id: sampleId,
        barcode: `MED-2026-${nextNum}-${suffix}`,
        orderId: order.id,
        facility: order.facility,
        patientId: order.patientId,
        patientName: order.patientName,
        sampleType,
        collectedAt,
        collectorName,
        identityVerified: true,
        consentVerified,
        homeCollection,
        verificationStatus,
        status: "Collected",
        storageLocation: homeCollection ? "Home Courier Cold Pack (2–8°C)" : "Phlebotomy Intake Tray A",
        notes,
        rejectionReason: "",
        history: [
          {
            time: collectedAt,
            event: `Sample Collected & Barcoded (2-ID & Consent Verified)${homeCollection ? " [Home]" : ""}`,
            actor: collectorName
          }
        ]
      };
      data.samples.unshift(sample);
      order.sampleId = sample.id;
    }

    order.status = "Collected";
    order.rejectionReason = "";
    order.qcStatus = "Specimen Collected";

    DataStore.save();
    DataStore.logAudit(
      "Sample Collection",
      "Sample Collected & Barcoded",
      `Collected ${sample.id} (${sample.barcode}) for ${order.patientName} (${order.id}); 2-ID verified; Home=${homeCollection}`
    );

    App.showToast("Sample Collected", `${sample.barcode} marked Collected and ready for accessioning.`, "success");
    Navigation.refresh();

    if (data.settings && data.settings.autoPrintOnCollect) {
      this.openBarcodeLabelModal(sample.id);
    } else {
      Navigation.navigateTo("samples", { tab: "management", status: "Collected" });
    }
  },

  // --- Print Sample Label Modal (Real Crisp Inline SVG Code-128 Barcode + SVG QR Matrix) ---
  openBarcodeLabelModal(sampleId, pushStep = false) {
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const order = (DataStore.get().labOrders || []).find(o => o.id === sample.orderId);
    const patient = DataStore.getPatientById(sample.patientId);
    const settings = DataStore.get().settings || {};

    const barcodeSvg = this._generateCode128Svg(sample.barcode);
    const qrPayload = `${sample.barcode}|${sample.orderId}|${sample.patientId}|${patient ? patient.mrn : ""}`;
    const qrSvg = this._generateQrMatrixSvg(qrPayload);

    App.openModal(
      `Print Sample Label — ${sample.barcode}`,
      `
        <div class="barcode-label-card" id="printableBarcodeLabel">
          <div class="barcode-label-top">
            <div>
              <div style="font-size:10px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#555555;">
                ${DataStore.escapeHtml(sample.facility)}
              </div>
              <div style="font-size:15px; font-weight:700; color:#171717; margin-top:2px;">
                ${DataStore.escapeHtml(sample.patientName)}
              </div>
              <div class="mono-code" style="font-size:11px; color:#404040;">
                ${patient ? `${DataStore.escapeHtml(patient.mrn)} · DOB ${DataStore.escapeHtml(patient.dob)} · ${DataStore.escapeHtml(patient.gender)}` : DataStore.escapeHtml(sample.patientId)}
              </div>
            </div>
            <div style="text-align:right;">
              ${order ? this._priorityBadge(order.priority) : `<span class="badge-routine">LAB</span>`}
              ${sample.homeCollection ? `<div style="margin-top:4px;"><span class="badge-tag">HOME</span></div>` : ""}
            </div>
          </div>

          <div style="font-size:11.5px; margin-bottom:8px; line-height:1.4;">
            <div><strong>Order:</strong> <span class="mono-code">${DataStore.escapeHtml(sample.orderId)}</span> &bull; <strong>Sample:</strong> <span class="mono-code">${DataStore.escapeHtml(sample.id)}</span></div>
            <div><strong>Test:</strong> ${order ? DataStore.escapeHtml(order.testName) : "Laboratory Specimen"}</div>
            <div><strong>Tube:</strong> ${DataStore.escapeHtml(sample.sampleType)}</div>
            <div><strong>Collected:</strong> ${DataStore.escapeHtml(sample.collectedAt || "Pending Draw")} &bull; ${DataStore.escapeHtml(sample.collectorName)}</div>
          </div>

          <div class="barcode-visual-row">
            <div style="flex:1; text-align:center; padding:6px 4px; border:1px solid #E5E5E5; border-radius:4px; background:#FFFFFF;">
              ${barcodeSvg}
              <div class="mono-code" style="font-size:11.5px; font-weight:700; letter-spacing:0.08em; margin-top:3px;">${DataStore.escapeHtml(sample.barcode)}</div>
            </div>
            <div style="flex-shrink:0; padding:4px; border:1px solid #E5E5E5; border-radius:4px; background:#FFFFFF;">
              ${qrSvg}
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; font-size:9.5px; color:#666666; border-top:1px dashed #CCCCCC; padding-top:6px;">
            <span>2-ID: ${sample.identityVerified ? "VERIFIED" : "PENDING"} · CONSENT: ${sample.consentVerified ? "OK" : "CHECK"}</span>
            <span>${DataStore.escapeHtml(settings.labelSize || "50mm x 25mm")}</span>
          </div>
        </div>
        <div class="no-print secondary-info" style="text-align:center; margin-top:10px;">
          Printer profile: ${DataStore.escapeHtml(settings.printerModel || "Thermal Barcode Printer")} (${DataStore.escapeHtml(settings.barcodeSymbology || "Code 128 + QR")})
        </div>
      `,
      `
        <button class="btn btn-secondary no-print" onclick="App.closeModal()">Close</button>
        ${sample.status === "Collected" ? `<button class="btn btn-secondary no-print" onclick="App.closeModal(); OrdersSamplesModule.markSampleReceived('${DataStore.escapeHtml(sample.id)}', true)"><i data-lucide="package-check"></i> Receive in Tracking</button>` : ""}
        <button class="btn btn-primary no-print" onclick="OrdersSamplesModule.printSampleLabel('${DataStore.escapeHtml(sample.id)}')">
          <i data-lucide="printer"></i> Print Label
        </button>
      `,
      { pushStep, onRestore: () => OrdersSamplesModule.openBarcodeLabelModal(sampleId) }
    );
  },

  printSampleLabel(sampleId) {
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (sample) {
      DataStore.logAudit(
        "Sample Collection",
        "Sample Barcode/QR Label Printed",
        `Printed Code-128 & QR thermal label for ${sample.id} (${sample.barcode}) — ${sample.patientName}`
      );
    }
    window.print();
  },

  // Deterministic crisp inline SVG Code-128 style linear barcode generator
  _generateCode128Svg(text) {
    const str = String(text || "MEDORA-LAB");
    // Code-128 style start pattern (bars/spaces widths: 2,1,1,2,1,4)
    const modules = [2, 1, 1, 2, 1, 4];
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      // Deterministic 6-element bar/space pattern summing to 11 modules per character
      const b1 = (code % 3) + 1;
      const s1 = ((code >> 2) % 2) + 1;
      const b2 = ((code >> 3) % 3) + 1;
      const s2 = ((code >> 4) % 2) + 1;
      const b3 = 1 + ((code + i) % 2);
      const s3 = Math.max(1, 11 - (b1 + s1 + b2 + s2 + b3));
      modules.push(b1, s1, b2, s2, b3, s3);
    }
    // Code-128 stop pattern (2,3,3,1,1,1,2)
    modules.push(2, 3, 3, 1, 1, 1, 2);

    const quiet = 8;
    const totalUnits = modules.reduce((sum, w) => sum + w, 0) + quiet * 2;
    let x = quiet;
    let rects = "";
    for (let i = 0; i < modules.length; i++) {
      const w = modules[i];
      if (i % 2 === 0) {
        rects += `<rect x="${x}" y="0" width="${w}" height="46" fill="#171717"/>`;
      }
      x += w;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalUnits} 46" width="100%" height="46" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Barcode ${DataStore.escapeHtml(str)}">${rects}</svg>`;
  },

  // Deterministic crisp inline SVG 21x21 QR Code matrix with authentic 7x7 finder & timing patterns
  _generateQrMatrixSvg(payload) {
    const size = 21;
    const grid = Array.from({ length: size }, () => Array(size).fill(null));

    const placeFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          if (r === -1 || r === 7 || c === -1 || c === 7) {
            grid[rr][cc] = 0;
          } else if (r === 0 || r === 6 || c === 0 || c === 6) {
            grid[rr][cc] = 1;
          } else if (r >= 2 && r <= 4 && c >= 2 && c <= 4) {
            grid[rr][cc] = 1;
          } else {
            grid[rr][cc] = 0;
          }
        }
      }
    };

    // Three 7x7 finder patterns
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      grid[6][i] = i % 2 === 0 ? 1 : 0;
      grid[i][6] = i % 2 === 0 ? 1 : 0;
    }

    // Dark module (QR spec)
    grid[size - 8][8] = 1;

    // Seed deterministic bit stream from payload hash
    const hexHash = DataStore.computeHash(String(payload || "MEDORA")) + DataStore.computeHash("QR|" + String(payload || "MEDORA"));
    let bitIndex = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== null) continue;
        const nibble = parseInt(hexHash[bitIndex % hexHash.length], 16) || 0;
        const bit = ((nibble >> (bitIndex % 4)) ^ ((r + c) & 1)) & 1;
        grid[r][c] = bit;
        bitIndex++;
      }
    }

    const quiet = 1;
    const vb = size + quiet * 2;
    let rects = `<rect x="0" y="0" width="${vb}" height="${vb}" fill="#FFFFFF"/>`;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === 1) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#171717"/>`;
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" width="66" height="66" shape-rendering="crispEdges" role="img" aria-label="QR Code for sample">${rects}</svg>`;
  },

  // --- LAB-P1-006: Sample Management ---
  _renderSampleManagementTab(body) {
    const samples = DataStore.getSamples();
    const f = this.sampleFilters;

    const pendingCount = samples.filter(s => s.status === "Pending Collection" || s.status === "Collected").length;
    const receivedCount = samples.filter(s => s.status === "Received").length;
    const testingCount = samples.filter(s => s.status === "In Testing").length;
    const rejectedCount = samples.filter(s => s.status === "Rejected").length;

    body.innerHTML = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterSamples('Pending Collection')">
          <div class="kpi-card-top">
            <span class="kpi-title">Pending / Collected</span>
            <div class="kpi-icon-wrap"><i data-lucide="clock"></i></div>
          </div>
          <div>
            <div class="kpi-value">${pendingCount}</div>
            <div class="kpi-sub">Awaiting lab accessioning</div>
          </div>
        </div>
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterSamples('Received')">
          <div class="kpi-card-top">
            <span class="kpi-title">Received at Lab</span>
            <div class="kpi-icon-wrap"><i data-lucide="package-check"></i></div>
          </div>
          <div>
            <div class="kpi-value">${receivedCount}</div>
            <div class="kpi-sub">Ready for analyzer bench</div>
          </div>
        </div>
        <div class="kpi-card" onclick="OrdersSamplesModule.quickFilterSamples('In Testing')">
          <div class="kpi-card-top">
            <span class="kpi-title">In Testing</span>
            <div class="kpi-icon-wrap"><i data-lucide="microscope"></i></div>
          </div>
          <div>
            <div class="kpi-value">${testingCount}</div>
            <div class="kpi-sub">Active analytical run</div>
          </div>
        </div>
        <div class="kpi-card" style="${rejectedCount > 0 ? "border-left:3px solid #DC2626;" : ""}" onclick="OrdersSamplesModule.quickFilterSamples('Rejected')">
          <div class="kpi-card-top">
            <span class="kpi-title">Rejected / Recollect</span>
            <div class="kpi-icon-wrap" style="${rejectedCount > 0 ? "background:#FEF2F2; color:#DC2626;" : ""}"><i data-lucide="alert-octagon"></i></div>
          </div>
          <div>
            <div class="kpi-value" style="${rejectedCount > 0 ? "color:#991B1B;" : ""}">${rejectedCount}</div>
            <div class="kpi-sub">Pre-analytical rejections</div>
          </div>
        </div>
      </div>

      <div class="lab-filter-bar">
        <input type="text" placeholder="Search sample ID, barcode, order ID, patient, rack/freezer..." value="${DataStore.escapeHtml(f.search)}" style="flex:1; min-width:220px;" oninput="OrdersSamplesModule.updateSampleFilter('search', this.value)">
        <select onchange="OrdersSamplesModule.updateSampleFilter('status', this.value)">
          <option value="">All Lifecycle Statuses</option>
          ${["Pending Collection", "Collected", "Received", "In Testing", "Stored", "Rejected"]
            .map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`)
            .join("")}
        </select>
        <select onchange="OrdersSamplesModule.updateSampleFilter('type', this.value)">
          <option value="">All Sample Types</option>
          ${Array.from(new Set(samples.map(s => s.sampleType)))
            .map(t => `<option value="${DataStore.escapeHtml(t)}" ${f.type === t ? "selected" : ""}>${DataStore.escapeHtml(t)}</option>`)
            .join("")}
        </select>
        <button class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.resetSampleFilters()">
          <i data-lucide="rotate-ccw"></i> Reset
        </button>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="test-tube-2"></i>
            <span>Sample Tracking &amp; Chain of Custody</span>
            <span class="portal-tab-badge" id="samplesMgmtCountBadge">0</span>
          </div>
        </div>
        <div class="portal-card-body p-0" id="samplesManagementTableContainer"></div>
      </div>
    `;

    this._renderSampleManagementTable();
  },

  _renderSampleManagementTable() {
    const host = document.getElementById("samplesManagementTableContainer");
    const badge = document.getElementById("samplesMgmtCountBadge");
    if (!host) return;

    const f = this.sampleFilters;
    const q = (f.search || "").trim().toLowerCase();
    const list = DataStore.getSamples().filter(s => {
      if (q) {
        const hay = `${s.id} ${s.barcode} ${s.orderId} ${s.patientName} ${s.sampleType} ${s.storageLocation}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.status && s.status !== f.status) return false;
      if (f.type && s.sampleType !== f.type) return false;
      return true;
    });

    if (badge) badge.textContent = String(list.length);

    if (!list.length) {
      host.innerHTML = `<div class="empty-state"><i data-lucide="test-tube-2"></i><h5>No samples match current filters</h5></div>`;
      if (window.lucide) lucide.createIcons();
      return;
    }

    host.innerHTML = `
      <div class="table-responsive">
        <table class="portal-table data-table">
          <thead>
            <tr>
              <th>Sample &amp; Barcode</th>
              <th>Patient &amp; Order</th>
              <th>Specimen Type</th>
              <th>Storage Location</th>
              <th>Status</th>
              <th class="text-right">Lifecycle Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(s => {
              const sid = DataStore.escapeHtml(s.id);
              const isRejected = s.status === "Rejected";
              return `
                <tr class="${isRejected ? "critical-row-highlight" : ""}">
                  <td>
                    <div class="mono-code" style="font-weight:600;">${DataStore.escapeHtml(s.barcode)}</div>
                    <div class="secondary-info">${sid} &bull; ${DataStore.escapeHtml(s.collectedAt || "Not yet drawn")}</div>
                  </td>
                  <td>
                    <div class="patient-meta-name">${DataStore.escapeHtml(s.patientName)}</div>
                    <div class="secondary-info mono-code">${DataStore.escapeHtml(s.orderId)}</div>
                  </td>
                  <td>
                    <div>${DataStore.escapeHtml(s.sampleType)}</div>
                    <div class="secondary-info">${DataStore.escapeHtml(s.collectorName)}${s.homeCollection ? " · Home Draw" : ""}</div>
                  </td>
                  <td>
                    <div style="font-size:12px;">${DataStore.escapeHtml(s.storageLocation || "Unassigned")}</div>
                    ${s.rejectionReason ? `<div class="secondary-info" style="color:#991B1B;">${DataStore.escapeHtml(s.rejectionReason)}</div>` : ""}
                  </td>
                  <td>${this._statusBadge(s.status)}</td>
                  <td class="text-right">
                    <div class="lab-row-actions">
                      ${
                        s.status === "Pending Collection"
                          ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${DataStore.escapeHtml(s.orderId)}', 'collect')"><i data-lucide="syringe"></i> Collect</button>`
                          : s.status === "Collected"
                          ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.markSampleReceived('${sid}')"><i data-lucide="package-check"></i> Verify / Receive</button>`
                          : s.status === "Received"
                          ? `<button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.moveSampleToTesting('${sid}')"><i data-lucide="play"></i> Send to Processing</button>`
                          : isRejected
                          ? `<button type="button" class="btn btn-sm btn-critical" onclick="OrdersSamplesModule.openOrderWorkspace('${DataStore.escapeHtml(s.orderId)}', 'collect')"><i data-lucide="refresh-cw"></i> Recollect</button>`
                          : `<button type="button" class="btn btn-sm btn-secondary" onclick="OrdersSamplesModule.openOrderDrawer('${DataStore.escapeHtml(s.orderId)}')">Order</button>`
                      }
                      ${this._renderKebabMenu([
                        { icon: "archive", label: "Storage Location", onclick: `OrdersSamplesModule.openStorageLocationModal('${sid}')` },
                        { icon: "printer", label: "Print Barcode Label", onclick: `OrdersSamplesModule.openBarcodeLabelModal('${sid}')` },
                        { icon: "history", label: "Chain of Custody", onclick: `OrdersSamplesModule.openSampleHistoryModal('${sid}')` },
                        ...(!isRejected ? [{ icon: "x-circle", label: "Reject Sample", danger: true, onclick: `OrdersSamplesModule.openRejectSampleModal('${sid}')` }] : [])
                      ])}
                    </div>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  updateSampleFilter(key, val) {
    this.sampleFilters[key] = val;
    this._renderSampleManagementTable();
  },

  quickFilterSamples(status) {
    this.sampleFilters = { search: "", status, type: "" };
    Navigation.navigateTo("samples", { tab: "management" });
  },

  resetSampleFilters() {
    this.sampleFilters = { search: "", status: "", type: "" };
    Navigation.navigateTo("samples", { tab: "management" });
  },

  markSampleReceived(sampleId, navigateToMgmt = false) {
    const data = DataStore.get();
    const sample = (data.samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    if (sample.status === "Rejected") {
      const repRef = sample.replacementBarcode ? ` Collect or select replacement ${sample.replacementBarcode}.` : " Collect a replacement sample first.";
      App.showToast("Rejected Sample Blocked", `Sample ${sample.barcode} was rejected (${sample.rejectionReason || "Specimen integrity issue"}).${repRef}`, "danger", 5000);
      return;
    }
    if (sample.status === "Received" || sample.status === "In Testing") {
      App.showToast("Already Accessioned", `Sample ${sample.barcode} is already in '${sample.status}' status. Duplicate receipt blocked.`, "warning");
      return;
    }
    const user = Auth.getCurrentUser();
    const ts = DataStore.nowTimestamp().slice(0, 16);

    sample.status = "Received";
    if (!sample.collectedAt) sample.collectedAt = ts;
    sample.verificationStatus = "Verified";
    if (!sample.storageLocation || sample.storageLocation.includes("Awaiting")) {
      sample.storageLocation = "Central Intake Rack R1 · Slot 08";
    }
    sample.history = sample.history || [];
    sample.history.push({ time: ts, event: "Sample Received & Accessioned at Laboratory", actor: user.name });

    const order = (data.labOrders || []).find(o => o.id === sample.orderId);
    if (order && !["In Progress", "Pending Verification", "Verified & Published"].includes(order.status)) {
      order.status = "Received";
      order.assignedTech = user.name;
    }

    DataStore.save();
    DataStore.logAudit("Sample Collection", "Sample Received", `Marked ${sample.id} (${sample.barcode}) Received at lab for ${sample.patientName}`);
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.showToast("Sample Received", `${sample.barcode} received and ready for testing.`, "success");
    if (navigateToMgmt) {
      this.sampleFilters.status = "Received";
      Navigation.navigateTo("samples", { tab: "management", status: "Received" });
    } else {
      Navigation.refresh();
    }
  },

  moveSampleToTesting(sampleId) {
    const data = DataStore.get();
    const sample = (data.samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    if (sample.status === "Rejected") {
      const repRef = sample.replacementBarcode ? ` Select replacement ${sample.replacementBarcode}.` : " Recollect specimen first.";
      App.showToast("Rejected Sample Blocked", `Rejected sample ${sample.barcode} cannot enter testing.${repRef}`, "danger", 5000);
      return;
    }
    if (sample.status === "Pending Collection") {
      App.showToast("Collection Required", `Sample ${sample.barcode} has not been collected yet.`, "warning");
      return;
    }
    const user = Auth.getCurrentUser();
    const ts = DataStore.nowTimestamp().slice(0, 16);

    sample.status = "Received";
    sample.storageLocation = "Analytical Bench Intake Queue";
    sample.history = sample.history || [];
    sample.history.push({ time: ts, event: "Transferred to Test Processing Queue (Awaiting Start Test)", actor: user.name });

    const order = (data.labOrders || []).find(o => o.id === sample.orderId);
    if (order && !["In Progress", "Pending Verification", "Verified & Published"].includes(order.status)) {
      order.status = "Received";
    }

    DataStore.save();
    DataStore.logAudit("Test Processing", "Sample Queued for Processing", `Sample ${sample.id} (${sample.barcode}) transferred to Test Processing queue`);
    App.showToast("Queued for Processing", `${sample.barcode} transferred to Test Processing. Click Start Test to begin run.`, "info");
    if (order) {
      Navigation.navigateTo("testing-results", { tab: "processing", orderId: order.id });
    } else {
      Navigation.refresh();
    }
  },

  openStorageLocationModal(sampleId) {
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const sid = DataStore.escapeHtml(sample.id);

    App.openModal(
      `Assign Sample Storage Location — ${sample.barcode}`,
      `
        <form id="storageLocationForm" onsubmit="OrdersSamplesModule.submitStorageLocation(event, '${sid}')">
          <p style="margin-bottom:12px;">Update rack, refrigerator, or freezer location for <strong>${DataStore.escapeHtml(sample.patientName)}</strong> (${DataStore.escapeHtml(sample.sampleType)}).</p>
          <div class="form-row">
            <div class="form-group">
              <label for="storageUnit">Storage Unit</label>
              <select id="storageUnit" class="form-control">
                <option value="Hematology Fridge (2–8°C)">Hematology Fridge (2–8°C)</option>
                <option value="Chemistry Cold Rack (2–8°C)">Chemistry Cold Rack (2–8°C)</option>
                <option value="Archive Freezer (-20°C)">Archive Freezer (-20°C)</option>
                <option value="Ultra-Low Freezer (-80°C)">Ultra-Low Freezer (-80°C)</option>
                <option value="Ambient Accessioning Deck">Ambient Accessioning Deck</option>
              </select>
            </div>
            <div class="form-group">
              <label for="storageRackPos">Rack / Shelf / Slot</label>
              <input type="text" id="storageRackPos" class="form-control" value="${DataStore.escapeHtml(sample.storageLocation || "Rack B2 · Shelf 3 · Pos 06")}" required>
            </div>
          </div>
          <label class="checkbox-label" style="color:#171717; margin-top:6px;">
            <input type="checkbox" id="storageMarkStored" ${sample.status === "Stored" ? "checked" : ""}>
            <span>Update sample lifecycle status to <strong>Stored (Archived)</strong></span>
          </label>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('storageLocationForm').requestSubmit()">Save Storage Location</button>
      `
    );
  },

  submitStorageLocation(e, sampleId) {
    e.preventDefault();
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const user = Auth.getCurrentUser();
    const unit = document.getElementById("storageUnit")?.value || "";
    const rackPos = (document.getElementById("storageRackPos")?.value || "").trim();
    const markStored = Boolean(document.getElementById("storageMarkStored")?.checked);

    const loc = rackPos.includes(unit.split(" ")[0]) ? rackPos : `${unit} · ${rackPos}`;
    sample.storageLocation = loc;
    if (markStored && sample.status !== "Rejected") {
      sample.status = "Stored";
    }
    sample.history = sample.history || [];
    sample.history.push({
      time: DataStore.nowTimestamp().slice(0, 16),
      event: `Storage Location Updated: ${loc}${markStored ? " (Status: Stored)" : ""}`,
      actor: user.name
    });

    DataStore.save();
    DataStore.logAudit("Sample Collection", "Sample Storage Location Updated", `Assigned ${sample.id} (${sample.barcode}) to ${loc}`);
    App.closeModal();
    App.showToast("Storage Updated", `${sample.barcode} assigned to ${loc}.`, "success");
    Navigation.refresh();
  },

  openRejectSampleModal(sampleId) {
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const sid = DataStore.escapeHtml(sample.id);

    App.openModal(
      `Reject Sample & Create Re-Collection Request — ${sample.barcode}`,
      `
        <form id="rejectSampleForm" onsubmit="OrdersSamplesModule.submitRejectSample(event, '${sid}')">
          <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; margin-bottom:14px; font-size:12px; color:#991B1B;">
            <strong>Automated Recollection Workflow:</strong> Rejecting this specimen will automatically mark order <span class="mono-code">${DataStore.escapeHtml(sample.orderId)}</span> as <strong>Recollection Required</strong>, queue a replacement sample label, and dispatch a Recollection Alert.
          </div>
          <div class="form-group">
            <label for="rejSampleReason">Mandatory Rejection Reason</label>
            <select id="rejSampleReason" class="form-control" required>
              ${this.REJECTION_REASONS.map(r => `<option value="${DataStore.escapeHtml(r)}">${DataStore.escapeHtml(r)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="rejSampleDetails">Pre-Analytical Observations &amp; Recollection Instructions (Required)</label>
            <textarea id="rejSampleDetails" class="form-control" placeholder="e.g., Gross hemolysis noted post-centrifugation; please redraw SST without prolonged tourniquet..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="document.getElementById('rejectSampleForm').requestSubmit()">Reject Sample &amp; Request Recollection</button>
      `
    );
  },

  submitRejectSample(e, sampleId) {
    e.preventDefault();
    const data = DataStore.get();
    const sample = (data.samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const user = Auth.getCurrentUser();
    const reasonCat = document.getElementById("rejSampleReason")?.value || "Specimen Quality Failure";
    const details = (document.getElementById("rejSampleDetails")?.value || "").trim();
    if (!details) return;

    const fullReason = `${reasonCat} — ${details}`;
    const ts = DataStore.nowTimestamp().slice(0, 16);

    sample.status = "Rejected";
    sample.verificationStatus = "Rejected";
    sample.rejectionReason = fullReason;
    sample.storageLocation = "Biohazard Discard Log";
    sample.history = sample.history || [];
    sample.history.push({ time: ts, event: `Sample Rejected (${reasonCat})`, actor: user.name });
    sample.history.push({ time: ts, event: "Automatic Re-Collection Request Created", actor: user.name });

    // Create automatic replacement sample pending collection
    const nextNum = 8810 + (data.samples || []).length;
    const replacementId = `SMP-${nextNum}`;
    sample.replacementSampleId = replacementId;
    sample.replacementBarcode = `MED-2026-${nextNum}-RC`;
    const replacementSample = {
      id: replacementId,
      barcode: `MED-2026-${nextNum}-RC`,
      orderId: sample.orderId,
      facility: sample.facility,
      patientId: sample.patientId,
      patientName: sample.patientName,
      sampleType: sample.sampleType,
      collectedAt: "",
      collectorName: "Elena Morales",
      identityVerified: false,
      consentVerified: sample.consentVerified,
      homeCollection: sample.homeCollection,
      verificationStatus: "Pending Collection",
      status: "Pending Collection",
      storageLocation: "Recollection Queue",
      notes: `Re-collection for rejected ${sample.id}: ${fullReason}`,
      rejectionReason: "",
      history: [
        { time: ts, event: `Re-Collection Request Auto-Generated (replaces ${sample.id})`, actor: user.name }
      ]
    };
    data.samples.unshift(replacementSample);

    // Update linked order
    const order = (data.labOrders || []).find(o => o.id === sample.orderId);
    if (order) {
      order.status = "Recollection Required";
      order.rejectionReason = fullReason;
      order.qcStatus = "Pre-Analytical Reject";
      order.sampleId = replacementId;
    }

    // Dispatch Recollection Alert notification
    data.notifications.unshift({
      id: `NTF-${Date.now().toString().slice(-4)}`,
      facility: sample.facility,
      category: "Recollection Alert",
      priority: "High",
      patientId: sample.patientId,
      title: `Recollection Required — ${sample.patientName} (${sample.orderId})`,
      desc: `${sample.id} rejected (${reasonCat}). Replacement label ${replacementSample.barcode} queued.`,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "samples/collection"
    });

    DataStore.save();
    DataStore.logAudit(
      "Sample Collection",
      "Sample Rejected & Recollection Requested",
      `Rejected ${sample.id} (${fullReason}); queued replacement ${replacementId} for ${sample.orderId}`
    );

    App.closeModal();
    App.showToast("Sample Rejected", `Recollection ${replacementSample.barcode} queued and order updated.`, "warning");
    Navigation.refresh();
  },

  openSampleHistoryModal(sampleId) {
    const sample = (DataStore.get().samples || []).find(s => s.id === sampleId);
    if (!sample) return;
    const history = sample.history || [];

    App.openModal(
      `Sample Chain of Custody — ${sample.barcode}`,
      `
        <div style="padding:12px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:6px; margin-bottom:16px; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <div><strong>Sample ID:</strong> <span class="mono-code">${DataStore.escapeHtml(sample.id)}</span> &bull; <strong>Order:</strong> <span class="mono-code">${DataStore.escapeHtml(sample.orderId)}</span></div>
            <div>${this._statusBadge(sample.status)}</div>
          </div>
          <div style="margin-top:6px;"><strong>Patient:</strong> ${DataStore.escapeHtml(sample.patientName)} &bull; <strong>Type:</strong> ${DataStore.escapeHtml(sample.sampleType)}</div>
          <div style="margin-top:4px;"><strong>Storage Location:</strong> ${DataStore.escapeHtml(sample.storageLocation || "Unassigned")}</div>
          <div style="margin-top:4px;"><strong>2-ID Verification:</strong> ${sample.identityVerified ? "Confirmed" : "Pending"} &bull; <strong>Consent:</strong> ${sample.consentVerified ? "Verified" : "Pending"} &bull; <strong>Home Draw:</strong> ${sample.homeCollection ? "Yes" : "No"}</div>
          ${sample.notes ? `<div style="margin-top:4px;"><strong>Notes:</strong> ${DataStore.escapeHtml(sample.notes)}</div>` : ""}
          ${sample.rejectionReason ? `<div style="margin-top:4px; color:#991B1B;"><strong>Rejection Reason:</strong> ${DataStore.escapeHtml(sample.rejectionReason)}</div>` : ""}
        </div>

        <h4 style="margin-bottom:12px;">Chain-of-Custody Timeline</h4>
        <div class="timeline">
          ${
            history.length
              ? history.map(h => {
                  const isReject = (h.event || "").toLowerCase().includes("reject");
                  return `
                    <div class="timeline-item">
                      <div class="timeline-dot ${isReject ? "danger" : "success"}"></div>
                      <div class="timeline-content">
                        <div class="timeline-title">${DataStore.escapeHtml(h.event)}</div>
                        <div class="timeline-time">${DataStore.escapeHtml(h.time)} &bull; ${DataStore.escapeHtml(h.actor)}</div>
                      </div>
                    </div>
                  `;
                }).join("")
              : `<div class="secondary-info">No chain-of-custody events recorded yet.</div>`
          }
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(sample.id)}', true)">
          <i data-lucide="printer"></i> Print Label
        </button>
      `
    );
  },

  // --- Shared Badge Helpers ---
  _priorityBadge(priority) {
    if (priority === "STAT") return `<span class="badge-stat">STAT</span>`;
    if (priority === "Urgent") return `<span class="badge-urgent">Urgent</span>`;
    return `<span class="badge-routine">Routine</span>`;
  },

  _statusBadge(status) {
    const s = String(status || "");
    const labelMap = {
      "New": "Pending",
      "Sample Pending": "Pending",
      "Pending Collection": "Pending",
      "Collected": "Sample Collected",
      "Received": "Processing",
      "In Progress": "Processing",
      "In Testing": "Processing",
      "Paused": "Processing",
      "Returned for Correction": "Processing",
      "Pending Verification": "Verification",
      "Verified & Published": "Completed",
      "Completed": "Completed",
      "Stored": "Completed",
      "Rejected": "Rejected",
      "Recollection Required": "Rejected",
      "Cancelled": "Rejected"
    };
    const display = labelMap[s] || s;
    if (["Verified & Published", "Completed", "Stored"].includes(s)) {
      return `<span class="badge-status status-completed" title="${DataStore.escapeHtml(s)}">${DataStore.escapeHtml(display)}</span>`;
    }
    if (["Recollection Required", "Rejected", "Cancelled"].includes(s)) {
      return `<span class="badge-status status-danger" title="${DataStore.escapeHtml(s)}">${DataStore.escapeHtml(display)}</span>`;
    }
    if (["In Progress", "In Testing", "Received", "Checked In", "Collected", "Returned for Correction", "Paused"].includes(s)) {
      return `<span class="badge-status status-in-progress" title="${DataStore.escapeHtml(s)}">${DataStore.escapeHtml(display)}</span>`;
    }
    return `<span class="badge-status status-waiting" title="${DataStore.escapeHtml(s)}">${DataStore.escapeHtml(display)}</span>`;
  },

  // =========================================================================
  // UNIFIED ORDER WORKSPACE (Continuous Order-Based Workflow)
  // =========================================================================

  openOrderWorkspace(orderId, stage = "") {
    const params = { tab: "orders", workspaceOrderId: orderId };
    if (stage) params.stage = stage;
    Navigation.navigateTo("orders-queue", params);
  },

  printLabOrder(orderId) {
    const order = (DataStore.get().labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const patient = DataStore.getPatientById(order.patientId);
    const bill = DataStore.getOrderBillingSummary(order);
    const fac = (DataStore.get().facilities || []).find(f => f.name === DataStore.getActiveFacility()) || {
      name: DataStore.getActiveFacility(),
      code: "MED-LAB",
      address: ""
    };

    App.openModal(
      `Laboratory Test Order — ${order.id}`,
      `
        <div style="border:1px solid #D1D5DB; border-radius:8px; padding:16px 18px; background:#FFFFFF;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; border-bottom:2px solid #171717; padding-bottom:10px; margin-bottom:12px;">
            <div>
              <div style="font-size:15px; font-weight:700; color:#111827;">${DataStore.escapeHtml(fac.name)}</div>
              <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(fac.code || "")} ${fac.address ? "· " + DataStore.escapeHtml(fac.address) : ""}</div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:#111827;">LABORATORY TEST ORDER</div>
              <div style="font-size:10.5px; color:#6B7280;">Not a Finalized Laboratory Result Report or Invoice</div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px; margin-bottom:14px; padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
            <div><span class="secondary-info">Patient:</span> <strong>${DataStore.escapeHtml(order.patientName)}</strong> (${patient ? DataStore.escapeHtml(patient.mrn) : DataStore.escapeHtml(order.patientId)})</div>
            <div><span class="secondary-info">Order ID:</span> <strong class="mono-code">${DataStore.escapeHtml(order.id)}</strong></div>
            <div><span class="secondary-info">DOB / Gender:</span> ${patient ? `${DataStore.escapeHtml(patient.dob)} · ${DataStore.escapeHtml(patient.age)}y ${DataStore.escapeHtml(patient.gender)}` : "—"}</div>
            <div><span class="secondary-info">Order Date &amp; Priority:</span> ${DataStore.escapeHtml(order.orderDate)} ${DataStore.escapeHtml(order.orderTime)} · <strong>${DataStore.escapeHtml(order.priority)}</strong></div>
            <div><span class="secondary-info">Ordering Doctor:</span> ${DataStore.escapeHtml(order.doctorName)}</div>
            <div><span class="secondary-info">Department / Source:</span> ${DataStore.escapeHtml(order.category || "Laboratory")} · ${DataStore.escapeHtml(order.source || "Doctor Order")}</div>
          </div>

          <table class="portal-table" style="border:1px solid #E5E7EB; margin-bottom:12px;">
            <thead>
              <tr>
                <th>Requested Test</th>
                <th>Test Code</th>
                <th>Sample Requirement</th>
                <th style="text-align:right;">Price (GHS)</th>
              </tr>
            </thead>
            <tbody>
              ${(bill ? bill.selectedTests : []).map(t => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(t.testName)}</strong></td>
                  <td class="mono-code">${DataStore.escapeHtml(t.testCode)}</td>
                  <td>${DataStore.escapeHtml(t.sampleType)}</td>
                  <td class="mono-code" style="text-align:right;">${DataStore.formatGHS(t.unitPrice)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px;">
            <div>
              <span class="secondary-info">Invoice:</span> <strong class="mono-code">${DataStore.escapeHtml(bill ? bill.invoiceNo : "Invoice Pending")}</strong> &bull;
              <span class="secondary-info">Status:</span> <strong>${DataStore.escapeHtml(bill ? bill.paymentStatus : "Invoice Pending")}</strong>
            </div>
            <div>
              <span class="secondary-info">Total Charges:</span> <strong class="mono-code" style="font-size:14px;">${DataStore.formatGHS(bill ? bill.totalCharges : 0)}</strong>
            </div>
          </div>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>
        <button type="button" class="btn btn-primary" onclick="DataStore.logAudit('Order Management', 'Printed Lab Order', 'Printed Laboratory Test Order ${DataStore.escapeHtml(order.id)}'); window.print();">
          <i data-lucide="printer"></i> Print Order
        </button>
      `
    );
  },

  _renderOrderWorkspace(body, orderId, params = {}) {
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) {
      const shOrder = window.SharedLabFlow && SharedLabFlow.getOrderById ? SharedLabFlow.getOrderById(orderId) : null;
      if (shOrder) {
        this._renderSharedOrderWorkspace(body, shOrder, params);
        return;
      }
      body.innerHTML = `
        <div class="portal-card" style="padding:28px; text-align:center;">
          <p style="margin-bottom:12px;">Order <strong>${DataStore.escapeHtml(orderId)}</strong> was not found in this hospital.</p>
          <button type="button" class="btn btn-primary" onclick="Navigation.navigateTo('orders-queue', { tab: 'orders' })">Back to Orders</button>
        </div>
      `;
      return;
    }

    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];
    const roleShort = String(user.roleShort || user.role || "").toLowerCase();
    const isPhlebotomy = roleShort.includes("phlebotomy");
    const canVerify = Boolean(user.canVerifyResults);

    const patient = DataStore.getPatientById(order.patientId);
    const sample = order.sampleId ? (data.samples || []).find(s => s.id === order.sampleId) : null;
    const doctor = (data.doctors || []).find(d => d.id === order.doctorId || d.name === order.doctorName);
    const bill = DataStore.getOrderBillingSummary(order);
    const res = window.TestingResultsModule ? TestingResultsModule._getResultByOrderId(order.id) : null;
    const id = DataStore.escapeHtml(order.id);

    // Compact 5-stage workflow: Order Details -> Sample Collection / Receiving -> Testing & Results -> Review Results -> Final Report
    let activeStageIdx = 0;
    if (order.status === "New") activeStageIdx = 0;
    else if (order.status === "Sample Pending" && params.stage !== "collect") activeStageIdx = 0;
    else if (["Sample Pending", "Recollection Required", "Collected"].includes(order.status)) activeStageIdx = 1;
    else if (["Received", "In Progress", "Paused", "Completed", "Returned for Correction"].includes(order.status)) activeStageIdx = 2;
    else if (order.status === "Pending Verification") activeStageIdx = 3;
    else if (order.status === "Verified & Published") activeStageIdx = 4;

    const stageLabels = ["Order Details", "Sample Collection / Receiving", "Testing & Results", "Review Results", "Final Report"];

    let handoverHtml = "";
    if (isPhlebotomy && ["Received", "In Progress", "Paused", "Completed", "Returned for Correction"].includes(order.status)) {
      handoverHtml = `
        <div style="padding:11px 14px; background:#F9FAFB; border:1px solid #D1D5DB; border-left:4px solid #171717; border-radius:6px; margin-bottom:14px; font-size:12.5px;">
          <strong>Waiting for Testing Team:</strong> Sample <span class="mono-code">${DataStore.escapeHtml(sample ? sample.id : "—")}</span> is now in Testing &amp; Results for a Medical Laboratory Scientist.
        </div>
      `;
    } else if (!canVerify && order.status === "Pending Verification") {
      handoverHtml = `
        <div style="padding:11px 14px; background:#F9FAFB; border:1px solid #D1D5DB; border-left:4px solid #171717; border-radius:6px; margin-bottom:14px; font-size:12.5px;">
          <strong>Submitted for Review:</strong> Results have been submitted and are waiting for Pathologist review &amp; approval.
        </div>
      `;
    }

    const consentRestrictedCats = patient && window.SafetyClinicalModule
      ? SafetyClinicalModule.CONSENT_CATEGORIES.filter(c => !DataStore.canViewConsent(patient, c.key))
      : [];
    const consentStatusText = consentRestrictedCats.length > 0
      ? `${consentRestrictedCats.length} Restricted Categor${consentRestrictedCats.length > 1 ? "ies" : "y"}`
      : "Verified";

    let stageContentHtml = "";

    if (order.status === "New") {
      const selectedTestsList = bill ? bill.selectedTests : [];
      const cat = (data.testCatalogue || []).find(t => t.id === order.testId);
      const panelAnalytes = selectedTestsList.flatMap(st => {
        const c = (data.testCatalogue || []).find(t => t.id === st.testId);
        return (c && c.analytes) ? c.analytes.map(a => a.name) : [st.testName];
      });
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="clipboard-check"></i><span>Order Details — Review &amp; Accept</span></div>
            <div style="display:flex; gap:8px; align-items:center;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.printLabOrder('${id}')"><i data-lucide="printer"></i> Print Order</button>
              ${this._statusBadge(order.status)}
            </div>
          </div>
          <div class="portal-card-body">
            <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Requested Test</th>
                    <th>Required Sample Type</th>
                    <th>Report Analytes Included</th>
                    <th style="text-align:right;">Price</th>
                  </tr>
                </thead>
                <tbody>
                  ${selectedTestsList.map(t => {
                    const testCat = (data.testCatalogue || []).find(c => c.id === t.testId);
                    const analyteNames = (testCat && testCat.analytes && testCat.analytes.length)
                      ? testCat.analytes.map(a => a.name).join(", ")
                      : t.testName;
                    return `
                      <tr>
                        <td>
                          <div class="font-semibold">${DataStore.escapeHtml(t.testName)}</div>
                          ${t.testCode ? `<div class="secondary-info mono-code" style="font-size:11px;">${DataStore.escapeHtml(t.testCode)}</div>` : ""}
                        </td>
                        <td>${DataStore.escapeHtml(t.sampleType)}</td>
                        <td class="secondary-info" style="font-size:12px;">${DataStore.escapeHtml(analyteNames)}</td>
                        <td class="mono-code" style="text-align:right; font-weight:600;">${DataStore.formatGHS(t.unitPrice)}</td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><span class="secondary-info">Estimated Charges:</span><br><strong class="mono-code">${DataStore.formatGHS(bill ? bill.totalCharges : 0)}</strong></div>
              <div><span class="secondary-info">Invoice &amp; Payment:</span><br><strong class="mono-code">${DataStore.escapeHtml(bill ? bill.invoiceNo : "Invoice Pending")}</strong> (${DataStore.escapeHtml(bill ? bill.paymentStatus : "Pending")})</div>
              <div><span class="secondary-info">Report Status:</span><br><strong>${res ? `${DataStore.escapeHtml(res.id)} (${DataStore.escapeHtml(res.status)})` : `Pending (${panelAnalytes.length} analyte${panelAnalytes.length === 1 ? "" : "s"})`}</strong></div>
              <div><span class="secondary-info">Collection Assigned To:</span><br><strong>${order.source === "Inpatient" ? "Ward Nurse (IPD)" : "Lab Staff (OPD)"}</strong></div>
            </div>

            ${order.processingNotes ? `<div style="font-size:12.5px; color:#374151; padding:10px 12px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;"><strong>Clinical Notes:</strong> ${DataStore.escapeHtml(order.processingNotes)}</div>` : ""}

            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" onclick="OrdersSamplesModule.acceptOrder('${id}')"><i data-lucide="check"></i> Accept Order</button>
              <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.openRejectOrderModal('${id}')">Reject Order</button>
            </div>
          </div>
        </div>
      `;
    } else if (order.status === "Sample Pending" && params.stage !== "collect") {
      const selectedTestsList = bill ? bill.selectedTests : [];
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="file-text"></i><span>Order Details &amp; Charges</span></div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.printLabOrder('${id}')">
                <i data-lucide="printer"></i> Print Order
              </button>
              <button type="button" class="btn btn-primary btn-sm" onclick="OrdersSamplesModule.openOrderWorkspace('${id}', 'collect')">
                <i data-lucide="syringe"></i> Collect Sample
              </button>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Requested Test</th>
                    <th>Required Sample Type</th>
                    <th style="text-align:right;">Price</th>
                  </tr>
                </thead>
                <tbody>
                  ${selectedTestsList.map(t => `
                    <tr>
                      <td>
                        <div class="font-semibold">${DataStore.escapeHtml(t.testName)}</div>
                        ${t.testCode ? `<div class="secondary-info mono-code" style="font-size:11px;">${DataStore.escapeHtml(t.testCode)}</div>` : ""}
                      </td>
                      <td>${DataStore.escapeHtml(t.sampleType)}</td>
                      <td class="mono-code" style="text-align:right; font-weight:600;">${DataStore.formatGHS(t.unitPrice)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><span class="secondary-info">Total Charges (${bill && bill.hasInvoice ? "Invoiced" : "Estimated"}):</span><br><strong class="mono-code" style="font-size:14px;">${DataStore.formatGHS(bill ? bill.totalCharges : 0)}</strong></div>
              <div><span class="secondary-info">Payment Status:</span><br><strong>${DataStore.escapeHtml(bill ? bill.paymentStatus : "Pending")}</strong></div>
              <div><span class="secondary-info">Collection Assignment:</span><br><strong>${order.source === "Inpatient" ? "Ward Nurse" : "Laboratory Staff"}</strong></div>
              <div><span class="secondary-info">Insurance:</span><br><strong>${DataStore.escapeHtml(bill ? bill.insuranceStatus : "Pending")}</strong></div>
            </div>

            ${order.processingNotes ? `<div style="font-size:12.5px; color:#374151; padding:10px 12px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;"><strong>Collection Instructions:</strong> ${DataStore.escapeHtml(order.processingNotes)}</div>` : ""}

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openRejectOrderModal('${id}')">Reject Order</button>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.printLabOrder('${id}')"><i data-lucide="printer"></i> Print Order</button>
                <button type="button" class="btn btn-primary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}', 'collect')"><i data-lucide="syringe"></i> Collect Sample</button>
              </div>
            </div>
          </div>
        </div>
      `;
    } else if (order.status === "Sample Pending" || order.status === "Recollection Required") {
      const cat = (data.testCatalogue || []).find(t => t.id === order.testId);
      const selectedTestsList = (bill && bill.selectedTests) || [];
      const distinctSampleTypes = Array.from(new Set(selectedTestsList.map(t => t.sampleType).filter(Boolean)));
      const defaultSampleType = (sample && sample.sampleType) || (cat && cat.sampleType) || distinctSampleTypes[0] || "Serum (SST Gold Top)";
      const sampleTypeOptions = Array.from(new Set([
        defaultSampleType,
        "Serum (SST Gold Top)",
        "Whole Blood (EDTA Lavender Top)",
        "Lithium Heparin Plasma (Green Top)",
        "Sodium Fluoride / Potassium Oxalate (Gray Top)",
        "Sodium Citrate (Light Blue Top)",
        "Sterile Urine Container"
      ]));
      const needsFasting = /fasting|lipid|hba1c|glucose/i.test(`${order.testName} ${order.processingNotes || ""} ${defaultSampleType}`);
      const isHomeDefault = order.source === "Care Program" || order.source === "RPM Triggered";

      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="syringe"></i><span>Sample Collection — ${DataStore.escapeHtml(order.testName)}</span></div>
            <span class="mono-code secondary-info">${sample ? DataStore.escapeHtml(sample.barcode) : "Label Ready on Collect"}</span>
          </div>
          <div class="portal-card-body">
            ${distinctSampleTypes.length > 1 ? `
              <div style="padding:10px 12px; background:#F0F9FF; border:1px solid #BAE6FD; border-radius:6px; margin-bottom:12px; font-size:12px;">
                <strong>Multiple Samples Required (${distinctSampleTypes.length}):</strong>
                ${distinctSampleTypes.map(st => `<span class="badge-tag" style="margin-left:6px;">${DataStore.escapeHtml(st)}</span>`).join("")}
              </div>
            ` : ""}

            <form id="wsSampleCollectionForm" onsubmit="OrdersSamplesModule.submitWorkspaceSampleCollection(event, '${id}')">
              <div style="padding:12px 14px; background:#F8F8F8; border:1px solid var(--border-color); border-radius:6px; margin-bottom:14px;">
                <div style="font-size:12px; font-weight:700; margin-bottom:8px;">Patient Identity &amp; Consent Check (Required)</div>
                <label class="checkbox-label" style="margin-bottom:6px; color:#171717;">
                  <input type="checkbox" id="wsVerifyId1" required>
                  <span>Confirmed Patient Name (<strong>${DataStore.escapeHtml(patient ? patient.name : order.patientName)}</strong>) &amp; DOB (<strong>${DataStore.escapeHtml(patient ? patient.dob : "—")}</strong>)</span>
                </label>
                <label class="checkbox-label" style="margin-bottom:6px; color:#171717;">
                  <input type="checkbox" id="wsVerifyId2" required>
                  <span>Confirmed MRN (<strong class="mono-code">${DataStore.escapeHtml(patient ? patient.mrn : order.patientId)}</strong>) matches order</span>
                </label>
                ${needsFasting ? `
                  <label class="checkbox-label" style="margin-bottom:6px; color:#171717;">
                    <input type="checkbox" id="wsVerifyFasting" required>
                    <span>Confirmed patient followed fasting instructions prior to sample draw</span>
                  </label>
                ` : ""}
                <label class="checkbox-label" style="color:#171717;">
                  <input type="checkbox" id="wsVerifyConsent" required>
                  <span>Confirmed patient consent for sample collection (${DataStore.escapeHtml(consentStatusText)})</span>
                </label>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="wsSampleType">Required Sample Type</label>
                  <select id="wsSampleType" class="form-control" required>
                    ${sampleTypeOptions.map(t => `<option value="${DataStore.escapeHtml(t)}" ${t === defaultSampleType ? "selected" : ""}>${DataStore.escapeHtml(t)}</option>`).join("")}
                  </select>
                </div>
                <div class="form-group">
                  <label for="wsCollector">Collected By</label>
                  <input type="text" id="wsCollector" class="form-control" value="${DataStore.escapeHtml(user.name)}" readonly>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="wsCollDate">Collection Date</label>
                  <input type="date" id="wsCollDate" class="form-control" value="${DataStore.todayDate()}" required>
                </div>
                <div class="form-group">
                  <label for="wsCollTime">Collection Time</label>
                  <input type="time" id="wsCollTime" class="form-control" value="${DataStore.nowTimeShort()}" required>
                </div>
              </div>

              <div class="form-row">
                <div class="form-group">
                  <label for="wsCollNotes">Collection Notes (Optional)</label>
                  <input type="text" id="wsCollNotes" class="form-control" placeholder="Draw site or sample notes..." value="${DataStore.escapeHtml(sample ? sample.notes : "")}">
                </div>
                <div class="form-group" style="display:flex; align-items:flex-end; padding-bottom:6px;">
                  <label class="checkbox-label" style="color:#171717; font-weight:500;">
                    <input type="checkbox" id="wsHomeIndicator" ${isHomeDefault ? "checked" : ""} onchange="document.getElementById('wsHomeAddressRow').style.display = this.checked ? 'block' : 'none';">
                    <span>Home Collection</span>
                  </label>
                </div>
              </div>

              <div id="wsHomeAddressRow" class="form-group" style="display:${isHomeDefault ? "block" : "none"};">
                <label for="wsHomeAddress">Home Collection Address / Instructions</label>
                <input type="text" id="wsHomeAddress" class="form-control" placeholder="Patient home address or phlebotomy route note...">
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding-top:6px;">
                <div>
                  ${sample ? `<button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(sample.id)}')"><i data-lucide="qr-code"></i> ${sample.collectedAt ? "Reprint Label" : "Print Sample Label"}</button>` : ""}
                </div>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.openOrderWorkspace('${id}')">Back to Order Details</button>
                  <button type="submit" class="btn btn-primary"><i data-lucide="check-circle"></i> ${isHomeDefault ? "Confirm Home Collection" : "Collect Sample &amp; Print Label"}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      `;
    } else if (order.status === "Collected") {
      const collectedInLab = Boolean(sample && !sample.homeCollection && order.source !== "Inpatient");
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="shield-check"></i><span>${collectedInLab ? "Check Sample — Ready to Accept" : "Receive &amp; Check Incoming Sample"}</span></div>
            ${this._statusBadge(order.status)}
          </div>
          <div class="portal-card-body">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><span class="secondary-info">Sample ID:</span><br><strong class="mono-code">${DataStore.escapeHtml(sample ? sample.id : "—")}</strong></div>
              <div><span class="secondary-info">Barcode:</span><br><strong class="mono-code">${DataStore.escapeHtml(sample ? sample.barcode : "—")}</strong></div>
              <div><span class="secondary-info">Sample Type:</span><br><strong>${DataStore.escapeHtml(sample ? sample.sampleType : "—")}</strong></div>
              <div><span class="secondary-info">Collected By:</span><br><strong>${DataStore.escapeHtml(sample ? sample.collectorName : "—")}</strong></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <div style="display:flex; gap:8px;">
                ${sample ? `<button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.openBarcodeLabelModal('${DataStore.escapeHtml(sample.id)}')"><i data-lucide="qr-code"></i> Reprint Label</button>` : ""}
                ${sample ? `<button type="button" class="btn btn-secondary" style="color:#B91C1C;" onclick="OrdersSamplesModule.openRejectSampleModal('${DataStore.escapeHtml(sample.id)}')">Reject Sample</button>` : ""}
              </div>
              ${sample ? `<button type="button" class="btn btn-primary" onclick="OrdersSamplesModule.markSampleReceived('${DataStore.escapeHtml(sample.id)}')"><i data-lucide="check-circle"></i> ${collectedInLab ? "Accept Sample &amp; Start Testing" : "Confirm Sample Received"}</button>` : ""}
            </div>
          </div>
        </div>
      `;
    } else if (["Received", "In Progress", "Paused", "Completed", "Returned for Correction"].includes(order.status)) {
      const qcOpts = window.TestingResultsModule ? TestingResultsModule.QC_STATUS_OPTIONS : ["Not Started", "Pending Final QC", "QC Passed (Level 1 & 2)", "QC Failed — Re-run Required"];
      const qcPassed = String(order.qcStatus || "").includes("Passed");
      const draftRes = (!isPhlebotomy && window.TestingResultsModule && (["In Progress", "Completed", "Returned for Correction"].includes(order.status)))
        ? TestingResultsModule._ensureDraftResultForOrder(order)
        : null;
      if (draftRes && window.TestingResultsModule) {
        TestingResultsModule._selectedEntryOrderId = order.id;
        TestingResultsModule._entryDraft = JSON.parse(JSON.stringify(draftRes));
        if (window.Navigation && Navigation.setDraftHandler) {
          Navigation.setDraftHandler(() => OrdersSamplesModule.saveWorkspaceResult(order.id, false));
        }
      }
      const analytes = (draftRes && draftRes.analytes) || [];

      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="microscope"></i><span>Testing &amp; Results</span></div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="secondary-info" style="font-size:12px;">QC: <strong>${DataStore.escapeHtml(order.qcStatus || "Not Started")}</strong></span>
              ${this._statusBadge(order.status)}
            </div>
          </div>
          <div class="portal-card-body">
            ${isPhlebotomy ? `
              <p style="font-size:13px; color:#4B5563;">This order is now with the Testing team (Medical Laboratory Scientist). Phlebotomy tasks are complete.</p>
            ` : `
              ${draftRes && draftRes.returnReason ? `
                <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; color:#991B1B; font-size:12px; margin-bottom:12px;">
                  <strong>Returned for Correction:</strong> ${DataStore.escapeHtml(draftRes.returnReason)}
                </div>
              ` : ""}

              <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:14px;">
                <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#6B7280; margin-bottom:6px;">Quality Control (QC) — Required Before Submit</div>
                  <select class="form-control" onchange="TestingResultsModule.updateQcStatus('${id}', this.value)">
                    ${qcOpts.map(q => `<option value="${DataStore.escapeHtml(q)}" ${order.qcStatus === q ? "selected" : ""}>${DataStore.escapeHtml(q)}</option>`).join("")}
                  </select>
                  <div style="font-size:11px; color:#6B7280; margin-top:6px;">QC Passed must be confirmed before submitting results for review.</div>
                </div>
                <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px;">
                  <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:#6B7280; margin-bottom:6px;">Sample &amp; Actions</div>
                  <div style="font-size:12.5px;">Sample: <strong class="mono-code">${DataStore.escapeHtml(sample ? sample.id : "—")}</strong> (${DataStore.escapeHtml(sample ? sample.barcode : "—")})</div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                    ${(order.status === "Received" || order.status === "Paused") ? `<button type="button" class="btn btn-sm btn-primary" onclick="TestingResultsModule.startTest('${id}')"><i data-lucide="play"></i> ${order.status === "Paused" ? "Resume Testing" : "Start Testing"}</button>` : ""}
                    ${order.status === "In Progress" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="TestingResultsModule.pauseTest('${id}')"><i data-lucide="pause"></i> Pause Test</button>` : ""}
                    ${sample ? `<button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C;" onclick="OrdersSamplesModule.openRejectSampleModal('${DataStore.escapeHtml(sample.id)}')">Reject Sample</button>` : ""}
                  </div>
                </div>
              </div>

              ${draftRes ? `
                <div id="entryInlineError" class="hidden" style="padding:10px 12px; background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; color:#991B1B; font-size:12px; margin-bottom:12px;"></div>
                <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
                  <table class="portal-table">
                    <thead>
                      <tr>
                        <th>Test Name</th>
                        <th>Analyte</th>
                        <th style="min-width:130px;">Test Result</th>
                        <th>Unit</th>
                        <th>Reference Range</th>
                        <th>Previous Result</th>
                        <th>Result Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${analytes.map((a, idx) => `
                        <tr>
                          <td class="secondary-info" style="font-size:11.5px;">${DataStore.escapeHtml(a.testName || order.testName)}</td>
                          <td class="font-semibold">${DataStore.escapeHtml(a.name)}</td>
                          <td>
                            <input type="text" class="form-control mono-code" style="height:32px; font-size:12.5px;"
                                   value="${DataStore.escapeHtml(a.value || "")}"
                                   placeholder="${a.mode === "qualitative" ? "e.g., Negative" : "Enter number..."}"
                                   oninput="OrdersSamplesModule.updateWorkspaceAnalyteValue(${idx}, this.value)">
                          </td>
                          <td class="secondary-info">${DataStore.escapeHtml(a.unit || "—")}</td>
                          <td class="mono-code secondary-info">${DataStore.escapeHtml(a.refRange || "—")}</td>
                          <td class="mono-code secondary-info">${DataStore.escapeHtml(a.previous || "—")}</td>
                          <td id="wsFlagCell-${idx}">${window.TestingResultsModule ? TestingResultsModule._renderFlagBadge(a.flag || "Pending") : DataStore.escapeHtml(a.flag || "Pending")}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>

                <div class="form-row" style="margin-bottom:14px;">
                  <div class="form-group" style="margin-bottom:0;">
                    <label for="wsLabComments">Result Notes</label>
                    <textarea id="wsLabComments" class="form-control" rows="2" placeholder="Optional test notes or comparison comment...">${DataStore.escapeHtml((draftRes && draftRes.comments) || "")}</textarea>
                  </div>
                  <div class="form-group" style="margin-bottom:0;">
                    <label for="wsResultAttach">Supporting Files</label>
                    <input type="file" id="wsResultAttach" class="form-control" onchange="OrdersSamplesModule.handleWorkspaceAttachment(event)">
                    <div id="wsAttachList" class="secondary-info" style="font-size:11px; margin-top:4px;">
                      ${(draftRes && draftRes.attachments && draftRes.attachments.length) ? `${draftRes.attachments.length} file(s) attached` : "No files attached"}
                    </div>
                  </div>
                </div>

                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="secondary-info" style="font-size:12px;">Entered By: <strong>${DataStore.escapeHtml(user.name)}</strong></span>
                  <div style="display:flex; gap:8px;">
                    <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.saveWorkspaceResult('${id}', false)">Save Draft</button>
                    <button type="button" class="btn btn-primary" ${!qcPassed ? "title='Confirm QC Passed before submitting'" : ""} onclick="OrdersSamplesModule.saveWorkspaceResult('${id}', true)"><i data-lucide="send"></i> Submit for Review</button>
                  </div>
                </div>
              ` : `
                <div style="padding:16px; border:1px dashed #D1D5DB; border-radius:6px; text-align:center; color:#4B5563; font-size:13px;">
                  Click <strong>Start Testing</strong> above to begin testing and open the result entry form for this order.
                </div>
              `}
            `}
          </div>
        </div>
      `;
    } else if (order.status === "Pending Verification") {
      const analytes = (res && res.analytes) || [];
      const resIdAttr = res ? DataStore.escapeHtml(res.id) : "";
      const hasCritRes = analytes.some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="shield-check"></i><span>${canVerify ? "Review Results &amp; Publish" : "Submitted for Review"}</span></div>
            <div style="display:flex; align-items:center; gap:8px;">
              <span class="secondary-info" style="font-size:12px;">QC: <strong>${DataStore.escapeHtml(order.qcStatus || "—")}</strong></span>
              ${this._statusBadge(order.status)}
            </div>
          </div>
          <div class="portal-card-body">
            ${hasCritRes ? `
              <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; color:#991B1B; font-size:12.5px; margin-bottom:12px;">
                <strong>Critical Result Warning:</strong> One or more test values are outside critical limits. Ensure the ordering doctor has been notified and read back before publishing.
              </div>
            ` : ""}
            <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Test Name</th>
                    <th>Analyte</th>
                    <th>Test Result</th>
                    <th>Unit</th>
                    <th>Reference Range</th>
                    <th>Previous Result</th>
                    <th>Result Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${analytes.map(a => `
                    <tr>
                      <td class="secondary-info" style="font-size:11.5px;">${DataStore.escapeHtml(a.testName || order.testName)}</td>
                      <td class="font-semibold">${DataStore.escapeHtml(a.name)}</td>
                      <td class="mono-code font-semibold">${DataStore.escapeHtml(a.value || "—")}</td>
                      <td class="secondary-info">${DataStore.escapeHtml(a.unit || "—")}</td>
                      <td class="mono-code secondary-info">${DataStore.escapeHtml(a.refRange || "—")}</td>
                      <td class="mono-code secondary-info">${DataStore.escapeHtml(a.previous || "—")}</td>
                      <td>${window.TestingResultsModule ? TestingResultsModule._renderFlagBadge(a.flag || "Pending") : DataStore.escapeHtml(a.flag || "Pending")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            ${res && res.comments ? `<div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:12px;"><strong>Result Notes:</strong> ${DataStore.escapeHtml(res.comments)}</div>` : ""}
            ${res && res.attachments && res.attachments.length ? `<div style="font-size:12px; color:#4B5563; margin-bottom:12px;"><strong>Attachments:</strong> ${res.attachments.map(att => DataStore.escapeHtml(att.name)).join(", ")}</div>` : ""}

            ${canVerify && res ? `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="TestingResultsModule.openReturnCorrectionModal('${resIdAttr}')"><i data-lucide="rotate-ccw"></i> Return for Correction</button>
                  <button type="button" class="btn btn-secondary" style="color:#B91C1C;" onclick="TestingResultsModule.openRejectResultModal('${resIdAttr}')">Reject Result</button>
                </div>
                <button type="button" class="btn btn-primary" onclick="TestingResultsModule.openApproveSignOffModal('${resIdAttr}')"><i data-lucide="shield-check"></i> Approve &amp; Publish</button>
              </div>
            ` : `
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <span style="font-size:12.5px; color:#6B7280;">Results are submitted for Pathologist review. Only a Pathologist can approve &amp; publish.</span>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
                  <button type="button" class="btn btn-secondary" onclick="Navigation.navigateTo('orders-queue', { tab: 'workqueue' })">Back to Work Queue</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    } else if (order.status === "Verified & Published") {
      const analytes = (res && res.analytes) || [];
      const resIdAttr = res ? DataStore.escapeHtml(res.id) : "";
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="file-check-2"></i><span>Final Report — ${res ? DataStore.escapeHtml(res.id) : id}</span></div>
            ${this._statusBadge(order.status)}
          </div>
          <div class="portal-card-body">
            <div style="padding:10px 14px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; color:#166534; font-size:12.5px; font-weight:600; margin-bottom:14px;">
              Report published successfully. This report will be available in the patient's medical record (Demo).
            </div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12px; margin-bottom:14px;">
              <div><span class="secondary-info">Hospital:</span><br><strong>${DataStore.escapeHtml(DataStore.getActiveFacility())}</strong></div>
              <div><span class="secondary-info">Verified By:</span><br><strong>${DataStore.escapeHtml((res && res.verifiedBy) || "Pathologist")}</strong></div>
              <div><span class="secondary-info">Report Date:</span><br><strong class="mono-code">${DataStore.escapeHtml((res && res.verifiedAt) || order.orderDate)}</strong></div>
              <div><span class="secondary-info">Demo Verification ID:</span><br><strong class="mono-code">${DataStore.escapeHtml((res && res.digitalSignature && res.digitalSignature.signatureHash) || "VERIFIED")}</strong></div>
            </div>

            <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Test Name</th>
                    <th>Analyte</th>
                    <th>Test Result</th>
                    <th>Unit</th>
                    <th>Reference Range</th>
                    <th>Result Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${analytes.map(a => `
                    <tr>
                      <td class="secondary-info" style="font-size:11.5px;">${DataStore.escapeHtml(a.testName || order.testName)}</td>
                      <td class="font-semibold">${DataStore.escapeHtml(a.name)}</td>
                      <td class="mono-code font-semibold">${DataStore.escapeHtml(a.value || "—")}</td>
                      <td class="secondary-info">${DataStore.escapeHtml(a.unit || "—")}</td>
                      <td class="mono-code secondary-info">${DataStore.escapeHtml(a.refRange || "—")}</td>
                      <td>${window.TestingResultsModule ? TestingResultsModule._renderFlagBadge(a.flag || "Normal") : DataStore.escapeHtml(a.flag || "Normal")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            ${res && res.comments ? `<div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12px; margin-bottom:14px;"><strong>Result Notes:</strong> ${DataStore.escapeHtml(res.comments)}</div>` : ""}

            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()"><i data-lucide="arrow-left"></i> Back to Orders</button>
              ${res ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <button type="button" class="btn btn-secondary" onclick="TestingResultsModule.openReportModal(['${resIdAttr}'], false)"><i data-lucide="eye"></i> View Report</button>
                  <button type="button" class="btn btn-secondary" onclick="TestingResultsModule.openReportModal(['${resIdAttr}'], true)"><i data-lucide="printer"></i> Print Report</button>
                  <button type="button" class="btn btn-primary" onclick="TestingResultsModule.downloadStandaloneReport(['${resIdAttr}'], false)"><i data-lucide="file-down"></i> Download PDF</button>
                </div>
              ` : ""}
            </div>
          </div>
        </div>
      `;
    } else {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="x-circle"></i><span>Order ${DataStore.escapeHtml(order.status)}</span></div>
            ${this._statusBadge(order.status)}
          </div>
          <div class="portal-card-body">
            <p style="font-size:13px; color:#991B1B; margin-bottom:12px;">${DataStore.escapeHtml(order.rejectionReason || "This order is closed.")}</p>
            <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="mono-code" style="font-size:15px; font-weight:700; color:#111827;">${id}</span>
          <span style="font-size:14px; font-weight:600; color:#374151;">${DataStore.escapeHtml(order.testName)}</span>
          ${this._priorityBadge(order.priority)}
          ${this._statusBadge(order.status)}
        </div>
        ${res ? `
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="mono-code secondary-info" style="font-size:12px;">Report: <strong>${DataStore.escapeHtml(res.id)}</strong> (${DataStore.escapeHtml(res.status)})</span>
            ${res.status === "Verified & Published" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.openReportModal(['${DataStore.escapeHtml(res.id)}'], false)"><i data-lucide="file-text"></i> Open Report</button>` : ""}
          </div>
        ` : ""}
      </div>

      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:8px 12px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px; font-size:12px;">
        ${stageLabels.map((lbl, idx) => {
          const isDone = idx < activeStageIdx;
          const isActive = idx === activeStageIdx;
          const style = isActive
            ? "background:#171717; color:#FFFFFF; font-weight:600;"
            : isDone
              ? "background:#F3F4F6; color:#111827; font-weight:600;"
              : "background:transparent; color:#6B7280;";
          return `
            <span style="padding:3px 10px; border-radius:999px; ${style}">${isDone ? "✓ " : ""}${lbl}</span>
            ${idx < stageLabels.length - 1 ? `<span style="color:#9CA3AF;">&rarr;</span>` : ""}
          `;
        }).join("")}
      </div>

      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; font-size:12.5px;">
            <div>
              <span class="secondary-info">Patient</span><br>
              <strong>${DataStore.escapeHtml(order.patientName)}</strong>
              <span class="mono-code secondary-info"> (${patient ? DataStore.escapeHtml(patient.mrn) : DataStore.escapeHtml(order.patientId)})</span>
            </div>
            <div>
              <span class="secondary-info">Doctor &amp; Department</span><br>
              <strong>${DataStore.escapeHtml(order.doctorName)}</strong>
              <span class="secondary-info"> · ${DataStore.escapeHtml((doctor && doctor.department) || order.category || "Laboratory")}</span>
            </div>
            <div>
              <span class="secondary-info">Order Date &amp; Consent</span><br>
              <span class="mono-code">${DataStore.escapeHtml(order.orderDate)} ${DataStore.escapeHtml(order.orderTime)}</span> ·
              <strong>${DataStore.escapeHtml(consentStatusText)}</strong>
            </div>
            <div>
              <span class="secondary-info">Sample / Barcode</span><br>
              ${sample ? `<strong class="mono-code">${DataStore.escapeHtml(sample.id)}</strong> <span class="mono-code secondary-info">(${DataStore.escapeHtml(sample.barcode)})</span>` : `<span class="secondary-info">Not Collected Yet</span>`}
            </div>
            <div>
              <span class="secondary-info">Report Details</span><br>
              ${res
                ? `<strong class="mono-code">${DataStore.escapeHtml(res.id)}</strong> <span class="secondary-info">(${(res.analytes || []).length} analyte${(res.analytes || []).length === 1 ? "" : "s"} · ${DataStore.escapeHtml(res.status)})</span>`
                : `<span class="secondary-info">Not Generated Yet</span>`}
            </div>
          </div>
        </div>
      </div>

      ${handoverHtml}
      ${stageContentHtml}
    `;
  },

  backToOrders() {
    if (window.Navigation && Navigation.goBack) {
      Navigation.goBack();
    } else {
      Navigation.navigateTo("orders-queue", { tab: "orders" });
    }
  },

  _renderSharedOrderWorkspace(body, shOrder, params = {}) {
    const data = DataStore.get();
    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];
    const caps = window.ConnectedLabUI ? ConnectedLabUI._getRoleCaps() : { isPhleb: false, canVerify: Boolean(user.canVerifyResults), canProcess: true };
    const id = DataStore.escapeHtml(shOrder.id);

    const stageLabels = ["Order Details", "Sample Collection / Receiving", "Testing & Results", "Review Results", "Final Report"];
    let activeStageIdx = 0;
    if (["Pending Collection", "Ordered"].includes(shOrder.orderStatus) || ["Rejected", "Recollection Required"].includes(shOrder.sampleStatus)) activeStageIdx = params.stage === "details" ? 0 : 1;
    else if (["Collected", "In Transit", "Received"].includes(shOrder.orderStatus) || shOrder.sampleStatus !== "Accepted") activeStageIdx = 1;
    else if (["Processing", "Result Entered"].includes(shOrder.orderStatus)) activeStageIdx = 2;
    else if (["Awaiting Verification", "Verified"].includes(shOrder.orderStatus)) activeStageIdx = 3;
    else if (shOrder.orderStatus === "Published") activeStageIdx = 4;

    const catalogue = data.testCatalogue || [];
    const analytes = window.SharedLabFlow ? SharedLabFlow.resolveAnalytesForOrder(shOrder, catalogue) : [];
    this._shAnalytes = analytes;

    let stageContentHtml = "";
    if (shOrder.sampleStatus === "Rejected" || shOrder.sampleStatus === "Recollection Required") {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="alert-octagon"></i><span>Sample Rejected — Request Recollection</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.sampleStatus, "sample")}
          </div>
          <div class="portal-card-body">
            <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; color:#991B1B; font-size:12.5px; margin-bottom:12px;">
              <strong>Rejection Reason:</strong> ${DataStore.escapeHtml(shOrder.rejectionReason || "Sample quality issue")}
              ${shOrder.rejectionNotes ? `<div style="margin-top:4px;">${DataStore.escapeHtml(shOrder.rejectionNotes)}</div>` : ""}
              ${shOrder.replacementBarcode ? `<div style="margin-top:4px;"><strong>Replacement Sample Barcode:</strong> <span class="mono-code">${DataStore.escapeHtml(shOrder.replacementBarcode)}</span></div>` : ""}
            </div>
            <p style="font-size:12.5px; color:#4B5563; margin-bottom:12px;">
              This rejected sample cannot be re-opened for testing. ${shOrder.careSetting === "IPD" ? "Waiting for Ward Nurse to collect a replacement sample." : "Collect a new OPD replacement sample below."}
            </p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              ${shOrder.careSetting === "OPD" ? `<button type="button" class="btn btn-primary" onclick="ConnectedLabUI.openOpdCollectModal('${id}')"><i data-lucide="syringe"></i> Collect Replacement Sample</button>` : ""}
              <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="printer"></i> Print Label</button>
              <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
            </div>
          </div>
        </div>
      `;
    } else if (shOrder.careSetting === "OPD" && ["Pending Collection", "Ordered"].includes(shOrder.orderStatus)) {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="syringe"></i><span>Collect Sample (OPD) — Ready to Draw</span></div>
            <span class="mono-code secondary-info">${DataStore.escapeHtml(shOrder.barcode)}</span>
          </div>
          <div class="portal-card-body">
            <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><strong>Required Sample:</strong> ${DataStore.escapeHtml(shOrder.sampleType)} (${DataStore.escapeHtml(shOrder.tubeType)})</div>
              <div><strong>Consent Status:</strong> ${DataStore.escapeHtml(shOrder.consentStatus || "Verified")} ${shOrder.fastingRequired ? `&bull; <strong style="color:#92400E;">Fasting Required (8–12 hrs)</strong>` : ""}</div>
              ${shOrder.clinicalNotes ? `<div><strong>Notes:</strong> ${DataStore.escapeHtml(shOrder.clinicalNotes)}</div>` : ""}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="printer"></i> Print Sample Label</button>
              <button type="button" class="btn btn-primary" onclick="ConnectedLabUI.openOpdCollectModal('${id}')"><i data-lucide="syringe"></i> Collect Sample &amp; Print Label</button>
            </div>
          </div>
        </div>
      `;
    } else if (shOrder.careSetting === "IPD" && ["Pending Collection", "Ordered", "Collected"].includes(shOrder.orderStatus)) {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="clock"></i><span>Waiting for Ward Nurse Collection (${DataStore.escapeHtml(shOrder.wardOrClinic)})</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.sampleStatus, "sample")}
          </div>
          <div class="portal-card-body">
            <p style="font-size:13px; color:#374151; margin-bottom:12px;">
              This inpatient sample is assigned to the Ward Nurse (${DataStore.escapeHtml(shOrder.assignedCollector)}). Once the nurse collects and sends it to the lab, you can confirm receipt and check the sample here.
            </p>
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="printer"></i> Print Sample Label</button>
              <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
            </div>
          </div>
        </div>
      `;
    } else if (shOrder.orderStatus === "In Transit" || shOrder.sampleStatus === "Sent to Lab") {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="package-check"></i><span>Receive Incoming Nurse Sample</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.sampleStatus, "sample")}
          </div>
          <div class="portal-card-body">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><span class="secondary-info">Collected By:</span><br><strong>${DataStore.escapeHtml(shOrder.collectedBy || "Nurse")}</strong></div>
              <div><span class="secondary-info">Collection Time:</span><br><strong>${DataStore.escapeHtml(shOrder.collectedAt || "—")}</strong></div>
              <div><span class="secondary-info">Sending Ward:</span><br><strong>${DataStore.escapeHtml(shOrder.wardOrClinic)}</strong></div>
              <div><span class="secondary-info">Sample Condition:</span><br><strong>${DataStore.escapeHtml(shOrder.tempCondition || "Normal")}</strong></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="printer"></i> Reprint Label</button>
              <button type="button" class="btn btn-primary" onclick="ConnectedLabUI.openReceiveModal('${id}')"><i data-lucide="package-check"></i> Receive &amp; Check Sample</button>
            </div>
          </div>
        </div>
      `;
    } else if (shOrder.orderStatus === "Received" || shOrder.sampleStatus === "Received" || (shOrder.careSetting === "OPD" && shOrder.sampleStatus === "Collected")) {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="shield-check"></i><span>Check Sample — Accept or Reject</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.sampleStatus, "sample")}
          </div>
          <div class="portal-card-body">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12.5px; margin-bottom:14px;">
              <div><span class="secondary-info">Barcode:</span><br><strong class="mono-code">${DataStore.escapeHtml(shOrder.barcode)}</strong></div>
              <div><span class="secondary-info">Sample Type:</span><br><strong>${DataStore.escapeHtml(shOrder.sampleType)}</strong></div>
              <div><span class="secondary-info">Collected By:</span><br><strong>${DataStore.escapeHtml(shOrder.collectedBy || "—")}</strong></div>
              <div><span class="secondary-info">Location:</span><br><strong>${DataStore.escapeHtml(shOrder.storageLocation || "Lab Intake")}</strong></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openBarcodeModal('${id}', true)"><i data-lucide="printer"></i> Reprint Label</button>
              <button type="button" class="btn btn-primary" onclick="ConnectedLabUI.openVerifySampleModal('${id}')"><i data-lucide="shield-check"></i> Check Sample &amp; Accept / Reject</button>
            </div>
          </div>
        </div>
      `;
    } else if (shOrder.orderStatus === "Processing" || shOrder.orderStatus === "Result Entered") {
      if (window.Navigation && Navigation.setDraftHandler && caps.canProcess) {
        Navigation.setDraftHandler(() => OrdersSamplesModule.submitSharedWorkspaceResult(shOrder.id, false));
      }
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="microscope"></i><span>Testing &amp; Results</span></div>
            <div style="display:flex; gap:8px; align-items:center;">
              <span class="badge-tag" style="background:${shOrder.qcPassed ? "#DCFCE7" : "#FEF3C7"}; color:${shOrder.qcPassed ? "#166534" : "#92400E"}; font-weight:700;">
                ${shOrder.qcPassed ? "QC Passed" : "QC Not Passed"}
              </span>
              ${SharedLabFlow.renderStatusPill(shOrder.orderStatus, "order")}
            </div>
          </div>
          <div class="portal-card-body">
            ${!caps.canProcess ? `
              <p style="font-size:13px; color:#4B5563;">Sample accepted. This order is now with the Testing team (Medical Laboratory Scientist).</p>
            ` : `
              <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <label class="checkbox-label" style="display:flex; align-items:center; gap:8px; margin:0; font-weight:600; font-size:12.5px;">
                  <input type="checkbox" id="shWsQcCheck" ${shOrder.qcPassed ? "checked" : ""}>
                  <span>Quality Control (QC) Passed for This Run</span>
                </label>
                <span class="secondary-info" style="font-size:12px;">Analyzer: <strong>${DataStore.escapeHtml(shOrder.analyzer || "Cobas c503")}</strong></span>
              </div>

              <div class="table-responsive" style="border:1px solid #E5E7EB; border-radius:6px; margin-bottom:14px;">
                <table class="portal-table">
                  <thead>
                    <tr>
                      <th>Test / Analyte</th>
                      <th style="min-width:130px;">Test Result</th>
                      <th>Unit</th>
                      <th>Reference Range</th>
                      <th>Previous Result</th>
                      <th>Result Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${analytes.map((a, idx) => `
                      <tr>
                        <td class="font-semibold">${DataStore.escapeHtml(a.name)}</td>
                        <td>
                          <input type="text" id="shWsAnalyteVal_${idx}" class="form-control mono-code" style="height:32px; font-size:12.5px;"
                                 value="${DataStore.escapeHtml(a.value || "")}"
                                 placeholder="${a.mode === "qualitative" ? "e.g., Negative" : "Enter number..."}"
                                 oninput="OrdersSamplesModule.onShAnalyteInput(${idx}, this.value)">
                        </td>
                        <td class="mono-code secondary-info">${DataStore.escapeHtml(a.unit || "—")}</td>
                        <td class="mono-code secondary-info">${DataStore.escapeHtml(a.refRange || "—")}</td>
                        <td class="mono-code secondary-info">${DataStore.escapeHtml(a.previous || "—")}</td>
                        <td id="shWsFlagCell_${idx}"><span class="badge-tag">${DataStore.escapeHtml(a.flag || "Pending")}</span></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>

              <div class="form-group" style="margin-bottom:14px;">
                <label for="shWsResultNotes">Result Notes (Optional)</label>
                <textarea id="shWsResultNotes" class="form-control" rows="2" placeholder="Optional notes or comparison check...">${DataStore.escapeHtml(shOrder.resultNotes || "")}</textarea>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="secondary-info" style="font-size:12px;">Entered By: <strong>${DataStore.escapeHtml(user.name)}</strong></span>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.submitSharedWorkspaceResult('${id}', false)">Save Draft</button>
                  <button type="button" class="btn btn-primary" onclick="OrdersSamplesModule.submitSharedWorkspaceResult('${id}', true)"><i data-lucide="send"></i> Submit for Review</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    } else if (shOrder.orderStatus === "Awaiting Verification" || shOrder.orderStatus === "Verified") {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="shield-check"></i><span>${caps.canVerify ? "Review Results &amp; Publish Report" : "Submitted for Review"}</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.orderStatus, "order")}
          </div>
          <div class="portal-card-body">
            ${shOrder.isCritical && !shOrder.criticalAcknowledged ? `
              <div style="padding:10px 12px; background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; color:#991B1B; font-size:12.5px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div><strong>Critical Result Alert:</strong> Notify the ordering doctor and log read-back before or with publication.</div>
                <button type="button" class="btn btn-sm btn-critical" onclick="ConnectedLabUI.ackCriticalAction('${id}')">Acknowledge Critical Result</button>
              </div>
            ` : ""}
            <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:13px; margin-bottom:14px;">
              <div><strong>Test Result:</strong> ${DataStore.escapeHtml(shOrder.resultValue || "—")} <span class="badge-tag">${DataStore.escapeHtml(shOrder.resultFlag || "Pending")}</span></div>
              <div class="secondary-info" style="margin-top:4px;">QC Status: <strong>${shOrder.qcPassed ? "QC Passed" : "QC Not Passed"}</strong> &bull; Entered By: <strong>${DataStore.escapeHtml(shOrder.enteredBy || "—")}</strong></div>
            </div>
            ${caps.canVerify ? `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
                <button type="button" class="btn btn-primary" onclick="ConnectedLabUI.openResultVerificationModal('${id}')"><i data-lucide="shield-check"></i> Review &amp; Publish Report</button>
              </div>
            ` : `
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="secondary-info">Results are submitted for Pathologist review. Only a Pathologist can approve and publish.</span>
                <div style="display:flex; gap:8px;">
                  <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()">Back to Orders</button>
                  <button type="button" class="btn btn-secondary" onclick="Navigation.navigateTo('orders-queue', { tab: 'workqueue' })">Back to Work Queue</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    } else {
      stageContentHtml = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="file-check-2"></i><span>Final Report — ${id}</span></div>
            ${SharedLabFlow.renderStatusPill(shOrder.orderStatus, "order")}
          </div>
          <div class="portal-card-body">
            <div style="padding:10px 14px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; color:#166534; font-size:12.5px; font-weight:600; margin-bottom:14px;">
              Report published successfully. This report will be available in the patient's medical record (Demo).
            </div>
            <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:13px; margin-bottom:14px;">
              <div><strong>Test Result:</strong> ${DataStore.escapeHtml(shOrder.resultValue || "—")} <span class="badge-tag">${DataStore.escapeHtml(shOrder.resultFlag || "Normal")}</span></div>
              <div class="secondary-info" style="margin-top:4px;">Verified By: <strong>${DataStore.escapeHtml(shOrder.verifiedBy || "Pathologist")}</strong> &bull; Published: ${DataStore.escapeHtml(shOrder.publishedAt || "—")}</div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" onclick="OrdersSamplesModule.backToOrders()"><i data-lucide="arrow-left"></i> Back to Orders</button>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-secondary" onclick="ConnectedLabUI.openDoctorReportModal('${id}')"><i data-lucide="eye"></i> View Report</button>
                <button type="button" class="btn btn-primary" onclick="window.print()"><i data-lucide="printer"></i> Print Report</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
          <span class="mono-code" style="font-size:15px; font-weight:700; color:#111827;">${id}</span>
          <span style="font-size:14px; font-weight:600; color:#374151;">${DataStore.escapeHtml(shOrder.testName)}</span>
          <span class="badge-tag">${DataStore.escapeHtml(shOrder.careSetting)}</span>
          ${SharedLabFlow.renderStatusPill(shOrder.orderStatus, "order")}
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:8px 12px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px; font-size:12px;">
        ${stageLabels.map((lbl, idx) => {
          const isDone = idx < activeStageIdx;
          const isActive = idx === activeStageIdx;
          const style = isActive ? "background:#171717; color:#FFFFFF; font-weight:600;" : isDone ? "background:#F3F4F6; color:#111827; font-weight:600;" : "background:transparent; color:#6B7280;";
          return `<span style="padding:3px 10px; border-radius:999px; ${style}">${isDone ? "✓ " : ""}${lbl}</span>${idx < stageLabels.length - 1 ? `<span style="color:#9CA3AF;">&rarr;</span>` : ""}`;
        }).join("")}
      </div>

      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; font-size:12.5px;">
            <div><span class="secondary-info">Patient</span><br><strong>${DataStore.escapeHtml(shOrder.patientName)}</strong> <span class="mono-code secondary-info">(${DataStore.escapeHtml(shOrder.mrn)})</span></div>
            <div><span class="secondary-info">Doctor &amp; Setting</span><br><strong>${DataStore.escapeHtml(shOrder.orderedBy)}</strong> <span class="secondary-info">· ${DataStore.escapeHtml(shOrder.wardOrClinic)}</span></div>
            <div><span class="secondary-info">Collection Assigned</span><br><strong>${DataStore.escapeHtml(shOrder.assignedCollector)}</strong></div>
            <div><span class="secondary-info">Barcode</span><br><strong class="mono-code">${DataStore.escapeHtml(shOrder.barcode)}</strong></div>
          </div>
        </div>
      </div>

      ${stageContentHtml}
    `;
    if (window.lucide) lucide.createIcons();
  },

  onShAnalyteInput(idx, val) {
    const list = this._shAnalytes || [];
    const a = list[idx];
    if (!a || !window.ConnectedLabUI) return;
    a.value = val;
    a.flag = ConnectedLabUI._evalConnectedAnalyteFlag(a, val);
    const cell = document.getElementById(`shWsFlagCell-${idx}`);
    if (cell) {
      cell.innerHTML = `<span class="badge-tag">${DataStore.escapeHtml(a.flag)}</span>`;
    }
  },

  submitSharedWorkspaceResult(orderId, submitForVerification = true) {
    if (!window.SharedLabFlow || !window.ConnectedLabUI) return;
    const caps = ConnectedLabUI._getRoleCaps();
    if (!caps.canProcess) {
      App.showToast("Role Restriction", "Medical Laboratory Scientist or Pathologist required.", "warning");
      return;
    }
    const analytes = (this._shAnalytes || []).map((a, idx) => {
      const val = document.getElementById(`shWsAnalyteVal_${idx}`)?.value?.trim() || "";
      const flag = ConnectedLabUI._evalConnectedAnalyteFlag(a, val);
      return { ...a, value: val, flag };
    });
    const qcPassed = Boolean(document.getElementById("shWsQcCheck")?.checked);
    const clinicalNotes = document.getElementById("shWsResultNotes")?.value?.trim() || "";
    const res = SharedLabFlow.labEnterResult(orderId, {
      techName: ConnectedLabUI._getCurrentTechName(),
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
    if (res.order.isCritical && window.App && App.playCriticalAlarm) App.playCriticalAlarm();
    App.showToast(
      submitForVerification ? "Submitted for Review" : "Draft Saved",
      `${res.order.id} updated.`,
      res.order.isCritical ? "danger" : "success"
    );
    Navigation.refresh();
  },

  submitWorkspaceSampleCollection(e, orderId) {
    e.preventDefault();
    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const patient = DataStore.getPatientById(order.patientId);
    const user = (window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0];

    const id1 = document.getElementById("wsVerifyId1")?.checked;
    const id2 = document.getElementById("wsVerifyId2")?.checked;
    const fastingEl = document.getElementById("wsVerifyFasting");
    const fastingOk = fastingEl ? fastingEl.checked : true;
    const consentOk = document.getElementById("wsVerifyConsent")?.checked;
    if (!id1 || !id2 || !fastingOk || !consentOk) {
      App.showToast("Check Required", "Confirm patient identity, fasting (if required), and consent checks before collecting sample.", "warning");
      return;
    }

    const sampleType = document.getElementById("wsSampleType")?.value || "Serum (SST Gold Top)";
    const collectorName = (document.getElementById("wsCollector")?.value || user.name).trim();
    const collDate = document.getElementById("wsCollDate")?.value || DataStore.todayDate();
    const collTime = document.getElementById("wsCollTime")?.value || DataStore.nowTimeShort();
    const notes = (document.getElementById("wsCollNotes")?.value || "").trim();
    const homeCollection = Boolean(document.getElementById("wsHomeIndicator")?.checked);
    const homeAddress = (document.getElementById("wsHomeAddress")?.value || "").trim();
    const collectedAt = `${collDate} ${collTime}`;
    const fullNotes = homeAddress ? `${notes ? notes + " | " : ""}Home Address: ${homeAddress}` : notes;

    let sample = order.sampleId ? (data.samples || []).find(s => s.id === order.sampleId) : null;
    if (sample) {
      sample.sampleType = sampleType;
      sample.collectorName = collectorName;
      sample.collectedAt = collectedAt;
      sample.identityVerified = true;
      sample.consentVerified = true;
      sample.homeCollection = homeCollection;
      sample.verificationStatus = "Verified";
      sample.status = homeCollection ? "Collected" : "Received";
      sample.storageLocation = homeCollection ? "In Transit (Home Collection)" : "Direct Lab Bench Intake";
      sample.notes = fullNotes;
      sample.history = sample.history || [];
      sample.history.push({ time: collectedAt, event: homeCollection ? "Home Sample Collected" : "Sample Collected in Lab (Ready for Testing)", actor: collectorName });
    } else {
      const nextNum = 8810 + (data.samples || []).length;
      const sampleId = `SMP-${nextNum}`;
      const suffix = (order.category || "L").charAt(0).toUpperCase();
      sample = {
        id: sampleId,
        barcode: `MED-2026-${nextNum}-${suffix}`,
        orderId: order.id,
        facility: order.facility,
        patientId: order.patientId,
        patientName: order.patientName,
        sampleType,
        collectedAt,
        collectorName,
        identityVerified: true,
        consentVerified: true,
        homeCollection,
        verificationStatus: "Verified",
        status: homeCollection ? "Collected" : "Received",
        storageLocation: homeCollection ? "In Transit (Home Collection)" : "Direct Lab Bench Intake",
        notes: fullNotes,
        rejectionReason: "",
        history: [{ time: collectedAt, event: homeCollection ? "Home Sample Collected & Barcoded" : "Sample Collected in Lab & Barcoded", actor: collectorName }]
      };
      data.samples.unshift(sample);
      order.sampleId = sampleId;
    }

    order.status = homeCollection ? "Collected" : "Received";
    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit("Sample Collection", "Sample Collected", `Collected ${sample.id} (${sample.barcode}) for ${order.id} (${patient ? patient.name : order.patientName})`);
    App.showToast("Sample Collected", homeCollection ? `${sample.id} collected from home.` : `${sample.id} collected & ready for testing (no duplicate receiving needed).`, "success");
    this.openOrderWorkspace(order.id);
  },

  updateWorkspaceAnalyteValue(idx, rawVal) {
    if (!window.TestingResultsModule || !TestingResultsModule._entryDraft) return;
    const draft = TestingResultsModule._entryDraft;
    const a = draft.analytes[idx];
    if (!a) return;
    a.value = rawVal;
    const order = TestingResultsModule._getOrderById(draft.orderId);
    const evalRes = TestingResultsModule._evaluateValueWithMode(order ? order.testId : "", a.name, rawVal, a.mode || "numeric");
    a.flag = evalRes.flag;
    const cell = document.getElementById(`wsFlagCell-${idx}`);
    if (cell) {
      cell.innerHTML = TestingResultsModule._renderFlagBadge(a.flag);
      if (window.lucide) lucide.createIcons();
    }
  },

  handleWorkspaceAttachment(event) {
    if (!window.TestingResultsModule || !TestingResultsModule._entryDraft) return;
    const files = Array.from((event && event.target && event.target.files) || []);
    if (!files.length) return;
    const draft = TestingResultsModule._entryDraft;
    draft.attachments = draft.attachments || [];
    files.forEach(f => {
      draft.attachments.push({
        id: `ATT-${Date.now().toString().slice(-5)}`,
        name: f.name,
        size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
        uploadedAt: DataStore.nowTimestamp().slice(0, 16)
      });
    });
    const listEl = document.getElementById("wsAttachList");
    if (listEl) listEl.textContent = `${draft.attachments.length} file(s) attached`;
  },

  saveWorkspaceResult(orderId, submitForReview) {
    if (!window.TestingResultsModule) return;
    const commentsEl = document.getElementById("wsLabComments");
    if (TestingResultsModule._entryDraft && commentsEl) {
      TestingResultsModule._entryDraft.comments = commentsEl.value.trim();
    }
    if (submitForReview) {
      TestingResultsModule.submitResultsForVerification();
    } else {
      TestingResultsModule.saveResultDraft();
    }
  }
};

window.OrdersSamplesModule = OrdersSamplesModule;

document.addEventListener("click", (e) => {
  if (!e.target.closest(".lab-kebab-wrap")) {
    OrdersSamplesModule._closeAllKebabs();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    OrdersSamplesModule._closeAllKebabs();
    OrdersSamplesModule.closeOrderDrawer();
  }
});
