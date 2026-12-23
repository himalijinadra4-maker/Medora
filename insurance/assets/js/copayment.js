/**
 * COPAYMENT.JS — INS-P1-006 Copayment Calculation Module
 * Main Page, 5-Step Calculation Workflow, View Calculation, Recalculate & Print Summary.
 */
const CopaymentModule = {
  records: [],
  mode: "list", // list | workflow | details | print
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterVisitType: "All",
  filterStatus: "All",
  filterDate: "all",
  sortField: "calculatedAt",
  sortDir: "desc",
  currentPage: 1,
  rowsPerPage: 8,

  step: 1,
  draft: null,
  activeRecord: null,

  loadRecords() {
    this.records = CopaymentData.getRecords();
  },

  render(container) {
    this.loadRecords();
    if (this.mode === "workflow" && this.draft) { this.renderWorkflow(container); return; }
    if (this.mode === "details" && this.activeRecord) { this.renderDetails(container); return; }
    if (this.mode === "print" && this.activeRecord) { this.renderPrintView(container); return; }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getStatusBadgeClass(status) {
    const slug = String(status || "draft").toLowerCase().replace(/\s+/g, "-");
    return `cop-${slug}`;
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const activeVersions = this.records.filter(r => r.calculationStatus !== "Superseded");
    const total = this.records.length;
    const pending = activeVersions.filter(r => ["Draft", "Pending Eligibility", "Pending Authorization", "Pending Review", "Provisional"].includes(r.calculationStatus)).length;
    const completed = activeVersions.filter(r => r.calculationStatus === "Completed").length;
    const totalPatientPayable = activeVersions.reduce((s, r) => s + (Number(r.patientPayable) || 0), 0);
    const totalInsurerPayable = activeVersions.reduce((s, r) => s + (Number(r.insurancePayable) || 0), 0);

    const providers = Array.from(new Set(this.records.map(r => r.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Copayment</h1>
          <p>Calculate patient responsibility and expected insurance coverage.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="CopaymentModule.startNew()">
            <i data-lucide="plus"></i>
            <span>+ Calculate Copayment</span>
          </button>
        </div>
      </div>

      <div class="cop-kpi-grid">
        <button type="button" class="cop-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="CopaymentModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Calculations</span><span class="kpi-icon"><i data-lucide="calculator"></i></span></div>
          <div class="kpi-value">${total}</div>
          <div class="kpi-sub">All saved versions</div>
        </button>
        <button type="button" class="cop-kpi-card kpi-pending ${this.activeCard === "Pending" ? "active" : ""}" onclick="CopaymentModule.onCardClick('Pending')">
          <div class="kpi-top"><span class="kpi-label">Pending Calculations</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="clock"></i></span></div>
          <div class="kpi-value">${pending}</div>
          <div class="kpi-sub">Draft / Provisional / Pending</div>
        </button>
        <button type="button" class="cop-kpi-card kpi-completed ${this.activeCard === "Completed" ? "active" : ""}" onclick="CopaymentModule.onCardClick('Completed')">
          <div class="kpi-top"><span class="kpi-label">Completed Calculations</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${completed}</div>
          <div class="kpi-sub">Active completed</div>
        </button>
        <div class="cop-kpi-card kpi-patient" style="cursor:default;">
          <div class="kpi-top"><span class="kpi-label">Est. Patient Responsibility</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="user"></i></span></div>
          <div class="kpi-value" style="font-size:18px;">${CopaymentEngine.formatINR2(totalPatientPayable)}</div>
          <div class="kpi-sub">Excludes superseded versions</div>
        </div>
        <div class="cop-kpi-card kpi-insurer" style="cursor:default;">
          <div class="kpi-top"><span class="kpi-label">Est. Insurance Payable</span><span class="kpi-icon" style="background:#F0F9FF;color:#0284C7;"><i data-lucide="building-2"></i></span></div>
          <div class="kpi-value" style="font-size:18px;">${CopaymentEngine.formatINR2(totalInsurerPayable)}</div>
          <div class="kpi-sub">Estimated insurer liability</div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="cop-filter-grid">
            <input type="text" id="copSearchInput" class="ins-input" placeholder="Search Calc ID, Patient, MRN, Visit ID, Policy, Auth No..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="copProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="copVisitTypeFilter" class="ins-select">
              <option value="All">All Visit Types</option>
              <option value="OPD" ${this.filterVisitType === "OPD" ? "selected" : ""}>OPD</option>
              <option value="IPD" ${this.filterVisitType === "IPD" ? "selected" : ""}>IPD</option>
              <option value="Day Care" ${this.filterVisitType === "Day Care" ? "selected" : ""}>Day Care</option>
            </select>
            <select id="copStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              ${["Draft", "Pending Eligibility", "Pending Authorization", "Pending Review", "Provisional", "Completed", "Superseded"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="copDateFilter" class="ins-select">
              <option value="all" ${this.filterDate === "all" ? "selected" : ""}>All Dates</option>
              <option value="today" ${this.filterDate === "today" ? "selected" : ""}>Today</option>
              <option value="last7" ${this.filterDate === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.filterDate === "last30" ? "selected" : ""}>Last 30 Days</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="CopaymentModule.clearFilters()">Clear Filters</button>
          </div>
          <div class="table-meta-row">
            <span id="copMatchLabel">Showing 0 calculations</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Rows per page:</span>
              <select id="copRowsSelect" class="ins-select" style="width:72px; height:29px;">
                <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5</option>
                <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8</option>
                <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15</option>
              </select>
            </div>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th class="sortable" data-copsort="calculationId">Calculation ID</th>
                <th class="sortable" data-copsort="patientName">Patient Name</th>
                <th class="sortable" data-copsort="patientId">Patient ID</th>
                <th>Visit ID</th>
                <th class="sortable" data-copsort="insuranceProvider">Insurance Provider</th>
                <th class="sortable num" data-copsort="totalServiceCost">Total Service Cost</th>
                <th class="sortable num" data-copsort="patientPayable">Patient Payable</th>
                <th class="sortable num" data-copsort="insurancePayable">Insurance Payable</th>
                <th class="sortable" data-copsort="calculatedAt">Calc Date</th>
                <th class="sortable" data-copsort="calculationStatus">Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="copTableBody"></tbody>
          </table>
        </div>
        <div id="copEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="copPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("copSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("copProviderFilter")?.value || "All";
      this.filterVisitType = document.getElementById("copVisitTypeFilter")?.value || "All";
      this.filterStatus = document.getElementById("copStatusFilter")?.value || "All";
      this.filterDate = document.getElementById("copDateFilter")?.value || "all";
      this.activeCard = this.filterStatus;
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("copSearchInput")?.addEventListener("input", sync);
    ["copProviderFilter", "copVisitTypeFilter", "copStatusFilter", "copDateFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
    document.getElementById("copRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });
    document.querySelectorAll("th[data-copsort]").forEach(th => {
      th.addEventListener("click", () => {
        const field = th.getAttribute("data-copsort");
        if (this.sortField === field) this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
        else { this.sortField = field; this.sortDir = "asc"; }
        this.renderTable();
      });
    });
  },

  refresh() {
    this.loadRecords();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Copayment calculations refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  onCardClick(key) {
    this.activeCard = key;
    this.filterStatus = key === "Pending" ? "All" : key;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeCard = "All";
    this.searchText = "";
    this.filterProvider = "All";
    this.filterVisitType = "All";
    this.filterStatus = "All";
    this.filterDate = "all";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const q = this.searchText.toLowerCase();

    const filtered = this.records.filter(r => {
      if (this.activeCard === "Pending" && !["Draft", "Pending Eligibility", "Pending Authorization", "Pending Review", "Provisional"].includes(r.calculationStatus)) return false;
      if (this.filterStatus !== "All" && r.calculationStatus !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && r.insuranceProvider !== this.filterProvider) return false;
      if (this.filterVisitType !== "All" && r.visitType !== this.filterVisitType) return false;
      if (this.filterDate !== "all" && r.calculatedAt) {
        const d = new Date(r.calculatedAt + "T00:00:00");
        if (this.filterDate === "today" && r.calculatedAt !== Utils.getRelativeDateISO(0)) return false;
        if (this.filterDate === "last7") { const c = new Date(today); c.setDate(c.getDate() - 6); if (d < c) return false; }
        if (this.filterDate === "last30") { const c = new Date(today); c.setDate(c.getDate() - 29); if (d < c) return false; }
      }
      if (q) {
        const hay = `${r.calculationId} ${r.patientName} ${r.patientId} ${r.visitId} ${r.policyId} ${r.insuranceProvider} ${r.authorizationNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let va = a[this.sortField]; let vb = b[this.sortField];
      if (["totalServiceCost", "patientPayable", "insurancePayable"].includes(this.sortField)) {
        return this.sortDir === "asc" ? va - vb : vb - va;
      }
      va = String(va || "").toLowerCase(); vb = String(vb || "").toLowerCase();
      if (va < vb) return this.sortDir === "asc" ? -1 : 1;
      if (va > vb) return this.sortDir === "asc" ? 1 : -1;
      return 0;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const startIdx = (this.currentPage - 1) * this.rowsPerPage;
    const rows = filtered.slice(startIdx, startIdx + this.rowsPerPage);

    document.getElementById("copMatchLabel").textContent = `Showing ${total} matching calculation${total === 1 ? "" : "s"}`;
    const tbody = document.getElementById("copTableBody");
    const emptyEl = document.getElementById("copEmptyState");
    const pagEl = document.getElementById("copPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="calculator"></i><h4>No matching copayment calculations</h4><p style="font-size:12px;">Adjust filters or click + Calculate Copayment.</p>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(r => `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.calculationId)} <span class="type-badge">v${r.calculationVersion}</span></td>
          <td style="font-weight:600;">${Utils.escapeHtml(r.patientName)}</td>
          <td class="font-mono">${Utils.escapeHtml(r.patientId)}</td>
          <td class="font-mono">${Utils.escapeHtml(r.visitId)}</td>
          <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
          <td class="num">${CopaymentEngine.formatINR2(r.totalServiceCost)}</td>
          <td class="num" style="font-weight:700; color:#92400E;">${CopaymentEngine.formatINR2(r.patientPayable)}</td>
          <td class="num" style="font-weight:700; color:#075985;">${CopaymentEngine.formatINR2(r.insurancePayable)}</td>
          <td>${Utils.formatDate(r.calculatedAt)}</td>
          <td><span class="cop-badge ${this.getStatusBadgeClass(r.calculationStatus)}">${Utils.escapeHtml(r.calculationStatus)}</span></td>
          <td>
            <div style="display:flex; gap:5px;">
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="CopaymentModule.openView('${Utils.escapeHtml(r.calculationId)}', 'details')">View</button>
              ${["Draft", "Pending Eligibility", "Pending Authorization", "Pending Review", "Provisional"].includes(r.calculationStatus)
                ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="CopaymentModule.continueCalc('${Utils.escapeHtml(r.calculationId)}')">Continue</button>`
                : (r.calculationStatus === "Completed" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="CopaymentModule.recalculate('${Utils.escapeHtml(r.calculationId)}')">Recalculate</button>` : "")
              }
              <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="CopaymentModule.openView('${Utils.escapeHtml(r.calculationId)}', 'print')">Print</button>
            </div>
          </td>
        </tr>
      `).join("");

      pagEl.innerHTML = `
        <span>Showing ${startIdx + 1}–${startIdx + rows.length} of ${total} calculations</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="CopaymentModule.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="CopaymentModule.goToPage(${p})">${p}</button>`).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="CopaymentModule.goToPage(${this.currentPage + 1})">Next</button>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  },

  goToPage(p) { this.currentPage = p; this.renderTable(); },

  // =========================================================================
  // 5-STEP CALCULATION WORKFLOW
  // =========================================================================
  buildDraft(patient = null, policyNum = null) {
    const p = patient || null;
    const allPols = p ? EligibilityData.getAllPolicies().filter(pl => pl.patientId === p.patientId) : [];
    const pol = policyNum ? (allPols.find(pl => pl.policyNumber === policyNum) || allPols[0]) : (allPols[0] || null);
    const elg = p ? EligibilityData.getInitialRecords().find(e => e.patientId === p.patientId) : null;
    const auth = (p && pol) ? PreAuthData.getRequests().find(a => a.patientId === p.patientId && a.policyId === pol.policyNumber && a.status !== "Cancelled") : null;

    const charges = auth && auth.costBreakdown
      ? [
          { name: auth.treatmentDetails, category: "Surgical Procedure", quantity: 1, unitPrice: (auth.costBreakdown.procedure || 0) + (auth.costBreakdown.doctor || 0), coverageStatus: "Covered", chargeType: "Estimated" },
          { name: "Room & Nursing Charges", category: "Room Charges", quantity: 1, unitPrice: (auth.costBreakdown.room || 0) + (auth.costBreakdown.nursing || 0), coverageStatus: "Covered", chargeType: "Estimated" },
          { name: "Diagnostics & Medications", category: "Diagnostic Tests", quantity: 1, unitPrice: (auth.costBreakdown.diagnostic || 0) + (auth.costBreakdown.medication || 0) + (auth.costBreakdown.consultation || 0) + (auth.costBreakdown.other || 0), coverageStatus: "Covered", chargeType: "Estimated" }
        ]
      : (p ? [{ name: p.requestedService, category: "Surgical Procedure", quantity: 1, unitPrice: p.estimatedCost, coverageStatus: "Covered", chargeType: "Estimated" }] : []);

    return {
      editingId: null,
      supersedesId: null,
      version: 1,
      searchQuery: "",
      patient: p,
      patientPolicies: allPols,
      policy: pol,
      eligibility: elg,
      preAuth: auth,
      serviceCharges: charges.filter(c => c.unitPrice > 0 || charges.length === 1),
      remainingDeductible: pol ? pol.deductible : 0,
      fixedCopayment: 0,
      copaymentPct: pol ? pol.copayPercent : 0,
      coinsurancePct: 0,
      applyBothCopayAndCoinsurance: false,
      subLimit: pol ? pol.subLimit : 0,
      remarks: ""
    };
  },

  startNew() {
    this.draft = this.buildDraft(null);
    this.step = 1;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  continueCalc(calcId) {
    const rec = this.records.find(r => r.calculationId === calcId);
    if (!rec) return;
    const pt = EligibilityData.patients.find(p => p.patientId === rec.patientId) || EligibilityData.patients[0];
    this.draft = this.buildDraft(pt, rec.policyId);
    this.draft.editingId = rec.calculationId;
    this.draft.version = rec.calculationVersion;
    this.draft.serviceCharges = JSON.parse(JSON.stringify(rec.serviceCharges));
    this.draft.remainingDeductible = rec.remainingDeductible;
    this.draft.fixedCopayment = rec.fixedCopayment;
    this.draft.copaymentPct = rec.percentageCopayment;
    this.draft.coinsurancePct = rec.coinsurancePercentage;
    this.draft.remarks = rec.remarks || "";
    this.step = 3;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  recalculate(calcId) {
    const rec = this.records.find(r => r.calculationId === calcId);
    if (!rec) return;
    const pt = EligibilityData.patients.find(p => p.patientId === rec.patientId) || EligibilityData.patients[0];
    this.draft = this.buildDraft(pt, rec.policyId);
    this.draft.supersedesId = rec.calculationId;
    this.draft.version = rec.calculationVersion + 1;
    this.draft.serviceCharges = JSON.parse(JSON.stringify(rec.serviceCharges));
    this.draft.remarks = `Recalculated from ${rec.calculationId} (v${rec.calculationVersion}).`;
    this.step = 3;
    this.mode = "workflow";
    Utils.showToast(`Recalculating ${rec.calculationId} as v${this.draft.version}.`, "info");
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.draft = null;
    this.activeRecord = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  runEngine() {
    const pol = this.draft.policy;
    const auth = this.draft.preAuth;
    const hasApprovedAuth = auth && (auth.status === "Approved" || auth.status === "Partially Approved");
    return CopaymentEngine.calculate({
      serviceCharges: this.draft.serviceCharges,
      availableCoverage: pol ? pol.availableCoverage : 0,
      remainingDeductible: this.draft.remainingDeductible,
      fixedCopayment: this.draft.fixedCopayment,
      copaymentPct: this.draft.copaymentPct,
      coinsurancePct: this.draft.coinsurancePct,
      applyBothCopayAndCoinsurance: this.draft.applyBothCopayAndCoinsurance,
      subLimit: this.draft.subLimit,
      hasAuthLimit: hasApprovedAuth,
      approvedAuthLimit: hasApprovedAuth ? auth.approvedAmount : 0
    });
  },

  renderWorkflow(container) {
    const steps = ["Patient & Insurance", "Eligibility & Auth", "Service Charges", "Policy Cost-Sharing", "Calculation Summary"];
    let body = "";
    if (this.step === 1) body = this.renderStep1();
    else if (this.step === 2) body = this.renderStep2();
    else if (this.step === 3) body = this.renderStep3();
    else if (this.step === 4) body = this.renderStep4();
    else if (this.step === 5) body = this.renderStep5();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Copayment Calculation ${this.draft.supersedesId ? `(Recalculation v${this.draft.version})` : ""}</h1>
          <p>Calculate patient responsibility and estimated insurer liability.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.backToList()">&larr; Back to Copayment</button>
        </div>
      </div>

      <div class="elig-stepper" style="grid-template-columns:repeat(5, minmax(0, 1fr));">
        ${steps.map((lbl, i) => {
          const n = i + 1;
          const cls = n === this.step ? "active" : (n < this.step ? "done" : "");
          return `<div class="elig-step-item ${cls}"><span class="elig-step-num">${n}</span><span>${lbl}</span></div>`;
        }).join("")}
      </div>

      <div class="ins-card">
        ${body}
        <div class="elig-actions-bar">
          <div class="elig-actions-group">
            ${this.step > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.prevStep()">&larr; Back</button>` : ""}
            <button type="button" class="ins-btn ins-btn-ghost" onclick="CopaymentModule.backToList()">Cancel</button>
          </div>
          <div class="elig-actions-group">
            ${this.draft.patient ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.saveCalculation('Draft')">Save Draft</button>` : ""}
            ${this.step < 5
              ? `<button type="button" class="ins-btn ins-btn-primary" onclick="CopaymentModule.nextStep()">Next &rarr;</button>`
              : `<button type="button" class="ins-btn ins-btn-primary" onclick="CopaymentModule.saveCalculation('Auto')">Save Calculation</button>`
            }
          </div>
        </div>
      </div>
    `;
    this.bindStepEvents();
    if (window.lucide) lucide.createIcons();
  },

  renderStep1() {
    const q = (this.draft.searchQuery || "").toLowerCase();
    const matches = EligibilityData.patients.filter(p => !q || `${p.patientId} ${p.fullName} ${p.mobile} ${p.visitId}`.toLowerCase().includes(q));
    const p = this.draft.patient;
    const pol = this.draft.policy;

    return `
      <div class="elig-section-title">Step 1: Patient &amp; Insurance Selection</div>
      <div class="ins-form-group" style="max-width:480px;">
        <label class="ins-label" for="copWfSearch">Search by Patient Name, ID / MRN, Mobile, or Visit ID</label>
        <input type="text" id="copWfSearch" class="ins-input" placeholder="e.g. PAT-8841, Rajesh Sharma, VST-2026-4101" value="${Utils.escapeHtml(this.draft.searchQuery)}">
      </div>
      <div style="max-height:190px; overflow-y:auto; margin-bottom:14px;">
        ${matches.map(pt => `
          <div class="elig-patient-card ${p && p.patientId === pt.patientId ? "selected" : ""}" onclick="CopaymentModule.selectPatient('${pt.patientId}')">
            <div>
              <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(pt.fullName)} <span class="font-mono" style="color:#6B7280;">(${Utils.escapeHtml(pt.patientId)})</span></div>
              <div style="font-size:11.5px; color:#6B7280;">Visit: ${Utils.escapeHtml(pt.visitId)} (${Utils.escapeHtml(pt.visitType)}) &bull; ${Utils.escapeHtml(pt.department)}</div>
            </div>
            <span class="type-badge">${Utils.escapeHtml(pt.priority)}</span>
          </div>
        `).join("")}
      </div>

      ${p && pol ? `
        ${this.draft.patientPolicies.length > 1 ? `
          <div class="pol-multi-bar">
            <span style="font-size:12px; font-weight:600;">Select Insurance Policy (Balances are not combined):</span>
            <div class="pol-switcher-pills">
              ${this.draft.patientPolicies.map(pl => `<button type="button" class="pol-switch-pill ${pl.policyNumber === pol.policyNumber ? "active" : ""}" onclick="CopaymentModule.selectPolicy('${pl.policyNumber}')">${Utils.escapeHtml(pl.policyNumber)} (${Utils.escapeHtml(pl.provider)})</button>`).join("")}
            </div>
          </div>
        ` : ""}
        <div class="elig-grid-3">
          <div class="drawer-section">
            <div class="drawer-section-title">Patient Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.fullName)}</div></div>
              <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.patientId)}</div></div>
              <div><div class="detail-kv-label">Visit ID / Type</div><div class="detail-kv-val">${Utils.escapeHtml(p.visitId)} (${Utils.escapeHtml(p.visitType)})</div></div>
              <div><div class="detail-kv-label">Department</div><div class="detail-kv-val">${Utils.escapeHtml(p.department)}</div></div>
            </div>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title">Insurance Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(pol.provider)}</div></div>
              <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.policyNumber)}</div></div>
              <div><div class="detail-kv-label">Policy Type</div><div class="detail-kv-val">${Utils.escapeHtml(pol.policyType)}</div></div>
              <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${Utils.escapeHtml(pol.policyStatus)}</div></div>
            </div>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title">Coverage Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Sum Insured</div><div class="detail-kv-val">${Utils.formatINR(pol.sumInsured)}</div></div>
              <div><div class="detail-kv-label">Available Balance</div><div class="detail-kv-val">${Utils.formatINR(pol.availableCoverage)}</div></div>
              <div><div class="detail-kv-label">Deductible</div><div class="detail-kv-val">${Utils.formatINR(pol.deductible)}</div></div>
              <div><div class="detail-kv-label">Copay / Sub-limit</div><div class="detail-kv-val">${pol.copayPercent}% / ${pol.subLimit > 0 ? Utils.formatINR(pol.subLimit) : "None"}</div></div>
            </div>
          </div>
        </div>
      ` : ""}
    `;
  },

  selectPatient(patientId) {
    const pt = EligibilityData.patients.find(p => p.patientId === patientId);
    if (!pt) return;
    const q = this.draft.searchQuery;
    this.draft = this.buildDraft(pt);
    this.draft.searchQuery = q;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  selectPolicy(policyNum) {
    const q = this.draft.searchQuery;
    this.draft = this.buildDraft(this.draft.patient, policyNum);
    this.draft.searchQuery = q;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep2() {
    const elg = this.draft.eligibility;
    const auth = this.draft.preAuth;
    const pol = this.draft.policy;
    const p = this.draft.patient;

    return `
      <div class="elig-section-title">Step 2: Eligibility &amp; Pre-Authorization Review</div>
      ${p.priority === "Emergency" ? `<div class="elig-banner elig-banner-danger"><i data-lucide="siren"></i><span><strong>Emergency – Insurance Verification May Follow.</strong> Provisional financial estimates allowed.</span></div>` : ""}
      ${!elg || elg.eligibilityStatus === "Pending Verification" ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span><strong>Eligibility Verification Required:</strong> Complete verification before finalizing non-emergency calculation.</span></div>` : ""}

      <div class="elig-grid-2">
        <div class="drawer-section">
          <div class="drawer-section-title">Eligibility Verification</div>
          <div class="elig-grid-2" style="margin-bottom:10px;">
            <div><div class="detail-kv-label">Verification ID</div><div class="detail-kv-val font-mono">${elg ? Utils.escapeHtml(elg.verificationId) : "Not Verified"}</div></div>
            <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${elg ? Utils.escapeHtml(elg.eligibilityStatus) : "Pending"}</div></div>
            <div><div class="detail-kv-label">Verification Date</div><div class="detail-kv-val">${elg ? Utils.formatDate(elg.verificationDate) : "—"}</div></div>
            <div><div class="detail-kv-label">Pre-Auth Required</div><div class="detail-kv-val">${pol.preAuthRequired ? "Yes" : "No"}</div></div>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EligibilityModule.startFromPolicy('${Utils.escapeHtml(p.patientId)}', '${Utils.escapeHtml(pol.policyNumber)}')">Verify Eligibility</button>
            <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(p.patientId)}', '${Utils.escapeHtml(pol.policyNumber)}'); AppLayout.navigate('policy');">View Policy</button>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Pre-Authorization Information</div>
          ${!pol.preAuthRequired
            ? `<p style="font-size:12.5px; color:#166534; font-weight:600;">Pre-Authorization Not Required</p>`
            : (auth ? `
              <div class="elig-grid-2" style="margin-bottom:10px;">
                <div><div class="detail-kv-label">Request ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(auth.requestId)}</div></div>
                <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${Utils.escapeHtml(auth.status)}</div></div>
                <div><div class="detail-kv-label">Auth Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(auth.insurerAuthorizationNumber || "Pending")}</div></div>
                <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${auth.approvedAmount > 0 ? Utils.formatINR(auth.approvedAmount) : "Pending"}</div></div>
              </div>
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthStatusModule.viewStatus('${Utils.escapeHtml(auth.requestId)}'); AppLayout.navigate('preauth-status');">Track Approval</button>
            ` : `
              <p style="font-size:12.5px; color:#92400E; margin-bottom:10px;">No pre-authorization request found. Provisional calculation allowed.</p>
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthModule.startNew(); AppLayout.navigate('preauth');">Request Pre-Approval</button>
            `)
          }
        </div>
      </div>
    `;
  },

  renderStep3() {
    return `
      <div class="elig-section-title" style="display:flex; justify-content:space-between; align-items:center;">
        <span>Step 3: Service Charges</span>
        <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="CopaymentModule.openServiceModal()">+ Add Service</button>
      </div>
      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px;">
        <table class="ins-table" style="min-width:780px;">
          <thead>
            <tr>
              <th>Service Name</th>
              <th>Category</th>
              <th>Type</th>
              <th class="num">Qty</th>
              <th class="num">Unit Price</th>
              <th class="num">Total Amount</th>
              <th>Coverage</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${this.draft.serviceCharges.map((sc, idx) => `
              <tr>
                <td style="font-weight:600;">${Utils.escapeHtml(sc.name)}</td>
                <td>${Utils.escapeHtml(sc.category)}</td>
                <td><span class="type-badge">${Utils.escapeHtml(sc.chargeType || "Estimated")}</span></td>
                <td class="num">${sc.quantity}</td>
                <td class="num">${CopaymentEngine.formatINR2(sc.unitPrice)}</td>
                <td class="num" style="font-weight:600;">${CopaymentEngine.formatINR2(sc.quantity * sc.unitPrice)}</td>
                <td><span class="type-badge">${Utils.escapeHtml(sc.coverageStatus)}</span></td>
                <td>
                  <div style="display:flex; gap:5px;">
                    <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="CopaymentModule.openServiceModal(${idx})">Edit</button>
                    <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" style="color:#DC2626;" onclick="CopaymentModule.removeService(${idx})">Remove</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  openServiceModal(idx = null) {
    const sc = idx !== null ? this.draft.serviceCharges[idx] : { name: "", category: "Consultation", quantity: 1, unitPrice: 0, coverageStatus: "Covered", chargeType: "Estimated" };
    AppLayout.openModal(
      idx !== null ? "Edit Service Charge" : "Add Service Charge",
      `
        <div class="ins-form-group"><label class="ins-label" for="scName">Service Name</label><input type="text" id="scName" class="ins-input" value="${Utils.escapeHtml(sc.name)}"></div>
        <div class="elig-grid-2">
          <div class="ins-form-group">
            <label class="ins-label" for="scCat">Category</label>
            <select id="scCat" class="ins-select">
              ${["Consultation", "Room Charges", "Doctor Charges", "Surgical Procedure", "Diagnostic Tests", "Medication", "Nursing Charges", "ICU Charges", "Medical Equipment", "Other Charges"].map(c => `<option value="${c}" ${sc.category === c ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div class="ins-form-group">
            <label class="ins-label" for="scCov">Coverage Status</label>
            <select id="scCov" class="ins-select">
              <option value="Covered" ${sc.coverageStatus === "Covered" ? "selected" : ""}>Covered</option>
              <option value="Not Covered" ${sc.coverageStatus === "Not Covered" ? "selected" : ""}>Not Covered</option>
            </select>
          </div>
          <div class="ins-form-group"><label class="ins-label" for="scQty">Quantity</label><input type="number" id="scQty" class="ins-input" min="1" value="${sc.quantity}"></div>
          <div class="ins-form-group"><label class="ins-label" for="scPrice">Unit Price (₹)</label><input type="number" id="scPrice" class="ins-input" min="0" value="${sc.unitPrice}"></div>
        </div>
        <div class="ins-form-group" style="margin-bottom:0;">
          <label class="ins-label" for="scType">Charge Classification</label>
          <select id="scType" class="ins-select">
            <option value="Estimated" ${sc.chargeType === "Estimated" ? "selected" : ""}>Estimated Service Charge</option>
            <option value="Confirmed" ${sc.chargeType === "Confirmed" ? "selected" : ""}>Confirmed Service Charge</option>
          </select>
        </div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="CopaymentModule.saveServiceItem(${idx})">Save</button>`
    );
  },

  saveServiceItem(idx) {
    const name = (document.getElementById("scName")?.value || "").trim();
    const qty = Number(document.getElementById("scQty")?.value);
    const price = Number(document.getElementById("scPrice")?.value);
    if (!name || qty <= 0 || price < 0) {
      Utils.showToast("Valid service name, quantity > 0, and non-negative price required.", "error");
      return;
    }
    const item = {
      name,
      category: document.getElementById("scCat").value,
      coverageStatus: document.getElementById("scCov").value,
      quantity: qty,
      unitPrice: price,
      chargeType: document.getElementById("scType").value
    };
    if (idx !== null) this.draft.serviceCharges[idx] = item;
    else this.draft.serviceCharges.push(item);
    AppLayout.closeModal();
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  removeService(idx) {
    this.draft.serviceCharges.splice(idx, 1);
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep4() {
    const pol = this.draft.policy;
    return `
      <div class="elig-section-title">Step 4: Policy Cost-Sharing Rules</div>
      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div><label class="ins-label" for="csDed">Remaining Deductible (₹)</label><input type="number" id="csDed" class="ins-input" min="0" value="${this.draft.remainingDeductible}"></div>
        <div><label class="ins-label" for="csFixed">Fixed Copayment (₹)</label><input type="number" id="csFixed" class="ins-input" min="0" value="${this.draft.fixedCopayment}"></div>
        <div><label class="ins-label" for="csPct">Percentage Copayment (%)</label><input type="number" id="csPct" class="ins-input" min="0" max="100" value="${this.draft.copaymentPct}"></div>
        <div><label class="ins-label" for="csCoins">Co-insurance (%)</label><input type="number" id="csCoins" class="ins-input" min="0" max="100" value="${this.draft.coinsurancePct}"></div>
        <div><label class="ins-label" for="csSub">Procedure / Policy Sub-limit (₹, 0 = None)</label><input type="number" id="csSub" class="ins-input" min="0" value="${this.draft.subLimit}"></div>
        <div style="display:flex; align-items:end; padding-bottom:6px;">
          <label class="ins-checkbox-label"><input type="checkbox" id="csBoth" ${this.draft.applyBothCopayAndCoinsurance ? "checked" : ""}><span>Policy explicitly requires both Copay % &amp; Co-insurance %</span></label>
        </div>
      </div>

      <div class="drawer-section">
        <div class="drawer-section-title">Applicable Policy Coverage Restrictions</div>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Room Rent Limit</div><div class="detail-kv-val">${Utils.escapeHtml(pol.roomRentLimit)}</div></div>
          <div><div class="detail-kv-label">Available Policy Coverage</div><div class="detail-kv-val">${Utils.formatINR(pol.availableCoverage)}</div></div>
          <div><div class="detail-kv-label">Network Restrictions</div><div class="detail-kv-val">${Utils.escapeHtml(pol.networkRestrictions)}</div></div>
        </div>
      </div>
    `;
  },

  renderStep5() {
    const res = this.runEngine();
    const rows = [
      ["Total Service Charges", "Sum of all service items", res.totalServiceCost, "—"],
      ["Non-Covered Charges", "Excluded items", res.nonCoveredAmount, "Patient"],
      ["Deductible Applied", "Remaining annual deductible", res.deductibleApplied, "Patient"],
      ["Fixed Copayment", "Per-visit / service fixed copay", res.fixedCopaymentApplied, "Patient"],
      ["Percentage Copayment", `${this.draft.copaymentPct}% on eligible balance`, res.percentageCopaymentAmount, "Patient"],
      ["Co-insurance Amount", `${this.draft.coinsurancePct}% patient share`, res.coinsuranceAmount, "Patient"],
      ["Sub-limit / Auth Shortfall", "Unresolved coverage/auth difference", res.unresolvedAmount, "Pending Determination"],
      ["Final Estimated Patient Responsibility", "Non-covered + Cost-sharing", res.patientPayable, "Patient"],
      ["Final Estimated Insurance Payable", "Net insurer liability", res.insurancePayable, "Insurance Provider"]
    ].filter(r => r[2] > 0 || r[0].startsWith("Total") || r[0].startsWith("Final"));

    return `
      <div class="elig-section-title">Step 5: Calculation Summary</div>
      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Total Service Cost</div><div class="fin-amount">${CopaymentEngine.formatINR2(res.totalServiceCost)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Estimated Patient Payable</div><div class="fin-amount">${CopaymentEngine.formatINR2(res.patientPayable)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Estimated Insurance Payable</div><div class="fin-amount">${CopaymentEngine.formatINR2(res.insurancePayable)}</div></div>
      </div>

      ${res.unresolvedAmount > 0 ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span><strong>Unresolved Amount (${CopaymentEngine.formatINR2(res.unresolvedAmount)}):</strong> Shortfall from sub-limit, coverage balance, or authorization limit is tracked separately and not automatically charged to the patient.</span></div>` : ""}

      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px;">
        <table class="ins-table" style="min-width:640px;">
          <thead><tr><th>Description</th><th>Calculation Rule</th><th class="num">Amount</th><th>Responsible Party</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td style="font-weight:${r[0].startsWith("Final") ? "700" : "500"};">${Utils.escapeHtml(r[0])}</td>
                <td>${Utils.escapeHtml(r[1])}</td>
                <td class="num" style="font-weight:700;">${CopaymentEngine.formatINR2(r[2])}</td>
                <td><span class="type-badge">${Utils.escapeHtml(r[3])}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="ins-form-group" style="margin-bottom:0;">
        <label class="ins-label" for="copRemarks">Officer Remarks</label>
        <input type="text" id="copRemarks" class="ins-input" placeholder="Enter billing notes or clarifications..." value="${Utils.escapeHtml(this.draft.remarks)}">
      </div>
    `;
  },

  bindStepEvents() {
    if (this.step === 1) {
      document.getElementById("copWfSearch")?.addEventListener("input", (e) => {
        this.draft.searchQuery = e.target.value;
        this.renderWorkflow(AppLayout.getModuleContainer());
        const inp = document.getElementById("copWfSearch");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
    } else if (this.step === 4) {
      const bindN = (id, key) => {
        document.getElementById(id)?.addEventListener("input", (e) => { this.draft[key] = Math.max(0, Number(e.target.value) || 0); });
      };
      bindN("csDed", "remainingDeductible"); bindN("csFixed", "fixedCopayment"); bindN("csPct", "copaymentPct");
      bindN("csCoins", "coinsurancePct"); bindN("csSub", "subLimit");
      document.getElementById("csBoth")?.addEventListener("change", (e) => { this.draft.applyBothCopayAndCoinsurance = e.target.checked; });
    } else if (this.step === 5) {
      document.getElementById("copRemarks")?.addEventListener("input", (e) => { this.draft.remarks = e.target.value; });
    }
  },

  nextStep() {
    if (this.step === 1 && !this.draft.patient) { Utils.showToast("Please select a patient first.", "error"); return; }
    if (this.step === 4) {
      const errs = CopaymentEngine.validateInputs({
        serviceCharges: this.draft.serviceCharges,
        remainingDeductible: this.draft.remainingDeductible,
        copaymentPct: this.draft.copaymentPct,
        coinsurancePct: this.draft.coinsurancePct
      });
      if (errs.length) { Utils.showToast(errs[0], "error"); return; }
    }
    if (this.step < 5) { this.step++; this.renderWorkflow(AppLayout.getModuleContainer()); }
  },

  prevStep() { if (this.step > 1) { this.step--; this.renderWorkflow(AppLayout.getModuleContainer()); } },

  saveCalculation(mode) {
    if (!this.draft || !this.draft.patient) return;
    const res = this.runEngine();
    const p = this.draft.patient;
    const pol = this.draft.policy;
    const elg = this.draft.eligibility;
    const auth = this.draft.preAuth;
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());

    let status = "Completed";
    if (mode === "Draft") status = "Draft";
    else if (p.priority === "Emergency" && (!elg || elg.eligibilityStatus === "Pending Verification")) status = "Provisional";
    else if (!elg || elg.eligibilityStatus === "Pending Verification") status = "Pending Eligibility";
    else if (pol.preAuthRequired && (!auth || auth.status === "Submitted" || auth.status === "Under Review" || auth.status === "Additional Information Required")) status = "Pending Authorization";

    const calcId = this.draft.editingId || `COP-2026-${String(this.records.length + 1).padStart(4, "0")}`;
    const record = {
      calculationId: calcId,
      calculationVersion: this.draft.version,
      previousCalculationId: this.draft.supersedesId || "",
      patientId: p.patientId,
      patientName: p.fullName,
      visitId: p.visitId,
      visitType: p.visitType,
      insuranceProvider: pol.provider,
      policyId: pol.policyNumber,
      eligibilityVerificationId: elg ? elg.verificationId : "",
      authorizationRequestId: auth ? auth.requestId : "",
      authorizationNumber: auth ? (auth.insurerAuthorizationNumber || "") : "",
      serviceCharges: this.draft.serviceCharges,
      totalServiceCost: res.totalServiceCost,
      eligibleServiceAmount: res.eligibleServiceAmount,
      nonCoveredAmount: res.nonCoveredAmount,
      contractualAdjustments: res.contractualAdjustments,
      remainingDeductible: this.draft.remainingDeductible,
      deductibleApplied: res.deductibleApplied,
      fixedCopayment: this.draft.fixedCopayment,
      percentageCopayment: this.draft.copaymentPct,
      coinsurancePercentage: this.draft.coinsurancePct,
      coinsuranceAmount: res.coinsuranceAmount,
      benefitLimitAdjustment: res.benefitLimitAdjustment,
      authorizationLimitAdjustment: res.authorizationLimitAdjustment,
      unresolvedAmount: res.unresolvedAmount,
      patientPayable: res.patientPayable,
      insurancePayable: res.insurancePayable,
      calculationRules: `Deductible ₹${this.draft.remainingDeductible}, Fixed ₹${this.draft.fixedCopayment}, Copay ${this.draft.copaymentPct}%, Co-ins ${this.draft.coinsurancePct}%`,
      calculationStatus: status,
      calculatedBy: `${s.name} (${s.employeeId})`,
      calculatedAt: Utils.getRelativeDateISO(0),
      calculatedDateTime: nowStr,
      updatedAt: Utils.getRelativeDateISO(0),
      remarks: this.draft.remarks || "Calculation saved.",
      calculationHistory: [
        { action: `${status} (v${this.draft.version})`, dateTime: nowStr, by: `${s.name} (${s.employeeId})`, remarks: this.draft.remarks || "Saved via Copayment module." }
      ]
    };

    if (this.draft.supersedesId && status === "Completed") {
      const prev = this.records.find(r => r.calculationId === this.draft.supersedesId);
      if (prev) {
        prev.calculationStatus = "Superseded";
        prev.calculationHistory.push({ action: `Marked Superseded by ${calcId}`, dateTime: nowStr, by: `${s.name} (${s.employeeId})`, remarks: "Replaced by newer completed calculation." });
      }
    }

    if (this.draft.editingId) {
      const idx = this.records.findIndex(r => r.calculationId === this.draft.editingId);
      if (idx !== -1) this.records[idx] = record;
      else this.records.unshift(record);
    } else {
      this.records.unshift(record);
    }

    CopaymentData.saveRecords(this.records);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Copayment", category: "Copayment", action: "Calculation Saved", entityType: "Copayment", entityId: calcId, newState: status, outcome: "Success", remarks: `Patient: ${CopaymentEngine.formatINR2(res.patientPayable)}, Insurer: ${CopaymentEngine.formatINR2(res.insurancePayable)}` });
    Utils.showToast(`Calculation ${calcId} saved (${status}).`, "success");
    this.backToList();
  },

  // =========================================================================
  // VIEW & PRINT CALCULATION
  // =========================================================================
  openView(calcId, mode) {
    this.loadRecords();
    const rec = this.records.find(r => r.calculationId === calcId);
    if (!rec) return;
    this.activeRecord = rec;
    this.mode = mode;
    this.render(AppLayout.getModuleContainer());
  },

  renderDetails(container) {
    const r = this.activeRecord;
    const auth = r.authorizationRequestId ? PreAuthData.getRequests().find(a => a.requestId === r.authorizationRequestId) : null;
    const recalcRecommended = auth && (auth.status === "Approved" || auth.status === "Partially Approved") && r.calculationStatus === "Pending Authorization";

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Calculation Details — ${Utils.escapeHtml(r.calculationId)} (v${r.calculationVersion})</h1>
          <p>Read-only financial calculation record for ${Utils.escapeHtml(r.patientName)} (${Utils.escapeHtml(r.patientId)}).</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.openView('${Utils.escapeHtml(r.calculationId)}', 'print')">Print Calculation Summary</button>
          ${r.calculationStatus !== "Superseded" ? `<button type="button" class="ins-btn ins-btn-primary" onclick="CopaymentModule.recalculate('${Utils.escapeHtml(r.calculationId)}')">Recalculate</button>` : ""}
        </div>
      </div>

      ${recalcRecommended ? `<div class="elig-banner elig-banner-warning"><i data-lucide="refresh-cw"></i><span><strong>Recalculation Recommended:</strong> Pre-authorization ${Utils.escapeHtml(auth.requestId)} now has an insurer decision (${Utils.escapeHtml(auth.status)}).</span></div>` : ""}

      <div class="elig-grid-4" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Total Service Cost</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.totalServiceCost)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Estimated Patient Payable</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.patientPayable)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Estimated Insurance Payable</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.insurancePayable)}</div></div>
        <div class="fin-box fin-box-unresolved"><div class="fin-label">Unresolved Amount</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.unresolvedAmount)}</div></div>
      </div>

      <div class="elig-grid-2" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Overview &amp; Policy Rules</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Status</div><div class="detail-kv-val"><span class="cop-badge ${this.getStatusBadgeClass(r.calculationStatus)}">${Utils.escapeHtml(r.calculationStatus)}</span></div></div>
            <div><div class="detail-kv-label">Policy / Provider</div><div class="detail-kv-val">${Utils.escapeHtml(r.policyId)} / ${Utils.escapeHtml(r.insuranceProvider)}</div></div>
            <div><div class="detail-kv-label">Eligibility Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.eligibilityVerificationId || "—")}</div></div>
            <div><div class="detail-kv-label">Authorization Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.authorizationNumber || r.authorizationRequestId || "—")}</div></div>
            <div style="grid-column:span 2;"><div class="detail-kv-label">Rules Applied</div><div class="detail-kv-val">${Utils.escapeHtml(r.calculationRules)}</div></div>
          </div>
        </div>
        <div class="ins-card">
          <div class="elig-section-title">Calculation History</div>
          <div class="pre-timeline">
            ${r.calculationHistory.map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.action)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.by)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}
          </div>
        </div>
      </div>

      <div class="ins-card">
        <div class="elig-section-title">Service Charges Breakdown</div>
        <div class="table-scroll">
          <table class="ins-table" style="min-width:640px;">
            <thead><tr><th>Service Name</th><th>Category</th><th>Type</th><th class="num">Qty</th><th class="num">Unit Price</th><th class="num">Total</th><th>Coverage</th></tr></thead>
            <tbody>
              ${r.serviceCharges.map(sc => `<tr><td style="font-weight:600;">${Utils.escapeHtml(sc.name)}</td><td>${Utils.escapeHtml(sc.category)}</td><td>${Utils.escapeHtml(sc.chargeType || "Estimated")}</td><td class="num">${sc.quantity}</td><td class="num">${CopaymentEngine.formatINR2(sc.unitPrice)}</td><td class="num" style="font-weight:600;">${CopaymentEngine.formatINR2(sc.quantity * sc.unitPrice)}</td><td>${Utils.escapeHtml(sc.coverageStatus)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderPrintView(container) {
    const r = this.activeRecord;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Calculation Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="CopaymentModule.openView('${Utils.escapeHtml(r.calculationId)}', 'details')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:820px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:18px; font-weight:800;">MEDORA HOSPITAL</h2>
            <p style="font-size:12px; color:#6B7280;">Copayment Calculation Summary (Not an Official Invoice or Receipt)</p>
          </div>
          <div style="text-align:right;">
            <div class="font-mono" style="font-weight:700;">${Utils.escapeHtml(r.calculationId)} (v${r.calculationVersion})</div>
            <div style="font-size:12px; color:#6B7280;">${Utils.escapeHtml(r.calculatedDateTime)}</div>
          </div>
        </div>
        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(r.patientName)} (${Utils.escapeHtml(r.patientId)})</div></div>
          <div><div class="detail-kv-label">Visit ID / Type</div><div class="detail-kv-val">${Utils.escapeHtml(r.visitId)} (${Utils.escapeHtml(r.visitType)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)} / ${Utils.escapeHtml(r.policyId)}</div></div>
          <div><div class="detail-kv-label">Authorization Ref</div><div class="detail-kv-val">${Utils.escapeHtml(r.authorizationNumber || r.authorizationRequestId || "N/A")}</div></div>
          <div><div class="detail-kv-label">Calculated By</div><div class="detail-kv-val">${Utils.escapeHtml(r.calculatedBy)}</div></div>
          <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${Utils.escapeHtml(r.calculationStatus)}</div></div>
        </div>
        <div class="elig-grid-4" style="margin-bottom:16px;">
          <div class="fin-box"><div class="fin-label">Total Service Cost</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.totalServiceCost)}</div></div>
          <div class="fin-box"><div class="fin-label">Non-Covered / Deductible</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.nonCoveredAmount + r.deductibleApplied)}</div></div>
          <div class="fin-box fin-box-patient"><div class="fin-label">Est. Patient Responsibility</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.patientPayable)}</div></div>
          <div class="fin-box fin-box-insurer"><div class="fin-label">Est. Insurance Payable</div><div class="fin-amount">${CopaymentEngine.formatINR2(r.insurancePayable)}</div></div>
        </div>
        <p style="font-size:11.5px; color:#4B5563; border-top:1px solid #E5E7EB; padding-top:10px; line-height:1.5;">
          This calculation represents estimated patient responsibility and insurer liability based on available policy information. Final amounts are subject to applicable billing and insurer adjudication.
        </p>
      </div>
    `;
  }
};
