/**
 * CLAIM-TRACKING.JS — INS-P1-010 Claim Tracking Module
 * Tracks Submitted, Processing, Pending Information, Partially Approved,
 * Approved, Rejected, and Paid claims with simulated sync & response recording.
 */
const ClaimTrackingModule = {
  claims: [],
  mode: "list", // list | track
  activeTab: "All",
  searchText: "",
  filterProvider: "All",
  filterStatus: "All",
  currentPage: 1,
  rowsPerPage: 8,
  activeClaim: null,
  detailTab: "overview",
  lastSync: "Not synced yet",

  loadData() {
    this.claims = ClaimCreationData.getCreatedClaims().filter(c => c.submissionStatus === "Submitted");
  },

  render(container) {
    this.loadData();
    if (this.mode === "partial" && typeof PartialApprovalModule !== "undefined" && PartialApprovalModule.activeClaimId) {
      PartialApprovalModule.renderWorkspace(container);
      return;
    }
    if (this.mode === "track" && this.activeClaim) {
      const updated = this.claims.find(c => c.claimId === this.activeClaim.claimId);
      if (updated) this.activeClaim = updated;
      this.renderTrackDetails(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.claims.length;
    const awaiting = this.claims.filter(c => ["Submitted", "Processing"].includes(c.insurerProcessingStatus)).length;
    const pendingInfo = this.claims.filter(c => c.insurerProcessingStatus === "Pending Information").length;
    const approvedGrp = this.claims.filter(c => ["Approved", "Partially Approved"].includes(c.insurerProcessingStatus)).length;
    const rejected = this.claims.filter(c => c.insurerProcessingStatus === "Rejected").length;
    const paid = this.claims.filter(c => c.insurerProcessingStatus === "Paid").length;

    const providers = Array.from(new Set(this.claims.map(c => c.insuranceProvider))).sort();

    const tabs = [
      { id: "All", label: "All Claims", count: total },
      { id: "Submitted", label: "Submitted", count: this.claims.filter(c => c.insurerProcessingStatus === "Submitted").length },
      { id: "Processing", label: "Processing", count: this.claims.filter(c => c.insurerProcessingStatus === "Processing").length },
      { id: "Pending Information", label: "Pending Information", count: pendingInfo },
      { id: "Partially Approved", label: "Partially Approved", count: this.claims.filter(c => c.insurerProcessingStatus === "Partially Approved").length },
      { id: "Approved", label: "Approved", count: this.claims.filter(c => c.insurerProcessingStatus === "Approved").length },
      { id: "Rejected", label: "Rejected", count: rejected },
      { id: "Paid", label: "Paid", count: paid }
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claim Tracking</h1>
          <p>Monitor submitted claims and insurer adjudication updates.</p>
        </div>
        <div class="dash-controls">
          <div class="dash-meta-pill"><i data-lucide="clock"></i><span>Last Synced: ${Utils.escapeHtml(this.lastSync)}</span></div>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimTrackingModule.refreshAllStatuses()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh Status</span>
          </button>
        </div>
      </div>

      <div class="elig-banner elig-banner-info" style="margin-bottom:14px;">
        <i data-lucide="info"></i>
        <span>Insurer adjudication synchronization is <strong>simulated</strong> in this frontend prototype.</span>
      </div>

      <div class="cl-kpi-grid-6">
        <button type="button" class="pre-kpi-card ${this.activeTab === "All" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('All')">
          <div class="kpi-top"><span class="kpi-label">Total Submitted</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-pending ${this.activeTab === "Submitted" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('Submitted')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Decision</span></div>
          <div class="kpi-value">${awaiting}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${this.activeTab === "Pending Information" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('Pending Information')">
          <div class="kpi-top"><span class="kpi-label">Pending Info</span></div>
          <div class="kpi-value">${pendingInfo}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeTab === "Approved" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('Approved')">
          <div class="kpi-top"><span class="kpi-label">Approved / Partial</span></div>
          <div class="kpi-value">${approvedGrp}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${this.activeTab === "Rejected" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('Rejected')">
          <div class="kpi-top"><span class="kpi-label">Rejected</span></div>
          <div class="kpi-value">${rejected}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeTab === "Paid" ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('Paid')">
          <div class="kpi-top"><span class="kpi-label">Paid</span></div>
          <div class="kpi-value">${paid}</div>
        </button>
      </div>

      <div class="settings-tabs" style="margin-bottom:12px;">
        ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="ClaimTrackingModule.switchTab('${t.id}')">${t.label} (${t.count})</button>`).join("")}
      </div>

      ${this.activeTab === "Partially Approved" && typeof PartialApprovalModule !== "undefined" ? PartialApprovalModule.renderSummaryStrip(this.claims) : ""}

      ${this.activeTab === "Pending Information" && typeof InfoRequestsModule !== "undefined" ? InfoRequestsModule.renderPendingInfoView() : `
      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 0.9fr 0.8fr auto;">
            <input type="text" id="trkSearchInput" class="ins-input" placeholder="Search Claim ID, Insurer Ref, Patient, Policy..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="trkProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="trkStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              ${["Submitted", "Processing", "Pending Information", "Partially Approved", "Approved", "Rejected", "Paid"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="trkRowsSelect" class="ins-select">
              <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5 rows</option>
              <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8 rows</option>
              <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15 rows</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimTrackingModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Insurer Claim Ref</th>
                <th>Patient Name</th>
                <th>Insurance Provider</th>
                <th class="num">Claim Amount</th>
                <th class="num">Approved Amt</th>
                <th class="num">Paid Amt</th>
                <th>Submitted Date</th>
                <th>Last Updated</th>
                <th>Claim Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="trkTableBody"></tbody>
          </table>
        </div>
        <div id="trkEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="trkPagination"></div>
      </div>
      `}
    `;

    if (this.activeTab !== "Pending Information" || typeof InfoRequestsModule === "undefined") {
      this.bindMainEvents();
      this.renderTable();
    }
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("trkSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("trkProviderFilter")?.value || "All";
      this.filterStatus = document.getElementById("trkStatusFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("trkSearchInput")?.addEventListener("input", sync);
    document.getElementById("trkProviderFilter")?.addEventListener("change", sync);
    document.getElementById("trkStatusFilter")?.addEventListener("change", sync);
    document.getElementById("trkRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });
  },

  switchTab(tab) {
    this.activeTab = tab;
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeTab = "All";
    this.searchText = "";
    this.filterProvider = "All";
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refresh() {
    this.loadData();
    if (this.activeClaim) {
      this.renderTrackDetails(AppLayout.getModuleContainer());
    } else {
      this.renderMainPage(AppLayout.getModuleContainer());
    }
    if (window.lucide) lucide.createIcons();
  },

  openTrackDetails(claimId) {
    this.openTrack(claimId, "inforeq");
  },

  refreshAllStatuses() {
    this.lastSync = Utils.formatDateTime(new Date());
    Utils.showToast("Claim status is already up to date.", "info");
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.claims.filter(c => {
      if (this.activeTab !== "All" && c.insurerProcessingStatus !== this.activeTab) return false;
      if (this.filterStatus !== "All" && c.insurerProcessingStatus !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (q && !`${c.claimId} ${c.insurerClaimReference} ${c.patientName} ${c.patientId} ${c.policyId}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    const tbody = document.getElementById("trkTableBody");
    const emptyEl = document.getElementById("trkEmptyState");
    const pagEl = document.getElementById("trkPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="activity"></i><h4>No submitted claims match these filters</h4>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(c => {
        const hasDecision = ["Approved", "Partially Approved", "Rejected", "Paid"].includes(c.insurerProcessingStatus);
        return `
          <tr>
            <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)}</td>
            <td class="font-mono">${Utils.escapeHtml(c.insurerClaimReference || "—")}</td>
            <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
            <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
            <td class="num" style="font-weight:600;">${Utils.formatINR(c.proposedClaimAmount)}</td>
            <td class="num">${hasDecision ? Utils.formatINR(c.approvedAmount || 0) : "Pending"}</td>
            <td class="num">${c.reportedPaidAmount > 0 ? Utils.formatINR(c.reportedPaidAmount) : "—"}</td>
            <td>${Utils.formatDate(c.submittedAt)}</td>
            <td>${Utils.formatDate(c.updatedAt)}</td>
            <td><span class="cl-badge ${ClaimSubmissionModule.getBadgeClass(c.insurerProcessingStatus)}">${Utils.escapeHtml(c.insurerProcessingStatus)}</span></td>
            <td>
              <div style="display:flex; gap:5px;">
                <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="ClaimTrackingModule.openTrack('${Utils.escapeHtml(c.claimId)}')">Track Claim</button>
                <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimTrackingModule.openTrack('${Utils.escapeHtml(c.claimId)}', 'lines')">Claim Lines</button>
                ${c.insurerProcessingStatus === "Partially Approved" && typeof PartialApprovalModule !== "undefined" ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PartialApprovalModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">Manage Partial</button>` : ""}
              </div>
            </td>
          </tr>
        `;
      }).join("");
      pagEl.innerHTML = `<span>Showing ${rows.length} of ${total} submitted claims</span>`;
    }
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // TRACK CLAIM DETAILS
  // =========================================================================
  openTrack(claimId, defaultTab = "overview") {
    this.loadData();
    const rec = this.claims.find(c => c.claimId === claimId);
    if (!rec) return;
    this.activeClaim = rec;
    this.detailTab = defaultTab;
    this.mode = "track";
    this.renderTrackDetails(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.activeClaim = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTrackDetails(container) {
    const c = this.activeClaim;
    const hasDecision = ["Approved", "Partially Approved", "Rejected", "Paid"].includes(c.insurerProcessingStatus);
    const appAmt = c.approvedAmount || 0;
    const paidAmt = c.reportedPaidAmount || 0;
    const disallowed = hasDecision ? Math.max(0, c.proposedClaimAmount - appAmt) : 0;
    const outstanding = hasDecision ? Math.max(0, appAmt - paidAmt) : 0;

    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "lines", label: `Claim Lines (${(c.claimLines || []).length})` },
      { id: "responses", label: "Insurer Responses" },
      { id: "inforeq", label: "Information Requests" },
      { id: "payment", label: "Payment Information" },
      { id: "history", label: "Status History" }
    ];

    let tabBody = "";
    if (this.detailTab === "overview") {
      tabBody = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
          <div><div class="detail-kv-label">Insurer Claim Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.insurerClaimReference || "—")}</div></div>
          <div><div class="detail-kv-label">Status</div><div class="detail-kv-val"><span class="cl-badge ${ClaimSubmissionModule.getBadgeClass(c.insurerProcessingStatus)}">${Utils.escapeHtml(c.insurerProcessingStatus)}</span></div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)} / ${Utils.escapeHtml(c.policyId)}</div></div>
          <div><div class="detail-kv-label">Submitted By / Date</div><div class="detail-kv-val">${Utils.escapeHtml(c.submittedBy)} (${Utils.escapeHtml(c.submittedDateTime)})</div></div>
        </div>
      `;
    } else if (this.detailTab === "lines" && typeof ClaimLinesView !== "undefined") {
      tabBody = ClaimLinesView.renderSection(c);
    } else if (this.detailTab === "responses") {
      const resps = c.insurerResponses || [];
      tabBody = resps.length === 0
        ? `<p style="font-size:12.5px; color:#6B7280;">No insurer adjudication responses recorded yet.</p>`
        : resps.map(r => `
          <div class="elig-checklist-row">
            <div><strong>${Utils.escapeHtml(r.responseReference)}</strong> — ${Utils.escapeHtml(r.status)} (${Utils.escapeHtml(r.date)})<div style="font-size:11.5px;color:#6B7280;">${Utils.escapeHtml(r.remarks)}</div></div>
            <span class="cl-badge ${ClaimSubmissionModule.getBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span>
          </div>
        `).join("");
    } else if (this.detailTab === "inforeq") {
      if (typeof InfoRequestsModule !== "undefined") {
        tabBody = InfoRequestsModule.renderClaimInfoRequests(c);
      } else if (c.insurerProcessingStatus === "Pending Information") {
        const req = (c.informationRequests && c.informationRequests[0]) || { requestId: "INFO-REQ-01", requestedInfo: "Clarification or supporting report requested by insurer.", requestDate: c.updatedAt };
        tabBody = `
          <div class="elig-banner elig-banner-warning"><i data-lucide="file-warning"></i><span><strong>${Utils.escapeHtml(req.requestId)}:</strong> ${Utils.escapeHtml(req.requestedInfo)}</span></div>
          <div class="ins-form-group"><label class="ins-label" for="trkInfoResp">Clarification / Response</label><input type="text" id="trkInfoResp" class="ins-input" placeholder="Enter requested clarification..."></div>
          <div class="ins-form-group"><label class="ins-label" for="trkInfoDoc">Attach Demo Document</label><input type="text" id="trkInfoDoc" class="ins-input" value="Requested-Clarification-Report.pdf"></div>
          <button type="button" class="ins-btn ins-btn-primary" onclick="ClaimTrackingModule.submitInfoResponse('${Utils.escapeHtml(c.claimId)}')">Submit Requested Information</button>
        `;
      } else {
        tabBody = `<p style="font-size:12.5px; color:#6B7280;">No open information requests.</p>`;
      }
    } else if (this.detailTab === "payment") {
      const pays = c.paymentHistory || [];
      tabBody = pays.length === 0
        ? `<p style="font-size:12.5px; color:#6B7280;">No insurer-reported payments recorded yet.</p>`
        : `
          <div class="table-scroll">
            <table class="ins-table" style="min-width:600px;">
              <thead><tr><th>Payment Ref</th><th>Date</th><th>Method</th><th class="num">Reported Paid</th><th>Remarks</th></tr></thead>
              <tbody>
                ${pays.map(p => `<tr><td class="font-mono">${Utils.escapeHtml(p.paymentReference)}</td><td>${Utils.formatDate(p.paymentDate)}</td><td>${Utils.escapeHtml(p.method)}</td><td class="num" style="font-weight:700;">${Utils.formatINR(p.amount)}</td><td>${Utils.escapeHtml(p.remarks)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        `;
    } else if (this.detailTab === "history") {
      tabBody = `<div class="pre-timeline">${(c.claimHistory || []).map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.event || h.action)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.updatedBy || h.by)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}</div>`;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Track Claim — ${Utils.escapeHtml(c.claimId)}</h1>
          <p>Insurer Ref: ${Utils.escapeHtml(c.insurerClaimReference || "—")} &bull; Status: ${Utils.escapeHtml(c.insurerProcessingStatus)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimTrackingModule.backToList()">&larr; Back</button>
          ${c.insurerProcessingStatus === "Rejected" ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RejectionModule.openDetails('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('claims', true, 'rejection');">View Rejection / Correct Claim</button>` : ""}
          ${["Approved", "Partially Approved", "Paid"].includes(c.insurerProcessingStatus) ? `<button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('reconciliation', true, 'reconcile');">Reconcile Payment</button>` : ""}
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimTrackingModule.openRecordResponseModal('${Utils.escapeHtml(c.claimId)}')">Record Simulated Insurer Response</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">Print Status Summary</button>
        </div>
      </div>

      <div class="cv-kpi-grid" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Original Claim Amount</div><div class="fin-amount">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Approved Amount</div><div class="fin-amount">${hasDecision ? Utils.formatINR(appAmt) : "Pending Decision"}</div></div>
        <div class="fin-box"><div class="fin-label">Disallowed Amount</div><div class="fin-amount">${hasDecision ? Utils.formatINR(disallowed) : "—"}</div></div>
        <div class="fin-box"><div class="fin-label">Reported Paid Amount</div><div class="fin-amount">${Utils.formatINR(paidAmt)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Outstanding Approved</div><div class="fin-amount">${hasDecision ? Utils.formatINR(outstanding) : "—"}</div></div>
      </div>

      <div class="ins-card">
        <div class="settings-tabs elig-no-print">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.detailTab === t.id ? "active" : ""}" onclick="ClaimTrackingModule.detailTab='${t.id}'; ClaimTrackingModule.renderTrackDetails(AppLayout.getModuleContainer())">${t.label}</button>`).join("")}
        </div>
        ${tabBody}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  submitInfoResponse(claimId) {
    const resp = (document.getElementById("trkInfoResp")?.value || "").trim();
    const doc = (document.getElementById("trkInfoDoc")?.value || "").trim();
    if (!resp) { Utils.showToast("Clarification response is required.", "error"); return; }

    const all = ClaimCreationData.getCreatedClaims();
    const target = all.find(c => c.claimId === claimId);
    if (!target) return;

    const nowStr = Utils.formatDateTime(new Date());
    target.insurerProcessingStatus = "Processing";
    target.updatedAt = Utils.getRelativeDateISO(0);
    target.informationResponses = target.informationResponses || [];
    target.informationResponses.push({ dateTime: nowStr, response: resp, document: doc, by: `${AppLayout.session.name} (${AppLayout.session.employeeId})` });
    target.claimHistory.push({
      event: "Additional Information Provided",
      previousStatus: "Pending Information",
      status: "Processing",
      dateTime: nowStr,
      source: "Insurance Officer",
      updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      remarks: `${resp} (${doc})`
    });

    ClaimCreationData.saveCreatedClaims(all);
    Utils.showToast("Requested information submitted; claim returned to Processing.", "success");
    this.openTrack(claimId);
  },

  openRecordResponseModal(claimId) {
    const c = this.activeClaim;
    AppLayout.openModal(
      "Record Simulated Insurer Response",
      `
        <div class="ins-form-group">
          <label class="ins-label" for="trkRespStatus">Updated Claim Status</label>
          <select id="trkRespStatus" class="ins-select">
            <option value="Processing">Processing</option>
            <option value="Pending Information">Pending Information</option>
            <option value="Partially Approved">Partially Approved</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Paid">Paid (Insurer-Reported Full Payment)</option>
          </select>
        </div>
        <div class="elig-grid-2">
          <div class="ins-form-group"><label class="ins-label" for="trkRespRef">Response / Payment Ref</label><input type="text" id="trkRespRef" class="ins-input" value="RESP-SIM-${Math.floor(1000 + Math.random() * 9000)}"></div>
          <div class="ins-form-group"><label class="ins-label" for="trkRespAmt">Approved / Paid Amount (₹)</label><input type="number" id="trkRespAmt" class="ins-input" value="${c.approvedAmount || c.proposedClaimAmount}"></div>
        </div>
        <div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="trkRespRemarks">Insurer Remarks / Reason</label><input type="text" id="trkRespRemarks" class="ins-input" placeholder="Enter decision remarks, rejection reason, or info requested..."></div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="ClaimTrackingModule.saveSimulatedResponse('${Utils.escapeHtml(claimId)}')">Save Response</button>`
    );
  },

  saveSimulatedResponse(claimId) {
    const st = document.getElementById("trkRespStatus").value;
    const ref = document.getElementById("trkRespRef").value.trim() || `RESP-${Date.now()}`;
    const amt = Number(document.getElementById("trkRespAmt").value) || 0;
    const remarks = document.getElementById("trkRespRemarks").value.trim() || `Simulated insurer status updated to ${st}.`;

    const all = ClaimCreationData.getCreatedClaims();
    const target = all.find(c => c.claimId === claimId);
    if (!target) return;

    const prev = target.insurerProcessingStatus;
    const nowStr = Utils.formatDateTime(new Date());
    target.insurerProcessingStatus = st;
    target.latestInsurerResponseReference = ref;
    target.latestInsurerResponseAt = nowStr;
    target.updatedAt = Utils.getRelativeDateISO(0);

    if (st === "Approved" || st === "Partially Approved") {
      target.approvedAmount = amt;
      target.disallowedAmount = Math.max(0, target.proposedClaimAmount - amt);
    } else if (st === "Rejected") {
      target.approvedAmount = 0;
      target.rejectionReason = remarks;
    } else if (st === "Pending Information") {
      target.informationRequests = target.informationRequests || [];
      target.informationRequests.unshift({ requestId: `INFO-${Date.now()}`, requestedInfo: remarks, requestDate: Utils.getRelativeDateISO(0) });
    } else if (st === "Paid") {
      if (!target.approvedAmount) target.approvedAmount = amt;
      target.reportedPaidAmount = amt;
      target.paymentHistory = target.paymentHistory || [];
      target.paymentHistory.push({ paymentReference: ref, paymentDate: Utils.getRelativeDateISO(0), method: "NEFT (Insurer Reported)", amount: amt, remarks });
    }

    target.insurerResponses = target.insurerResponses || [];
    target.insurerResponses.unshift({ responseReference: ref, status: st, date: nowStr, remarks });

    target.claimHistory = target.claimHistory || [];
    target.claimHistory.push({
      event: `Insurer Decision Recorded (${prev} → ${st})`,
      previousStatus: prev,
      status: st,
      dateTime: nowStr,
      source: "Simulated Insurer Response",
      updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      responseReference: ref,
      remarks
    });

    ClaimCreationData.saveCreatedClaims(all);
    AppLayout.closeModal();
    Utils.showToast(`Claim ${claimId} updated to ${st}.`, "success");
    this.openTrack(claimId);
  }
};
