/**
 * PREAUTH.JS — INS-P1-004 Pre-Authorization Module
 * Implements: Main Page (6 KPIs, Search, Filters, Table, Action Menu),
 * 6-Step Request Pre-Approval Workflow, Track Request, Additional Info Required,
 * Record Simulated Insurer Response, View Details, Validity Evaluation & Cancel.
 */
const PreAuthModule = {
  requests: [],
  mode: "list", // list | workflow | details | track | addinfo | response
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterStatus: "All",
  filterDept: "All",
  filterPriority: "All",
  filterDate: "all",
  sortField: "submittedAt",
  sortDir: "desc",
  currentPage: 1,
  rowsPerPage: 8,
  openActionMenuId: null,

  step: 1,
  draft: null,
  activeRecord: null,
  detailTab: "overview",

  loadRequests() {
    this.requests = PreAuthData.getRequests();
  },

  render(container) {
    this.loadRequests();
    if (this.mode === "workflow" && this.draft) { this.renderWorkflow(container); return; }
    if (this.mode === "details" && this.activeRecord) { this.renderDetails(container); return; }
    if (this.mode === "track" && this.activeRecord) { this.renderTrack(container); return; }
    if (this.mode === "addinfo" && this.activeRecord) { this.renderAdditionalInfo(container); return; }
    if (this.mode === "response" && this.activeRecord) { this.renderRecordResponse(container); return; }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getStatusBadgeClass(status) {
    const slug = String(status || "draft").toLowerCase().replace(/\s+/g, "-");
    return `pre-${slug}`;
  },

  evaluateAuthValidity(r) {
    if (!r.approvalDate || !r.validFrom || !r.validUntil) return null;
    const todayISO = Utils.getRelativeDateISO(0);
    if (todayISO < r.validFrom) return { label: "Not Yet Valid", cls: "pol-inactive", warn: "" };
    if (todayISO > r.validUntil || r.status === "Expired") return { label: "Expired — Reauthorization Required", cls: "pol-expired", warn: "Authorization validity period has ended. Reauthorization Required." };
    const remDays = EligibilityData.getRemainingDays(r.validUntil);
    if (remDays <= 7) return { label: `Expiring Soon (${remDays}d)`, cls: "pol-expiring-soon", warn: `Authorization expires within ${remDays} day(s) on ${Utils.formatDate(r.validUntil)}.` };
    return { label: `Valid (${remDays}d left)`, cls: "pol-active", warn: "" };
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.requests.length;
    const pendingApproval = this.requests.filter(r => r.status === "Submitted" || r.status === "Under Review").length;
    const approved = this.requests.filter(r => r.status === "Approved").length;
    const partial = this.requests.filter(r => r.status === "Partially Approved").length;
    const rejected = this.requests.filter(r => r.status === "Rejected").length;
    const addInfo = this.requests.filter(r => r.status === "Additional Information Required").length;

    const providers = Array.from(new Set(this.requests.map(r => r.insuranceProvider))).sort();
    const depts = Array.from(new Set(this.requests.map(r => r.department))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Pre-Authorization</h1>
          <p>Request and track insurance pre-approval for planned patient services.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.startNew()">
            <i data-lucide="plus"></i>
            <span>+ Request Pre-Approval</span>
          </button>
        </div>
      </div>

      <div class="pre-kpi-grid">
        <button type="button" class="pre-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="PreAuthModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Requests</span><span class="kpi-icon"><i data-lucide="layers"></i></span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-pending ${this.activeCard === "PendingApproval" ? "active" : ""}" onclick="PreAuthModule.onCardClick('PendingApproval')">
          <div class="kpi-top"><span class="kpi-label">Pending Approval</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="clock"></i></span></div>
          <div class="kpi-value">${pendingApproval}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeCard === "Approved" ? "active" : ""}" onclick="PreAuthModule.onCardClick('Approved')">
          <div class="kpi-top"><span class="kpi-label">Approved</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${approved}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-partial ${this.activeCard === "Partially Approved" ? "active" : ""}" onclick="PreAuthModule.onCardClick('Partially Approved')">
          <div class="kpi-top"><span class="kpi-label">Partially Approved</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="percent"></i></span></div>
          <div class="kpi-value">${partial}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${this.activeCard === "Rejected" ? "active" : ""}" onclick="PreAuthModule.onCardClick('Rejected')">
          <div class="kpi-top"><span class="kpi-label">Rejected</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="x-circle"></i></span></div>
          <div class="kpi-value">${rejected}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${this.activeCard === "Additional Information Required" ? "active" : ""}" onclick="PreAuthModule.onCardClick('Additional Information Required')">
          <div class="kpi-top"><span class="kpi-label">Add. Info Required</span><span class="kpi-icon" style="background:#FFF7ED;color:#EA580C;"><i data-lucide="file-warning"></i></span></div>
          <div class="kpi-value">${addInfo}</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="pre-filter-grid">
            <input type="text" id="preSearchInput" class="ins-input" placeholder="Search Request ID, Patient, MRN, Policy No, Auth Ref..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="preProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="preStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              ${["Draft", "Submitted", "Under Review", "Additional Information Required", "Approved", "Partially Approved", "Rejected", "Cancelled", "Expired"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="preDeptFilter" class="ins-select">
              <option value="All">All Departments</option>
              ${depts.map(d => `<option value="${Utils.escapeHtml(d)}" ${this.filterDept === d ? "selected" : ""}>${Utils.escapeHtml(d)}</option>`).join("")}
            </select>
            <select id="prePriorityFilter" class="ins-select">
              <option value="All">All Priorities</option>
              <option value="Routine" ${this.filterPriority === "Routine" ? "selected" : ""}>Routine</option>
              <option value="Urgent" ${this.filterPriority === "Urgent" ? "selected" : ""}>Urgent</option>
              <option value="Emergency" ${this.filterPriority === "Emergency" ? "selected" : ""}>Emergency</option>
            </select>
            <select id="preDateFilter" class="ins-select">
              <option value="all" ${this.filterDate === "all" ? "selected" : ""}>All Dates</option>
              <option value="today" ${this.filterDate === "today" ? "selected" : ""}>Today</option>
              <option value="last7" ${this.filterDate === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.filterDate === "last30" ? "selected" : ""}>Last 30 Days</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthModule.clearFilters()">Clear Filters</button>
          </div>
          <div class="table-meta-row">
            <span id="preMatchLabel">Showing 0 requests</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Rows per page:</span>
              <select id="preRowsSelect" class="ins-select" style="width:72px; height:29px;">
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
                <th class="sortable" data-presort="requestId">Request ID</th>
                <th class="sortable" data-presort="patientName">Patient Name</th>
                <th class="sortable" data-presort="patientId">Patient ID</th>
                <th class="sortable" data-presort="insuranceProvider">Insurance Provider</th>
                <th>Requested Treatment</th>
                <th class="sortable num" data-presort="requestedAmount">Requested Amt</th>
                <th class="sortable num" data-presort="approvedAmount">Approved Amt</th>
                <th class="sortable" data-presort="submittedAt">Submitted Date</th>
                <th class="sortable" data-presort="priority">Priority</th>
                <th class="sortable" data-presort="status">Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="preTableBody"></tbody>
          </table>
        </div>
        <div id="preEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="prePagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("preSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("preProviderFilter")?.value || "All";
      this.filterStatus = document.getElementById("preStatusFilter")?.value || "All";
      this.filterDept = document.getElementById("preDeptFilter")?.value || "All";
      this.filterPriority = document.getElementById("prePriorityFilter")?.value || "All";
      this.filterDate = document.getElementById("preDateFilter")?.value || "all";
      this.activeCard = this.filterStatus;
      this.currentPage = 1;
      this.renderTable();
    };

    document.getElementById("preSearchInput")?.addEventListener("input", sync);
    ["preProviderFilter", "preStatusFilter", "preDeptFilter", "prePriorityFilter", "preDateFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });

    document.getElementById("preRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });

    document.querySelectorAll("th[data-presort]").forEach(th => {
      th.addEventListener("click", () => {
        const field = th.getAttribute("data-presort");
        if (this.sortField === field) this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
        else { this.sortField = field; this.sortDir = "asc"; }
        this.renderTable();
      });
    });

    document.addEventListener("click", () => {
      if (this.openActionMenuId) {
        this.openActionMenuId = null;
        document.querySelectorAll(".pre-action-menu").forEach(m => m.classList.add("hidden"));
      }
    });
  },

  refresh() {
    this.loadRequests();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Pre-authorization requests refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  onCardClick(cardKey) {
    this.activeCard = cardKey;
    this.filterStatus = cardKey === "PendingApproval" ? "All" : cardKey;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.searchText = "";
    this.filterProvider = "All";
    this.filterStatus = "All";
    this.filterDept = "All";
    this.filterPriority = "All";
    this.filterDate = "all";
    this.activeCard = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const q = this.searchText.toLowerCase();

    const filtered = this.requests.filter(r => {
      if (this.activeCard === "PendingApproval" && !(r.status === "Submitted" || r.status === "Under Review")) return false;
      if (this.filterStatus !== "All" && r.status !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && r.insuranceProvider !== this.filterProvider) return false;
      if (this.filterDept !== "All" && r.department !== this.filterDept) return false;
      if (this.filterPriority !== "All" && r.priority !== this.filterPriority) return false;
      if (this.filterDate !== "all" && r.submittedAt) {
        const d = new Date(r.submittedAt + "T00:00:00");
        if (this.filterDate === "today" && r.submittedAt !== Utils.getRelativeDateISO(0)) return false;
        if (this.filterDate === "last7") { const c = new Date(today); c.setDate(c.getDate() - 6); if (d < c) return false; }
        if (this.filterDate === "last30") { const c = new Date(today); c.setDate(c.getDate() - 29); if (d < c) return false; }
      }
      if (q) {
        const hay = `${r.requestId} ${r.patientName} ${r.patientId} ${r.policyId} ${r.insurerSubmissionReference} ${r.insurerAuthorizationNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let va = a[this.sortField]; let vb = b[this.sortField];
      if (this.sortField === "requestedAmount" || this.sortField === "approvedAmount") {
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

    document.getElementById("preMatchLabel").textContent = `Showing ${total} matching request${total === 1 ? "" : "s"}`;
    const tbody = document.getElementById("preTableBody");
    const emptyEl = document.getElementById("preEmptyState");
    const pagEl = document.getElementById("prePagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="file-search"></i><h4>No matching pre-authorization requests</h4><p style="font-size:12px;">Adjust filters or click + Request Pre-Approval.</p>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(r => `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.requestId)}</td>
          <td style="font-weight:600;">
            ${Utils.escapeHtml(r.patientName)}
            ${r.emergencyException ? `<span class="elig-badge elig-emergency" style="margin-left:5px;">Emergency</span>` : ""}
          </td>
          <td class="font-mono">${Utils.escapeHtml(r.patientId)}</td>
          <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
          <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis;">${Utils.escapeHtml(r.treatmentDetails)}</td>
          <td class="num" style="font-weight:600;">${Utils.formatINR(r.requestedAmount)}</td>
          <td class="num">${r.approvedAmount > 0 ? Utils.formatINR(r.approvedAmount) : "—"}</td>
          <td>${r.submittedAt ? Utils.formatDate(r.submittedAt) : "Draft"}</td>
          <td><span class="type-badge">${Utils.escapeHtml(r.priority)}</span></td>
          <td><span class="pre-badge ${this.getStatusBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></td>
          <td>
            <div class="pre-action-wrap">
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="event.stopPropagation(); PreAuthModule.toggleRowMenu('${Utils.escapeHtml(r.requestId)}')">
                <span>Actions</span>
                <i data-lucide="chevron-down"></i>
              </button>
              <div id="preMenu-${Utils.escapeHtml(r.requestId)}" class="pre-action-menu hidden">
                <button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'details')">View Details</button>
                ${r.status === "Draft" ? `<button type="button" class="pre-action-item" onclick="PreAuthModule.continueDraft('${Utils.escapeHtml(r.requestId)}')">Continue Draft</button>` : ""}
                ${r.status !== "Draft" ? `<button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'track')">Track Request</button>` : ""}
                ${r.status === "Additional Information Required" ? `<button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'addinfo')">Provide Additional Information</button>` : ""}
                ${["Submitted", "Under Review", "Additional Information Required"].includes(r.status) ? `<button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'response')">Record Insurer Response</button>` : ""}
                <button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'details'); setTimeout(() => window.print(), 150);">Print Authorization Summary</button>
              </div>
            </div>
          </td>
        </tr>
      `).join("");

      pagEl.innerHTML = `
        <span>Showing ${startIdx + 1}–${startIdx + rows.length} of ${total} requests</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="PreAuthModule.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="PreAuthModule.goToPage(${p})">${p}</button>`).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="PreAuthModule.goToPage(${this.currentPage + 1})">Next</button>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  },

  toggleRowMenu(requestId) {
    document.querySelectorAll(".pre-action-menu").forEach(m => {
      if (m.id !== `preMenu-${requestId}`) m.classList.add("hidden");
    });
    const el = document.getElementById(`preMenu-${requestId}`);
    if (el) {
      const hidden = el.classList.toggle("hidden");
      this.openActionMenuId = hidden ? null : requestId;
    }
  },

  goToPage(p) {
    this.currentPage = p;
    this.renderTable();
  },

  // =========================================================================
  // 6-STEP WORKFLOW
  // =========================================================================
  buildDraftFromPatient(patient, eligibilityRec = null) {
    const p = patient || null;
    const pol = p ? EligibilityData.getAllPolicies().find(pl => pl.patientId === p.patientId && pl.policyNumber === p.policy.policyNumber) : null;
    const elg = eligibilityRec || (p ? EligibilityData.getInitialRecords().find(e => e.patientId === p.patientId) : null);

    let authReq = "Unable to Determine";
    let authReason = "Policy information incomplete.";
    if (p && pol) {
      if (p.priority === "Emergency") {
        authReq = "Pre-Authorization Required";
        authReason = "Emergency – Authorization May Follow. Retrospective authorization applicable.";
      } else if (pol.preAuthRequired) {
        authReq = "Pre-Authorization Required";
        authReason = `Policy ${pol.policyNumber} requires insurer pre-authorization for ${p.serviceType}.`;
      } else {
        authReq = "Pre-Authorization Not Required";
        authReason = `Selected ${p.serviceType} does not require pre-authorization under ${pol.policyNumber}.`;
      }
    }

    const estCost = p ? p.estimatedCost : 0;
    return {
      editingId: null,
      searchQuery: "",
      patient: p,
      policy: pol,
      eligibility: elg,
      authDetermination: authReq,
      authReason,
      treatment: p ? {
        visitId: p.visitId,
        admissionType: p.visitType,
        department: p.department,
        treatingDoctor: p.treatingDoctor,
        diagnosis: `Clinical evaluation for ${p.requestedService}`,
        diagnosisCode: "ICD-10-PENDING",
        treatmentDetails: p.requestedService,
        procedureCode: "PROC-001",
        clinicalJustification: `Recommended by ${p.treatingDoctor} (${p.department}).`,
        plannedAdmissionDate: Utils.getRelativeDateISO(p.plannedDateOffset),
        plannedServiceDate: Utils.getRelativeDateISO(p.plannedDateOffset),
        expectedLos: p.visitType === "IPD" ? 3 : (p.visitType === "Day Care" ? 1 : 0),
        expectedDischargeDate: Utils.getRelativeDateISO(p.plannedDateOffset + (p.visitType === "IPD" ? 3 : 0)),
        treatmentLocation: `${p.department} Wing`,
        priority: p.priority
      } : null,
      costBreakdown: {
        consultation: Math.round(estCost * 0.03),
        room: Math.round(estCost * 0.12),
        procedure: Math.round(estCost * 0.50),
        doctor: Math.round(estCost * 0.15),
        diagnostic: Math.round(estCost * 0.08),
        medication: Math.round(estCost * 0.07),
        nursing: Math.round(estCost * 0.03),
        other: Math.round(estCost * 0.02)
      },
      documents: PreAuthData.REQUIRED_DOCS_TEMPLATE.map(t => ({
        ...t,
        status: t.required ? "Missing" : "Not Required",
        uploadedDate: "",
        uploadedBy: "",
        fileName: ""
      })),
      officerRemarks: "",
      confirmed: false
    };
  },

  startNew() {
    this.draft = this.buildDraftFromPatient(null, null);
    this.step = 1;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  startFromEligibility(verifId) {
    this.loadRequests();
    const elg = EligibilityData.getInitialRecords().find(e => e.verificationId === verifId);
    if (!elg) return;
    const dup = PreAuthData.findActiveDuplicate(elg.patientId, elg.policyNumber, elg.visitId, elg.requestedService);
    if (dup) {
      Utils.showToast(`Active request ${dup.requestId} (${dup.status}) already exists.`, "info");
      this.openView(dup.requestId, "details");
      AppLayout.navigate("preauth");
      return;
    }
    const pt = EligibilityData.patients.find(p => p.patientId === elg.patientId);
    this.draft = this.buildDraftFromPatient(pt, elg);
    this.step = 2;
    this.mode = "workflow";
    AppLayout.navigate("preauth");
  },

  continueDraft(requestId) {
    const rec = this.requests.find(r => r.requestId === requestId);
    if (!rec) return;
    const pt = EligibilityData.patients.find(p => p.patientId === rec.patientId) || EligibilityData.patients[0];
    this.draft = this.buildDraftFromPatient(pt, null);
    this.draft.editingId = rec.requestId;
    this.draft.officerRemarks = rec.officerRemarks || "";
    this.draft.documents = rec.supportingDocuments;
    this.draft.costBreakdown = rec.costBreakdown || this.draft.costBreakdown;
    this.step = 2;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.draft = null;
    this.activeRecord = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderWorkflow(container) {
    const steps = [
      "Patient & Eligibility",
      "Auth Requirement",
      "Treatment Details",
      "Financial Estimate",
      "Supporting Docs",
      "Review & Submit"
    ];

    let body = "";
    if (this.step === 1) body = this.renderStep1();
    else if (this.step === 2) body = this.renderStep2();
    else if (this.step === 3) body = this.renderStep3();
    else if (this.step === 4) body = this.renderStep4();
    else if (this.step === 5) body = this.renderStep5();
    else if (this.step === 6) body = this.renderStep6();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Request Pre-Approval</h1>
          <p>Prepare and submit a simulated insurance pre-authorization request.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.backToList()">&larr; Back to Pre-Authorization</button>
        </div>
      </div>

      <div class="elig-stepper">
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
            ${this.step > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.prevStep()">&larr; Back</button>` : ""}
            <button type="button" class="ins-btn ins-btn-ghost" onclick="PreAuthModule.backToList()">Cancel</button>
          </div>
          <div class="elig-actions-group">
            ${this.draft.patient ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.saveRequest('Draft')">Save Draft</button>` : ""}
            ${this.step < 6
              ? `<button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.nextStep()">Next &rarr;</button>`
              : `<button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.saveRequest('Submitted')">Submit Pre-Authorization Request</button>`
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
    const matches = EligibilityData.patients.filter(p => {
      if (!q) return true;
      const elg = EligibilityData.getInitialRecords().find(e => e.patientId === p.patientId);
      const elgId = elg ? elg.verificationId : "";
      return `${p.patientId} ${p.fullName} ${p.mobile} ${elgId}`.toLowerCase().includes(q);
    });

    const p = this.draft.patient;
    const pol = this.draft.policy;
    const elg = this.draft.eligibility;
    const elgIncomplete = p && p.priority !== "Emergency" && (!elg || elg.eligibilityStatus === "Pending Verification" || elg.eligibilityStatus === "Not Eligible");

    return `
      <div class="elig-section-title">Step 1: Patient &amp; Eligibility Selection</div>
      <div class="ins-form-group" style="max-width:520px;">
        <label class="ins-label" for="preWfPatientSearch">Search by Patient Name, ID / MRN, Mobile Number, or Eligibility ID</label>
        <input type="text" id="preWfPatientSearch" class="ins-input" placeholder="e.g. PAT-8841, Rajesh Sharma, ELG-2026-0001..." value="${Utils.escapeHtml(this.draft.searchQuery)}">
      </div>

      <div style="max-height:210px; overflow-y:auto; margin-bottom:16px;">
        ${matches.map(pt => `
          <div class="elig-patient-card ${p && p.patientId === pt.patientId ? "selected" : ""}" onclick="PreAuthModule.selectPatient('${pt.patientId}')">
            <div>
              <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(pt.fullName)} <span class="font-mono" style="color:#6B7280; font-weight:500;">(${Utils.escapeHtml(pt.patientId)})</span></div>
              <div style="font-size:11.5px; color:#6B7280;">${Utils.escapeHtml(pt.policy.provider)} &bull; ${Utils.escapeHtml(pt.requestedService)}</div>
            </div>
            <span class="type-badge">${Utils.escapeHtml(pt.priority)}</span>
          </div>
        `).join("")}
      </div>

      ${p ? `
        ${elgIncomplete ? `
          <div class="elig-banner elig-banner-warning">
            <i data-lucide="alert-triangle"></i>
            <div style="flex:1;">
              <strong>Eligibility Verification Incomplete or Not Eligible:</strong> Complete eligibility verification before submitting non-emergency pre-authorization.
              <div style="margin-top:6px;">
                <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EligibilityModule.startFromPolicy('${Utils.escapeHtml(p.patientId)}', '${Utils.escapeHtml(pol.policyNumber)}')">Verify Eligibility</button>
              </div>
            </div>
          </div>
        ` : ""}
        <div class="elig-grid-3">
          <div class="drawer-section">
            <div class="drawer-section-title">Patient Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.fullName)}</div></div>
              <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.patientId)}</div></div>
              <div><div class="detail-kv-label">Age / Gender</div><div class="detail-kv-val">${p.age} / ${Utils.escapeHtml(p.gender)}</div></div>
              <div><div class="detail-kv-label">Visit ID / Type</div><div class="detail-kv-val">${Utils.escapeHtml(p.visitId)} (${Utils.escapeHtml(p.visitType)})</div></div>
              <div><div class="detail-kv-label">Department</div><div class="detail-kv-val">${Utils.escapeHtml(p.department)}</div></div>
              <div><div class="detail-kv-label">Treating Doctor</div><div class="detail-kv-val">${Utils.escapeHtml(p.treatingDoctor)}</div></div>
            </div>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title">Insurance Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(pol.provider)}</div></div>
              <div><div class="detail-kv-label">TPA</div><div class="detail-kv-val">${Utils.escapeHtml(pol.tpa)}</div></div>
              <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.policyNumber)}</div></div>
              <div><div class="detail-kv-label">Membership ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.membershipId)}</div></div>
              <div><div class="detail-kv-label">Expiry Date</div><div class="detail-kv-val">${Utils.formatDate(pol.expiryDate)}</div></div>
              <div><div class="detail-kv-label">Available Balance</div><div class="detail-kv-val">${Utils.formatINR(pol.availableCoverage)}</div></div>
            </div>
          </div>
          <div class="drawer-section">
            <div class="drawer-section-title">Eligibility Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Verification ID</div><div class="detail-kv-val font-mono">${elg ? Utils.escapeHtml(elg.verificationId) : "Not Verified"}</div></div>
              <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${elg ? Utils.escapeHtml(elg.eligibilityStatus) : "Pending"}</div></div>
              <div><div class="detail-kv-label">Verification Date</div><div class="detail-kv-val">${elg ? Utils.formatDate(elg.verificationDate) : "—"}</div></div>
              <div><div class="detail-kv-label">Pre-Auth Req.</div><div class="detail-kv-val">${pol.preAuthRequired ? "Yes" : "No"}</div></div>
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
    this.draft = this.buildDraftFromPatient(pt, null);
    this.draft.searchQuery = q;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep2() {
    const det = this.draft.authDetermination;
    const cls = det === "Pre-Authorization Required" ? "elig-banner-warning" : (det === "Pre-Authorization Not Required" ? "elig-banner-success" : "elig-banner-info");
    return `
      <div class="elig-section-title">Step 2: Determine Authorization Requirement</div>
      <div class="elig-banner ${cls}">
        <i data-lucide="shield-check"></i>
        <span><strong>${Utils.escapeHtml(det)}:</strong> ${Utils.escapeHtml(this.draft.authReason)}</span>
      </div>
      <div class="elig-grid-2">
        <div class="ins-form-group">
          <label class="ins-label" for="wfAuthDet">Determination Result</label>
          <select id="wfAuthDet" class="ins-select">
            <option value="Pre-Authorization Required" ${det === "Pre-Authorization Required" ? "selected" : ""}>Pre-Authorization Required</option>
            <option value="Pre-Authorization Not Required" ${det === "Pre-Authorization Not Required" ? "selected" : ""}>Pre-Authorization Not Required</option>
            <option value="Unable to Determine" ${det === "Unable to Determine" ? "selected" : ""}>Unable to Determine</option>
          </select>
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="wfAuthReason">Determination Reason</label>
          <input type="text" id="wfAuthReason" class="ins-input" value="${Utils.escapeHtml(this.draft.authReason)}">
        </div>
      </div>
      ${det === "Pre-Authorization Not Required" ? `
        <div style="margin-top:8px;">
          <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PreAuthModule.recordNotRequired()">Record Determination Without Insurer Submission</button>
        </div>
      ` : ""}
    `;
  },

  recordNotRequired() {
    this.saveRequest("Not Required");
  },

  renderStep3() {
    const t = this.draft.treatment;
    return `
      <div class="elig-section-title">Step 3: Treatment Details</div>
      ${t.priority === "Emergency" ? `
        <div class="elig-banner elig-banner-danger">
          <i data-lucide="siren"></i>
          <span><strong>Emergency – Authorization May Follow.</strong> Never block or delay emergency medical care for insurer approval.</span>
        </div>
      ` : ""}
      <div class="elig-grid-3">
        <div><label class="ins-label">Visit ID</label><input type="text" class="ins-input" value="${Utils.escapeHtml(t.visitId)}" disabled></div>
        <div>
          <label class="ins-label" for="wfAdmType">Admission Type</label>
          <select id="wfAdmType" class="ins-select">
            ${["OPD", "IPD", "Day Care"].map(v => `<option value="${v}" ${t.admissionType === v ? "selected" : ""}>${v}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="ins-label" for="wfTrtPriority">Priority</label>
          <select id="wfTrtPriority" class="ins-select">
            ${["Routine", "Urgent", "Emergency"].map(v => `<option value="${v}" ${t.priority === v ? "selected" : ""}>${v}</option>`).join("")}
          </select>
        </div>
        <div><label class="ins-label" for="wfTrtDept">Department</label><input type="text" id="wfTrtDept" class="ins-input" value="${Utils.escapeHtml(t.department)}"></div>
        <div><label class="ins-label" for="wfTrtDoc">Treating Doctor</label><input type="text" id="wfTrtDoc" class="ins-input" value="${Utils.escapeHtml(t.treatingDoctor)}"></div>
        <div><label class="ins-label" for="wfTrtLoc">Treatment Location</label><input type="text" id="wfTrtLoc" class="ins-input" value="${Utils.escapeHtml(t.treatmentLocation)}"></div>
        <div style="grid-column:span 2;"><label class="ins-label" for="wfDiag">Primary Diagnosis</label><input type="text" id="wfDiag" class="ins-input" value="${Utils.escapeHtml(t.diagnosis)}"></div>
        <div><label class="ins-label" for="wfDiagCode">Diagnosis Code</label><input type="text" id="wfDiagCode" class="ins-input" value="${Utils.escapeHtml(t.diagnosisCode)}"></div>
        <div style="grid-column:span 2;"><label class="ins-label" for="wfProcName">Requested Treatment / Procedure</label><input type="text" id="wfProcName" class="ins-input" value="${Utils.escapeHtml(t.treatmentDetails)}"></div>
        <div><label class="ins-label" for="wfProcCode">Procedure Code</label><input type="text" id="wfProcCode" class="ins-input" value="${Utils.escapeHtml(t.procedureCode)}"></div>
        <div><label class="ins-label" for="wfAdmDate">Planned Admission Date</label><input type="date" id="wfAdmDate" class="ins-input" value="${t.plannedAdmissionDate}"></div>
        <div><label class="ins-label" for="wfSvcDate">Planned Treatment Date</label><input type="date" id="wfSvcDate" class="ins-input" value="${t.plannedServiceDate}"></div>
        <div><label class="ins-label" for="wfLos">Expected Length of Stay (Days)</label><input type="number" id="wfLos" class="ins-input" value="${t.expectedLos}"></div>
        <div style="grid-column:span 3;"><label class="ins-label" for="wfClinJust">Clinical Justification</label><input type="text" id="wfClinJust" class="ins-input" value="${Utils.escapeHtml(t.clinicalJustification)}"></div>
      </div>
    `;
  },

  computeFinancials() {
    const cb = this.draft.costBreakdown;
    const totalCost = Object.values(cb).reduce((s, v) => s + (Number(v) || 0), 0);
    const pol = this.draft.policy;
    const avail = pol ? pol.availableCoverage : 0;
    const ded = pol ? pol.deductible : 0;
    const copayPct = pol ? pol.copayPercent : 0;
    const subLimit = pol ? pol.subLimit : 0;

    const afterDed = Math.max(0, totalCost - ded);
    const capped = subLimit > 0 ? Math.min(afterDed, subLimit) : afterDed;
    const estCov = Math.min(avail, Math.round(capped * (1 - copayPct / 100)));
    const estPat = Math.max(0, totalCost - estCov);
    return { totalCost, avail, ded, copayPct, subLimit, estCov, estPat, requestedAmount: estCov };
  },

  renderStep4() {
    const cb = this.draft.costBreakdown;
    const f = this.computeFinancials();
    const fields = [
      ["consultation", "Consultation Charges"],
      ["room", "Room Charges"],
      ["procedure", "Procedure Charges"],
      ["doctor", "Doctor Charges"],
      ["diagnostic", "Diagnostic Charges"],
      ["medication", "Medication Charges"],
      ["nursing", "Nursing Charges"],
      ["other", "Other Charges"]
    ];
    return `
      <div class="elig-section-title">Step 4: Financial Estimate (All Amounts Are Estimates Only)</div>
      ${f.totalCost > f.avail ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>Estimated cost exceeds available policy coverage (${Utils.formatINR(f.avail)}).</span></div>` : ""}
      ${f.subLimit > 0 ? `<div class="elig-banner elig-banner-info"><i data-lucide="info"></i><span>Policy sub-limit of ${Utils.formatINR(f.subLimit)} applies.</span></div>` : ""}

      <div class="elig-grid-4" style="margin-bottom:16px;">
        ${fields.map(([k, lbl]) => `
          <div>
            <label class="ins-label" for="cb_${k}">${lbl} (₹)</label>
            <input type="number" id="cb_${k}" class="ins-input" value="${cb[k]}">
          </div>
        `).join("")}
      </div>

      <div class="elig-grid-4">
        <div class="fin-box"><div class="fin-label">Total Estimated Cost</div><div class="fin-amount" id="finTotalCost">${Utils.formatINR(f.totalCost)}</div></div>
        <div class="fin-box"><div class="fin-label">Available Coverage</div><div class="fin-amount">${Utils.formatINR(f.avail)}</div></div>
        <div class="fin-box"><div class="fin-label">Est. Insurance Coverage</div><div class="fin-amount" id="finEstCov">${Utils.formatINR(f.estCov)}</div></div>
        <div class="fin-box"><div class="fin-label">Est. Patient Contribution</div><div class="fin-amount" id="finEstPat">${Utils.formatINR(f.estPat)}</div></div>
      </div>
    `;
  },

  renderStep5() {
    return `
      <div class="elig-section-title">Step 5: Supporting Documents Checklist (Simulated Attachments)</div>
      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px;">
        <table class="ins-table" style="min-width:740px;">
          <thead>
            <tr>
              <th>Document Name</th>
              <th>Type</th>
              <th>Requirement</th>
              <th>Status</th>
              <th>Uploaded Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${this.draft.documents.map((doc, idx) => `
              <tr>
                <td style="font-weight:600;">${Utils.escapeHtml(doc.name)}</td>
                <td>${Utils.escapeHtml(doc.type)}</td>
                <td>${doc.required ? "Required" : "Optional"}</td>
                <td><span class="type-badge">${Utils.escapeHtml(doc.status)}</span></td>
                <td>${doc.uploadedDate ? Utils.formatDate(doc.uploadedDate) : "—"}</td>
                <td>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthModule.docAction(${idx}, 'upload')">${doc.status === "Uploaded" ? "Replace" : "Upload"}</button>
                    ${doc.status === "Uploaded" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="PreAuthModule.docAction(${idx}, 'view')">View</button>` : ""}
                    ${doc.status === "Uploaded" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="PreAuthModule.docAction(${idx}, 'remove')">Remove</button>` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  docAction(idx, act) {
    const doc = this.draft.documents[idx];
    if (!doc) return;
    if (act === "upload") {
      doc.status = "Uploaded";
      doc.uploadedDate = Utils.getRelativeDateISO(0);
      doc.uploadedBy = `${AppLayout.session.name} (${AppLayout.session.employeeId})`;
      doc.fileName = `${doc.id}-simulated.pdf`;
      Utils.showToast(`Simulated upload completed for ${doc.name}.`, "success");
    } else if (act === "remove") {
      doc.status = doc.required ? "Missing" : "Not Required";
      doc.uploadedDate = "";
      doc.fileName = "";
    } else if (act === "view") {
      AppLayout.openModal("Document Preview (Simulated)", `<p><strong>${Utils.escapeHtml(doc.name)}</strong></p><p style="margin-top:6px;color:#6B7280;">Simulated attachment: ${Utils.escapeHtml(doc.fileName)} uploaded on ${Utils.formatDate(doc.uploadedDate)}.</p>`, `<button type="button" class="ins-btn ins-btn-primary" onclick="AppLayout.closeModal()">Close</button>`);
      return;
    }
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep6() {
    const f = this.computeFinancials();
    const p = this.draft.patient;
    const pol = this.draft.policy;
    const t = this.draft.treatment;
    const missingMandatory = this.draft.documents.filter(d => d.required && d.status !== "Uploaded");

    return `
      <div class="elig-section-title">Step 6: Review &amp; Submit Pre-Authorization Request</div>
      <div class="elig-banner elig-banner-info">
        <i data-lucide="info"></i>
        <span>Submission to the insurance provider is <strong>simulated</strong>. Submitted requests remain Pending Approval until an insurer decision is recorded.</span>
      </div>
      ${missingMandatory.length ? `<div class="elig-banner elig-banner-danger"><i data-lucide="alert-circle"></i><span>${missingMandatory.length} mandatory supporting document(s) missing. Upload them in Step 5 or Save Draft.</span></div>` : ""}

      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Patient &amp; Policy</div><div style="font-weight:700;">${Utils.escapeHtml(p.fullName)} (${Utils.escapeHtml(pol.policyNumber)})</div></div>
        <div class="fin-box"><div class="fin-label">Requested Treatment</div><div style="font-weight:700;">${Utils.escapeHtml(t.treatmentDetails)}</div></div>
        <div class="fin-box"><div class="fin-label">Requested Auth Amount</div><div class="fin-amount">${Utils.formatINR(f.requestedAmount)}</div></div>
      </div>

      <div class="ins-form-group">
        <label class="ins-label" for="wfPreRemarks">Officer Remarks</label>
        <input type="text" id="wfPreRemarks" class="ins-input" placeholder="Add submission notes..." value="${Utils.escapeHtml(this.draft.officerRemarks)}">
      </div>
      <label class="ins-checkbox-label">
        <input type="checkbox" id="wfConfirmSubmit" ${this.draft.confirmed ? "checked" : ""}>
        <span>I confirm that the provided information and supporting documents are accurate and complete.</span>
      </label>
    `;
  },

  bindStepEvents() {
    if (this.step === 1) {
      document.getElementById("preWfPatientSearch")?.addEventListener("input", (e) => {
        this.draft.searchQuery = e.target.value;
        this.renderWorkflow(AppLayout.getModuleContainer());
        const inp = document.getElementById("preWfPatientSearch");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
    } else if (this.step === 2) {
      document.getElementById("wfAuthDet")?.addEventListener("change", (e) => { this.draft.authDetermination = e.target.value; this.renderWorkflow(AppLayout.getModuleContainer()); });
      document.getElementById("wfAuthReason")?.addEventListener("input", (e) => { this.draft.authReason = e.target.value; });
    } else if (this.step === 3) {
      const bind = (id, key, isNum = false) => {
        document.getElementById(id)?.addEventListener("change", (e) => {
          this.draft.treatment[key] = isNum ? (Number(e.target.value) || 0) : e.target.value;
        });
      };
      bind("wfAdmType", "admissionType"); bind("wfTrtPriority", "priority"); bind("wfTrtDept", "department");
      bind("wfTrtDoc", "treatingDoctor"); bind("wfTrtLoc", "treatmentLocation"); bind("wfDiag", "diagnosis");
      bind("wfDiagCode", "diagnosisCode"); bind("wfProcName", "treatmentDetails"); bind("wfProcCode", "procedureCode");
      bind("wfAdmDate", "plannedAdmissionDate"); bind("wfSvcDate", "plannedServiceDate"); bind("wfLos", "expectedLos", true);
      bind("wfClinJust", "clinicalJustification");
    } else if (this.step === 4) {
      Object.keys(this.draft.costBreakdown).forEach(k => {
        document.getElementById(`cb_${k}`)?.addEventListener("input", (e) => {
          this.draft.costBreakdown[k] = Number(e.target.value) || 0;
          const f = this.computeFinancials();
          document.getElementById("finTotalCost").textContent = Utils.formatINR(f.totalCost);
          document.getElementById("finEstCov").textContent = Utils.formatINR(f.estCov);
          document.getElementById("finEstPat").textContent = Utils.formatINR(f.estPat);
        });
      });
    } else if (this.step === 6) {
      document.getElementById("wfPreRemarks")?.addEventListener("input", (e) => { this.draft.officerRemarks = e.target.value; });
      document.getElementById("wfConfirmSubmit")?.addEventListener("change", (e) => { this.draft.confirmed = e.target.checked; });
    }
  },

  nextStep() {
    if (this.step === 1 && !this.draft.patient) { Utils.showToast("Please select a patient first.", "error"); return; }
    if (this.step < 6) { this.step++; this.renderWorkflow(AppLayout.getModuleContainer()); }
  },

  prevStep() {
    if (this.step > 1) { this.step--; this.renderWorkflow(AppLayout.getModuleContainer()); }
  },

  saveRequest(targetStatus) {
    if (!this.draft || !this.draft.patient) return;
    const p = this.draft.patient;
    const pol = this.draft.policy;
    const t = this.draft.treatment;
    const f = this.computeFinancials();

    if (targetStatus === "Submitted") {
      const elg = this.draft.eligibility;
      if (t.priority !== "Emergency" && (!elg || elg.eligibilityStatus === "Pending Verification" || elg.eligibilityStatus === "Not Eligible")) {
        Utils.showToast("Complete eligibility verification before submitting non-emergency pre-authorization.", "error");
        return;
      }
      const missingDocs = this.draft.documents.filter(d => d.required && d.status !== "Uploaded");
      if (missingDocs.length) {
        Utils.showToast("All mandatory supporting documents must be uploaded before submission.", "error");
        return;
      }
      if (!this.draft.confirmed) {
        Utils.showToast("Please check the submission confirmation box.", "error");
        return;
      }
      const dup = PreAuthData.findActiveDuplicate(p.patientId, pol.policyNumber, t.visitId, t.treatmentDetails);
      if (dup && dup.requestId !== this.draft.editingId) {
        Utils.showToast(`Duplicate active request ${dup.requestId} already exists.`, "error");
        return;
      }
    }

    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const reqId = this.draft.editingId || `PRE-2026-${String(this.requests.length + 1).padStart(4, "0")}`;
    const subRef = targetStatus === "Submitted" ? `INS-REF-${Math.floor(774200 + Math.random() * 9000)}` : "";

    const record = {
      requestId: reqId,
      patientId: p.patientId,
      patientName: p.fullName,
      visitId: t.visitId,
      policyId: pol.policyNumber,
      eligibilityVerificationId: this.draft.eligibility ? this.draft.eligibility.verificationId : "",
      insurerSubmissionReference: subRef,
      insuranceProvider: pol.provider,
      department: t.department,
      treatingDoctor: t.treatingDoctor,
      admissionType: t.admissionType,
      authorizationRequired: this.draft.authDetermination,
      authorizationRequirementReason: this.draft.authReason,
      treatmentDetails: t.treatmentDetails,
      procedureCode: t.procedureCode,
      diagnosis: t.diagnosis,
      diagnosisCode: t.diagnosisCode,
      clinicalJustification: t.clinicalJustification,
      plannedAdmissionDate: t.plannedAdmissionDate,
      plannedServiceDate: t.plannedServiceDate,
      expectedLos: t.expectedLos,
      expectedDischargeDate: t.expectedDischargeDate,
      treatmentLocation: t.treatmentLocation,
      priority: t.priority,
      costBreakdown: this.draft.costBreakdown,
      estimatedTreatmentCost: f.totalCost,
      requestedAmount: f.requestedAmount,
      approvedAmount: 0,
      nonCoveredCharges: 0,
      estimatedPatientContribution: f.estPat,
      supportingDocuments: this.draft.documents,
      insurerAuthorizationNumber: "",
      approvalDate: "",
      validFrom: "",
      validUntil: "",
      approvedProcedure: "",
      approvedLos: 0,
      approvalConditions: "",
      insurerRemarks: "",
      responseReference: "",
      rejectionReason: "",
      additionalInfoRequest: null,
      cancellationReason: "",
      status: targetStatus,
      emergencyException: t.priority === "Emergency",
      officerRemarks: this.draft.officerRemarks || "Request saved.",
      createdBy: `${s.name} (${s.employeeId})`,
      createdAt: nowStr,
      submittedAt: targetStatus === "Submitted" ? Utils.getRelativeDateISO(0) : "",
      submittedDateTime: targetStatus === "Submitted" ? nowStr : "",
      expectedResponseDate: targetStatus === "Submitted" ? Utils.getRelativeDateISO(1) : "",
      updatedAt: Utils.getRelativeDateISO(0),
      statusHistory: [
        {
          event: targetStatus === "Submitted" ? "Request Submitted" : (targetStatus === "Not Required" ? "Determination Recorded" : "Draft Saved"),
          status: targetStatus,
          dateTime: nowStr,
          updatedBy: `${s.name} (${s.employeeId})`,
          source: targetStatus === "Submitted" ? "Simulated Insurer" : "Insurance Portal",
          remarks: targetStatus === "Submitted" ? `Submitted ref ${subRef}` : this.draft.authReason
        }
      ]
    };

    if (this.draft.editingId) {
      const idx = this.requests.findIndex(r => r.requestId === this.draft.editingId);
      if (idx !== -1) this.requests[idx] = record;
      else this.requests.unshift(record);
    } else {
      this.requests.unshift(record);
    }

    PreAuthData.saveRequests(this.requests);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Pre-Authorization", category: "Pre-Authorization", action: targetStatus === "Submitted" ? "Request Submitted" : "Draft Saved", entityType: "PreAuth", entityId: reqId, newState: targetStatus, outcome: "Success", transactionReference: subRef, remarks: `${p.fullName} (${t.treatmentDetails})` });
    Utils.showToast(`Pre-authorization ${reqId} saved (${targetStatus}).`, "success");
    this.backToList();
  },

  // =========================================================================
  // VIEW DETAILS, TRACK, ADDITIONAL INFO & RECORD INSURER RESPONSE
  // =========================================================================
  openView(requestId, mode) {
    this.loadRequests();
    const rec = this.requests.find(r => r.requestId === requestId);
    if (!rec) return;
    this.activeRecord = rec;
    this.mode = mode;
    this.detailTab = "overview";
    this.render(AppLayout.getModuleContainer());
  },

  renderTrack(container) {
    const r = this.activeRecord;
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Track Request — ${Utils.escapeHtml(r.requestId)}</h1>
          <p>Insurer Submission Reference: ${Utils.escapeHtml(r.insurerSubmissionReference || "Pending Submission")}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'details')">View Full Details</button>
        </div>
      </div>
      <div class="ins-card" style="margin-bottom:14px;">
        <div class="elig-grid-4">
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(r.patientName)} (${Utils.escapeHtml(r.patientId)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)} / ${Utils.escapeHtml(r.policyId)}</div></div>
          <div><div class="detail-kv-label">Requested Treatment</div><div class="detail-kv-val">${Utils.escapeHtml(r.treatmentDetails)}</div></div>
          <div><div class="detail-kv-label">Current Status</div><div class="detail-kv-val"><span class="pre-badge ${this.getStatusBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></div></div>
          <div><div class="detail-kv-label">Requested Amount</div><div class="detail-kv-val">${Utils.formatINR(r.requestedAmount)}</div></div>
          <div><div class="detail-kv-label">Submitted Date</div><div class="detail-kv-val">${r.submittedDateTime || "—"}</div></div>
          <div><div class="detail-kv-label">Expected Response</div><div class="detail-kv-val">${r.expectedResponseDate ? Utils.formatDate(r.expectedResponseDate) : "—"}</div></div>
          <div><div class="detail-kv-label">Assigned Officer</div><div class="detail-kv-val">${Utils.escapeHtml(r.createdBy)}</div></div>
        </div>
      </div>
      <div class="ins-card">
        <div class="elig-section-title">Chronological Status Timeline</div>
        <div class="pre-timeline">
          ${r.statusHistory.map(h => `
            <div class="pre-timeline-item">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <strong>${Utils.escapeHtml(h.event)}</strong>
                <span class="pre-badge ${this.getStatusBadgeClass(h.status)}">${Utils.escapeHtml(h.status)}</span>
              </div>
              <div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.updatedBy)} &bull; Source: ${Utils.escapeHtml(h.source)}</div>
              <div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderAdditionalInfo(container) {
    const r = this.activeRecord;
    const req = r.additionalInfoRequest || { requestedInfo: r.insurerRemarks, requestedDocuments: "Supporting Investigation Reports", insurerRemarks: r.insurerRemarks, requestDate: r.updatedAt, dueDate: "" };
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Provide Additional Information — ${Utils.escapeHtml(r.requestId)}</h1>
          <p>Respond to insurer query without creating a duplicate request.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.backToList()">&larr; Back</button>
        </div>
      </div>
      <div class="ins-card">
        <div class="elig-banner elig-banner-warning">
          <i data-lucide="file-warning"></i>
          <div>
            <strong>Insurer Query (${Utils.formatDate(req.requestDate)}):</strong> ${Utils.escapeHtml(req.requestedInfo)}<br>
            <span>Requested Documents: ${Utils.escapeHtml(req.requestedDocuments)} &bull; ${Utils.escapeHtml(req.insurerRemarks)}</span>
          </div>
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="addInfoResp">Officer Response / Clarification</label>
          <input type="text" id="addInfoResp" class="ins-input" placeholder="Enter clarification for insurer...">
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="addInfoDocName">Attach Additional Document (Simulated)</label>
          <input type="text" id="addInfoDocName" class="ins-input" value="Additional-Investigation-Report.pdf">
        </div>
        <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.submitAdditionalInfo()">Submit Additional Information</button>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  submitAdditionalInfo() {
    const r = this.activeRecord;
    const resp = (document.getElementById("addInfoResp")?.value || "").trim();
    const docName = (document.getElementById("addInfoDocName")?.value || "").trim();
    if (!resp) { Utils.showToast("Please enter a response.", "error"); return; }

    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    r.status = "Under Review";
    r.updatedAt = Utils.getRelativeDateISO(0);
    r.supportingDocuments.push({ id: `doc-add-${Date.now()}`, name: docName || "Additional Document", type: "Additional", required: false, status: "Uploaded", uploadedDate: Utils.getRelativeDateISO(0), uploadedBy: `${s.name} (${s.employeeId})`, fileName: docName });
    r.statusHistory.push({ event: "Additional Information Submitted", status: "Under Review", dateTime: nowStr, updatedBy: `${s.name} (${s.employeeId})`, source: "Insurance Portal", remarks: resp });

    PreAuthData.saveRequests(this.requests);
    Utils.showToast("Additional information submitted.", "success");
    this.openView(r.requestId, "track");
  },

  renderRecordResponse(container) {
    const r = this.activeRecord;
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Record Simulated Insurer Response — ${Utils.escapeHtml(r.requestId)}</h1>
          <p>Prototype interface for recording simulated insurer decisions (not independent officer approval).</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.backToList()">&larr; Back</button>
        </div>
      </div>
      <div class="ins-card">
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div>
            <label class="ins-label" for="respStatus">Insurer Response Decision</label>
            <select id="respStatus" class="ins-select" onchange="PreAuthModule.toggleRespFields()">
              <option value="Under Review">Under Review</option>
              <option value="Additional Information Required">Additional Information Required</option>
              <option value="Approved" selected>Approved</option>
              <option value="Partially Approved">Partially Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
          <div><label class="ins-label" for="respRef">Response Reference</label><input type="text" id="respRef" class="ins-input" value="RESP-SIM-${Math.floor(1000 + Math.random() * 9000)}"></div>
          <div><label class="ins-label" for="respDate">Decision Date</label><input type="date" id="respDate" class="ins-input" value="${Utils.getRelativeDateISO(0)}"></div>
        </div>

        <div id="respApprovalFields" class="elig-grid-3" style="margin-bottom:14px;">
          <div><label class="ins-label" for="respAuthNo">Insurer Authorization Number</label><input type="text" id="respAuthNo" class="ins-input" value="AUTH-SIM-${Math.floor(10000 + Math.random() * 90000)}"></div>
          <div><label class="ins-label" for="respAppAmt">Approved Amount (₹)</label><input type="number" id="respAppAmt" class="ins-input" value="${r.requestedAmount}"></div>
          <div><label class="ins-label" for="respAppProc">Approved Procedure</label><input type="text" id="respAppProc" class="ins-input" value="${Utils.escapeHtml(r.treatmentDetails)}"></div>
          <div><label class="ins-label" for="respValidFrom">Valid From</label><input type="date" id="respValidFrom" class="ins-input" value="${Utils.getRelativeDateISO(0)}"></div>
          <div><label class="ins-label" for="respValidUntil">Valid Until</label><input type="date" id="respValidUntil" class="ins-input" value="${Utils.getRelativeDateISO(14)}"></div>
          <div><label class="ins-label" for="respCond">Approval Conditions</label><input type="text" id="respCond" class="ins-input" value="Subject to final itemized billing & policy terms."></div>
        </div>

        <div id="respRejectFields" class="ins-form-group hidden">
          <label class="ins-label" for="respRejectReason">Rejection Reason</label>
          <input type="text" id="respRejectReason" class="ins-input" placeholder="Enter insurer rejection reason...">
        </div>

        <div id="respAddInfoFields" class="ins-form-group hidden">
          <label class="ins-label" for="respReqInfo">Requested Information / Documents</label>
          <input type="text" id="respReqInfo" class="ins-input" placeholder="Specify information or documents requested by insurer...">
        </div>

        <div class="ins-form-group">
          <label class="ins-label" for="respRemarks">Insurer Remarks</label>
          <input type="text" id="respRemarks" class="ins-input" placeholder="Enter insurer remarks...">
        </div>

        <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.saveInsurerResponse()">Save Insurer Response</button>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  toggleRespFields() {
    const val = document.getElementById("respStatus")?.value;
    document.getElementById("respApprovalFields")?.classList.toggle("hidden", !(val === "Approved" || val === "Partially Approved"));
    document.getElementById("respRejectFields")?.classList.toggle("hidden", val !== "Rejected");
    document.getElementById("respAddInfoFields")?.classList.toggle("hidden", val !== "Additional Information Required");
  },

  saveInsurerResponse() {
    const r = this.activeRecord;
    const st = document.getElementById("respStatus")?.value;
    const remarks = document.getElementById("respRemarks")?.value || "Simulated insurer response recorded.";
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());

    if (st === "Rejected") {
      const rej = (document.getElementById("respRejectReason")?.value || "").trim();
      if (!rej) { Utils.showToast("Rejection reason is required.", "error"); return; }
      r.rejectionReason = rej;
      r.approvedAmount = 0;
    } else if (st === "Additional Information Required") {
      const reqInfo = (document.getElementById("respReqInfo")?.value || "").trim();
      if (!reqInfo) { Utils.showToast("Requested information details are required.", "error"); return; }
      r.additionalInfoRequest = { requestedInfo: reqInfo, requestedDocuments: "As specified", insurerRemarks: remarks, requestDate: Utils.getRelativeDateISO(0), dueDate: Utils.getRelativeDateISO(3) };
    } else if (st === "Approved" || st === "Partially Approved") {
      r.insurerAuthorizationNumber = document.getElementById("respAuthNo")?.value || "";
      r.approvedAmount = Number(document.getElementById("respAppAmt")?.value) || 0;
      r.approvedProcedure = document.getElementById("respAppProc")?.value || r.treatmentDetails;
      r.approvalDate = document.getElementById("respDate")?.value || Utils.getRelativeDateISO(0);
      r.validFrom = document.getElementById("respValidFrom")?.value || Utils.getRelativeDateISO(0);
      r.validUntil = document.getElementById("respValidUntil")?.value || Utils.getRelativeDateISO(14);
      r.approvalConditions = document.getElementById("respCond")?.value || "";
      r.estimatedPatientContribution = Math.max(0, r.estimatedTreatmentCost - r.approvedAmount);
    }

    r.status = st;
    r.insurerRemarks = remarks;
    r.responseReference = document.getElementById("respRef")?.value || "";
    r.updatedAt = Utils.getRelativeDateISO(0);
    r.statusHistory.push({ event: "Insurer Decision Recorded", status: st, dateTime: nowStr, updatedBy: `${s.name} (${s.employeeId})`, source: "Simulated Insurer", remarks });

    PreAuthData.saveRequests(this.requests);
    Utils.showToast(`Insurer response recorded: ${st}.`, "success");
    this.openView(r.requestId, "details");
  },

  renderDetails(container) {
    const r = this.activeRecord;
    const val = this.evaluateAuthValidity(r);
    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "treatment", label: "Treatment & Financial" },
      { id: "docs", label: "Supporting Documents" },
      { id: "decision", label: "Insurer Decision" },
      { id: "history", label: "Request History" }
    ];

    let tabBody = "";
    if (this.detailTab === "overview") {
      tabBody = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Request ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.requestId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(r.patientName)} (${Utils.escapeHtml(r.patientId)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)} / ${Utils.escapeHtml(r.policyId)}</div></div>
          <div><div class="detail-kv-label">Eligibility Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.eligibilityVerificationId || "—")}</div></div>
          <div><div class="detail-kv-label">Auth Requirement</div><div class="detail-kv-val">${Utils.escapeHtml(r.authorizationRequired)}</div></div>
          <div><div class="detail-kv-label">Status</div><div class="detail-kv-val"><span class="pre-badge ${this.getStatusBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></div></div>
        </div>
      `;
    } else if (this.detailTab === "treatment") {
      tabBody = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Treatment</div><div class="detail-kv-val">${Utils.escapeHtml(r.treatmentDetails)}</div></div>
          <div><div class="detail-kv-label">Diagnosis</div><div class="detail-kv-val">${Utils.escapeHtml(r.diagnosis)}</div></div>
          <div><div class="detail-kv-label">Department / Doctor</div><div class="detail-kv-val">${Utils.escapeHtml(r.department)} / ${Utils.escapeHtml(r.treatingDoctor)}</div></div>
        </div>
        <div class="elig-grid-4">
          <div class="fin-box"><div class="fin-label">Estimated Cost</div><div class="fin-amount">${Utils.formatINR(r.estimatedTreatmentCost)}</div></div>
          <div class="fin-box"><div class="fin-label">Requested Amount</div><div class="fin-amount">${Utils.formatINR(r.requestedAmount)}</div></div>
          <div class="fin-box"><div class="fin-label">Approved Amount</div><div class="fin-amount">${Utils.formatINR(r.approvedAmount)}</div></div>
          <div class="fin-box"><div class="fin-label">Est. Patient Contribution</div><div class="fin-amount">${Utils.formatINR(r.estimatedPatientContribution)}</div></div>
        </div>
      `;
    } else if (this.detailTab === "docs") {
      tabBody = r.supportingDocuments.map(d => `<div class="elig-checklist-row"><span>${Utils.escapeHtml(d.name)}</span><span class="type-badge">${Utils.escapeHtml(d.status)}</span></div>`).join("");
    } else if (this.detailTab === "decision") {
      tabBody = `
        <div class="elig-banner elig-banner-info"><i data-lucide="info"></i><span>Pre-authorization is not a guarantee of final claim payment.</span></div>
        ${val && val.warn ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>${Utils.escapeHtml(val.warn)}</span></div>` : ""}
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Authorization Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.insurerAuthorizationNumber || "Pending")}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${Utils.formatINR(r.approvedAmount)}</div></div>
          <div><div class="detail-kv-label">Validity</div><div class="detail-kv-val">${val ? `<span class="pol-badge ${val.cls}">${Utils.escapeHtml(val.label)}</span>` : "—"}</div></div>
          <div style="grid-column:span 3;"><div class="detail-kv-label">Conditions / Rejection Reason</div><div class="detail-kv-val">${Utils.escapeHtml(r.rejectionReason || r.approvalConditions || r.insurerRemarks || "—")}</div></div>
        </div>
      `;
    } else if (this.detailTab === "history") {
      tabBody = `<div class="pre-timeline">${r.statusHistory.map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.event)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.updatedBy)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}</div>`;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Pre-Authorization Details — ${Utils.escapeHtml(r.requestId)}</h1>
          <p>${Utils.escapeHtml(r.patientName)} &bull; ${Utils.escapeHtml(r.insuranceProvider)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">Print Authorization Summary</button>
          ${["Submitted", "Under Review", "Additional Information Required"].includes(r.status) ? `<button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'response')">Record Insurer Response</button>` : ""}
          ${!["Cancelled", "Rejected", "Expired"].includes(r.status) ? `<button type="button" class="ins-btn ins-btn-danger" onclick="PreAuthModule.promptCancel('${Utils.escapeHtml(r.requestId)}')">Cancel Request</button>` : ""}
        </div>
      </div>
      <div class="ins-card">
        <div class="settings-tabs elig-no-print">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.detailTab === t.id ? "active" : ""}" onclick="PreAuthModule.detailTab='${t.id}'; PreAuthModule.renderDetails(AppLayout.getModuleContainer())">${t.label}</button>`).join("")}
        </div>
        ${tabBody}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  promptCancel(requestId) {
    AppLayout.openModal(
      "Cancel Pre-Authorization Request",
      `<div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="cancelReasonInp">Cancellation Reason (Required)</label><input type="text" id="cancelReasonInp" class="ins-input" placeholder="Enter reason for cancellation..."></div>`,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button><button type="button" class="ins-btn ins-btn-danger" onclick="PreAuthModule.confirmCancel('${Utils.escapeHtml(requestId)}')">Confirm Cancel</button>`
    );
  },

  confirmCancel(requestId) {
    const reason = (document.getElementById("cancelReasonInp")?.value || "").trim();
    if (!reason) { Utils.showToast("Cancellation reason is required.", "error"); return; }
    const r = this.requests.find(item => item.requestId === requestId);
    if (!r) return;
    r.status = "Cancelled";
    r.cancellationReason = reason;
    r.updatedAt = Utils.getRelativeDateISO(0);
    r.statusHistory.push({ event: "Request Cancelled", status: "Cancelled", dateTime: Utils.formatDateTime(new Date()), updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`, source: "Insurance Portal", remarks: reason });
    PreAuthData.saveRequests(this.requests);
    AppLayout.closeModal();
    Utils.showToast(`Request ${requestId} cancelled.`, "info");
    this.openView(requestId, "details");
  }
};
