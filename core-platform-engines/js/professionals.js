/**
 * PROFESSIONALS.JS — CORE-P1-004 PROFESSIONAL IDENTITY & PERMISSIONS
 * Tabs: Professionals | Affiliation Requests | Roles & Permissions | Activity History
 * Includes full-page multi-step "Register Independent Professional" wizard aligned
 * with the Medora HR & Payroll Portal recruitment/onboarding fields & documents.
 *
 * Hospital-specific employment fields (salary, bank, contract, joining date,
 * department, shift, leave) are intentionally kept within HR onboarding.
 */

const ProfessionalsModule = {
  DRAFT_KEY: "medora_core_prof_reg_draft_v1",
  MAX_FILE_BYTES: 5 * 1024 * 1024, // 5 MB
  ALLOWED_EXT: [".pdf", ".jpg", ".jpeg", ".png"],

  REGULATORY_COUNCILS: [
    "Medical and Dental Council (Ghana)",
    "Nursing and Midwifery Council (Ghana)",
    "Pharmacy Council of Ghana",
    "Allied Health Professions Council (Ghana)",
    "Other / Not Applicable"
  ],

  // Aligned with HR Portal ONBOARDING_DOC_SLOTS (employment/payroll docs excluded)
  INDEPENDENT_DOC_SLOTS: [
    { key: "national_id", label: "National ID / Passport", clinicalReq: true, nonClinicalReq: true },
    { key: "profile_photo", label: "Profile Photograph", clinicalReq: false, nonClinicalReq: false },
    { key: "degree_cert", label: "Degree Certificate", clinicalReq: true, nonClinicalReq: true },
    { key: "edu_qual_docs", label: "Educational Qualification Documents", clinicalReq: false, nonClinicalReq: false },
    { key: "prof_licence", label: "Professional Licence", clinicalReq: true, nonClinicalReq: false },
    { key: "prof_reg_cert", label: "Professional Registration Certificate", clinicalReq: true, nonClinicalReq: false },
    { key: "experience_cert", label: "Previous Experience Certificate", clinicalReq: false, nonClinicalReq: false },
    { key: "training_certs", label: "Training / CPD Certificates", clinicalReq: false, nonClinicalReq: false },
    { key: "medical_fitness", label: "Medical Fitness Certificate", clinicalReq: true, nonClinicalReq: false }
  ],

  currentTab: "professionals",
  searchQuery: "",
  roleFilter: "all",
  detailId: "",
  selectedPermProfId: "",
  // Dedicated state for Roles & Permissions list-first screen (preserved on Back)
  permViewMode: "list", // list | detail
  permSearch: "",
  permRoleFilter: "all",
  permDeptFilter: "all",
  permStatusFilter: "all",
  permPage: 1,
  permPageSize: 5,
  permDraft: null,
  viewMode: "list", // list | register
  regState: null,

  _emptyRegState() {
    return {
      step: 1,
      name: "",
      dob: "",
      gender: "",
      nationality: "Ghanaian",
      email: "",
      phone: "",
      address: "",
      nationalId: "",
      qualifications: "",
      institution: "",
      graduationYear: "",
      category: "Clinical",
      role: "Physician",
      designation: "",
      council: "Medical and Dental Council (Ghana)",
      registrationNo: "",
      licenceExpiry: "",
      experienceSummary: "",
      emergencyName: "",
      emergencyRelation: "",
      emergencyPhone: "",
      documents: {} // key -> { fileName, size, type, dataUrl, uploadedAt }
    };
  },

  switchTab(tab) {
    this.currentTab = tab;
    this.detailId = "";
    this.viewMode = "list";
    if (window.Navigation) {
      Navigation.navigateTo("professionals", { tab });
    }
  },

  openDetail(id) {
    this.detailId = id;
    this.viewMode = "list";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  closeDetail() {
    this.detailId = "";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  openOnboardingModal(resumeDraft = false) {
    if (resumeDraft) {
      try {
        const raw = localStorage.getItem(this.DRAFT_KEY);
        this.regState = raw ? Object.assign(this._emptyRegState(), JSON.parse(raw)) : this._emptyRegState();
      } catch (e) {
        this.regState = this._emptyRegState();
      }
    } else {
      this.regState = this._emptyRegState();
    }
    this.viewMode = "register";
    this.detailId = "";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  closeRegistrationPage() {
    this.viewMode = "list";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  saveRegDraft() {
    if (!this.regState) return;
    try {
      localStorage.setItem(this.DRAFT_KEY, JSON.stringify(this.regState));
      App.showToast("Draft Saved", "Registration draft saved locally. You can resume anytime.", "info");
    } catch (e) {
      App.showToast("Draft Limit", "Large document previews exceeded local storage quota.", "warning");
    }
  },

  hasDraft() {
    try {
      return Boolean(localStorage.getItem(this.DRAFT_KEY));
    } catch (e) {
      return false;
    }
  },

  setRegField(field, value) {
    if (!this.regState) return;
    this.regState[field] = value;
  },

  setRegCategory(value) {
    if (!this.regState) return;
    this.regState.category = value;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  checkDuplicateNow() {
    if (!this.regState || !window.CoreIdentityEngine) return;
    const dup = CoreIdentityEngine.findDuplicate({
      email: this.regState.email,
      registrationNo: this.regState.registrationNo,
      nationalId: this.regState.nationalId
    });
    if (dup) {
      App.showToast(
        "Existing Medora ID Found",
        `Matches ${dup.id} (${dup.name}). Duplicate accounts are prevented.`,
        "warning"
      );
    } else {
      App.showToast("No Duplicate Found", "No existing Medora Professional ID matched these details.", "success");
    }
  },

  handleDocUpload(slotKey, input) {
    const file = input && input.files && input.files[0];
    if (!file || !this.regState) return;

    const lower = file.name.toLowerCase();
    const validExt = this.ALLOWED_EXT.some(ext => lower.endsWith(ext));
    if (!validExt) {
      App.showToast("Invalid File Type", `Allowed formats: ${this.ALLOWED_EXT.join(", ")}`, "warning");
      input.value = "";
      return;
    }
    if (file.size > this.MAX_FILE_BYTES) {
      App.showToast("File Too Large", "Maximum file size is 5 MB.", "warning");
      input.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.regState.documents[slotKey] = {
        key: slotKey,
        fileName: file.name,
        size: file.size,
        type: file.type,
        dataUrl: e.target.result,
        uploadedAt: new Date().toISOString().slice(0, 16).replace("T", " ")
      };
      App.showToast("Document Uploaded", `${file.name} attached.`, "success");
      const main = document.getElementById("mainContent");
      if (main) this.render(main, { tab: "professionals" });
    };
    reader.readAsDataURL(file);
  },

  previewDoc(slotKey) {
    const doc = this.regState && this.regState.documents[slotKey];
    if (!doc) return;
    const isImage = String(doc.type || "").startsWith("image/") || /\.(jpg|jpeg|png)$/i.test(doc.fileName);
    const body = isImage
      ? `<div style="text-align:center;"><img src="${doc.dataUrl}" alt="${DataStore.escapeHtml(doc.fileName)}" style="max-width:100%; max-height:420px; border-radius:6px; border:1px solid #E5E7EB;"></div>`
      : `<div style="font-size:13px; color:#374151;"><p style="margin-bottom:10px;"><strong>${DataStore.escapeHtml(doc.fileName)}</strong> (${Math.round(doc.size / 1024)} KB)</p><iframe src="${doc.dataUrl}" style="width:100%; height:380px; border:1px solid #E5E7EB; border-radius:6px;"></iframe></div>`;
    App.openModal(
      `Document Preview — ${doc.fileName}`,
      body,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  removeDoc(slotKey) {
    if (!this.regState || !this.regState.documents[slotKey]) return;
    delete this.regState.documents[slotKey];
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  goToStep(step) {
    if (!this.regState) return;
    if (step > this.regState.step) {
      if (this.regState.step === 1) {
        if (!this.regState.name.trim() || !this.regState.email.trim()) {
          App.showToast("Required Fields", "Full Name and Email Address are required.", "warning");
          return;
        }
      }
      if (this.regState.step === 2) {
        if (!this.regState.role.trim() || !this.regState.qualifications.trim()) {
          App.showToast("Required Fields", "Role and Educational Qualifications are required.", "warning");
          return;
        }
      }
    }
    this.regState.step = Math.max(1, Math.min(4, step));
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  submitOnboarding() {
    if (!this.regState) return;
    const isClinical = this.regState.category === "Clinical";
    const missingDocs = this.INDEPENDENT_DOC_SLOTS
      .filter(s => (isClinical ? s.clinicalReq : s.nonClinicalReq))
      .filter(s => !this.regState.documents[s.key]);

    if (missingDocs.length > 0) {
      App.showToast(
        "Required Documents Missing",
        `Please upload: ${missingDocs.map(d => d.label).join(", ")}`,
        "warning"
      );
      this.regState.step = 3;
      const main = document.getElementById("mainContent");
      if (main) this.render(main, { tab: "professionals" });
      return;
    }

    const docArray = Object.values(this.regState.documents).map(d => ({
      key: d.key,
      fileName: d.fileName,
      size: d.size,
      uploadedAt: d.uploadedAt
    }));

    const res = CoreIdentityEngine.registerProfessional(Object.assign({}, this.regState, { documents: docArray }));
    if (!res.ok) {
      App.showToast("Registration Blocked", res.message, "warning");
      return;
    }

    try { localStorage.removeItem(this.DRAFT_KEY); } catch (e) {}
    this.viewMode = "list";
    this.regState = null;
    App.showToast("Professional Registered", `${res.professional.id} created (Pending Verification).`, "success");
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "professionals" });
  },

  setSearch(val) {
    this.searchQuery = val || "";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: this.currentTab });
  },

  setRoleFilter(role) {
    this.roleFilter = role || "all";
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: this.currentTab });
  },

  selectPermProf(id) {
    this.selectedPermProfId = id;
    this.permViewMode = "detail";
    this.permDraft = null;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "roles" });
  },

  backToPermUsers() {
    this.permViewMode = "list";
    this.permDraft = null;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "roles" });
  },

  setPermFilter(key, val) {
    this[key] = val;
    this.permPage = 1;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "roles" });
  },

  setPermPage(page) {
    this.permPage = Math.max(1, page);
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "roles" });
  },

  togglePermCell(modId, action, checked) {
    if (!this.permDraft) return;
    if (!this.permDraft[modId]) this.permDraft[modId] = [];
    const set = new Set(this.permDraft[modId]);
    if (checked) set.add(action);
    else set.delete(action);
    this.permDraft[modId] = Array.from(set);
  },

  confirmSavePermissions(profId) {
    const p = CoreIdentityEngine.getProfessionalById(profId);
    if (!p) return;
    App.openModal(
      "Confirm Permission Changes",
      `<p style="font-size:13px; color:#374151; margin:0; line-height:1.5;">
        Are you sure you want to save the updated module permissions for <strong>${DataStore.escapeHtml(p.name)}</strong> (${DataStore.escapeHtml(p.id)})?
        Patient-specific consent restrictions will continue to apply separately.
      </p>`,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ProfessionalsModule.savePermissionsNow('${profId}')">Confirm &amp; Save</button>
      `
    );
  },

  savePermissionsNow(profId) {
    const res = CoreIdentityEngine.savePermissionMatrix(profId, this.permDraft || {});
    App.closeModal();
    if (!res.ok) {
      App.showToast("Action Blocked", res.message, "warning");
      return;
    }
    this.permDraft = null;
    App.showToast("Permissions Saved", "Changes saved and recorded in Activity History.", "success");
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "roles" });
  },

  _isOffline() {
    return Boolean(window.CoreSyncEngine && CoreSyncEngine.isOffline());
  },

  _pillClass(val) {
    const s = String(val || "").toLowerCase();
    if (s.includes("verified") || s.includes("active") || s.includes("approved")) return "ready";
    if (s.includes("reject") || s.includes("restricted") || s.includes("unverified")) return "critical";
    return "pending";
  },

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["professionals", "affiliations", "roles", "activity"].includes(params.tab)) {
      this.currentTab = params.tab;
    }

    const offline = this._isOffline();

    if (this.viewMode === "register") {
      this._renderRegistrationPage(container, offline);
      return;
    }

    if (this.detailId) {
      this._renderDetailView(container, this.detailId, offline);
      return;
    }

    const tabs = [
      { id: "professionals", label: "Professionals", icon: "users" },
      { id: "affiliations", label: "Affiliation Requests", icon: "building-2" },
      { id: "roles", label: "Roles & Permissions", icon: "key-round" },
      { id: "activity", label: "Activity History", icon: "history" }
    ];

    let bodyHtml = "";
    if (this.currentTab === "professionals") {
      bodyHtml = this._renderProfessionalsTab(offline);
    } else if (this.currentTab === "affiliations") {
      bodyHtml = this._renderAffiliationsTab(offline);
    } else if (this.currentTab === "roles") {
      bodyHtml = this._renderRolesTab(offline);
    } else {
      bodyHtml = this._renderActivityTab();
    }

    container.innerHTML = `
      <div class="content-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div class="content-title-group">
          <h1>Professionals</h1>
          <p>Independent professional identities, hospital affiliations (reusing Identity Steward workflow), and 4-layer permission checks.</p>
        </div>
        ${offline ? `
          <span class="dash-v2-status-pill critical"><span class="dash-v2-status-dot"></span> Offline — Actions Blocked</span>
        ` : `
          <span class="dash-v2-status-pill ready"><span class="dash-v2-status-dot"></span> Online Verification Active</span>
        `}
      </div>

      <div class="portal-tabs" style="margin-bottom:16px;">
        ${tabs.map(t => `
          <button type="button" class="portal-tab ${this.currentTab === t.id ? 'active' : ''}" onclick="ProfessionalsModule.switchTab('${t.id}')">
            <i data-lucide="${t.icon}"></i>
            <span>${t.label}</span>
          </button>
        `).join("")}
      </div>

      ${bodyHtml}
    `;

    if (window.lucide) lucide.createIcons();
  },

  _renderRegistrationPage(container, offline) {
    if (!this.regState) this.regState = this._emptyRegState();
    const s = this.regState;
    const isClinical = s.category === "Clinical";

    const steps = [
      { n: 1, label: "1. Personal & Contact" },
      { n: 2, label: "2. Identity, Education & Licence" },
      { n: 3, label: "3. Supporting Documents" },
      { n: 4, label: "4. Review & Confirm" }
    ];

    let stepHtml = "";

    if (s.step === 1) {
      stepHtml = `
        <div style="margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div style="font-size:13px; font-weight:700; color:#111827;">Personal, Contact &amp; Address Details</div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.checkDuplicateNow()">
            <i data-lucide="search"></i> Check Existing Medora ID
          </button>
        </div>
        <div class="settings-v2-form-grid">
          <div class="settings-v2-field"><label>Full Name *</label><input type="text" value="${DataStore.escapeHtml(s.name)}" oninput="ProfessionalsModule.setRegField('name', this.value)" placeholder="e.g., Dr. Kwesi Mensah"></div>
          <div class="settings-v2-field"><label>Date of Birth *</label><input type="date" value="${DataStore.escapeHtml(s.dob)}" oninput="ProfessionalsModule.setRegField('dob', this.value)"></div>
          <div class="settings-v2-field">
            <label>Gender</label>
            <select onchange="ProfessionalsModule.setRegField('gender', this.value)">
              <option value="">-- Select --</option>
              <option value="Male" ${s.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${s.gender === 'Female' ? 'selected' : ''}>Female</option>
              <option value="Other" ${s.gender === 'Other' ? 'selected' : ''}>Other</option>
            </select>
          </div>
          <div class="settings-v2-field"><label>Nationality *</label><input type="text" value="${DataStore.escapeHtml(s.nationality)}" oninput="ProfessionalsModule.setRegField('nationality', this.value)"></div>
          <div class="settings-v2-field"><label>Email Address *</label><input type="email" value="${DataStore.escapeHtml(s.email)}" oninput="ProfessionalsModule.setRegField('email', this.value)" placeholder="name@medora.health"></div>
          <div class="settings-v2-field"><label>Mobile Number *</label><input type="text" value="${DataStore.escapeHtml(s.phone)}" oninput="ProfessionalsModule.setRegField('phone', this.value)" placeholder="+233 24 ..."></div>
          <div class="settings-v2-field" style="grid-column: 1 / -1;"><label>Residential Address *</label><input type="text" value="${DataStore.escapeHtml(s.address)}" oninput="ProfessionalsModule.setRegField('address', this.value)" placeholder="Street address, City, Region"></div>
        </div>
        <div style="margin-top:16px; padding-top:14px; border-top:1px solid #E5E7EB;">
          <div style="font-size:13px; font-weight:700; color:#111827; margin-bottom:10px;">Emergency Contact</div>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field"><label>Contact Name</label><input type="text" value="${DataStore.escapeHtml(s.emergencyName)}" oninput="ProfessionalsModule.setRegField('emergencyName', this.value)" placeholder="Full name"></div>
            <div class="settings-v2-field"><label>Relationship</label><input type="text" value="${DataStore.escapeHtml(s.emergencyRelation)}" oninput="ProfessionalsModule.setRegField('emergencyRelation', this.value)" placeholder="e.g., Spouse, Parent"></div>
            <div class="settings-v2-field"><label>Phone Number</label><input type="text" value="${DataStore.escapeHtml(s.emergencyPhone)}" oninput="ProfessionalsModule.setRegField('emergencyPhone', this.value)" placeholder="+233 ..."></div>
          </div>
        </div>
      `;
    } else if (s.step === 2) {
      stepHtml = `
        <div style="font-size:13px; font-weight:700; color:#111827; margin-bottom:10px;">Identity Verification &amp; Educational Qualifications</div>
        <div class="settings-v2-form-grid" style="margin-bottom:16px;">
          <div class="settings-v2-field"><label>National ID / Ghana Card Number *</label><input type="text" value="${DataStore.escapeHtml(s.nationalId)}" oninput="ProfessionalsModule.setRegField('nationalId', this.value)" placeholder="GHA-XXXXXXXXX-X"></div>
          <div class="settings-v2-field"><label>Educational Qualifications *</label><input type="text" value="${DataStore.escapeHtml(s.qualifications)}" oninput="ProfessionalsModule.setRegField('qualifications', this.value)" placeholder="e.g., MBChB, B.Sc. Nursing"></div>
          <div class="settings-v2-field"><label>Institution</label><input type="text" value="${DataStore.escapeHtml(s.institution)}" oninput="ProfessionalsModule.setRegField('institution', this.value)" placeholder="University / College"></div>
          <div class="settings-v2-field"><label>Graduation Year</label><input type="text" value="${DataStore.escapeHtml(s.graduationYear)}" oninput="ProfessionalsModule.setRegField('graduationYear', this.value)" placeholder="e.g., 2020"></div>
        </div>

        <div style="padding-top:14px; border-top:1px solid #E5E7EB; margin-bottom:16px;">
          <div style="font-size:13px; font-weight:700; color:#111827; margin-bottom:10px;">Professional Information &amp; Licence Details</div>
          <div class="settings-v2-form-grid">
            <div class="settings-v2-field">
              <label>Professional Category *</label>
              <select onchange="ProfessionalsModule.setRegCategory(this.value)">
                <option value="Clinical" ${s.category === 'Clinical' ? 'selected' : ''}>Clinical</option>
                <option value="Non-Clinical" ${s.category === 'Non-Clinical' ? 'selected' : ''}>Non-Clinical</option>
              </select>
            </div>
            <div class="settings-v2-field">
              <label>Profession / Role *</label>
              <select onchange="ProfessionalsModule.setRegField('role', this.value)">
                <option value="Physician" ${s.role === 'Physician' ? 'selected' : ''}>Physician</option>
                <option value="Registered Nurse" ${s.role === 'Registered Nurse' ? 'selected' : ''}>Registered Nurse</option>
                <option value="Laboratory Technician" ${s.role === 'Laboratory Technician' ? 'selected' : ''}>Laboratory Technician</option>
                <option value="Pharmacist" ${s.role === 'Pharmacist' ? 'selected' : ''}>Pharmacist</option>
                <option value="Allied Health" ${s.role === 'Allied Health' ? 'selected' : ''}>Allied Health</option>
              </select>
            </div>
            <div class="settings-v2-field"><label>Specialty / Designation</label><input type="text" value="${DataStore.escapeHtml(s.designation)}" oninput="ProfessionalsModule.setRegField('designation', this.value)" placeholder="e.g., Senior Cardiologist"></div>
            <div class="settings-v2-field">
              <label>Regulatory Council</label>
              <select onchange="ProfessionalsModule.setRegField('council', this.value)">
                ${this.REGULATORY_COUNCILS.map(c => `<option value="${c}" ${s.council === c ? 'selected' : ''}>${c}</option>`).join("")}
              </select>
            </div>
            <div class="settings-v2-field"><label>Professional Licence / Registration #</label><input type="text" value="${DataStore.escapeHtml(s.registrationNo)}" oninput="ProfessionalsModule.setRegField('registrationNo', this.value)" placeholder="e.g., MDC/RN/2026/..."></div>
            <div class="settings-v2-field"><label>Licence Expiry Date</label><input type="date" value="${DataStore.escapeHtml(s.licenceExpiry)}" oninput="ProfessionalsModule.setRegField('licenceExpiry', this.value)"></div>
          </div>
        </div>

        <div style="padding-top:14px; border-top:1px solid #E5E7EB;">
          <div style="font-size:13px; font-weight:700; color:#111827; margin-bottom:10px;">Previous Work Experience</div>
          <div class="settings-v2-field">
            <label>Previous Employer / Role / Years of Experience</label>
            <textarea rows="3" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" oninput="ProfessionalsModule.setRegField('experienceSummary', this.value)" placeholder="Brief summary of previous clinical or healthcare experience...">${DataStore.escapeHtml(s.experienceSummary)}</textarea>
          </div>
        </div>
      `;
    } else if (s.step === 3) {
      stepHtml = `
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:#4B5563;">
          <strong>${isClinical ? "Clinical Role" : "Non-Clinical Role"} Document Checklist:</strong> Allowed formats: PDF, JPG, PNG (max 5 MB). Hospital employment/payroll documents (contract, appointment letter, bank proof, tax) are collected during HR onboarding after affiliation.
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${this.INDEPENDENT_DOC_SLOTS.map(slot => {
            const required = isClinical ? slot.clinicalReq : slot.nonClinicalReq;
            const doc = s.documents[slot.key];
            return `
              <div style="border:1px solid #E5E7EB; border-radius:8px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
                <div>
                  <div style="font-weight:600; font-size:12.5px; color:#111827;">
                    ${DataStore.escapeHtml(slot.label)}
                    <span class="dash-v2-type-pill" style="margin-left:6px; font-size:10.5px;">${required ? "Required" : "Optional"}</span>
                  </div>
                  ${doc ? `<div style="font-size:11.5px; color:#065F46; margin-top:2px;">Uploaded: ${DataStore.escapeHtml(doc.fileName)} (${Math.round(doc.size / 1024)} KB)</div>` : `<div style="font-size:11px; color:#6B7280; margin-top:2px;">No file selected</div>`}
                </div>
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  ${doc ? `
                    <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.previewDoc('${slot.key}')">Preview</button>
                    <button type="button" class="btn btn-sm btn-secondary" style="color:#DC2626;" onclick="ProfessionalsModule.removeDoc('${slot.key}')">Remove</button>
                  ` : ""}
                  <label class="btn btn-sm btn-secondary" style="cursor:pointer; margin:0;">
                    ${doc ? "Replace" : "Upload"}
                    <input type="file" accept=".pdf,.jpg,.jpeg,.png" style="display:none;" onchange="ProfessionalsModule.handleDocUpload('${slot.key}', this)">
                  </label>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    } else {
      const uploadedList = Object.values(s.documents);
      stepHtml = `
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px; color:#4B5563;">
          <strong>Independent Account Notice:</strong> Salary, bank details, employment contract, joining date, department, shift, and leave allocation remain in the HR Portal and are collected during hospital employment onboarding.
        </div>
        <div class="core-two-col-grid" style="font-size:12.5px; line-height:1.6;">
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
            <div style="font-weight:700; color:#111827; margin-bottom:6px;">Personal &amp; Contact</div>
            <div><strong>Name:</strong> ${DataStore.escapeHtml(s.name || "—")}</div>
            <div><strong>DOB / Gender:</strong> ${DataStore.escapeHtml(s.dob || "—")} / ${DataStore.escapeHtml(s.gender || "—")}</div>
            <div><strong>Nationality:</strong> ${DataStore.escapeHtml(s.nationality)}</div>
            <div><strong>Email:</strong> ${DataStore.escapeHtml(s.email || "—")}</div>
            <div><strong>Phone:</strong> ${DataStore.escapeHtml(s.phone || "—")}</div>
            <div><strong>Address:</strong> ${DataStore.escapeHtml(s.address || "—")}</div>
            <div><strong>Emergency Contact:</strong> ${DataStore.escapeHtml(s.emergencyName || "—")} (${DataStore.escapeHtml(s.emergencyRelation || "—")}) ${DataStore.escapeHtml(s.emergencyPhone || "")}</div>
          </div>
          <div style="border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
            <div style="font-weight:700; color:#111827; margin-bottom:6px;">Identity, Education &amp; Licence</div>
            <div><strong>National ID:</strong> ${DataStore.escapeHtml(s.nationalId || "—")}</div>
            <div><strong>Qualifications:</strong> ${DataStore.escapeHtml(s.qualifications || "—")}</div>
            <div><strong>Institution / Year:</strong> ${DataStore.escapeHtml(s.institution || "—")} (${DataStore.escapeHtml(s.graduationYear || "—")})</div>
            <div><strong>Category / Role:</strong> ${DataStore.escapeHtml(s.category)} / ${DataStore.escapeHtml(s.role)}</div>
            <div><strong>Council:</strong> ${DataStore.escapeHtml(s.council)}</div>
            <div><strong>Licence #:</strong> ${DataStore.escapeHtml(s.registrationNo || "Pending")} (Exp: ${DataStore.escapeHtml(s.licenceExpiry || "—")})</div>
            <div><strong>Uploaded Documents:</strong> ${uploadedList.length ? uploadedList.map(d => DataStore.escapeHtml(d.fileName)).join(", ") : "None"}</div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="medora-back-bar" style="margin-bottom:14px;">
        <button type="button" class="medora-back-btn" onclick="ProfessionalsModule.closeRegistrationPage()">
          <i data-lucide="arrow-left"></i>
          <span>Back to Professionals</span>
        </button>
      </div>

      <div class="content-header">
        <h1>Register Independent Professional</h1>
        <p>Aligned with the Medora HR &amp; Payroll Portal identity &amp; credential checklist. Hospital employment details remain in HR onboarding.</p>
      </div>

      <div class="portal-tabs" style="margin-bottom:16px;">
        ${steps.map(st => `
          <button type="button" class="portal-tab ${s.step === st.n ? 'active' : ''}" onclick="ProfessionalsModule.goToStep(${st.n})">${st.label}</button>
        `).join("")}
      </div>

      <div class="dash-v2-card">
        <div style="padding:18px;">
          ${stepHtml}
        </div>
        <div style="padding:12px 18px; border-top:1px solid #E5E7EB; background:#FAFAFA; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" onclick="${s.step > 1 ? `ProfessionalsModule.goToStep(${s.step - 1})` : 'ProfessionalsModule.closeRegistrationPage()'}">
            ${s.step > 1 ? "Back" : "Cancel"}
          </button>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" onclick="ProfessionalsModule.saveRegDraft()">Save Draft</button>
            ${s.step < 4
              ? `<button type="button" class="btn btn-primary" onclick="ProfessionalsModule.goToStep(${s.step + 1})">Next</button>`
              : `<button type="button" class="btn btn-primary" ${offline ? 'disabled' : ''} onclick="ProfessionalsModule.submitOnboarding()">Submit Registration</button>`}
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  _renderProfessionalsTab(offline) {
    const list = CoreIdentityEngine.getProfessionals();
    const q = this.searchQuery.trim().toLowerCase();
    const filtered = list.filter(p => {
      if (this.roleFilter !== "all" && p.role !== this.roleFilter) return false;
      if (q && !`${p.name} ${p.id} ${p.email} ${p.role} ${p.registrationNo}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="users"></i><span>Registered Professionals (${filtered.length})</span></div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <input type="text" class="form-control" style="height:32px; width:210px; font-size:12px;" placeholder="Search name, ID, licence..." value="${DataStore.escapeHtml(this.searchQuery)}" oninput="ProfessionalsModule.setSearch(this.value)">
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="ProfessionalsModule.setRoleFilter(this.value)">
              <option value="all" ${this.roleFilter === "all" ? "selected" : ""}>All Roles</option>
              <option value="Physician" ${this.roleFilter === "Physician" ? "selected" : ""}>Physician</option>
              <option value="Registered Nurse" ${this.roleFilter === "Registered Nurse" ? "selected" : ""}>Registered Nurse</option>
              <option value="Laboratory Technician" ${this.roleFilter === "Laboratory Technician" ? "selected" : ""}>Laboratory Technician</option>
            </select>
            ${this.hasDraft() ? `
              <button type="button" class="btn btn-sm btn-secondary" ${offline ? 'disabled' : ''} onclick="ProfessionalsModule.openOnboardingModal(true)">
                Resume Draft
              </button>
            ` : ""}
            <button type="button" class="btn btn-sm btn-primary" ${offline ? 'disabled' : ''} onclick="ProfessionalsModule.openOnboardingModal(false)">
              <i data-lucide="user-plus"></i> Register Professional
            </button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Professional</th>
                <th>ID / Licence</th>
                <th>Role</th>
                <th>Verification</th>
                <th>Affiliations</th>
                <th>Access Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:26px; color:#6B7280;">No matching professionals found.</td></tr>
              ` : filtered.map(p => `
                <tr>
                  <td>
                    <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(p.name)}</div>
                    <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(p.designation)}</div>
                  </td>
                  <td style="font-size:11.5px; white-space:nowrap;">
                    <div><strong>${DataStore.escapeHtml(p.id)}</strong></div>
                    <div style="color:#6B7280;">${DataStore.escapeHtml(p.registrationNo)}</div>
                  </td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(p.role)}</span></td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(p.verificationStatus)}"><span class="dash-v2-status-dot"></span> ${p.verificationStatus}</span></td>
                  <td style="font-size:12px;">${p.affiliations.length} facility(s)</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(p.accessStatus)}"><span class="dash-v2-status-dot"></span> ${p.accessStatus}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.openDetail('${p.id}')">View Profile</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _renderDetailView(container, id, offline) {
    const p = CoreIdentityEngine.getProfessionalById(id);
    if (!p) {
      this.detailId = "";
      this.render(container);
      return;
    }
    const layers = CoreIdentityEngine.getLayersForProfessional(p.id);

    container.innerHTML = `
      <div class="medora-back-bar" style="margin-bottom:14px;">
        <button type="button" class="medora-back-btn" onclick="ProfessionalsModule.closeDetail()">
          <i data-lucide="arrow-left"></i>
          <span>Back to Professionals</span>
        </button>
      </div>

      <div class="dash-v2-card" style="margin-bottom:16px;">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div>
            <div class="dash-v2-card-title"><i data-lucide="user"></i><span>${DataStore.escapeHtml(p.name)} (${DataStore.escapeHtml(p.id)})</span></div>
            <div style="font-size:12px; color:#6B7280; margin-top:3px;">${DataStore.escapeHtml(p.designation)} &middot; ${DataStore.escapeHtml(p.email)} &middot; Licence: ${DataStore.escapeHtml(p.registrationNo)}</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="dash-v2-status-pill ${this._pillClass(p.verificationStatus)}"><span class="dash-v2-status-dot"></span> ${p.verificationStatus}</span>
            <button type="button" class="btn btn-sm btn-primary" ${offline ? 'disabled' : ''} onclick="ProfessionalsModule.openNewAffiliationModal('${p.id}')">
              Request Affiliation
            </button>
          </div>
        </div>
        <div style="padding:14px 16px;" class="core-two-col-grid">
          <div>
            <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px;">Hospital &amp; Practice Affiliations</div>
            ${p.affiliations.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No active affiliations yet.</div>` : `
              <div style="display:flex; flex-direction:column; gap:6px;">
                ${p.affiliations.map(a => `
                  <div style="border:1px solid #E5E7EB; border-radius:6px; padding:8px 10px; font-size:12px;">
                    <strong>${DataStore.escapeHtml(a.hospital)}</strong> &middot; ${DataStore.escapeHtml(a.department)}
                    <div style="color:#6B7280; font-size:11px;">Role: ${DataStore.escapeHtml(a.role)} &middot; Status: ${a.status}</div>
                  </div>
                `).join("")}
              </div>
            `}
          </div>
          <div>
            <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px;">Active Permission Layers</div>
            <div style="font-size:12px; color:#4B5563; line-height:1.6;">
              <div><strong>1. Baseline:</strong> ${layers.baseline.join(", ") || "None"}</div>
              <div><strong>2. Special:</strong> ${layers.special.join(", ") || "None"}</div>
              <div><strong>3. Context:</strong> ${layers.context.join(", ") || "None for active context"}</div>
              <div><strong>4. Consent:</strong> ${layers.consentNote}</div>
            </div>
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  _renderAffiliationsTab(offline) {
    const reqs = CoreIdentityEngine.getAffiliationRequests(false);
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="building-2"></i><span>Affiliation Requests (${reqs.length})</span></div>
          <div style="display:flex; gap:8px; align-items:center;">
            <span class="dash-v2-type-pill">Shared Identity Steward Workflow</span>
            <button type="button" class="btn btn-sm btn-primary" ${offline ? 'disabled' : ''} onclick="ProfessionalsModule.openNewAffiliationModal()">
              <i data-lucide="plus"></i> New Request
            </button>
          </div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Professional</th>
                <th>Facility &amp; Department</th>
                <th>Type</th>
                <th>Supporting Doc</th>
                <th>Status</th>
                <th style="text-align:right;">Review</th>
              </tr>
            </thead>
            <tbody>
              ${reqs.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:26px; color:#6B7280;">No affiliation requests found.</td></tr>
              ` : reqs.map(r => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(r.id)}</td>
                  <td>
                    <div style="font-weight:600;">${DataStore.escapeHtml(r.professionalName)}</div>
                    <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(r.professionalId)} &middot; ${DataStore.escapeHtml(r.designation)}</div>
                  </td>
                  <td style="font-size:12px;">
                    <div><strong>${DataStore.escapeHtml(r.requestedFacility)}</strong></div>
                    <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(r.requestedDepartment)}</div>
                  </td>
                  <td style="font-size:11.5px;">${DataStore.escapeHtml(r.affiliationType)}</td>
                  <td style="font-size:11.5px; color:#4B5563;">${(r.supportingDocuments && r.supportingDocuments[0]) ? DataStore.escapeHtml(r.supportingDocuments[0].name) : "—"}</td>
                  <td>
                    <span class="dash-v2-status-pill ${this._pillClass(r.status)}"><span class="dash-v2-status-dot"></span> ${r.status}</span>
                    ${r.rejectionReason ? `<div style="font-size:10.5px; color:#991B1B; margin-top:2px;">Reason: ${DataStore.escapeHtml(r.rejectionReason)}</div>` : ""}
                  </td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${["Pending Review", "More Information Required"].includes(r.status) && !offline ? `
                      <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.approveAffiliation('${r.id}')">Approve</button>
                      <button type="button" class="btn btn-sm btn-secondary" style="color:#DC2626;" onclick="ProfessionalsModule.openRejectAffiliationModal('${r.id}')">Reject</button>
                    ` : `<span style="font-size:11px; color:#6B7280;">—</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _getInitials(name) {
    return (name || "U").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  },

  _getDeptAndFacility(p) {
    const firstAff = (p.affiliations && p.affiliations[0]) || null;
    return {
      department: firstAff ? firstAff.department : "Unassigned",
      facility: firstAff ? firstAff.hospital : "No Active Facility"
    };
  },

  _renderRolesTab(offline) {
    if (this.permViewMode === "detail" && this.selectedPermProfId) {
      return this._renderUserPermissionsPage(this.selectedPermProfId, offline);
    }

    const profs = CoreIdentityEngine.getProfessionals();
    const enriched = profs.map(p => Object.assign({}, p, this._getDeptAndFacility(p)));
    const depts = Array.from(new Set(enriched.map(p => p.department)));
    const roles = Array.from(new Set(enriched.map(p => p.role)));
    const statuses = Array.from(new Set(enriched.map(p => p.accessStatus)));

    const q = this.permSearch.trim().toLowerCase();
    const filtered = enriched.filter(p => {
      if (q && !`${p.name} ${p.id}`.toLowerCase().includes(q)) return false;
      if (this.permRoleFilter !== "all" && p.role !== this.permRoleFilter) return false;
      if (this.permDeptFilter !== "all" && p.department !== this.permDeptFilter) return false;
      if (this.permStatusFilter !== "all" && p.accessStatus !== this.permStatusFilter) return false;
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / this.permPageSize));
    if (this.permPage > totalPages) this.permPage = totalPages;
    const startIdx = (this.permPage - 1) * this.permPageSize;
    const pageRows = filtered.slice(startIdx, startIdx + this.permPageSize);

    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="key-round"></i><span>User Permissions Directory (${filtered.length})</span></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <input type="text" class="form-control" style="height:32px; width:200px; font-size:12px;" placeholder="Search name or Medora ID..." value="${DataStore.escapeHtml(this.permSearch)}" oninput="ProfessionalsModule.setPermFilter('permSearch', this.value)">
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="ProfessionalsModule.setPermFilter('permRoleFilter', this.value)">
              <option value="all" ${this.permRoleFilter === 'all' ? 'selected' : ''}>All Roles</option>
              ${roles.map(r => `<option value="${DataStore.escapeHtml(r)}" ${this.permRoleFilter === r ? 'selected' : ''}>${DataStore.escapeHtml(r)}</option>`).join("")}
            </select>
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="ProfessionalsModule.setPermFilter('permDeptFilter', this.value)">
              <option value="all" ${this.permDeptFilter === 'all' ? 'selected' : ''}>All Departments</option>
              ${depts.map(d => `<option value="${DataStore.escapeHtml(d)}" ${this.permDeptFilter === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="ProfessionalsModule.setPermFilter('permStatusFilter', this.value)">
              <option value="all" ${this.permStatusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
              ${statuses.map(s => `<option value="${DataStore.escapeHtml(s)}" ${this.permStatusFilter === s ? 'selected' : ''}>${DataStore.escapeHtml(s)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Profile &amp; Full Name</th>
                <th>Medora ID</th>
                <th>Role</th>
                <th>Department</th>
                <th>Hospital / Facility</th>
                <th>Access Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:26px; color:#6B7280;">No matching professionals found.</td></tr>
              ` : pageRows.map(p => `
                <tr style="cursor:pointer;" onclick="ProfessionalsModule.selectPermProf('${p.id}')">
                  <td>
                    <div style="display:flex; align-items:center; gap:9px;">
                      <div class="dash-v2-avatar" style="width:30px; height:30px; font-size:11px;">${this._getInitials(p.name)}</div>
                      <span style="font-weight:600; color:#111827;">${DataStore.escapeHtml(p.name)}</span>
                    </div>
                  </td>
                  <td style="font-size:12px; font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(p.id)}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(p.role)}</span></td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(p.department)}</td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(p.facility)}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(p.accessStatus)}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(p.accessStatus)}</span></td>
                  <td style="text-align:right;" onclick="event.stopPropagation();">
                    <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.selectPermProf('${p.id}')">View Permissions</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <div style="padding:10px 16px; border-top:1px solid #E5E7EB; display:flex; justify-content:space-between; align-items:center; font-size:12px; color:#6B7280;">
          <span>Showing ${filtered.length ? startIdx + 1 : 0}–${Math.min(startIdx + this.permPageSize, filtered.length)} of ${filtered.length}</span>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm btn-secondary" ${this.permPage <= 1 ? 'disabled' : ''} onclick="ProfessionalsModule.setPermPage(${this.permPage - 1})">Previous</button>
            <button type="button" class="btn btn-sm btn-secondary" ${this.permPage >= totalPages ? 'disabled' : ''} onclick="ProfessionalsModule.setPermPage(${this.permPage + 1})">Next</button>
          </div>
        </div>
      </div>
    `;
  },

  _renderUserPermissionsPage(profId, offline) {
    const p = CoreIdentityEngine.getProfessionalById(profId);
    if (!p) {
      this.permViewMode = "list";
      return this._renderRolesTab(offline);
    }
    const meta = this._getDeptAndFacility(p);
    const currentUser = (window.DataStore && DataStore.getProfile) ? DataStore.getProfile() : null;
    const isSelf = Boolean(currentUser && currentUser.id === p.id);
    const canEdit = !offline && !isSelf;

    const matrix = CoreIdentityEngine.getPermissionMatrix(p.id);
    if (!this.permDraft) {
      this.permDraft = {};
      matrix.forEach(m => { this.permDraft[m.id] = m.assigned.slice(); });
    }

    const cols = [
      { key: "view", label: "View" },
      { key: "create", label: "Create" },
      { key: "edit", label: "Edit" },
      { key: "delete", label: "Delete" },
      { key: "approve", label: "Approve" }
    ];

    return `
      <div class="medora-back-bar" style="margin-bottom:14px;">
        <button type="button" class="medora-back-btn" onclick="ProfessionalsModule.backToPermUsers()">
          <i data-lucide="arrow-left"></i>
          <span>Back to Users</span>
        </button>
      </div>

      <!-- Selected User Header -->
      <div class="dash-v2-card" style="margin-bottom:16px;">
        <div style="padding:14px 18px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div class="dash-v2-avatar" style="width:44px; height:44px; font-size:15px;">${this._getInitials(p.name)}</div>
            <div>
              <div style="font-size:15px; font-weight:700; color:#111827;">${DataStore.escapeHtml(p.name)} <span style="font-size:12px; font-weight:600; color:#6B7280;">(${DataStore.escapeHtml(p.id)})</span></div>
              <div style="font-size:12.5px; color:#4B5563; margin-top:2px;">
                Role: <strong>${DataStore.escapeHtml(p.role)}</strong> &middot; Department: <strong>${DataStore.escapeHtml(meta.department)}</strong> &middot; Facility: <strong>${DataStore.escapeHtml(meta.facility)}</strong>
              </div>
            </div>
          </div>
          <span class="dash-v2-status-pill ${this._pillClass(p.accessStatus)}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(p.accessStatus)}</span>
        </div>
      </div>

      ${isSelf ? `
        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:10px 14px; margin-bottom:14px; font-size:12.5px; color:#92400E;">
          <strong>Protected Account:</strong> You cannot modify your own permissions. Contact another authorized administrator.
        </div>
      ` : ""}

      <!-- Permission Matrix -->
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="shield-check"></i><span>Module Permission Matrix (${DataStore.escapeHtml(p.role)})</span></div>
          ${canEdit ? `
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-sm btn-secondary" onclick="ProfessionalsModule.backToPermUsers()">Cancel</button>
              <button type="button" class="btn btn-sm btn-primary" onclick="ProfessionalsModule.confirmSavePermissions('${p.id}')">Save Changes</button>
            </div>
          ` : ""}
        </div>

        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Module</th>
                ${cols.map(c => `<th style="text-align:center;">${c.label}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${matrix.map(mod => {
                const draftAssigned = this.permDraft[mod.id] || mod.assigned;
                return `
                  <tr>
                    <td style="font-weight:600; color:#111827;">${DataStore.escapeHtml(mod.name)}</td>
                    ${cols.map(c => {
                      const isAvail = mod.available.includes(c.key);
                      const isLocked = mod.locked.includes(c.key);
                      const isChecked = draftAssigned.includes(c.key);
                      const disabled = !canEdit || !isAvail || isLocked;
                      return `
                        <td style="text-align:center;">
                          ${isAvail
                            ? `<input type="checkbox" ${isChecked ? 'checked' : ''} ${disabled ? 'disabled' : ''} title="${isLocked ? 'Protected permission (locked)' : c.label}" onchange="ProfessionalsModule.togglePermCell('${mod.id}', '${c.key}', this.checked)" style="width:16px; height:16px; cursor:${disabled ? 'not-allowed' : 'pointer'};">`
                            : `<span style="color:#D1D5DB;">—</span>`}
                        </td>
                      `;
                    }).join("")}
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div style="padding:12px 16px; border-top:1px solid #E5E7EB; background:#FAFAFA; font-size:12px; color:#4B5563; line-height:1.5;">
          <strong>How access is applied:</strong> Final access combines Standard Role Access, Additional Authorized Access, Active Hospital/Practice Access, and Patient-Specific Consent. Patient consent is enforced separately and cannot be overridden by role checkboxes.
        </div>
      </div>
    `;
  },

  _renderActivityTab() {
    const logs = CoreIdentityEngine.getActivityHistory();
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="history"></i><span>Activity History (${logs.length})</span></div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Operator</th>
                <th>Category</th>
                <th>Target</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${logs.length === 0 ? `
                <tr><td colspan="5" style="text-align:center; padding:26px; color:#6B7280;">No activity recorded.</td></tr>
              ` : logs.map(a => `
                <tr>
                  <td style="white-space:nowrap; font-size:11.5px; color:#4B5563;">${DataStore.escapeHtml(a.timestamp)}</td>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(a.operator)}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(a.category)}</span></td>
                  <td style="font-size:12px; white-space:nowrap;">${DataStore.escapeHtml(a.target)}</td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(a.details)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewAffiliationModal(presetProfId = "") {
    const profs = CoreIdentityEngine.getProfessionals();
    const contexts = window.CoreContextEngine ? CoreContextEngine.getAvailableContexts() : [];
    App.openModal(
      "New Affiliation Request",
      `
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Professional *</label>
          <select id="affProfId" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
            ${profs.map(p => `<option value="${p.id}" ${p.id === presetProfId ? "selected" : ""}>${DataStore.escapeHtml(p.name)} (${p.id})</option>`).join("")}
          </select>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Hospital / Practice *</label>
            <select id="affCtxId" style="width:100%; height:34px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px;">
              ${contexts.map(c => `<option value="${c.id}">${DataStore.escapeHtml(c.name)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Department *</label>
            <input type="text" id="affDept" class="form-control" style="width:100%; height:34px;" value="General Medicine">
          </div>
        </div>
        <div class="form-group">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Reason</label>
          <textarea id="affReason" rows="2" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" placeholder="Reason for affiliation..."></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ProfessionalsModule.submitAffiliation()">Submit Request</button>
      `
    );
  },

  submitAffiliation() {
    const res = CoreIdentityEngine.submitAffiliationRequest({
      professionalId: document.getElementById("affProfId")?.value,
      contextId: document.getElementById("affCtxId")?.value,
      department: document.getElementById("affDept")?.value,
      reason: document.getElementById("affReason")?.value
    });
    if (!res.ok) {
      App.showToast("Request Error", res.message, "warning");
      return;
    }
    App.closeModal();
    App.showToast("Affiliation Requested", `${res.request.id} submitted to Identity Steward workflow.`, "success");
    this.detailId = "";
    this.render(document.getElementById("mainContent"), { tab: "affiliations" });
  },

  approveAffiliation(reqId) {
    const res = CoreIdentityEngine.decideAffiliationRequest(reqId, "Approved");
    if (!res.ok) {
      App.showToast("Action Blocked", res.message, "warning");
      return;
    }
    App.showToast("Affiliation Approved", `${reqId} approved and role access activated.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "affiliations" });
  },

  openRejectAffiliationModal(reqId) {
    App.openModal(
      `Reject Affiliation Request (${reqId})`,
      `
        <div class="form-group">
          <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Rejection Reason *</label>
          <textarea id="affRejectReason" rows="3" style="width:100%; border:1px solid #D1D5DB; border-radius:6px; padding:8px; font-family:inherit;" placeholder="Explain why this request is rejected..."></textarea>
        </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="ProfessionalsModule.confirmRejectAffiliation('${reqId}')">Confirm Reject</button>
      `
    );
  },

  confirmRejectAffiliation(reqId) {
    const reason = document.getElementById("affRejectReason")?.value || "";
    const res = CoreIdentityEngine.decideAffiliationRequest(reqId, "Rejected", reason);
    if (!res.ok) {
      App.showToast("Reason Required", res.message, "warning");
      return;
    }
    App.closeModal();
    App.showToast("Affiliation Rejected", `${reqId} rejected with recorded reason.`, "info");
    this.render(document.getElementById("mainContent"), { tab: "affiliations" });
  }
};

window.ProfessionalsModule = ProfessionalsModule;
