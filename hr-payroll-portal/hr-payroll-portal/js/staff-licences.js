/**
 * STAFF-LICENCES.JS
 * Module 3 (HR-P1-003): Staff Records, Professional Identity Linkage, Contracts, Compensation & Documents
 * Module 4 (HR-P1-004): Licence & Credential Tracking, Regulatory Deadlines, CPD & Pharmacy Council Sync
 */

const StaffLicencesModule = {
  staffState: {
    search: "",
    department: "All",
    role: "All",
    contractType: "All",
    status: "All",
    sortBy: "id",
    sortDir: "asc",
    page: 1,
    pageSize: 8
  },
  licenceState: {
    filter: "Action Needed",
    search: "",
    page: 1,
    pageSize: 8
  },
  docState: {
    search: "",
    category: "All",
    status: "All",
    showArchived: false
  },

  DOCUMENT_CATEGORIES: [
    "Personal Identity",
    "Employment & Contracts",
    "Education & Qualifications",
    "Professional Licences & Credentials",
    "CPD & Training",
    "Payroll Documents",
    "Medical Fitness Documents",
    "Leave Supporting Documents",
    "Other Documents"
  ],

  CONFIDENTIAL_CATEGORIES: [
    "Personal Identity",
    "Medical Fitness Documents",
    "Payroll Documents"
  ],

  // Prototype IndexedDB Blob Store for actual uploaded file persistence across browser refreshes
  DocBlobStore: {
    DB_NAME: "medora_hr_doc_blobs_v1",
    STORE_NAME: "blobs",
    _open() {
      return new Promise((resolve, reject) => {
        if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
        const req = indexedDB.open(this.DB_NAME, 1);
        req.onupgradeneeded = () => {
          if (!req.result.objectStoreNames.contains(this.STORE_NAME)) {
            req.result.createObjectStore(this.STORE_NAME);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },
    async put(key, dataUrl) {
      try {
        const idb = await this._open();
        return await new Promise((resolve, reject) => {
          const tx = idb.transaction(this.STORE_NAME, "readwrite");
          tx.objectStore(this.STORE_NAME).put(dataUrl, key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => reject(tx.error);
        });
      } catch (e) {
        return false; // Fallback to DataStore dataUrl in non-IDB environments
      }
    },
    async get(key) {
      try {
        const idb = await this._open();
        return await new Promise((resolve, reject) => {
          const tx = idb.transaction(this.STORE_NAME, "readonly");
          const req = tx.objectStore(this.STORE_NAME).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      } catch (e) {
        return null;
      }
    }
  },

  staffView: "directory", // directory | onboarding
  onboarding: null,

  ONBOARDING_DOC_SLOTS: [
    // Personal Identity
    { key: "national_id", group: "Personal Identity", category: "Personal Identity", label: "National ID / Passport", clinicalReq: true, nonClinicalReq: true, hasExpiry: true },
    { key: "profile_photo", group: "Personal Identity", category: "Personal Identity", label: "Profile Photograph", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    // Employment
    { key: "appointment_letter", group: "Employment", category: "Employment & Contracts", label: "Appointment Letter", clinicalReq: true, nonClinicalReq: true, hasExpiry: false },
    { key: "employment_contract", group: "Employment", category: "Employment & Contracts", label: "Employment Contract", clinicalReq: true, nonClinicalReq: true, hasExpiry: true },
    { key: "experience_cert", group: "Employment", category: "Employment & Contracts", label: "Previous Experience Certificate", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    // Education & Qualifications
    { key: "degree_cert", group: "Education & Qualifications", category: "Education & Qualifications", label: "Degree Certificate", clinicalReq: true, nonClinicalReq: true, hasExpiry: false },
    { key: "edu_qual_docs", group: "Education & Qualifications", category: "Education & Qualifications", label: "Educational Qualification Documents", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    { key: "training_certs", group: "Education & Qualifications", category: "CPD & Training", label: "Training Certificates", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    // Professional Credentials
    { key: "prof_licence", group: "Professional Credentials", category: "Professional Licences & Credentials", label: "Professional Licence", clinicalReq: true, nonClinicalReq: false, hasExpiry: true },
    { key: "prof_reg_cert", group: "Professional Credentials", category: "Professional Licences & Credentials", label: "Professional Registration Certificate", clinicalReq: true, nonClinicalReq: false, hasExpiry: true },
    { key: "licence_renewal", group: "Professional Credentials", category: "Professional Licences & Credentials", label: "Licence Renewal Documents", clinicalReq: false, nonClinicalReq: false, hasExpiry: true },
    { key: "cpd_certs", group: "Professional Credentials", category: "CPD & Training", label: "CPD Certificates", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    // Payroll
    { key: "bank_proof", group: "Payroll", category: "Payroll Documents", label: "Bank Account Proof", clinicalReq: true, nonClinicalReq: true, hasExpiry: false },
    { key: "tax_docs", group: "Payroll", category: "Payroll Documents", label: "Applicable Tax Documents", clinicalReq: false, nonClinicalReq: false, hasExpiry: false },
    // Other Supporting Documents
    { key: "medical_fitness", group: "Other Supporting Documents", category: "Medical Fitness Documents", label: "Medical Fitness Certificate", clinicalReq: true, nonClinicalReq: false, hasExpiry: true }
  ],

  initOnboarding(draftId = "") {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    if (draftId) {
      const draft = (db.onboardingDrafts || []).find(d => d.draftId === draftId);
      if (draft) {
        this.onboarding = JSON.parse(JSON.stringify(draft));
        this.staffView = "onboarding";
        return;
      }
    }
    let num = db.staffRecords.length + 1;
    let nextId = `EMP-${String(num).padStart(3, "0")}`;
    while (db.staffRecords.some(s => s.id === nextId)) {
      num++;
      nextId = `EMP-${String(num).padStart(3, "0")}`;
    }
    this.onboarding = {
      draftId: "",
      step: 1,
      identityMode: "existing", // existing | register
      identitySearch: "",
      pendingIdentityRequestId: "",
      newIdentity: {
        fullName: "",
        dob: "",
        email: "",
        phone: "",
        address: "",
        nationality: "Ghanaian",
        category: "Clinical",
        profession: "",
        council: "Medical and Dental Council (Ghana)",
        qualifications: "",
        licenceNumber: ""
      },
      mpiId: "",
      staffId: nextId,
      facility,
      employmentScope: "Clinical Practice",
      department: "General Medicine",
      designation: "",
      reportingManager: "Medical Director",
      startDate: DataStore.TODAY,
      contractType: "Full-Time",
      contractStart: DataStore.TODAY,
      contractEnd: "",
      workingHours: "40 hrs/week",
      compType: "Monthly Salary + Bonus",
      monthlySalary: 5000,
      defaultBonus: 0,
      perHourRate: 0,
      perPatientRate: 0,
      perConsultationRate: 0,
      otherEarnings: 0,
      paymentDetails: {
        method: "Bank Transfer",
        accountHolderName: "",
        bankName: "",
        branchName: "",
        accountNumber: "",
        bankCode: "",
        accountType: "Savings",
        momoProvider: "MTN MoMo (Demo)",
        momoNumber: "",
        authNote: ""
      },
      docs: {},
      additionalDocs: []
    };
    this.staffView = "onboarding";
  },

  isClinicalRole(department, designation) {
    const clinicalDepts = ["General Medicine", "Pharmacy", "Nursing", "Laboratory", "Pediatrics"];
    const d = (designation || "").toLowerCase();
    if (clinicalDepts.includes(department)) return true;
    return /(doctor|physician|nurse|midwife|pharmacist|lab|pediatric|clinician|medical)/i.test(d);
  },

  getDocRequirementStatus(slot, ob) {
    const isClinical = this.isClinicalRole(ob.department, ob.designation);
    if (!isClinical && slot.group === "Professional Credentials") {
      return { required: false, statusLabel: "Not Applicable" };
    }
    const req = isClinical ? slot.clinicalReq : slot.nonClinicalReq;
    return { required: req, statusLabel: req ? "Required (Policy)" : "Optional" };
  },

  renderStaffPage(container, params = {}) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();

    if (params.action === "add") {
      if (this.staffView !== "onboarding" || !this.onboarding || (params.draftId && this.onboarding.draftId !== params.draftId)) {
        this.initOnboarding(params.draftId || "");
      }
    } else if (this.staffView === "onboarding") {
      this.staffView = "directory";
    }
    if (this.staffView === "onboarding" && this.onboarding) {
      this.renderOnboardingWorkspace(container);
      return;
    }
    if (params.staffId) {
      setTimeout(() => this.openEmployeeDrawer(params.staffId, params.section || "employment"), 30);
    }

    const facilityStaff = db.staffRecords.filter(s => s.facility === facility);
    const roles = [...new Set(facilityStaff.map(s => s.designation))];
    const contracts = ["Permanent", "Full-Time", "Part-Time", "Contractual", "Locum", "Temporary"];
    const statuses = ["Active", "On Probation", "On Leave", "Inactive"];

    const q = this.staffState.search.toLowerCase();
    let filtered = facilityStaff.filter(s => {
      if (this.staffState.department !== "All" && s.department !== this.staffState.department) return false;
      if (this.staffState.role !== "All" && s.designation !== this.staffState.role) return false;
      if (this.staffState.contractType !== "All" && s.contractType !== this.staffState.contractType) return false;
      if (this.staffState.status !== "All" && s.status !== this.staffState.status) return false;
      if (q && !(s.id.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q) || s.mpiId.toLowerCase().includes(q) || s.department.toLowerCase().includes(q))) return false;
      return true;
    });

    filtered.sort((a, b) => {
      const av = String(a[this.staffState.sortBy] || "").toLowerCase();
      const bv = String(b[this.staffState.sortBy] || "").toLowerCase();
      return this.staffState.sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / this.staffState.pageSize));
    if (this.staffState.page > totalPages) this.staffState.page = totalPages;
    const startIdx = (this.staffState.page - 1) * this.staffState.pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + this.staffState.pageSize);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Staff Records</h1>
          <div class="hr-page-meta">
            <span>Linked to Medora Professional Identities</span>
            <span>&bull;</span>
            <span>${DataStore.escapeHtml(facility)}</span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-primary" onclick="StaffLicencesModule.openAddStaffModal()">
            <i data-lucide="user-plus" style="width:15px;height:15px;"></i>
            <span>Add Staff (Link Identity)</span>
          </button>
        </div>
      </div>

      <div class="hr-card">
        <div class="hr-filter-bar">
          <input type="text" class="form-control" style="min-width:230px;" placeholder="Search Staff ID, Name, or MPI ID..." value="${DataStore.escapeHtml(this.staffState.search)}" oninput="StaffLicencesModule.staffState.search=this.value; StaffLicencesModule.staffState.page=1; Navigation.refresh();">
          <select class="form-control" onchange="StaffLicencesModule.staffState.department=this.value; StaffLicencesModule.staffState.page=1; Navigation.refresh();">
            <option value="All">All Departments</option>
            ${db.departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${this.staffState.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffLicencesModule.staffState.role=this.value; StaffLicencesModule.staffState.page=1; Navigation.refresh();">
            <option value="All">All Roles</option>
            ${roles.map(r => `<option value="${DataStore.escapeHtml(r)}" ${this.staffState.role === r ? 'selected' : ''}>${DataStore.escapeHtml(r)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffLicencesModule.staffState.contractType=this.value; StaffLicencesModule.staffState.page=1; Navigation.refresh();">
            <option value="All">All Contract Types</option>
            ${contracts.map(c => `<option value="${c}" ${this.staffState.contractType === c ? 'selected' : ''}>${c}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffLicencesModule.staffState.status=this.value; StaffLicencesModule.staffState.page=1; Navigation.refresh();">
            <option value="All">All Statuses</option>
            ${statuses.map(st => `<option value="${st}" ${this.staffState.status === st ? 'selected' : ''}>${st}</option>`).join("")}
          </select>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th class="sortable" onclick="StaffLicencesModule.sortStaff('id')">Staff ID</th>
                <th class="sortable" onclick="StaffLicencesModule.sortStaff('fullName')">Employee Name</th>
                <th>Professional Identity ID</th>
                <th class="sortable" onclick="StaffLicencesModule.sortStaff('department')">Department</th>
                <th>Job Role</th>
                <th>Contract Type</th>
                <th>Employment Status</th>
                <th>Licence Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0 ? `
                <tr><td colspan="9" class="text-center" style="padding:24px; color:#6B7280;">No staff records match the current filters.</td></tr>
              ` : pageRows.map(s => {
                const lic = db.licences.find(l => l.staffId === s.id);
                const licStatus = lic ? DataStore.computeLicenceStatus(lic) : "Not Linked";
                const licTone = licStatus === "Valid" ? "hr-badge-green" : (licStatus === "Expired" ? "hr-badge-red" : "hr-badge-amber");
                const empTone = s.status === "Active" ? "hr-badge-green" : (s.status === "Inactive" ? "hr-badge-red" : "hr-badge-amber");
                return `
                  <tr>
                    <td class="font-mono font-semibold">${DataStore.escapeHtml(s.id)}</td>
                    <td><strong>${DataStore.escapeHtml(s.fullName)}</strong></td>
                    <td class="font-mono" style="color:#4B5563;">${DataStore.escapeHtml(s.mpiId)}</td>
                    <td>${DataStore.escapeHtml(s.department)}</td>
                    <td>${DataStore.escapeHtml(s.designation)}</td>
                    <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(s.contractType)}</span></td>
                    <td><span class="hr-badge ${empTone}">${DataStore.escapeHtml(s.status)}</span></td>
                    <td><span class="hr-badge ${licTone}">${DataStore.escapeHtml(licStatus)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openEmployeeDrawer('${s.id}')">View Details</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div class="hr-pagination">
          <span>Showing ${total === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + this.staffState.pageSize, total)} of ${total} staff records</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" ${this.staffState.page <= 1 ? 'disabled' : ''} onclick="StaffLicencesModule.staffState.page--; Navigation.refresh();">Previous</button>
            <button type="button" class="btn btn-secondary btn-sm" ${this.staffState.page >= totalPages ? 'disabled' : ''} onclick="StaffLicencesModule.staffState.page++; Navigation.refresh();">Next</button>
          </div>
        </div>
      </div>
    `;
  },

  sortStaff(col) {
    if (this.staffState.sortBy === col) {
      this.staffState.sortDir = this.staffState.sortDir === "asc" ? "desc" : "asc";
    } else {
      this.staffState.sortBy = col;
      this.staffState.sortDir = "asc";
    }
    Navigation.refresh();
  },

  openAddStaffModal() {
    this.initOnboarding();
    Navigation.navigateTo("staff", { action: "add" });
  },

  renderOnboardingWorkspace(container) {
    const db = DataStore.get();
    const ob = this.onboarding;
    const identities = db.professionalIdentities || [];
    const selectedMpi = identities.find(i => i.mpiId === ob.mpiId);
    const isClinical = this.isClinicalRole(ob.department, ob.designation);
    const drafts = (db.onboardingDrafts || []).filter(d => d.facility === ob.facility);

    const stepTitles = [
      { n: 1, label: "Step 1 — Identity & Employment" },
      { n: 2, label: "Step 2 — Contract & Compensation" },
      { n: 3, label: "Step 3 — Documents & Review" }
    ];

    let stepBody = "";
    if (ob.step === 1) {
      const matchedIdentities = this.searchIdentities(ob.identitySearch || "");
      const currentUser = Auth.getCurrentUser();
      const canReg = Boolean(currentUser && currentUser.canRegisterProfessionalIdentity);
      const pendingReq = ob.pendingIdentityRequestId
        ? (db.identityRegistrationRequests || []).find(r => r.id === ob.pendingIdentityRequestId)
        : null;

      stepBody = `
        <div class="hr-banner-notice hr-banner-neutral">
          <span><strong>Medora Professional Identity Governance:</strong> Every staff record extends a unique Medora Professional ID (separate from login account activation). Duplicate identities and duplicate facility/scope employment are blocked.</span>
        </div>

        ${drafts.length > 0 ? `
          <div style="margin-bottom:14px; display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <span style="font-size:12px; font-weight:600; color:#4B5563;">Saved Onboarding Drafts:</span>
            ${drafts.map(d => `<button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.initOnboarding('${d.draftId}'); Navigation.refresh();">Resume ${DataStore.escapeHtml(d.staffId)} (${DataStore.escapeHtml(d.designation || 'Draft')})</button>`).join("")}
          </div>
        ` : ""}

        <div class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">Professional Identity Selection or Registration</h3>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-sm ${ob.identityMode === 'existing' ? 'btn-primary' : 'btn-secondary'}" onclick="StaffLicencesModule.onboarding.identityMode='existing'; Navigation.refresh();">Option 1 — Link Existing Medora Identity</button>
              <button type="button" class="btn btn-sm ${ob.identityMode === 'register' ? 'btn-primary' : 'btn-secondary'}" onclick="StaffLicencesModule.onboarding.identityMode='register'; Navigation.refresh();">Option 2 — Register New Professional</button>
            </div>
          </div>

          ${ob.identityMode === "existing" ? `
            <div class="hr-filter-bar">
              <input type="text" id="obIdentitySearchInput" class="form-control" style="min-width:280px;" placeholder="Search by Medora ID, name, email, or licence #..." value="${DataStore.escapeHtml(ob.identitySearch || '')}" oninput="StaffLicencesModule.filterOnboardingIdentities(this.value)">
            </div>
            <div class="settings-v2-form-grid" style="margin-bottom:14px;">
              <div class="settings-v2-field" style="grid-column:1 / -1;">
                <label>Verified Existing Medora Professional Identity *</label>
                <select id="obIdentitySelect" class="form-control" onchange="StaffLicencesModule.selectOnboardingMpi(this.value)">
                  <option value="">-- Select Matching Professional Identity (${matchedIdentities.length} found) --</option>
                  ${matchedIdentities.map(i => `<option value="${i.mpiId}" ${ob.mpiId === i.mpiId ? 'selected' : ''}>${DataStore.escapeHtml(i.mpiId)} — ${DataStore.escapeHtml(i.fullName)} | ${DataStore.escapeHtml(i.email)} | ${DataStore.escapeHtml(i.profession)}</option>`).join("")}
                </select>
              </div>
            </div>
            ${selectedMpi ? `
              <div class="hr-banner-notice hr-banner-neutral" style="margin-bottom:0;">
                <span><strong>Identity Selected:</strong> ${DataStore.escapeHtml(selectedMpi.fullName)} (${DataStore.escapeHtml(selectedMpi.mpiId)}) &bull; ${DataStore.escapeHtml(selectedMpi.primaryCouncil)} &bull; ${DataStore.escapeHtml(selectedMpi.phone || '')}</span>
              </div>
            ` : ""}
          ` : `
            <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:14px;">
              <span>
                <strong>Simulated Central Medora Identity Registration Service:</strong>
                ${canReg
                  ? "Authorized HR administrator: registering creates a unique Medora Professional ID (separate from login activation) and checks for duplicates. Credentials remain unverified until reviewed."
                  : "Restricted Authority: your role cannot directly issue a Medora ID. Submitting starts a Pending Identity Check request."}
              </span>
            </div>
            ${pendingReq ? `
              <div class="hr-banner-notice hr-banner-amber">
                <span><strong>Pending Identity Verification (${DataStore.escapeHtml(pendingReq.id)}):</strong> Registration request for ${DataStore.escapeHtml(pendingReq.fullName)} is awaiting authorized Medora Identity Officer approval.</span>
              </div>
            ` : `
              <div class="settings-v2-form-grid" style="margin-bottom:14px;">
                <div class="settings-v2-field"><label>Full Name *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.fullName)}" oninput="StaffLicencesModule.onboarding.newIdentity.fullName=this.value" placeholder="e.g., Dr. Kwesi Mensah"></div>
                <div class="settings-v2-field"><label>Date of Birth *</label><input type="date" value="${DataStore.escapeHtml(ob.newIdentity.dob)}" oninput="StaffLicencesModule.onboarding.newIdentity.dob=this.value"></div>
                <div class="settings-v2-field"><label>Email Address *</label><input type="email" value="${DataStore.escapeHtml(ob.newIdentity.email)}" oninput="StaffLicencesModule.onboarding.newIdentity.email=this.value" placeholder="name@medora.demo"></div>
                <div class="settings-v2-field"><label>Mobile Number *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.phone)}" oninput="StaffLicencesModule.onboarding.newIdentity.phone=this.value" placeholder="+233 24 ..."></div>
                <div class="settings-v2-field"><label>Residential Address *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.address)}" oninput="StaffLicencesModule.onboarding.newIdentity.address=this.value" placeholder="Accra, Ghana"></div>
                <div class="settings-v2-field"><label>Nationality *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.nationality)}" oninput="StaffLicencesModule.onboarding.newIdentity.nationality=this.value"></div>
                <div class="settings-v2-field">
                  <label>Professional Category *</label>
                  <select onchange="StaffLicencesModule.onboarding.newIdentity.category=this.value">
                    <option ${ob.newIdentity.category === 'Clinical' ? 'selected' : ''}>Clinical</option>
                    <option ${ob.newIdentity.category === 'Non-Clinical' ? 'selected' : ''}>Non-Clinical</option>
                  </select>
                </div>
                <div class="settings-v2-field"><label>Profession / Specialty *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.profession)}" oninput="StaffLicencesModule.onboarding.newIdentity.profession=this.value" placeholder="e.g., Medical Officer"></div>
                <div class="settings-v2-field"><label>Educational Qualifications *</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.qualifications)}" oninput="StaffLicencesModule.onboarding.newIdentity.qualifications=this.value" placeholder="e.g., MBChB"></div>
                <div class="settings-v2-field"><label>Professional Licence # (if applicable)</label><input type="text" value="${DataStore.escapeHtml(ob.newIdentity.licenceNumber)}" oninput="StaffLicencesModule.onboarding.newIdentity.licenceNumber=this.value" placeholder="e.g., MDC/RN/2026/..."></div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" onclick="StaffLicencesModule.submitNewProfessionalIdentity()">
                ${canReg ? "Register New Professional & Assign Medora ID (Simulated)" : "Submit Pending Identity Verification Request"}
              </button>
            `}
          `}
        </div>

        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Hospital-Specific Employment Details</h3></div>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field">
              <label>Assigned Medora Professional ID</label>
              <input type="text" class="font-mono" value="${DataStore.escapeHtml(ob.mpiId || 'Not Yet Assigned')}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Employee ID (Hospital Record)</label>
              <input type="text" class="font-mono" value="${DataStore.escapeHtml(ob.staffId)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Assigned Facility</label>
              <input type="text" value="${DataStore.escapeHtml(ob.facility)}" readonly>
            </div>
            <div class="settings-v2-field">
              <label>Employment Scope *</label>
              <input type="text" id="obScopeInput" value="${DataStore.escapeHtml(ob.employmentScope)}" oninput="StaffLicencesModule.onboarding.employmentScope=this.value" placeholder="e.g., Clinical Practice">
            </div>
            <div class="settings-v2-field">
              <label>Department *</label>
              <select onchange="StaffLicencesModule.onboarding.department=this.value; StaffLicencesModule.onboarding.employmentScope = StaffLicencesModule.isClinicalRole(this.value, StaffLicencesModule.onboarding.designation) ? 'Clinical Practice' : 'Administration'; const sc=document.getElementById('obScopeInput'); if(sc) sc.value=StaffLicencesModule.onboarding.employmentScope;">
                ${db.departments.map(d => `<option ${ob.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
              </select>
            </div>
            <div class="settings-v2-field">
              <label>Designation *</label>
              <input type="text" id="obDesignationInput" value="${DataStore.escapeHtml(ob.designation)}" oninput="StaffLicencesModule.onboarding.designation=this.value" placeholder="e.g., General Practitioner">
            </div>
            <div class="settings-v2-field">
              <label>Reporting Manager</label>
              <input type="text" value="${DataStore.escapeHtml(ob.reportingManager)}" oninput="StaffLicencesModule.onboarding.reportingManager=this.value">
            </div>
            <div class="settings-v2-field">
              <label>Employment Start Date *</label>
              <input type="date" value="${DataStore.escapeHtml(ob.startDate)}" oninput="StaffLicencesModule.onboarding.startDate=this.value">
            </div>
          </div>
        </div>
      `;
    } else if (ob.step === 2) {
      const ct = ob.compType;
      const showSalary = ct === "Monthly Salary + Bonus" || ct === "Combination";
      const showHour = ct === "Per-Hour Fee" || ct === "Combination";
      const showPatient = ct === "Per-Patient Fee" || ct === "Combination";
      const showConsult = ct === "Per-Consultation Fee" || ct === "Combination";

      stepBody = `
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Contract &amp; Compensation Configuration</h3></div>
          <div class="settings-v2-form-grid" style="margin-bottom:20px;">
            <div class="settings-v2-field">
              <label>Contract Type *</label>
              <select onchange="StaffLicencesModule.onboarding.contractType=this.value">
                ${["Permanent", "Full-Time", "Part-Time", "Contractual", "Locum", "Temporary"].map(c => `<option ${ob.contractType === c ? 'selected' : ''}>${c}</option>`).join("")}
              </select>
            </div>
            <div class="settings-v2-field">
              <label>Working Hours</label>
              <input type="text" value="${DataStore.escapeHtml(ob.workingHours)}" oninput="StaffLicencesModule.onboarding.workingHours=this.value">
            </div>
            <div class="settings-v2-field">
              <label>Contract Start Date *</label>
              <input type="date" value="${DataStore.escapeHtml(ob.contractStart)}" oninput="StaffLicencesModule.onboarding.contractStart=this.value">
            </div>
            <div class="settings-v2-field">
              <label>Contract End Date (if applicable)</label>
              <input type="date" value="${DataStore.escapeHtml(ob.contractEnd)}" oninput="StaffLicencesModule.onboarding.contractEnd=this.value">
            </div>
          </div>

          <div style="border-top:1px solid #E5E7EB; padding-top:16px;">
            <div class="settings-v2-field" style="max-width:360px; margin-bottom:16px;">
              <label>Compensation Structure *</label>
              <select onchange="StaffLicencesModule.onboarding.compType=this.value; Navigation.refresh();">
                ${["Monthly Salary + Bonus", "Per-Patient Fee", "Per-Hour Fee", "Per-Consultation Fee", "Combination"].map(t => `<option ${ct === t ? 'selected' : ''}>${t}</option>`).join("")}
              </select>
            </div>
            <div class="settings-v2-form-grid">
              ${showSalary ? `<div class="settings-v2-field"><label>Monthly Salary (GHS)</label><input type="number" step="0.01" min="0" value="${ob.monthlySalary}" oninput="StaffLicencesModule.onboarding.monthlySalary=Number(this.value)||0"></div>` : ""}
              ${showHour ? `<div class="settings-v2-field"><label>Per-Hour Rate (GHS)</label><input type="number" step="0.01" min="0" value="${ob.perHourRate}" oninput="StaffLicencesModule.onboarding.perHourRate=Number(this.value)||0"></div>` : ""}
              ${showPatient ? `<div class="settings-v2-field"><label>Per-Patient Fee Rate (GHS)</label><input type="number" step="0.01" min="0" value="${ob.perPatientRate}" oninput="StaffLicencesModule.onboarding.perPatientRate=Number(this.value)||0"></div>` : ""}
              ${showConsult ? `<div class="settings-v2-field"><label>Per-Consultation Fee Rate (GHS)</label><input type="number" step="0.01" min="0" value="${ob.perConsultationRate}" oninput="StaffLicencesModule.onboarding.perConsultationRate=Number(this.value)||0"></div>` : ""}
              <div class="settings-v2-field"><label>Default Bonus (GHS)</label><input type="number" step="0.01" min="0" value="${ob.defaultBonus}" oninput="StaffLicencesModule.onboarding.defaultBonus=Number(this.value)||0"></div>
              <div class="settings-v2-field"><label>Other Configured Earnings (GHS)</label><input type="number" step="0.01" min="0" value="${ob.otherEarnings}" oninput="StaffLicencesModule.onboarding.otherEarnings=Number(this.value)||0"></div>
            </div>
          </div>

          <div style="border-top:1px solid #E5E7EB; margin-top:18px; padding-top:16px;">
            <div class="hr-card-header" style="margin-bottom:10px;">
              <h3 class="hr-card-title">Bank &amp; Payment Details (Prototype Fictional Data Only)</h3>
              <span class="hr-badge hr-badge-amber">Pending Verification on Creation</span>
            </div>
            <div class="settings-v2-form-grid">
              <div class="settings-v2-field">
                <label>Preferred Payment Method</label>
                <select onchange="StaffLicencesModule.onboarding.paymentDetails.method=this.value; Navigation.refresh();">
                  ${["Bank Transfer", "Mobile Money", "Cheque / Cash Voucher (Authorized)"].map(m => `<option ${ob.paymentDetails.method === m ? 'selected' : ''}>${m}</option>`).join("")}
                </select>
              </div>
              <div class="settings-v2-field">
                <label>Account Holder / Registered Name</label>
                <input type="text" value="${DataStore.escapeHtml(ob.paymentDetails.accountHolderName)}" oninput="StaffLicencesModule.onboarding.paymentDetails.accountHolderName=this.value" placeholder="Full name on account">
              </div>
              ${ob.paymentDetails.method === "Bank Transfer" ? `
                <div class="settings-v2-field"><label>Bank Name</label><input type="text" value="${DataStore.escapeHtml(ob.paymentDetails.bankName)}" oninput="StaffLicencesModule.onboarding.paymentDetails.bankName=this.value" placeholder="e.g., GCB Bank (Demo)"></div>
                <div class="settings-v2-field"><label>Branch Name</label><input type="text" value="${DataStore.escapeHtml(ob.paymentDetails.branchName)}" oninput="StaffLicencesModule.onboarding.paymentDetails.branchName=this.value" placeholder="e.g., Korle Bu"></div>
                <div class="settings-v2-field"><label>Bank Account Number</label><input type="text" class="font-mono" value="${DataStore.escapeHtml(ob.paymentDetails.accountNumber)}" oninput="StaffLicencesModule.onboarding.paymentDetails.accountNumber=this.value" placeholder="Fictional demo account #"></div>
                <div class="settings-v2-field"><label>Bank / Branch Code</label><input type="text" class="font-mono" value="${DataStore.escapeHtml(ob.paymentDetails.bankCode)}" oninput="StaffLicencesModule.onboarding.paymentDetails.bankCode=this.value" placeholder="e.g., GCB-011"></div>
                <div class="settings-v2-field">
                  <label>Account Type</label>
                  <select onchange="StaffLicencesModule.onboarding.paymentDetails.accountType=this.value">
                    ${["Savings", "Current", "Salary Account"].map(at => `<option ${ob.paymentDetails.accountType === at ? 'selected' : ''}>${at}</option>`).join("")}
                  </select>
                </div>
              ` : ob.paymentDetails.method === "Mobile Money" ? `
                <div class="settings-v2-field">
                  <label>Mobile Money Provider</label>
                  <select onchange="StaffLicencesModule.onboarding.paymentDetails.momoProvider=this.value">
                    ${["MTN MoMo (Demo)", "Telecel Cash (Demo)", "AT Money (Demo)"].map(p => `<option ${ob.paymentDetails.momoProvider === p ? 'selected' : ''}>${p}</option>`).join("")}
                  </select>
                </div>
                <div class="settings-v2-field"><label>Registered Mobile Number</label><input type="text" class="font-mono" value="${DataStore.escapeHtml(ob.paymentDetails.momoNumber)}" oninput="StaffLicencesModule.onboarding.paymentDetails.momoNumber=this.value" placeholder="e.g., 0240000000"></div>
              ` : `
                <div class="settings-v2-field"><label>Authorization Note</label><input type="text" value="${DataStore.escapeHtml(ob.paymentDetails.authNote)}" oninput="StaffLicencesModule.onboarding.paymentDetails.authNote=this.value" placeholder="Authorized voucher reason"></div>
              `}
            </div>
            <div style="font-size:11.5px; color:#6B7280; margin-top:8px;">Security notice: Never enter ATM PINs, banking passwords, card CVVs, or banking OTPs.</div>
          </div>
        </div>
      `;
    } else {
      const missingDocs = this.getOnboardingMissingDocs(ob);
      const uploadedList = this.getOnboardingUploadedList(ob);
      const groups = [...new Set(this.ONBOARDING_DOC_SLOTS.map(s => s.group))];
      const licSlot = ob.docs["prof_licence"];
      const credVerified = licSlot && licSlot.verificationStatus === "Verified";

      stepBody = `
        <div class="hr-banner-notice ${isClinical ? 'hr-banner-amber' : 'hr-banner-neutral'}">
          <span>
            <strong>Dynamic Policy Requirements (${isClinical ? 'Clinical Role' : 'Non-Clinical Role'}):</strong>
            ${isClinical
              ? 'Clinical role detected — Professional Licence & Registration Certificate are suggested. Uploading a licence does NOT mark it Council-confirmed, and unverified clinical credentials do not permit restricted clinical duties.'
              : 'Non-clinical role detected — Clinical licences are marked Not Applicable.'}
            (Prototype hospital policy guidance, not verified statutory rules.)
          </span>
        </div>

        ${groups.map(grp => `
          <div class="hr-card">
            <div class="hr-card-header"><h3 class="hr-card-title">${DataStore.escapeHtml(grp)}</h3></div>
            ${this.ONBOARDING_DOC_SLOTS.filter(s => s.group === grp).map(slot => {
              const reqInfo = this.getDocRequirementStatus(slot, ob);
              const entry = ob.docs[slot.key];
              const isNA = !reqInfo.required && reqInfo.statusLabel === "Not Applicable";
              const status = entry ? entry.verificationStatus : (isNA ? "Not Applicable" : "Not Uploaded");
              const badgeTone = status === "Verified" ? "hr-badge-green" : (status === "Rejected" || status === "Expired" ? "hr-badge-red" : (status.includes("Uploaded") ? "hr-badge-amber" : "hr-badge-neutral"));

              return `
                <div class="hr-doc-row">
                  <div>
                    <div style="font-size:12.5px; font-weight:600;">${DataStore.escapeHtml(slot.label)} ${reqInfo.required ? '<span style="color:#DC2626;">*</span>' : ''}</div>
                    <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(reqInfo.statusLabel)}${entry && entry.fromIdentity ? ' &bull; <strong>Existing Identity Document</strong>' : ''}</div>
                  </div>
                  <div>
                    ${entry ? `
                      <div class="font-mono" style="font-size:11.5px; color:#111827;">${DataStore.escapeHtml(entry.fileName)}</div>
                      <div style="font-size:11px; color:#6B7280;">${entry.fileSizeKB} KB${entry.rejectionReason ? ` &bull; Rejected: ${DataStore.escapeHtml(entry.rejectionReason)}` : ''}</div>
                    ` : `<input type="file" class="form-control" style="height:32px; font-size:11.5px;" accept=".pdf,.jpg,.jpeg,.png" onchange="StaffLicencesModule.handleOnboardingFileSelect('${slot.key}', this)">`}
                  </div>
                  <div>
                    <select class="form-control" style="height:32px; font-size:12px;" onchange="StaffLicencesModule.setOnboardingDocStatus('${slot.key}', this.value)">
                      ${["Not Uploaded", "Uploaded — Pending Verification", "Verified", "Rejected", "Expired", "Not Applicable"].map(st => `<option ${status === st ? 'selected' : ''}>${st}</option>`).join("")}
                    </select>
                  </div>
                  <div>
                    ${slot.hasExpiry ? `<input type="date" class="form-control" style="height:32px; font-size:11.5px;" value="${DataStore.escapeHtml(entry ? (entry.expiryDate || '') : '')}" onchange="StaffLicencesModule.setOnboardingDocExpiry('${slot.key}', this.value)">` : `<span style="font-size:11px; color:#9CA3AF;">No expiry</span>`}
                  </div>
                  <div style="display:flex; gap:4px;">
                    ${entry ? `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.previewOnboardingDoc('${slot.key}')">Preview</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.triggerOnboardingReplace('${slot.key}')">Replace</button>
                      <button type="button" class="btn btn-secondary btn-sm" style="color:#DC2626;" onclick="StaffLicencesModule.removeOnboardingDoc('${slot.key}')">Remove</button>
                    ` : `<span class="hr-badge ${badgeTone}">${DataStore.escapeHtml(status)}</span>`}
                  </div>
                </div>
              `;
            }).join("")}
            ${grp === "Other Supporting Documents" ? `
              <div style="margin-top:10px; padding-top:10px; border-top:1px dashed #E5E7EB;">
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                  <strong style="font-size:12px;">Additional Documents (${ob.additionalDocs.length})</strong>
                  <input type="file" id="obAddDocInput" class="hidden" accept=".pdf,.jpg,.jpeg,.png" onchange="StaffLicencesModule.addOnboardingExtraDoc(this)">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('obAddDocInput').click()">+ Add Additional Document</button>
                </div>
                ${ob.additionalDocs.map((ad, idx) => `
                  <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 10px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:4px; font-size:12px;">
                    <span>${DataStore.escapeHtml(ad.fileName)} (${ad.fileSizeKB} KB) &bull; ${DataStore.escapeHtml(ad.verificationStatus)}</span>
                    <button type="button" class="btn btn-secondary btn-sm" style="color:#DC2626;" onclick="StaffLicencesModule.onboarding.additionalDocs.splice(${idx}, 1); Navigation.refresh();">Remove</button>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </div>
        `).join("")}

        <!-- FINAL REVIEW & MISSING DOCUMENTS SUMMARY -->
        <div class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">Final Employee Information Review</h3>
            <span class="hr-badge ${missingDocs.length === 0 ? 'hr-badge-green' : 'hr-badge-amber'}">${missingDocs.length} Missing Required Doc(s)</span>
          </div>
          <div class="hr-kv-grid" style="margin-bottom:14px;">
            <div class="hr-kv-item"><label>Employee</label><div>${DataStore.escapeHtml(selectedMpi ? selectedMpi.fullName : 'Not Selected')} (${DataStore.escapeHtml(ob.staffId)})</div></div>
            <div class="hr-kv-item"><label>Department &amp; Role</label><div>${DataStore.escapeHtml(ob.department)} &bull; ${DataStore.escapeHtml(ob.designation || '—')}</div></div>
            <div class="hr-kv-item"><label>Contract</label><div>${DataStore.escapeHtml(ob.contractType)} (${DataStore.escapeHtml(ob.workingHours)})</div></div>
            <div class="hr-kv-item"><label>Compensation</label><div>${DataStore.escapeHtml(ob.compType)}</div></div>
            <div class="hr-kv-item"><label>Uploaded / Linked Docs</label><div>${uploadedList.length} document(s)</div></div>
            <div class="hr-kv-item"><label>Credential Verification Status</label><div>${isClinical ? (credVerified ? 'Verified (Pending Council Sync)' : 'Unverified — Restricted Clinical Duties Blocked') : 'Not Applicable (Non-Clinical)'}</div></div>
          </div>
          ${missingDocs.length > 0 ? `
            <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:0;">
              <span><strong>Missing Required Policy Documents:</strong> ${missingDocs.map(m => DataStore.escapeHtml(m.label)).join(", ")}. You may still Save as Draft or create the record with pending verification.</span>
            </div>
          ` : ""}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Add Staff — Employee Onboarding</h1>
          <div class="hr-page-meta">
            <span>${DataStore.escapeHtml(ob.facility)}</span>
            <span>&bull;</span>
            <span>${selectedMpi ? DataStore.escapeHtml(selectedMpi.fullName) : 'New Staff Record'}</span>
          </div>
        </div>
      </div>

      <div class="hr-onboard-stepper">
        ${stepTitles.map(s => `
          <div class="hr-onboard-step ${ob.step === s.n ? 'active' : (ob.step > s.n ? 'done' : '')}" onclick="StaffLicencesModule.goToOnboardingStep(${s.n})">
            <div class="hr-onboard-step-num">${ob.step > s.n ? '✓' : s.n}</div>
            <div style="font-size:12.5px; font-weight:600;">${DataStore.escapeHtml(s.label)}</div>
          </div>
        `).join("")}
      </div>

      ${stepBody}

      <div class="hr-sticky-bar">
        <div style="display:flex; gap:8px;">
          ${ob.step > 1 ? `<button type="button" class="btn btn-secondary" onclick="StaffLicencesModule.goToOnboardingStep(${ob.step - 1})">Back</button>` : ""}
          <button type="button" class="btn btn-secondary" onclick="StaffLicencesModule.saveOnboardingDraft()">Save as Draft</button>
        </div>
        <div>
          ${ob.step < 3
            ? `<button type="button" class="btn btn-primary" onclick="StaffLicencesModule.goToOnboardingStep(${ob.step + 1})">Next Step</button>`
            : `<button type="button" class="btn btn-primary" onclick="StaffLicencesModule.createStaffFromOnboarding()">Review &amp; Create Staff</button>`}
        </div>
      </div>
    `;
    if (window.Navigation && Navigation.setDraftHandler) {
      Navigation.setDraftHandler(() => StaffLicencesModule.saveOnboardingDraft());
    }
  },

  exitOnboarding() {
    this.staffView = "directory";
    this.onboarding = null;
    Navigation.goBack();
  },

  filterOnboardingIdentities(query) {
    this.onboarding.identitySearch = query;
    const sel = document.getElementById("obIdentitySelect");
    if (!sel) return;
    const matched = this.searchIdentities(query);
    sel.innerHTML = `
      <option value="">-- Select Matching Professional Identity (${matched.length} found) --</option>
      ${matched.map(i => `<option value="${i.mpiId}" ${this.onboarding.mpiId === i.mpiId ? 'selected' : ''}>${DataStore.escapeHtml(i.mpiId)} — ${DataStore.escapeHtml(i.fullName)} | ${DataStore.escapeHtml(i.email)} | ${DataStore.escapeHtml(i.profession)}</option>`).join("")}
    `;
  },

  searchIdentities(query) {
    const db = DataStore.get();
    const q = (query || "").trim().toLowerCase();
    const list = db.professionalIdentities || [];
    if (!q) return list;
    return list.filter(i => {
      const lic = (db.licences || []).find(l => l.mpiId === i.mpiId);
      return i.mpiId.toLowerCase().includes(q) ||
        i.fullName.toLowerCase().includes(q) ||
        (i.email || "").toLowerCase().includes(q) ||
        (i.licenceNumber || "").toLowerCase().includes(q) ||
        (lic && lic.licenceNumber.toLowerCase().includes(q));
    });
  },

  submitNewProfessionalIdentity() {
    const db = DataStore.get();
    const ob = this.onboarding;
    const ni = ob.newIdentity;
    const currentUser = Auth.getCurrentUser();

    if (!ni.fullName.trim() || !ni.email.trim() || !ni.phone.trim() || !ni.profession.trim()) {
      App.showToast("Required Fields Missing", "Enter Full Name, Email, Mobile Number, and Profession.", "error");
      return { ok: false, error: "Required fields missing" };
    }

    // Duplicate identity check across ecosystem (email, phone, name+dob, or licenceNumber)
    const dup = (db.professionalIdentities || []).find(i =>
      (i.email && i.email.toLowerCase() === ni.email.trim().toLowerCase()) ||
      (i.phone && i.phone.replace(/\s+/g, "") === ni.phone.replace(/\s+/g, "")) ||
      (ni.dob && i.dob && i.dob === ni.dob && i.fullName.toLowerCase() === ni.fullName.trim().toLowerCase()) ||
      (ni.licenceNumber && i.licenceNumber && i.licenceNumber.toLowerCase() === ni.licenceNumber.trim().toLowerCase())
    );
    if (dup) {
      App.showToast("Duplicate Identity Detected", `Matches existing Medora ID ${dup.mpiId} (${dup.fullName}). Use Option 1 to link instead.`, "error");
      return { ok: false, error: `Duplicate identity: ${dup.mpiId}` };
    }

    if (!currentUser || !currentUser.canRegisterProfessionalIdentity) {
      if (!db.identityRegistrationRequests) db.identityRegistrationRequests = [];
      const reqId = DataStore.uid("IDREQ");
      db.identityRegistrationRequests.unshift({
        id: reqId,
        fullName: ni.fullName.trim(),
        email: ni.email.trim(),
        phone: ni.phone.trim(),
        profession: ni.profession.trim(),
        requestedBy: currentUser ? currentUser.name : "HR",
        requestedAt: DataStore.TODAY,
        status: "Pending Identity Verification"
      });
      ob.pendingIdentityRequestId = reqId;
      DataStore.save();
      DataStore.logAudit("Identity", "Initiated Pending Identity Request", `Requested identity registration ${reqId} for ${ni.fullName}`);
      App.showToast("Pending Identity Verification", "Your role requires Identity Officer approval before issuing a Medora ID.", "warning");
      Navigation.refresh();
      return { ok: false, pending: true, requestId: reqId };
    }

    // Authorized simulated central Medora identity registration service
    let nextNum = 1011 + (db.professionalIdentities || []).length;
    let newMpiId = `MPI-GH-${nextNum}`;
    while (db.professionalIdentities.some(i => i.mpiId === newMpiId)) {
      nextNum++;
      newMpiId = `MPI-GH-${nextNum}`;
    }

    const createdIdentity = {
      mpiId: newMpiId,
      fullName: ni.fullName.trim(),
      dob: ni.dob || "",
      email: ni.email.trim(),
      phone: ni.phone.trim(),
      address: ni.address.trim(),
      nationality: ni.nationality.trim(),
      category: ni.category,
      profession: ni.profession.trim(),
      primaryCouncil: ni.category === "Clinical" ? (ni.council || "Medical and Dental Council (Ghana)") : "Non-Clinical Administration",
      qualifications: ni.qualifications.trim(),
      licenceNumber: ni.licenceNumber.trim(),
      credentialsVerified: false, // Never automatically verify credentials on registration
      loginAccountActivated: false, // Separate from login account activation
      registeredAt: DataStore.TODAY,
      registeredBy: `${currentUser.name} (Simulated Central Identity Service)`
    };

    db.professionalIdentities.push(createdIdentity);
    ob.mpiId = newMpiId;
    ob.designation = ob.designation || createdIdentity.profession;
    if (ni.category === "Non-Clinical") {
      ob.department = "Administration & HR";
      ob.employmentScope = "Administration";
    }
    ob.identityMode = "existing";
    DataStore.save();
    DataStore.logAudit("Identity", "Registered New Professional Identity", `Assigned ${newMpiId} to ${createdIdentity.fullName} (Simulated Service, Credentials Unverified)`);
    App.showToast("Medora ID Assigned (Simulated)", `Assigned ${newMpiId} to ${createdIdentity.fullName}. Continue onboarding.`, "success");
    Navigation.refresh();
    return { ok: true, identity: createdIdentity };
  },

  selectOnboardingMpi(mpiId) {
    const db = DataStore.get();
    const ob = this.onboarding;
    ob.mpiId = mpiId;
    const mpi = db.professionalIdentities.find(i => i.mpiId === mpiId);
    if (mpi) {
      if (!ob.designation) ob.designation = mpi.profession;
      // Load existing simulated identity documents without duplicating files
      (db.identityDocuments || []).filter(idDoc => idDoc.mpiId === mpiId).forEach(idDoc => {
        if (!ob.docs[idDoc.docTypeKey]) {
          ob.docs[idDoc.docTypeKey] = {
            slotKey: idDoc.docTypeKey,
            category: idDoc.category,
            title: idDoc.title,
            fileName: idDoc.fileName,
            mimeType: idDoc.mimeType,
            fileSizeKB: idDoc.fileSizeKB,
            dataUrl: idDoc.dataUrl,
            verificationStatus: idDoc.verificationStatus,
            expiryDate: idDoc.expiryDate || "",
            fromIdentity: true,
            identityDocId: idDoc.id
          };
        }
      });
    }
    Navigation.refresh();
  },

  goToOnboardingStep(targetStep) {
    const ob = this.onboarding;
    if (targetStep > 1 && !ob.mpiId) {
      App.showToast("Identity Required", "Select an existing Medora Professional Identity first.", "error");
      return;
    }
    if (targetStep > 1 && !ob.designation.trim()) {
      App.showToast("Designation Required", "Enter employee designation before continuing.", "error");
      return;
    }
    ob.step = targetStep;
    Navigation.refresh({ preserveDirty: true });
  },

  handleOnboardingFileSelect(slotKey, inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      App.showToast("File Too Large", "Max file size is 5 MB.", "error");
      return;
    }
    if (!/\.(pdf|jpg|jpeg|png)$/i.test(file.name)) {
      App.showToast("Unsupported Format", "Supported formats: PDF, JPG, JPEG, PNG.", "error");
      return;
    }
    const slot = this.ONBOARDING_DOC_SLOTS.find(s => s.key === slotKey);
    const reader = new FileReader();
    reader.onload = () => {
      this.onboarding.docs[slotKey] = {
        slotKey,
        category: slot.category,
        title: slot.label,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        verificationStatus: "Uploaded — Pending Verification",
        expiryDate: "",
        fromIdentity: false
      };
      Navigation.refresh();
    };
    reader.readAsDataURL(file);
  },

  triggerOnboardingReplace(slotKey) {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".pdf,.jpg,.jpeg,.png";
    inp.onchange = () => this.handleOnboardingFileSelect(slotKey, inp);
    inp.click();
  },

  removeOnboardingDoc(slotKey) {
    delete this.onboarding.docs[slotKey];
    Navigation.refresh();
  },

  setOnboardingDocStatus(slotKey, status) {
    const entry = this.onboarding.docs[slotKey];
    if (!entry) return;
    if (status === "Rejected") {
      const reason = typeof prompt === "function" ? prompt("Enter rejection reason for this document:") : "Rejected by HR";
      if (!reason || !reason.trim()) {
        App.showToast("Reason Required", "Rejection requires a reason.", "error");
        Navigation.refresh();
        return;
      }
      entry.rejectionReason = reason.trim();
    } else {
      entry.rejectionReason = "";
    }
    entry.verificationStatus = status;
    Navigation.refresh();
  },

  setOnboardingDocExpiry(slotKey, expiry) {
    if (this.onboarding.docs[slotKey]) {
      this.onboarding.docs[slotKey].expiryDate = expiry;
    }
  },

  previewOnboardingDoc(slotKey) {
    const entry = this.onboarding.docs[slotKey];
    if (!entry || !entry.dataUrl) return;
    App.openModal(`Preview — ${entry.title}`, `<div style="font-size:12px; margin-bottom:8px;">${DataStore.escapeHtml(entry.fileName)} (${entry.fileSizeKB} KB)</div><iframe src="${entry.dataUrl}" style="width:100%; height:320px; border:1px solid #E5E7EB; border-radius:8px;"></iframe>`, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  addOnboardingExtraDoc(inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file || file.size > 5 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      this.onboarding.additionalDocs.push({
        category: "Other Documents",
        title: file.name,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        verificationStatus: "Uploaded — Pending Verification",
        expiryDate: ""
      });
      Navigation.refresh();
    };
    reader.readAsDataURL(file);
  },

  getOnboardingMissingDocs(ob) {
    return this.ONBOARDING_DOC_SLOTS.filter(slot => {
      const req = this.getDocRequirementStatus(slot, ob);
      return req.required && !ob.docs[slot.key];
    });
  },

  getOnboardingUploadedList(ob) {
    return [...Object.values(ob.docs), ...(ob.additionalDocs || [])];
  },

  saveOnboardingDraft() {
    const db = DataStore.get();
    if (!db.onboardingDrafts) db.onboardingDrafts = [];
    const ob = this.onboarding;
    if (!ob.draftId) ob.draftId = DataStore.uid("DRAFT");
    const idx = db.onboardingDrafts.findIndex(d => d.draftId === ob.draftId);
    const copy = JSON.parse(JSON.stringify(ob));
    if (idx >= 0) db.onboardingDrafts[idx] = copy;
    else db.onboardingDrafts.unshift(copy);
    DataStore.save();
    DataStore.logAudit("Staff Records", "Saved Onboarding Draft", `Saved draft ${ob.draftId} for ${ob.staffId}`);
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.showToast("Draft Saved", "Incomplete onboarding saved as draft.", "info");
    return ob.draftId;
  },

  async createStaffFromOnboarding() {
    const db = DataStore.get();
    const ob = this.onboarding;
    const mpi = db.professionalIdentities.find(i => i.mpiId === ob.mpiId);
    if (!mpi) {
      App.showToast("Identity Required", "Select an existing Medora Professional Identity.", "error");
      return { ok: false, error: "Identity required" };
    }
    const duplicate = db.staffRecords.find(s =>
      s.mpiId === ob.mpiId &&
      s.facility === ob.facility &&
      s.employmentScope.toLowerCase() === (ob.employmentScope || "").trim().toLowerCase()
    );
    if (duplicate) {
      App.showToast("Duplicate Prevented", `${mpi.fullName} already has employment record ${duplicate.id} at ${ob.facility}.`, "error");
      return { ok: false, error: "Duplicate employment record" };
    }

    const isClinical = this.isClinicalRole(ob.department, ob.designation);
    const licDoc = ob.docs["prof_licence"];
    const hasVerifiedCred = Boolean(licDoc && licDoc.verificationStatus === "Verified");

    const newRec = {
      id: ob.staffId,
      mpiId: mpi.mpiId,
      fullName: mpi.fullName,
      facility: ob.facility,
      department: ob.department,
      designation: ob.designation.trim(),
      employmentScope: ob.employmentScope.trim(),
      startDate: ob.startDate,
      status: isClinical && !hasVerifiedCred ? "On Probation" : "Active",
      restrictedClinicalDutiesAllowed: !isClinical || hasVerifiedCred,
      contractType: ob.contractType,
      contractStart: ob.contractStart,
      contractEnd: ob.contractEnd || "",
      reportingManager: ob.reportingManager.trim(),
      workingHours: ob.workingHours.trim(),
      compensation: {
        type: ob.compType,
        monthlySalary: Number(ob.monthlySalary) || 0,
        defaultBonus: Number(ob.defaultBonus) || 0,
        perPatientRate: Number(ob.perPatientRate) || 0,
        perHourRate: Number(ob.perHourRate) || 0,
        perConsultationRate: Number(ob.perConsultationRate) || 0,
        otherEarnings: Number(ob.otherEarnings) || 0,
        allowDuplicateActivity: false
      },
      paymentDetails: ob.paymentDetails && ob.paymentDetails.accountHolderName ? {
        ...ob.paymentDetails,
        verificationStatus: "Pending Verification",
        proofDocId: "",
        history: [{ at: DataStore.TODAY, by: Auth.getCurrentUser().name, action: "Submitted during Onboarding (Pending Verification)" }]
      } : null
    };

    db.staffRecords.push(newRec);
    db.leaveBalances.push({ staffId: newRec.id, leaveType: "Annual Leave", allocated: 20, used: 0, pending: 0 });

    // Persist newly uploaded documents into shared db.documents + IndexedDB (existing identity docs are linked, not duplicated)
    const allDocs = this.getOnboardingUploadedList(ob);
    for (const d of allDocs) {
      if (d.fromIdentity) continue;
      await this.saveDocumentRecordAsync({
        staffId: newRec.id,
        category: d.category,
        title: d.title,
        fileName: d.fileName,
        mimeType: d.mimeType,
        fileSizeKB: d.fileSizeKB,
        dataUrl: d.dataUrl,
        verificationStatus: d.verificationStatus === "Verified" ? "Verified" : "Pending Verification",
        expiryDate: d.expiryDate || ""
      });
    }

    // Remove draft if created from draft
    if (ob.draftId && db.onboardingDrafts) {
      db.onboardingDrafts = db.onboardingDrafts.filter(d => d.draftId !== ob.draftId);
    }

    DataStore.save();
    DataStore.logAudit("Staff Records", "Created Staff via Onboarding", `Onboarded ${newRec.fullName} (${newRec.id}) with ${allDocs.length} document(s)`);
    this.staffView = "directory";
    this.onboarding = null;
    App.showToast("Staff Created", `${newRec.fullName} (${newRec.id}) onboarded successfully.`, "success");
    Navigation.navigateTo("staff");
    return { ok: true, staff: newRec };
  },

  openEmployeeDrawer(staffId, activeSection = "employment", opts = {}) {
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;
    Navigation.context.selectedStaffId = staffId;

    const mpi = db.professionalIdentities.find(i => i.mpiId === emp.mpiId) || {};
    const docs = db.documents.filter(d => d.staffId === staffId);
    const currentUser = Auth.getCurrentUser();
    const canViewComp = currentUser && currentUser.canViewCompensation;
    const canViewDocs = currentUser && currentUser.canViewDocuments;

    const licences = (db.licences || []).filter(l => l.staffId === staffId);
    const attCount = (db.attendance || []).filter(a => a.staffId === staffId).length;
    const lvCount = (db.leaveRequests || []).filter(l => l.staffId === staffId).length;
    const rosterCount = (db.rosters || []).filter(r => r.staffId === staffId).length;

    const sectionTabs = `
      <div class="hr-tabs" style="margin-bottom:14px; flex-wrap:wrap;">
        <button type="button" class="hr-tab-btn ${activeSection === 'employment' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'employment')">Overview &amp; Employment</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'contract' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'contract')">Contract</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'licences' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'licences')">Licence &amp; CPD (${licences.length})</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'compensation' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'compensation')">Compensation</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'payment' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'payment')">Payment Details</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'documents' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'documents')">Documents (${docs.length})</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'attendance' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'attendance')">Attendance &amp; Leave (${attCount + lvCount})</button>
        <button type="button" class="hr-tab-btn ${activeSection === 'roster' ? 'active' : ''}" onclick="StaffLicencesModule.openEmployeeDrawer('${staffId}', 'roster')">Duty Roster (${rosterCount})</button>
      </div>
    `;

    let bodyHtml = sectionTabs;

    if (activeSection === "employment") {
      bodyHtml += `
        <div class="hr-kv-grid" style="margin-bottom:16px;">
          <div class="hr-kv-item"><label>Employee ID</label><div class="font-mono">${DataStore.escapeHtml(emp.id)}</div></div>
          <div class="hr-kv-item"><label>Professional Identity</label><div class="font-mono">${DataStore.escapeHtml(emp.mpiId)}</div></div>
          <div class="hr-kv-item"><label>Full Name</label><div>${DataStore.escapeHtml(emp.fullName)}</div></div>
          <div class="hr-kv-item"><label>Department</label><div>${DataStore.escapeHtml(emp.department)}</div></div>
          <div class="hr-kv-item"><label>Designation</label><div>${DataStore.escapeHtml(emp.designation)}</div></div>
          <div class="hr-kv-item"><label>Assigned Facility</label><div>${DataStore.escapeHtml(emp.facility)}</div></div>
          <div class="hr-kv-item"><label>Employment Start Date</label><div>${DataStore.escapeHtml(emp.startDate)}</div></div>
          <div class="hr-kv-item"><label>Employment Status</label><div>${DataStore.escapeHtml(emp.status)}</div></div>
          <div class="hr-kv-item"><label>Reporting Manager</label><div>${DataStore.escapeHtml(emp.reportingManager)}</div></div>
          <div class="hr-kv-item"><label>Working Hours</label><div>${DataStore.escapeHtml(emp.workingHours)}</div></div>
          <div class="hr-kv-item"><label>Identity Email</label><div>${DataStore.escapeHtml(mpi.email || "—")}</div></div>
          <div class="hr-kv-item"><label>Identity Phone</label><div>${DataStore.escapeHtml(mpi.phone || "—")}</div></div>
        </div>
      `;
    } else if (activeSection === "contract") {
      bodyHtml += `
        <form id="editContractForm" onsubmit="StaffLicencesModule.saveContractDetails(event, '${staffId}')">
          <div class="hr-kv-grid">
            <div class="hr-auth-field">
              <label>Contract Type</label>
              <select id="ecType" class="form-control">
                ${["Permanent", "Full-Time", "Part-Time", "Contractual", "Locum", "Temporary"].map(c => `<option ${emp.contractType === c ? 'selected' : ''}>${c}</option>`).join("")}
              </select>
            </div>
            <div class="hr-auth-field">
              <label>Employment Status</label>
              <select id="ecStatus" class="form-control">
                ${["Active", "On Probation", "On Leave", "Inactive"].map(st => `<option ${emp.status === st ? 'selected' : ''}>${st}</option>`).join("")}
              </select>
            </div>
            <div class="hr-auth-field">
              <label>Contract Start Date</label>
              <input type="date" id="ecStart" class="form-control" value="${DataStore.escapeHtml(emp.contractStart)}">
            </div>
            <div class="hr-auth-field">
              <label>Contract End Date</label>
              <input type="date" id="ecEnd" class="form-control" value="${DataStore.escapeHtml(emp.contractEnd)}">
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px;">Save Contract Changes</button>
        </form>
      `;
    } else if (activeSection === "compensation") {
      if (!canViewComp) {
        bodyHtml += `<div class="hr-banner-notice hr-banner-red">Access restricted: your role does not permit viewing compensation details.</div>`;
      } else {
        const c = emp.compensation || {};
        bodyHtml += `
          <form id="editCompForm" onsubmit="StaffLicencesModule.saveCompensation(event, '${staffId}')">
            <div class="hr-auth-field">
              <label>Compensation Structure</label>
              <select id="compType" class="form-control">
                ${["Monthly Salary + Bonus", "Per-Patient Fee", "Per-Hour Fee", "Per-Consultation Fee", "Combination"].map(t => `<option ${c.type === t ? 'selected' : ''}>${t}</option>`).join("")}
              </select>
            </div>
            <div class="hr-kv-grid">
              <div class="hr-auth-field"><label>Monthly Salary (GHS)</label><input type="number" step="0.01" min="0" id="compSalary" class="form-control" value="${c.monthlySalary || 0}"></div>
              <div class="hr-auth-field"><label>Default Bonus (GHS)</label><input type="number" step="0.01" min="0" id="compBonus" class="form-control" value="${c.defaultBonus || 0}"></div>
              <div class="hr-auth-field"><label>Per-Patient Rate (GHS)</label><input type="number" step="0.01" min="0" id="compPatient" class="form-control" value="${c.perPatientRate || 0}"></div>
              <div class="hr-auth-field"><label>Per-Hour Rate (GHS)</label><input type="number" step="0.01" min="0" id="compHour" class="form-control" value="${c.perHourRate || 0}"></div>
              <div class="hr-auth-field"><label>Per-Consultation Rate (GHS)</label><input type="number" step="0.01" min="0" id="compConsult" class="form-control" value="${c.perConsultationRate || 0}"></div>
              <div class="hr-auth-field"><label>Other Earnings (GHS)</label><input type="number" step="0.01" min="0" id="compOther" class="form-control" value="${c.otherEarnings || 0}"></div>
            </div>
            <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px;">Save Compensation Structure</button>
          </form>
        `;
      }
    } else if (activeSection === "payment") {
      bodyHtml += this.renderEmployeePaymentSection(emp);
    } else if (activeSection === "documents") {
      if (!canViewDocs) {
        bodyHtml += `<div class="hr-banner-notice hr-banner-red">Access restricted: sensitive HR documents are hidden for this role.</div>`;
      } else {
        const allEmpDocs = this.getUnifiedEmployeeDocuments(staffId);
        const dq = this.docState.search.toLowerCase();
        const filteredDocs = allEmpDocs.filter(d => {
          if (!this.docState.showArchived && d.archived) return false;
          if (this.docState.category !== "All" && d.category !== this.docState.category) return false;
          if (this.docState.status !== "All" && (d.verificationStatus || "Pending Verification") !== this.docState.status) return false;
          if (dq && !(d.title.toLowerCase().includes(dq) || (d.fileName || "").toLowerCase().includes(dq) || d.category.toLowerCase().includes(dq))) return false;
          return true;
        });

        bodyHtml += `
          <form onsubmit="StaffLicencesModule.uploadDocument(event, '${staffId}')" style="padding:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px;">
            <div style="font-size:12px; font-weight:700; margin-bottom:8px;">Upload Document (Persisted via IndexedDB / LocalStorage, Max 5 MB)</div>
            <div class="hr-kv-grid">
              <div class="hr-auth-field" style="margin-bottom:6px;">
                <label>Category *</label>
                <select id="docCat" class="form-control">
                  ${this.DOCUMENT_CATEGORIES.map(cat => `<option>${DataStore.escapeHtml(cat)}</option>`).join("")}
                </select>
              </div>
              <div class="hr-auth-field" style="margin-bottom:6px;">
                <label>Document Name *</label>
                <input type="text" id="docTitle" class="form-control" placeholder="e.g., 2026 Licence Certificate" required>
              </div>
              <div class="hr-auth-field" style="margin-bottom:6px;">
                <label>Verification Status</label>
                <select id="docVerifyStatus" class="form-control">
                  <option>Pending Verification</option>
                  <option>Verified</option>
                  <option>Rejected</option>
                </select>
              </div>
              <div class="hr-auth-field" style="margin-bottom:6px;">
                <label>Expiry Date (Optional)</label>
                <input type="date" id="docExpiry" class="form-control">
              </div>
            </div>
            <div class="hr-auth-field" style="margin-bottom:8px;">
              <input type="file" id="docFile" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx">
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Upload Document</button>
          </form>

          <div class="hr-filter-bar" style="margin-bottom:10px;">
            <input type="text" class="form-control" style="min-width:160px;" placeholder="Search documents..." value="${DataStore.escapeHtml(this.docState.search)}" oninput="StaffLicencesModule.docState.search=this.value; StaffLicencesModule.openEmployeeDrawer('${staffId}', 'documents');">
            <select class="form-control" onchange="StaffLicencesModule.docState.category=this.value; StaffLicencesModule.openEmployeeDrawer('${staffId}', 'documents');">
              <option value="All">All Categories</option>
              ${this.DOCUMENT_CATEGORIES.map(cat => `<option ${this.docState.category === cat ? 'selected' : ''}>${DataStore.escapeHtml(cat)}</option>`).join("")}
            </select>
            <select class="form-control" onchange="StaffLicencesModule.docState.status=this.value; StaffLicencesModule.openEmployeeDrawer('${staffId}', 'documents');">
              <option value="All">All Statuses</option>
              <option ${this.docState.status === 'Verified' ? 'selected' : ''}>Verified</option>
              <option ${this.docState.status === 'Pending Verification' ? 'selected' : ''}>Pending Verification</option>
              <option ${this.docState.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
            </select>
            <label style="display:flex; align-items:center; gap:5px; font-size:12px; color:#4B5563; cursor:pointer;">
              <input type="checkbox" ${this.docState.showArchived ? 'checked' : ''} onchange="StaffLicencesModule.docState.showArchived=this.checked; StaffLicencesModule.openEmployeeDrawer('${staffId}', 'documents');">
              <span>Archived</span>
            </label>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            ${filteredDocs.length === 0 ? `<div style="color:#6B7280; font-size:12px; padding:12px; text-align:center;">No matching documents found.</div>` : filteredDocs.map(d => {
              const isConf = this.isConfidentialDoc(d);
              const vStatus = d.verificationStatus || "Pending Verification";
              const vTone = vStatus === "Verified" ? "hr-badge-green" : (vStatus === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
              const fileExt = (d.fileName || "").split(".").pop().toUpperCase() || "RECORD";
              const isExpired = d.expiryDate && d.expiryDate < DataStore.TODAY;

              return `
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px; background:${d.archived ? '#F9FAFB' : '#FFFFFF'}; opacity:${d.archived ? '0.75' : '1'};">
                  <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; margin-bottom:4px;">
                    <div style="min-width:0;">
                      <div style="font-size:12.5px; font-weight:600; color:#111827;">
                        ${DataStore.escapeHtml(d.title)}
                        <span class="hr-badge hr-badge-neutral" style="font-size:10px; padding:1px 6px;">v${d.version || 1}</span>
                        ${d.linkedModule ? `<span class="hr-badge hr-badge-neutral" style="font-size:10px; padding:1px 6px;">Linked: ${DataStore.escapeHtml(d.linkedModule)}</span>` : ""}
                        ${isConf ? `<span class="hr-badge hr-badge-amber" style="font-size:10px; padding:1px 6px;">Confidential</span>` : ""}
                        ${d.archived ? `<span class="hr-badge hr-badge-red" style="font-size:10px; padding:1px 6px;">Archived</span>` : ""}
                      </div>
                      <div style="font-size:11px; color:#6B7280; margin-top:2px;">
                        ${DataStore.escapeHtml(d.category)} &bull; ${DataStore.escapeHtml(fileExt)} &bull; Uploaded ${DataStore.escapeHtml(d.uploadedAt)} by ${DataStore.escapeHtml(d.uploadedBy || "System")}
                        ${d.expiryDate ? ` &bull; <span style="color:${isExpired ? '#DC2626' : '#374151'}; font-weight:600;">Exp: ${DataStore.escapeHtml(d.expiryDate)}</span>` : ""}
                      </div>
                    </div>
                    <span class="hr-badge ${vTone}">${DataStore.escapeHtml(vStatus)}</span>
                  </div>

                  <div style="display:flex; gap:5px; flex-wrap:wrap; margin-top:8px;">
                    ${d.linkedModule === "Payroll" ? `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.viewPayslip('${d.linkedId}')">Preview</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="PayrollModule.downloadPayslipPdf('${d.linkedId}')">Download PDF</button>
                    ` : d.linkedModule ? `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeDrawer(); Navigation.navigateTo('${d.linkedRoute}')">Open in ${DataStore.escapeHtml(d.linkedModule)}</button>
                    ` : `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.previewDocument('${d.id}')">Preview</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.downloadDocument('${d.id}')">Download</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openReplaceDocumentModal('${d.id}', '${staffId}')">Replace</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openVersionHistoryModal('${d.id}')">Versions (${(d.versions || []).length + 1})</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.cycleVerificationStatus('${d.id}', '${staffId}')">Verify</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.toggleArchiveDocument('${d.id}', '${staffId}')">${d.archived ? "Restore" : "Archive"}</button>
                    `}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `;
      }
    } else if (activeSection === "licences") {
      const cpdItems = (db.cpdActivities || []).filter(c => c.staffId === staffId);
      bodyHtml += `
        <div class="hr-card" style="margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Professional Licences (${licences.length})</div>
          ${licences.length === 0 ? `<div class="hr-empty" style="padding:12px;">No licences on file for this employee.</div>` : licences.map(l => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
              <div><strong>${DataStore.escapeHtml(l.type || l.regulatoryBody)}</strong> &bull; <span class="font-mono">${DataStore.escapeHtml(l.licenceNumber)}</span><div style="color:#6B7280;">Expires: ${DataStore.escapeHtml(l.actualRegulatoryDeadline)}</div></div>
              <span class="hr-badge ${DataStore.computeDaysRemaining(l.actualRegulatoryDeadline) < 0 ? 'hr-badge-red' : 'hr-badge-green'}">${DataStore.escapeHtml(l.status)}</span>
            </div>
          `).join("")}
        </div>
        <div class="hr-card">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">CPD Activities (${cpdItems.length})</div>
          ${cpdItems.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No CPD credits logged yet.</div>` : cpdItems.map(c => `
            <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
              <span>${DataStore.escapeHtml(c.title)} (${c.credits || 0} hrs)</span>
              <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(c.status)}</span>
            </div>
          `).join("")}
        </div>
      `;
    } else if (activeSection === "attendance") {
      const myAtt = (db.attendance || []).filter(a => a.staffId === staffId).slice(0, 8);
      const myLv = (db.leaveRequests || []).filter(l => l.staffId === staffId).slice(0, 8);
      bodyHtml += `
        <div class="hr-card" style="margin-bottom:12px;">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Recent Attendance Logs (${myAtt.length})</div>
          ${myAtt.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No attendance entries recorded.</div>` : myAtt.map(a => `
            <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
              <span><strong class="font-mono">${DataStore.escapeHtml(a.date)}</strong> &bull; ${DataStore.escapeHtml(a.clockIn || "—")} – ${DataStore.escapeHtml(a.clockOut || "—")}</span>
              <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(a.status || a.source)}</span>
            </div>
          `).join("")}
        </div>
        <div class="hr-card">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Leave Requests (${myLv.length})</div>
          ${myLv.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No leave history on file.</div>` : myLv.map(l => `
            <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
              <span>${DataStore.escapeHtml(l.leaveType)} (${l.startDate} → ${l.endDate}, ${l.durationDays}d)</span>
              <span class="hr-badge ${l.status === 'Approved' ? 'hr-badge-green' : (l.status === 'Rejected' ? 'hr-badge-red' : 'hr-badge-amber')}">${DataStore.escapeHtml(l.status)}</span>
            </div>
          `).join("")}
        </div>
      `;
    } else if (activeSection === "roster") {
      const myShifts = (db.rosters || []).filter(r => r.staffId === staffId).slice(0, 12);
      bodyHtml += `
        <div class="hr-card">
          <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">Assigned Duty Shifts (${myShifts.length})</div>
          ${myShifts.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No duty shifts assigned yet.</div>` : myShifts.map(r => `
            <div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #F3F4F6; font-size:12px;">
              <span><strong class="font-mono">${DataStore.escapeHtml(r.date)}</strong> &bull; ${DataStore.escapeHtml(r.shift)} (${DataStore.escapeHtml(r.department)})</span>
              <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(r.status || "Scheduled")}</span>
            </div>
          `).join("")}
        </div>
      `;
    }

    // Contextual Cross-Module Jump (Non-Drawer Modules Only)
    bodyHtml += `
      <div style="margin-top:16px; padding-top:12px; border-top:1px solid #E5E7EB; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
        <span style="font-size:11.5px; font-weight:600; color:#6B7280;">Payroll Payslips &amp; Run Snapshots</span>
        <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('payroll', { tab: 'payslips', staffId: '${staffId}' })">Open Payroll History</button>
      </div>
    `;

    const isRestoringTabOnly = Boolean(!opts.pushStep && !opts._isRestoring && window.App && App._drawerStack && App._drawerStack.length > 0 && document.getElementById("hrDrawerOverlay") && !document.getElementById("hrDrawerOverlay").classList.contains("hidden"));
    App.openDrawer("Employee Workspace", `${emp.fullName} (${emp.id})`, bodyHtml, `
      <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="StaffLicencesModule.openRemoveEmployeeModal('${staffId}')">Remove / Offboard</button>
      <button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>
    `, {
      pushStep: Boolean(opts.pushStep),
      _isRestoring: Boolean(opts._isRestoring || isRestoringTabOnly),
      onRestore: () => StaffLicencesModule.openEmployeeDrawer(staffId, activeSection, { _isRestoring: true }),
      descriptor: { type: "employee", staffId, section: activeSection }
    });
  },

  openRemoveEmployeeModal(staffId) {
    if (this.isSelfStaffRecord(staffId)) {
      DataStore.logAudit("Security", "Blocked Self-Removal Attempt", `Blocked HR self-removal for ${staffId}`);
      App.showToast("Action Prohibited", "You cannot remove your own linked employee record.", "error");
      return;
    }
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;

    const hasFinalizedPayroll = db.payrollEntries.some(e => e.staffId === staffId && e.lockedSnapshot) ||
      db.payslips.some(p => p.staffId === staffId);

    App.openModal(`Remove / Offboard Employee — ${emp.fullName}`, `
      <form id="removeEmpForm" onsubmit="StaffLicencesModule.handleRemoveEmployee(event, '${emp.id}')">
        <div class="hr-banner-notice ${hasFinalizedPayroll ? 'hr-banner-amber' : 'hr-banner-neutral'}" style="margin-bottom:12px;">
          <span>
            ${hasFinalizedPayroll
              ? `<strong>Historical Payroll Protected:</strong> ${DataStore.escapeHtml(emp.fullName)} has finalized payroll snapshots/payslips. Permanent deletion is blocked; use <strong>Deactivate (Offboard)</strong> to preserve financial audit integrity.`
              : `No finalized payroll snapshots exist for ${DataStore.escapeHtml(emp.fullName)}. You may either Deactivate (recommended) or Permanently Delete this hospital employment record (their Medora Professional Identity ${DataStore.escapeHtml(emp.mpiId)} remains intact).`}
          </span>
        </div>

        <div class="hr-auth-field">
          <label>Removal Action *</label>
          <select id="rmActionType" class="form-control">
            <option value="deactivate">Deactivate / Mark Inactive (Preserves History)</option>
            ${!hasFinalizedPayroll ? `<option value="delete">Permanently Delete Employment Record</option>` : ""}
          </select>
        </div>

        <div class="hr-auth-field">
          <label>Reason for Removal / Offboarding *</label>
          <input type="text" id="rmReason" class="form-control" placeholder="e.g., End of contract, Resignation, Duplicate entry" required>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="removeEmpForm" class="btn btn-primary" style="background:#DC2626;">Confirm Removal</button>
    `);
  },

  handleRemoveEmployee(e, staffId) {
    e.preventDefault();
    const actionType = document.getElementById("rmActionType").value;
    const reason = document.getElementById("rmReason").value.trim();
    if (actionType === "delete") {
      this.permanentlyDeleteEmployee(staffId, reason);
    } else {
      this.deactivateEmployee(staffId, reason);
    }
  },

  deactivateEmployee(staffId, reason) {
    if (this.isSelfStaffRecord(staffId)) return false;
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return false;
    emp.status = "Inactive";
    emp.terminationReason = reason;
    // Remove future draft roster entries
    db.rosters = db.rosters.filter(r => !(r.staffId === staffId && r.status === "Draft"));
    DataStore.save();
    DataStore.logAudit("Staff Records", "Deactivated Employee", `Marked ${emp.fullName} (${staffId}) Inactive: ${reason}`);
    App.closeModal();
    App.closeDrawer();
    App.showToast("Employee Deactivated", `${emp.fullName} marked Inactive (historical records preserved).`, "info");
    Navigation.refresh();
    return true;
  },

  permanentlyDeleteEmployee(staffId, reason) {
    if (this.isSelfStaffRecord(staffId)) return false;
    const db = DataStore.get();
    const hasFinalized = db.payrollEntries.some(e => e.staffId === staffId && e.lockedSnapshot) ||
      db.payslips.some(p => p.staffId === staffId);
    if (hasFinalized) {
      App.showToast("Delete Blocked", "Cannot permanently delete an employee with finalized payroll or payslips.", "error");
      return false;
    }
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return false;

    db.staffRecords = db.staffRecords.filter(s => s.id !== staffId);
    db.payrollEntries = db.payrollEntries.filter(e => e.staffId !== staffId);
    db.rosters = db.rosters.filter(r => r.staffId !== staffId);
    db.leaveBalances = db.leaveBalances.filter(b => b.staffId !== staffId);
    db.leaveRequests = db.leaveRequests.filter(l => l.staffId !== staffId);
    db.documents = db.documents.filter(d => d.staffId !== staffId);
    db.licences = db.licences.filter(l => l.staffId !== staffId);
    db.attendanceRecords = db.attendanceRecords.filter(a => a.staffId !== staffId);

    // Recompute totals on any draft payroll runs affected
    db.payrollRuns.filter(r => r.status !== "Finalized").forEach(r => {
      if (window.PayrollModule) PayrollModule.recomputeRunTotals(r.id);
    });

    DataStore.save();
    DataStore.logAudit("Staff Records", "Permanently Deleted Employee", `Deleted ${emp.fullName} (${staffId}): ${reason}`);
    App.closeModal();
    App.closeDrawer();
    App.showToast("Employee Removed", `${emp.fullName} (${staffId}) removed from Staff Records.`, "success");
    Navigation.refresh();
    return true;
  },

  saveContractDetails(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;
    emp.contractType = document.getElementById("ecType").value;
    emp.status = document.getElementById("ecStatus").value;
    emp.contractStart = document.getElementById("ecStart").value;
    emp.contractEnd = document.getElementById("ecEnd").value;
    DataStore.save();
    DataStore.logAudit("Staff Records", "Updated Contract", `Updated contract for ${emp.id}`);
    App.showToast("Contract Updated", "Employment contract details saved.", "success");
    Navigation.refresh();
  },

  saveCompensation(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;
    emp.compensation = {
      type: document.getElementById("compType").value,
      monthlySalary: Number(document.getElementById("compSalary").value) || 0,
      defaultBonus: Number(document.getElementById("compBonus").value) || 0,
      perPatientRate: Number(document.getElementById("compPatient").value) || 0,
      perHourRate: Number(document.getElementById("compHour").value) || 0,
      perConsultationRate: Number(document.getElementById("compConsult").value) || 0,
      otherEarnings: Number(document.getElementById("compOther").value) || 0,
      allowDuplicateActivity: false
    };
    DataStore.save();
    DataStore.logAudit("Staff Records", "Updated Compensation", `Updated compensation structure for ${emp.id}`);
    App.showToast("Compensation Saved", "Changes will apply to future draft payroll runs (finalized snapshots remain locked).", "success");
    Navigation.refresh();
  },

  _revealBankSet: new Set(),

  isSelfStaffRecord(staffId) {
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    return Boolean(user && user.linkedStaffId && user.linkedStaffId === staffId);
  },

  renderEmployeePaymentSection(emp) {
    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !currentUser.canViewCompensation) {
      return `<div class="hr-banner-notice hr-banner-red">Access restricted: your role does not permit viewing payment details.</div>`;
    }
    const pd = emp.paymentDetails || {
      method: "Bank Transfer",
      accountHolderName: emp.fullName,
      bankName: "",
      branchName: "",
      accountNumber: "",
      bankCode: "",
      accountType: "Savings",
      momoProvider: "MTN MoMo (Demo)",
      momoNumber: "",
      verificationStatus: "Pending Verification",
      proofDocId: "",
      history: []
    };
    const isRevealed = this._revealBankSet.has(emp.id);
    const canReveal = Boolean(currentUser.canViewFullBankDetails);
    const isSelf = this.isSelfStaffRecord(emp.id);
    const vStatus = pd.verificationStatus || "Pending Verification";
    const vTone = vStatus === "Verified" ? "hr-badge-green" : (vStatus === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
    const proofDoc = pd.proofDocId ? DataStore.get().documents.find(d => d.id === pd.proofDocId) : null;

    return `
      <div class="hr-banner-notice hr-banner-neutral" style="margin-bottom:12px;">
        <span><strong>Fictional Prototype Banking Data:</strong> Real employee banking requires backend encryption. Never enter ATM PINs, passwords, CVVs, or OTPs.</span>
      </div>

      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px;">
        <span class="hr-badge ${vTone}">${DataStore.escapeHtml(vStatus)}</span>
        ${canReveal ? `
          <button type="button" class="btn btn-secondary btn-sm" onclick="if(StaffLicencesModule._revealBankSet.has('${emp.id}')) StaffLicencesModule._revealBankSet.delete('${emp.id}'); else StaffLicencesModule._revealBankSet.add('${emp.id}'); StaffLicencesModule.openEmployeeDrawer('${emp.id}', 'payment');">
            ${isRevealed ? "Mask Account #" : "Reveal Full Account #"}
          </button>
        ` : ""}
      </div>

      <form onsubmit="StaffLicencesModule.savePaymentDetails(event, '${emp.id}')" style="margin-bottom:16px;">
        <div class="hr-kv-grid">
          <div class="hr-auth-field">
            <label>Preferred Payment Method</label>
            <select id="pdMethod" class="form-control" onchange="StaffLicencesModule.togglePaymentMethodFields()">
              ${["Bank Transfer", "Mobile Money", "Cheque / Cash Voucher (Authorized)"].map(m => `<option ${pd.method === m ? 'selected' : ''}>${m}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Account Holder Name *</label>
            <input type="text" id="pdHolder" class="form-control" value="${DataStore.escapeHtml(pd.accountHolderName || emp.fullName)}" required>
          </div>
        </div>

        <div id="pdBankFields" class="hr-kv-grid ${pd.method === 'Bank Transfer' ? '' : 'hidden'}">
          <div class="hr-auth-field"><label>Bank Name</label><input type="text" id="pdBankName" class="form-control" value="${DataStore.escapeHtml(pd.bankName || '')}"></div>
          <div class="hr-auth-field"><label>Branch Name</label><input type="text" id="pdBranch" class="form-control" value="${DataStore.escapeHtml(pd.branchName || '')}"></div>
          <div class="hr-auth-field">
            <label>Bank Account Number</label>
            <input type="text" id="pdAcctNum" class="form-control font-mono" value="${DataStore.escapeHtml(isRevealed ? (pd.accountNumber || '') : DataStore.maskAccountNumber(pd.accountNumber))}" ${isRevealed ? '' : 'placeholder="Reveal to edit or enter new #"'}>
          </div>
          <div class="hr-auth-field"><label>Bank / Branch Code</label><input type="text" id="pdBankCode" class="form-control font-mono" value="${DataStore.escapeHtml(pd.bankCode || '')}"></div>
          <div class="hr-auth-field">
            <label>Account Type</label>
            <select id="pdAcctType" class="form-control">
              ${["Savings", "Current", "Salary Account"].map(t => `<option ${pd.accountType === t ? 'selected' : ''}>${t}</option>`).join("")}
            </select>
          </div>
        </div>

        <div id="pdMomoFields" class="hr-kv-grid ${pd.method === 'Mobile Money' ? '' : 'hidden'}">
          <div class="hr-auth-field">
            <label>Mobile Money Provider</label>
            <select id="pdMomoProv" class="form-control">
              ${["MTN MoMo (Demo)", "Telecel Cash (Demo)", "AT Money (Demo)"].map(p => `<option ${pd.momoProvider === p ? 'selected' : ''}>${p}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Registered Mobile Number</label>
            <input type="text" id="pdMomoNum" class="form-control font-mono" value="${DataStore.escapeHtml(isRevealed ? (pd.momoNumber || '') : DataStore.maskAccountNumber(pd.momoNumber))}">
          </div>
        </div>

        <div id="pdOtherFields" class="hr-auth-field ${pd.method === 'Cheque / Cash Voucher (Authorized)' ? '' : 'hidden'}">
          <label>Authorization Note</label>
          <input type="text" id="pdAuthNote" class="form-control" value="${DataStore.escapeHtml(pd.authNote || '')}">
        </div>

        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:6px;">Save Payment Details (Sets Pending Verification)</button>
      </form>

      <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Bank Account Proof</div>
        ${proofDoc ? `
          <div style="display:flex; align-items:center; justify-content:space-between; font-size:12px;">
            <span>${DataStore.escapeHtml(proofDoc.fileName)} (${proofDoc.fileSizeKB} KB)</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.previewDocument('${proofDoc.id}')">Preview Proof</button>
          </div>
        ` : `<div style="font-size:12px; color:#6B7280; margin-bottom:6px;">No bank proof uploaded yet.</div>`}
        <input type="file" id="pdProofFile" class="form-control" style="margin-top:6px; height:32px; font-size:11.5px;" accept=".pdf,.png,.jpg,.jpeg,.txt" onchange="StaffLicencesModule.uploadPaymentProof('${emp.id}', this)">
      </div>

      <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:8px;">Independent Payment Verification</div>
        ${isSelf ? `
          <div class="hr-banner-notice hr-banner-red" style="margin-bottom:8px;">
            <span><strong>Self-Approval Blocked:</strong> HR cannot independently verify or reject their own payment details.</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.simulateIndependentFinanceVerify('${emp.id}', 'Verified')">Simulate Independent Finance Approval</button>
        ` : `
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" onclick="StaffLicencesModule.verifyPaymentDetails('${emp.id}')">Verify Payment Details</button>
            <button type="button" class="btn btn-secondary btn-sm" style="color:#DC2626;" onclick="StaffLicencesModule.rejectPaymentDetails('${emp.id}')">Reject</button>
          </div>
        `}
      </div>

      <div>
        <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Payment Detail Change History</div>
        ${(pd.history || []).length === 0 ? `<div style="font-size:12px; color:#6B7280;">No changes recorded.</div>` : `
          <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:5px;">
            ${pd.history.slice(0, 6).map(h => `<li style="font-size:11.5px; padding:6px 8px; border:1px solid #E5E7EB; border-radius:6px;"><span class="font-mono">${DataStore.escapeHtml(h.at)}</span> &bull; <strong>${DataStore.escapeHtml(h.by)}</strong>: ${DataStore.escapeHtml(h.action)}</li>`).join("")}
          </ul>
        `}
      </div>
    `;
  },

  togglePaymentMethodFields() {
    const m = document.getElementById("pdMethod")?.value;
    document.getElementById("pdBankFields")?.classList.toggle("hidden", m !== "Bank Transfer");
    document.getElementById("pdMomoFields")?.classList.toggle("hidden", m !== "Mobile Money");
    document.getElementById("pdOtherFields")?.classList.toggle("hidden", m !== "Cheque / Cash Voucher (Authorized)");
  },

  savePaymentDetails(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;
    const prev = emp.paymentDetails || {};
    const method = document.getElementById("pdMethod").value;
    const rawAcct = document.getElementById("pdAcctNum").value.trim();
    const rawMomo = document.getElementById("pdMomoNum").value.trim();

    const accountNumber = rawAcct.includes("•") ? (prev.accountNumber || "") : rawAcct;
    const momoNumber = rawMomo.includes("•") ? (prev.momoNumber || "") : rawMomo;

    const history = Array.isArray(prev.history) ? prev.history.slice() : [];
    history.unshift({
      at: DataStore.TODAY,
      by: Auth.getCurrentUser().name,
      action: `Updated ${method} details (Reset to Pending Verification)`
    });

    emp.paymentDetails = {
      method,
      accountHolderName: document.getElementById("pdHolder").value.trim(),
      bankName: document.getElementById("pdBankName").value.trim(),
      branchName: document.getElementById("pdBranch").value.trim(),
      accountNumber,
      bankCode: document.getElementById("pdBankCode").value.trim(),
      accountType: document.getElementById("pdAcctType").value,
      momoProvider: document.getElementById("pdMomoProv").value,
      momoNumber,
      authNote: document.getElementById("pdAuthNote").value.trim(),
      verificationStatus: "Pending Verification",
      proofDocId: prev.proofDocId || "",
      history
    };
    DataStore.save();
    DataStore.logAudit("Payment Details", "Updated Payment Details", `Updated ${method} for ${staffId}; status set to Pending Verification`);
    App.showToast("Payment Details Saved", "Updated details must be checked before bank payment.", "success");
    this.openEmployeeDrawer(staffId, "payment");
  },

  uploadPaymentProof(staffId, inputEl) {
    const file = inputEl.files && inputEl.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const doc = await this.saveDocumentRecordAsync({
        staffId,
        category: "Payroll Documents",
        title: `Bank / Payment Proof (${file.name})`,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        verificationStatus: "Pending Verification"
      });
      const emp = DataStore.get().staffRecords.find(s => s.id === staffId);
      if (emp) {
        if (!emp.paymentDetails) emp.paymentDetails = { method: "Bank Transfer", accountHolderName: emp.fullName, verificationStatus: "Pending Verification", history: [] };
        emp.paymentDetails.proofDocId = doc.id;
        DataStore.save();
      }
      App.showToast("Proof Uploaded", "Bank account proof saved under Payroll Documents.", "success");
      this.openEmployeeDrawer(staffId, "payment");
    };
    reader.readAsDataURL(file);
  },

  verifyPaymentDetails(staffId) {
    if (this.isSelfStaffRecord(staffId)) {
      DataStore.logAudit("Security", "Blocked Self Payment Verification", `Blocked HR self-verification of payment details for ${staffId}`);
      App.showToast("Self-Approval Blocked", "HR cannot verify their own payment details.", "error");
      return false;
    }
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp || !emp.paymentDetails) return false;
    emp.paymentDetails.verificationStatus = "Verified";
    emp.paymentDetails.history = emp.paymentDetails.history || [];
    emp.paymentDetails.history.unshift({ at: DataStore.TODAY, by: Auth.getCurrentUser().name, action: "Verified Payment Details" });
    DataStore.save();
    DataStore.logAudit("Payment Details", "Verified Payment Details", `Verified payment details for ${staffId}`);
    App.showToast("Payment Verified", `${emp.fullName} is now Ready for Bank Payment.`, "success");
    this.openEmployeeDrawer(staffId, "payment");
    return true;
  },

  rejectPaymentDetails(staffId, reasonArg) {
    if (this.isSelfStaffRecord(staffId)) {
      DataStore.logAudit("Security", "Blocked Self Payment Rejection", `Blocked HR self-rejection of payment details for ${staffId}`);
      App.showToast("Self-Rejection Blocked", "HR cannot modify their own payment verification status.", "error");
      return false;
    }
    const reason = reasonArg || (typeof prompt === "function" ? prompt("Enter rejection reason for payment details:") : "Invalid account proof");
    if (!reason || !reason.trim()) return false;
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp || !emp.paymentDetails) return false;
    emp.paymentDetails.verificationStatus = "Rejected";
    emp.paymentDetails.rejectionReason = reason.trim();
    emp.paymentDetails.history = emp.paymentDetails.history || [];
    emp.paymentDetails.history.unshift({ at: DataStore.TODAY, by: Auth.getCurrentUser().name, action: `Rejected: ${reason.trim()}` });
    DataStore.save();
    DataStore.logAudit("Payment Details", "Rejected Payment Details", `Rejected ${staffId}: ${reason.trim()}`);
    App.showToast("Payment Details Rejected", "Rejection reason logged.", "info");
    this.openEmployeeDrawer(staffId, "payment");
    return true;
  },

  simulateIndependentFinanceVerify(staffId, status = "Verified") {
    const db = DataStore.get();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp || !emp.paymentDetails) return false;
    emp.paymentDetails.verificationStatus = status;
    emp.paymentDetails.history = emp.paymentDetails.history || [];
    emp.paymentDetails.history.unshift({ at: DataStore.TODAY, by: "Finance Officer (Simulated Independent Approver)", action: `${status} Payment Details` });
    DataStore.save();
    DataStore.logAudit("Payment Details", "Simulated Independent Finance Verification", `${status} payment details for ${staffId}`);
    App.showToast("Finance Verification Simulated", `Payment details marked ${status}.`, "success");
    this.openEmployeeDrawer(staffId, "payment");
    return true;
  },

  isConfidentialDoc(doc) {
    return Boolean(doc.restricted || this.CONFIDENTIAL_CATEGORIES.includes(doc.category));
  },

  canAccessDocument(doc) {
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (!user || !user.canViewDocuments) return false;
    if (doc.category === "Payroll Documents" && !user.canViewCompensation) return false;
    if (this.isConfidentialDoc(doc) && user.canViewConfidentialDocs === false) return false;
    return true;
  },

  getUnifiedEmployeeDocuments(staffId) {
    const db = DataStore.get();
    const list = db.documents.filter(d => d.staffId === staffId).map(d => Object.assign({}, d));

    // Link existing Licence & Credentials without creating duplicate files
    db.licences.filter(l => l.staffId === staffId).forEach(l => {
      list.push({
        id: `LNK-LIC-${l.id}`,
        staffId,
        category: "Professional Licences & Credentials",
        title: `${l.regulator} (${l.licenceNumber})`,
        fileName: `${l.licenceNumber}.record`,
        uploadedAt: l.issueDate,
        uploadedBy: l.regulator,
        verificationStatus: l.verificationStatus === "Verified" ? "Verified" : "Pending Verification",
        expiryDate: l.actualRegulatoryDeadline,
        version: 1,
        archived: false,
        linkedModule: "Licence & Credentials",
        linkedId: l.id,
        linkedRoute: `licences?staffId=${staffId}`
      });
    });

    // Link existing Payroll Payslips without duplicating files
    db.payslips.filter(p => p.staffId === staffId).forEach(p => {
      list.push({
        id: `LNK-PSL-${p.id}`,
        staffId,
        category: "Payroll Documents",
        title: `Payslip — ${p.periodLabel} (${p.id})`,
        fileName: `${p.id}.pdf`,
        uploadedAt: p.generatedAt,
        uploadedBy: "Payroll Engine",
        verificationStatus: "Verified",
        expiryDate: "",
        version: 1,
        archived: false,
        restricted: true,
        linkedModule: "Payroll",
        linkedId: p.id,
        linkedRoute: `payroll?tab=payslips&staffId=${staffId}`
      });
    });

    // Link existing Leave Supporting Documents without duplicating files
    db.leaveRequests.filter(lv => lv.staffId === staffId && lv.supportingDocName).forEach(lv => {
      list.push({
        id: `LNK-LV-${lv.id}`,
        staffId,
        category: "Leave Supporting Documents",
        title: `${lv.leaveType} Support (${lv.supportingDocName})`,
        fileName: lv.supportingDocName,
        uploadedAt: lv.requestDate,
        uploadedBy: lv.origin,
        verificationStatus: lv.status === "Approved" ? "Verified" : "Pending Verification",
        expiryDate: "",
        version: 1,
        archived: false,
        linkedModule: "Leave Management",
        linkedId: lv.id,
        linkedRoute: `leave?requestId=${lv.id}`
      });
    });

    // Link existing Medora Professional Identity documents without duplicating files
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (emp && emp.mpiId) {
      (db.identityDocuments || []).filter(idDoc => idDoc.mpiId === emp.mpiId).forEach(idDoc => {
        list.push({
          id: `LNK-ID-${idDoc.id}`,
          staffId,
          category: idDoc.category,
          title: idDoc.title,
          fileName: idDoc.fileName,
          uploadedAt: idDoc.uploadedAt,
          uploadedBy: idDoc.uploadedBy,
          verificationStatus: idDoc.verificationStatus,
          expiryDate: idDoc.expiryDate || "",
          version: 1,
          archived: false,
          restricted: idDoc.restricted,
          linkedModule: "Professional Identity",
          linkedId: idDoc.id,
          linkedRoute: `staff?staffId=${staffId}`
        });
      });
    }

    return list.filter(d => this.canAccessDocument(d));
  },

  uploadDocument(e, staffId) {
    e.preventDefault();
    const db = DataStore.get();
    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !currentUser.canViewDocuments) {
      App.showToast("Unauthorized", "Your role cannot upload HR documents.", "error");
      return;
    }
    const fileInput = document.getElementById("docFile");
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      App.showToast("File Required", "Please select a document file to upload.", "error");
      return;
    }
    const maxMB = db.settings.maxUploadSizeMB || 5;
    const maxBytes = maxMB * 1024 * 1024;
    if (file.size > maxBytes) {
      App.showToast("File Too Large", `Prototype file limit is ${maxMB} MB.`, "error");
      return;
    }
    const allowedExt = /\.(pdf|png|jpg|jpeg|txt|doc|docx)$/i;
    if (!allowedExt.test(file.name)) {
      App.showToast("Unsupported File", "Supported formats: PDF, PNG, JPG, TXT, DOC, DOCX.", "error");
      return;
    }

    const title = document.getElementById("docTitle").value.trim();
    const category = document.getElementById("docCat").value;
    const verificationStatus = document.getElementById("docVerifyStatus")?.value || "Pending Verification";
    const expiryDate = document.getElementById("docExpiry")?.value || "";
    const reader = new FileReader();
    reader.onload = async () => {
      await this.saveDocumentRecordAsync({
        staffId,
        category,
        title,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        verificationStatus,
        expiryDate
      });
      App.showToast("Document Uploaded", `${title} persisted for offline/reload access.`, "success");
      this.openEmployeeDrawer(staffId, "documents");
    };
    reader.onerror = () => {
      App.showToast("Upload Failed", "Could not read selected file.", "error");
    };
    reader.readAsDataURL(file);
  },

  async saveDocumentRecordAsync(payload) {
    const doc = this.saveDocumentRecord(payload);
    const savedInIdb = await this.DocBlobStore.put(doc.blobKey, payload.dataUrl);
    if (savedInIdb && (payload.fileSizeKB || 0) > 256) {
      // Keep LocalStorage lean for large files while IndexedDB holds the full payload
      doc.dataUrl = "";
      doc.storedInIndexedDB = true;
      DataStore.save();
    }
    return doc;
  },

  saveDocumentRecord({ staffId, category, title, fileName, mimeType, fileSizeKB, dataUrl, verificationStatus = "Pending Verification", expiryDate = "" }) {
    const db = DataStore.get();
    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !currentUser.canViewDocuments) {
      throw new Error("Unauthorized document action");
    }
    if (!dataUrl || typeof dataUrl !== "string") {
      throw new Error("Document content is required");
    }
    const maxKB = (db.settings.maxUploadSizeMB || 5) * 1024;
    if ((fileSizeKB || 0) > maxKB) {
      throw new Error(`Prototype file-size limit (${maxKB} KB) exceeded`);
    }
    const id = DataStore.uid("DOC");
    const newDoc = {
      id,
      blobKey: `${id}_v1`,
      staffId,
      category,
      title,
      fileName,
      mimeType: mimeType || "application/octet-stream",
      fileSizeKB: fileSizeKB || 1,
      dataUrl,
      storedInIndexedDB: false,
      uploadedAt: DataStore.TODAY,
      uploadedBy: currentUser.name,
      verificationStatus,
      expiryDate,
      version: 1,
      versions: [],
      archived: false,
      restricted: this.CONFIDENTIAL_CATEGORIES.includes(category) || category === "Employment & Contracts"
    };
    db.documents.unshift(newDoc);
    DataStore.save();
    DataStore.logAudit("Documents", "Uploaded HR Document", `${newDoc.title} (${newDoc.fileName}) v1 for ${staffId}`);
    return newDoc;
  },

  async resolveDocumentDataUrl(doc, blobKeyOverride) {
    const key = blobKeyOverride || doc.blobKey || `${doc.id}_v${doc.version || 1}`;
    const idbData = await this.DocBlobStore.get(key);
    return idbData || doc.dataUrl || "";
  },

  openReplaceDocumentModal(docId, staffId) {
    const doc = DataStore.get().documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) {
      App.showToast("Access Denied", "Not authorized to replace this document.", "error");
      return;
    }
    App.openModal(`Replace Document — ${doc.title}`, `
      <form id="replaceDocForm" onsubmit="StaffLicencesModule.handleReplaceDocument(event, '${docId}', '${staffId}')">
        <p style="margin-bottom:10px;">Current version: <strong>v${doc.version || 1}</strong> (${DataStore.escapeHtml(doc.fileName)}). Replacing preserves the previous version in Version History.</p>
        <div class="hr-auth-field">
          <label>New File *</label>
          <input type="file" id="repDocFile" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx" required>
        </div>
        <div class="hr-auth-field">
          <label>Updated Expiry Date (Optional)</label>
          <input type="date" id="repDocExpiry" class="form-control" value="${DataStore.escapeHtml(doc.expiryDate || "")}">
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="replaceDocForm" class="btn btn-primary">Upload New Version</button>
    `);
  },

  handleReplaceDocument(e, docId, staffId) {
    e.preventDefault();
    const fileInput = document.getElementById("repDocFile");
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) return;
    const expiryDate = document.getElementById("repDocExpiry")?.value || "";
    const reader = new FileReader();
    reader.onload = async () => {
      await this.replaceDocumentRecordAsync(docId, {
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        expiryDate
      });
      App.closeModal();
      App.showToast("Document Replaced", "New document version saved.", "success");
      this.openEmployeeDrawer(staffId, "documents");
    };
    reader.readAsDataURL(file);
  },

  async replaceDocumentRecordAsync(docId, payload) {
    const doc = this.replaceDocumentRecord(docId, payload);
    const savedInIdb = await this.DocBlobStore.put(doc.blobKey, payload.dataUrl);
    if (savedInIdb && (payload.fileSizeKB || 0) > 256) {
      doc.dataUrl = "";
      doc.storedInIndexedDB = true;
      DataStore.save();
    }
    return doc;
  },

  replaceDocumentRecord(docId, { fileName, mimeType, fileSizeKB, dataUrl, expiryDate }) {
    const db = DataStore.get();
    const currentUser = Auth.getCurrentUser();
    const doc = db.documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) throw new Error("Unauthorized or missing document");

    if (!Array.isArray(doc.versions)) doc.versions = [];
    doc.versions.unshift({
      version: doc.version || 1,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      fileSizeKB: doc.fileSizeKB,
      blobKey: doc.blobKey || `${doc.id}_v${doc.version || 1}`,
      dataUrl: doc.dataUrl,
      uploadedAt: doc.uploadedAt,
      uploadedBy: doc.uploadedBy
    });

    doc.version = (doc.version || 1) + 1;
    doc.blobKey = `${doc.id}_v${doc.version}`;
    doc.fileName = fileName;
    doc.mimeType = mimeType || "application/octet-stream";
    doc.fileSizeKB = fileSizeKB || 1;
    doc.dataUrl = dataUrl;
    doc.uploadedAt = DataStore.TODAY;
    doc.uploadedBy = currentUser.name;
    if (expiryDate !== undefined) doc.expiryDate = expiryDate;
    doc.verificationStatus = "Pending Verification";

    DataStore.save();
    DataStore.logAudit("Documents", "Replaced HR Document", `${doc.title} updated to v${doc.version} (${fileName})`);
    return doc;
  },

  openVersionHistoryModal(docId) {
    const doc = DataStore.get().documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) return;
    const allVersions = [
      { version: doc.version || 1, fileName: doc.fileName, uploadedAt: doc.uploadedAt, uploadedBy: doc.uploadedBy, current: true },
      ...(doc.versions || [])
    ];
    App.openModal(`Version History — ${doc.title}`, `
      <div class="hr-table-wrap">
        <table class="hr-table">
          <thead><tr><th>Version</th><th>File Name</th><th>Uploaded Date</th><th>Uploaded By</th></tr></thead>
          <tbody>
            ${allVersions.map(v => `
              <tr>
                <td class="font-mono font-semibold">v${v.version} ${v.current ? '<span class="hr-badge hr-badge-green">Current</span>' : ''}</td>
                <td class="font-mono">${DataStore.escapeHtml(v.fileName)}</td>
                <td class="font-mono">${DataStore.escapeHtml(v.uploadedAt)}</td>
                <td>${DataStore.escapeHtml(v.uploadedBy)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  cycleVerificationStatus(docId, staffId) {
    const db = DataStore.get();
    const doc = db.documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) return;
    const order = ["Pending Verification", "Verified", "Rejected"];
    const idx = order.indexOf(doc.verificationStatus || "Pending Verification");
    doc.verificationStatus = order[(idx + 1) % order.length];
    DataStore.save();
    DataStore.logAudit("Documents", "Updated Document Verification", `${doc.title} (${doc.id}) marked ${doc.verificationStatus}`);
    App.showToast("Verification Updated", `Document marked as ${doc.verificationStatus}.`, "success");
    this.openEmployeeDrawer(staffId, "documents");
  },

  toggleArchiveDocument(docId, staffId) {
    const db = DataStore.get();
    const doc = db.documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) return;
    doc.archived = !doc.archived;
    DataStore.save();
    DataStore.logAudit("Documents", doc.archived ? "Archived HR Document" : "Restored HR Document", `${doc.title} (${doc.id})`);
    App.showToast(doc.archived ? "Document Archived" : "Document Restored", `${doc.title} ${doc.archived ? "moved to archive" : "restored"}.`, "info");
    this.openEmployeeDrawer(staffId, "documents");
  },

  deleteDocument(docId, staffId) {
    const db = DataStore.get();
    const doc = db.documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) return false;
    db.documents = db.documents.filter(d => d.id !== docId);
    DataStore.save();
    DataStore.logAudit("Documents", "Deleted HR Document", `${doc.title} (${docId})`);
    App.showToast("Document Removed", "Document deleted from prototype storage.", "info");
    this.openEmployeeDrawer(staffId, "documents");
    return true;
  },

  async previewDocument(docId) {
    const doc = DataStore.get().documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) {
      DataStore.logAudit("Security", "Blocked Document Preview", `Unauthorized preview attempt for ${docId}`);
      App.showToast("Access Denied", "Not authorized to preview this confidential document.", "error");
      return;
    }
    const dataUrl = await this.resolveDocumentDataUrl(doc);
    let previewHtml = `<div style="padding:20px; background:#F9FAFB; border:1px dashed #D1D5DB; border-radius:8px; text-align:center; color:#6B7280;">No inline preview for this file type. Use Download to open <strong>${DataStore.escapeHtml(doc.fileName)}</strong>.</div>`;
    if (dataUrl) {
      if (String(doc.mimeType).startsWith("image/") || /\.(png|jpg|jpeg)$/i.test(doc.fileName)) {
        previewHtml = `<img src="${dataUrl}" alt="${DataStore.escapeHtml(doc.title)}" style="max-width:100%; max-height:360px; border-radius:8px; border:1px solid #E5E7EB;">`;
      } else if (doc.mimeType === "application/pdf" || /\.pdf$/i.test(doc.fileName)) {
        previewHtml = `<iframe src="${dataUrl}" title="${DataStore.escapeHtml(doc.title)}" style="width:100%; height:360px; border:1px solid #E5E7EB; border-radius:8px;"></iframe>`;
      } else if (String(doc.mimeType).startsWith("text/") || /\.txt$/i.test(doc.fileName)) {
        const b64 = dataUrl.split(",")[1] || "";
        let decoded = "";
        try { decoded = atob(b64); } catch (err) { decoded = "Text preview unavailable"; }
        previewHtml = `<pre style="max-height:300px; overflow:auto; padding:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; font-size:12px;">${DataStore.escapeHtml(decoded)}</pre>`;
      }
    }
    DataStore.logAudit("Documents", "Previewed HR Document", `${doc.title} (${doc.id})`);
    App.openModal(`Document Preview — v${doc.version || 1}`, `
      <div class="hr-kv-grid" style="margin-bottom:12px;">
        <div class="hr-kv-item"><label>Title</label><div>${DataStore.escapeHtml(doc.title)}</div></div>
        <div class="hr-kv-item"><label>Category</label><div>${DataStore.escapeHtml(doc.category)}</div></div>
        <div class="hr-kv-item"><label>File Name</label><div class="font-mono">${DataStore.escapeHtml(doc.fileName)}</div></div>
        <div class="hr-kv-item"><label>Verification</label><div>${DataStore.escapeHtml(doc.verificationStatus || "Pending Verification")}</div></div>
      </div>
      ${previewHtml}
    `, `
      <button type="button" class="btn btn-secondary" onclick="StaffLicencesModule.downloadDocument('${doc.id}')">Download</button>
      <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>
    `);
  },

  async downloadDocument(docId) {
    const doc = DataStore.get().documents.find(d => d.id === docId);
    if (!doc || !this.canAccessDocument(doc)) {
      DataStore.logAudit("Security", "Blocked Document Download", `Unauthorized download attempt for ${docId}`);
      App.showToast("Access Denied", "Not authorized to download this document.", "error");
      return;
    }
    const dataUrl = await this.resolveDocumentDataUrl(doc);
    if (!dataUrl) {
      App.showToast("Download Unavailable", "Document payload missing.", "error");
      return;
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = doc.fileName || "document";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    DataStore.logAudit("Documents", "Downloaded HR Document", `${doc.fileName} (${doc.id})`);
  },

  deleteDocument(docId, staffId) {
    const currentUser = Auth.getCurrentUser();
    if (!currentUser || !currentUser.canViewDocuments) {
      App.showToast("Access Denied", "Not authorized to delete HR documents.", "error");
      return false;
    }
    const db = DataStore.get();
    const target = db.documents.find(d => d.id === docId);
    if (!target) return false;
    db.documents = db.documents.filter(d => d.id !== docId);
    DataStore.save();
    DataStore.logAudit("Documents", "Deleted HR Document", `${target.title} (${docId})`);
    App.showToast("Document Removed", "Document deleted from prototype storage.", "info");
    this.openEmployeeDrawer(staffId, "documents");
    return true;
  },

  // =========================================================================
  // MODULE 4: LICENCE & CREDENTIAL TRACKING
  // =========================================================================
  renderLicencesPage(container, params = {}) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    if (params.status) this.licenceState.filter = params.status;
    if (params.staffId) {
      const targetLic = db.licences.find(l => l.staffId === params.staffId);
      if (targetLic) setTimeout(() => this.openLicenceDrawer(targetLic.id), 30);
    }

    const facilityStaffIds = new Set(db.staffRecords.filter(s => s.facility === facility).map(s => s.id));
    const allLicences = db.licences.filter(l => facilityStaffIds.has(l.staffId));

    const filterOptions = ["Action Needed", "All", "Valid", "Expiring Soon", "Renewal Due", "Expired", "Verification Pending"];
    const q = this.licenceState.search.toLowerCase();

    const filtered = allLicences.filter(l => {
      const emp = db.staffRecords.find(s => s.id === l.staffId) || {};
      const st = DataStore.computeLicenceStatus(l);
      if (this.licenceState.filter === "Action Needed") {
        if (st === "Valid") return false;
      } else if (this.licenceState.filter !== "All" && st !== this.licenceState.filter) {
        return false;
      }
      if (q && !(String(emp.fullName || "").toLowerCase().includes(q) || l.licenceNumber.toLowerCase().includes(q) || l.regulator.toLowerCase().includes(q))) return false;
      return true;
    });

    const latestSync = db.registrySyncHistory[0];

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Licence &amp; Credential Tracking</h1>
          <div class="hr-page-meta">
            <span>Tracks actual regulatory deadlines separately from nominal expiry dates</span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="StaffLicencesModule.openCpdReconciliationModal()">
            <i data-lucide="list-checks" style="width:15px;height:15px;"></i>
            <span>CPD Reconciliation Queue</span>
          </button>
          <button type="button" class="btn btn-secondary" onclick="StaffLicencesModule.openReminderSettingsModal()">
            <i data-lucide="bell-ring" style="width:15px;height:15px;"></i>
            <span>Renewal Reminders</span>
          </button>
          <button type="button" class="btn btn-primary" onclick="StaffLicencesModule.syncPharmacyRegistry()">
            <i data-lucide="refresh-cw" style="width:15px;height:15px;"></i>
            <span>Sync Pharmacy Council CPD</span>
          </button>
        </div>
      </div>

      <div class="hr-banner-notice hr-banner-neutral">
        <div>
          <strong>Simulated Registry Integration:</strong>
          Pharmacy Council of Ghana CPD sync uses simulated demonstration data (no live external regulatory registry connected).
          ${latestSync ? `Last sync: <strong class="font-mono">${DataStore.escapeHtml(latestSync.timestamp)}</strong> (${DataStore.escapeHtml(latestSync.status)})` : ""}
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openSyncHistoryModal()">Sync History</button>
      </div>

      <div class="hr-card">
        <div class="hr-filter-bar">
          <input type="text" class="form-control" style="min-width:220px;" placeholder="Search employee, licence #, or council..." value="${DataStore.escapeHtml(this.licenceState.search)}" oninput="StaffLicencesModule.licenceState.search=this.value; Navigation.refresh();">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${filterOptions.map(f => `
              <button type="button" class="btn btn-sm ${this.licenceState.filter === f ? 'btn-primary' : 'btn-secondary'}" onclick="StaffLicencesModule.licenceState.filter='${f}'; Navigation.refresh();">
                ${f === "All" ? "All Licences" : f}
              </button>
            `).join("")}
          </div>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Professional Role</th>
                <th>Regulatory Council</th>
                <th>Licence Number</th>
                <th>Regulatory Deadline</th>
                <th>Days Remaining</th>
                <th>CPD Status (Confirmed / Req)</th>
                <th>Compliance Status</th>
                <th class="text-right">Next Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="9" class="text-center" style="padding:24px; color:#6B7280;">No licences match the selected filter.</td></tr>
              ` : filtered.map(l => {
                const emp = db.staffRecords.find(s => s.id === l.staffId) || {};
                const days = DataStore.computeDaysRemaining(l.actualRegulatoryDeadline);
                const status = DataStore.computeLicenceStatus(l);
                const statusTone = status === "Valid" ? "hr-badge-green" : (status === "Expired" ? "hr-badge-red" : "hr-badge-amber");
                const cpdTone = l.syncStatus === "Council Confirmed" ? "hr-badge-green" : (l.syncStatus === "Sync Failed" ? "hr-badge-red" : "hr-badge-amber");

                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || l.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(emp.designation || "—")}</td>
                    <td>${DataStore.escapeHtml(l.regulator)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(l.licenceNumber)}</td>
                    <td class="font-mono font-semibold">${DataStore.escapeHtml(l.actualRegulatoryDeadline)}</td>
                    <td class="font-mono" style="color:${days < 0 ? '#DC2626' : (days <= 14 ? '#D97706' : '#111827')}; font-weight:600;">
                      ${days < 0 ? `${Math.abs(days)}d overdue` : `${days}d`}
                    </td>
                    <td>
                      <div><strong>${l.cpdCouncilConfirmed} / ${l.cpdRequired}</strong> credits</div>
                      <span class="hr-badge ${cpdTone}" style="margin-top:2px;">${DataStore.escapeHtml(l.syncStatus)}</span>
                    </td>
                    <td><span class="hr-badge ${statusTone}">${DataStore.escapeHtml(status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openLicenceDrawer('${l.id}')">View Details</button>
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

  openLicenceDrawer(licId) {
    const db = DataStore.get();
    const l = db.licences.find(x => x.id === licId);
    if (!l) return;
    const emp = db.staffRecords.find(s => s.id === l.staffId) || {};
    const status = DataStore.computeLicenceStatus(l);
    const outstanding = Math.max(0, l.cpdRequired - l.cpdCouncilConfirmed);
    const totalRecorded = l.cpdCouncilConfirmed + l.cpdPendingVerification + l.cpdSelfReported;

    App.openDrawer("Licence & CPD Compliance", `${emp.fullName || l.staffId}`, `
      <div class="hr-kv-grid" style="margin-bottom:16px;">
        <div class="hr-kv-item"><label>Professional Identity</label><div class="font-mono">${DataStore.escapeHtml(l.mpiId)}</div></div>
        <div class="hr-kv-item"><label>Regulatory Council</label><div>${DataStore.escapeHtml(l.regulator)}</div></div>
        <div class="hr-kv-item"><label>Licence Number</label><div class="font-mono">${DataStore.escapeHtml(l.licenceNumber)}</div></div>
        <div class="hr-kv-item"><label>Issue Date</label><div class="font-mono">${DataStore.escapeHtml(l.issueDate)}</div></div>
        <div class="hr-kv-item"><label>Nominal Expiry Date</label><div class="font-mono">${DataStore.escapeHtml(l.nominalExpiryDate)}</div></div>
        <div class="hr-kv-item"><label>Actual Regulatory Deadline</label><div class="font-mono" style="color:#DC2626;">${DataStore.escapeHtml(l.actualRegulatoryDeadline)}</div></div>
        <div class="hr-kv-item"><label>Compliance Status</label><div>${DataStore.escapeHtml(status)}</div></div>
        <div class="hr-kv-item"><label>Verification Status</label><div>${DataStore.escapeHtml(l.verificationStatus)}</div></div>
      </div>

      <div style="padding:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:16px;">
        <div style="font-size:12.5px; font-weight:700; margin-bottom:8px;">CPD Credit Breakdown (Self-Reported ≠ Council-Confirmed)</div>
        <div class="hr-kv-grid">
          <div class="hr-kv-item"><label>Required CPD Credits</label><div>${l.cpdRequired}</div></div>
          <div class="hr-kv-item"><label>Total Recorded Credits</label><div>${totalRecorded}</div></div>
          <div class="hr-kv-item"><label>Council-Confirmed Credits</label><div style="color:#166534;">${l.cpdCouncilConfirmed}</div></div>
          <div class="hr-kv-item"><label>Pending Verification</label><div style="color:#92400E;">${l.cpdPendingVerification}</div></div>
          <div class="hr-kv-item"><label>Self-Reported (Not Confirmed)</label><div style="color:#6B7280;">${l.cpdSelfReported}</div></div>
          <div class="hr-kv-item"><label>Outstanding Required Credits</label><div style="color:${outstanding > 0 ? '#DC2626' : '#166534'};">${outstanding}</div></div>
          <div class="hr-kv-item"><label>Last Registry Sync</label><div class="font-mono">${DataStore.escapeHtml(l.lastRegistrySync)}</div></div>
          <div class="hr-kv-item"><label>Sync Status</label><div>${DataStore.escapeHtml(l.syncStatus)}</div></div>
        </div>
        <div style="display:flex; gap:8px; margin-top:10px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.syncSingleLicence('${l.id}')">Sync / Retry Registry</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="StaffLicencesModule.openRecordRenewalModal('${l.id}')">Record Renewal</button>
        </div>
      </div>

      ${l.supportingDocId ? (() => {
        const sDoc = db.documents.find(d => d.id === l.supportingDocId);
        return sDoc ? `
          <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:14px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <div>
              <div style="font-size:12px; font-weight:700;">Supporting Renewal Document</div>
              <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(sDoc.fileName)} (${sDoc.fileSizeKB} KB)</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.previewDocument('${sDoc.id}')">Preview</button>
          </div>
        ` : "";
      })() : ""}

      <div>
        <div style="font-size:12px; font-weight:700; margin-bottom:6px;">Renewal History</div>
        ${(l.renewalHistory || []).length === 0 ? `<div style="font-size:12px; color:#6B7280;">No prior renewals recorded.</div>` : `
          <ul style="list-style:none; padding:0; display:flex; flex-direction:column; gap:6px;">
            ${l.renewalHistory.map(h => `
              <li style="font-size:12px; padding:6px 10px; border:1px solid #E5E7EB; border-radius:6px;">
                <strong>${h.year}</strong> &bull; Renewed on <span class="font-mono">${h.renewedOn}</span> (${h.status})${h.docFileName ? ` &bull; Doc: ${DataStore.escapeHtml(h.docFileName)}` : ""}
              </li>
            `).join("")}
          </ul>
        `}
      </div>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`);
  },

  syncSingleLicence(licId) {
    const db = DataStore.get();
    const l = db.licences.find(x => x.id === licId);
    if (!l) return;
    const now = new Date().toISOString().replace("T", " ").slice(0, 16);
    l.cpdCouncilConfirmed = Math.min(l.cpdRequired, l.cpdCouncilConfirmed + l.cpdPendingVerification);
    l.cpdPendingVerification = 0;
    l.lastRegistrySync = now;
    l.syncStatus = "Council Confirmed";
    l.verificationStatus = "Verified";

    db.registrySyncHistory.unshift({
      id: DataStore.uid("SYNC"),
      timestamp: now,
      council: l.regulator,
      staffId: l.staffId,
      status: "Council Confirmed (Simulated)",
      details: `Simulated registry sync confirmed ${l.cpdCouncilConfirmed}/${l.cpdRequired} CPD credits.`
    });
    DataStore.save();
    DataStore.logAudit("Compliance", "Simulated Registry Sync", `Synced ${l.licenceNumber} (${l.regulator})`);
    App.showToast("Registry Sync Completed", "Simulated council sync confirmed pending CPD credits.", "success");
    this.openLicenceDrawer(licId);
    Navigation.updateSidebarBadges();
  },

  syncPharmacyRegistry() {
    const db = DataStore.get();
    const now = new Date().toISOString().replace("T", " ").slice(0, 16);
    let count = 0;
    db.licences.forEach(l => {
      if (l.regulator.includes("Pharmacy Council")) {
        l.cpdCouncilConfirmed = Math.min(l.cpdRequired, l.cpdCouncilConfirmed + l.cpdPendingVerification);
        l.cpdPendingVerification = 0;
        l.lastRegistrySync = now;
        l.syncStatus = "Council Confirmed";
        if (l.verificationStatus === "Verification Pending") l.verificationStatus = "Verified";
        count++;
      }
    });
    db.registrySyncHistory.unshift({
      id: DataStore.uid("SYNC"),
      timestamp: now,
      council: "Pharmacy Council of Ghana",
      staffId: "ALL-PHARMACY",
      status: "Completed (Simulated)",
      details: `Simulated batch sync for ${count} Pharmacy Council records.`
    });
    DataStore.save();
    DataStore.logAudit("Compliance", "Pharmacy Council Batch Sync", `Simulated sync for ${count} records`);
    App.showToast("Simulated PCG Sync Complete", `${count} Pharmacy Council records synchronized.`, "success");
    Navigation.refresh();
  },

  openRecordRenewalModal(licId) {
    const db = DataStore.get();
    const l = db.licences.find(x => x.id === licId);
    if (!l) return;
    const emp = db.staffRecords.find(s => s.id === l.staffId) || {};
    App.openModal(`Record Licence Renewal — ${l.licenceNumber}`, `
      <form id="recordRenewalForm" onsubmit="StaffLicencesModule.handleRecordRenewalSubmit(event, '${l.id}')">
        <p style="margin-bottom:12px; font-size:12.5px; color:#374151;">
          Recording renewal for <strong>${DataStore.escapeHtml(emp.fullName || l.staffId)}</strong> (${DataStore.escapeHtml(l.regulator)}). Upload the supporting renewal certificate or retention receipt.
        </p>
        <div class="hr-kv-grid">
          <div class="hr-auth-field">
            <label>New Nominal Expiry Date *</label>
            <input type="date" id="renNominal" class="form-control" value="2027-12-31" required>
          </div>
          <div class="hr-auth-field">
            <label>New Actual Regulatory Deadline *</label>
            <input type="date" id="renDeadline" class="form-control" value="2027-12-15" required>
          </div>
        </div>
        <div class="hr-auth-field">
          <label>Supporting Licence Renewal Document * (PDF, PNG, JPG, TXT — Max 5 MB)</label>
          <input type="file" id="renDocFile" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.txt" required>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="recordRenewalForm" class="btn btn-primary">Upload &amp; Record Renewal</button>
    `);
  },

  handleRecordRenewalSubmit(e, licId) {
    e.preventDefault();
    const fileInput = document.getElementById("renDocFile");
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!file) {
      App.showToast("Document Required", "Please attach the supporting licence renewal document.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      App.showToast("File Too Large", "Max file size is 5 MB.", "error");
      return;
    }
    const nominal = document.getElementById("renNominal").value;
    const deadline = document.getElementById("renDeadline").value;
    const db = DataStore.get();
    const l = db.licences.find(x => x.id === licId);
    if (!l) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const doc = await this.saveDocumentRecordAsync({
        staffId: l.staffId,
        category: "Professional Licences & Credentials",
        title: `Licence Renewal — ${l.licenceNumber} (${deadline.slice(0, 4)})`,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        dataUrl: reader.result,
        verificationStatus: "Verified",
        expiryDate: deadline
      });
      this.recordLicenceRenewal(licId, {
        nominalExpiryDate: nominal,
        actualRegulatoryDeadline: deadline,
        supportingDocId: doc.id,
        docFileName: file.name
      });
      App.closeModal();
    };
    reader.readAsDataURL(file);
  },

  recordLicenceRenewal(licId, opts = {}) {
    const db = DataStore.get();
    const l = db.licences.find(x => x.id === licId);
    if (!l) return;
    l.nominalExpiryDate = opts.nominalExpiryDate || "2027-12-31";
    l.actualRegulatoryDeadline = opts.actualRegulatoryDeadline || "2027-12-15";
    l.verificationStatus = "Verified";
    if (opts.supportingDocId) l.supportingDocId = opts.supportingDocId;
    l.renewalHistory.unshift({
      year: Number((l.actualRegulatoryDeadline || "2027").slice(0, 4)),
      renewedOn: DataStore.TODAY,
      status: "Completed",
      docFileName: opts.docFileName || ""
    });
    DataStore.save();
    DataStore.logAudit("Compliance", "Recorded Licence Renewal", `Renewed ${l.licenceNumber} to ${l.actualRegulatoryDeadline}${opts.docFileName ? ` (Doc: ${opts.docFileName})` : ""}`);
    App.showToast("Renewal Recorded", `Licence ${l.licenceNumber} updated to deadline ${l.actualRegulatoryDeadline}.`, "success");
    this.openLicenceDrawer(licId);
    Navigation.refresh();
  },

  openReminderSettingsModal() {
    const r = DataStore.get().reminderSchedule;
    App.openModal("Renewal Reminder Schedule (Prototype Defaults)", `
      <form id="remForm" onsubmit="StaffLicencesModule.saveReminderSettings(event)">
        <p style="margin-bottom:12px;">These are configurable prototype reminder triggers, not statutory regulatory deadlines.</p>
        <div style="display:flex; flex-direction:column; gap:8px;">
          <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" id="rem90" ${r.days90 ? 'checked' : ''}> 90 days remaining</label>
          <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" id="rem60" ${r.days60 ? 'checked' : ''}> 60 days remaining</label>
          <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" id="rem30" ${r.days30 ? 'checked' : ''}> 30 days remaining</label>
          <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" id="rem7" ${r.days7 ? 'checked' : ''}> 7 days remaining</label>
          <label style="display:flex; align-items:center; gap:8px;"><input type="checkbox" id="rem0" ${r.deadlineReached ? 'checked' : ''}> Deadline reached</label>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="remForm" class="btn btn-primary">Save Schedule</button>
    `);
  },

  saveReminderSettings(e) {
    e.preventDefault();
    const r = DataStore.get().reminderSchedule;
    r.days90 = document.getElementById("rem90").checked;
    r.days60 = document.getElementById("rem60").checked;
    r.days30 = document.getElementById("rem30").checked;
    r.days7 = document.getElementById("rem7").checked;
    r.deadlineReached = document.getElementById("rem0").checked;
    DataStore.save();
    App.closeModal();
    App.showToast("Reminders Updated", "Prototype renewal reminder schedule saved.", "success");
  },

  openSyncHistoryModal() {
    const hist = DataStore.get().registrySyncHistory || [];
    App.openModal("Simulated Registry Sync History", `
      <div class="hr-table-wrap">
        <table class="hr-table">
          <thead><tr><th>Timestamp</th><th>Council</th><th>Status</th><th>Details</th></tr></thead>
          <tbody>
            ${hist.map(h => `
              <tr>
                <td class="font-mono">${DataStore.escapeHtml(h.timestamp)}</td>
                <td>${DataStore.escapeHtml(h.council)}</td>
                <td>${DataStore.escapeHtml(h.status)}</td>
                <td>${DataStore.escapeHtml(h.details)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  openCpdReconciliationModal() {
    const db = DataStore.get();
    const list = db.cpdActivities || [];
    App.openModal("CPD Activities & Manual Reconciliation Queue", `
      <p style="margin-bottom:10px; font-size:12px;">Self-reported CPD activities are never treated as Registry Verified until reconciled or confirmed by the council.</p>
      <div class="hr-table-wrap">
        <table class="hr-table">
          <thead><tr><th>Employee</th><th>Activity</th><th>Credits</th><th>Status</th><th class="text-right">Action</th></tr></thead>
          <tbody>
            ${list.map(c => {
              const emp = db.staffRecords.find(s => s.id === c.staffId) || {};
              const tone = c.status === "Registry Verified" ? "hr-badge-green" : (c.status === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
              return `
                <tr>
                  <td><strong>${DataStore.escapeHtml(emp.fullName || c.staffId)}</strong></td>
                  <td>${DataStore.escapeHtml(c.title)}<div style="font-size:11px; color:#6B7280;">${c.date} &bull; ${DataStore.escapeHtml(c.regulator)}</div></td>
                  <td class="font-mono">${c.credits}</td>
                  <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(c.status)}</span></td>
                  <td class="text-right">
                    ${c.status !== "Registry Verified" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.reconcileCpdActivity('${c.id}')">Verify</button>` : "—"}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  reconcileCpdActivity(cpdId) {
    const db = DataStore.get();
    const act = (db.cpdActivities || []).find(c => c.id === cpdId);
    if (!act) return;
    act.status = "Registry Verified";
    const lic = db.licences.find(l => l.staffId === act.staffId);
    if (lic) {
      lic.cpdCouncilConfirmed = Math.min(lic.cpdRequired, lic.cpdCouncilConfirmed + act.credits);
    }
    DataStore.save();
    DataStore.logAudit("Compliance", "Reconciled CPD Activity", `Verified ${act.title} (${act.credits} credits) for ${act.staffId}`);
    this.openCpdReconciliationModal();
    Navigation.refresh();
  }
};

window.StaffLicencesModule = StaffLicencesModule;
