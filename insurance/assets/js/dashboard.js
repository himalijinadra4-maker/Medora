/**
 * DASHBOARD.JS — INS-P1-001 Claims Dashboard
 * Dynamic KPI cards, Financial Summary, Donut Chart, Date Range Filtering,
 * Enterprise Claims Table (Search, Filters, Sort, Pagination), and Read-Only Drawer.
 */
const ClaimsDashboard = {
  allClaims: [],
  globalDateRange: "all",
  customStart: "",
  customEnd: "",
  lastUpdated: new Date(),

  // Table-specific filters
  activeStatusCard: "All", // All | Pending | Approved | Rejected | Completed
  searchText: "",
  filterProvider: "All",
  filterType: "All",
  filterStatus: "All",

  sortField: "submittedDate",
  sortDir: "desc",
  currentPage: 1,
  rowsPerPage: 10,

  render(container) {
    if (!this.allClaims.length) {
      this.allClaims = InsuranceData.getClaims();
    }

    const providers = Array.from(new Set(this.allClaims.map(c => c.insuranceProvider))).sort();
    const todayStr = Utils.formatDate(Utils.getRelativeDateISO(0));

    container.innerHTML = `
      <!-- 8.1 Dashboard Header -->
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Claims Dashboard</h1>
          <p>Monitor and track insurance claims across the hospital.</p>
        </div>
        <div class="dash-controls">
          <div class="dash-meta-pill" title="Current Date">
            <i data-lucide="calendar"></i>
            <span>${todayStr}</span>
          </div>
          <div class="dash-global-date-wrap">
            <select id="globalDateSelect" class="ins-select" aria-label="Global Date Range Filter">
              <option value="today" ${this.globalDateRange === "today" ? "selected" : ""}>Today</option>
              <option value="last7" ${this.globalDateRange === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.globalDateRange === "last30" ? "selected" : ""}>Last 30 Days</option>
              <option value="thisMonth" ${this.globalDateRange === "thisMonth" ? "selected" : ""}>This Month</option>
              <option value="lastMonth" ${this.globalDateRange === "lastMonth" ? "selected" : ""}>Last Month</option>
              <option value="all" ${this.globalDateRange === "all" ? "selected" : ""}>All Time</option>
              <option value="custom" ${this.globalDateRange === "custom" ? "selected" : ""}>Custom Date Range</option>
            </select>
            <div id="globalCustomDates" class="dash-custom-dates ${this.globalDateRange === "custom" ? "" : "hidden"}">
              <input type="date" id="globalStartDate" class="ins-input" value="${this.customStart}">
              <input type="date" id="globalEndDate" class="ins-input" value="${this.customEnd}">
            </div>
          </div>
          <button type="button" id="dashRefreshBtn" class="ins-btn ins-btn-secondary">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <div class="dash-meta-pill" title="Last Updated Timestamp">
            <i data-lucide="clock"></i>
            <span id="dashLastUpdated">Updated: ${Utils.formatDateTime(this.lastUpdated)}</span>
          </div>
        </div>
      </div>

      <!-- 8.2 Five Clickable KPI Cards -->
      <div class="kpi-grid-5" id="kpiGrid"></div>

      <!-- 8.3 Financial Summary & 8.4 Claim Status Overview -->
      <div class="dash-mid-grid">
        <div class="dash-v2-card" style="padding:16px;">
          <div class="dash-v2-card-head" style="padding:0 0 12px 0;margin-bottom:12px;border-bottom:1px solid #F3F4F6;">
            <div class="dash-v2-card-title">
              <i data-lucide="wallet"></i>
              <span>Financial Summary</span>
            </div>
            <span style="font-size:11.5px;color:#6B7280;">Selected date range</span>
          </div>
          <div class="fin-grid" id="financialSummaryGrid"></div>
        </div>

        <div class="dash-v2-card" style="padding:16px;">
          <div class="dash-v2-card-head" style="padding:0 0 12px 0;margin-bottom:12px;border-bottom:1px solid #F3F4F6;">
            <div class="dash-v2-card-title">
              <i data-lucide="pie-chart"></i>
              <span>Claim Status Overview</span>
            </div>
            <span style="font-size:11.5px;color:#6B7280;">Distribution</span>
          </div>
          <div class="donut-wrap" id="donutChartContainer"></div>
        </div>
      </div>

      <!-- 8.5 & 8.6 Insurance Claims Table + Search & Filters -->
      <div class="table-card">
        <div class="table-toolbar">
          <div class="filter-grid">
            <input type="text" id="tblSearchInput" class="ins-input" placeholder="Search Claim ID, Patient Name, Patient ID, Policy Number..." value="${Utils.escapeHtml(this.searchText)}">

            <select id="tblProviderFilter" class="ins-select" aria-label="Filter by Insurance Provider">
              <option value="All">All Insurance Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>

            <select id="tblTypeFilter" class="ins-select" aria-label="Filter by Claim Type">
              <option value="All">All Claim Types</option>
              <option value="Cashless" ${this.filterType === "Cashless" ? "selected" : ""}>Cashless</option>
              <option value="Reimbursement" ${this.filterType === "Reimbursement" ? "selected" : ""}>Reimbursement</option>
            </select>

            <select id="tblStatusFilter" class="ins-select" aria-label="Filter by Claim Status">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Pending" ${this.filterStatus === "Pending" ? "selected" : ""}>Pending</option>
              <option value="Approved" ${this.filterStatus === "Approved" ? "selected" : ""}>Approved</option>
              <option value="Rejected" ${this.filterStatus === "Rejected" ? "selected" : ""}>Rejected</option>
              <option value="Completed" ${this.filterStatus === "Completed" ? "selected" : ""}>Completed</option>
            </select>

            <button type="button" id="applyFiltersBtn" class="ins-btn ins-btn-primary ins-btn-sm">
              <i data-lucide="filter"></i>
              <span>Apply Filters</span>
            </button>

            <button type="button" id="clearFiltersBtn" class="ins-btn ins-btn-secondary ins-btn-sm">
              <span>Clear Filters</span>
            </button>
          </div>

          <div class="table-meta-row">
            <span id="matchingRecordsLabel">Showing 0 matching records</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Rows per page:</span>
              <select id="rowsPerPageSelect" class="ins-select" style="width:72px; height:29px;">
                <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5</option>
                <option value="10" ${this.rowsPerPage === 10 ? "selected" : ""}>10</option>
                <option value="20" ${this.rowsPerPage === 20 ? "selected" : ""}>20</option>
              </select>
            </div>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th class="sortable" data-sort="claimId">Claim ID</th>
                <th class="sortable" data-sort="patientName">Patient Name</th>
                <th class="sortable" data-sort="patientId">Patient ID</th>
                <th class="sortable" data-sort="insuranceProvider">Insurance Provider</th>
                <th>Policy Number</th>
                <th class="sortable" data-sort="claimType">Claim Type</th>
                <th class="sortable" data-sort="submittedDate">Submitted Date</th>
                <th class="sortable num" data-sort="claimAmount">Claim Amount</th>
                <th class="sortable" data-sort="status">Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="claimsTableBody"></tbody>
          </table>
        </div>

        <div id="tableEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="tablePagination"></div>
      </div>
    `;

    this.bindEvents();
    this.updateDashboard();
  },

  bindEvents() {
    document.getElementById("globalDateSelect")?.addEventListener("change", (e) => {
      this.globalDateRange = e.target.value;
      const customWrap = document.getElementById("globalCustomDates");
      if (this.globalDateRange === "custom") {
        customWrap?.classList.remove("hidden");
      } else {
        customWrap?.classList.add("hidden");
        this.currentPage = 1;
        this.updateDashboard();
      }
    });

    const onCustomDateChange = () => {
      this.customStart = document.getElementById("globalStartDate")?.value || "";
      this.customEnd = document.getElementById("globalEndDate")?.value || "";
      this.currentPage = 1;
      this.updateDashboard();
    };
    document.getElementById("globalStartDate")?.addEventListener("change", onCustomDateChange);
    document.getElementById("globalEndDate")?.addEventListener("change", onCustomDateChange);

    document.getElementById("dashRefreshBtn")?.addEventListener("click", () => {
      this.allClaims = InsuranceData.getClaims();
      this.lastUpdated = new Date();
      const lbl = document.getElementById("dashLastUpdated");
      if (lbl) lbl.textContent = `Updated: ${Utils.formatDateTime(this.lastUpdated)}`;
      this.updateDashboard();
      Utils.showToast("Claims dashboard refreshed.", "info");
    });

    document.getElementById("applyFiltersBtn")?.addEventListener("click", () => {
      this.applyTableFiltersFromInputs();
    });

    document.getElementById("tblSearchInput")?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.applyTableFiltersFromInputs();
    });

    document.getElementById("clearFiltersBtn")?.addEventListener("click", () => {
      this.searchText = "";
      this.filterProvider = "All";
      this.filterType = "All";
      this.filterStatus = "All";
      this.activeStatusCard = "All";
      document.getElementById("tblSearchInput").value = "";
      document.getElementById("tblProviderFilter").value = "All";
      document.getElementById("tblTypeFilter").value = "All";
      document.getElementById("tblStatusFilter").value = "All";
      this.currentPage = 1;
      this.updateDashboard();
    });

    document.getElementById("rowsPerPageSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 10;
      this.currentPage = 1;
      this.renderTableOnly();
    });

    document.querySelectorAll(".ins-table th.sortable").forEach(th => {
      th.addEventListener("click", () => {
        const field = th.getAttribute("data-sort");
        if (this.sortField === field) {
          this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
        } else {
          this.sortField = field;
          this.sortDir = "asc";
        }
        this.renderTableOnly();
      });
    });
  },

  applyTableFiltersFromInputs() {
    this.searchText = (document.getElementById("tblSearchInput")?.value || "").trim();
    this.filterProvider = document.getElementById("tblProviderFilter")?.value || "All";
    this.filterType = document.getElementById("tblTypeFilter")?.value || "All";
    this.filterStatus = document.getElementById("tblStatusFilter")?.value || "All";
    this.activeStatusCard = this.filterStatus;
    this.currentPage = 1;
    this.renderKpiSelection();
    this.renderTableOnly();
  },

  getDateFilteredClaims() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.allClaims.filter(c => {
      if (this.globalDateRange === "all") return true;
      const sub = new Date(c.submittedDate + "T00:00:00");
      if (Number.isNaN(sub.getTime())) return true;

      if (this.globalDateRange === "today") {
        return c.submittedDate === Utils.getRelativeDateISO(0);
      }
      if (this.globalDateRange === "last7") {
        const cutoff = new Date(today);
        cutoff.setDate(cutoff.getDate() - 6);
        return sub >= cutoff && sub <= today;
      }
      if (this.globalDateRange === "last30") {
        const cutoff = new Date(today);
        cutoff.setDate(cutoff.getDate() - 29);
        return sub >= cutoff && sub <= today;
      }
      if (this.globalDateRange === "thisMonth") {
        return sub.getMonth() === today.getMonth() && sub.getFullYear() === today.getFullYear();
      }
      if (this.globalDateRange === "lastMonth") {
        const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        return sub.getMonth() === prev.getMonth() && sub.getFullYear() === prev.getFullYear();
      }
      if (this.globalDateRange === "custom") {
        if (this.customStart && c.submittedDate < this.customStart) return false;
        if (this.customEnd && c.submittedDate > this.customEnd) return false;
        return true;
      }
      return true;
    });
  },

  computeMetrics(claims) {
    const stats = {
      totalCount: claims.length,
      pendingCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      completedCount: 0,
      totalClaimAmount: 0,
      pendingAmount: 0,
      approvedAmountOnly: 0,
      rejectedAmount: 0,
      settledAmount: 0,
      totalApprovedAmount: 0
    };

    claims.forEach(c => {
      stats.totalClaimAmount += c.claimAmount;
      stats.totalApprovedAmount += c.approvedAmount;

      if (c.status === "Pending") {
        stats.pendingCount++;
        stats.pendingAmount += c.claimAmount;
      } else if (c.status === "Approved") {
        stats.approvedCount++;
        stats.approvedAmountOnly += c.approvedAmount;
      } else if (c.status === "Rejected") {
        stats.rejectedCount++;
        stats.rejectedAmount += c.claimAmount;
      } else if (c.status === "Completed") {
        stats.completedCount++;
        stats.settledAmount += c.settledAmount;
      }
    });

    return stats;
  },

  updateDashboard() {
    const dateClaims = this.getDateFilteredClaims();
    const m = this.computeMetrics(dateClaims);
    this.renderKpis(m);
    this.renderFinancialSummary(m);
    this.renderDonutChart(m);
    this.renderTableOnly();
    if (window.lucide) lucide.createIcons();
  },

  renderKpis(m) {
    const grid = document.getElementById("kpiGrid");
    if (!grid) return;

    const cards = [
      { key: "All", label: "Total Claims", count: m.totalCount, sub: `${Utils.formatINR(m.totalClaimAmount)} claimed`, cls: "", icon: "layers" },
      { key: "Pending", label: "Pending Claims", count: m.pendingCount, sub: Utils.formatINR(m.pendingAmount), cls: "kpi-pending", icon: "clock" },
      { key: "Approved", label: "Approved Claims", count: m.approvedCount, sub: Utils.formatINR(m.approvedAmountOnly), cls: "kpi-approved", icon: "check-circle-2" },
      { key: "Rejected", label: "Rejected Claims", count: m.rejectedCount, sub: Utils.formatINR(m.rejectedAmount), cls: "kpi-rejected", icon: "x-circle" },
      { key: "Completed", label: "Completed Claims", count: m.completedCount, sub: `${Utils.formatINR(m.settledAmount)} settled`, cls: "kpi-completed", icon: "badge-check" }
    ];

    grid.innerHTML = cards.map(c => `
      <button type="button" class="kpi-card ${c.cls} ${this.activeStatusCard === c.key ? "active" : ""}" onclick="ClaimsDashboard.onKpiClick('${c.key}')">
        <div class="kpi-top">
          <span class="kpi-label">${c.label}</span>
          <span class="kpi-icon"><i data-lucide="${c.icon}"></i></span>
        </div>
        <div class="kpi-value">${c.count}</div>
        <div class="kpi-sub">${c.sub}</div>
      </button>
    `).join("");
  },

  renderKpiSelection() {
    document.querySelectorAll(".kpi-card").forEach((el, idx) => {
      const keys = ["All", "Pending", "Approved", "Rejected", "Completed"];
      el.classList.toggle("active", keys[idx] === this.activeStatusCard);
    });
  },

  onKpiClick(statusKey) {
    this.activeStatusCard = statusKey;
    this.filterStatus = statusKey;
    const statusSel = document.getElementById("tblStatusFilter");
    if (statusSel) statusSel.value = statusKey;
    this.currentPage = 1;
    this.renderKpiSelection();
    this.renderTableOnly();
  },

  renderFinancialSummary(m) {
    const grid = document.getElementById("financialSummaryGrid");
    if (!grid) return;
    grid.innerHTML = `
      <div class="fin-box">
        <div class="fin-label">Total Claim Amount</div>
        <div class="fin-amount">${Utils.formatINR(m.totalClaimAmount)}</div>
      </div>
      <div class="fin-box">
        <div class="fin-label">Pending Claim Amount</div>
        <div class="fin-amount">${Utils.formatINR(m.pendingAmount)}</div>
      </div>
      <div class="fin-box">
        <div class="fin-label">Total Approved Amount</div>
        <div class="fin-amount">${Utils.formatINR(m.totalApprovedAmount)}</div>
      </div>
      <div class="fin-box">
        <div class="fin-label">Total Settled Amount</div>
        <div class="fin-amount">${Utils.formatINR(m.settledAmount)}</div>
      </div>
    `;
  },

  renderDonutChart(m) {
    const box = document.getElementById("donutChartContainer");
    if (!box) return;

    const total = m.totalCount;
    const segments = [
      { label: "Pending Claims", count: m.pendingCount, color: "#D1D5DB" },
      { label: "Approved Claims", count: m.approvedCount, color: "#6B7280" },
      { label: "Rejected Claims", count: m.rejectedCount, color: "#374151" },
      { label: "Completed Claims", count: m.completedCount, color: "#111827" }
    ];

    const r = 52;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const circles = total === 0
      ? `<circle cx="68" cy="68" r="${r}" fill="none" stroke="#E5E7EB" stroke-width="18"></circle>`
      : segments.map(seg => {
          const dash = (seg.count / total) * circ;
          const svg = `<circle cx="68" cy="68" r="${r}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}"></circle>`;
          offset += dash;
          return svg;
        }).join("");

    box.innerHTML = `
      <div class="donut-svg-box">
        <svg width="136" height="136" viewBox="0 0 136 136" style="transform:rotate(-90deg);">
          ${circles}
        </svg>
        <div class="donut-center">
          <span class="donut-center-val">${total}</span>
          <span class="donut-center-lbl">Total Claims</span>
        </div>
      </div>
      <div class="donut-legend">
        ${segments.map(seg => {
          const pct = total > 0 ? ((seg.count / total) * 100).toFixed(1) : "0.0";
          return `
            <div class="donut-legend-row">
              <span class="donut-legend-left">
                <span class="donut-dot" style="background:${seg.color};"></span>
                <span>${seg.label}</span>
              </span>
              <span class="donut-legend-right">${seg.count} (${pct}%)</span>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  renderTableOnly() {
    const dateClaims = this.getDateFilteredClaims();
    const q = this.searchText.toLowerCase();

    const filtered = dateClaims.filter(c => {
      if (this.filterStatus !== "All" && c.status !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && c.insuranceProvider !== this.filterProvider) return false;
      if (this.filterType !== "All" && c.claimType !== this.filterType) return false;
      if (q) {
        const hay = `${c.claimId} ${c.patientName} ${c.patientId} ${c.policyNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let va = a[this.sortField];
      let vb = b[this.sortField];
      if (this.sortField === "claimAmount") {
        return this.sortDir === "asc" ? va - vb : vb - va;
      }
      va = String(va || "").toLowerCase();
      vb = String(vb || "").toLowerCase();
      if (va < vb) return this.sortDir === "asc" ? -1 : 1;
      if (va > vb) return this.sortDir === "asc" ? 1 : -1;
      return 0;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;

    const startIdx = (this.currentPage - 1) * this.rowsPerPage;
    const pageRows = filtered.slice(startIdx, startIdx + this.rowsPerPage);

    const matchLbl = document.getElementById("matchingRecordsLabel");
    if (matchLbl) matchLbl.textContent = `Showing ${total} matching record${total === 1 ? "" : "s"}`;

    const tbody = document.getElementById("claimsTableBody");
    const emptyEl = document.getElementById("tableEmptyState");
    const pagEl = document.getElementById("tablePagination");

    if (!pageRows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `
        <i data-lucide="file-search"></i>
        <h4>No matching insurance claims found</h4>
        <p style="font-size:12px;">Try adjusting your search keywords, status selection, or date range filters.</p>
      `;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = pageRows.map(c => `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)}</td>
          <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
          <td class="font-mono">${Utils.escapeHtml(c.patientId)}</td>
          <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
          <td class="font-mono">${Utils.escapeHtml(c.policyNumber)}</td>
          <td><span class="type-badge">${Utils.escapeHtml(c.claimType)}</span></td>
          <td>${Utils.formatDate(c.submittedDate)}</td>
          <td class="num" style="font-weight:600;">${Utils.formatINR(c.claimAmount)}</td>
          <td><span class="status-badge status-${c.status.toLowerCase()}">${Utils.escapeHtml(c.status)}</span></td>
          <td>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimsDashboard.openClaimDetails('${Utils.escapeHtml(c.claimId)}')">
              <i data-lucide="eye"></i>
              <span>View Details</span>
            </button>
          </td>
        </tr>
      `).join("");

      const fromRow = startIdx + 1;
      const toRow = Math.min(startIdx + pageRows.length, total);
      pagEl.innerHTML = `
        <span>Showing ${fromRow}–${toRow} of ${total} claims</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="ClaimsDashboard.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
            <button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="ClaimsDashboard.goToPage(${p})">${p}</button>
          `).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="ClaimsDashboard.goToPage(${this.currentPage + 1})">Next</button>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  },

  goToPage(p) {
    this.currentPage = p;
    this.renderTableOnly();
  },

  openClaimDetails(claimId) {
    const c = this.allClaims.find(item => item.claimId === claimId);
    if (!c) return;

    const overlay = document.getElementById("claimDrawerOverlay");
    const title = document.getElementById("claimDrawerTitle");
    const body = document.getElementById("claimDrawerBody");
    if (!overlay || !body) return;

    title.textContent = `${c.claimId} — ${c.patientName}`;
    body.innerHTML = `
      <div class="drawer-section">
        <div class="drawer-section-title">Patient Information</div>
        <div class="detail-kv-grid">
          <div><div class="detail-kv-label">Patient Name</div><div class="detail-kv-val">${Utils.escapeHtml(c.patientName)}</div></div>
          <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.patientId)}</div></div>
          <div><div class="detail-kv-label">Admission Date</div><div class="detail-kv-val">${Utils.formatDate(c.admissionDate)}</div></div>
          <div><div class="detail-kv-label">Discharge Date</div><div class="detail-kv-val">${Utils.formatDate(c.dischargeDate)}</div></div>
        </div>
      </div>

      <div class="drawer-section">
        <div class="drawer-section-title">Insurance Information</div>
        <div class="detail-kv-grid">
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(c.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.policyNumber)}</div></div>
          <div><div class="detail-kv-label">Claim Type</div><div class="detail-kv-val">${Utils.escapeHtml(c.claimType)}</div></div>
          <div><div class="detail-kv-label">Claim Reference Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimReferenceNumber)}</div></div>
        </div>
      </div>

      <div class="drawer-section">
        <div class="drawer-section-title">Claim Information</div>
        <div class="detail-kv-grid">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.claimId)}</div></div>
          <div><div class="detail-kv-label">Submitted Date</div><div class="detail-kv-val">${Utils.formatDate(c.submittedDate)}</div></div>
          <div><div class="detail-kv-label">Claim Amount</div><div class="detail-kv-val">${Utils.formatINR(c.claimAmount)}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${Utils.formatINR(c.approvedAmount)}</div></div>
          <div><div class="detail-kv-label">Settled Amount</div><div class="detail-kv-val">${Utils.formatINR(c.settledAmount)}</div></div>
          <div><div class="detail-kv-label">Current Status</div><div class="detail-kv-val"><span class="status-badge status-${c.status.toLowerCase()}">${Utils.escapeHtml(c.status)}</span></div></div>
          <div><div class="detail-kv-label">Last Updated Date</div><div class="detail-kv-val">${Utils.formatDate(c.updatedAt)}</div></div>
          ${c.rejectionReason ? `<div style="grid-column:1 / -1;"><div class="detail-kv-label">Rejection Reason</div><div class="detail-kv-val" style="color:#991B1B;">${Utils.escapeHtml(c.rejectionReason)}</div></div>` : ""}
        </div>
      </div>

      <div class="drawer-section">
        <div class="drawer-section-title">Claim Status History</div>
        <div class="history-list">
          ${c.statusHistory.map(h => `
            <div class="history-item">
              <div class="history-top">
                <span class="status-badge status-${h.status.toLowerCase()}">${Utils.escapeHtml(h.status)}</span>
                <span style="font-size:11px; color:#6B7280;">${Utils.formatDate(h.updatedDate)}</span>
              </div>
              <div class="history-meta">Updated by: ${Utils.escapeHtml(h.updatedBy)}</div>
              <div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    overlay.classList.remove("hidden");
    if (window.lucide) lucide.createIcons();
  },

  closeClaimDetails() {
    document.getElementById("claimDrawerOverlay")?.classList.add("hidden");
  }
};
