/**
 * REPORTS.JS — INS-P1-015 Claims Reports Module
 * 6 Report Types, Date Range & Filters, Drill-down, Real Excel (.xlsx), PDF (.pdf) & Print.
 */
const ReportsModule = {
  reportType: "insurer",
  dateRange: "all",
  dateField: "submittedAt",
  customStart: "",
  customEnd: "",
  provider: "All",
  claimType: "All",
  department: "All",
  status: "All",
  generatedReport: null,

  render(container) {
    const allClaims = ClaimCreationData.getCreatedClaims();
    const providers = Array.from(new Set(allClaims.map(c => c.insuranceProvider))).sort();
    const depts = Array.from(new Set(allClaims.map(c => c.department).filter(Boolean))).sort();

    if (!this.generatedReport) {
      this.generatedReport = ReportCalculations.generate(this.reportType, this.getFilters());
    }
    const rep = this.generatedReport;

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Claims Reports</h1>
          <p>Generate insurance, financial and operational performance reports.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ReportsModule.exportExcel()">
            <i data-lucide="file-spreadsheet"></i>
            <span>Export Excel</span>
          </button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ReportsModule.exportPdf()">
            <i data-lucide="file-down"></i>
            <span>Download PDF</span>
          </button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="ReportsModule.printReport()">
            <i data-lucide="printer"></i>
            <span>Print Report</span>
          </button>
        </div>
      </div>

      <div class="ins-card elig-no-print" style="margin-bottom:14px;">
        <div class="elig-grid-3" style="margin-bottom:10px;">
          <div>
            <label class="ins-label" for="repTypeSel">Report Type</label>
            <select id="repTypeSel" class="ins-select">
              <option value="insurer" ${this.reportType === "insurer" ? "selected" : ""}>1. Insurer-wise Claims Report</option>
              <option value="status" ${this.reportType === "status" ? "selected" : ""}>2. Claim Status Report</option>
              <option value="reconciliation" ${this.reportType === "reconciliation" ? "selected" : ""}>3. Financial Reconciliation Report</option>
              <option value="rejection" ${this.reportType === "rejection" ? "selected" : ""}>4. Rejection Report</option>
              <option value="approval" ${this.reportType === "approval" ? "selected" : ""}>5. Approval Report</option>
              <option value="performance" ${this.reportType === "performance" ? "selected" : ""}>6. Operational Performance Report</option>
            </select>
          </div>
          <div>
            <label class="ins-label" for="repDateRange">Date Range (${this.dateField === "createdAt" ? "Creation Date" : "Submission Date"})</label>
            <select id="repDateRange" class="ins-select">
              <option value="all" ${this.dateRange === "all" ? "selected" : ""}>All Time</option>
              <option value="today" ${this.dateRange === "today" ? "selected" : ""}>Today</option>
              <option value="yesterday" ${this.dateRange === "yesterday" ? "selected" : ""}>Yesterday</option>
              <option value="last7" ${this.dateRange === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.dateRange === "last30" ? "selected" : ""}>Last 30 Days</option>
              <option value="thisMonth" ${this.dateRange === "thisMonth" ? "selected" : ""}>This Month</option>
              <option value="lastMonth" ${this.dateRange === "lastMonth" ? "selected" : ""}>Last Month</option>
              <option value="thisQuarter" ${this.dateRange === "thisQuarter" ? "selected" : ""}>This Quarter</option>
              <option value="thisYear" ${this.dateRange === "thisYear" ? "selected" : ""}>This Year</option>
              <option value="custom" ${this.dateRange === "custom" ? "selected" : ""}>Custom Date Range</option>
            </select>
          </div>
          <div>
            <label class="ins-label" for="repDateField">Date Field</label>
            <select id="repDateField" class="ins-select">
              <option value="submittedAt" ${this.dateField === "submittedAt" ? "selected" : ""}>Submission Date</option>
              <option value="createdAt" ${this.dateField === "createdAt" ? "selected" : ""}>Claim Creation Date</option>
            </select>
          </div>
        </div>

        <div id="repCustomDates" class="dash-custom-dates ${this.dateRange === "custom" ? "" : "hidden"}" style="margin-bottom:10px;">
          <input type="date" id="repStart" class="ins-input" value="${this.customStart}">
          <input type="date" id="repEnd" class="ins-input" value="${this.customEnd}">
        </div>

        <div class="elig-grid-4" style="align-items:end;">
          <div>
            <label class="ins-label" for="repProvider">Insurance Provider</label>
            <select id="repProvider" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.provider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="ins-label" for="repType">Claim Type</label>
            <select id="repType" class="ins-select">
              <option value="All">All Types</option>
              <option value="Cashless" ${this.claimType === "Cashless" ? "selected" : ""}>Cashless</option>
              <option value="Reimbursement" ${this.claimType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
            </select>
          </div>
          <div>
            <label class="ins-label" for="repDept">Department</label>
            <select id="repDept" class="ins-select">
              <option value="All">All Departments</option>
              ${depts.map(d => `<option value="${Utils.escapeHtml(d)}" ${this.department === d ? "selected" : ""}>${Utils.escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="ins-btn ins-btn-primary" style="flex:1;" onclick="ReportsModule.generateReport()">Generate Report</button>
            <button type="button" class="ins-btn ins-btn-secondary" onclick="ReportsModule.resetFilters()">Reset</button>
          </div>
        </div>
      </div>

      <div class="ins-card" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div>
            <h2 style="font-size:15px; font-weight:700;">${Utils.escapeHtml(rep.title)}</h2>
            <p style="font-size:11.5px; color:#6B7280;">Filters: ${Utils.escapeHtml(this.getFilterSummary())} &bull; Generated: ${Utils.formatDateTime(new Date())} by ${Utils.escapeHtml(AppLayout.session.name)}</p>
          </div>
          <span class="type-badge">${rep.rows.length} row(s)</span>
        </div>

        <div class="elig-grid-4" style="margin-bottom:14px;">
          ${rep.summary.map(s => `<div class="fin-box"><div class="fin-label">${Utils.escapeHtml(s.label)}</div><div class="fin-amount" style="font-size:15px;">${Utils.escapeHtml(s.value)}</div></div>`).join("")}
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr>${rep.headers.map(h => `<th>${Utils.escapeHtml(h)}</th>`).join("")}</tr></thead>
            <tbody>
              ${rep.rows.map(r => `<tr>${r.map(cell => `<td>${Utils.escapeHtml(cell)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${rep.headers.length}" style="text-align:center; padding:24px; color:#6B7280;">No matching records for the selected filters.</td></tr>`}
              ${rep.totalsRow && rep.totalsRow.length ? `<tr style="background:#F3F4F6; font-weight:700;">${rep.totalsRow.map(c => `<td>${Utils.escapeHtml(c)}</td>`).join("")}</tr>` : ""}
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.bindEvents();
    if (window.lucide) lucide.createIcons();
  },

  bindEvents() {
    document.getElementById("repDateRange")?.addEventListener("change", (e) => {
      document.getElementById("repCustomDates")?.classList.toggle("hidden", e.target.value !== "custom");
    });
  },

  getFilters() {
    return {
      dateRange: this.dateRange,
      dateField: this.dateField,
      customStart: this.customStart,
      customEnd: this.customEnd,
      provider: this.provider,
      claimType: this.claimType,
      department: this.department,
      status: this.status
    };
  },

  getFilterSummary() {
    return `Range=${this.dateRange}, Provider=${this.provider}, Type=${this.claimType}, Dept=${this.department}`;
  },

  generateReport() {
    this.reportType = document.getElementById("repTypeSel")?.value || "insurer";
    this.dateRange = document.getElementById("repDateRange")?.value || "all";
    this.dateField = document.getElementById("repDateField")?.value || "submittedAt";
    this.customStart = document.getElementById("repStart")?.value || "";
    this.customEnd = document.getElementById("repEnd")?.value || "";
    this.provider = document.getElementById("repProvider")?.value || "All";
    this.claimType = document.getElementById("repType")?.value || "All";
    this.department = document.getElementById("repDept")?.value || "All";

    this.generatedReport = ReportCalculations.generate(this.reportType, this.getFilters());
    AuditService.logAuditEvent({
      module: "Reports", category: "Reports", action: "Report Generated",
      entityType: "Report", entityId: this.reportType,
      remarks: `${this.generatedReport.title} (${this.generatedReport.rows.length} rows) | ${this.getFilterSummary()}`
    });
    this.render(AppLayout.getModuleContainer());
  },

  resetFilters() {
    this.dateRange = "all";
    this.provider = "All";
    this.claimType = "All";
    this.department = "All";
    this.customStart = "";
    this.customEnd = "";
    this.generatedReport = ReportCalculations.generate(this.reportType, this.getFilters());
    this.render(AppLayout.getModuleContainer());
  },

  exportExcel() {
    const rep = this.generatedReport;
    const ok = ReportExport.exportXlsx({
      fileName: `medora-${this.reportType}-report`,
      reportName: rep.title,
      appliedFilters: this.getFilterSummary(),
      headers: rep.headers,
      rows: rep.rows,
      totalsRow: rep.totalsRow
    });
    if (ok) {
      AuditService.logAuditEvent({ module: "Reports", category: "Reports", action: "Report Exported to Excel", entityType: "Report", entityId: this.reportType, remarks: `${rep.title} (.xlsx)` });
      Utils.showToast("Excel report (.xlsx) downloaded.", "success");
    }
  },

  exportPdf() {
    const rep = this.generatedReport;
    const ok = ReportExport.exportPdf({
      fileName: `medora-${this.reportType}-report`,
      reportName: rep.title,
      period: this.dateRange,
      appliedFilters: this.getFilterSummary(),
      generatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      summaryItems: rep.summary,
      headers: rep.headers,
      rows: rep.rows,
      totalsRow: rep.totalsRow
    });
    if (ok) {
      AuditService.logAuditEvent({ module: "Reports", category: "Reports", action: "Report Downloaded as PDF", entityType: "Report", entityId: this.reportType, remarks: `${rep.title} (.pdf)` });
      Utils.showToast("PDF report downloaded.", "success");
    }
  },

  printReport() {
    AuditService.logAuditEvent({ module: "Reports", category: "Reports", action: "Report Printed", entityType: "Report", entityId: this.reportType, remarks: this.generatedReport.title });
    window.print();
  }
};
