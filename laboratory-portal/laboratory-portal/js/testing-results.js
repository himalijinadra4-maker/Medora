/**
 * TESTING-RESULTS.JS — LABORATORY TEST PROCESSING, RESULT ENTRY, RESULT VERIFICATION,
 * LABORATORY REPORTS (PRINTABLE + CHART.JS TRENDS), OPERATIONAL REPORTS DELEGATION
 * & LABORATORY TEST CATALOGUE
 *
 * Covers:
 * - LAB-P1-007: Laboratory Test Processing
 * - LAB-P1-008: Result Entry (Numeric + Qualitative, Live Auto-Flagging, Attachments)
 * - LAB-P1-009: Result Verification (Pathologist Digital Signature, Return, Reject)
 * - LAB-P1-012: Laboratory Reports (Individual, Multi-Test Combined, Print/Download, Trends)
 * - LAB-P1-020: Operational Reports (Delegated to OpsAdminModule.renderOperationalReports)
 * - LAB-P1-013: Laboratory Test Catalogue (Filter, Add, Edit with Analyte Ranges)
 */

const TestingResultsModule = {
  // Persistent UI state across re-renders
  _procFilter: { search: "", status: "active", priority: "all", tech: "all" },
  _selectedEntryOrderId: null,
  _entryDraft: null,
  _activeOrderId: null,
  _focusedProcOrderId: null,
  _selectedVerifyResultId: null,
  _verifyShowHistory: false,
  _reportFilter: { search: "", patientId: "all", showPreliminary: false },
  _selectedReportDetail: { patientId: null, reportId: null },
  _trendSelection: { patientId: null, analyteName: null, dateFrom: "", dateTo: "", testName: "all" },
  _trendChart: null,
  _catFilter: { search: "", category: "all" },
  _catModalAnalytes: [],

  QC_STATUS_OPTIONS: [
    "Not Started",
    "Pending Final QC",
    "QC Passed (Level 1 & 2)",
    "QC Failed — Re-run Required"
  ],

  PROCESSING_STATUS_OPTIONS: [
    "Received",
    "In Progress",
    "Paused",
    "Completed"
  ],

  // =========================================================================
  // UTILITY & HELPER FUNCTIONS
  // =========================================================================

  _esc(val) {
    return DataStore.escapeHtml(val == null ? "" : String(val));
  },

  _escAttr(val) {
    return this._esc(val).replace(/'/g, "&#39;");
  },

  _openModalSized(title, bodyHtml, footerHtml = "", maxWidth = "") {
    const modalBox = document.getElementById("modalBox");
    if (modalBox) modalBox.style.maxWidth = maxWidth;
    App.openModal(title, bodyHtml, footerHtml);
  },

  _destroyTrendChart() {
    if (this._trendChart) {
      try {
        this._trendChart.destroy();
      } catch (e) {
        // Ignore chart cleanup errors on detached canvases
      }
      this._trendChart = null;
    }
  },

  _getCurrentUser() {
    if (window.Auth && typeof Auth.getCurrentUser === "function") {
      return Auth.getCurrentUser();
    }
    const accounts = (DataStore.get().staffAccounts || []);
    return accounts[0] || {
      id: "LAB-2001",
      name: "Dr. Hannah Sterling",
      credentials: "MD, FCAP",
      role: "Pathologist",
      roleShort: "Pathologist",
      licenseNo: "PATH-99412-NY",
      canVerifyResults: true
    };
  },

  _getActiveFacilityObj() {
    const activeName = DataStore.getActiveFacility();
    const list = (DataStore.get().facilities || []);
    return list.find(f => f.name === activeName) || {
      name: activeName,
      code: "CLIA-88412",
      accreditation: "CAP / ISO 15189 Accredited",
      address: "420 Clinical Plaza, Wing B, Metro City",
      phone: "+1 (555) 210-4400"
    };
  },

  _getCatalogueItem(testId) {
    return (DataStore.get().testCatalogue || []).find(t => t.id === testId) || null;
  },

  _getOrderById(orderId) {
    return (DataStore.get().labOrders || []).find(o => o.id === orderId) || null;
  },

  _getResultById(resultId) {
    return (DataStore.get().results || []).find(r => r.id === resultId) || null;
  },

  _getResultByOrderId(orderId) {
    return (DataStore.get().results || []).find(r => r.orderId === orderId) || null;
  },

  _getSampleByOrderId(orderId) {
    return (DataStore.get().samples || []).find(s => s.orderId === orderId) || null;
  },

  _formatRefRange(analyteDef) {
    if (!analyteDef) return "—";
    if (analyteDef.refMin === 0 && analyteDef.refMax > 0) {
      return `< ${analyteDef.refMax}`;
    }
    return `${analyteDef.refMin}–${analyteDef.refMax}`;
  },

  _lookupPreviousAnalyteValue(patient, analyteName, currentResultId = null) {
    if (!patient || !analyteName) return "—";
    const norm = analyteName.toLowerCase();

    // Check prior results in DataStore first
    const priorResults = (DataStore.get().results || [])
      .filter(r => r.patientId === patient.id && r.id !== currentResultId && r.status === "Verified & Published")
      .sort((a, b) => String(b.enteredAt || "").localeCompare(String(a.enteredAt || "")));

    for (const r of priorResults) {
      const match = (r.analytes || []).find(a =>
        a.name && (a.name.toLowerCase() === norm || norm.includes(a.name.toLowerCase()) || a.name.toLowerCase().includes(norm.split("(")[0].trim()))
      );
      if (match && match.value !== "") return match.value;
    }

    // Fallback to patient.previousLabs
    const prevLabs = patient.previousLabs || [];
    for (const pl of prevLabs) {
      const t = (pl.test || "").toLowerCase();
      if (t && (norm.includes(t) || t.includes(norm.split("(")[0].trim()))) {
        const numericMatch = String(pl.value || "").match(/-?\d+(\.\d+)?/);
        return numericMatch ? numericMatch[0] : (pl.value || "—");
      }
    }
    return "—";
  },

  _renderPriorityBadge(priority) {
    const p = (priority || "Routine").toUpperCase();
    if (p === "STAT") return `<span class="badge-stat">STAT</span>`;
    if (p === "URGENT") return `<span class="badge-urgent">URGENT</span>`;
    return `<span class="badge-routine">${this._esc(priority || "Routine")}</span>`;
  },

  _renderStatusBadge(status) {
    const s = status || "Pending";
    const labelMap = {
      "New": "Pending",
      "Sample Pending": "Pending",
      "Draft": "Pending",
      "Collected": "Sample Collected",
      "Received": "Processing",
      "In Progress": "Processing",
      "Paused": "Processing",
      "Returned for Correction": "Processing",
      "Pending Verification": "Verification",
      "Verified & Published": "Completed",
      "Completed": "Completed",
      "Rejected": "Rejected",
      "Recollection Required": "Rejected"
    };
    const display = labelMap[s] || s;
    let cls = "badge-status status-waiting";
    if (s === "Verified & Published" || s === "Completed") cls = "badge-status status-completed";
    else if (s === "In Progress" || s === "Received" || s === "Collected" || s === "Paused" || s === "Returned for Correction") cls = "badge-status status-in-progress";
    else if (s === "Pending Verification") cls = "badge-status status-vitals-pending";
    else if (s === "Rejected" || s === "Recollection Required") cls = "badge-status status-danger";
    return `<span class="${cls}" title="${this._esc(s)}">${this._esc(display)}</span>`;
  },

  _renderFlagBadge(flag) {
    const f = String(flag || "Pending");
    const upper = f.toUpperCase();
    if (upper.includes("CRITICAL")) {
      return `<span class="badge-critical-high"><i data-lucide="alert-octagon" style="width:12px;height:12px;"></i> ${this._esc(f)}</span>`;
    }
    if (upper.includes("INVALID")) {
      return `<span class="badge-abnormal"><i data-lucide="alert-circle" style="width:11px;height:11px;"></i> ${this._esc(f)}</span>`;
    }
    if (upper.includes("ABNORMAL") || upper === "HIGH" || upper === "LOW" || upper === "POSITIVE" || upper === "REACTIVE") {
      return `<span class="badge-abnormal"><i data-lucide="alert-triangle" style="width:11px;height:11px;"></i> ${this._esc(f)}</span>`;
    }
    if (upper.includes("PENDING") || upper.includes("TEXT") || upper.includes("QUALITATIVE") || upper === "ENTERED") {
      return `<span class="badge-routine">${this._esc(f)}</span>`;
    }
    return `<span class="badge-status status-completed">${this._esc(f)}</span>`;
  },

  _renderDeltaChip(currentVal, prevVal) {
    const cur = parseFloat(currentVal);
    const prev = parseFloat(prevVal);
    if (Number.isNaN(cur) || Number.isNaN(prev) || prev === 0) {
      return prevVal && prevVal !== "—"
        ? `<span class="mono-code" style="color:var(--text-secondary);">${this._esc(prevVal)}</span>`
        : `<span class="text-muted">No prior</span>`;
    }
    const diff = cur - prev;
    const pct = Math.round((diff / Math.abs(prev)) * 100);
    const arrow = diff > 0 ? "↑" : diff < 0 ? "↓" : "→";
    const sign = diff > 0 ? "+" : "";
    const color = Math.abs(pct) >= 25 ? "var(--lab-critical-text)" : "var(--text-secondary)";
    return `
      <span class="mono-code" style="color:var(--text-primary);">${this._esc(prevVal)}</span>
      <span class="mono-code" style="margin-left:5px; font-size:10.5px; color:${color}; font-weight:600;">${arrow} ${sign}${pct}%</span>
    `;
  },

  _evaluateValueWithMode(testId, analyteName, rawVal, mode = "numeric") {
    const trimmed = String(rawVal == null ? "" : rawVal).trim();
    if (!trimmed) {
      return { flag: "Pending", isAbnormal: false, isCritical: false };
    }
    if (mode === "qualitative") {
      const lower = trimmed.toLowerCase();
      if (lower.includes("critical") || lower.includes("panic") || lower.includes("mrsa") || lower.includes("blasts")) {
        return { flag: "CRITICAL ABNORMAL", isAbnormal: true, isCritical: true };
      }
      if (lower.includes("positive") || lower.includes("reactive") || lower.includes("detected") || lower.includes("abnormal")) {
        return { flag: "Abnormal Qualitative", isAbnormal: true, isCritical: false };
      }
      return { flag: "Text / Qualitative", isAbnormal: false, isCritical: false };
    }
    return DataStore.evaluateAnalyteValue(testId, analyteName, trimmed);
  },

  _ensureDraftResultForOrder(order) {
    let res = this._getResultByOrderId(order.id);
    if (res) return res;

    const data = DataStore.get();
    const user = this._getCurrentUser();
    const patient = DataStore.getPatientById(order.patientId);

    const testList = (Array.isArray(order.selectedTests) && order.selectedTests.length > 0)
      ? order.selectedTests
      : [{ testId: order.testId, testName: order.testName }];

    const analytes = [];
    testList.forEach(st => {
      const cat = this._getCatalogueItem(st.testId);
      const tName = st.testName || (cat && cat.name) || order.testName;
      if (cat && cat.analytes && cat.analytes.length > 0) {
        cat.analytes.forEach(a => {
          analytes.push({
            testName: tName,
            name: a.name,
            value: "",
            unit: a.unit || "",
            refRange: this._formatRefRange(a),
            previous: this._lookupPreviousAnalyteValue(patient, a.name),
            flag: "Pending",
            mode: "numeric"
          });
        });
      } else {
        analytes.push({
          testName: tName,
          name: tName,
          value: "",
          unit: "",
          refRange: "Qualitative / See Comment",
          previous: "—",
          flag: "Pending",
          mode: "qualitative"
        });
      }
    });

    const newId = `RES-${9010 + (data.results || []).length}`;
    res = {
      id: newId,
      orderId: order.id,
      facility: order.facility || DataStore.getActiveFacility(),
      patientId: order.patientId,
      patientName: order.patientName,
      doctorName: order.doctorName,
      testName: order.testName,
      enteredBy: `${user.name}${user.credentials ? ", " + user.credentials : ""}`,
      enteredAt: DataStore.nowTimestamp().slice(0, 16),
      status: "Draft",
      comments: "",
      attachments: [],
      analytes,
      digitalSignature: null,
      sharedToPatientRecord: false
    };
    data.results.unshift(res);
    order.resultId = newId;
    DataStore.save();
    return res;
  },

  // =========================================================================
  // 1. RENDER TESTING & RESULTS WORKSPACE (LAB-P1-007, 008, 009)
  // =========================================================================

  renderTestingResults(container, params = {}) {
    this._destroyTrendChart();

    const activeTab = params.tab || "processing";
    if (params.step === "list") {
      if (activeTab === "entry") {
        this._selectedEntryPatientId = null;
        this._selectedEntryOrderId = null;
        this._entryDraft = null;
      } else if (activeTab === "verification") {
        this._selectedVerifyPatientId = null;
        this._selectedVerifyResultId = null;
      }
    } else if (params.orderId) {
      this._activeOrderId = params.orderId;
      this._focusedProcOrderId = params.orderId;
      this._selectedEntryOrderId = params.orderId;
      const ord = this._getOrderById(params.orderId);
      this._selectedEntryPatientId = ord ? ord.patientId : null;
      this._entryDraft = null;
    } else if (params.patientId) {
      this._selectedEntryPatientId = params.patientId;
      this._selectedEntryOrderId = null;
      this._entryDraft = null;
    } else if (activeTab === "entry" && !params.resultId) {
      if (this._activeOrderId) {
        const activeOrd = this._getOrderById(this._activeOrderId);
        if (activeOrd && ["Received", "In Progress", "Completed", "Returned for Correction", "Paused"].includes(activeOrd.status)) {
          this._selectedEntryOrderId = activeOrd.id;
          this._selectedEntryPatientId = activeOrd.patientId;
        }
      }
    } else if (activeTab === "verification" && !params.resultId && !params.orderId && !params.patientId) {
      if (this._activeOrderId) {
        const matchedActive = this._getResultByOrderId(this._activeOrderId);
        if (matchedActive && matchedActive.status === "Pending Verification") {
          this._selectedVerifyResultId = matchedActive.id;
          this._selectedVerifyPatientId = matchedActive.patientId || null;
        }
      }
    }
    if (params.resultId) {
      this._selectedVerifyResultId = params.resultId;
      const matched = this._getResultById(params.resultId);
      if (matched) {
        this._selectedEntryOrderId = matched.orderId;
        this._selectedEntryPatientId = matched.patientId || null;
        this._selectedVerifyPatientId = matched.patientId || null;
        this._entryDraft = null;
      }
    }
    if (activeTab === "verification" && params.orderId && !params.resultId) {
      const matched = this._getResultByOrderId(params.orderId);
      if (matched) {
        this._selectedVerifyResultId = matched.id;
        this._selectedVerifyPatientId = matched.patientId || null;
      }
    }
    if (activeTab === "verification" && params.patientId) {
      this._selectedVerifyPatientId = params.patientId;
      this._selectedVerifyResultId = null;
    }
    if (activeTab === "processing" && params.status) {
      this._procFilter.status = params.status;
    }

    const orders = DataStore.getOrders();
    const results = DataStore.getResults();

    const procCount = orders.filter(o => ["Received", "In Progress", "Paused", "Completed"].includes(o.status)).length;
    const entryCount = orders.filter(o =>
      ["Received", "In Progress", "Completed", "Returned for Correction"].includes(o.status) ||
      results.some(r => r.orderId === o.id && ["Draft", "Returned for Correction"].includes(r.status))
    ).length;
    const verifyCount = results.filter(r => r.status === "Pending Verification").length;

    const tabs = [
      { id: "processing", label: "Testing & QC", icon: "flask-conical", badge: procCount },
      { id: "entry", label: "Enter Results", icon: "file-edit", badge: entryCount },
      { id: "verification", label: "Review Results", icon: "shield-check", badge: verifyCount }
    ];

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header">
          <div class="content-title-group">
            <h1>Testing &amp; Results</h1>
            <p>Run sample tests, check Quality Control (QC), enter results, and review reports before publishing.</p>
          </div>
          <div class="content-header-meta">
            <div class="meta-pill">
              <i data-lucide="user-check"></i>
              <span>${this._esc(this._getCurrentUser().name)} &bull; ${this._esc(this._getCurrentUser().roleShort)}</span>
            </div>
          </div>
        </div>

        ${Navigation.renderTabs(tabs, activeTab, "testing-results")}

        <div id="testingResultsTabBody"></div>
      </div>
    `;

    const tabBody = container.querySelector("#testingResultsTabBody");
    if (activeTab === "entry") {
      this._renderResultEntryTab(tabBody);
    } else if (activeTab === "verification") {
      this._renderVerificationTab(tabBody);
    } else {
      this._renderProcessingTab(tabBody);
    }

    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // CENTRALIZED PROTOTYPE QUALITY CONTROL (QC) ENFORCEMENT
  // =========================================================================

  _isQcEditAuthorized(user = this._getCurrentUser()) {
    const roleShort = String((user && (user.roleShort || user.role)) || "").toLowerCase();
    return !roleShort.includes("phlebotomy");
  },

  assertQcAllows(order, actionType = "complete") {
    if (!order) return { allowed: false, code: "NO_ORDER", title: "Order Not Found", message: "Unable to locate order for QC verification." };
    if (actionType === "draft") return { allowed: true };

    const qc = String(order.qcStatus || "Not Started").trim();
    if (qc.includes("Failed")) {
      return {
        allowed: false,
        code: "QC_FAILED",
        title: "QC Failed — Re-testing Required",
        message: `Order ${order.id} has failed Quality Control ("${qc}"). Documented corrective action and QC re-testing (QC Passed) are required before test completion, result submission, or report publication.`
      };
    }
    if (qc === "Pending Final QC" || qc === "Not Started" || qc === "Specimen Collected" || !qc.includes("Passed")) {
      return {
        allowed: false,
        code: "QC_BLOCKED",
        title: "Quality Control Clearance Required",
        message: `Order ${order.id} QC status is "${qc}". Draft result entry is permitted, but test completion, result submission, and report publication are blocked until Quality Control is Passed.`
      };
    }
    return { allowed: true };
  },

  // -------------------------------------------------------------------------
  // TAB 1: LAB-P1-007 LABORATORY TEST PROCESSING
  // -------------------------------------------------------------------------

  _renderProcessingTab(container) {
    const allOrders = DataStore.getOrders();
    const staff = (DataStore.get().staffAccounts || []);
    const user = this._getCurrentUser();

    const pillDefs = [
      { id: "active", label: "All Tests", fn: o => ["Received", "In Progress", "Paused", "Completed", "Returned for Correction", "Pending Verification"].includes(o.status) },
      { id: "mine", label: "Assigned to Me", fn: o => (o.assignedTech || "") === user.name && !["Verified & Published", "Rejected", "Cancelled"].includes(o.status) },
      { id: "Received", label: "Pending", fn: o => o.status === "Received" },
      { id: "In Progress", label: "In Progress", fn: o => o.status === "In Progress" },
      { id: "Paused", label: "Paused", fn: o => o.status === "Paused" },
      { id: "qc_failed", label: "QC Failed", danger: true, fn: o => (o.qcStatus || "").includes("Failed") },
      { id: "urgent_stat", label: "STAT / Urgent", fn: o => (o.priority === "STAT" || o.priority === "Urgent") && !["Verified & Published", "Rejected", "Cancelled"].includes(o.status) },
      { id: "Completed", label: "Completed", fn: o => o.status === "Completed" || o.status === "Pending Verification" }
    ];

    const f = this._procFilter;
    const activePill = pillDefs.find(p => p.id === f.status) || pillDefs[0];
    const filtered = allOrders.filter(o => {
      if (!activePill.fn(o)) return false;
      if (f.priority !== "all" && o.priority !== f.priority) return false;
      if (f.tech !== "all" && (o.assignedTech || "Unassigned") !== f.tech) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        const hay = `${o.id} ${o.patientName} ${o.testName} ${o.assignedTech || ""} ${o.sampleId || ""} ${o.category || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const qcFailedCount = allOrders.filter(o => (o.qcStatus || "").includes("Failed")).length;

    container.innerHTML = `
      ${qcFailedCount > 0 ? `
        <div class="lab-qc-banner">
          <div>
            <strong>Re-testing Required (${qcFailedCount}):</strong> One or more bench runs have failed Quality Control. Test completion, result submission, and report publication are blocked until corrective action and QC Passed clearance are recorded.
          </div>
          <button type="button" class="btn btn-sm btn-critical" onclick="TestingResultsModule.setProcFilter('status', 'qc_failed')">View QC Failed</button>
        </div>
      ` : ""}

      <div class="lab-proc-pills">
        ${pillDefs.map(p => {
          const cnt = allOrders.filter(p.fn).length;
          return `
            <button type="button" class="lab-proc-pill ${p.danger && cnt > 0 ? "danger" : ""} ${p.id === activePill.id ? "active" : ""}" onclick="TestingResultsModule.setProcFilter('status', '${p.id}')">
              <span>${this._esc(p.label)}</span>
              <span>(${cnt})</span>
            </button>
          `;
        }).join("")}
      </div>

      <div class="lab-filter-bar">
        <input type="text" placeholder="Search order ID, patient, test, sample..." value="${this._esc(f.search)}"
               style="min-width:220px; flex:1;"
               oninput="TestingResultsModule.setProcFilter('search', this.value)">
        <select onchange="TestingResultsModule.setProcFilter('priority', this.value)">
          <option value="all" ${f.priority === "all" ? "selected" : ""}>All Priorities</option>
          <option value="STAT" ${f.priority === "STAT" ? "selected" : ""}>STAT</option>
          <option value="Urgent" ${f.priority === "Urgent" ? "selected" : ""}>Urgent</option>
          <option value="Routine" ${f.priority === "Routine" ? "selected" : ""}>Routine</option>
        </select>
        <select onchange="TestingResultsModule.setProcFilter('tech', this.value)">
          <option value="all" ${f.tech === "all" ? "selected" : ""}>All Technicians</option>
          <option value="Unassigned" ${f.tech === "Unassigned" ? "selected" : ""}>Unassigned</option>
          ${staff.map(s => `<option value="${this._escAttr(s.name)}" ${f.tech === s.name ? "selected" : ""}>${this._esc(s.name)}</option>`).join("")}
        </select>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="microscope"></i>
            <span>Testing &amp; Quality Control (${filtered.length + (window.SharedLabFlow ? SharedLabFlow.getOrders().filter(so => ["Processing", "Result Entered", "Received"].includes(so.orderStatus) && so.sampleStatus === "Accepted").length : 0)})</span>
          </div>
          <div class="portal-card-actions">
            <span class="secondary-info">Quality Control (QC) must pass before submitting results</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table data-table">
              <thead>
                <tr>
                  <th>Patient &amp; Order</th>
                  <th>Test &amp; Sample ID</th>
                  <th>Priority</th>
                  <th>Assigned Staff</th>
                  <th>Status</th>
                  <th>QC Status</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${(() => {
                  const shProc = window.SharedLabFlow
                    ? SharedLabFlow.getOrders().filter(so => ["Processing", "Result Entered"].includes(so.orderStatus) && so.sampleStatus === "Accepted")
                    : [];
                  const shRowsHtml = shProc.map(so => {
                    const idAttr = this._escAttr(so.id);
                    const userObj = this._getCurrentUser();
                    const isPhleb = String(userObj.roleShort || userObj.role || "").toLowerCase().includes("phleb");
                    return `
                      <tr>
                        <td>
                          <div style="font-weight:600; color:#111827;">${this._esc(so.patientName)}</div>
                          <div class="secondary-info mono-code">${idAttr} &bull; ${this._esc(so.careSetting)}</div>
                        </td>
                        <td>
                          <div style="font-weight:500;">${this._esc(so.testName)}</div>
                          <div class="secondary-info mono-code">${this._esc(so.barcode)}</div>
                        </td>
                        <td>${this._renderPriorityBadge(so.priority)}</td>
                        <td>${this._esc(so.assignedTech || "Lab Team")}</td>
                        <td>${this._renderStatusBadge(so.orderStatus === "Result Entered" ? "In Progress" : "Received")}</td>
                        <td><span class="badge-tag">${so.qcPassed ? "QC Passed" : "Pending Final QC"}</span></td>
                        <td class="text-right">
                          <button type="button" class="btn btn-sm ${isPhleb ? "btn-secondary" : "btn-primary"}" onclick="OrdersSamplesModule.openOrderWorkspace('${idAttr}')">
                            ${isPhleb ? "View Details" : "Testing &amp; Results"}
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join("");
                  if (filtered.length === 0 && !shRowsHtml) {
                    return `
                      <tr>
                        <td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">
                          No tests match your current filter.
                        </td>
                      </tr>
                    `;
                  }
                  return shRowsHtml + filtered.map(o => this._renderProcessingRow(o, staff)).join("");
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _renderProcessingRow(o, staff) {
    const sample = this._getSampleByOrderId(o.id);
    const user = this._getCurrentUser();
    const canEditQc = this._isQcEditAuthorized(user);
    const qcFailed = (o.qcStatus || "").includes("Failed");
    const qcPassed = (o.qcStatus || "").includes("Passed");
    const qcBorder = qcFailed ? "border-color:#DC2626; color:#991B1B; background:#FEF2F2;"
      : qcPassed ? "border-color:#059669; color:#065F46; background:#ECFDF5;"
      : "";
    const qcOptions = this.QC_STATUS_OPTIONS.includes(o.qcStatus)
      ? this.QC_STATUS_OPTIONS
      : [...this.QC_STATUS_OPTIONS, o.qcStatus || "Not Started"];

    const isLocked = o.status === "Verified & Published" || o.status === "Rejected";
    const isFocused = this._focusedProcOrderId === o.id;
    const idAttr = this._escAttr(o.id);

    let primaryBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openOrderDrawer('${idAttr}')">Details</button>`;
    if (!isLocked && canEditQc) {
      if (o.status === "Received" || o.status === "New" || o.status === "Sample Pending") {
        primaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="TestingResultsModule.startTest('${idAttr}')"><i data-lucide="play"></i> Start Test</button>`;
      } else if (o.status === "Paused") {
        primaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="TestingResultsModule.startTest('${idAttr}')"><i data-lucide="play"></i> Resume</button>`;
      } else if (o.status === "In Progress") {
        primaryBtn = qcPassed
          ? `<button type="button" class="btn btn-success btn-sm" onclick="TestingResultsModule.completeTest('${idAttr}')"><i data-lucide="check-circle"></i> Complete</button>`
          : `<button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.jumpToResultEntry('${idAttr}')"><i data-lucide="file-edit"></i> Draft Entry</button>`;
      } else if (o.status === "Completed" || o.status === "Returned for Correction") {
        primaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="TestingResultsModule.jumpToResultEntry('${idAttr}')"><i data-lucide="file-edit"></i> Result Entry</button>`;
      } else if (o.status === "Pending Verification") {
        primaryBtn = user.canVerifyResults
          ? `<button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('testing-results', { tab: 'verification', orderId: '${idAttr}' })"><i data-lucide="shield-check"></i> Verify</button>`
          : `<button type="button" class="btn btn-secondary btn-sm" onclick="OrdersSamplesModule.openOrderDrawer('${idAttr}')">Details</button>`;
      }
    }

    const kebabItems = [
      { icon: "panel-right-open", label: "Order Details Drawer", onclick: `OrdersSamplesModule.openOrderDrawer('${idAttr}')` }
    ];
    if (!isLocked && canEditQc) {
      kebabItems.push({ icon: "user-plus", label: "Assign Technician", onclick: `TestingResultsModule.openAssignTechModal('${idAttr}')` });
      kebabItems.push({ icon: "notebook-pen", label: "Processing Notes", onclick: `TestingResultsModule.openNotesModal('${idAttr}')` });
      if (o.status === "In Progress") {
        kebabItems.push({ icon: "pause", label: "Pause Test", onclick: `TestingResultsModule.pauseTest('${idAttr}')` });
        kebabItems.push({ icon: "check-circle", label: "Complete Test", onclick: `TestingResultsModule.completeTest('${idAttr}')` });
      }
      if (o.status !== "Completed") {
        kebabItems.push({ icon: "file-edit", label: "Open Result Entry", onclick: `TestingResultsModule.jumpToResultEntry('${idAttr}')` });
      }
    }

    return `
      <tr class="${qcFailed ? "critical-row-highlight" : ""}" style="${isFocused ? "outline:2px solid #171717; outline-offset:-2px;" : ""}">
        <td>
          <div class="patient-meta-name">${this._esc(o.patientName)}</div>
          <div class="secondary-info mono-code">${this._esc(o.id)}</div>
          ${isFocused ? `<span class="badge-tag" style="font-size:9.5px; margin-top:2px;">Active Order</span>` : ""}
        </td>
        <td>
          <div style="font-weight:500; color:var(--text-primary);">${this._esc(o.testName)}</div>
          <div class="secondary-info mono-code">${sample ? this._esc(sample.id) + " · " + this._esc(sample.barcode) : (o.sampleId ? this._esc(o.sampleId) : "No sample")}</div>
        </td>
        <td>${this._renderPriorityBadge(o.priority)}</td>
        <td><span style="font-size:12px; font-weight:500;">${this._esc(o.assignedTech || "Unassigned")}</span></td>
        <td>${this._renderStatusBadge(o.status)}</td>
        <td>
          <select class="form-select" style="height:30px; line-height:28px; font-size:11.5px; padding:0 8px; min-width:165px; ${qcBorder}"
                  ${isLocked || !canEditQc ? "disabled" : ""}
                  onchange="TestingResultsModule.updateQcStatus('${idAttr}', this.value)">
            ${qcOptions.map(q => `<option value="${this._escAttr(q)}" ${o.qcStatus === q ? "selected" : ""}>${this._esc(q)}</option>`).join("")}
          </select>
          ${qcFailed ? `<div style="font-size:10.5px; color:#B91C1C; font-weight:600; margin-top:2px;">Re-testing Required</div>` : ""}
        </td>
        <td class="text-right">
          <div class="lab-row-actions">
            ${primaryBtn}
            ${window.OrdersSamplesModule ? OrdersSamplesModule._renderKebabMenu(kebabItems) : ""}
          </div>
        </td>
      </tr>
    `;
  },

  setProcFilter(key, value) {
    this._procFilter[key] = value;
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderProcessingTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  openAssignTechModal(orderId) {
    const order = this._getOrderById(orderId);
    if (!order) return;
    const staff = DataStore.get().staffAccounts || [];

    const bodyHtml = `
      <div class="form-group">
        <label>Laboratory Order</label>
        <div style="padding:10px 12px; background:#F8F8F8; border:1px solid var(--border-color); border-radius:6px; font-size:12.5px;">
          <strong class="mono-code">${this._esc(order.id)}</strong> &bull; ${this._esc(order.testName)}<br>
          <span class="secondary-info">Patient: ${this._esc(order.patientName)} &bull; Current Tech: ${this._esc(order.assignedTech || "Unassigned")}</span>
        </div>
      </div>
      <div class="form-group">
        <label for="assignTechSelect">Assign Laboratory Technician / Scientist</label>
        <select id="assignTechSelect" class="form-select">
          ${staff.map(s => `
            <option value="${this._escAttr(s.name)}" ${order.assignedTech === s.name ? "selected" : ""}>
              ${this._esc(s.name)} (${this._esc(s.roleShort)} · ${this._esc(s.department)})
            </option>
          `).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="assignTechNote">Bench Handoff Note (Optional)</label>
        <textarea id="assignTechNote" class="form-control" placeholder="e.g., Prioritized STAT run on Cobas c503 Deck A..."></textarea>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.saveAssignTech('${this._escAttr(order.id)}')">
        <i data-lucide="user-check"></i> Confirm Assignment
      </button>
    `;
    this._openModalSized("Assign Test to Technician", bodyHtml, footerHtml, "");
  },

  saveAssignTech(orderId) {
    const order = this._getOrderById(orderId);
    const sel = document.getElementById("assignTechSelect");
    const noteEl = document.getElementById("assignTechNote");
    if (!order || !sel) return;

    const prevTech = order.assignedTech || "Unassigned";
    const newTech = sel.value;
    const handoffNote = noteEl ? noteEl.value.trim() : "";

    order.assignedTech = newTech;
    if (handoffNote) {
      const ts = DataStore.nowTimeShort();
      order.processingNotes = order.processingNotes
        ? `${order.processingNotes} | [${ts} Handoff to ${newTech}] ${handoffNote}`
        : `[${ts} Handoff to ${newTech}] ${handoffNote}`;
    }
    DataStore.save();
    DataStore.logAudit(
      "Test Processing",
      "Assigned Test to Technician",
      `Reassigned ${order.id} (${order.testName}) from ${prevTech} to ${newTech}${handoffNote ? " — " + handoffNote : ""}`
    );

    App.closeModal();
    App.showToast("Technician Assigned", `${order.id} assigned to ${newTech}.`, "success");
    Navigation.refresh();
  },

  updateTestStatus(orderId, newStatus) {
    if (!newStatus) return;
    if (newStatus === "Completed") {
      this.completeTest(orderId);
      return;
    }
    const order = this._getOrderById(orderId);
    if (!order) return;

    const prev = order.status;
    order.status = newStatus;

    const sample = this._getSampleByOrderId(order.id);
    if (sample && newStatus === "In Progress") {
      sample.status = "In Testing";
      sample.history = sample.history || [];
      sample.history.push({
        time: DataStore.nowTimestamp().slice(0, 16),
        event: "Analytical Testing Started",
        actor: this._getCurrentUser().name
      });
    }

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit("Test Processing", "Updated Test Status", `${order.id} status changed from ${prev} to ${newStatus}`);
    App.showToast("Status Updated", `${order.id} is now ${newStatus}.`, "info");
    Navigation.refresh();
  },

  startTest(orderId) {
    this.updateTestStatus(orderId, "In Progress");
  },

  pauseTest(orderId) {
    this.updateTestStatus(orderId, "Paused");
  },

  completeTest(orderId) {
    const order = this._getOrderById(orderId);
    if (!order) return;

    const qcCheck = this.assertQcAllows(order, "complete");
    if (!qcCheck.allowed) {
      DataStore.logAudit(
        "Test Processing",
        "Test Completion Blocked by QC",
        `${order.id} completion blocked (${qcCheck.code}: ${order.qcStatus || "Not Started"})`
      );
      App.showToast(qcCheck.title, qcCheck.message, qcCheck.code === "QC_FAILED" ? "danger" : "warning", 5000);
      Navigation.refresh();
      return;
    }

    const prev = order.status;
    order.status = "Completed";

    // Auto-create draft result entry if none exists
    const res = this._ensureDraftResultForOrder(order);

    const sample = this._getSampleByOrderId(order.id);
    if (sample) {
      sample.status = "Processed";
      sample.history = sample.history || [];
      sample.history.push({
        time: DataStore.nowTimestamp().slice(0, 16),
        event: `Testing Completed (Result Draft ${res.id} ready)`,
        actor: this._getCurrentUser().name
      });
    }

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit(
      "Test Processing",
      "Completed Bench Test Processing",
      `${order.id} (${order.testName}) transitioned ${prev} → Completed; Draft result ${res.id} ready for entry.`
    );

    App.showToast("Testing Complete", `Enter results for ${order.id}.`, "success");
    if (window.Navigation && Navigation.currentPage === "orders-queue" && Navigation.currentParams && Navigation.currentParams.workspaceOrderId === order.id) {
      Navigation.refresh();
    } else {
      this.jumpToResultEntry(order.id);
    }
  },

  updateQcStatus(orderId, newQc) {
    const order = this._getOrderById(orderId);
    if (!order) return;
    const user = this._getCurrentUser();
    if (!this._isQcEditAuthorized(user)) {
      DataStore.logAudit(
        "Test Processing",
        "Unauthorized QC Change Blocked",
        `${user.name} (${user.role}) attempted to change QC on ${order.id} to "${newQc}"`
      );
      App.showToast("Authorization Required", "Only an MLS or Pathologist may modify Quality Control status.", "warning");
      Navigation.refresh();
      return;
    }

    const prev = order.qcStatus || "Not Started";
    if (prev === newQc) return;

    // Clearing a Failed QC requires documented corrective action
    if (prev.includes("Failed") && newQc.includes("Passed")) {
      this.openQcClearanceModal(order.id, newQc);
      return;
    }

    order.qcStatus = newQc;
    if (newQc.includes("Failed")) {
      order.status = "Paused";
    }
    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit(
      "Test Processing",
      "Updated Quality Check (QC) Status",
      `${order.id} QC changed from "${prev}" to "${newQc}" by ${user.name}`
    );

    if (newQc.includes("Failed")) {
      App.showToast("QC Failed — Re-testing Required", `${order.id} paused on bench. Completion, submission, and publication are blocked until re-tested.`, "danger", 5000);
    } else {
      App.showToast("QC Status Saved", `${order.id} QC set to ${newQc}.`, "success");
    }
    Navigation.refresh();
  },

  openQcClearanceModal(orderId, targetQc) {
    const order = this._getOrderById(orderId);
    if (!order) return;
    const idAttr = this._escAttr(order.id);
    const qcAttr = this._escAttr(targetQc);
    this._openModalSized(
      `QC Corrective Action & Clearance — ${order.id}`,
      `
        <form id="qcClearanceForm" onsubmit="TestingResultsModule.submitQcClearance(event, '${idAttr}', '${qcAttr}')">
          <div class="lab-qc-banner" style="margin-bottom:12px;">
            <div>
              <strong>Clearing Failed QC:</strong> Documenting corrective action and repeat QC verification is mandatory before clearing <strong>${this._esc(order.id)}</strong> (${this._esc(order.testName)}).
            </div>
          </div>
          <div class="form-group">
            <label for="qcCorrectiveNoteInput">Mandatory Corrective Action &amp; Re-test Note <span style="color:#DC2626;">*</span></label>
            <textarea id="qcCorrectiveNoteInput" class="form-control" style="min-height:90px;" placeholder="e.g., Recalibrated channel, ran fresh Level 1 & 2 controls — within 2 SD." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal(); Navigation.refresh();">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('qcClearanceForm').requestSubmit()">
          <i data-lucide="shield-check"></i> Record Corrective Action &amp; Pass QC
        </button>
      `,
      ""
    );
  },

  submitQcClearance(e, orderId, targetQc) {
    e.preventDefault();
    const order = this._getOrderById(orderId);
    const user = this._getCurrentUser();
    if (!order || !this._isQcEditAuthorized(user)) return;
    const note = (document.getElementById("qcCorrectiveNoteInput")?.value || "").trim();
    if (!note) {
      App.showToast("Corrective Note Required", "Enter documented corrective action before clearing Failed QC.", "warning");
      return;
    }

    const prev = order.qcStatus || "QC Failed — Re-run Required";
    const ts = DataStore.nowTimeShort();
    order.qcStatus = targetQc;
    order.processingNotes = order.processingNotes
      ? `${order.processingNotes} | [${ts} QC Cleared by ${user.name}] ${note}`
      : `[${ts} QC Cleared by ${user.name}] ${note}`;
    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit(
      "Test Processing",
      "QC Corrective Action & Clearance",
      `${order.id} QC cleared "${prev}" → "${targetQc}" by ${user.name}. Corrective Note: ${note}`
    );
    App.closeModal();
    App.showToast("QC Cleared", `${order.id} Quality Control passed.`, "success");
    Navigation.refresh();
  },

  openNotesModal(orderId) {
    const order = this._getOrderById(orderId);
    if (!order) return;

    const bodyHtml = `
      <div class="form-group">
        <label>Order Context</label>
        <div style="padding:10px 12px; background:#F8F8F8; border:1px solid var(--border-color); border-radius:6px; font-size:12px;">
          <strong class="mono-code">${this._esc(order.id)}</strong> &bull; ${this._esc(order.patientName)} &bull; ${this._esc(order.testName)}
        </div>
      </div>
      <div class="form-group">
        <label for="procNotesInput">Analytical Processing &amp; Instrument Notes</label>
        <textarea id="procNotesInput" class="form-control" style="min-height:110px;"
                  placeholder="Enter analyzer run ID, dilution factor, hemolysis/icterus/lipemia index, or QC observations...">${this._esc(order.processingNotes || "")}</textarea>
        <div class="hint">Logged with staff attribution and timestamp in the immutable audit chain.</div>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.saveProcessingNotes('${this._escAttr(order.id)}')">
        <i data-lucide="save"></i> Save Processing Notes
      </button>
    `;
    this._openModalSized("Record Processing Notes", bodyHtml, footerHtml, "");
  },

  saveProcessingNotes(orderId) {
    const order = this._getOrderById(orderId);
    const input = document.getElementById("procNotesInput");
    if (!order || !input) return;

    order.processingNotes = input.value.trim();
    DataStore.save();
    DataStore.logAudit(
      "Test Processing",
      "Recorded Processing Notes",
      `Updated analytical processing notes for ${order.id}: "${order.processingNotes.slice(0, 140)}"`
    );
    App.closeModal();
    App.showToast("Processing Notes Saved", `Notes persisted for ${order.id}.`, "success");
    Navigation.refresh();
  },

  jumpToResultEntry(orderId) {
    this._selectedEntryOrderId = orderId;
    this._entryDraft = null;
    Navigation.navigateTo("testing-results", { tab: "entry", orderId });
  },

  // -------------------------------------------------------------------------
  // TAB 2: LAB-P1-008 RESULT ENTRY
  // -------------------------------------------------------------------------

  _buildEntryDraftForOrder(order) {
    const existing = this._getResultByOrderId(order.id);
    const patient = DataStore.getPatientById(order.patientId);
    const cat = this._getCatalogueItem(order.testId);

    if (existing) {
      return {
        orderId: order.id,
        resultId: existing.id,
        comments: existing.comments || "",
        attachments: JSON.parse(JSON.stringify(existing.attachments || [])),
        analytes: (existing.analytes || []).map(a => {
          const isNumericVal = a.value === "" || !Number.isNaN(parseFloat(a.value));
          const mode = a.mode || (String(a.flag || "").includes("Text") ? "qualitative" : (isNumericVal ? "numeric" : "qualitative"));
          return {
            name: a.name,
            value: a.value == null ? "" : String(a.value),
            unit: a.unit || "",
            refRange: a.refRange || "—",
            previous: a.previous || this._lookupPreviousAnalyteValue(patient, a.name, existing.id),
            flag: a.flag || (a.value ? this._evaluateValueWithMode(order.testId, a.name, a.value, mode).flag : "Pending"),
            mode
          };
        })
      };
    }

    const analytes = (cat && cat.analytes && cat.analytes.length > 0)
      ? cat.analytes.map(a => ({
          name: a.name,
          value: "",
          unit: a.unit || "",
          refRange: this._formatRefRange(a),
          previous: this._lookupPreviousAnalyteValue(patient, a.name),
          flag: "Pending",
          mode: "numeric"
        }))
      : [{
          name: order.testName,
          value: "",
          unit: "",
          refRange: "Qualitative",
          previous: "—",
          flag: "Pending",
          mode: "qualitative"
        }];

    return {
      orderId: order.id,
      resultId: null,
      comments: "",
      attachments: [],
      analytes
    };
  },

  _renderResultEntryTab(container) {
    const allOrders = DataStore.getOrders();
    const allResults = DataStore.getResults();
    const patients = DataStore.getPatients();

    // Eligible orders for result entry (Draft, In Progress, Completed, Received, Returned for Correction, plus Pending Verification for review/edits)
    const eligibleOrders = allOrders.filter(o => {
      const res = allResults.find(r => r.orderId === o.id);
      if (o.status === "Verified & Published" || o.status === "Rejected") return false;
      return ["Received", "In Progress", "Paused", "Completed", "Returned for Correction", "Pending Verification"].includes(o.status) ||
        (res && ["Draft", "Returned for Correction", "Pending Verification"].includes(res.status));
    });

    if (eligibleOrders.length === 0) {
      container.innerHTML = `
        <div class="portal-card">
          <div class="portal-card-body" style="text-align:center; padding:42px 24px;">
            <i data-lucide="file-edit" style="width:32px; height:32px; color:var(--text-muted); margin-bottom:10px;"></i>
            <h3 style="margin-bottom:6px;">No Active Orders Ready for Result Entry</h3>
            <p style="margin-bottom:14px;">All laboratory orders in <strong>${this._esc(DataStore.getActiveFacility())}</strong> are either finalized or still awaiting sample collection.</p>
            <button class="btn btn-primary" onclick="Navigation.navigateTo('testing-results', { tab: 'processing' })">Go to Test Processing</button>
          </div>
        </div>
      `;
      return;
    }

    const selectedOrder = this._selectedEntryOrderId ? eligibleOrders.find(o => o.id === this._selectedEntryOrderId) : null;
    const selectedPatient = selectedOrder
      ? DataStore.getPatientById(selectedOrder.patientId)
      : (this._selectedEntryPatientId ? patients.find(p => p.id === this._selectedEntryPatientId) : null);

    const stepNum = selectedOrder ? 3 : (selectedPatient ? 2 : 1);

    const stepBarHtml = "";

    // =========================================================================
    // STEP 1: SHOW PATIENT LIST FIRST (NEVER AUTO-OPEN A PATIENT FORM)
    // =========================================================================
    if (stepNum === 1) {
      const q = (this._entryPatientSearch || "").trim().toLowerCase();
      const priorityRank = { STAT: 0, Urgent: 1, Routine: 2 };

      const patientRows = patients
        .map(p => {
          const pOrders = eligibleOrders.filter(o => o.patientId === p.id);
          const topPriority = pOrders.length
            ? [...pOrders].sort((a, b) => (priorityRank[a.priority] ?? 3) - (priorityRank[b.priority] ?? 3))[0].priority
            : "Routine";
          return { patient: p, pOrders, topPriority };
        })
        .filter(item => item.pOrders.length > 0)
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
        .sort((a, b) => (priorityRank[a.topPriority] ?? 3) - (priorityRank[b.topPriority] ?? 3));

      container.innerHTML = `
        ${stepBarHtml}
        <div class="lab-filter-bar">
          <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:240px;">
            <i data-lucide="search" style="width:15px; height:15px; color:var(--text-muted);"></i>
            <input type="text" style="flex:1;" placeholder="Search patient by name, MRN, doctor, or test..." value="${this._escAttr(this._entryPatientSearch || "")}" oninput="TestingResultsModule.setEntryPatientSearch(this.value)">
          </div>
          <span class="secondary-info">Select a patient to view their tests ready for result entry.</span>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="users"></i>
              <span>Select Patient to Enter Results (${patientRows.length + (window.SharedLabFlow ? SharedLabFlow.getOrders().filter(so => so.orderStatus === "Processing" || so.orderStatus === "Result Entered").length : 0)})</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Patient &amp; MRN</th>
                    <th>Visit / Ward</th>
                    <th>Ordering Doctor</th>
                    <th>Tests Ready</th>
                    <th>Priority</th>
                    <th class="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${(() => {
                    const shEntry = window.SharedLabFlow
                      ? SharedLabFlow.getOrders().filter(so => (so.orderStatus === "Processing" || so.orderStatus === "Result Entered") && (!q || `${so.patientName} ${so.mrn} ${so.testName} ${so.orderedBy}`.toLowerCase().includes(q)))
                      : [];
                    const shRows = shEntry.map(so => `
                      <tr style="cursor:pointer;" onclick="OrdersSamplesModule.openOrderWorkspace('${this._escAttr(so.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${this._esc(so.patientName)}</div>
                          <div class="secondary-info mono-code">${this._esc(so.mrn)} &bull; ${this._esc(so.careSetting)}</div>
                        </td>
                        <td>${this._esc(so.wardOrClinic)}</td>
                        <td>${this._esc(so.orderedBy)}</td>
                        <td>
                          <div style="font-weight:600;">${this._esc(so.testName)}</div>
                          <div class="secondary-info mono-code">${this._esc(so.id)}</div>
                        </td>
                        <td>${this._renderPriorityBadge(so.priority)}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); OrdersSamplesModule.openOrderWorkspace('${this._escAttr(so.id)}')">
                            Enter Results &rarr;
                          </button>
                        </td>
                      </tr>
                    `).join("");
                    if (!patientRows.length && !shRows) {
                      return `<tr><td colspan="6" style="padding:28px; text-align:center; color:var(--text-muted);">No matching patients found.</td></tr>`;
                    }
                    return shRows + patientRows.map(({ patient: p, pOrders, topPriority }) => `
                      <tr style="cursor:pointer;" onclick="TestingResultsModule.selectEntryPatient('${this._escAttr(p.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${this._esc(p.name)}</div>
                          <div class="secondary-info mono-code">${this._esc(p.mrn)} &bull; ${p.age}y ${this._esc(p.gender)}</div>
                        </td>
                        <td>${this._esc(p.visitType)}</td>
                        <td>${this._esc(p.orderingDoctor)}</td>
                        <td>
                          <div style="font-weight:600;">${pOrders.length} Test${pOrders.length === 1 ? "" : "s"} Ready</div>
                          <div class="secondary-info">${this._esc(pOrders.slice(0, 2).map(o => o.testName).join(", "))}</div>
                        </td>
                        <td>${this._renderPriorityBadge(topPriority)}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); TestingResultsModule.selectEntryPatient('${this._escAttr(p.id)}')">
                            Enter Results &rarr;
                          </button>
                        </td>
                      </tr>
                    `).join("");
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // =========================================================================
    // STEP 2: SHOW REPORTS / TESTS FOR THE SELECTED PATIENT
    // =========================================================================
    if (stepNum === 2 && selectedPatient) {
      const pOrders = eligibleOrders.filter(o => o.patientId === selectedPatient.id);
      container.innerHTML = `
        ${stepBarHtml}
        <div class="portal-card" style="margin-bottom:16px;">
          <div class="portal-card-body" style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.resetEntryFlow()">
                <i data-lucide="arrow-left"></i> Back to Patient List
              </button>
              <div>
                <div style="font-size:15px; font-weight:700; color:#171717;">
                  ${this._esc(selectedPatient.name)} <span class="mono-code" style="font-size:12px; color:#666;">(${this._esc(selectedPatient.mrn)})</span>
                </div>
                <div class="secondary-info" style="margin-top:2px;">
                  ${selectedPatient.age}y ${this._esc(selectedPatient.gender)} &bull; ${this._esc(selectedPatient.visitType)} &bull; Doctor: <strong>${this._esc(selectedPatient.orderingDoctor)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-edit"></i>
              <span>Step 2: Select Report / Test to Enter Results for ${this._esc(selectedPatient.name)} (${pOrders.length})</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Test / Report Name</th>
                    <th>Specimen</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th class="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${pOrders.map(o => {
                    const r = allResults.find(x => x.orderId === o.id);
                    const smp = this._getSampleByOrderId(o.id);
                    const st = r ? r.status : o.status;
                    return `
                      <tr>
                        <td class="mono-code" style="font-weight:600;">${this._esc(o.id)}</td>
                        <td>
                          <div style="font-weight:600;">${this._esc(o.testName)}</div>
                          <div class="secondary-info">${this._esc(o.category)}</div>
                        </td>
                        <td class="mono-code">${this._esc(smp ? smp.barcode : "—")}</td>
                        <td>${this._renderPriorityBadge(o.priority)}</td>
                        <td>${this._renderStatusBadge(st)}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="TestingResultsModule.selectEntryOrder('${this._escAttr(o.id)}')">
                            Enter Results &rarr;
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // =========================================================================
    // STEP 3: FULL RESULT ENTRY WORKSPACE FOR THE SELECTED ORDER
    // =========================================================================
    if (!this._entryDraft || this._entryDraft.orderId !== selectedOrder.id) {
      this._entryDraft = this._buildEntryDraftForOrder(selectedOrder);
    }

    const draft = this._entryDraft;
    const existingRes = this._getResultByOrderId(selectedOrder.id);
    const patient = DataStore.getPatientById(selectedOrder.patientId);
    const sample = this._getSampleByOrderId(selectedOrder.id);
    const cat = this._getCatalogueItem(selectedOrder.testId);
    const patientEligibleOrders = eligibleOrders.filter(o => o.patientId === selectedOrder.patientId);

    const hasCritical = draft.analytes.some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));
    const hasAbnormal = draft.analytes.some(a => {
      const u = String(a.flag || "").toUpperCase();
      return u.includes("ABNORMAL") || u.includes("CRITICAL");
    });

    container.innerHTML = `
      ${stepBarHtml}
      <div class="lab-filter-bar" style="justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex:1;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.selectEntryPatient('${this._escAttr(selectedOrder.patientId)}')">
            <i data-lucide="arrow-left"></i> ${this._esc(selectedOrder.patientName)}'s Tests
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.resetEntryFlow()">All Patients</button>
          <select id="entryOrderSelect" style="min-width:280px; flex:1; max-width:460px;" onchange="TestingResultsModule.selectEntryOrder(this.value)">
            ${patientEligibleOrders.map(o => {
              const r = allResults.find(x => x.orderId === o.id);
              const tag = r ? r.status : o.status;
              return `<option value="${this._escAttr(o.id)}" ${o.id === selectedOrder.id ? "selected" : ""}>
                ${this._esc(o.id)} — ${this._esc(o.testName)} [${this._esc(tag)}]
              </option>`;
            }).join("")}
          </select>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          ${this._renderPriorityBadge(selectedOrder.priority)}
          ${this._renderStatusBadge(existingRes ? existingRes.status : selectedOrder.status)}
        </div>
      </div>

      ${(selectedOrder.status === "Returned for Correction" || (existingRes && existingRes.status === "Returned for Correction")) ? `
        <div style="background:var(--lab-warning-bg); border:1px solid var(--lab-warning-border); border-left:4px solid var(--lab-warning-border); border-radius:6px; padding:12px 16px; margin-bottom:16px; display:flex; align-items:flex-start; gap:10px;">
          <i data-lucide="rotate-ccw" style="width:18px; height:18px; color:var(--lab-warning-text); flex-shrink:0; margin-top:2px;"></i>
          <div>
            <div style="font-size:12.5px; font-weight:700; color:var(--lab-warning-text);">Returned for Correction by Pathologist</div>
            <div style="font-size:12px; color:#78350F; margin-top:2px;">
              Reason: ${this._esc((existingRes && existingRes.returnReason) || selectedOrder.rejectionReason || "Please review values and resubmit for verification.")}
            </div>
          </div>
        </div>
      ` : ""}

      <div id="entryCriticalLiveBanner" class="${hasCritical ? "" : "hidden"}">
        <div class="lab-critical-banner">
          <div class="lab-critical-banner-left">
            <div class="lab-critical-icon-wrap"><i data-lucide="siren"></i></div>
            <div>
              <div class="lab-critical-title">CRITICAL VALUE AUTO-FLAGGED — IMMEDIATE SAFETY ESCALATION ARMED</div>
              <div class="lab-critical-sub">Submitting these results will automatically create a Critical Result escalation and trigger Clinical Alerts.</div>
            </div>
          </div>
          <span class="badge-critical-high">PANIC THRESHOLD EXCEEDED</span>
        </div>
      </div>

      <!-- Patient & Specimen Clinical Context Strip -->
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-body" style="padding:14px 18px;">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:16px; align-items:start; font-size:12.5px;">
            <div style="min-width:0;">
              <div class="secondary-info">Patient</div>
              <div class="font-semibold">${this._esc(selectedOrder.patientName)} <span class="mono-code text-muted">(${patient ? this._esc(patient.mrn) : this._esc(selectedOrder.patientId)})</span></div>
              <div class="secondary-info">${patient ? `${this._esc(patient.age)}y ${this._esc(patient.gender)} · ${this._esc(patient.visitType)}` : ""}</div>
            </div>
            <div style="min-width:0;">
              <div class="secondary-info">Order &amp; Specimen</div>
              <div class="font-semibold mono-code">${this._esc(selectedOrder.id)} &bull; ${sample ? this._esc(sample.barcode) : "Pending Barcode"}</div>
              <div class="secondary-info">QC: ${this._esc(selectedOrder.qcStatus || "Not Started")} &bull; Doctor: ${this._esc(selectedOrder.doctorName)}</div>
            </div>
            <div style="min-width:0;">
              <div class="secondary-info">Clinical Diagnosis (Consent-Aware)</div>
              <div style="margin-top:4px;">
                ${patient
                  ? DataStore.renderConsentField(patient, "diagnosis", `<span>${this._esc(patient.diagnosis)}</span>`, "Diagnosis")
                  : `<span class="text-muted">Unavailable</span>`}
              </div>
            </div>
            <div style="min-width:0;">
              <div class="secondary-info">Allergies (Consent-Aware)</div>
              <div style="margin-top:4px;">
                ${patient
                  ? DataStore.renderConsentField(patient, "allergies", `<span>${this._esc((patient.allergies || []).join(", ") || "None Known")}</span>`, "Allergies")
                  : `<span class="text-muted">Unavailable</span>`}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Analyte Result Entry Table -->
      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="test-tubes"></i>
            <span>${this._esc(selectedOrder.testName)}</span>
            ${cat ? `<span class="mono-code" style="font-size:11px; color:var(--text-muted); font-weight:500;">${this._esc(cat.code)}</span>` : ""}
          </div>
          <div class="portal-card-actions">
            <span id="entrySummaryFlagPill" style="margin-right:6px;">
              ${hasCritical ? `<span class="badge-critical-high">CRITICAL PRESENT</span>` : hasAbnormal ? `<span class="badge-abnormal">ABNORMAL PRESENT</span>` : `<span class="badge-routine">LIVE AUTO-FLAGGING ON</span>`}
            </span>
            <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.addCustomAnalyteRow()">
              <i data-lucide="plus"></i> Add Qualitative / Custom Analyte
            </button>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th style="min-width:190px;">Test / Analyte</th>
                  <th style="width:125px;">Input Type</th>
                  <th style="min-width:185px;">Test Result</th>
                  <th style="width:95px;">Unit</th>
                  <th style="min-width:135px;">Reference Range</th>
                  <th style="min-width:145px;">Compare Previous Results</th>
                  <th style="min-width:160px;">Result Status</th>
                </tr>
              </thead>
              <tbody id="entryAnalytesTbody">
                ${draft.analytes.map((a, idx) => this._renderEntryAnalyteRow(a, idx, cat)).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Laboratory Comments & Supporting Attachments -->
      <div class="lab-split-2" style="margin-bottom:18px;">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="message-square-text"></i>
              <span>Laboratory Comments &amp; Analytical Interpretation</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="form-group" style="margin-bottom:0;">
              <label for="entryLabComments">Technician / Bench Comments</label>
              <textarea id="entryLabComments" class="form-control" style="min-height:118px;"
                        placeholder="Record repeat verification details, hemolysis/lipemia indices, morphology observations, or correlation notes..."
                        oninput="TestingResultsModule.onEntryCommentsChange(this.value)">${this._esc(draft.comments)}</textarea>
              <div class="hint">Visible to Pathologist during verification and included on finalized clinical reports.</div>
            </div>
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="paperclip"></i>
              <span>Supporting Images / Documents (${draft.attachments.length})</span>
            </div>
          </div>
          <div class="portal-card-body">
            <div class="form-group">
              <label for="entryAttachmentInput">Attach Analyzer Traces, Smear Microscopy Images, or PDFs</label>
              <input id="entryAttachmentInput" type="file" class="form-control" style="padding-top:7px;"
                     multiple accept="image/*,.pdf,.csv,.txt"
                     onchange="TestingResultsModule.handleAttachmentUpload(this)">
              <div class="hint">Images display live previews; files are linked to the laboratory result for verification.</div>
            </div>
            <div id="entryAttachmentsList" style="display:flex; flex-direction:column; gap:8px;">
              ${this._renderEntryAttachmentsList(draft.attachments)}
            </div>
          </div>
        </div>
      </div>

      <!-- Inline Validation / QC Guard Container -->
      <div id="entryInlineError" class="lab-inline-error hidden"></div>
      ${!this.assertQcAllows(selectedOrder, "submit").allowed ? `
        <div class="lab-qc-banner ${String(selectedOrder.qcStatus || "").includes("Failed") ? "" : "warning"}">
          <div>
            <strong>${this._esc(this.assertQcAllows(selectedOrder, "submit").title)}:</strong>
            ${this._esc(this.assertQcAllows(selectedOrder, "submit").message)}
          </div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('testing-results', { tab: 'processing', orderId: '${this._escAttr(selectedOrder.id)}' })">Go to QC</button>
        </div>
      ` : ""}

      <!-- Entry Footer Actions -->
      <div class="portal-card">
        <div class="portal-card-footer" style="background:#FFFFFF;">
          <div style="font-size:12px; color:var(--text-secondary);">
            <i data-lucide="shield-check" style="width:14px; height:14px; vertical-align:-2px; margin-right:4px;"></i>
            Entered By: <strong>${this._esc(this._getCurrentUser().name)}</strong> &bull; Submitting sends this result for Pathologist review.
          </div>
          <div style="display:flex; gap:10px;">
            <button class="btn btn-secondary" onclick="TestingResultsModule.saveResultDraft()">
              <i data-lucide="save"></i> Save Draft
            </button>
            <button class="btn ${hasCritical ? "btn-critical" : "btn-primary"}" id="entrySubmitBtn" onclick="TestingResultsModule.submitResultsForVerification()">
              <i data-lucide="send"></i> Submit for Review
            </button>
          </div>
        </div>
      </div>
    `;
  },

  _renderEntryAnalyteRow(a, idx, cat) {
    const def = cat && (cat.analytes || []).find(x => x.name === a.name);
    const critHint = def
      ? `Crit: ${def.critLow >= 0 ? "<" + def.critLow + " / " : ""}>${def.critHigh}`
      : "";
    const isCrit = String(a.flag || "").toUpperCase().includes("CRITICAL");

    return `
      <tr id="entryAnalyteRow_${idx}" class="${isCrit ? "critical-row-highlight" : ""}">
        <td>
          ${a.isCustom ? `
            <div style="display:flex; align-items:center; gap:6px;">
              <input type="text" class="form-control" style="height:32px; font-size:12px;"
                     value="${this._esc(a.name)}" placeholder="Analyte name"
                     oninput="TestingResultsModule.onCustomAnalyteMetaChange(${idx}, 'name', this.value)">
              <button class="btn btn-secondary btn-sm" title="Remove row" onclick="TestingResultsModule.removeCustomAnalyteRow(${idx})">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          ` : `
            <div class="font-semibold">${this._esc(a.name)}</div>
            ${critHint ? `<div class="secondary-info mono-code">${this._esc(critHint)}</div>` : ""}
          `}
        </td>
        <td>
          <select class="form-select" style="height:32px; line-height:30px; font-size:11.5px; padding:0 8px;"
                  onchange="TestingResultsModule.onAnalyteModeChange(${idx}, this.value)">
            <option value="numeric" ${a.mode !== "qualitative" ? "selected" : ""}>Numeric</option>
            <option value="qualitative" ${a.mode === "qualitative" ? "selected" : ""}>Text / Qual</option>
          </select>
        </td>
        <td>
          <input type="text" id="entryAnalyteVal_${idx}" class="form-control mono-code"
                 style="height:34px; font-weight:600; ${isCrit ? "border-color:#DC2626; background:#FFF5F5;" : ""}"
                 value="${this._esc(a.value)}"
                 placeholder="${a.mode === "qualitative" ? "e.g., Negative / Positive / Reactive" : "Enter numeric value..."}"
                 oninput="TestingResultsModule.onAnalyteInputChange(${idx}, this.value)">
        </td>
        <td>
          ${a.isCustom ? `
            <input type="text" class="form-control" style="height:32px; font-size:12px;"
                   value="${this._esc(a.unit)}" placeholder="Unit"
                   oninput="TestingResultsModule.onCustomAnalyteMetaChange(${idx}, 'unit', this.value)">
          ` : `<span class="mono-code">${this._esc(a.unit || "—")}</span>`}
        </td>
        <td>
          ${a.isCustom ? `
            <input type="text" class="form-control" style="height:32px; font-size:12px;"
                   value="${this._esc(a.refRange)}" placeholder="Ref range"
                   oninput="TestingResultsModule.onCustomAnalyteMetaChange(${idx}, 'refRange', this.value)">
          ` : `<span class="mono-code">${this._esc(a.refRange || "—")}</span>`}
        </td>
        <td id="entryAnalyteDelta_${idx}">
          ${this._renderDeltaChip(a.value, a.previous)}
        </td>
        <td id="entryAnalyteFlag_${idx}">
          ${this._renderFlagBadge(a.flag)}
        </td>
      </tr>
    `;
  },

  _renderEntryAttachmentsList(attachments) {
    if (!attachments || attachments.length === 0) {
      return `<div class="secondary-info" style="padding:10px; border:1px dashed var(--border-color); border-radius:6px; text-align:center;">No supporting files attached yet.</div>`;
    }
    return attachments.map((att, i) => `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 10px; border:1px solid var(--border-color); border-radius:6px; background:#FAFAFA;">
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          ${att.dataUrl && String(att.type || "").startsWith("image/") ? `
            <img src="${att.dataUrl}" alt="${this._esc(att.name)}" style="width:36px; height:36px; border-radius:4px; object-fit:cover; border:1px solid var(--border-color); flex-shrink:0;">
          ` : `
            <div class="kpi-icon-wrap" style="width:32px; height:32px; flex-shrink:0;"><i data-lucide="file-text"></i></div>
          `}
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this._esc(att.name)}</div>
            <div class="secondary-info">${this._esc(att.size || "Attached")} &bull; ${this._esc(att.type || "Document")}</div>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          ${att.dataUrl ? `
            <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.previewAttachment(${i})" title="Preview">
              <i data-lucide="eye"></i>
            </button>
          ` : ""}
          <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.removeEntryAttachment(${i})" title="Remove">
            <i data-lucide="x"></i>
          </button>
        </div>
      </div>
    `).join("");
  },

  resetEntryFlow() {
    this._selectedEntryPatientId = null;
    this._selectedEntryOrderId = null;
    this._entryDraft = null;
    Navigation.navigateTo("testing-results", { tab: "entry", step: "list" });
  },

  selectEntryPatient(patientId) {
    this._selectedEntryPatientId = patientId;
    this._selectedEntryOrderId = null;
    this._entryDraft = null;
    Navigation.navigateTo("testing-results", { tab: "entry", patientId });
  },

  setEntryPatientSearch(val) {
    this._entryPatientSearch = val;
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderResultEntryTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  selectEntryOrder(orderId) {
    this._selectedEntryOrderId = orderId;
    const ord = this._getOrderById(orderId);
    if (ord) this._selectedEntryPatientId = ord.patientId;
    this._entryDraft = null;
    Navigation.navigateTo("testing-results", { tab: "entry", orderId });
  },

  onAnalyteInputChange(idx, val) {
    if (!this._entryDraft || !this._entryDraft.analytes[idx]) return;
    const order = this._getOrderById(this._entryDraft.orderId);
    const a = this._entryDraft.analytes[idx];
    a.value = val;

    const evalRes = this._evaluateValueWithMode(order ? order.testId : "", a.name, val, a.mode);
    a.flag = evalRes.flag;

    // Targeted DOM update so focus & cursor position are never disturbed
    const flagCell = document.getElementById(`entryAnalyteFlag_${idx}`);
    if (flagCell) flagCell.innerHTML = this._renderFlagBadge(a.flag);

    const deltaCell = document.getElementById(`entryAnalyteDelta_${idx}`);
    if (deltaCell) deltaCell.innerHTML = this._renderDeltaChip(a.value, a.previous);

    const row = document.getElementById(`entryAnalyteRow_${idx}`);
    const inputEl = document.getElementById(`entryAnalyteVal_${idx}`);
    if (row) row.classList.toggle("critical-row-highlight", evalRes.isCritical);
    if (inputEl) {
      inputEl.style.borderColor = evalRes.isCritical ? "#DC2626" : "";
      inputEl.style.background = evalRes.isCritical ? "#FFF5F5" : "";
    }

    // Update live critical banner & submit button appearance
    const hasCritical = this._entryDraft.analytes.some(x => String(x.flag || "").toUpperCase().includes("CRITICAL"));
    const hasAbnormal = this._entryDraft.analytes.some(x => {
      const u = String(x.flag || "").toUpperCase();
      return u.includes("ABNORMAL") || u.includes("CRITICAL");
    });

    const banner = document.getElementById("entryCriticalLiveBanner");
    if (banner) banner.classList.toggle("hidden", !hasCritical);

    const pill = document.getElementById("entrySummaryFlagPill");
    if (pill) {
      pill.innerHTML = hasCritical
        ? `<span class="badge-critical-high">CRITICAL PRESENT</span>`
        : hasAbnormal
          ? `<span class="badge-abnormal">ABNORMAL PRESENT</span>`
          : `<span class="badge-routine">LIVE AUTO-FLAGGING ON</span>`;
    }

    const submitBtn = document.getElementById("entrySubmitBtn");
    if (submitBtn) {
      submitBtn.classList.toggle("btn-critical", hasCritical);
      submitBtn.classList.toggle("btn-primary", !hasCritical);
    }

    if (window.lucide) lucide.createIcons();
  },

  onAnalyteModeChange(idx, mode) {
    if (!this._entryDraft || !this._entryDraft.analytes[idx]) return;
    this._entryDraft.analytes[idx].mode = mode;
    this.onAnalyteInputChange(idx, this._entryDraft.analytes[idx].value);
    const inputEl = document.getElementById(`entryAnalyteVal_${idx}`);
    if (inputEl) {
      inputEl.placeholder = mode === "qualitative"
        ? "e.g., Negative / Positive / Reactive"
        : "Enter numeric value...";
    }
  },

  onCustomAnalyteMetaChange(idx, field, val) {
    if (!this._entryDraft || !this._entryDraft.analytes[idx]) return;
    this._entryDraft.analytes[idx][field] = val;
  },

  addCustomAnalyteRow() {
    if (!this._entryDraft) return;
    this._entryDraft.analytes.push({
      name: "",
      value: "",
      unit: "",
      refRange: "Qualitative / Negative",
      previous: "—",
      flag: "Pending",
      mode: "qualitative",
      isCustom: true
    });
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderResultEntryTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  removeCustomAnalyteRow(idx) {
    if (!this._entryDraft) return;
    this._entryDraft.analytes.splice(idx, 1);
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderResultEntryTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  onEntryCommentsChange(val) {
    if (this._entryDraft) this._entryDraft.comments = val;
  },

  handleAttachmentUpload(inputEl) {
    if (!this._entryDraft || !inputEl || !inputEl.files || inputEl.files.length === 0) return;
    const files = Array.from(inputEl.files);
    const formatSize = (bytes) => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;

    let pending = files.length;
    const doneOne = () => {
      pending--;
      if (pending <= 0) {
        const listEl = document.getElementById("entryAttachmentsList");
        if (listEl) {
          listEl.innerHTML = this._renderEntryAttachmentsList(this._entryDraft.attachments);
          if (window.lucide) lucide.createIcons();
        }
        inputEl.value = "";
      }
    };

    files.forEach(file => {
      const sizeStr = formatSize(file.size);
      if (file.type.startsWith("image/") && file.size <= 1500000) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          this._entryDraft.attachments.push({
            name: file.name,
            type: file.type,
            size: sizeStr,
            dataUrl: ev.target.result
          });
          doneOne();
        };
        reader.onerror = () => {
          this._entryDraft.attachments.push({ name: file.name, type: file.type || "image", size: sizeStr });
          doneOne();
        };
        reader.readAsDataURL(file);
      } else {
        if (file.size > 1500000 && file.type.startsWith("image/")) {
          App.showToast("Large Image Metadata Stored", `${file.name} exceeds 1.5 MB preview cache limit; file reference attached.`, "info");
        }
        this._entryDraft.attachments.push({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: sizeStr
        });
        doneOne();
      }
    });
  },

  previewAttachment(idx) {
    if (!this._entryDraft || !this._entryDraft.attachments[idx]) return;
    const att = this._entryDraft.attachments[idx];
    if (!att.dataUrl) return;
    this._openModalSized(
      `Attachment Preview — ${att.name}`,
      `<div style="text-align:center;"><img src="${att.dataUrl}" alt="${this._esc(att.name)}" style="max-width:100%; max-height:60vh; border-radius:6px; border:1px solid var(--border-color);"></div>`,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`,
      "680px"
    );
  },

  removeEntryAttachment(idx) {
    if (!this._entryDraft) return;
    this._entryDraft.attachments.splice(idx, 1);
    const listEl = document.getElementById("entryAttachmentsList");
    if (listEl) {
      listEl.innerHTML = this._renderEntryAttachmentsList(this._entryDraft.attachments);
      if (window.lucide) lucide.createIcons();
    }
  },

  _persistDraftToDataStore(targetStatus) {
    if (!this._entryDraft) return null;
    const order = this._getOrderById(this._entryDraft.orderId);
    if (!order) return null;

    const data = DataStore.get();
    const user = this._getCurrentUser();
    const cleanAnalytes = this._entryDraft.analytes
      .filter(a => (a.name || "").trim() !== "")
      .map(a => {
        const evalRes = this._evaluateValueWithMode(order.testId, a.name, a.value, a.mode);
        return {
          name: a.name.trim(),
          value: String(a.value == null ? "" : a.value).trim(),
          unit: a.unit || "",
          refRange: a.refRange || "—",
          previous: a.previous || "—",
          flag: a.value !== "" ? evalRes.flag : "Pending",
          mode: a.mode || "numeric"
        };
      });

    let res = this._getResultByOrderId(order.id);
    const enteredBy = `${user.name}${user.credentials ? ", " + user.credentials : ""}`;
    const enteredAt = DataStore.nowTimestamp().slice(0, 16);

    if (!res) {
      const newId = `RES-${9010 + (data.results || []).length}`;
      res = {
        id: newId,
        orderId: order.id,
        facility: order.facility || DataStore.getActiveFacility(),
        patientId: order.patientId,
        patientName: order.patientName,
        doctorName: order.doctorName,
        testName: order.testName,
        enteredBy,
        enteredAt,
        status: targetStatus,
        comments: this._entryDraft.comments || "",
        attachments: JSON.parse(JSON.stringify(this._entryDraft.attachments || [])),
        analytes: cleanAnalytes,
        digitalSignature: null,
        sharedToPatientRecord: false
      };
      data.results.unshift(res);
      order.resultId = newId;
      this._entryDraft.resultId = newId;
    } else {
      res.enteredBy = enteredBy;
      res.enteredAt = enteredAt;
      res.status = targetStatus;
      res.comments = this._entryDraft.comments || "";
      res.attachments = JSON.parse(JSON.stringify(this._entryDraft.attachments || []));
      res.analytes = cleanAnalytes;
    }

    if (targetStatus === "Pending Verification") {
      order.status = "Pending Verification";
      order.rejectionReason = "";
      res.returnReason = "";
    }

    DataStore.save();
    return { order, res };
  },

  saveResultDraft() {
    const saved = this._persistDraftToDataStore("Draft");
    if (!saved) return;
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit(
      "Result Entry",
      "Saved Draft Results",
      `Saved draft result ${saved.res.id} for ${saved.order.id} (${saved.order.testName})`
    );
    Navigation.updateSidebarBadges();
    App.showToast("Draft Saved", `Result draft for ${saved.order.id} saved.`, "success");
    const inWorkspace = window.Navigation && Navigation.currentPage === "orders-queue" && Navigation.currentParams && Navigation.currentParams.workspaceOrderId === saved.order.id;
    if (inWorkspace) {
      Navigation.refresh();
      return;
    }
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderResultEntryTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  _showEntryInlineError(msg) {
    const el = document.getElementById("entryInlineError");
    if (el) {
      el.textContent = msg;
      el.classList.remove("hidden");
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  },

  submitResultsForVerification() {
    if (!this._entryDraft) return;
    const order = this._getOrderById(this._entryDraft.orderId);
    const qcCheck = this.assertQcAllows(order, "submit");
    if (!qcCheck.allowed) {
      this._showEntryInlineError(`${qcCheck.title}: ${qcCheck.message}`);
      DataStore.logAudit("Result Entry", "Result Submission Blocked by QC", `${order ? order.id : ""} submission blocked (${qcCheck.code})`);
      App.showToast(qcCheck.title, qcCheck.message, qcCheck.code === "QC_FAILED" ? "danger" : "warning", 5000);
      return;
    }

    const activeAnalytes = this._entryDraft.analytes.filter(a => (a.name || "").trim() !== "");
    const missingRequired = activeAnalytes.filter(a => String(a.value || "").trim() === "");
    if (activeAnalytes.length === 0 || missingRequired.length > 0) {
      const names = missingRequired.map(a => a.name).join(", ");
      const msg = missingRequired.length > 0
        ? `Required analyte value(s) missing: ${names}. Complete all parameters or click Save Draft.`
        : "Enter at least one analyte value before submitting for verification.";
      this._showEntryInlineError(msg);
      App.showToast("Validation Required", msg, "warning");
      return;
    }

    const invalidNumeric = activeAnalytes.filter(a => a.mode !== "qualitative" && Number.isNaN(Number(String(a.value).trim())));
    if (invalidNumeric.length > 0) {
      const names = invalidNumeric.map(a => `${a.name} ("${a.value}")`).join(", ");
      const msg = `Numeric entry expected for: ${names}. Switch Entry Type to Text / Qual or enter a valid number.`;
      this._showEntryInlineError(msg);
      App.showToast("Invalid Numeric Value", msg, "warning");
      return;
    }

    const errEl = document.getElementById("entryInlineError");
    if (errEl) errEl.classList.add("hidden");

    const saved = this._persistDraftToDataStore("Pending Verification");
    if (!saved) return;
    const { res } = saved;
    const data = DataStore.get();
    const patient = DataStore.getPatientById(order.patientId);
    const cat = this._getCatalogueItem(order.testId);

    const criticalAnalytes = res.analytes.filter(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));
    const nowShort = DataStore.nowTimestamp().slice(0, 16);
    const nowTime = DataStore.nowTimeShort();

    if (criticalAnalytes.length > 0) {
      criticalAnalytes.forEach(ca => {
        const def = cat && (cat.analytes || []).find(x => x.name === ca.name);
        const thresholdText = def
          ? (String(ca.flag).includes("LOW") ? `< ${def.critLow} ${ca.unit} (Panic Low)` : `> ${def.critHigh} ${ca.unit} (Panic High)`)
          : "Critical Threshold Exceeded";

        const valStr = `${ca.value}${ca.unit ? " " + ca.unit : ""}`;
        const alreadyExists = (data.criticalResults || []).some(c =>
          c.resultId === res.id && c.analyte === ca.name && (c.status !== "Acknowledged" || c.value === valStr)
        );
        if (!alreadyExists) {
          const critId = `CRIT-${510 + (data.criticalResults || []).length}`;
          data.criticalResults.unshift({
            id: critId,
            facility: order.facility,
            orderId: order.id,
            resultId: res.id,
            patientId: order.patientId,
            patientName: order.patientName,
            analyte: ca.name,
            value: `${ca.value}${ca.unit ? " " + ca.unit : ""}`,
            threshold: thresholdText,
            orderingDoctor: order.doctorName,
            assignedDepartment: (patient && patient.visitType) || order.category,
            flaggedAt: nowShort,
            status: "Pending Notification",
            notifiedAt: "",
            notifiedVia: "",
            acknowledgedBy: "",
            acknowledgedAt: "",
            readBackNotes: "",
            history: [
              { time: nowShort, note: `Auto-flagged ${ca.flag} during Result Entry by ${this._getCurrentUser().name}` }
            ]
          });
        }

        const alertId = `ALT-${910 + (data.clinicalAlerts || []).length}`;
        data.clinicalAlerts.unshift({
          id: alertId,
          facility: order.facility,
          severity: "CRITICAL",
          title: `CRITICAL ${ca.name} (${ca.value} ${ca.unit}) — ${order.patientName}`,
          patientId: order.patientId,
          patientName: order.patientName,
          orderId: order.id,
          custodian: (patient && patient.carePlanCustodian) || order.doctorName,
          custodianNotified: false,
          createdAt: nowShort,
          acknowledged: false,
          acknowledgedBy: "",
          acknowledgedAt: "",
          actionTaken: ""
        });

        data.notifications.unshift({
          id: `NTF-${100 + (data.notifications || []).length}`,
          facility: order.facility,
          category: "Critical Result",
          priority: "Critical",
          patientId: order.patientId,
          title: `CRITICAL ${ca.name} ${ca.value} ${ca.unit} — ${order.patientName}`,
          desc: `Auto-flagged on ${order.id}. Immediate clinician read-back & pathologist verification required.`,
          time: nowTime,
          unread: true,
          consentCategory: null,
          route: "critical-alerts/critical"
        });
      });

      if (window.App && typeof App.playCriticalAlarm === "function") {
        App.playCriticalAlarm();
      }
    }

    // Queue verification request notification
    data.notifications.unshift({
      id: `NTF-${100 + (data.notifications || []).length}`,
      facility: order.facility,
      category: "Result Verification Request",
      priority: criticalAnalytes.length > 0 ? "Critical" : "High",
      patientId: order.patientId,
      title: `Verification Queued — ${order.id} (${order.patientName})`,
      desc: `${order.testName} submitted by ${this._getCurrentUser().name} for Pathologist digital sign-off.`,
      time: nowTime,
      unread: true,
      consentCategory: null,
      route: "testing-results/verification"
    });

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();

    const summaryStr = res.analytes.map(a => `${a.name}=${a.value}${a.unit ? " " + a.unit : ""} (${a.flag})`).join("; ");
    DataStore.logAudit(
      "Result Entry",
      criticalAnalytes.length > 0 ? "Submitted Critical Result" : "Submitted Results for Review",
      `${res.id} (${order.id}) for ${order.patientName}: ${summaryStr}`
    );

    this._selectedVerifyResultId = res.id;
    this._entryDraft = null;
    Navigation.updateSidebarBadges();

    const inWorkspace = window.Navigation && Navigation.currentPage === "orders-queue" && Navigation.currentParams && Navigation.currentParams.workspaceOrderId === order.id;

    if (criticalAnalytes.length > 0) {
      const firstCrit = (data.criticalResults || []).find(c => c.resultId === res.id);
      App.showToast(
        "CRITICAL RESULT FLAGGED",
        `${res.id} submitted with ${criticalAnalytes.length} critical value(s). Notify doctor immediately.`,
        "danger",
        6000
      );
      if (inWorkspace) {
        Navigation.refresh();
      } else {
        Navigation.navigateTo("testing-results", { tab: "verification", resultId: res.id });
      }
      if (firstCrit && window.SafetyClinicalModule && typeof SafetyClinicalModule.openNotifyDoctorModal === "function") {
        setTimeout(() => {
          this._openModalSized(
            "Critical Result — Notify Ordering Doctor",
            `
              <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:8px; padding:12px 14px; color:#991B1B; font-size:13px;">
                <strong>${this._esc(order.patientName)}</strong> (${this._esc(order.id)}) has ${criticalAnalytes.length} critical value(s):
                <div style="margin-top:6px; font-weight:700;">${criticalAnalytes.map(ca => `${this._esc(ca.name)}: ${this._esc(ca.value)} ${this._esc(ca.unit || "")} (${this._esc(ca.flag)})`).join("<br>")}</div>
              </div>
              <p style="margin-top:10px; font-size:12.5px; color:#4B5563;">Call <strong>${this._esc(order.doctorName)}</strong> and log read-back confirmation immediately.</p>
            `,
            `
              <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Continue</button>
              <button type="button" class="btn btn-critical" onclick="App.closeModal(); SafetyClinicalModule.openNotifyDoctorModal('${this._escAttr(firstCrit.id)}')">
                <i data-lucide="phone-call"></i> Notify Doctor &amp; Log Read-Back
              </button>
            `,
            ""
          );
        }, 120);
      }
      return;
    } else {
      App.showToast("Submitted for Review", `${order.id} is now waiting for Pathologist review.`, "success");
    }

    if (inWorkspace) {
      Navigation.refresh();
    } else {
      Navigation.navigateTo("testing-results", { tab: "verification", resultId: res.id });
    }
  },

  // -------------------------------------------------------------------------
  // TAB 3: LAB-P1-009 RESULT VERIFICATION (CRITICAL — PATHOLOGIST SIGN-OFF)
  // -------------------------------------------------------------------------

  _renderVerificationTab(container) {
    const user = this._getCurrentUser();
    const canVerify = !!user.canVerifyResults;
    const allResults = DataStore.getResults();
    const patients = DataStore.getPatients();

    const pendingList = allResults.filter(r => r.status === "Pending Verification");
    const historyList = allResults.filter(r => ["Verified & Published", "Returned for Correction", "Rejected"].includes(r.status));
    const displayQueue = this._verifyShowHistory ? [...pendingList, ...historyList] : pendingList;

    const pendingCriticals = pendingList.filter(r =>
      (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"))
    );

    const selectedFromId = this._selectedVerifyResultId ? allResults.find(r => r.id === this._selectedVerifyResultId) : null;
    const activePatientId = selectedFromId ? selectedFromId.patientId : this._selectedVerifyPatientId;

    // STEP 1: SHOW PATIENT LIST FIRST (NEVER AUTO-OPEN A PATIENT'S VERIFICATION DETAILS)
    if (!activePatientId) {
      const q = (this._verifyPatientSearch || "").trim().toLowerCase();
      const patientRows = patients
        .map(p => {
          const pResults = displayQueue.filter(r => r.patientId === p.id);
          const pPending = pendingList.filter(r => r.patientId === p.id);
          const hasCrit = pResults.some(r => (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL")));
          return { patient: p, pResults, pPending, hasCrit };
        })
        .filter(item => item.pResults.length > 0)
        .filter(item => {
          if (!q) return true;
          const p = item.patient;
          return (
            p.name.toLowerCase().includes(q) ||
            p.mrn.toLowerCase().includes(q) ||
            p.id.toLowerCase().includes(q) ||
            item.pResults.some(r => r.testName.toLowerCase().includes(q) || r.orderId.toLowerCase().includes(q))
          );
        })
        .sort((a, b) => Number(b.hasCrit) - Number(a.hasCrit));

      container.innerHTML = `
        ${!canVerify ? `
          <div style="background:#FFFBEB; border:1.5px solid #D97706; border-left:5px solid #D97706; border-radius:8px; padding:13px 16px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:12px;">
              <div class="kpi-icon-wrap" style="background:#FEF3C7; color:#92400E; flex-shrink:0;"><i data-lucide="lock"></i></div>
              <div>
                <div style="font-size:13px; font-weight:700; color:#92400E;">Read-Only Verification Review — Pathologist Sign-Off Required</div>
                <div style="font-size:12px; color:#78350F;">
                  Signed in as <strong>${this._esc(user.name)} (${this._esc(user.role)})</strong>. Only a verified <strong>Pathologist</strong> may execute digital sign-off.
                </div>
              </div>
            </div>
            <span class="badge-abnormal">SIGN-OFF LOCKED</span>
          </div>
        ` : ""}

        ${pendingCriticals.length > 0 ? `
          <div class="lab-critical-banner">
            <div class="lab-critical-banner-left">
              <div class="lab-critical-icon-wrap"><i data-lucide="siren"></i></div>
              <div>
                <div class="lab-critical-title">${pendingCriticals.length} CRITICAL RESULT(S) AWAITING PRIORITY PATHOLOGIST VERIFICATION</div>
                <div class="lab-critical-sub">Select a patient below to review panic values, delta checks, and execute digital sign-off.</div>
              </div>
            </div>
            <button class="btn btn-critical btn-sm" onclick="Navigation.navigateTo('critical-alerts', { tab: 'critical' })">
              <i data-lucide="external-link"></i> Open Critical Escalation Queue
            </button>
          </div>
        ` : ""}

        <div class="lab-filter-bar" style="justify-content:space-between;">
          <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:240px;">
            <i data-lucide="search" style="width:15px; height:15px; color:var(--text-muted);"></i>
            <input type="text" style="flex:1;" placeholder="Search patient by name, MRN, order ID, or test..." value="${this._escAttr(this._verifyPatientSearch || "")}" oninput="TestingResultsModule.setVerifyPatientSearch(this.value)">
          </div>
          <label class="checkbox-label" style="font-size:12px;">
            <input type="checkbox" ${this._verifyShowHistory ? "checked" : ""} onchange="TestingResultsModule.toggleVerifyHistory(this.checked)">
            <span>Include Verified / Returned History (${historyList.length})</span>
          </label>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="users"></i>
              <span>Select Patient to Review Results (${patientRows.length + (window.SharedLabFlow ? SharedLabFlow.getOrders().filter(so => so.orderStatus === "Awaiting Verification" || so.orderStatus === "Verified").length : 0)})</span>
            </div>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Patient &amp; MRN</th>
                    <th>Visit / Ward</th>
                    <th>Results To Review</th>
                    <th>Alert Level</th>
                    <th class="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${(() => {
                    const shVer = window.SharedLabFlow
                      ? SharedLabFlow.getOrders().filter(so => (so.orderStatus === "Awaiting Verification" || so.orderStatus === "Verified") && (!q || `${so.patientName} ${so.mrn} ${so.testName} ${so.id}`.toLowerCase().includes(q)))
                      : [];
                    const shRows = shVer.map(so => `
                      <tr class="${so.isCritical ? "critical-row-highlight" : ""}" style="cursor:pointer;" onclick="OrdersSamplesModule.openOrderWorkspace('${this._escAttr(so.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${this._esc(so.patientName)}</div>
                          <div class="secondary-info mono-code">${this._esc(so.mrn)} &bull; ${this._esc(so.careSetting)}</div>
                        </td>
                        <td>${this._esc(so.wardOrClinic)}</td>
                        <td>
                          <div style="font-weight:600;">${this._esc(so.testName)}</div>
                          <div class="secondary-info mono-code">${this._esc(so.id)} &bull; ${this._esc(so.resultValue || "Submitted for Review")}</div>
                        </td>
                        <td>${so.isCritical ? `<span class="badge-critical-high">CRITICAL</span>` : `<span class="badge-routine">Standard</span>`}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); OrdersSamplesModule.openOrderWorkspace('${this._escAttr(so.id)}')">
                            Review Results &rarr;
                          </button>
                        </td>
                      </tr>
                    `).join("");
                    if (!patientRows.length && !shRows) {
                      return `<tr><td colspan="5" style="padding:28px; text-align:center; color:var(--text-muted);">No results waiting for review.</td></tr>`;
                    }
                    return shRows + patientRows.map(({ patient: p, pResults, pPending, hasCrit }) => `
                      <tr class="${hasCrit ? "critical-row-highlight" : ""}" style="cursor:pointer;" onclick="TestingResultsModule.selectVerifyPatient('${this._escAttr(p.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${this._esc(p.name)}</div>
                          <div class="secondary-info mono-code">${this._esc(p.mrn)} &bull; ${p.age}y ${this._esc(p.gender)}</div>
                        </td>
                        <td>${this._esc(p.visitType)}</td>
                        <td>
                          <div style="font-weight:600;">${pPending.length > 0 ? `${pPending.length} Waiting Review` : `${pResults.length} Past Report(s)`}</div>
                          <div class="secondary-info">${this._esc(pResults.slice(0, 2).map(r => r.testName).join(", "))}</div>
                        </td>
                        <td>${hasCrit ? `<span class="badge-critical-high">CRITICAL</span>` : `<span class="badge-routine">Standard</span>`}</td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); TestingResultsModule.selectVerifyPatient('${this._escAttr(p.id)}')">
                            Review Results &rarr;
                          </button>
                        </td>
                      </tr>
                    `).join("");
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
      return;
    }

    // STEP 2: SHOW SELECTED PATIENT'S RESULTS & VERIFICATION DETAILS
    const patientQueue = displayQueue.filter(r => r.patientId === activePatientId);
    const activePatient = patients.find(p => p.id === activePatientId);
    let selected = selectedFromId || patientQueue[0] || null;
    if (selected) this._selectedVerifyResultId = selected.id;

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:14px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:10px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.resetVerifyFlow()">
            <i data-lucide="arrow-left"></i> Back to Patient List
          </button>
          <span style="font-weight:700; font-size:14px; color:#171717;">${this._esc(activePatient ? activePatient.name : "")}</span>
          ${activePatient ? `<span class="mono-code secondary-info">(${this._esc(activePatient.mrn)})</span>` : ""}
        </div>
        <label class="checkbox-label" style="font-size:12px;">
          <input type="checkbox" ${this._verifyShowHistory ? "checked" : ""} onchange="TestingResultsModule.toggleVerifyHistory(this.checked)">
          <span>Include History (${historyList.length})</span>
        </label>
      </div>

      ${!canVerify ? `
        <div style="background:#FFFBEB; border:1.5px solid #D97706; border-left:5px solid #D97706; border-radius:8px; padding:13px 16px; margin-bottom:16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div class="kpi-icon-wrap" style="background:#FEF3C7; color:#92400E; flex-shrink:0;"><i data-lucide="lock"></i></div>
            <div>
              <div style="font-size:13px; font-weight:700; color:#92400E;">Read-Only Verification Review — Pathologist Sign-Off Required</div>
              <div style="font-size:12px; color:#78350F;">
                Signed in as <strong>${this._esc(user.name)} (${this._esc(user.role)})</strong>. Only a verified <strong>Pathologist</strong> may execute digital sign-off.
              </div>
            </div>
          </div>
          <span class="badge-abnormal">SIGN-OFF LOCKED</span>
        </div>
      ` : ""}

      <div style="display:grid; grid-template-columns:minmax(260px, 310px) minmax(0, 1fr); gap:16px; align-items:start;">
        <!-- Left Patient Reports Column -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="list-checks"></i>
              <span>Patient Reports (${patientQueue.length})</span>
            </div>
          </div>
          <div class="portal-card-body p-0" style="max-height:640px; overflow-y:auto;">
            ${patientQueue.length === 0 ? `
              <div style="padding:28px 18px; text-align:center; color:var(--text-muted); font-size:12.5px;">
                No results for this patient.
              </div>
            ` : patientQueue.map(r => {
              const hasCrit = (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));
              const hasAbn = (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("ABNORMAL"));
              const isSelected = selected && selected.id === r.id;
              return `
                <div onclick="TestingResultsModule.selectVerifyResult('${this._escAttr(r.id)}')"
                     style="padding:13px 15px; border-bottom:1px solid var(--border-subtle); cursor:pointer; background:${isSelected ? "#EFEFEF" : hasCrit && r.status === "Pending Verification" ? "#FFF7F7" : "#FFFFFF"}; border-left:4px solid ${isSelected ? "#171717" : hasCrit ? "#DC2626" : "transparent"};">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                    <span class="mono-code font-semibold">${this._esc(r.orderId)}</span>
                    ${hasCrit ? `<span class="badge-critical-high" style="font-size:10px; padding:2px 7px;">CRITICAL</span>` : hasAbn ? `<span class="badge-abnormal" style="font-size:10px; padding:2px 7px;">ABNORMAL</span>` : ""}
                  </div>
                  <div style="font-size:12.5px; font-weight:600; color:var(--text-primary); margin-bottom:4px;">${this._esc(r.testName)}</div>
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    ${this._renderStatusBadge(r.status)}
                    <span class="secondary-info">${this._esc(r.enteredAt || "")}</span>
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>

        <!-- Right Detailed Comparison & Sign-Off Column -->
        <div>
          ${selected ? this._renderVerifyDetailPane(selected, canVerify) : `
            <div class="portal-card">
              <div class="portal-card-body" style="padding:48px 24px; text-align:center; color:var(--text-muted);">
                Select a laboratory result on the left to review values and execute Pathologist digital sign-off.
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  },

  _renderVerifyDetailPane(res, canVerify) {
    const order = this._getOrderById(res.orderId);
    const patient = DataStore.getPatientById(res.patientId);
    const sample = this._getSampleByOrderId(res.orderId);
    const isPending = res.status === "Pending Verification";
    const hasCrit = (res.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));

    return `
      <div class="portal-card">
        <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
          <div>
            <div class="portal-card-title">
              <i data-lucide="file-check-2"></i>
              <span>${this._esc(res.testName)}</span>
              <span class="mono-code" style="font-size:11.5px; color:var(--text-muted);">(${this._esc(res.id)} / ${this._esc(res.orderId)})</span>
            </div>
            <div class="secondary-info" style="margin-top:3px;">
              Entered by ${this._esc(res.enteredBy)} at ${this._esc(res.enteredAt)} &bull; Ordering Physician: ${this._esc(res.doctorName)}
            </div>
          </div>
          <div class="portal-card-actions">
            ${order ? this._renderPriorityBadge(order.priority) : ""}
            ${this._renderStatusBadge(res.status)}
          </div>
        </div>

        <div class="portal-card-body">
          <!-- Patient & Consent-Safe Clinical Context -->
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:12px 16px; padding:12px 14px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:6px; margin-bottom:16px; font-size:12px;">
            <div>
              <div class="secondary-info">Patient Demographics</div>
              <div class="font-semibold">${this._esc(res.patientName)} ${patient ? `<span class="mono-code text-muted">(${this._esc(patient.mrn)})</span>` : ""}</div>
              <div class="secondary-info">${patient ? `${this._esc(patient.age)}y ${this._esc(patient.gender)} · Blood ${this._esc(patient.bloodGroup)}` : ""}</div>
            </div>
            <div>
              <div class="secondary-info">Specimen &amp; QC Verification</div>
              <div class="mono-code font-semibold">${sample ? this._esc(sample.barcode) : "—"}</div>
              <div class="secondary-info">QC: ${this._esc((order && order.qcStatus) || "QC Passed")}</div>
            </div>
            <div>
              <div class="secondary-info">Diagnosis (Consent-Protected)</div>
              <div>${patient ? DataStore.renderConsentField(patient, "diagnosis", `<span>${this._esc(patient.diagnosis)}</span>`, "Diagnosis") : "—"}</div>
            </div>
            <div>
              <div class="secondary-info">Allergies (Consent-Protected)</div>
              <div>${patient ? DataStore.renderConsentField(patient, "allergies", `<span>${this._esc((patient.allergies || []).join(", ") || "None Known")}</span>`, "Allergies") : "—"}</div>
            </div>
          </div>

          <!-- Side-by-Side Analyte Comparison Table -->
          <h4 style="margin-bottom:8px;">Side-by-Side Result, Reference Range &amp; Delta Verification</h4>
          <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:6px; margin-bottom:16px;">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Analyte</th>
                  <th>Entered Result</th>
                  <th>Unit</th>
                  <th>Reference Range</th>
                  <th>Previous Result &amp; Delta</th>
                  <th>Flag</th>
                </tr>
              </thead>
              <tbody>
                ${(res.analytes || []).map(a => {
                  const isCritRow = String(a.flag || "").toUpperCase().includes("CRITICAL");
                  return `
                    <tr class="${isCritRow ? "critical-row-highlight" : ""}">
                      <td class="font-semibold">${this._esc(a.name)}</td>
                      <td class="mono-code font-semibold" style="font-size:13.5px; color:${isCritRow ? "#991B1B" : "var(--text-primary)"};">${this._esc(a.value || "—")}</td>
                      <td class="mono-code">${this._esc(a.unit || "—")}</td>
                      <td class="mono-code">${this._esc(a.refRange || "—")}</td>
                      <td>${this._renderDeltaChip(a.value, a.previous)}</td>
                      <td>${this._renderFlagBadge(a.flag)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>

          <!-- Technician Comments, Processing Notes & Attachments -->
          <div class="lab-split-2" style="margin-bottom:16px;">
            <div style="padding:12px 14px; border:1px solid var(--border-color); border-radius:6px; background:#FFFFFF;">
              <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">Technician &amp; Bench Notes</div>
              <div style="font-size:12.5px; color:var(--text-primary); margin-bottom:8px;">
                <strong>Result Comment:</strong> ${this._esc(res.comments || "None recorded.")}
              </div>
              <div style="font-size:12px; color:var(--text-secondary);">
                <strong>Bench Processing:</strong> ${this._esc((order && order.processingNotes) || "None recorded.")}
              </div>
            </div>

            <div style="padding:12px 14px; border:1px solid var(--border-color); border-radius:6px; background:#FFFFFF;">
              <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:6px;">Supporting Attachments (${(res.attachments || []).length})</div>
              ${(res.attachments || []).length === 0 ? `
                <div class="secondary-info">No attachments linked to this result.</div>
              ` : (res.attachments || []).map((att, idx) => `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 8px; border:1px solid var(--border-subtle); border-radius:5px; margin-bottom:6px;">
                  <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                    ${att.dataUrl && String(att.type || "").startsWith("image/") ? `
                      <img src="${att.dataUrl}" alt="${this._esc(att.name)}" style="width:28px; height:28px; border-radius:4px; object-fit:cover; cursor:pointer;"
                           onclick="TestingResultsModule.previewResultAttachment('${this._escAttr(res.id)}', ${idx})">
                    ` : `<i data-lucide="file-text" style="width:15px; height:15px; color:var(--text-muted);"></i>`}
                    <span style="font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this._esc(att.name)}</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                    <span class="secondary-info">${this._esc(att.size || "")}</span>
                    ${att.dataUrl ? `<button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.previewResultAttachment('${this._escAttr(res.id)}', ${idx})" title="Preview Image"><i data-lucide="eye"></i></button>` : ""}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>

          <!-- Digital Signature Block (if already verified) -->
          ${res.digitalSignature ? `
            <div class="signature-stamp-box" style="margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                <div style="font-size:12.5px; font-weight:700; color:var(--lab-verified-text); display:flex; align-items:center; gap:6px;">
                  <i data-lucide="badge-check" style="width:16px; height:16px;"></i>
                  DIGITALLY SIGNED &amp; PUBLISHED TO PATIENT RECORD
                </div>
                <span class="mono-code" style="font-weight:700; background:#EFEFEF; padding:2px 8px; border-radius:4px;">${this._esc(res.digitalSignature.signatureHash)}</span>
              </div>
              <div style="font-size:12px; color:var(--text-primary);">
                <strong>Verified By:</strong> ${this._esc(res.digitalSignature.signerName)} &bull; <strong>Licence:</strong> <span class="mono-code">${this._esc(res.digitalSignature.licenseNo)}</span> &bull; <strong>Published:</strong> <span class="mono-code">${this._esc(res.digitalSignature.signedAt)}</span>
              </div>
              ${res.digitalSignature.attestationNote ? `<div class="secondary-info" style="margin-top:4px;"><strong>Review Notes:</strong> ${this._esc(res.digitalSignature.attestationNote)}</div>` : ""}
            </div>
          ` : ""}

          ${res.status === "Returned for Correction" ? `
            <div style="padding:10px 14px; background:var(--lab-warning-bg); border:1px solid var(--lab-warning-border); border-radius:6px; font-size:12px; color:var(--lab-warning-text);">
              <strong>Returned for Correction:</strong> ${this._esc(res.returnReason || (order && order.rejectionReason) || "Correction requested.")}
              <button class="btn-link" style="margin-left:10px;" onclick="TestingResultsModule.jumpToResultEntry('${this._escAttr(res.orderId)}')">Edit Results →</button>
            </div>
          ` : ""}

          ${res.status === "Rejected" ? `
            <div style="padding:10px 14px; background:var(--lab-critical-bg); border:1px solid var(--lab-critical-border); border-radius:6px; font-size:12px; color:var(--lab-critical-text);">
              <strong>Results Rejected:</strong> ${this._esc(res.rejectionReason || (order && order.rejectionReason) || "Rejected by Pathologist.")}
            </div>
          ` : ""}
        </div>

        <div class="portal-card-footer" style="background:#FFFFFF; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            ${res.status === "Verified & Published" ? `
              <button class="btn btn-primary btn-sm" onclick="TestingResultsModule.openReportModal(['${this._escAttr(res.id)}'], false)">
                <i data-lucide="printer"></i> View Report
              </button>
            ` : ""}
            ${isPending ? `
              <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.jumpToResultEntry('${this._escAttr(res.orderId)}')">
                <i data-lucide="file-edit"></i> Edit Results
              </button>
            ` : ""}
          </div>

          ${isPending ? `
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-danger-outline" ${!canVerify ? "disabled title='Pathologist role required'" : ""}
                      onclick="TestingResultsModule.openRejectResultModal('${this._escAttr(res.id)}')">
                <i data-lucide="x-circle"></i> Reject Result
              </button>
              <button class="btn btn-secondary" ${!canVerify ? "disabled title='Pathologist role required'" : ""}
                      onclick="TestingResultsModule.openReturnCorrectionModal('${this._escAttr(res.id)}')">
                <i data-lucide="rotate-ccw"></i> Return for Correction
              </button>
              <button class="btn ${hasCrit ? "btn-critical" : "btn-primary"}" ${!canVerify ? "disabled title='Pathologist role required'" : ""}
                      onclick="TestingResultsModule.openApproveSignOffModal('${this._escAttr(res.id)}')">
                <i data-lucide="shield-check"></i> Approve &amp; Publish
              </button>
            </div>
          ` : ""}
        </div>
      </div>
    `;
  },

  previewResultAttachment(resultId, idx) {
    const res = this._getResultById(resultId);
    const att = res && res.attachments && res.attachments[idx];
    if (!att || !att.dataUrl) return;
    this._openModalSized(
      `Attachment Preview — ${att.name}`,
      `<div style="text-align:center;"><img src="${att.dataUrl}" alt="${this._esc(att.name)}" style="max-width:100%; max-height:60vh; border-radius:6px; border:1px solid var(--border-color);"></div>`,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`,
      "680px"
    );
  },

  resetVerifyFlow() {
    this._selectedVerifyPatientId = null;
    this._selectedVerifyResultId = null;
    Navigation.navigateTo("testing-results", { tab: "verification", step: "list" });
  },

  selectVerifyPatient(patientId) {
    this._selectedVerifyPatientId = patientId;
    this._selectedVerifyResultId = null;
    Navigation.navigateTo("testing-results", { tab: "verification", patientId });
  },

  setVerifyPatientSearch(val) {
    this._verifyPatientSearch = val;
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderVerificationTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  selectVerifyResult(resultId) {
    this._selectedVerifyResultId = resultId;
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderVerificationTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  toggleVerifyHistory(checked) {
    this._verifyShowHistory = !!checked;
    const body = document.getElementById("testingResultsTabBody");
    if (body) {
      this._renderVerificationTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  openApproveSignOffModal(resultId) {
    const user = this._getCurrentUser();
    if (!user.canVerifyResults) {
      App.showToast("Authorization Required", "Only a verified Pathologist may execute digital sign-off.", "warning");
      return;
    }
    const res = this._getResultById(resultId);
    if (!res) return;
    const order = this._getOrderById(res.orderId);
    const qcCheck = this.assertQcAllows(order, "publish");
    if (!qcCheck.allowed) {
      DataStore.logAudit("Result Verification", "Publication Blocked by QC", `${res.id} (${res.orderId}) sign-off blocked (${qcCheck.code})`);
      App.showToast(qcCheck.title, qcCheck.message, qcCheck.code === "QC_FAILED" ? "danger" : "warning", 5000);
      return;
    }
    const patient = DataStore.getPatientById(res.patientId);
    const contactAllowed = DataStore.canViewConsent(patient, "contactNotifications");
    const hasCrit = (res.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));

    const bodyHtml = `
      ${hasCrit ? `
        <div style="background:var(--lab-critical-bg); border:1px solid var(--lab-critical-border); border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:var(--lab-critical-text);">
          <strong>Critical Value Sign-Off:</strong> This report contains panic-range analytes. Ensure clinician read-back protocol is completed in Critical Results.
        </div>
      ` : ""}
      <div style="padding:12px 14px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:6px; margin-bottom:14px; font-size:12.5px;">
        <div><strong>Report:</strong> <span class="mono-code">${this._esc(res.id)}</span> &bull; ${this._esc(res.testName)}</div>
        <div><strong>Patient:</strong> ${this._esc(res.patientName)} &bull; <strong>Ordering Doctor:</strong> ${this._esc(res.doctorName)}</div>
        <div style="margin-top:6px;">
          <strong>Verified By:</strong> ${this._esc(user.name)}${user.credentials ? ", " + this._esc(user.credentials) : ""} &bull;
          <strong>Licence:</strong> <span class="mono-code">${this._esc(user.licenseNo)}</span>
        </div>
      </div>

      <div class="form-group">
        <label for="signOffNote">Review Notes (Optional)</label>
        <textarea id="signOffNote" class="form-control" placeholder="Optional clinical or comparison notes..."></textarea>
      </div>

      <div class="form-group">
        <label class="checkbox-label" style="align-items:flex-start; color:var(--text-primary); font-weight:500;">
          <input type="checkbox" id="signOffAttestCheck">
          <span>I confirm that Quality Control (QC), previous results, and critical alerts have been reviewed and approve publishing this report (Demo).</span>
        </label>
      </div>

      <div style="padding:10px 12px; background:#F8F8F8; border:1px solid var(--border-subtle); border-radius:6px; font-size:11.5px; color:var(--text-secondary);">
        <strong>Demo Notice:</strong>
        This report will be available in the patient's medical record, notify <strong>${this._esc(res.doctorName)}</strong>, and log a simulated patient notice via
        <strong>${contactAllowed ? "SMS + Patient Portal" : "Patient Portal Only"}</strong>.
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.confirmApproveSignOff('${this._escAttr(res.id)}')">
        <i data-lucide="badge-check"></i> Approve &amp; Publish
      </button>
    `;
    this._openModalSized("Review & Publish Report", bodyHtml, footerHtml, "");
  },

  confirmApproveSignOff(resultId) {
    const user = this._getCurrentUser();
    if (!user.canVerifyResults) {
      App.showToast("Authorization Required", "Only a verified Pathologist may execute digital sign-off.", "warning");
      return;
    }
    const res = this._getResultById(resultId);
    if (!res) return;
    const order = this._getOrderById(res.orderId);
    const qcCheck = this.assertQcAllows(order, "publish");
    if (!qcCheck.allowed) {
      DataStore.logAudit("Result Verification", "Publication Blocked by QC", `${res.id} (${res.orderId}) publication blocked (${qcCheck.code})`);
      App.showToast(qcCheck.title, qcCheck.message, qcCheck.code === "QC_FAILED" ? "danger" : "warning", 5000);
      App.closeModal();
      return;
    }
    const attest = document.getElementById("signOffAttestCheck");
    if (attest && !attest.checked) {
      App.showToast("Attestation Required", "Check the pathologist verification attestation box to apply digital signature.", "warning");
      return;
    }
    const patient = DataStore.getPatientById(res.patientId);
    const noteEl = document.getElementById("signOffNote");
    const attestationNote = noteEl ? noteEl.value.trim() : "";

    const signedAt = DataStore.nowTimestamp();
    const signerFull = `${user.name}${user.credentials ? ", " + user.credentials : ""}`;
    const sigPayload = `${res.id}|${res.orderId}|${res.patientId}|${signerFull}|${user.licenseNo}|${signedAt}|${JSON.stringify(res.analytes)}`;
    const sigHash = `SIG-${DataStore.computeHash(sigPayload).slice(0, 16).toUpperCase()}`;

    res.digitalSignature = {
      signerName: signerFull,
      licenseNo: user.licenseNo || "PATH-VERIFIED",
      signedAt,
      signatureHash: sigHash,
      attestationNote
    };
    res.status = "Verified & Published";
    res.sharedToPatientRecord = true;
    const cat = order ? this._getCatalogueItem(order.testId) : null;
    if (cat) {
      res.catalogueSnapshot = {
        testId: cat.id,
        version: cat.configVersion || 1,
        capturedAt: signedAt,
        analytes: JSON.parse(JSON.stringify(cat.analytes || []))
      };
    }

    if (order) {
      order.status = "Verified & Published";
    }

    const data = DataStore.get();
    const nowShort = signedAt.slice(0, 16);
    const nowTime = DataStore.nowTimeShort();
    const contactAllowed = DataStore.canViewConsent(patient, "contactNotifications");

    // Patient communication log respecting consent
    data.patientComms = data.patientComms || [];
    data.patientComms.unshift({
      id: `PCOM-${10 + data.patientComms.length}`,
      facility: res.facility,
      patientId: res.patientId,
      patientName: res.patientName,
      type: "Notify Report Ready",
      channel: contactAllowed ? "SMS + Encrypted Portal" : "Encrypted Portal",
      mode: "Automated",
      sentAt: nowShort,
      status: contactAllowed ? "Delivered" : "Delivered (Consent-Safe)",
      preview: `Your verified laboratory report (${res.orderId} — ${res.testName}) is now available in your Medora Health Record.`
    });

    // Doctor notification
    data.notifications = data.notifications || [];
    data.notifications.unshift({
      id: `NTF-${100 + data.notifications.length}`,
      facility: res.facility,
      category: "Report Verified",
      priority: "Medium",
      patientId: res.patientId,
      title: `Verified Report Published — ${res.orderId}`,
      desc: `${res.testName} for ${res.patientName} digitally signed (${sigHash}) by ${signerFull}.`,
      time: nowTime,
      unread: true,
      consentCategory: null,
      route: "reports-catalogue/lab-reports"
    });

    // Append message to matching doctor thread if exists
    const thread = (data.doctorThreads || []).find(t => t.doctorName === res.doctorName || t.orderId === res.orderId);
    if (thread && thread.messages) {
      thread.messages.push({
        sender: signerFull,
        role: "Pathologist",
        time: nowTime,
        text: `VERIFIED REPORT PUBLISHED (${res.orderId} — ${res.testName}): Digitally signed (${sigHash}) and released to ${res.patientName}'s chart.${attestationNote ? " Note: " + attestationNote : ""}`,
        outgoing: true
      });
    }

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit(
      "Result Verification",
      "Report Published",
      `Verified ${res.id} (${res.testName}) for ${res.patientId} · Verification ID ${sigHash}${attestationNote ? " · Note: " + attestationNote : ""}`
    );

    App.closeModal();
    App.showToast("Report published successfully", `${res.id} is now available in the patient's record.`, "success", 4500);
    Navigation.refresh();
  },

  openReturnCorrectionModal(resultId) {
    const user = this._getCurrentUser();
    if (!user.canVerifyResults) {
      App.showToast("Authorization Required", "Only a verified Pathologist may return results for correction.", "warning");
      return;
    }
    const res = this._getResultById(resultId);
    if (!res) return;

    const reasons = [
      "Delta check discrepancy — repeat aliquot required",
      "Verify hemolysis / lipemia index before sign-off",
      "Possible decimal or unit transcription error",
      "QC confirmation required before release"
    ];

    const bodyHtml = `
      <div class="form-group">
        <label>Result to Return</label>
        <div style="padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-color); border-radius:6px; font-size:12px;">
          <strong class="mono-code">${this._esc(res.id)}</strong> (${this._esc(res.orderId)}) &bull; ${this._esc(res.patientName)} &bull; ${this._esc(res.testName)}
        </div>
      </div>
      <div class="form-group">
        <label>Quick Reason Templates</label>
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${reasons.map(r => `
            <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('returnReasonInput').value = '${this._escAttr(r)}'">
              ${this._esc(r)}
            </button>
          `).join("")}
        </div>
      </div>
      <div class="form-group">
        <label for="returnReasonInput">Mandatory Correction Reason <span style="color:#DC2626;">*</span></label>
        <textarea id="returnReasonInput" class="form-control" style="min-height:95px;" placeholder="Explain what must be rechecked or corrected by the bench scientist..."></textarea>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.confirmReturnCorrection('${this._escAttr(res.id)}')">
        <i data-lucide="rotate-ccw"></i> Return for Correction
      </button>
    `;
    this._openModalSized("Return Results for Correction", bodyHtml, footerHtml, "");
  },

  confirmReturnCorrection(resultId) {
    const reasonEl = document.getElementById("returnReasonInput");
    const reason = reasonEl ? reasonEl.value.trim() : "";
    if (!reason) {
      App.showToast("Reason Required", "A mandatory correction reason is required to return results.", "warning");
      return;
    }

    const res = this._getResultById(resultId);
    if (!res) return;
    const order = this._getOrderById(res.orderId);

    res.correctionHistory = res.correctionHistory || [];
    res.correctionHistory.push({
      returnedAt: DataStore.nowTimestamp().slice(0, 16),
      returnedBy: this._getCurrentUser().name,
      reason,
      previousValues: JSON.parse(JSON.stringify(res.analytes || []))
    });

    res.status = "Returned for Correction";
    res.returnReason = reason;
    if (order) {
      order.status = "Returned for Correction";
      order.rejectionReason = reason;
    }

    const data = DataStore.get();
    data.notifications.unshift({
      id: `NTF-${100 + (data.notifications || []).length}`,
      facility: res.facility,
      category: "Result Returned",
      priority: "High",
      patientId: res.patientId,
      title: `Returned for Correction — ${res.orderId}`,
      desc: `${this._getCurrentUser().name} returned ${res.testName}: ${reason}`,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "testing-results/entry"
    });

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit("Result Verification", "Returned for Correction", `Returned ${res.id} (${res.orderId}): ${reason}`);

    App.closeModal();
    App.showToast("Returned for Correction", `${res.id} sent back to Enter Results.`, "warning");
    Navigation.refresh();
  },

  openRejectResultModal(resultId) {
    const user = this._getCurrentUser();
    if (!user.canVerifyResults) {
      App.showToast("Authorization Required", "Only a verified Pathologist may reject results.", "warning");
      return;
    }
    const res = this._getResultById(resultId);
    if (!res) return;

    const bodyHtml = `
      <div style="background:var(--lab-critical-bg); border:1px solid var(--lab-critical-border); border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:var(--lab-critical-text);">
        <strong>Permanent Analytical Rejection:</strong> Rejecting invalidates this result batch and logs a formal governance exception.
      </div>
      <div class="form-group">
        <label for="rejectReasonInput">Mandatory Rejection Reason <span style="color:#DC2626;">*</span></label>
        <textarea id="rejectReasonInput" class="form-control" style="min-height:95px;" placeholder="e.g., Specimen contamination / gross hemolysis invalidating potassium assay..."></textarea>
      </div>
      <div class="form-group">
        <label class="checkbox-label">
          <input type="checkbox" id="rejectFlagRecollectCheck" checked>
          <span>Also mark order as Recollection Required so Phlebotomy can draw a fresh specimen</span>
        </label>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-critical" onclick="TestingResultsModule.confirmRejectResult('${this._escAttr(res.id)}')">
        <i data-lucide="x-circle"></i> Confirm Rejection
      </button>
    `;
    this._openModalSized("Reject Laboratory Results", bodyHtml, footerHtml, "");
  },

  confirmRejectResult(resultId) {
    const reasonEl = document.getElementById("rejectReasonInput");
    const reason = reasonEl ? reasonEl.value.trim() : "";
    if (!reason) {
      App.showToast("Reason Required", "A mandatory rejection reason must be provided.", "warning");
      return;
    }

    const res = this._getResultById(resultId);
    if (!res) return;
    const order = this._getOrderById(res.orderId);
    const flagRecollect = document.getElementById("rejectFlagRecollectCheck")?.checked;

    res.status = "Rejected";
    res.rejectionReason = reason;
    if (order) {
      order.status = flagRecollect ? "Recollection Required" : "Rejected";
      order.rejectionReason = reason;
    }

    const data = DataStore.get();
    data.notifications.unshift({
      id: `NTF-${100 + (data.notifications || []).length}`,
      facility: res.facility,
      category: flagRecollect ? "Recollection Alert" : "Result Rejected",
      priority: "High",
      patientId: res.patientId,
      title: `Result Rejected — ${res.orderId} (${res.patientName})`,
      desc: `${reason}${flagRecollect ? " (Recollection requested)" : ""}`,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "orders-queue/orders"
    });

    DataStore.save();
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    DataStore.logAudit("Result Verification", "Rejected Results", `Rejected ${res.id} (${res.orderId}): ${reason}`);

    App.closeModal();
    App.showToast("Result Rejected", `${res.id} rejected.`, "danger");
    Navigation.refresh();
  },

  // =========================================================================
  // 2. RENDER REPORTS & TEST CATALOGUE (LAB-P1-012, LAB-P1-020, LAB-P1-013)
  // =========================================================================

  renderReportsCatalogue(container, params = {}) {
    this._destroyTrendChart();

    const activeTab = params.tab || "lab-reports";
    const verifiedCount = DataStore.getResults().filter(r => r.status === "Verified & Published").length;
    const catCount = (DataStore.get().testCatalogue || []).length;

    const tabs = [
      { id: "lab-reports", label: "Laboratory Reports", icon: "file-bar-chart-2", badge: verifiedCount },
      { id: "ops-reports", label: "Operational Reports", icon: "bar-chart-3" },
      { id: "catalogue", label: "Test Catalogue", icon: "book-open", badge: catCount }
    ];

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header">
          <div class="content-title-group">
            <h1>Laboratory Reports, Analytics &amp; Test Catalogue</h1>
            <p>Printable CAP/ISO clinical reports, longitudinal analyte trends, operational TAT analytics, and LOINC/CPT test directory.</p>
          </div>
          <div class="content-header-meta">
            <div class="meta-pill">
              <i data-lucide="building-2"></i>
              <span>${this._esc(DataStore.getActiveFacility())}</span>
            </div>
          </div>
        </div>

        ${Navigation.renderTabs(tabs, activeTab, "reports-catalogue")}

        <div id="reportsCatalogueTabBody"></div>
      </div>
    `;

    const tabBody = container.querySelector("#reportsCatalogueTabBody");
    if (activeTab === "ops-reports") {
      this._renderOpsReportsTab(tabBody);
    } else if (activeTab === "catalogue") {
      this._renderCatalogueTab(tabBody);
    } else {
      this._renderLabReportsTab(tabBody);
    }

    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // TAB 1: LAB-P1-012 LABORATORY REPORTS + CHART.JS TREND ANALYSIS
  // -------------------------------------------------------------------------

  _renderLabReportsTab(container) {
    this._destroyTrendChart();

    const patients = DataStore.getPatients();
    const allResults = DataStore.getResults();
    const rf = this._reportFilter;

    const filteredResults = allResults.filter(r => {
      if (!rf.showPreliminary && r.status !== "Verified & Published") return false;
      if (rf.patientId !== "all" && r.patientId !== rf.patientId) return false;
      if (rf.search) {
        const q = rf.search.toLowerCase();
        const hay = `${r.id} ${r.orderId} ${r.patientName} ${r.testName} ${r.doctorName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <!-- Filter & Multi-Test Combined Report Bar -->
      <div class="lab-filter-bar" style="justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
          <input type="text" placeholder="Search report ID, patient, test, doctor..." value="${this._esc(rf.search)}"
                 style="min-width:220px; flex:1; max-width:320px;"
                 oninput="TestingResultsModule.setReportFilter('search', this.value)">
          <select onchange="TestingResultsModule.setReportFilter('patientId', this.value)">
            <option value="all" ${rf.patientId === "all" ? "selected" : ""}>All Patients</option>
            ${patients.map(p => `<option value="${this._escAttr(p.id)}" ${rf.patientId === p.id ? "selected" : ""}>${this._esc(p.name)} (${this._esc(p.mrn)})</option>`).join("")}
          </select>
          <label class="checkbox-label" style="font-size:12px;">
            <input type="checkbox" ${rf.showPreliminary ? "checked" : ""} onchange="TestingResultsModule.setReportFilter('showPreliminary', this.checked)">
            <span>Include Preliminary / Pending</span>
          </label>
        </div>
        <button class="btn btn-primary btn-sm" onclick="TestingResultsModule.openCombinedReportBuilder()">
          <i data-lucide="layers"></i> Multi-Test Combined Patient Report
        </button>
      </div>

      <!-- Individual Finalized Reports Table -->
      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="file-text"></i>
            <span>Lab Reports (${filteredResults.length + (window.SharedLabFlow ? SharedLabFlow.getOrders().filter(so => so.orderStatus === "Published").length : 0)})</span>
          </div>
          <span class="secondary-info">Printable finalized reports verified by Pathology (Demo)</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Report / Order</th>
                  <th>Patient</th>
                  <th>Tests &amp; Status</th>
                  <th>Verified By</th>
                  <th>Patient Record</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${(() => {
                  const shPublished = window.SharedLabFlow
                    ? SharedLabFlow.getOrders().filter(so => so.orderStatus === "Published").filter(so => {
                        if (!rf.search) return true;
                        const q = rf.search.toLowerCase();
                        return `${so.id} ${so.patientName} ${so.testName} ${so.orderedBy}`.toLowerCase().includes(q);
                      })
                    : [];
                  const shPubRows = shPublished.map(so => {
                    const idAttr = this._escAttr(so.id);
                    return `
                      <tr class="${so.isCritical ? "critical-row-highlight" : ""}">
                        <td>
                          <div class="mono-code font-semibold">${idAttr}</div>
                          <div class="secondary-info mono-code">${this._esc(so.barcode)} &bull; ${this._esc(so.careSetting)}</div>
                        </td>
                        <td>
                          <div class="patient-meta-name">${this._esc(so.patientName)}</div>
                          <div class="secondary-info">${this._esc(so.orderedBy)}</div>
                        </td>
                        <td>
                          <div class="font-semibold">${this._esc(so.testName)}</div>
                          <div class="secondary-info">${this._esc(so.resultFlag || "Published")}</div>
                        </td>
                        <td>
                          ${this._renderStatusBadge("Verified & Published")}
                          <div class="secondary-info" style="margin-top:3px;">${this._esc(so.verifiedBy || "Pathologist")}</div>
                        </td>
                        <td><span class="secondary-info">Available in record (Demo)</span></td>
                        <td class="text-right">
                          <div style="display:flex; gap:6px; justify-content:flex-end;">
                            <button class="btn btn-primary btn-sm" onclick="OrdersSamplesModule.openOrderWorkspace('${idAttr}')">
                              <i data-lucide="eye"></i> View Report
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="ConnectedLabUI.openDoctorReportModal('${idAttr}')">
                              <i data-lucide="printer"></i> Print Report
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("");
                  if (filteredResults.length === 0 && !shPubRows) {
                    return `
                      <tr>
                        <td colspan="6" style="text-align:center; padding:32px; color:var(--text-muted);">
                          No published reports match your filter.
                        </td>
                      </tr>
                    `;
                  }
                  return shPubRows + filteredResults.map(r => {
                    const hasCrit = (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("CRITICAL"));
                    const hasAbn = (r.analytes || []).some(a => String(a.flag || "").toUpperCase().includes("ABNORMAL"));
                    const isVerified = r.status === "Verified & Published";
                    return `
                      <tr class="${hasCrit ? "critical-row-highlight" : ""}">
                        <td>
                          <div class="mono-code font-semibold">${this._esc(r.id)}</div>
                          <div class="secondary-info mono-code">${this._esc(r.orderId)}</div>
                        </td>
                        <td>
                          <div class="patient-meta-name">${this._esc(r.patientName)}</div>
                          <div class="secondary-info">${this._esc(r.doctorName)}</div>
                        </td>
                        <td>
                          <div class="font-semibold">${this._esc(r.testName)}</div>
                          <div style="display:flex; gap:5px; margin-top:3px; flex-wrap:wrap;">
                            <span class="secondary-info">${(r.analytes || []).length} analyte(s)</span>
                            ${hasCrit ? `<span class="badge-critical-high" style="font-size:10px; padding:1px 6px;">CRITICAL</span>` : ""}
                            ${!hasCrit && hasAbn ? `<span class="badge-abnormal" style="font-size:10px; padding:1px 6px;">ABNORMAL</span>` : ""}
                          </div>
                        </td>
                        <td>
                          ${this._renderStatusBadge(r.status)}
                          ${r.digitalSignature ? `
                            <div class="secondary-info" style="margin-top:3px;">${this._esc(r.digitalSignature.signerName)}</div>
                          ` : `<div class="secondary-info" style="margin-top:3px;">Pending Review</div>`}
                        </td>
                        <td>
                          <label class="checkbox-label" style="font-size:12px;">
                            <input type="checkbox" ${r.sharedToPatientRecord ? "checked" : ""} ${!isVerified ? "disabled" : ""}
                                   onchange="TestingResultsModule.toggleShareToPatientRecord('${this._escAttr(r.id)}', this.checked)">
                            <span>${r.sharedToPatientRecord ? "In Patient Record" : (isVerified ? "Lab Only" : "Review First")}</span>
                          </label>
                        </td>
                        <td class="text-right">
                          <div style="display:flex; gap:6px; justify-content:flex-end;">
                            <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.showReportPatientDetails('${this._escAttr(r.patientId)}', '${this._escAttr(r.id)}')" title="View Details Below">
                              <i data-lucide="user"></i> View Details
                            </button>
                            <button class="btn btn-primary btn-sm" onclick="TestingResultsModule.openReportModal(['${this._escAttr(r.id)}'], false)">
                              <i data-lucide="eye"></i> View Report
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.downloadStandaloneReport(['${this._escAttr(r.id)}'], false)" title="Download PDF">
                              <i data-lucide="file-down"></i> Download PDF
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join("");
                })()}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Patient Details Section (populated when clicking Details on a report row) -->
      <div id="labReportPatientDetailSection" class="portal-card">
        ${this._renderReportPatientDetailMarkup()}
      </div>
    `;
  },

  showReportPatientDetails(patientId, reportId) {
    this._selectedReportDetail = { patientId: patientId || null, reportId: reportId || null };
    const section = document.getElementById("labReportPatientDetailSection");
    if (section) {
      section.innerHTML = this._renderReportPatientDetailMarkup();
      if (window.lucide) lucide.createIcons();
      section.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  },

  clearReportPatientDetails() {
    this._selectedReportDetail = { patientId: null, reportId: null };
    const section = document.getElementById("labReportPatientDetailSection");
    if (section) {
      section.innerHTML = this._renderReportPatientDetailMarkup();
      if (window.lucide) lucide.createIcons();
    }
  },

  _renderReportPatientDetailMarkup() {
    const sel = this._selectedReportDetail || {};
    const patients = DataStore.getPatients();
    const patient = sel.patientId
      ? (patients.find(p => p.id === sel.patientId) || (DataStore.get().patients || []).find(p => p.id === sel.patientId) || null)
      : null;

    if (!patient) {
      return `
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="user-round"></i>
            <span>Patient Details</span>
          </div>
          <span class="secondary-info">Select a report above to inspect patient information</span>
        </div>
        <div class="portal-card-body" style="text-align:center; padding:28px 18px; color:var(--text-muted);">
          Click the <strong>Details</strong> button on any report row above to view the patient's details here.
        </div>
      `;
    }

    const report = sel.reportId ? (DataStore.getResults().find(r => r.id === sel.reportId) || null) : null;
    const perms = patient.consentPermissions || {};
    const canDiag = perms.diagnosis !== false;
    const canAllergies = perms.allergies !== false;
    const canPrevLabs = perms.previousLabs !== false;
    const allergiesText = !canAllergies
      ? "Restricted by patient consent"
      : (Array.isArray(patient.allergies) && patient.allergies.length > 0 ? patient.allergies.join(", ") : "None reported");
    const diagnosisText = !canDiag
      ? "Restricted by patient consent"
      : (patient.diagnosis || "Not specified");

    return `
      <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
        <div class="portal-card-title">
          <i data-lucide="user-round"></i>
          <span>Patient Details — ${this._esc(patient.name)}</span>
          <span class="mono-code secondary-info" style="font-size:12px;">(${this._esc(patient.mrn || patient.id)})</span>
        </div>
        <div class="portal-card-actions" style="gap:8px;">
          ${report ? `<span class="secondary-info mono-code">Report: ${this._esc(report.id)} · ${this._esc(report.orderId)}</span>` : ""}
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('patients-care', { tab: 'patient-info', patientId: '${this._escAttr(patient.id)}' })">
            <i data-lucide="external-link"></i> Open Full Patient Record
          </button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule.clearReportPatientDetails()">
            <i data-lucide="x"></i> Clear
          </button>
        </div>
      </div>
      <div class="portal-card-body">
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-bottom:${canPrevLabs && (patient.previousLabs || []).length ? "16px" : "0"};">
          <div style="padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; background:#F9FAFB;">
            <div class="secondary-info" style="font-size:11px; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">Demographics</div>
            <div style="font-weight:600; font-size:14px; color:#111827;">${this._esc(patient.name)}</div>
            <div class="secondary-info" style="margin-top:4px;">MRN: <span class="mono-code">${this._esc(patient.mrn || "—")}</span></div>
            <div class="secondary-info">Age / Gender: ${this._esc(String(patient.age ?? "—"))} yrs · ${this._esc(patient.gender || "—")}</div>
            <div class="secondary-info">DOB: ${this._esc(patient.dob || "—")} · Blood: ${this._esc(patient.bloodGroup || "—")}</div>
            <div class="secondary-info">Phone: ${this._esc(patient.phone || "—")}</div>
          </div>

          <div style="padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; background:#F9FAFB;">
            <div class="secondary-info" style="font-size:11px; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">Visit &amp; Ordering</div>
            <div class="secondary-info">Visit ID: <span class="mono-code">${this._esc(patient.visitId || "—")}</span></div>
            <div class="secondary-info" style="margin-top:3px;">Visit Type: ${this._esc(patient.visitType || "—")}</div>
            <div class="secondary-info" style="margin-top:3px;">Ordering Doctor: <strong>${this._esc(patient.orderingDoctor || (report ? report.doctorName : "—"))}</strong></div>
            <div class="secondary-info" style="margin-top:3px;">Facility: ${this._esc(patient.facility || DataStore.getActiveFacility())}</div>
          </div>

          <div style="padding:12px 14px; border:1px solid #E5E7EB; border-radius:8px; background:#F9FAFB;">
            <div class="secondary-info" style="font-size:11px; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">Clinical Context</div>
            <div class="secondary-info">Diagnosis: <span style="color:#111827; font-weight:500;">${this._esc(diagnosisText)}</span></div>
            <div class="secondary-info" style="margin-top:4px;">Allergies: <span style="color:#111827; font-weight:500;">${this._esc(allergiesText)}</span></div>
            <div class="secondary-info" style="margin-top:4px;">Care Program: ${this._esc(patient.careProgram || "None")}</div>
            ${patient.carePlanCustodian ? `<div class="secondary-info" style="margin-top:3px;">Coordinator: ${this._esc(patient.carePlanCustodian)}</div>` : ""}
          </div>
        </div>

        ${canPrevLabs && (patient.previousLabs || []).length > 0 ? `
          <div style="border:1px solid #E5E7EB; border-radius:8px; overflow:hidden;">
            <div style="padding:9px 14px; background:#F9FAFB; border-bottom:1px solid #E5E7EB; font-size:12px; font-weight:600; color:#374151;">
              Previous Laboratory Results (${patient.previousLabs.length})
            </div>
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Test</th>
                    <th>Result</th>
                    <th>Reference Range</th>
                    <th>Flag</th>
                  </tr>
                </thead>
                <tbody>
                  ${patient.previousLabs.map(pl => `
                    <tr>
                      <td class="mono-code">${this._esc(pl.date || "—")}</td>
                      <td class="font-semibold">${this._esc(pl.test || "—")}</td>
                      <td class="mono-code">${this._esc(pl.value || "—")}</td>
                      <td class="secondary-info">${this._esc(pl.ref || "—")}</td>
                      <td>${this._esc(pl.flag || "Normal")}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  },

  setReportFilter(key, val) {
    this._reportFilter[key] = val;
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderLabReportsTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  _getTrendAnalytesForPatient(patient) {
    if (!patient) return [];
    const map = new Map();
    const catalogue = DataStore.get().testCatalogue || [];

    const findBounds = (name) => {
      const lower = name.toLowerCase();
      for (const t of catalogue) {
        for (const a of (t.analytes || [])) {
          if (a.name.toLowerCase() === lower || lower.includes(a.name.toLowerCase().split("(")[0].trim()) || a.name.toLowerCase().includes(lower.split("(")[0].trim())) {
            return a;
          }
        }
      }
      return null;
    };

    // Pull analytes from patient's results
    const results = (DataStore.get().results || []).filter(r => r.patientId === patient.id);
    results.forEach(r => {
      (r.analytes || []).forEach(a => {
        const num = parseFloat(a.value);
        if (!Number.isNaN(num)) {
          const def = findBounds(a.name);
          if (!map.has(a.name)) {
            map.set(a.name, {
              name: a.name,
              unit: a.unit || (def ? def.unit : ""),
              refMin: def ? def.refMin : null,
              refMax: def ? def.refMax : null,
              points: []
            });
          }
          const entry = map.get(a.name);
          if (a.previous && !Number.isNaN(parseFloat(a.previous))) {
            entry.points.push({ date: "Prior Baseline", value: parseFloat(a.previous), flag: "Historical" });
          }
          entry.points.push({
            date: (r.enteredAt || "Current").slice(0, 10),
            value: num,
            flag: a.flag || "Normal"
          });
        }
      });
    });

    // Pull from patient.previousLabs
    (patient.previousLabs || []).forEach(pl => {
      const m = String(pl.value || "").match(/-?\d+(\.\d+)?/);
      if (!m) return;
      const val = parseFloat(m[0]);
      const def = findBounds(pl.test);
      const canonicalName = def ? def.name : pl.test;
      if (!map.has(canonicalName)) {
        map.set(canonicalName, {
          name: canonicalName,
          unit: def ? def.unit : String(pl.value || "").replace(m[0], "").trim(),
          refMin: def ? def.refMin : null,
          refMax: def ? def.refMax : null,
          points: []
        });
      }
      const entry = map.get(canonicalName);
      if (!entry.points.some(p => p.date === pl.date && p.value === val)) {
        entry.points.unshift({ date: pl.date || "Historical", value: val, flag: pl.flag || "Historical" });
      }
    });

    // Ensure at least one default analyte from catalogue if patient has no numeric results yet
    if (map.size === 0 && catalogue[0] && catalogue[0].analytes[0]) {
      const a = catalogue[0].analytes[0];
      map.set(a.name, {
        name: a.name,
        unit: a.unit,
        refMin: a.refMin,
        refMax: a.refMax,
        points: [
          { date: "2026-09-15", value: Number(((a.refMin + a.refMax) / 2).toFixed(1)), flag: "Normal" },
          { date: "2026-10-20", value: Number(((a.refMin + a.refMax) / 2 + 0.2).toFixed(1)), flag: "Normal" }
        ]
      });
    }

    // Deduplicate & sort dates nicely, synthesizing a realistic 3rd earlier baseline if only 2 points exist
    return Array.from(map.values()).map(item => {
      const dedup = [];
      const seen = new Set();
      item.points.forEach(p => {
        const key = `${p.date}|${p.value}`;
        if (!seen.has(key)) {
          seen.add(key);
          dedup.push(p);
        }
      });
      if (dedup.length === 1 && item.refMin != null && item.refMax != null) {
        const mid = Number(((item.refMin + item.refMax) / 2).toFixed(1));
        dedup.unshift({ date: "2026-09-01", value: mid, flag: "Normal" });
      }
      item.points = dedup;
      return item;
    });
  },

  _computeTrendRows(patient, analyteSeries) {
    if (!patient || !analyteSeries || !analyteSeries.points.length) return [];
    const df = this._trendSelection.dateFrom || "";
    const dt = this._trendSelection.dateTo || "";
    const pts = analyteSeries.points.filter((pt) => {
      const d = String(pt.date || "").slice(0, 10);
      if (df && d < df) return false;
      if (dt && d > dt) return false;
      return true;
    });
    const refText = analyteSeries.refMin != null && analyteSeries.refMax != null
      ? (analyteSeries.refMin === 0 ? `< ${analyteSeries.refMax} ${analyteSeries.unit}` : `${analyteSeries.refMin}–${analyteSeries.refMax} ${analyteSeries.unit}`)
      : "—";

    return pts.map((pt, i) => {
      const prevPt = i > 0 ? pts[i - 1] : null;
      const curNum = typeof pt.value === "number" ? pt.value : parseFloat(pt.value);
      const prevNum = prevPt ? (typeof prevPt.value === "number" ? prevPt.value : parseFloat(prevPt.value)) : NaN;
      const curUnit = pt.unit || analyteSeries.unit || "";
      const prevUnit = prevPt ? (prevPt.unit || analyteSeries.unit || "") : curUnit;

      let pctText = "—";
      let trendLabel = "Baseline";
      if (prevPt) {
        if (curUnit !== prevUnit) {
          pctText = "N/A (Unit Mismatch)";
          trendLabel = "Non-Comparable";
        } else if (Number.isNaN(curNum) || Number.isNaN(prevNum)) {
          pctText = "N/A (Qualitative)";
          trendLabel = "Qualitative";
        } else if (prevNum === 0) {
          pctText = "N/A (Baseline 0)";
          trendLabel = curNum > 0 ? "↑ Increasing" : (curNum < 0 ? "↓ Decreasing" : "→ Stable");
        } else {
          const pct = Number((((curNum - prevNum) / Math.abs(prevNum)) * 100).toFixed(1));
          pctText = `${pct > 0 ? "+" : ""}${pct}%`;
          trendLabel = pct > 1 ? "↑ Increasing" : (pct < -1 ? "↓ Decreasing" : "→ Stable");
        }
      }

      return {
        testName: pt.testName || analyteSeries.testName || analyteSeries.name,
        analyteName: analyteSeries.name,
        currentValue: `${pt.value}`,
        previousValue: prevPt ? `${prevPt.value}` : "—",
        dates: prevPt ? `${prevPt.date} → ${pt.date}` : `${pt.date}`,
        refText,
        unit: curUnit || "—",
        pctText,
        trendLabel,
        flag: pt.flag || "Normal"
      };
    });
  },

  _renderTrendChartAndTable(patient, analyteSeries) {
    this._destroyTrendChart();
    const tableWrap = document.getElementById("labAnalyteTrendHistoryTable");
    if (!tableWrap) return;

    const rows = this._computeTrendRows(patient, analyteSeries);
    if (!patient || !analyteSeries || !rows.length) {
      tableWrap.innerHTML = `<div class="secondary-info" style="padding:20px;">No longitudinal observations match the selected patient, analyte, and date range.</div>`;
      return;
    }

    tableWrap.innerHTML = `
      <div style="font-size:12px; font-weight:600; margin-bottom:8px;">
        Trend Comparison — ${this._esc(patient.name)} (${this._esc(patient.mrn)}) &bull; ${this._esc(analyteSeries.name)}
      </div>
      <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:6px;">
        <table class="portal-table" id="trendReportTablePrintable">
          <thead>
            <tr>
              <th>Test &amp; Analyte</th>
              <th>Current</th>
              <th>Previous</th>
              <th>Result Dates</th>
              <th>Reference Range</th>
              <th>Unit</th>
              <th>Change %</th>
              <th>Trend</th>
              <th>Flag</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td>
                  <div style="font-weight:600;">${this._esc(r.analyteName)}</div>
                  <div class="secondary-info">${this._esc(r.testName)}</div>
                </td>
                <td class="mono-code font-semibold">${this._esc(r.currentValue)}</td>
                <td class="mono-code secondary-info">${this._esc(r.previousValue)}</td>
                <td class="mono-code" style="font-size:11.5px;">${this._esc(r.dates)}</td>
                <td class="mono-code secondary-info">${this._esc(r.refText)}</td>
                <td>${this._esc(r.unit)}</td>
                <td class="mono-code font-semibold">${this._esc(r.pctText)}</td>
                <td style="font-weight:600;">${this._esc(r.trendLabel)}</td>
                <td>${this._renderFlagBadge(r.flag)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  onTrendDateChange(key, val) {
    this._trendSelection[key] = val || "";
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderLabReportsTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  printTrendReport() {
    DataStore.logAudit("Laboratory Reports", "Printed Trend Report", "Initiated browser Trend Report print job");
    window.print();
  },

  downloadTrendPdf() {
    const patients = DataStore.getPatients();
    const patient = patients.find(p => p.id === this._trendSelection.patientId) || patients[0];
    if (!patient) return;
    const available = this._getTrendAnalytesForPatient(patient);
    const series = available.find(a => a.name === this._trendSelection.analyteName) || available[0];
    const rows = this._computeTrendRows(patient, series);
    if (!rows.length || !window.PdfExport) {
      App.showToast("No Trend Data", "No trend observations available to export.", "warning");
      return;
    }

    const fac = this._getActiveFacilityObj();
    const filename = `Medora_Trend_Report_${patient.id}_${DataStore.todayDate()}.pdf`;
    PdfExport.downloadPdf({
      facilityName: fac.name,
      subtitle: `Longitudinal Laboratory Trend Report (${fac.code || "CLIA"})`,
      metaPairs: [
        ["Patient", `${patient.name} (${patient.mrn})`],
        ["Analyte", series.name],
        ["Date Filter", `${this._trendSelection.dateFrom || "All"} to ${this._trendSelection.dateTo || "Present"}`],
        ["Generated At", DataStore.nowTimestamp()]
      ],
      sections: [{
        heading: "Tabular Analyte Trend Comparison",
        columns: [
          { label: "Dates", w: 1.5 },
          { label: "Current", w: 0.8 },
          { label: "Previous", w: 0.8 },
          { label: "Unit", w: 0.6 },
          { label: "Ref Range", w: 1.0 },
          { label: "Change %", w: 0.9 },
          { label: "Trend", w: 1.0 },
          { label: "Flag", w: 0.9 }
        ],
        rows: rows.map(r => Object.assign([r.dates, r.currentValue, r.previousValue, r.unit, r.refText, r.pctText, r.trendLabel, r.flag], { _critical: String(r.flag).toUpperCase().includes("CRITICAL") }))
      }],
      footerLines: [
        "Note: Prototype Tabular Trend Report. Historical ranges reflect recorded result metadata.",
        `Generated by ${this._getCurrentUser().name} (${this._getCurrentUser().roleShort})`
      ]
    }, filename);
    DataStore.logAudit("Laboratory Reports", "Downloaded Trend PDF", `Exported ${filename}`);
    App.showToast("Trend PDF Downloaded", `${filename} downloaded.`, "success");
  },

  onTrendPatientChange(patientId) {
    this._trendSelection.patientId = patientId;
    this._trendSelection.analyteName = null;
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderLabReportsTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  onTrendAnalyteChange(analyteName) {
    this._trendSelection.analyteName = analyteName;
    const patients = DataStore.get().patients || [];
    const patient = patients.find(p => p.id === this._trendSelection.patientId) || null;
    const available = this._getTrendAnalytesForPatient(patient);
    const series = available.find(a => a.name === analyteName) || null;
    this._renderTrendChartAndTable(patient, series);
    if (window.lucide) lucide.createIcons();
  },

  toggleShareToPatientRecord(resultId, isShared) {
    const res = this._getResultById(resultId);
    if (!res) return;
    res.sharedToPatientRecord = !!isShared;
    DataStore.save();
    DataStore.logAudit(
      "Laboratory Reports",
      isShared ? "Shared Report to Patient Record" : "Revoked Patient Record Share",
      `${res.id} (${res.testName}) for ${res.patientName} sharedToPatientRecord=${res.sharedToPatientRecord}`
    );
    App.showToast(
      isShared ? "Shared to Patient Record" : "Removed from Patient Record",
      `Report ${res.id} visibility updated.`,
      "info"
    );
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderLabReportsTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  openCombinedReportBuilder() {
    const patients = DataStore.getPatients();
    const results = DataStore.getResults();
    const defaultPid = patients[0] ? patients[0].id : "";

    const renderPatientTestsHtml = (pid) => {
      const pResults = results.filter(r => r.patientId === pid);
      if (pResults.length === 0) {
        return `<div class="secondary-info" style="padding:10px; border:1px dashed var(--border-color); border-radius:6px;">No laboratory results recorded for this patient in the active facility.</div>`;
      }
      return pResults.map(r => `
        <label class="checkbox-label" style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:6px; color:var(--text-primary); background:#FAFAFA;">
          <input type="checkbox" class="combined-report-cb" value="${this._escAttr(r.id)}" checked>
          <span style="flex:1;">
            <strong class="mono-code">${this._esc(r.id)}</strong> &bull; ${this._esc(r.testName)}
            <span class="secondary-info" style="margin-left:6px;">[${this._esc(r.status)} · ${this._esc(r.enteredAt)}]</span>
          </span>
        </label>
      `).join("");
    };

    const bodyHtml = `
      <div class="form-group">
        <label for="combinedPatientSelect">Select Patient</label>
        <select id="combinedPatientSelect" class="form-select" onchange="TestingResultsModule._refreshCombinedTestList(this.value)">
          ${patients.map(p => `<option value="${this._escAttr(p.id)}" ${p.id === defaultPid ? "selected" : ""}>${this._esc(p.name)} (${this._esc(p.mrn)})</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>Select Test Reports to Combine</label>
        <div id="combinedTestChecklist">
          ${renderPatientTestsHtml(defaultPid)}
        </div>
      </div>
    `;
    const footerHtml = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.launchCombinedReport()">
        <i data-lucide="file-bar-chart-2"></i> Generate Combined Clinical Report
      </button>
    `;
    this._openModalSized("Multi-Test Combined Patient Report", bodyHtml, footerHtml, "");
  },

  _refreshCombinedTestList(pid) {
    const wrap = document.getElementById("combinedTestChecklist");
    if (!wrap) return;
    const pResults = DataStore.getResults().filter(r => r.patientId === pid);
    if (pResults.length === 0) {
      wrap.innerHTML = `<div class="secondary-info" style="padding:10px; border:1px dashed var(--border-color); border-radius:6px;">No laboratory results recorded for this patient in the active facility.</div>`;
      return;
    }
    wrap.innerHTML = pResults.map(r => `
      <label class="checkbox-label" style="padding:8px 10px; border:1px solid var(--border-color); border-radius:6px; margin-bottom:6px; color:var(--text-primary); background:#FAFAFA;">
        <input type="checkbox" class="combined-report-cb" value="${this._escAttr(r.id)}" checked>
        <span style="flex:1;">
          <strong class="mono-code">${this._esc(r.id)}</strong> &bull; ${this._esc(r.testName)}
          <span class="secondary-info" style="margin-left:6px;">[${this._esc(r.status)} · ${this._esc(r.enteredAt)}]</span>
        </span>
      </label>
    `).join("");
  },

  launchCombinedReport() {
    const checked = Array.from(document.querySelectorAll(".combined-report-cb:checked")).map(el => el.value);
    if (checked.length === 0) {
      App.showToast("Select Tests", "Select at least one test report to combine.", "warning");
      return;
    }
    this.openReportModal(checked, checked.length > 1);
  },

  _buildClinicalReportInnerHtml(resultsList, isCombined) {
    const facility = this._getActiveFacilityObj();
    const primary = resultsList[0];
    const patient = primary ? DataStore.getPatientById(primary.patientId) : null;
    const generatedAt = DataStore.nowTimestamp();

    const criticalFindings = [];
    resultsList.forEach(r => {
      (r.analytes || []).forEach(a => {
        if (String(a.flag || "").toUpperCase().includes("CRITICAL")) {
          criticalFindings.push({ testName: r.testName, analyte: a.name, value: `${a.value} ${a.unit || ""}`, flag: a.flag });
        }
      });
    });

    const diagHtml = patient
      ? (DataStore.canViewConsent(patient, "diagnosis")
          ? this._esc(patient.diagnosis)
          : `<span class="consent-masked-chip"><i data-lucide="lock"></i> Diagnosis — Consent Restricted</span>`)
      : "—";

    const allergyHtml = patient
      ? (DataStore.canViewConsent(patient, "allergies")
          ? this._esc((patient.allergies || []).join(", ") || "None Known")
          : `<span class="consent-masked-chip"><i data-lucide="lock"></i> Allergies — Consent Restricted</span>`)
      : "—";

    return `
      <div id="clinicalReportPrintable" style="background:#FFFFFF; color:#171717; border:1px solid #D4D4D4; border-radius:8px; padding:22px 24px;">
        <!-- Medora CAP / ISO 15189 Clinical Header -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #171717; padding-bottom:14px; margin-bottom:16px; gap:12px; flex-wrap:wrap;">
          <div>
            <div style="font-size:17px; font-weight:700; letter-spacing:0.04em;">MEDORA CLINICAL LABORATORIES</div>
            <div style="font-size:12.5px; font-weight:600; margin-top:2px;">${this._esc(facility.name)}</div>
            <div style="font-size:11px; color:#555555;">${this._esc(facility.address)} &bull; ${this._esc(facility.phone)}</div>
          </div>
          <div style="text-align:right;">
            <div style="display:inline-block; padding:3px 9px; background:#171717; color:#FFFFFF; font-size:10.5px; font-weight:700; border-radius:4px; letter-spacing:0.04em;">
              ${this._esc(facility.accreditation || "CAP / ISO 15189 ACCREDITED")}
            </div>
            <div class="mono-code" style="margin-top:5px; color:#404040;">CLIA / Lab ID: ${this._esc(facility.code)}</div>
            <div class="mono-code" style="color:#666666;">Generated: ${this._esc(generatedAt)}</div>
          </div>
        </div>

        <div style="font-size:14px; font-weight:700; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:12px; text-align:center; background:#F4F4F4; padding:6px; border-radius:4px;">
          ${isCombined ? `Multi-Test Combined Clinical Laboratory Report (${resultsList.length} Panels)` : `Clinical Laboratory Test Report — ${this._esc(primary.testName)}`}
        </div>

        <!-- Patient Demographics -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; padding:12px 14px; border:1px solid #E5E5E5; border-radius:6px; background:#FAFAFA; margin-bottom:16px; font-size:12px;">
          <div><strong>Patient Name:</strong> ${this._esc(primary.patientName)}</div>
          <div><strong>MRN / ID:</strong> <span class="mono-code">${patient ? this._esc(patient.mrn) : this._esc(primary.patientId)}</span></div>
          <div><strong>Age / Gender:</strong> ${patient ? `${this._esc(patient.age)} yrs / ${this._esc(patient.gender)}` : "—"}</div>
          <div><strong>DOB / Blood Group:</strong> ${patient ? `${this._esc(patient.dob)} · ${this._esc(patient.bloodGroup)}` : "—"}</div>
          <div><strong>Ordering Physician:</strong> ${this._esc(primary.doctorName)}</div>
          <div><strong>Visit Context:</strong> ${patient ? this._esc(patient.visitType) : "—"}</div>
          <div style="grid-column:span 2;"><strong>Clinical Diagnosis:</strong> ${diagHtml}</div>
          <div><strong>Allergies:</strong> ${allergyHtml}</div>
        </div>

        <!-- Critical Value Summary -->
        ${criticalFindings.length > 0 ? `
          <div style="background:#FEF2F2; border:1.5px solid #DC2626; border-left:5px solid #DC2626; border-radius:6px; padding:11px 14px; margin-bottom:16px;">
            <div style="font-size:12px; font-weight:700; color:#991B1B; margin-bottom:4px;">CRITICAL VALUE SUMMARY — IMMEDIATE CLINICAL ATTENTION</div>
            <ul style="margin:0; padding-left:18px; font-size:12px; color:#7F1D1D;">
              ${criticalFindings.map(cf => `
                <li><strong>${this._esc(cf.analyte)}:</strong> <span class="mono-code" style="font-weight:700;">${this._esc(cf.value)}</span> (${this._esc(cf.flag)}) — ${this._esc(cf.testName)}</li>
              `).join("")}
            </ul>
          </div>
        ` : ""}

        <!-- Per-Test Analyte Tables -->
        ${resultsList.map(r => `
          <div style="margin-bottom:16px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; padding-bottom:4px; border-bottom:1px solid #E5E5E5;">
              <div style="font-size:13px; font-weight:700;">${this._esc(r.testName)}</div>
              <div class="mono-code" style="color:#666666;">Report: ${this._esc(r.id)} &bull; Order: ${this._esc(r.orderId)} &bull; Status: ${this._esc(r.status)}</div>
            </div>
            <table class="portal-table" style="border:1px solid #E2E2E2; margin-bottom:8px;">
              <thead>
                <tr>
                  <th>Analyte</th>
                  <th>Result</th>
                  <th>Unit</th>
                  <th>Reference Range</th>
                  <th>Previous</th>
                  <th>Flag</th>
                </tr>
              </thead>
              <tbody>
                ${(r.analytes || []).map(a => `
                  <tr class="${String(a.flag || "").toUpperCase().includes("CRITICAL") ? "critical-row-highlight" : ""}">
                    <td class="font-semibold">${this._esc(a.name)}</td>
                    <td class="mono-code font-semibold">${this._esc(a.value || "—")}</td>
                    <td class="mono-code">${this._esc(a.unit || "—")}</td>
                    <td class="mono-code">${this._esc(a.refRange || "—")}</td>
                    <td class="mono-code">${this._esc(a.previous || "—")}</td>
                    <td>${this._renderFlagBadge(a.flag)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
            ${r.comments ? `<div style="font-size:12px; color:#404040; margin-bottom:8px;"><strong>Laboratory Comments:</strong> ${this._esc(r.comments)}</div>` : ""}

            ${r.digitalSignature ? `
              <div class="signature-stamp-box" style="margin-top:6px;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                  <div style="font-size:12px; font-weight:700;">Electronically Verified &amp; Signed By: ${this._esc(r.digitalSignature.signerName)}</div>
                  <span class="mono-code" style="font-weight:700;">${this._esc(r.digitalSignature.signatureHash)}</span>
                </div>
                <div style="font-size:11px; color:#555555; margin-top:2px;">
                  License: <span class="mono-code">${this._esc(r.digitalSignature.licenseNo)}</span> &bull;
                  Signed Timestamp: <span class="mono-code">${this._esc(r.digitalSignature.signedAt)}</span>
                </div>
              </div>
            ` : `
              <div style="padding:8px 12px; background:#FFFBEB; border:1px dashed #D97706; border-radius:5px; font-size:11.5px; color:#92400E;">
                <strong>PRELIMINARY REPORT:</strong> Pending Pathologist Digital Verification (LAB-P1-009). Not final for archival release.
              </div>
            `}
          </div>
        `).join("")}

        <div style="border-top:1px solid #E5E5E5; padding-top:10px; font-size:10.5px; color:#737373; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <span>Medora Clinical Laboratory Information System &bull; End of Report</span>
          <span>SHA-256 Audited &bull; Consent-Protected Medical Record</span>
        </div>
      </div>
    `;
  },

  openReportModal(resultIds, isCombined = false) {
    const resultsList = (resultIds || []).map(id => this._getResultById(id)).filter(Boolean);
    if (resultsList.length === 0) return;

    const modalBox = document.getElementById("modalBox");
    if (modalBox) modalBox.style.maxWidth = "860px";

    const allVerified = resultsList.every(r => r.status === "Verified & Published");
    const allShared = resultsList.every(r => r.sharedToPatientRecord);
    const idsJson = this._escAttr(JSON.stringify(resultsList.map(r => r.id)));

    const bodyHtml = this._buildClinicalReportInnerHtml(resultsList, isCombined);
    const footerHtml = `
      <div class="no-print" style="display:flex; align-items:center; justify-content:space-between; width:100%; flex-wrap:wrap; gap:10px;">
        <label class="checkbox-label" style="font-size:12px;">
          <input type="checkbox" ${allShared ? "checked" : ""} ${!allVerified ? "disabled" : ""}
                 onchange="TestingResultsModule.toggleBatchShare(${idsJson}, this.checked)">
          <span>Share Report to Patient Record</span>
        </label>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-secondary" onclick="TestingResultsModule.closeReportModal()">Close</button>
          <button class="btn btn-secondary" onclick="TestingResultsModule.downloadStandaloneReport(${idsJson}, ${!!isCombined})">
            <i data-lucide="download"></i> Download PDF / Report
          </button>
          <button class="btn btn-primary" onclick="TestingResultsModule.printClinicalReport()">
            <i data-lucide="printer"></i> Print Report
          </button>
        </div>
      </div>
    `;

    this._openModalSized(
      isCombined ? `Combined Laboratory Report — ${resultsList[0].patientName}` : `Laboratory Report — ${resultsList[0].id}`,
      bodyHtml,
      footerHtml,
      "860px"
    );
  },

  closeReportModal() {
    const modalBox = document.getElementById("modalBox");
    if (modalBox) modalBox.style.maxWidth = "";
    App.closeModal();
  },

  toggleBatchShare(resultIds, isShared) {
    (resultIds || []).forEach(id => {
      const r = this._getResultById(id);
      if (r && r.status === "Verified & Published") {
        r.sharedToPatientRecord = !!isShared;
      }
    });
    DataStore.save();
    DataStore.logAudit(
      "Laboratory Reports",
      isShared ? "Shared Report(s) to Patient Record" : "Removed Report(s) from Patient Record",
      `Updated sharing (${isShared}) for report(s): ${(resultIds || []).join(", ")}`
    );
    App.showToast("Patient Record Sharing Updated", isShared ? "Report is visible in patient chart." : "Report set to lab-only.", "success");
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderLabReportsTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  printClinicalReport() {
    // Inject clean print stylesheet so window.print() isolates #clinicalReportPrintable
    let styleEl = document.getElementById("medoraReportPrintStyle");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "medoraReportPrintStyle";
      styleEl.textContent = `
        @media print {
          body * { visibility: hidden !important; }
          #clinicalReportPrintable, #clinicalReportPrintable * { visibility: visible !important; }
          #modalOverlay { position: static !important; background: transparent !important; display: block !important; padding: 0 !important; }
          #modalBox { position: static !important; box-shadow: none !important; border: none !important; max-width: 100% !important; width: 100% !important; max-height: none !important; overflow: visible !important; }
          #modalBody { padding: 0 !important; overflow: visible !important; }
          #clinicalReportPrintable { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; border: none !important; padding: 12px !important; }
          .modal-header, .modal-footer, .no-print { display: none !important; }
        }
      `;
      document.head.appendChild(styleEl);
    }
    DataStore.logAudit("Laboratory Reports", "Printed Clinical Report", "Initiated browser clinical report print job");
    window.print();
  },

  _buildClinicalReportPdfSpec(resultsList, isCombined = false) {
    const first = resultsList[0];
    const patient = DataStore.getPatientById(first.patientId);
    const fac = this._getActiveFacilityObj();
    const firstOrder = this._getOrderById(first.orderId);
    const firstSample = this._getSampleByOrderId(first.orderId);
    const genTime = DataStore.nowTimestamp();

    const sections = resultsList.map((r) => {
      const ord = this._getOrderById(r.orderId);
      const smp = this._getSampleByOrderId(r.orderId);
      const rows = (r.analytes || []).map((a) => {
        const row = [a.name, String(a.value), a.unit || "—", a.refRange || "—", a.flag || "Normal"];
        row._critical = String(a.flag || "").toUpperCase().includes("CRITICAL");
        return row;
      });
      const notes = [];
      if (r.comments) notes.push(`Lab Comments: ${r.comments}`);
      if (r.digitalSignature) {
        notes.push(`Prototype Digital Signature: ${r.digitalSignature.signerName} (${r.digitalSignature.licenseNo}) | ${r.digitalSignature.signatureHash} | ${r.digitalSignature.signedAt}`);
      }
      return {
        heading: `${r.testName} (${r.id} / ${r.orderId})`,
        meta: [
          `Status: ${r.status} | Doctor: ${r.doctorName} | Entered: ${r.enteredBy || "Lab Staff"} (${r.enteredAt || "—"})`,
          `Sample: ${smp ? `${smp.id} / ${smp.barcode} (${smp.sampleType}) Collected ${smp.collectedAt || "—"}` : (ord && ord.sampleId ? ord.sampleId : "—")}`
        ],
        columns: [
          { label: "Analyte / Parameter", w: 1.8 },
          { label: "Result", w: 0.9 },
          { label: "Unit", w: 0.7 },
          { label: "Reference Range", w: 1.2 },
          { label: "Flag", w: 1.1 }
        ],
        rows,
        notes
      };
    });

    const sig = first.digitalSignature;
    return {
      facilityName: fac.name,
      subtitle: `${fac.accreditation || "CAP / ISO 15189"} | ${fac.code || "CLIA"} | ${fac.phone || ""}`,
      metaPairs: [
        ["Report Type", isCombined ? `Combined Clinical Report (${resultsList.length} Tests)` : "Individual Clinical Laboratory Report"],
        ["Report / Order ID", `${first.id} / ${first.orderId}`],
        ["Patient & MRN", `${first.patientName} (${patient ? patient.mrn : first.patientId})`],
        ["Ordering Doctor", first.doctorName],
        ["Sample Details", firstSample ? `${firstSample.barcode} (${firstSample.sampleType})` : (firstOrder && firstOrder.sampleId ? firstOrder.sampleId : "—")],
        ["Verification Status", first.status],
        ["Report Generated", genTime]
      ],
      sections,
      footerLines: [
        sig
          ? `Verified By (Demo Electronic Signature): ${sig.signerName} | License ${sig.licenseNo} | ${sig.signatureHash}`
          : "Preliminary / Unverified Report — Waiting for Pathologist Review & Approval",
        `Generated: ${genTime} | ${fac.address || ""}`
      ]
    };
  },

  downloadStandaloneReport(resultIds, isCombined = false) {
    const resultsList = (resultIds || []).map(id => this._getResultById(id)).filter(Boolean);
    if (resultsList.length === 0) return;

    const first = resultsList[0];
    const filename = isCombined
      ? `Medora_Combined_Lab_Report_${first.patientId}_${DataStore.todayDate()}.pdf`
      : `Medora_Lab_Report_${first.id}_${first.patientId}.pdf`;

    const spec = this._buildClinicalReportPdfSpec(resultsList, isCombined);
    PdfExport.downloadPdf(spec, filename);

    DataStore.logAudit("Laboratory Reports", "Downloaded Clinical PDF Report", `Exported genuine .pdf ${filename}`);
    App.showToast("PDF Downloaded", `${filename} downloaded directly.`, "success");
  },

  // -------------------------------------------------------------------------
  // TAB 2: LAB-P1-020 OPERATIONAL REPORTS (DELEGATED TO OpsAdminModule)
  // -------------------------------------------------------------------------

  _renderOpsReportsTab(container) {
    container.innerHTML = `<div id="opsReportsDelegationHost"></div>`;
    const host = container.querySelector("#opsReportsDelegationHost");
    if (window.OpsAdminModule && typeof OpsAdminModule.renderOperationalReports === "function") {
      OpsAdminModule.renderOperationalReports(host);
    } else {
      host.innerHTML = `
        <div class="portal-card">
          <div class="portal-card-body" style="padding:36px 24px; text-align:center;">
            <i data-lucide="bar-chart-3" style="width:28px; height:28px; color:var(--text-muted); margin-bottom:8px;"></i>
            <h3 style="margin-bottom:6px;">Operational Reports Module Unavailable</h3>
            <p class="secondary-info">Ensure <code>js/ops-admin.js</code> is loaded to render LAB-P1-020 Turnaround Time &amp; Operational Analytics.</p>
          </div>
        </div>
      `;
    }
  },

  // -------------------------------------------------------------------------
  // TAB 3: LAB-P1-013 LABORATORY TEST CATALOGUE
  // -------------------------------------------------------------------------

  _renderCatalogueTab(container) {
    const catalogue = DataStore.get().testCatalogue || [];
    const categories = Array.from(new Set(catalogue.map(t => t.category).filter(Boolean))).sort();
    const cf = this._catFilter;

    const filtered = catalogue.filter(t => {
      if (cf.category !== "all" && t.category !== cf.category) return false;
      if (cf.search) {
        const q = cf.search.toLowerCase();
        const analyteNames = (t.analytes || []).map(a => a.name).join(" ");
        const hay = `${t.id} ${t.code} ${t.name} ${t.category} ${t.sampleType} ${t.reportFormat} ${analyteNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const totalAnalytes = catalogue.reduce((acc, t) => acc + (t.analytes || []).length, 0);
    const avgPrice = catalogue.length
      ? Math.round(catalogue.reduce((acc, t) => acc + Number(t.price || 0), 0) / catalogue.length)
      : 0;

    container.innerHTML = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-icon-wrap"><i data-lucide="book-open"></i></div>
            <span class="kpi-status-indicator">Active Directory</span>
          </div>
          <div class="kpi-card-bottom">
            <span class="kpi-title">Configured Tests</span>
            <span class="kpi-value">${catalogue.length}</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-icon-wrap"><i data-lucide="folder-tree"></i></div>
            <span class="kpi-status-indicator">Disciplines</span>
          </div>
          <div class="kpi-card-bottom">
            <span class="kpi-title">Test Categories</span>
            <span class="kpi-value">${categories.length}</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-icon-wrap"><i data-lucide="sliders"></i></div>
            <span class="kpi-status-indicator">Ref &amp; Panic Limits</span>
          </div>
          <div class="kpi-card-bottom">
            <span class="kpi-title">Configured Analytes</span>
            <span class="kpi-value">${totalAnalytes}</span>
          </div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-icon-wrap"><i data-lucide="dollar-sign"></i></div>
            <span class="kpi-status-indicator">Standard Fee</span>
          </div>
          <div class="kpi-card-bottom">
            <span class="kpi-title">Avg Test Price</span>
            <span class="kpi-value">${DataStore.formatGHS(avgPrice)}</span>
          </div>
        </div>
      </div>

      <div class="lab-filter-bar" style="justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
          <input type="text" placeholder="Search test name, LOINC/CPT code, analyte, sample type..." value="${this._esc(cf.search)}"
                 style="min-width:260px; flex:1; max-width:420px;"
                 oninput="TestingResultsModule.setCatFilter('search', this.value)">
          <select onchange="TestingResultsModule.setCatFilter('category', this.value)">
            <option value="all" ${cf.category === "all" ? "selected" : ""}>All Categories (${categories.length})</option>
            ${categories.map(c => `<option value="${this._escAttr(c)}" ${cf.category === c ? "selected" : ""}>${this._esc(c)}</option>`).join("")}
          </select>
        </div>
        <button class="btn btn-primary btn-sm" onclick="TestingResultsModule.openCatalogueModal(null)">
          <i data-lucide="plus"></i> Add New Test
        </button>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="flask-round"></i>
            <span>Laboratory Test Catalogue (${filtered.length})</span>
          </div>
          <span class="secondary-info">LOINC/CPT codes, TAT SLAs, specimen requirements, and auto-flag analyte bounds</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Test Name &amp; Category</th>
                  <th>Test Codes (LOINC / CPT)</th>
                  <th>Price</th>
                  <th>Turnaround Time</th>
                  <th>Sample Type &amp; Format</th>
                  <th>Analyte Reference &amp; Critical Ranges</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr>
                    <td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">
                      No laboratory tests match your search criteria.
                    </td>
                  </tr>
                ` : filtered.map(t => `
                  <tr>
                    <td>
                      <div class="font-semibold">${this._esc(t.name)}</div>
                      <span class="badge-routine" style="margin-top:4px;">${this._esc(t.category)}</span>
                    </td>
                    <td>
                      <div class="mono-code font-semibold">${this._esc(t.code)}</div>
                      <div class="secondary-info mono-code">${this._esc(t.id)}</div>
                    </td>
                    <td class="mono-code font-semibold">${DataStore.formatGHS(t.price)}</td>
                    <td>
                      <span style="font-size:12px; font-weight:500;">${this._esc(t.tat)}</span>
                    </td>
                    <td>
                      <div style="font-size:12px; font-weight:500;">${this._esc(t.sampleType)}</div>
                      <div class="secondary-info">${this._esc(t.reportFormat)}</div>
                    </td>
                    <td style="min-width:250px;">
                      <div style="display:flex; flex-direction:column; gap:4px;">
                        ${(t.analytes || []).map(a => `
                          <div style="font-size:11px; padding:3px 7px; background:#F8F8F8; border:1px solid var(--border-subtle); border-radius:4px;">
                            <strong>${this._esc(a.name)}:</strong>
                            <span class="mono-code">${this._esc(this._formatRefRange(a))} ${this._esc(a.unit)}</span>
                            <span class="mono-code" style="color:var(--lab-critical-text); margin-left:4px;">
                              (Crit ${a.critLow >= 0 ? "<" + a.critLow + " / " : ""}>${this._esc(a.critHigh)})
                            </span>
                          </div>
                        `).join("")}
                      </div>
                    </td>
                    <td class="text-right">
                      <button class="btn btn-secondary btn-sm" onclick="TestingResultsModule.openCatalogueModal('${this._escAttr(t.id)}')">
                        <i data-lucide="pencil"></i> Edit Test
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  setCatFilter(key, val) {
    this._catFilter[key] = val;
    const body = document.getElementById("reportsCatalogueTabBody");
    if (body) {
      this._renderCatalogueTab(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  openCatalogueModal(testId = null) {
    const existing = testId ? this._getCatalogueItem(testId) : null;
    this._catModalAnalytes = existing && existing.analytes && existing.analytes.length
      ? JSON.parse(JSON.stringify(existing.analytes))
      : [{ name: "", unit: "", refMin: 0, refMax: 100, critLow: -1, critHigh: 200 }];

    const modalBox = document.getElementById("modalBox");
    if (modalBox) modalBox.style.maxWidth = "760px";

    const categories = ["Biochemistry", "Hematology", "Endocrinology", "Cardiology Biomarkers", "Microbiology", "Immunology", "Molecular Diagnostics"];

    const bodyHtml = `
      <div class="form-row">
        <div class="form-group">
          <label for="catNameInput">Test Name <span style="color:#DC2626;">*</span></label>
          <input id="catNameInput" type="text" class="form-control" value="${this._esc(existing ? existing.name : "")}" placeholder="e.g., Liver Function Panel (LFT)">
        </div>
        <div class="form-group">
          <label for="catCodeInput">Test Codes (LOINC / CPT) <span style="color:#DC2626;">*</span></label>
          <input id="catCodeInput" type="text" class="form-control mono-code" value="${this._esc(existing ? existing.code : "")}" placeholder="e.g., LOINC-24325-3 / CPT-80076">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="catCategoryInput">Test Category</label>
          <select id="catCategoryInput" class="form-select">
            ${categories.map(c => `<option value="${this._escAttr(c)}" ${existing && existing.category === c ? "selected" : ""}>${this._esc(c)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="catPriceInput">Test Price (USD)</label>
          <input id="catPriceInput" type="number" step="0.01" min="0" class="form-control mono-code" value="${existing ? Number(existing.price || 0) : 40}">
        </div>
        <div class="form-group">
          <label for="catTatInput">Turnaround Time (TAT)</label>
          <input id="catTatInput" type="text" class="form-control" value="${this._esc(existing ? existing.tat : "4 hrs")}" placeholder="e.g., 1 hr (STAT) / 4 hrs">
        </div>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="catSampleInput">Sample Type</label>
          <input id="catSampleInput" type="text" class="form-control" value="${this._esc(existing ? existing.sampleType : "Serum (SST Gold Top)")}" placeholder="e.g., Serum (SST Gold Top)">
        </div>
        <div class="form-group">
          <label for="catFormatInput">Report Format</label>
          <input id="catFormatInput" type="text" class="form-control" value="${this._esc(existing ? existing.reportFormat : "Structured Numeric + Reference Flags")}">
        </div>
      </div>

      <div style="border-top:1px solid var(--border-color); padding-top:12px; margin-top:6px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <label style="font-size:12.5px; font-weight:600;">Configured Analytes — Reference &amp; Critical Thresholds</label>
          <button type="button" class="btn btn-secondary btn-sm" onclick="TestingResultsModule._addCatModalAnalyteRow()">
            <i data-lucide="plus"></i> Add Analyte
          </button>
        </div>
        <div id="catModalAnalytesWrap">
          ${this._renderCatModalAnalyteRows()}
        </div>
        <div class="hint">Set <code>Crit Low</code> to <code>-1</code> if no lower critical threshold applies (e.g., hs-Troponin I).</div>
      </div>
    `;

    const footerHtml = `
      <button class="btn btn-secondary" onclick="TestingResultsModule.closeCatalogueModal()">Cancel</button>
      <button class="btn btn-primary" onclick="TestingResultsModule.saveCatalogueTest(${existing ? `'${this._escAttr(existing.id)}'` : "null"})">
        <i data-lucide="save"></i> ${existing ? "Save Catalogue Changes" : "Add Test to Catalogue"}
      </button>
    `;

    this._openModalSized(existing ? `Edit Catalogue Test — ${existing.id}` : "Add New Laboratory Test", bodyHtml, footerHtml, "760px");
  },

  _renderCatModalAnalyteRows() {
    return this._catModalAnalytes.map((a, idx) => `
      <div style="display:grid; grid-template-columns:2fr 0.9fr 0.8fr 0.8fr 0.8fr 0.8fr 32px; gap:6px; align-items:center; margin-bottom:6px;">
        <input type="text" class="form-control" style="height:32px; font-size:12px;" placeholder="Analyte Name"
               value="${this._esc(a.name)}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'name', this.value)">
        <input type="text" class="form-control mono-code" style="height:32px; font-size:11.5px;" placeholder="Unit"
               value="${this._esc(a.unit)}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'unit', this.value)">
        <input type="number" step="any" class="form-control mono-code" style="height:32px; font-size:11.5px;" placeholder="RefMin" title="Ref Min"
               value="${a.refMin}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'refMin', this.value)">
        <input type="number" step="any" class="form-control mono-code" style="height:32px; font-size:11.5px;" placeholder="RefMax" title="Ref Max"
               value="${a.refMax}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'refMax', this.value)">
        <input type="number" step="any" class="form-control mono-code" style="height:32px; font-size:11.5px;" placeholder="CritLo" title="Critical Low (-1 for none)"
               value="${a.critLow}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'critLow', this.value)">
        <input type="number" step="any" class="form-control mono-code" style="height:32px; font-size:11.5px;" placeholder="CritHi" title="Critical High"
               value="${a.critHigh}" oninput="TestingResultsModule._updateCatAnalyte(${idx}, 'critHigh', this.value)">
        <button type="button" class="btn btn-secondary btn-sm" style="padding:0; height:32px;" title="Remove"
                onclick="TestingResultsModule._removeCatModalAnalyteRow(${idx})">
          <i data-lucide="x"></i>
        </button>
      </div>
    `).join("");
  },

  _updateCatAnalyte(idx, field, val) {
    if (!this._catModalAnalytes[idx]) return;
    if (["refMin", "refMax", "critLow", "critHigh"].includes(field)) {
      this._catModalAnalytes[idx][field] = val === "" ? 0 : parseFloat(val);
    } else {
      this._catModalAnalytes[idx][field] = val;
    }
  },

  _addCatModalAnalyteRow() {
    this._catModalAnalytes.push({ name: "", unit: "", refMin: 0, refMax: 100, critLow: -1, critHigh: 200 });
    const wrap = document.getElementById("catModalAnalytesWrap");
    if (wrap) {
      wrap.innerHTML = this._renderCatModalAnalyteRows();
      if (window.lucide) lucide.createIcons();
    }
  },

  _removeCatModalAnalyteRow(idx) {
    if (this._catModalAnalytes.length <= 1) return;
    this._catModalAnalytes.splice(idx, 1);
    const wrap = document.getElementById("catModalAnalytesWrap");
    if (wrap) {
      wrap.innerHTML = this._renderCatModalAnalyteRows();
      if (window.lucide) lucide.createIcons();
    }
  },

  closeCatalogueModal() {
    const modalBox = document.getElementById("modalBox");
    if (modalBox) modalBox.style.maxWidth = "";
    App.closeModal();
  },

  saveCatalogueTest(existingId) {
    const name = (document.getElementById("catNameInput")?.value || "").trim();
    const code = (document.getElementById("catCodeInput")?.value || "").trim();
    const category = document.getElementById("catCategoryInput")?.value || "Biochemistry";
    const price = parseFloat(document.getElementById("catPriceInput")?.value || "0") || 0;
    const tat = (document.getElementById("catTatInput")?.value || "4 hrs").trim();
    const sampleType = (document.getElementById("catSampleInput")?.value || "Serum").trim();
    const reportFormat = (document.getElementById("catFormatInput")?.value || "Structured Numeric").trim();

    if (!name || !code) {
      App.showToast("Missing Required Fields", "Test Name and LOINC/CPT Code are required.", "warning");
      return;
    }

    const cleanAnalytes = this._catModalAnalytes
      .filter(a => (a.name || "").trim() !== "")
      .map(a => ({
        name: a.name.trim(),
        unit: (a.unit || "").trim(),
        refMin: Number.isNaN(parseFloat(a.refMin)) ? 0 : parseFloat(a.refMin),
        refMax: Number.isNaN(parseFloat(a.refMax)) ? 100 : parseFloat(a.refMax),
        critLow: Number.isNaN(parseFloat(a.critLow)) ? -1 : parseFloat(a.critLow),
        critHigh: Number.isNaN(parseFloat(a.critHigh)) ? 999 : parseFloat(a.critHigh)
      }));

    if (cleanAnalytes.length === 0) {
      App.showToast("Analyte Required", "Configure at least one named analyte for this test.", "warning");
      return;
    }

    const data = DataStore.get();
    data.testCatalogue = data.testCatalogue || [];

    if (existingId) {
      const target = data.testCatalogue.find(t => t.id === existingId);
      if (target) {
        const nextVer = (target.configVersion || 1) + 1;
        Object.assign(target, { code, name, category, price, tat, sampleType, reportFormat, analytes: cleanAnalytes, configVersion: nextVer, updatedAt: DataStore.nowTimestamp() });
        DataStore.save();
        DataStore.logAudit("Test Catalogue", "Updated Catalogue Test", `Updated ${existingId} (${name} · ${code}) to v${nextVer}; historical finalized reports preserved`);
        App.showToast("Catalogue Updated", `${name} saved (v${nextVer}). Finalized historical reports preserved.`, "success");
      }
    } else {
      const nextNum = String(data.testCatalogue.length + 1).padStart(2, "0");
      const newId = `CAT-${nextNum}`;
      data.testCatalogue.push({
        id: newId,
        code,
        name,
        category,
        price,
        tat,
        sampleType,
        reportFormat,
        analytes: cleanAnalytes
      });
      DataStore.save();
      DataStore.logAudit("Test Catalogue", "Added New Catalogue Test", `Added ${newId} (${name} · ${code}, $${price})`);
      App.showToast("Test Added to Catalogue", `${name} (${newId}) is now available for ordering.`, "success");
    }

    this.closeCatalogueModal();
    Navigation.refresh();
  }
};

window.TestingResultsModule = TestingResultsModule;
