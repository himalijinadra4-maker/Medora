/**
 * PAYROLL.JS
 * Module 5 (HR-P1-005): Payroll — Manual Entry Mode (Default) & Payslip Generation
 * Module 6 (HR-P1-006): Payroll — Technology-Integrated Mode (Simulated Biometric/GPS & Consultations)
 * Enhanced for Large-Scale Bulk Payroll Processing (100–1,000+ employees via pagination & indexed batch processing)
 */

const PayrollModule = {
  state: {
    tab: "manual", // runs | manual | integrated | payslips
    selectedRunId: "",
    integratedPeriod: "2026-12",
    integratedSource: "All Verified Feeds",
    bulk: {
      search: "",
      department: "All",
      statusFilter: "All", // All | Ready | Needs Review | Blocked
      sortBy: "staffId",
      sortDir: "asc",
      page: 1,
      pageSize: 25,
      selectedIds: new Set()
    }
  },

  newRunState: {
    period: "2027-02",
    facility: "",
    department: "All",
    contractType: "All",
    compType: "All",
    search: "",
    selectedStaffIds: new Set(),
    copyFromRunId: ""
  },

  _pendingImport: null,

  _goTab(tab, runId) {
    this.state.tab = tab;
    if (runId) this.state.selectedRunId = runId;
    if (typeof Navigation !== "undefined" && typeof Navigation.go === "function") {
      Navigation.go("payroll", runId ? { tab, runId } : { tab });
    } else if (typeof Navigation !== "undefined" && typeof Navigation.refresh === "function") {
      if (Navigation.currentParams) Navigation.currentParams.tab = tab;
      Navigation.refresh();
    }
  },

  render(container, params = {}) {
    if (params.tab) this.state.tab = params.tab;
    if (params.runId) this.state.selectedRunId = params.runId;

    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const runs = db.payrollRuns.filter(r => r.facility === facility);
    if (!this.state.selectedRunId || !runs.some(r => r.id === this.state.selectedRunId)) {
      const draft = runs.find(r => r.status !== "Finalized") || runs[0];
      this.state.selectedRunId = draft ? draft.id : "";
    }

    const tabs = [
      { id: "runs", label: "Payroll Runs", icon: "layers" },
      { id: "manual", label: "Bulk Payroll Workspace (Manual)", icon: "calculator" },
      { id: "integrated", label: "Technology-Integrated Mode", icon: "cpu" },
      { id: "payslips", label: "Payslips", icon: "file-text" }
    ];

    let content = "";
    if (this.state.tab === "runs") content = this.renderRunsTab(facility, runs);
    else if (this.state.tab === "manual") content = this.renderManualWorkspace(facility, runs);
    else if (this.state.tab === "integrated") content = this.renderIntegratedWorkspace(facility);
    else if (this.state.tab === "payslips") content = this.renderPayslipsTab(facility, params);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Payroll Administration</h1>
          <div class="hr-page-meta">
            <span>${DataStore.escapeHtml(facility)}</span>
            <span>&bull;</span>
            <span>Default Currency: GHS (Ghana Cedi)</span>
            <span>&bull;</span>
            <span>Manual Entry Mode (Default)</span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="PayrollModule.openDeductionRulesModal()">
            <i data-lucide="sliders-horizontal" style="width:15px;height:15px;"></i>
            <span>Prototype Deduction Rules</span>
          </button>
          <button type="button" class="btn btn-primary" onclick="PayrollModule.openNewRunModal()">
            <i data-lucide="plus" style="width:15px;height:15px;"></i>
            <span>New Payroll Run</span>
          </button>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, this.state.tab, "payroll")}
      ${content}
    `;
  },

  // =========================================================================
  // EXCEPTION CLASSIFICATION & INDEXED HELPERS
  // =========================================================================
  buildStaffIndex() {
    const map = new Map();
    (DataStore.get().staffRecords || []).forEach(s => map.set(s.id, s));
    return map;
  },

  classifyEntry(en, emp, seenStaffIds) {
    const reasons = [];
    let status = "Ready";
    const setStatus = (level, msg) => {
      reasons.push(msg);
      if (level === "Blocked") status = "Blocked";
      else if (level === "Needs Review" && status !== "Blocked") status = "Needs Review";
    };

    if (!emp || !emp.compensation || !emp.compensation.type) {
      setStatus("Blocked", "Missing Compensation Configuration");
    }
    if (seenStaffIds) {
      const key = `${en.staffId}_${emp ? emp.employmentScope : ""}`;
      if (seenStaffIds.has(key)) setStatus("Blocked", "Duplicate Payroll Records");
      seenStaffIds.add(key);
    }
    if ([en.baseSalary, en.retainerAmount, en.hours, en.patients, en.consultations, en.procedures, en.eligibleRevenue, en.bonus, en.otherEarnings, en.deductions].some(v => v != null && (isNaN(Number(v)) || Number(v) < 0))) {
      setStatus("Blocked", "Invalid Payroll Inputs (Negative Values Not Permitted)");
    }
    if (Number(en.deductions) > Number(en.grossPay) || Number(en.netPay) < 0 || isNaN(Number(en.netPay))) {
      setStatus("Blocked", "Negative or Invalid Net Pay / Deductions");
    }
    if (en.unauthorizedSelfCompChange && !en.independentReviewApproved) {
      setStatus("Blocked", "Unauthorized Compensation Changes (HR Self-Comp Requires Independent Review)");
    }

    if (emp && emp.compensation && emp.compensation.type) {
      const checkCalc = DataStore.computeCompensation(emp.compensation, en, DataStore.get().deductionConfig);
      if (checkCalc.invalidNegative) {
        setStatus("Blocked", "Invalid Negative Compensation Parameter");
      }
      if (checkCalc.needsReview && checkCalc.missingReasons.length) {
        checkCalc.missingReasons.forEach(r => setStatus("Needs Review", r));
      }
    }
    if (en.unverifiedConsultations) {
      setStatus("Needs Review", "Unverified Consultation Records");
    }

    en.validated = status !== "Blocked";
    return { status, reasons };
  },

  evaluateRunEntries(runId) {
    const db = DataStore.get();
    const staffMap = this.buildStaffIndex();
    const seen = new Set();
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    let ready = 0, review = 0, blocked = 0;

    const evaluated = entries.map(en => {
      const emp = staffMap.get(en.staffId);
      const cls = this.classifyEntry(en, emp, seen);
      if (cls.status === "Ready") ready++;
      else if (cls.status === "Needs Review") review++;
      else blocked++;
      return { entry: en, emp, status: cls.status, reasons: cls.reasons };
    });

    return { evaluated, total: entries.length, ready, review, blocked };
  },

  // =========================================================================
  // PAYROLL RUNS TAB
  // =========================================================================
  renderRunsTab(facility, runs) {
    return `
      <div class="hr-banner-notice hr-banner-neutral">
        <span><strong>Prototype Notice:</strong> Finalizing a payroll run locks the calculation and generates payslips. Bank payment is not connected in this prototype (runs are never marked bank-paid).</span>
      </div>
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Run ID</th>
                <th>Payroll Period</th>
                <th>Facility</th>
                <th>Mode</th>
                <th>Staff</th>
                <th>Gross Compensation</th>
                <th>Configured Deductions</th>
                <th>Net Pay</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${runs.map(r => {
                const tone = r.status === "Finalized" ? "hr-badge-green" : (r.status === "Ready for Review" ? "hr-badge-neutral" : "hr-badge-amber");
                return `
                  <tr>
                    <td class="font-mono font-semibold">${DataStore.escapeHtml(r.id)}</td>
                    <td><strong>${DataStore.escapeHtml(r.periodLabel)}</strong></td>
                    <td>${DataStore.escapeHtml(r.facility)}</td>
                    <td>${DataStore.escapeHtml(r.mode)}</td>
                    <td class="font-mono">${r.employeeCount}</td>
                    <td class="font-mono">${DataStore.formatGHS(r.totalGross)}</td>
                    <td class="font-mono">${DataStore.formatGHS(r.totalDeductions)}</td>
                    <td class="font-mono font-semibold">${DataStore.formatGHS(r.totalNet)}</td>
                    <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(r.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.state.bulk.page=1; PayrollModule._goTab('manual', '${r.id}');">
                        ${r.status === "Finalized" ? "View Snapshot" : "Open Workspace"}
                      </button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // BULK PAYROLL WORKSPACE (PAGINATED 25 / 50 / 100)
  // =========================================================================
  renderManualWorkspace(facility, runs) {
    const db = DataStore.get();
    const run = runs.find(r => r.id === this.state.selectedRunId);
    if (!run) {
      return `<div class="hr-card"><p>No payroll runs found for ${DataStore.escapeHtml(facility)}. Click <strong>New Payroll Run</strong> to begin.</p></div>`;
    }

    const isEditable = run.status === "Draft" || run.status === "In Preparation";
    const isReview = run.status === "Ready for Review";
    const isPendingApproval = run.status === "Pending Approval";
    const isApproved = run.status === "Approved";
    const isLocked = run.status === "Finalized";
    const user = Auth.getCurrentUser() || {};
    const canExportPayment = !!user.canExportPaymentInstructions;

    const dedCfg = db.deductionConfig;
    const evalRes = this.evaluateRunEntries(run.id);
    const b = this.state.bulk;

    // Filter & Sort in memory without rendering thousands of DOM rows
    const q = (b.search || "").toLowerCase();
    let filtered = evalRes.evaluated.filter(item => {
      const emp = item.emp || {};
      if (b.department !== "All" && emp.department !== b.department) return false;
      if (b.statusFilter === "Exceptions") {
        if (item.status !== "Blocked" && item.status !== "Needs Review") return false;
      } else if (b.statusFilter !== "All" && item.status !== b.statusFilter) return false;
      if (q && !(item.entry.staffId.toLowerCase().includes(q) || (emp.fullName || "").toLowerCase().includes(q) || (emp.department || "").toLowerCase().includes(q))) return false;
      return true;
    });

    filtered.sort((a, c) => {
      let av = "", cv = "";
      if (b.sortBy === "staffId") { av = a.entry.staffId; cv = c.entry.staffId; }
      else if (b.sortBy === "name") { av = (a.emp?.fullName || ""); cv = (c.emp?.fullName || ""); }
      else if (b.sortBy === "netPay") return b.sortDir === "asc" ? a.entry.netPay - c.entry.netPay : c.entry.netPay - a.entry.netPay;
      return b.sortDir === "asc" ? av.localeCompare(cv) : cv.localeCompare(av);
    });

    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / b.pageSize));
    if (b.page > totalPages) b.page = totalPages;
    const startIdx = (b.page - 1) * b.pageSize;
    const pageItems = filtered.slice(startIdx, startIdx + b.pageSize);

    const statusBadgeTone = isLocked ? "hr-badge-green" : (isApproved ? "hr-badge-blue" : "hr-badge-amber");

    let stageActionsHtml = "";
    let stickyPrimaryBtn = "";
    if (isEditable) {
      stageActionsHtml = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.openImportCsvModal('${run.id}')">Import CSV</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.saveDraft('${run.id}')">Save Draft</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.calculateAllEntries('${run.id}')">Calculate All</button>
        ${b.selectedIds.size > 0 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.calculateSelectedEntries('${run.id}')">Calculate Selected (${b.selectedIds.size})</button>` : ""}
      `;
      stickyPrimaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.markReadyForReview('${run.id}')">Continue to Review &rarr;</button>`;
    } else if (isReview) {
      stageActionsHtml = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.returnPayrollForCorrection('${run.id}')">Return for Correction</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.submitForApproval('${run.id}')">Submit for Approval</button>
      `;
      stickyPrimaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.submitForApproval('${run.id}')">Submit for Approval</button>`;
    } else if (isPendingApproval) {
      stageActionsHtml = `
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.returnPayrollForCorrection('${run.id}')">Return for Correction</button>
        ${user.canApprovePayroll ? `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.approvePayrollRun('${run.id}')">Approve Payroll</button>` : `<span class="hr-badge hr-badge-amber">Awaiting Approver</span>`}
      `;
      stickyPrimaryBtn = user.canApprovePayroll
        ? `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.approvePayrollRun('${run.id}')">Approve Payroll</button>`
        : `<span class="hr-badge hr-badge-amber">Pending Authorized Approval</span>`;
    } else if (isApproved) {
      stageActionsHtml = `
        <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.confirmFinalize('${run.id}')">Finalize Payroll</button>
      `;
      stickyPrimaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.confirmFinalize('${run.id}')">Finalize Payroll</button>`;
    } else if (isLocked) {
      stageActionsHtml = `
        <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule._goTab('payslips', '${run.id}');">View Payslips</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.openSupplementaryRunModal('${run.id}')">+ Supplementary Adjustment Run</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.exportPayrollSummaryCsv('${run.id}')">Export Summary</button>
        ${canExportPayment ? `<button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.exportBankPaymentInstructions('${run.id}')">Export Payment Instructions</button>` : ""}
      `;
      stickyPrimaryBtn = `<button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule._goTab('payslips', '${run.id}');">View Payslips</button>`;
    }

    return `
      <div class="hr-banner-notice hr-banner-amber">
        <span>
          <strong>Configurable Prototype Deductions:</strong>
          ${dedCfg.enableDemoDeductions
            ? `Demo Tax (${dedCfg.demoIncomeTaxPercent}%) + Demo SSNIT (${dedCfg.demoSocialSecurityPercent}%) active. Prototype values only, not verified statutory calculations.`
            : "Prototype deductions disabled (0%)."}
        </span>
        ${isLocked ? `<span class="hr-badge hr-badge-green">Finalized Snapshot Locked</span>` : ""}
      </div>

      <!-- 4 COMPACT CLICKABLE SUMMARY CARDS -->
      <div class="hr-kpi-grid">
        <div class="hr-kpi-card" style="cursor:pointer;" onclick="PayrollModule.state.bulk.statusFilter='All'; PayrollModule.state.bulk.page=1; Navigation.refresh();">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Total Employees</span><span class="hr-kpi-icon"><i data-lucide="users"></i></span></div>
          <div class="hr-kpi-value">${evalRes.total}</div>
          <div class="hr-kpi-sub">Net: ${DataStore.formatGHS(run.totalNet)}</div>
        </div>
        <div class="hr-kpi-card" style="cursor:pointer;" onclick="PayrollModule.state.bulk.statusFilter='Ready'; PayrollModule.state.bulk.page=1; Navigation.refresh();">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Ready for Payroll</span><span class="hr-kpi-icon" style="color:#166534; background:#F0FDF4;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="hr-kpi-value" style="color:#166534;">${evalRes.ready}</div>
          <div class="hr-kpi-sub">Validated &amp; eligible</div>
        </div>
        <div class="hr-kpi-card" style="cursor:pointer;" onclick="PayrollModule.state.bulk.statusFilter='Needs Review'; PayrollModule.state.bulk.page=1; Navigation.refresh();">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Needs Review</span><span class="hr-kpi-icon" style="color:#92400E; background:#FFFBEB;"><i data-lucide="alert-triangle"></i></span></div>
          <div class="hr-kpi-value" style="color:#92400E;">${evalRes.review}</div>
          <div class="hr-kpi-sub">Missing attendance / unverified</div>
        </div>
        <div class="hr-kpi-card" style="cursor:pointer;" onclick="PayrollModule.state.bulk.statusFilter='Blocked'; PayrollModule.state.bulk.page=1; Navigation.refresh();">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Blocked</span><span class="hr-kpi-icon" style="color:#991B1B; background:#FEF2F2;"><i data-lucide="x-octagon"></i></span></div>
          <div class="hr-kpi-value" style="color:#991B1B;">${evalRes.blocked}</div>
          <div class="hr-kpi-sub">Must resolve before submission</div>
        </div>
      </div>

      <div class="hr-card" style="padding-bottom:0;">
        <!-- SIMPLIFIED PAYROLL TOOLBAR -->
        <div class="hr-filter-bar" style="justify-content:space-between; border-bottom:1px solid #E5E7EB; padding-bottom:12px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <select class="form-control" style="min-width:240px;" onchange="PayrollModule.state.selectedRunId=this.value; PayrollModule.state.bulk.page=1; PayrollModule.state.bulk.selectedIds.clear(); Navigation.refresh();">
              ${runs.map(r => `<option value="${r.id}" ${r.id === run.id ? 'selected' : ''}>${DataStore.escapeHtml(r.periodLabel)} (${r.id}) — ${r.status}</option>`).join("")}
            </select>
            <span class="hr-badge ${statusBadgeTone}">${DataStore.escapeHtml(run.status)}</span>
            <div style="position:relative;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="var m=document.getElementById('payrollMoreMenu'); if(m) m.style.display=m.style.display==='block'?'none':'block';" aria-label="More Actions">&#8942; More Actions</button>
              <div id="payrollMoreMenu" style="display:none; position:absolute; left:0; top:100%; margin-top:4px; min-width:210px; background:#fff; border:1px solid #E5E7EB; border-radius:8px; box-shadow:0 8px 20px rgba(0,0,0,0.08); z-index:40; padding:4px;">
                <button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.openDepartmentSummaryModal('${run.id}')">Department Summary</button>
                <button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.openPayrollAuditModal('${run.id}')">Audit Trail</button>
                ${isEditable ? `<button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.downloadPayrollTemplate()">Download Template</button>` : ""}
                <button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.exportPayrollSummaryCsv('${run.id}')">Export Summary</button>
                ${isLocked ? `<button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.generateAllPayslips('${run.id}')">Generate All Payslips</button>` : ""}
                ${isLocked && canExportPayment ? `<button type="button" class="btn btn-secondary btn-sm" style="width:100%; justify-content:flex-start; border:none; background:transparent;" onclick="PayrollModule.exportBankPaymentInstructions('${run.id}')">Export Payment Instructions</button>` : ""}
              </div>
            </div>
          </div>

          <div class="hr-actions-row">
            ${stageActionsHtml}
          </div>
        </div>

        <!-- PRIMARY FILTERS ONLY: SEARCH, DEPARTMENT, VALIDATION STATUS -->
        <div class="hr-filter-bar">
          <input type="text" class="form-control" placeholder="Search Employee ID or Name..." value="${DataStore.escapeHtml(b.search)}" oninput="PayrollModule.state.bulk.search=this.value; PayrollModule.state.bulk.page=1; Navigation.refresh();">
          <select class="form-control" onchange="PayrollModule.state.bulk.department=this.value; PayrollModule.state.bulk.page=1; Navigation.refresh();">
            <option value="All">All Departments</option>
            ${db.departments.map(d => `<option ${b.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="PayrollModule.state.bulk.statusFilter=this.value; PayrollModule.state.bulk.page=1; Navigation.refresh();">
            <option value="All" ${b.statusFilter === 'All' ? 'selected' : ''}>All Validation Statuses</option>
            <option value="Exceptions" ${b.statusFilter === 'Exceptions' ? 'selected' : ''}>All Exceptions (Blocked + Needs Review)</option>
            <option value="Ready" ${b.statusFilter === 'Ready' ? 'selected' : ''}>Ready</option>
            <option value="Needs Review" ${b.statusFilter === 'Needs Review' ? 'selected' : ''}>Needs Review</option>
            <option value="Blocked" ${b.statusFilter === 'Blocked' ? 'selected' : ''}>Blocked</option>
          </select>
          <button type="button" class="btn btn-sm ${b.statusFilter === 'Exceptions' || b.statusFilter === 'Blocked' || b.statusFilter === 'Needs Review' ? 'btn-primary' : 'btn-secondary'}" onclick="PayrollModule.state.bulk.statusFilter = (PayrollModule.state.bulk.statusFilter === 'Exceptions' ? 'All' : 'Exceptions'); PayrollModule.state.bulk.page=1; Navigation.refresh();">
            ${b.statusFilter === 'Exceptions' ? 'Showing Exceptions Only (Clear)' : `Exceptions Only (${evalRes.blocked + evalRes.review})`}
          </button>
        </div>

        <!-- SIMPLIFIED EMPLOYEE TABLE -->
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th style="width:32px;"><input type="checkbox" onchange="PayrollModule.togglePageSelection('${run.id}', this.checked)"></th>
                <th class="sortable" onclick="PayrollModule.sortBulk('name')">Employee</th>
                <th>Department</th>
                <th>Compensation Structure</th>
                <th class="text-right">Gross Pay</th>
                <th class="text-right">Deductions</th>
                <th class="sortable text-right" onclick="PayrollModule.sortBulk('netPay')">Net Pay</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length === 0 ? `
                <tr><td colspan="9" class="text-center" style="padding:24px; color:#6B7280;">No payroll entries match the current filters.</td></tr>
              ` : pageItems.map(item => {
                const en = item.entry;
                const emp = item.emp || {};
                const badgeCls = item.status === "Ready" ? "hr-badge-green" : (item.status === "Blocked" ? "hr-badge-red" : "hr-badge-amber");
                const payReady = DataStore.isPaymentReady(emp);
                const checked = b.selectedIds.has(en.id) ? "checked" : "";
                return `
                  <tr>
                    <td><input type="checkbox" ${checked} onchange="PayrollModule.toggleEntrySelection('${en.id}', this.checked)"></td>
                    <td>
                      <strong>${DataStore.escapeHtml(emp.fullName || en.staffId)}</strong>
                      <div class="font-mono" style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(en.staffId)}</div>
                    </td>
                    <td>${DataStore.escapeHtml(emp.department || "—")}</td>
                    <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(en.compType)}</span></td>
                    <td class="font-mono text-right">${DataStore.formatGHS(en.grossPay)}</td>
                    <td class="font-mono text-right">${DataStore.formatGHS(en.deductions)}</td>
                    <td class="font-mono font-semibold text-right" style="color:#166534;">${DataStore.formatGHS(en.netPay)}</td>
                    <td>
                      <span class="hr-badge ${badgeCls}" title="${DataStore.escapeHtml(item.reasons.join('; '))}">${DataStore.escapeHtml(item.status)}</span>
                      <span class="hr-badge ${payReady.ready ? 'hr-badge-green' : 'hr-badge-amber'}" style="font-size:10px; margin-left:3px;" title="${DataStore.escapeHtml(payReady.reason)}">${payReady.ready ? "Bank Ready" : "Not Bank Ready"}</span>
                      ${item.reasons.length ? `<div style="font-size:10.5px; color:#6B7280; margin-top:2px;">${DataStore.escapeHtml(item.reasons[0])}</div>` : ""}
                    </td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.openEntryReviewDrawer('${en.id}')">${isEditable ? "Review / Edit" : "View Details"}</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <!-- TABLE FOOTER WITH ROWS-PER-PAGE & PAGINATION -->
        <div class="hr-pagination" style="padding:10px 14px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <span>Showing ${totalFiltered === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + b.pageSize, totalFiltered)} of ${totalFiltered} (Run Total: ${evalRes.total})</span>
            <select class="form-control" style="width:auto; padding:3px 8px;" onchange="PayrollModule.state.bulk.pageSize=Number(this.value); PayrollModule.state.bulk.page=1; Navigation.refresh();">
              ${[25, 50, 100].map(sz => `<option value="${sz}" ${b.pageSize === sz ? 'selected' : ''}>${sz} / page</option>`).join("")}
            </select>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-secondary btn-sm" ${b.page <= 1 ? 'disabled' : ''} onclick="PayrollModule.state.bulk.page--; Navigation.refresh();">Previous</button>
            <span style="padding:4px 8px;">Page ${b.page} of ${totalPages}</span>
            <button type="button" class="btn btn-secondary btn-sm" ${b.page >= totalPages ? 'disabled' : ''} onclick="PayrollModule.state.bulk.page++; Navigation.refresh();">Next</button>
          </div>
        </div>

        <!-- STICKY BOTTOM ACTION BAR -->
        <div style="position:sticky; bottom:0; z-index:20; background:#FFFFFF; border-top:1px solid #E5E7EB; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; gap:20px; flex-wrap:wrap; font-size:13px;">
            <div><span style="color:#6B7280;">Total Gross Pay:</span> <strong class="font-mono">${DataStore.formatGHS(run.totalGross)}</strong></div>
            <div><span style="color:#6B7280;">Total Deductions:</span> <strong class="font-mono">${DataStore.formatGHS(run.totalDeductions)}</strong></div>
            <div><span style="color:#6B7280;">Total Net Pay:</span> <strong class="font-mono" style="color:#166534;">${DataStore.formatGHS(run.totalNet)}</strong></div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            ${stickyPrimaryBtn}
          </div>
        </div>
      </div>
    `;
  },

  sortBulk(col) {
    const b = this.state.bulk;
    if (b.sortBy === col) b.sortDir = b.sortDir === "asc" ? "desc" : "asc";
    else { b.sortBy = col; b.sortDir = "asc"; }
    Navigation.refresh();
  },

  toggleEntrySelection(entryId, checked) {
    if (checked) this.state.bulk.selectedIds.add(entryId);
    else this.state.bulk.selectedIds.delete(entryId);
    Navigation.refresh();
  },

  togglePageSelection(runId, checked) {
    const db = DataStore.get();
    const b = this.state.bulk;
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    const startIdx = (b.page - 1) * b.pageSize;
    entries.slice(startIdx, startIdx + b.pageSize).forEach(e => {
      if (checked) b.selectedIds.add(e.id);
      else b.selectedIds.delete(e.id);
    });
    Navigation.refresh();
  },

  openEntryReviewDrawer(entryId) {
    const db = DataStore.get();
    const en = db.payrollEntries.find(e => e.id === entryId);
    if (!en) return;
    const emp = db.staffRecords.find(s => s.id === en.staffId) || {};
    const run = db.payrollRuns.find(r => r.id === en.runId) || {};
    const isEditableStage = run.status === "Draft" || run.status === "In Preparation";
    const isLocked = run.status === "Finalized" || en.lockedSnapshot || !isEditableStage;
    const ct = en.compType === "Combination" ? "Combination Compensation" : en.compType;
    const isCombo = ct === "Combination Compensation";
    const canBase = ct === "Fixed Monthly Salary" || ct === "Monthly Salary + Bonus" || isCombo;
    const canRetainer = ct === "Fixed Retainer" || isCombo;
    const canHours = ct === "Per-Hour Fee" || isCombo;
    const canPatients = ct === "Per-Patient Fee" || isCombo;
    const canConsults = ct === "Per-Consultation Fee" || isCombo;
    const canProcs = ct === "Per-Procedure Fee" || isCombo;
    const canRevShare = ct === "Revenue Sharing" || isCombo;

    App.openDrawer("Payroll Entry Review", `${emp.fullName || en.staffId} (${en.staffId})`, `
      <div class="hr-kv-grid" style="margin-bottom:14px;">
        <div class="hr-kv-item"><label>Payroll Run</label><div class="font-mono">${DataStore.escapeHtml(en.runId)}</div></div>
        <div class="hr-kv-item"><label>Compensation Type</label><div>${DataStore.escapeHtml(ct)}</div></div>
        <div class="hr-kv-item"><label>Gross Pay</label><div class="font-mono">${DataStore.formatGHS(en.grossPay)}</div></div>
        <div class="hr-kv-item"><label>Net Pay</label><div class="font-mono" style="color:#166534;">${DataStore.formatGHS(en.netPay)}</div></div>
      </div>

      <form id="entryEditForm" onsubmit="PayrollModule.saveEntryDrawer(event, '${en.id}')">
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Base Salary (GHS)</label><input type="number" step="0.01" min="0" id="edBase" class="form-control" value="${en.baseSalary}" ${isLocked || !canBase ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Fixed Retainer (GHS)</label><input type="number" step="0.01" min="0" id="edRetainer" class="form-control" value="${en.retainerAmount != null ? en.retainerAmount : (emp.compensation?.retainerAmount || 0)}" ${isLocked || !canRetainer ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Approved Hours</label><input type="number" step="0.5" min="0" id="edHours" class="form-control" value="${en.hours}" ${isLocked || !canHours ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Eligible Patients</label><input type="number" step="1" min="0" id="edPatients" class="form-control" value="${en.patients}" ${isLocked || !canPatients ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Eligible Consultations</label><input type="number" step="1" min="0" id="edConsults" class="form-control" value="${en.consultations}" ${isLocked || !canConsults ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Eligible Procedures</label><input type="number" step="1" min="0" id="edProcs" class="form-control" value="${en.procedures || 0}" ${isLocked || !canProcs ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Eligible Revenue Base (GHS)</label><input type="number" step="0.01" min="0" id="edRevenue" class="form-control" value="${en.eligibleRevenue || 0}" ${isLocked || !canRevShare ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Bonus (GHS)</label><input type="number" step="0.01" min="0" id="edBonus" class="form-control" value="${en.bonus}" ${isLocked ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Other Earnings (GHS)</label><input type="number" step="0.01" min="0" id="edOther" class="form-control" value="${en.otherEarnings}" ${isLocked ? "disabled" : ""}></div>
          <div class="hr-auth-field"><label>Additional Authorized Deductions (GHS)</label><input type="number" step="0.01" min="0" id="edExtraDed" class="form-control" value="${en.extraDeductions || 0}" ${isLocked ? "disabled" : ""}></div>
        </div>
        ${!isLocked ? `<button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px;">Recalculate &amp; Save Entry</button>` : ""}
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`);
  },

  saveEntryDrawer(e, entryId) {
    e.preventDefault();
    const db = DataStore.get();
    const en = db.payrollEntries.find(x => x.id === entryId);
    if (!en || en.lockedSnapshot) return;
    const fields = {
      baseSalary: Number(document.getElementById("edBase").value) || 0,
      retainerAmount: Number(document.getElementById("edRetainer")?.value || 0),
      hours: Number(document.getElementById("edHours").value) || 0,
      patients: Number(document.getElementById("edPatients").value) || 0,
      consultations: Number(document.getElementById("edConsults").value) || 0,
      procedures: Number(document.getElementById("edProcs")?.value || 0),
      eligibleRevenue: Number(document.getElementById("edRevenue")?.value || 0),
      bonus: Number(document.getElementById("edBonus").value) || 0,
      otherEarnings: Number(document.getElementById("edOther").value) || 0,
      extraDeductions: Number(document.getElementById("edExtraDed").value) || 0
    };
    if (Object.values(fields).some(v => isNaN(v) || v < 0)) {
      App.showToast("Invalid Payroll Input", "Payroll earnings, counts, and deductions cannot be negative.", "error");
      return;
    }
    Object.assign(en, fields);

    this.calculateBatchEntries([en]);
    this.recomputeRunTotals(en.runId);
    const run = db.payrollRuns.find(r => r.id === en.runId);
    this._invalidateApprovalIfNeeded(run, `Updated entry ${en.staffId}`);
    DataStore.save();
    App.closeDrawer();
    App.showToast("Entry Updated", "Payroll entry recalculated.", "success");
    Navigation.refresh();
  },

  // =========================================================================
  // BATCH / BULK CALCULATION (ZERO LOCALSTORAGE WRITES INSIDE LOOP)
  // =========================================================================
  calculateBatchEntries(entries) {
    const db = DataStore.get();
    const staffMap = this.buildStaffIndex();
    const dedCfg = db.deductionConfig;

    for (let i = 0; i < entries.length; i++) {
      const en = entries[i];
      if (en.lockedSnapshot) continue;
      const emp = staffMap.get(en.staffId);
      const calc = DataStore.computeCompensation(emp ? emp.compensation : { type: en.compType }, {
        baseSalary: en.baseSalary,
        retainerAmount: en.retainerAmount,
        hours: en.hours,
        patients: en.patients,
        consultations: en.consultations,
        procedures: en.procedures,
        eligibleRevenue: en.eligibleRevenue,
        bonus: en.bonus,
        otherEarnings: en.otherEarnings
      }, dedCfg);

      const extraDedP = DataStore.toPesewas(en.extraDeductions || 0);
      const totalDedP = DataStore.toPesewas(calc.deductions) + extraDedP;
      const grossP = DataStore.toPesewas(calc.grossPay);

      en.grossPay = calc.grossPay;
      en.deductions = DataStore.fromPesewas(totalDedP);
      en.netPay = DataStore.fromPesewas(Math.max(0, grossP - totalDedP));
      en.validated = totalDedP <= grossP;
    }
  },

  calculateAllEntries(runId) {
    const db = DataStore.get();
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    const t0 = Date.now();
    this.calculateBatchEntries(entries);
    this.recomputeRunTotals(runId);
    DataStore.save(); // Single write after batch loop
    const elapsedMs = Date.now() - t0;
    DataStore.logAudit("Payroll", "Bulk Calculate All", `Calculated ${entries.length} entries for ${runId} in ${elapsedMs}ms`);
    App.showToast("Calculation Complete", `Calculated all ${entries.length} employees in ${elapsedMs}ms.`, "success");
    Navigation.refresh();
    return { count: entries.length, elapsedMs };
  },

  calculateSelectedEntries(runId) {
    const db = DataStore.get();
    const sel = this.state.bulk.selectedIds;
    if (!sel.size) {
      App.showToast("None Selected", "Select one or more employees to calculate.", "warning");
      return 0;
    }
    const entries = db.payrollEntries.filter(e => e.runId === runId && sel.has(e.id));
    this.calculateBatchEntries(entries);
    this.recomputeRunTotals(runId);
    DataStore.save();
    App.showToast("Selected Calculated", `Recalculated ${entries.length} selected employees.`, "success");
    Navigation.refresh();
    return entries.length;
  },

  updateEntry(entryId, field, rawVal) {
    const db = DataStore.get();
    const en = db.payrollEntries.find(e => e.id === entryId);
    if (!en || en.lockedSnapshot) return;
    const val = Number(rawVal);
    if (isNaN(val) || val < 0) {
      en.validated = false;
      App.showToast("Invalid Input", "Payroll inputs cannot be negative.", "error");
      Navigation.refresh();
      return;
    }
    en[field] = val;
    this.calculateBatchEntries([en]);
    this.recomputeRunTotals(en.runId);
    const run = db.payrollRuns.find(r => r.id === en.runId);
    this._invalidateApprovalIfNeeded(run, `Updated entry ${en.staffId}`);
    DataStore.save();
    Navigation.refresh();
  },

  recomputeRunTotals(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run) return;
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    let gP = 0, dP = 0, nP = 0;
    for (let i = 0; i < entries.length; i++) {
      gP += DataStore.toPesewas(entries[i].grossPay);
      dP += DataStore.toPesewas(entries[i].deductions);
      nP += DataStore.toPesewas(entries[i].netPay);
    }
    run.employeeCount = entries.length;
    run.totalGross = DataStore.fromPesewas(gP);
    run.totalDeductions = DataStore.fromPesewas(dP);
    run.totalNet = DataStore.fromPesewas(nP);
  },

  // =========================================================================
  // BULK CSV TEMPLATE & IMPORT WITH PREVIEW
  // =========================================================================
  downloadPayrollTemplate() {
    const headers = "Employee ID,Bonus,Approved Working Hours,Eligible Patient Count,Eligible Consultation Count,Other Earnings,Authorized Additional Deductions";
    const db = DataStore.get();
    const fac = DataStore.getActiveFacility();
    const sample = db.staffRecords.filter(s => s.facility === fac).slice(0, 3).map(s => `${s.id},${s.compensation?.defaultBonus || 0},0,0,0,${s.compensation?.otherEarnings || 0},0`);
    const csv = [headers, ...sample].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "medora_payroll_import_template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  openImportCsvModal(runId) {
    App.openModal("Import Payroll Inputs (CSV)", `
      <p style="margin-bottom:10px; font-size:12.5px;">Upload a CSV matching the Payroll Template (<code>Employee ID,Bonus,Approved Working Hours,Eligible Patient Count,Eligible Consultation Count,Other Earnings,Authorized Additional Deductions</code>).</p>
      <input type="file" id="csvImportFile" class="form-control" accept=".csv,text/csv">
      <div id="csvImportPreview" style="margin-top:12px;"></div>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-secondary" onclick="PayrollModule.previewCsvFile('${runId}')">Preview &amp; Validate</button>
      <button type="button" id="applyCsvBtn" class="btn btn-primary" disabled onclick="PayrollModule.applyPendingCsvImport('${runId}')">Apply Valid Rows</button>
    `);
  },

  previewCsvFile(runId) {
    const inp = document.getElementById("csvImportFile");
    const file = inp && inp.files && inp.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = this.parsePayrollCsv(String(reader.result || ""), runId);
      this._pendingImport = res.validRows;
      const prev = document.getElementById("csvImportPreview");
      prev.innerHTML = `
        <div class="hr-banner-notice ${res.errors.length ? 'hr-banner-amber' : 'hr-banner-neutral'}">
          <span><strong>${res.validRows.length} valid row(s)</strong> ready to import &bull; <strong>${res.errors.length} validation error(s)</strong>.</span>
        </div>
        ${res.errors.length ? `<ul style="max-height:140px; overflow:auto; font-size:12px; color:#991B1B; margin-left:18px;">${res.errors.map(e => `<li>${DataStore.escapeHtml(e)}</li>`).join("")}</ul>` : ""}
      `;
      const btn = document.getElementById("applyCsvBtn");
      if (btn) btn.disabled = res.validRows.length === 0;
    };
    reader.readAsText(file);
  },

  parsePayrollCsv(csvText, runId) {
    const db = DataStore.get();
    const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const validRows = [];
    const errors = [];
    if (lines.length < 2) {
      errors.push("CSV must contain a header row and at least one data row.");
      return { validRows, errors };
    }
    const header = lines[0].split(",").map(h => h.trim().toLowerCase());
    if (!header[0].includes("employee")) {
      errors.push("Invalid CSV header: first column must be 'Employee ID'.");
      return { validRows, errors };
    }

    const runEntriesByStaff = new Map();
    db.payrollEntries.filter(e => e.runId === runId).forEach(e => runEntriesByStaff.set(e.staffId, e));
    const seenIds = new Set();

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map(c => c.trim());
      const staffId = cols[0];
      if (!staffId) { errors.push(`Row ${i + 1}: Missing Employee ID.`); continue; }
      if (seenIds.has(staffId)) { errors.push(`Row ${i + 1}: Duplicate Employee ID '${staffId}'.`); continue; }
      seenIds.add(staffId);

      const en = runEntriesByStaff.get(staffId);
      if (!en) { errors.push(`Row ${i + 1}: Unknown or excluded Employee ID '${staffId}' for run ${runId}.`); continue; }

      const nums = cols.slice(1, 7).map(v => Number(v || 0));
      if (nums.some(n => isNaN(n) || n < 0)) {
        errors.push(`Row ${i + 1} (${staffId}): Negative or non-numeric values are invalid.`);
        continue;
      }

      validRows.push({
        staffId,
        bonus: nums[0],
        hours: nums[1],
        patients: nums[2],
        consultations: nums[3],
        otherEarnings: nums[4],
        extraDeductions: nums[5]
      });
    }
    return { validRows, errors };
  },

  applyPendingCsvImport(runId) {
    if (!this._pendingImport || !this._pendingImport.length) return;
    this.applyPayrollImport(runId, this._pendingImport);
    this._pendingImport = null;
    App.closeModal();
    App.showToast("CSV Imported", "Payroll inputs updated and recalculated.", "success");
    Navigation.refresh();
  },

  applyPayrollImport(runId, validRows) {
    const db = DataStore.get();
    const map = new Map();
    db.payrollEntries.filter(e => e.runId === runId).forEach(e => map.set(e.staffId, e));
    const updated = [];
    validRows.forEach(r => {
      const en = map.get(r.staffId);
      if (!en || en.lockedSnapshot) return;
      en.bonus = r.bonus;
      en.hours = r.hours;
      en.patients = r.patients;
      en.consultations = r.consultations;
      en.otherEarnings = r.otherEarnings;
      en.extraDeductions = r.extraDeductions;
      updated.push(en);
    });
    this.calculateBatchEntries(updated);
    this.recomputeRunTotals(runId);
    DataStore.save();
    DataStore.logAudit("Payroll", "Bulk CSV Import", `Imported ${updated.length} row(s) into ${runId}`);
    return updated.length;
  },

  // =========================================================================
  // GOVERNANCE, FINALIZATION & SUMMARIES
  // =========================================================================
  _invalidateApprovalIfNeeded(run, reason) {
    if (!run || run.status === "Finalized") return;
    if (run.status === "Approved" || run.status === "Pending Approval") {
      run.status = "In Preparation";
      delete run.approvedBy;
      DataStore.logAudit("Payroll", "Approval Invalidated", `${run.id}: ${reason}. Re-review required.`);
      App.showToast("Approval Invalidated", `Changes after approval returned ${run.id} to In Preparation for re-review.`, "warning");
    }
  },

  markReadyForReview(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run || run.status === "Finalized") return false;
    const evalRes = this.evaluateRunEntries(runId);
    if (evalRes.blocked > 0) {
      App.showToast("Cannot Continue to Review", `${evalRes.blocked} blocked entry(s) must be fixed first.`, "error");
      return false;
    }
    run.status = "Ready for Review";
    DataStore.save();
    DataStore.logAudit("Payroll", "Ready for Review", `Moved ${runId} to Ready for Review`);
    App.showToast("Ready for Review", `${runId} is ready for final review and submission.`, "success");
    Navigation.refresh();
    return true;
  },

  saveDraft(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (run && run.status === "Draft") run.status = "In Preparation";
    DataStore.save();
    DataStore.logAudit("Payroll", "Saved Payroll Draft", `Saved draft ${runId}`);
    App.showToast("Draft Saved", `Payroll run ${runId} persisted to LocalStorage.`, "success");
    Navigation.refresh();
  },

  submitForApproval(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run || run.status === "Finalized") return false;
    const evalRes = this.evaluateRunEntries(runId);
    if (evalRes.blocked > 0) {
      App.showToast("Cannot Submit", `${evalRes.blocked} blocked entry(s) must be resolved first.`, "error");
      return false;
    }
    run.status = "Pending Approval";
    run.submittedBy = Auth.getCurrentUser().name;
    DataStore.save();
    DataStore.logAudit("Payroll", "Submitted Payroll for Approval", `Submitted ${runId} for approval`);
    App.showToast("Submitted for Approval", `${runId} routed to Payroll Approver.`, "info");
    Navigation.refresh();
    return true;
  },

  approvePayrollRun(runId) {
    const user = Auth.getCurrentUser();
    if (!user || !user.canApprovePayroll) {
      App.showToast("Access Denied", "Only an authorized Payroll Approver or Medical Director can approve payroll.", "error");
      return false;
    }
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run || run.status === "Finalized") return false;
    if (run.status !== "Pending Approval") {
      App.showToast("Invalid Stage", "Payroll run must be in Pending Approval before approval.", "error");
      return false;
    }
    const evalRes = this.evaluateRunEntries(runId);
    if (evalRes.blocked > 0) {
      App.showToast("Approval Blocked", `${evalRes.blocked} blocked entry(s) (including any unreviewed self-compensation changes) must be resolved.`, "error");
      return false;
    }
    run.status = "Approved";
    run.approvedBy = user.name;
    DataStore.save();
    DataStore.logAudit("Payroll", "Approved Payroll Run", `${user.name} approved ${runId}`);
    App.showToast("Payroll Approved", `${runId} approved and ready for finalization.`, "success");
    Navigation.refresh();
    return true;
  },

  returnPayrollForCorrection(runId) {
    const run = DataStore.get().payrollRuns.find(r => r.id === runId);
    if (!run || run.status === "Finalized") return false;
    run.status = "In Preparation";
    delete run.approvedBy;
    DataStore.save();
    DataStore.logAudit("Payroll", "Returned Payroll for Correction", `Returned ${runId} to In Preparation`);
    App.showToast("Returned for Correction", `${runId} returned to preparation.`, "info");
    Navigation.refresh();
    return true;
  },

  openPayrollAuditModal(runId) {
    const logs = (DataStore.get().auditLogs || []).filter(a => a.category === "Payroll" || (a.details || "").includes(runId));
    App.openModal(`Payroll Audit Trail — ${runId}`, `
      <div class="hr-table-wrap">
        <table class="hr-table">
          <thead><tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead>
          <tbody>
            ${logs.slice(0, 20).map(a => `<tr><td class="font-mono">${DataStore.escapeHtml(a.timestamp)}</td><td>${DataStore.escapeHtml(a.actor)}</td><td><strong>${DataStore.escapeHtml(a.action)}</strong></td><td>${DataStore.escapeHtml(a.details)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  openSupplementaryRunModal(baseRunId) {
    const db = DataStore.get();
    const baseRun = db.payrollRuns.find(r => r.id === baseRunId);
    if (!baseRun) return;
    const baseEntries = db.payrollEntries.filter(e => e.runId === baseRunId);
    const staffMap = this.buildStaffIndex();
    App.openModal(
      `Supplementary Adjustment Run — Linked to ${baseRun.id}`,
      `<div style="font-size:13px; line-height:1.55;">
        <div class="hr-banner-notice hr-banner-neutral" style="margin-bottom:12px;">
          <span><strong>Immutable Snapshot Policy:</strong> Finalized run <code>${DataStore.escapeHtml(baseRun.id)}</code> remains permanently locked. Adjustments create a separate linked draft run (<code>ADJ-${DataStore.escapeHtml(baseRun.period)}</code>).</span>
        </div>
        <form id="suppRunForm" onsubmit="PayrollModule.createSupplementaryAdjustmentRun(event, '${baseRun.id}')">
          <div class="hr-auth-field">
            <label>Adjustment Reason *</label>
            <input type="text" id="suppReason" class="form-control" required placeholder="e.g., Missed overtime shift / Retroactive procedural fee">
          </div>
          <div class="hr-auth-field">
            <label>Select Employee to Adjust *</label>
            <select id="suppStaffId" class="form-control" required>
              ${baseEntries.slice(0, 150).map(e => {
                const emp = staffMap.get(e.staffId) || {};
                return `<option value="${e.staffId}">${DataStore.escapeHtml(emp.fullName || e.staffId)} (${e.staffId} — ${DataStore.escapeHtml(emp.department || '')})</option>`;
              }).join("")}
            </select>
          </div>
          <div class="hr-kv-grid">
            <div class="hr-auth-field"><label>Bonus / Arrears Adjustment (GHS)</label><input type="number" step="0.01" min="0" id="suppBonus" class="form-control" value="250"></div>
            <div class="hr-auth-field"><label>Additional Hours</label><input type="number" step="0.5" min="0" id="suppHours" class="form-control" value="0"></div>
          </div>
        </form>
      </div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="submit" form="suppRunForm" class="btn btn-primary">Create Linked Adjustment Draft</button>`
    );
  },

  createSupplementaryAdjustmentRun(e, baseRunId) {
    e.preventDefault();
    const db = DataStore.get();
    const baseRun = db.payrollRuns.find(r => r.id === baseRunId);
    if (!baseRun) return;
    const reason = (document.getElementById("suppReason")?.value || "").trim();
    const staffId = document.getElementById("suppStaffId")?.value || "";
    const bonus = Math.max(0, Number(document.getElementById("suppBonus")?.value || 0));
    const hours = Math.max(0, Number(document.getElementById("suppHours")?.value || 0));
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;

    const adjCount = db.payrollRuns.filter(r => r.linkedBaseRunId === baseRun.id).length + 1;
    const adjId = `${baseRun.id}-ADJ${adjCount}`;
    const adjEntry = {
      id: DataStore.uid("PE"),
      runId: adjId,
      staffId: emp.id,
      compType: emp.compensation?.type || "Monthly Salary + Bonus",
      baseSalary: 0,
      retainerAmount: 0,
      hours,
      patients: 0,
      consultations: 0,
      procedures: 0,
      eligibleRevenue: 0,
      bonus,
      otherEarnings: 0,
      extraDeductions: 0,
      deductions: 0,
      grossPay: 0,
      netPay: 0,
      validated: true,
      lockedSnapshot: false,
      adjustmentReason: reason
    };
    this.calculateBatchEntries([adjEntry]);
    db.payrollEntries.push(adjEntry);
    db.payrollRuns.unshift({
      id: adjId,
      period: `${baseRun.period}-ADJ${adjCount}`,
      periodLabel: `${baseRun.periodLabel} (Adj #${adjCount})`,
      facility: baseRun.facility,
      mode: "Supplementary Adjustment",
      linkedBaseRunId: baseRun.id,
      adjustmentReason: reason,
      status: "Draft",
      createdDate: DataStore.TODAY,
      finalizedDate: "",
      finalizedBy: "",
      employeeCount: 1,
      totalGross: adjEntry.grossPay,
      totalDeductions: adjEntry.deductions,
      totalNet: adjEntry.netPay
    });
    DataStore.save();
    DataStore.logAudit("Payroll", "Created Supplementary Adjustment Run", `${adjId} linked to ${baseRun.id} for ${emp.id}: ${reason}`);
    App.closeModal();
    this.state.selectedRunId = adjId;
    App.showToast("Adjustment Draft Created", `Linked adjustment run ${adjId} opened (${baseRun.id} remains locked).`, "success");
    Navigation.refresh();
  },

  confirmFinalize(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run) return;
    if (run.status === "Finalized") {
      App.showToast("Already Finalized", "Duplicate payroll finalization is blocked.", "warning");
      return;
    }
    if (run.status !== "Approved") {
      App.showToast("Approval Required", "Payroll must be submitted and approved before finalizing.", "error");
      return;
    }
    const evalRes = this.evaluateRunEntries(runId);
    if (evalRes.blocked > 0) {
      App.showToast("Finalization Blocked", `${evalRes.blocked} blocked payroll entry(s) must be resolved before finalization.`, "error");
      return;
    }

    App.openModal("Confirm Payroll Finalization", `
      <p style="margin-bottom:10px;">You are about to finalize <strong>${DataStore.escapeHtml(run.periodLabel)} (${run.id})</strong> for <strong>${DataStore.escapeHtml(run.facility)}</strong>.</p>
      <ul style="margin-left:18px; margin-bottom:12px; font-size:12.5px; color:#374151;">
        <li>Employees: <strong>${run.employeeCount}</strong> (${evalRes.ready} Ready, ${evalRes.review} Needs Review)</li>
        <li>Total Net Pay: <strong>${DataStore.formatGHS(run.totalNet)}</strong></li>
        <li>Calculation will be locked permanently; bank payment is not performed by this prototype.</li>
      </ul>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="PayrollModule.finalizeRun('${run.id}')">Confirm &amp; Finalize</button>
    `);
  },

  finalizeRun(runId) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run || run.status === "Finalized") return false;
    if (run.status !== "Approved") {
      App.showToast("Approval Required", `Cannot finalize payroll run in '${run.status}' status. Payroll must be Approved first.`, "error");
      return false;
    }
    const evalRes = this.evaluateRunEntries(runId);
    if (evalRes.blocked > 0) {
      App.showToast("Finalization Blocked", `${evalRes.blocked} blocked entry(s) prevent finalization.`, "error");
      return false;
    }

    run.status = "Finalized";
    run.finalizedDate = DataStore.TODAY;
    run.finalizedBy = Auth.getCurrentUser().name;

    this.generateAllPayslips(runId, false);
    DataStore.save();
    DataStore.logAudit("Payroll", "Finalized Payroll Run", `Finalized ${run.id} (${DataStore.formatGHS(run.totalNet)})`);
    App.closeModal();
    App.showToast("Payroll Finalized", `Snapshot locked and payslips generated for ${run.employeeCount} employees.`, "success");
    this._goTab("payslips", run.id);
    return true;
  },

  generateAllPayslips(runId, notify = true) {
    const db = DataStore.get();
    const run = db.payrollRuns.find(r => r.id === runId);
    if (!run) return 0;
    const isFinalizedRun = run.status === "Finalized" || run.status === "Locked" || run.status === "Paid";
    if (!isFinalizedRun) {
      if (notify && window.App) App.showToast("Run Not Finalized", "Finalize or lock the payroll run before generating employee payslips.", "warning");
      return 0;
    }
    const staffMap = this.buildStaffIndex();
    const existingKeys = new Set(db.payslips.filter(p => p.runId === runId).map(p => p.staffId));
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    let created = 0;

    for (let i = 0; i < entries.length; i++) {
      const en = entries[i];
      en.lockedSnapshot = true;
      if (existingKeys.has(en.staffId)) continue;
      const emp = staffMap.get(en.staffId) || {};
      const earnings = [];
      if (en.baseSalary > 0) earnings.push({ label: "Base Salary", amount: en.baseSalary });
      if ((en.retainerAmount || 0) > 0 && ((emp.compensation?.type) === "Fixed Retainer")) earnings.push({ label: "Fixed Retainer Fee", amount: en.retainerAmount });
      if (en.hours > 0) earnings.push({ label: `Approved Hours (${en.hours}h)`, amount: DataStore.fromPesewas(Math.round(en.hours * DataStore.toPesewas(emp.compensation?.perHourRate || 0))) });
      if (en.patients > 0) earnings.push({ label: `Per-Patient Fees (${en.patients})`, amount: DataStore.fromPesewas(Math.round(en.patients * DataStore.toPesewas(emp.compensation?.perPatientRate || 0))) });
      if (en.consultations > 0) earnings.push({ label: `Consultation Fees (${en.consultations})`, amount: DataStore.fromPesewas(Math.round(en.consultations * DataStore.toPesewas(emp.compensation?.perConsultationRate || 0))) });
      if ((en.procedures || 0) > 0) earnings.push({ label: `Procedure Fees (${en.procedures})`, amount: DataStore.fromPesewas(Math.round(en.procedures * DataStore.toPesewas(emp.compensation?.perProcedureRate || 0))) });
      if ((en.eligibleRevenue || 0) > 0 && (emp.compensation?.revenueSharePct || 0) > 0) earnings.push({ label: `Revenue Share (${emp.compensation.revenueSharePct}%)`, amount: DataStore.fromPesewas(Math.round(DataStore.toPesewas(en.eligibleRevenue) * (emp.compensation.revenueSharePct / 100))) });
      if (en.bonus > 0) earnings.push({ label: "Bonus", amount: en.bonus });
      if (en.otherEarnings > 0) earnings.push({ label: "Other Earnings", amount: en.otherEarnings });

      const ps = {
        id: `PSL-${run.period.replace("-", "")}-${en.staffId.replace("EMP-", "")}`,
        runId,
        staffId: en.staffId,
        staffName: emp.fullName || en.staffId,
        facility: run.facility,
        periodLabel: run.periodLabel,
        compType: en.compType,
        earnings,
        deductions: [{ label: "Configured Prototype Deductions", amount: en.deductions }],
        grossPay: en.grossPay,
        totalDeductions: en.deductions,
        netPay: en.netPay,
        generatedAt: DataStore.TODAY
      };
      db.payslips.unshift(ps);
      const isFinalizedRun = run.status === "Finalized" || run.status === "Locked" || run.status === "Paid";
      if (window.MedoraBridge && isFinalizedRun) {
        const savedSlip = window.MedoraBridge.upsert("payslips", Object.assign({}, ps, { status: run.status }), "hr-payroll");
        if (savedSlip) {
          window.MedoraBridge.notify({ title: `Payslip Available: ${ps.periodLabel}`, targetPortal: "employee", staffId: ps.staffId, recordId: ps.id, sourcePortal: "hr-payroll" });
        }
      }
      created++;
    }

    if (notify) {
      DataStore.save();
      App.showToast("Payslips Generated", `Generated ${created} payslip(s) for ${runId}.`, "success");
    }
    return created;
  },

  downloadSelectedPayslips(runId) {
    const db = DataStore.get();
    const sel = this.state.bulk.selectedIds;
    const targetStaff = new Set(
      db.payrollEntries.filter(e => e.runId === runId && (sel.size === 0 || sel.has(e.id))).map(e => e.staffId)
    );
    const slips = db.payslips.filter(p => p.runId === runId && targetStaff.has(p.staffId));
    if (!slips.length) {
      App.showToast("No Payslips", "No finalized payslips found for selection.", "warning");
      return;
    }
    slips.slice(0, 10).forEach(p => this.downloadPayslipPdf(p.id));
    if (slips.length > 10) {
      App.showToast("Batch Download", `Downloaded first 10 of ${slips.length} selected payslips.`, "info");
    }
  },

  exportPayrollSummaryCsv(runId) {
    const db = DataStore.get();
    const staffMap = this.buildStaffIndex();
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    const lines = [
      "Employee ID,Employee Name,Department,Compensation Structure,Gross Pay (GHS),Deductions (GHS),Net Pay (GHS)",
      ...entries.map(en => {
        const emp = staffMap.get(en.staffId) || {};
        return `"${en.staffId}","${emp.fullName || en.staffId}","${emp.department || ''}","${en.compType}",${en.grossPay},${en.deductions},${en.netPay}`;
      })
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${runId}_payroll_summary.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  getPaymentInstructionData(runId) {
    const currentUser = (window.Auth && Auth.getCurrentUser()) || null;
    if (!currentUser || !currentUser.canExportPaymentInstructions) {
      return { ok: false, error: "Unauthorized: only authorized finance/payroll staff can export payment instructions." };
    }
    const db = DataStore.get();
    const staffMap = this.buildStaffIndex();
    const entries = db.payrollEntries.filter(e => e.runId === runId);
    const readyRows = [];
    const excludedRows = [];

    entries.forEach(en => {
      const emp = staffMap.get(en.staffId);
      const pr = DataStore.isPaymentReady(emp);
      if (pr.ready && en.validated) {
        const pd = emp.paymentDetails;
        readyRows.push({
          staffId: en.staffId,
          fullName: emp.fullName,
          method: pd.method,
          accountHolder: pd.accountHolderName,
          institution: pd.method === "Bank Transfer" ? `${pd.bankName} (${pd.bankCode || 'N/A'})` : (pd.momoProvider || "Voucher"),
          accountOrMobile: pd.method === "Bank Transfer" ? pd.accountNumber : (pd.momoNumber || "N/A"),
          netPay: en.netPay
        });
      } else {
        excludedRows.push({ staffId: en.staffId, fullName: emp ? emp.fullName : en.staffId, reason: pr.reason });
      }
    });

    return { ok: true, readyRows, excludedRows };
  },

  exportBankPaymentInstructions(runId) {
    const res = this.getPaymentInstructionData(runId);
    if (!res.ok) {
      DataStore.logAudit("Security", "Blocked Payment Export", `Unauthorized payment instruction export on ${runId}`);
      App.showToast("Access Denied", res.error, "error");
      return false;
    }
    const lines = [
      "Employee ID,Employee Name,Payment Method,Account Holder,Bank / Provider,Account / Mobile Number,Net Pay (GHS),Instruction Note",
      ...res.readyRows.map(r => `"${r.staffId}","${r.fullName}","${r.method}","${r.accountHolder}","${r.institution}","${r.accountOrMobile}",${r.netPay},"Prototype Payment Instruction Only (Not Transferred)"`)
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${runId}_payment_instructions_prototype.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    DataStore.logAudit("Payroll", "Exported Payment Instructions", `Exported ${res.readyRows.length} verified payment instructions (${res.excludedRows.length} excluded as unverified/missing) for ${runId}`);
    App.showToast("Payment Instructions Exported", `${res.readyRows.length} ready; ${res.excludedRows.length} excluded (missing/unverified payment details).`, res.excludedRows.length ? "warning" : "success");
    return true;
  },

  openDepartmentSummaryModal(runId) {
    const db = DataStore.get();
    const staffMap = this.buildStaffIndex();
    const byDept = {};
    db.payrollEntries.filter(e => e.runId === runId).forEach(en => {
      const dept = (staffMap.get(en.staffId)?.department) || "Unassigned";
      if (!byDept[dept]) byDept[dept] = { count: 0, grossP: 0, dedP: 0, netP: 0 };
      byDept[dept].count++;
      byDept[dept].grossP += DataStore.toPesewas(en.grossPay);
      byDept[dept].dedP += DataStore.toPesewas(en.deductions);
      byDept[dept].netP += DataStore.toPesewas(en.netPay);
    });
    App.openModal(`Department Payroll Summary — ${runId}`, `
      <div class="hr-table-wrap">
        <table class="hr-table">
          <thead><tr><th>Department</th><th>Staff</th><th class="text-right">Gross</th><th class="text-right">Deductions</th><th class="text-right">Net Pay</th></tr></thead>
          <tbody>
            ${Object.entries(byDept).map(([dept, d]) => `
              <tr>
                <td><strong>${DataStore.escapeHtml(dept)}</strong></td>
                <td class="font-mono">${d.count}</td>
                <td class="font-mono text-right">${DataStore.formatGHS(DataStore.fromPesewas(d.grossP))}</td>
                <td class="font-mono text-right">${DataStore.formatGHS(DataStore.fromPesewas(d.dedP))}</td>
                <td class="font-mono font-semibold text-right">${DataStore.formatGHS(DataStore.fromPesewas(d.netP))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  // =========================================================================
  // BULK EMPLOYEE SELECTION FOR NEW PAYROLL RUN
  // =========================================================================
  openNewRunModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    this.newRunState.facility = facility;
    const eligible = this.getFilteredEligibleStaff();
    if (this.newRunState.selectedStaffIds.size === 0) {
      eligible.forEach(s => this.newRunState.selectedStaffIds.add(s.id));
    }
    this.renderNewRunModal();
  },

  getFilteredEligibleStaff() {
    const db = DataStore.get();
    const nr = this.newRunState;
    const q = (nr.search || "").toLowerCase();
    return db.staffRecords.filter(s => {
      if (nr.facility && s.facility !== nr.facility) return false;
      if (nr.department !== "All" && s.department !== nr.department) return false;
      if (nr.contractType !== "All" && s.contractType !== nr.contractType) return false;
      if (nr.compType !== "All" && (s.compensation?.type) !== nr.compType) return false;
      if (q && !(s.id.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q))) return false;
      return s.status !== "Inactive";
    });
  },

  selectAllEligibleInNewRun() {
    this.getFilteredEligibleStaff().forEach(s => this.newRunState.selectedStaffIds.add(s.id));
    this.renderNewRunModal();
  },

  excludeAllInNewRun() {
    this.getFilteredEligibleStaff().forEach(s => this.newRunState.selectedStaffIds.delete(s.id));
    this.renderNewRunModal();
  },

  renderNewRunModal() {
    const db = DataStore.get();
    const nr = this.newRunState;
    const eligible = this.getFilteredEligibleStaff();
    const runs = db.payrollRuns.filter(r => r.facility === nr.facility);

    App.openModal("Create Bulk Payroll Run", `
      <form id="newRunForm" onsubmit="PayrollModule.handleCreateNewRun(event)">
        <div class="hr-kv-grid" style="margin-bottom:10px;">
          <div class="hr-auth-field"><label>Facility</label><input type="text" id="nrFacility" class="form-control" value="${DataStore.escapeHtml(nr.facility)}" readonly style="background:#F3F4F6;"></div>
          <div class="hr-auth-field"><label>Payroll Period (YYYY-MM) *</label><input type="month" id="nrPeriod" class="form-control" value="${DataStore.escapeHtml(nr.period)}" onchange="PayrollModule.newRunState.period=this.value" required></div>
        </div>

        <div class="hr-filter-bar" style="margin-bottom:8px;">
          <input type="text" class="form-control" placeholder="Search staff..." value="${DataStore.escapeHtml(nr.search)}" oninput="PayrollModule.newRunState.search=this.value; PayrollModule.renderNewRunModal();">
          <select class="form-control" onchange="PayrollModule.newRunState.department=this.value; PayrollModule.renderNewRunModal();">
            <option value="All">All Depts</option>
            ${db.departments.map(d => `<option ${nr.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="PayrollModule.newRunState.contractType=this.value; PayrollModule.renderNewRunModal();">
            <option value="All">All Types</option>
            ${["Permanent", "Full-Time", "Part-Time", "Contractual", "Locum", "Temporary"].map(c => `<option ${nr.contractType === c ? 'selected' : ''}>${c}</option>`).join("")}
          </select>
          <select class="form-control" onchange="PayrollModule.newRunState.compType=this.value; PayrollModule.renderNewRunModal();">
            <option value="All">All Comp</option>
            ${(window.CompEssDocsModule ? CompEssDocsModule.COMP_MODELS : ["Fixed Monthly Salary", "Monthly Salary + Bonus", "Per-Patient Fee", "Per-Hour Fee", "Per-Consultation Fee", "Per-Procedure Fee", "Fixed Retainer", "Revenue Sharing", "Combination Compensation"]).map(c => `<option ${nr.compType === c ? 'selected' : ''}>${c}</option>`).join("")}
          </select>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:12px;">
          <div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.selectAllEligibleInNewRun()">Select All Eligible (${eligible.length})</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.excludeAllInNewRun()">Exclude Filtered</button>
          </div>
          <strong>Total Selected: ${nr.selectedStaffIds.size}</strong>
        </div>

        <div style="max-height:170px; overflow:auto; border:1px solid #E5E7EB; border-radius:8px; padding:6px; margin-bottom:10px;">
          ${eligible.slice(0, 100).map(s => `
            <label style="display:flex; align-items:center; justify-content:space-between; padding:4px 6px; font-size:12px; border-bottom:1px solid #F3F4F6; cursor:pointer;">
              <span><input type="checkbox" ${nr.selectedStaffIds.has(s.id) ? 'checked' : ''} onchange="if(this.checked) PayrollModule.newRunState.selectedStaffIds.add('${s.id}'); else PayrollModule.newRunState.selectedStaffIds.delete('${s.id}'); document.getElementById('nrSelCount')?.remove();"> <strong>${DataStore.escapeHtml(s.fullName)}</strong> (${s.id})</span>
              <span style="color:#6B7280;">${DataStore.escapeHtml(s.department)} &bull; ${DataStore.escapeHtml(s.compensation?.type || '')}</span>
            </label>
          `).join("")}
          ${eligible.length > 100 ? `<div style="padding:6px; font-size:11px; color:#6B7280;">Showing first 100 of ${eligible.length} matching staff. "Select All Eligible" selects all ${eligible.length}.</div>` : ""}
        </div>

        <div class="hr-auth-field" style="margin-bottom:6px;">
          <label>Copy Fixed Base Compensation from Previous Run (Variable hours/consults/one-time bonuses reset to 0)</label>
          <select id="nrCopyFrom" class="form-control">
            <option value="">Load Current Staff Record Compensation</option>
            ${runs.map(r => `<option value="${r.id}">${DataStore.escapeHtml(r.periodLabel)} (${r.id})</option>`).join("")}
          </select>
        </div>

        <div id="nrErr" class="hidden" style="color:#DC2626; font-size:12px;"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="newRunForm" class="btn btn-primary">Create Bulk Draft Run</button>
    `);
  },

  handleCreateNewRun(e) {
    e.preventDefault();
    const db = DataStore.get();
    const facility = document.getElementById("nrFacility")?.value || DataStore.getActiveFacility();
    const period = document.getElementById("nrPeriod").value;
    const copyFrom = document.getElementById("nrCopyFrom")?.value || "";
    const err = document.getElementById("nrErr");

    if (db.payrollRuns.some(r => r.facility === facility && r.period === period)) {
      if (err) {
        err.textContent = `Duplicate payroll period prevented: a run for ${period} already exists at ${facility}.`;
        err.classList.remove("hidden");
      }
      return;
    }

    const selectedIds = this.newRunState.selectedStaffIds.size > 0
      ? this.newRunState.selectedStaffIds
      : new Set(db.staffRecords.filter(s => s.facility === facility).map(s => s.id));

    const prevMap = new Map();
    if (copyFrom) {
      db.payrollEntries.filter(x => x.runId === copyFrom).forEach(x => prevMap.set(x.staffId, x));
    }

    const staffMap = this.buildStaffIndex();
    const runId = `PR-${period}`;
    const newEntries = [];
    const seen = new Set();

    selectedIds.forEach(staffId => {
      const emp = staffMap.get(staffId);
      if (!emp || emp.facility !== facility) return;
      const scopeKey = `${emp.id}_${emp.employmentScope}`;
      if (seen.has(scopeKey)) return; // Prevent duplicate entry for same employee & employment record
      seen.add(scopeKey);

      const prev = prevMap.get(staffId);
      const baseSalary = prev ? prev.baseSalary : (emp.compensation?.monthlySalary || 0);
      newEntries.push({
        id: DataStore.uid("PE"),
        runId,
        staffId: emp.id,
        compType: emp.compensation?.type || "Monthly Salary + Bonus",
        baseSalary,
        retainerAmount: emp.compensation?.retainerAmount || 0,
        hours: 0, // Variable inputs never silently copied
        patients: 0,
        consultations: 0,
        procedures: 0,
        eligibleRevenue: 0,
        bonus: prev ? 0 : (emp.compensation?.defaultBonus || 0),
        otherEarnings: emp.compensation?.otherEarnings || 0,
        extraDeductions: 0,
        deductions: 0,
        grossPay: 0,
        netPay: 0,
        validated: true,
        lockedSnapshot: false
      });
    });

    this.calculateBatchEntries(newEntries);
    db.payrollRuns.unshift({
      id: runId,
      period,
      periodLabel: period,
      facility,
      mode: "Manual Entry",
      status: "Draft",
      createdDate: DataStore.TODAY,
      finalizedDate: "",
      finalizedBy: "",
      employeeCount: newEntries.length,
      totalGross: 0,
      totalDeductions: 0,
      totalNet: 0
    });
    db.payrollEntries.push(...newEntries);
    this.recomputeRunTotals(runId);
    DataStore.save();

    this.state.bulk.page = 1;
    App.closeModal();
    App.showToast("Bulk Payroll Run Created", `Created ${runId} for ${newEntries.length} employee(s).`, "success");
    this._goTab("manual", runId);
  },

  // =========================================================================
  // MODULE 6: TECHNOLOGY-INTEGRATED MODE & PAYSLIPS
  // =========================================================================
  getVerifiedAttendanceSummary(facility, staffId) {
    const db = DataStore.get();
    const seenKeys = new Set();
    let approvedHours = 0;
    let verifiedCount = 0;
    let duplicatesSkipped = 0;

    db.attendanceRecords.forEach(a => {
      if (a.facility !== facility || a.staffId !== staffId || a.verificationStatus !== "Verified") return;
      const dedupKey = `${a.staffId}_${a.date}_${a.shift}`;
      if (seenKeys.has(dedupKey)) { duplicatesSkipped++; return; }
      seenKeys.add(dedupKey);
      verifiedCount++;
      approvedHours += Number(a.workingHours) || 0;
    });

    return { approvedHours: Math.round(approvedHours * 100) / 100, verifiedCount, duplicatesSkipped };
  },

  renderIntegratedWorkspace(facility) {
    const db = DataStore.get();
    const staff = db.staffRecords.filter(s => s.facility === facility);
    const openExceptions = db.attendanceExceptions.filter(e => e.facility === facility && e.status === "Open");

    const rows = staff.map(emp => {
      const attSum = this.getVerifiedAttendanceSummary(facility, emp.id);
      const approvedHours = attSum.approvedHours;
      const prod = db.productivityRecords.find(p => p.staffId === emp.id && p.period === this.state.integratedPeriod);
      const eligibleConsults = prod ? prod.eligibleConsultations : 0;
      const patientCount = prod ? prod.patientActivity : 0;
      const calc = DataStore.computeCompensation(emp.compensation, {
        hours: approvedHours,
        consultations: eligibleConsults,
        patients: patientCount
      }, db.deductionConfig);

      const empExceptions = openExceptions.filter(ex => ex.staffId === emp.id).length;
      return { emp, approvedHours, eligibleConsults, calc, empExceptions, verifiedCount: attSum.verifiedCount };
    });

    return `
      <div class="hr-banner-notice hr-banner-neutral">
        <span><strong>Simulated Technology-Integrated Mode:</strong> Uses simulated Biometric/GPS attendance feeds and eligible consultation records. Only <strong>Verified</strong> attendance records are included; consultation pay is never calculated from GPS check-ins alone.</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.createRunFromIntegrated('${facility}')">Create Draft Run from Feed</button>
      </div>
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Compensation Structure</th><th>Verified Feeds</th><th>Auto Hours</th><th>Eligible Consults</th><th>Gross (GHS)</th><th>Net (GHS)</th><th>Exceptions</th></tr></thead>
            <tbody>
              ${rows.map(r => `
                <tr>
                  <td><strong>${DataStore.escapeHtml(r.emp.fullName)}</strong></td>
                  <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(r.emp.compensation.type)}</span></td>
                  <td class="font-mono">${r.verifiedCount} verified</td>
                  <td class="font-mono font-semibold">${r.approvedHours.toFixed(2)}h</td>
                  <td class="font-mono">${r.eligibleConsults}</td>
                  <td class="font-mono">${DataStore.formatGHS(r.calc.grossPay)}</td>
                  <td class="font-mono font-semibold" style="color:#166534;">${DataStore.formatGHS(r.calc.netPay)}</td>
                  <td><span class="hr-badge ${r.empExceptions > 0 ? 'hr-badge-amber' : 'hr-badge-green'}">${r.empExceptions > 0 ? `${r.empExceptions} Open` : "Clear"}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  createRunFromIntegrated(facility) {
    const db = DataStore.get();
    const period = "2027-01";
    if (db.payrollRuns.some(r => r.facility === facility && r.period === period)) {
      App.showToast("Duplicate Run Prevented", `A payroll run for ${period} at ${facility} already exists.`, "warning");
      return;
    }
    const staff = db.staffRecords.filter(s => s.facility === facility);
    const runId = `PR-${period}`;
    const newEntries = staff.map(emp => {
      const attSum = this.getVerifiedAttendanceSummary(facility, emp.id);
      const prod = db.productivityRecords.find(p => p.staffId === emp.id);
      const consults = prod ? prod.eligibleConsultations : 0;
      const patients = prod ? prod.patientActivity : 0;
      return {
        id: DataStore.uid("PE"),
        runId,
        staffId: emp.id,
        compType: emp.compensation.type,
        baseSalary: emp.compensation.monthlySalary || 0,
        hours: attSum.approvedHours,
        patients,
        consultations: consults,
        bonus: emp.compensation.defaultBonus || 0,
        otherEarnings: emp.compensation.otherEarnings || 0,
        extraDeductions: 0,
        deductions: 0,
        grossPay: 0,
        netPay: 0,
        validated: true,
        lockedSnapshot: false
      };
    });

    this.calculateBatchEntries(newEntries);
    db.payrollRuns.unshift({
      id: runId,
      period,
      periodLabel: "January 2027 (Integrated)",
      facility,
      mode: "Technology-Integrated",
      status: "In Preparation",
      createdDate: DataStore.TODAY,
      finalizedDate: "",
      finalizedBy: "",
      employeeCount: newEntries.length,
      totalGross: 0,
      totalDeductions: 0,
      totalNet: 0
    });
    db.payrollEntries.push(...newEntries);
    this.recomputeRunTotals(runId);
    DataStore.save();
    App.showToast("Integrated Draft Created", `Created ${runId} from verified attendance & consultations.`, "success");
    this._goTab("manual", runId);
  },

  renderPayslipsTab(facility, params = {}) {
    const db = DataStore.get();
    const list = db.payslips.filter(p => p.facility === facility && (!params.staffId || p.staffId === params.staffId));
    return `
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Payslip Ref</th><th>Employee</th><th>Period</th><th>Gross Pay</th><th>Deductions</th><th>Net Pay</th><th>Generated</th><th class="text-right">Actions</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="8" class="text-center" style="padding:24px;color:#6B7280;">No finalized payslips yet for this facility.</td></tr>` : list.map(p => `
                <tr>
                  <td class="font-mono font-semibold">${DataStore.escapeHtml(p.id)}</td>
                  <td><strong>${DataStore.escapeHtml(p.staffName)}</strong> (${DataStore.escapeHtml(p.staffId)})</td>
                  <td>${DataStore.escapeHtml(p.periodLabel)}</td>
                  <td class="font-mono">${DataStore.formatGHS(p.grossPay)}</td>
                  <td class="font-mono">${DataStore.formatGHS(p.totalDeductions)}</td>
                  <td class="font-mono font-semibold" style="color:#166534;">${DataStore.formatGHS(p.netPay)}</td>
                  <td class="font-mono">${DataStore.escapeHtml(p.generatedAt)}</td>
                  <td class="text-right">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.viewPayslip('${p.id}')">View</button>
                    <button type="button" class="btn btn-primary btn-sm" onclick="PayrollModule.downloadPayslipPdf('${p.id}')">PDF</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  viewPayslip(payslipId) {
    const p = DataStore.get().payslips.find(x => x.id === payslipId);
    if (!p) return;
    App.openModal(`Payslip — ${p.id}`, `
      <div class="hr-payslip-sheet">
        <div style="display:flex; justify-content:space-between; border-bottom:2px solid #242424; padding-bottom:10px; margin-bottom:14px;">
          <div><strong style="font-size:16px;">MEDORA HEALTHCARE ECOSYSTEM</strong><div style="font-size:12px; color:#6B7280;">${DataStore.escapeHtml(p.facility)}</div></div>
          <div class="text-right"><div class="font-mono" style="font-weight:700;">${DataStore.escapeHtml(p.id)}</div><div style="font-size:12px; color:#6B7280;">${DataStore.escapeHtml(p.periodLabel)}</div></div>
        </div>
        <div class="hr-kv-grid" style="margin-bottom:14px;">
          <div class="hr-kv-item"><label>Employee</label><div>${DataStore.escapeHtml(p.staffName)}</div></div>
          <div class="hr-kv-item"><label>Staff ID</label><div class="font-mono">${DataStore.escapeHtml(p.staffId)}</div></div>
          <div class="hr-kv-item"><label>Compensation Model</label><div>${DataStore.escapeHtml(p.compType)}</div></div>
          <div class="hr-kv-item"><label>Generated Date</label><div class="font-mono">${DataStore.escapeHtml(p.generatedAt)}</div></div>
        </div>
        <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Earnings</div>
        ${p.earnings.map(e => `<div style="display:flex; justify-content:space-between; padding:4px 0; font-size:12.5px;"><span>${DataStore.escapeHtml(e.label)}</span><span class="font-mono">${DataStore.formatGHS(e.amount)}</span></div>`).join("")}
        <div style="font-size:12px; font-weight:700; margin:10px 0 6px;">Deductions (Prototype Demo)</div>
        ${p.deductions.map(d => `<div style="display:flex; justify-content:space-between; padding:4px 0; font-size:12.5px;"><span>${DataStore.escapeHtml(d.label)}</span><span class="font-mono">-${DataStore.formatGHS(d.amount)}</span></div>`).join("")}
        <div style="border-top:1px solid #D1D5DB; margin-top:12px; padding-top:10px; display:flex; justify-content:space-between; font-size:14px; font-weight:700;">
          <span>Net Pay</span><span class="font-mono" style="color:#166534;">${DataStore.formatGHS(p.netPay)}</span>
        </div>
      </div>
    `, `
      <button type="button" class="btn btn-secondary" onclick="window.print()">Print Payslip</button>
      <button type="button" class="btn btn-primary" onclick="PayrollModule.downloadPayslipPdf('${p.id}')">Download PDF</button>
    `);
  },

  downloadPayslipPdf(payslipId) {
    const p = DataStore.get().payslips.find(x => x.id === payslipId);
    if (!p || !window.PdfExport) return;
    PdfExport.downloadPdf({
      facilityName: `Medora HR & Payroll - ${p.facility}`,
      subtitle: `Official Employee Payslip (${p.periodLabel})`,
      metaPairs: [
        ["Payslip Reference", p.id],
        ["Employee Name", p.staffName],
        ["Staff ID", p.staffId],
        ["Compensation Model", p.compType],
        ["Generation Date", p.generatedAt]
      ],
      sections: [
        { heading: "Earnings Breakdown", columns: [{ label: "Component", w: 3 }, { label: "Amount (GHS)", w: 1 }], rows: p.earnings.map(e => [e.label, DataStore.formatGHS(e.amount)]) },
        { heading: "Configured Prototype Deductions", columns: [{ label: "Deduction", w: 3 }, { label: "Amount (GHS)", w: 1 }], rows: p.deductions.map(d => [d.label, DataStore.formatGHS(d.amount)]) }
      ],
      footerLines: [
        `Gross Pay: ${DataStore.formatGHS(p.grossPay)} | Total Deductions: ${DataStore.formatGHS(p.totalDeductions)} | Net Pay: ${DataStore.formatGHS(p.netPay)}`,
        "Prototype payslip generated by Medora HR & Payroll Portal (demonstration deduction rules)."
      ]
    }, `${p.id}_${p.staffId}.pdf`);
  },

  openDeductionRulesModal() {
    const cfg = DataStore.get().deductionConfig;
    App.openModal("Prototype Deduction Rules", `
      <form id="dedForm" onsubmit="PayrollModule.saveDeductionRules(event)">
        <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:12px;">
          <span>These are configurable prototype values, not verified Ghanaian statutory PAYE or SSNIT rates.</span>
        </div>
        <label style="display:flex; gap:8px; margin-bottom:12px;"><input type="checkbox" id="dedEnable" ${cfg.enableDemoDeductions ? 'checked' : ''}> Enable Prototype Demo Deductions</label>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Demo Income Tax (%)</label><input type="number" step="0.1" min="0" id="dedTax" class="form-control" value="${cfg.demoIncomeTaxPercent}"></div>
          <div class="hr-auth-field"><label>Demo Social Security (%)</label><input type="number" step="0.1" min="0" id="dedSsnit" class="form-control" value="${cfg.demoSocialSecurityPercent}"></div>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="dedForm" class="btn btn-primary">Save Rules</button>
    `);
  },

  saveDeductionRules(e) {
    e.preventDefault();
    const cfg = DataStore.get().deductionConfig;
    cfg.enableDemoDeductions = document.getElementById("dedEnable").checked;
    cfg.demoIncomeTaxPercent = Number(document.getElementById("dedTax").value) || 0;
    cfg.demoSocialSecurityPercent = Number(document.getElementById("dedSsnit").value) || 0;
    DataStore.save();
    App.closeModal();
    App.showToast("Deduction Rules Saved", "Updated prototype deduction percentages.", "success");
    Navigation.refresh();
  }
};

window.PayrollModule = PayrollModule;
