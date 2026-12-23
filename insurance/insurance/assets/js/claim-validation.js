/**
 * CLAIM-VALIDATION.JS — INS-P1-008 Claim Validation Module
 * Main Page, Validation Workspace, 10-Category Results, Issue Resolution,
 * Warning Acknowledgement, Revalidation, History & Print Summary.
 */
const ClaimValidationModule = {
  queue: [],
  reports: [],
  mode: "list", // list | workspace | print
  activeTab: "All",
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterType: "All",
  filterStatus: "All",
  filterSeverity: "All",
  currentPage: 1,
  rowsPerPage: 8,

  activeClaim: null,
  activeReport: null,
  resultFilter: "All",

  loadData() {
    const allClaims = ClaimCreationData.getCreatedClaims();
    this.reports = ClaimValidationData.getReports();
    this.queue = allClaims
      .filter(c => c.creationStatus === "Generated" && c.submissionStatus === "Not Submitted")
      .map(c => {
        const latest = this.reports.find(r => r.claimId === c.claimId) || null;
        const readiness = ClaimValidationEngine.isReadyForSubmission(c, latest);
        const status = latest
          ? (latest.claimVersion !== c.claimVersion || c.revalidationRequired ? "Revalidation Required" : latest.overallStatus)
          : "Awaiting Validation";
        return { claim: c, latestReport: latest, validationStatus: status, readiness };
      });
  },

  render(container) {
    this.loadData();
    if (this.mode === "workspace" && this.activeClaim) {
      const updated = this.queue.find(q => q.claim.claimId === this.activeClaim.claimId);
      if (updated) {
        this.activeClaim = updated.claim;
        this.activeReport = updated.latestReport;
      }
      this.renderWorkspace(container);
      return;
    }
    if (this.mode === "print" && this.activeClaim) {
      this.renderPrintView(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getBadgeClass(status) {
    const slug = String(status || "awaiting-validation").toLowerCase().replace(/\s+/g, "-");
    return `cv-${slug}`;
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const awaiting = this.queue.filter(q => q.validationStatus === "Awaiting Validation" || q.validationStatus === "Revalidation Required").length;
    const passed = this.queue.filter(q => q.validationStatus === "Passed").length;
    const failed = this.queue.filter(q => q.validationStatus === "Failed").length;
    const review = this.queue.filter(q => q.validationStatus === "Requires Review").length;
    const ready = this.queue.filter(q => q.readiness.ready).length;

    const providers = Array.from(new Set(this.queue.map(q => q.claim.insuranceProvider))).sort();

    const tabs = [
      { id: "All", label: "All Claims", count: this.queue.length },
      { id: "Awaiting Validation", label: "Awaiting Validation", count: awaiting },
      { id: "Failed", label: "Failed", count: failed },
      { id: "Requires Review", label: "Requires Review", count: review },
      { id: "Passed", label: "Passed", count: passed },
      { id: "Ready for Submission", label: "Ready for Submission", count: ready }
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claim Validation</h1>
          <p>Review and validate insurance claims before electronic submission.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimValidationModule.openSelectClaimModal()">
            <i data-lucide="clipboard-check"></i>
            <span>Validate Claim</span>
          </button>
        </div>
      </div>

      <div class="cv-kpi-grid">
        <button type="button" class="cv-kpi-card kpi-awaiting ${this.activeCard === "Awaiting Validation" ? "active" : ""}" onclick="ClaimValidationModule.onCardClick('Awaiting Validation')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Validation</span><span class="kpi-icon"><i data-lucide="clock"></i></span></div>
          <div class="kpi-value">${awaiting}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-passed ${this.activeCard === "Passed" ? "active" : ""}" onclick="ClaimValidationModule.onCardClick('Passed')">
          <div class="kpi-top"><span class="kpi-label">Validation Passed</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${passed}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-failed ${this.activeCard === "Failed" ? "active" : ""}" onclick="ClaimValidationModule.onCardClick('Failed')">
          <div class="kpi-top"><span class="kpi-label">Validation Failed</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="x-circle"></i></span></div>
          <div class="kpi-value">${failed}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-review ${this.activeCard === "Requires Review" ? "active" : ""}" onclick="ClaimValidationModule.onCardClick('Requires Review')">
          <div class="kpi-top"><span class="kpi-label">Requires Review</span><span class="kpi-icon" style="background:#FFF7ED;color:#EA580C;"><i data-lucide="alert-triangle"></i></span></div>
          <div class="kpi-value">${review}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-ready ${this.activeCard === "Ready for Submission" ? "active" : ""}" onclick="ClaimValidationModule.onCardClick('Ready for Submission')">
          <div class="kpi-top"><span class="kpi-label">Ready for Submission</span><span class="kpi-icon" style="background:#F0F9FF;color:#0284C7;"><i data-lucide="send"></i></span></div>
          <div class="kpi-value">${ready}</div>
        </button>
      </div>

      <div class="settings-tabs" style="margin-bottom:12px;">
        ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="ClaimValidationModule.onTabClick('${t.id}')">${t.label} (${t.count})</button>`).join("")}
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="cv-filter-grid">
            <input type="text" id="cvSearchInput" class="ins-input" placeholder="Search Claim ID, Patient, MRN, Visit ID, Policy, Val Ref..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="cvProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="cvTypeFilter" class="ins-select">
              <option value="All">All Types</option>
              <option value="Cashless" ${this.filterType === "Cashless" ? "selected" : ""}>Cashless</option>
              <option value="Reimbursement" ${this.filterType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
            </select>
            <select id="cvStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Validation Statuses</option>
              ${["Awaiting Validation", "Passed", "Failed", "Requires Review", "Revalidation Required"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="cvRowsSelect" class="ins-select">
              <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5 rows</option>
              <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8 rows</option>
              <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15 rows</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimValidationModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Patient Name</th>
                <th>Patient ID / MRN</th>
                <th>Insurance Provider</th>
                <th>Claim Type</th>
                <th class="num">Claim Amount</th>
                <th>Generated Date</th>
                <th class="num">Errors</th>
                <th class="num">Warnings</th>
                <th>Validation Status</th>
                <th>Last Validated</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="cvTableBody"></tbody>
          </table>
        </div>
        <div id="cvEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="cvPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("cvSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("cvProviderFilter")?.value || "All";
      this.filterType = document.getElementById("cvTypeFilter")?.value || "All";
      this.filterStatus = document.getElementById("cvStatusFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("cvSearchInput")?.addEventListener("input", sync);
    ["cvProviderFilter", "cvTypeFilter", "cvStatusFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
    document.getElementById("cvRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });
  },

  onCardClick(key) {
    this.activeCard = key;
    this.activeTab = key;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  onTabClick(tab) {
    this.activeTab = tab;
    this.activeCard = tab;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refreshCurrentView() {
    this.loadData();
    if (this.activeClaim) {
      this.runValidationNow();
    } else {
      this.renderMainPage(AppLayout.getModuleContainer());
      if (window.lucide) lucide.createIcons();
    }
  },

  refresh() {
    this.loadData();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Claim validation queue refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeTab = "All";
    this.activeCard = "All";
    this.searchText = "";
    this.filterProvider = "All";
    this.filterType = "All";
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.queue.filter(item => {
      const c = item.claim;
      if (this.activeTab === "Awaiting Validation" && !(item.validationStatus === "Awaiting Validation" || item.validationStatus === "Revalidation Required")) return false;
      if (this.activeTab === "Failed" && item.validationStatus !== "Failed") return false;
      if (this.activeTab === "Requires Review" && item.validationStatus !== "Requires Review") return false;
      if (this.activeTab === "Passed" && item.validationStatus !== "Passed") return false;
      if (this.activeTab === "Ready for Submission" && !item.readiness.ready) return false;

      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (this.filterType !== "All" && c.claimType !== this.filterType) return false;
      if (this.filterStatus !== "All" && item.validationStatus !== this.filterStatus) return false;

      if (q) {
        const valRef = item.latestReport ? item.latestReport.validationId : "";
        const hay = `${c.claimId} ${c.patientName} ${c.patientId} ${c.visitId} ${c.policyId} ${c.insuranceProvider} ${valRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    const tbody = document.getElementById("cvTableBody");
    const emptyEl = document.getElementById("cvEmptyState");
    const pagEl = document.getElementById("cvPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="clipboard-check"></i><h4>No claims match the selected validation filters</h4>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(item => {
        const c = item.claim;
        const r = item.latestReport;
        return `
          <tr>
            <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)} <span class="type-badge">v${c.claimVersion}</span></td>
            <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
            <td class="font-mono">${Utils.escapeHtml(c.patientId)}</td>
            <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
            <td><span class="type-badge">${Utils.escapeHtml(c.claimType)}</span></td>
            <td class="num" style="font-weight:600;">${Utils.formatINR(c.proposedClaimAmount)}</td>
            <td>${Utils.formatDate(c.generatedAt)}</td>
            <td class="num" style="color:${r && r.blockingErrors > 0 ? "#DC2626" : "#374151"}; font-weight:700;">${r ? r.blockingErrors : "—"}</td>
            <td class="num" style="color:${r && r.warnings > 0 ? "#D97706" : "#374151"}; font-weight:600;">${r ? r.warnings : "—"}</td>
            <td>
              <span class="cv-badge ${this.getBadgeClass(item.validationStatus)}">${Utils.escapeHtml(item.validationStatus)}</span>
              ${item.readiness.ready ? `<span class="cv-badge cv-ready-for-submission" style="margin-left:4px;">Ready for Submission</span>` : ""}
            </td>
            <td>${r ? Utils.formatDate(r.validatedAt) : "Not Validated"}</td>
            <td>
              <div style="display:flex; gap:5px;">
                <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">
                  ${r ? (item.validationStatus === "Failed" ? "Resolve Issues" : "View / Revalidate") : "Validate Claim"}
                </button>
                <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'details'); AppLayout.navigate('claims', true, 'creation');">View Claim</button>
              </div>
            </td>
          </tr>
        `;
      }).join("");
      pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} generated claims</span>`;
    }
    if (window.lucide) lucide.createIcons();
  },

  openSelectClaimModal() {
    AppLayout.openModal(
      "Select Generated Claim to Validate",
      `
        <p style="margin-bottom:10px;">Select an active generated claim from INS-P1-007:</p>
        <div style="display:flex; flex-direction:column; gap:8px; max-height:260px; overflow-y:auto;">
          ${this.queue.map(item => `
            <button type="button" class="elig-patient-card" style="width:100%; text-align:left;" onclick="AppLayout.closeModal(); ClaimValidationModule.openWorkspace('${Utils.escapeHtml(item.claim.claimId)}')">
              <div>
                <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(item.claim.claimId)} — ${Utils.escapeHtml(item.claim.patientName)}</div>
                <div style="font-size:11.5px; color:#6B7280;">${Utils.escapeHtml(item.claim.insuranceProvider)} &bull; ${Utils.formatINR(item.claim.proposedClaimAmount)}</div>
              </div>
              <span class="cv-badge ${this.getBadgeClass(item.validationStatus)}">${Utils.escapeHtml(item.validationStatus)}</span>
            </button>
          `).join("")}
        </div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button>`
    );
  },

  // =========================================================================
  // VALIDATION WORKSPACE
  // =========================================================================
  openWorkspace(claimId) {
    this.loadData();
    const item = this.queue.find(q => q.claim.claimId === claimId);
    if (!item) return;
    this.activeClaim = item.claim;
    this.activeReport = item.latestReport;
    this.resultFilter = "All";
    this.mode = "workspace";
    this.renderWorkspace(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.activeClaim = null;
    this.activeReport = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  runValidationNow(acknowledgedRuleIds = []) {
    const c = this.activeClaim;
    if (!c) return;
    const acks = acknowledgedRuleIds.length ? acknowledgedRuleIds : (this.activeReport ? (this.activeReport.warningAcknowledgements || []).map(a => a.ruleId) : []);
    const evalRes = ClaimValidationEngine.run(c, acks);
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const valId = `VAL-2026-${String(this.reports.length + 1).padStart(4, "0")}`;

    const newReport = {
      validationId: valId,
      claimId: c.claimId,
      claimVersion: c.claimVersion,
      validationRuleVersion: evalRes.validationRuleVersion,
      codingReferenceVersion: evalRes.codingReferenceVersion,
      validationResults: evalRes.results,
      totalApplicableChecks: evalRes.totalApplicableChecks,
      passedChecks: evalRes.passedChecks,
      blockingErrors: evalRes.blockingErrors,
      warnings: evalRes.warnings,
      unresolvedReviews: evalRes.unresolvedReviews,
      passPercentage: evalRes.passPercentage,
      warningAcknowledgements: this.activeReport ? (this.activeReport.warningAcknowledgements || []) : [],
      overallStatus: evalRes.overallStatus,
      validatedBy: `${s.name} (${s.employeeId})`,
      validatedAt: Utils.getRelativeDateISO(0),
      validatedDateTime: nowStr,
      reviewRemarks: "Executed validation engine."
    };

    const reports = ClaimValidationData.getReports();
    reports.unshift(newReport);
    ClaimValidationData.saveReports(reports);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Claim Validation", category: "Claim Validation", action: `Validation ${evalRes.overallStatus}`, entityType: "Validation", entityId: valId, claimId: c.claimId, newState: evalRes.overallStatus, outcome: evalRes.overallStatus === "Passed" ? "Success" : "Failed", transactionReference: valId, remarks: `Errors: ${evalRes.blockingErrors}, Warnings: ${evalRes.warnings}` });

    // Update claim-level validation summary fields
    const claims = ClaimCreationData.getCreatedClaims();
    const target = claims.find(cl => cl.claimId === c.claimId);
    if (target) {
      target.validationStatus = evalRes.overallStatus;
      target.latestValidationId = valId;
      target.validatedClaimVersion = c.claimVersion;
      target.lastValidatedAt = nowStr;
      target.validatedBy = newReport.validatedBy;
      target.validationErrorCount = evalRes.blockingErrors;
      target.validationWarningCount = evalRes.warnings;
      target.unresolvedReviewCount = evalRes.unresolvedReviews;
      target.revalidationRequired = false;
      target.readyForSubmission = ClaimValidationEngine.isReadyForSubmission(target, newReport).ready;
      ClaimCreationData.saveCreatedClaims(claims);
    }

    Utils.showToast(`Validation ${valId} completed: ${evalRes.overallStatus}`, evalRes.overallStatus === "Passed" ? "success" : "warning");
    this.openWorkspace(c.claimId);
  },

  renderWorkspace(container) {
    const c = this.activeClaim;
    const r = this.activeReport;
    const readiness = ClaimValidationEngine.isReadyForSubmission(c, r);
    const valHistory = this.reports.filter(rep => rep.claimId === c.claimId);

    let resultsHtml = "";
    if (!r) {
      resultsHtml = `
        <div class="ins-card" style="text-align:center; padding:32px;">
          <i data-lucide="clipboard-check" style="width:36px; height:36px; color:#6B7280; margin-bottom:8px;"></i>
          <h3 style="font-size:15px; margin-bottom:6px;">Claim Awaiting Validation</h3>
          <p style="font-size:12.5px; color:#6B7280; margin-bottom:14px;">Click <strong>Run Validation</strong> to evaluate diagnosis codes, procedure codes, policy rules, billing, financial reconciliation, documents, duplicates, and privacy.</p>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimValidationModule.runValidationNow()">Run Validation</button>
        </div>
      `;
    } else {
      const filteredResults = r.validationResults.filter(res => {
        if (this.resultFilter === "Errors") return res.result === "Error";
        if (this.resultFilter === "Warnings") return res.result === "Warning";
        if (this.resultFilter === "Requires Review") return res.result === "Requires Review";
        if (this.resultFilter === "Passed") return res.result === "Passed";
        return true;
      });

      const categories = Array.from(new Set(filteredResults.map(res => res.category)));
      const issues = r.validationResults.filter(res => res.result === "Error" || res.result === "Requires Review" || res.result === "Warning");

      resultsHtml = `
        <div class="cv-kpi-grid" style="margin-bottom:14px;">
          <div class="cv-kpi-card"><div class="kpi-top"><span class="kpi-label">Applicable Checks</span></div><div class="kpi-value">${r.totalApplicableChecks}</div></div>
          <div class="cv-kpi-card kpi-passed"><div class="kpi-top"><span class="kpi-label">Passed</span></div><div class="kpi-value">${r.passedChecks}</div></div>
          <div class="cv-kpi-card kpi-failed"><div class="kpi-top"><span class="kpi-label">Blocking Errors</span></div><div class="kpi-value" style="color:#DC2626;">${r.blockingErrors}</div></div>
          <div class="cv-kpi-card kpi-review"><div class="kpi-top"><span class="kpi-label">Warnings</span></div><div class="kpi-value" style="color:#D97706;">${r.warnings}</div></div>
          <div class="cv-kpi-card kpi-review"><div class="kpi-top"><span class="kpi-label">Requires Review</span></div><div class="kpi-value" style="color:#C2410C;">${r.unresolvedReviews}</div></div>
        </div>

        <div class="ins-card" style="margin-bottom:14px;">
          <div class="pol-progress-head">
            <span>Validation Pass Rate (${r.passedChecks} of ${r.totalApplicableChecks} applicable checks)</span>
            <span>${r.passPercentage}%</span>
          </div>
          <div class="pol-progress-track">
            <div class="pol-progress-fill" style="width:${r.passPercentage}%; background:${r.blockingErrors > 0 ? "#DC2626" : "#16A34A"};"></div>
          </div>
        </div>

        ${issues.length ? `
          <div class="ins-card" style="margin-bottom:14px;">
            <div class="elig-section-title">Issues &amp; Warnings Requiring Attention</div>
            <div class="table-scroll">
              <table class="ins-table" style="min-width:780px;">
                <thead><tr><th>Rule ID</th><th>Category</th><th>Result</th><th>Issue Description</th><th>Recommended Resolution</th><th>Dept</th><th>Action</th></tr></thead>
                <tbody>
                  ${issues.map(iss => `
                    <tr>
                      <td class="font-mono">${Utils.escapeHtml(iss.ruleId)}</td>
                      <td>${Utils.escapeHtml(iss.category)}</td>
                      <td><span class="cv-badge ${this.getBadgeClass(iss.result)}">${Utils.escapeHtml(iss.result)}</span></td>
                      <td>${Utils.escapeHtml(iss.issueMessage)}</td>
                      <td>${Utils.escapeHtml(iss.recommendedResolution)}</td>
                      <td><span class="type-badge">${Utils.escapeHtml(iss.responsibleDept)}</span></td>
                      <td>
                        <div style="display:flex; gap:5px;">
                          ${iss.result === "Warning" && !iss.blocking ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimValidationModule.ackWarningModal('${Utils.escapeHtml(iss.ruleId)}')">Acknowledge</button>` : ""}
                          ${iss.category === "Diagnosis Codes" || iss.category === "Procedure Codes" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimValidationModule.requestCodingCorrection('${Utils.escapeHtml(c.claimId)}', '${Utils.escapeHtml(iss.ruleId)}')">Request Correction</button>` : ""}
                          <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimCreationModule.reviseClaim('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'creation');">Revise Claim</button>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}

        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span>Detailed 10-Category Validation Results</span>
            <select class="ins-select" style="width:180px; height:30px;" onchange="ClaimValidationModule.resultFilter=this.value; ClaimValidationModule.renderWorkspace(AppLayout.getModuleContainer());">
              ${["All", "Errors", "Warnings", "Requires Review", "Passed"].map(f => `<option value="${f}" ${this.resultFilter === f ? "selected" : ""}>${f}</option>`).join("")}
            </select>
          </div>
          ${categories.map(cat => {
            const catItems = filteredResults.filter(x => x.category === cat);
            const errs = catItems.filter(x => x.result === "Error").length;
            const warns = catItems.filter(x => x.result === "Warning").length;
            return `
              <details class="cv-cat-card" ${errs > 0 || warns > 0 ? "open" : ""}>
                <summary class="cv-cat-header">
                  <span>${Utils.escapeHtml(cat)}</span>
                  <span class="cv-cat-meta">
                    ${errs > 0 ? `<span class="cv-badge cv-error">${errs} Error</span>` : ""}
                    ${warns > 0 ? `<span class="cv-badge cv-warning">${warns} Warning</span>` : ""}
                    ${errs === 0 && warns === 0 ? `<span class="cv-badge cv-passed">OK</span>` : ""}
                  </span>
                </summary>
                <div class="cv-cat-body">
                  ${catItems.map(ci => `
                    <div class="elig-checklist-row">
                      <div>
                        <strong class="font-mono">${Utils.escapeHtml(ci.ruleId)}</strong> — ${Utils.escapeHtml(ci.description)}
                        ${ci.issueMessage ? `<div style="font-size:11.5px; color:#6B7280; margin-top:2px;">${Utils.escapeHtml(ci.issueMessage)}</div>` : ""}
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;">
                        ${ci.ruleId.startsWith("VAL-DUP") && ci.affectedEntityId && ci.affectedEntityId !== c.claimId && typeof DuplicateDetector !== "undefined" ? `
                          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="DuplicateDetector.renderCompareModal('${Utils.escapeHtml(c.claimId)}', '${Utils.escapeHtml(ci.affectedEntityId)}')">Compare Claims</button>
                          <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="DuplicateDetector.openResolutionModal('${Utils.escapeHtml(c.claimId)}')">Resolve</button>
                        ` : ""}
                        <span class="cv-badge ${this.getBadgeClass(ci.result)}">${Utils.escapeHtml(ci.result)}</span>
                      </div>
                    </div>
                  `).join("")}
                </div>
              </details>
            `;
          }).join("")}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Validate Claim — ${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.insuranceProvider)} &bull; ${Utils.formatINR(c.proposedClaimAmount)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.openViewPrint('${Utils.escapeHtml(c.claimId)}')">Print Validation Summary</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimValidationModule.runValidationNow()">
            <i data-lucide="play"></i>
            <span>${r ? "Revalidate Claim" : "Run Validation"}</span>
          </button>
          ${readiness.ready ? `<button type="button" class="ins-btn ins-btn-primary" onclick="ClaimSubmissionModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'submission');">Proceed to Submission</button>` : ""}
        </div>
      </div>

      <div class="elig-banner ${readiness.ready ? "elig-banner-success" : "elig-banner-warning"}">
        <i data-lucide="${readiness.ready ? "check-circle-2" : "shield-alert"}"></i>
        <span><strong>Submission Readiness Gate:</strong> ${Utils.escapeHtml(readiness.reason)}</span>
      </div>

      <div class="ins-card" style="margin-bottom:14px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(c.patientId)}', '${Utils.escapeHtml(c.policyId)}'); AppLayout.navigate('verification', true, 'policy');">View Policy</button>
          ${c.eligibilityVerificationId ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openVerificationRecord('${Utils.escapeHtml(c.eligibilityVerificationId)}')">View Eligibility</button>` : ""}
          ${c.authorizationRequestId ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthStatusModule.viewStatus('${Utils.escapeHtml(c.authorizationRequestId)}'); AppLayout.navigate('preauth', true, 'track');">View Authorization</button>` : ""}
          ${c.copaymentCalculationId ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="CopaymentModule.openView('${Utils.escapeHtml(c.copaymentCalculationId)}', 'details'); AppLayout.navigate('copayment');">View Copayment</button>` : ""}
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'details'); AppLayout.navigate('claims', true, 'creation');">View Generated Claim</button>
        </div>
      </div>

      ${resultsHtml}

      <div class="ins-card">
        <div class="elig-section-title">Validation History (${valHistory.length})</div>
        ${valHistory.length === 0
          ? `<p style="font-size:12.5px; color:#6B7280;">No validation reports recorded yet.</p>`
          : `
            <div class="table-scroll">
              <table class="ins-table" style="min-width:700px;">
                <thead><tr><th>Validation Ref</th><th>Claim Ver</th><th>Date &amp; Time</th><th>Validated By</th><th class="num">Errors</th><th class="num">Warnings</th><th>Result</th></tr></thead>
                <tbody>
                  ${valHistory.map(h => `
                    <tr>
                      <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(h.validationId)}</td>
                      <td>v${h.claimVersion}</td>
                      <td>${Utils.escapeHtml(h.validatedDateTime)}</td>
                      <td>${Utils.escapeHtml(h.validatedBy)}</td>
                      <td class="num">${h.blockingErrors}</td>
                      <td class="num">${h.warnings}</td>
                      <td><span class="cv-badge ${this.getBadgeClass(h.overallStatus)}">${Utils.escapeHtml(h.overallStatus)}</span></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `
        }
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  ackWarningModal(ruleId) {
    AppLayout.openModal(
      `Acknowledge Warning (${ruleId})`,
      `<div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="ackRemarksInp">Review Remarks (Required)</label><input type="text" id="ackRemarksInp" class="ins-input" placeholder="Document operational/financial review..."></div>`,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="ClaimValidationModule.confirmAck('${Utils.escapeHtml(ruleId)}')">Acknowledge &amp; Revalidate</button>`
    );
  },

  confirmAck(ruleId) {
    const remarks = (document.getElementById("ackRemarksInp")?.value || "").trim();
    if (!remarks) { Utils.showToast("Review remarks are required.", "error"); return; }
    const existing = (this.activeReport?.warningAcknowledgements || []).map(a => a.ruleId);
    if (!existing.includes(ruleId)) existing.push(ruleId);
    AppLayout.closeModal();
    this.runValidationNow(existing);
  },

  requestCodingCorrection(claimId, ruleId) {
    ClaimValidationData.addCorrectionRequest({
      id: `COR-${Date.now()}`,
      claimId,
      ruleId,
      requestedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      requestedAt: Utils.formatDateTime(new Date()),
      status: "Requested (Simulated)"
    });
    Utils.showToast("Simulated coding correction request recorded for Clinical Coding Team.", "info");
  },

  openViewPrint(claimId) {
    this.loadData();
    const item = this.queue.find(q => q.claim.claimId === claimId);
    if (!item) return;
    this.activeClaim = item.claim;
    this.activeReport = item.latestReport;
    this.mode = "print";
    this.renderPrintView(AppLayout.getModuleContainer());
  },

  renderPrintView(container) {
    const c = this.activeClaim;
    const r = this.activeReport;
    const readiness = ClaimValidationEngine.isReadyForSubmission(c, r);
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Validation Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:820px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:16px;">
          <div>
            <h2 style="font-size:18px; font-weight:800;">MEDORA HOSPITAL — CLAIM VALIDATION REPORT</h2>
            <p style="font-size:12px; color:#6B7280;">Passing validation does not represent insurer approval or guarantee payment.</p>
          </div>
          <div style="text-align:right;">
            <div class="font-mono" style="font-weight:700;">${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</div>
            <div style="font-size:12px; color:#6B7280;">${r ? Utils.escapeHtml(r.validationId) : "Not Validated"}</div>
          </div>
        </div>
        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Proposed Claim Amount</div><div class="detail-kv-val">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          <div><div class="detail-kv-label">Overall Result</div><div class="detail-kv-val">${r ? Utils.escapeHtml(r.overallStatus) : "Awaiting Validation"}</div></div>
          <div><div class="detail-kv-label">Submission Readiness</div><div class="detail-kv-val">${Utils.escapeHtml(readiness.reason)}</div></div>
          <div><div class="detail-kv-label">Validated By</div><div class="detail-kv-val">${r ? Utils.escapeHtml(r.validatedBy) : "—"}</div></div>
        </div>
      </div>
    `;
  }
};
