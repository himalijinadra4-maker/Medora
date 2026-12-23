/**
 * SHARED-SERVICE.JS — CENTRALIZED MOCK DATA & CROSS-PORTAL SYNC SERVICE
 * Department Lead Portal — Medora Hospital Management System
 *
 * Simulates shared data connections between:
 * - HR Portal (employees, shift catalog, scheduling rules, leave records)
 * - Reception / Clinical Portals (patient queue)
 * - Bed Management (ward-wise bed availability & occupancy)
 * - Staff Portals (published duty rosters & assignments)
 */

const SharedService = {
  STORAGE_KEY: "medora_dl_shared_operations_v1",
  PUBLISHED_ROSTER_KEY: "medora_published_staff_schedules_v1",
  STAFF_ROSTER_PREFIX: "medora_my_duty_roster_v2_",
  _cache: null,

  HR_SHIFTS: [
    { id: "Morning", label: "Morning", timing: "07:00 AM – 03:30 PM", hours: 8.5 },
    { id: "Evening", label: "Evening", timing: "03:00 PM – 11:30 PM", hours: 8.5 },
    { id: "Night", label: "Night", timing: "11:00 PM – 07:00 AM", hours: 8.0 },
    { id: "General", label: "General", timing: "08:00 AM – 05:00 PM", hours: 9.0 },
    { id: "Weekly Off", label: "Weekly Off", timing: "Off Duty", hours: 0 },
    { id: "Leave", label: "Leave", timing: "Approved Leave", hours: 0 },
    { id: "Unassigned", label: "Unassigned", timing: "—", hours: 0 }
  ],

  HR_RULES: {
    maxConsecutiveWorkingDays: 6,
    preventNightToMorning: true,
    preventOverlappingShifts: true,
    blockInactiveEmployees: true,
    blockApprovedLeaveAssignments: true
  },

  DEPARTMENT_AREAS: [
    "CCU Ward A",
    "Telemetry Bay 1",
    "Telemetry Bay 2",
    "Cardiology OPD",
    "Step-Down Unit",
    "Cath Lab Prep"
  ],

  DUTY_RESPONSIBILITIES: [
    "Ward Charge & Triage Supervision",
    "Telemetry & Continuous ECG Monitoring",
    "OPD Cardiology Consultation",
    "Medication & IV Administration",
    "Cath Lab Pre/Post-Op Care",
    "Bedside Nursing & Vitals Rounds",
    "Diagnostic Stress & Echo Support"
  ],

  todayIso() {
    const d = new Date();
    return this.toIso(d);
  },

  toIso(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  },

  addDays(isoDate, delta) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + delta);
    return this.toIso(dt);
  },

  getWeekStart(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const day = dt.getDay(); // 0=Sun..6=Sat
    const diff = day === 0 ? -6 : 1 - day; // Monday start
    dt.setDate(dt.getDate() + diff);
    return this.toIso(dt);
  },

  getWeekDates(weekStartIso) {
    const arr = [];
    for (let i = 0; i < 7; i++) {
      arr.push(this.addDays(weekStartIso, i));
    }
    return arr;
  },

  formatShortDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  },

  getInitialSeed() {
    const dept = DataStore.getAssignedDepartment();
    const hosp = DataStore.getActiveHospital();
    const today = this.todayIso();
    const weekStart = this.getWeekStart(today);
    const weekDates = this.getWeekDates(weekStart);

    const employees = [
      {
        id: "EMP-C-101",
        name: "Dr. Priya Sharma",
        designation: "Senior Cardiologist",
        department: dept,
        hospital: hosp,
        assignedArea: "Cardiology OPD",
        currentShift: "General",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1011",
        email: "p.sharma@medora.health",
        reportingPerson: "Dr. Dev Patel"
      },
      {
        id: "EMP-C-102",
        name: "Dr. Marcus Vance",
        designation: "Attending Cardiologist",
        department: dept,
        hospital: hosp,
        assignedArea: "CCU Ward A",
        currentShift: "Morning",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1012",
        email: "m.vance@medora.health",
        reportingPerson: "Dr. Dev Patel"
      },
      {
        id: "EMP-C-103",
        name: "Sarah Jenkins",
        designation: "Charge Nurse",
        department: dept,
        hospital: hosp,
        assignedArea: "CCU Ward A",
        currentShift: "Morning",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1013",
        email: "s.jenkins@medora.health",
        reportingPerson: "Dr. Dev Patel"
      },
      {
        id: "EMP-C-104",
        name: "David Mensah",
        designation: "Telemetry RN",
        department: dept,
        hospital: hosp,
        assignedArea: "Telemetry Bay 1",
        currentShift: "Morning",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1014",
        email: "d.mensah@medora.health",
        reportingPerson: "Sarah Jenkins"
      },
      {
        id: "EMP-C-105",
        name: "Elena Rostova",
        designation: "CCU Staff Nurse",
        department: dept,
        hospital: hosp,
        assignedArea: "Step-Down Unit",
        currentShift: "Evening",
        availability: "Available",
        active: true,
        phone: "+1 (555) 234-1015",
        email: "e.rostova@medora.health",
        reportingPerson: "Sarah Jenkins"
      },
      {
        id: "EMP-C-106",
        name: "James Okafor",
        designation: "Cardiac Technician",
        department: dept,
        hospital: hosp,
        assignedArea: "Cath Lab Prep",
        currentShift: "Morning",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1016",
        email: "j.okafor@medora.health",
        reportingPerson: "Dr. Dev Patel"
      },
      {
        id: "EMP-C-107",
        name: "Anita Desai",
        designation: "Staff Nurse",
        department: dept,
        hospital: hosp,
        assignedArea: "Telemetry Bay 2",
        currentShift: "Night",
        availability: "On Leave",
        active: true,
        phone: "+1 (555) 234-1017",
        email: "a.desai@medora.health",
        reportingPerson: "Sarah Jenkins"
      },
      {
        id: "EMP-C-108",
        name: "Robert Kim",
        designation: "Ward Coordinator",
        department: dept,
        hospital: hosp,
        assignedArea: "Cardiology OPD",
        currentShift: "General",
        availability: "On Duty",
        active: true,
        phone: "+1 (555) 234-1018",
        email: "r.kim@medora.health",
        reportingPerson: "Dr. Dev Patel"
      },
      {
        id: "EMP-C-109",
        name: "Priya Nair",
        designation: "Telemetry RN",
        department: dept,
        hospital: hosp,
        assignedArea: "Telemetry Bay 2",
        currentShift: "Evening",
        availability: "Available",
        active: true,
        phone: "+1 (555) 234-1019",
        email: "p.nair@medora.health",
        reportingPerson: "Sarah Jenkins"
      },
      {
        id: "EMP-C-110",
        name: "Carlos Mendez",
        designation: "Patient Care Technician",
        department: dept,
        hospital: hosp,
        assignedArea: "Step-Down Unit",
        currentShift: "Unassigned",
        availability: "Inactive",
        active: false,
        phone: "+1 (555) 234-1020",
        email: "c.mendez@medora.health",
        reportingPerson: "Sarah Jenkins"
      }
    ];

    const leaves = [
      {
        id: "LV-2026-01",
        employeeId: "EMP-C-107",
        staffName: "Anita Desai",
        designation: "Staff Nurse",
        department: dept,
        leaveType: "Sick Leave",
        fromDate: today,
        toDate: this.addDays(today, 2),
        totalDays: 3,
        status: "Approved",
        reason: "Medical recovery (HR verified)",
        replacementStaffId: "",
        replacementStaffName: ""
      },
      {
        id: "LV-2026-02",
        employeeId: "EMP-C-105",
        staffName: "Elena Rostova",
        designation: "CCU Staff Nurse",
        department: dept,
        leaveType: "Annual Leave",
        fromDate: this.addDays(today, 4),
        toDate: this.addDays(today, 5),
        totalDays: 2,
        status: "Pending",
        reason: "Family travel",
        replacementStaffId: "",
        replacementStaffName: ""
      },
      {
        id: "LV-2026-03",
        employeeId: "EMP-C-104",
        staffName: "David Mensah",
        designation: "Telemetry RN",
        department: dept,
        leaveType: "Casual Leave",
        fromDate: this.addDays(today, -5),
        toDate: this.addDays(today, -5),
        totalDays: 1,
        status: "Rejected",
        reason: "Insufficient ward coverage",
        replacementStaffId: "",
        replacementStaffName: ""
      },
      {
        id: "LV-2026-04",
        employeeId: "EMP-C-109",
        staffName: "Priya Nair",
        designation: "Telemetry RN",
        department: dept,
        leaveType: "Casual Leave",
        fromDate: this.addDays(today, 7),
        toDate: this.addDays(today, 7),
        totalDays: 1,
        status: "Cancelled",
        reason: "Withdrawn by employee",
        replacementStaffId: "",
        replacementStaffName: ""
      }
    ];

    // Seed weekly roster around current week
    const roster = {};
    const defaultShifts = {
      "EMP-C-101": ["General", "General", "General", "General", "General", "Weekly Off", "Weekly Off"],
      "EMP-C-102": ["Morning", "Morning", "Morning", "Morning", "Morning", "Weekly Off", "Weekly Off"],
      "EMP-C-103": ["Morning", "Morning", "Morning", "Weekly Off", "Morning", "Morning", "Morning"],
      "EMP-C-104": ["Morning", "Morning", "Weekly Off", "Morning", "Morning", "Morning", "Morning"],
      "EMP-C-105": ["Evening", "Evening", "Evening", "Evening", "Weekly Off", "Evening", "Evening"],
      "EMP-C-106": ["Morning", "Morning", "Morning", "Morning", "Morning", "Weekly Off", "Weekly Off"],
      "EMP-C-107": ["Night", "Night", "Night", "Night", "Weekly Off", "Night", "Night"],
      "EMP-C-108": ["General", "General", "General", "General", "General", "Weekly Off", "Weekly Off"],
      "EMP-C-109": ["Evening", "Weekly Off", "Evening", "Evening", "Evening", "Evening", "Evening"],
      "EMP-C-110": ["Unassigned", "Unassigned", "Unassigned", "Unassigned", "Unassigned", "Unassigned", "Unassigned"]
    };

    weekDates.forEach((iso, idx) => {
      roster[iso] = {};
      employees.forEach(emp => {
        const shift = (defaultShifts[emp.id] && defaultShifts[emp.id][idx]) || "Unassigned";
        roster[iso][emp.id] = {
          shift,
          area: emp.assignedArea,
          responsibility: shift === "Weekly Off" || shift === "Unassigned" ? "" : "Routine Department Duty",
          reportingPerson: emp.reportingPerson,
          instructions: "",
          status: "Published",
          updatedBy: "HR / Dept Lead",
          updatedAt: new Date().toISOString()
        };
      });
    });

    const patientQueue = [
      {
        token: "C-101",
        patientName: "Arthur Pendelton",
        assignedDoctor: "Dr. Priya Sharma",
        waitingMinutes: 42,
        priority: "Urgent",
        status: "Delayed",
        department: dept
      },
      {
        token: "C-102",
        patientName: "Maria Gonzalez",
        assignedDoctor: "Dr. Marcus Vance",
        waitingMinutes: 15,
        priority: "Emergency",
        status: "Waiting",
        department: dept
      },
      {
        token: "C-103",
        patientName: "Samuel Osei",
        assignedDoctor: "Dr. Priya Sharma",
        waitingMinutes: 18,
        priority: "Normal",
        status: "Waiting",
        department: dept
      },
      {
        token: "C-104",
        patientName: "Linda Chen",
        assignedDoctor: "Dr. Marcus Vance",
        waitingMinutes: 8,
        priority: "Normal",
        status: "In Consultation",
        department: dept
      },
      {
        token: "C-105",
        patientName: "George Whitaker",
        assignedDoctor: "Dr. Priya Sharma",
        waitingMinutes: 34,
        priority: "Urgent",
        status: "Delayed",
        department: dept
      }
    ];

    const yesterday = this.addDays(today, -1);
    const tomorrow = this.addDays(today, 1);

    const tasks = [
      {
        id: "TSK-DL-01",
        taskName: "Assign replacement for Night Telemetry Bay 2",
        category: "Staffing & Coverage",
        description: "Coordinate night coverage for Telemetry Bay 2 following approved sick leave.",
        assignedStaffId: "EMP-C-103",
        assignedStaff: "Sarah Jenkins",
        assignedBy: "Dr. Dev Patel (DLEAD-2041)",
        relatedPatient: "",
        consentRestricted: false,
        wardArea: "Telemetry Bay 2",
        dueDate: today,
        dueTime: "14:00",
        dueIso: `${today}T14:00`,
        instructions: "Confirm replacement nurse handoff before 19:00.",
        priority: "Urgent",
        status: "Assigned",
        escalated: false,
        escalationRecipient: "",
        escalationReason: "",
        escalationPriority: "",
        escalationFollowUp: "",
        progressUpdates: [{ time: "09:15 AM", author: "Dr. Dev Patel", note: "Task assigned to Charge Nurse." }],
        comments: [],
        timeline: [{ time: new Date(Date.now() - 7200000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Task Assigned to Sarah Jenkins" }],
        completedAt: "",
        completedBy: ""
      },
      {
        id: "TSK-DL-02",
        taskName: "Telemetry lead calibration & bedside check",
        category: "Equipment & Safety",
        description: "Verify bedside telemetry leads and battery levels across Telemetry Bay 1.",
        assignedStaffId: "EMP-C-104",
        assignedStaff: "David Mensah",
        assignedBy: "Dr. Dev Patel (DLEAD-2041)",
        relatedPatient: "",
        consentRestricted: false,
        wardArea: "Telemetry Bay 1",
        dueDate: yesterday,
        dueTime: "11:30",
        dueIso: `${yesterday}T11:30`,
        instructions: "Log calibration status for all 8 telemetry monitors.",
        priority: "High",
        status: "In Progress",
        escalated: false,
        escalationRecipient: "",
        escalationReason: "",
        escalationPriority: "",
        escalationFollowUp: "",
        progressUpdates: [{ time: "10:40 AM", author: "David Mensah", note: "6 of 8 bedside monitors verified." }],
        comments: [],
        timeline: [{ time: new Date(Date.now() - 86400000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Task Assigned to David Mensah" }],
        completedAt: "",
        completedBy: ""
      },
      {
        id: "TSK-DL-03",
        taskName: "Cath Lab pre-op readiness verification",
        category: "Clinical Operations",
        description: "Confirm pre-procedure checklist and room readiness for afternoon schedule.",
        assignedStaffId: "EMP-C-106",
        assignedStaff: "James Okafor",
        assignedBy: "Dr. Dev Patel (DLEAD-2041)",
        relatedPatient: "Arthur Pendelton (C-101)",
        consentRestricted: false,
        wardArea: "Cath Lab Prep",
        dueDate: today,
        dueTime: "15:00",
        dueIso: `${today}T15:00`,
        instructions: "Coordinate with attending cardiologist.",
        priority: "Normal",
        status: "In Progress",
        escalated: false,
        escalationRecipient: "",
        escalationReason: "",
        escalationPriority: "",
        escalationFollowUp: "",
        progressUpdates: [],
        comments: [],
        timeline: [{ time: new Date(Date.now() - 5400000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Task Assigned to James Okafor" }],
        completedAt: "",
        completedBy: ""
      },
      {
        id: "TSK-DL-04",
        taskName: "Morning CCU handover sign-off",
        category: "Clinical Operations",
        description: "Complete morning shift handover sign-off for CCU Ward A.",
        assignedStaffId: "EMP-C-102",
        assignedStaff: "Dr. Marcus Vance",
        assignedBy: "Dr. Dev Patel (DLEAD-2041)",
        relatedPatient: "",
        consentRestricted: false,
        wardArea: "CCU Ward A",
        dueDate: today,
        dueTime: "09:30",
        dueIso: `${today}T09:30`,
        instructions: "Review overnight telemetry alerts.",
        priority: "Normal",
        status: "Completed",
        escalated: false,
        escalationRecipient: "",
        escalationReason: "",
        escalationPriority: "",
        escalationFollowUp: "",
        progressUpdates: [{ time: "09:20 AM", author: "Dr. Marcus Vance", note: "Handover signed off." }],
        comments: [],
        timeline: [
          { time: new Date(Date.now() - 14400000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Task Assigned to Dr. Marcus Vance" },
          { time: new Date(Date.now() - 10800000).toISOString(), actor: "Dr. Marcus Vance", action: "Marked Completed" }
        ],
        completedAt: new Date(Date.now() - 10800000).toISOString(),
        completedBy: "Dr. Marcus Vance"
      },
      {
        id: "TSK-DL-05",
        taskName: "OPD Cardiology triage backlog review",
        category: "Queue & Patient Flow",
        description: "Coordinate with reception on delayed cardiology OPD tokens.",
        assignedStaffId: "EMP-C-108",
        assignedStaff: "Robert Kim",
        assignedBy: "Dr. Dev Patel (DLEAD-2041)",
        relatedPatient: "",
        consentRestricted: false,
        wardArea: "Cardiology OPD",
        dueDate: today,
        dueTime: "16:30",
        dueIso: `${today}T16:30`,
        instructions: "Update waiting patients and prioritize urgent referrals.",
        priority: "High",
        status: "Assigned",
        escalated: true,
        escalationRecipient: "Medical Director",
        escalationReason: "High OPD wait time exceeding 30 minutes for urgent referrals.",
        escalationPriority: "High",
        escalationFollowUp: "Pending Medical Director review",
        progressUpdates: [],
        comments: [],
        timeline: [
          { time: new Date(Date.now() - 3600000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Task Assigned & Escalated to Medical Director" }
        ],
        completedAt: "",
        completedBy: ""
      }
    ];

    const rooms = [
      { id: "RM-CCU-101", roomNumber: "CCU-101", roomName: "Cardiac Care Consultation Suite", roomType: "Consultation Room", location: "Floor 3 • West Wing", status: "In Use", assignedStaff: "Dr. Marcus Vance", nextBooking: `${today} 14:00` },
      { id: "RM-OPD-201", roomNumber: "OPD-201", roomName: "Cardiology OPD Room 1", roomType: "OPD Clinic Room", location: "Floor 2 • Cardiology OPD", status: "Available", assignedStaff: "—", nextBooking: `${tomorrow} 09:00` },
      { id: "RM-TEL-301", roomNumber: "TEL-301", roomName: "Telemetry Diagnostic Bay", roomType: "Diagnostic Room", location: "Floor 3 • Telemetry Bay 1", status: "Reserved", assignedStaff: "David Mensah", nextBooking: `${today} 13:30` },
      { id: "RM-CATH-401", roomNumber: "CATH-401", roomName: "Cath Lab Prep Room", roomType: "Procedure Prep", location: "Floor 4 • Cath Wing", status: "Cleaning", assignedStaff: "—", nextBooking: `${today} 15:30` },
      { id: "RM-STEP-102", roomNumber: "STEP-102", roomName: "Step-Down Assessment Room", roomType: "Assessment Room", location: "Floor 3 • Step-Down Unit", status: "Under Maintenance", assignedStaff: "—", nextBooking: "Blocked" }
    ];

    const equipment = [
      { id: "EQ-CAR-01", name: "Portable 12-Lead ECG Machine", category: "Diagnostic", location: "Cardiology OPD", availability: "Available", assignedTo: "—", expectedReturn: "—" },
      { id: "EQ-CAR-02", name: "Biphasic Defibrillator Unit", category: "Emergency / Resuscitation", location: "CCU Ward A", availability: "In Use", assignedTo: "Sarah Jenkins", expectedReturn: `${today} 16:00` },
      { id: "EQ-CAR-03", name: "Wireless Telemetry Pack #4", category: "Monitoring", location: "Telemetry Bay 1", availability: "In Use", assignedTo: "David Mensah", expectedReturn: `${yesterday} 18:00` },
      { id: "EQ-CAR-04", name: "Mobile Echocardiogram Cart", category: "Imaging", location: "Step-Down Unit", availability: "Reserved", assignedTo: "Dr. Priya Sharma", expectedReturn: `${today} 17:00` },
      { id: "EQ-CAR-05", name: "Infusion Pump Bank (4-Channel)", category: "Critical Care", location: "CCU Ward A", availability: "Under Maintenance", assignedTo: "Biomedical", expectedReturn: `${tomorrow} 12:00` }
    ];

    const allocations = [
      {
        id: "ALC-101",
        resourceType: "Room",
        resourceId: "RM-CCU-101",
        resourceName: "CCU-101 • Cardiac Care Consultation Suite",
        assignedTo: "Dr. Marcus Vance",
        purpose: "Morning CCU Patient Rounds",
        startIso: `${today}T08:00`,
        endIso: `${today}T13:00`,
        location: "Floor 3 • West Wing",
        notes: "Active consultation block",
        status: "Active"
      },
      {
        id: "ALC-102",
        resourceType: "Equipment",
        resourceId: "EQ-CAR-03",
        resourceName: "EQ-CAR-03 • Wireless Telemetry Pack #4",
        assignedTo: "David Mensah",
        purpose: "Telemetry Bay 1 Continuous Monitoring",
        startIso: `${yesterday}T08:00`,
        endIso: `${yesterday}T18:00`,
        location: "Telemetry Bay 1",
        notes: "Overdue return — follow up with staff",
        status: "Active"
      }
    ];

    const clinicSchedules = [
      {
        id: "CLN-101",
        clinicName: "Cardiology Morning OPD",
        doctorId: "EMP-C-101",
        doctorName: "Dr. Priya Sharma",
        supportingStaffId: "EMP-C-108",
        supportingStaffName: "Robert Kim",
        roomId: "RM-OPD-201",
        roomName: "OPD-201 • Cardiology OPD Room 1",
        date: today,
        startTime: "09:00",
        endTime: "13:00",
        durationMins: 20,
        maxAppointments: 12,
        bookedAppointments: 9,
        requiredEquipmentId: "EQ-CAR-01",
        requiredEquipmentName: "Portable 12-Lead ECG Machine",
        notes: "Standard outpatient cardiology consults",
        status: "Scheduled"
      },
      {
        id: "CLN-102",
        clinicName: "Arrhythmia Follow-up Clinic",
        doctorId: "EMP-C-102",
        doctorName: "Dr. Marcus Vance",
        supportingStaffId: "EMP-C-104",
        supportingStaffName: "David Mensah",
        roomId: "RM-CCU-101",
        roomName: "CCU-101 • Cardiac Care Consultation Suite",
        date: tomorrow,
        startTime: "10:00",
        endTime: "13:00",
        durationMins: 30,
        maxAppointments: 6,
        bookedAppointments: 4,
        requiredEquipmentId: "EQ-CAR-04",
        requiredEquipmentName: "Mobile Echocardiogram Cart",
        notes: "Post-telemetry discharge follow-ups",
        status: "Scheduled"
      }
    ];

    const incidents = [
      {
        id: "INC-2026-01",
        incidentType: "Equipment failure",
        title: "Infusion Pump Channel 2 Alarm Fault",
        dateTime: `${today}T08:45`,
        location: "CCU Ward A • Bed 4",
        relatedPatient: "",
        staffInvolved: "Sarah Jenkins",
        description: "Channel 2 displayed intermittent occlusion alarm during routine saline infusion; unit swapped immediately with backup pump.",
        immediateAction: "Swapped unit with backup pump and tagged faulty pump for Biomedical inspection.",
        priority: "High",
        attachmentName: "pump_error_photo.jpg",
        reportedBy: "Dr. Dev Patel (DLEAD-2041)",
        reportedAt: new Date(Date.now() - 5400000).toISOString(),
        escalatedTo: "Biomedical / Maintenance",
        status: "Escalated",
        acknowledged: false,
        escalationDeadline: new Date(Date.now() + 3600000).toISOString(),
        followUps: [
          { time: new Date(Date.now() - 3600000).toISOString(), author: "Dr. Dev Patel (DLEAD-2041)", note: "Tagged unit EQ-CAR-05 as Under Maintenance and notified Biomedical." }
        ],
        timeline: [
          { time: new Date(Date.now() - 5400000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Incident Reported & Escalated to Biomedical / Maintenance" },
          { time: new Date(Date.now() - 3600000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Added follow-up note" }
        ],
        resolutionNotes: ""
      },
      {
        id: "INC-2026-02",
        incidentType: "Patient safety",
        title: "Delayed Telemetry Response Alert in Bay 2",
        dateTime: `${yesterday}T21:15`,
        location: "Telemetry Bay 2",
        relatedPatient: "Restricted (Consent Protected)",
        staffInvolved: "Anita Desai",
        description: "Telemetry lead detachment alert took 4 minutes to acknowledge during shift change.",
        immediateAction: "Patient assessed immediately; vitals stable, lead reattached.",
        priority: "Critical",
        attachmentName: "",
        reportedBy: "Dr. Dev Patel (DLEAD-2041)",
        reportedAt: new Date(Date.now() - 43200000).toISOString(),
        escalatedTo: "Clinical Safety / Compliance",
        status: "Acknowledged",
        acknowledged: true,
        escalationDeadline: new Date(Date.now() - 39600000).toISOString(),
        followUps: [
          { time: new Date(Date.now() - 36000000).toISOString(), author: "Clinical Safety Team", note: "Acknowledged. Reviewing shift-change coverage protocol." }
        ],
        timeline: [
          { time: new Date(Date.now() - 43200000).toISOString(), actor: "Dr. Dev Patel (DLEAD-2041)", action: "Critical Incident Reported — Immediate Escalation to Clinical Safety / Compliance" },
          { time: new Date(Date.now() - 36000000).toISOString(), actor: "Clinical Safety / Compliance", action: "Incident Acknowledged" }
        ],
        resolutionNotes: ""
      }
    ];

    const departmentHasBeds = true;
    const beds = [
      { ward: "CCU Ward A", total: 10, occupied: 8, available: 1, reserved: 1, cleaning: 0, maintenance: 0 },
      { ward: "Telemetry Bay 1", total: 8, occupied: 5, available: 2, reserved: 0, cleaning: 1, maintenance: 0 },
      { ward: "Step-Down Unit", total: 8, occupied: 4, available: 2, reserved: 1, cleaning: 0, maintenance: 1 }
    ];

    return {
      department: dept,
      hospital: hosp,
      departmentHasBeds,
      patientsHandledToday: 19,
      employees,
      leaves,
      roster,
      patientQueue,
      tasks,
      beds,
      rooms,
      equipment,
      allocations,
      allocationHistory: [],
      clinicSchedules,
      incidents,
      assignmentHistory: [
        {
          id: "HIS-01",
          timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
          operator: "Dr. Dev Patel (DLEAD-2041)",
          employeeId: "EMP-C-104",
          employeeName: "David Mensah",
          dateRange: today,
          previousAssignment: "Unassigned",
          updatedAssignment: "Morning Shift • Telemetry Bay 1",
          actionType: "Shift Allocation"
        }
      ],
      lastUpdated: new Date().toISOString()
    };
  },

  get() {
    if (this._cache) {
      this.syncTasksFromBridge();
      return this._cache;
    }
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const seed = this.getInitialSeed();
        // Backfill new collections if upgrading from earlier Phase 1 seed
        if (!Array.isArray(parsed.rooms)) parsed.rooms = seed.rooms;
        if (!Array.isArray(parsed.equipment)) parsed.equipment = seed.equipment;
        if (!Array.isArray(parsed.allocations)) parsed.allocations = seed.allocations;
        if (!Array.isArray(parsed.allocationHistory)) parsed.allocationHistory = seed.allocationHistory;
        if (!Array.isArray(parsed.clinicSchedules)) parsed.clinicSchedules = seed.clinicSchedules;
        if (!Array.isArray(parsed.incidents)) parsed.incidents = seed.incidents;
        if (Array.isArray(parsed.tasks)) {
          parsed.tasks = parsed.tasks.map((t, idx) => Object.assign({}, seed.tasks[idx] || {}, t));
        } else {
          parsed.tasks = seed.tasks;
        }
        this._cache = parsed;
        return this._cache;
      }
    } catch (e) {
      console.warn("Failed to read shared operations store:", e);
    }
    this._cache = this.getInitialSeed();
    this.save();
    return this._cache;
  },

  save() {
    if (!this._cache) return;
    this._cache.lastUpdated = new Date().toISOString();
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._cache));
    } catch (e) {
      console.warn("Failed to save shared operations store:", e);
    }
  },

  refresh() {
    this._cache = null;
    const data = this.get();
    data.lastUpdated = new Date().toISOString();
    this.save();
    return data;
  },

  /** Pull employee task status updates & completion back from MedoraBridge into Department Lead queue (newer timestamp wins). */
  syncTasksFromBridge() {
    if (!this._cache || !window.MedoraBridge || this._syncingTasks || !Array.isArray(this._cache.tasks)) return 0;
    this._syncingTasks = true;
    let updated = 0;
    try {
      const incoming = window.MedoraBridge.list("staffTasks") || [];
      for (const st of incoming) {
        if (!st || !st.id) continue;
        const local = this._cache.tasks.find(t => t && t.id === st.id);
        if (!local) continue;
        const stAt = st.updatedAt ? Date.parse(st.updatedAt) : 0;
        const loAt = local.updatedAt ? Date.parse(local.updatedAt) : 0;
        if (st.status && local.status !== st.status && stAt >= loAt) {
          local.status = st.status;
          local.updatedAt = st.updatedAt || new Date().toISOString();
          if (st.completedBy) local.completedBy = st.completedBy;
          if (st.completedAt) local.completedAt = st.completedAt;
          else if (st.status === "Completed" && !local.completedAt) local.completedAt = local.updatedAt;
          if (Array.isArray(st.statusHistory) && st.statusHistory.length > 0) {
            const latest = st.statusHistory[st.statusHistory.length - 1];
            local.progressUpdates = local.progressUpdates || [];
            local.timeline = local.timeline || [];
            if (latest && latest.note) {
              local.progressUpdates.unshift({ time: latest.at || local.updatedAt, author: latest.by || "Staff", note: latest.note });
            }
            local.timeline.unshift({ time: latest.at || local.updatedAt, actor: latest.by || "Staff", action: `Status -> ${st.status}${latest.note ? " — " + latest.note : ""}` });
          }
          updated++;
        }
      }
      if (updated > 0) this.save();
      // Reverse-sync Compliance & Medical Director incident status updates
      if (Array.isArray(this._cache.incidents)) {
        const incIncoming = window.MedoraBridge.list("incidents") || [];
        let incUpdated = 0;
        for (const inc of incIncoming) {
          if (!inc || !inc.id) continue;
          const loc = this._cache.incidents.find(x => x && x.id === inc.id);
          if (loc && inc.status && loc.status !== inc.status) {
            const stAt = inc.updatedAt ? Date.parse(inc.updatedAt) : 0;
            const loAt = loc.updatedAt ? Date.parse(loc.updatedAt) : 0;
            if (stAt >= loAt) {
              loc.status = inc.status;
              loc.updatedAt = inc.updatedAt || new Date().toISOString();
              incUpdated++;
            }
          }
        }
        if (incUpdated > 0) this.save();
      }
      // Reverse-sync Procurement resourceRequests decisions back to Department Lead
      const prIncoming = window.MedoraBridge.list("resourceRequests") || [];
      this._cache.resourceRequests = Array.isArray(this._cache.resourceRequests) ? this._cache.resourceRequests : [];
      let prUpdated = 0;
      for (const req of prIncoming) {
        if (!req || !req.id) continue;
        const loc = this._cache.resourceRequests.find(x => x && x.id === req.id);
        if (loc) {
          const stAt = req.updatedAt ? Date.parse(req.updatedAt) : 0;
          const loAt = loc.updatedAt ? Date.parse(loc.updatedAt) : 0;
          if (req.status && loc.status !== req.status && stAt >= loAt) {
            loc.status = req.status;
            loc.decisionNote = req.decisionNote || loc.decisionNote || "";
            loc.approvalHistory = Array.isArray(req.approvalHistory) ? req.approvalHistory : loc.approvalHistory;
            loc.updatedAt = req.updatedAt || new Date().toISOString();
            prUpdated++;
          }
        } else {
          this._cache.resourceRequests.unshift(Object.assign({}, req));
          prUpdated++;
        }
      }
      if (prUpdated > 0) this.save();
    } catch (_e) {}
    this._syncingTasks = false;
    return updated;
  },

  getEmployees() {
    const dept = DataStore.getAssignedDepartment();
    return this.get().employees.filter(e => e.department === dept);
  },

  getEmployeeById(empId) {
    return this.getEmployees().find(e => e.id === empId) || null;
  },

  isEmployeeOnApprovedLeave(empId, isoDate) {
    const leaves = this.get().leaves || [];
    return leaves.find(lv =>
      lv.employeeId === empId &&
      lv.status === "Approved" &&
      isoDate >= lv.fromDate &&
      isoDate <= lv.toDate
    ) || null;
  },

  getEffectiveAvailability(emp, isoDate = this.todayIso()) {
    if (!emp.active) return "Inactive";
    const approvedLeave = this.isEmployeeOnApprovedLeave(emp.id, isoDate);
    if (approvedLeave) return "On Leave";
    const entry = this.getRosterCell(emp.id, isoDate);
    if (entry && entry.shift === "Weekly Off") return "Weekly Off";
    if (entry && entry.shift === "Leave") return "On Leave";
    if (entry && ["Morning", "Evening", "Night", "General"].includes(entry.shift)) {
      return emp.availability === "Available" ? "Available" : "On Duty";
    }
    return emp.availability || "Available";
  },

  getRosterCell(empId, isoDate) {
    const data = this.get();
    if (!data.roster[isoDate] || !data.roster[isoDate][empId]) {
      return {
        shift: "Unassigned",
        area: "",
        responsibility: "",
        reportingPerson: "",
        instructions: "",
        status: "Draft"
      };
    }
    return data.roster[isoDate][empId];
  },

  /**
   * Validates an assignment against HR scheduling rules, leave status, and employee status.
   */
  validateAssignment(empId, isoDate, shift, options = {}) {
    const emp = this.getEmployeeById(empId);
    if (!emp) {
      return { ok: false, reason: "Employee does not belong to your assigned department." };
    }
    if (this.HR_RULES.blockInactiveEmployees && !emp.active) {
      return { ok: false, reason: `${emp.name} is Inactive and cannot be assigned shifts.` };
    }

    const leave = this.isEmployeeOnApprovedLeave(empId, isoDate);
    if (this.HR_RULES.blockApprovedLeaveAssignments && leave && shift !== "Leave") {
      return {
        ok: false,
        reason: `${emp.name} has Approved ${leave.leaveType} (${leave.fromDate} to ${leave.toDate}). Assign a replacement instead.`
      };
    }

    const existing = this.getRosterCell(empId, isoDate);
    if (
      this.HR_RULES.preventOverlappingShifts &&
      !options.allowOverwrite &&
      existing &&
      existing.shift &&
      !["Unassigned", "Weekly Off", "Leave"].includes(existing.shift) &&
      existing.shift !== shift
    ) {
      return {
        ok: false,
        reason: `${emp.name} already has ${existing.shift} shift assigned on ${isoDate}. Use Reassign/Change Assignment to replace it.`
      };
    }

    // Check Night -> Morning consecutive day rule
    if (this.HR_RULES.preventNightToMorning && shift === "Morning") {
      const prevIso = this.addDays(isoDate, -1);
      const prevCell = this.getRosterCell(empId, prevIso);
      if (prevCell && prevCell.shift === "Night") {
        return {
          ok: false,
          reason: `HR Rule Violation: ${emp.name} is scheduled for Night shift on ${prevIso} and cannot be assigned Morning shift on ${isoDate}.`
        };
      }
    }

    // Check max consecutive working days (6 days)
    if (!["Weekly Off", "Leave", "Unassigned"].includes(shift)) {
      let streak = 1;
      for (let i = 1; i <= 6; i++) {
        const c = this.getRosterCell(empId, this.addDays(isoDate, -i));
        if (c && !["Weekly Off", "Leave", "Unassigned"].includes(c.shift)) streak++;
        else break;
      }
      if (streak > this.HR_RULES.maxConsecutiveWorkingDays) {
        return {
          ok: false,
          reason: `HR Rule Violation: Assigning ${emp.name} on ${isoDate} exceeds ${this.HR_RULES.maxConsecutiveWorkingDays} consecutive working days.`
        };
      }
    }

    return { ok: true };
  },

  assignRosterCell({ employeeId, date, shift, area, responsibility, reportingPerson, instructions, status = "Draft", allowOverwrite = true, actionType = "Duty Assignment" }) {
    const check = this.validateAssignment(employeeId, date, shift, { allowOverwrite });
    if (!check.ok) return { ok: false, message: check.reason };

    const data = this.get();
    const emp = this.getEmployeeById(employeeId);
    const prev = this.getRosterCell(employeeId, date);
    const prevSummary = prev && prev.shift !== "Unassigned" ? `${prev.shift} • ${prev.area || "No Area"}` : "Unassigned";

    if (!data.roster[date]) data.roster[date] = {};
    data.roster[date][employeeId] = {
      shift,
      area: area || emp.assignedArea,
      responsibility: responsibility || "",
      reportingPerson: reportingPerson || emp.reportingPerson,
      instructions: instructions || "",
      status,
      updatedBy: this._operatorLabel(),
      updatedAt: new Date().toISOString()
    };

    if (date === this.todayIso() && !["Weekly Off", "Leave", "Unassigned"].includes(shift)) {
      emp.currentShift = shift;
      if (area) emp.assignedArea = area;
    }

    const updatedSummary = `${shift}${area ? " • " + area : ""}`;
    this._recordHistory(emp, date, prevSummary, updatedSummary, actionType);
    this.save();

    if (status === "Published") {
      this._syncPublishedToStaffPortals([date]);
    }
    return { ok: true };
  },

  allocateShiftRange({ employeeIds, startDate, endDate, shift, area, weeklyOffDay, responsibility, reportingPerson, allowReassign = false }) {
    if (!Array.isArray(employeeIds) || employeeIds.length === 0) {
      return { ok: false, message: "Please select at least one staff member." };
    }
    if (!startDate || !endDate || startDate > endDate) {
      return { ok: false, message: "Please select a valid start and end date." };
    }

    const dates = [];
    let cur = startDate;
    let guard = 0;
    while (cur <= endDate && guard < 31) {
      dates.push(cur);
      cur = this.addDays(cur, 1);
      guard++;
    }

    const conflicts = [];
    const plan = [];

    employeeIds.forEach(empId => {
      const emp = this.getEmployeeById(empId);
      if (!emp) return;
      dates.forEach(iso => {
        const dayNum = new Date(iso + "T00:00:00").getDay();
        const targetShift = (weeklyOffDay !== "" && Number(weeklyOffDay) === dayNum) ? "Weekly Off" : shift;
        const check = this.validateAssignment(empId, iso, targetShift, { allowOverwrite: allowReassign });
        if (!check.ok) {
          conflicts.push(`${iso}: ${check.reason}`);
        } else {
          plan.push({ emp, iso, targetShift });
        }
      });
    });

    if (conflicts.length > 0) {
      return { ok: false, conflicts, message: conflicts[0] };
    }

    plan.forEach(({ emp, iso, targetShift }) => {
      this.assignRosterCell({
        employeeId: emp.id,
        date: iso,
        shift: targetShift,
        area: targetShift === "Weekly Off" ? emp.assignedArea : area,
        responsibility: targetShift === "Weekly Off" ? "" : (responsibility || "Scheduled Shift Duty"),
        reportingPerson: reportingPerson || emp.reportingPerson,
        status: "Published",
        allowOverwrite: true,
        actionType: allowReassign ? "Shift Reassignment" : "Shift Allocation"
      });
    });

    this._syncPublishedToStaffPortals(dates);
    return { ok: true, count: plan.length };
  },

  getWeekConflicts(weekDates) {
    const employees = this.getEmployees();
    const conflicts = [];
    employees.forEach(emp => {
      weekDates.forEach(iso => {
        const cell = this.getRosterCell(emp.id, iso);
        const leave = this.isEmployeeOnApprovedLeave(emp.id, iso);
        if (leave && cell && !["Leave", "Weekly Off", "Unassigned"].includes(cell.shift)) {
          conflicts.push({
            employeeId: emp.id,
            employeeName: emp.name,
            date: iso,
            issue: `Scheduled for ${cell.shift} while on Approved ${leave.leaveType}`
          });
        }
      });
    });
    return conflicts;
  },

  copyPreviousWeek(targetWeekStart) {
    const prevWeekStart = this.addDays(targetWeekStart, -7);
    const prevDates = this.getWeekDates(prevWeekStart);
    const targetDates = this.getWeekDates(targetWeekStart);
    const employees = this.getEmployees();
    const data = this.get();
    let copied = 0;

    employees.forEach(emp => {
      if (!emp.active) return;
      targetDates.forEach((tIso, idx) => {
        const pIso = prevDates[idx];
        const prevCell = this.getRosterCell(emp.id, pIso);
        const leave = this.isEmployeeOnApprovedLeave(emp.id, tIso);
        if (!data.roster[tIso]) data.roster[tIso] = {};
        data.roster[tIso][emp.id] = {
          shift: leave ? "Leave" : (prevCell.shift || "Unassigned"),
          area: prevCell.area || emp.assignedArea,
          responsibility: leave ? "" : (prevCell.responsibility || ""),
          reportingPerson: prevCell.reportingPerson || emp.reportingPerson,
          instructions: prevCell.instructions || "",
          status: "Draft",
          updatedBy: this._operatorLabel(),
          updatedAt: new Date().toISOString()
        };
        copied++;
      });
    });

    this.save();
    return { ok: true, copied };
  },

  saveRosterDraft(weekDates) {
    const data = this.get();
    weekDates.forEach(iso => {
      if (!data.roster[iso]) return;
      Object.keys(data.roster[iso]).forEach(empId => {
        if (data.roster[iso][empId].status !== "Published") {
          data.roster[iso][empId].status = "Draft";
        }
      });
    });
    this.save();
    return { ok: true };
  },

  publishRoster(weekDates) {
    const conflicts = this.getWeekConflicts(weekDates);
    if (conflicts.length > 0) {
      return { ok: false, conflicts };
    }
    const data = this.get();
    const today = this.todayIso();
    weekDates.forEach(iso => {
      if (!data.roster[iso]) return;
      Object.keys(data.roster[iso]).forEach(empId => {
        const cell = data.roster[iso][empId];
        cell.status = "Published";
        cell.updatedBy = this._operatorLabel();
        cell.updatedAt = new Date().toISOString();
        if (iso === today && !["Weekly Off", "Leave", "Unassigned"].includes(cell.shift)) {
          const emp = this.getEmployeeById(empId);
          if (emp) {
            emp.currentShift = cell.shift;
            if (cell.area) emp.assignedArea = cell.area;
          }
        }
      });
    });
    this._recordHistory(
      { id: "DEPT", name: "Department Roster" },
      `${weekDates[0]} to ${weekDates[6]}`,
      "Draft / Prior Schedule",
      "Published Weekly Roster",
      "Roster Published"
    );
    this.save();
    this._syncPublishedToStaffPortals(weekDates);
    if (window.MedoraBridge) {
      weekDates.forEach(iso => {
        if (!data.roster[iso]) return;
        Object.keys(data.roster[iso]).forEach(empId => {
          const cell = data.roster[iso][empId];
          if (!cell || ["Weekly Off", "Leave", "Unassigned"].includes(cell.shift)) return;
          const sid = `DL-SHF-${iso}-${empId}`;
          const sDef = {
            Morning: { start: "07:00", end: "15:00", hours: 8, overnight: false },
            Evening: { start: "15:00", end: "23:00", hours: 8, overnight: false },
            Night: { start: "23:00", end: "07:00", hours: 8, overnight: true },
            General: { start: "08:00", end: "17:00", hours: 9, overnight: false }
          }[cell.shift] || {};
          const saved = window.MedoraBridge.upsert("shifts", Object.assign({
            id: sid,
            staffId: empId,
            date: iso,
            shift: cell.shift,
            shiftName: cell.shift,
            department: cell.area || "Department",
            status: "Published"
          }, sDef), "department-lead-portal");
          if (saved) {
            window.MedoraBridge.notify({ title: `Roster Published: ${cell.shift} (${iso})`, targetPortal: "employee", staffId: empId, recordId: sid, sourcePortal: "department-lead-portal" });
          }
        });
      });
    }
    return { ok: true };
  },

  _syncPublishedToStaffPortals(dates) {
    try {
      const data = this.get();
      const publishedMap = JSON.parse(localStorage.getItem(this.PUBLISHED_ROSTER_KEY) || "{}");
      dates.forEach(iso => {
        if (!data.roster[iso]) return;
        if (!publishedMap[iso]) publishedMap[iso] = {};
        Object.keys(data.roster[iso]).forEach(empId => {
          const cell = data.roster[iso][empId];
          if (cell.status === "Published") {
            publishedMap[iso][empId] = Object.assign({ department: data.department, hospital: data.hospital }, cell);
          }
        });
      });
      localStorage.setItem(this.PUBLISHED_ROSTER_KEY, JSON.stringify(publishedMap));
    } catch (e) {
      console.warn("Unable to sync published roster to shared storage:", e);
    }
  },

  assignLeaveReplacement(leaveId, replacementEmpId) {
    const data = this.get();
    const leave = data.leaves.find(l => l.id === leaveId);
    const rep = this.getEmployeeById(replacementEmpId);
    if (!leave || !rep) return { ok: false, message: "Invalid leave or replacement staff selection." };
    if (!rep.active) return { ok: false, message: `${rep.name} is inactive.` };

    let cur = leave.fromDate;
    let guard = 0;
    while (cur <= leave.toDate && guard < 31) {
      const repLeave = this.isEmployeeOnApprovedLeave(rep.id, cur);
      if (repLeave) {
        return { ok: false, message: `${rep.name} is also on approved leave on ${cur}.` };
      }
      const origCell = this.getRosterCell(leave.employeeId, cur);
      const targetShift = (origCell && !["Leave", "Weekly Off", "Unassigned"].includes(origCell.shift))
        ? origCell.shift
        : "Morning";
      const targetArea = (origCell && origCell.area) ? origCell.area : rep.assignedArea;

      // Mark leave employee cell as Leave
      if (!data.roster[cur]) data.roster[cur] = {};
      data.roster[cur][leave.employeeId] = {
        shift: "Leave",
        area: targetArea,
        responsibility: "On Approved Leave",
        reportingPerson: rep.reportingPerson,
        instructions: `Covered by ${rep.name}`,
        status: "Published",
        updatedBy: this._operatorLabel(),
        updatedAt: new Date().toISOString()
      };

      // Assign replacement staff
      data.roster[cur][rep.id] = {
        shift: targetShift,
        area: targetArea,
        responsibility: `Leave Replacement for ${leave.staffName}`,
        reportingPerson: rep.reportingPerson,
        instructions: `Covering ${leave.staffName} (${leave.id})`,
        status: "Published",
        updatedBy: this._operatorLabel(),
        updatedAt: new Date().toISOString()
      };
      cur = this.addDays(cur, 1);
      guard++;
    }

    leave.replacementStaffId = rep.id;
    leave.replacementStaffName = rep.name;
    this._recordHistory(
      { id: leave.employeeId, name: leave.staffName },
      `${leave.fromDate} to ${leave.toDate}`,
      "Unassigned Leave Coverage",
      `Replacement: ${rep.name} (${rep.id})`,
      "Leave Replacement"
    );
    this.save();
    return { ok: true };
  },

  _recordHistory(emp, dateRange, previousAssignment, updatedAssignment, actionType) {
    const data = this.get();
    data.assignmentHistory.unshift({
      id: "HIS-" + Date.now().toString(36).toUpperCase(),
      timestamp: new Date().toISOString(),
      operator: this._operatorLabel(),
      employeeId: emp.id,
      employeeName: emp.name,
      dateRange,
      previousAssignment,
      updatedAssignment,
      actionType
    });
    if (data.assignmentHistory.length > 60) {
      data.assignmentHistory = data.assignmentHistory.slice(0, 60);
    }
  },

  _operatorLabel() {
    const prof = DataStore.getProfile();
    return `${prof.name} (${prof.id})`;
  },

  getDepartmentAlerts() {
    const data = this.get();
    const today = this.todayIso();
    const employees = this.getEmployees();
    const alerts = [];

    // 1. Approved leaves without replacement
    data.leaves.filter(l => l.status === "Approved" && !l.replacementStaffId).forEach(l => {
      alerts.push({
        id: "ALT-LV-" + l.id,
        category: "Staff Shortage",
        severity: "High",
        title: `Approved leave without replacement: ${l.staffName}`,
        detail: `${l.leaveType} from ${l.fromDate} to ${l.toDate} (${l.totalDays} days). Assign a replacement in Staff Management.`,
        timestamp: "Active Today",
        actionTab: "leave-status"
      });
    });

    // 2. Unassigned duties on today's roster (active staff)
    const unassignedActive = employees.filter(e => e.active && this.getRosterCell(e.id, today).shift === "Unassigned");
    if (unassignedActive.length > 0) {
      alerts.push({
        id: "ALT-UNASSIGNED",
        category: "Unassigned Duties",
        severity: "Medium",
        title: `${unassignedActive.length} active staff member(s) unassigned today`,
        detail: `${unassignedActive.map(e => e.name).join(", ")} have no shift assigned for ${today}.`,
        timestamp: "Today",
        actionTab: "duty-roster"
      });
    }

    // 3. Delayed / overdue tasks
    data.tasks.filter(t => this.isTaskOverdue(t)).forEach(t => {
      alerts.push({
        id: "ALT-TSK-" + t.id,
        category: "Delayed Task",
        severity: "High",
        title: `Overdue task: ${t.taskName}`,
        detail: `Assigned to ${t.assignedStaff} (Due ${t.dueDate} ${t.dueTime}).`,
        timestamp: `${t.dueDate} ${t.dueTime}`,
        actionPage: "tasks",
        actionTab: null
      });
    });

    // 4. Critical or unacknowledged incidents
    (data.incidents || []).filter(i => i.status !== "Closed" && (i.priority === "Critical" || !i.acknowledged)).forEach(i => {
      alerts.push({
        id: "ALT-INC-" + i.id,
        category: i.priority === "Critical" ? "Emergency Alert" : "Incident Escalation",
        severity: i.priority === "Critical" ? "Critical" : "High",
        title: `${i.priority} Incident: ${i.title}`,
        detail: `Location: ${i.location}. Escalated to: ${i.escalatedTo} (${i.acknowledged ? "Acknowledged" : "Unacknowledged"}).`,
        timestamp: new Date(i.reportedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        actionPage: "incidents",
        actionTab: null
      });
    });

    // 5. Overdue equipment returns
    (data.allocations || []).filter(a => a.status === "Active" && a.resourceType === "Equipment" && this.isAllocationOverdue(a)).forEach(a => {
      alerts.push({
        id: "ALT-EQ-" + a.id,
        category: "Equipment Return Overdue",
        severity: "Medium",
        title: `Overdue equipment return: ${a.resourceName}`,
        detail: `Assigned to ${a.assignedTo}. Expected return: ${a.endIso.replace("T", " ")}.`,
        timestamp: a.endIso.replace("T", " "),
        actionPage: "resources-schedule",
        actionTab: "allocations"
      });
    });

    // 4. Bed availability issues
    if (data.departmentHasBeds) {
      data.beds.forEach(b => {
        if (b.available <= 1) {
          alerts.push({
            id: "ALT-BED-" + b.ward.replace(/\s+/g, ""),
            category: "Bed Availability",
            severity: b.available === 0 ? "Critical" : "Medium",
            title: `Low bed availability in ${b.ward}`,
            detail: `Only ${b.available} of ${b.total} beds available (${b.occupied} occupied, ${b.reserved} reserved).`,
            timestamp: "Live Ward Status",
            actionTab: null
          });
        }
      });
    }

    // 5. Emergency / Delayed patients in queue
    data.patientQueue.filter(q => q.priority === "Emergency" || q.status === "Delayed").forEach(q => {
      alerts.push({
        id: "ALT-PAT-" + q.token,
        category: q.priority === "Emergency" ? "Emergency Alert" : "Queue Delay",
        severity: q.priority === "Emergency" ? "Critical" : "High",
        title: `${q.priority === "Emergency" ? "Emergency" : "Delayed"} patient: ${q.patientName} (${q.token})`,
        detail: `Assigned to ${q.assignedDoctor}. Waiting time: ${q.waitingMinutes} mins.`,
        timestamp: `${q.waitingMinutes}m wait`,
        actionTab: null
      });
    });

    return alerts;
  },

  getDashboardMetrics() {
    const data = this.get();
    const today = this.todayIso();
    const employees = this.getEmployees();

    const activeStaff = employees.filter(e => e.active);
    const staffOnDuty = activeStaff.filter(e => {
      const avail = this.getEffectiveAvailability(e, today);
      return avail === "On Duty";
    }).length;

    const patientsWaiting = data.patientQueue.filter(p => p.status === "Waiting" || p.status === "Delayed").length;
    const pendingTasks = data.tasks.filter(t => !["Completed", "Cancelled"].includes(t.status)).length;
    const completedTasks = data.tasks.filter(t => t.status === "Completed").length;
    const taskCompletionRate = data.tasks.length > 0 ? Math.round((completedTasks / data.tasks.length) * 100) : 0;

    const alerts = this.getDepartmentAlerts();

    const bedTotals = data.beds.reduce((acc, b) => {
      acc.total += b.total;
      acc.occupied += b.occupied;
      acc.available += b.available;
      acc.reserved += b.reserved;
      acc.cleaning += b.cleaning;
      acc.maintenance += b.maintenance;
      return acc;
    }, { total: 0, occupied: 0, available: 0, reserved: 0, cleaning: 0, maintenance: 0 });

    const bedOccupancyPct = bedTotals.total > 0 ? Math.round((bedTotals.occupied / bedTotals.total) * 100) : 0;
    const avgWait = data.patientQueue.length > 0
      ? Math.round(data.patientQueue.reduce((s, p) => s + p.waitingMinutes, 0) / data.patientQueue.length)
      : 0;
    const staffAvailabilityPct = activeStaff.length > 0
      ? Math.round((activeStaff.filter(e => this.getEffectiveAvailability(e, today) !== "On Leave").length / activeStaff.length) * 100)
      : 0;

    return {
      staffOnDuty,
      totalActiveStaff: activeStaff.length,
      patientsWaiting,
      pendingTasks,
      activeAlerts: alerts.length,
      availableBeds: bedTotals.available,
      bedOccupancyPct,
      bedTotals,
      departmentHasBeds: data.departmentHasBeds,
      patientsHandledToday: data.patientsHandledToday,
      avgWaitMinutes: avgWait,
      taskCompletionRate,
      staffAvailabilityPct,
      lastUpdated: data.lastUpdated
    };
  },

  /* ========================================================================
     TASK MANAGEMENT HELPERS (DLEAD-P1-004)
     ======================================================================== */
  isTaskOverdue(task) {
    if (!task || ["Completed", "Cancelled"].includes(task.status)) return false;
    if (!task.dueIso) return false;
    return new Date(task.dueIso).getTime() < Date.now();
  },

  createTask(payload) {
    const emp = this.getEmployeeById(payload.assignedStaffId);
    if (!emp || !emp.active) {
      return { ok: false, message: "Selected staff member is inactive or outside your department." };
    }
    const data = this.get();
    const id = "TSK-DL-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).slice(2, 5).toUpperCase();
    const dueIso = `${payload.dueDate}T${payload.dueTime}`;
    const task = {
      id,
      taskName: payload.taskName,
      category: payload.category,
      description: payload.description || "",
      assignedStaffId: emp.id,
      assignedStaff: emp.name,
      assignedBy: this._operatorLabel(),
      relatedPatient: payload.relatedPatient || "",
      consentRestricted: Boolean(payload.consentRestricted),
      wardArea: payload.wardArea,
      dueDate: payload.dueDate,
      dueTime: payload.dueTime,
      dueIso,
      instructions: payload.instructions || "",
      priority: payload.priority || "Normal",
      status: "Assigned",
      escalated: false,
      escalationRecipient: "",
      escalationReason: "",
      escalationPriority: "",
      escalationFollowUp: "",
      progressUpdates: [],
      comments: [],
      timeline: [{ time: new Date().toISOString(), actor: this._operatorLabel(), action: `Task assigned to ${emp.name}` }],
      completedAt: "",
      completedBy: ""
    };
    data.tasks.unshift(task);
    this.save();
    this._syncTasksToStaffPortals();
    if (window.MedoraBridge) {
      const savedTask = window.MedoraBridge.upsert("staffTasks", Object.assign({}, task), "department-lead-portal");
      if (savedTask) {
        window.MedoraBridge.notify({ title: `New Task: ${task.taskName}`, targetPortal: "employee", staffId: task.assignedStaffId, recordId: task.id, sourcePortal: "department-lead-portal" });
      }
    }
    return { ok: true, task };
  },

  updateTask(taskId, updates) {
    const data = this.get();
    const task = data.tasks.find(t => t.id === taskId);
    if (!task) return { ok: false, message: "Task not found." };
    Object.assign(task, updates);
    if (updates.dueDate && updates.dueTime) {
      task.dueIso = `${updates.dueDate}T${updates.dueTime}`;
    }
    task.timeline.unshift({ time: new Date().toISOString(), actor: this._operatorLabel(), action: "Task details updated" });
    this.save();
    this._syncTasksToStaffPortals();
    if (window.MedoraBridge && task) {
      window.MedoraBridge.upsert("staffTasks", Object.assign({}, task), "department-lead-portal");
      window.MedoraBridge.notify({ title: `Task Updated: ${task.taskName} (${task.status})`, targetPortal: "employee", staffId: task.assignedStaffId, recordId: task.id, sourcePortal: "department-lead-portal" });
    }
    return { ok: true };
  },

  reassignTask(taskId, newStaffId, reason) {
    const data = this.get();
    const task = data.tasks.find(t => t.id === taskId);
    const emp = this.getEmployeeById(newStaffId);
    if (!task || !emp || !emp.active) {
      return { ok: false, message: "Select an active department staff member for reassignment." };
    }
    if (!String(reason || "").trim()) {
      return { ok: false, message: "Please provide a reason for reassignment." };
    }
    const prevStaff = task.assignedStaff;
    task.assignedStaffId = emp.id;
    task.assignedStaff = emp.name;
    task.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Reassigned from ${prevStaff} to ${emp.name}. Reason: ${reason}`
    });
    this.save();
    this._syncTasksToStaffPortals();
    if (window.MedoraBridge && task) {
      window.MedoraBridge.upsert("staffTasks", Object.assign({}, task), "department-lead-portal");
      window.MedoraBridge.notify({ title: `Task Updated: ${task.taskName} (${task.status})`, targetPortal: "employee", staffId: task.assignedStaffId, recordId: task.id, sourcePortal: "department-lead-portal" });
    }
    return { ok: true };
  },

  escalateTask(taskId, recipient, reason, priority) {
    const data = this.get();
    const task = data.tasks.find(t => t.id === taskId);
    if (!task) return { ok: false, message: "Task not found." };
    if (!String(reason || "").trim()) return { ok: false, message: "Escalation reason is required." };
    task.escalated = true;
    task.escalationRecipient = recipient;
    task.escalationReason = reason;
    task.escalationPriority = priority || "High";
    task.escalationFollowUp = `Escalated to ${recipient} — awaiting response`;
    task.priority = priority || task.priority;
    task.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Escalated to ${recipient} (${task.escalationPriority}): ${reason}`
    });
    this.save();
    this._syncTasksToStaffPortals();
    if (window.MedoraBridge && task) {
      window.MedoraBridge.upsert("staffTasks", Object.assign({}, task), "department-lead-portal");
      window.MedoraBridge.notify({ title: `Task Updated: ${task.taskName} (${task.status})`, targetPortal: "employee", staffId: task.assignedStaffId, recordId: task.id, sourcePortal: "department-lead-portal" });
    }
    return { ok: true };
  },

  setTaskStatus(taskId, status, note = "") {
    const data = this.get();
    const task = data.tasks.find(t => t.id === taskId);
    if (!task) return { ok: false, message: "Task not found." };
    task.status = status;
    if (status === "Completed") {
      task.completedAt = new Date().toISOString();
      task.completedBy = this._operatorLabel();
    }
    if (note) {
      task.progressUpdates.unshift({
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        author: DataStore.getProfile().name,
        note
      });
    }
    task.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Status updated to ${status}${note ? ` — ${note}` : ""}`
    });
    this.save();
    this._syncTasksToStaffPortals();
    if (window.MedoraBridge && task) {
      window.MedoraBridge.upsert("staffTasks", Object.assign({}, task), "department-lead-portal");
      window.MedoraBridge.notify({ title: `Task Updated: ${task.taskName} (${task.status})`, targetPortal: "employee", staffId: task.assignedStaffId, recordId: task.id, sourcePortal: "department-lead-portal" });
    }
    return { ok: true };
  },

  addTaskComment(taskId, commentText) {
    const data = this.get();
    const task = data.tasks.find(t => t.id === taskId);
    if (!task || !String(commentText || "").trim()) return { ok: false };
    task.comments.unshift({
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      author: DataStore.getProfile().name,
      text: commentText.trim()
    });
    task.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Added comment: ${commentText.trim()}`
    });
    this.save();
    return { ok: true };
  },

  _syncTasksToStaffPortals() {
    try {
      const data = this.get();
      localStorage.setItem("medora_published_staff_tasks_v1", JSON.stringify(data.tasks));
    } catch (e) {
      // ignore
    }
  },

  /* ========================================================================
     RESOURCE MANAGEMENT HELPERS (DLEAD-P1-005)
     ======================================================================== */
  isAllocationOverdue(alloc) {
    if (!alloc || alloc.status !== "Active") return false;
    return new Date(alloc.endIso).getTime() < Date.now();
  },

  hasResourceOverlap(resourceType, resourceId, startIso, endIso, excludeAllocId = null) {
    const data = this.get();
    return (data.allocations || []).some(a => {
      if (a.status !== "Active") return false;
      if (excludeAllocId && a.id === excludeAllocId) return false;
      if (a.resourceType !== resourceType || a.resourceId !== resourceId) return false;
      return startIso < a.endIso && endIso > a.startIso;
    });
  },

  allocateResource({ resourceType, resourceId, assignedTo, purpose, startIso, endIso, location, notes }) {
    const data = this.get();
    if (!startIso || !endIso || startIso >= endIso) {
      return { ok: false, message: "End date/time must be after start date/time." };
    }
    const list = resourceType === "Room" ? data.rooms : data.equipment;
    const resObj = list.find(r => r.id === resourceId);
    if (!resObj) return { ok: false, message: "Selected resource not found." };

    const statusField = resourceType === "Room" ? resObj.status : resObj.availability;
    if (["Under Maintenance", "Out of Service", "Cleaning"].includes(statusField)) {
      return { ok: false, message: `Resource is currently ${statusField} and cannot be allocated.` };
    }

    if (this.hasResourceOverlap(resourceType, resourceId, startIso, endIso)) {
      return { ok: false, message: "Overlapping booking detected for this resource in the selected time window." };
    }

    const id = "ALC-" + Date.now().toString(36).toUpperCase().slice(-5);
    const label = resourceType === "Room" ? `${resObj.roomNumber} • ${resObj.roomName}` : `${resObj.id} • ${resObj.name}`;
    const alloc = {
      id,
      resourceType,
      resourceId,
      resourceName: label,
      assignedTo,
      purpose,
      startIso,
      endIso,
      location: location || resObj.location,
      notes: notes || "",
      status: "Active"
    };
    data.allocations.unshift(alloc);

    if (resourceType === "Room") {
      resObj.status = "Reserved";
      resObj.assignedStaff = assignedTo;
      resObj.nextBooking = startIso.replace("T", " ");
    } else {
      resObj.availability = "In Use";
      resObj.assignedTo = assignedTo;
      resObj.expectedReturn = endIso.replace("T", " ");
    }

    data.allocationHistory.unshift({
      id: "AH-" + Date.now().toString(36).toUpperCase(),
      time: new Date().toISOString(),
      operator: this._operatorLabel(),
      resourceName: label,
      action: `Allocated to ${assignedTo} (${startIso.replace("T", " ")} → ${endIso.replace("T", " ")})`
    });
    this.save();
    return { ok: true, alloc };
  },

  releaseAllocation(allocId, actionLabel = "Released") {
    const data = this.get();
    const alloc = data.allocations.find(a => a.id === allocId);
    if (!alloc) return { ok: false };
    alloc.status = actionLabel;

    if (alloc.resourceType === "Room") {
      const rm = data.rooms.find(r => r.id === alloc.resourceId);
      if (rm && rm.status !== "Under Maintenance") {
        rm.status = "Available";
        rm.assignedStaff = "—";
      }
    } else {
      const eq = data.equipment.find(e => e.id === alloc.resourceId);
      if (eq && eq.availability !== "Under Maintenance" && eq.availability !== "Out of Service") {
        eq.availability = "Available";
        eq.assignedTo = "—";
        eq.expectedReturn = "—";
      }
    }

    data.allocationHistory.unshift({
      id: "AH-" + Date.now().toString(36).toUpperCase(),
      time: new Date().toISOString(),
      operator: this._operatorLabel(),
      resourceName: alloc.resourceName,
      action: `${actionLabel} (${alloc.assignedTo})`
    });
    this.save();
    return { ok: true };
  },

  extendOrRescheduleAllocation(allocId, newStartIso, newEndIso) {
    const data = this.get();
    const alloc = data.allocations.find(a => a.id === allocId);
    if (!alloc) return { ok: false, message: "Allocation not found." };
    if (!newStartIso || !newEndIso || newStartIso >= newEndIso) {
      return { ok: false, message: "End time must be after start time." };
    }
    if (this.hasResourceOverlap(alloc.resourceType, alloc.resourceId, newStartIso, newEndIso, alloc.id)) {
      return { ok: false, message: "Overlapping booking exists for the requested time." };
    }
    alloc.startIso = newStartIso;
    alloc.endIso = newEndIso;
    if (alloc.resourceType === "Equipment") {
      const eq = data.equipment.find(e => e.id === alloc.resourceId);
      if (eq) eq.expectedReturn = newEndIso.replace("T", " ");
    }
    data.allocationHistory.unshift({
      id: "AH-" + Date.now().toString(36).toUpperCase(),
      time: new Date().toISOString(),
      operator: this._operatorLabel(),
      resourceName: alloc.resourceName,
      action: `Rescheduled/Extended to ${newStartIso.replace("T", " ")} → ${newEndIso.replace("T", " ")}`
    });
    this.save();
    return { ok: true };
  },

  reportEquipmentIssue(equipId, issueText) {
    const data = this.get();
    const eq = data.equipment.find(e => e.id === equipId);
    if (!eq || !String(issueText || "").trim()) return { ok: false, message: "Please describe the issue." };
    eq.availability = "Under Maintenance";
    data.allocationHistory.unshift({
      id: "AH-" + Date.now().toString(36).toUpperCase(),
      time: new Date().toISOString(),
      operator: this._operatorLabel(),
      resourceName: `${eq.id} • ${eq.name}`,
      action: `Issue Reported: ${issueText.trim()} (Marked Under Maintenance)`
    });
    this.save();
    return { ok: true };
  },

  /* ========================================================================
     SCHEDULE COORDINATION HELPERS (DLEAD-P1-006)
     ======================================================================== */
  scheduleClinic(payload) {
    const data = this.get();
    const doc = this.getEmployeeById(payload.doctorId);
    const sup = payload.supportingStaffId ? this.getEmployeeById(payload.supportingStaffId) : null;
    const room = data.rooms.find(r => r.id === payload.roomId);
    const eq = payload.requiredEquipmentId ? data.equipment.find(e => e.id === payload.requiredEquipmentId) : null;

    if (!doc || !doc.active) return { ok: false, message: "Selected doctor is unavailable or inactive." };
    if (!room || ["Under Maintenance", "Out of Service"].includes(room.status)) {
      return { ok: false, message: "Selected room is under maintenance or unavailable." };
    }
    if (payload.startTime >= payload.endTime) {
      return { ok: false, message: "Clinic end time must be after start time." };
    }
    if (!payload.maxAppointments || Number(payload.maxAppointments) <= 0 || Number(payload.durationMins) <= 0) {
      return { ok: false, message: "Appointment duration and capacity must be positive numbers." };
    }

    // Validate approved leave for doctor & supporting staff
    const docLeave = this.isEmployeeOnApprovedLeave(doc.id, payload.date);
    if (docLeave) return { ok: false, message: `${doc.name} is on Approved ${docLeave.leaveType} on ${payload.date}.` };
    if (sup) {
      if (!sup.active) return { ok: false, message: `${sup.name} is inactive.` };
      const supLeave = this.isEmployeeOnApprovedLeave(sup.id, payload.date);
      if (supLeave) return { ok: false, message: `${sup.name} is on Approved ${supLeave.leaveType} on ${payload.date}.` };
    }

    // Validate outside assigned working hours (basic 07:00 - 20:00 OPD/Clinic window or staff shift)
    if (payload.startTime < "07:00" || payload.endTime > "21:00") {
      return { ok: false, message: "Clinic timing must fall within department operating hours (07:00 – 21:00)." };
    }

    const startIso = `${payload.date}T${payload.startTime}`;
    const endIso = `${payload.date}T${payload.endTime}`;

    // Check double booking of room
    const roomClash = (data.clinicSchedules || []).some(c =>
      c.status === "Scheduled" && c.id !== payload.id && c.roomId === room.id && c.date === payload.date &&
      payload.startTime < c.endTime && payload.endTime > c.startTime
    ) || this.hasResourceOverlap("Room", room.id, startIso, endIso);
    if (roomClash) return { ok: false, message: `Room ${room.roomNumber} is already booked during this time.` };

    // Check doctor conflict
    const docClash = (data.clinicSchedules || []).some(c =>
      c.status === "Scheduled" && c.id !== payload.id && c.doctorId === doc.id && c.date === payload.date &&
      payload.startTime < c.endTime && payload.endTime > c.startTime
    );
    if (docClash) return { ok: false, message: `${doc.name} already has a clinic scheduled during this time.` };

    // Check equipment double booking
    if (eq) {
      if (["Under Maintenance", "Out of Service"].includes(eq.availability)) {
        return { ok: false, message: `${eq.name} is ${eq.availability}.` };
      }
      if (this.hasResourceOverlap("Equipment", eq.id, startIso, endIso)) {
        return { ok: false, message: `${eq.name} is already reserved during this time.` };
      }
    }

    if (payload.id) {
      const existing = data.clinicSchedules.find(c => c.id === payload.id);
      if (!existing) return { ok: false, message: "Clinic schedule not found." };
      Object.assign(existing, {
        clinicName: payload.clinicName,
        doctorId: doc.id,
        doctorName: doc.name,
        supportingStaffId: sup ? sup.id : "",
        supportingStaffName: sup ? sup.name : "—",
        roomId: room.id,
        roomName: `${room.roomNumber} • ${room.roomName}`,
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        durationMins: Number(payload.durationMins),
        maxAppointments: Number(payload.maxAppointments),
        requiredEquipmentId: eq ? eq.id : "",
        requiredEquipmentName: eq ? eq.name : "None",
        notes: payload.notes || ""
      });
    } else {
      const clinic = {
        id: "CLN-" + Date.now().toString(36).toUpperCase().slice(-4),
        clinicName: payload.clinicName,
        doctorId: doc.id,
        doctorName: doc.name,
        supportingStaffId: sup ? sup.id : "",
        supportingStaffName: sup ? sup.name : "—",
        roomId: room.id,
        roomName: `${room.roomNumber} • ${room.roomName}`,
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        durationMins: Number(payload.durationMins),
        maxAppointments: Number(payload.maxAppointments),
        bookedAppointments: 0,
        requiredEquipmentId: eq ? eq.id : "",
        requiredEquipmentName: eq ? eq.name : "None",
        notes: payload.notes || "",
        status: "Scheduled"
      };
      data.clinicSchedules.unshift(clinic);
    }

    this.save();
    return { ok: true };
  },

  cancelClinicSchedule(clinicId, receptionCoordinated) {
    if (!receptionCoordinated) {
      return { ok: false, message: "Please confirm coordination with Reception before cancelling." };
    }
    const data = this.get();
    const cln = data.clinicSchedules.find(c => c.id === clinicId);
    if (!cln) return { ok: false };
    cln.status = "Cancelled";
    this.save();
    return { ok: true };
  },

  /* ========================================================================
     INCIDENT ESCALATION HELPERS (DLEAD-P1-007)
     Strict Role Restrictions: Reporting, Escalation & Follow-up ONLY.
     ======================================================================== */
  INCIDENT_ROUTING_POLICY: {
    "Clinical incident": "Medical Director / Clinical Safety",
    "Patient safety": "Clinical Safety / Compliance",
    "Medication incident": "Clinical Safety / Pharmacy Lead",
    "Equipment failure": "Biomedical / Maintenance",
    "Staff shortage": "Hospital Administration",
    "Operational issue": "Hospital Administration",
    "Infection control": "Infection Control / Compliance",
    "Security incident": "Security Team",
    "Other": "Hospital Administration"
  },

  getDefaultEscalationRecipient(incidentType) {
    return this.INCIDENT_ROUTING_POLICY[incidentType] || "Hospital Administration";
  },

  reportIncident(payload) {
    const data = this.get();
    if (!payload.title || !payload.description || !payload.location) {
      return { ok: false, message: "Incident title, location, and description are required." };
    }
    const isCritical = payload.priority === "Critical";
    const recipient = payload.escalatedTo || this.getDefaultEscalationRecipient(payload.incidentType);
    const shouldEscalateNow = isCritical || Boolean(payload.escalateImmediately);

    const id = "INC-2026-" + String(data.incidents.length + 1).padStart(2, "0");
    const nowIso = new Date().toISOString();
    const deadlineMs = isCritical ? 15 * 60000 : payload.priority === "High" ? 60 * 60000 : 4 * 3600000;

    const inc = {
      id,
      incidentType: payload.incidentType,
      title: payload.title,
      dateTime: payload.dateTime || `${this.todayIso()}T12:00`,
      location: payload.location,
      relatedPatient: payload.relatedPatient || "",
      staffInvolved: payload.staffInvolved || "",
      description: payload.description,
      immediateAction: payload.immediateAction || "",
      priority: payload.priority || "Medium",
      attachmentName: payload.attachmentName || "",
      reportedBy: this._operatorLabel(),
      reportedAt: nowIso,
      escalatedTo: recipient,
      status: shouldEscalateNow ? "Escalated" : "Reported",
      acknowledged: false,
      escalationDeadline: new Date(Date.now() + deadlineMs).toISOString(),
      followUps: [],
      timeline: [
        {
          time: nowIso,
          actor: this._operatorLabel(),
          action: shouldEscalateNow
            ? `${isCritical ? "CRITICAL: Immediate Policy Escalation" : "Reported & Escalated"} to ${recipient}`
            : "Incident Reported (Pending Escalation)"
        }
      ],
      resolutionNotes: ""
    };

    data.incidents.unshift(inc);
    this.save();
    if (window.MedoraBridge) {
      const savedInc = window.MedoraBridge.upsert("incidents", Object.assign({}, inc), "department-lead-portal");
      if (savedInc && shouldEscalateNow) {
        window.MedoraBridge.notify({ title: `Incident Escalated: ${inc.title}`, targetPortal: "medora-compliance-quality-portal", recordId: inc.id, sourcePortal: "department-lead-portal" });
        window.MedoraBridge.notify({ title: `Incident Escalated: ${inc.title}`, targetPortal: "medical-director-portal", recordId: inc.id, sourcePortal: "department-lead-portal" });
      }
    }
    return { ok: true, incident: inc };
  },

  escalateIncident(incId, recipient, note = "") {
    const data = this.get();
    const inc = data.incidents.find(i => i.id === incId);
    if (!inc) return { ok: false };
    inc.escalatedTo = recipient || inc.escalatedTo;
    inc.status = "Escalated";
    inc.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Escalated / Re-escalated to ${inc.escalatedTo}${note ? `: ${note}` : ""}`
    });
    if (note) {
      inc.followUps.unshift({ time: new Date().toISOString(), author: this._operatorLabel(), note });
    }
    this.save();
    return { ok: true };
  },

  addIncidentFollowUp(incId, note) {
    const data = this.get();
    const inc = data.incidents.find(i => i.id === incId);
    if (!inc || !String(note || "").trim()) return { ok: false, message: "Follow-up note is required." };
    inc.followUps.unshift({ time: new Date().toISOString(), author: this._operatorLabel(), note: note.trim() });
    inc.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Follow-up note added: ${note.trim()}`
    });
    this.save();
    return { ok: true };
  },

  sendIncidentReminder(incId) {
    const data = this.get();
    const inc = data.incidents.find(i => i.id === incId);
    if (!inc) return { ok: false };
    inc.timeline.unshift({
      time: new Date().toISOString(),
      actor: this._operatorLabel(),
      action: `Reminder sent to ${inc.escalatedTo}`
    });
    this.save();
    return { ok: true };
  }
};

window.SharedService = SharedService;
