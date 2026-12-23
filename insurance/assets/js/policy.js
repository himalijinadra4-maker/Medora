/**
 * POLICY.JS — INS-P1-003 Policy Details Module
 * Read-only viewing of patient insurance policies, coverage, benefits,
 * expiry status, terms & conditions, and verification history.
 */
const PolicyModule = {
  policies: [],
  mode: "list", // list | view
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterType: "All",
  filterStatus: "All",
  filterExpiry: "all",
  customExpStart: "",
  customExpEnd: "",
  sortField: "expiryDate",
  sortDir: "asc",
  currentPage: 1,
  rowsPerPage: 10,

  selectedPolicy: null,
  activeTab: "overview",

  loadPolicies() {
    this.policies = EligibilityData.getAllPolicies();
  },

  render(container) {
    this.loadPolicies();
    if (this.mode === "view" && this.selectedPolicy) {
      const updated = this.policies.find(
        p => p.patientId === this.selectedPolicy.patientId && p.policyNumber === this.selectedPolicy.policyNumber
      );
      if (updated) this.selectedPolicy = updated;
      this.renderViewPolicy(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getStatusBadgeClass(status) {
    const map = {
      "Active": "pol-active",
      "Expiring Soon": "pol-expiring-soon",
      "Expired": "pol-expired",
      "Inactive": "pol-inactive",
      "Suspended": "pol-suspended",
      "Unable to Verify": "pol-unable-to-verify"
    };
    return map[status] || "pol-unable-to-verify";
  },

  getCoverageBadgeClass(status) {
    const map = {
      "Covered": "cov-covered",
      "Partially Covered": "cov-partially-covered",
      "Not Covered": "cov-not-covered",
      "Subject to Conditions": "cov-subject-to-conditions",
      "Unable to Verify": "cov-unable-to-verify"
    };
    return map[status] || "cov-unable-to-verify";
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.policies.length;
    const expiringSoon = this.policies.filter(p => p.policyStatus === "Expiring Soon").length;
    const active = this.policies.filter(p => p.policyStatus === "Active" || p.policyStatus === "Expiring Soon").length;
    const expired = this.policies.filter(p => p.policyStatus === "Expired").length;

    const providers = Array.from(new Set(this.policies.map(p => p.provider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Policy Details</h1>
          <p>View patient insurance policies, coverage and benefits.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PolicyModule.refreshPolicies()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div class="pol-kpi-grid">
        <button type="button" class="pol-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="PolicyModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Policies</span><span class="kpi-icon"><i data-lucide="file-text"></i></span></div>
          <div class="kpi-value">${total}</div>
          <div class="kpi-sub">All patient policies</div>
        </button>
        <button type="button" class="pol-kpi-card kpi-active ${this.activeCard === "ActiveGroup" ? "active" : ""}" onclick="PolicyModule.onCardClick('ActiveGroup')">
          <div class="kpi-top"><span class="kpi-label">Active Policies</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${active}</div>
          <div class="kpi-sub">Includes Expiring Soon</div>
        </button>
        <button type="button" class="pol-kpi-card kpi-expiring ${this.activeCard === "Expiring Soon" ? "active" : ""}" onclick="PolicyModule.onCardClick('Expiring Soon')">
          <div class="kpi-top"><span class="kpi-label">Expiring Soon</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="alert-triangle"></i></span></div>
          <div class="kpi-value">${expiringSoon}</div>
          <div class="kpi-sub">Within next 30 days</div>
        </button>
        <button type="button" class="pol-kpi-card kpi-expired ${this.activeCard === "Expired" ? "active" : ""}" onclick="PolicyModule.onCardClick('Expired')">
          <div class="kpi-top"><span class="kpi-label">Expired Policies</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="x-circle"></i></span></div>
          <div class="kpi-value">${expired}</div>
          <div class="kpi-sub">Validity ended</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="pol-filter-grid">
            <input type="text" id="polSearchInput" class="ins-input" placeholder="Search Patient Name, ID/MRN, Policy No, Membership ID, Provider..." value="${Utils.escapeHtml(this.searchText)}">

            <select id="polProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>

            <select id="polTypeFilter" class="ins-select">
              <option value="All">All Policy Types</option>
              <option value="Individual" ${this.filterType === "Individual" ? "selected" : ""}>Individual</option>
              <option value="Family Floater" ${this.filterType === "Family Floater" ? "selected" : ""}>Family Floater</option>
              <option value="Corporate / Group Insurance" ${this.filterType === "Corporate / Group Insurance" ? "selected" : ""}>Corporate / Group Insurance</option>
            </select>

            <select id="polStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Active" ${this.filterStatus === "Active" ? "selected" : ""}>Active</option>
              <option value="Expiring Soon" ${this.filterStatus === "Expiring Soon" ? "selected" : ""}>Expiring Soon</option>
              <option value="Expired" ${this.filterStatus === "Expired" ? "selected" : ""}>Expired</option>
              <option value="Inactive" ${this.filterStatus === "Inactive" ? "selected" : ""}>Inactive</option>
              <option value="Suspended" ${this.filterStatus === "Suspended" ? "selected" : ""}>Suspended</option>
              <option value="Unable to Verify" ${this.filterStatus === "Unable to Verify" ? "selected" : ""}>Unable to Verify</option>
            </select>

            <select id="polExpiryFilter" class="ins-select">
              <option value="all" ${this.filterExpiry === "all" ? "selected" : ""}>All Policies (Expiry)</option>
              <option value="exp7" ${this.filterExpiry === "exp7" ? "selected" : ""}>Expiring Within 7 Days</option>
              <option value="exp15" ${this.filterExpiry === "exp15" ? "selected" : ""}>Expiring Within 15 Days</option>
              <option value="exp30" ${this.filterExpiry === "exp30" ? "selected" : ""}>Expiring Within 30 Days</option>
              <option value="expired" ${this.filterExpiry === "expired" ? "selected" : ""}>Expired Policies</option>
              <option value="custom" ${this.filterExpiry === "custom" ? "selected" : ""}>Custom Date Range</option>
            </select>

            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.clearFilters()">Clear Filters</button>
          </div>

          <div id="polCustomExpiryWrap" class="dash-custom-dates ${this.filterExpiry === "custom" ? "" : "hidden"}">
            <span style="font-size:12px; color:#6B7280;">Expiry From:</span>
            <input type="date" id="polExpStart" class="ins-input" value="${this.customExpStart}">
            <span style="font-size:12px; color:#6B7280;">To:</span>
            <input type="date" id="polExpEnd" class="ins-input" value="${this.customExpEnd}">
          </div>

          <div class="table-meta-row">
            <span id="polMatchLabel">Showing 0 matching policies</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Rows per page:</span>
              <select id="polRowsSelect" class="ins-select" style="width:72px; height:29px;">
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
                <th class="sortable" data-psort="policyNumber">Policy Number</th>
                <th class="sortable" data-psort="patientName">Patient Name</th>
                <th class="sortable" data-psort="patientId">Patient ID / MRN</th>
                <th class="sortable" data-psort="provider">Insurance Provider</th>
                <th class="sortable" data-psort="policyType">Policy Type</th>
                <th class="sortable num" data-psort="sumInsured">Sum Insured</th>
                <th class="sortable num" data-psort="availableCoverage">Available Coverage</th>
                <th class="sortable" data-psort="expiryDate">Expiry Date</th>
                <th class="sortable" data-psort="policyStatus">Policy Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="polTableBody"></tbody>
          </table>
        </div>

        <div id="polEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="polPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("polSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("polProviderFilter")?.value || "All";
      this.filterType = document.getElementById("polTypeFilter")?.value || "All";
      this.filterStatus = document.getElementById("polStatusFilter")?.value || "All";
      this.filterExpiry = document.getElementById("polExpiryFilter")?.value || "all";
      this.activeCard = this.filterStatus;
      document.getElementById("polCustomExpiryWrap")?.classList.toggle("hidden", this.filterExpiry !== "custom");
      this.currentPage = 1;
      this.renderTable();
    };

    document.getElementById("polSearchInput")?.addEventListener("input", sync);
    ["polProviderFilter", "polTypeFilter", "polStatusFilter", "polExpiryFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });

    ["polExpStart", "polExpEnd"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", () => {
        this.customExpStart = document.getElementById("polExpStart")?.value || "";
        this.customExpEnd = document.getElementById("polExpEnd")?.value || "";
        this.currentPage = 1;
        this.renderTable();
      });
    });

    document.getElementById("polRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 10;
      this.currentPage = 1;
      this.renderTable();
    });

    document.querySelectorAll("th[data-psort]").forEach(th => {
      th.addEventListener("click", () => {
        const field = th.getAttribute("data-psort");
        if (this.sortField === field) this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
        else { this.sortField = field; this.sortDir = "asc"; }
        this.renderTable();
      });
    });
  },

  refreshPolicies() {
    this.loadPolicies();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Policy dataset refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  onCardClick(cardKey) {
    this.activeCard = cardKey;
    if (cardKey === "ActiveGroup") {
      this.filterStatus = "All";
    } else {
      this.filterStatus = cardKey;
    }
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.searchText = "";
    this.filterProvider = "All";
    this.filterType = "All";
    this.filterStatus = "All";
    this.filterExpiry = "all";
    this.customExpStart = "";
    this.customExpEnd = "";
    this.activeCard = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.policies.filter(p => {
      if (this.activeCard === "ActiveGroup" && !(p.policyStatus === "Active" || p.policyStatus === "Expiring Soon")) return false;
      if (this.filterStatus !== "All" && p.policyStatus !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && p.provider !== this.filterProvider) return false;
      if (this.filterType !== "All" && p.policyType !== this.filterType) return false;

      if (this.filterExpiry === "exp7" && !(p.remainingDays >= 0 && p.remainingDays <= 7)) return false;
      if (this.filterExpiry === "exp15" && !(p.remainingDays >= 0 && p.remainingDays <= 15)) return false;
      if (this.filterExpiry === "exp30" && !(p.remainingDays >= 0 && p.remainingDays <= 30)) return false;
      if (this.filterExpiry === "expired" && p.policyStatus !== "Expired") return false;
      if (this.filterExpiry === "custom") {
        if (this.customExpStart && p.expiryDate < this.customExpStart) return false;
        if (this.customExpEnd && p.expiryDate > this.customExpEnd) return false;
      }

      if (q) {
        const hay = `${p.patientName} ${p.patientId} ${p.policyNumber} ${p.membershipId} ${p.provider}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let va = a[this.sortField];
      let vb = b[this.sortField];
      if (this.sortField === "sumInsured" || this.sortField === "availableCoverage") {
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
    const rows = filtered.slice(startIdx, startIdx + this.rowsPerPage);

    document.getElementById("polMatchLabel").textContent = `Showing ${total} matching polic${total === 1 ? "y" : "ies"}`;
    const tbody = document.getElementById("polTableBody");
    const emptyEl = document.getElementById("polEmptyState");
    const pagEl = document.getElementById("polPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="file-x-2"></i><h4>No matching insurance policies found</h4><p style="font-size:12px;">Try clearing or adjusting your search and filter criteria.</p>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(p => `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(p.policyNumber)}</td>
          <td style="font-weight:600;">${Utils.escapeHtml(p.patientName)}</td>
          <td class="font-mono">${Utils.escapeHtml(p.patientId)}</td>
          <td>${Utils.escapeHtml(p.provider)}</td>
          <td>${Utils.escapeHtml(p.policyType)}</td>
          <td class="num">${Utils.formatINR(p.sumInsured)}</td>
          <td class="num" style="font-weight:600;">${Utils.formatINR(p.availableCoverage)}</td>
          <td>${Utils.formatDate(p.expiryDate)}</td>
          <td><span class="pol-badge ${this.getStatusBadgeClass(p.policyStatus)}">${Utils.escapeHtml(p.policyStatus)}</span></td>
          <td>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(p.patientId)}', '${Utils.escapeHtml(p.policyNumber)}')">
              <i data-lucide="eye"></i>
              <span>View Policy</span>
            </button>
          </td>
        </tr>
      `).join("");

      pagEl.innerHTML = `
        <span>Showing ${startIdx + 1}–${startIdx + rows.length} of ${total} policies</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="PolicyModule.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="PolicyModule.goToPage(${p})">${p}</button>`).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="PolicyModule.goToPage(${this.currentPage + 1})">Next</button>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  },

  goToPage(p) {
    this.currentPage = p;
    this.renderTable();
  },

  // =========================================================================
  // VIEW POLICY SCREEN
  // =========================================================================
  openPolicy(patientId, policyNumber) {
    this.loadPolicies();
    const pol = this.policies.find(p => p.patientId === patientId && p.policyNumber === policyNumber);
    if (!pol) return;
    this.selectedPolicy = pol;
    this.activeTab = "overview";
    this.mode = "view";
    this.renderViewPolicy(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.selectedPolicy = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this.activeTab = tab;
    this.renderViewPolicy(AppLayout.getModuleContainer());
  },

  getExpiryWarningBanner(p) {
    if (p.policyStatus === "Active") {
      return { cls: "elig-banner-success", icon: "check-circle-2", msg: `Active Policy: Policy is within its validity period (${p.remainingDays} days remaining), subject to applicable policy conditions.` };
    }
    if (p.policyStatus === "Expiring Soon") {
      return { cls: "elig-banner-warning", icon: "alert-triangle", msg: `Expiring Soon: Policy expires within the next 30 days (${p.remainingDays} day${p.remainingDays === 1 ? "" : "s"} remaining on ${Utils.formatDate(p.expiryDate)}).` };
    }
    if (p.policyStatus === "Expired") {
      return { cls: "elig-banner-danger", icon: "x-circle", msg: `Expired Policy: The policy validity period ended on ${Utils.formatDate(p.expiryDate)}. Eligibility for past services must consider the service date.` };
    }
    if (p.policyStatus === "Inactive" || p.policyStatus === "Suspended") {
      return { cls: "elig-banner-danger", icon: "shield-alert", msg: `${p.policyStatus} Policy: Coverage cannot be confirmed based on the current policy status.` };
    }
    return { cls: "elig-banner-info", icon: "info", msg: "Unable to Verify: Current policy information requires further verification." };
  },

  renderViewPolicy(container) {
    const p = this.selectedPolicy;
    const siblingPolicies = this.policies.filter(item => item.patientId === p.patientId);
    const utilPct = p.sumInsured > 0 ? Math.min(100, Math.round((p.utilizedAmount / p.sumInsured) * 100)) : 0;
    const warn = this.getExpiryWarningBanner(p);
    const verifHistory = EligibilityData.getInitialRecords().filter(
      v => v.patientId === p.patientId && v.policyNumber === p.policyNumber
    );

    const tabs = [
      { id: "overview", label: "Overview" },
      { id: "benefits", label: "Coverage & Benefits" },
      { id: "terms", label: "Terms & Conditions" },
      { id: "history", label: `Verification History (${verifHistory.length})` }
    ];

    let tabHtml = "";
    if (this.activeTab === "overview") {
      tabHtml = `
        <div class="elig-banner ${warn.cls}">
          <i data-lucide="${warn.icon}"></i>
          <span>${Utils.escapeHtml(warn.msg)}</span>
        </div>

        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div class="drawer-section">
            <div class="drawer-section-title">Patient Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Patient Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.patientName)}</div></div>
              <div><div class="detail-kv-label">Patient ID / MRN</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.patientId)}</div></div>
              <div><div class="detail-kv-label">Date of Birth</div><div class="detail-kv-val">${Utils.formatDate(p.dob)}</div></div>
              <div><div class="detail-kv-label">Age / Gender</div><div class="detail-kv-val">${p.age} yrs / ${Utils.escapeHtml(p.gender)}</div></div>
              <div style="grid-column:span 2;"><div class="detail-kv-label">Registered Mobile</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.mobile)}</div></div>
            </div>
          </div>

          <div class="drawer-section">
            <div class="drawer-section-title">Insurance Provider Information</div>
            <div class="elig-grid-2">
              <div style="grid-column:span 2;"><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(p.provider)}</div></div>
              <div><div class="detail-kv-label">TPA</div><div class="detail-kv-val">${Utils.escapeHtml(p.tpa)}</div></div>
              <div><div class="detail-kv-label">Membership ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.membershipId)}</div></div>
              <div><div class="detail-kv-label">Network Status</div><div class="detail-kv-val">${Utils.escapeHtml(p.networkStatus)}</div></div>
              <div><div class="detail-kv-label">Provider Contact</div><div class="detail-kv-val" style="font-size:11.5px;">${Utils.escapeHtml(p.providerContact)}</div></div>
            </div>
          </div>

          <div class="drawer-section">
            <div class="drawer-section-title">Policy Information</div>
            <div class="elig-grid-2">
              <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.policyNumber)}</div></div>
              <div><div class="detail-kv-label">Plan Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.planName)}</div></div>
              <div><div class="detail-kv-label">Policyholder</div><div class="detail-kv-val">${Utils.escapeHtml(p.policyholderName)}</div></div>
              <div><div class="detail-kv-label">Relationship</div><div class="detail-kv-val">${Utils.escapeHtml(p.relationship)}</div></div>
              <div><div class="detail-kv-label">Policy Type</div><div class="detail-kv-val">${Utils.escapeHtml(p.policyType)}</div></div>
              <div><div class="detail-kv-label">Remaining Validity</div><div class="detail-kv-val">${p.remainingDays >= 0 ? `${p.remainingDays} days` : `Expired ${Math.abs(p.remainingDays)} days ago`}</div></div>
              <div><div class="detail-kv-label">Start Date</div><div class="detail-kv-val">${Utils.formatDate(p.startDate)}</div></div>
              <div><div class="detail-kv-label">Expiry Date</div><div class="detail-kv-val">${Utils.formatDate(p.expiryDate)}</div></div>
            </div>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-section-title">Coverage Summary</div>
          ${p.policyType === "Family Floater" ? `
            <div class="elig-banner elig-banner-info" style="margin-bottom:12px;">
              <i data-lucide="users"></i>
              <span>Family Floater Policy: Available coverage balance is shared across insured family members.</span>
            </div>
          ` : ""}
          <div class="elig-grid-4" style="margin-bottom:12px;">
            <div class="fin-box"><div class="fin-label">Total Sum Insured</div><div class="fin-amount">${Utils.formatINR(p.sumInsured)}</div></div>
            <div class="fin-box"><div class="fin-label">Utilized Amount</div><div class="fin-amount">${Utils.formatINR(p.utilizedAmount)}</div></div>
            <div class="fin-box"><div class="fin-label">Available Coverage Balance</div><div class="fin-amount">${Utils.formatINR(p.availableCoverage)}</div></div>
            <div class="fin-box"><div class="fin-label">Deductible / Co-pay</div><div class="fin-amount">${Utils.formatINR(p.deductible)} / ${p.copayPercent}%</div></div>
          </div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Applicable Sub-limits</div><div class="detail-kv-val">${p.subLimit > 0 ? Utils.formatINR(p.subLimit) : "No general sub-limit"}</div></div>
            <div><div class="detail-kv-label">Additional Coverage</div><div class="detail-kv-val">${Utils.escapeHtml(p.additionalCoverage)}</div></div>
          </div>
          <div class="pol-progress-wrap">
            <div class="pol-progress-head">
              <span>Coverage Utilization</span>
              <span>${utilPct}% (${Utils.formatINR(p.utilizedAmount)} of ${Utils.formatINR(p.sumInsured)})</span>
            </div>
            <div class="pol-progress-track">
              <div class="pol-progress-fill" style="width:${utilPct}%;"></div>
            </div>
          </div>
        </div>
      `;
    } else if (this.activeTab === "benefits") {
      tabHtml = `
        <div class="table-scroll">
          <table class="ins-table" style="min-width:740px;">
            <thead>
              <tr>
                <th>Benefit / Service Category</th>
                <th>Coverage Status</th>
                <th class="num">Coverage Limit</th>
                <th class="num">Utilized Amount</th>
                <th class="num">Available Limit</th>
                <th>Conditions / Remarks</th>
              </tr>
            </thead>
            <tbody>
              ${p.benefits.map(b => `
                <tr>
                  <td style="font-weight:600;">${Utils.escapeHtml(b.category)}</td>
                  <td><span class="pol-badge ${this.getCoverageBadgeClass(b.status)}">${Utils.escapeHtml(b.status)}</span></td>
                  <td class="num">${b.limit > 0 ? Utils.formatINR(b.limit) : "As per terms"}</td>
                  <td class="num">${Utils.formatINR(b.utilized)}</td>
                  <td class="num" style="font-weight:600;">${b.limit > 0 ? Utils.formatINR(b.balance) : "—"}</td>
                  <td>${Utils.escapeHtml(b.remarks)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (this.activeTab === "terms") {
      tabHtml = `
        ${p.preAuthRequired ? `
          <div class="elig-banner elig-banner-warning">
            <i data-lucide="file-check-2"></i>
            <span>Pre-authorization required for planned hospitalization under this policy.</span>
          </div>
        ` : ""}
        <div class="elig-grid-2">
          <div class="drawer-section">
            <div class="drawer-section-title">Waiting Periods &amp; Exclusions</div>
            <div style="display:flex; flex-direction:column; gap:10px;">
              <div><div class="detail-kv-label">General Waiting Period</div><div class="detail-kv-val">${Utils.escapeHtml(p.generalWaitingPeriod)}</div></div>
              <div><div class="detail-kv-label">Pre-existing Condition Waiting Period</div><div class="detail-kv-val">${Utils.escapeHtml(p.preExistingWaitingPeriod)}</div></div>
              <div><div class="detail-kv-label">Policy Exclusions</div><div class="detail-kv-val">${Utils.escapeHtml(p.exclusions)}</div></div>
              <div><div class="detail-kv-label">Treatment-specific Restrictions</div><div class="detail-kv-val">${Utils.escapeHtml(p.treatmentLimitations)}</div></div>
            </div>
          </div>

          <div class="drawer-section">
            <div class="drawer-section-title">Financial &amp; Network Conditions</div>
            <div style="display:flex; flex-direction:column; gap:10px;">
              <div><div class="detail-kv-label">Room Rent Limit</div><div class="detail-kv-val">${Utils.escapeHtml(p.roomRentLimit)}</div></div>
              <div><div class="detail-kv-label">ICU Limit</div><div class="detail-kv-val">${Utils.escapeHtml(p.icuLimit)}</div></div>
              <div><div class="detail-kv-label">Co-payment Conditions</div><div class="detail-kv-val">${Utils.escapeHtml(p.copayConditions)}</div></div>
              <div><div class="detail-kv-label">Deductible Conditions</div><div class="detail-kv-val">${Utils.escapeHtml(p.deductibleConditions)}</div></div>
              <div><div class="detail-kv-label">Network Restrictions</div><div class="detail-kv-val">${Utils.escapeHtml(p.networkRestrictions)}</div></div>
              <div><div class="detail-kv-label">Annual Benefit Limits</div><div class="detail-kv-val">${Utils.escapeHtml(p.annualBenefitLimits)}</div></div>
            </div>
          </div>
        </div>
      `;
    } else if (this.activeTab === "history") {
      tabHtml = verifHistory.length === 0
        ? `<div class="ins-empty-state"><i data-lucide="history"></i><h4>No eligibility verification records available for this policy.</h4></div>`
        : `
          <div class="table-scroll">
            <table class="ins-table" style="min-width:740px;">
              <thead>
                <tr>
                  <th>Verification ID</th>
                  <th>Verification Date</th>
                  <th>Requested Service</th>
                  <th>Eligibility Result</th>
                  <th>Verified By</th>
                  <th>Remarks</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${verifHistory.map(v => `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(v.verificationId)}</td>
                    <td>${Utils.formatDate(v.verificationDate)}</td>
                    <td>${Utils.escapeHtml(v.requestedService)}</td>
                    <td><span class="elig-badge ${EligibilityModule.getBadgeClass(v.eligibilityStatus)}">${Utils.escapeHtml(v.eligibilityStatus)}</span></td>
                    <td>${Utils.escapeHtml(v.verifiedBy)}</td>
                    <td>${Utils.escapeHtml(v.officerRemarks)}</td>
                    <td>
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openVerificationRecord('${Utils.escapeHtml(v.verificationId)}')">View Verification Details</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>View Policy — ${Utils.escapeHtml(p.policyNumber)}</h1>
          <p>Simulated demonstration policy information (read-only).</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PolicyModule.backToList()">&larr; Back to Policy Details</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">
            <i data-lucide="printer"></i>
            <span>Print Policy Summary</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="EligibilityModule.startFromPolicy('${Utils.escapeHtml(p.patientId)}', '${Utils.escapeHtml(p.policyNumber)}')">
            <i data-lucide="shield-check"></i>
            <span>Verify Eligibility</span>
          </button>
        </div>
      </div>

      ${siblingPolicies.length > 1 ? `
        <div class="pol-multi-bar elig-no-print">
          <span style="font-size:12px; font-weight:600;">Multiple Policies Found for ${Utils.escapeHtml(p.patientName)} (Balances are not combined):</span>
          <div class="pol-switcher-pills">
            ${siblingPolicies.map(sp => `
              <button type="button" class="pol-switch-pill ${sp.policyNumber === p.policyNumber ? "active" : ""}" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(sp.patientId)}', '${Utils.escapeHtml(sp.policyNumber)}')">
                ${Utils.escapeHtml(sp.policyNumber)} (${Utils.escapeHtml(sp.provider)})
              </button>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="pol-summary-header">
        <div><div class="detail-kv-label">Patient Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.patientName)}</div></div>
        <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.patientId)}</div></div>
        <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.policyNumber)}</div></div>
        <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(p.provider)}</div></div>
        <div><div class="detail-kv-label">Policy Status</div><div class="detail-kv-val"><span class="pol-badge ${this.getStatusBadgeClass(p.policyStatus)}">${Utils.escapeHtml(p.policyStatus)}</span></div></div>
        <div><div class="detail-kv-label">Last Verified Date</div><div class="detail-kv-val">${p.lastVerifiedDate ? Utils.formatDate(p.lastVerifiedDate) : "Not Verified"}</div></div>
      </div>

      <div class="ins-card">
        <div class="settings-tabs elig-no-print">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="PolicyModule.switchTab('${t.id}')">${t.label}</button>`).join("")}
        </div>
        ${tabHtml}
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  },

  openVerificationRecord(verifId) {
    EligibilityModule.loadRecords();
    const rec = EligibilityModule.records.find(r => r.verificationId === verifId);
    if (!rec) return;
    EligibilityModule.viewingRecord = rec;
    EligibilityModule.mode = "details";
    AppLayout.navigate("eligibility");
  }
};
