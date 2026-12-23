/**
 * CLAIM-SUBMISSION.JS — INS-P1-009 Claim Submission Module
 * Electronic submission review, payload preview, simulated submission service,
 * failure handling & retry, submission receipt & history.
 */
const ClaimSubmissionModule = {
  claims: [],
  mode: "list", // list | submit | receipt
  activeTab: "ready", // ready | blocked | submitted | failed
  searchText: "",
  filterProvider: "All",
  filterType: "All",
  currentPage: 1,
  rowsPerPage: 8,
  activeClaim: null,
  isProcessing: false,

  conf1: false,
  conf2: false,
  conf3: false,

  loadData() {
    const all = ClaimCreationData.getCreatedClaims();
    const reports = ClaimValidationData.getReports();
    this.claims = all
      .filter(c => c.creationStatus === "Generated")
      .map(c => {
        const latestVal = reports.find(r => r.claimId === c.claimId) || null;
        const readiness = ClaimValidationEngine.isReadyForSubmission(c, latestVal);
        return { claim: c, latestVal, readiness };
      });
  },

  render(container) {
    this.loadData();
    if (this.mode === "submit" && this.activeClaim) {
      const updated = this.claims.find(x => x.claim.claimId === this.activeClaim.claimId);
      if (updated) this.activeClaim = updated.claim;
      this.renderSubmitWorkspace(container);
      return;
    }
    if (this.mode === "receipt" && this.activeClaim) {
      const updated = this.claims.find(x => x.claim.claimId === this.activeClaim.claimId);
      if (updated) this.activeClaim = updated.claim;
      this.renderReceipt(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getBadgeClass(status) {
    const slug = String(status || "not-submitted").toLowerCase().replace(/\s+/g, "-");
    return `cl-${slug}`;
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const readyList = this.claims.filter(x => x.claim.submissionStatus === "Not Submitted" && x.readiness.ready);
    const blockedList = this.claims.filter(x => x.claim.submissionStatus === "Not Submitted" && !x.readiness.ready);
    const submittedList = this.claims.filter(x => x.claim.submissionStatus === "Submitted");
    const failedList = this.claims.filter(x => x.claim.submissionStatus === "Submission Failed" || x.claim.submissionStatus === "Acknowledgement Pending");

    const providers = Array.from(new Set(this.claims.map(x => x.claim.insuranceProvider))).sort();

    const tabs = [
      { id: "ready", label: "Ready for Submission", count: readyList.length },
      { id: "blocked", label: "Blocked", count: blockedList.length },
      { id: "submitted", label: "Submitted", count: submittedList.length },
      { id: "failed", label: "Submission Failed", count: failedList.length }
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claim Submission</h1>
          <p>Submit validated insurance claims to insurance providers.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimSubmissionModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="cl-kpi-grid-4">
        <button type="button" class="cv-kpi-card kpi-passed ${this.activeTab === "ready" ? "active" : ""}" onclick="ClaimSubmissionModule.switchTab('ready')">
          <div class="kpi-top"><span class="kpi-label">Ready for Submission</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="send"></i></span></div>
          <div class="kpi-value">${readyList.length}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-failed ${this.activeTab === "blocked" ? "active" : ""}" onclick="ClaimSubmissionModule.switchTab('blocked')">
          <div class="kpi-top"><span class="kpi-label">Submission Blocked</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="shield-alert"></i></span></div>
          <div class="kpi-value">${blockedList.length}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-ready ${this.activeTab === "submitted" ? "active" : ""}" onclick="ClaimSubmissionModule.switchTab('submitted')">
          <div class="kpi-top"><span class="kpi-label">Submitted Claims</span><span class="kpi-icon" style="background:#EFF6FF;color:#1D4ED8;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${submittedList.length}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-review ${this.activeTab === "failed" ? "active" : ""}" onclick="ClaimSubmissionModule.switchTab('failed')">
          <div class="kpi-top"><span class="kpi-label">Failed Submissions</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="alert-octagon"></i></span></div>
          <div class="kpi-value">${failedList.length}</div>
        </button>
      </div>

      <div class="settings-tabs" style="margin-bottom:12px;">
        ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="ClaimSubmissionModule.switchTab('${t.id}')">${t.label} (${t.count})</button>`).join("")}
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 0.9fr 0.8fr auto;">
            <input type="text" id="subSearchInput" class="ins-input" placeholder="Search Claim ID, Patient Name, Patient ID, Policy..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="subProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="subTypeFilter" class="ins-select">
              <option value="All">All Claim Types</option>
              <option value="Cashless" ${this.filterType === "Cashless" ? "selected" : ""}>Cashless</option>
              <option value="Reimbursement" ${this.filterType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
            </select>
            <select id="subRowsSelect" class="ins-select">
              <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5 rows</option>
              <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8 rows</option>
              <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15 rows</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimSubmissionModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Patient Name</th>
                <th>Patient ID</th>
                <th>Insurance Provider</th>
                <th>Claim Type</th>
                <th class="num">Claim Amount</th>
                <th>Validation Status</th>
                <th>Last Validated</th>
                <th>Submission Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="subTableBody"></tbody>
          </table>
        </div>
        <div id="subEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="subPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("subSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("subProviderFilter")?.value || "All";
      this.filterType = document.getElementById("subTypeFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("subSearchInput")?.addEventListener("input", sync);
    document.getElementById("subProviderFilter")?.addEventListener("change", sync);
    document.getElementById("subTypeFilter")?.addEventListener("change", sync);
    document.getElementById("subRowsSelect")?.addEventListener("change", (e) => {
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
    Utils.showToast("Submission queue refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.searchText = "";
    this.filterProvider = "All";
    this.filterType = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.claims.filter(item => {
      const c = item.claim;
      if (this.activeTab === "ready" && !(c.submissionStatus === "Not Submitted" && item.readiness.ready)) return false;
      if (this.activeTab === "blocked" && !(c.submissionStatus === "Not Submitted" && !item.readiness.ready)) return false;
      if (this.activeTab === "submitted" && c.submissionStatus !== "Submitted") return false;
      if (this.activeTab === "failed" && !(c.submissionStatus === "Submission Failed" || c.submissionStatus === "Acknowledgement Pending")) return false;

      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (this.filterType !== "All" && c.claimType !== this.filterType) return false;
      if (q && !`${c.claimId} ${c.patientName} ${c.patientId} ${c.policyId}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    const tbody = document.getElementById("subTableBody");
    const emptyEl = document.getElementById("subEmptyState");
    const pagEl = document.getElementById("subPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="send"></i><h4>No claims in this submission queue</h4>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(item => {
        const c = item.claim;
        const v = item.latestVal;
        const valLabel = v ? v.overallStatus : "Awaiting Validation";
        const subLabel = c.submissionStatus === "Not Submitted" ? (item.readiness.ready ? "Ready for Submission" : "Submission Blocked") : c.submissionStatus;
        return `
          <tr>
            <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)} <span class="type-badge">v${c.claimVersion}</span></td>
            <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
            <td class="font-mono">${Utils.escapeHtml(c.patientId)}</td>
            <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
            <td><span class="type-badge">${Utils.escapeHtml(c.claimType)}</span></td>
            <td class="num" style="font-weight:600;">${Utils.formatINR(c.proposedClaimAmount)}</td>
            <td><span class="cv-badge ${ClaimValidationModule.getBadgeClass(valLabel)}">${Utils.escapeHtml(valLabel)}</span></td>
            <td>${v ? Utils.formatDate(v.validatedAt) : "Not Validated"}</td>
            <td><span class="cl-badge ${this.getBadgeClass(subLabel)}">${Utils.escapeHtml(subLabel)}</span></td>
            <td>
              <div style="display:flex; gap:5px;">
                ${c.submissionStatus === "Not Submitted" && item.readiness.ready
                  ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimSubmissionModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">Submit Claim</button>` : ""}
                ${c.submissionStatus === "Not Submitted" && !item.readiness.ready
                  ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'validation');">Resolve / Validate</button>` : ""}
                ${c.submissionStatus === "Submission Failed" || c.submissionStatus === "Acknowledgement Pending"
                  ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimSubmissionModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">Retry Submission</button>` : ""}
                ${c.submissionStatus === "Submitted"
                  ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimSubmissionModule.openReceipt('${Utils.escapeHtml(c.claimId)}')">View Receipt</button>` : ""}
                <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimCreationModule.openView('${Utils.escapeHtml(c.claimId)}', 'details'); AppLayout.navigate('claims', true, 'creation');">View Claim</button>
              </div>
            </td>
          </tr>
        `;
      }).join("");
      pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} claims</span>`;
    }
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUBMIT CLAIM WORKSPACE
  // =========================================================================
  openWorkspace(claimId) {
    this.loadData();
    const item = this.claims.find(x => x.claim.claimId === claimId);
    if (!item) return;
    this.activeClaim = item.claim;
    this.conf1 = false;
    this.conf2 = false;
    this.conf3 = false;
    this.mode = "submit";
    this.renderSubmitWorkspace(AppLayout.getModuleContainer());
  },

  openReceipt(claimId) {
    this.loadData();
    const item = this.claims.find(x => x.claim.claimId === claimId);
    if (!item) return;
    this.activeClaim = item.claim;
    this.mode = "receipt";
    this.renderReceipt(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.activeClaim = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  buildElectronicPayload(c) {
    const ci = c.requiredClinicalInformation || {};
    return {
      formatStandard: c.insuranceProvider.includes("Star") ? "STAR-HEALTH-EDI-v2" : "MEDORA-TPA-FHIR-JSON-v1",
      claimId: c.claimId,
      claimVersion: c.claimVersion,
      claimType: c.claimType,
      patientIdentifier: c.patientId,
      policyNumber: c.policyId,
      authorizationReference: c.authorizationNumber || null,
      diagnosisCode: ci.diagnosisCode || "",
      procedureCode: ci.procedureCode || "",
      serviceDates: { start: c.serviceStartDate, completion: c.serviceCompletionDate },
      billReference: c.billReference,
      netServiceCharges: c.netServiceCharges,
      patientResponsibility: c.patientResponsibility,
      proposedClaimAmount: c.proposedClaimAmount,
      documentReferences: (c.requiredDocuments || []).filter(d => d.status === "Attached" || d.status === "Available").map(d => d.name)
    };
  },

  renderSubmitWorkspace(container) {
    const c = this.activeClaim;
    const latestVal = ClaimValidationData.getLatestReportForClaim(c.claimId);
    const readiness = ClaimValidationEngine.isReadyForSubmission(c, latestVal);
    const payload = this.buildElectronicPayload(c);
    const attempts = c.submissionAttempts || [];
    const canSubmit = readiness.ready && c.submissionStatus !== "Submitted";

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Submit Claim — ${Utils.escapeHtml(c.claimId)} (v${c.claimVersion})</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.insuranceProvider)} &bull; ${Utils.formatINR(c.proposedClaimAmount)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimSubmissionModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimValidationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'validation');">View Validation</button>
        </div>
      </div>

      <div class="elig-banner elig-banner-info">
        <i data-lucide="info"></i>
        <span>Electronic submission is <strong>simulated</strong> in this frontend prototype. No external transmission is performed.</span>
      </div>

      ${!readiness.ready ? `<div class="elig-banner elig-banner-danger"><i data-lucide="shield-alert"></i><span><strong>Submission Blocked:</strong> ${Utils.escapeHtml(readiness.reason)}</span></div>` : ""}
      ${c.submissionStatus === "Submission Failed" ? `<div class="elig-banner elig-banner-danger"><i data-lucide="alert-octagon"></i><span><strong>Previous Attempt Failed:</strong> ${Utils.escapeHtml(attempts[0]?.failureReason || "Simulated insurer gateway unavailable.")}</span></div>` : ""}

      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Claim &amp; Patient Info</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
            <div><div class="detail-kv-label">Claim Type</div><div class="detail-kv-val">${Utils.escapeHtml(c.claimType)}</div></div>
            <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
            <div><div class="detail-kv-label">Visit ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.visitId)}</div></div>
          </div>
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Insurance &amp; Validation</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)}</div></div>
            <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.policyId)}</div></div>
            <div><div class="detail-kv-label">Validation Ref</div><div class="detail-kv-val font-mono">${latestVal ? Utils.escapeHtml(latestVal.validationId) : "None"}</div></div>
            <div><div class="detail-kv-label">Validation Status</div><div class="detail-kv-val">${latestVal ? Utils.escapeHtml(latestVal.overallStatus) : "Pending"}</div></div>
          </div>
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Financial Summary</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Total Charges</div><div class="detail-kv-val">${Utils.formatINR(c.netServiceCharges)}</div></div>
            <div><div class="detail-kv-label">Patient Resp.</div><div class="detail-kv-val">${Utils.formatINR(c.patientResponsibility)}</div></div>
            <div style="grid-column:span 2;"><div class="detail-kv-label">Proposed Claim Amount</div><div class="detail-kv-val" style="font-size:16px; color:#1D4ED8;">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          </div>
        </div>
      </div>

      <div class="ins-card" style="margin-bottom:14px;">
        <div class="elig-section-title">Electronic Submission Payload Preview (Minimum Necessary Information Only)</div>
        <pre class="cl-payload-box">${Utils.escapeHtml(JSON.stringify(payload, null, 2))}</pre>
      </div>

      ${attempts.length ? `
        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title">Submission Attempts History</div>
          <div class="table-scroll">
            <table class="ins-table" style="min-width:640px;">
              <thead><tr><th>Attempt Ref</th><th>Date &amp; Time</th><th>Submitted By</th><th>Result</th><th>Failure Reason</th></tr></thead>
              <tbody>
                ${attempts.map(a => `<tr><td class="font-mono">${Utils.escapeHtml(a.attemptRef)}</td><td>${Utils.escapeHtml(a.dateTime)}</td><td>${Utils.escapeHtml(a.by)}</td><td><span class="cl-badge ${this.getBadgeClass(a.result)}">${Utils.escapeHtml(a.result)}</span></td><td>${Utils.escapeHtml(a.failureReason || "—")}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : ""}

      <div class="ins-card">
        <div class="elig-section-title">Submission Confirmation</div>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          <label class="ins-checkbox-label"><input type="checkbox" id="subConf1" ${this.conf1 ? "checked" : ""}><span>I confirm that the claim has passed mandatory validation.</span></label>
          <label class="ins-checkbox-label"><input type="checkbox" id="subConf2" ${this.conf2 ? "checked" : ""}><span>I confirm that the claim information and supporting documents are accurate.</span></label>
          <label class="ins-checkbox-label"><input type="checkbox" id="subConf3" ${this.conf3 ? "checked" : ""}><span>I confirm that only required and permitted patient information is included.</span></label>
        </div>
        <div class="elig-actions-group">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimSubmissionModule.backToList()">Cancel</button>
          <button type="button" id="submitInsurerBtn" class="ins-btn ins-btn-primary" ${!canSubmit ? "disabled" : ""} onclick="ClaimSubmissionModule.submitToInsurer()">
            <i data-lucide="send"></i>
            <span>Submit to Insurer</span>
          </button>
        </div>
      </div>
    `;

    ["subConf1", "subConf2", "subConf3"].forEach((id, idx) => {
      document.getElementById(id)?.addEventListener("change", (e) => { this[`conf${idx + 1}`] = e.target.checked; });
    });
    if (window.lucide) lucide.createIcons();
  },

  submitToInsurer() {
    if (this.isProcessing) return;
    if (typeof PermissionsService !== "undefined" && !PermissionsService.requirePermission("claim.submit")) return;
    if (!this.conf1 || !this.conf2 || !this.conf3) {
      Utils.showToast("Please check all three submission confirmation boxes.", "error");
      return;
    }

    const c = this.activeClaim;
    const latestVal = ClaimValidationData.getLatestReportForClaim(c.claimId);
    const readiness = ClaimValidationEngine.isReadyForSubmission(c, latestVal);
    if (!readiness.ready) {
      Utils.showToast(`Submission blocked: ${readiness.reason}`, "error");
      return;
    }

    if (typeof DuplicateDetector !== "undefined") {
      const dupGate = DuplicateDetector.detectDuplicateClaims(c, { context: "Pre-Submission Gate", recordAudit: true });
      if (dupGate.blockingCount > 0) {
        Utils.showToast("This claim has already been submitted or matches an existing active claim.", "error");
        return;
      }
    }

    if (typeof InsurerAdapterService !== "undefined") {
      const adpRes = InsurerAdapterService.executeInsurerOperation(c.insuranceProvider, "Claim Submission", {
        claimId: c.claimId,
        patientId: c.patientId,
        policyNumber: c.policyId,
        claimAmount: c.proposedClaimAmount,
        serviceDate: c.createdAt
      });
      if (!adpRes.ok && adpRes.errorCode !== "ADAPTER_NOT_CONFIGURED") {
        Utils.showToast("Insurance connection is unavailable. Contact your administrator.", "error");
        return;
      }
    }

    this.isProcessing = true;
    const btn = document.getElementById("submitInsurerBtn");
    if (btn) { btn.disabled = true; btn.innerHTML = `<span>Submitting...</span>`; }

    setTimeout(() => {
      this.isProcessing = false;
      const allClaims = ClaimCreationData.getCreatedClaims();
      const target = allClaims.find(cl => cl.claimId === c.claimId);
      if (!target) return;

      const s = AppLayout.session;
      const nowStr = Utils.formatDateTime(new Date());
      const subId = `SUB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const insRef = `INS-CLM-${Math.floor(100000 + Math.random() * 900000)}`;
      const ackRef = `ACK-${Math.floor(10000 + Math.random() * 90000)}`;

      target.submissionId = subId;
      target.submissionIdempotencyKey = target.submissionIdempotencyKey || `IDEM-${target.claimId}-V${target.claimVersion}`;
      target.submissionStatus = "Submitted";
      target.submissionReference = subId;
      target.submittedClaimVersion = target.claimVersion;
      target.submittedClaimSnapshot = this.buildElectronicPayload(target);
      target.submittedAt = Utils.getRelativeDateISO(0);
      target.submittedDateTime = nowStr;
      target.submittedBy = `${s.name} (${s.employeeId})`;
      target.insurerClaimReference = insRef;
      target.acknowledgementReference = ackRef;
      target.acknowledgedAt = nowStr;
      target.insurerProcessingStatus = "Submitted";
      target.updatedAt = Utils.getRelativeDateISO(0);

      target.submissionAttempts = target.submissionAttempts || [];
      target.submissionAttempts.unshift({ attemptRef: subId, claimVersion: target.claimVersion, dateTime: nowStr, by: target.submittedBy, result: "Submitted", insurerReference: insRef, failureReason: "" });

      target.claimHistory = target.claimHistory || [];
      target.claimHistory.push({
        event: "Claim Submitted",
        previousStatus: "Not Submitted",
        status: "Submitted",
        dateTime: nowStr,
        source: "Simulated Insurer",
        updatedBy: target.submittedBy,
        responseReference: ackRef,
        remarks: `Submitted electronically (Ref: ${insRef}).`
      });

      ClaimCreationData.saveCreatedClaims(allClaims);
      if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Claim Submission", category: "Claim Submission", action: "Claim Submitted", entityType: "Claim", entityId: target.claimId, claimId: target.claimId, previousState: "Not Submitted", newState: "Submitted", outcome: "Success", source: "Simulated Insurer", transactionReference: insRef, remarks: `Submission ${subId} acknowledged (${ackRef}).` });
      Utils.showToast("Claim successfully submitted to the simulated insurer.", "success");
      this.openReceipt(target.claimId);
    }, 400);
  },

  renderReceipt(container) {
    const c = this.activeClaim;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Submission Acknowledgement Receipt</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimSubmissionModule.backToList()">&larr; Back to Claims</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">Print Acknowledgement</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimTrackingModule.openTrack('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'tracking');">Track Claim</button>
        </div>
      </div>

      <div class="ins-card" style="max-width:760px; margin:0 auto;">
        <div style="border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between;">
          <div>
            <h2 style="font-size:18px; font-weight:800;">MEDORA HOSPITAL</h2>
            <p style="font-size:12px; color:#1D4ED8; font-weight:700;">Simulated Insurer Claim Submission Acknowledgement</p>
          </div>
          <span class="cl-badge cl-submitted">Submitted</span>
        </div>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
          <div><div class="detail-kv-label">Submission ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.submissionId)}</div></div>
          <div><div class="detail-kv-label">Insurer Claim Reference</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.insurerClaimReference)}</div></div>
          <div><div class="detail-kv-label">Acknowledgement Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.acknowledgementReference)}</div></div>
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Claim Amount</div><div class="detail-kv-val">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          <div><div class="detail-kv-label">Submission Date &amp; Time</div><div class="detail-kv-val">${Utils.escapeHtml(c.submittedDateTime)}</div></div>
          <div><div class="detail-kv-label">Submitted By</div><div class="detail-kv-val">${Utils.escapeHtml(c.submittedBy)}</div></div>
        </div>
        <p style="font-size:11.5px; color:#6B7280; margin-top:16px; border-top:1px solid #E5E7EB; padding-top:10px;">
          This is a simulated insurer submission acknowledgement for frontend prototype demonstration. It is not an insurer approval or payment receipt.
        </p>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }
};
