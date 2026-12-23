/**
 * PREAUTH-STATUS.JS — INS-P1-005 Pre-Authorization Status (Track Approval)
 * Monitors submitted authorization requests, syncs simulated insurer responses,
 * tracks validity & overdue responses, and records follow-ups.
 */
const PreAuthStatusModule = {
  requests: [],
  mode: "list", // list | details
  activeTab: "All",
  activeCard: "All",
  searchText: "",
  filterStatus: "All",
  filterProvider: "All",
  filterDept: "All",
  filterPriority: "All",
  filterDate: "all",
  customStart: "",
  customEnd: "",
  filterValidity: "All",
  sortField: "updatedAt",
  sortDir: "desc",
  currentPage: 1,
  rowsPerPage: 8,
  activeRecord: null,
  lastSyncResult: "",

  loadRequests() {
    this.requests = PreAuthData.getSubmittedRequests();
  },

  render(container) {
    this.loadRequests();
    if (this.mode === "details" && this.activeRecord) {
      const latest = this.requests.find(r => r.requestId === this.activeRecord.requestId);
      if (latest) this.activeRecord = latest;
      this.renderStatusDetails(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  isOverdue(r) {
    if (!r.expectedResponseDate) return false;
    if (!(r.status === "Submitted" || r.status === "Under Review")) return false;
    return Utils.getRelativeDateISO(0) > r.expectedResponseDate;
  },

  getTimeSinceSubmission(submittedAt) {
    if (!submittedAt) return "—";
    const sub = new Date(submittedAt + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.max(0, Math.round((today - sub) / (1000 * 60 * 60 * 24)));
    return days === 0 ? "Submitted today" : `${days} day${days === 1 ? "" : "s"} ago`;
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.requests.length;
    const pending = this.requests.filter(r => r.status === "Submitted" || r.status === "Under Review").length;
    const approved = this.requests.filter(r => r.status === "Approved").length;
    const partial = this.requests.filter(r => r.status === "Partially Approved").length;
    const rejected = this.requests.filter(r => r.status === "Rejected").length;
    const addInfo = this.requests.filter(r => r.status === "Additional Information Required").length;
    const expired = this.requests.filter(r => r.status === "Expired").length;

    const providers = Array.from(new Set(this.requests.map(r => r.insuranceProvider))).sort();
    const depts = Array.from(new Set(this.requests.map(r => r.department))).sort();

    const tabs = [
      { id: "All", label: "All Requests", count: total },
      { id: "Pending", label: "Pending", count: pending },
      { id: "Approved", label: "Approved", count: approved },
      { id: "Partially Approved", label: "Partially Approved", count: partial },
      { id: "Rejected", label: "Rejected", count: rejected },
      { id: "Action Required", label: "Action Required", count: addInfo },
      { id: "Expired", label: "Expired", count: expired }
    ];

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Pre-Authorization Status</h1>
          <p>Track insurance authorization requests and monitor insurer decisions.</p>
        </div>
        <div class="dash-controls">
          <div class="dash-meta-pill" title="Last Synced Date & Time">
            <i data-lucide="clock"></i>
            <span>Last Synced: ${Utils.escapeHtml(PreAuthData.getLastSync())}</span>
          </div>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthStatusModule.refreshAllStatuses()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh Status</span>
          </button>
        </div>
      </div>

      <div class="elig-banner elig-banner-info" style="margin-bottom:14px;">
        <i data-lucide="info"></i>
        <span>Insurer status synchronization is <strong>simulated</strong> in this frontend prototype.${this.lastSyncResult ? ` <strong>Last sync:</strong> ${Utils.escapeHtml(this.lastSyncResult)}` : ""}</span>
      </div>

      <div class="pre-kpi-grid">
        <button type="button" class="pre-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Submitted</span><span class="kpi-icon"><i data-lucide="send"></i></span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-pending ${this.activeCard === "Pending" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('Pending')">
          <div class="kpi-top"><span class="kpi-label">Pending Approval</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="clock"></i></span></div>
          <div class="kpi-value">${pending}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeCard === "Approved" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('Approved')">
          <div class="kpi-top"><span class="kpi-label">Approved</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${approved}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-partial ${this.activeCard === "Partially Approved" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('Partially Approved')">
          <div class="kpi-top"><span class="kpi-label">Partially Approved</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="percent"></i></span></div>
          <div class="kpi-value">${partial}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${this.activeCard === "Rejected" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('Rejected')">
          <div class="kpi-top"><span class="kpi-label">Rejected</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="x-circle"></i></span></div>
          <div class="kpi-value">${rejected}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${this.activeCard === "Action Required" ? "active" : ""}" onclick="PreAuthStatusModule.onCardClick('Action Required')">
          <div class="kpi-top"><span class="kpi-label">Add. Info Required</span><span class="kpi-icon" style="background:#FFF7ED;color:#EA580C;"><i data-lucide="file-warning"></i></span></div>
          <div class="kpi-value">${addInfo}</div>
        </button>
      </div>

      <div class="settings-tabs" style="margin-bottom:12px;">
        ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="PreAuthStatusModule.onTabClick('${t.id}')">${t.label} (${t.count})</button>`).join("")}
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="pre-filter-grid">
            <input type="text" id="psSearchInput" class="ins-input" placeholder="Search Request ID, Patient, MRN, Policy, Auth No..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="psProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="psStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              ${["Submitted", "Under Review", "Additional Information Required", "Approved", "Partially Approved", "Rejected", "Cancelled", "Expired"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <select id="psDeptFilter" class="ins-select">
              <option value="All">All Departments</option>
              ${depts.map(d => `<option value="${Utils.escapeHtml(d)}" ${this.filterDept === d ? "selected" : ""}>${Utils.escapeHtml(d)}</option>`).join("")}
            </select>
            <select id="psValidityFilter" class="ins-select">
              <option value="All" ${this.filterValidity === "All" ? "selected" : ""}>All Validity</option>
              <option value="Valid" ${this.filterValidity === "Valid" ? "selected" : ""}>Valid</option>
              <option value="Expiring Soon" ${this.filterValidity === "Expiring Soon" ? "selected" : ""}>Expiring Soon</option>
              <option value="Expired" ${this.filterValidity === "Expired" ? "selected" : ""}>Expired</option>
            </select>
            <select id="psDateFilter" class="ins-select">
              <option value="all" ${this.filterDate === "all" ? "selected" : ""}>All Time</option>
              <option value="today" ${this.filterDate === "today" ? "selected" : ""}>Today</option>
              <option value="last7" ${this.filterDate === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.filterDate === "last30" ? "selected" : ""}>Last 30 Days</option>
              <option value="thisMonth" ${this.filterDate === "thisMonth" ? "selected" : ""}>This Month</option>
              <option value="custom" ${this.filterDate === "custom" ? "selected" : ""}>Custom Range</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthStatusModule.clearFilters()">Clear Filters</button>
          </div>

          <div id="psCustomDates" class="dash-custom-dates ${this.filterDate === "custom" ? "" : "hidden"}">
            <input type="date" id="psStartDate" class="ins-input" value="${this.customStart}">
            <input type="date" id="psEndDate" class="ins-input" value="${this.customEnd}">
          </div>

          <div class="table-meta-row">
            <span id="psMatchLabel">Showing 0 requests</span>
            <div style="display:flex; align-items:center; gap:8px;">
              <span>Rows per page:</span>
              <select id="psRowsSelect" class="ins-select" style="width:72px; height:29px;">
                <option value="5" ${this.rowsPerPage === 5 ? "selected" : ""}>5</option>
                <option value="8" ${this.rowsPerPage === 8 ? "selected" : ""}>8</option>
                <option value="15" ${this.rowsPerPage === 15 ? "selected" : ""}>15</option>
              </select>
            </div>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th class="sortable" data-pssort="requestId">Request ID</th>
                <th class="sortable" data-pssort="patientName">Patient Name</th>
                <th class="sortable" data-pssort="patientId">Patient ID</th>
                <th class="sortable" data-pssort="insuranceProvider">Insurance Provider</th>
                <th>Requested Treatment</th>
                <th class="sortable num" data-pssort="requestedAmount">Requested Amt</th>
                <th class="sortable num" data-pssort="approvedAmount">Approved Amt</th>
                <th class="sortable" data-pssort="submittedAt">Submitted Date</th>
                <th class="sortable" data-pssort="updatedAt">Last Updated</th>
                <th class="sortable" data-pssort="status">Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="psTableBody"></tbody>
          </table>
        </div>
        <div id="psEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="psPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("psSearchInput")?.value || "").trim();
      this.filterProvider = document.getElementById("psProviderFilter")?.value || "All";
      this.filterStatus = document.getElementById("psStatusFilter")?.value || "All";
      this.filterDept = document.getElementById("psDeptFilter")?.value || "All";
      this.filterValidity = document.getElementById("psValidityFilter")?.value || "All";
      this.filterDate = document.getElementById("psDateFilter")?.value || "all";
      document.getElementById("psCustomDates")?.classList.toggle("hidden", this.filterDate !== "custom");
      this.currentPage = 1;
      this.renderTable();
    };

    document.getElementById("psSearchInput")?.addEventListener("input", sync);
    ["psProviderFilter", "psStatusFilter", "psDeptFilter", "psValidityFilter", "psDateFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
    ["psStartDate", "psEndDate"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", () => {
        this.customStart = document.getElementById("psStartDate")?.value || "";
        this.customEnd = document.getElementById("psEndDate")?.value || "";
        this.currentPage = 1;
        this.renderTable();
      });
    });

    document.getElementById("psRowsSelect")?.addEventListener("change", (e) => {
      this.rowsPerPage = Number(e.target.value) || 8;
      this.currentPage = 1;
      this.renderTable();
    });

    document.querySelectorAll("th[data-pssort]").forEach(th => {
      th.addEventListener("click", () => {
        const field = th.getAttribute("data-pssort");
        if (this.sortField === field) this.sortDir = this.sortDir === "asc" ? "desc" : "asc";
        else { this.sortField = field; this.sortDir = "asc"; }
        this.renderTable();
      });
    });
  },

  onCardClick(key) {
    this.activeCard = key;
    this.activeTab = key;
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  onTabClick(tab) {
    this.activeTab = tab;
    this.activeCard = tab;
    this.filterStatus = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeTab = "All";
    this.activeCard = "All";
    this.searchText = "";
    this.filterStatus = "All";
    this.filterProvider = "All";
    this.filterDept = "All";
    this.filterValidity = "All";
    this.filterDate = "all";
    this.customStart = "";
    this.customEnd = "";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refreshAllStatuses() {
    const res = PreAuthData.syncAllRequests();
    this.lastSyncResult = `${res.updatedCount} updated, ${res.failCount} failed.`;
    Utils.showToast(res.updatedCount > 0 ? `Synced: ${res.updatedCount} request(s) updated.` : "Authorization status is already up to date.", res.failCount > 0 ? "warning" : "success");
    this.loadRequests();
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refreshSingle(requestId) {
    const res = PreAuthData.syncRequestStatus(requestId);
    Utils.showToast(res.message, res.ok ? (res.updated ? "success" : "info") : "error");
    this.loadRequests();
    this.render(AppLayout.getModuleContainer());
  },

  renderTable() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const q = this.searchText.toLowerCase();

    const filtered = this.requests.filter(r => {
      if (this.activeTab === "Pending" && !(r.status === "Submitted" || r.status === "Under Review")) return false;
      if (this.activeTab === "Approved" && r.status !== "Approved") return false;
      if (this.activeTab === "Partially Approved" && r.status !== "Partially Approved") return false;
      if (this.activeTab === "Rejected" && r.status !== "Rejected") return false;
      if (this.activeTab === "Action Required" && r.status !== "Additional Information Required") return false;
      if (this.activeTab === "Expired" && r.status !== "Expired") return false;

      if (this.filterStatus !== "All" && r.status !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && r.insuranceProvider !== this.filterProvider) return false;
      if (this.filterDept !== "All" && r.department !== this.filterDept) return false;

      if (this.filterValidity !== "All") {
        const val = PreAuthModule.evaluateAuthValidity(r);
        if (!val || !val.label.startsWith(this.filterValidity)) return false;
      }

      if (this.filterDate !== "all" && r.submittedAt) {
        const d = new Date(r.submittedAt + "T00:00:00");
        if (this.filterDate === "today" && r.submittedAt !== Utils.getRelativeDateISO(0)) return false;
        if (this.filterDate === "last7") { const c = new Date(today); c.setDate(c.getDate() - 6); if (d < c) return false; }
        if (this.filterDate === "last30") { const c = new Date(today); c.setDate(c.getDate() - 29); if (d < c) return false; }
        if (this.filterDate === "thisMonth" && (d.getMonth() !== today.getMonth() || d.getFullYear() !== today.getFullYear())) return false;
        if (this.filterDate === "custom") {
          if (this.customStart && r.submittedAt < this.customStart) return false;
          if (this.customEnd && r.submittedAt > this.customEnd) return false;
        }
      }

      if (q) {
        const hay = `${r.requestId} ${r.patientName} ${r.patientId} ${r.policyId} ${r.insuranceProvider} ${r.insurerSubmissionReference} ${r.insurerAuthorizationNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      let va = a[this.sortField]; let vb = b[this.sortField];
      if (this.sortField === "requestedAmount" || this.sortField === "approvedAmount") {
        return this.sortDir === "asc" ? va - vb : vb - va;
      }
      va = String(va || "").toLowerCase(); vb = String(vb || "").toLowerCase();
      if (va < vb) return this.sortDir === "asc" ? -1 : 1;
      if (va > vb) return this.sortDir === "asc" ? 1 : -1;
      return 0;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const startIdx = (this.currentPage - 1) * this.rowsPerPage;
    const rows = filtered.slice(startIdx, startIdx + this.rowsPerPage);

    document.getElementById("psMatchLabel").textContent = `Showing ${total} matching request${total === 1 ? "" : "s"}`;
    const tbody = document.getElementById("psTableBody");
    const emptyEl = document.getElementById("psEmptyState");
    const pagEl = document.getElementById("psPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="file-search"></i><h4>No matching authorization requests</h4><p style="font-size:12px;">Adjust your tabs or search filters.</p>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(r => {
        const hasDecision = ["Approved", "Partially Approved", "Rejected", "Expired"].includes(r.status);
        const approvedCell = hasDecision ? Utils.formatINR(r.approvedAmount) : "Pending";
        const overdue = this.isOverdue(r);
        return `
          <tr>
            <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.requestId)}</td>
            <td style="font-weight:600;">
              ${Utils.escapeHtml(r.patientName)}
              ${r.emergencyException ? `<span class="elig-badge elig-emergency" style="margin-left:5px;">Emergency</span>` : ""}
              ${overdue ? `<span class="elig-badge elig-not-eligible" style="margin-left:5px;">Overdue</span>` : ""}
            </td>
            <td class="font-mono">${Utils.escapeHtml(r.patientId)}</td>
            <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
            <td style="max-width:190px; overflow:hidden; text-overflow:ellipsis;">${Utils.escapeHtml(r.treatmentDetails)}</td>
            <td class="num" style="font-weight:600;">${Utils.formatINR(r.requestedAmount)}</td>
            <td class="num">${approvedCell}</td>
            <td>${Utils.formatDate(r.submittedAt)}</td>
            <td>${Utils.formatDate(r.updatedAt)}</td>
            <td><span class="pre-badge ${PreAuthModule.getStatusBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></td>
            <td>
              <div class="pre-action-wrap">
                <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="event.stopPropagation(); PreAuthStatusModule.toggleMenu('${Utils.escapeHtml(r.requestId)}')">
                  <span>Actions</span>
                  <i data-lucide="chevron-down"></i>
                </button>
                <div id="psMenu-${Utils.escapeHtml(r.requestId)}" class="pre-action-menu hidden">
                  <button type="button" class="pre-action-item" onclick="PreAuthStatusModule.viewStatus('${Utils.escapeHtml(r.requestId)}')">View Status</button>
                  <button type="button" class="pre-action-item" onclick="PreAuthStatusModule.refreshSingle('${Utils.escapeHtml(r.requestId)}')">Refresh Status</button>
                  ${hasDecision ? `<button type="button" class="pre-action-item" onclick="PreAuthStatusModule.viewStatus('${Utils.escapeHtml(r.requestId)}')">View Insurer Response</button>` : ""}
                  <button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'details'); AppLayout.navigate('preauth');">View Authorization Details</button>
                  ${r.status === "Additional Information Required" ? `<button type="button" class="pre-action-item" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'addinfo'); AppLayout.navigate('preauth');">Provide Additional Information</button>` : ""}
                  <button type="button" class="pre-action-item" onclick="PreAuthStatusModule.viewStatus('${Utils.escapeHtml(r.requestId)}'); setTimeout(() => window.print(), 150);">Print Authorization Summary</button>
                </div>
              </div>
            </td>
          </tr>
        `;
      }).join("");

      pagEl.innerHTML = `
        <span>Showing ${startIdx + 1}–${startIdx + rows.length} of ${total} requests</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="PreAuthStatusModule.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="PreAuthStatusModule.goToPage(${p})">${p}</button>`).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="PreAuthStatusModule.goToPage(${this.currentPage + 1})">Next</button>
        </div>
      `;
    }
    if (window.lucide) lucide.createIcons();
  },

  toggleMenu(id) {
    document.querySelectorAll(".pre-action-menu").forEach(m => {
      if (m.id !== `psMenu-${id}`) m.classList.add("hidden");
    });
    document.getElementById(`psMenu-${id}`)?.classList.toggle("hidden");
  },

  goToPage(p) {
    this.currentPage = p;
    this.renderTable();
  },

  // =========================================================================
  // STATUS DETAILS SCREEN
  // =========================================================================
  viewStatus(requestId) {
    this.loadRequests();
    const rec = this.requests.find(r => r.requestId === requestId);
    if (!rec) return;
    this.activeRecord = rec;
    this.mode = "details";
    this.renderStatusDetails(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.activeRecord = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderStatusDetails(container) {
    const r = this.activeRecord;
    const val = PreAuthModule.evaluateAuthValidity(r);
    const overdue = this.isOverdue(r);
    const isPending = r.status === "Submitted" || r.status === "Under Review";
    const hasDecision = ["Approved", "Partially Approved", "Rejected", "Expired"].includes(r.status);
    const unapprovedAmt = Math.max(0, r.requestedAmount - r.approvedAmount);

    let statusSection = "";
    if (isPending) {
      statusSection = `
        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title">Pending Approval Details</div>
          ${overdue ? `<div class="elig-banner elig-banner-danger"><i data-lucide="alert-triangle"></i><span><strong>Insurer Response Overdue:</strong> Expected response date (${Utils.formatDate(r.expectedResponseDate)}) has passed.</span></div>` : ""}
          <div class="elig-grid-4" style="margin-bottom:12px;">
            <div><div class="detail-kv-label">Submitted Date</div><div class="detail-kv-val">${r.submittedDateTime || Utils.formatDate(r.submittedAt)}</div></div>
            <div><div class="detail-kv-label">Time Since Submission</div><div class="detail-kv-val">${this.getTimeSinceSubmission(r.submittedAt)}</div></div>
            <div><div class="detail-kv-label">Expected Response Date</div><div class="detail-kv-val">${r.expectedResponseDate ? Utils.formatDate(r.expectedResponseDate) : "Not specified"}</div></div>
            <div><div class="detail-kv-label">Assigned Officer</div><div class="detail-kv-val">${Utils.escapeHtml(r.createdBy)}</div></div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PreAuthStatusModule.refreshSingle('${Utils.escapeHtml(r.requestId)}')">Refresh Status</button>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PreAuthStatusModule.openFollowUpModal('${Utils.escapeHtml(r.requestId)}')">Record Follow-Up</button>
          </div>
        </div>
      `;
    } else if (r.status === "Additional Information Required") {
      const air = r.additionalInfoRequest || { requestedInfo: r.insurerRemarks, requestedDocuments: "Supporting Documents", requestDate: r.updatedAt, dueDate: "" };
      statusSection = `
        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title">Additional Information Required</div>
          <div class="elig-banner elig-banner-warning">
            <i data-lucide="file-warning"></i>
            <div>
              <strong>Requested Information:</strong> ${Utils.escapeHtml(air.requestedInfo)}<br>
              <span>Required Documents: ${Utils.escapeHtml(air.requestedDocuments)} &bull; Request Date: ${Utils.formatDate(air.requestDate)}</span>
            </div>
          </div>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.openView('${Utils.escapeHtml(r.requestId)}', 'addinfo'); AppLayout.navigate('preauth');">Provide Additional Information</button>
        </div>
      `;
    } else if (r.status === "Approved" || r.status === "Partially Approved" || r.status === "Expired") {
      statusSection = `
        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title">${r.status === "Partially Approved" ? "Partially Approved Authorization Details" : "Approved Authorization Details"}</div>
          <div class="elig-banner elig-banner-info"><i data-lucide="info"></i><span>Pre-authorization does not guarantee final claim payment.</span></div>
          ${val && val.warn ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span>${Utils.escapeHtml(val.warn)}</span></div>` : ""}
          <div class="elig-grid-4">
            <div><div class="detail-kv-label">Authorization Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.insurerAuthorizationNumber || "—")}</div></div>
            <div><div class="detail-kv-label">Response Reference</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.responseReference || "—")}</div></div>
            <div><div class="detail-kv-label">Approval Date</div><div class="detail-kv-val">${Utils.formatDate(r.approvalDate)}</div></div>
            <div><div class="detail-kv-label">Validity Status</div><div class="detail-kv-val">${val ? `<span class="pol-badge ${val.cls}">${Utils.escapeHtml(val.label)}</span>` : "—"}</div></div>
            <div><div class="detail-kv-label">Valid From / Until</div><div class="detail-kv-val">${Utils.formatDate(r.validFrom)} – ${Utils.formatDate(r.validUntil)}</div></div>
            <div><div class="detail-kv-label">Approved Treatment</div><div class="detail-kv-val">${Utils.escapeHtml(r.approvedProcedure || r.treatmentDetails)}</div></div>
            ${r.status === "Partially Approved" ? `<div><div class="detail-kv-label">Unapproved Requested Amt</div><div class="detail-kv-val" style="color:#B91C1C;">${Utils.formatINR(unapprovedAmt)}</div></div>` : ""}
            <div><div class="detail-kv-label">Conditions / Remarks</div><div class="detail-kv-val">${Utils.escapeHtml(r.approvalConditions || r.insurerRemarks)}</div></div>
          </div>
        </div>
      `;
    } else if (r.status === "Rejected") {
      statusSection = `
        <div class="ins-card" style="margin-bottom:14px;">
          <div class="elig-section-title">Rejected Authorization Details</div>
          <div class="elig-banner elig-banner-danger"><i data-lucide="x-circle"></i><span><strong>Rejection Reason:</strong> ${Utils.escapeHtml(r.rejectionReason || r.insurerRemarks)}</span></div>
          <div class="elig-grid-3">
            <div><div class="detail-kv-label">Rejection Date</div><div class="detail-kv-val">${Utils.formatDate(r.approvalDate || r.updatedAt)}</div></div>
            <div><div class="detail-kv-label">Response Reference</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.responseReference || "—")}</div></div>
            <div><div class="detail-kv-label">Insurer Remarks</div><div class="detail-kv-val">${Utils.escapeHtml(r.insurerRemarks)}</div></div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Authorization Status — ${Utils.escapeHtml(r.requestId)}</h1>
          <p>Insurer Submission Ref: ${Utils.escapeHtml(r.insurerSubmissionReference || "—")} &bull; Last Synced: ${Utils.escapeHtml(r.lastSyncedAt || PreAuthData.getLastSync())}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthStatusModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthStatusModule.refreshSingle('${Utils.escapeHtml(r.requestId)}')">Refresh Status</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">Print Authorization Summary</button>
        </div>
      </div>

      ${r.emergencyException ? `<div class="elig-banner elig-banner-danger"><i data-lucide="siren"></i><span><strong>Emergency – Authorization May Follow.</strong> Emergency medical care is never delayed for authorization status.</span></div>` : (isPending ? `<div class="elig-banner elig-banner-warning"><i data-lucide="clock"></i><span><strong>Awaiting Insurance Approval</strong> for non-emergency service.</span></div>` : "")}

      <div class="elig-grid-4" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Estimated Treatment Cost</div><div class="fin-amount">${Utils.formatINR(r.estimatedTreatmentCost)}</div></div>
        <div class="fin-box"><div class="fin-label">Requested Auth Amount</div><div class="fin-amount">${Utils.formatINR(r.requestedAmount)}</div></div>
        <div class="fin-box"><div class="fin-label">Approved Auth Amount</div><div class="fin-amount">${hasDecision ? Utils.formatINR(r.approvedAmount) : "Pending"}</div></div>
        <div class="fin-box"><div class="fin-label">Est. Patient Contribution</div><div class="fin-amount">${Utils.formatINR(r.estimatedPatientContribution)}</div></div>
      </div>

      ${statusSection}

      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Patient Information</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Name</div><div class="detail-kv-val">${Utils.escapeHtml(r.patientName)}</div></div>
            <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.patientId)}</div></div>
            <div><div class="detail-kv-label">Visit ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.visitId)}</div></div>
            <div><div class="detail-kv-label">Department</div><div class="detail-kv-val">${Utils.escapeHtml(r.department)}</div></div>
          </div>
          ${r.eligibilityVerificationId ? `<div style="margin-top:10px;"><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openVerificationRecord('${Utils.escapeHtml(r.eligibilityVerificationId)}')">View Eligibility Details</button></div>` : ""}
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Insurance Information</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)}</div></div>
            <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.policyId)}</div></div>
            <div><div class="detail-kv-label">Submission Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.insurerSubmissionReference || "—")}</div></div>
            <div><div class="detail-kv-label">Current Status</div><div class="detail-kv-val"><span class="pre-badge ${PreAuthModule.getStatusBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></div></div>
          </div>
          <div style="margin-top:10px;"><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PolicyModule.openPolicy('${Utils.escapeHtml(r.patientId)}', '${Utils.escapeHtml(r.policyId)}'); AppLayout.navigate('policy');">View Policy</button></div>
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Treatment Information</div>
          <div class="elig-grid-2">
            <div style="grid-column:span 2;"><div class="detail-kv-label">Requested Treatment</div><div class="detail-kv-val">${Utils.escapeHtml(r.treatmentDetails)}</div></div>
            <div><div class="detail-kv-label">Planned Date</div><div class="detail-kv-val">${Utils.formatDate(r.plannedServiceDate)}</div></div>
            <div><div class="detail-kv-label">Priority</div><div class="detail-kv-val">${Utils.escapeHtml(r.priority)}</div></div>
          </div>
        </div>
      </div>

      <div class="ins-card">
        <div class="elig-section-title">Status History &amp; Timeline</div>
        <div class="pre-timeline">
          ${r.statusHistory.map(h => `
            <div class="pre-timeline-item">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <strong>${Utils.escapeHtml(h.event)}</strong>
                <span class="pre-badge ${PreAuthModule.getStatusBadgeClass(h.status)}">${Utils.escapeHtml(h.status)}</span>
              </div>
              <div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.updatedBy)} &bull; Source: ${Utils.escapeHtml(h.source)}</div>
              <div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openFollowUpModal(requestId) {
    AppLayout.openModal(
      "Record Follow-Up",
      `
        <div class="ins-form-group">
          <label class="ins-label" for="fuMethod">Contact Method</label>
          <select id="fuMethod" class="ins-select">
            <option value="Phone">Phone</option>
            <option value="Email">Email</option>
            <option value="Insurer Portal">Insurer Portal</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="fuPerson">Contact Person / Desk</label>
          <input type="text" id="fuPerson" class="ins-input" placeholder="e.g. TPA Desk / Adjudicator Name">
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="fuRemarks">Follow-Up Remarks</label>
          <input type="text" id="fuRemarks" class="ins-input" placeholder="Summary of follow-up...">
        </div>
        <div class="ins-form-group" style="margin-bottom:0;">
          <label class="ins-label" for="fuNextDate">Next Follow-Up Date</label>
          <input type="date" id="fuNextDate" class="ins-input" value="${Utils.getRelativeDateISO(1)}">
        </div>
      `,
      `
        <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
        <button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthStatusModule.saveFollowUp('${Utils.escapeHtml(requestId)}')">Save Follow-Up</button>
      `
    );
  },

  saveFollowUp(requestId) {
    const method = document.getElementById("fuMethod")?.value || "Phone";
    const person = (document.getElementById("fuPerson")?.value || "").trim();
    const remarks = (document.getElementById("fuRemarks")?.value || "").trim();
    const nextDate = document.getElementById("fuNextDate")?.value || "";
    if (!remarks) { Utils.showToast("Follow-up remarks are required.", "error"); return; }

    const list = PreAuthData.getRequests();
    const r = list.find(item => item.requestId === requestId);
    if (!r) return;

    const nowStr = Utils.formatDateTime(new Date());
    r.followUpHistory = r.followUpHistory || [];
    r.followUpHistory.push({ dateTime: nowStr, method, person, remarks, nextDate });
    r.statusHistory.push({
      event: `Follow-Up Recorded (${method})`,
      status: r.status,
      dateTime: nowStr,
      updatedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      source: "Insurance Officer",
      remarks: `${person ? person + ": " : ""}${remarks}${nextDate ? " | Next follow-up: " + Utils.formatDate(nextDate) : ""}`
    });
    PreAuthData.saveRequests(list);
    AppLayout.closeModal();
    Utils.showToast("Follow-up recorded in request history.", "success");
    this.viewStatus(requestId);
  }
};
