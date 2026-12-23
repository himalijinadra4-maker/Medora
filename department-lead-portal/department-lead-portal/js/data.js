/**
 * DATA.JS — DEPARTMENT LEAD PORTAL DATA STORE & SETTINGS
 * Scoped to a single hospital (Medora Hospital) and assigned department.
 */

const STORAGE_KEY = "medora_dept_lead_portal_v1";

const DEFAULT_PORTAL_DATA = {
  hospital: "Medora Hospital",
  leadProfile: {
    id: "DLEAD-2041",
    name: "Dr. Dev Patel",
    role: "Department Lead",
    designation: "Department Lead — Cardiology",
    department: "Cardiology & Telemetry Unit",
    hospital: "Medora Hospital",
    email: "d.patel@medora.health",
    phone: "+1 (555) 234-4812",
    assignedShifts: "08:00 AM – 04:00 PM (Day Lead Shift, Mon–Fri)",
    reportingAuthority: "Dr. Samuel Mensah (Medical Director)",
    qualifications: "MD, FACC — Clinical Department Leadership",
    status: "Active & Verified",
    photo: ""
  },
  settings: {
    notifCriticalSafety: true,
    notifTaskAssignments: true,
    notifOverdueTasks: true,
    notifScheduleChanges: true,
    notifLeaveUpdates: true,
    notifResourceAvailability: true,
    notifClinicChanges: true,
    notifIncidentUpdates: true,
    notifSupportTickets: true,
    preferredLanguage: "English (US)",
    timeFormat: "12-hour",
    dateFormat: "MM/DD/YYYY",
    displayDensity: "Comfortable",
    sessionTimeout: "30",
    mfaEnforced: true,
    passwordLastChanged: "14 days ago (Verified Secure)"
  },
  notifications: [
    {
      id: "NOTIF-DL-01",
      title: "Mandatory MFA Active",
      message: "Two-factor OTP verification is enforced for all Department Lead sessions.",
      time: "Today",
      read: false,
      type: "security"
    },
    {
      id: "NOTIF-DL-02",
      title: "Department Scope Verified",
      message: "Workspace scoped to Cardiology & Telemetry Unit at Medora Hospital.",
      time: "Today",
      read: false,
      type: "system"
    }
  ],
  supportTickets: [
    {
      id: "TKT-DL-101",
      category: "Scheduling issues",
      relatedModule: "Resources & Schedule",
      subject: "Clarification on Cardiology OPD Room 1 maintenance window",
      description: "Requesting confirmation on whether OPD-201 cleaning slot is fixed at 13:00 daily.",
      priority: "Normal",
      status: "Resolved",
      attachmentName: "",
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      messages: [
        {
          time: new Date(Date.now() - 86400000 * 2).toISOString(),
          sender: "Dr. Dev Patel (DLEAD-2041)",
          role: "Department Lead",
          text: "Requesting confirmation on whether OPD-201 cleaning slot is fixed at 13:00 daily."
        },
        {
          time: new Date(Date.now() - 86400000).toISOString(),
          sender: "Medora IT & Facility Support",
          role: "Support",
          text: "Confirmed. Daily sanitization for OPD-201 is scheduled 13:00–13:30. Please keep afternoon clinics starting from 13:30."
        }
      ],
      history: [
        { time: new Date(Date.now() - 86400000 * 2).toISOString(), status: "Open", note: "Ticket submitted by Dr. Dev Patel" },
        { time: new Date(Date.now() - 86400000 * 1.5).toISOString(), status: "In Progress", note: "Assigned to Facility Operations Desk" },
        { time: new Date(Date.now() - 86400000).toISOString(), status: "Resolved", note: "Response provided by Support" }
      ]
    }
  ],
  authEvents: []
};

