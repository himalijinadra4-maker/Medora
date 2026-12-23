/**
 * CLAIM-CREATION.JS — INS-P1-007 Claim Creation Module
 * Main Page (5 KPIs, 3 Tabs: Ready for Claim, Draft Claims, Generated Claims),
 * 7-Step Generate Claim Workflow, Duplicate Prevention, View, Revise & Print.
 */
const ClaimCreationModule = {
  episodes: [],
  claims: [],
  mode: "list", // list | workflow | details | print
  activeTab: "ready", // ready | drafts | generated
  searchText: "",
  filterProvider: "All",
  filterVisitType: "All",
  filterDept: "All",
  filterReadiness: "All",
  currentPage: 1,
  rowsPerPage: 8,

  step: 1,
  draft: null,
  activeClaim: null,
  detailTab: "overview",

  loadData() {
    this.episodes = ClaimCreationData.getCompletedEpisodes();
    this.claims = ClaimCreationData.getCreatedClaims();
  },

  render(container) {
    this.loadData();
    if (this.mode === "workflow" && this.draft) { this.renderWorkflow(container); return; }
    if (this.mode === "details" && this.activeClaim) { this.renderDetails(container); return; }
    if (this.mode === "print" && this.activeClaim) { this.renderPrintView(container); return; }
    this.mode = "list";
    this.renderMainPage(container);
  },

  evaluateReadiness(ep) {
    const existing = this.claims.find(c => c.visitId === ep.visitId && c.creationStatus === "Generated");
    if (existing) return { status: "Claim Already Generated", reason: `Generated claim ${existing.claimId} exists.`, badge: "cc-generated" };
    if (ep.billingStatus !== "Finalized") return { status: "Pending Billing Information", reason: `Billing status is ${ep.billingStatus}.`, badge: "cc-pending-info" };

    const elg = EligibilityData.getInitialRecords().find(e => e.patientId === ep.patientId);
    if (!elg || elg.eligibilityStatus === "Pending Verification") {
      if (ep.emergencyException) return { status: "Ready", reason: "Emergency exception — retrospective verification allowed.", badge: "cc-ready" };
      return { status: "Pending Eligibility", reason: "Eligibility verification is pending.", badge: "cc-pending-info" };
    }

    const pol = EligibilityData.getAllPolicies().find(pl => pl.patientId === ep.patientId && pl.policyNumber === ep.policyId);
    if (pol && pol.preAuthRequired && !ep.emergencyException) {
      const auth = PreAuthData.getRequests().find(a => a.patientId === ep.patientId && a.policyId === ep.policyId && a.status !== "Cancelled");
      if (!auth || !["Approved", "Partially Approved"].includes(auth.status)) {
        return { status: "Pending Authorization Review", reason: "Pre-authorization decision pending.", badge: "cc-pending-info" };
      }
    }

    const cop = CopaymentData.getRecords().find(c => c.visitId === ep.visitId && c.calculationStatus !== "Superseded");
    if (!cop) return { status: "Pending Copayment", reason: "Copayment calculation not found.", badge: "cc-pending-info" };

    return { status: "Ready", reason: "All requirements satisfied.", badge: "cc-ready" };
  },

  getEpisodeTotal(ep) {
    return (ep.billingLines || []).reduce((s, l) => s + ((l.qty * l.unitPrice) - (l.discount || 0)), 0);
  },

  getStatusBadgeClass(status) {
    const map = {
      "Ready": "cc-ready",
      "Generated": "cc-generated",
      "Pending Information": "cc-pending-info",
      "Draft": "cc-draft",
      "Superseded": "cc-superseded",
      "Cancelled": "cc-cancelled"
    };
    return map[status] || "cc-pending-info";
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const readyList = this.episodes.filter(ep => this.evaluateReadiness(ep).status === "Ready");
    const draftClaims = this.claims.filter(c => ["Draft", "Pending Information", "Ready for Generation"].includes(c.creationStatus));
    const pendingInfoCount = this.claims.filter(c => c.creationStatus === "Pending Information").length;
    const generatedClaims = this.claims.filter(c => c.creationStatus === "Generated");
    const totalGeneratedAmt = generatedClaims.reduce((s, c) => s + (Number(c.proposedClaimAmount) || 0), 0);

    const providers = Array.from(new Set(this.episodes.map(e => e.insuranceProvider))).sort();
    const depts = Array.from(new Set(this.episodes.map(e => e.department))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claim Creation</h1>
          <p>Generate insurance claims from completed patient services and billing information.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimCreationModule.startNew()">
            <i data-lucide="plus"></i>
            <span>+ Generate Claim</span>
          </button>
        </div>
      </div>

      <div class="cc-kpi-grid">
        <button type="button" class="cc-kpi-card kpi-ready ${this.activeTab === "ready" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('ready')">
          <div class="kpi-top"><span class="kpi-label">Ready for Claim Creation</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${readyList.length}</div>
          <div class="kpi-sub">Completed visits ready</div>
        </button>
        <button type="button" class="cc-kpi-card kpi-draft ${this.activeTab === "drafts" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('drafts')">
          <div class="kpi-top"><span class="kpi-label">Draft Claims</span><span class="kpi-icon"><i data-lucide="file-edit"></i></span></div>
          <div class="kpi-value">${draftClaims.length}</div>
          <div class="kpi-sub">In-progress drafts</div>
        </button>
        <button type="button" class="cc-kpi-card kpi-pending" onclick="ClaimCreationModule.switchTab('drafts')">
          <div class="kpi-top"><span class="kpi-label">Pending Information</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="alert-triangle"></i></span></div>
          <div class="kpi-value">${pendingInfoCount}</div>
          <div class="kpi-sub">Missing required details</div>
        </button>
        <button type="button" class="cc-kpi-card kpi-generated ${this.activeTab === "generated" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('generated')">
          <div class="kpi-top"><span class="kpi-label">Generated Claims</span><span class="kpi-icon" style="background:#EFF6FF;color:#1D4ED8;"><i data-lucide="file-plus-2"></i></span></div>
          <div class="kpi-value">${generatedClaims.length}</div>
          <div class="kpi-sub">Not yet submitted</div>
        </button>
        <div class="cc-kpi-card" style="cursor:default;">
          <div class="kpi-top"><span class="kpi-label">Total Generated Claim Amt</span><span class="kpi-icon"><i data-lucide="indian-rupee"></i></span></div>
          <div class="kpi-value" style="font-size:18px;">${Utils.formatINR(totalGeneratedAmt)}</div>
          <div class="kpi-sub">Active generated claims</div>
        </div>
      </div>

      <div class="settings-tabs" style="margin-bottom:12px;">
        <button type="button" class="settings-tab-btn ${this.activeTab === "ready" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('ready')">Ready for Claim (${this.episodes.length})</button>
        <button type="button" class="settings-tab-btn ${this.activeTab === "drafts" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('drafts')">Draft Claims (${draftClaims.length})</button>
        <button type="button" class="settings-tab-btn ${this.activeTab === "generated" ? "active" : ""}" onclick="ClaimCreationModule.switchTab('generated')">Generated Claims (${this.claims.filter(c => c.creationStatus === "Generated" || c.creationStatus === "Superseded" || c.creationStatus === "Cancelled").length})</button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="cc-filter-grid">
            <input type="text" id="ccSearchInput" class="ins-input" placeholder="Search Claim ID, Patient, MRN, Visit ID, Policy, Provider..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="ccProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="ccVisitFilter" class="ins-select">
              <option value="All">All Visit Types</option>
              <option value="OPD" ${this.filterVisitType === "OPD" ? "selected" : ""}>OPD</option>
              <option value="IPD" ${this.filterVisitType === "IPD" ? "selected" : ""}>IPD</option>
              <option value="Day Care" ${this.filterVisitType === "Day Care" ? "selected" : ""}>Day Care</option>
            </select>
            <select id="ccDeptFilter" class="ins-select">
              <option value="All">All Departments</option>
              ${depts.map(d => `<option value="${Utils.escapeHtml(d)}" ${this.filterDept === d ? "selected" : ""}>${Utils.escapeHtml(d)}</option>`).join("")}
            </select>
            <select id="ccReadinessFilter" class="ins-select">
              <option value="All">All Readiness / Status</option>
              <option value="Ready">Ready</option>
              <option value="Pending Billing Information">Pending Billing Information</option>
              <option value="Pending Eligibility">Pending Eligibility</option>
              <option value="Claim Already Generated">Claim Already Generated</option>
              <option value="Generated">Generated</option>
              <option value="Draft">Draft</option>
              <option value="Pending Information">Pending Information</option>
            </select>
            <select id="ccRowsSelect" class="ins-select">
              <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5 rows</option>
              <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8 rows</option>
              <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15 rows</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll" id="ccTableWrap"></div>
        <div id="ccEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="ccPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("ccSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("ccProviderFilter")?.value || "All";
      this.filterVisitType = document.getElementById("ccVisitFilter")?.value || "All";
      this.filterDept = document.getElementById("ccDeptFilter")?.value || "All";
      this.filterReadiness = document.getElementById("ccReadinessFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("ccSearchInput")?.addEventListener("input", sync);
    ["ccProviderFilter", "ccVisitFilter", "ccDeptFilter", "ccReadinessFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
    document.getElementById("ccRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });
  },

  switchTab(tab) {
    this.activeTab = tab;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refresh() {
    this.loadData();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Claim creation records refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.searchText = "";
    this.filterProvider = "All";
    this.filterVisitType = "All";
    this.filterDept = "All";
    this.filterReadiness = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const wrap = document.getElementById("ccTableWrap");
    const emptyEl = document.getElementById("ccEmptyState");
    const pagEl = document.getElementById("ccPagination");

    if (this.activeTab === "ready") {
      const filtered = this.episodes.filter(ep => {
        const rd = this.evaluateReadiness(ep);
        if (this.filterProvider !== "All" && ep.insuranceProvider !== this.filterProvider) return false;
        if (this.filterVisitType !== "All" && ep.visitType !== this.filterVisitType) return false;
        if (this.filterDept !== "All" && ep.department !== this.filterDept) return false;
        if (this.filterReadiness !== "All" && rd.status !== this.filterReadiness) return false;
        if (q && !`${ep.visitId} ${ep.patientName} ${ep.patientId} ${ep.policyId} ${ep.insuranceProvider}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
      if (this.currentPage > totalPages) this.currentPage = totalPages;
      const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

      if (!rows.length) {
        wrap.innerHTML = "";
        emptyEl.classList.remove("hidden");
        emptyEl.innerHTML = `<i data-lucide="file-search"></i><h4>No matching completed visits</h4>`;
        pagEl.innerHTML = "";
      } else {
        emptyEl.classList.add("hidden");
        wrap.innerHTML = `
          <table class="ins-table">
            <thead>
              <tr>
                <th>Visit ID</th><th>Patient Name</th><th>Patient ID / MRN</th><th>Visit Type</th><th>Department</th>
                <th>Insurance Provider</th><th>Completion Date</th><th class="num">Total Charges</th><th>Billing Status</th><th>Claim Readiness</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(ep => {
                const rd = this.evaluateReadiness(ep);
                return `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(ep.visitId)}</td>
                    <td style="font-weight:600;">${Utils.escapeHtml(ep.patientName)}</td>
                    <td class="font-mono">${Utils.escapeHtml(ep.patientId)}</td>
                    <td>${Utils.escapeHtml(ep.visitType)}</td>
                    <td>${Utils.escapeHtml(ep.department)}</td>
                    <td>${Utils.escapeHtml(ep.insuranceProvider)}</td>
                    <td>${Utils.formatDate(ep.serviceCompletionDate)}</td>
                    <td class="num" style="font-weight:600;">${Utils.formatINR(this.getEpisodeTotal(ep))}</td>
                    <td><span class="type-badge">${Utils.escapeHtml(ep.billingStatus)}</span></td>
                    <td><span class="cc-badge ${rd.badge}" title="${Utils.escapeHtml(rd.reason)}">${Utils.escapeHtml(rd.status)}</span></td>
                    <td>
                      <div style="display:flex; gap:5px;">
                        ${rd.status === "Claim Already Generated"
                          ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.viewClaimByVisit('${Utils.escapeHtml(ep.visitId)}')">View Claim</button>`
                          : `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimCreationModule.startFromVisit('${Utils.escapeHtml(ep.visitId)}')">${rd.status === "Ready" ? "Generate Claim" : "Review Missing"}</button>`
                        }
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        `;
        pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} completed episodes</span>`;
      }
    } else {
      const targetStatuses = this.activeTab === "drafts"
        ? ["Draft", "Pending Information", "Ready for Generation"]
        : ["Generated", "Superseded", "Cancelled"];

      const filtered = this.claims.filter(c => {
        if (!targetStatuses.includes(c.creationStatus)) return false;
        if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
        if (this.filterVisitType !== "All" && c.visitType !== this.filterVisitType) return false;
        if (this.filterDept !== "All" && c.department !== this.filterDept) return false;
        if (this.filterReadiness !== "All" && c.creationStatus !== this.filterReadiness) return false;
        if (q && !`${c.claimId} ${c.patientName} ${c.patientId} ${c.visitId} ${c.policyId} ${c.authorizationNumber} ${c.insuranceProvider}`.toLowerCase().includes(q)) return false;
        return true;
      });

      const total = filtered.length;
      const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

      if (!rows.length) {
        wrap.innerHTML = "";
        emptyEl.classList.remove("hidden");
        emptyEl.innerHTML = `<i data-lucide="file-plus-2"></i><h4>No claims found in this tab</h4>`;
        pagEl.innerHTML = "";
      } else {
        emptyEl.classList.add("hidden");
        wrap.innerHTML = `
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th><th>Patient Name</th><th>Patient ID</th><th>Visit ID</th><th>Insurance Provider</th>
                <th>Claim Type</th><th class="num">Total Charges</th><th class="num">Patient Resp.</th><th class="num">Proposed Claim</th>
                <th>Created Date</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(c => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)} <span class="type-badge">v${c.claimVersion}</span></td>
                  <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
                  <td class="font-mono">${Utils.escapeHtml(c.patientId)}</td>
                  <td class="font-mono">${Utils.escapeHtml(c.visitId)}</td>
                  <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
                  <td><span class="type-badge">${Utils.escapeHtml(c.claimType)}</span></td>
                  <td class="num">${Utils.formatINR(c.netServiceCharges)}</td>
                  <td class="num" style="color:#92400E;">${Utils.formatINR(c.patientResponsibility)}</td>
                  <td class="num" style="font-weight:700; color:#1D4ED8;">${Utils.formatINR(c.proposedClaimAmount)}</td>
                  <td>${Utils.formatDate(c.generatedAt)}</td>
                  <td><span class="cc-badge ${this.getStatusBadgeClass(c.creationStatus)}">${Utils.escapeHtml(c.creationStatus)}</span></td>
                  <td>
                    <div style="display:flex; gap:5px;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'details')">View</button>
                      ${["Draft", "Pending Information"].includes(c.creationStatus) ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimCreationModule.continueDraft('${Utils.escapeHtml(c.claimId)}')">Continue</button>` : ""}
                      ${c.creationStatus === "Generated" && c.submissionStatus !== "Submitted" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'validation');">Validate Claim</button>` : ""}
                      ${c.submissionStatus === "Submitted" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimTrackingModule.openTrack('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'tracking');">Track Claim</button>` : ""}
                      ${c.creationStatus === "Generated" && c.submissionStatus !== "Submitted" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimCreationModule.reviseClaim('${Utils.escapeHtml(c.claimId)}')">Revise</button>` : ""}
                      <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'print')">Print</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        `;
        pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} claims</span>`;
      }
    }
    if (window.lucide) lucide.createIcons();
  },

  viewClaimByVisit(visitId) {
    const c = this.claims.find(cl => cl.visitId === visitId && cl.creationStatus === "Generated") || this.claims.find(cl => cl.visitId === visitId);
    if (c) this.openView(c.claimId, "details");
  },

  // =========================================================================
  // 7-STEP GENERATE CLAIM WORKFLOW
  // =========================================================================
  buildDraftFromEpisode(ep) {
    const pol = ep ? EligibilityData.getAllPolicies().find(p => p.patientId === ep.patientId && p.policyNumber === ep.policyId) : null;
    const elg = ep ? EligibilityData.getInitialRecords().find(e => e.patientId === ep.patientId) : null;
    const auth = ep ? PreAuthData.getRequests().find(a => a.patientId === ep.patientId && a.policyId === ep.policyId && a.status !== "Cancelled") : null;
    const cop = ep ? CopaymentData.getRecords().find(c => c.visitId === ep.visitId && c.calculationStatus !== "Superseded") : null;

    const docs = [
      { name: "Insurance Membership Details", type: "Policy", required: true, status: pol ? "Available" : "Missing", source: "Policy Details", addedDate: Utils.getRelativeDateISO(0) },
      { name: "Eligibility Verification Summary", type: "Eligibility", required: true, status: elg ? "Available" : "Missing", source: "Eligibility Check", addedDate: elg ? elg.verificationDate : "" },
      { name: "Pre-Authorization Approval", type: "Authorization", required: Boolean(pol && pol.preAuthRequired), status: auth && ["Approved", "Partially Approved"].includes(auth.status) ? "Available" : (pol && pol.preAuthRequired ? "Missing" : "Not Required"), source: "Pre-Authorization", addedDate: auth ? auth.updatedAt : "" },
      { name: "Final Bill", type: "Billing", required: true, status: ep && ep.billingStatus === "Finalized" ? "Available" : "Missing", source: "Billing", addedDate: ep ? ep.billingDate : "" },
      { name: "Itemized Bill", type: "Billing", required: true, status: ep && ep.billingStatus === "Finalized" ? "Available" : "Missing", source: "Billing", addedDate: ep ? ep.billingDate : "" },
      { name: "Claim Form", type: "Form", required: true, status: "Attached", source: "Claim Creation", addedDate: Utils.getRelativeDateISO(0) },
      { name: "Discharge Summary", type: "Clinical", required: Boolean(ep && ep.visitType === "IPD"), status: ep && ep.dischargeDate ? "Available" : "Not Required", source: "Clinical Summary", addedDate: ep ? ep.dischargeDate : "" },
      { name: "Payment Proof", type: "Financial", required: Boolean(ep && ep.recommendedClaimType === "Reimbursement"), status: ep && ep.recommendedClaimType === "Reimbursement" ? "Missing" : "Not Required", source: "Reimbursement", addedDate: "" }
    ];

    return {
      editingId: null,
      supersedesId: null,
      version: 1,
      searchQuery: "",
      episode: ep,
      policy: pol,
      eligibility: elg,
      preAuth: auth,
      copayment: cop,
      claimType: ep ? ep.recommendedClaimType : "Cashless",
      includedLineIds: ep ? ep.billingLines.map(l => l.lineId) : [],
      documents: docs,
      remarks: "",
      conf1: false,
      conf2: false,
      conf3: false
    };
  },

  startNew() {
    this.draft = this.buildDraftFromEpisode(null);
    this.step = 1;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  startFromVisit(visitId) {
    const ep = this.episodes.find(e => e.visitId === visitId);
    if (!ep) return;
    this.draft = this.buildDraftFromEpisode(ep);
    this.step = 2;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  continueDraft(claimId) {
    const c = this.claims.find(cl => cl.claimId === claimId);
    if (!c) return;
    const ep = this.episodes.find(e => e.visitId === c.visitId) || this.episodes[0];
    this.draft = this.buildDraftFromEpisode(ep);
    this.draft.editingId = c.claimId;
    this.draft.version = c.claimVersion;
    this.draft.claimType = c.claimType;
    this.draft.documents = c.requiredDocuments;
    this.draft.remarks = c.remarks || "";
    this.step = 2;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  reviseClaim(claimId) {
    const c = this.claims.find(cl => cl.claimId === claimId);
    if (!c) return;
    const ep = this.episodes.find(e => e.visitId === c.visitId) || this.episodes[0];
    this.draft = this.buildDraftFromEpisode(ep);
    this.draft.supersedesId = c.claimId;
    this.draft.version = c.claimVersion + 1;
    this.draft.claimType = c.claimType;
    this.draft.remarks = `Revised from ${c.claimId} (v${c.claimVersion}).`;
    this.step = 4;
    this.mode = "workflow";
    Utils.showToast(`Revising ${c.claimId} as v${this.draft.version}.`, "info");
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.draft = null;
    this.activeClaim = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderWorkflow(container) {
    const steps = ["Completed Visit", "Insurance & Elig.", "Pre-Auth Review", "Services & Billing", "Copay & Totals", "Docs & Readiness", "Review & Generate"];
    let body = "";
    if (this.step === 1) body = this.renderStep1();
    else if (this.step === 2) body = this.renderStep2();
    else if (this.step === 3) body = this.renderStep3();
    else if (this.step === 4) body = this.renderStep4();
    else if (this.step === 5) body = this.renderStep5();
    else if (this.step === 6) body = this.renderStep6();
    else if (this.step === 7) body = this.renderStep7();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Generate Claim ${this.draft.supersedesId ? `(Revision v${this.draft.version})` : ""}</h1>
          <p>Consolidate completed clinical services, finalized billing, and cost-sharing into an insurance claim.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.backToList()">&larr; Back to Claim Creation</button>
        </div>
      </div>

      <div class="cc-stepper-7">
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
            ${this.step > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.prevStep()">&larr; Back</button>` : ""}
            <button type="button" class="ins-btn ins-btn-ghost" onclick="ClaimCreationModule.backToList()">Cancel</button>
          </div>
          <div class="elig-actions-group">
            ${this.draft.episode ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.saveClaim('Draft')">Save Draft</button>` : ""}
            ${this.step < 7
              ? `<button type="button" class="ins-btn ins-btn-primary" onclick="ClaimCreationModule.nextStep()">Next &rarr;</button>`
              : `<button type="button" class="ins-btn ins-btn-primary" onclick="ClaimCreationModule.saveClaim('Generated')">Generate Claim</button>`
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
    const matches = this.episodes.filter(e => !q || `${e.patientName} ${e.patientId} ${e.visitId} ${e.admissionId}`.toLowerCase().includes(q));
    const ep = this.draft.episode;

    return `
      <div class="elig-section-title">Step 1: Patient &amp; Completed Service Episode</div>
      <div class="ins-form-group" style="max-width:480px;">
        <label class="ins-label" for="ccWfSearch">Search by Patient Name, ID / MRN, Visit ID, or Admission ID</label>
        <input type="text" id="ccWfSearch" class="ins-input" placeholder="e.g. PAT-8842, VST-2026-4102" value="${Utils.escapeHtml(this.draft.searchQuery)}">
      </div>
      <div style="max-height:200px; overflow-y:auto; margin-bottom:14px;">
        ${matches.map(e => `
          <div class="elig-patient-card ${ep && ep.visitId === e.visitId ? "selected" : ""}" onclick="ClaimCreationModule.selectEpisode('${e.visitId}')">
            <div>
              <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(e.patientName)} <span class="font-mono" style="color:#6B7280;">(${Utils.escapeHtml(e.patientId)})</span></div>
              <div style="font-size:11.5px; color:#6B7280;">Visit: ${Utils.escapeHtml(e.visitId)} (${Utils.escapeHtml(e.visitType)}) &bull; ${Utils.escapeHtml(e.department)} &bull; Completed: ${Utils.formatDate(e.serviceCompletionDate)}</div>
            </div>
            <span class="type-badge">${Utils.escapeHtml(e.serviceStatus)}</span>
          </div>
        `).join("")}
      </div>
      ${ep ? `
        <div class="elig-grid-4">
          <div><div class="detail-kv-label">Patient Name</div><div class="detail-kv-val">${Utils.escapeHtml(ep.patientName)}</div></div>
          <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(ep.patientId)}</div></div>
          <div><div class="detail-kv-label">Visit ID / Type</div><div class="detail-kv-val">${Utils.escapeHtml(ep.visitId)} (${Utils.escapeHtml(ep.visitType)})</div></div>
          <div><div class="detail-kv-label">Department / Doctor</div><div class="detail-kv-val">${Utils.escapeHtml(ep.department)} / ${Utils.escapeHtml(ep.treatingDoctor)}</div></div>
          <div><div class="detail-kv-label">Admission / Start</div><div class="detail-kv-val">${Utils.formatDate(ep.admissionDate)}</div></div>
          <div><div class="detail-kv-label">Service Completion</div><div class="detail-kv-val">${Utils.formatDate(ep.serviceCompletionDate)}</div></div>
          <div><div class="detail-kv-label">Discharge Date</div><div class="detail-kv-val">${Utils.formatDate(ep.dischargeDate)}</div></div>
          <div><div class="detail-kv-label">Service Status</div><div class="detail-kv-val">${Utils.escapeHtml(ep.serviceStatus)}</div></div>
        </div>
      ` : ""}
    `;
  },

  selectEpisode(visitId) {
    const ep = this.episodes.find(e => e.visitId === visitId);
    if (!ep) return;
    const q = this.draft.searchQuery;
    this.draft = this.buildDraftFromEpisode(ep);
    this.draft.searchQuery = q;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep2() {
    const pol = this.draft.policy;
    const elg = this.draft.eligibility;
    const ep = this.draft.episode;
    return `
      <div class="elig-section-title">Step 2: Insurance &amp; Eligibility Verification</div>
      <div class="elig-grid-2">
        <div class="drawer-section">
          <div class="drawer-section-title">Insurance Information</div>
          <div class="elig-grid-2" style="margin-bottom:10px;">
            <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(pol.provider)}</div></div>
            <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.policyNumber)}</div></div>
            <div><div class="detail-kv-label">Policy Type</div><div class="detail-kv-val">${Utils.escapeHtml(pol.policyType)}</div></div>
            <div><div class="detail-kv-label">Available Balance</div><div class="detail-kv-val">${Utils.formatINR(pol.availableCoverage)}</div></div>
          </div>
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(ep.patientId)}', '${Utils.escapeHtml(pol.policyNumber)}'); AppLayout.navigate('policy');">View Policy</button>
        </div>
        <div class="drawer-section">
          <div class="drawer-section-title">Eligibility Verification</div>
          <div class="elig-grid-2" style="margin-bottom:10px;">
            <div><div class="detail-kv-label">Verification ID</div><div class="detail-kv-val font-mono">${elg ? Utils.escapeHtml(elg.verificationId) : "Missing"}</div></div>
            <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${elg ? Utils.escapeHtml(elg.eligibilityStatus) : "Pending Verification"}</div></div>
            <div><div class="detail-kv-label">Verification Date</div><div class="detail-kv-val">${elg ? Utils.formatDate(elg.verificationDate) : "—"}</div></div>
            <div><div class="detail-kv-label">Service Delivery Date</div><div class="detail-kv-val">${Utils.formatDate(ep.serviceCompletionDate)}</div></div>
          </div>
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EligibilityModule.startFromPolicy('${Utils.escapeHtml(ep.patientId)}', '${Utils.escapeHtml(pol.policyNumber)}')">Verify / View Eligibility</button>
        </div>
      </div>
    `;
  },

  renderStep3() {
    const auth = this.draft.preAuth;
    const pol = this.draft.policy;
    const ep = this.draft.episode;
    const epTotal = this.getEpisodeTotal(ep);

    return `
      <div class="elig-section-title">Step 3: Pre-Authorization Review</div>
      ${ep.emergencyException ? `<div class="elig-banner elig-banner-danger"><i data-lucide="siren"></i><span><strong>Emergency Service Exception:</strong> Retrospective authorization tracking preserved.</span></div>` : ""}
      ${!pol.preAuthRequired
        ? `<div class="elig-banner elig-banner-success"><i data-lucide="check-circle-2"></i><span><strong>Pre-Authorization Not Required</strong> for this policy/service.</span></div>`
        : (!auth
          ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>Required pre-authorization record is unavailable. You may save as draft.</span></div>`
          : `
            ${auth.status === "Partially Approved" ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>Authorization is Partially Approved (${Utils.formatINR(auth.approvedAmount)}).</span></div>` : ""}
            ${epTotal > auth.approvedAmount && auth.approvedAmount > 0 ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>Actual charges (${Utils.formatINR(epTotal)}) exceed approved authorization (${Utils.formatINR(auth.approvedAmount)}).</span></div>` : ""}
            <div class="elig-grid-4">
              <div><div class="detail-kv-label">Request ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(auth.requestId)}</div></div>
              <div><div class="detail-kv-label">Auth Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(auth.insurerAuthorizationNumber || "Pending")}</div></div>
              <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${Utils.escapeHtml(auth.status)}</div></div>
              <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${auth.approvedAmount > 0 ? Utils.formatINR(auth.approvedAmount) : "Pending"}</div></div>
            </div>
          `)
      }
    `;
  },

  renderStep4() {
    const ep = this.draft.episode;
    const c = ep.clinicalInfo;
    return `
      <div class="elig-section-title">Step 4: Completed Services, Billing &amp; Minimum Clinical Info</div>
      ${ep.billingStatus !== "Finalized" ? `<div class="elig-banner elig-banner-danger"><i data-lucide="alert-circle"></i><span><strong>Billing Correction Required:</strong> Billing status is ${Utils.escapeHtml(ep.billingStatus)}. Finalized billing is required before generating a completed claim.</span></div>` : ""}

      <div class="elig-grid-4" style="margin-bottom:14px; padding:10px 12px; background:#F9FAFB; border-radius:8px; border:1px solid #E5E7EB;">
        <div><div class="detail-kv-label">Bill Reference</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(ep.billReference)}</div></div>
        <div><div class="detail-kv-label">Billing Date</div><div class="detail-kv-val">${Utils.formatDate(ep.billingDate)}</div></div>
        <div><div class="detail-kv-label">Billing Status</div><div class="detail-kv-val">${Utils.escapeHtml(ep.billingStatus)}</div></div>
        <div><div class="detail-kv-label">Net Bill Amount</div><div class="detail-kv-val">${Utils.formatINR(this.getEpisodeTotal(ep))}</div></div>
      </div>

      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px;">
        <table class="ins-table" style="min-width:780px;">
          <thead>
            <tr><th>Include</th><th>Line ID</th><th>Date</th><th>Code</th><th>Description</th><th>Category</th><th class="num">Qty</th><th class="num">Net Charge</th><th>Coverage</th></tr>
          </thead>
          <tbody>
            ${ep.billingLines.map(l => `
              <tr>
                <td><input type="checkbox" class="cc-line-chk" data-line="${l.lineId}" ${this.draft.includedLineIds.includes(l.lineId) ? "checked" : ""}></td>
                <td class="font-mono">${Utils.escapeHtml(l.lineId)}</td>
                <td>${Utils.formatDate(l.date)}</td>
                <td class="font-mono">${Utils.escapeHtml(l.code)}</td>
                <td style="font-weight:600;">${Utils.escapeHtml(l.description)}</td>
                <td>${Utils.escapeHtml(l.category)}</td>
                <td class="num">${l.qty}</td>
                <td class="num" style="font-weight:600;">${Utils.formatINR((l.qty * l.unitPrice) - (l.discount || 0))}</td>
                <td><span class="type-badge">${Utils.escapeHtml(l.coverageStatus)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="drawer-section">
        <div class="drawer-section-title">Minimum Required Clinical Information</div>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Primary Diagnosis</div><div class="detail-kv-val">${Utils.escapeHtml(c.primaryDiagnosis)} (${Utils.escapeHtml(c.diagnosisCode)})</div></div>
          <div><div class="detail-kv-label">Procedure</div><div class="detail-kv-val">${Utils.escapeHtml(c.procedureName)} (${Utils.escapeHtml(c.procedureCode)})</div></div>
          <div><div class="detail-kv-label">Medical Necessity Summary</div><div class="detail-kv-val">${Utils.escapeHtml(c.medicalNecessitySummary)}</div></div>
        </div>
      </div>
    `;
  },

  computeFinancials() {
    const ep = this.draft.episode;
    const lines = ep.billingLines.filter(l => this.draft.includedLineIds.includes(l.lineId));
    const net = lines.reduce((s, l) => s + ((l.qty * l.unitPrice) - (l.discount || 0)), 0);
    const cop = this.draft.copayment;
    const copMismatch = cop && Math.abs(cop.totalServiceCost - net) > 1;

    const nonCov = lines.filter(l => l.coverageStatus === "Not Covered").reduce((s, l) => s + (l.qty * l.unitPrice), 0);
    const ded = cop ? cop.deductibleApplied : 0;
    const copay = cop ? (cop.fixedCopayment + Math.round((net - nonCov - ded) * (cop.percentageCopayment / 100))) : 0;
    const coins = cop ? cop.coinsuranceAmount : 0;
    const unres = cop ? cop.unresolvedAmount : 0;
    const patResp = cop && !copMismatch ? cop.patientPayable : (nonCov + ded + copay + coins);
    const propClaim = Math.max(0, net - patResp - unres);

    return { net, nonCov, ded, copay, coins, unres, patResp, propClaim, copMismatch };
  },

  renderStep5() {
    const cop = this.draft.copayment;
    const f = this.computeFinancials();
    return `
      <div class="elig-section-title">Step 5: Copayment, Claim Type &amp; Financial Summary</div>
      ${!cop ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>No completed copayment calculation found. <button type="button" class="ins-link-btn" onclick="CopaymentModule.startNew(); AppLayout.navigate('copayment');">Calculate Copayment</button></span></div>` : ""}
      ${f.copMismatch ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span><strong>Copayment Recalculation Required:</strong> Selected service charges (${Utils.formatINR(f.net)}) differ from saved calculation (${Utils.formatINR(cop.totalServiceCost)}). <button type="button" class="ins-link-btn" onclick="CopaymentModule.recalculate('${Utils.escapeHtml(cop.calculationId)}'); AppLayout.navigate('copayment');">Recalculate Copayment</button></span></div>` : ""}

      <div class="ins-form-group" style="max-width:300px;">
        <label class="ins-label" for="wfClaimType">Claim Type</label>
        <select id="wfClaimType" class="ins-select">
          <option value="Cashless" ${this.draft.claimType === "Cashless" ? "selected" : ""}>Cashless</option>
          <option value="Reimbursement" ${this.draft.claimType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
        </select>
      </div>

      <div class="elig-grid-4">
        <div class="fin-box"><div class="fin-label">Net Service Charges</div><div class="fin-amount">${Utils.formatINR(f.net)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Patient Responsibility</div><div class="fin-amount">${Utils.formatINR(f.patResp)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Proposed Insurance Claim</div><div class="fin-amount">${Utils.formatINR(f.propClaim)}</div></div>
        <div class="fin-box fin-box-unresolved"><div class="fin-label">Unresolved Amount</div><div class="fin-amount">${Utils.formatINR(f.unres)}</div></div>
      </div>
    `;
  },

  getReadinessChecklist() {
    const ep = this.draft.episode;
    const pol = this.draft.policy;
    const elg = this.draft.eligibility;
    const auth = this.draft.preAuth;
    const f = this.computeFinancials();
    const missingDocs = this.draft.documents.filter(d => d.required && (d.status === "Missing")).length;
    const dup = ClaimCreationData.findDuplicateClaim(ep.patientId, ep.visitId, pol.policyNumber, this.draft.includedLineIds);
    const dupOk = !dup || dup.claimId === this.draft.editingId || dup.claimId === this.draft.supersedesId;

    return [
      { item: "Patient Identity Verified", status: elg && elg.identityVerification.status === "Verified" ? "Complete" : (ep.emergencyException ? "Requires Review" : "Incomplete") },
      { item: "Completed Service Episode Available", status: ep.serviceStatus === "Completed" ? "Complete" : "Incomplete" },
      { item: "Applicable Policy Information Available", status: pol ? "Complete" : "Incomplete" },
      { item: "Eligibility Verification Reviewed", status: elg && elg.eligibilityStatus !== "Pending Verification" ? "Complete" : (ep.emergencyException ? "Requires Review" : "Incomplete") },
      { item: "Applicable Pre-Authorization Reviewed", status: !pol.preAuthRequired ? "Not Applicable" : (auth && ["Approved", "Partially Approved"].includes(auth.status) ? "Complete" : (ep.emergencyException ? "Requires Review" : "Incomplete")) },
      { item: "Required Clinical Information Available", status: ep.clinicalInfo.primaryDiagnosis ? "Complete" : "Incomplete" },
      { item: "Completed Service Charges Available", status: this.draft.includedLineIds.length > 0 ? "Complete" : "Incomplete" },
      { item: "Billing Charges Finalized", status: ep.billingStatus === "Finalized" ? "Complete" : "Incomplete" },
      { item: "Copayment Calculation Updated", status: this.draft.copayment && !f.copMismatch ? "Complete" : "Requires Review" },
      { item: "Financial Amounts Reconciled", status: (f.patResp + f.propClaim + f.unres === f.net) ? "Complete" : "Incomplete" },
      { item: "Required Supporting Documents Attached", status: missingDocs === 0 ? "Complete" : "Incomplete" },
      { item: "Duplicate Claim Check Completed", status: dupOk ? "Complete" : "Incomplete" },
      { item: "Minimum Necessary Information Confirmed", status: "Complete" }
    ];
  },

  renderStep6() {
    const checklist = this.getReadinessChecklist();
    return `
      <div class="elig-section-title">Step 6: Required Documents &amp; Claim Readiness Checklist</div>
      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px; margin-bottom:16px;">
        <table class="ins-table" style="min-width:680px;">
          <thead><tr><th>Document Name</th><th>Type</th><th>Req/Opt</th><th>Status</th><th>Source</th><th>Action</th></tr></thead>
          <tbody>
            ${this.draft.documents.map((d, idx) => `
              <tr>
                <td style="font-weight:600;">${Utils.escapeHtml(d.name)}</td>
                <td>${Utils.escapeHtml(d.type)}</td>
                <td>${d.required ? "Required" : "Optional"}</td>
                <td><span class="type-badge">${Utils.escapeHtml(d.status)}</span></td>
                <td>${Utils.escapeHtml(d.source)}</td>
                <td>
                  <div style="display:flex; gap:5px;">
                    <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.docAction(${idx}, 'attach')">${d.status === "Missing" ? "Upload Demo" : "Replace"}</button>
                    ${d.status !== "Missing" && d.status !== "Not Required" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimCreationModule.docAction(${idx}, 'remove')">Remove</button>` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="elig-section-title">Claim Readiness Checklist</div>
      <div class="elig-grid-2" style="border:1px solid #E5E7EB; border-radius:8px; padding:6px 12px;">
        ${checklist.map(c => `<div class="elig-checklist-row"><span>${Utils.escapeHtml(c.item)}</span><span class="type-badge">${Utils.escapeHtml(c.status)}</span></div>`).join("")}
      </div>
    `;
  },

  docAction(idx, act) {
    const doc = this.draft.documents[idx];
    if (!doc) return;
    if (act === "attach") { doc.status = "Attached"; doc.addedDate = Utils.getRelativeDateISO(0); doc.source = "Demo Upload"; }
    else { doc.status = doc.required ? "Missing" : "Not Required"; doc.addedDate = ""; }
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep7() {
    const ep = this.draft.episode;
    const f = this.computeFinancials();
    const dup = ClaimCreationData.findDuplicateClaim(ep.patientId, ep.visitId, this.draft.policy.policyNumber, this.draft.includedLineIds);
    const hasDup = dup && dup.claimId !== this.draft.editingId && dup.claimId !== this.draft.supersedesId;

    return `
      <div class="elig-section-title">Step 7: Review &amp; Generate Claim</div>
      ${hasDup ? `<div class="elig-banner elig-banner-danger"><i data-lucide="alert-circle"></i><span><strong>A claim already exists for the selected services (${Utils.escapeHtml(dup.claimId)}).</strong> <button type="button" class="ins-link-btn" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(dup.claimId)}', 'details')">View Existing Claim</button></span></div>` : ""}

      <div class="elig-grid-4" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Patient / Visit</div><div style="font-weight:700;">${Utils.escapeHtml(ep.patientName)} (${Utils.escapeHtml(ep.visitId)})</div></div>
        <div class="fin-box"><div class="fin-label">Claim Type</div><div style="font-weight:700;">${Utils.escapeHtml(this.draft.claimType)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Patient Responsibility</div><div class="fin-amount">${Utils.formatINR(f.patResp)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Proposed Insurance Claim</div><div class="fin-amount">${Utils.formatINR(f.propClaim)}</div></div>
      </div>

      <div class="ins-form-group">
        <label class="ins-label" for="ccRemarks">Billing Officer Remarks</label>
        <input type="text" id="ccRemarks" class="ins-input" value="${Utils.escapeHtml(this.draft.remarks)}" placeholder="Add remarks...">
      </div>

      <div style="display:flex; flex-direction:column; gap:8px;">
        <label class="ins-checkbox-label"><input type="checkbox" id="ccConf1" ${this.draft.conf1 ? "checked" : ""}><span>I confirm that the included services have been completed.</span></label>
        <label class="ins-checkbox-label"><input type="checkbox" id="ccConf2" ${this.draft.conf2 ? "checked" : ""}><span>I confirm that the billing information is accurate and finalized.</span></label>
        <label class="ins-checkbox-label"><input type="checkbox" id="ccConf3" ${this.draft.conf3 ? "checked" : ""}><span>I confirm that only necessary patient and clinical information is included.</span></label>
      </div>
    `;
  },

  bindStepEvents() {
    if (this.step === 1) {
      document.getElementById("ccWfSearch")?.addEventListener("input", (e) => {
        this.draft.searchQuery = e.target.value;
        this.renderWorkflow(AppLayout.getModuleContainer());
        const inp = document.getElementById("ccWfSearch");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
    } else if (this.step === 4) {
      document.querySelectorAll(".cc-line-chk").forEach(chk => {
        chk.addEventListener("change", () => {
          const id = chk.getAttribute("data-line");
          if (chk.checked && !this.draft.includedLineIds.includes(id)) this.draft.includedLineIds.push(id);
          else if (!chk.checked) this.draft.includedLineIds = this.draft.includedLineIds.filter(x => x !== id);
        });
      });
    } else if (this.step === 5) {
      document.getElementById("wfClaimType")?.addEventListener("change", (e) => { this.draft.claimType = e.target.value; });
    } else if (this.step === 7) {
      document.getElementById("ccRemarks")?.addEventListener("input", (e) => { this.draft.remarks = e.target.value; });
      ["ccConf1", "ccConf2", "ccConf3"].forEach((id, i) => {
        document.getElementById(id)?.addEventListener("change", (e) => { this.draft[`conf${i + 1}`] = e.target.checked; });
      });
    }
  },

  nextStep() {
    if (this.step === 1 && !this.draft.episode) { Utils.showToast("Please select a completed visit.", "error"); return; }
    if (this.step < 7) { this.step++; this.renderWorkflow(AppLayout.getModuleContainer()); }
  },

  prevStep() { if (this.step > 1) { this.step--; this.renderWorkflow(AppLayout.getModuleContainer()); } },

  saveClaim(targetStatus) {
    if (!this.draft || !this.draft.episode) return;
    const ep = this.draft.episode;
    const pol = this.draft.policy;
    const f = this.computeFinancials();

    if (targetStatus === "Generated") {
      const checklist = this.getReadinessChecklist();
      const incomplete = checklist.filter(c => c.status === "Incomplete");
      if (incomplete.length) {
        Utils.showToast(`Cannot generate claim: ${incomplete[0].item} is incomplete.`, "error");
        return;
      }
      if (!this.draft.conf1 || !this.draft.conf2 || !this.draft.conf3) {
        Utils.showToast("Please check all three confirmation checkboxes.", "error");
        return;
      }
    }

    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const claimId = this.draft.editingId || `CLM-GEN-2026-${String(this.claims.length + 1).padStart(4, "0")}`;

    const record = {
      claimId,
      claimVersion: this.draft.version,
      previousClaimVersionId: this.draft.supersedesId || "",
      patientId: ep.patientId,
      patientName: ep.patientName,
      visitId: ep.visitId,
      visitType: ep.visitType,
      department: ep.department,
      policyId: pol.policyNumber,
      eligibilityVerificationId: this.draft.eligibility ? this.draft.eligibility.verificationId : "",
      authorizationRequestId: this.draft.preAuth ? this.draft.preAuth.requestId : "",
      authorizationNumber: this.draft.preAuth ? (this.draft.preAuth.insurerAuthorizationNumber || "") : "",
      copaymentCalculationId: this.draft.copayment ? this.draft.copayment.calculationId : "",
      copaymentCalculationVersion: this.draft.copayment ? this.draft.copayment.calculationVersion : 0,
      billReference: ep.billReference,
      insuranceProvider: pol.provider,
      claimType: this.draft.claimType,
      serviceStartDate: ep.serviceStartDate,
      serviceCompletionDate: ep.serviceCompletionDate,
      admissionDate: ep.admissionDate,
      dischargeDate: ep.dischargeDate,
      completedServiceIds: ep.billingLines.filter(l => this.draft.includedLineIds.includes(l.lineId)).map(l => l.serviceId),
      billingLineIds: this.draft.includedLineIds,
      requiredClinicalInformation: ep.clinicalInfo,
      serviceCharges: ep.billingLines.filter(l => this.draft.includedLineIds.includes(l.lineId)),
      grossServiceCharges: f.net,
      discounts: 0,
      netServiceCharges: f.net,
      eligibleServiceCharges: f.net - f.nonCov,
      nonCoveredCharges: f.nonCov,
      contractualAdjustments: 0,
      deductible: f.ded,
      copayment: f.copay,
      coinsuranceAmount: f.coins,
      patientResponsibility: f.patResp,
      proposedClaimAmount: f.propClaim,
      unresolvedAmount: f.unres,
      requiredDocuments: this.draft.documents,
      creationStatus: targetStatus,
      submissionStatus: "Not Submitted",
      emergencyException: Boolean(ep.emergencyException),
      generatedBy: `${s.name} (${s.employeeId})`,
      generatedAt: Utils.getRelativeDateISO(0),
      generatedDateTime: nowStr,
      updatedAt: Utils.getRelativeDateISO(0),
      remarks: this.draft.remarks || "Claim saved.",
      claimHistory: [
        { action: `Claim ${targetStatus} (v${this.draft.version})`, dateTime: nowStr, by: `${s.name} (${s.employeeId})`, remarks: this.draft.remarks || "Saved via Claim Creation." }
      ]
    };

    if (this.draft.supersedesId && targetStatus === "Generated") {
      const prev = this.claims.find(c => c.claimId === this.draft.supersedesId);
      if (prev) {
        prev.creationStatus = "Superseded";
        prev.claimHistory.push({ action: `Marked Superseded by ${claimId}`, dateTime: nowStr, by: `${s.name} (${s.employeeId})`, remarks: "Replaced by revised claim." });
      }
    }

    if (this.draft.editingId) {
      const idx = this.claims.findIndex(c => c.claimId === this.draft.editingId);
      if (idx !== -1) this.claims[idx] = record;
      else this.claims.unshift(record);
    } else {
      this.claims.unshift(record);
    }

    ClaimCreationData.saveCreatedClaims(this.claims);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Claim Creation", category: "Claim Creation", action: targetStatus === "Generated" ? "Claim Generated" : "Claim Draft Saved", entityType: "Claim", entityId: claimId, claimId, newState: targetStatus, outcome: "Success", remarks: `v${this.draft.version} — ${Utils.formatINR(f.propClaim)}` });
    Utils.showToast(targetStatus === "Generated" ? "Claim generated successfully. Ready for submission workflow." : `Draft ${claimId} saved.`, "success");
    this.activeTab = targetStatus === "Generated" ? "generated" : "drafts";
    this.backToList();
  },

  // =========================================================================
  // VIEW & PRINT GENERATED CLAIM
  // =========================================================================
  openView(claimId, mode) {
    this.loadData();
    const rec = this.claims.find(c => c.claimId === claimId);
    if (!rec) return;
    this.activeClaim = rec;
    this.mode = mode;
    this.detailTab = "overview";
    this.render(AppLayout.getModuleContainer());
  },

  renderDetails(container) {
    const c = this.activeClaim;
    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "clinical", label: "Clinical & Services" },
      { id: "billing", label: "Billing & Copayment" },
      { id: "docs", label: "Documents & History" }
    ];

    let body = "";
    if (this.detailTab === "overview") {
      body = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</div></div>
          <div><div class="detail-kv-label">Creation / Submission Status</div><div class="detail-kv-val">${Utils.escapeHtml(c.creationStatus)} / ${Utils.escapeHtml(c.submissionStatus)}</div></div>
          <div><div class="detail-kv-label">Patient / Visit</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.visitId)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)} / ${Utils.escapeHtml(c.policyId)}</div></div>
          <div><div class="detail-kv-label">Eligibility / Auth Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.eligibilityVerificationId || "—")} / ${Utils.escapeHtml(c.authorizationNumber || c.authorizationRequestId || "—")}</div></div>
          <div><div class="detail-kv-label">Generated By / Date</div><div class="detail-kv-val">${Utils.escapeHtml(c.generatedBy)} (${Utils.escapeHtml(c.generatedDateTime)})</div></div>
        </div>
      `;
    } else if (this.detailTab === "clinical") {
      const ci = c.requiredClinicalInformation;
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Primary Diagnosis</div><div class="detail-kv-val">${Utils.escapeHtml(ci.primaryDiagnosis)} (${Utils.escapeHtml(ci.diagnosisCode)})</div></div>
          <div><div class="detail-kv-label">Procedure</div><div class="detail-kv-val">${Utils.escapeHtml(ci.procedureName)}</div></div>
          <div><div class="detail-kv-label">Medical Necessity</div><div class="detail-kv-val">${Utils.escapeHtml(ci.medicalNecessitySummary)}</div></div>
        </div>
        <div class="table-scroll">
          <table class="ins-table" style="min-width:640px;">
            <thead><tr><th>Line ID</th><th>Code</th><th>Description</th><th>Category</th><th class="num">Net Charge</th><th>Coverage</th></tr></thead>
            <tbody>
              ${c.serviceCharges.map(l => `<tr><td class="font-mono">${Utils.escapeHtml(l.lineId)}</td><td class="font-mono">${Utils.escapeHtml(l.code)}</td><td>${Utils.escapeHtml(l.description)}</td><td>${Utils.escapeHtml(l.category)}</td><td class="num">${Utils.formatINR(l.qty * l.unitPrice)}</td><td>${Utils.escapeHtml(l.coverageStatus)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (this.detailTab === "billing") {
      body = `
        <div class="elig-grid-4">
          <div class="fin-box"><div class="fin-label">Net Service Charges</div><div class="fin-amount">${Utils.formatINR(c.netServiceCharges)}</div></div>
          <div class="fin-box fin-box-patient"><div class="fin-label">Patient Responsibility</div><div class="fin-amount">${Utils.formatINR(c.patientResponsibility)}</div></div>
          <div class="fin-box fin-box-insurer"><div class="fin-label">Proposed Claim Amount</div><div class="fin-amount">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          <div class="fin-box fin-box-unresolved"><div class="fin-label">Unresolved Amount</div><div class="fin-amount">${Utils.formatINR(c.unresolvedAmount)}</div></div>
        </div>
      `;
    } else if (this.detailTab === "docs") {
      body = `
        <div class="elig-grid-2">
          <div>
            <div class="elig-section-title">Required Documents</div>
            ${c.requiredDocuments.map(d => `<div class="elig-checklist-row"><span>${Utils.escapeHtml(d.name)}</span><span class="type-badge">${Utils.escapeHtml(d.status)}</span></div>`).join("")}
          </div>
          <div>
            <div class="elig-section-title">Claim History</div>
            <div class="pre-timeline">
              ${c.claimHistory.map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.action)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.by)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Claim Details — ${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.creationStatus)} (${Utils.escapeHtml(c.submissionStatus)})</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'print')">Print Claim Summary</button>
          ${c.creationStatus === "Generated" ? `<button type="button" class="ins-btn ins-btn-primary" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'validation');">Validate Claim</button>` : ""}
          ${c.creationStatus === "Generated" ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.reviseClaim('${Utils.escapeHtml(c.claimId)}')">Revise Claim</button>` : ""}
          ${["Draft", "Pending Information"].includes(c.creationStatus) ? `<button type="button" class="ins-btn ins-btn-danger" onclick="ClaimCreationModule.promptCancel('${Utils.escapeHtml(c.claimId)}')">Cancel Draft</button>` : ""}
        </div>
      </div>
      <div class="ins-card">
        <div class="settings-tabs elig-no-print">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.detailTab === t.id ? "active" : ""}" onclick="ClaimCreationModule.detailTab='${t.id}'; ClaimCreationModule.renderDetails(AppLayout.getModuleContainer())">${t.label}</button>`).join("")}
        </div>
        ${body}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  promptCancel(claimId) {
    AppLayout.openModal(
      "Cancel Draft Claim",
      `<div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="ccCancelReason">Cancellation Reason (Required)</label><input type="text" id="ccCancelReason" class="ins-input" placeholder="Enter reason..."></div>`,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button><button type="button" class="ins-btn ins-btn-danger" onclick="ClaimCreationModule.confirmCancel('${Utils.escapeHtml(claimId)}')">Confirm Cancel</button>`
    );
  },

  confirmCancel(claimId) {
    const reason = (document.getElementById("ccCancelReason")?.value || "").trim();
    if (!reason) { Utils.showToast("Cancellation reason is required.", "error"); return; }
    const c = this.claims.find(cl => cl.claimId === claimId);
    if (!c) return;
    c.creationStatus = "Cancelled";
    c.claimHistory.push({ action: "Draft Cancelled", dateTime: Utils.formatDateTime(new Date()), by: `${AppLayout.session.name} (${AppLayout.session.employeeId})`, remarks: reason });
    ClaimCreationData.saveCreatedClaims(this.claims);
    AppLayout.closeModal();
    Utils.showToast(`Claim ${claimId} cancelled.`, "info");
    this.backToList();
  },

  renderPrintView(container) {
    const c = this.activeClaim;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Claim Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'details')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:820px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:18px; font-weight:800;">MEDORA HOSPITAL — INSURANCE CLAIM SUMMARY</h2>
            <p style="font-size:12px; color:#1D4ED8; font-weight:700;">Claim Generated – Not Submitted</p>
          </div>
          <div style="text-align:right;">
            <div class="font-mono" style="font-weight:700;">${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</div>
            <div style="font-size:12px; color:#6B7280;">${Utils.escapeHtml(c.generatedDateTime)}</div>
          </div>
        </div>
        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Visit Reference</div><div class="detail-kv-val">${Utils.escapeHtml(c.visitId)} (${Utils.escapeHtml(c.visitType)})</div></div>
          <div><div class="detail-kv-label">Claim Type</div><div class="detail-kv-val">${Utils.escapeHtml(c.claimType)}</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)} / ${Utils.escapeHtml(c.policyId)}</div></div>
          <div><div class="detail-kv-label">Authorization Ref</div><div class="detail-kv-val">${Utils.escapeHtml(c.authorizationNumber || c.authorizationRequestId || "N/A")}</div></div>
          <div><div class="detail-kv-label">Generated By</div><div class="detail-kv-val">${Utils.escapeHtml(c.generatedBy)}</div></div>
        </div>
        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div class="fin-box"><div class="fin-label">Net Service Charges</div><div class="fin-amount">${Utils.formatINR(c.netServiceCharges)}</div></div>
          <div class="fin-box fin-box-patient"><div class="fin-label">Patient Responsibility</div><div class="fin-amount">${Utils.formatINR(c.patientResponsibility)}</div></div>
          <div class="fin-box fin-box-insurer"><div class="fin-label">Proposed Insurance Claim</div><div class="fin-amount">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
        </div>
        <p style="font-size:11.5px; color:#4B5563; border-top:1px solid #E5E7EB; padding-top:10px;">
          This summary represents a generated claim prepared from completed services and finalized billing. It is not an insurer-approved document, official invoice, or payment receipt.
        </p>
      </div>
    `;
  }
};
