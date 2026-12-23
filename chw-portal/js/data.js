/**
 * DATA.JS — ISOLATED DEMO DATA STORE, HOUSEHOLDS & OFFLINE SYNC ENGINE
 * Medora Community Health Worker (CHW) Portal
 *
 * NOTE:
 * - Demo credentials are isolated in DEMO_ENVIRONMENT.
 * - Offline synchronization here is SIMULATED client-side for Phase 1 demo.
 *   Production builds should replace syncNow() with real backend API endpoints.
 */

const DEMO_ENVIRONMENT = Object.freeze({
  enabled: true,
  label: "Isolated Demo Environment",
  accounts: [
    {
      id: "CHW-2041",
      role: "CHW",
      roleTitle: "Community Health Worker",
      name: "Anita Verma",
      email: "chw@medora.demo",
      mobile: "9876543210",
      defaultPassword: "Medora@123",
      facility: "Medora Hospital",
      area: "Zone B — Sector 4 Community",
      supervisor: "Dr. Rajesh Kulkarni",
      shift: "08:00 AM – 04:00 PM (Field Shift)",
      status: "Active"
    }
  ]
});

function _todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function _daysAgoISO(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const DEFAULT_CHW_DATA = {
  profile: {
    id: "CHW-2041",
    role: "CHW",
    roleTitle: "Community Health Worker",
    name: "Anita Verma",
    email: "chw@medora.demo",
    mobile: "9876543210",
    facility: "Medora Hospital",
    area: "Zone B — Sector 4 Community",
    supervisor: "Dr. Rajesh Kulkarni",
    shift: "08:00 AM – 04:00 PM (Field Shift)",
    preferredLanguage: "English",
    status: "Active"
  },
  settings: {
    notifications: {
      visitReminders: true,
      urgentAlerts: true,
      smsFallback: true,
      quietHours: false
    },
    language: "English",
    autoLockMinutes: 30
  },
  syncState: {
    status: "Online",
    simulatedMode: true,
    simulatedOffline: false,
    lastSyncedAt: new Date().toISOString(),
    lastError: "",
    pendingQueue: [],
    failedQueue: [],
    conflicts: [],
    syncHistory: []
  },
  notifications: [
    {
      id: "notif-1",
      title: "High BP Follow-up Alert",
      desc: "Ramesh Patel (HH-2026-001) requires a morning blood pressure check.",
      time: "20 min ago",
      type: "Alert",
      unread: true
    },
    {
      id: "notif-2",
      title: "Referral Updated",
      desc: "Referral for Kavita Devi was accepted by Medora Hospital OPD.",
      time: "2 hrs ago",
      type: "Referral",
      unread: true
    }
  ],
  visits: [
    {
      id: "VIS-101",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4102",
      patientName: "Ramesh Patel",
      householdId: "HH-2026-001",
      householdName: "Patel Family",
      area: "Sector 4",
      address: "House 14, Shivaji Nagar, Sector 4",
      phone: "9820112233",
      gps: { lat: 18.520430, lng: 73.856743 },
      scheduledDate: _daysAgoISO(1),
      scheduledTime: "09:30 AM",
      sortMinutes: 570,
      purpose: "Chronic Disease Follow-up",
      priority: "High",
      status: "Scheduled",
      isOverdue: true,
      syncStatus: "Synced",
      notes: "Previous reading elevated; check general wellbeing and remind about OPD visit.",
      pendingInstructions: "Confirm if patient has scheduled follow-up at Medora Hospital OPD.",
      actualStartAt: null,
      completedAt: null,
      durationMinutes: null,
      draft: null,
      missedInfo: null,
      rescheduleRequest: null,
      history: [
        { action: "Visit Assigned", detail: "Assigned via scheduling service (simulated).", timestamp: _daysAgoISO(2) + " 04:00 PM", by: "Scheduling Desk" }
      ]
    },
    {
      id: "VIS-102",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4188",
      patientName: "Meena Sharma",
      householdId: "HH-2026-002",
      householdName: "Sharma Family",
      area: "Sector 4",
      address: "House 27, Gandhi Colony, Sector 4",
      phone: "9890223344",
      gps: { lat: 18.524100, lng: 73.859800 },
      scheduledDate: _todayISO(),
      scheduledTime: "10:45 AM",
      sortMinutes: 645,
      purpose: "Maternal Care",
      priority: "High",
      status: "In Progress",
      isOverdue: false,
      syncStatus: "Synced",
      notes: "Routine antenatal wellness check and nutrition guidance.",
      pendingInstructions: "Share maternal nutrition checklist and confirm next clinic date.",
      actualStartAt: new Date(Date.now() - 12 * 60000).toISOString(),
      completedAt: null,
      durationMinutes: null,
      draft: {
        personVisited: "Meena Sharma",
        availability: "Available",
        reason: "Routine antenatal follow-up",
        remarks: "",
        concerns: [],
        generalObservations: "Comfortable and alert at home.",
        livingConditions: "",
        accessDifficulties: "",
        educationProvided: ["Nutrition guidance", "Clinic schedule reminder"],
        actionsTaken: "",
        additionalNotes: "",
        followUpType: "No follow-up required",
        followUpDate: "",
        followUpReason: "",
        followUpPriority: "Medium",
        followUpInstructions: "",
        followUpOwner: "Self (CHW)"
      },
      missedInfo: null,
      rescheduleRequest: null,
      history: [
        { action: "Visit Started", detail: "Status changed to In Progress.", timestamp: "Today, 10:46 AM", by: "Anita Verma (CHW-2041)" }
      ]
    },
    {
      id: "VIS-103",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4210",
      patientName: "Suresh Nair",
      householdId: "HH-2026-003",
      householdName: "Nair Family",
      area: "Sector 5",
      address: "Flat 3B, Lakeview Lane, Sector 5",
      phone: "9765334455",
      gps: null,
      scheduledDate: _todayISO(),
      scheduledTime: "12:15 PM",
      sortMinutes: 735,
      purpose: "Routine Home Visit",
      priority: "Medium",
      status: "Scheduled",
      isOverdue: false,
      syncStatus: "Synced",
      notes: "Post-discharge home check to confirm recovery and support needs.",
      pendingInstructions: "Ask if family needs transport help for next clinic visit.",
      actualStartAt: null,
      completedAt: null,
      durationMinutes: null,
      draft: null,
      missedInfo: null,
      rescheduleRequest: null,
      history: [
        { action: "Visit Assigned", detail: "Assigned via scheduling service (simulated).", timestamp: _daysAgoISO(1) + " 02:00 PM", by: "Scheduling Desk" }
      ]
    },
    {
      id: "VIS-104",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4271",
      patientName: "Aarav Rao",
      householdId: "HH-2026-004",
      householdName: "Rao Family",
      area: "Sector 4",
      address: "Plot 9, Kaveri Road, Sector 4",
      phone: "9812445566",
      gps: { lat: 18.518900, lng: 73.854200 },
      scheduledDate: _todayISO(),
      scheduledTime: "08:30 AM",
      sortMinutes: 510,
      purpose: "Vaccination Follow-up",
      priority: "Low",
      status: "Completed",
      isOverdue: false,
      syncStatus: "Synced",
      notes: "Family reminded about Saturday immunization clinic.",
      pendingInstructions: "",
      actualStartAt: _todayISO() + "T08:32:00.000Z",
      completedAt: _todayISO() + "T08:50:00.000Z",
      durationMinutes: 18,
      draft: {
        personVisited: "Sunita Rao",
        availability: "Available",
        reason: "Child immunization reminder",
        remarks: "Parent confirmed attendance.",
        concerns: [],
        generalObservations: "Child active and well.",
        livingConditions: "",
        accessDifficulties: "None",
        educationProvided: ["Immunization schedule"],
        actionsTaken: "Confirmed Saturday clinic slot.",
        additionalNotes: "No urgent issues noted.",
        followUpType: "No follow-up required"
      },
      missedInfo: null,
      rescheduleRequest: null,
      history: [
        { action: "Visit Completed", detail: "Duration: 18 min. Marked Completed.", timestamp: _todayISO() + " 08:50 AM", by: "Anita Verma (CHW-2041)" }
      ]
    },
    {
      id: "VIS-105",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4309",
      patientName: "Kavita Devi",
      householdId: "HH-2026-005",
      householdName: "Devi Family",
      area: "Sector 6",
      address: "House 42, Ambedkar Chowk, Sector 6",
      phone: "9923556677",
      gps: null,
      scheduledDate: _daysAgoISO(-1),
      scheduledTime: "10:00 AM",
      sortMinutes: 600,
      purpose: "Patient Follow-up",
      priority: "Medium",
      status: "Scheduled",
      isOverdue: false,
      syncStatus: "Synced",
      notes: "Follow up on maternity unit referral accepted yesterday.",
      pendingInstructions: "Confirm appointment date with family.",
      actualStartAt: null,
      completedAt: null,
      durationMinutes: null,
      draft: null,
      missedInfo: null,
      rescheduleRequest: null,
      history: [
        { action: "Visit Assigned", detail: "Assigned for tomorrow morning (simulated).", timestamp: _todayISO() + " 08:15 AM", by: "Scheduling Desk" }
      ]
    }
  ],
  tasks: [
    {
      id: "TSK-201",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4102",
      name: "Confirm medicine refill",
      patientName: "Ramesh Patel",
      taskType: "Medication Adherence Check",
      assignedBy: "Dr. Rajesh Kulkarni",
      assignedDate: _daysAgoISO(1),
      dueDate: _todayISO(),
      dueTime: "11:00 AM",
      priority: "High",
      status: "Assigned",
      instructions: "Confirm with patient if prescribed refill was picked up (patient-reported only; do not change doses).",
      smartLink: "#health-checks/vitals/MED-PT-4102",
      syncStatus: "Synced",
      history: []
    },
    {
      id: "TSK-202",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4188",
      name: "Deliver maternal nutrition guide",
      patientName: "Meena Sharma",
      taskType: "Health Education",
      assignedBy: "Dr. Sneha Joshi",
      assignedDate: _daysAgoISO(1),
      dueDate: _todayISO(),
      dueTime: "02:00 PM",
      priority: "Medium",
      status: "Assigned",
      instructions: "Share nutrition checklist during antenatal home visit.",
      smartLink: "#health-checks/screening/MED-PT-4188",
      syncStatus: "Synced",
      history: []
    },
    {
      id: "TSK-203",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4309",
      name: "Follow up on missed clinic slot",
      patientName: "Kavita Devi",
      taskType: "Patient Contact",
      assignedBy: "Care Program Team",
      assignedDate: _daysAgoISO(3),
      dueDate: _daysAgoISO(1),
      dueTime: "05:00 PM",
      priority: "Low",
      status: "Assigned",
      instructions: "Call patient to confirm next preferred visit date.",
      smartLink: "#referrals/view/REF-402",
      syncStatus: "Synced",
      history: []
    }
  ],
  alerts: [
    {
      id: "ALT-301",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4102",
      title: "High BP Reading Follow-Up",
      patientName: "Ramesh Patel",
      householdId: "HH-2026-001",
      detail: "Overdue morning check. Previous home reading: 142/90 mmHg (demo). Please visit or call today.",
      trigger: "Home reading 142/90 mmHg (demo record — clinical assessment pending)",
      severity: "Urgent",
      priority: "Critical",
      type: "Abnormal Vitals",
      category: "Abnormal Vitals",
      recommendedActions: "Recheck reading if safe, confirm patient wellbeing, and escalate to assigned doctor if concerned.",
      createdAt: "Today, 08:10 AM",
      dateISO: _todayISO(),
      status: "New",
      escalationHistory: [],
      history: [
        { action: "Alert Generated", detail: "Created from demo vitals follow-up.", timestamp: "Today, 08:10 AM", by: "Medora Alert Engine (Simulated)" }
      ],
      syncStatus: "Synced"
    },
    {
      id: "ALT-302",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4309",
      title: "Overdue Follow-Up Visit",
      patientName: "Kavita Devi",
      householdId: "HH-2026-005",
      detail: "Follow-up visit overdue by 2 days.",
      trigger: "Scheduled follow-up date passed without recorded visit",
      severity: "High",
      priority: "High",
      type: "Overdue Critical Follow-ups",
      category: "Overdue Critical Follow-ups",
      recommendedActions: "Contact patient and request home visit reschedule if unavailable.",
      createdAt: "Yesterday, 05:30 PM",
      dateISO: _daysAgoISO(1),
      status: "New",
      escalationHistory: [],
      history: [
        { action: "Alert Generated", detail: "Overdue follow-up flagged (simulated).", timestamp: "Yesterday, 05:30 PM", by: "Medora Alert Engine (Simulated)" }
      ],
      syncStatus: "Synced"
    }
  ],
  referrals: [
    {
      id: "REF-401",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4102",
      patientName: "Ramesh Patel",
      type: "Doctor",
      destination: "Medora Hospital — General Medicine OPD",
      facility: "Medora Hospital — General Medicine OPD",
      department: "General Medicine",
      providerName: "Dr. Rajesh Kulkarni",
      reason: "Doctor review for persistent elevated blood pressure readings",
      symptoms: "Occasional morning headache reported by patient.",
      observations: "Recent home reading 142/90 mmHg (demo).",
      priority: "Urgent",
      referralDate: _todayISO(),
      status: "Submitted",
      deliveryStatus: "Delivered (Simulated)",
      syncStatus: "Synced",
      consentCaptured: true,
      documents: "",
      appointment: null,
      receivingResponse: "Awaiting OPD review (simulated).",
      outcome: "",
      followUpInstructions: "Confirm patient attendance at OPD desk.",
      rejectionReason: "",
      version: 1,
      previousVersions: [],
      updatedAt: "Today, 08:40 AM",
      timeline: [
        { event: "Referral created", date: _todayISO(), time: "08:35 AM", by: "Anita Verma (CHW-2041)", remarks: "Created from dashboard follow-up." },
        { event: "Referral submitted", date: _todayISO(), time: "08:40 AM", by: "Anita Verma (CHW-2041)", remarks: "Sent to General Medicine OPD (simulated)." }
      ],
      followUps: []
    },
    {
      id: "REF-402",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4309",
      patientName: "Kavita Devi",
      type: "Specialist",
      destination: "Medora Hospital — Maternity Unit",
      facility: "Medora Hospital — Maternity Unit",
      department: "Obstetrics & Gynecology",
      providerName: "Dr. Sneha Joshi",
      reason: "Routine specialist evaluation",
      symptoms: "None reported.",
      observations: "Routine antenatal referral.",
      priority: "Routine",
      referralDate: _daysAgoISO(1),
      status: "Accepted",
      deliveryStatus: "Delivered (Simulated)",
      syncStatus: "Synced",
      consentCaptured: true,
      documents: "",
      appointment: { date: _daysAgoISO(-2), time: "11:00 AM", location: "OPD Room 204" },
      receivingResponse: "Accepted by Maternity Unit (simulated).",
      outcome: "",
      followUpInstructions: "Remind patient to bring previous records.",
      rejectionReason: "",
      version: 1,
      previousVersions: [],
      updatedAt: "Yesterday, 03:15 PM",
      timeline: [
        { event: "Referral created", date: _daysAgoISO(1), time: "10:15 AM", by: "Anita Verma (CHW-2041)", remarks: "" },
        { event: "Referral submitted", date: _daysAgoISO(1), time: "10:18 AM", by: "Anita Verma (CHW-2041)", remarks: "Simulated submission." },
        { event: "Accepted by receiving team", date: _daysAgoISO(1), time: "03:15 PM", by: "Maternity Unit (Simulated)", remarks: "Appointment slot pending confirmation." }
      ],
      followUps: []
    },
    {
      id: "REF-403",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4210",
      patientName: "Suresh Nair",
      type: "Hospital",
      destination: "Medora Hospital — Outpatient Desk",
      facility: "Medora Hospital — Outpatient Desk",
      department: "General Medicine",
      providerName: "",
      reason: "Post-discharge follow-up check",
      symptoms: "",
      observations: "Missing contact confirmation.",
      priority: "Routine",
      referralDate: _daysAgoISO(3),
      status: "Rejected",
      deliveryStatus: "Delivered (Simulated)",
      syncStatus: "Synced",
      consentCaptured: true,
      documents: "",
      appointment: null,
      receivingResponse: "Returned for correction (simulated).",
      outcome: "Referral rejected",
      followUpInstructions: "Attach updated discharge reference and resubmit.",
      rejectionReason: "Incomplete referral notes and missing prior visit date.",
      version: 1,
      previousVersions: [],
      updatedAt: _daysAgoISO(2) + " 04:00 PM",
      timeline: [
        { event: "Referral created", date: _daysAgoISO(3), time: "09:10 AM", by: "Anita Verma (CHW-2041)", remarks: "" },
        { event: "Referral submitted", date: _daysAgoISO(3), time: "09:12 AM", by: "Anita Verma (CHW-2041)", remarks: "" },
        { event: "Received by facility", date: _daysAgoISO(2), time: "04:00 PM", by: "OPD Desk (Simulated)", remarks: "Rejected: Incomplete referral notes and missing prior visit date." }
      ],
      followUps: []
    }
  ],
  households: [
    {
      id: "HH-2026-001",
      tempId: null,
      assignedChwId: "CHW-2041",
      assignedChwName: "Anita Verma",
      headName: "Ramesh Patel",
      mobile: "9820112233",
      altMobile: "9820112234",
      totalMembers: 3,
      registrationDate: _daysAgoISO(14),
      address: {
        houseNo: "14",
        street: "Shivaji Nagar",
        village: "Sector 4",
        district: "Pune",
        state: "Maharashtra",
        pin: "411004",
        landmark: "Near Water Tank"
      },
      gps: {
        captured: true,
        lat: 18.520430,
        lng: 73.856743,
        capturedAt: _daysAgoISO(14) + " 10:12 AM"
      },
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(2) + " 11:20 AM",
      members: [
        {
          id: "MEM-1001",
          fullName: "Ramesh Patel",
          relationship: "Self (Family Head)",
          dobOrAge: "54 yrs",
          gender: "Male",
          mobile: "9820112233",
          patientId: "MED-PT-4102",
          isHead: true
        },
        {
          id: "MEM-1002",
          fullName: "Sita Patel",
          relationship: "Spouse",
          dobOrAge: "49 yrs",
          gender: "Female",
          mobile: "9820112234",
          patientId: "",
          isHead: false
        },
        {
          id: "MEM-1003",
          fullName: "Rohan Patel",
          relationship: "Son",
          dobOrAge: "22 yrs",
          gender: "Male",
          mobile: "",
          patientId: "",
          isHead: false
        }
      ],
      history: [
        {
          id: "HIS-1",
          action: "Household Registered",
          detail: "Initial household record created with 3 family members.",
          timestamp: _daysAgoISO(14) + " 10:15 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "HH-2026-002",
      tempId: null,
      assignedChwId: "CHW-2041",
      assignedChwName: "Anita Verma",
      headName: "Meena Sharma",
      mobile: "9890223344",
      altMobile: "",
      totalMembers: 2,
      registrationDate: _daysAgoISO(10),
      address: {
        houseNo: "27",
        street: "Gandhi Colony",
        village: "Sector 4",
        district: "Pune",
        state: "Maharashtra",
        pin: "411004",
        landmark: "Opposite Primary School"
      },
      gps: {
        captured: true,
        lat: 18.524100,
        lng: 73.859800,
        capturedAt: _daysAgoISO(10) + " 09:40 AM"
      },
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(1) + " 04:05 PM",
      members: [
        {
          id: "MEM-2001",
          fullName: "Meena Sharma",
          relationship: "Self (Family Head)",
          dobOrAge: "28 yrs",
          gender: "Female",
          mobile: "9890223344",
          patientId: "MED-PT-4188",
          isHead: true
        },
        {
          id: "MEM-2002",
          fullName: "Vikram Sharma",
          relationship: "Spouse",
          dobOrAge: "31 yrs",
          gender: "Male",
          mobile: "",
          patientId: "",
          isHead: false
        }
      ],
      history: [
        {
          id: "HIS-2",
          action: "Household Registered",
          detail: "Initial household record created with 2 family members.",
          timestamp: _daysAgoISO(10) + " 09:42 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "HH-2026-003",
      tempId: null,
      assignedChwId: "CHW-2041",
      assignedChwName: "Anita Verma",
      headName: "Suresh Nair",
      mobile: "9765334455",
      altMobile: "",
      totalMembers: 4,
      registrationDate: _daysAgoISO(6),
      address: {
        houseNo: "3B",
        street: "Lakeview Lane",
        village: "Sector 5",
        district: "Pune",
        state: "Maharashtra",
        pin: "411005",
        landmark: "Behind Community Hall"
      },
      gps: {
        captured: false,
        lat: null,
        lng: null,
        capturedAt: ""
      },
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(6) + " 02:18 PM",
      members: [
        {
          id: "MEM-3001",
          fullName: "Suresh Nair",
          relationship: "Self (Family Head)",
          dobOrAge: "61 yrs",
          gender: "Male",
          mobile: "9765334455",
          patientId: "MED-PT-4210",
          isHead: true
        },
        {
          id: "MEM-3002",
          fullName: "Lakshmi Nair",
          relationship: "Spouse",
          dobOrAge: "57 yrs",
          gender: "Female",
          mobile: "",
          patientId: "",
          isHead: false
        },
        {
          id: "MEM-3003",
          fullName: "Arjun Nair",
          relationship: "Son",
          dobOrAge: "29 yrs",
          gender: "Male",
          mobile: "",
          patientId: "",
          isHead: false
        },
        {
          id: "MEM-3004",
          fullName: "Divya Nair",
          relationship: "Daughter-in-law",
          dobOrAge: "26 yrs",
          gender: "Female",
          mobile: "",
          patientId: "",
          isHead: false
        }
      ],
      history: [
        {
          id: "HIS-3",
          action: "Household Registered",
          detail: "Initial household record created (manual address, GPS unavailable).",
          timestamp: _daysAgoISO(6) + " 02:18 PM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "HH-2026-004",
      tempId: null,
      assignedChwId: "CHW-2041",
      assignedChwName: "Anita Verma",
      headName: "Sunita Rao",
      mobile: "9812445566",
      altMobile: "",
      totalMembers: 3,
      registrationDate: _daysAgoISO(3),
      address: {
        houseNo: "9",
        street: "Kaveri Road",
        village: "Sector 4",
        district: "Pune",
        state: "Maharashtra",
        pin: "411004",
        landmark: "Near Bus Stop"
      },
      gps: {
        captured: true,
        lat: 18.518900,
        lng: 73.854200,
        capturedAt: _daysAgoISO(3) + " 11:05 AM"
      },
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(3) + " 11:06 AM",
      members: [
        {
          id: "MEM-4001",
          fullName: "Sunita Rao",
          relationship: "Self (Family Head)",
          dobOrAge: "34 yrs",
          gender: "Female",
          mobile: "9812445566",
          patientId: "",
          isHead: true
        },
        {
          id: "MEM-4002",
          fullName: "Prakash Rao",
          relationship: "Spouse",
          dobOrAge: "37 yrs",
          gender: "Male",
          mobile: "",
          patientId: "",
          isHead: false
        },
        {
          id: "MEM-4003",
          fullName: "Aarav Rao",
          relationship: "Child",
          dobOrAge: "4 yrs",
          gender: "Male",
          mobile: "",
          patientId: "MED-PT-4271",
          isHead: false
        }
      ],
      history: [
        {
          id: "HIS-4",
          action: "Household Registered",
          detail: "Initial household record created with 3 family members.",
          timestamp: _daysAgoISO(3) + " 11:06 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "HH-2026-005",
      tempId: null,
      assignedChwId: "CHW-2041",
      assignedChwName: "Anita Verma",
      headName: "Kavita Devi",
      mobile: "9923556677",
      altMobile: "",
      totalMembers: 2,
      registrationDate: _todayISO(),
      address: {
        houseNo: "42",
        street: "Ambedkar Chowk",
        village: "Sector 6",
        district: "Pune",
        state: "Maharashtra",
        pin: "411006",
        landmark: "Beside Ration Shop"
      },
      gps: {
        captured: false,
        lat: null,
        lng: null,
        capturedAt: ""
      },
      syncStatus: "Synced",
      lastUpdatedAt: _todayISO() + " 08:00 AM",
      members: [
        {
          id: "MEM-5001",
          fullName: "Kavita Devi",
          relationship: "Self (Family Head)",
          dobOrAge: "26 yrs",
          gender: "Female",
          mobile: "9923556677",
          patientId: "MED-PT-4309",
          isHead: true
        },
        {
          id: "MEM-5002",
          fullName: "Manoj Kumar",
          relationship: "Spouse",
          dobOrAge: "29 yrs",
          gender: "Male",
          mobile: "",
          patientId: "",
          isHead: false
        }
      ],
      history: [
        {
          id: "HIS-5",
          action: "Household Registered",
          detail: "Initial household record created with 2 family members.",
          timestamp: _todayISO() + " 08:00 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    }
  ],
  patients: [
    {
      id: "MED-PT-4102",
      tempRef: null,
      assignedChwId: "CHW-2041",
      fullName: "Ramesh Patel",
      dobOrAge: "54 yrs",
      gender: "Male",
      mobile: "9820112233",
      altContact: "9820112234",
      nationalId: "",
      emergencyContact: "Sita Patel (9820112234)",
      guardianDetails: "",
      householdId: "HH-2026-001",
      memberId: "MEM-1001",
      relationship: "Self (Family Head)",
      differentAddress: false,
      residentialAddress: "House 14, Shivaji Nagar, Sector 4, Pune, Maharashtra - 411004",
      area: "Sector 4",
      identityStatus: "Verified",
      consentCaptured: true,
      registrationDate: _daysAgoISO(14),
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(2) + " 11:20 AM",
      history: [
        {
          id: "PHIS-1",
          action: "Patient Registered",
          detail: "Linked to central Medora registry and household HH-2026-001.",
          timestamp: _daysAgoISO(14) + " 10:20 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "MED-PT-4188",
      tempRef: null,
      assignedChwId: "CHW-2041",
      fullName: "Meena Sharma",
      dobOrAge: "28 yrs",
      gender: "Female",
      mobile: "9890223344",
      altContact: "",
      nationalId: "",
      emergencyContact: "Vikram Sharma (9890223399)",
      guardianDetails: "",
      householdId: "HH-2026-002",
      memberId: "MEM-2001",
      relationship: "Self (Family Head)",
      differentAddress: false,
      residentialAddress: "House 27, Gandhi Colony, Sector 4, Pune, Maharashtra - 411004",
      area: "Sector 4",
      identityStatus: "Verified",
      consentCaptured: true,
      registrationDate: _daysAgoISO(10),
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(1) + " 04:05 PM",
      history: [
        {
          id: "PHIS-2",
          action: "Patient Registered",
          detail: "Registered and linked to household HH-2026-002.",
          timestamp: _daysAgoISO(10) + " 09:50 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "MED-PT-4210",
      tempRef: null,
      assignedChwId: "CHW-2041",
      fullName: "Suresh Nair",
      dobOrAge: "61 yrs",
      gender: "Male",
      mobile: "9765334455",
      altContact: "",
      nationalId: "",
      emergencyContact: "Lakshmi Nair (9765334455)",
      guardianDetails: "",
      householdId: "HH-2026-003",
      memberId: "MEM-3001",
      relationship: "Self (Family Head)",
      differentAddress: false,
      residentialAddress: "House 3B, Lakeview Lane, Sector 5, Pune, Maharashtra - 411005",
      area: "Sector 5",
      identityStatus: "Verified",
      consentCaptured: true,
      registrationDate: _daysAgoISO(6),
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(6) + " 02:25 PM",
      history: [
        {
          id: "PHIS-3",
          action: "Patient Registered",
          detail: "Registered and linked to household HH-2026-003.",
          timestamp: _daysAgoISO(6) + " 02:25 PM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "MED-PT-4271",
      tempRef: null,
      assignedChwId: "CHW-2041",
      fullName: "Aarav Rao",
      dobOrAge: "4 yrs",
      gender: "Male",
      mobile: "9812445566",
      altContact: "",
      nationalId: "",
      emergencyContact: "Sunita Rao (9812445566)",
      guardianDetails: "Sunita Rao (Mother) — 9812445566",
      householdId: "HH-2026-004",
      memberId: "MEM-4003",
      relationship: "Child",
      differentAddress: false,
      residentialAddress: "House 9, Kaveri Road, Sector 4, Pune, Maharashtra - 411004",
      area: "Sector 4",
      identityStatus: "Verified",
      consentCaptured: true,
      registrationDate: _daysAgoISO(3),
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(3) + " 11:12 AM",
      history: [
        {
          id: "PHIS-4",
          action: "Patient Registered",
          detail: "Minor registered with guardian Sunita Rao.",
          timestamp: _daysAgoISO(3) + " 11:12 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      id: "MED-PT-4309",
      tempRef: null,
      assignedChwId: "CHW-2041",
      fullName: "Kavita Devi",
      dobOrAge: "26 yrs",
      gender: "Female",
      mobile: "9923556677",
      altContact: "",
      nationalId: "",
      emergencyContact: "Manoj Kumar (9923556677)",
      guardianDetails: "",
      householdId: "HH-2026-005",
      memberId: "MEM-5001",
      relationship: "Self (Family Head)",
      differentAddress: false,
      residentialAddress: "House 42, Ambedkar Chowk, Sector 6, Pune, Maharashtra - 411006",
      area: "Sector 6",
      identityStatus: "Verified",
      consentCaptured: true,
      registrationDate: _todayISO(),
      syncStatus: "Synced",
      lastUpdatedAt: _todayISO() + " 08:10 AM",
      history: [
        {
          id: "PHIS-5",
          action: "Patient Registered",
          detail: "Registered and linked to household HH-2026-005.",
          timestamp: _todayISO() + " 08:10 AM",
          by: "Anita Verma (CHW-2041)"
        }
      ]
    },
    {
      // Fictional central registry record not yet linked to CHW household (for Find/Link demo)
      id: "MED-PT-5012",
      tempRef: null,
      assignedChwId: null,
      fullName: "Vikram Sharma",
      dobOrAge: "31 yrs",
      gender: "Male",
      mobile: "9890223399",
      altContact: "",
      nationalId: "",
      emergencyContact: "Meena Sharma (9890223344)",
      guardianDetails: "",
      householdId: "",
      memberId: "",
      relationship: "",
      differentAddress: false,
      residentialAddress: "Sector 4, Pune",
      area: "Sector 4",
      identityStatus: "Verified (Central Registry)",
      consentCaptured: true,
      registrationDate: _daysAgoISO(25),
      syncStatus: "Synced",
      lastUpdatedAt: _daysAgoISO(25) + " 03:00 PM",
      history: [
        {
          id: "PHIS-6",
          action: "Registered at Reception",
          detail: "Created via Reception Portal (demo central registry record).",
          timestamp: _daysAgoISO(25) + " 03:00 PM",
          by: "Reception Desk"
        }
      ]
    }
  ],
  identityStewardQueue: [],
  vitalsRecords: [
    {
      id: "VIT-1001",
      patientId: "MED-PT-4102",
      patientName: "Ramesh Patel",
      visitId: "VIS-101",
      recordedAt: _daysAgoISO(2) + " 09:40",
      recordedBy: "Anita Verma (CHW-2041)",
      bpSystolic: 142,
      bpDiastolic: 90,
      pulse: 78,
      temp: 36.8,
      tempUnit: "C",
      heightCm: 168,
      weightKg: 74,
      bmi: 26.2,
      spo2: 98,
      bloodSugar: 112,
      sugarUnit: "mg/dL",
      sugarType: "Fasting",
      notes: "Demo baseline record.",
      unavailableReason: "",
      assessmentStatus: "Clinical assessment unavailable (demo)",
      isDraft: false,
      syncStatus: "Synced",
      rechecks: []
    }
  ],
  screeningRecords: [
    {
      id: "SCR-2001",
      patientId: "MED-PT-4188",
      patientName: "Meena Sharma",
      visitId: "VIS-102",
      category: "Pregnancy",
      questionnaireVersion: "v1.0-demo",
      recordedAt: _daysAgoISO(7) + " 11:00",
      recordedBy: "Anita Verma (CHW-2041)",
      answers: { pregnancyStatus: "Confirmed", ancRegistered: "Yes", dangerSigns: "No" },
      resultStatus: "Follow-up required",
      notes: "Routine antenatal check reminder (demo).",
      isDraft: false,
      nextDueDate: _daysAgoISO(-14),
      syncStatus: "Synced"
    }
  ],
  escalations: [],
  vaccinations: [
    {
      id: "VAC-501",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4271",
      patientName: "Aarav Rao",
      ageLabel: "4 yrs",
      householdId: "HH-2026-004",
      vaccineName: "DPT Booster",
      doseNumber: "Booster 1",
      dueDate: _todayISO(),
      receivedDate: "",
      location: "Medora Community Clinic",
      administeredBy: "",
      manufacturer: "",
      batchNumber: "",
      expiryDate: "",
      source: "",
      verificationStatus: "Scheduled",
      status: "Due Today",
      nextDose: "",
      remarks: "Routine schedule reminder (demo).",
      cardAttachmentName: "",
      recordedBy: "Anita Verma (CHW-2041)",
      syncStatus: "Synced"
    },
    {
      id: "VAC-502",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4188",
      patientName: "Meena Sharma",
      ageLabel: "28 yrs",
      householdId: "HH-2026-002",
      vaccineName: "Td (Tetanus-Diphtheria)",
      doseNumber: "Dose 2",
      dueDate: _daysAgoISO(3),
      receivedDate: "",
      location: "Medora Hospital Immunization Desk",
      administeredBy: "",
      manufacturer: "",
      batchNumber: "",
      expiryDate: "",
      source: "",
      verificationStatus: "Scheduled",
      status: "Overdue",
      nextDose: "",
      remarks: "Confirm antenatal vaccination status (demo).",
      cardAttachmentName: "",
      recordedBy: "Anita Verma (CHW-2041)",
      syncStatus: "Synced"
    },
    {
      id: "VAC-503",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4271",
      patientName: "Aarav Rao",
      ageLabel: "4 yrs",
      householdId: "HH-2026-004",
      vaccineName: "MMR",
      doseNumber: "Dose 1",
      dueDate: _daysAgoISO(60),
      receivedDate: _daysAgoISO(58),
      location: "Medora Hospital",
      administeredBy: "Staff Nurse Priya",
      manufacturer: "DemoBio",
      batchNumber: "DB-2026-44",
      expiryDate: "2027-08-01",
      source: "Vaccination card",
      verificationStatus: "Verified (Card)",
      status: "Completed",
      nextDose: "Check schedule with clinic",
      remarks: "Verified from physical card (demo).",
      cardAttachmentName: "",
      recordedBy: "Anita Verma (CHW-2041)",
      syncStatus: "Synced"
    }
  ],
  carePrograms: [
    {
      id: "CP-701",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4102",
      patientName: "Ramesh Patel",
      programName: "Hypertension Monitoring",
      objective: "Regular blood pressure tracking and clinic follow-up support.",
      assignedBy: "Dr. Rajesh Kulkarni",
      enrollmentDate: _daysAgoISO(30),
      duration: "6 months",
      monitoringFrequency: "Weekly",
      careInstructions: "Record blood pressure during home visit, check medicine adherence, and encourage scheduled OPD reviews.",
      nextFollowUp: _todayISO(),
      status: "Active",
      activities: [
        {
          id: "ACT-701-1",
          title: "Record blood pressure",
          instructions: "Use Health Checks → Record Vitals and save readings.",
          dueDate: _todayISO(),
          status: "Pending",
          shortcutType: "vitals",
          notes: ""
        },
        {
          id: "ACT-701-2",
          title: "Check medication adherence",
          instructions: "Ask patient if prescribed medicines are being taken regularly (do not change doses).",
          dueDate: _todayISO(),
          status: "Pending",
          shortcutType: "note",
          notes: ""
        },
        {
          id: "ACT-701-3",
          title: "Provide health education",
          instructions: "Share low-salt diet and warning sign awareness.",
          dueDate: _daysAgoISO(7),
          status: "Completed",
          shortcutType: "note",
          notes: "Discussed during previous visit."
        }
      ],
      monitoring: [
        {
          id: "MON-1",
          date: _daysAgoISO(7),
          activity: "Blood pressure check",
          value: "142/90 mmHg",
          previousValue: "146/92 mmHg",
          status: "Follow-up required",
          actionTaken: "Reminded patient about OPD review.",
          recordedBy: "Anita Verma (CHW-2041)"
        }
      ],
      history: [
        { action: "Enrolled in Program", detail: "Assigned by Dr. Rajesh Kulkarni (simulated).", timestamp: _daysAgoISO(30) + " 10:00 AM", by: "Care Program Team" }
      ]
    },
    {
      id: "CP-702",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4188",
      patientName: "Meena Sharma",
      programName: "Maternal Care",
      objective: "Routine antenatal home support and timely clinic reminders.",
      assignedBy: "Dr. Sneha Joshi",
      enrollmentDate: _daysAgoISO(45),
      duration: "9 months",
      monitoringFrequency: "Bi-weekly",
      careInstructions: "Conduct pregnancy screening checklist, confirm antenatal check-ups, and verify vaccination status.",
      nextFollowUp: _daysAgoISO(-2),
      status: "Active",
      activities: [
        {
          id: "ACT-702-1",
          title: "Conduct health screening",
          instructions: "Complete Pregnancy screening questionnaire in Health Checks.",
          dueDate: _daysAgoISO(-2),
          status: "Pending",
          shortcutType: "screening",
          notes: ""
        },
        {
          id: "ACT-702-2",
          title: "Check vaccination status",
          instructions: "Verify Td dose status in Vaccinations tab.",
          dueDate: _daysAgoISO(3),
          status: "Pending",
          shortcutType: "vaccination",
          notes: ""
        }
      ],
      monitoring: [],
      history: [
        { action: "Enrolled in Program", detail: "Assigned by Dr. Sneha Joshi (simulated).", timestamp: _daysAgoISO(45) + " 02:30 PM", by: "Care Program Team" }
      ]
    },
    {
      id: "CP-703",
      assignedChwId: "CHW-2041",
      patientId: "MED-PT-4271",
      patientName: "Aarav Rao",
      programName: "Child Health",
      objective: "Track routine growth checks and immunization reminders.",
      assignedBy: "Dr. Sneha Joshi",
      enrollmentDate: _daysAgoISO(20),
      duration: "12 months",
      monitoringFrequency: "Monthly",
      careInstructions: "Confirm upcoming vaccination doses and record child health screening notes.",
      nextFollowUp: _daysAgoISO(-5),
      status: "Active",
      activities: [
        {
          id: "ACT-703-1",
          title: "Check vaccination status",
          instructions: "Confirm DPT Booster reminder with parent/guardian.",
          dueDate: _todayISO(),
          status: "Pending",
          shortcutType: "vaccination",
          notes: ""
        }
      ],
      monitoring: [],
      history: [
        { action: "Enrolled in Program", detail: "Assigned by Dr. Sneha Joshi (simulated).", timestamp: _daysAgoISO(20) + " 11:00 AM", by: "Care Program Team" }
      ]
    }
  ],
  careHistory: [],
  reportExports: [],
  hrProfile: {
    employeeId: "EMP-2041",
    dob: "1992-04-16",
    gender: "Female",
    residentialAddress: "Flat 12, Shanti Heights, Sector 4, Pune, Maharashtra - 411004",
    department: "Community Health Outreach",
    employeeType: "Full-Time",
    joiningDate: "2023-03-01",
    employmentStatus: "Active",
    district: "Pune",
    cityVillage: "Pune City",
    localities: ["Sector 4 — Shivaji Nagar", "Sector 5 — Lakeview Lane", "Sector 6 — Ambedkar Chowk"],
    ward: "Zone B — Ward 14",
    assignmentStartDate: "2023-03-15",
    supervisor: {
      name: "Dr. Rajesh Kulkarni",
      employeeId: "EMP-1008",
      designation: "Medical Officer — Community Health",
      department: "Community Health Outreach",
      phone: "9820001122",
      email: "r.kulkarni@medora.demo"
    },
    shift: {
      today: "Morning Field Shift (08:00 AM – 04:00 PM)",
      weeklyOff: "Sunday",
      duty: "Zone B Door-to-Door Visits & Follow-ups",
      schedule: [
        { day: "Mon – Fri", time: "08:00 AM – 04:00 PM", type: "Field Duty" },
        { day: "Saturday", time: "09:00 AM – 01:00 PM", type: "Clinic Support" },
        { day: "Sunday", time: "Weekly Off", type: "Off" }
      ]
    },
    leaves: {
      balance: { casual: 6, sick: 8, annual: 10 },
      requests: [
        { id: "LV-101", type: "Casual Leave", from: _daysAgoISO(20), to: _daysAgoISO(20), reason: "Family event", status: "Approved" }
      ]
    }
  },
  registeredDevices: [
    {
      id: "DEV-CHW-01",
      name: "Field Tablet (Samsung Tab A8)",
      type: "Tablet",
      os: "Android 14",
      registeredDate: "2025-11-10",
      lastActiveAt: "Today, 11:45 AM",
      isCurrent: true,
      status: "Active"
    },
    {
      id: "DEV-CHW-02",
      name: "Personal Phone (OnePlus Nord)",
      type: "Mobile",
      os: "Android 14",
      registeredDate: "2025-06-18",
      lastActiveAt: "Yesterday, 06:10 PM",
      isCurrent: false,
      status: "Active"
    }
  ],
  securityIncidents: [],
  activityLog: []
};

const DataStore = {
  STORAGE_KEY: "medora_chw_portal_data_v2",
  DEMO_PW_KEY: "medora_chw_demo_password_v1",
  _cache: null,

  get() {
    if (this._cache) return this._cache;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        this._cache = this._mergeDefaults(this._decode(raw), DEFAULT_CHW_DATA);
        return this._cache;
      }
    } catch (e) {
      console.warn("Unable to read CHW demo store:", e);
    }
    this._cache = JSON.parse(JSON.stringify(DEFAULT_CHW_DATA));
    this.save();
    return this._cache;
  },

  // Lightweight obfuscation wrapper for demo local storage
  // (Production should use WebCrypto encryption or secure server-backed storage)
  _encode(obj) {
    const json = JSON.stringify(obj);
    return "enc1:" + btoa(unescape(encodeURIComponent(json)));
  },

  _decode(str) {
    if (typeof str === "string" && str.startsWith("enc1:")) {
      return JSON.parse(decodeURIComponent(escape(atob(str.slice(5)))));
    }
    return JSON.parse(str);
  },

  _mergeDefaults(target, defaults) {
    const out = Object.assign({}, defaults, target || {});
    out.profile = Object.assign({}, defaults.profile, (target && target.profile) || {});
    out.settings = Object.assign({}, defaults.settings, (target && target.settings) || {});
    out.settings.notifications = Object.assign(
      {},
      defaults.settings.notifications,
      (target && target.settings && target.settings.notifications) || {}
    );
    out.syncState = Object.assign({}, defaults.syncState, (target && target.syncState) || {});
    out.syncState.pendingQueue = Array.isArray(out.syncState.pendingQueue) ? out.syncState.pendingQueue : [];
    out.syncState.failedQueue = Array.isArray(out.syncState.failedQueue) ? out.syncState.failedQueue : [];
    out.syncState.conflicts = Array.isArray(out.syncState.conflicts) ? out.syncState.conflicts : [];
    out.syncState.syncHistory = Array.isArray(out.syncState.syncHistory) ? out.syncState.syncHistory : [];
    out.notifications = Array.isArray(out.notifications) ? out.notifications : defaults.notifications;
    out.visits = Array.isArray(out.visits) ? out.visits : defaults.visits;
    out.tasks = Array.isArray(out.tasks) ? out.tasks : defaults.tasks;
    out.alerts = Array.isArray(out.alerts) ? out.alerts : defaults.alerts;
    out.referrals = Array.isArray(out.referrals) ? out.referrals : defaults.referrals;
    out.households = Array.isArray(out.households) ? out.households : defaults.households;
    out.patients = Array.isArray(out.patients) ? out.patients : defaults.patients;
    out.identityStewardQueue = Array.isArray(out.identityStewardQueue) ? out.identityStewardQueue : [];
    out.vitalsRecords = Array.isArray(out.vitalsRecords) ? out.vitalsRecords : defaults.vitalsRecords;
    out.screeningRecords = Array.isArray(out.screeningRecords) ? out.screeningRecords : defaults.screeningRecords;
    out.escalations = Array.isArray(out.escalations) ? out.escalations : [];
    out.vaccinations = Array.isArray(out.vaccinations) ? out.vaccinations : defaults.vaccinations;
    out.carePrograms = Array.isArray(out.carePrograms) ? out.carePrograms : defaults.carePrograms;
    out.careHistory = Array.isArray(out.careHistory) ? out.careHistory : [];
    out.activityLog = Array.isArray(out.activityLog) ? out.activityLog : [];
    return out;
  },

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, this._encode(this._cache || DEFAULT_CHW_DATA));
    } catch (e) {
      console.warn("Unable to persist CHW demo store:", e);
    }
  },

  getProfile() { return this.get().profile; },

  updateProfile(updates) {
    const data = this.get();
    Object.assign(data.profile, updates);
    this.save();
    return data.profile;
  },

  getSettings() { return this.get().settings; },

  updateSettings(updates) {
    const data = this.get();
    if (updates.notifications) {
      data.settings.notifications = Object.assign({}, data.settings.notifications, updates.notifications);
    }
    if (typeof updates.language === "string") data.settings.language = updates.language;
    if (typeof updates.autoLockMinutes === "number") data.settings.autoLockMinutes = updates.autoLockMinutes;
    this.save();
    return data.settings;
  },

  getNotifications() { return this.get().notifications || []; },

  markAllNotificationsRead() {
    this.get().notifications.forEach(n => { n.unread = false; });
    this.save();
  },

  getVisits() {
    const chwId = this.getProfile().id;
    return (this.get().visits || []).filter(v => v.assignedChwId === chwId);
  },

  getTasks() {
    const chwId = this.getProfile().id;
    return (this.get().tasks || []).filter(t => t.assignedChwId === chwId);
  },

  getAlerts() {
    const chwId = this.getProfile().id;
    return (this.get().alerts || []).filter(a => a.assignedChwId === chwId);
  },

  getReferrals() {
    const chwId = this.getProfile().id;
    return (this.get().referrals || []).filter(r => r.assignedChwId === chwId);
  },

  getHouseholds() {
    const chwId = this.getProfile().id;
    return (this.get().households || []).filter(h => h.assignedChwId === chwId);
  },

  getHouseholdById(id) {
    return this.getHouseholds().find(h => h.id === id || (h.tempId && h.tempId === id)) || null;
  },

  getUniqueAreas() {
    const set = new Set();
    this.getHouseholds().forEach(h => {
      if (h.address && h.address.village) set.add(h.address.village);
    });
    return Array.from(set).sort();
  },

  getSyncState() { return this.get().syncState; },

  isEffectivelyOffline() {
    const s = this.getSyncState();
    return s.simulatedOffline || !navigator.onLine;
  },

  setSimulatedOffline(isOff) {
    const s = this.getSyncState();
    s.simulatedOffline = !!isOff;
    s.status = this.isEffectivelyOffline()
      ? "Offline"
      : (s.pendingQueue.length > 0 ? "Pending Uploads" : "Online");
    this.save();
    return s;
  },

  getPendingCount() {
    return (this.getSyncState().pendingQueue || []).length;
  },

  isDataOutdated() {
    const last = this.getSyncState().lastSyncedAt;
    if (!last) return true;
    return (Date.now() - new Date(last).getTime()) > 60 * 60 * 1000;
  },

  queueMutation(entity, recordId, action) {
    const s = this.getSyncState();
    const prof = this.getProfile();
    const exists = s.pendingQueue.find(q => q.entity === entity && q.recordId === recordId);
    if (!exists) {
      s.pendingQueue.push({
        mutationId: "MUT-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        entity,
        recordId,
        action,
        chwId: prof.id,
        retryCount: 0,
        error: "",
        syncStatus: "Pending Sync",
        createdAt: new Date().toISOString()
      });
    }
    if (this.isEffectivelyOffline()) s.status = "Offline";
    this._mirrorQueueToIDB(s.pendingQueue);
    this.save();
  },

  // Lightweight IndexedDB mirror for the demo offline queue
  // (Not encrypted production storage — clears cleanly on browser storage reset)
  _mirrorQueueToIDB(queue) {
    if (!window.indexedDB) return;
    try {
      const req = indexedDB.open("medora_chw_offline_queue_demo", 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("queue")) {
          db.createObjectStore("queue", { keyPath: "mutationId" });
        }
      };
      req.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction("queue", "readwrite");
        const store = tx.objectStore("queue");
        store.clear();
        (queue || []).forEach(item => store.put(item));
      };
    } catch (e) {
      // Ignore IndexedDB errors in restricted contexts
    }
  },

  _entityOrder(entity) {
    const order = ["household", "patient", "visit", "vitals", "screening", "vaccination", "care_program", "referral", "alert", "escalation", "task"];
    const idx = order.indexOf(entity);
    return idx === -1 ? 99 : idx;
  },

  performSimulatedSync() {
    return new Promise((resolve) => {
      const data = this.get();
      const s = data.syncState;
      if (this.isEffectivelyOffline()) {
        s.status = "Offline";
        s.lastError = "No internet connection. Changes remain queued locally.";
        this.save();
        resolve({ ok: false, message: s.lastError, syncedCount: 0 });
        return;
      }

      s.status = "Syncing";
      s.lastError = "";
      this.save();

      setTimeout(() => {
        const syncedCount = s.pendingQueue.length;
        const processedIds = new Set();
        const orderedQueue = s.pendingQueue.slice().sort((a, b) => this._entityOrder(a.entity) - this._entityOrder(b.entity));
        s.syncHistory = Array.isArray(s.syncHistory) ? s.syncHistory : [];

        orderedQueue.forEach(item => {
          if (processedIds.has(item.recordId)) return;
          processedIds.add(item.recordId);
          s.syncHistory.unshift({
            mutationId: item.mutationId,
            entity: item.entity,
            recordId: item.recordId,
            action: item.action,
            status: "Synced (Simulated)",
            syncedAt: new Date().toLocaleString()
          });

          if (item.entity === "household") {
            const hh = data.households.find(h => h.id === item.recordId || h.tempId === item.recordId);
            if (hh) {
              if (hh.id.startsWith("TMP-HH-")) {
                hh.tempId = hh.id;
                hh.id = this.generatePermanentHouseholdId();
              }
              hh.syncStatus = "Synced";
              hh.history.unshift({
                id: "HIS-" + Date.now() + "-" + Math.floor(Math.random() * 100),
                action: "Synced to Medora (Simulated)",
                detail: hh.tempId
                  ? `Assigned permanent ID ${hh.id} (from ${hh.tempId}).`
                  : "Record synchronized without duplicates.",
                timestamp: new Date().toLocaleString(),
                by: "Sync Service (Simulated)"
              });
            }
          } else if (item.entity === "patient") {
            const pt = data.patients.find(p => p.id === item.recordId || p.tempRef === item.recordId);
            if (pt) {
              const dupCheck = this.findPotentialPatientDuplicates(pt, pt.id);
              if (pt.id.startsWith("TMP-PT-") && dupCheck.length > 0 && dupCheck.some(d => d.reasons.includes("Name and age/DOB match"))) {
                pt.syncStatus = "Conflict";
                this.flagDuplicateForIdentitySteward(pt, dupCheck);
              } else {
                const oldRef = pt.id;
                if (pt.id.startsWith("TMP-PT-")) {
                  pt.tempRef = pt.id;
                  pt.id = this.generatePermanentPatientId();
                }
                pt.syncStatus = "Synced";
                pt.identityStatus = "Verified";
                // Reflect permanent Medora ID in linked household member
                if (pt.householdId && pt.memberId) {
                  const hh = data.households.find(h => h.id === pt.householdId);
                  const mem = hh?.members?.find(m => m.id === pt.memberId || m.patientId === oldRef);
                  if (mem) mem.patientId = pt.id;
                }
                pt.history.unshift({
                  id: "PHIS-" + Date.now() + "-" + Math.floor(Math.random() * 100),
                  action: "Synced to Central Registry (Simulated)",
                  detail: pt.tempRef
                    ? `Permanent Medora ID ${pt.id} assigned (from ${pt.tempRef}).`
                    : "Patient record synchronized without duplicates.",
                  timestamp: new Date().toLocaleString(),
                  by: "Identity Service (Simulated)"
                });
              }
            }
          } else if (item.entity === "visit") {
            const v = data.visits.find(x => x.id === item.recordId);
            if (v) {
              v.syncStatus = "Synced";
              v.history = Array.isArray(v.history) ? v.history : [];
              v.history.unshift({
                action: "Synced to Scheduling Service (Simulated)",
                detail: `Visit status (${v.status}) synchronized without duplicates.`,
                timestamp: new Date().toLocaleString(),
                by: "Sync Service (Simulated)"
              });
            }
          } else if (item.entity === "vitals") {
            const vr = (data.vitalsRecords || []).find(x => x.id === item.recordId);
            if (vr) vr.syncStatus = "Synced";
          } else if (item.entity === "screening") {
            const sr = (data.screeningRecords || []).find(x => x.id === item.recordId);
            if (sr) sr.syncStatus = "Synced";
          } else if (item.entity === "escalation") {
            const escItem = (data.escalations || []).find(x => x.id === item.recordId);
            if (escItem) escItem.deliveryStatus = "Sent (Simulated)";
          } else if (item.entity === "vaccination") {
            const vac = (data.vaccinations || []).find(x => x.id === item.recordId);
            if (vac) vac.syncStatus = "Synced";
          } else if (item.entity === "care_program") {
            const cp = (data.carePrograms || []).find(x => x.id === item.recordId);
            if (cp) cp.syncStatus = "Synced";
          } else if (item.entity === "referral") {
            const ref = (data.referrals || []).find(x => x.id === item.recordId);
            if (ref) {
              ref.syncStatus = "Synced";
              if (ref.status === "Submitted") {
                ref.deliveryStatus = "Delivered (Simulated)";
                ref.timeline = Array.isArray(ref.timeline) ? ref.timeline : [];
                ref.timeline.push({
                  event: "Referral submitted",
                  date: _todayISO(),
                  time: new Date().toLocaleTimeString(),
                  by: "Sync Service (Simulated)",
                  remarks: "Queued referral delivered to receiving portal (simulated)."
                });
              }
            }
          } else if (item.entity === "task") {
            const tk = (data.tasks || []).find(x => x.id === item.recordId);
            if (tk) {
              tk.syncStatus = "Synced";
              (tk.comments || []).forEach(c => { if (c.syncStatus === "Pending Sync") c.syncStatus = "Synced"; });
              (tk.attachments || []).forEach(a => { if (a.syncStatus === "Pending Sync") a.syncStatus = "Synced"; });
            }
          } else if (item.entity === "alert") {
            const al = (data.alerts || []).find(x => x.id === item.recordId);
            if (al) al.syncStatus = "Synced";
          } else if (item.entity === "review") {
            const rv = (data.supervisorReviews || []).find(x => x.id === item.recordId);
            if (rv && rv.status === "Pending Sync") rv.status = "Pending Review";
          }
        });

        s.pendingQueue = [];
        this._mirrorQueueToIDB([]);
        s.lastSyncedAt = new Date().toISOString();
        s.status = s.conflicts.length ? "Conflict Detected" : "Online";
        s.lastError = "";
        if (s.syncHistory.length > 100) s.syncHistory.length = 100;
        this.save();
        resolve({
          ok: true,
          syncedCount,
          message: syncedCount > 0
            ? `${syncedCount} queued record(s) synchronized (simulated).`
            : "All records are up to date (simulated)."
        });
      }, 850);
    });
  },

  generatePermanentHouseholdId() {
    const year = new Date().getFullYear();
    const nums = this.get().households.map(h => {
      const m = String(h.id || "").match(/HH-\d{4}-(\d+)/);
      return m ? parseInt(m[1], 10) : 0;
    });
    const next = (nums.length ? Math.max(...nums) : 0) + 1;
    return `HH-${year}-${String(next).padStart(3, "0")}`;
  },

  generateTempHouseholdId() {
    return `TMP-HH-${String(Date.now()).slice(-6)}`;
  },

  saveHousehold(record, isEdit = false) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();

    if (isEdit) {
      const idx = data.households.findIndex(h => h.id === record.id);
      if (idx === -1) return null;
      const updated = Object.assign({}, data.households[idx], record, {
        syncStatus: offline ? "Pending Sync" : "Synced",
        lastUpdatedAt: nowLabel
      });
      updated.history = Array.isArray(updated.history) ? updated.history : [];
      updated.history.unshift({
        id: "HIS-" + Date.now(),
        action: offline ? "Household Updated Offline" : "Household Updated",
        detail: `Updated household details (${updated.members.length} members).`,
        timestamp: nowLabel,
        by: `${prof.name} (${prof.id})`
      });
      data.households[idx] = updated;
      if (offline) this.queueMutation("household", updated.id, "update");
      this.save();
      this.logActivity("Household Updated", `Updated ${updated.id} (${updated.headName})`);
      return updated;
    }

    const newId = offline ? this.generateTempHouseholdId() : this.generatePermanentHouseholdId();
    const created = Object.assign({}, record, {
      id: newId,
      tempId: offline ? newId : null,
      assignedChwId: prof.id,
      assignedChwName: prof.name,
      registrationDate: record.registrationDate || _todayISO(),
      syncStatus: offline ? "Pending Sync" : "Synced",
      lastUpdatedAt: nowLabel,
      history: [
        {
          id: "HIS-" + Date.now(),
          action: offline ? "Registered Offline (Pending Sync)" : "Household Registered",
          detail: `Created with ${record.members.length} family member(s).`,
          timestamp: nowLabel,
          by: `${prof.name} (${prof.id})`
        }
      ]
    });

    data.households.unshift(created);
    if (offline) {
      this.queueMutation("household", created.id, "create");
    } else {
      data.syncState.lastSyncedAt = new Date().toISOString();
    }
    this.save();
    this.logActivity("Household Registered", `Registered ${created.id} (${created.headName})`);
    return created;
  },

  addOrUpdateMember(householdId, member, isEdit = false) {
    const data = this.get();
    const prof = this.getProfile();
    const hh = data.households.find(h => h.id === householdId);
    if (!hh) return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();

    if (isEdit) {
      const mIdx = hh.members.findIndex(m => m.id === member.id);
      if (mIdx === -1) return null;
      hh.members[mIdx] = Object.assign({}, hh.members[mIdx], member);
      hh.history.unshift({
        id: "HIS-" + Date.now(),
        action: "Family Member Updated",
        detail: `Updated ${member.fullName} (${member.relationship}).`,
        timestamp: nowLabel,
        by: `${prof.name} (${prof.id})`
      });
    } else {
      const newMem = Object.assign({}, member, {
        id: "MEM-" + Date.now(),
        isHead: false
      });
      hh.members.push(newMem);
      hh.history.unshift({
        id: "HIS-" + Date.now(),
        action: "Family Member Added",
        detail: `Added ${newMem.fullName} (${newMem.relationship}).`,
        timestamp: nowLabel,
        by: `${prof.name} (${prof.id})`
      });
    }

    hh.totalMembers = hh.members.length;
    hh.lastUpdatedAt = nowLabel;
    hh.syncStatus = offline ? "Pending Sync" : "Synced";
    if (offline) this.queueMutation("household", hh.id, "update");
    this.save();
    return hh;
  },

  _distanceMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = (v) => (v * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  findPotentialDuplicates(candidate, excludeId = null) {
    const cMobile = String(candidate.mobile || "").replace(/\D/g, "");
    const cHead = String(candidate.headName || "").trim().toLowerCase();
    const cAddr = `${candidate.address?.houseNo || ""} ${candidate.address?.street || ""} ${candidate.address?.village || ""}`
      .trim().toLowerCase();
    const cLat = candidate.gps?.captured ? Number(candidate.gps.lat) : null;
    const cLng = candidate.gps?.captured ? Number(candidate.gps.lng) : null;

    const matches = [];
    this.getHouseholds().forEach(h => {
      if (excludeId && h.id === excludeId) return;
      const reasons = [];

      const hMobile = String(h.mobile || "").replace(/\D/g, "");
      if (cMobile && hMobile && cMobile === hMobile) reasons.push("Same mobile number");

      const hHead = String(h.headName || "").trim().toLowerCase();
      if (cHead && hHead && (cHead === hHead || (cHead.length >= 4 && hHead.includes(cHead)))) {
        reasons.push("Similar family head name");
      }

      const hAddr = `${h.address?.houseNo || ""} ${h.address?.street || ""} ${h.address?.village || ""}`
        .trim().toLowerCase();
      if (cAddr && hAddr && cAddr === hAddr) reasons.push("Matching address");

      if (cLat !== null && cLng !== null && h.gps && h.gps.captured) {
        const dist = this._distanceMeters(cLat, cLng, Number(h.gps.lat), Number(h.gps.lng));
        if (dist <= 100) reasons.push(`Close GPS location (~${Math.round(dist)}m away)`);
      }

      if (reasons.length > 0) matches.push({ household: h, reasons });
    });
    return matches;
  },

  logActivity(action, detail) {
    const data = this.get();
    data.activityLog.unshift({
      id: "act-" + Date.now(),
      action,
      detail,
      timestamp: new Date().toLocaleString()
    });
    if (data.activityLog.length > 50) data.activityLog.length = 50;
    this.save();
  },

  getDemoPassword() {
    if (!DEMO_ENVIRONMENT.enabled) return null;
    try {
      const custom = localStorage.getItem(this.DEMO_PW_KEY);
      if (custom) return custom;
    } catch (e) {
      // ignore
    }
    return DEMO_ENVIRONMENT.accounts[0].defaultPassword;
  },

  setDemoPassword(newPassword) {
    if (!DEMO_ENVIRONMENT.enabled) return false;
    try {
      localStorage.setItem(this.DEMO_PW_KEY, newPassword);
      return true;
    } catch (e) {
      return false;
    }
  },

  todayISO: _todayISO,

  formatDateTime(iso) {
    if (!iso) return "Never";
    try {
      return new Date(iso).toLocaleString();
    } catch (e) {
      return iso;
    }
  },

  escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  // --------------------------------------------------------------------------
  // PATIENT REGISTRY (CENTRAL DEMO REGISTRY & CHW-SCOPED ACCESS)
  // --------------------------------------------------------------------------
  maskMobile(num) {
    const d = String(num || "").replace(/\D/g, "");
    if (!d) return "—";
    return d.length >= 4 ? `******${d.slice(-4)}` : "****";
  },

  getAssignedPatients() {
    const chwId = this.getProfile().id;
    return (this.get().patients || []).filter(p => p.assignedChwId === chwId);
  },

  getPatientById(id) {
    return (this.get().patients || []).find(p => p.id === id || (p.tempRef && p.tempRef === id)) || null;
  },

  searchCentralRegistry(rawQuery) {
    const q = String(rawQuery || "").trim().toLowerCase();
    if (!q) return [];
    const offline = this.isEffectivelyOffline();
    const chwId = this.getProfile().id;
    const pool = offline ? this.getAssignedPatients() : (this.get().patients || []);
    return pool.filter(p => {
      const hay = `${p.id} ${p.tempRef || ""} ${p.fullName} ${p.mobile || ""}`.toLowerCase();
      return hay.includes(q);
    }).map(p => ({
      patient: p,
      isAuthorizedFull: p.assignedChwId === chwId,
      canLink: !p.householdId || p.assignedChwId === null
    }));
  },

  generatePermanentPatientId() {
    const nums = (this.get().patients || []).map(p => {
      const m = String(p.id || "").match(/MED-PT-(\d+)/);
      return m ? parseInt(m[1], 10) : 4000;
    });
    const next = (nums.length ? Math.max(...nums) : 4309) + 1;
    return `MED-PT-${next}`;
  },

  generateTempPatientRef() {
    return `TMP-PT-${String(Date.now()).slice(-6)}`;
  },

  findPotentialPatientDuplicates(candidate, excludeId = null) {
    const cId = String(candidate.id || "").trim().toLowerCase();
    const cMobile = String(candidate.mobile || "").replace(/\D/g, "");
    const cName = String(candidate.fullName || "").trim().toLowerCase();
    const cDob = String(candidate.dobOrAge || "").trim().toLowerCase();
    const cNid = String(candidate.nationalId || "").trim().toLowerCase();

    const matches = [];
    (this.get().patients || []).forEach(p => {
      if (excludeId && p.id === excludeId) return;
      const reasons = [];

      if (cId && !cId.startsWith("tmp-") && p.id.toLowerCase() === cId) {
        reasons.push("Exact Medora ID match");
      }
      const pName = String(p.fullName || "").trim().toLowerCase();
      const pDob = String(p.dobOrAge || "").trim().toLowerCase();
      if (cName && pName && cName === pName && cDob && pDob && cDob === pDob) {
        reasons.push("Name and age/DOB match");
      } else if (cName && pName && (cName === pName || (cName.length >= 4 && pName.includes(cName)))) {
        reasons.push("Similar patient name");
      }
      const pMobile = String(p.mobile || "").replace(/\D/g, "");
      if (cMobile && pMobile && cMobile === pMobile) {
        reasons.push("Same mobile number (may be shared family number)");
      }
      if (cNid && p.nationalId && cNid === String(p.nationalId).trim().toLowerCase()) {
        reasons.push("Matching National ID");
      }
      if (reasons.length > 0) matches.push({ patient: p, reasons });
    });
    return matches;
  },

  savePatient(record, isEdit = false) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();

    if (isEdit) {
      const idx = data.patients.findIndex(p => p.id === record.id);
      if (idx === -1) return null;
      const updated = Object.assign({}, data.patients[idx], record, {
        syncStatus: offline ? "Pending Sync" : "Synced",
        lastUpdatedAt: nowLabel
      });
      updated.history = Array.isArray(updated.history) ? updated.history : [];
      updated.history.unshift({
        id: "PHIS-" + Date.now(),
        action: "Details Updated",
        detail: "Authorized demographic details updated.",
        timestamp: nowLabel,
        by: `${prof.name} (${prof.id})`
      });
      data.patients[idx] = updated;
      if (offline) this.queueMutation("patient", updated.id, "update");
      this.save();
      return updated;
    }

    const newId = offline ? this.generateTempPatientRef() : this.generatePermanentPatientId();
    const created = Object.assign({}, record, {
      id: newId,
      tempRef: offline ? newId : null,
      assignedChwId: prof.id,
      identityStatus: offline ? "Pending Verification" : "Verified (Simulated)",
      registrationDate: _todayISO(),
      syncStatus: offline ? "Pending Sync" : "Synced",
      lastUpdatedAt: nowLabel,
      history: [
        {
          id: "PHIS-" + Date.now(),
          action: offline ? "Provisional Offline Registration" : "Patient Registered",
          detail: offline
            ? `Saved offline with temporary reference ${newId}.`
            : `Medora ID ${newId} generated via simulated central identity service.`,
          timestamp: nowLabel,
          by: `${prof.name} (${prof.id})`
        }
      ]
    });

    data.patients.unshift(created);

    // Sync link to household member if provided
    if (created.householdId) {
      const hh = data.households.find(h => h.id === created.householdId);
      if (hh) {
        if (created.memberId) {
          const mem = hh.members.find(m => m.id === created.memberId);
          if (mem) {
            mem.patientId = created.id;
            if (!mem.dobOrAge) mem.dobOrAge = created.dobOrAge;
            if (!mem.gender) mem.gender = created.gender;
          }
        } else {
          const newMem = {
            id: "MEM-" + Date.now(),
            fullName: created.fullName,
            relationship: created.relationship || "Other",
            dobOrAge: created.dobOrAge,
            gender: created.gender,
            mobile: created.mobile || "",
            patientId: created.id,
            isHead: false
          };
          hh.members.push(newMem);
          created.memberId = newMem.id;
          hh.totalMembers = hh.members.length;
        }
        hh.history.unshift({
          id: "HIS-" + Date.now(),
          action: "Patient Linked to Member",
          detail: `Linked ${created.fullName} (${created.id}).`,
          timestamp: nowLabel,
          by: `${prof.name} (${prof.id})`
        });
      }
    }

    if (offline) {
      this.queueMutation("patient", created.id, "create");
    } else {
      data.syncState.lastSyncedAt = new Date().toISOString();
    }
    this.save();
    this.logActivity("Patient Registered", `Registered ${created.id} (${created.fullName})`);
    return created;
  },

  linkExistingPatientToHousehold(patientId, householdId, memberId, relationship = "Other") {
    const data = this.get();
    const prof = this.getProfile();
    const pt = data.patients.find(p => p.id === patientId);
    const hh = data.households.find(h => h.id === householdId);
    if (!pt || !hh) return null;

    const nowLabel = new Date().toLocaleString();
    const offline = this.isEffectivelyOffline();
    pt.assignedChwId = prof.id;
    pt.householdId = hh.id;
    pt.area = hh.address?.village || pt.area;
    pt.relationship = relationship;
    pt.residentialAddress = `${hh.address?.houseNo ? "House " + hh.address.houseNo + ", " : ""}${hh.address?.street || ""}, ${hh.address?.village || ""}, ${hh.address?.district || ""}, ${hh.address?.state || ""} - ${hh.address?.pin || ""}`;
    pt.lastUpdatedAt = nowLabel;
    pt.syncStatus = offline ? "Pending Sync" : "Synced";

    if (memberId) {
      const mem = hh.members.find(m => m.id === memberId);
      if (mem) {
        mem.patientId = pt.id;
        pt.memberId = mem.id;
        pt.relationship = mem.relationship || relationship;
      }
    } else {
      const newMem = {
        id: "MEM-" + Date.now(),
        fullName: pt.fullName,
        relationship: relationship || "Other",
        dobOrAge: pt.dobOrAge,
        gender: pt.gender,
        mobile: pt.mobile || "",
        patientId: pt.id,
        isHead: false
      };
      hh.members.push(newMem);
      hh.totalMembers = hh.members.length;
      pt.memberId = newMem.id;
    }

    pt.history = Array.isArray(pt.history) ? pt.history : [];
    pt.history.unshift({
      id: "PHIS-" + Date.now(),
      action: "Linked to Household",
      detail: `Linked existing Medora ID ${pt.id} to ${hh.headName} Family (${hh.id}).`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });

    hh.history = Array.isArray(hh.history) ? hh.history : [];
    hh.history.unshift({
      id: "HIS-" + Date.now(),
      action: "Existing Patient Linked",
      detail: `Linked ${pt.fullName} (original ID ${pt.id}).`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });

    if (offline) this.queueMutation("patient", pt.id, "update");
    this.save();
    return pt;
  },

  flagDuplicateForIdentitySteward(candidate, matches) {
    const data = this.get();
    const prof = this.getProfile();
    const entry = {
      id: "IDS-" + Date.now(),
      candidateName: candidate.fullName,
      candidateMobile: candidate.mobile,
      candidateRef: candidate.id || "UNSAVED",
      matchedIds: matches.map(m => m.patient.id),
      status: "Pending Identity Steward Review (Simulated)",
      reportedBy: `${prof.name} (${prof.id})`,
      createdAt: new Date().toLocaleString()
    };
    data.identityStewardQueue.unshift(entry);
    this.save();
    return entry;
  },

  // --------------------------------------------------------------------------
  // HOME VISITS LIFECYCLE (CHW-P1-006 & CHW-P1-007)
  // --------------------------------------------------------------------------
  getVisitById(id) {
    return this.getVisits().find(v => v.id === id) || null;
  },

  getVisitsByHousehold(hhId) {
    return this.getVisits().filter(v => v.householdId === hhId);
  },

  getVisitsByPatient(ptId) {
    return this.getVisits().filter(v => v.patientId === ptId);
  },

  isVisitOverdue(v) {
    if (!v) return false;
    if (["Completed", "Missed", "Cancelled", "Rescheduled"].includes(v.status)) return false;
    return !!v.isOverdue || (v.scheduledDate && v.scheduledDate < _todayISO());
  },

  startVisit(visitId) {
    const data = this.get();
    const prof = this.getProfile();
    const v = data.visits.find(x => x.id === visitId);
    if (!v || v.status === "Completed") return null;

    const offline = this.isEffectivelyOffline();
    if (!v.actualStartAt) v.actualStartAt = new Date().toISOString();
    v.status = "In Progress";
    v.syncStatus = offline ? "Pending Sync" : "Synced";
    v.history = Array.isArray(v.history) ? v.history : [];
    v.history.unshift({
      action: "Visit Started",
      detail: `Actual start recorded${offline ? " (offline — Pending Sync)" : ""}.`,
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("visit", v.id, "update");
    this.save();
    return v;
  },

  saveVisitDraft(visitId, draft) {
    const data = this.get();
    const prof = this.getProfile();
    const v = data.visits.find(x => x.id === visitId);
    if (!v || v.status === "Completed") return null;

    const offline = this.isEffectivelyOffline();
    v.draft = Object.assign({}, v.draft || {}, draft);
    v.syncStatus = offline ? "Pending Sync" : "Synced";
    v.history = Array.isArray(v.history) ? v.history : [];
    v.history.unshift({
      action: "Draft Saved",
      detail: offline ? "Draft saved locally (offline)." : "Visit draft saved.",
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("visit", v.id, "update");
    this.save();
    return v;
  },

  completeVisit(visitId, draft) {
    const data = this.get();
    const prof = this.getProfile();
    const v = data.visits.find(x => x.id === visitId);
    if (!v || v.status === "Completed") return null; // prevent duplicate completion

    const offline = this.isEffectivelyOffline();
    const now = new Date();
    const startMs = v.actualStartAt ? new Date(v.actualStartAt).getTime() : now.getTime();
    const durationMin = Math.max(1, Math.round((now.getTime() - startMs) / 60000));

    v.draft = Object.assign({}, v.draft || {}, draft);
    v.completedAt = now.toISOString();
    v.durationMinutes = durationMin;
    v.status = "Completed";
    v.isOverdue = false;
    v.syncStatus = offline ? "Pending Sync" : "Synced";
    v.history = Array.isArray(v.history) ? v.history : [];
    v.history.unshift({
      action: "Visit Completed",
      detail: `Duration: ${durationMin} min. Follow-up: ${draft.followUpType || "No follow-up required"}.`,
      timestamp: now.toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });

    // Create linked pending task if follow-up required
    if (draft.followUpType && draft.followUpType !== "No follow-up required") {
      data.tasks.unshift({
        id: "TSK-" + String(Date.now()).slice(-5),
        assignedChwId: prof.id,
        name: draft.followUpReason || draft.followUpType,
        patientName: v.patientName,
        dueDate: draft.followUpDate || _todayISO(),
        priority: draft.followUpPriority || "Medium",
        status: "Pending",
        sourceVisitId: v.id
      });
    }

    // Reflect in Household & Patient history
    const hh = data.households.find(h => h.id === v.householdId);
    if (hh) {
      hh.history.unshift({
        id: "HIS-" + Date.now(),
        action: "Home Visit Completed",
        detail: `${v.purpose} for ${v.patientName} (${v.id}).`,
        timestamp: now.toLocaleString(),
        by: `${prof.name} (${prof.id})`
      });
    }
    const pt = data.patients.find(p => p.id === v.patientId);
    if (pt) {
      pt.history.unshift({
        id: "PHIS-" + Date.now(),
        action: "Home Visit Completed",
        detail: `${v.purpose} (${v.id}, ${durationMin} min).`,
        timestamp: now.toLocaleString(),
        by: `${prof.name} (${prof.id})`
      });
    }

    if (offline) {
      this.queueMutation("visit", v.id, "complete");
    } else {
      data.syncState.lastSyncedAt = now.toISOString();
    }
    this.save();
    this.logActivity("Visit Completed", `Completed ${v.id} (${v.patientName})`);
    return v;
  },

  reportMissedVisit(visitId, { reason, remarks, requestReschedule, preferredDate, preferredTime }) {
    const data = this.get();
    const prof = this.getProfile();
    const v = data.visits.find(x => x.id === visitId);
    if (!v || v.status === "Completed") return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();
    v.status = "Missed"; // never mark missed visit as completed
    v.isOverdue = false;
    v.missedInfo = { reason, remarks, reportedAt: nowLabel, reportedBy: `${prof.name} (${prof.id})` };
    v.syncStatus = offline ? "Pending Sync" : "Synced";
    v.history = Array.isArray(v.history) ? v.history : [];
    v.history.unshift({
      action: "Visit Reported as Missed",
      detail: `Reason: ${reason}.${remarks ? " " + remarks : ""}`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });

    if (requestReschedule && preferredDate) {
      v.rescheduleRequest = {
        preferredDate,
        preferredTime: preferredTime || "10:00 AM",
        reason: `After missed visit: ${reason}`,
        remarks: remarks || "",
        status: "Pending Approval",
        requestedAt: nowLabel
      };
      v.history.unshift({
        action: "Reschedule Requested",
        detail: `Preferred: ${preferredDate} ${preferredTime || "10:00 AM"} (Pending Approval).`,
        timestamp: nowLabel,
        by: `${prof.name} (${prof.id})`
      });
    }

    if (offline) this.queueMutation("visit", v.id, "missed");
    this.save();
    return v;
  },

  submitRescheduleRequest(visitId, { preferredDate, preferredTime, reason, remarks }) {
    const data = this.get();
    const prof = this.getProfile();
    const v = data.visits.find(x => x.id === visitId);
    if (!v || v.status === "Completed") return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();
    v.rescheduleRequest = {
      preferredDate,
      preferredTime,
      reason,
      remarks: remarks || "",
      status: "Pending Approval",
      requestedAt: nowLabel
    };
    v.syncStatus = offline ? "Pending Sync" : "Synced";
    v.history = Array.isArray(v.history) ? v.history : [];
    v.history.unshift({
      action: "Reschedule Request Submitted",
      detail: `Requested ${preferredDate} at ${preferredTime}. Status: Pending Approval.`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("visit", v.id, "reschedule");
    this.save();
    return v;
  },

  // --------------------------------------------------------------------------
  // HEALTH CHECKS: VITALS, SCREENING & ESCALATIONS (CHW-P1-008 & CHW-P1-009)
  // --------------------------------------------------------------------------
  getVitalsByPatient(ptId) {
    return (this.get().vitalsRecords || []).filter(v => v.patientId === ptId);
  },

  getVitalsByVisit(visitId) {
    return (this.get().vitalsRecords || []).filter(v => v.visitId === visitId);
  },

  getScreeningsByPatient(ptId) {
    return (this.get().screeningRecords || []).filter(s => s.patientId === ptId);
  },

  getScreeningsByVisit(visitId) {
    return (this.get().screeningRecords || []).filter(s => s.visitId === visitId);
  },

  getAllHealthChecks() {
    const vitals = (this.get().vitalsRecords || []).map(v => ({
      id: v.id,
      recordedAt: v.recordedAt,
      patientId: v.patientId,
      patientName: v.patientName,
      checkType: "Vitals",
      category: "Vital Signs",
      resultStatus: v.isDraft ? "Draft" : (v.assessmentStatus || "Clinical assessment unavailable"),
      recordedBy: v.recordedBy,
      syncStatus: v.syncStatus,
      raw: v
    }));
    const screens = (this.get().screeningRecords || []).map(s => ({
      id: s.id,
      recordedAt: s.recordedAt,
      patientId: s.patientId,
      patientName: s.patientName,
      checkType: "Screening",
      category: s.category,
      resultStatus: s.isDraft ? "Draft" : s.resultStatus,
      recordedBy: s.recordedBy,
      syncStatus: s.syncStatus,
      raw: s
    }));
    return vitals.concat(screens).sort((a, b) => (b.recordedAt || "").localeCompare(a.recordedAt || ""));
  },

  saveVitalsRecord(record) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const isUpdate = !!record.id && data.vitalsRecords.some(v => v.id === record.id);
    const id = isUpdate ? record.id : ("VIT-" + String(Date.now()).slice(-6));

    const entry = Object.assign({}, record, {
      id,
      recordedBy: record.recordedBy || `${prof.name} (${prof.id})`,
      syncStatus: offline ? "Pending Sync" : "Synced",
      assessmentStatus: "Clinical assessment unavailable (no approved threshold API connected)"
    });

    if (isUpdate) {
      const idx = data.vitalsRecords.findIndex(v => v.id === id);
      data.vitalsRecords[idx] = entry;
    } else {
      data.vitalsRecords.unshift(entry);
    }

    if (!entry.isDraft && entry.patientId) {
      const pt = data.patients.find(p => p.id === entry.patientId);
      if (pt) {
        pt.history.unshift({
          id: "PHIS-" + Date.now(),
          action: "Vitals Recorded",
          detail: `Vitals ${id} saved${entry.visitId ? " (Visit " + entry.visitId + ")" : ""}.`,
          timestamp: new Date().toLocaleString(),
          by: entry.recordedBy
        });
      }
    }

    if (offline) {
      this.queueMutation("vitals", id, isUpdate ? "update" : "create");
    }
    this.save();
    return entry;
  },

  saveScreeningRecord(record) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const isUpdate = !!record.id && data.screeningRecords.some(s => s.id === record.id);
    const id = isUpdate ? record.id : ("SCR-" + String(Date.now()).slice(-6));

    const entry = Object.assign({}, record, {
      id,
      questionnaireVersion: record.questionnaireVersion || "v1.0-demo",
      recordedBy: record.recordedBy || `${prof.name} (${prof.id})`,
      syncStatus: offline ? "Pending Sync" : "Synced"
    });

    if (isUpdate) {
      const idx = data.screeningRecords.findIndex(s => s.id === id);
      data.screeningRecords[idx] = entry;
    } else {
      data.screeningRecords.unshift(entry);
    }

    if (!entry.isDraft && entry.patientId) {
      const pt = data.patients.find(p => p.id === entry.patientId);
      if (pt) {
        pt.history.unshift({
          id: "PHIS-" + Date.now(),
          action: `${entry.category} Screening Recorded`,
          detail: `Result: ${entry.resultStatus} (${entry.questionnaireVersion}).`,
          timestamp: new Date().toLocaleString(),
          by: entry.recordedBy
        });
      }
    }

    if (offline) {
      this.queueMutation("screening", id, isUpdate ? "update" : "create");
    }
    this.save();
    return entry;
  },

  createEscalation({ patientId, patientName, reason, recipient, sourceType, sourceId }) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const escItem = {
      id: "ESC-" + String(Date.now()).slice(-6),
      patientId,
      patientName,
      reason,
      recipient,
      sourceType,
      sourceId,
      deliveryStatus: offline ? "Queued / Not Delivered (Offline)" : "Sent (Simulated)",
      ackStatus: "Pending Acknowledgement",
      createdAt: new Date().toLocaleString(),
      createdBy: `${prof.name} (${prof.id})`
    };
    data.escalations.unshift(escItem);

    // Add urgent alert on Dashboard
    data.alerts.unshift({
      id: "ALT-" + String(Date.now()).slice(-5),
      assignedChwId: prof.id,
      title: `Escalation: ${sourceType}`,
      patientName,
      householdId: "",
      detail: `${reason} — ${escItem.deliveryStatus}`,
      severity: "Urgent",
      type: "Escalation",
      createdAt: "Just now",
      status: "Active"
    });

    if (offline) {
      this.queueMutation("escalation", escItem.id, "create");
    }
    this.save();
    return escItem;
  },

  // --------------------------------------------------------------------------
  // VACCINATION TRACKING & CARE PROGRAMS (CHW-P1-010 & CHW-P1-011)
  // --------------------------------------------------------------------------
  getVaccinations() {
    const chwId = this.getProfile().id;
    return (this.get().vaccinations || []).filter(v => v.assignedChwId === chwId);
  },

  getVaccinationsByPatient(ptId) {
    return this.getVaccinations().filter(v => v.patientId === ptId);
  },

  recordVaccination(rec) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();

    // Prevent duplicate completed dose record for same patient + vaccine + dose
    const dup = (data.vaccinations || []).find(v =>
      v.id !== rec.id &&
      v.patientId === rec.patientId &&
      v.vaccineName.toLowerCase() === rec.vaccineName.toLowerCase() &&
      v.doseNumber.toLowerCase() === rec.doseNumber.toLowerCase() &&
      v.status === "Completed"
    );
    if (dup) {
      return { ok: false, message: `Duplicate blocked: ${rec.vaccineName} (${rec.doseNumber}) is already recorded as Completed for this patient.` };
    }

    const pt = data.patients.find(p => p.id === rec.patientId);
    const verificationStatus = rec.source === "Patient-reported"
      ? "Reported (Unverified)"
      : (rec.source === "Vaccination card" ? "Verified (Card)" : "Verified (Facility Record)");
    const id = rec.id || ("VAC-" + String(Date.now()).slice(-6));
    const entry = Object.assign({}, rec, {
      id,
      assignedChwId: prof.id,
      patientName: pt ? pt.fullName : rec.patientName,
      ageLabel: pt ? pt.dobOrAge : (rec.ageLabel || ""),
      householdId: pt ? pt.householdId : (rec.householdId || ""),
      verificationStatus,
      status: "Completed",
      recordedBy: `${prof.name} (${prof.id})`,
      syncStatus: offline ? "Pending Sync" : "Synced"
    });

    const idx = data.vaccinations.findIndex(v => v.id === id);
    if (idx >= 0) data.vaccinations[idx] = entry;
    else data.vaccinations.unshift(entry);

    data.careHistory.unshift({
      id: "CHIS-" + Date.now(),
      type: "Vaccination",
      patientName: entry.patientName,
      patientId: entry.patientId,
      title: `${entry.vaccineName} (${entry.doseNumber})`,
      detail: `${verificationStatus} • Source: ${entry.source || "—"}`,
      timestamp: new Date().toLocaleString(),
      by: entry.recordedBy,
      syncStatus: entry.syncStatus
    });

    if (offline) this.queueMutation("vaccination", id, "update");
    this.save();
    return { ok: true, record: entry };
  },

  reportMissedVaccination(vacId, { reason, remarks, followUpDate, requestReschedule }) {
    const data = this.get();
    const prof = this.getProfile();
    const v = (data.vaccinations || []).find(x => x.id === vacId);
    if (!v || v.status === "Completed") return null;

    const offline = this.isEffectivelyOffline();
    v.status = "Overdue";
    v.missedReason = reason;
    v.remarks = remarks || v.remarks;
    v.dueDate = followUpDate || v.dueDate;
    v.rescheduleRequested = !!requestReschedule;
    v.syncStatus = offline ? "Pending Sync" : "Synced";

    if (followUpDate) {
      data.tasks.unshift({
        id: "TSK-" + String(Date.now()).slice(-5),
        assignedChwId: prof.id,
        name: `Vaccination follow-up: ${v.vaccineName} (${v.doseNumber})`,
        patientName: v.patientName,
        dueDate: followUpDate,
        priority: "High",
        status: "Pending"
      });
    }

    data.careHistory.unshift({
      id: "CHIS-" + Date.now(),
      type: "Missed Vaccination",
      patientName: v.patientName,
      patientId: v.patientId,
      title: `${v.vaccineName} (${v.doseNumber})`,
      detail: `Reason: ${reason}${requestReschedule ? " • Reschedule requested" : ""}`,
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`,
      syncStatus: v.syncStatus
    });

    if (offline) this.queueMutation("vaccination", v.id, "update");
    this.save();
    return v;
  },

  getCarePrograms() {
    const chwId = this.getProfile().id;
    return (this.get().carePrograms || []).filter(p => p.assignedChwId === chwId);
  },

  getCareProgramsByPatient(ptId) {
    return this.getCarePrograms().filter(p => p.patientId === ptId);
  },

  getCareProgramById(id) {
    return this.getCarePrograms().find(p => p.id === id) || null;
  },

  saveCareActivity(programId, activityId, payload) {
    const data = this.get();
    const prof = this.getProfile();
    const cp = (data.carePrograms || []).find(p => p.id === programId);
    const act = cp?.activities?.find(a => a.id === activityId);
    if (!cp || !act) return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();
    act.status = payload.status; // Completed | Draft | Unable to Complete
    act.completedAt = payload.performedAt || nowLabel;
    act.notes = payload.notes || "";
    act.response = payload.response || "";
    act.observations = payload.observations || "";
    act.difficulties = payload.difficulties || "";
    act.unableReason = payload.unableReason || "";

    cp.history = Array.isArray(cp.history) ? cp.history : [];
    cp.history.unshift({
      action: `Activity ${payload.status}: ${act.title}`,
      detail: payload.unableReason ? `Reason: ${payload.unableReason}` : (payload.observations || payload.notes || "Saved."),
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });

    if (payload.status === "Completed" && payload.observations) {
      cp.monitoring = Array.isArray(cp.monitoring) ? cp.monitoring : [];
      const prev = cp.monitoring[0];
      cp.monitoring.unshift({
        id: "MON-" + Date.now(),
        date: _todayISO(),
        activity: act.title,
        value: payload.observations,
        previousValue: prev ? prev.value : "—",
        status: payload.followUpRequired ? "Follow-up required" : "Recorded",
        actionTaken: payload.response || "Completed during follow-up",
        recordedBy: `${prof.name} (${prof.id})`
      });
    }

    data.careHistory.unshift({
      id: "CHIS-" + Date.now(),
      type: "Care Activity",
      patientName: cp.patientName,
      patientId: cp.patientId,
      title: `${cp.programName} — ${act.title}`,
      detail: `Status: ${payload.status}${payload.unableReason ? " (" + payload.unableReason + ")" : ""}`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`,
      syncStatus: offline ? "Pending Sync" : "Synced"
    });

    if (payload.followUpRequired) {
      data.tasks.unshift({
        id: "TSK-" + String(Date.now()).slice(-5),
        assignedChwId: prof.id,
        name: `Follow-up: ${act.title}`,
        patientName: cp.patientName,
        dueDate: payload.followUpDate || _todayISO(),
        priority: "Medium",
        status: "Pending"
      });
    }

    if (offline) this.queueMutation("care_program", cp.id, "update");
    this.save();
    return cp;
  },

  getUnifiedFollowUps() {
    const today = _todayISO();
    const list = [];

    this.getTasks().forEach(t => {
      list.push({
        id: t.id,
        source: "Task / Follow-up",
        patientName: t.patientName,
        title: t.name,
        dueDate: t.dueDate,
        priority: t.priority,
        status: t.status === "Completed" ? "Completed" : (t.dueDate < today ? "Overdue" : (t.dueDate === today ? "Today" : "Upcoming")),
        rawStatus: t.status,
        visitId: t.sourceVisitId || ""
      });
    });

    this.getVaccinations().filter(v => v.status !== "Completed").forEach(v => {
      const bucket = v.dueDate < today ? "Overdue" : (v.dueDate === today ? "Today" : "Upcoming");
      list.push({
        id: v.id,
        source: "Vaccination Reminder",
        patientName: v.patientName,
        patientId: v.patientId,
        title: `${v.vaccineName} (${v.doseNumber})`,
        dueDate: v.dueDate,
        priority: bucket === "Overdue" ? "High" : "Medium",
        status: bucket,
        rawStatus: v.status
      });
    });

    this.getCarePrograms().filter(p => p.status === "Active").forEach(p => {
      const bucket = p.nextFollowUp < today ? "Overdue" : (p.nextFollowUp === today ? "Today" : "Upcoming");
      list.push({
        id: p.id,
        source: "Care Program",
        patientName: p.patientName,
        patientId: p.patientId,
        title: `${p.programName} follow-up`,
        dueDate: p.nextFollowUp,
        priority: bucket === "Overdue" ? "High" : "Medium",
        status: bucket,
        rawStatus: p.status,
        programId: p.id
      });
    });

    this.getReferrals().filter(r => !["Completed", "Cancelled", "Draft"].includes(r.status)).forEach(r => {
      const due = r.referralDate || today;
      const bucket = due < today ? "Overdue" : (due === today ? "Today" : "Upcoming");
      list.push({
        id: r.id,
        source: "Referral Follow-up",
        patientName: r.patientName,
        patientId: r.patientId,
        title: `${r.type} referral: ${r.reason}`,
        dueDate: due,
        priority: r.priority === "Routine" ? "Medium" : "High",
        status: bucket,
        rawStatus: r.status,
        referralId: r.id
      });
    });

    return list.sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));
  },

  // --------------------------------------------------------------------------
  // REFERRALS (CHW-P1-012 & CHW-P1-013)
  // --------------------------------------------------------------------------
  getReferralById(id) {
    return this.getReferrals().find(r => r.id === id) || null;
  },

  saveReferral(record, isDraft = false) {
    const data = this.get();
    const prof = this.getProfile();
    const offline = this.isEffectivelyOffline();
    const today = _todayISO();
    const nowTime = new Date().toLocaleTimeString();

    if (!isDraft) {
      const dup = this.getReferrals().find(r =>
        r.id !== record.id &&
        r.patientId === record.patientId &&
        r.type === record.type &&
        r.destination === record.destination &&
        r.referralDate === today &&
        !["Cancelled", "Rejected"].includes(r.status)
      );
      if (dup) {
        return { ok: false, message: `Possible duplicate: ${dup.id} was already submitted today to the same destination.` };
      }
    }

    const pt = data.patients.find(p => p.id === record.patientId);
    const id = record.id || ((offline ? "TMP-REF-" : "REF-") + String(Date.now()).slice(-5));
    const status = isDraft ? "Draft" : "Submitted";
    const deliveryStatus = isDraft
      ? "Not Submitted"
      : (offline ? "Not Delivered (Offline — Queued)" : "Delivered (Simulated)");

    const timeline = Array.isArray(record.timeline) ? record.timeline.slice() : [
      { event: "Referral created", date: today, time: nowTime, by: `${prof.name} (${prof.id})`, remarks: "" }
    ];
    if (!isDraft) {
      timeline.push({
        event: "Referral submitted",
        date: today,
        time: nowTime,
        by: `${prof.name} (${prof.id})`,
        remarks: offline ? "Queued offline — not delivered yet." : "Routed to receiving team (simulated)."
      });
    }

    const entry = Object.assign({}, record, {
      id,
      assignedChwId: prof.id,
      patientName: pt ? pt.fullName : record.patientName,
      facility: record.destination,
      referralDate: today,
      status,
      deliveryStatus,
      syncStatus: offline ? "Pending Sync" : "Synced",
      updatedAt: `${today} ${nowTime}`,
      version: record.version || 1,
      previousVersions: record.previousVersions || [],
      timeline,
      followUps: record.followUps || []
    });

    const idx = data.referrals.findIndex(r => r.id === id);
    if (idx >= 0) data.referrals[idx] = entry;
    else data.referrals.unshift(entry);

    if (!isDraft && pt) {
      pt.history.unshift({
        id: "PHIS-" + Date.now(),
        action: `Referral ${status}`,
        detail: `${entry.type} referral (${id}) to ${entry.destination}.`,
        timestamp: new Date().toLocaleString(),
        by: `${prof.name} (${prof.id})`
      });
    }

    if (!isDraft && (entry.priority === "Urgent" || entry.priority === "Emergency")) {
      data.alerts.unshift({
        id: "ALT-" + String(Date.now()).slice(-5),
        assignedChwId: prof.id,
        title: `${entry.priority} Referral: ${entry.patientName}`,
        patientName: entry.patientName,
        householdId: pt?.householdId || "",
        detail: `${entry.destination} — ${deliveryStatus}`,
        severity: "Urgent",
        type: "Referral",
        createdAt: "Just now",
        status: "Active"
      });
    }

    if (offline) this.queueMutation("referral", id, isDraft ? "draft" : "submit");
    this.save();
    return { ok: true, record: entry };
  },

  recordReferralFollowUp(refId, payload) {
    const data = this.get();
    const prof = this.getProfile();
    const r = data.referrals.find(x => x.id === refId);
    if (!r) return null;

    const offline = this.isEffectivelyOffline();
    const nowTime = new Date().toLocaleTimeString();
    r.followUps = Array.isArray(r.followUps) ? r.followUps : [];
    r.followUps.unshift(Object.assign({}, payload, {
      id: "RFU-" + Date.now(),
      recordedBy: `${prof.name} (${prof.id})`,
      recordedAt: new Date().toLocaleString()
    }));
    r.timeline = Array.isArray(r.timeline) ? r.timeline : [];
    r.timeline.push({
      event: "Follow-up completed",
      date: _todayISO(),
      time: nowTime,
      by: `${prof.name} (${prof.id})`,
      remarks: `Patient-reported attended: ${payload.attended}. ${payload.response || ""}`
    });
    r.syncStatus = offline ? "Pending Sync" : "Synced";
    if (payload.nextFollowUpDate) {
      data.tasks.unshift({
        id: "TSK-" + String(Date.now()).slice(-5),
        assignedChwId: prof.id,
        name: `Referral follow-up: ${r.id}`,
        patientName: r.patientName,
        dueDate: payload.nextFollowUpDate,
        priority: r.priority === "Routine" ? "Medium" : "High",
        status: "Pending"
      });
    }
    if (offline) this.queueMutation("referral", r.id, "update");
    this.save();
    return r;
  },

  resubmitRejectedReferral(refId, { reason, observations, instructions }) {
    const data = this.get();
    const prof = this.getProfile();
    const r = data.referrals.find(x => x.id === refId);
    if (!r) return null;

    const offline = this.isEffectivelyOffline();
    r.previousVersions = Array.isArray(r.previousVersions) ? r.previousVersions : [];
    r.previousVersions.push({
      version: r.version || 1,
      reason: r.reason,
      observations: r.observations,
      rejectionReason: r.rejectionReason,
      archivedAt: new Date().toLocaleString()
    });
    r.version = (r.version || 1) + 1;
    r.reason = reason || r.reason;
    r.observations = observations || r.observations;
    r.followUpInstructions = instructions || r.followUpInstructions;
    r.status = "Submitted";
    r.rejectionReason = "";
    r.deliveryStatus = offline ? "Not Delivered (Offline — Queued)" : "Delivered (Simulated)";
    r.syncStatus = offline ? "Pending Sync" : "Synced";
    r.timeline.push({
      event: "Referral submitted",
      date: _todayISO(),
      time: new Date().toLocaleTimeString(),
      by: `${prof.name} (${prof.id})`,
      remarks: `Corrected & resubmitted (v${r.version}).`
    });
    if (offline) this.queueMutation("referral", r.id, "resubmit");
    this.save();
    return r;
  },

  // --------------------------------------------------------------------------
  // ALERTS & TASKS ACTIONS (CHW-P1-014 & CHW-P1-015)
  // --------------------------------------------------------------------------
  getAlertById(id) {
    return this.getAlerts().find(a => a.id === id) || null;
  },

  getTaskById(id) {
    return this.getTasks().find(t => t.id === id) || null;
  },

  isTaskOverdue(t) {
    if (!t || ["Completed", "Cancelled", "Unable to Complete"].includes(t.status)) return false;
    return !!(t.dueDate && t.dueDate < _todayISO());
  },

  acknowledgeAlert(alertId) {
    const data = this.get();
    const prof = this.getProfile();
    const a = data.alerts.find(x => x.id === alertId);
    if (!a) return null;
    const offline = this.isEffectivelyOffline();
    if (a.status === "New" || a.status === "Active") {
      a.status = "Acknowledged"; // Never resolves the alert!
    }
    a.history = Array.isArray(a.history) ? a.history : [];
    a.history.unshift({
      action: "Alert Acknowledged",
      detail: "Acknowledged by CHW. Clinical alert remains open until authorized resolution.",
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    a.syncStatus = offline ? "Pending Sync" : "Synced";
    if (offline) this.queueMutation("alert", a.id, "update");
    this.save();
    return a;
  },

  recordAlertAction(alertId, actionText) {
    const data = this.get();
    const prof = this.getProfile();
    const a = data.alerts.find(x => x.id === alertId);
    if (!a) return null;
    const offline = this.isEffectivelyOffline();
    if (a.status !== "Resolved" && a.status !== "Escalated") a.status = "In Progress";
    a.history = Array.isArray(a.history) ? a.history : [];
    a.history.unshift({
      action: "Action Recorded",
      detail: actionText,
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    a.syncStatus = offline ? "Pending Sync" : "Synced";
    if (offline) this.queueMutation("alert", a.id, "update");
    this.save();
    return a;
  },

  escalateAlert(alertId, { recipient, remarks }) {
    const data = this.get();
    const prof = this.getProfile();
    const a = data.alerts.find(x => x.id === alertId);
    if (!a) return null;
    const offline = this.isEffectivelyOffline();
    const deliveryStatus = offline ? "Queued / Not Delivered (Offline)" : "Delivered (Simulated)";
    const nowLabel = new Date().toLocaleString();
    a.status = "Escalated";
    a.escalationHistory = Array.isArray(a.escalationHistory) ? a.escalationHistory : [];
    a.escalationHistory.unshift({
      recipient,
      remarks,
      deliveryStatus,
      ackStatus: "Pending Acknowledgement",
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });
    a.history = Array.isArray(a.history) ? a.history : [];
    a.history.unshift({
      action: "Escalated to Healthcare Team",
      detail: `${recipient}: ${remarks} (${deliveryStatus})`,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });
    a.syncStatus = offline ? "Pending Sync" : "Synced";
    if (offline) this.queueMutation("alert", a.id, "escalate");
    this.save();
    return { alert: a, deliveryStatus };
  },

  resolveAlert(alertId, remarks) {
    const data = this.get();
    const prof = this.getProfile();
    const a = data.alerts.find(x => x.id === alertId);
    if (!a) return null;
    const offline = this.isEffectivelyOffline();
    a.status = "Resolved";
    a.resolutionRemarks = remarks;
    a.history = Array.isArray(a.history) ? a.history : [];
    a.history.unshift({
      action: "Alert Resolved",
      detail: remarks,
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    a.syncStatus = offline ? "Pending Sync" : "Synced";
    if (offline) this.queueMutation("alert", a.id, "resolve");
    this.save();
    return a;
  },

  updateTask(taskId, status, { remarks = "", outcome = "", unableReason = "", followUpDate = "" } = {}) {
    const data = this.get();
    const prof = this.getProfile();
    const t = data.tasks.find(x => x.id === taskId);
    if (!t) return null;
    const offline = this.isEffectivelyOffline();
    t.status = status;
    t.lastOutcome = outcome || t.lastOutcome;
    t.unableReason = unableReason || t.unableReason;
    t.remarks = remarks || t.remarks;
    if (followUpDate) t.dueDate = followUpDate;
    t.syncStatus = offline ? "Pending Sync" : "Synced";
    t.history = Array.isArray(t.history) ? t.history : [];
    t.history.unshift({
      action: `Status → ${status}`,
      detail: unableReason ? `Reason: ${unableReason}. ${remarks}` : (outcome || remarks || "Updated."),
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("task", t.id, "update");
    this.save();
    return t;
  },

  // --------------------------------------------------------------------------
  // TASK UPDATE, COMMENTS & ATTACHMENTS (CHW-P1-016)
  // --------------------------------------------------------------------------
  saveTaskProgress(taskId, { status, workCompleted, observations, comments, difficulties, nextAction, followUpDate, attachments, isDraft }) {
    const data = this.get();
    const prof = this.getProfile();
    const t = data.tasks.find(x => x.id === taskId);
    if (!t) return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();
    t.draftProgress = isDraft ? { status, workCompleted, observations, comments, difficulties, nextAction, followUpDate } : null;
    if (!isDraft && status) t.status = status;
    if (followUpDate) t.dueDate = followUpDate;
    t.lastOutcome = workCompleted || t.lastOutcome;
    t.remarks = observations || comments || t.remarks;
    t.syncStatus = offline ? "Pending Sync" : "Synced";

    t.attachments = Array.isArray(t.attachments) ? t.attachments : [];
    (attachments || []).forEach(att => {
      if (!t.attachments.some(x => x.name === att.name && x.size === att.size)) {
        t.attachments.unshift(Object.assign({}, att, {
          id: "ATT-" + Date.now() + "-" + Math.floor(Math.random() * 100),
          uploadedAt: nowLabel,
          uploadedBy: `${prof.name} (${prof.id})`,
          syncStatus: offline ? "Pending Sync" : "Synced"
        }));
      }
    });

    t.history = Array.isArray(t.history) ? t.history : [];
    t.history.unshift({
      action: isDraft ? "Progress Draft Saved" : (status === "Completed" ? "Task Completed" : "Progress Updated"),
      detail: [workCompleted, observations, difficulties ? `Difficulty: ${difficulties}` : "", nextAction ? `Next: ${nextAction}` : ""].filter(Boolean).join(" • ") || "Saved.",
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });

    if (offline) this.queueMutation("task", t.id, isDraft ? "draft" : "progress");
    this.save();
    return t;
  },

  addTaskComment(taskId, { text, attachments = [] }) {
    const data = this.get();
    const prof = this.getProfile();
    const t = data.tasks.find(x => x.id === taskId);
    if (!t || !text) return null;

    const offline = this.isEffectivelyOffline();
    const nowLabel = new Date().toLocaleString();
    t.comments = Array.isArray(t.comments) ? t.comments : [];
    const entry = {
      id: "CMT-" + Date.now(),
      author: prof.name,
      role: "Community Health Worker",
      text,
      attachments,
      timestamp: nowLabel,
      syncStatus: offline ? "Pending Sync" : "Synced"
    };
    t.comments.push(entry);

    t.history = Array.isArray(t.history) ? t.history : [];
    t.history.unshift({
      action: "Comment Added",
      detail: text,
      timestamp: nowLabel,
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("task", t.id, "comment");
    this.save();
    return entry;
  },

  // --------------------------------------------------------------------------
  // DYNAMIC ACTIVITY REPORTS (CHW-P1-017)
  // --------------------------------------------------------------------------
  logReportExport(format, periodLabel) {
    const data = this.get();
    const prof = this.getProfile();
    data.reportExports = Array.isArray(data.reportExports) ? data.reportExports : [];
    data.reportExports.unshift({
      id: "EXP-" + Date.now(),
      format,
      periodLabel,
      exportedBy: `${prof.name} (${prof.id})`,
      exportedAt: new Date().toLocaleString()
    });
    this.logActivity("Report Exported", `${format} report (${periodLabel})`);
    this.save();
  },

  getReportData({ mode = "daily", dateValue = "", area = "", activityType = "", visitStatus = "" } = {}) {
    const today = _todayISO();
    const refDate = dateValue || today;
    const hhMap = new Map(this.getHouseholds().map(h => [h.id, h]));

    const inRange = (dStr) => {
      const iso = String(dStr || "").slice(0, 10);
      if (!iso) return true;
      if (mode === "daily") return iso === refDate;
      if (mode === "weekly") {
        const end = new Date(refDate + "T00:00:00");
        const start = new Date(end);
        start.setDate(end.getDate() - 6);
        const target = new Date(iso + "T00:00:00");
        return target >= start && target <= end;
      }
      // monthly
      return iso.slice(0, 7) === refDate.slice(0, 7);
    };

    const visits = this.getVisits().filter(v => inRange(v.scheduledDate) && (!area || v.area === area) && (!visitStatus || v.status === visitStatus));
    const households = this.getHouseholds().filter(h => inRange(h.registrationDate) && (!area || h.address?.village === area));
    const patients = this.getAssignedPatients().filter(p => inRange(p.registrationDate) && (!area || p.area === area));
    const vitals = (this.get().vitalsRecords || []).filter(v => !v.isDraft && inRange(v.recordedAt));
    const screenings = (this.get().screeningRecords || []).filter(s => !s.isDraft && inRange(s.recordedAt));
    const vaccinations = this.getVaccinations().filter(v => v.status === "Completed" && inRange(v.receivedDate || v.dueDate));
    const referrals = this.getReferrals().filter(r => inRange(r.referralDate));
    const alertsEscalated = this.getAlerts().filter(a => a.status === "Escalated" && inRange(a.dateISO || today));
    const tasks = this.getTasks().filter(t => inRange(t.dueDate));
    const careActivitiesDone = this.getCarePrograms().reduce((acc, cp) =>
      acc + (cp.activities || []).filter(a => a.status === "Completed" && inRange(a.completedAt || a.dueDate)).length, 0);

    const summary = {
      totalAssignedVisits: visits.length,
      completedVisits: visits.filter(v => v.status === "Completed").length,
      missedVisits: visits.filter(v => v.status === "Missed").length,
      rescheduledVisits: visits.filter(v => v.status === "Rescheduled" || !!v.rescheduleRequest).length,
      pendingVisits: visits.filter(v => ["Scheduled", "In Progress"].includes(v.status)).length,
      householdsRegistered: households.length,
      patientsRegistered: patients.length,
      vitalsRecorded: vitals.length,
      screeningsCompleted: screenings.length,
      vaccinationsRecorded: vaccinations.length,
      careActivitiesCompleted: careActivitiesDone,
      referralsCreated: referrals.length,
      alertsEscalated: alertsEscalated.length,
      tasksCompleted: tasks.filter(t => t.status === "Completed").length,
      pendingTasks: tasks.filter(t => !["Completed", "Cancelled"].includes(t.status)).length
    };

    const rows = [];
    const pushRow = (r) => {
      if (activityType && r.activityType !== activityType) return;
      rows.push(r);
    };

    visits.forEach(v => pushRow({
      id: v.id,
      dateTime: `${v.scheduledDate} ${v.scheduledTime}`,
      subject: `${v.patientName} (${v.householdName})`,
      activityType: "Home Visit",
      area: v.area || "—",
      scheduledTime: v.scheduledTime,
      completionTime: v.completedAt ? new Date(v.completedAt).toLocaleTimeString() : "—",
      duration: v.durationMinutes ? `${v.durationMinutes} min` : "—",
      status: v.status,
      syncStatus: v.syncStatus,
      remarks: v.purpose,
      link: `#visits/view/${encodeURIComponent(v.id)}`
    }));

    households.forEach(h => pushRow({
      id: h.id,
      dateTime: h.registrationDate,
      subject: `${h.headName} Family`,
      activityType: "Household Registration",
      area: h.address?.village || "—",
      scheduledTime: "—",
      completionTime: "—",
      duration: "—",
      status: "Registered",
      syncStatus: h.syncStatus,
      remarks: `${h.members.length} member(s)`,
      link: `#households/view/${encodeURIComponent(h.id)}`
    }));

    patients.forEach(p => pushRow({
      id: p.id,
      dateTime: p.registrationDate,
      subject: p.fullName,
      activityType: "Patient Registration",
      area: p.area || "—",
      scheduledTime: "—",
      completionTime: "—",
      duration: "—",
      status: "Registered",
      syncStatus: p.syncStatus,
      remarks: `Household ${p.householdId || "—"}`,
      link: `#patients/view/${encodeURIComponent(p.id)}`
    }));

    vitals.forEach(v => pushRow({
      id: v.id,
      dateTime: v.recordedAt,
      subject: v.patientName,
      activityType: "Vitals",
      area: hhMap.get(v.householdId)?.address?.village || "—",
      scheduledTime: "—",
      completionTime: v.recordedAt,
      duration: "—",
      status: "Recorded",
      syncStatus: v.syncStatus,
      remarks: `BP ${v.bpSystolic || "—"}/${v.bpDiastolic || "—"}`,
      link: `#health-checks/history`
    }));

    screenings.forEach(s => pushRow({
      id: s.id,
      dateTime: s.recordedAt,
      subject: s.patientName,
      activityType: "Screening",
      area: "—",
      scheduledTime: "—",
      completionTime: s.recordedAt,
      duration: "—",
      status: s.resultStatus,
      syncStatus: s.syncStatus,
      remarks: s.category,
      link: `#health-checks/history`
    }));

    vaccinations.forEach(v => pushRow({
      id: v.id,
      dateTime: v.receivedDate || v.dueDate,
      subject: v.patientName,
      activityType: "Vaccination",
      area: "—",
      scheduledTime: "—",
      completionTime: v.receivedDate || "—",
      duration: "—",
      status: v.verificationStatus || v.status,
      syncStatus: v.syncStatus,
      remarks: `${v.vaccineName} (${v.doseNumber})`,
      link: `#care-programs/vaccinations`
    }));

    referrals.forEach(r => pushRow({
      id: r.id,
      dateTime: r.referralDate,
      subject: r.patientName,
      activityType: "Referral",
      area: "—",
      scheduledTime: "—",
      completionTime: "—",
      duration: "—",
      status: r.status,
      syncStatus: r.syncStatus,
      remarks: r.destination || r.facility,
      link: `#referrals/view/${encodeURIComponent(r.id)}`
    }));

    tasks.forEach(t => pushRow({
      id: t.id,
      dateTime: t.dueDate,
      subject: t.patientName || "—",
      activityType: "Task",
      area: "—",
      scheduledTime: t.dueTime || "—",
      completionTime: "—",
      duration: "—",
      status: t.status,
      syncStatus: t.syncStatus || "Synced",
      remarks: t.name,
      link: `#tasks-alerts/task/${encodeURIComponent(t.id)}`
    }));

    // Day-wise breakdown for Weekly
    const dayBreakdown = [];
    if (mode === "weekly") {
      const end = new Date(refDate + "T00:00:00");
      for (let i = 6; i >= 0; i--) {
        const d = new Date(end);
        d.setDate(end.getDate() - i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        const dv = visits.filter(v => v.scheduledDate === iso);
        dayBreakdown.push({
          label: iso,
          assigned: dv.length,
          completed: dv.filter(v => v.status === "Completed").length,
          missed: dv.filter(v => v.status === "Missed").length,
          screenings: screenings.filter(s => String(s.recordedAt).slice(0, 10) === iso).length,
          referrals: referrals.filter(r => r.referralDate === iso).length,
          tasksDone: tasks.filter(t => t.dueDate === iso && t.status === "Completed").length
        });
      }
    }

    // Week-wise breakdown for Monthly
    const weekBreakdown = [];
    if (mode === "monthly") {
      const buckets = [
        { label: "Week 1 (1–7)", min: 1, max: 7 },
        { label: "Week 2 (8–14)", min: 8, max: 14 },
        { label: "Week 3 (15–21)", min: 15, max: 21 },
        { label: "Week 4 (22–31)", min: 22, max: 31 }
      ];
      buckets.forEach(b => {
        const dayOf = (s) => parseInt(String(s || "").slice(8, 10), 10) || 0;
        const inB = (s) => { const day = dayOf(s); return day >= b.min && day <= b.max; };
        weekBreakdown.push({
          label: b.label,
          visits: visits.filter(v => inB(v.scheduledDate)).length,
          households: households.filter(h => inB(h.registrationDate)).length,
          patients: patients.filter(p => inB(p.registrationDate)).length,
          vaccinations: vaccinations.filter(v => inB(v.receivedDate || v.dueDate)).length,
          referrals: referrals.filter(r => inB(r.referralDate)).length,
          tasksDone: tasks.filter(t => inB(t.dueDate) && t.status === "Completed").length
        });
      });
    }

    return {
      mode,
      refDate,
      summary,
      rows: rows.sort((a, b) => (b.dateTime || "").localeCompare(a.dateTime || "")),
      dayBreakdown,
      weekBreakdown,
      pendingSyncCount: rows.filter(r => r.syncStatus === "Pending Sync").length
    };
  },

  // --------------------------------------------------------------------------
  // REFERRAL REPORT (CHW-P1-018)
  // --------------------------------------------------------------------------
  getReferralReportData({ from = "", to = "", type = "", facility = "", priority = "", status = "", area = "", quick = "all" } = {}) {
    const today = _todayISO();
    const ptMap = new Map(this.getAssignedPatients().map(p => [p.id, p]));
    const all = this.getReferrals();

    const filtered = all.filter(r => {
      const d = r.referralDate || "";
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (type && r.type !== type) return false;
      if (facility && !(r.destination || r.facility || "").toLowerCase().includes(facility.toLowerCase())) return false;
      if (priority && r.priority !== priority) return false;
      if (status && r.status !== status) return false;
      if (area) {
        const pt = ptMap.get(r.patientId);
        if (!pt || pt.area !== area) return false;
      }
      if (quick === "pending" && !["Submitted", "Received", "Accepted", "Appointment Scheduled", "In Progress", "Pending"].includes(r.status)) return false;
      if (quick === "completed" && r.status !== "Completed") return false;
      if (quick === "rejected" && r.status !== "Rejected") return false;
      if (quick === "overdue" && !(d < today && !["Completed", "Cancelled", "Draft", "Rejected"].includes(r.status))) return false;
      return true;
    });

    // Exclude drafts from submitted totals; count unique referral IDs (prevents double-counting resubmissions)
    const submitted = filtered.filter(r => r.status !== "Draft");
    const summary = {
      totalSubmitted: submitted.length,
      pending: submitted.filter(r => ["Submitted", "Received", "Appointment Scheduled", "In Progress", "Pending"].includes(r.status)).length,
      accepted: submitted.filter(r => r.status === "Accepted").length,
      completed: submitted.filter(r => r.status === "Completed").length,
      rejected: submitted.filter(r => r.status === "Rejected").length,
      overdue: submitted.filter(r => (r.referralDate || "") < today && !["Completed", "Cancelled", "Rejected"].includes(r.status)).length,
      followUpsRequired: submitted.filter(r => !["Completed", "Cancelled"].includes(r.status)).length
    };
    return { summary, rows: filtered };
  },

  // --------------------------------------------------------------------------
  // VACCINATION REPORT (CHW-P1-019)
  // --------------------------------------------------------------------------
  getVaccinationReportData({ from = "", to = "", vaccine = "", dose = "", status = "", area = "", quick = "all" } = {}) {
    const today = _todayISO();
    const ptMap = new Map(this.getAssignedPatients().map(p => [p.id, p]));
    const all = this.getVaccinations();

    const filtered = all.filter(v => {
      const d = v.receivedDate || v.dueDate || "";
      if (from && d < from) return false;
      if (to && d > to) return false;
      if (vaccine && v.vaccineName !== vaccine) return false;
      if (dose && v.doseNumber !== dose) return false;
      if (status && v.status !== status) return false;
      if (area) {
        const pt = ptMap.get(v.patientId);
        if (!pt || pt.area !== area) return false;
      }
      if (quick === "completed" && v.status !== "Completed") return false;
      if (quick === "upcoming" && !(v.dueDate > today && v.status !== "Completed")) return false;
      if (quick === "today" && !(v.dueDate === today && v.status !== "Completed")) return false;
      if (quick === "overdue" && !(v.dueDate < today && v.status !== "Completed")) return false;
      if (quick === "missed" && !v.missedReason) return false;
      return true;
    });

    const uniquePatientsNeedingFollowUp = new Set(
      filtered.filter(v => v.status !== "Completed").map(v => v.patientId)
    );

    const summary = {
      dosesRecorded: filtered.length,
      verifiedCompleted: filtered.filter(v => v.status === "Completed" && (v.verificationStatus || "").startsWith("Verified")).length,
      upcomingDoses: filtered.filter(v => v.dueDate > today && v.status !== "Completed").length,
      dueToday: filtered.filter(v => v.dueDate === today && v.status !== "Completed").length,
      overdueDoses: filtered.filter(v => v.dueDate < today && v.status !== "Completed").length,
      missedAppointments: filtered.filter(v => !!v.missedReason).length,
      patientsNeedingFollowUp: uniquePatientsNeedingFollowUp.size
    };

    const byVaccine = {};
    filtered.forEach(v => {
      if (!byVaccine[v.vaccineName]) {
        byVaccine[v.vaccineName] = { vaccine: v.vaccineName, scheduled: 0, completed: 0, pending: 0, overdue: 0 };
      }
      const b = byVaccine[v.vaccineName];
      b.scheduled += 1;
      if (v.status === "Completed") b.completed += 1;
      else if (v.dueDate < today) b.overdue += 1;
      else b.pending += 1;
    });

    const performance = Object.values(byVaccine).map(b => Object.assign({}, b, {
      pct: b.scheduled ? Math.round((b.completed / b.scheduled) * 100) : 0
    }));

    return { summary, rows: filtered, performance };
  },

  // --------------------------------------------------------------------------
  // SYNC CENTRE HELPERS (CHW-P1-020)
  // --------------------------------------------------------------------------
  retryFailedSync(mutationId) {
    const s = this.getSyncState();
    const idx = s.failedQueue.findIndex(q => q.mutationId === mutationId);
    if (idx === -1) return false;
    const item = s.failedQueue.splice(idx, 1)[0];
    item.retryCount = (item.retryCount || 0) + 1;
    item.error = "";
    item.syncStatus = "Pending Sync";
    s.pendingQueue.push(item);
    this._mirrorQueueToIDB(s.pendingQueue);
    this.save();
    return true;
  },

  retryAllFailedSync() {
    const s = this.getSyncState();
    while (s.failedQueue.length) {
      const item = s.failedQueue.shift();
      item.retryCount = (item.retryCount || 0) + 1;
      item.error = "";
      item.syncStatus = "Pending Sync";
      s.pendingQueue.push(item);
    }
    this._mirrorQueueToIDB(s.pendingQueue);
    this.save();
  },

  resolveConflict(conflictId, resolution) {
    const s = this.getSyncState();
    const idx = s.conflicts.findIndex(c => c.id === conflictId);
    if (idx === -1) return null;
    const c = s.conflicts.splice(idx, 1)[0];
    s.syncHistory.unshift({
      mutationId: c.id,
      entity: c.entity,
      recordId: c.recordId,
      action: `Conflict Resolved (${resolution})`,
      status: resolution === "review" ? "Sent for Review (Simulated)" : "Resolved (Simulated)",
      syncedAt: new Date().toLocaleString()
    });
    if (s.conflicts.length === 0 && !this.isEffectivelyOffline()) {
      s.status = s.pendingQueue.length ? "Pending Uploads" : "Online";
    }
    this.save();
    return c;
  },

  // --------------------------------------------------------------------------
  // HR LEAVE, PROFILE CORRECTION & LOST DEVICE MANAGEMENT (CHW-P1-022 / 023)
  // --------------------------------------------------------------------------
  getHrProfile() {
    const data = this.get();
    if (!data.hrProfile) data.hrProfile = JSON.parse(JSON.stringify(DEFAULT_CHW_DATA.hrProfile));
    return data.hrProfile;
  },

  applyLeave({ type, from, to, reason }) {
    const hr = this.getHrProfile();
    const req = {
      id: "LV-" + String(Date.now()).slice(-4),
      type, from, to, reason,
      status: "Pending Approval"
    };
    hr.leaves.requests.unshift(req);
    this.logActivity("Leave Applied", `${type} (${from} to ${to}) — Pending HR Approval (simulated)`);
    this.save();
    return req;
  },

  requestCancelLeave(leaveId) {
    const hr = this.getHrProfile();
    const req = hr.leaves.requests.find(l => l.id === leaveId);
    if (!req) return null;
    req.status = "Cancellation Requested";
    this.save();
    return req;
  },

  requestProfileCorrection(field, details) {
    this.logActivity("Profile Correction Requested", `${field}: ${details} (sent to HR/Admin — simulated)`);
    return true;
  },

  getDevices() {
    const data = this.get();
    if (!Array.isArray(data.registeredDevices)) {
      data.registeredDevices = JSON.parse(JSON.stringify(DEFAULT_CHW_DATA.registeredDevices));
    }
    return data.registeredDevices;
  },

  signOutDevice(deviceId) {
    const d = this.getDevices().find(x => x.id === deviceId);
    if (!d) return null;
    d.status = "Signed Out";
    d.lastActiveAt = "Signed out just now";
    this.logActivity("Device Signed Out", `${d.name} (${d.id})`);
    this.save();
    return d;
  },

  reportLostDevice({ deviceId, incidentType, lastSeenAt, location, remarks, reportedFromUnauth = false }) {
    const data = this.get();
    const prof = this.getProfile();
    const d = this.getDevices().find(x => x.id === deviceId);
    if (!d) return null;
    const refNo = "SEC-" + String(Date.now()).slice(-6);
    const nowLabel = new Date().toLocaleString();

    d.status = incidentType === "Stolen" ? "Stolen" : "Lost";
    d.lastActiveAt = lastSeenAt || d.lastActiveAt;

    const incident = {
      refNo,
      deviceId: d.id,
      deviceName: d.name,
      incidentType,
      lastSeenAt: lastSeenAt || "Unknown",
      location: location || "Not specified",
      remarks: remarks || "",
      reportedAt: nowLabel,
      reportedBy: reportedFromUnauth ? `${prof.name} (Verified Unauthenticated Device)` : `${prof.name} (${prof.id})`,
      revocationStatus: "Access Revoked (Simulated — Tokens & Sessions Invalidated)",
      remoteWipeStatus: "Pending (requires online device / MDM command)",
      status: "Access Revoked"
    };
    data.securityIncidents = Array.isArray(data.securityIncidents) ? data.securityIncidents : [];
    data.securityIncidents.unshift(incident);
    this.logActivity("Device Reported " + incidentType, `${d.name} — Ref ${refNo} — Access revoked (simulated)`);
    this.save();
    return incident;
  },

  requestDeviceRecovery(deviceId, remarks) {
    const data = this.get();
    const d = this.getDevices().find(x => x.id === deviceId);
    if (!d) return null;
    const entry = {
      refNo: "REC-" + String(Date.now()).slice(-6),
      deviceId: d.id,
      deviceName: d.name,
      incidentType: "Recovery Request",
      remarks: remarks || "Device recovered — requesting identity verification & re-registration.",
      reportedAt: new Date().toLocaleString(),
      revocationStatus: "Remains Revoked Pending Security Approval",
      remoteWipeStatus: "Pending Verification",
      status: "Pending Approval"
    };
    data.securityIncidents = Array.isArray(data.securityIncidents) ? data.securityIncidents : [];
    data.securityIncidents.unshift(entry);
    this.logActivity("Device Recovery Requested", `${d.name} — Ref ${entry.refNo}`);
    this.save();
    return entry;
  },

  // --------------------------------------------------------------------------
  // REMOTE DEVICE WIPE (CHW-P1-024 — SIMULATED DEMO ONLY)
  // --------------------------------------------------------------------------
  requestRemoteWipe(deviceId, reason) {
    const data = this.get();
    const prof = this.getProfile();
    const d = this.getDevices().find(x => x.id === deviceId);
    if (!d) return null;
    const wipeRef = "WIPE-" + String(Date.now()).slice(-6);
    const nowLabel = new Date().toLocaleString();
    d.wipeStatus = "Pending Authorization";
    d.wipeRef = wipeRef;

    data.securityIncidents = Array.isArray(data.securityIncidents) ? data.securityIncidents : [];
    const entry = {
      refNo: wipeRef,
      deviceId: d.id,
      deviceName: d.name,
      incidentType: "Remote Wipe Request",
      remarks: reason || "Selective removal of Medora-managed offline data requested.",
      reportedAt: nowLabel,
      reportedBy: `${prof.name} (${prof.id})`,
      revocationStatus: "Server Access Remains Revoked",
      remoteWipeStatus: "Pending Authorization → Waiting for Device Connection (Simulated)",
      status: "Pending Authorization"
    };
    data.securityIncidents.unshift(entry);
    this.logActivity("Remote Wipe Requested", `${d.name} (${d.id}) — Ref ${wipeRef} (simulated)`);
    this.save();
    return entry;
  },

  // --------------------------------------------------------------------------
  // CONSENT RECORDS (CHW-P1-025 & CHW-P1-026)
  // --------------------------------------------------------------------------
  getConsentsByHousehold(hhId) {
    return this.getAllConsents().filter(c => c.householdId === hhId);
  },

  getConsentsByPatient(ptId) {
    return this.getAllConsents().filter(c => c.patientId === ptId);
  },

  getAllConsents() {
    const data = this.get();
    if (!Array.isArray(data.consentRecords)) {
      data.consentRecords = [
        {
          id: "CNS-1001",
          type: "GPS Location Consent",
          purpose: "Household location capture for home visits",
          householdId: "HH-2026-001",
          patientId: "MED-PT-4102",
          personName: "Ramesh Patel",
          relationship: "Family Head",
          method: "Verbal Confirmed",
          decision: "Given",
          policyVersion: "v1.0-demo",
          recordedAt: _daysAgoISO(14) + " 10:10 AM",
          recordedBy: "Anita Verma (CHW-2041)",
          withdrawn: false,
          withdrawnAt: ""
        },
        {
          id: "CNS-1002",
          type: "Photo Consent",
          purpose: "Vaccination documentation",
          householdId: "HH-2026-004",
          patientId: "MED-PT-4271",
          personName: "Sunita Rao",
          relationship: "Parent / Guardian",
          method: "Signed Form",
          decision: "Given",
          policyVersion: "v1.0-demo",
          recordedAt: _daysAgoISO(3) + " 11:08 AM",
          recordedBy: "Anita Verma (CHW-2041)",
          withdrawn: false,
          withdrawnAt: ""
        },
        {
          id: "CNS-1003",
          type: "GPS Location Consent",
          purpose: "Household location capture for home visits",
          householdId: "HH-2026-003",
          patientId: "MED-PT-4210",
          personName: "Suresh Nair",
          relationship: "Family Head",
          method: "Verbal Confirmed",
          decision: "Declined",
          policyVersion: "v1.0-demo",
          recordedAt: _daysAgoISO(6) + " 02:15 PM",
          recordedBy: "Anita Verma (CHW-2041)",
          withdrawn: false,
          withdrawnAt: ""
        },
        {
          id: "CNS-1004",
          type: "Referral Data Sharing",
          purpose: "Share authorized observations with Maternity Unit",
          householdId: "HH-2026-005",
          patientId: "MED-PT-4309",
          personName: "Kavita Devi",
          relationship: "Self",
          method: "Digital Confirmation",
          decision: "Given",
          policyVersion: "v1.0-demo",
          recordedAt: _daysAgoISO(1) + " 10:16 AM",
          recordedBy: "Anita Verma (CHW-2041)",
          withdrawn: false,
          withdrawnAt: ""
        }
      ];
      this.save();
    }
    return data.consentRecords;
  },

  recordConsent(payload) {
    const data = this.get();
    const prof = this.getProfile();
    data.consentRecords = Array.isArray(data.consentRecords) ? data.consentRecords : [];
    const entry = Object.assign({}, payload, {
      id: "CNS-" + String(Date.now()).slice(-6),
      recordedAt: new Date().toLocaleString(),
      recordedBy: `${prof.name} (${prof.id})`,
      withdrawn: false,
      withdrawnAt: ""
    });
    data.consentRecords.unshift(entry);
    this.save();
    return entry;
  },

  withdrawConsent(consentId) {
    const data = this.get();
    const c = (data.consentRecords || []).find(x => x.id === consentId);
    if (!c) return null;
    c.withdrawn = true;
    c.withdrawnAt = new Date().toLocaleString();
    this.logActivity("Consent Withdrawn", `${c.type} (${c.id})`);
    this.save();
    return c;
  },

  // --------------------------------------------------------------------------
  // SUPERVISOR REVIEW (CHW-P1-027)
  // --------------------------------------------------------------------------
  getSupervisorReviews() {
    const data = this.get();
    if (!Array.isArray(data.supervisorReviews)) {
      data.supervisorReviews = [
        {
          id: "REV-901",
          activityId: "VIS-101",
          patientId: "MED-PT-4102",
          patientName: "Ramesh Patel",
          activityType: "Escalated Visit Correction",
          submittedDate: _daysAgoISO(1),
          supervisorName: "Dr. Rajesh Kulkarni",
          status: "Correction Required",
          originalSummary: "Scheduled morning BP follow-up.",
          updatedSummary: "Updated contact attempt timestamp and remarks.",
          reason: "Time discrepancy corrected after field visit.",
          comments: "Please confirm exact arrival time.",
          supervisorRemarks: "Please confirm whether patient was contacted by phone before reschedule.",
          version: 1,
          history: [
            { action: "Submitted for Review", timestamp: _daysAgoISO(1) + " 11:00 AM", by: "Anita Verma (CHW-2041)" },
            { action: "Correction Required", timestamp: _daysAgoISO(1) + " 04:15 PM", by: "Dr. Rajesh Kulkarni (Simulated)" }
          ]
        }
      ];
      this.save();
    }
    return data.supervisorReviews;
  },

  submitSupervisorReview({ activityId, patientId, patientName, activityType, originalSummary, updatedSummary, reason, comments }) {
    const data = this.get();
    const prof = this.getProfile();
    const hr = this.getHrProfile();
    const offline = this.isEffectivelyOffline();
    const list = this.getSupervisorReviews();
    const entry = {
      id: "REV-" + String(Date.now()).slice(-5),
      activityId: activityId || "ACT-" + String(Date.now()).slice(-4),
      patientId: patientId || "",
      patientName: patientName || "—",
      activityType: activityType || "Field Activity Correction",
      submittedDate: _todayISO(),
      supervisorName: hr.supervisor.name,
      status: offline ? "Pending Sync" : "Pending Review",
      originalSummary: originalSummary || "—",
      updatedSummary: updatedSummary || "—",
      reason: reason || "",
      comments: comments || "",
      supervisorRemarks: "Awaiting supervisor review (simulated).",
      version: 1,
      history: [{ action: offline ? "Saved Offline (Pending Sync)" : "Submitted for Review", timestamp: new Date().toLocaleString(), by: `${prof.name} (${prof.id})` }]
    };
    list.unshift(entry);
    if (offline) this.queueMutation("review", entry.id, "submit");
    this.save();
    return entry;
  },

  resubmitSupervisorReview(reviewId, { updatedSummary, comments }) {
    const list = this.getSupervisorReviews();
    const prof = this.getProfile();
    const r = list.find(x => x.id === reviewId);
    if (!r) return null;
    const offline = this.isEffectivelyOffline();
    r.version = (r.version || 1) + 1;
    r.updatedSummary = updatedSummary || r.updatedSummary;
    r.comments = comments || r.comments;
    r.status = offline ? "Pending Sync" : "Resubmitted";
    r.history.unshift({
      action: `Resubmitted (v${r.version})`,
      timestamp: new Date().toLocaleString(),
      by: `${prof.name} (${prof.id})`
    });
    if (offline) this.queueMutation("review", r.id, "resubmit");
    this.save();
    return r;
  },

  // --------------------------------------------------------------------------
  // HELP & SUPPORT TICKETS
  // --------------------------------------------------------------------------
  getSupportTickets() {
    const data = this.get();
    if (!Array.isArray(data.supportTickets)) {
      data.supportTickets = [
        {
          id: "TKT-101",
          category: "Sync / Offline Issue",
          subject: "Offline queue check on field tablet",
          description: "Verified offline sync status after morning shift.",
          attachmentName: "",
          status: "Resolved",
          createdAt: _daysAgoISO(4) + " 02:15 PM",
          replies: [
            { author: "IT Helpdesk (Simulated)", text: "Queue cleared and tablet confirmed healthy.", timestamp: _daysAgoISO(4) + " 03:00 PM" }
          ]
        }
      ];
      this.save();
    }
    return data.supportTickets;
  },

  createSupportTicket({ category, subject, description, attachmentName = "" }) {
    const list = this.getSupportTickets();
    const prof = this.getProfile();
    const entry = {
      id: "TKT-" + String(Date.now()).slice(-4),
      category,
      subject,
      description,
      attachmentName,
      status: "Open",
      createdAt: new Date().toLocaleString(),
      replies: [
        { author: `${prof.name} (CHW)`, text: description, timestamp: new Date().toLocaleString() }
      ]
    };
    list.unshift(entry);
    this.logActivity("Support Ticket Created", `${entry.id}: ${subject}`);
    this.save();
    return entry;
  },

  replySupportTicket(ticketId, text) {
    const t = this.getSupportTickets().find(x => x.id === ticketId);
    const prof = this.getProfile();
    if (!t || !text) return null;
    t.replies.push({ author: `${prof.name} (CHW)`, text, timestamp: new Date().toLocaleString() });
    this.save();
    return t;
  },

  reopenSupportTicket(ticketId) {
    const t = this.getSupportTickets().find(x => x.id === ticketId);
    if (!t) return null;
    t.status = "Open";
    t.replies.push({ author: "System", text: "Ticket reopened by CHW.", timestamp: new Date().toLocaleString() });
    this.save();
    return t;
  },

  // --------------------------------------------------------------------------
  // SECURE MESSAGES (Simulated Care Team Messaging)
  // --------------------------------------------------------------------------
  getConversations() {
    const data = this.get();
    if (!Array.isArray(data.conversations) || !data.conversations.length) {
      data.conversations = [
        {
          id: "conv-1",
          contactId: "SUP-204",
          contactName: "Dr. Meera Kulkarni",
          role: "Field Supervisor • Community Medicine",
          dept: "Community Medicine",
          category: "Supervisor & Doctors",
          avatarText: "MK",
          unread: 1,
          lastMessage: "Please confirm BP recheck for Ramesh Patel during today's afternoon visit.",
          lastTime: "10:15 AM",
          sharedPatients: [{ id: "MED-PT-4102", name: "Ramesh Patel" }],
          history: [
            { id: "m1", fromMe: false, sender: "Dr. Meera Kulkarni", text: "Good morning Anita, please prioritize the follow-up for Ramesh Patel today.", time: "09:40 AM", date: "Today" },
            { id: "m2", fromMe: true, sender: "Anita Verma", text: "Noted Dr. Kulkarni. I am heading to Sector 4 after the morning immunization check.", time: "09:52 AM", date: "Today" },
            { id: "m3", fromMe: false, sender: "Dr. Meera Kulkarni", text: "Please confirm BP recheck for Ramesh Patel during today's afternoon visit.", time: "10:15 AM", date: "Today" }
          ]
        },
        {
          id: "conv-2",
          contactId: "DOC-118",
          contactName: "Dr. Arvind Deshmukh",
          role: "Attending Physician • Internal Medicine",
          dept: "Internal Medicine",
          category: "Supervisor & Doctors",
          avatarText: "AD",
          unread: 0,
          lastMessage: "Referral received. We have scheduled review for tomorrow morning.",
          lastTime: "09:10 AM",
          sharedPatients: [{ id: "MED-PT-4108", name: "Suresh Nair" }],
          history: [
            { id: "m4", fromMe: true, sender: "Anita Verma", text: "Doctor, I submitted an urgent referral for Suresh Nair with home visit observations attached.", time: "08:55 AM", date: "Today" },
            { id: "m5", fromMe: false, sender: "Dr. Arvind Deshmukh", text: "Referral received. We have scheduled review for tomorrow morning.", time: "09:10 AM", date: "Today" }
          ]
        },
        {
          id: "conv-3",
          contactId: "PHARM-01",
          contactName: "Central Dispensary",
          role: "Pharmacist • Medication Support",
          dept: "Pharmacy",
          category: "Pharmacists",
          avatarText: "CD",
          unread: 1,
          lastMessage: "Iron & folic acid supplement pack is ready for pickup at Counter 2.",
          lastTime: "Yesterday",
          sharedPatients: [{ id: "MED-PT-4115", name: "Kavita Joshi" }],
          history: [
            { id: "m6", fromMe: false, sender: "Central Dispensary", text: "Iron & folic acid supplement pack is ready for pickup at Counter 2.", time: "04:20 PM", date: "Yesterday" }
          ]
        },
        {
          id: "conv-4",
          contactId: "LAB-09",
          contactName: "Pathology Desk",
          role: "Laboratory Staff • Diagnostics",
          dept: "Laboratory",
          category: "Laboratory Staff",
          avatarText: "PL",
          unread: 0,
          lastMessage: "Sample collection slot confirmed for Friday 08:30 AM.",
          lastTime: "Yesterday",
          sharedPatients: [],
          history: [
            { id: "m7", fromMe: true, sender: "Anita Verma", text: "Confirming Friday fasting blood sample slot for Sector 4 screening group.", time: "11:05 AM", date: "Yesterday" },
            { id: "m8", fromMe: false, sender: "Pathology Desk", text: "Sample collection slot confirmed for Friday 08:30 AM.", time: "11:30 AM", date: "Yesterday" }
          ]
        },
        {
          id: "conv-5",
          contactId: "ADM-02",
          contactName: "Scheduling & Reception",
          role: "Hospital Administration",
          dept: "Administration",
          category: "Administration",
          avatarText: "SR",
          unread: 0,
          lastMessage: "Reschedule request for VIS-104 is pending coordinator approval.",
          lastTime: "2 days ago",
          sharedPatients: [],
          history: [
            { id: "m9", fromMe: false, sender: "Scheduling & Reception", text: "Reschedule request for VIS-104 is pending coordinator approval.", time: "02:15 PM", date: "2 days ago" }
          ]
        }
      ];
      this.save();
    }
    return data.conversations;
  },

  saveConversations(list) {
    const data = this.get();
    data.conversations = list;
    this.save();
  },

  createConversation({ contactName, category, role, patientId = "", initialMessage = "" }) {
    const list = this.getConversations();
    const prof = this.getProfile();
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const cleanName = (contactName || "Care Team Member").trim();
    const initials = cleanName.replace(/^Dr\.\s*/i, "").split(" ").filter(Boolean).map(n => n[0]).join("").slice(0, 2).toUpperCase() || "CT";
    const pt = patientId ? this.getPatients().find(p => p.medoraId === patientId || p.id === patientId) : null;
    const conv = {
      id: "conv-" + Date.now().toString().slice(-5),
      contactId: "CT-" + String(Date.now()).slice(-3),
      contactName: cleanName,
      role: (role || category || "Care Team").trim(),
      dept: category || "Care Team",
      category: category || "Supervisor & Doctors",
      avatarText: initials,
      unread: 0,
      lastMessage: initialMessage || "Conversation started",
      lastTime: timeStr,
      sharedPatients: pt ? [{ id: pt.medoraId || pt.id, name: pt.name }] : [],
      history: initialMessage ? [
        {
          id: "msg-" + Date.now().toString().slice(-4),
          fromMe: true,
          sender: prof.name || "CHW",
          text: initialMessage,
          time: timeStr,
          date: "Today",
          pendingSync: this.isEffectivelyOffline()
        }
      ] : []
    };
    list.unshift(conv);
    this.saveConversations(list);
    this.logActivity("Conversation Started", `Message thread created with ${cleanName} (${category})`);
    return conv;
  },

  sendConversationMessage(convId, text) {
    const list = this.getConversations();
    const c = list.find(x => x.id === convId);
    if (!c || !text) return null;
    const prof = this.getProfile();
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    if (!Array.isArray(c.history)) c.history = [];
    const offline = this.isEffectivelyOffline();
    const msg = {
      id: "msg-" + Date.now().toString().slice(-5),
      fromMe: true,
      sender: prof.name || "CHW",
      text: text.trim(),
      time: timeStr,
      date: "Today",
      pendingSync: offline
    };
    c.history.push(msg);
    c.lastMessage = msg.text;
    c.lastTime = timeStr;
    this.saveConversations(list);
    this.logActivity("Message Sent", `Message sent to ${c.contactName}${offline ? " (queued offline)" : ""}`);
    return msg;
  }
};

window.DEMO_ENVIRONMENT = DEMO_ENVIRONMENT;
window.DataStore = DataStore;
