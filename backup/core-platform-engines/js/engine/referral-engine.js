/**
 * CORE-P1-013 — REFERRAL FRAMEWORK
 * Priority: Medium | Dependency: CORE-8 (Task & Workflow Engine)
 *
 * Shared referral workflow across Doctor, Nurse, Allied Health, and Pharmacist portals.
 * - Supports Internal Department, Registered Facility, Independent Professional, and External/Off-Platform destinations.
 * - Respects patient choice of destination.
 * - Generates downloadable/printable referral letter (including offline/external referrals).
 * - Never auto-marks external referrals as Received.
 * - Supports emergency dual-contact tracking with failed attempt visibility.
 * - Issues Referrer Context Token & integrates with CORE-8 and CORE-6.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_referrals_v1";
  const QUEUE_KEY = "medora_core_referrals_offline_queue_v1";

  function _seedReferrals() {
    return [
      {
        id: "REF-6001",
        patientId: "PAT-1001",
        patientName: "Aarav Patel",
        referredBy: "Dr. Arjun Mehta (PRO-4012)",
        referringFacility: "Medora Hospital",
        contextId: "CTX-HOSP-001",
        destinationType: "Internal Department",
        referredTo: "Cardiology Outpatient",
        department: "Cardiology",
        priority: "Routine",
        reason: "Follow-up lipid and blood pressure management.",
        clinicalSummary: "Lipid panel reviewed (Total Cholesterol 192 mg/dL, LDL 112 mg/dL). Stable vitals.",
        instructions: "Bring recent medication list.",
        attachedDocs: ["Lipid Panel Report (DR-5001)"],
        status: "Sent",
        direction: "Outgoing",
        isExternal: false,
        emergencyContacts: [],
        referralDate: "2026-12-21",
        referrerToken: "RCTX-REF-6001-MED",
        timeline: [
          { status: "Draft", by: "Dr. Arjun Mehta", at: "2026-12-21T08:40:00Z" },
          { status: "Sent", by: "Dr. Arjun Mehta", at: "2026-12-21T08:45:00Z" }
        ]
      },
      {
        id: "REF-6002",
        patientId: "PAT-1003",
        patientName: "Rohan Mehta",
        referredBy: "Sarah Johnson, RN (NUR-1024)",
        referringFacility: "Medora Heart & Care Center",
        contextId: "CTX-HOSP-002",
        destinationType: "External / Off-Platform Facility",
        referredTo: "Regional Respiratory Institute (External)",
        department: "Pulmonology",
        priority: "Emergency",
        reason: "Urgent specialist respiratory evaluation requested by patient.",
        clinicalSummary: "SpO2 alert reviewed. Patient prefers external respiratory institute.",
        instructions: "Verify dual-contact confirmation before transfer.",
        attachedDocs: ["CBC Report (DR-5002)"],
        status: "Sent",
        direction: "Outgoing",
        isExternal: true,
        emergencyContacts: [
          { attempt: 1, channel: "Phone", contact: "Intake Desk (+233-302-555-0144)", outcome: "No Answer (Failed)", timestamp: "2026-12-21T09:05:00Z" },
          { attempt: 2, channel: "On-Call Mobile", contact: "Dr. Mensah (+233-244-555-0199)", outcome: "Connected — Confirmed", timestamp: "2026-12-21T09:09:00Z" }
        ],
        referralDate: "2026-12-21",
        referrerToken: "RCTX-REF-6002-EXT",
        timeline: [
          { status: "Draft", by: "Sarah Johnson, RN", at: "2026-12-21T09:00:00Z" },
          { status: "Sent", by: "Sarah Johnson, RN", at: "2026-12-21T09:02:00Z" }
        ]
      }
    ];
  }

  const ReferralEngine = {
    _referrals: null,
    _offlineQueue: [],
    _seenKeys: new Set(),
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._referrals = raw ? JSON.parse(raw) : _seedReferrals();
        const rawQ = localStorage.getItem(QUEUE_KEY);
        this._offlineQueue = rawQ ? JSON.parse(rawQ) : [];
        this._referrals.forEach(r => this._seenKeys.add(r.id));
      } catch (e) {
        this._referrals = _seedReferrals();
        this._offlineQueue = [];
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._referrals));
        localStorage.setItem(QUEUE_KEY, JSON.stringify(this._offlineQueue));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    getReferrals(tab = "all", applyContext = false) {
      this.init();
      let list = applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(this._referrals)
        : this._referrals.slice();

      if (tab === "incoming") list = list.filter(r => r.direction === "Incoming");
      else if (tab === "outgoing") list = list.filter(r => r.direction === "Outgoing");
      else if (tab === "pending") list = list.filter(r => ["Draft", "Pending Sync", "Sent", "Received"].includes(r.status));
      else if (tab === "completed") list = list.filter(r => r.status === "Completed");
      return list;
    },

    getById(id) {
      this.init();
      return (this._referrals || []).find(r => r.id === id) || null;
    },

    createReferral({ patientId, patientName, reason, department, clinicalSummary, priority, destinationType, referredTo, instructions }) {
      this.init();
      if (!patientId || !reason || !referredTo) {
        return { ok: false, message: "Patient, reason, and destination are required." };
      }

      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Authorized Clinician", id: "PLT-1001" };
      const ctx = global.CoreContextEngine ? CoreContextEngine.getActiveContext() : { id: "CTX-HOSP-001", name: "Medora Hospital" };
      const isExternal = String(destinationType || "").toLowerCase().includes("external");
      const id = "REF-" + (6001 + this._referrals.length);
      const offline = this._isOffline();

      const referral = {
        id,
        patientId,
        patientName: patientName || patientId,
        referredBy: `${prof.name} (${prof.id})`,
        referringFacility: ctx.name,
        contextId: ctx.id,
        destinationType: destinationType || "Internal Department",
        referredTo: referredTo.trim(),
        department: (department || "General").trim(),
        priority: priority || "Routine",
        reason: reason.trim(),
        clinicalSummary: (clinicalSummary || "").trim(),
        instructions: (instructions || "").trim(),
        attachedDocs: [],
        status: offline ? "Pending Sync" : "Sent",
        direction: "Outgoing",
        isExternal,
        emergencyContacts: [],
        referralDate: new Date().toISOString().slice(0, 10),
        referrerToken: `RCTX-${id}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
        timeline: [
          { status: offline ? "Pending Sync" : "Sent", by: prof.name, at: new Date().toISOString() }
        ]
      };

      this._referrals.unshift(referral);
      this._seenKeys.add(id);

      if (offline) {
        this._offlineQueue.push(id);
      }
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-013 Referral",
          activityType: "Referral",
          action: offline ? "Referral Queued Offline" : "Referral Submitted",
          recordRef: id,
          facility: ctx.name,
          details: `${priority} referral to ${referredTo} (${destinationType}). External auto-receive disabled.`
        });
      }

      return { ok: true, referral };
    },

    updateStatus(referralId, newStatus) {
      this.init();
      const ref = this.getById(referralId);
      if (!ref) return { ok: false, message: "Referral not found." };
      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized User";
      ref.status = newStatus;
      ref.timeline.push({ status: newStatus, by: prof, at: new Date().toISOString() });
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-013 Referral",
          activityType: "Referral",
          action: `Referral Status → ${newStatus}`,
          recordRef: ref.id,
          facility: ref.referringFacility
        });
      }
      return { ok: true, referral: ref };
    },

    addEmergencyContactAttempt(referralId, { channel, contact, outcome }) {
      const ref = this.getById(referralId);
      if (!ref) return { ok: false, message: "Referral not found." };
      const entry = {
        attempt: (ref.emergencyContacts || []).length + 1,
        channel: channel || "Phone",
        contact: contact || "Emergency Desk",
        outcome: outcome || "No Answer (Failed)",
        timestamp: new Date().toISOString()
      };
      ref.emergencyContacts.push(entry);
      this._save();
      return { ok: true, entry };
    },

    syncOfflineQueue() {
      if (this._isOffline() || !this._offlineQueue.length) return 0;
      let count = 0;
      const pending = this._offlineQueue.slice();
      this._offlineQueue = [];
      for (const id of pending) {
        const ref = this.getById(id);
        if (ref && ref.status === "Pending Sync") {
          ref.status = "Sent"; // Never auto-mark external referrals as Received
          ref.timeline.push({ status: "Sent (Synced)", by: "Sync Engine", at: new Date().toISOString() });
          count++;
        }
      }
      this._save();
      return count;
    },

    /**
     * Generates a printable / Save-as-PDF Referral Letter (works offline too).
     */
    printReferralLetter(referralId) {
      const r = this.getById(referralId);
      if (!r) return false;
      const html = `
        <!DOCTYPE html>
        <html><head><title>Referral Letter — ${r.id}</title>
        <style>
          body { font-family: Inter, Arial, sans-serif; color: #111827; padding: 32px; max-width: 780px; margin: 0 auto; }
          .head { display:flex; justify-content:space-between; border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:20px; }
          h1 { margin:0; font-size:20px; } h2 { font-size:14px; margin:16px 0 6px; border-bottom:1px solid #E5E7EB; padding-bottom:4px; }
          .grid { display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; font-size:13px; }
          .badge { display:inline-block; padding:3px 8px; border-radius:4px; background:${r.priority === 'Emergency' ? '#FEE2E2' : '#F3F4F6'}; color:${r.priority === 'Emergency' ? '#991B1B' : '#111827'}; font-weight:700; font-size:12px; }
          p { font-size:13px; line-height:1.5; margin:4px 0; }
        </style></head><body>
          <div class="head">
            <div><h1>MEDORA — ${r.referringFacility}</h1><p>Clinical Referral Letter</p></div>
            <div style="text-align:right;"><strong>${r.id}</strong><br>${r.referralDate}<br><span class="badge">${r.priority}</span></div>
          </div>
          <h2>Patient Information</h2>
          <div class="grid"><div><strong>Name:</strong> ${r.patientName}</div><div><strong>Patient ID:</strong> ${r.patientId}</div></div>
          <h2>Referring &amp; Destination Details</h2>
          <div class="grid">
            <div><strong>Referred By:</strong> ${r.referredBy}</div>
            <div><strong>Facility:</strong> ${r.referringFacility}</div>
            <div><strong>Destination Type:</strong> ${r.destinationType}</div>
            <div><strong>Referred To:</strong> ${r.referredTo} (${r.department})</div>
          </div>
          <h2>Reason for Referral</h2><p>${r.reason}</p>
          <h2>Clinical Summary</h2><p>${r.clinicalSummary || "—"}</p>
          <h2>Additional Instructions</h2><p>${r.instructions || "—"}</p>
          <p style="margin-top:28px; font-size:11px; color:#6B7280;">Referrer Context Token: ${r.referrerToken} &middot; Print or save this page as PDF.</p>
        </body></html>
      `;
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(html);
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 250);
      }
      return true;
    }
  };

  global.CoreReferralEngine = ReferralEngine;
})(window);
