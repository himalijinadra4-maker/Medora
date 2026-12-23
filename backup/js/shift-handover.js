/**
 * SHIFT-HANDOVER.JS — Connected Ward Shift Handover Workflow (Medora Nurse Portal)
 * Statuses: Draft | Awaiting Nurse Assignment | Awaiting Acceptance |
 *           Clarification Required | Awaiting Charge Nurse Review | Completed
 * 3 Internal Tabs: Outgoing Handover | Incoming Handover | Handover History
 */

const ShiftHandoverModule = {
  STORAGE_KEY: "medora_nurse_shift_handover_v1",

  STATUSES: [
    "Draft",
    "Awaiting Nurse Assignment",
    "Awaiting Acceptance",
    "Clarification Required",
    "Awaiting Charge Nurse Review",
    "Completed"
  ],

  SHIFTS: [
    "Day Shift (07:00 – 15:30)",
    "Evening Shift (15:00 – 23:30)",
    "Night Shift (23:00 – 07:30)"
  ],

  // Prototype HR & Payroll Duty Roster Staff & Schedule (Demo Mode — Not Live Cross-Portal API)
  PROTOTYPE_STAFF: [
    { id: "NUR-1024", name: "Sarah Johnson, RN", role: "Nurse", title: "Registered Nurse (RN)", department: "General Medicine & Ward 2", eligibleWards: ["General Medicine & Ward 2", "Ward 2 (Male)", "Cardiology", "Orthopedics", "ICU", "Post-Op Ward"] },
    { id: "NUR-1042", name: "Pooja Verma, RN", role: "Nurse", title: "Staff Bedside Nurse (RN)", department: "General Medicine & Ward 2", eligibleWards: ["General Medicine & Ward 2", "Ward 2 (Male)", "Post-Op Ward", "Orthopedics"] },
    { id: "NUR-1031", name: "Deepa Nair, RN", role: "Nurse", title: "Acute Assessment RN", department: "General Medicine & Ward 2", eligibleWards: ["General Medicine & Ward 2", "Ward 2 (Male)", "Cardiology"] },
    { id: "NUR-1058", name: "Kavita Sen, RN", role: "Nurse", title: "Post-Op & Cardiology RN", department: "Post-Op Ward", eligibleWards: ["Post-Op Ward", "Cardiology", "Orthopedics"] },
    { id: "NUR-1088", name: "Preeti Desai, RN", role: "Charge Nurse", title: "Evening Charge Nurse", department: "All Wards (Supervisory)", eligibleWards: ["General Medicine & Ward 2", "Ward 2 (Male)", "Cardiology", "Orthopedics", "ICU", "Post-Op Ward"] },
    { id: "NUR-1095", name: "David Miller, RN", role: "Charge Nurse", title: "Night Charge Nurse & ICU Lead", department: "ICU & Telemetry", eligibleWards: ["ICU", "General Medicine & Ward 2", "Cardiology"] }
  ],

  // Prototype HR Duty Roster Slots keyed by Ward + Upcoming Shift
  // Note: Night Shift / ICU Evening deliberately leave upcoming nurse unassigned by default so escalation -> Charge Nurse assignment is immediately testable
  PROTOTYPE_ROSTER_SLOTS: [
    { hospital: "City General Hospital", ward: "General Medicine & Ward 2", shift: "Evening Shift (15:00 – 23:30)", assignedNurseIds: ["NUR-1042", "NUR-1031"], chargeNurseId: "NUR-1088" },
    { hospital: "City General Hospital", ward: "General Medicine & Ward 2", shift: "Night Shift (23:00 – 07:30)", assignedNurseIds: [], chargeNurseId: "NUR-1095" },
    { hospital: "City General Hospital", ward: "General Medicine & Ward 2", shift: "Day Shift (07:00 – 15:30)", assignedNurseIds: ["NUR-1024"], chargeNurseId: "NUR-1088" },
    { hospital: "City General Hospital", ward: "Cardiology", shift: "Evening Shift (15:00 – 23:30)", assignedNurseIds: ["NUR-1058", "NUR-1031"], chargeNurseId: "NUR-1088" },
    { hospital: "City General Hospital", ward: "Cardiology", shift: "Night Shift (23:00 – 07:30)", assignedNurseIds: [], chargeNurseId: "NUR-1095" },
    { hospital: "City General Hospital", ward: "Orthopedics", shift: "Evening Shift (15:00 – 23:30)", assignedNurseIds: ["NUR-1042", "NUR-1058"], chargeNurseId: "NUR-1088" },
    { hospital: "City General Hospital", ward: "ICU", shift: "Evening Shift (15:00 – 23:30)", assignedNurseIds: [], chargeNurseId: "NUR-1088" },
    { hospital: "City General Hospital", ward: "Post-Op Ward", shift: "Evening Shift (15:00 – 23:30)", assignedNurseIds: ["NUR-1058", "NUR-1042"], chargeNurseId: "NUR-1088" }
  ],

  _currentTab: "outgoing",
  _selectedOutgoingWard: "",
  _selectedOutgoingShift: "",
  _activeDraftId: null,
  _expandedPatientId: null,
  _activeReviewId: null,
  _activeHistoryDetailId: null,
  _historyFilterStatus: "All",

  _esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  _nowStamp() {
    const d = new Date();
    return `${d.toISOString().split("T")[0]} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  },

  getNextShift(currentShift) {
    if (!currentShift) return this.SHIFTS[1];
    if (currentShift.includes("Day") || currentShift.includes("Morning")) return this.SHIFTS[1];
    if (currentShift.includes("Evening")) return this.SHIFTS[2];
    return this.SHIFTS[0];
  },

  _defaultState() {
    return {
      activeNurseId: "NUR-1024",
      requireChargeNurseReview: true,
      handovers: [
        {
          id: "HO-4001",
          hospital: "City General Hospital",
          ward: "General Medicine & Ward 2",
          fromShift: "Day Shift (07:00 – 15:30)",
          toShift: "Evening Shift (15:00 – 23:30)",
          outgoingNurseId: "NUR-1024",
          outgoingNurseName: "Sarah Johnson, RN",
          incomingNurseId: "NUR-1042",
          incomingNurseName: "Pooja Verma, RN",
          chargeNurseId: "NUR-1088",
          chargeNurseName: "Preeti Desai, RN",
          assignedByChargeNurse: false,
          escalatedAt: "",
          patientIds: ["PT-1001", "PT-1003"],
          patientReceivers: { "PT-1001": "NUR-1042", "PT-1003": "NUR-1042" },
          patientNotes: {
            "PT-1001": "BP spiked to 168/102 prior to morning Amlodipine; recheck BP at 16:00 and monitor headache.",
            "PT-1003": "SpO2 stable at 95% post-nebulization; evening Azithromycin due at 18:00."
          },
          generalNotes: "All controlled drugs reconciled. Telemetry leads verified on Ward 2.",
          status: "Completed",
          createdAt: "2026-12-03 15:10",
          submittedAt: "2026-12-03 15:15",
          acknowledgedAt: "2026-12-03 15:20",
          acknowledgement: {
            receivingNurseId: "NUR-1042",
            receivingNurseName: "Pooja Verma, RN",
            acknowledgedAt: "2026-12-03 15:20",
            reviewedPatientIds: ["PT-1001", "PT-1003"],
            criticalInfoAcknowledged: true,
            pendingTaskAwareness: true
          },
          chargeNurseReview: {
            required: true,
            reviewedById: "NUR-1088",
            reviewedByName: "Preeti Desai, RN",
            reviewedAt: "2026-12-03 15:24",
            decision: "Approved",
            note: "Approved per Ward 2 supervisory policy."
          },
          completedAt: "2026-12-03 15:24",
          discussion: [],
          snapshot: null,
          auditLog: [
            { at: "2026-12-03 15:15", actor: "Sarah Johnson, RN", action: "Submitted Handover", detail: "Submitted 2 patients to Pooja Verma, RN (Status: Awaiting Acceptance)" },
            { at: "2026-12-03 15:20", actor: "Pooja Verma, RN", action: "Accepted & Acknowledged", detail: "Explicitly acknowledged critical alerts & pending tasks (Status: Awaiting Charge Nurse Review)" },
            { at: "2026-12-03 15:24", actor: "Preeti Desai, RN", action: "Charge Nurse Approved", detail: "Handover Completed; patient & pending task responsibility transferred." }
          ]
        }
      ]
    };
  },

  getState() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.handovers)) {
          return parsed;
        }
      }
    } catch (e) {}
    const init = this._defaultState();
    this.saveState(init);
    return init;
  },

  saveState(state) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    return state;
  },

  getActiveNurse() {
    const st = this.getState();
    return this.PROTOTYPE_STAFF.find(s => s.id === st.activeNurseId) || this.PROTOTYPE_STAFF[0];
  },

  setActiveNurseId(nurseId) {
    const st = this.getState();
    if (this.PROTOTYPE_STAFF.some(s => s.id === nurseId)) {
      st.activeNurseId = nurseId;
      this.saveState(st);
    }
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    this.refreshUI();
  },

  setChargePolicy(required) {
    const st = this.getState();
    st.requireChargeNurseReview = Boolean(required);
    this.saveState(st);
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    this.refreshUI();
  },

  getStaffById(id) {
    return this.PROTOTYPE_STAFF.find(s => s.id === id) || null;
  },

  // -------------------------------------------------------------------------
  // SECTION 2 & 12: HR DUTY ROSTER AVAILABILITY CHECK
  // -------------------------------------------------------------------------
  checkIncomingAvailability(hospital, ward, fromShift) {
    const nextShift = this.getNextShift(fromShift);
    const activeHosp = hospital || (window.DataStore ? DataStore.getActiveHospital() : "City General Hospital");
    const slot = this.PROTOTYPE_ROSTER_SLOTS.find(s =>
      s.hospital === activeHosp &&
      (s.ward === ward || ward.includes(s.ward) || s.ward.includes(ward)) &&
      s.shift === nextShift
    ) || this.PROTOTYPE_ROSTER_SLOTS.find(s =>
      (s.ward === ward || ward.includes(s.ward)) && s.shift === nextShift
    );

    const eligibleAssigned = slot
      ? slot.assignedNurseIds.map(id => this.getStaffById(id)).filter(Boolean)
      : [];

    const chargeNurse = slot ? this.getStaffById(slot.chargeNurseId) : this.PROTOTYPE_STAFF.find(s => s.role === "Charge Nurse");

    // Pool of eligible nurses for Charge Nurse assignment (excluding outgoing nurse)
    const activeNurse = this.getActiveNurse();
    const chargeAssignablePool = this.PROTOTYPE_STAFF.filter(s =>
      s.id !== activeNurse.id &&
      s.role === "Nurse" &&
      (s.eligibleWards.some(w => w === ward || ward.includes(w) || w.includes(ward)))
    );

    return {
      nextShift,
      hasIncomingAssigned: eligibleAssigned.length > 0,
      eligibleAssigned,
      chargeNurse: chargeNurse || this.PROTOTYPE_STAFF.find(s => s.role === "Charge Nurse"),
      chargeAssignablePool
    };
  },

  // -------------------------------------------------------------------------
  // SECTION 3 & 4: AUTO-RETRIEVE ASSIGNED PATIENTS & CLINICAL CONTEXT
  // -------------------------------------------------------------------------
  getAssignedPatientsForNurse(nurseId, wardFilter = "") {
    if (!window.DataStore) return [];
    const data = DataStore.get();
    const activeHosp = DataStore.getActiveHospital();
    const allPatients = (data.patients || []).filter(p => p.hospital === activeHosp);

    // Maintain responsible nurse field cleanly (default initial patients belong to NUR-1024 Sarah Johnson)
    const assigned = allPatients.filter(p => {
      const ownerId = p.assignedNurseId || "NUR-1024";
      return ownerId === nurseId;
    });

    if (!wardFilter || wardFilter === "General Medicine & Ward 2") {
      return assigned;
    }
    const matched = assigned.filter(p =>
      (p.department && p.department.toLowerCase().includes(wardFilter.toLowerCase())) ||
      (p.ward && p.ward.toLowerCase().includes(wardFilter.toLowerCase()))
    );
    return matched.length > 0 ? matched : assigned;
  },

  buildPatientHandoverSnapshot(patientId) {
    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return null;

    const tasks = (data.tasks || []).filter(t => t.patientId === patientId && t.status !== "Completed");
    const alerts = (data.criticalAlerts || []).filter(a => a.patientId === patientId && !a.acknowledged);
    const meds = (data.medications || []).filter(m => m.patientId === patientId);
    const pendingMeds = meds.filter(m => m.status !== "Given");
    const orders = (data.doctorOrders || []).filter(o => o.patientId === patientId);
    const legacyLabs = (data.labOrders || []).filter(l => l.patientId === patientId && l.resultStatus !== "Results Available");
    const sharedLabs = (window.SharedLabFlow ? SharedLabFlow.getOrders() : []).filter(
      l => (l.patientId === patientId || l.patientName === p.name) && l.orderStatus !== "Published"
    );
    const carePlans = (data.carePlans || []).filter(cp => cp.patientId === patientId);

    // Consent check (Section 4: Preserve patient consent and authorized clinical access restrictions)
    const consentRestricted = Boolean(p.consentRestricted);

    return {
      patientId: p.id,
      name: p.name,
      mrn: `MRN-${p.id}`,
      age: p.age,
      gender: p.gender,
      ward: p.ward,
      room: p.room,
      clinicalStatus: p.status,
      primaryDiagnosis: consentRestricted ? "Restricted — Consent Protected Summary" : p.primaryDiagnosis,
      medicalHistory: consentRestricted ? "Hidden by Patient Consent Directive (Authorized access required)." : p.medicalHistory,
      consentRestricted,
      lastVitals: p.lastVitals || null,
      criticalAlerts: alerts.map(a => ({ id: a.id, title: a.title, severity: a.severity, time: a.time, detail: a.detail })),
      currentMedications: p.currentMedications || [],
      pendingMedications: pendingMeds.map(m => ({ id: m.id, medication: m.medication, dose: m.dose, scheduledTime: m.scheduledTime, status: m.status })),
      doctorOrders: orders.map(o => ({ id: o.id, category: o.category, orderDetail: o.orderDetail || o.title, status: o.executionStatus || o.status })),
      pendingLabs: [
        ...sharedLabs.map(l => ({ id: l.id, test: l.testName, status: `${l.orderStatus} (${l.sampleStatus})` })),
        ...legacyLabs.map(l => ({ id: l.id, test: l.investigation, status: l.sampleStatus || l.resultStatus }))
      ],
      carePlans: carePlans.map(cp => ({ id: cp.id, title: cp.title || cp.programName, status: cp.status, goal: consentRestricted ? "Restricted by Consent Directive" : (cp.goal || cp.clinicalGoal || "") })),
      pendingTasks: tasks.map(t => ({ id: t.id, title: t.title, priority: t.priority, due: t.dueTime, status: t.status })),
      allergies: p.allergies || [],
      specialPrecautions: [
        p.allergies && p.allergies.length && p.allergies[0] !== "None Known" ? `Allergies: ${p.allergies.join(", ")}` : null,
        p.vitalsPending ? "Vitals monitoring due" : null,
        p.isEmergency ? "High-acuity emergency watch" : null
      ].filter(Boolean)
    };
  },

  // -------------------------------------------------------------------------
  // WORKFLOW STATE TRANSITIONS (SECTIONS 2, 5, 6, 7, 8, 9)
  // -------------------------------------------------------------------------
  _getOrInitWorkingDraft() {
    const st = this.getState();
    const nurse = this.getActiveNurse();
    const prof = (window.DataStore && DataStore.get().nurseProfile) || {};
    const ward = this._selectedOutgoingWard || prof.department || "General Medicine & Ward 2";
    const fromShift = this._selectedOutgoingShift || prof.currentShift || this.SHIFTS[0];
    const hospital = window.DataStore ? DataStore.getActiveHospital() : "City General Hospital";

    let draft = this._activeDraftId
      ? st.handovers.find(h => h.id === this._activeDraftId)
      : st.handovers.find(h =>
          h.outgoingNurseId === nurse.id &&
          ["Draft", "Awaiting Nurse Assignment", "Clarification Required"].includes(h.status)
        );

    if (!draft) {
      const avail = this.checkIncomingAvailability(hospital, ward, fromShift);
      const assignedPatients = this.getAssignedPatientsForNurse(nurse.id, ward);
      const defaultIncoming = avail.eligibleAssigned[0] || null;
      const pReceivers = {};
      assignedPatients.forEach(pt => {
        if (defaultIncoming) pReceivers[pt.id] = defaultIncoming.id;
      });

      draft = {
        id: `HO-${4001 + st.handovers.length}`,
        hospital,
        ward,
        fromShift,
        toShift: avail.nextShift,
        outgoingNurseId: nurse.id,
        outgoingNurseName: nurse.name,
        incomingNurseId: defaultIncoming ? defaultIncoming.id : "",
        incomingNurseName: defaultIncoming ? defaultIncoming.name : "",
        chargeNurseId: avail.chargeNurse ? avail.chargeNurse.id : "NUR-1088",
        chargeNurseName: avail.chargeNurse ? avail.chargeNurse.name : "Preeti Desai, RN",
        assignedByChargeNurse: false,
        escalatedAt: "",
        patientIds: assignedPatients.map(p => p.id),
        patientReceivers: pReceivers,
        patientNotes: {},
        generalNotes: "",
        status: "Draft",
        createdAt: this._nowStamp(),
        submittedAt: "",
        acknowledgedAt: "",
        acknowledgement: null,
        chargeNurseReview: { required: st.requireChargeNurseReview, reviewedById: "", reviewedByName: "", reviewedAt: "", decision: "", note: "" },
        completedAt: "",
        discussion: [],
        snapshot: null,
        auditLog: [
          { at: this._nowStamp(), actor: nurse.name, action: "Draft Created", detail: `Started shift handover for ${ward} (${fromShift} -> ${avail.nextShift})` }
        ]
      };
      st.handovers.unshift(draft);
      this._activeDraftId = draft.id;
      this.saveState(st);
    }

    return draft;
  },

  updateDraftContext(ward, fromShift) {
    const st = this.getState();
    const draft = this._getOrInitWorkingDraft();
    const h = st.handovers.find(x => x.id === draft.id);
    if (!h || !["Draft", "Awaiting Nurse Assignment"].includes(h.status)) return;

    h.ward = ward;
    h.fromShift = fromShift;
    const avail = this.checkIncomingAvailability(h.hospital, ward, fromShift);
    h.toShift = avail.nextShift;
    h.chargeNurseId = avail.chargeNurse ? avail.chargeNurse.id : "NUR-1088";
    h.chargeNurseName = avail.chargeNurse ? avail.chargeNurse.name : "Preeti Desai, RN";

    if (avail.hasIncomingAssigned) {
      const stillValid = avail.eligibleAssigned.some(n => n.id === h.incomingNurseId);
      if (!stillValid) {
        h.incomingNurseId = avail.eligibleAssigned[0].id;
        h.incomingNurseName = avail.eligibleAssigned[0].name;
      }
      h.status = "Draft";
      h.assignedByChargeNurse = false;
    } else {
      h.incomingNurseId = "";
      h.incomingNurseName = "";
      h.assignedByChargeNurse = false;
      if (h.status === "Awaiting Nurse Assignment") h.status = "Draft";
    }

    const assigned = this.getAssignedPatientsForNurse(h.outgoingNurseId, ward);
    h.patientIds = assigned.map(p => p.id);
    h.patientReceivers = {};
    if (h.incomingNurseId) {
      h.patientIds.forEach(pid => { h.patientReceivers[pid] = h.incomingNurseId; });
    }

    this.saveState(st);
    this.refreshUI();
  },

  selectIncomingNurse(handoverId, nurseId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const avail = this.checkIncomingAvailability(h.hospital, h.ward, h.fromShift);
    const active = this.getActiveNurse();
    const isAuthorized = avail.eligibleAssigned.some(n => n.id === nurseId) ||
      (active.role === "Charge Nurse" && avail.chargeAssignablePool.some(n => n.id === nurseId));

    if (!isAuthorized) {
      return { ok: false, error: "Selected nurse is not eligible or scheduled in the duty roster." };
    }
    const target = this.getStaffById(nurseId);
    h.incomingNurseId = target.id;
    h.incomingNurseName = target.name;
    (h.patientIds || []).forEach(pid => {
      if (!h.patientReceivers[pid]) h.patientReceivers[pid] = target.id;
    });
    this.saveState(st);
    this.refreshUI();
    return { ok: true, handover: h };
  },

  escalateToChargeNurse(handoverId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const nurse = this.getActiveNurse();
    const ts = this._nowStamp();

    h.status = "Awaiting Nurse Assignment";
    h.escalatedAt = ts;
    h.auditLog.push({
      at: ts,
      actor: nurse.name,
      action: "Escalated to Charge Nurse",
      detail: `No incoming nurse assigned in HR Duty Roster for ${h.ward} (${h.toShift}). Notified Charge Nurse ${h.chargeNurseName}.`
    });
    this._pushPortalNotification(
      `Charge Nurse Assignment Required — ${h.ward}`,
      `${nurse.name} escalated handover ${h.id}: no incoming nurse scheduled for ${h.toShift}.`,
      "Escalation"
    );
    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Escalated to Charge Nurse", `Notified ${h.chargeNurseName} to assign an eligible incoming nurse.`, "info");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  chargeAssignIncomingNurse(handoverId, assignedNurseId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };

    const actor = this.getActiveNurse();
    if (actor.role !== "Charge Nurse") {
      return { ok: false, error: "Only an authorized Charge Nurse can assign an incoming nurse after escalation." };
    }

    const avail = this.checkIncomingAvailability(h.hospital, h.ward, h.fromShift);
    const eligible = avail.chargeAssignablePool.find(n => n.id === assignedNurseId) ||
      avail.eligibleAssigned.find(n => n.id === assignedNurseId);
    if (!eligible) {
      return { ok: false, error: "Nurse is not eligible for this ward shift." };
    }

    const ts = this._nowStamp();
    h.incomingNurseId = eligible.id;
    h.incomingNurseName = eligible.name;
    h.assignedByChargeNurse = true;
    h.status = "Draft";
    (h.patientIds || []).forEach(pid => { h.patientReceivers[pid] = eligible.id; });
    h.auditLog.push({
      at: ts,
      actor: actor.name,
      action: "Charge Nurse Assigned Receiving Nurse",
      detail: `Assigned ${eligible.name} to receive ${h.ward} (${h.toShift}). Status returned to Draft for outgoing submission.`
    });
    this._pushPortalNotification(
      `Shift Coverage Assigned — ${h.id}`,
      `Charge Nurse ${actor.name} assigned ${eligible.name} as incoming nurse for ${h.ward}.`,
      "Shift Handover"
    );
    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Receiving Nurse Assigned", `${eligible.name} assigned. Handover ready for Outgoing Nurse.`, "success");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  togglePatientSelection(handoverId, patientId, checked) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return;
    if (!Array.isArray(h.patientIds)) h.patientIds = [];
    if (checked && !h.patientIds.includes(patientId)) {
      h.patientIds.push(patientId);
      if (h.incomingNurseId) h.patientReceivers[patientId] = h.incomingNurseId;
    } else if (!checked) {
      h.patientIds = h.patientIds.filter(id => id !== patientId);
    }
    this.saveState(st);
    this.refreshUI();
  },

  bulkSelectPatients(handoverId, selectAll) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return;
    if (selectAll) {
      const assigned = this.getAssignedPatientsForNurse(h.outgoingNurseId, h.ward);
      h.patientIds = assigned.map(p => p.id);
      h.patientIds.forEach(pid => {
        if (!h.patientReceivers[pid] && h.incomingNurseId) {
          h.patientReceivers[pid] = h.incomingNurseId;
        }
      });
    } else {
      h.patientIds = [];
    }
    this.saveState(st);
    this.refreshUI();
  },

  setPatientReceiver(handoverId, patientId, receiverNurseId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const avail = this.checkIncomingAvailability(h.hospital, h.ward, h.fromShift);
    const valid = avail.eligibleAssigned.some(n => n.id === receiverNurseId) ||
      (h.assignedByChargeNurse && h.incomingNurseId === receiverNurseId);
    if (!valid) return { ok: false, error: "Selected nurse is not eligible on duty roster." };
    h.patientReceivers[patientId] = receiverNurseId;
    this.saveState(st);
    return { ok: true };
  },

  updatePatientNote(handoverId, patientId, noteText) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return;
    h.patientNotes[patientId] = noteText;
    this.saveState(st);
  },

  updateGeneralNotes(handoverId, noteText) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return;
    h.generalNotes = noteText;
    this.saveState(st);
  },

  saveDraft(handoverId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const nurse = this.getActiveNurse();
    h.status = h.status === "Awaiting Nurse Assignment" ? "Awaiting Nurse Assignment" : "Draft";
    h.auditLog.push({
      at: this._nowStamp(),
      actor: nurse.name,
      action: "Saved Draft",
      detail: `Saved draft with ${(h.patientIds || []).length} selected patient(s).`
    });
    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Draft Saved", `Shift handover ${h.id} saved as Draft.`, "info");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  submitHandover(handoverId) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };

    const actor = this.getActiveNurse();
    if (actor.id !== h.outgoingNurseId) {
      return { ok: false, error: "Only the Outgoing Nurse can submit this handover." };
    }
    if (!h.incomingNurseId) {
      return { ok: false, error: "Cannot submit without an eligible assigned Incoming Nurse. Escalate to Charge Nurse first." };
    }
    if (!h.patientIds || h.patientIds.length === 0) {
      return { ok: false, error: "Select at least one assigned patient before submitting handover." };
    }

    const ts = this._nowStamp();
    // Preserve full immutable submitted handover snapshot (Section 5)
    h.snapshot = {
      capturedAt: ts,
      outgoingNurse: h.outgoingNurseName,
      incomingNurse: h.incomingNurseName,
      ward: h.ward,
      fromShift: h.fromShift,
      toShift: h.toShift,
      generalNotes: h.generalNotes,
      patients: h.patientIds.map(pid => {
        const ctx = this.buildPatientHandoverSnapshot(pid);
        if (ctx) {
          ctx.handoverNote = h.patientNotes[pid] || "";
          const rxId = h.patientReceivers[pid] || h.incomingNurseId;
          const rx = this.getStaffById(rxId);
          ctx.receivingNurseId = rxId;
          ctx.receivingNurseName = rx ? rx.name : h.incomingNurseName;
        }
        return ctx;
      }).filter(Boolean)
    };

    const isResubmit = h.status === "Clarification Required";
    h.submittedAt = h.submittedAt || ts;
    h.status = "Awaiting Acceptance";
    h.auditLog.push({
      at: ts,
      actor: actor.name,
      action: isResubmit ? "Updated & Resubmitted Handover" : "Submitted Handover",
      detail: `${h.patientIds.length} patient(s) submitted to ${h.incomingNurseName}. Status: Awaiting Acceptance. Patient responsibility stays with ${actor.name} until Completed.`
    });

    this._pushPortalNotification(
      `Incoming Shift Handover Ready — ${h.ward}`,
      `${actor.name} submitted handover ${h.id} (${h.patientIds.length} patients) for your review.`,
      "Shift Handover"
    );

    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Handover Submitted", `${h.id} is now Awaiting Acceptance by ${h.incomingNurseName}.`, "success");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  requestClarification(handoverId, messageText) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const actor = this.getActiveNurse();
    const msg = String(messageText || "").trim();
    if (!msg) return { ok: false, error: "Enter clarification question or instruction before sending." };

    const ts = this._nowStamp();
    h.discussion = h.discussion || [];
    h.discussion.push({
      at: ts,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      type: "Clarification Requested",
      message: msg
    });
    h.status = "Clarification Required";
    h.auditLog.push({
      at: ts,
      actor: actor.name,
      action: "Requested Clarification",
      detail: msg
    });

    this._pushPortalNotification(
      `Handover Clarification Requested — ${h.id}`,
      `${actor.name} requested clarification on ${h.ward} handover: "${msg}"`,
      "Shift Handover"
    );

    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Clarification Requested", `Returned ${h.id} to ${h.outgoingNurseName}.`, "info");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  outgoingRespondClarification(handoverId, replyText) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const actor = this.getActiveNurse();
    const msg = String(replyText || "").trim();
    if (!msg) return { ok: false, error: "Enter a clarification response." };

    const ts = this._nowStamp();
    h.discussion = h.discussion || [];
    h.discussion.push({
      at: ts,
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      type: "Outgoing Response",
      message: msg
    });
    // Refresh snapshot notes so incoming sees updated notes, while preserving discussion & history
    if (h.snapshot && Array.isArray(h.snapshot.patients)) {
      h.snapshot.patients.forEach(sp => {
        sp.handoverNote = h.patientNotes[sp.patientId] || sp.handoverNote || "";
      });
      h.snapshot.generalNotes = h.generalNotes;
    }
    h.status = "Awaiting Acceptance";
    h.auditLog.push({
      at: ts,
      actor: actor.name,
      action: "Clarification Answered & Returned",
      detail: `${msg} (Returned to ${h.incomingNurseName} for review)`
    });

    this._pushPortalNotification(
      `Clarification Answered — ${h.id}`,
      `${actor.name} updated handover notes and responded: "${msg}"`,
      "Shift Handover"
    );

    this.saveState(st);
    if (window.App && App.showToast) {
      App.showToast("Returned to Incoming Nurse", `${h.id} updated and returned for acceptance.`, "success");
    }
    this.refreshUI();
    return { ok: true, handover: h };
  },

  acceptHandoverWithAck(handoverId, { reviewedConfirmed, criticalAcknowledged, tasksAcknowledged } = {}) {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const actor = this.getActiveNurse();

    if (h.status === "Completed" || h.status === "Awaiting Charge Nurse Review") {
      return { ok: false, error: `Handover is already in '${h.status}' status. Duplicate acceptance blocked.` };
    }
    if (h.status !== "Awaiting Acceptance" && h.status !== "Submitted / Pending Acceptance") {
      return { ok: false, error: "Handover is not awaiting incoming nurse acceptance." };
    }

    const requiredReceivers = Array.from(new Set(
      (h.patientIds || []).map(pid => (h.patientReceivers && h.patientReceivers[pid]) || h.incomingNurseId).filter(Boolean)
    ));
    if (requiredReceivers.length === 0 && h.incomingNurseId) {
      requiredReceivers.push(h.incomingNurseId);
    }

    const isEligibleReceiver = actor.id === h.incomingNurseId ||
      requiredReceivers.includes(actor.id);
    if (!isEligibleReceiver) {
      return { ok: false, error: "Only a designated Incoming Nurse can accept this handover." };
    }

    h.nurseAcknowledgements = h.nurseAcknowledgements || {};
    if (h.nurseAcknowledgements[actor.id]) {
      return { ok: false, error: `${actor.name} has already acknowledged this handover. Duplicate acceptance blocked.` };
    }

    if (!reviewedConfirmed || !criticalAcknowledged || !tasksAcknowledged) {
      return { ok: false, error: "All three explicit acknowledgements (Reviewed Patients, Critical Alerts, Pending Task Awareness) are required." };
    }

    const ts = this._nowStamp();
    const myPatientIds = (h.patientIds || []).filter(pid => {
      const rx = (h.patientReceivers && h.patientReceivers[pid]) || h.incomingNurseId;
      return rx === actor.id;
    });
    h.nurseAcknowledgements[actor.id] = {
      receivingNurseId: actor.id,
      receivingNurseName: actor.name,
      acknowledgedAt: ts,
      reviewedPatientIds: myPatientIds.length > 0 ? myPatientIds : [...(h.patientIds || [])],
      criticalInfoAcknowledged: true,
      pendingTaskAwareness: true
    };
    h.acknowledgedAt = ts;
    h.acknowledgement = {
      receivingNurseId: actor.id,
      receivingNurseName: actor.name,
      acknowledgedAt: ts,
      reviewedPatientIds: [...(h.patientIds || [])],
      criticalInfoAcknowledged: true,
      pendingTaskAwareness: true
    };
    h.auditLog.push({
      at: ts,
      actor: actor.name,
      action: "Incoming Nurse Accepted & Acknowledged",
      detail: `ID ${actor.id} reviewed ${myPatientIds.length || h.patientIds.length} assigned patient(s), acknowledged live critical alerts & pending tasks.`
    });

    const missingRxIds = requiredReceivers.filter(rxId => !h.nurseAcknowledgements[rxId]);
    if (missingRxIds.length > 0) {
      const missingNames = missingRxIds.map(id => {
        const s = this.getStaffById(id);
        return s ? s.name : id;
      });
      this.saveState(st);
      if (window.App && App.showToast) {
        App.showToast("Partial Split Acceptance Recorded", `${actor.name} acknowledged assigned patients. Awaiting: ${missingNames.join(", ")}.`, "info");
      }
      this.refreshUI();
      return { ok: true, handover: h, awaitingOthers: missingNames };
    }

    const policyRequiresCharge = Boolean(st.requireChargeNurseReview || (h.chargeNurseReview && h.chargeNurseReview.required));
    if (policyRequiresCharge) {
      h.status = "Awaiting Charge Nurse Review";
      h.chargeNurseReview = h.chargeNurseReview || {};
      h.chargeNurseReview.required = true;
      h.auditLog.push({
        at: ts,
        actor: "Hospital Policy Engine",
        action: "Routed for Charge Nurse Review",
        detail: `All designated incoming nurses accepted. Supervisory approval required from ${h.chargeNurseName} before responsibility transfers.`
      });
      this._pushPortalNotification(
        `Charge Nurse Approval Needed — ${h.id}`,
        `All split incoming nurses accepted ${h.ward} handover. Final Charge Nurse sign-off required.`,
        "Shift Handover"
      );
      this.saveState(st);
      if (window.App && App.showToast) {
        App.showToast("Awaiting Charge Nurse Review", `${h.id} accepted and routed to ${h.chargeNurseName}.`, "info");
      }
    } else {
      this._finalizeCompletion(st, h, actor.name);
      this.saveState(st);
      if (window.App && App.showToast) {
        App.showToast("Handover Completed", `Patient responsibility transferred to incoming nurse(s).`, "success");
      }
    }

    this.refreshUI();
    return { ok: true, handover: h };
  },

  chargeNurseDecision(handoverId, decision, note = "") {
    const st = this.getState();
    const h = st.handovers.find(x => x.id === handoverId);
    if (!h) return { ok: false, error: "Handover not found." };
    const actor = this.getActiveNurse();
    if (actor.role !== "Charge Nurse") {
      return { ok: false, error: "Only an authorized Charge Nurse can approve or return a handover." };
    }
    if (h.status !== "Awaiting Charge Nurse Review") {
      return { ok: false, error: "Handover must be in Awaiting Charge Nurse Review status." };
    }

    const ts = this._nowStamp();
    h.chargeNurseReview = h.chargeNurseReview || { required: true };
    h.chargeNurseReview.reviewedById = actor.id;
    h.chargeNurseReview.reviewedByName = actor.name;
    h.chargeNurseReview.reviewedAt = ts;
    h.chargeNurseReview.note = note || "";

    if (decision === "Approve") {
      h.chargeNurseReview.decision = "Approved";
      h.auditLog.push({
        at: ts,
        actor: actor.name,
        action: "Charge Nurse Approved Handover",
        detail: note || "Approved supervisory sign-off."
      });
      this._finalizeCompletion(st, h, actor.name);
      this.saveState(st);
      if (window.App && App.showToast) {
        App.showToast("Handover Completed", `Approved by ${actor.name}. Patient & pending task assignments transferred.`, "success");
      }
    } else {
      const reason = String(note || "").trim() || "Charge Nurse requested additional bedside clarification.";
      h.chargeNurseReview.decision = "Returned for Clarification";
      h.status = "Clarification Required";
      h.discussion = h.discussion || [];
      h.discussion.push({
        at: ts,
        actorId: actor.id,
        actorName: actor.name,
        actorRole: "Charge Nurse",
        type: "Charge Nurse Returned for Clarification",
        message: reason
      });
      h.auditLog.push({
        at: ts,
        actor: actor.name,
        action: "Charge Nurse Returned for Clarification",
        detail: reason
      });
      this._pushPortalNotification(
        `Charge Nurse Returned Handover — ${h.id}`,
        `${actor.name} returned handover for clarification: "${reason}"`,
        "Shift Handover"
      );
      this.saveState(st);
      if (window.App && App.showToast) {
        App.showToast("Returned for Clarification", `${h.id} sent back to Outgoing Nurse.`, "info");
      }
    }

    this.refreshUI();
    return { ok: true, handover: h };
  },

  _finalizeCompletion(st, h, completingActor) {
    const ts = this._nowStamp();
    h.status = "Completed";
    h.completedAt = ts;

    // Transfer Patient & Pending Task assignments after revalidating admission status (Section 9)
    let transferredCount = 0;
    let skippedDischarged = [];
    if (window.DataStore) {
      const data = DataStore.get();
      (h.patientIds || []).forEach(pid => {
        const rxId = (h.patientReceivers && h.patientReceivers[pid]) || h.incomingNurseId;
        const rx = this.getStaffById(rxId);
        const rxName = rx ? rx.name : h.incomingNurseName;

        const pt = (data.patients || []).find(p => p.id === pid);
        if (!pt || String(pt.status || "").toLowerCase() === "discharged") {
          skippedDischarged.push(pid);
          return;
        }
        transferredCount += 1;
        pt.assignedNurseId = rxId;
        pt.assignedNurseName = rxName;
        (data.tasks || []).forEach(t => {
          if (t.patientId === pid && t.status !== "Completed") {
            t.assignedNurseId = rxId;
            t.assignedTo = rxName;
          }
        });
        // Medications & unresolved criticalAlerts intentionally left intact!
      });
      DataStore.save(data);
      if (DataStore.logActivity) {
        DataStore.logActivity(
          "Shift Handover Completed",
          `Handover ${h.id} (${h.ward}) completed by ${completingActor}. Transferred ${transferredCount} active patient(s) to incoming nurse(s).${skippedDischarged.length ? ` Skipped discharged: ${skippedDischarged.join(", ")}.` : ""}`,
          "shift"
        );
      }
    }

    h.auditLog.push({
      at: ts,
      actor: completingActor,
      action: "Handover Completed",
      detail: `Transferred ${(h.patientIds || []).length} patient assignments & pending task ownership. Preserved medication schedules & unresolved critical alerts.`
    });

    this._pushPortalNotification(
      `Shift Handover Completed — ${h.id}`,
      `Handover between ${h.outgoingNurseName} and ${h.incomingNurseName} is Completed. Assignments updated.`,
      "Shift Handover"
    );
  },

  _pushPortalNotification(title, desc, type) {
    if (!window.DataStore) return;
    const data = DataStore.get();
    if (!Array.isArray(data.notifications)) data.notifications = [];
    data.notifications.unshift({
      id: `NTF-HO-${Date.now().toString().slice(-4)}`,
      hospital: DataStore.getActiveHospital(),
      title,
      desc,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      type: type || "Shift Handover",
      unread: true,
      critical: false
    });
    DataStore.save(data);
    if (window.Navigation && Navigation.updateSidebarBadges) {
      Navigation.updateSidebarBadges();
    }
  },

  // -------------------------------------------------------------------------
  // UI RENDERER — CLEAN 3-TAB CONNECTED WORKSPACE
  // -------------------------------------------------------------------------
  renderPage(container, params = {}) {
    if (!container) return;
    const validTabs = ["outgoing", "incoming", "history"];
    const tab = validTabs.includes(params.tab) ? params.tab : (this._currentTab || "outgoing");
    this._currentTab = tab;

    const st = this.getState();
    const activeNurse = this.getActiveNurse();
    const pendingIncomingCount = st.handovers.filter(h =>
      ["Awaiting Nurse Assignment", "Awaiting Acceptance", "Clarification Required", "Awaiting Charge Nurse Review"].includes(h.status)
    ).length;
    const historyCount = st.handovers.length;

    const tabs = [
      { id: "outgoing", label: "Outgoing Handover", icon: "send" },
      { id: "incoming", label: "Incoming Handover", icon: "inbox", badge: pendingIncomingCount },
      { id: "history", label: "Handover History", icon: "history", badge: historyCount }
    ];

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div class="content-title-group">
            <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Shift Handover</h1>
            <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">Structured nurse-to-nurse bedside handover, availability checks, explicit acknowledgement &amp; supervisory sign-off.</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <div style="display:inline-flex; align-items:center; gap:6px; background:#F9FAFB; border:1px solid #D1D5DB; border-radius:7px; padding:4px 10px;">
              <span style="font-size:11.5px; color:#4B5563; font-weight:600;">Active Session:</span>
              <select id="hoActiveSessionSelect" data-nav-safe="true" onchange="ShiftHandoverModule.setActiveNurseId(this.value)" style="border:none; background:transparent; font-size:12px; font-weight:700; color:#111827; cursor:pointer; outline:none;">
                ${this.PROTOTYPE_STAFF.map(s => `<option value="${this._esc(s.id)}" ${s.id === activeNurse.id ? "selected" : ""}>${this._esc(s.name)} (${this._esc(s.role)})</option>`).join("")}
              </select>
            </div>
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; color:#374151; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:7px; padding:6px 10px; cursor:pointer;">
              <input type="checkbox" id="hoChargePolicyToggle" data-nav-safe="true" ${st.requireChargeNurseReview ? "checked" : ""} onchange="ShiftHandoverModule.setChargePolicy(this.checked)">
              <span>Policy: Charge Nurse Review</span>
            </label>
          </div>
        </div>

        ${Navigation.renderTabs(tabs, tab, "shift-handover")}
        <div id="shiftHandoverTabBody"></div>
      </div>
    `;

    const body = document.getElementById("shiftHandoverTabBody");
    if (body) {
      if (tab === "incoming") {
        this._renderIncomingTab(body);
      } else if (tab === "history") {
        this._renderHistoryTab(body);
      } else {
        this._renderOutgoingTab(body);
      }
    }
    if (window.lucide) lucide.createIcons();
  },

  refreshUI() {
    const main = document.getElementById("mainContent");
    if (main && window.Navigation && Navigation.currentPage === "shift-handover") {
      this.renderPage(main, { tab: this._currentTab });
    }
  },

  _renderStatusPill(status) {
    const styles = {
      "Draft": "background:#F3F4F6; color:#374151; border:1px solid #D1D5DB;",
      "Awaiting Nurse Assignment": "background:#FEE2E2; color:#991B1B; border:1px solid #FECACA;",
      "Awaiting Acceptance": "background:#FEF3C7; color:#92400E; border:1px solid #FDE68A;",
      "Clarification Required": "background:#FFEDD5; color:#9A3412; border:1px solid #FED7AA;",
      "Awaiting Charge Nurse Review": "background:#EDE9FE; color:#5B21B6; border:1px solid #DDD6FE;",
      "Completed": "background:#DCFCE7; color:#15803D; border:1px solid #BBF7D0;"
    };
    return `<span style="display:inline-flex; align-items:center; padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; white-space:nowrap; ${styles[status] || styles.Draft}">${this._esc(status)}</span>`;
  },

  // =========================================================================
  // TAB 1: OUTGOING HANDOVER
  // =========================================================================
  _renderOutgoingTab(body) {
    const activeNurse = this.getActiveNurse();
    const draft = this._getOrInitWorkingDraft();
    const avail = this.checkIncomingAvailability(draft.hospital, draft.ward, draft.fromShift);
    const assignedPatients = this.getAssignedPatientsForNurse(draft.outgoingNurseId, draft.ward);
    const isOutgoingActor = activeNurse.id === draft.outgoingNurseId;
    const isEditable = ["Draft", "Clarification Required"].includes(draft.status) && isOutgoingActor;
    const canContinueToPatients = Boolean(draft.incomingNurseId);

    const wards = ["General Medicine & Ward 2", "Cardiology", "Orthopedics", "ICU", "Post-Op Ward"];

    // Collect review totals for Section 5
    const selectedSnapshots = (draft.patientIds || []).map(pid => this.buildPatientHandoverSnapshot(pid)).filter(Boolean);
    const totalCritAlerts = selectedSnapshots.reduce((s, p) => s + p.criticalAlerts.length, 0);
    const totalPendingMeds = selectedSnapshots.reduce((s, p) => s + p.pendingMedications.length, 0);
    const totalPendingTasks = selectedSnapshots.reduce((s, p) => s + p.pendingTasks.length, 0);

    body.innerHTML = `
      <!-- STEP 1 & 2: START HANDOVER + ROSTER AVAILABILITY -->
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="portal-card-title">
            <i data-lucide="calendar-clock"></i>
            <span>1. Shift Context &amp; Upcoming Duty Roster (${this._esc(draft.id)})</span>
            ${this._renderStatusPill(draft.status)}
          </div>
          <span style="font-size:11px; color:#6B7280; background:#F9FAFB; border:1px solid #E5E7EB; padding:2px 8px; border-radius:6px;">
            Prototype HR Roster Sync (Consistent Demo Roster Records)
          </span>
        </div>
        <div class="portal-card-body" style="padding:14px 16px;">
          <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px; align-items:end;">
            <div>
              <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Outgoing Nurse</label>
              <input type="text" class="form-control" value="${this._esc(draft.outgoingNurseName)}" disabled style="background:#F3F4F6;">
            </div>
            <div>
              <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Ward / Department</label>
              <select id="hoWardSelect" data-nav-safe="true" class="form-control" ${!isEditable && draft.status !== "Awaiting Nurse Assignment" ? "disabled" : ""} onchange="ShiftHandoverModule.updateDraftContext(this.value, document.getElementById('hoShiftSelect').value)">
                ${wards.map(w => `<option value="${this._esc(w)}" ${draft.ward === w ? "selected" : ""}>${this._esc(w)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Current Shift (Upcoming: ${this._esc(avail.nextShift.split(" ")[0])})</label>
              <select id="hoShiftSelect" data-nav-safe="true" class="form-control" ${!isEditable && draft.status !== "Awaiting Nurse Assignment" ? "disabled" : ""} onchange="ShiftHandoverModule.updateDraftContext(document.getElementById('hoWardSelect').value, this.value)">
                ${this.SHIFTS.map(s => `<option value="${this._esc(s)}" ${draft.fromShift === s ? "selected" : ""}>${this._esc(s)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="display:block; font-size:11.5px; font-weight:600; color:#4B5563; margin-bottom:4px;">Eligible Incoming Nurse (${this._esc(avail.nextShift.split(" ")[0])})</label>
              ${avail.hasIncomingAssigned ? `
                <select class="form-control" ${!isEditable ? "disabled" : ""} onchange="ShiftHandoverModule.selectIncomingNurse('${this._esc(draft.id)}', this.value)">
                  ${avail.eligibleAssigned.map(n => `<option value="${this._esc(n.id)}" ${draft.incomingNurseId === n.id ? "selected" : ""}>${this._esc(n.name)}</option>`).join("")}
                </select>
              ` : draft.incomingNurseId ? `
                <input type="text" class="form-control" value="${this._esc(draft.incomingNurseName)} (Charge Assigned)" disabled style="background:#DCFCE7; color:#166534; font-weight:600;">
              ` : `
                <input type="text" class="form-control" value="No incoming nurse assigned" disabled style="background:#FEF2F2; color:#991B1B; font-weight:600;">
              `}
            </div>
          </div>

          ${!avail.hasIncomingAssigned && !draft.incomingNurseId ? `
            <div style="margin-top:12px; padding:12px 14px; background:#FEF2F2; border:1px solid #FECACA; border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div style="font-size:12.5px; color:#991B1B;">
                <strong>No incoming nurse assigned</strong> in HR Duty Roster for <strong>${this._esc(draft.ward)}</strong> (${this._esc(avail.nextShift)}). Outgoing nurses cannot assign unscheduled staff. Escalate to Charge Nurse (<strong>${this._esc(draft.chargeNurseName)}</strong>).
              </div>
              ${draft.status !== "Awaiting Nurse Assignment" ? `
                <button type="button" class="btn btn-sm btn-primary" style="background:#DC2626; border-color:#DC2626;" onclick="ShiftHandoverModule.escalateToChargeNurse('${this._esc(draft.id)}')">
                  <i data-lucide="alert-triangle"></i> Escalate to Charge Nurse
                </button>
              ` : `
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  <span style="font-size:12px; font-weight:600; color:#991B1B;">Awaiting Nurse Assignment by ${this._esc(draft.chargeNurseName)}</span>
                  ${activeNurse.role === "Charge Nurse" ? `
                    <select id="chargeAssignSel" class="form-control" style="width:auto; height:32px; font-size:12px;">
                      ${avail.chargeAssignablePool.map(n => `<option value="${this._esc(n.id)}">${this._esc(n.name)}</option>`).join("")}
                    </select>
                    <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.chargeAssignIncomingNurse('${this._esc(draft.id)}', document.getElementById('chargeAssignSel').value)">
                      Assign Receiving Nurse
                    </button>
                  ` : `<button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.setActiveNurseId('${this._esc(draft.chargeNurseId)}')">Switch to Charge Nurse Session</button>`}
                </div>
              `}
            </div>
          ` : ""}
        </div>
      </div>

      ${draft.status === "Clarification Required" ? `
        <div class="portal-card" style="margin-bottom:14px; border-left:4px solid #D97706; background:#FFFBEB;">
          <div class="portal-card-body" style="padding:12px 16px;">
            <div style="font-weight:700; color:#92400E; margin-bottom:6px;">Clarification Required — Discussion Thread</div>
            <div style="margin-bottom:8px; font-size:12.5px;">
              ${(draft.discussion || []).map(d => `<div style="margin-bottom:4px;"><strong>${this._esc(d.actorName)}:</strong> ${this._esc(d.message)} <span style="font-size:11px; color:#6B7280;">(${this._esc(d.at)})</span></div>`).join("")}
            </div>
            ${isOutgoingActor ? `
              <div style="display:flex; gap:8px; align-items:center;">
                <input type="text" id="outgoingClarifReply" class="form-control" placeholder="Enter clarification response (update patient notes below if needed)..." style="flex:1;">
                <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.outgoingRespondClarification('${this._esc(draft.id)}', document.getElementById('outgoingClarifReply').value)">
                  Respond &amp; Return for Review
                </button>
              </div>
            ` : ""}
          </div>
        </div>
      ` : ""}

      <!-- STEP 3 & 4: ASSIGNED PATIENTS (BULK + PATIENT-WISE AUTO-RETRIEVED HANDOVER) -->
      ${canContinueToPatients ? `
        <div class="portal-card" style="margin-bottom:14px;">
          <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div class="portal-card-title">
              <i data-lucide="users"></i>
              <span>2. Assigned Patients &amp; Auto-Retrieved Handover Preparation (${(draft.patientIds || []).length}/${assignedPatients.length} selected)</span>
            </div>
            ${isEditable ? `
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.bulkSelectPatients('${this._esc(draft.id)}', true)">Select All (Bulk)</button>
                <button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.bulkSelectPatients('${this._esc(draft.id)}', false)">Clear</button>
              </div>
            ` : ""}
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th style="width:36px;">Sel</th>
                    <th>Patient &amp; MRN</th>
                    <th>Ward &amp; Bed</th>
                    <th>Clinical Status</th>
                    <th>Pending Tasks</th>
                    <th>Critical Alerts</th>
                    <th>Receiving Nurse</th>
                    <th class="text-right">Clinical Context</th>
                  </tr>
                </thead>
                <tbody>
                  ${assignedPatients.map(p => {
                    const snap = this.buildPatientHandoverSnapshot(p.id);
                    const checked = (draft.patientIds || []).includes(p.id);
                    const expanded = this._expandedPatientId === p.id;
                    const rxId = (draft.patientReceivers && draft.patientReceivers[p.id]) || draft.incomingNurseId;
                    const eligibleList = avail.hasIncomingAssigned ? avail.eligibleAssigned : [this.getStaffById(draft.incomingNurseId)].filter(Boolean);

                    return `
                      <tr style="${snap.criticalAlerts.length > 0 ? "background:#FEF2F2;" : ""}">
                        <td>
                          <input type="checkbox" ${checked ? "checked" : ""} ${!isEditable ? "disabled" : ""} onchange="ShiftHandoverModule.togglePatientSelection('${this._esc(draft.id)}', '${this._esc(p.id)}', this.checked)">
                        </td>
                        <td>
                          <div style="font-weight:600; color:#111827;">${this._esc(p.name)}</div>
                          <div class="secondary-info" style="font-family:monospace; font-size:11px;">${this._esc(snap.mrn)} ${snap.consentRestricted ? '<span style="color:#B45309; font-weight:600;">· Consent Restricted</span>' : ""}</div>
                        </td>
                        <td>${this._esc(p.ward)} &bull; <strong>${this._esc(p.room)}</strong></td>
                        <td><span class="badge-status status-routine">${this._esc(p.status)}</span></td>
                        <td><strong>${snap.pendingTasks.length}</strong> pending</td>
                        <td>
                          ${snap.criticalAlerts.length > 0
                            ? `<span style="background:#FEE2E2; color:#991B1B; font-size:11px; font-weight:700; padding:2px 7px; border-radius:999px;">${snap.criticalAlerts.length} Critical</span>`
                            : `<span class="secondary-info">0 Alerts</span>`}
                        </td>
                        <td>
                          <select class="form-control" style="height:30px; font-size:12px; width:auto;" ${!isEditable || !checked ? "disabled" : ""} onchange="ShiftHandoverModule.setPatientReceiver('${this._esc(draft.id)}', '${this._esc(p.id)}', this.value)">
                            ${eligibleList.map(n => `<option value="${this._esc(n.id)}" ${rxId === n.id ? "selected" : ""}>${this._esc(n.name)}</option>`).join("")}
                          </select>
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.toggleExpandPatient('${this._esc(p.id)}')">
                            ${expanded ? "Hide Details" : "Prepare / Notes"}
                          </button>
                        </td>
                      </tr>
                      ${expanded ? `
                        <tr>
                          <td colspan="8" style="background:#F9FAFB; padding:14px 16px;">
                            ${this._renderPatientClinicalSummaryCard(snap, draft, isEditable)}
                          </td>
                        </tr>
                      ` : ""}
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- STEP 5: FINAL REVIEW & SUBMIT HANDOVER -->
        <div class="portal-card">
          <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
            <div class="portal-card-title"><i data-lucide="check-square"></i> 3. Final Handover Review &amp; Submission</div>
            <span class="secondary-info">Responsibility remains with <strong>${this._esc(draft.outgoingNurseName)}</strong> until Handover is Completed</span>
          </div>
          <div class="portal-card-body" style="padding:14px 16px;">
            <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:10px; margin-bottom:12px; font-size:12.5px;">
              <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px; background:#FFFFFF;">
                <div style="color:#6B7280; font-size:11px;">Selected Patients</div>
                <strong style="font-size:16px;">${selectedSnapshots.length}</strong>
              </div>
              <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px; background:#FFFFFF;">
                <div style="color:#6B7280; font-size:11px;">Critical Alerts (Preserved)</div>
                <strong style="font-size:16px; color:${totalCritAlerts > 0 ? "#B91C1C" : "#111827"};">${totalCritAlerts}</strong>
              </div>
              <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px; background:#FFFFFF;">
                <div style="color:#6B7280; font-size:11px;">Pending Medications</div>
                <strong style="font-size:16px;">${totalPendingMeds}</strong>
              </div>
              <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px; background:#FFFFFF;">
                <div style="color:#6B7280; font-size:11px;">Pending Nursing Tasks</div>
                <strong style="font-size:16px;">${totalPendingTasks}</strong>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label style="font-size:12px; font-weight:600;">General Shift Instructions / Narcotics &amp; Unit Notes</label>
              <textarea class="form-control" rows="2" ${!isEditable ? "disabled" : ""} placeholder="Additional shift observations or unit-wide precautions..." oninput="ShiftHandoverModule.updateGeneralNotes('${this._esc(draft.id)}', this.value)">${this._esc(draft.generalNotes)}</textarea>
            </div>
            ${isEditable ? `
              <div style="display:flex; justify-content:flex-end; gap:8px;">
                <button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.saveDraft('${this._esc(draft.id)}')">
                  <i data-lucide="save"></i> Save Draft
                </button>
                <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.submitHandover('${this._esc(draft.id)}')">
                  <i data-lucide="send"></i> Submit Handover (${selectedSnapshots.length} Patients)
                </button>
              </div>
            ` : `
              <div style="font-size:12px; color:#6B7280; text-align:right;">
                ${!isOutgoingActor ? `Switch Active Session to <strong>${this._esc(draft.outgoingNurseName)}</strong> to edit or submit.` : `Current Status: <strong>${this._esc(draft.status)}</strong>`}
              </div>
            `}
          </div>
        </div>
      ` : ""}
    `;
  },

  toggleExpandPatient(pid) {
    this._expandedPatientId = this._expandedPatientId === pid ? null : pid;
    this.refreshUI();
  },

  _renderPatientClinicalSummaryCard(snap, handover, isEditable) {
    const v = snap.lastVitals || {};
    const noteVal = (handover.patientNotes && handover.patientNotes[snap.patientId]) || "";
    return `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12px; line-height:1.5;">
        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
          <div style="font-weight:700; margin-bottom:4px;">Patient Summary &amp; Consent Check</div>
          <div><strong>Diagnosis:</strong> ${this._esc(snap.primaryDiagnosis)}</div>
          <div style="color:#4B5563;"><strong>History:</strong> ${this._esc(snap.medicalHistory)}</div>
          <div style="margin-top:6px;"><strong>Latest Vitals (${this._esc(v.time || "Recent")}):</strong> BP ${this._esc(v.bp || "-")} &bull; HR ${this._esc(v.pulse || "-")} &bull; SpO2 ${this._esc(v.spo2 || "-")}% &bull; Temp ${this._esc(v.temp || "-")}°F</div>
          <div style="margin-top:6px;"><strong>Special Precautions:</strong> ${snap.specialPrecautions.length ? this._esc(snap.specialPrecautions.join(" | ")) : "Standard Precautions"}</div>
          <div style="margin-top:6px;"><strong>Critical Alerts (${snap.criticalAlerts.length}):</strong> ${snap.criticalAlerts.length ? snap.criticalAlerts.map(a => `<span style="color:#991B1B; font-weight:600;">${this._esc(a.title)}</span>`).join("; ") : "None"}</div>
        </div>

        <div style="background:#FFFFFF; border:1px solid #E5E7EB; border-radius:8px; padding:12px;">
          <div style="font-weight:700; margin-bottom:4px;">Medications, Orders, Labs, Care Plan &amp; Tasks</div>
          <div><strong>Current Meds:</strong> ${this._esc(snap.currentMedications.join(", ") || "None")}</div>
          <div><strong>Pending Med Admin (${snap.pendingMedications.length}):</strong> ${snap.pendingMedications.map(m => `${this._esc(m.medication)} (${this._esc(m.scheduledTime)})`).join("; ") || "All scheduled given"}</div>
          <div><strong>Doctor Orders (${snap.doctorOrders.length}):</strong> ${snap.doctorOrders.map(o => `${this._esc(o.orderDetail)} [${this._esc(o.status)}]`).join("; ") || "None"}</div>
          <div><strong>Pending Lab Tests (${snap.pendingLabs.length}):</strong> ${snap.pendingLabs.map(l => `${this._esc(l.test)} [${this._esc(l.status)}]`).join("; ") || "None"}</div>
          <div><strong>Care Plan:</strong> ${snap.carePlans.map(c => `${this._esc(c.title)} (${this._esc(c.status)})`).join("; ") || "Routine Ward Care"}</div>
          <div><strong>Pending Nursing Tasks (${snap.pendingTasks.length}):</strong> ${snap.pendingTasks.map(t => `${this._esc(t.title)} (Due ${this._esc(t.due)})`).join("; ") || "None"}</div>
        </div>
      </div>
      <div style="margin-top:10px;">
        <label style="display:block; font-size:11.5px; font-weight:600; color:#374151; margin-bottom:4px;">Handover Notes for ${this._esc(snap.name)} (Observations &amp; Next-Shift Instructions)</label>
        <textarea class="form-control" rows="2" ${!isEditable ? "disabled" : ""} placeholder="Enter shift observations, escalation watchpoints, or family updates..." oninput="ShiftHandoverModule.updatePatientNote('${this._esc(handover.id)}', '${this._esc(snap.patientId)}', this.value)">${this._esc(noteVal)}</textarea>
      </div>
    `;
  },

  // =========================================================================
  // TAB 2: INCOMING HANDOVER (REVIEW, CLARIFICATION, ACK & CHARGE APPROVAL)
  // =========================================================================
  _renderIncomingTab(body) {
    const st = this.getState();
    const activeNurse = this.getActiveNurse();
    const inbox = st.handovers.filter(h =>
      ["Awaiting Nurse Assignment", "Awaiting Acceptance", "Clarification Required", "Awaiting Charge Nurse Review"].includes(h.status)
    );

    if (inbox.length === 0) {
      body.innerHTML = `
        <div class="portal-card">
          <div class="portal-card-body" style="padding:36px; text-align:center; color:#6B7280;">
            No active handovers awaiting Incoming Nurse acceptance or Charge Nurse approval. Submit one from <strong>Outgoing Handover</strong>.
          </div>
        </div>
      `;
      return;
    }

    const active = (this._activeReviewId && inbox.find(h => h.id === this._activeReviewId)) || inbox[0];
    const snap = active.snapshot;
    const isDesignatedIncoming = activeNurse.id === active.incomingNurseId ||
      Object.values(active.patientReceivers || {}).includes(activeNurse.id);
    const isChargeNurse = activeNurse.role === "Charge Nurse";
    const isOutgoingNurse = activeNurse.id === active.outgoingNurseId;

    body.innerHTML = `
      <!-- INCOMING HANDOVER LIST -->
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title"><i data-lucide="inbox"></i> Pending Handovers (${inbox.length})</div>
          <span class="secondary-info">Acting Session: <strong>${this._esc(activeNurse.name)}</strong> (${this._esc(activeNurse.role)})</span>
        </div>
        <div class="portal-card-body p-0">
          <table class="portal-table">
            <thead>
              <tr><th>ID</th><th>Ward &amp; Shift</th><th>Outgoing &rarr; Incoming</th><th>Patients</th><th>Status</th><th class="text-right">Review</th></tr>
            </thead>
            <tbody>
              ${inbox.map(h => `
                <tr style="${h.id === active.id ? "background:#F3F4F6;" : ""}">
                  <td class="font-mono"><strong>${this._esc(h.id)}</strong></td>
                  <td>${this._esc(h.ward)}<div class="secondary-info">${this._esc(h.fromShift)} &rarr; ${this._esc(h.toShift)}</div></td>
                  <td>${this._esc(h.outgoingNurseName)} &rarr; <strong>${this._esc(h.incomingNurseName || "Unassigned")}</strong></td>
                  <td>${(h.patientIds || []).length} Patient(s)</td>
                  <td>${this._renderStatusPill(h.status)}</td>
                  <td class="text-right">
                    <button type="button" class="btn btn-sm ${h.id === active.id ? "btn-primary" : "btn-secondary"}" onclick="ShiftHandoverModule.openReview('${this._esc(h.id)}')">
                      Review Handover
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- ACTIVE HANDOVER WORKSPACE -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="portal-card-title">
            <i data-lucide="clipboard-check"></i>
            <span>Handover Review — ${this._esc(active.id)} (${this._esc(active.ward)})</span>
            ${this._renderStatusPill(active.status)}
          </div>
          <span class="secondary-info">Responsible Nurse Currently: <strong>${this._esc(active.outgoingNurseName)}</strong></span>
        </div>
        <div class="portal-card-body" style="padding:14px 16px;">
          ${active.status === "Awaiting Nurse Assignment" ? `
            <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:8px; padding:12px 14px; margin-bottom:12px;">
              <strong>Charge Nurse Nurse Assignment Required:</strong> Select an eligible incoming nurse from the ward roster to continue.
              ${isChargeNurse ? (() => {
                const avail = this.checkIncomingAvailability(active.hospital, active.ward, active.fromShift);
                return `
                  <div style="display:flex; gap:8px; margin-top:8px; align-items:center;">
                    <select id="incChargeAssignSel" data-nav-safe="true" class="form-control" style="width:auto;">
                      ${avail.chargeAssignablePool.map(n => `<option value="${this._esc(n.id)}">${this._esc(n.name)}</option>`).join("")}
                    </select>
                    <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.chargeAssignIncomingNurse('${this._esc(active.id)}', document.getElementById('incChargeAssignSel').value)">Assign Receiving Nurse</button>
                  </div>
                `;
              })() : `<div style="margin-top:6px; font-size:12px;">Switch Active Session above to Charge Nurse (<strong>${this._esc(active.chargeNurseName)}</strong>) to assign.</div>`}
            </div>
          ` : ""}

          <!-- SNAPSHOT REVIEW -->
          ${snap && snap.patients ? (() => {
            const prMap = active.patientReceivers || {};
            const hasSplitMap = Object.keys(prMap).length > 0;
            const myPatients = [];
            const otherPatients = [];
            snap.patients.forEach(sp => {
              const pid = sp.patientId || sp.mrn;
              const recId = prMap[pid] || active.incomingNurseId;
              const isMine = !hasSplitMap || recId === activeNurse.id || isChargeNurse || isOutgoingNurse;
              if (isMine) myPatients.push({ sp, pid, isMine: true });
              else otherPatients.push({ sp, pid, isMine: false });
            });
            const orderedCards = [...myPatients, ...otherPatients];
            return `
            <div style="margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                <div style="font-size:12px; font-weight:700;">Patient Handover Summary (${snap.patients.length} Patients${hasSplitMap && !isChargeNurse && !isOutgoingNurse ? ` · ${myPatients.length} Assigned to You` : ""})</div>
              </div>
              ${orderedCards.map(({ sp, pid, isMine }) => {
                const liveData = window.DataStore ? DataStore.get() : {};
                const liveCrit = (liveData.criticalAlerts || []).filter(a => a.patientId === pid && !a.acknowledged);
                const snapAlertIds = new Set((sp.criticalAlerts || []).map(a => a.id));
                const postSubmitAlerts = liveCrit.filter(a => !snapAlertIds.has(a.id));
                const mergedAlerts = [
                  ...(sp.criticalAlerts || []),
                  ...postSubmitAlerts.map(a => ({ id: a.id, title: `${a.alertType} (Post-Submit Clinical Change)`, severity: a.severity }))
                ];
                const liveScheduledMeds = (liveData.medications || []).filter(m => m.patientId === pid && m.status !== "Given");
                const mergedMedsCount = Math.max((sp.pendingMedications || []).length, liveScheduledMeds.length);
                const postSubmitChanged = postSubmitAlerts.length > 0 || liveScheduledMeds.length !== (sp.pendingMedications || []).length;
                return `
                <div style="border:1px solid ${isMine ? "#D1D5DB" : "#E5E7EB"}; border-left:4px solid ${isMine ? "#111827" : "#D1D5DB"}; border-radius:8px; padding:10px 12px; margin-bottom:8px; background:${isMine ? "#FFFFFF" : "#F9FAFB"}; opacity:${isMine ? "1" : "0.82"}; font-size:12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong>${this._esc(sp.name)}</strong> (<code>${this._esc(sp.mrn)}</code>) &bull; ${this._esc(sp.ward)} ${this._esc(sp.room)}
                      ${hasSplitMap && !isChargeNurse && !isOutgoingNurse ? `<span style="padding:1px 7px; border-radius:999px; font-size:10.5px; font-weight:700; background:${isMine ? "#DCFCE7" : "#F3F4F6"}; color:${isMine ? "#166534" : "#6B7280"};">${isMine ? "Assigned to You" : "Other Receiver Only"}</span>` : ""}
                      ${postSubmitChanged ? `<span style="padding:1px 7px; border-radius:999px; font-size:10.5px; font-weight:700; background:#FEF3C7; color:#92400E;">Post-Submit Clinical Change</span>` : ""}
                    </div>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <span>Receiver: <strong>${this._esc(sp.receivingNurseName || active.incomingNurseName)}</strong></span>
                      <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('patient-detail', { id: '${this._esc(pid)}' })">View Patient</button>
                    </div>
                  </div>
                  <div><strong>Summary:</strong> ${this._esc(sp.primaryDiagnosis)} &bull; <strong>Vitals (${this._esc(sp.lastVitals && sp.lastVitals.time || "-")}):</strong> BP ${this._esc(sp.lastVitals && sp.lastVitals.bp || "-")}, HR ${this._esc(sp.lastVitals && sp.lastVitals.pulse || "-")}, SpO2 ${this._esc(sp.lastVitals && sp.lastVitals.spo2 || "-")}%</div>
                  <div><strong>Critical Alerts (${mergedAlerts.length}):</strong> ${mergedAlerts.length ? `<span style="color:#991B1B; font-weight:600;">${mergedAlerts.map(a => this._esc(a.title)).join("; ")}</span>` : "None"} &bull; <strong>Pending Meds:</strong> ${mergedMedsCount} &bull; <strong>Pending Tasks:</strong> ${sp.pendingTasks.length} &bull; <strong>Pending Labs:</strong> ${sp.pendingLabs.length}</div>
                  ${sp.handoverNote ? `<div style="margin-top:4px; padding:6px 8px; background:#F9FAFB; border-radius:6px;"><strong>Outgoing Note:</strong> ${this._esc(sp.handoverNote)}</div>` : ""}
                </div>
              `;
              }).join("")}
              ${snap.generalNotes ? `<div style="font-size:12px; background:#F9FAFB; padding:8px 10px; border-radius:6px;"><strong>General Notes:</strong> ${this._esc(snap.generalNotes)}</div>` : ""}
            </div>
            `;
          })() : ""}

          <!-- CLARIFICATION & DISCUSSION LOG (SECTION 6) -->
          ${(active.discussion && active.discussion.length > 0) ? `
            <div style="margin-bottom:14px; border:1px solid #FDE68A; background:#FFFBEB; border-radius:8px; padding:10px 12px;">
              <div style="font-weight:700; font-size:12px; color:#92400E; margin-bottom:6px;">Clarification &amp; Discussion History</div>
              ${active.discussion.map(d => `
                <div style="font-size:12px; padding:4px 0; border-bottom:1px dashed #FDE68A;">
                  <strong>${this._esc(d.actorName)}</strong> (${this._esc(d.type)}): ${this._esc(d.message)} <span class="secondary-info">· ${this._esc(d.at)}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}

          <!-- ROLE-SPECIFIC PRIMARY ACTIONS (SECTIONS 6, 7, 8, 10) -->
          ${active.status === "Awaiting Acceptance" && isDesignatedIncoming ? (() => {
            const hasSplitReceivers = Object.keys(active.patientReceivers || {}).length > 0;
            const myCount = snap && snap.patients
              ? (hasSplitReceivers ? snap.patients.filter(sp => ((sp.receivingNurseId || (active.patientReceivers && active.patientReceivers[sp.patientId || sp.mrn]) || active.incomingNurseId) === activeNurse.id)).length : snap.patients.length)
              : (active.patientIds || []).length;
            const alreadyAcceptedByMe = Boolean(active.nurseAcknowledgements && active.nurseAcknowledgements[activeNurse.id]);
            return `
            <div style="border-top:1px solid #E5E7EB; padding-top:12px; display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              <!-- Accept + Explicit Unchecked Acknowledgement (Section 7) -->
              <div style="border:1px solid #BBF7D0; background:#F0FDF4; border-radius:8px; padding:12px;">
                <div style="font-weight:700; color:#166534; font-size:13px; margin-bottom:8px;">Confirm Incoming Handover</div>
                ${alreadyAcceptedByMe ? `
                  <div style="font-size:12.5px; color:#166534; font-weight:600; padding:6px 0;">You have already accepted your ${myCount} assigned patient(s). Waiting for remaining split receiver(s) / Charge Nurse review.</div>
                ` : `
                  <label style="display:flex; gap:8px; font-size:12px; margin-bottom:6px; cursor:pointer;"><input type="checkbox" id="ackCheckPatients" data-nav-safe="true"> <span>Reviewed all ${myCount} of my assigned patient summaries &amp; medications.</span></label>
                  <label style="display:flex; gap:8px; font-size:12px; margin-bottom:6px; cursor:pointer;"><input type="checkbox" id="ackCheckCritical" data-nav-safe="true"> <span>Acknowledged critical alerts (alerts remain active/unresolved).</span></label>
                  <label style="display:flex; gap:8px; font-size:12px; margin-bottom:10px; cursor:pointer;"><input type="checkbox" id="ackCheckTasks" data-nav-safe="true"> <span>Confirmed pending nursing task awareness (tasks remain pending until completed).</span></label>
                  <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.handleAcceptClick('${this._esc(active.id)}')">
                    <i data-lucide="check-circle"></i> Accept Handover
                  </button>
                `}
              </div>

              <!-- Request Clarification (Section 6) -->
              <div style="border:1px solid #FED7AA; background:#FFFBEB; border-radius:8px; padding:12px;">
                <div style="font-weight:700; color:#9A3412; font-size:13px; margin-bottom:8px;">Need More Detail? Request Clarification</div>
                <textarea id="clarifAskInput" class="form-control" rows="2" placeholder="Ask Outgoing Nurse about vitals, pending labs, IV access, or precautions..." style="margin-bottom:8px;"></textarea>
                <button type="button" class="btn btn-sm btn-secondary" style="border-color:#D97706; color:#9A3412;" onclick="ShiftHandoverModule.requestClarification('${this._esc(active.id)}', document.getElementById('clarifAskInput').value)">
                  <i data-lucide="message-square"></i> Request Clarification
                </button>
              </div>
            </div>
          `;
          })() : active.status === "Clarification Required" && isOutgoingNurse ? `
            <div style="border-top:1px solid #E5E7EB; padding-top:12px;">
              <div style="font-weight:700; font-size:12.5px; margin-bottom:6px;">Respond to Clarification &amp; Return for Incoming Review</div>
              <div style="display:flex; gap:8px;">
                <input type="text" id="incOutgoingReply" class="form-control" placeholder="Type clarification answer..." style="flex:1;">
                <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.outgoingRespondClarification('${this._esc(active.id)}', document.getElementById('incOutgoingReply').value)">
                  Respond &amp; Resubmit for Acceptance
                </button>
              </div>
            </div>
          ` : active.status === "Awaiting Charge Nurse Review" && isChargeNurse ? `
            <div style="border-top:1px solid #E5E7EB; padding-top:12px; background:#F5F3FF; border:1px solid #DDD6FE; border-radius:8px; padding:12px;">
              <div style="font-weight:700; color:#5B21B6; margin-bottom:6px;">Charge Nurse Supervisory Sign-Off (${this._esc(activeNurse.name)})</div>
              <div style="font-size:12px; margin-bottom:8px;">Acknowledged by <strong>${this._esc(active.acknowledgement && active.acknowledgement.receivingNurseName)}</strong> at ${this._esc(active.acknowledgedAt)}</div>
              <input type="text" id="chargeDecisionNote" class="form-control" placeholder="Supervisory review note or clarification request reason..." style="margin-bottom:8px;">
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn btn-sm btn-primary" onclick="ShiftHandoverModule.chargeNurseDecision('${this._esc(active.id)}', 'Approve', document.getElementById('chargeDecisionNote').value)">
                  <i data-lucide="shield-check"></i> Approve Handover &amp; Transfer Assignment
                </button>
                <button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule.chargeNurseDecision('${this._esc(active.id)}', 'Return', document.getElementById('chargeDecisionNote').value)">
                  <i data-lucide="rotate-ccw"></i> Return for Clarification
                </button>
              </div>
            </div>
          ` : `
            <div style="padding:10px 12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:6px; font-size:12px; color:#4B5563;">
              Status: <strong>${this._esc(active.status)}</strong>.
              ${active.status === "Awaiting Acceptance" ? `Switch Active Session above to Incoming Nurse (<strong>${this._esc(active.incomingNurseName)}</strong>) to review, clarify, or accept.` : ""}
              ${active.status === "Clarification Required" ? `Switch Active Session above to Outgoing Nurse (<strong>${this._esc(active.outgoingNurseName)}</strong>) to respond.` : ""}
              ${active.status === "Awaiting Charge Nurse Review" ? `Switch Active Session above to Charge Nurse (<strong>${this._esc(active.chargeNurseName)}</strong>) for required approval.` : ""}
            </div>
          `}
        </div>
      </div>
    `;
  },

  openReview(handoverId) {
    this._activeReviewId = handoverId;
    this.refreshUI();
  },

  handleAcceptClick(handoverId) {
    const reviewedConfirmed = Boolean(document.getElementById("ackCheckPatients")?.checked);
    const criticalAcknowledged = Boolean(document.getElementById("ackCheckCritical")?.checked);
    const tasksAcknowledged = Boolean(document.getElementById("ackCheckTasks")?.checked);
    const res = this.acceptHandoverWithAck(handoverId, { reviewedConfirmed, criticalAcknowledged, tasksAcknowledged });
    if (!res.ok && window.App && App.showToast) {
      App.showToast("Acknowledgement Required", res.error, "error");
    }
  },

  // =========================================================================
  // TAB 3: HANDOVER HISTORY & AUDIT LOG
  // =========================================================================
  _renderHistoryTab(body) {
    const st = this.getState();
    const list = st.handovers.filter(h =>
      this._historyFilterStatus === "All" || h.status === this._historyFilterStatus
    );
    const detail = (this._activeHistoryDetailId && list.find(h => h.id === this._activeHistoryDetailId)) || list[0] || null;

    body.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px; flex-wrap:wrap;">
        <div style="display:flex; gap:8px; align-items:center;">
          <span style="font-size:12px; font-weight:600; color:#4B5563;">Filter Status:</span>
          <select class="form-control" style="width:auto; height:34px; font-size:12.5px;" onchange="ShiftHandoverModule._historyFilterStatus=this.value; ShiftHandoverModule.refreshUI();">
            <option value="All" ${this._historyFilterStatus === "All" ? "selected" : ""}>All Statuses (${st.handovers.length})</option>
            ${this.STATUSES.map(s => `<option value="${this._esc(s)}" ${this._historyFilterStatus === s ? "selected" : ""}>${this._esc(s)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="history"></i> Handover Audit Registry (${list.length})</div></div>
        <div class="portal-card-body p-0">
          <table class="portal-table">
            <thead>
              <tr><th>ID</th><th>Ward &amp; Shift</th><th>Outgoing &rarr; Incoming</th><th>Charge Review</th><th>Status</th><th class="text-right">Audit Trail</th></tr>
            </thead>
            <tbody>
              ${list.map(h => `
                <tr style="${detail && detail.id === h.id ? "background:#F3F4F6;" : ""}">
                  <td class="font-mono"><strong>${this._esc(h.id)}</strong><div class="secondary-info">${this._esc(h.createdAt)}</div></td>
                  <td>${this._esc(h.ward)}<div class="secondary-info">${this._esc(h.fromShift)} &rarr; ${this._esc(h.toShift)}</div></td>
                  <td>${this._esc(h.outgoingNurseName)} &rarr; <strong>${this._esc(h.incomingNurseName || "Unassigned")}</strong></td>
                  <td>${h.chargeNurseReview && h.chargeNurseReview.decision ? this._esc(`${h.chargeNurseReview.decision} (${h.chargeNurseReview.reviewedByName})`) : "Pending / N/A"}</td>
                  <td>${this._renderStatusPill(h.status)}</td>
                  <td class="text-right"><button type="button" class="btn btn-sm btn-secondary" onclick="ShiftHandoverModule._activeHistoryDetailId='${this._esc(h.id)}'; ShiftHandoverModule.refreshUI();">View Log</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${detail ? `
        <div class="portal-card">
          <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="file-text"></i> Audit Log — ${this._esc(detail.id)} (${this._esc(detail.status)})</div></div>
          <div class="portal-card-body" style="padding:12px 16px; font-size:12px;">
            ${detail.acknowledgement ? `<div style="margin-bottom:8px; padding:8px 10px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px;"><strong>Incoming Acknowledgement:</strong> ${this._esc(detail.acknowledgement.receivingNurseName)} (${this._esc(detail.acknowledgement.receivingNurseId)}) at ${this._esc(detail.acknowledgement.acknowledgedAt)} &bull; Reviewed ${detail.acknowledgement.reviewedPatientIds.length} patient(s) &bull; Critical &amp; Task Awareness Confirmed</div>` : ""}
            ${(detail.auditLog || []).map(a => `
              <div style="padding:5px 0; border-bottom:1px dashed #E5E7EB;">
                <span class="font-mono" style="color:#6B7280;">${this._esc(a.at)}</span> &bull;
                <strong>${this._esc(a.actor)}</strong> &mdash; <strong>${this._esc(a.action)}:</strong> ${this._esc(a.detail)}
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    `;
  }
};

window.ShiftHandoverModule = ShiftHandoverModule;
