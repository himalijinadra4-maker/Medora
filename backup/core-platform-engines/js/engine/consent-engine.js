/**
 * CORE-P1-003 — CONSENT & PRIVACY ENGINE
 * Priority: High | Shared platform service across Medora portals.
 *
 * Uses existing Medora 7 categories from Nurse Portal + 1 clearly marked
 * provisional category ("Vital Signs & Sensitive Records") to form the
 * 8-category consent matrix with separate Read and Write permissions.
 *
 * Security invariants:
 *  - Online verification is mandatory; access is denied when offline or unverifiable.
 *  - Facility retention rules NEVER automatically grant viewing access.
 *  - Emergency (break-glass) access requires justification, has policy expiry,
 *    auto-revokes when expired, and records human review status.
 *  - Immutable audit trail for every consent & access event.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_consent_engine_v1";

  /**
   * 8-Category Consent Matrix.
   * First 7 match Nurse Portal approved categories (nurse-portal/js/data.js).
   * Category 8 is configurable and clearly marked provisional.
   */
  const CONSENT_CATEGORIES = Object.freeze([
    { key: "demographics", label: "Demographics & Identity", provisional: false },
    { key: "meds", label: "Medications & Prescriptions", provisional: false },
    { key: "labs", label: "Lab Orders & Results", provisional: false },
    { key: "notes", label: "Clinical Notes", provisional: false },
    { key: "diagnoses", label: "Diagnoses", provisional: false },
    { key: "treatmentPlans", label: "Treatment Plans", provisional: false },
    { key: "billing", label: "Billing & Insurance", provisional: false },
    { key: "sensitiveVitals", label: "Vital Signs & Sensitive Records", provisional: true }
  ]);

  const EMERGENCY_POLICY_DURATION_MINUTES = 120; // 2 hours

  const DEFAULT_CONSENT_DATA = {
    patients: [
      {
        id: "PAT-1001",
        name: "Aarav Patel",
        mrn: "MRN-2026-1001",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        status: "Allowed",
        validFrom: "2026-01-10",
        validUntil: "2027-01-10",
        custodian: "Self (Patient)",
        retentionNote: "Retained 7 years per facility policy (retention does not grant view access).",
        matrix: {
          demographics: { read: "Allowed", write: "Allowed" },
          meds: { read: "Allowed", write: "Allowed" },
          labs: { read: "Allowed", write: "Allowed" },
          notes: { read: "Allowed", write: "Restricted" },
          diagnoses: { read: "Allowed", write: "Restricted" },
          treatmentPlans: { read: "Allowed", write: "Restricted" },
          billing: { read: "Restricted", write: "Restricted" },
          sensitiveVitals: { read: "Allowed", write: "Allowed" }
        }
      },
      {
        id: "PAT-1002",
        name: "Priya Nair",
        mrn: "MRN-2026-1002",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        status: "Restricted",
        validFrom: "2026-03-01",
        validUntil: "2026-12-31",
        custodian: "Self (Patient)",
        retentionNote: "Retained 7 years per facility policy (retention does not grant view access).",
        matrix: {
          demographics: { read: "Allowed", write: "Restricted" },
          meds: { read: "Allowed", write: "Restricted" },
          labs: { read: "Pending", write: "Restricted" },
          notes: { read: "Restricted", write: "Restricted" },
          diagnoses: { read: "Restricted", write: "Restricted" },
          treatmentPlans: { read: "Pending", write: "Restricted" },
          billing: { read: "Restricted", write: "Restricted" },
          sensitiveVitals: { read: "Restricted", write: "Restricted" }
        }
      },
      {
        id: "PAT-1003",
        name: "Rohan Mehta",
        mrn: "MRN-2026-1003",
        contextId: "CTX-HOSP-002",
        hospital: "Medora Heart & Care Center",
        status: "Allowed",
        validFrom: "2026-06-15",
        validUntil: "2027-06-15",
        custodian: "Legal Guardian",
        retentionNote: "Retained 10 years per cardiology center policy (retention does not grant view access).",
        matrix: {
          demographics: { read: "Allowed", write: "Restricted" },
          meds: { read: "Allowed", write: "Allowed" },
          labs: { read: "Allowed", write: "Restricted" },
          notes: { read: "Allowed", write: "Restricted" },
          diagnoses: { read: "Allowed", write: "Restricted" },
          treatmentPlans: { read: "Allowed", write: "Restricted" },
          billing: { read: "Restricted", write: "Restricted" },
          sensitiveVitals: { read: "Allowed", write: "Restricted" }
        }
      }
    ],
    accessRequests: [
      {
        id: "ARQ-501",
        patientId: "PAT-1002",
        patientName: "Priya Nair",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        requestedBy: "Dr. Arjun Mehta (PRO-4012)",
        categories: ["labs", "treatmentPlans"],
        accessType: "Read",
        duration: "7 days",
        reason: "Follow-up endocrine review and HbA1c care plan update.",
        status: "Pending",
        requestedAt: "2026-12-21T09:10:00Z",
        decidedBy: "",
        decidedAt: ""
      },
      {
        id: "ARQ-502",
        patientId: "PAT-1001",
        patientName: "Aarav Patel",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        requestedBy: "Sarah Johnson (NUR-1024)",
        categories: ["notes"],
        accessType: "Write",
        duration: "24 hours",
        reason: "Record follow-up nursing care note after BP review.",
        status: "Approved",
        requestedAt: "2026-12-20T14:20:00Z",
        decidedBy: "Consent Officer",
        decidedAt: "2026-12-20T15:00:00Z"
      }
    ],
    emergencyAccessEvents: [
      {
        id: "EMG-901",
        patientId: "PAT-1002",
        patientName: "Priya Nair",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        professional: "Dr. Arjun Mehta (PRO-4012)",
        justification: "Acute symptom escalation requiring immediate lab history review.",
        grantedAt: "2026-12-20T06:00:00Z",
        expiresAt: "2026-12-20T08:00:00Z",
        status: "Expired",
        reviewStatus: "Reviewed — Justified",
        reviewedBy: "Privacy Officer"
      }
    ],
    history: [
      {
        id: "CH-1001",
        patientId: "PAT-1001",
        patientName: "Aarav Patel",
        professional: "Ananya Deshmukh",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        action: "Consent Verified",
        permissionChanges: "Baseline 8-category consent active",
        reason: "Initial verification cycle",
        timestamp: "2026-12-21 08:30",
        reviewStatus: "Completed"
      },
      {
        id: "CH-1002",
        patientId: "PAT-1002",
        patientName: "Priya Nair",
        professional: "System Policy",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        action: "Restriction Enforced",
        permissionChanges: "Notes, Diagnoses, Billing set to Restricted",
        reason: "Patient restricted directive active",
        timestamp: "2026-12-20 12:15",
        reviewStatus: "Completed"
      }
    ]
  };

  const ConsentEngine = {
    CATEGORIES: CONSENT_CATEGORIES,
    EMERGENCY_POLICY_DURATION_MINUTES,
    _data: null,
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._data = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_CONSENT_DATA));
      } catch (e) {
        this._data = JSON.parse(JSON.stringify(DEFAULT_CONSENT_DATA));
      }
      this.revokeExpiredEmergencyAccess();
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
      } catch (e) {}
    },

    _nowLabel() {
      const now = new Date();
      const p = n => String(n).padStart(2, "0");
      return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`;
    },

    _isOnline() {
      return !(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    _appendHistory(entry) {
      this._data.history.unshift({
        id: "CH-" + (1000 + this._data.history.length + 1),
        patientId: entry.patientId || "",
        patientName: entry.patientName || "",
        professional: entry.professional || ((global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized User"),
        contextId: entry.contextId || (global.CoreContextEngine ? CoreContextEngine.getActiveContextId() : "CTX-HOSP-001"),
        hospital: entry.hospital || (global.CoreContextEngine ? CoreContextEngine.getActiveContext().name : "Medora Hospital"),
        action: entry.action,
        permissionChanges: entry.permissionChanges || "",
        reason: entry.reason || "",
        timestamp: this._nowLabel(),
        reviewStatus: entry.reviewStatus || "Logged"
      });
      this._save();
    },

    getPatients(applyContext = true) {
      this.init();
      const list = this._data.patients || [];
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(list)
        : list.slice();
    },

    getPatientById(patientId) {
      this.init();
      return (this._data.patients || []).find(p => p.id === patientId) || null;
    },

    getAccessRequests(applyContext = true) {
      this.init();
      const list = this._data.accessRequests || [];
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(list)
        : list.slice();
    },

    getEmergencyEvents(applyContext = true) {
      this.init();
      this.revokeExpiredEmergencyAccess();
      const list = this._data.emergencyAccessEvents || [];
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(list)
        : list.slice();
    },

    getHistory(applyContext = true) {
      this.init();
      const list = this._data.history || [];
      return applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(list)
        : list.slice();
    },

    /**
     * Online-only consent verification used by CORE-P1-004 four-layer checks.
     * Always denies if offline or consent cannot be verified.
     */
    verifyAccess({ patientId, category, action = "read" }) {
      this.init();
      if (!this._isOnline()) {
        return {
          allowed: false,
          reason: "Online consent verification is required. Access denied while offline."
        };
      }
      this.revokeExpiredEmergencyAccess();

      const pt = this.getPatientById(patientId);
      if (!pt) {
        return { allowed: false, reason: "Patient consent record not found. Access denied." };
      }

      // Check active emergency override
      const activeEmg = (this._data.emergencyAccessEvents || []).find(
        e => e.patientId === patientId && e.status === "Active"
      );
      if (activeEmg) {
        return { allowed: true, reason: `Temporary emergency access active (${activeEmg.id}).`, viaEmergency: true };
      }

      // Check expiry
      if (pt.validUntil && new Date(pt.validUntil) < new Date()) {
        return { allowed: false, reason: "Consent has expired. Access denied." };
      }

      const cell = pt.matrix && pt.matrix[category];
      if (!cell) {
        return { allowed: false, reason: "Consent category not configured. Access denied." };
      }

      const perm = String(action).toLowerCase() === "write" ? cell.write : cell.read;
      if (perm === "Allowed") {
        return { allowed: true, reason: "Patient consent verified (Allowed)." };
      }
      return { allowed: false, reason: `Consent status is '${perm}' for ${action.toUpperCase()} on ${category}.` };
    },

    submitAccessRequest({ patientId, categories, accessType, duration, reason }) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required. Cannot submit access requests while offline." };
      }
      const pt = this.getPatientById(patientId);
      if (!pt) return { ok: false, message: "Selected patient not found." };
      if (!categories || categories.length === 0) return { ok: false, message: "Select at least one data category." };
      if (!reason || !reason.trim()) return { ok: false, message: "Reason is required." };

      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Authorized User", id: "PLT-1001" };
      const req = {
        id: "ARQ-" + (500 + this._data.accessRequests.length + 1),
        patientId: pt.id,
        patientName: pt.name,
        contextId: pt.contextId,
        hospital: pt.hospital,
        requestedBy: `${prof.name} (${prof.id})`,
        categories: categories.slice(),
        accessType: accessType || "Read",
        duration: duration || "24 hours",
        reason: reason.trim(),
        status: "Pending",
        requestedAt: new Date().toISOString(),
        decidedBy: "",
        decidedAt: ""
      };
      this._data.accessRequests.unshift(req);
      this._appendHistory({
        patientId: pt.id,
        patientName: pt.name,
        contextId: pt.contextId,
        hospital: pt.hospital,
        action: "Access Requested",
        permissionChanges: `${req.accessType} requested for ${req.categories.join(", ")} (${req.duration})`,
        reason: req.reason,
        reviewStatus: "Pending Review"
      });
      return { ok: true, request: req };
    },

    decideAccessRequest(requestId, decision) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required to approve or reject requests." };
      }
      const req = (this._data.accessRequests || []).find(r => r.id === requestId);
      if (!req || req.status !== "Pending") {
        return { ok: false, message: "Only pending requests can be updated." };
      }
      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Privacy Reviewer" };
      req.status = decision === "Approved" ? "Approved" : "Rejected";
      req.decidedBy = prof.name;
      req.decidedAt = new Date().toISOString();

      if (req.status === "Approved") {
        const pt = this.getPatientById(req.patientId);
        if (pt && pt.matrix) {
          req.categories.forEach(cat => {
            if (!pt.matrix[cat]) return;
            if (req.accessType === "Write") pt.matrix[cat].write = "Allowed";
            else pt.matrix[cat].read = "Allowed";
          });
        }
      }

      this._appendHistory({
        patientId: req.patientId,
        patientName: req.patientName,
        contextId: req.contextId,
        hospital: req.hospital,
        action: `Request ${req.status}`,
        permissionChanges: `${req.accessType} on ${req.categories.join(", ")} → ${req.status}`,
        reason: req.reason,
        reviewStatus: "Completed"
      });
      return { ok: true, request: req };
    },

    requestEmergencyAccess({ patientId, justification }) {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification is mandatory. Emergency access cannot be recorded offline." };
      }
      const pt = this.getPatientById(patientId);
      if (!pt) return { ok: false, message: "Patient not found." };
      if (!justification || !justification.trim()) return { ok: false, message: "Justification is required." };

      const now = new Date();
      const expires = new Date(now.getTime() + EMERGENCY_POLICY_DURATION_MINUTES * 60 * 1000);
      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Authorized User", id: "PLT-1001" };
      const evt = {
        id: "EMG-" + (900 + this._data.emergencyAccessEvents.length + 1),
        patientId: pt.id,
        patientName: pt.name,
        contextId: pt.contextId,
        hospital: pt.hospital,
        professional: `${prof.name} (${prof.id})`,
        justification: justification.trim(),
        grantedAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        status: "Active",
        reviewStatus: "Pending Human Review",
        reviewedBy: ""
      };
      this._data.emergencyAccessEvents.unshift(evt);
      this._appendHistory({
        patientId: pt.id,
        patientName: pt.name,
        contextId: pt.contextId,
        hospital: pt.hospital,
        action: "Emergency Access Granted",
        permissionChanges: `Temporary override (${EMERGENCY_POLICY_DURATION_MINUTES} min)`,
        reason: evt.justification,
        reviewStatus: "Pending Human Review"
      });
      return { ok: true, event: evt };
    },

    reviewEmergencyEvent(eventId, outcome = "Reviewed — Justified") {
      if (!this._isOnline()) {
        return { ok: false, message: "Online verification required." };
      }
      const evt = (this._data.emergencyAccessEvents || []).find(e => e.id === eventId);
      if (!evt) return { ok: false, message: "Event not found." };
      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Privacy Reviewer" };
      evt.reviewStatus = outcome;
      evt.reviewedBy = prof.name;
      this._appendHistory({
        patientId: evt.patientId,
        patientName: evt.patientName,
        contextId: evt.contextId,
        hospital: evt.hospital,
        action: "Emergency Access Reviewed",
        permissionChanges: evt.id,
        reason: outcome,
        reviewStatus: outcome
      });
      return { ok: true, event: evt };
    },

    revokeExpiredEmergencyAccess() {
      if (!this._data || !Array.isArray(this._data.emergencyAccessEvents)) return 0;
      const now = Date.now();
      let changed = 0;
      this._data.emergencyAccessEvents.forEach(evt => {
        if (evt.status === "Active" && new Date(evt.expiresAt).getTime() <= now) {
          evt.status = "Expired";
          changed++;
          this._appendHistory({
            patientId: evt.patientId,
            patientName: evt.patientName,
            contextId: evt.contextId,
            hospital: evt.hospital,
            action: "Emergency Access Auto-Revoked",
            permissionChanges: `${evt.id} expired per policy`,
            reason: "Policy duration elapsed",
            reviewStatus: evt.reviewStatus
          });
        }
      });
      if (changed > 0) this._save();
      return changed;
    }
  };

  global.CoreConsentEngine = ConsentEngine;
})(window);