const DataStore = {
  _cache: null,

  get() {
    if (this._cache) return this._cache;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this._cache = this._mergeDefaults(parsed);
        return this._cache;
      }
    } catch (e) {
      console.warn("Failed to parse portal data:", e);
    }
    this._cache = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA));
    this.save();
    return this._cache;
  },

  _mergeDefaults(parsed) {
    const base = JSON.parse(JSON.stringify(DEFAULT_PORTAL_DATA));
    return {
      hospital: base.hospital,
      leadProfile: Object.assign({}, base.leadProfile, parsed.leadProfile || {}, {
        // Role, Designation, Department, Hospital, Assigned Shifts & Reporting Authority remain read-only / HR-synced
        id: base.leadProfile.id,
        role: base.leadProfile.role,
        designation: base.leadProfile.designation,
        department: base.leadProfile.department,
        hospital: base.hospital,
        assignedShifts: base.leadProfile.assignedShifts,
        reportingAuthority: base.leadProfile.reportingAuthority
      }),
      settings: Object.assign({}, base.settings, parsed.settings || {}, {
        mfaEnforced: true,
        notifCriticalSafety: true // Critical safety notifications cannot be disabled
      }),
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : base.supportTickets,
      personalLeaveBalances: parsed.personalLeaveBalances || null,
      personalLeaves: Array.isArray(parsed.personalLeaves) ? parsed.personalLeaves : null,
      authEvents: Array.isArray(parsed.authEvents) ? parsed.authEvents : []
    };
  },

  save() {
    if (!this._cache) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this._cache));
    } catch (e) {
      console.warn("Failed to save portal data:", e);
    }
  },

  getActiveHospital() {
    return this.get().hospital || "Medora Hospital";
  },

  getAssignedDepartment() {
    return this.get().leadProfile.department;
  },

  getProfile() {
    return this.get().leadProfile;
  },

  updateProfile(updates) {
    const data = this.get();
    // Enforce read-only HR-synced fields
    const safeUpdates = Object.assign({}, updates);
    delete safeUpdates.id;
    delete safeUpdates.role;
    delete safeUpdates.designation;
    delete safeUpdates.department;
    delete safeUpdates.hospital;
    delete safeUpdates.assignedShifts;
    delete safeUpdates.reportingAuthority;
    data.leadProfile = Object.assign({}, data.leadProfile, safeUpdates);
    this.save();
    return data.leadProfile;
  },

  getSettings() {
    return this.get().settings;
  },

  updateSettings(updates) {
    const data = this.get();
    const safeUpdates = Object.assign({}, updates);
    safeUpdates.mfaEnforced = true;
    safeUpdates.notifCriticalSafety = true;
    data.settings = Object.assign({}, data.settings, safeUpdates);
    this.save();
    return data.settings;
  },

  getSupportTickets() {
    return this.get().supportTickets || [];
  },

  createSupportTicket(payload) {
    const data = this.get();
    const prof = data.leadProfile;
    const id = "TKT-DL-" + String(101 + (data.supportTickets || []).length);
    const nowIso = new Date().toISOString();
    const ticket = {
      id,
      category: payload.category,
      relatedModule: payload.relatedModule,
      subject: payload.subject,
      description: payload.description,
      priority: payload.priority || "Normal",
      status: "Open",
      attachmentName: payload.attachmentName || "",
      createdAt: nowIso,
      messages: [
        {
          time: nowIso,
          sender: `${prof.name} (${prof.id})`,
          role: "Department Lead",
          text: payload.description
        },
        {
          time: new Date(Date.now() + 2000).toISOString(),
          sender: "Medora Support Desk (Automated)",
          role: "Support",
          text: `Ticket ${id} has been received and routed for ${payload.category}. A support specialist will respond shortly.`
        }
      ],
      history: [
        { time: nowIso, status: "Open", note: `Ticket created by ${prof.name} (${prof.id})` }
      ]
    };
    data.supportTickets.unshift(ticket);
    this.save();
    return ticket;
  },

  replyToSupportTicket(ticketId, messageText) {
    const data = this.get();
    const t = (data.supportTickets || []).find(x => x.id === ticketId);
    if (!t || !String(messageText || "").trim()) return null;
    const prof = data.leadProfile;
    const nowIso = new Date().toISOString();
    t.messages.push({
      time: nowIso,
      sender: `${prof.name} (${prof.id})`,
      role: "Department Lead",
      text: messageText.trim()
    });
    if (t.status === "Awaiting Response") {
      t.status = "In Progress";
    }
    t.history.push({ time: nowIso, status: t.status, note: "Reply added by Department Lead" });
    this.save();
    return t;
  },

  reopenSupportTicket(ticketId) {
    const data = this.get();
    const t = (data.supportTickets || []).find(x => x.id === ticketId);
    if (!t || !["Resolved", "Closed"].includes(t.status)) return null;
    const nowIso = new Date().toISOString();
    t.status = "Open";
    t.history.push({ time: nowIso, status: "Open", note: `Reopened by ${data.leadProfile.name}` });
    this.save();
    return t;
  },

  /* ========================================================================
     PERSONAL LEAVE MANAGEMENT (SEPARATE FROM DEPARTMENT STAFF LEAVES)
     ======================================================================== */
  getPersonalLeaveData() {
    const data = this.get();
    let dirty = false;
    const today = new Date();
    const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const addDays = (n) => { const x = new Date(today); x.setDate(x.getDate() + n); return toIso(x); };

    if (!data.personalLeaveBalances) {
      data.personalLeaveBalances = {
        annual: { total: 20, used: 4, remaining: 16 },
        sick: { total: 10, used: 1, remaining: 9 },
        casual: { total: 6, used: 1, remaining: 5 }
      };
      dirty = true;
    }

    if (!data.personalLeaves) {
      data.personalLeaves = [
        {
          id: "PLV-2026-02",
          type: "Annual Leave",
          fromDate: addDays(6),
          toDate: addDays(7),
          session: "Full Day",
          days: 2,
          reason: "Personal family commitment; Charge Nurse briefed on telemetry coverage.",
          attachmentName: "",
          status: "Pending",
          appliedOn: toIso(today),
          approverNote: "Awaiting HR & Medical Director approval"
        },
        {
          id: "PLV-2026-01",
          type: "Sick Leave",
          fromDate: addDays(-10),
          toDate: addDays(-10),
          session: "Full Day",
          days: 1,
          reason: "Medical rest (HR verified).",
          attachmentName: "medical_note.pdf",
          status: "Approved",
          appliedOn: addDays(-11),
          approverNote: "Approved by HR Administration"
        },
        {
          id: "PLV-2026-00",
          type: "Casual Leave",
          fromDate: addDays(-22),
          toDate: addDays(-22),
          session: "Full Day",
          days: 1,
          reason: "Personal errand.",
          attachmentName: "",
          status: "Rejected",
          appliedOn: addDays(-24),
          approverNote: "Declined by HR due to accreditation audit week"
        }
      ];
      dirty = true;
    }

    if (dirty) this.save();
    return {
      balances: data.personalLeaveBalances,
      requests: data.personalLeaves
    };
  },

  applyPersonalLeave({ type, fromDate, toDate, session, days, reason, attachmentName }) {
    const ld = this.getPersonalLeaveData();
    const today = new Date().toISOString().slice(0, 10);
    const id = "PLV-" + new Date().getFullYear() + "-" + String(ld.requests.length + 1).padStart(2, "0");
    const req = {
      id,
      type,
      fromDate,
      toDate,
      session,
      days,
      reason,
      attachmentName: attachmentName || "",
      status: "Pending",
      appliedOn: today,
      approverNote: "Submitted to HR Administration (Department Leads cannot approve own leave)"
    };
    ld.requests.unshift(req);
    this.save();
    return req;
  },

  cancelPersonalLeave(leaveId) {
    const ld = this.getPersonalLeaveData();
    const req = ld.requests.find(r => r.id === leaveId);
    if (!req || req.status !== "Pending") return null;
    req.status = "Cancelled";
    req.approverNote = "Cancelled by applicant";
    this.save();
    return req;
  },

  /* ========================================================================
     PERSONAL SHIFTS (SYNCED WITH HR ROSTER & APPROVED PERSONAL LEAVE)
     ======================================================================== */
  getPersonalShifts(daysBack = 14, daysAhead = 21) {
    const prof = this.getProfile();
    const dept = prof.department;
    const ld = this.getPersonalLeaveData();
    const approvedLeaves = ld.requests.filter(r => r.status === "Approved");
    const today = new Date();
    const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const todayIso = toIso(today);

    const shifts = [];
    for (let offset = -daysBack; offset <= daysAhead; offset++) {
      const dt = new Date(today);
      dt.setDate(dt.getDate() + offset);
      const iso = toIso(dt);
      const dayOfWeek = dt.getDay(); // 0=Sun, 6=Sat

      const leave = approvedLeaves.find(lv => iso >= lv.fromDate && iso <= lv.toDate);
      if (leave) {
        shifts.push({
          date: iso,
          shiftName: leave.type,
          startTime: "—",
          endTime: "—",
          department: dept,
          area: "All Department Areas",
          responsibilities: `Approved Leave (${leave.id})`,
          status: "Approved Leave",
          kind: "leave"
        });
        continue;
      }

      if (dayOfWeek === 0 || dayOfWeek === 6) {
        shifts.push({
          date: iso,
          shiftName: "Weekly Off",
          startTime: "—",
          endTime: "—",
          department: dept,
          area: "—",
          responsibilities: "Scheduled Weekly Off",
          status: "Weekly Off",
          kind: "off"
        });
        continue;
      }

      // Check if SharedService has a roster entry for this lead ID, otherwise use HR-assigned Day Lead Shift
      let shiftName = "Day Lead Shift";
      let startTime = "08:00 AM";
      let endTime = "04:00 PM";
      let area = "Cardiology & Telemetry Unit (All Areas)";
      let responsibilities = "Department Supervision, Roster Oversight & Clinical Escalations";

      if (window.SharedService) {
        const cell = SharedService.getRosterCell(prof.id, iso);
        if (cell && cell.shift && cell.shift !== "Unassigned") {
          shiftName = cell.shift;
          const hrS = SharedService.HR_SHIFTS.find(s => s.id === cell.shift);
          if (hrS && hrS.timing.includes("–")) {
            const parts = hrS.timing.split("–").map(x => x.trim());
            startTime = parts[0] || startTime;
            endTime = parts[1] || endTime;
          }
          if (cell.area) area = cell.area;
          if (cell.responsibility) responsibilities = cell.responsibility;
        }
      }

      shifts.push({
        date: iso,
        shiftName,
        startTime,
        endTime,
        department: dept,
        area,
        responsibilities,
        status: iso < todayIso ? "Completed" : iso === todayIso ? "Active Today" : "Scheduled",
        kind: "shift"
      });
    }
    return shifts;
  },

  getNotifications() {
    return this.get().notifications || [];
  },

  markAllNotificationsRead() {
    const data = this.get();
    data.notifications.forEach(n => { n.read = true; });
    this.save();
  },

  /**
   * Records authentication & security events without storing passwords or OTPs.
   */
  recordAuthEvent(eventType, detail, outcome = "Success") {
    const data = this.get();
    const entry = {
      id: "EVT-" + Date.now().toString(36).toUpperCase(),
      timestamp: new Date().toISOString(),
      eventType: String(eventType || "AUTH_EVENT"),
      detail: String(detail || ""),
      outcome: String(outcome || "Success"),
      department: data.leadProfile.department,
      hospital: data.hospital
    };
    data.authEvents.unshift(entry);
    if (data.authEvents.length > 50) {
      data.authEvents = data.authEvents.slice(0, 50);
    }
    this.save();
    return entry;
  },

  getAuthEvents() {
    return this.get().authEvents || [];
  }
};

window.DataStore = DataStore;
