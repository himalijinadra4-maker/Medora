/**
 * AUDIT-TRAIL.JS — INS-P1-016 Audit Trail Screen
 * Append-only compliance view with search, filters, before/after comparison & export.
 */
const AuditTrailModule = {
  events: [],
  activeCard: "All",
  searchText: "",
  filterModule: "All",
  filterOutcome: "All",
  filterSource: "All",
  currentPage: 1,
  rowsPerPage: 12,

  loadData() {
    this.events = AuditService.getEvents();
  },

  render(container) {
    this.loadData();
    const todayISO = Utils.getRelativeDateISO(0);
    const total = this.events.length;
    const todayCount = this.events.filter(e => e.dateISO === todayISO).length;
    const successCount = this.events.filter(e => e.outcome === "Success").length;
    const failedCount = this.events.filter(e => e.outcome === "Failed" || e.outcome === "Denied").length;
    const secCount = this.events.filter(e => ["Authentication", "Security and Permission Events"].includes(e.category)).length;

    const modules = Array.from(new Set(this.events.map(e => e.module))).sort();

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Audit Trail</h1>
          <p>Monitor insurance activities and maintain compliance traceability (append-only prototype log).</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AuditTrailModule.exportExcel()">
            <i data-lucide="file-spreadsheet"></i>
            <span>Export Excel</span>
          </button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AuditTrailModule.exportPdf()">
            <i data-lucide="file-down"></i>
            <span>Download PDF</span>
          </button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">
            <i data-lucide="printer"></i>
            <span>Print</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="AuditTrailModule.render(AppLayout.getModuleContainer())">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="cv-kpi-grid" style="margin-bottom:14px;">
        <button type="button" class="cv-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="AuditTrailModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Audit Events</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-ready ${this.activeCard === "Today" ? "active" : ""}" onclick="AuditTrailModule.onCardClick('Today')">
          <div class="kpi-top"><span class="kpi-label">Today's Activities</span></div>
          <div class="kpi-value">${todayCount}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-passed ${this.activeCard === "Success" ? "active" : ""}" onclick="AuditTrailModule.onCardClick('Success')">
          <div class="kpi-top"><span class="kpi-label">Successful Operations</span></div>
          <div class="kpi-value">${successCount}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-failed ${this.activeCard === "Failed" ? "active" : ""}" onclick="AuditTrailModule.onCardClick('Failed')">
          <div class="kpi-top"><span class="kpi-label">Failed / Denied</span></div>
          <div class="kpi-value">${failedCount}</div>
        </button>
        <button type="button" class="cv-kpi-card kpi-review ${this.activeCard === "Security" ? "active" : ""}" onclick="AuditTrailModule.onCardClick('Security')">
          <div class="kpi-top"><span class="kpi-label">Security &amp; Access</span></div>
          <div class="kpi-value">${secCount}</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar elig-no-print">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 0.9fr 0.9fr auto;">
            <input type="text" id="audSearchInp" class="ins-input" placeholder="Search Audit ID, Employee, Claim ID, Ref, Action..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="audModFilter" class="ins-select">
              <option value="All">All Modules</option>
              ${modules.map(m => `<option value="${Utils.escapeHtml(m)}" ${this.filterModule === m ? "selected" : ""}>${Utils.escapeHtml(m)}</option>`).join("")}
            </select>
            <select id="audOutFilter" class="ins-select">
              <option value="All">All Outcomes</option>
              ${["Success", "Failed", "Denied", "Pending", "Information"].map(o => `<option value="${o}" ${this.filterOutcome === o ? "selected" : ""}>${o}</option>`).join("")}
            </select>
            <select id="audSrcFilter" class="ins-select">
              <option value="All">All Sources</option>
              ${["User", "System", "Simulated Insurer", "Simulated Integration"].map(s => `<option value="${s}" ${this.filterSource === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AuditTrailModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Audit Event ID</th><th>Date &amp; Time</th><th>User</th><th>Role</th><th>Module</th>
                <th>Action</th><th>Record Ref</th><th>Outcome</th><th>Source</th><th class="elig-no-print">Action</th>
              </tr>
            </thead>
            <tbody id="audTableBody"></tbody>
          </table>
        </div>
        <div class="table-pagination elig-no-print" id="audPagination"></div>
      </div>
    `;

    this.bindEvents();
    this.renderTable();
  },

  bindEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("audSearchInp")?.value || "").trim();
      this.filterModule = document.getElementById("audModFilter")?.value || "All";
      this.filterOutcome = document.getElementById("audOutFilter")?.value || "All";
      this.filterSource = document.getElementById("audSrcFilter")?.value || "All";
      this.currentPage = 1;
      this.renderTable();
    };
    document.getElementById("audSearchInp")?.addEventListener("input", sync);
    ["audModFilter", "audOutFilter", "audSrcFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
  },

  onCardClick(key) {
    this.activeCard = key;
    this.currentPage = 1;
    this.render(AppLayout.getModuleContainer());
  },

  clearFilters() {
    this.activeCard = "All";
    this.searchText = "";
    this.filterModule = "All";
    this.filterOutcome = "All";
    this.filterSource = "All";
    this.currentPage = 1;
    this.render(AppLayout.getModuleContainer());
  },

  getFilteredEvents() {
    const todayISO = Utils.getRelativeDateISO(0);
    const q = this.searchText.toLowerCase();
    return this.events.filter(e => {
      if (this.activeCard === "Today" && e.dateISO !== todayISO) return false;
      if (this.activeCard === "Success" && e.outcome !== "Success") return false;
      if (this.activeCard === "Failed" && !(e.outcome === "Failed" || e.outcome === "Denied")) return false;
      if (this.activeCard === "Security" && !["Authentication", "Security and Permission Events"].includes(e.category)) return false;

      if (this.filterModule !== "All" && e.module !== this.filterModule) return false;
      if (this.filterOutcome !== "All" && e.outcome !== this.filterOutcome) return false;
      if (this.filterSource !== "All" && e.source !== this.filterSource) return false;

      if (q) {
        const hay = `${e.auditId} ${e.employeeName} ${e.userId} ${e.claimId || ""} ${e.entityId || ""} ${e.transactionReference || ""} ${e.action} ${e.remarks || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  },

  getOutcomeBadge(outcome) {
    if (outcome === "Success") return "cl-approved";
    if (outcome === "Failed" || outcome === "Denied") return "cl-rejected";
    if (outcome === "Pending") return "cl-processing";
    return "cl-not-submitted";
  },

  renderTable() {
    const filtered = this.getFilteredEvents();
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const rows = filtered.slice((this.currentPage - 1) * this.rowsPerPage, this.currentPage * this.rowsPerPage);

    const tbody = document.getElementById("audTableBody");
    tbody.innerHTML = rows.map(e => `
      <tr>
        <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(e.auditId)}</td>
        <td>${Utils.escapeHtml(e.dateTime)}</td>
        <td>${Utils.escapeHtml(e.employeeName)} (${Utils.escapeHtml(e.userId)})</td>
        <td>${Utils.escapeHtml(e.role)}</td>
        <td>${Utils.escapeHtml(e.module)}</td>
        <td style="font-weight:600;">${Utils.escapeHtml(e.action)}</td>
        <td class="font-mono">${Utils.escapeHtml(e.claimId || e.entityId || "—")}</td>
        <td><span class="cl-badge ${this.getOutcomeBadge(e.outcome)}">${Utils.escapeHtml(e.outcome)}</span></td>
        <td>${Utils.escapeHtml(e.source)}</td>
        <td class="elig-no-print"><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AuditTrailModule.viewDetails('${Utils.escapeHtml(e.auditId)}')">View Details</button></td>
      </tr>
    `).join("") || `<tr><td colspan="10" style="text-align:center; padding:24px; color:#6B7280;">No matching audit events found.</td></tr>`;

    document.getElementById("audPagination").innerHTML = `
      <span>Showing ${rows.length} of ${total} audit events</span>
      <div class="pagination-controls">
        <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="AuditTrailModule.currentPage--; AuditTrailModule.renderTable()">Prev</button>
        <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="AuditTrailModule.currentPage++; AuditTrailModule.renderTable()">Next</button>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  viewDetails(auditId) {
    const e = this.events.find(x => x.auditId === auditId);
    if (!e) return;
    AppLayout.openModal(
      `Audit Event Details — ${e.auditId}`,
      `
        <div class="elig-grid-2" style="margin-bottom:12px;">
          <div><div class="detail-kv-label">Date &amp; Time</div><div class="detail-kv-val">${Utils.escapeHtml(e.dateTime)}</div></div>
          <div><div class="detail-kv-label">Outcome / Source</div><div class="detail-kv-val">${Utils.escapeHtml(e.outcome)} / ${Utils.escapeHtml(e.source)}</div></div>
          <div><div class="detail-kv-label">User</div><div class="detail-kv-val">${Utils.escapeHtml(e.employeeName)} (${Utils.escapeHtml(e.userId)})</div></div>
          <div><div class="detail-kv-label">Module / Action</div><div class="detail-kv-val">${Utils.escapeHtml(e.module)} — ${Utils.escapeHtml(e.action)}</div></div>
          <div><div class="detail-kv-label">Entity / Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(e.entityId || "—")} / ${Utils.escapeHtml(e.claimId || "—")}</div></div>
          <div><div class="detail-kv-label">Correlation ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(e.correlationId)}</div></div>
        </div>
        ${(e.previousState || e.newState) ? `
          <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px 10px; margin-bottom:10px;">
            <div style="font-size:11px; font-weight:700; margin-bottom:4px;">State Change</div>
            <div style="font-size:12px;"><strong>Previous:</strong> ${Utils.escapeHtml(e.previousState || "—")} &rarr; <strong>New:</strong> ${Utils.escapeHtml(e.newState || "—")}</div>
          </div>
        ` : ""}
        <div style="font-size:12px; color:#374151;"><strong>Remarks:</strong> ${Utils.escapeHtml(e.remarks || "—")}</div>
      `,
      `<button type="button" class="ins-btn ins-btn-primary" onclick="AppLayout.closeModal()">Close</button>`
    );
  },

  exportExcel() {
    const filtered = this.getFilteredEvents();
    const headers = ["Audit Event ID", "Date & Time", "User", "Role", "Module", "Action", "Record Ref", "Outcome", "Source", "Remarks"];
    const rows = filtered.map(e => [e.auditId, e.dateTime, `${e.employeeName} (${e.userId})`, e.role, e.module, e.action, e.claimId || e.entityId || "—", e.outcome, e.source, e.remarks]);
    const ok = ReportExport.exportXlsx({ fileName: "medora-audit-trail", reportName: "Insurance Portal Audit Trail", appliedFilters: `Module=${this.filterModule}, Outcome=${this.filterOutcome}`, headers, rows });
    if (ok) Utils.showToast("Audit Trail exported to Excel (.xlsx).", "success");
  },

  exportPdf() {
    const filtered = this.getFilteredEvents();
    const headers = ["Audit ID", "Date & Time", "User", "Module", "Action", "Ref", "Outcome", "Source"];
    const rows = filtered.map(e => [e.auditId, e.dateTime, e.employeeName, e.module, e.action, e.claimId || e.entityId || "—", e.outcome, e.source]);
    const ok = ReportExport.exportPdf({ fileName: "medora-audit-trail", reportName: "Insurance Portal Audit Trail", period: "Filtered View", appliedFilters: `Module=${this.filterModule}, Outcome=${this.filterOutcome}`, generatedBy: AppLayout.session.name, headers, rows });
    if (ok) Utils.showToast("Audit Trail PDF downloaded.", "success");
  }
};
