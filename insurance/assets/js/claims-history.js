/**
 * CLAIMS-HISTORY.JS — INS-P1-014 Claims History Module
 * Centralized read-only historical claims view with search, filters,
 * logical claim deduplication, complete timeline & print summary.
 */
const ClaimsHistoryModule = {
  claims: [],
  mode: "list", // list | details | print
  searchText: "",
  filterStatus: "All",
  filterProvider: "All",
  filterType: "All",
  includeUnsubmitted: false,
  currentPage: 1,
  rowsPerPage: 10,
  activeClaim: null,
  detailTab: "overview",

  loadData() {
    const all = ClaimCreationData.getCreatedClaims().filter(c => c.creationStatus !== "Superseded");
    const reconHist = ReconciliationData.getReconHistory();
    const refunds = RefundData.getRefunds();

    this.claims = all.map(c => {
      const recon = reconHist.find(h => h.claimId === c.claimId);
      const claimRefunds = refunds.filter(r => r.claimId === c.claimId);
      return {
        claim: c,
        reconStatus: recon ? recon.status : (c.submissionStatus === "Submitted" ? "Pending Reconciliation" : "N/A"),
        refunds: claimRefunds
      };
    });
  },

  render(container) {
    this.loadData();
    if (this.mode === "details" && this.activeClaim) { this.renderDetails(container); return; }
    if (this.mode === "print" && this.activeClaim) { this.renderPrintView(container); return; }
    this.mode = "list";
    this.renderMainPage(container);
  },

  renderMainPage(container) {
    const submitted = this.claims.filter(x => x.claim.submissionStatus === "Submitted");
    const approved = submitted.filter(x => ["Approved", "Partially Approved"].includes(x.claim.insurerProcessingStatus)).length;
    const rejected = submitted.filter(x => x.claim.insurerProcessingStatus === "Rejected").length;
    const paid = submitted.filter(x => x.claim.insurerProcessingStatus === "Paid").length;
    const resubmitted = submitted.filter(x => x.claim.correctionStatus === "Resubmitted").length;
    const providers = Array.from(new Set(this.claims.map(x => x.claim.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claims History</h1>
          <p>Search and review historical insurance claims and their complete processing records.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimsHistoryModule.render(AppLayout.getModuleContainer())">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="cv-kpi-grid" style="margin-bottom:14px;">
        <div class="cv-kpi-card"><div class="kpi-top"><span class="kpi-label">Total Historical Claims</span></div><div class="kpi-value">${submitted.length}</div></div>
        <div class="cv-kpi-card kpi-passed"><div class="kpi-top"><span class="kpi-label">Approved Claims</span></div><div class="kpi-value">${approved}</div></div>
        <div class="cv-kpi-card kpi-failed"><div class="kpi-top"><span class="kpi-label">Rejected Claims</span></div><div class="kpi-value">${rejected}</div></div>
        <div class="cv-kpi-card kpi-ready"><div class="kpi-top"><span class="kpi-label">Paid Claims</span></div><div class="kpi-value">${paid}</div></div>
        <div class="cv-kpi-card kpi-review"><div class="kpi-top"><span class="kpi-label">Resubmitted Claims</span></div><div class="kpi-value">${resubmitted}</div></div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr 0.9fr auto;">
            <input type="text" id="chSearchInp" class="ins-input" placeholder="Search Claim ID, Patient, MRN, Policy, Insurer Ref, Payment/Refund Ref..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="chStatusFilter" class="ins-select">
              <option value="All">All Statuses</option>
              ${["Submitted", "Processing", "Pending Information", "Partially Approved", "Approved", "Rejected", "Paid"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="chProvFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="chTypeFilter" class="ins-select">
              <option value="All">All Types</option>
              <option value="Cashless" ${this.filterType === "Cashless" ? "selected" : ""}>Cashless</option>
              <option value="Reimbursement" ${this.filterType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimsHistoryModule.clearFilters()">Clear Filters</button>
          </div>
          <div class="table-meta-row">
            <span id="chMatchLbl">Showing 0 historical claims</span>
            <label class="ins-checkbox-label" style="font-size:12px;"><input type="checkbox" id="chIncUnsub" ${this.includeUnsubmitted ? "checked" : ""}><span>Include unsubmitted / draft claims</span></label>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th><th>Patient Name</th><th>Patient ID</th><th>Provider</th><th>Type</th>
                <th class="num">Orig. Claim</th><th class="num">Approved</th><th class="num">Paid</th>
                <th>Submitted</th><th>Latest Status</th><th>Reconciliation</th><th>Action</th>
              </tr>
            </thead>
            <tbody id="chTableBody"></tbody>
          </table>
        </div>
        <div class="table-pagination" id="chPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("chSearchInp")?.value || "").trim();
      this.filterStatus = document.getElementById("chStatusFilter")?.value || "All";
      this.filterProvider = document.getElementById("chProvFilter")?.value || "All";
      this.filterType = document.getElementById("chTypeFilter")?.value || "All";
      this.includeUnsubmitted = document.getElementById("chIncUnsub")?.checked || false;
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("chSearchInp")?.addEventListener("input", sync);
    ["chStatusFilter", "chProvFilter", "chTypeFilter", "chIncUnsub"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
  },

  clearFilters() {
    this.searchText = "";
    this.filterStatus = "All";
    this.filterProvider = "All";
    this.filterType = "All";
    this.includeUnsubmitted = false;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.claims.filter(item => {
      const c = item.claim;
      if (!this.includeUnsubmitted && c.submissionStatus !== "Submitted") return false;
      const st = c.insurerProcessingStatus || c.creationStatus;
      if (this.filterStatus !== "All" && st !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (this.filterType !== "All" && c.claimType !== this.filterType) return false;
      if (q) {
        const refList = item.refunds.map(r => `${r.refundRequestId} ${r.refundReference}`).join(" ");
        const hay = `${c.claimId} ${c.patientName} ${c.patientId} ${c.visitId} ${c.policyId} ${c.insuranceProvider} ${c.insurerClaimReference || ""} ${c.submissionId || ""} ${refList}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    document.getElementById("chMatchLbl").textContent = `Showing ${total} matching historical claim${total === 1 ? "" : "s"}`;
    const tbody = document.getElementById("chTableBody");
    tbody.innerHTML = rows.map(item => {
      const c = item.claim;
      const st = c.insurerProcessingStatus || c.creationStatus;
      return `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)}</td>
          <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
          <td class="font-mono">${Utils.escapeHtml(c.patientId)}</td>
          <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
          <td><span class="type-badge">${Utils.escapeHtml(c.claimType)}</span></td>
          <td class="num">${Utils.formatINR(c.proposedClaimAmount)}</td>
          <td class="num">${c.approvedAmount ? Utils.formatINR(c.approvedAmount) : "—"}</td>
          <td class="num">${c.reportedPaidAmount ? Utils.formatINR(c.reportedPaidAmount) : "—"}</td>
          <td>${c.submittedAt ? Utils.formatDate(c.submittedAt) : "Not Submitted"}</td>
          <td><span class="cl-badge ${ClaimSubmissionModule.getBadgeClass(st)}">${Utils.escapeHtml(st)}</span></td>
          <td><span class="type-badge">${Utils.escapeHtml(item.reconStatus)}</span></td>
          <td>
            <div style="display:flex; gap:5px;">
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimsHistoryModule.openDetails('${Utils.escapeHtml(c.claimId)}')">View History</button>
              <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="ClaimsHistoryModule.openPrint('${Utils.escapeHtml(c.claimId)}')">Print</button>
            </div>
          </td>
        </tr>
      `;
    }).join("") || `<tr><td colspan="12" style="text-align:center; padding:24px; color:#6B7280;">No matching historical claims found.</td></tr>`;

    document.getElementById("chPagination").innerHTML = `
      <span>Page ${this.currentPage} of ${totalPages}</span>
      <div class="pagination-controls">
        <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="ClaimsHistoryModule.currentPage--; ClaimsHistoryModule.renderTable()">Prev</button>
        <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="ClaimsHistoryModule.currentPage++; ClaimsHistoryModule.renderTable()">Next</button>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openDetails(claimId) {
    this.loadData();
    this.activeClaim = this.claims.find(x => x.claim.claimId === claimId);
    this.detailTab = "overview";
    this.mode = "details";
    this.renderDetails(AppLayout.getModuleContainer());
  },

  renderDetails(container) {
    const item = this.activeClaim;
    const c = item.claim;
    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "versions", label: "Claim Versions" },
      { id: "lines", label: "Claim Lines & Partial" },
      { id: "payments", label: "Payments & Reconciliation" },
      { id: "refunds", label: `Refunds & Adjustments (${item.refunds.length})` },
      { id: "audit", label: "Audit Activity" },
      { id: "timeline", label: "Activity Timeline" }
    ];

    let body = "";
    if (this.detailTab === "overview") {
      body = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Provider / Policy</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)} / ${Utils.escapeHtml(c.policyId)}</div></div>
          <div><div class="detail-kv-label">Original Amount</div><div class="detail-kv-val">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${c.approvedAmount ? Utils.formatINR(c.approvedAmount) : "—"}</div></div>
          <div><div class="detail-kv-label">Reconciliation Status</div><div class="detail-kv-val">${Utils.escapeHtml(item.reconStatus)}</div></div>
        </div>
      `;
    } else if (this.detailTab === "versions") {
      if (typeof VersionManager !== "undefined") {
        body = VersionManager.renderVersionSection(c, { readOnly: true });
      } else {
        const vers = c.claimVersions || [{ version: c.claimVersion, label: "Current Version", date: c.generatedDateTime, amount: c.proposedClaimAmount, status: c.creationStatus }];
        body = vers.map(v => `<div class="elig-checklist-row"><span><strong>v${v.version}</strong> — ${Utils.escapeHtml(v.label)} (${Utils.escapeHtml(v.date)})</span><span class="type-badge">${Utils.escapeHtml(v.status)}</span></div>`).join("");
      }
    } else if (this.detailTab === "lines") {
      body = typeof ClaimLinesView !== "undefined" ? ClaimLinesView.renderSection(c) : `<p style="font-size:12.5px; color:#6B7280;">No line-level details available.</p>`;
    } else if (this.detailTab === "payments") {
      body = `
        <p style="font-size:12.5px; margin-bottom:10px;">Reconciliation Status: <strong>${Utils.escapeHtml(item.reconStatus)}</strong></p>
        <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('reconciliation', true, 'reconcile');">View Reconciliation</button>
      `;
    } else if (this.detailTab === "refunds") {
      body = item.refunds.length === 0
        ? `<p style="font-size:12.5px; color:#6B7280;">No refund or correction requests recorded for this claim.</p>`
        : item.refunds.map(r => `<div class="elig-checklist-row"><span><strong>${Utils.escapeHtml(r.refundRequestId)}</strong> — ${Utils.escapeHtml(r.transactionType)} (${ReconciliationEngine.formatINR2(r.requestedAmount)})</span><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RefundModule.openDetails('${Utils.escapeHtml(r.refundRequestId)}'); AppLayout.navigate('reconciliation', true, 'refunds');">View Refund Details</button></div>`).join("");
    } else if (this.detailTab === "audit") {
      const auds = typeof AuditService !== "undefined" ? AuditService.getEvents({ claimId: c.claimId }) : [];
      body = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <span style="font-size:12.5px; color:#6B7280;">Showing ${auds.length} centralized audit event(s) for ${Utils.escapeHtml(c.claimId)}</span>
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AuditTrailModule.searchText='${Utils.escapeHtml(c.claimId)}'; AppLayout.navigate('reports-audit', true, 'audit');">View Complete Audit Trail</button>
        </div>
        ${auds.map(a => `<div class="elig-checklist-row"><span><strong>${Utils.escapeHtml(a.action)}</strong> (${Utils.escapeHtml(a.module)}) &bull; ${Utils.escapeHtml(a.dateTime)} by ${Utils.escapeHtml(a.employeeName)}</span><span class="cl-badge ${AuditTrailModule.getOutcomeBadge(a.outcome)}">${Utils.escapeHtml(a.outcome)}</span></div>`).join("") || `<p style="font-size:12.5px;color:#6B7280;">No audit events recorded for this claim yet.</p>`}
      `;
    } else if (this.detailTab === "timeline") {
      body = `<div class="pre-timeline">${(c.claimHistory || []).map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.event || h.action)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.updatedBy || h.by)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}</div>`;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Claim History — ${Utils.escapeHtml(c.claimId)}</h1><p>${Utils.escapeHtml(c.patientName)} &bull; Read-Only Historical Record</p></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimsHistoryModule.mode='list'; ClaimsHistoryModule.renderMainPage(AppLayout.getModuleContainer());">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimsHistoryModule.openPrint('${Utils.escapeHtml(c.claimId)}')">Print Claim History</button>
        </div>
      </div>
      <div class="ins-card">
        <div class="settings-tabs elig-no-print">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.detailTab === t.id ? "active" : ""}" onclick="ClaimsHistoryModule.detailTab='${t.id}'; ClaimsHistoryModule.renderDetails(AppLayout.getModuleContainer());">${t.label}</button>`).join("")}
        </div>
        ${body}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openPrint(claimId) {
    this.loadData();
    this.activeClaim = this.claims.find(x => x.claim.claimId === claimId);
    this.mode = "print";
    this.renderPrintView(AppLayout.getModuleContainer());
  },

  renderPrintView(container) {
    const item = this.activeClaim;
    const c = item.claim;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Claim History</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ClaimsHistoryModule.openDetails('${Utils.escapeHtml(c.claimId)}')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:800px; margin:0 auto;">
        <h2 style="font-size:18px; font-weight:800; border-bottom:2px solid #111827; padding-bottom:10px; margin-bottom:14px;">MEDORA HOSPITAL — HISTORICAL CLAIM RECORD</h2>
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div></div>
          <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Original Claim</div><div class="detail-kv-val">${Utils.formatINR(c.proposedClaimAmount)}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${c.approvedAmount ? Utils.formatINR(c.approvedAmount) : "—"}</div></div>
          <div><div class="detail-kv-label">Reconciliation Status</div><div class="detail-kv-val">${Utils.escapeHtml(item.reconStatus)}</div></div>
        </div>
      </div>
    `;
  }
};
