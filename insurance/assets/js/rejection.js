/**
 * REJECTION.JS — INS-P1-011 Rejection Management Module
 * Manages rejected claims, rejection checklists, claim version comparison,
 * controlled revision, revalidation, resubmission & closure.
 */
const RejectionModule = {
  rejectedClaims: [],
  mode: "list", // list | details | compare
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterCategory: "All",
  filterStatus: "All",
  currentPage: 1,
  rowsPerPage: 8,
  activeClaim: null,

  loadData() {
    const all = ClaimCreationData.getCreatedClaims();
    // Show claims that were rejected or have rejection events
    this.rejectedClaims = all.filter(c =>
      c.creationStatus !== "Superseded" &&
      (c.insurerProcessingStatus === "Rejected" || (c.rejectionEvents && c.rejectionEvents.length > 0))
    );
  },

  render(container) {
    this.loadData();
    if (this.mode === "details" && this.activeClaim) {
      const latest = this.rejectedClaims.find(c => c.claimId === this.activeClaim.claimId);
      if (latest) this.activeClaim = latest;
      this.renderDetails(container);
      return;
    }
    if (this.mode === "compare" && this.activeClaim) {
      this.renderCompareVersions(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getCorrectionBadge(status) {
    const slug = String(status || "awaiting-correction").toLowerCase().replace(/\s+/g, "-");
    const map = {
      "awaiting-correction": "cl-rejected",
      "under-correction": "cl-processing",
      "correction-requested": "cl-pending-information",
      "awaiting-revalidation": "cl-processing",
      "validation-failed": "cl-rejected",
      "ready-for-resubmission": "cl-ready-for-submission",
      "resubmitted": "cl-submitted",
      "closed-without-resubmission": "cl-not-submitted"
    };
    return map[slug] || "cl-not-submitted";
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.rejectedClaims.length;
    const awaiting = this.rejectedClaims.filter(c => (c.correctionStatus || "Awaiting Correction") === "Awaiting Correction").length;
    const underCorr = this.rejectedClaims.filter(c => ["Under Correction", "Correction Requested"].includes(c.correctionStatus)).length;
    const awaitingReval = this.rejectedClaims.filter(c => c.correctionStatus === "Awaiting Revalidation").length;
    const readyResub = this.rejectedClaims.filter(c => c.correctionStatus === "Ready for Resubmission").length;
    const resubmitted = this.rejectedClaims.filter(c => c.correctionStatus === "Resubmitted").length;

    const providers = Array.from(new Set(this.rejectedClaims.map(c => c.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Rejection Management</h1>
          <p>Review rejected insurance claims, resolve issues and manage resubmissions.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RejectionModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="cl-kpi-grid-6">
        <button type="button" class="pre-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="RejectionModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Rejected</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${this.activeCard === "Awaiting Correction" ? "active" : ""}" onclick="RejectionModule.onCardClick('Awaiting Correction')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Correction</span></div>
          <div class="kpi-value">${awaiting}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-pending ${this.activeCard === "Under Correction" ? "active" : ""}" onclick="RejectionModule.onCardClick('Under Correction')">
          <div class="kpi-top"><span class="kpi-label">Under Correction</span></div>
          <div class="kpi-value">${underCorr}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-partial ${this.activeCard === "Awaiting Revalidation" ? "active" : ""}" onclick="RejectionModule.onCardClick('Awaiting Revalidation')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Revalidation</span></div>
          <div class="kpi-value">${awaitingReval}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeCard === "Ready for Resubmission" ? "active" : ""}" onclick="RejectionModule.onCardClick('Ready for Resubmission')">
          <div class="kpi-top"><span class="kpi-label">Ready for Resubmit</span></div>
          <div class="kpi-value">${readyResub}</div>
        </button>
        <button type="button" class="pre-kpi-card ${this.activeCard === "Resubmitted" ? "active" : ""}" onclick="RejectionModule.onCardClick('Resubmitted')">
          <div class="kpi-top"><span class="kpi-label">Resubmitted</span></div>
          <div class="kpi-value">${resubmitted}</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr 0.9fr auto;">
            <input type="text" id="rejSearchInput" class="ins-input" placeholder="Search Claim ID, Patient, Policy, Insurer Ref, Rejection Ref..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="rejProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="rejStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Correction Statuses</option>
              ${["Awaiting Correction", "Under Correction", "Correction Requested", "Awaiting Revalidation", "Validation Failed", "Ready for Resubmission", "Resubmitted", "Closed Without Resubmission"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="rejRowsSelect" class="ins-select">
              <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5 rows</option>
              <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8 rows</option>
              <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15 rows</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RejectionModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Patient Name</th>
                <th>Insurance Provider</th>
                <th class="num">Original Amt</th>
                <th>Rejection Date</th>
                <th>Rejection Code</th>
                <th>Rejection Reason</th>
                <th>Version</th>
                <th>Correction Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="rejTableBody"></tbody>
          </table>
        </div>
        <div id="rejEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="rejPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("rejSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("rejProviderFilter")?.value || "All";
      this.filterStatus = document.getElementById("rejStatusFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("rejSearchInput")?.addEventListener("input", sync);
    document.getElementById("rejProviderFilter")?.addEventListener("change", sync);
    document.getElementById("rejStatusFilter")?.addEventListener("change", sync);
    document.getElementById("rejRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });
  },

  onCardClick(key) {
    this.activeCard = key;
    this.filterStatus = key;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refresh() {
    this.loadData();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Rejection management records refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeCard = "All";
    this.searchText = "";
    this.filterProvider = "All";
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.rejectedClaims.filter(c => {
      const corrStatus = c.correctionStatus || "Awaiting Correction";
      if (this.filterStatus !== "All" && corrStatus !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (q && !`${c.claimId} ${c.patientName} ${c.patientId} ${c.policyId} ${c.insurerClaimReference} ${c.rejectionReference || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    const tbody = document.getElementById("rejTableBody");
    const emptyEl = document.getElementById("rejEmptyState");
    const pagEl = document.getElementById("rejPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="shield-x"></i><h4>No rejected claims match these filters</h4>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(c => {
        const corrStatus = c.correctionStatus || "Awaiting Correction";
        const rejEvent = (c.rejectionEvents && c.rejectionEvents[0]) || {};
        return `
          <tr>
            <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)}</td>
            <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
            <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
            <td class="num" style="font-weight:600;">${Utils.formatINR(c.proposedClaimAmount)}</td>
            <td>${Utils.formatDate(rejEvent.rejectionDate || c.updatedAt)}</td>
            <td class="font-mono">${Utils.escapeHtml(rejEvent.rejectionCode || c.rejectionCode || "REJ-GEN")}</td>
            <td style="max-width:210px; overflow:hidden; text-overflow:ellipsis;">${Utils.escapeHtml(c.rejectionReason || rejEvent.rejectionReason || "—")}</td>
            <td><span class="type-badge">v${c.claimVersion}</span></td>
            <td><span class="cl-badge ${this.getCorrectionBadge(corrStatus)}">${Utils.escapeHtml(corrStatus)}</span></td>
            <td>
              <div style="display:flex; gap:5px;">
                <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RejectionModule.openDetails('${Utils.escapeHtml(c.claimId)}')">View Rejection</button>
                ${corrStatus === "Awaiting Correction" || corrStatus === "Under Correction"
                  ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RejectionModule.startCorrection('${Utils.escapeHtml(c.claimId)}')">Correct Claim</button>` : ""}
                ${corrStatus === "Ready for Resubmission"
                  ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RejectionModule.resubmitClaim('${Utils.escapeHtml(c.claimId)}')">Resubmit</button>` : ""}
              </div>
            </td>
          </tr>
        `;
      }).join("");
      pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} rejected claims</span>`;
    }
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // VIEW REJECTION DETAILS, CORRECTION, VERSION COMPARISON & RESUBMISSION
  // =========================================================================
  openDetails(claimId) {
    this.loadData();
    const rec = this.rejectedClaims.find(c => c.claimId === claimId);
    if (!rec) return;
    this.activeClaim = rec;
    this.mode = "details";
    this.renderDetails(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.activeClaim = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderDetails(container) {
    const c = this.activeClaim;
    const rej = (c.rejectionEvents && c.rejectionEvents[0]) || {
      rejectionReference: c.rejectionReference || "REJ-REF-01",
      rejectionDate: c.updatedAt,
      rejectionCode: c.rejectionCode || "REJ-GEN",
      rejectionCategory: c.rejectionCategory || "Other Insurer Rejection",
      rejectionReason: c.rejectionReason || "Insurer rejection recorded.",
      resubmissionPermitted: true
    };
    const corrStatus = c.correctionStatus || "Awaiting Correction";
    const issues = c.correctionIssues || [
      { issueId: "ISS-01", reason: rej.rejectionReason, field: "Supporting Documents / Coding", requiredCorrection: "Review & attach corrected info", dept: "Insurance Team", status: corrStatus === "Resubmitted" ? "Verified Through Revalidation" : "Pending" }
    ];
    const versions = c.claimVersions || [
      { version: 1, label: "Original Submission", date: c.submittedDateTime || c.generatedDateTime, amount: c.proposedClaimAmount, status: "Original", insurerResponse: "Rejected" }
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Rejection Details — ${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.insuranceProvider)} &bull; <span class="cl-badge ${this.getCorrectionBadge(corrStatus)}">${Utils.escapeHtml(corrStatus)}</span></p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RejectionModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RejectionModule.openCompare('${Utils.escapeHtml(c.claimId)}')">Compare Versions</button>
          ${rej.resubmissionPermitted && !["Resubmitted", "Closed Without Resubmission"].includes(corrStatus) ? `
            <button type="button" class="ins-btn ins-btn-primary" onclick="RejectionModule.startCorrection('${Utils.escapeHtml(c.claimId)}')">Correct Claim</button>
            <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'validation');">Revalidate</button>
            <button type="button" class="ins-btn ins-btn-primary" onclick="RejectionModule.resubmitClaim('${Utils.escapeHtml(c.claimId)}')">Resubmit Claim</button>
            <button type="button" class="ins-btn ins-btn-danger" onclick="RejectionModule.promptCloseCase('${Utils.escapeHtml(c.claimId)}')">Close Without Resubmission</button>
          ` : ""}
        </div>
      </div>

      ${!rej.resubmissionPermitted ? `<div class="elig-banner elig-banner-danger"><i data-lucide="ban"></i><span><strong>Resubmission Not Permitted:</strong> Insurer rules prohibit resubmission for this rejection category.</span></div>` : ""}

      <div class="elig-grid-2" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Original Claim Information</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Claim ID / Version</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</div></div>
            <div><div class="detail-kv-label">Insurer Claim Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.insurerClaimReference || "—")}</div></div>
            <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
            <div><div class="detail-kv-label">Original Amount</div><div class="detail-kv-val">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          </div>
        </div>
        <div class="ins-card">
          <div class="elig-section-title">Insurer Rejection Information</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Rejection Ref / Code</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(rej.rejectionReference)} / ${Utils.escapeHtml(rej.rejectionCode)}</div></div>
            <div><div class="detail-kv-label">Category</div><div class="detail-kv-val">${Utils.escapeHtml(rej.rejectionCategory)}</div></div>
            <div><div class="detail-kv-label">Rejection Date</div><div class="detail-kv-val">${Utils.formatDate(rej.rejectionDate)}</div></div>
            <div><div class="detail-kv-label">Resubmission Permitted</div><div class="detail-kv-val">${rej.resubmissionPermitted ? "Yes" : "No"}</div></div>
            <div style="grid-column:span 2;"><div class="detail-kv-label">Rejection Reason</div><div class="detail-kv-val" style="color:#991B1B;">${Utils.escapeHtml(rej.rejectionReason)}</div></div>
          </div>
        </div>
      </div>

      <div class="ins-card" style="margin-bottom:14px;">
        <div class="elig-section-title">Rejection Resolution Checklist</div>
        <div class="table-scroll">
          <table class="ins-table" style="min-width:740px;">
            <thead><tr><th>Issue ID</th><th>Rejection Reason</th><th>Affected Field</th><th>Required Correction</th><th>Dept</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${issues.map(iss => `
                <tr>
                  <td class="font-mono">${Utils.escapeHtml(iss.issueId)}</td>
                  <td>${Utils.escapeHtml(iss.reason)}</td>
                  <td>${Utils.escapeHtml(iss.field)}</td>
                  <td>${Utils.escapeHtml(iss.requiredCorrection)}</td>
                  <td><span class="type-badge">${Utils.escapeHtml(iss.dept)}</span></td>
                  <td><span class="type-badge">${Utils.escapeHtml(iss.status)}</span></td>
                  <td><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RejectionModule.startCorrection('${Utils.escapeHtml(c.claimId)}')">Resolve</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${typeof VersionManager !== "undefined" ? VersionManager.renderVersionSection(c, { readOnly: !rej.resubmissionPermitted }) : `
      <div class="ins-card">
        <div class="elig-section-title">Claim Version &amp; Resubmission History</div>
        <div class="table-scroll">
          <table class="ins-table" style="min-width:640px;">
            <thead><tr><th>Version</th><th>Label</th><th>Date</th><th class="num">Claim Amount</th><th>Version Status</th><th>Insurer Response</th></tr></thead>
            <tbody>
              ${versions.map(v => `
                <tr>
                  <td class="font-mono">v${v.version}</td>
                  <td style="font-weight:600;">${Utils.escapeHtml(v.label)}</td>
                  <td>${Utils.escapeHtml(v.date)}</td>
                  <td class="num">${Utils.formatINR(v.amount)}</td>
                  <td><span class="type-badge">${Utils.escapeHtml(v.status)}</span></td>
                  <td>${Utils.escapeHtml(v.insurerResponse || "—")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      `}
    `;
    if (window.lucide) lucide.createIcons();
  },

  startCorrection(claimId) {
    const all = ClaimCreationData.getCreatedClaims();
    const target = all.find(c => c.claimId === claimId);
    if (!target) return;

    const nowStr = Utils.formatDateTime(new Date());
    target.claimVersions = target.claimVersions || [
      { version: target.claimVersion, label: "Original Submission", date: target.submittedDateTime || target.generatedDateTime, amount: target.proposedClaimAmount, status: "Superseded", insurerResponse: "Rejected" }
    ];
    target.claimVersion += 1;
    target.correctionStatus = "Awaiting Revalidation";
    target.submissionStatus = "Not Submitted";
    target.revalidationRequired = true;
    target.updatedAt = Utils.getRelativeDateISO(0);
    // Mark missing docs as attached during simulated correction
    (target.requiredDocuments || []).forEach(d => { if (d.status === "Missing") d.status = "Attached"; });
    target.claimVersions.push({ version: target.claimVersion, label: "Corrected Claim", date: nowStr, amount: target.proposedClaimAmount, status: "Ready for Validation", insurerResponse: "Pending" });
    target.claimHistory = target.claimHistory || [];
    target.claimHistory.push({ event: `Correction Prepared (v${target.claimVersion})`, status: "Awaiting Revalidation", dateTime: nowStr, updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`, remarks: "Updated claim fields & documents; awaiting revalidation." });

    ClaimCreationData.saveCreatedClaims(all);
    Utils.showToast(`Created corrected claim v${target.claimVersion}. Please run Revalidation.`, "info");
    ClaimValidationModule.openWorkspace(claimId);
    AppLayout.navigate("claims", true, "validation");
  },

  resubmitClaim(claimId) {
    const all = ClaimCreationData.getCreatedClaims();
    const target = all.find(c => c.claimId === claimId);
    if (!target) return;

    const latestVal = ClaimValidationData.getLatestReportForClaim(claimId);
    const readiness = ClaimValidationEngine.isReadyForSubmission(target, latestVal);
    if (!readiness.ready) {
      Utils.showToast(`Cannot resubmit: ${readiness.reason}`, "error");
      return;
    }

    target.correctionStatus = "Resubmitted";
    ClaimCreationData.saveCreatedClaims(all);
    ClaimSubmissionModule.openWorkspace(claimId);
    AppLayout.navigate("claims", true, "submission");
  },

  openCompare(claimId) {
    this.loadData();
    this.activeClaim = this.rejectedClaims.find(c => c.claimId === claimId);
    this.mode = "compare";
    this.renderCompareVersions(AppLayout.getModuleContainer());
  },

  renderCompareVersions(container) {
    const c = this.activeClaim;
    const rows = [
      ["Claim Version", "v1 (Original)", `v${c.claimVersion} (Current)`, "Controlled rejection correction"],
      ["Supporting Documents", "Missing Mandatory Doc", "All Mandatory Attached", "Document attached during correction"],
      ["Claim Amount", Utils.formatINR(c.proposedClaimAmount), Utils.formatINR(c.proposedClaimAmount), "Unchanged"],
      ["Validation Status", "Failed / Rejected", c.validationStatus || "Awaiting Validation", "Requires current version validation"]
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap"><h1>Compare Claim Versions — ${Utils.escapeHtml(c.claimId)}</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RejectionModule.openDetails('${Utils.escapeHtml(c.claimId)}')">&larr; Back</button>
        </div>
      </div>
      <div class="ins-card">
        <div class="table-scroll">
          <table class="ins-table" style="min-width:640px;">
            <thead><tr><th>Field</th><th>Previous Value</th><th>Updated Value</th><th>Reason for Change</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr><td style="font-weight:600;">${r[0]}</td><td>${Utils.escapeHtml(r[1])}</td><td style="font-weight:600; color:#1D4ED8;">${Utils.escapeHtml(r[2])}</td><td>${Utils.escapeHtml(r[3])}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  promptCloseCase(claimId) {
    AppLayout.openModal(
      "Close Rejection Case Without Resubmission",
      `<div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="rejCloseReason">Closure Reason (Required)</label><input type="text" id="rejCloseReason" class="ins-input" placeholder="Enter reason for closing without resubmission..."></div>`,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-danger" onclick="RejectionModule.confirmCloseCase('${Utils.escapeHtml(claimId)}')">Confirm Close</button>`
    );
  },

  confirmCloseCase(claimId) {
    const reason = (document.getElementById("rejCloseReason")?.value || "").trim();
    if (!reason) { Utils.showToast("Closure reason is required.", "error"); return; }
    const all = ClaimCreationData.getCreatedClaims();
    const target = all.find(c => c.claimId === claimId);
    if (!target) return;
    target.correctionStatus = "Closed Without Resubmission";
    target.claimHistory = target.claimHistory || [];
    target.claimHistory.push({ event: "Closed Without Resubmission", status: "Rejected", dateTime: Utils.formatDateTime(new Date()), updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`, remarks: reason });
    ClaimCreationData.saveCreatedClaims(all);
    AppLayout.closeModal();
    Utils.showToast(`Rejection case ${claimId} closed.`, "info");
    this.openDetails(claimId);
  }
};
