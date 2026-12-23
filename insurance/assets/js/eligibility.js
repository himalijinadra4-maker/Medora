/**
 * ELIGIBILITY.JS — INS-P1-002 Eligibility Check & Verify Eligibility Workflow
 * Implements: Main Page, 6-Step Verification Workflow, Emergency/Non-Emergency Rules,
 * Save Verification, View Details, Print Summary, and Reverify.
 */
const EligibilityModule = {
  records: [],
  mode: "list", // list | workflow | details
  activeStatusCard: "All",
  searchPatient: "",
  searchVerifId: "",
  filterProvider: "All",
  filterStatus: "All",
  filterDate: "all",
  currentPage: 1,
  rowsPerPage: 8,

  // Active workflow state
  step: 1,
  draft: null,
  viewingRecord: null,

  loadRecords() {
    this.records = EligibilityData.getInitialRecords();
  },

  render(container) {
    this.loadRecords();
    if (this.mode === "workflow" && this.draft) {
      this.renderWorkflow(container);
      return;
    }
    if (this.mode === "details" && this.viewingRecord) {
      this.renderDetailsView(container);
      return;
    }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getBadgeClass(status) {
    const map = {
      "Eligible": "elig-eligible",
      "Partially Eligible": "elig-partially-eligible",
      "Not Eligible": "elig-not-eligible",
      "Pending Verification": "elig-pending-verification"
    };
    return map[status] || "elig-pending-verification";
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.records.length;
    const eligibleCount = this.records.filter(r => r.eligibilityStatus === "Eligible").length;
    const notEligibleCount = this.records.filter(r => r.eligibilityStatus === "Not Eligible").length;
    const pendingCount = this.records.filter(r => r.eligibilityStatus === "Pending Verification").length;

    const providers = Array.from(new Set(this.records.map(r => r.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Eligibility Check</h1>
          <p>Verify patient insurance eligibility and coverage before planned service delivery.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-primary" onclick="EligibilityModule.startNewVerification()">
            <i data-lucide="plus"></i>
            <span>+ Verify Eligibility</span>
          </button>
        </div>
      </div>

      <div class="elig-kpi-grid">
        <button type="button" class="elig-kpi-card ${this.activeStatusCard === "All" ? "active" : ""}" onclick="EligibilityModule.filterByCard('All')">
          <div class="kpi-top"><span class="kpi-label">Total Verifications</span><span class="kpi-icon"><i data-lucide="shield-check"></i></span></div>
          <div class="kpi-value">${total}</div>
          <div class="kpi-sub">All recorded checks</div>
        </button>
        <button type="button" class="elig-kpi-card kpi-eligible ${this.activeStatusCard === "Eligible" ? "active" : ""}" onclick="EligibilityModule.filterByCard('Eligible')">
          <div class="kpi-top"><span class="kpi-label">Eligible</span><span class="kpi-icon" style="background:#F0FDF4;color:#16A34A;"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${eligibleCount}</div>
          <div class="kpi-sub">Verified &amp; covered</div>
        </button>
        <button type="button" class="elig-kpi-card kpi-not-eligible ${this.activeStatusCard === "Not Eligible" ? "active" : ""}" onclick="EligibilityModule.filterByCard('Not Eligible')">
          <div class="kpi-top"><span class="kpi-label">Not Eligible</span><span class="kpi-icon" style="background:#FEF2F2;color:#DC2626;"><i data-lucide="x-circle"></i></span></div>
          <div class="kpi-value">${notEligibleCount}</div>
          <div class="kpi-sub">Failed or excluded</div>
        </button>
        <button type="button" class="elig-kpi-card kpi-pending ${this.activeStatusCard === "Pending Verification" ? "active" : ""}" onclick="EligibilityModule.filterByCard('Pending Verification')">
          <div class="kpi-top"><span class="kpi-label">Pending Verification</span><span class="kpi-icon" style="background:#FFFBEB;color:#D97706;"><i data-lucide="clock"></i></span></div>
          <div class="kpi-value">${pendingCount}</div>
          <div class="kpi-sub">Incomplete or awaiting TPA</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid">
            <input type="text" id="eligSearchPatient" class="ins-input" placeholder="Search Patient Name or ID..." value="${Utils.escapeHtml(this.searchPatient)}">
            <input type="text" id="eligSearchId" class="ins-input" placeholder="Search Verification ID..." value="${Utils.escapeHtml(this.searchVerifId)}">
            <select id="eligProviderFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="eligStatusFilter" class="ins-select">
              <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Statuses</option>
              <option value="Eligible" ${this.filterStatus === "Eligible" ? "selected" : ""}>Eligible</option>
              <option value="Partially Eligible" ${this.filterStatus === "Partially Eligible" ? "selected" : ""}>Partially Eligible</option>
              <option value="Not Eligible" ${this.filterStatus === "Not Eligible" ? "selected" : ""}>Not Eligible</option>
              <option value="Pending Verification" ${this.filterStatus === "Pending Verification" ? "selected" : ""}>Pending Verification</option>
            </select>
            <select id="eligDateFilter" class="ins-select">
              <option value="all" ${this.filterDate === "all" ? "selected" : ""}>All Dates</option>
              <option value="today" ${this.filterDate === "today" ? "selected" : ""}>Today</option>
              <option value="last7" ${this.filterDate === "last7" ? "selected" : ""}>Last 7 Days</option>
              <option value="last30" ${this.filterDate === "last30" ? "selected" : ""}>Last 30 Days</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EligibilityModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Verification ID</th>
                <th>Patient Name</th>
                <th>Patient ID</th>
                <th>Insurance Provider</th>
                <th>Requested Service</th>
                <th>Verification Date</th>
                <th>Eligibility Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody id="eligTableBody"></tbody>
          </table>
        </div>
        <div id="eligEmptyState" class="ins-empty-state hidden"></div>
        <div class="table-pagination" id="eligPagination"></div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const onFilter = () => {
      this.searchPatient = (document.getElementById("eligSearchPatient")?.value || "").trim();
      this.searchVerifId = (document.getElementById("eligSearchId")?.value || "").trim();
      this.filterProvider = document.getElementById("eligProviderFilter")?.value || "All";
      this.filterStatus = document.getElementById("eligStatusFilter")?.value || "All";
      this.filterDate = document.getElementById("eligDateFilter")?.value || "all";
      this.activeStatusCard = this.filterStatus;
      this.currentPage = 1;
      this.renderTable();
    };
    ["eligSearchPatient", "eligSearchId"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", onFilter);
    });
    ["eligProviderFilter", "eligStatusFilter", "eligDateFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", onFilter);
    });
  },

  filterByCard(status) {
    this.activeStatusCard = status;
    this.filterStatus = status;
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.searchPatient = "";
    this.searchVerifId = "";
    this.filterProvider = "All";
    this.filterStatus = "All";
    this.filterDate = "all";
    this.activeStatusCard = "All";
    this.currentPage = 1;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const pq = this.searchPatient.toLowerCase();
    const vq = this.searchVerifId.toLowerCase();

    const filtered = this.records.filter(r => {
      if (this.filterStatus !== "All" && r.eligibilityStatus !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && r.insuranceProvider !== this.filterProvider) return false;
      if (pq && !`${r.patientName} ${r.patientId}`.toLowerCase().includes(pq)) return false;
      if (vq && !r.verificationId.toLowerCase().includes(vq)) return false;
      if (this.filterDate !== "all") {
        const d = new Date(r.verificationDate + "T00:00:00");
        if (this.filterDate === "today" && r.verificationDate !== Utils.getRelativeDateISO(0)) return false;
        if (this.filterDate === "last7") {
          const cutoff = new Date(today); cutoff.setDate(cutoff.getDate() - 6);
          if (d < cutoff) return false;
        }
        if (this.filterDate === "last30") {
          const cutoff = new Date(today); cutoff.setDate(cutoff.getDate() - 29);
          if (d < cutoff) return false;
        }
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.rowsPerPage));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const startIdx = (this.currentPage - 1) * this.rowsPerPage;
    const rows = filtered.slice(startIdx, startIdx + this.rowsPerPage);

    const tbody = document.getElementById("eligTableBody");
    const emptyEl = document.getElementById("eligEmptyState");
    const pagEl = document.getElementById("eligPagination");

    if (!rows.length) {
      tbody.innerHTML = "";
      emptyEl.classList.remove("hidden");
      emptyEl.innerHTML = `<i data-lucide="shield-alert"></i><h4>No matching eligibility records</h4><p style="font-size:12px;">Adjust filters or click + Verify Eligibility to start a new check.</p>`;
      pagEl.innerHTML = "";
    } else {
      emptyEl.classList.add("hidden");
      tbody.innerHTML = rows.map(r => `
        <tr>
          <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.verificationId)}</td>
          <td style="font-weight:600;">
            ${Utils.escapeHtml(r.patientName)}
            ${r.isEmergency ? `<span class="elig-badge elig-emergency" style="margin-left:6px;">Emergency</span>` : ""}
          </td>
          <td class="font-mono">${Utils.escapeHtml(r.patientId)}</td>
          <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
          <td style="max-width:220px; overflow:hidden; text-overflow:ellipsis;">${Utils.escapeHtml(r.requestedService)}</td>
          <td>${Utils.formatDate(r.verificationDate)}</td>
          <td><span class="elig-badge ${this.getBadgeClass(r.eligibilityStatus)}">${Utils.escapeHtml(r.eligibilityStatus)}</span></td>
          <td>
            <div style="display:flex; gap:6px;">
              <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="EligibilityModule.viewDetails('${Utils.escapeHtml(r.verificationId)}')">View Details</button>
              ${r.eligibilityStatus === "Pending Verification"
                ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="EligibilityModule.continueVerification('${Utils.escapeHtml(r.verificationId)}')">Continue</button>`
                : `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="EligibilityModule.reverify('${Utils.escapeHtml(r.verificationId)}')">Reverify</button>`
              }
            </div>
          </td>
        </tr>
      `).join("");

      pagEl.innerHTML = `
        <span>Showing ${startIdx + 1}–${startIdx + rows.length} of ${total} verifications</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" ${this.currentPage === 1 ? "disabled" : ""} onclick="EligibilityModule.goToPage(${this.currentPage - 1})">Prev</button>
          ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `<button type="button" class="page-btn ${p === this.currentPage ? "active" : ""}" onclick="EligibilityModule.goToPage(${p})">${p}</button>`).join("")}
          <button type="button" class="page-btn" ${this.currentPage === totalPages ? "disabled" : ""} onclick="EligibilityModule.goToPage(${this.currentPage + 1})">Next</button>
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
  // WORKFLOW INITIALIZATION
  // =========================================================================
  createEmptyDraft(patient = null) {
    const p = patient || null;
    return {
      editingId: null,
      reverifiedFromId: null,
      patientSearchQuery: "",
      patient: p,
      identity: {
        nameConfirmed: p ? p.identityMatch.nameMatch : false,
        dobConfirmed: p ? p.identityMatch.dobMatch : false,
        idConfirmed: p ? p.identityMatch.idMatch : false,
        membershipConfirmed: p ? p.identityMatch.membershipMatch : false,
        method: "Hospital Registration Record",
        status: p && p.identityMatch.nameMatch && p.identityMatch.dobMatch && p.identityMatch.idMatch && p.identityMatch.membershipMatch ? "Verified" : "Not Verified",
        remarks: ""
      },
      policyVerifiedSimulated: false,
      policyStatusOverride: p ? p.policy.status : "Unable to Verify",
      networkStatusOverride: p ? p.policy.networkStatus : "Unable to Verify",
      service: p ? {
        visitId: p.visitId,
        department: p.department,
        treatingDoctor: p.treatingDoctor,
        requestedService: p.requestedService,
        plannedServiceDate: Utils.getRelativeDateISO(p.plannedDateOffset),
        estimatedCost: p.estimatedCost,
        serviceType: p.serviceType,
        priority: p.priority
      } : null,
      decisionOverride: "",
      officerRemarks: ""
    };
  },

  startNewVerification() {
    this.draft = this.createEmptyDraft(null);
    this.step = 1;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  startFromPolicy(patientId, policyNumber) {
    this.loadRecords();
    let basePatient = EligibilityData.patients.find(pt => pt.patientId === patientId);
    const allPols = EligibilityData.getAllPolicies();
    const matchedPol = allPols.find(pl => pl.patientId === patientId && pl.policyNumber === policyNumber);

    if (!basePatient && matchedPol) {
      basePatient = {
        patientId: matchedPol.patientId,
        fullName: matchedPol.patientName,
        dob: matchedPol.dob,
        age: matchedPol.age,
        gender: matchedPol.gender,
        mobile: matchedPol.mobile,
        maskedGovId: "AADHAAR-XXXX-0000",
        visitId: `VST-2026-${Math.floor(4300 + Math.random() * 500)}`,
        visitType: "IPD",
        department: "General Medicine",
        treatingDoctor: "Dr. R. Subramanian",
        requestedService: "Planned Clinical Evaluation",
        serviceType: "Planned Admission",
        priority: "Routine",
        estimatedCost: 50000,
        plannedDateOffset: 1,
        identityMatch: { nameMatch: true, dobMatch: true, idMatch: true, membershipMatch: true },
        policy: {
          provider: matchedPol.provider,
          tpa: matchedPol.tpa,
          policyNumber: matchedPol.policyNumber,
          membershipId: matchedPol.membershipId,
          policyholderName: matchedPol.policyholderName,
          relationship: matchedPol.relationship,
          policyType: matchedPol.policyType,
          startDateOffset: -180,
          expiryDateOffset: matchedPol.remainingDays,
          status: matchedPol.rawStatus,
          networkStatus: matchedPol.networkStatus,
          sumInsured: matchedPol.sumInsured,
          utilizedAmount: matchedPol.utilizedAmount,
          deductible: matchedPol.deductible,
          copayPercent: matchedPol.copayPercent,
          subLimit: matchedPol.subLimit,
          waitingPeriod: matchedPol.generalWaitingPeriod,
          exclusions: matchedPol.exclusions,
          roomRentLimit: matchedPol.roomRentLimit,
          preAuthRequired: matchedPol.preAuthRequired,
          networkRestrictions: matchedPol.networkRestrictions,
          treatmentLimitations: matchedPol.treatmentLimitations,
          benefits: matchedPol.benefits
        }
      };
    }

    this.draft = this.createEmptyDraft(basePatient);
    if (matchedPol && this.draft.patient) {
      this.draft.patient.policy = {
        ...this.draft.patient.policy,
        provider: matchedPol.provider,
        tpa: matchedPol.tpa,
        policyNumber: matchedPol.policyNumber,
        membershipId: matchedPol.membershipId,
        policyholderName: matchedPol.policyholderName,
        relationship: matchedPol.relationship,
        policyType: matchedPol.policyType,
        status: matchedPol.rawStatus,
        networkStatus: matchedPol.networkStatus,
        sumInsured: matchedPol.sumInsured,
        utilizedAmount: matchedPol.utilizedAmount,
        deductible: matchedPol.deductible,
        copayPercent: matchedPol.copayPercent,
        subLimit: matchedPol.subLimit,
        benefits: matchedPol.benefits
      };
      this.draft.policyStatusOverride = matchedPol.rawStatus;
      this.draft.networkStatusOverride = matchedPol.networkStatus;
    }
    this.step = 2;
    this.mode = "workflow";
    AppLayout.navigate("eligibility");
  },

  continueVerification(verificationId) {
    const rec = this.records.find(r => r.verificationId === verificationId);
    if (!rec) return;
    const p = EligibilityData.patients.find(pt => pt.patientId === rec.patientId) || EligibilityData.patients[0];
    this.draft = this.createEmptyDraft(p);
    this.draft.editingId = rec.verificationId;
    this.draft.officerRemarks = rec.officerRemarks || "";
    this.step = 2;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  reverify(verificationId) {
    const rec = this.records.find(r => r.verificationId === verificationId);
    if (!rec) return;
    const p = EligibilityData.patients.find(pt => pt.patientId === rec.patientId) || EligibilityData.patients[0];
    this.draft = this.createEmptyDraft(p);
    this.draft.reverifiedFromId = rec.verificationId;
    this.step = 2;
    this.mode = "workflow";
    Utils.showToast(`Creating new verification version from ${rec.verificationId}.`, "info");
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  cancelWorkflow() {
    this.mode = "list";
    this.draft = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // 6-STEP WORKFLOW RENDERER
  // =========================================================================
  renderWorkflow(container) {
    const steps = [
      "Select Patient",
      "Verify Identity",
      "Insurance Policy",
      "Benefits & Coverage",
      "Requested Service",
      "Eligibility Decision"
    ];

    let stepHtml = "";
    if (this.step === 1) stepHtml = this.renderStep1();
    else if (this.step === 2) stepHtml = this.renderStep2();
    else if (this.step === 3) stepHtml = this.renderStep3();
    else if (this.step === 4) stepHtml = this.renderStep4();
    else if (this.step === 5) stepHtml = this.renderStep5();
    else if (this.step === 6) stepHtml = this.renderStep6();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Verify Eligibility</h1>
          <p>${this.draft.reverifiedFromId ? `Reverification (preserves ${Utils.escapeHtml(this.draft.reverifiedFromId)})` : "Step-by-step patient identity, policy, and coverage verification."}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="EligibilityModule.cancelWorkflow()">
            <i data-lucide="arrow-left"></i>
            <span>Back to Eligibility Check</span>
          </button>
        </div>
      </div>

      <div class="elig-stepper">
        ${steps.map((lbl, i) => {
          const num = i + 1;
          const cls = num === this.step ? "active" : (num < this.step ? "done" : "");
          return `<div class="elig-step-item ${cls}"><span class="elig-step-num">${num}</span><span>${lbl}</span></div>`;
        }).join("")}
      </div>

      <div class="ins-card">
        ${stepHtml}

        <div class="elig-actions-bar">
          <div class="elig-actions-group">
            ${this.step > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="EligibilityModule.prevStep()">&larr; Back</button>` : ""}
            <button type="button" class="ins-btn ins-btn-ghost" onclick="EligibilityModule.cancelWorkflow()">Cancel</button>
          </div>
          <div class="elig-actions-group">
            ${this.draft.patient ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="EligibilityModule.saveVerification('Pending Verification')">Save as Pending</button>` : ""}
            ${this.step < 6
              ? `<button type="button" class="ins-btn ins-btn-primary" onclick="EligibilityModule.nextStep()">Next &rarr;</button>`
              : `<button type="button" class="ins-btn ins-btn-primary" onclick="EligibilityModule.saveVerification('Complete')">Complete Verification</button>`
            }
          </div>
        </div>
      </div>
    `;

    this.bindStepEvents();
    if (window.lucide) lucide.createIcons();
  },

  renderStep1() {
    const q = (this.draft.patientSearchQuery || "").toLowerCase();
    const matches = EligibilityData.patients.filter(p => {
      if (!q) return true;
      return `${p.patientId} ${p.fullName} ${p.mobile}`.toLowerCase().includes(q);
    });
    const sel = this.draft.patient;

    return `
      <div class="elig-section-title">Step 1: Select Patient</div>
      <div class="ins-form-group" style="max-width:480px;">
        <label class="ins-label" for="wfPatientSearch">Search by Patient ID / MRN, Name, or Registered Mobile Number</label>
        <input type="text" id="wfPatientSearch" class="ins-input" placeholder="e.g. PAT-8841, Rajesh Sharma, or 9820112233" value="${Utils.escapeHtml(this.draft.patientSearchQuery)}">
      </div>

      <div style="max-height:240px; overflow-y:auto; margin-bottom:16px;">
        ${matches.map(p => `
          <div class="elig-patient-card ${sel && sel.patientId === p.patientId ? "selected" : ""}" onclick="EligibilityModule.selectPatient('${p.patientId}')">
            <div>
              <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(p.fullName)} <span class="font-mono" style="font-weight:500; color:#6B7280;">(${Utils.escapeHtml(p.patientId)})</span></div>
              <div style="font-size:11.5px; color:#6B7280; margin-top:2px;">Mobile: ${Utils.escapeHtml(p.mobile)} &bull; Visit: ${Utils.escapeHtml(p.visitId)} (${Utils.escapeHtml(p.visitType)}) &bull; ${Utils.escapeHtml(p.policy.provider)}</div>
            </div>
            <span class="type-badge">${Utils.escapeHtml(p.priority)}</span>
          </div>
        `).join("") || `<div style="font-size:12.5px; color:#6B7280;">No matching fictional patients found.</div>`}
      </div>

      ${sel ? `
        <div class="elig-section-title">Auto-Populated Patient &amp; Visit Information</div>
        <div class="elig-grid-4">
          <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(sel.patientId)}</div></div>
          <div><div class="detail-kv-label">Full Name</div><div class="detail-kv-val">${Utils.escapeHtml(sel.fullName)}</div></div>
          <div><div class="detail-kv-label">Date of Birth</div><div class="detail-kv-val">${Utils.formatDate(sel.dob)}</div></div>
          <div><div class="detail-kv-label">Age / Gender</div><div class="detail-kv-val">${sel.age} yrs / ${Utils.escapeHtml(sel.gender)}</div></div>
          <div><div class="detail-kv-label">Registered Mobile</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(sel.mobile)}</div></div>
          <div><div class="detail-kv-label">Visit ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(sel.visitId)}</div></div>
          <div><div class="detail-kv-label">Visit Type</div><div class="detail-kv-val">${Utils.escapeHtml(sel.visitType)}</div></div>
          <div><div class="detail-kv-label">Priority</div><div class="detail-kv-val">${Utils.escapeHtml(sel.priority)}</div></div>
        </div>
      ` : ""}
    `;
  },

  selectPatient(patientId) {
    const p = EligibilityData.patients.find(pt => pt.patientId === patientId);
    if (!p) return;
    const prevQuery = this.draft.patientSearchQuery;
    this.draft = this.createEmptyDraft(p);
    this.draft.patientSearchQuery = prevQuery;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep2() {
    const p = this.draft.patient;
    const id = this.draft.identity;
    return `
      <div class="elig-section-title">Step 2: Verify Patient Identity</div>
      <div class="elig-grid-4" style="margin-bottom:16px; padding:12px; background:#F9FAFB; border-radius:8px; border:1px solid #E5E7EB;">
        <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.patientId)}</div></div>
        <div><div class="detail-kv-label">Full Name</div><div class="detail-kv-val">${Utils.escapeHtml(p.fullName)}</div></div>
        <div><div class="detail-kv-label">Date of Birth</div><div class="detail-kv-val">${Utils.formatDate(p.dob)}</div></div>
        <div><div class="detail-kv-label">Masked Document ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(p.maskedGovId)}</div></div>
      </div>

      <div class="elig-grid-2" style="margin-bottom:16px;">
        <label class="ins-checkbox-label"><input type="checkbox" id="chkNameMatch" ${id.nameConfirmed ? "checked" : ""}><span>Patient name matches available identity records</span></label>
        <label class="ins-checkbox-label"><input type="checkbox" id="chkDobMatch" ${id.dobConfirmed ? "checked" : ""}><span>Date of birth matches</span></label>
        <label class="ins-checkbox-label"><input type="checkbox" id="chkIdMatch" ${id.idConfirmed ? "checked" : ""}><span>Patient ID is correct</span></label>
        <label class="ins-checkbox-label"><input type="checkbox" id="chkMemMatch" ${id.membershipConfirmed ? "checked" : ""}><span>Patient identity matches insurance membership records</span></label>
      </div>

      <div class="elig-grid-2">
        <div class="ins-form-group">
          <label class="ins-label" for="wfIdMethod">Verification Method</label>
          <select id="wfIdMethod" class="ins-select">
            <option value="Hospital Registration Record" ${id.method === "Hospital Registration Record" ? "selected" : ""}>Hospital Registration Record</option>
            <option value="Government Identity Document" ${id.method === "Government Identity Document" ? "selected" : ""}>Government Identity Document</option>
            <option value="Insurance Membership Card" ${id.method === "Insurance Membership Card" ? "selected" : ""}>Insurance Membership Card</option>
          </select>
        </div>
        <div class="ins-form-group">
          <label class="ins-label" for="wfIdStatus">Identity Verification Status</label>
          <select id="wfIdStatus" class="ins-select">
            <option value="Verified" ${id.status === "Verified" ? "selected" : ""}>Verified</option>
            <option value="Not Verified" ${id.status === "Not Verified" ? "selected" : ""}>Not Verified</option>
            <option value="Information Mismatch" ${id.status === "Information Mismatch" ? "selected" : ""}>Information Mismatch</option>
          </select>
        </div>
      </div>
      <div class="ins-form-group" style="margin-bottom:0;">
        <label class="ins-label" for="wfIdRemarks">Verification Remarks</label>
        <input type="text" id="wfIdRemarks" class="ins-input" placeholder="Enter identity verification notes..." value="${Utils.escapeHtml(id.remarks)}">
      </div>
    `;
  },

  renderStep3() {
    const p = this.draft.patient;
    const pol = p.policy;
    const startISO = Utils.getRelativeDateISO(pol.startDateOffset);
    const expiryISO = Utils.getRelativeDateISO(pol.expiryDateOffset);
    const plannedISO = this.draft.service.plannedServiceDate;
    const expiredAgainstService = expiryISO < plannedISO;

    return `
      <div class="elig-section-title">Step 3: Insurance Policy Verification</div>
      <div class="elig-banner elig-banner-info">
        <i data-lucide="info"></i>
        <span>Insurer policy verification is <strong>simulated</strong> using the local demonstration policy dataset. No live insurer API is connected.</span>
      </div>

      ${expiredAgainstService ? `
        <div class="elig-banner elig-banner-danger">
          <i data-lucide="alert-triangle"></i>
          <span>Policy expiry date (${Utils.formatDate(expiryISO)}) is before the planned service date (${Utils.formatDate(plannedISO)}).</span>
        </div>
      ` : ""}

      <div class="elig-grid-3" style="margin-bottom:16px;">
        <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(pol.provider)}</div></div>
        <div><div class="detail-kv-label">TPA (if applicable)</div><div class="detail-kv-val">${Utils.escapeHtml(pol.tpa)}</div></div>
        <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.policyNumber)}</div></div>
        <div><div class="detail-kv-label">Membership ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(pol.membershipId)}</div></div>
        <div><div class="detail-kv-label">Policyholder Name</div><div class="detail-kv-val">${Utils.escapeHtml(pol.policyholderName)}</div></div>
        <div><div class="detail-kv-label">Relationship to Policyholder</div><div class="detail-kv-val">${Utils.escapeHtml(pol.relationship)}</div></div>
        <div><div class="detail-kv-label">Policy Type</div><div class="detail-kv-val">${Utils.escapeHtml(pol.policyType)}</div></div>
        <div><div class="detail-kv-label">Policy Start Date</div><div class="detail-kv-val">${Utils.formatDate(startISO)}</div></div>
        <div><div class="detail-kv-label">Policy Expiry Date</div><div class="detail-kv-val">${Utils.formatDate(expiryISO)}</div></div>
      </div>

      <div class="elig-grid-3" style="align-items:end;">
        <div>
          <label class="ins-label" for="wfPolicyStatus">Policy Status</label>
          <select id="wfPolicyStatus" class="ins-select">
            <option value="Active" ${this.draft.policyStatusOverride === "Active" ? "selected" : ""}>Active</option>
            <option value="Expired" ${this.draft.policyStatusOverride === "Expired" ? "selected" : ""}>Expired</option>
            <option value="Inactive" ${this.draft.policyStatusOverride === "Inactive" ? "selected" : ""}>Inactive</option>
            <option value="Suspended" ${this.draft.policyStatusOverride === "Suspended" ? "selected" : ""}>Suspended</option>
            <option value="Unable to Verify" ${this.draft.policyStatusOverride === "Unable to Verify" ? "selected" : ""}>Unable to Verify</option>
          </select>
        </div>
        <div>
          <label class="ins-label" for="wfNetworkStatus">Insurance Network Status</label>
          <select id="wfNetworkStatus" class="ins-select">
            <option value="In Network" ${this.draft.networkStatusOverride === "In Network" ? "selected" : ""}>In Network</option>
            <option value="Out of Network" ${this.draft.networkStatusOverride === "Out of Network" ? "selected" : ""}>Out of Network</option>
            <option value="Unable to Verify" ${this.draft.networkStatusOverride === "Unable to Verify" ? "selected" : ""}>Unable to Verify</option>
          </select>
        </div>
        <div>
          <button type="button" class="ins-btn ins-btn-primary" style="width:100%;" onclick="EligibilityModule.simulatePolicyVerify()">
            <i data-lucide="refresh-cw"></i>
            <span>Verify Policy (Simulated)</span>
          </button>
        </div>
      </div>
    `;
  },

  simulatePolicyVerify() {
    const pol = this.draft.patient.policy;
    this.draft.policyVerifiedSimulated = true;
    this.draft.policyStatusOverride = pol.status;
    this.draft.networkStatusOverride = pol.networkStatus;
    Utils.showToast(`Simulated insurer check complete: Policy is ${pol.status} (${pol.networkStatus}).`, pol.status === "Active" ? "success" : "warning");
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  computeFinancialEstimate() {
    const pol = this.draft.patient.policy;
    const cost = Number(this.draft.service.estimatedCost) || 0;
    const availBalance = Math.max(0, pol.sumInsured - pol.utilizedAmount);

    if (this.draft.policyStatusOverride !== "Active" || pol.benefits.every(b => b.status === "Not Covered")) {
      return { availBalance, estCoverage: 0, estPatient: cost };
    }

    const afterDeductible = Math.max(0, cost - pol.deductible);
    const capped = pol.subLimit > 0 ? Math.min(afterDeductible, pol.subLimit) : afterDeductible;
    const afterCopay = capped * (1 - (pol.copayPercent / 100));
    const estCoverage = Math.min(availBalance, Math.round(afterCopay));
    const estPatient = Math.max(0, cost - estCoverage);
    return { availBalance, estCoverage, estPatient };
  },

  renderStep4() {
    const pol = this.draft.patient.policy;
    const fin = this.computeFinancialEstimate();
    return `
      <div class="elig-section-title">Step 4: Benefits &amp; Coverage</div>
      <div class="elig-grid-4" style="margin-bottom:16px;">
        <div class="fin-box"><div class="fin-label">Total Sum Insured</div><div class="fin-amount">${Utils.formatINR(pol.sumInsured)}</div></div>
        <div class="fin-box"><div class="fin-label">Utilized Amount</div><div class="fin-amount">${Utils.formatINR(pol.utilizedAmount)}</div></div>
        <div class="fin-box"><div class="fin-label">Available Balance</div><div class="fin-amount">${Utils.formatINR(fin.availBalance)}</div></div>
        <div class="fin-box"><div class="fin-label">Deductible / Co-pay</div><div class="fin-amount">${Utils.formatINR(pol.deductible)} / ${pol.copayPercent}%</div></div>
        <div class="fin-box"><div class="fin-label">Applicable Sub-limit</div><div class="fin-amount">${pol.subLimit > 0 ? Utils.formatINR(pol.subLimit) : "None"}</div></div>
        <div class="fin-box"><div class="fin-label">Est. Patient Contribution</div><div class="fin-amount">${Utils.formatINR(fin.estPatient)}</div></div>
      </div>

      <div class="elig-section-title">Coverage Details</div>
      <div class="table-scroll" style="margin-bottom:16px; border:1px solid #E5E7EB; border-radius:8px;">
        <table class="ins-table" style="min-width:680px;">
          <thead>
            <tr>
              <th>Benefit / Service Category</th>
              <th>Coverage Status</th>
              <th class="num">Coverage Limit</th>
              <th class="num">Available Balance</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            ${pol.benefits.map(b => `
              <tr>
                <td style="font-weight:600;">${Utils.escapeHtml(b.category)}</td>
                <td><span class="type-badge">${Utils.escapeHtml(b.status)}</span></td>
                <td class="num">${Utils.formatINR(b.limit)}</td>
                <td class="num">${Utils.formatINR(b.balance)}</td>
                <td>${Utils.escapeHtml(b.remarks)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>

      <div class="elig-section-title">Applicable Policy Conditions</div>
      <div class="elig-grid-3">
        <div><div class="detail-kv-label">Waiting Period</div><div class="detail-kv-val">${Utils.escapeHtml(pol.waitingPeriod)}</div></div>
        <div><div class="detail-kv-label">Policy Exclusions</div><div class="detail-kv-val">${Utils.escapeHtml(pol.exclusions)}</div></div>
        <div><div class="detail-kv-label">Room Rent Limit</div><div class="detail-kv-val">${Utils.escapeHtml(pol.roomRentLimit)}</div></div>
        <div><div class="detail-kv-label">Pre-authorization Required</div><div class="detail-kv-val">${pol.preAuthRequired ? "Yes" : "No"}</div></div>
        <div><div class="detail-kv-label">Network Restrictions</div><div class="detail-kv-val">${Utils.escapeHtml(pol.networkRestrictions)}</div></div>
        <div><div class="detail-kv-label">Treatment Limitations</div><div class="detail-kv-val">${Utils.escapeHtml(pol.treatmentLimitations)}</div></div>
      </div>
    `;
  },

  renderStep5() {
    const s = this.draft.service;
    const fin = this.computeFinancialEstimate();
    const isEmergency = s.priority === "Emergency";

    return `
      <div class="elig-section-title">Step 5: Requested Service Verification</div>
      ${isEmergency ? `
        <div class="elig-banner elig-banner-danger">
          <i data-lucide="siren"></i>
          <span><strong>Emergency – Insurance Verification May Follow.</strong> Never delay or block emergency medical care because of insurance verification.</span>
        </div>
      ` : `
        <div class="elig-banner elig-banner-warning">
          <i data-lucide="shield-alert"></i>
          <span>Non-emergency service: completed eligibility verification is required before the insurance-covered service proceeds.</span>
        </div>
      `}

      <div class="elig-grid-3" style="margin-bottom:16px;">
        <div>
          <label class="ins-label">Visit ID</label>
          <input type="text" class="ins-input" value="${Utils.escapeHtml(s.visitId)}" disabled>
        </div>
        <div>
          <label class="ins-label" for="wfDepartment">Department</label>
          <input type="text" id="wfDepartment" class="ins-input" value="${Utils.escapeHtml(s.department)}">
        </div>
        <div>
          <label class="ins-label" for="wfDoctor">Treating Doctor</label>
          <input type="text" id="wfDoctor" class="ins-input" value="${Utils.escapeHtml(s.treatingDoctor)}">
        </div>
        <div style="grid-column: span 2;">
          <label class="ins-label" for="wfServiceName">Requested Service / Procedure</label>
          <input type="text" id="wfServiceName" class="ins-input" value="${Utils.escapeHtml(s.requestedService)}">
        </div>
        <div>
          <label class="ins-label" for="wfPlannedDate">Planned Service Date</label>
          <input type="date" id="wfPlannedDate" class="ins-input" value="${Utils.escapeHtml(s.plannedServiceDate)}">
        </div>
        <div>
          <label class="ins-label" for="wfEstCost">Estimated Service Cost (₹)</label>
          <input type="number" id="wfEstCost" class="ins-input" value="${s.estimatedCost}">
        </div>
        <div>
          <label class="ins-label" for="wfServiceType">Service Type</label>
          <select id="wfServiceType" class="ins-select">
            ${["OPD Consultation", "Diagnostic Test", "Planned Admission", "Surgery", "Day Care Procedure", "Other Treatment"].map(t => `<option value="${t}" ${s.serviceType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="ins-label" for="wfPriority">Priority</label>
          <select id="wfPriority" class="ins-select">
            ${["Routine", "Urgent", "Emergency"].map(pr => `<option value="${pr}" ${s.priority === pr ? "selected" : ""}>${pr}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="elig-section-title">Financial Estimate (Not Guaranteed Insurer Payment)</div>
      <div class="elig-grid-3">
        <div class="fin-box"><div class="fin-label">Estimated Service Cost</div><div class="fin-amount">${Utils.formatINR(s.estimatedCost)}</div></div>
        <div class="fin-box"><div class="fin-label">Estimated Insurance Coverage</div><div class="fin-amount">${Utils.formatINR(fin.estCoverage)}</div></div>
        <div class="fin-box"><div class="fin-label">Estimated Patient Contribution</div><div class="fin-amount">${Utils.formatINR(fin.estPatient)}</div></div>
      </div>
    `;
  },

  computeAssessment() {
    const p = this.draft.patient;
    const pol = p.policy;
    const idOk = this.draft.identity.status === "Verified" && this.draft.identity.nameConfirmed && this.draft.identity.dobConfirmed && this.draft.identity.idConfirmed && this.draft.identity.membershipConfirmed;
    const polActive = this.draft.policyStatusOverride === "Active";
    const polPending = this.draft.policyStatusOverride === "Unable to Verify";
    const fin = this.computeFinancialEstimate();
    const isEmergency = this.draft.service.priority === "Emergency";

    const excluded = pol.benefits.every(b => b.status === "Not Covered");
    const partialBenefit = pol.benefits.some(b => b.status === "Partially Covered") || pol.copayPercent > 0 || pol.subLimit > 0 || fin.availBalance < this.draft.service.estimatedCost;

    const checklist = [
      { item: "Patient Identity", status: idOk ? "Verified" : (this.draft.identity.status === "Information Mismatch" ? "Failed" : "Pending") },
      { item: "Patient Membership Eligibility", status: this.draft.identity.membershipConfirmed ? "Verified" : "Pending" },
      { item: "Insurance Policy Validity", status: polActive ? "Verified" : (polPending ? "Pending" : "Failed") },
      { item: "Requested Service Coverage", status: excluded ? "Failed" : (polActive ? "Verified" : "Pending") },
      { item: "Available Benefits", status: polActive && !excluded ? "Verified" : (polPending ? "Pending" : "Failed") },
      { item: "Waiting Period and Exclusions", status: excluded ? "Failed" : (polActive ? "Verified" : "Not Applicable") },
      { item: "Applicable Financial Limits", status: polActive ? "Verified" : "Pending" },
      { item: "Pre-authorization Requirement", status: pol.preAuthRequired ? (polActive ? "Verified" : "Pending") : "Not Applicable" }
    ];

    let status = "Eligible";
    let reason = "Patient identity, active policy, and requested service coverage verified.";

    if (isEmergency && (polPending || !idOk)) {
      status = "Pending Verification";
      reason = "Emergency – Insurance Verification May Follow. Clinical care proceeded without delay.";
    } else if (!idOk || polPending) {
      status = "Pending Verification";
      reason = !idOk ? "Patient identity or membership verification is incomplete or mismatched." : "Unable to confirm policy validity; retained as Pending Verification.";
    } else if (!polActive || excluded || fin.availBalance <= 0) {
      status = "Not Eligible";
      reason = !polActive ? `Policy status is ${this.draft.policyStatusOverride}.` : (excluded ? "Requested service is excluded under policy terms." : "Insufficient available coverage balance.");
    } else if (partialBenefit) {
      status = "Partially Eligible";
      reason = "Limited coverage applies due to co-payment, sub-limit, deductible, or partial balance.";
    }

    return { checklist, status, reason, fin, isEmergency };
  },

  renderStep6() {
    const assess = this.computeAssessment();
    const s = AppLayout.session;
    const pol = this.draft.patient.policy;
    const selectedDecision = this.draft.decisionOverride || assess.status;

    return `
      <div class="elig-section-title">Step 6: Consolidated Verification Checklist &amp; Eligibility Decision</div>

      <div class="elig-banner elig-banner-info">
        <i data-lucide="info"></i>
        <span>Eligibility verification confirms policy/benefit status only and must not be treated as claim approval or a guarantee of insurer payment.</span>
      </div>

      ${pol.preAuthRequired ? `
        <div class="elig-banner elig-banner-warning">
          <i data-lucide="file-check-2"></i>
          <span><strong>Pre-authorization Required:</strong> This service requires insurer pre-authorization before planned delivery.</span>
        </div>
      ` : ""}

      <div style="border:1px solid #E5E7EB; border-radius:8px; margin-bottom:16px;">
        ${assess.checklist.map(c => `
          <div class="elig-checklist-row">
            <span style="font-weight:600;">${Utils.escapeHtml(c.item)}</span>
            <span class="type-badge">${Utils.escapeHtml(c.status)}</span>
          </div>
        `).join("")}
      </div>

      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div>
          <label class="ins-label" for="wfDecision">Final Eligibility Decision</label>
          <select id="wfDecision" class="ins-select">
            <option value="Eligible" ${selectedDecision === "Eligible" ? "selected" : ""}>Eligible</option>
            <option value="Partially Eligible" ${selectedDecision === "Partially Eligible" ? "selected" : ""}>Partially Eligible</option>
            <option value="Not Eligible" ${selectedDecision === "Not Eligible" ? "selected" : ""}>Not Eligible</option>
            <option value="Pending Verification" ${selectedDecision === "Pending Verification" ? "selected" : ""}>Pending Verification</option>
          </select>
        </div>
        <div><div class="detail-kv-label">Verified By</div><div class="detail-kv-val">${Utils.escapeHtml(s.name)} (${Utils.escapeHtml(s.employeeId)})</div></div>
        <div><div class="detail-kv-label">Verification Date &amp; Time</div><div class="detail-kv-val">${Utils.formatDateTime(new Date())}</div></div>
      </div>

      <div class="ins-form-group">
        <label class="ins-label">Decision Reason</label>
        <input type="text" id="wfDecisionReason" class="ins-input" value="${Utils.escapeHtml(assess.reason)}">
      </div>
      <div class="ins-form-group" style="margin-bottom:0;">
        <label class="ins-label" for="wfOfficerRemarks">Officer Remarks</label>
        <input type="text" id="wfOfficerRemarks" class="ins-input" placeholder="Add verification remarks or financial counselling notes..." value="${Utils.escapeHtml(this.draft.officerRemarks)}">
      </div>
    `;
  },

  bindStepEvents() {
    if (this.step === 1) {
      document.getElementById("wfPatientSearch")?.addEventListener("input", (e) => {
        this.draft.patientSearchQuery = e.target.value;
        this.renderWorkflow(AppLayout.getModuleContainer());
        const inp = document.getElementById("wfPatientSearch");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
    } else if (this.step === 2) {
      const syncId = () => {
        this.draft.identity.nameConfirmed = document.getElementById("chkNameMatch")?.checked || false;
        this.draft.identity.dobConfirmed = document.getElementById("chkDobMatch")?.checked || false;
        this.draft.identity.idConfirmed = document.getElementById("chkIdMatch")?.checked || false;
        this.draft.identity.membershipConfirmed = document.getElementById("chkMemMatch")?.checked || false;
        this.draft.identity.method = document.getElementById("wfIdMethod")?.value || "Hospital Registration Record";
        this.draft.identity.status = document.getElementById("wfIdStatus")?.value || "Not Verified";
        this.draft.identity.remarks = document.getElementById("wfIdRemarks")?.value || "";
      };
      ["chkNameMatch", "chkDobMatch", "chkIdMatch", "chkMemMatch", "wfIdMethod", "wfIdStatus", "wfIdRemarks"].forEach(id => {
        document.getElementById(id)?.addEventListener("change", syncId);
        document.getElementById(id)?.addEventListener("input", syncId);
      });
    } else if (this.step === 3) {
      document.getElementById("wfPolicyStatus")?.addEventListener("change", (e) => {
        this.draft.policyStatusOverride = e.target.value;
      });
      document.getElementById("wfNetworkStatus")?.addEventListener("change", (e) => {
        this.draft.networkStatusOverride = e.target.value;
      });
    } else if (this.step === 5) {
      const syncSvc = () => {
        this.draft.service.department = document.getElementById("wfDepartment")?.value || "";
        this.draft.service.treatingDoctor = document.getElementById("wfDoctor")?.value || "";
        this.draft.service.requestedService = document.getElementById("wfServiceName")?.value || "";
        this.draft.service.plannedServiceDate = document.getElementById("wfPlannedDate")?.value || "";
        this.draft.service.estimatedCost = Number(document.getElementById("wfEstCost")?.value) || 0;
        this.draft.service.serviceType = document.getElementById("wfServiceType")?.value || "Planned Admission";
        this.draft.service.priority = document.getElementById("wfPriority")?.value || "Routine";
      };
      ["wfDepartment", "wfDoctor", "wfServiceName", "wfPlannedDate", "wfEstCost", "wfServiceType", "wfPriority"].forEach(id => {
        document.getElementById(id)?.addEventListener("change", syncSvc);
      });
    } else if (this.step === 6) {
      document.getElementById("wfDecision")?.addEventListener("change", (e) => {
        this.draft.decisionOverride = e.target.value;
      });
      document.getElementById("wfOfficerRemarks")?.addEventListener("input", (e) => {
        this.draft.officerRemarks = e.target.value;
      });
    }
  },

  nextStep() {
    if (this.step === 1 && !this.draft.patient) {
      Utils.showToast("Please select a patient record to proceed.", "error");
      return;
    }
    if (this.step < 6) {
      this.step++;
      this.renderWorkflow(AppLayout.getModuleContainer());
    }
  },

  prevStep() {
    if (this.step > 1) {
      this.step--;
      this.renderWorkflow(AppLayout.getModuleContainer());
    }
  },

  saveVerification(actionType) {
    if (!this.draft || !this.draft.patient) {
      Utils.showToast("Select a patient before saving.", "error");
      return;
    }
    const assess = this.computeAssessment();
    let finalStatus = actionType === "Pending Verification" ? "Pending Verification" : (this.draft.decisionOverride || assess.status);

    const idVerified = this.draft.identity.status === "Verified" && this.draft.identity.nameConfirmed && this.draft.identity.dobConfirmed && this.draft.identity.idConfirmed && this.draft.identity.membershipConfirmed;
    if (finalStatus === "Eligible" && !idVerified) {
      Utils.showToast("Cannot mark an unverified patient as Eligible.", "error");
      return;
    }

    const p = this.draft.patient;
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const verifId = this.draft.editingId || `ELG-2026-${String(this.records.length + 1).padStart(4, "0")}`;
    const reasonEl = document.getElementById("wfDecisionReason");

    const record = {
      verificationId: verifId,
      patientId: p.patientId,
      patientName: p.fullName,
      dob: p.dob,
      age: p.age,
      gender: p.gender,
      mobile: p.mobile,
      visitId: this.draft.service.visitId,
      visitType: p.visitType,
      insuranceProvider: p.policy.provider,
      policyNumber: p.policy.policyNumber,
      requestedService: this.draft.service.requestedService,
      serviceType: this.draft.service.serviceType,
      priority: this.draft.service.priority,
      plannedServiceDate: this.draft.service.plannedServiceDate,
      verificationDate: Utils.getRelativeDateISO(0),
      verificationDateTime: nowStr,
      eligibilityStatus: finalStatus,
      preAuthRequired: p.policy.preAuthRequired,
      isEmergency: this.draft.service.priority === "Emergency",
      estimatedCost: this.draft.service.estimatedCost,
      estimatedCoverage: assess.fin.estCoverage,
      estimatedPatientContribution: assess.fin.estPatient,
      decisionReason: reasonEl ? reasonEl.value : assess.reason,
      officerRemarks: this.draft.officerRemarks || "Verification saved.",
      verifiedBy: `${s.name} (${s.employeeId})`,
      referenceId: `REF-ELG-${Math.floor(10000 + Math.random() * 89999)}`,
      validity: finalStatus === "Pending Verification" ? "Pending completion" : `Valid until ${Utils.formatDate(Utils.getRelativeDateISO(7))}`,
      identityVerification: {
        method: this.draft.identity.method,
        maskedDoc: p.maskedGovId,
        status: this.draft.identity.status,
        remarks: this.draft.identity.remarks || "—"
      },
      checklist: assess.checklist,
      history: [
        {
          action: `${finalStatus}${this.draft.reverifiedFromId ? ` (Reverified from ${this.draft.reverifiedFromId})` : ""}`,
          date: nowStr,
          by: `${s.name} (${s.employeeId})`,
          remarks: this.draft.officerRemarks || assess.reason
        }
      ]
    };

    if (this.draft.editingId) {
      const idx = this.records.findIndex(r => r.verificationId === this.draft.editingId);
      if (idx !== -1) this.records[idx] = record;
      else this.records.unshift(record);
    } else {
      this.records.unshift(record);
    }

    EligibilityData.saveRecords(this.records);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Eligibility Check", category: "Eligibility Verification", action: "Eligibility Decision Recorded", entityType: "Eligibility", entityId: verifId, newState: finalStatus, outcome: "Success", remarks: `${p.fullName} (${p.patientId})` });
    Utils.showToast(`Verification ${verifId} saved as ${finalStatus}.`, "success");
    this.mode = "list";
    this.draft = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // VIEW ELIGIBILITY DETAILS
  // =========================================================================
  viewDetails(verificationId) {
    const rec = this.records.find(r => r.verificationId === verificationId);
    if (!rec) return;
    this.viewingRecord = rec;
    this.mode = "details";
    this.renderDetailsView(AppLayout.getModuleContainer());
  },

  renderDetailsView(container) {
    const r = this.viewingRecord;
    const p = EligibilityData.patients.find(pt => pt.patientId === r.patientId) || EligibilityData.patients[0];
    const existingPreAuth = typeof PreAuthData !== "undefined"
      ? PreAuthData.findActiveDuplicate(r.patientId, r.policyNumber, r.visitId, r.requestedService)
      : null;
    const canReqPreAuth = r.preAuthRequired && (r.eligibilityStatus === "Eligible" || r.eligibilityStatus === "Partially Eligible" || r.isEmergency);

    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap">
          <h1>Verification Summary — ${Utils.escapeHtml(r.verificationId)}</h1>
          <p>Read-only eligibility verification record for ${Utils.escapeHtml(r.patientName)} (${Utils.escapeHtml(r.patientId)}).</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="EligibilityModule.cancelWorkflow()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="window.print()">
            <i data-lucide="printer"></i>
            <span>Print Verification Summary</span>
          </button>
          ${existingPreAuth
            ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="PreAuthModule.openView('${Utils.escapeHtml(existingPreAuth.requestId)}', 'details'); AppLayout.navigate('preauth');">View Request (${Utils.escapeHtml(existingPreAuth.status)})</button>`
            : (canReqPreAuth ? `<button type="button" class="ins-btn ins-btn-primary" onclick="PreAuthModule.startFromEligibility('${Utils.escapeHtml(r.verificationId)}')">Request Pre-Approval</button>` : "")
          }
          <button type="button" class="ins-btn ins-btn-primary" onclick="EligibilityModule.reverify('${Utils.escapeHtml(r.verificationId)}')">
            <i data-lucide="refresh-cw"></i>
            <span>Reverify</span>
          </button>
        </div>
      </div>

      <div class="elig-grid-2" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Verification Summary &amp; Decision</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Verification ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.verificationId)}</div></div>
            <div><div class="detail-kv-label">Eligibility Status</div><div class="detail-kv-val"><span class="elig-badge ${this.getBadgeClass(r.eligibilityStatus)}">${Utils.escapeHtml(r.eligibilityStatus)}</span></div></div>
            <div><div class="detail-kv-label">Reference ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.referenceId)}</div></div>
            <div><div class="detail-kv-label">Pre-authorization Required</div><div class="detail-kv-val">${r.preAuthRequired ? "Yes — Required" : "No"}</div></div>
            <div><div class="detail-kv-label">Verified By</div><div class="detail-kv-val">${Utils.escapeHtml(r.verifiedBy)}</div></div>
            <div><div class="detail-kv-label">Date &amp; Time</div><div class="detail-kv-val">${Utils.escapeHtml(r.verificationDateTime)}</div></div>
            <div style="grid-column:span 2;"><div class="detail-kv-label">Decision Reason</div><div class="detail-kv-val">${Utils.escapeHtml(r.decisionReason)}</div></div>
          </div>
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Patient &amp; Identity Verification</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Patient Name</div><div class="detail-kv-val">${Utils.escapeHtml(r.patientName)}</div></div>
            <div><div class="detail-kv-label">Patient ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.patientId)}</div></div>
            <div><div class="detail-kv-label">DOB / Gender</div><div class="detail-kv-val">${Utils.formatDate(r.dob)} / ${Utils.escapeHtml(r.gender)}</div></div>
            <div><div class="detail-kv-label">Visit ID / Type</div><div class="detail-kv-val">${Utils.escapeHtml(r.visitId)} (${Utils.escapeHtml(r.visitType)})</div></div>
            <div><div class="detail-kv-label">Identity Method</div><div class="detail-kv-val">${Utils.escapeHtml(r.identityVerification.method)}</div></div>
            <div><div class="detail-kv-label">Identity Status</div><div class="detail-kv-val">${Utils.escapeHtml(r.identityVerification.status)}</div></div>
          </div>
        </div>
      </div>

      <div class="elig-grid-2" style="margin-bottom:14px;">
        <div class="ins-card">
          <div class="elig-section-title">Insurance Policy &amp; Benefits</div>
          <div class="elig-grid-2">
            <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)}</div></div>
            <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.policyNumber)}</div></div>
            <div><div class="detail-kv-label">Sum Insured</div><div class="detail-kv-val">${Utils.formatINR(p.policy.sumInsured)}</div></div>
            <div><div class="detail-kv-label">Network Status</div><div class="detail-kv-val">${Utils.escapeHtml(p.policy.networkStatus)}</div></div>
          </div>
        </div>

        <div class="ins-card">
          <div class="elig-section-title">Requested Service &amp; Financial Estimate</div>
          <div class="elig-grid-2">
            <div style="grid-column:span 2;"><div class="detail-kv-label">Requested Service</div><div class="detail-kv-val">${Utils.escapeHtml(r.requestedService)} (${Utils.escapeHtml(r.priority)})</div></div>
            <div><div class="detail-kv-label">Est. Service Cost</div><div class="detail-kv-val">${Utils.formatINR(r.estimatedCost)}</div></div>
            <div><div class="detail-kv-label">Est. Insurance Coverage</div><div class="detail-kv-val">${Utils.formatINR(r.estimatedCoverage)}</div></div>
            <div><div class="detail-kv-label">Est. Patient Contribution</div><div class="detail-kv-val">${Utils.formatINR(r.estimatedPatientContribution)}</div></div>
            <div><div class="detail-kv-label">Validity</div><div class="detail-kv-val">${Utils.escapeHtml(r.validity)}</div></div>
          </div>
        </div>
      </div>

      <div class="ins-card">
        <div class="elig-section-title">Verification History</div>
        <div class="history-list">
          ${r.history.map(h => `
            <div class="history-item">
              <div class="history-top">
                <strong>${Utils.escapeHtml(h.action)}</strong>
                <span style="font-size:11px; color:#6B7280;">${Utils.escapeHtml(h.date)}</span>
              </div>
              <div class="history-meta">By: ${Utils.escapeHtml(h.by)}</div>
              <div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }
};
