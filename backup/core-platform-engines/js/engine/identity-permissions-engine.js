/**
 * CORE-P1-004 — PROFESSIONAL IDENTITY & PERMISSIONS ENGINE
 * Priority: High | Shared platform service across Medora portals.
 *
 * Reuses the existing Identity Steward affiliation workflow structure
 * (AFF-* IDs, statuses: Pending Review / More Information Required / Approved / Rejected).
 *
 * Implements the 4-layer permission model:
 *  1. Baseline Permissions — standard role permissions
 *  2. Special Permissions — explicitly authorized additional permissions
 *  3. Context Permissions — permissions scoped to active hospital/practice
 *  4. Consent Permissions — patient-specific access check via CoreConsentEngine
 *
 * Uses lazy lookup to CoreConsentEngine & CoreContextEngine to avoid
 * circular initialization issues between CORE-2 and CORE-4.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_identity_engine_v1";

  const BASELINE_ROLE_PERMISSIONS = Object.freeze({
    "Platform Architect": ["platform:read", "consent:review", "professionals:view", "affiliations:view"],
    "Physician": ["patient:read", "patient:write", "orders:write", "labs:read", "meds:write"],
    "Registered Nurse": ["patient:read", "vitals:write", "tasks:write", "labs:collect", "meds:administer"],
    "Laboratory Technician": ["labs:read", "labs:process", "reports:draft"],
    "Identity Steward": ["professionals:view", "affiliations:review", "verification:update"]
  });

  const DEFAULT_DATA = {
    professionals: [
      {
        id: "PRO-4012",
        name: "Dr. Arjun Mehta",
        email: "a.mehta@medora.health",
        phone: "+91-98200-40120",
        role: "Physician",
        designation: "Senior Cardiologist",
        registrationNo: "MCI-88412",
        verificationStatus: "Verified",
        accessStatus: "Active",
        supportingDoc: "Medical Council Registration Certificate.pdf",
        affiliations: [
          { contextId: "CTX-HOSP-001", hospital: "Medora Hospital", department: "Cardiology", role: "Physician", status: "Active" },
          { contextId: "CTX-HOSP-002", hospital: "Medora Heart & Care Center", department: "Cardiology", role: "Physician", status: "Active" }
        ],
        specialPermissions: ["emergency:break-glass"],
        contextPermissions: {
          "CTX-HOSP-001": ["patient:read", "patient:write", "orders:write", "labs:read", "meds:write", "emergency:break-glass"],
          "CTX-HOSP-002": ["patient:read", "orders:write", "labs:read"]
        }
      },
      {
        id: "NUR-1024",
        name: "Sarah Johnson",
        email: "s.johnson@medora.health",
        phone: "+1-555-012-9844",
        role: "Registered Nurse",
        designation: "Registered Nurse (RN)",
        registrationNo: "RN-8942-NY",
        verificationStatus: "Verified",
        accessStatus: "Active",
        supportingDoc: "Nursing License Certificate.pdf",
        affiliations: [
          { contextId: "CTX-HOSP-001", hospital: "Medora Hospital", department: "General Medicine & Ward 2", role: "Registered Nurse", status: "Active" }
        ],
        specialPermissions: [],
        contextPermissions: {
          "CTX-HOSP-001": ["patient:read", "vitals:write", "tasks:write", "labs:collect", "meds:administer"]
        }
      },
      {
        id: "LAB-3081",
        name: "Daniel Brooks",
        email: "d.brooks@medora.health",
        phone: "+1-555-019-3081",
        role: "Laboratory Technician",
        designation: "Lead Laboratory Technician",
        registrationNo: "LAB-3310",
        verificationStatus: "Pending Verification",
        accessStatus: "Pending Affiliation",
        supportingDoc: "Lab Technician License.pdf",
        affiliations: [],
        specialPermissions: [],
        contextPermissions: {}
      }
    ],
    // Aligned with identity-steward/js/data.js affiliationRequests structure
    affiliationRequests: [
      {
        id: "AFF-3018",
        professionalId: "PRO-4012",
        professionalName: "Dr. Arjun Mehta",
        designation: "Senior Cardiologist",
        contextId: "CTX-HOSP-001",
        requestedFacility: "Medora Hospital",
        requestedDepartment: "Cardiology",
        affiliationType: "Primary Staff",
        requestedStartDate: "2026-12-20",
        requestReason: "New cardiology department appointment.",
        requestedBy: "HR Onboarding (Staff #305)",
        requestDate: "2026-12-15",
        priority: "High",
        status: "Pending Review",
        rejectionReason: "",
        supportingDocuments: [
          { name: "Medical Council Registration Certificate.pdf", ref: "DOC-PRO-8841" }
        ]
      },
      {
        id: "AFF-3019",
        professionalId: "LAB-3081",
        professionalName: "Daniel Brooks",
        designation: "Lead Laboratory Technician",
        contextId: "CTX-HOSP-001",
        requestedFacility: "Medora Hospital",
        requestedDepartment: "Laboratory & Pathology",
        affiliationType: "Full-Time Lab Staff",
        requestedStartDate: "2026-12-22",
        requestReason: "Laboratory shift lead onboarding.",
        requestedBy: "Laboratory Admin (Staff #142)",
        requestDate: "2026-12-14",
        priority: "Medium",
        status: "More Information Required",
        rejectionReason: "",
        supportingDocuments: [
          { name: "Lab Technician License.pdf", ref: "DOC-LAB-3310" }
        ]
      }
    ],
    activityHistory: [
      {
        id: "IDACT-101",
        timestamp: "2026-12-21 08:30",
        operator: "Identity Steward",
        category: "Registration",
        target: "LAB-3081 (Daniel Brooks)",
        details: "Independent professional account created; awaiting verification."
      },
      {
        id: "IDACT-102",
        timestamp: "2026-12-20 15:10",
        operator: "HR Onboarding",
        category: "Affiliation",
        target: "AFF-3018 (Dr. Arjun Mehta)",
        details: "Hospital affiliation request submitted to Medora Hospital (Cardiology)."
      },
      {
        id: "IDACT-103",
        timestamp: "2026-12-19 10:45",
        operator: "Platform Architect",
        category: "Permissions",
        target: "PRO-4012 (Dr. Arjun Mehta)",
        details: "Granted special permission: emergency:break-glass."
      }
    ]
  };

  // Role-specific module matrix definitions (Module | View | Create | Edit | Delete | Approve)
  // No technical codes exposed in UI. Patient consent remains enforced separately.
  const ROLE_PERMISSION_MODULES = Object.freeze({
    "Physician": [
      { id: "patients", name: "Patient Management", available: ["view", "create", "edit"], defaults: ["view", "edit"], locked: [] },
      { id: "appointments", name: "Appointments", available: ["view", "create", "edit"], defaults: ["view", "edit"], locked: [] },
      { id: "medical_records", name: "Medical Records", available: ["view", "create", "edit", "approve"], defaults: ["view", "create", "edit"], locked: ["view"] },
      { id: "prescriptions", name: "Prescriptions", available: ["view", "create", "edit", "approve"], defaults: ["view", "create", "edit", "approve"], locked: [] },
      { id: "laboratory", name: "Laboratory", available: ["view", "create", "approve"], defaults: ["view", "create"], locked: [] },
      { id: "care", name: "Care Management", available: ["view", "create", "edit"], defaults: ["view", "create", "edit"], locked: [] },
      { id: "referrals", name: "Referrals", available: ["view", "create", "edit", "approve"], defaults: ["view", "create"], locked: [] },
      { id: "reports", name: "Reports", available: ["view"], defaults: ["view"], locked: [] }
    ],
    "Registered Nurse": [
      { id: "patients", name: "Patient Management", available: ["view", "edit"], defaults: ["view"], locked: ["view"] },
      { id: "appointments", name: "Appointments", available: ["view"], defaults: ["view"], locked: [] },
      { id: "medical_records", name: "Medical Records", available: ["view", "create", "edit"], defaults: ["view", "create"], locked: [] },
      { id: "care", name: "Care Management", available: ["view", "create", "edit"], defaults: ["view", "create", "edit"], locked: [] },
      { id: "tasks", name: "Task Management", available: ["view", "create", "edit"], defaults: ["view", "edit"], locked: [] },
      { id: "laboratory", name: "Laboratory", available: ["view", "create"], defaults: ["view"], locked: [] },
      { id: "referrals", name: "Referrals", available: ["view", "create"], defaults: ["view"], locked: [] },
      { id: "settings", name: "Settings", available: ["view", "edit"], defaults: ["view"], locked: [] }
    ],
    "Laboratory Technician": [
      { id: "patients", name: "Patient Management", available: ["view"], defaults: ["view"], locked: ["view"] },
      { id: "laboratory", name: "Laboratory", available: ["view", "create", "edit", "approve"], defaults: ["view", "create", "edit"], locked: [] },
      { id: "tasks", name: "Task Management", available: ["view", "edit"], defaults: ["view", "edit"], locked: [] },
      { id: "reports", name: "Reports", available: ["view", "create"], defaults: ["view"], locked: [] },
      { id: "settings", name: "Settings", available: ["view"], defaults: ["view"], locked: [] }
    ],
    "Pharmacist": [
      { id: "patients", name: "Patient Management", available: ["view"], defaults: ["view"], locked: ["view"] },
      { id: "prescriptions", name: "Prescriptions", available: ["view", "approve"], defaults: ["view", "approve"], locked: [] },
      { id: "pharmacy", name: "Pharmacy", available: ["view", "create", "edit", "approve"], defaults: ["view", "create", "edit"], locked: [] },
      { id: "billing", name: "Billing", available: ["view", "create"], defaults: ["view"], locked: [] },
      { id: "referrals", name: "Referrals", available: ["view", "create"], defaults: ["view"], locked: [] },
      { id: "reports", name: "Reports", available: ["view"], defaults: ["view"], locked: [] }
    ],
    "Allied Health": [
      { id: "patients", name: "Patient Management", available: ["view"], defaults: ["view"], locked: [] },
      { id: "appointments", name: "Appointments", available: ["view"], defaults: ["view"], locked: [] },
      { id: "care", name: "Care Management", available: ["view", "create", "edit"], defaults: ["view", "create"], locked: [] },
      { id: "tasks", name: "Task Management", available: ["view", "edit"], defaults: ["view", "edit"], locked: [] },
      { id: "referrals", name: "Referrals", available: ["view", "create"], defaults: ["view"], locked: [] }
    ]
  });

  const IdentityEngine = {
    BASELINE_ROLE_PERMISSIONS,
    ROLE_PERMISSION_MODULES,
    _data: null,
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._data = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_DATA));
      } catch (e) {
        this._data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
      } catch (e) {}
    },

    _isOnline() {
      return !(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    _nowLabel() {
      const now = new Date();
      const p = n => String(n).padStart(2, "0");
      return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
    },

    _log(category, target, details) {
      const operator = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized Operator";
      this._data.activityHistory.unshift({
        id: "IDACT-" + (100 + this._data.activityHistory.length + 1),
        timestamp: this._nowLabel(),
        operator,
        category,
        target,
        details
      });
      this._save();
    },

    getProfessionals() {
      this.init();
      return (this._data.professionals || []).slice();
    },

    getProfessionalById(id) {
      this.init();
      return (this._data.professionals || []).find(p => p.id === id) || null;
    },

    getAffiliationRequests(applyContext = false) {
      this.init();
      const list = this._data.affiliationRequests || [];
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(list)
        : list.slice();
    },

    getActivityHistory() {
      this.init();
      return (this._data.activityHistory || []).slice();
    },

    /**
     * Check for duplicate existing Medora professional identities before registration.
     */
    findDuplicate({ email, registrationNo, nationalId }) {
      this.init();
      const normEmail = String(email || "").trim().toLowerCase();
      const normReg = String(registrationNo || "").trim().toLowerCase();
      const normNat = String(nationalId || "").trim().toLowerCase();

      return (this._data.professionals || []).find(p => {
        if (normEmail && String(p.email || "").trim().toLowerCase() === normEmail) return true;
        if (normReg && normReg !== "pending" && String(p.registrationNo || "").trim().toLowerCase() === normReg) return true;
        if (normNat && p.nationalId && String(p.nationalId).trim().toLowerCase() === normNat) return true;
        return false;
      }) || null;
    },

    /**
     * Step 1: Create independent professional identity before hospital affiliation.
     * Hospital-specific employment fields (salary, bank, contract, shift, leave)
     * remain exclusively within HR onboarding.
     */
    registerProfessional(payload) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required. Registration is disabled while offline." };
      }
      const {
        name, dob, gender, nationality,
        email, phone, address,
        nationalId,
        qualifications, institution, graduationYear,
        category, role, designation,
        council, registrationNo, licenceExpiry,
        experienceSummary,
        emergencyName, emergencyRelation, emergencyPhone,
        documents
      } = payload || {};

      if (!name || !email || !role) {
        return { ok: false, message: "Full name, email, and role are required." };
      }

      const dup = this.findDuplicate({ email, registrationNo, nationalId });
      if (dup) {
        return {
          ok: false,
          duplicate: dup,
          message: `Duplicate identity detected: matches existing Medora ID ${dup.id} (${dup.name}).`
        };
      }

      const nextNum = 4020 + this._data.professionals.length;
      const prefix = role === "Registered Nurse" ? "NUR" : (role === "Laboratory Technician" ? "LAB" : "PRO");
      const docList = Array.isArray(documents) ? documents : [];
      const newProf = {
        id: `${prefix}-${nextNum}`,
        name: name.trim(),
        dob: dob || "",
        gender: gender || "",
        nationality: nationality || "Ghanaian",
        email: email.trim(),
        phone: (phone || "").trim(),
        address: (address || "").trim(),
        nationalId: (nationalId || "").trim(),
        qualifications: (qualifications || "").trim(),
        institution: (institution || "").trim(),
        graduationYear: (graduationYear || "").trim(),
        category: category || "Clinical",
        role,
        designation: (designation || role).trim(),
        council: council || "Medical and Dental Council (Ghana)",
        registrationNo: (registrationNo || "Pending").trim(),
        licenceExpiry: licenceExpiry || "",
        experienceSummary: (experienceSummary || "").trim(),
        emergencyContact: {
          name: (emergencyName || "").trim(),
          relation: (emergencyRelation || "").trim(),
          phone: (emergencyPhone || "").trim()
        },
        verificationStatus: "Pending Verification",
        accessStatus: "Unverified — No Affiliation",
        supportingDoc: docList.length ? docList.map(d => d.fileName).join(", ") : "Pending Upload",
        documents: docList,
        affiliations: [],
        specialPermissions: [],
        contextPermissions: {}
      };
      this._data.professionals.unshift(newProf);
      this._log("Registration", `${newProf.id} (${newProf.name})`, "Independent professional identity created (HR employment details deferred to affiliation/onboarding).");

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-004 Identity",
          activityType: "Registration",
          action: "Independent Professional Registered",
          recordRef: newProf.id,
          details: `${newProf.name} (${newProf.role}) registered pending verification.`
        });
      }
      return { ok: true, professional: newProf };
    },

    /**
     * Step 2: Submit affiliation request using shared Identity Steward contract.
     */
    submitAffiliationRequest({ professionalId, contextId, department, affiliationType, reason }) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required to submit affiliation requests." };
      }
      const prof = this.getProfessionalById(professionalId);
      if (!prof) return { ok: false, message: "Professional not found." };

      const contexts = global.CoreContextEngine ? CoreContextEngine.getAvailableContexts() : [];
      const ctx = contexts.find(c => c.id === contextId) || { id: contextId, name: "Medora Hospital" };

      const req = {
        id: "AFF-" + (3020 + this._data.affiliationRequests.length),
        professionalId: prof.id,
        professionalName: prof.name,
        designation: prof.designation,
        contextId: ctx.id,
        requestedFacility: ctx.name,
        requestedDepartment: (department || "General").trim(),
        affiliationType: affiliationType || "Primary Staff",
        requestedStartDate: new Date().toISOString().slice(0, 10),
        requestReason: (reason || "Standard hospital affiliation request.").trim(),
        requestedBy: (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Platform User",
        requestDate: new Date().toISOString().slice(0, 10),
        priority: "Medium",
        status: "Pending Review",
        rejectionReason: "",
        supportingDocuments: prof.supportingDoc ? [{ name: prof.supportingDoc, ref: "DOC-" + prof.id }] : []
      };
      this._data.affiliationRequests.unshift(req);
      this._log("Affiliation", `${req.id} (${prof.name})`, `Affiliation requested for ${ctx.name} (${req.requestedDepartment}).`);
      return { ok: true, request: req };
    },

    /**
     * Step 3: Approve or reject affiliation request (rejection reason required).
     */
    decideAffiliationRequest(requestId, decision, rejectionReason = "") {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required to review affiliation requests." };
      }
      const req = (this._data.affiliationRequests || []).find(r => r.id === requestId);
      if (!req) return { ok: false, message: "Affiliation request not found." };

      if (decision === "Rejected" && !String(rejectionReason || "").trim()) {
        return { ok: false, message: "A rejection reason is required." };
      }

      req.status = decision === "Approved" ? "Approved" : "Rejected";
      req.rejectionReason = decision === "Rejected" ? rejectionReason.trim() : "";

      const prof = this.getProfessionalById(req.professionalId);
      if (prof && decision === "Approved") {
        prof.verificationStatus = "Verified";
        prof.accessStatus = "Active";
        if (!prof.affiliations.some(a => a.contextId === req.contextId && a.department === req.requestedDepartment)) {
          prof.affiliations.push({
            contextId: req.contextId,
            hospital: req.requestedFacility,
            department: req.requestedDepartment,
            role: prof.role,
            status: "Active"
          });
        }
        const baseline = BASELINE_ROLE_PERMISSIONS[prof.role] || [];
        if (!prof.contextPermissions[req.contextId]) {
          prof.contextPermissions[req.contextId] = baseline.slice();
        }
      }

      this._log(
        "Affiliation",
        `${req.id} (${req.professionalName})`,
        decision === "Approved"
          ? `Approved for ${req.requestedFacility} (${req.requestedDepartment}); role access activated.`
          : `Rejected: ${req.rejectionReason}`
      );
      return { ok: true, request: req };
    },

    /**
     * Four-layer permission evaluation.
     * Final access must satisfy identity, role, context, AND consent rules.
     */
    evaluateAccess({ professionalId, permission, contextId, patientId, consentCategory, action = "read" }) {
      this.init();
      if (!this._isOnline()) {
        return { allowed: false, layer: "Online Verification", reason: "Online verification mandatory. Access blocked while offline." };
      }
      const prof = this.getProfessionalById(professionalId);
      if (!prof) {
        return { allowed: false, layer: "Identity", reason: "Professional identity not found." };
      }
      if (prof.verificationStatus !== "Verified" || prof.accessStatus !== "Active") {
        return { allowed: false, layer: "Identity", reason: `Identity status is '${prof.verificationStatus}' / access '${prof.accessStatus}'.` };
      }

      const activeCtxId = contextId || (global.CoreContextEngine ? CoreContextEngine.getActiveContextId() : "CTX-HOSP-001");

      // Layer 1: Baseline Permissions
      const baseline = BASELINE_ROLE_PERMISSIONS[prof.role] || [];
      const hasBaseline = baseline.includes(permission);

      // Layer 2: Special Permissions
      const hasSpecial = (prof.specialPermissions || []).includes(permission);

      if (!hasBaseline && !hasSpecial) {
        return { allowed: false, layer: "Baseline / Special", reason: `Role '${prof.role}' lacks '${permission}'.` };
      }

      // Layer 3: Context Permissions
      const ctxPerms = (prof.contextPermissions && prof.contextPermissions[activeCtxId]) || [];
      if (!ctxPerms.includes(permission)) {
        return { allowed: false, layer: "Context", reason: `Permission '${permission}' is not authorized in context ${activeCtxId}.` };
      }

      // Layer 4: Consent Permissions (lazy lookup to avoid circular init)
      if (patientId && consentCategory && global.CoreConsentEngine) {
        const consentCheck = CoreConsentEngine.verifyAccess({ patientId, category: consentCategory, action });
        if (!consentCheck.allowed) {
          return { allowed: false, layer: "Consent", reason: consentCheck.reason };
        }
      }

      return { allowed: true, layer: "All 4 Layers Satisfied", reason: "Access authorized." };
    },

    getPermissionMatrix(professionalId) {
      const prof = this.getProfessionalById(professionalId);
      if (!prof) return [];
      const defs = ROLE_PERMISSION_MODULES[prof.role] || ROLE_PERMISSION_MODULES["Allied Health"];
      const saved = prof.matrixPermissions || {};
      return defs.map(mod => {
        const assigned = Array.isArray(saved[mod.id]) ? saved[mod.id] : mod.defaults;
        return {
          id: mod.id,
          name: mod.name,
          available: mod.available.slice(),
          locked: mod.locked.slice(),
          assigned: assigned.slice()
        };
      });
    },

    savePermissionMatrix(professionalId, matrixMap) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required to save permissions." };
      }
      const prof = this.getProfessionalById(professionalId);
      if (!prof) return { ok: false, message: "Professional not found." };
      const currentUser = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : null;
      if (currentUser && currentUser.id === prof.id) {
        return { ok: false, message: "You cannot modify your own permissions." };
      }
      prof.matrixPermissions = JSON.parse(JSON.stringify(matrixMap || {}));
      this._log("Permissions", `${prof.id} (${prof.name})`, "Updated role module permission matrix.");
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-004 Permissions",
          activityType: "Permissions",
          action: "Permission Matrix Updated",
          recordRef: prof.id,
          details: `Updated module permissions for ${prof.name} (${prof.role}).`
        });
      }
      return { ok: true, professional: prof };
    },

    getLayersForProfessional(professionalId, contextId) {
      const prof = this.getProfessionalById(professionalId);
      if (!prof) return null;
      const activeCtxId = contextId || (global.CoreContextEngine ? CoreContextEngine.getActiveContextId() : "CTX-HOSP-001");
      return {
        baseline: BASELINE_ROLE_PERMISSIONS[prof.role] || [],
        special: prof.specialPermissions || [],
        context: (prof.contextPermissions && prof.contextPermissions[activeCtxId]) || [],
        consentNote: "Evaluated online per patient & category via CoreConsentEngine."
      };
    }
  };

  global.CoreIdentityEngine = IdentityEngine;
})(window);
