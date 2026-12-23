/**
 * DATA.JS — Shared DataStore & Authoritative Clinical Governance Logic
 * Medora Medical Director Portal
 * Storage Namespace: medora_medical_director_datastore_v1
 *
 * NOTE: Prototype client-side storage only. Not tamper-proof, not connected to a live
 * hospital EHR/SSO backend, and contains fictional demonstration records only.
 */

const DataStore = {
  STORAGE_KEY: "medora_medical_director_datastore_v1",
  _cache: null,

  escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  nowIso() {
    return new Date().toISOString();
  },

  todayDate() {
    return new Date().toISOString().slice(0, 10);
  },

  formatDateTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) return String(iso);
      return d.toISOString().replace("T", " ").slice(0, 16) + " UTC";
    } catch (e) {
      return String(iso);
    }
  },

  uid(prefix) {
    return `${prefix}-${Math.floor(100000 + Math.random() * 900000)}`;
  },

  getDefaultData() {
    const now = Date.now();
    const hoursFromNow = (h) => new Date(now + h * 3600 * 1000).toISOString();
    const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();

    return {
      meta: {
        portal: "Medora Medical Director Portal",
        version: "1.0.0-prototype",
        activeFacility: "Medora Teaching Hospital — Accra",
        reportingPeriod: "Q4 2026 (Oct – Dec)",
        simulatedNotice: "Prototype local storage — fictional demonstration data only."
      },

      facilities: [
        { id: "FAC-ACC", name: "Medora Teaching Hospital — Accra", beds: 420, code: "MTH-ACC" }
      ],

      directorAccounts: [
        {
          id: "MDIR-001",
          username: "kwame.osei",
          name: "Dr. Kwame Osei-Mensah",
          roleShort: "Medical Director",
          designation: "Chief Medical Director & Chair of Clinical Governance",
          department: "Office of the Medical Director",
          facility: "Medora Teaching Hospital — Accra",
          email: "k.osei-mensah@medora-mdir.demo",
          phone: "+233 24 555 0101",
          licenceNo: "MDC-GH-04821",
          avatarInitials: "KO",
          avatarPhotoDataUrl: "",
          demoPass: "Medora@Mdir1",
          demoOtp: "482910",
          mfaRequired: true
        },
        {
          id: "MDIR-002",
          username: "ama.boateng",
          name: "Dr. Ama Boateng-Addo",
          roleShort: "Deputy Medical Director",
          designation: "Deputy Medical Director — Clinical Safety & Quality",
          department: "Office of the Medical Director",
          facility: "Medora Teaching Hospital — Accra",
          email: "a.boateng@medora-mdir.demo",
          phone: "+233 24 555 0102",
          licenceNo: "MDC-GH-05194",
          avatarInitials: "AB",
          avatarPhotoDataUrl: "",
          demoPass: "Medora@Mdir2",
          demoOtp: "739204",
          mfaRequired: true
        }
      ],

      independentApprovers: [
        { id: "DPO-001", name: "Dr. Selorm Agbeko", role: "Chief Privacy & Clinical Governance Officer" },
        { id: "MDIR-002", name: "Dr. Ama Boateng-Addo", role: "Deputy Medical Director" },
        { id: "CNO-001", name: "Matron Efua Darko", role: "Director of Nursing & Patient Safety" }
      ],

      departments: [
        {
          id: "DEPT-ED",
          name: "Emergency",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Yaw Asante",
          status: "High Demand",
          capacityTotal: 42,
          capacityAvailable: 5,
          occupancyPct: 88,
          staffingCoveragePct: 86,
          performanceScorePct: 85,
          staffingSummary: "18/21 rostered clinicians on duty (simulated HR feed); 2 night-shift triage nurses requested.",
          staffingConcerns: ["Overnight triage nurse shortfall (2 FTE gap)", "High acute trauma volume past 48h"],
          safetyIndicators: { handHygienePct: 91, fallRatePer1k: 1.4, escalationResponseMin: 9 },
          outstandingIssuesCount: 3,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-GM",
          name: "General Medicine",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Akosua Frimpong",
          status: "Operational",
          capacityTotal: 96,
          capacityAvailable: 16,
          occupancyPct: 83,
          staffingCoveragePct: 94,
          performanceScorePct: 92,
          staffingSummary: "31/33 clinicians active (simulated HR feed); locum cover confirmed for Ward B.",
          staffingConcerns: ["Discharge summary backlog on Ward 3B"],
          safetyIndicators: { handHygienePct: 94, fallRatePer1k: 1.1, escalationResponseMin: 12 },
          outstandingIssuesCount: 2,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-SURG",
          name: "Surgery",
          facility: "Medora Teaching Hospital — Accra",
          head: "Prof. Kojo Mensah",
          status: "Operational",
          capacityTotal: 72,
          capacityAvailable: 14,
          occupancyPct: 81,
          staffingCoveragePct: 92,
          performanceScorePct: 94,
          staffingSummary: "6/6 operating theatres staffed; 1 anaesthetist on emergency standby (simulated HR feed).",
          staffingConcerns: ["WHO surgical checklist audit follow-up open for Theatre 4"],
          safetyIndicators: { handHygienePct: 96, fallRatePer1k: 0.6, escalationResponseMin: 8 },
          outstandingIssuesCount: 2,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-ICU",
          name: "Intensive Care",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Nana Adjei",
          status: "Critical Watch",
          capacityTotal: 24,
          capacityAvailable: 2,
          occupancyPct: 92,
          staffingCoveragePct: 82,
          performanceScorePct: 83,
          staffingSummary: "1:1 nurse-to-ventilated-patient ratio strained on Bay 2 (simulated HR feed).",
          staffingConcerns: ["ICU bed occupancy > 90%", "Critical care nurse ratio pressure on night rotation"],
          safetyIndicators: { handHygienePct: 95, fallRatePer1k: 0.3, escalationResponseMin: 5 },
          outstandingIssuesCount: 3,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-OPD",
          name: "Outpatient",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Esi Kwakye",
          status: "Operational",
          capacityTotal: 320,
          capacityAvailable: 68,
          occupancyPct: 79,
          staffingCoveragePct: 97,
          performanceScorePct: 95,
          staffingSummary: "All 14 specialty clinics staffed (simulated HR feed).",
          staffingConcerns: ["Cardiology clinic wait time trending above target"],
          safetyIndicators: { handHygienePct: 93, fallRatePer1k: 0.2, escalationResponseMin: 14 },
          outstandingIssuesCount: 1,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-NURS",
          name: "Nursing",
          facility: "Medora Teaching Hospital — Accra",
          head: "Matron Efua Darko",
          status: "Attention Needed",
          capacityTotal: 210,
          capacityAvailable: 18,
          occupancyPct: null,
          staffingCoveragePct: 88,
          performanceScorePct: 91,
          staffingSummary: "185/210 rostered nurses across inpatient units (simulated HR feed).",
          staffingConcerns: ["Cross-cover fatigue in ICU and Emergency float pool"],
          safetyIndicators: { handHygienePct: 95, fallRatePer1k: 0.9, escalationResponseMin: 7 },
          outstandingIssuesCount: 2,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-LAB",
          name: "Laboratory",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Fiifi Ofori",
          status: "Operational",
          capacityTotal: 1200,
          capacityAvailable: 290,
          occupancyPct: 76,
          staffingCoveragePct: 95,
          performanceScorePct: 96,
          staffingSummary: "Haematology, Chemistry & Microbiology benches fully covered (simulated Lab feed).",
          staffingConcerns: ["Critical value callback documentation audit follow-up due"],
          safetyIndicators: { handHygienePct: 98, fallRatePer1k: 0.0, escalationResponseMin: 6 },
          outstandingIssuesCount: 1,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-IMG",
          name: "Imaging",
          facility: "Medora Teaching Hospital — Accra",
          head: "Dr. Maame Sarfo",
          status: "Operational",
          capacityTotal: 180,
          capacityAvailable: 34,
          occupancyPct: 81,
          staffingCoveragePct: 91,
          performanceScorePct: 93,
          staffingSummary: "CT-1, CT-2 and MRI-1 operational; portable X-ray unit 3 in preventive service (simulated feed).",
          staffingConcerns: ["After-hours STAT CT reporting turnaround time monitor"],
          safetyIndicators: { handHygienePct: 94, fallRatePer1k: 0.1, escalationResponseMin: 11 },
          outstandingIssuesCount: 1,
          supervisionNotes: [],
          simulatedCrossPortal: true
        },
        {
          id: "DEPT-PHARM",
          name: "Pharmacy",
          facility: "Medora Teaching Hospital — Accra",
          head: "Pharm. Daniel Tetteh",
          status: "Operational",
          capacityTotal: 850,
          capacityAvailable: 195,
          occupancyPct: 77,
          staffingCoveragePct: 96,
          performanceScorePct: 95,
          staffingSummary: "Inpatient sterile compounding & antimicrobial stewardship pharmacists on duty (simulated feed).",
          staffingConcerns: ["High-alert anticoagulation double-check protocol review pending"],
          safetyIndicators: { handHygienePct: 97, fallRatePer1k: 0.0, escalationResponseMin: 10 },
          outstandingIssuesCount: 2,
          supervisionNotes: [],
          simulatedCrossPortal: true
        }
      ],

      patients: [
        { id: "PAT-9012", refName: "Fictional Patient A.K. (MRN-9012)", ageSex: "64M", ward: "Intensive Care — Bay 2", consentStatus: "Standard Inpatient Consent (Active)", simulated: true },
        { id: "PAT-9045", refName: "Fictional Patient M.D. (MRN-9045)", ageSex: "52F", ward: "General Medicine — Ward 3B", consentStatus: "Standard Inpatient Consent (Active)", simulated: true },
        { id: "PAT-9088", refName: "Fictional Patient K.B. (MRN-9088)", ageSex: "39M", ward: "Emergency — Resus 1", consentStatus: "Restricted Privacy Flag (Active)", simulated: true },
        { id: "PAT-9104", refName: "Fictional Patient E.N. (MRN-9104)", ageSex: "71F", ward: "Surgery — Post-Op 2", consentStatus: "Standard Inpatient Consent (Active)", simulated: true }
      ],

      safetyAlerts: [
        {
          id: "PSA-2026-01",
          severity: "Critical",
          title: "Unresolved High-Alert Heparin Infusion Dosing Variance in ICU",
          department: "Intensive Care",
          patientId: "PAT-9012",
          incidentId: "INC-2026-014",
          raisedAt: hoursAgo(3),
          status: "Unresolved",
          escalationLevel: "Immediate Medical Director Review",
          summary: "Duplicate bolus alert triggered during shift handover; pump halted with no harm, RCA & immediate safety barrier review required."
        },
        {
          id: "PSA-2026-02",
          severity: "Critical",
          title: "ICU Occupancy Above 90% Escalation Threshold (22/24 Beds)",
          department: "Intensive Care",
          patientId: "",
          incidentId: "",
          raisedAt: hoursAgo(5),
          status: "Unresolved",
          escalationLevel: "Executive Capacity Escalation",
          summary: "2 critical care beds remaining; step-down transfer review and elective surgical deferment assessment requested."
        },
        {
          id: "PSA-2026-03",
          severity: "Warning",
          title: "STAT Troponin Critical Value Callback Exceeded 15-Minute Target",
          department: "Laboratory",
          patientId: "PAT-9088",
          incidentId: "INC-2026-015",
          raisedAt: hoursAgo(11),
          status: "Escalated",
          escalationLevel: "Department Head & Medical Director",
          summary: "Callback completed at 23 minutes during ED trauma surge; diagnostic delay incident logged."
        }
      ],

      clinicalApprovals: [
        {
          id: "CAP-2026-101",
          type: "Care Plan",
          reference: "PAT-9012 — Multi-Organ Sepsis Step-Down Care Plan",
          patientId: "PAT-9012",
          clinician: "Dr. Nana Adjei",
          department: "Intensive Care",
          priority: "High",
          submittedDate: "2026-12-02",
          version: 1,
          status: "Pending Clinical Review",
          facility: "Medora Teaching Hospital — Accra",
          rationale: "Structured multidisciplinary weaning and renal recovery care plan requiring governance sign-off for off-pathway step-down transfer criteria.",
          details: {
            proposedPlan: "48-hour monitored step-down protocol with 2-hourly haemodynamic telemetry, nephrology co-management, and early mobilisation triggers.",
            supportingDocs: ["ICU-Weaning-Assessment-v1.pdf (simulated)", "Nephrology-Consult-Note.pdf (simulated)"]
          },
          approvedVersionSnapshot: null,
          history: [
            { timestamp: "2026-12-02T09:15:00Z", actor: "Dr. Nana Adjei", role: "Head of ICU", action: "Submitted", version: 1, comment: "Submitted care plan v1 for Medical Director clinical governance review." }
          ]
        },
        {
          id: "CAP-2026-102",
          type: "High-Risk Medication",
          reference: "PAT-9045 — Off-Formulary Liposomal Amphotericin B",
          patientId: "PAT-9045",
          clinician: "Dr. Akosua Frimpong",
          department: "General Medicine",
          priority: "Critical",
          submittedDate: "2026-12-03",
          version: 1,
          status: "Pending Clinical Review",
          facility: "Medora Teaching Hospital — Accra",
          rationale: "Refractory invasive fungal infection with baseline renal impairment (eGFR 34 mL/min); conventional agent contraindicated.",
          details: {
            medicationName: "Liposomal Amphotericin B (High-Risk Antimicrobial)",
            dosageAndDuration: "3 mg/kg IV q24h for 14 days (requested by treating consultant; Pharmacy verified)",
            safetyReview: "Clinical Pharmacy (Pharm. Daniel Tetteh) verified renal dosing, potassium/magnesium daily monitoring plan, and pre-medication protocol.",
            supportingDocs: ["Microbiology-Culture-Summary.pdf (simulated)", "Antimicrobial-Stewardship-Review.pdf (simulated)"]
          },
          approvedVersionSnapshot: null,
          history: [
            { timestamp: "2026-12-03T07:40:00Z", actor: "Dr. Akosua Frimpong", role: "Consultant Physician", action: "Submitted", version: 1, comment: "Urgent high-risk medication governance approval requested." },
            { timestamp: "2026-12-03T08:10:00Z", actor: "Pharm. Daniel Tetteh", role: "Chief Pharmacist", action: "Safety Verified", version: 1, comment: "Electrolyte and renal monitoring checklist confirmed." }
          ]
        },
        {
          id: "CAP-2026-103",
          type: "Clinical Workflow",
          reference: "WF-ED-SEPSIS — Rapid Sepsis 1-Hour Bundle Triage Workflow",
          patientId: "",
          clinician: "Dr. Yaw Asante",
          department: "Emergency",
          priority: "High",
          submittedDate: "2026-11-30",
          version: 2,
          status: "Pending Clinical Review",
          facility: "Medora Teaching Hospital — Accra",
          rationale: "Streamlines triage nurse lactate order trigger and parallel blood culture draw to reduce door-to-antibiotic time below 45 minutes.",
          details: {
            workflowName: "Emergency Rapid Sepsis 1-Hour Triage Workflow",
            proposedWorkflow: "Triage qSOFA >= 2 triggers automatic sepsis alert banner, nurse-initiated lactate/blood culture order set, and 15-min senior clinician bedside review.",
            policyReferences: ["POL-2026-002 (Sepsis Management Protocol v2.0)", "POL-2026-004 (Antimicrobial Stewardship SOP)"],
            supportingDocs: ["ED-Sepsis-Workflow-Map-v2.pdf (simulated)", "Pilot-Timing-Summary.pdf (simulated)"]
          },
          approvedVersionSnapshot: null,
          history: [
            { timestamp: "2026-11-24T11:00:00Z", actor: "Dr. Yaw Asante", role: "Head of Emergency", action: "Submitted", version: 1, comment: "Initial submission." },
            { timestamp: "2026-11-26T15:20:00Z", actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", action: "Returned for Revision", version: 1, comment: "Clarify paediatric exclusion criteria and pharmacy escalation path." },
            { timestamp: "2026-11-30T10:05:00Z", actor: "Dr. Yaw Asante", role: "Head of Emergency", action: "Resubmitted", version: 2, comment: "Added adult-only scope (>=18y) and Pharmacy after-hours stock protocol." }
          ]
        },
        {
          id: "CAP-2026-104",
          type: "High-Risk Medication",
          reference: "PAT-9104 — Perioperative Direct Oral Anticoagulant Bridging",
          patientId: "PAT-9104",
          clinician: "Prof. Kojo Mensah",
          department: "Surgery",
          priority: "Medium",
          submittedDate: "2026-11-28",
          version: 1,
          status: "Approved",
          facility: "Medora Teaching Hospital — Accra",
          rationale: "High thromboembolic risk mechanical valve patient undergoing elective laparoscopic cholecystectomy.",
          details: {
            medicationName: "Enoxaparin Therapeutic Bridging Protocol",
            dosageAndDuration: "1 mg/kg SC q12h stopping 24h pre-op; resume 24h post-op after haemostasis confirmation",
            safetyReview: "Haematology and Pharmacy co-signed bridging schedule.",
            supportingDocs: ["Haematology-Bridging-Plan.pdf (simulated)"]
          },
          approvedVersionSnapshot: {
            version: 1,
            reference: "PAT-9104 — Perioperative Direct Oral Anticoagulant Bridging",
            approvedBy: "Dr. Kwame Osei-Mensah",
            role: "Medical Director",
            timestamp: "2026-11-28T16:45:00Z",
            signatureNote: "Prototype Digital Attribution: MDIR-001 (Dr. Kwame Osei-Mensah)"
          },
          history: [
            { timestamp: "2026-11-28T14:00:00Z", actor: "Prof. Kojo Mensah", role: "Head of Surgery", action: "Submitted", version: 1, comment: "Requested governance sign-off." },
            { timestamp: "2026-11-28T16:45:00Z", actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", action: "Approved", version: 1, comment: "Approved v1 with mandatory 24h post-op haemostasis review." }
          ]
        },
        {
          id: "CAP-2026-105",
          type: "Care Program",
          reference: "PROG-CM-101 — Cardiometabolic Comprehensive Care Program (16 Weeks)",
          patientId: "",
          clinician: "Dr. Akosua Frimpong",
          department: "General Medicine",
          priority: "High",
          submittedDate: "2026-12-03",
          version: 1,
          status: "Pending Clinical Review",
          facility: "Medora Hospital",
          rationale: "Structured 16-week multidisciplinary chronic disease care program integrating home BP tele-titration, HbA1c optimization, and renal screening across General Medicine and Outpatient clinics.",
          details: {
            programName: "Cardiometabolic Comprehensive Care Program",
            programCategory: "Chronic Disease Management",
            duration: "16 Weeks",
            programLead: "Dr. Akosua Frimpong (Lead Physician) & Matron Efua Darko (Program Nursing Lead)",
            cohortScope: "Adult hypertensive & Type 2 diabetic inpatients transitioning to outpatient follow-up (Est. 60 patients/quarter)",
            eligibilityCriteria: "Adults >= 18y with SBP >= 140 mmHg or HbA1c >= 7.5%, documented informed care-program consent, and no acute decompensated heart failure.",
            targetOutcomes: [
              { metric: "Systolic BP < 130 mmHg", baseline: "48%", targetRate: "85% of cohort", monitoring: "Biweekly tele-titration review" },
              { metric: "HbA1c < 7.0%", baseline: "42%", targetRate: "80% of cohort", monitoring: "Week 8 & Week 16 lab panel" },
              { metric: "30-Day Readmission Rate", baseline: "14%", targetRate: "<= 8%", monitoring: "Monthly clinical governance audit" }
            ],
            supportingDocs: ["Cardiometabolic-Program-Charter-v1.pdf (simulated)", "Nursing-Telemetry-Protocol.pdf (simulated)"]
          },
          approvedVersionSnapshot: null,
          history: [
            { timestamp: "2026-12-03T09:00:00Z", actor: "Dr. Akosua Frimpong", role: "Head of General Medicine", action: "Submitted", version: 1, comment: "Submitted 16-week longitudinal care program charter for Medical Director governance approval." }
          ]
        },
        {
          id: "CAP-2026-106",
          type: "Care Program",
          reference: "PROG-ICU-102 — Post-ICU Sepsis Rehabilitation & Step-Down Program",
          patientId: "",
          clinician: "Dr. Nana Adjei",
          department: "Intensive Care",
          priority: "High",
          submittedDate: "2026-12-04",
          version: 1,
          status: "Pending Clinical Review",
          facility: "Medora Hospital",
          rationale: "Addresses high post-ICU readmission risk in sepsis survivors through standardized 8-week functional mobilization, antibiotic stewardship review, and renal recovery monitoring.",
          details: {
            programName: "Post-ICU Sepsis Rehabilitation & Step-Down Program",
            programCategory: "Post-Acute Critical Care Recovery",
            duration: "8 Weeks",
            programLead: "Dr. Nana Adjei (ICU Lead) & Pharm. Daniel Tetteh (Stewardship Lead)",
            cohortScope: "Adult ICU sepsis survivors stepping down to General Medicine / Outpatient follow-up",
            eligibilityCriteria: "Confirmed ICU sepsis discharge, haemodynamically stable off vasopressors >= 24h, documented patient or proxy care-program consent.",
            targetOutcomes: [
              { metric: "14-Day ICU Bounce-Back Rate", baseline: "11%", targetRate: "<= 5%", monitoring: "Weekly step-down safety rounds" },
              { metric: "Antibiotic De-escalation Review <= 48h", baseline: "78%", targetRate: ">= 95%", monitoring: "Pharmacy stewardship log" }
            ],
            supportingDocs: ["Post-ICU-Sepsis-Recovery-Pathway.pdf (simulated)"]
          },
          approvedVersionSnapshot: null,
          history: [
            { timestamp: "2026-12-04T10:15:00Z", actor: "Dr. Nana Adjei", role: "Head of Intensive Care", action: "Submitted", version: 1, comment: "Submitted Post-ICU sepsis rehabilitation program for approval." }
          ]
        }
      ],

      clinicalPolicies: [
        {
          id: "POL-2026-001",
          title: "High-Alert Anticoagulation & Heparin Infusion SOP",
          category: "SOP",
          department: "Pharmacy",
          currentVersion: "2.1",
          effectiveDate: "2026-12-10",
          reviewDate: "2027-12-10",
          status: "Under Review",
          facility: "Medora Teaching Hospital — Accra",
          changeSummary: "Adds mandatory independent two-nurse smart-pump verification and bolus lockout limit following ICU incident INC-2026-014.",
          content: "1. Scope: All adult inpatient units administering unfractionated heparin infusions.\n2. Smart-Pump Guardrails: Hard dosing limits must be active; manual override requires documented physician co-sign.\n3. Double-Check: Independent two-clinician verification at initiation, bag change, and shift handover.",
          supportingDocs: ["ISMP-High-Alert-Checklist-Ref.pdf (simulated)", "Pharmacy-SmartPump-Config.pdf (simulated)"],
          versions: [
            {
              version: "2.0",
              status: "Published",
              effectiveDate: "2025-11-01",
              approvedBy: "Dr. Kwame Osei-Mensah",
              approvedAt: "2025-10-25T10:00:00Z",
              publishedAt: "2025-11-01T08:00:00Z",
              changeSummary: "Baseline 2025 anticoagulation SOP."
            },
            {
              version: "2.1",
              status: "Under Review",
              effectiveDate: "2026-12-10",
              approvedBy: null,
              approvedAt: null,
              publishedAt: null,
              changeSummary: "Added mandatory smart-pump hard limits and handover double-check."
            }
          ],
          reviewComments: [
            { timestamp: "2026-12-01T14:20:00Z", actor: "Pharm. Daniel Tetteh", role: "Head of Pharmacy", comment: "Submitted v2.1 incorporating ICU safety recommendations." }
          ]
        },
        {
          id: "POL-2026-002",
          title: "Adult Sepsis Recognition & 1-Hour Resuscitation Protocol",
          category: "Clinical Protocol",
          department: "Emergency",
          currentVersion: "3.0",
          effectiveDate: "2026-12-05",
          reviewDate: "2027-12-05",
          status: "Approved",
          facility: "Medora Teaching Hospital — Accra",
          changeSummary: "Updated lactate reassessment interval to 2 hours and clarified balanced crystalloid fluid resuscitation ceiling.",
          content: "1. Screening: qSOFA and NEWS2 escalation on ED arrival.\n2. 1-Hour Bundle: Blood cultures prior to antibiotics, serum lactate, broad-spectrum IV antimicrobials, and 30 mL/kg crystalloid for hypotension.\n3. Escalation: Mandatory ICU consult if MAP < 65 mmHg after initial bolus.",
          supportingDocs: ["Sepsis-Protocol-Evidence-Summary.pdf (simulated)"],
          versions: [
            {
              version: "2.0",
              status: "Published",
              effectiveDate: "2025-06-01",
              approvedBy: "Dr. Kwame Osei-Mensah",
              approvedAt: "2025-05-20T09:00:00Z",
              publishedAt: "2025-06-01T08:00:00Z",
              changeSummary: "Previous published sepsis protocol."
            },
            {
              version: "3.0",
              status: "Approved",
              effectiveDate: "2026-12-05",
              approvedBy: "Dr. Kwame Osei-Mensah",
              approvedAt: "2026-12-02T11:30:00Z",
              publishedAt: null,
              changeSummary: "Approved v3.0 ready for publication."
            }
          ],
          reviewComments: [
            { timestamp: "2026-12-02T11:30:00Z", actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", comment: "Approved v3.0. Ready to publish guideline." }
          ]
        },
        {
          id: "POL-2026-003",
          title: "WHO Surgical Safety Checklist Implementation Guideline",
          category: "Clinical Guideline",
          department: "Surgery",
          currentVersion: "1.4",
          effectiveDate: "2026-04-01",
          reviewDate: "2027-04-01",
          status: "Published",
          facility: "Medora Teaching Hospital — Accra",
          changeSummary: "Standardised Sign-In, Time-Out, and Sign-Out verbal confirmation with circulating nurse documentation.",
          content: "All operative procedures require documented Sign-In (before induction), Time-Out (before skin incision), and Sign-Out (before patient leaves theatre).",
          supportingDocs: ["Theatre-Checklist-Form-v1.4.pdf (simulated)"],
          versions: [
            {
              version: "1.3",
              status: "Superseded",
              effectiveDate: "2025-01-15",
              approvedBy: "Dr. Kwame Osei-Mensah",
              approvedAt: "2025-01-10T10:00:00Z",
              publishedAt: "2025-01-15T08:00:00Z",
              changeSummary: "Initial 2025 theatre checklist."
            },
            {
              version: "1.4",
              status: "Published",
              effectiveDate: "2026-04-01",
              approvedBy: "Dr. Kwame Osei-Mensah",
              approvedAt: "2026-03-25T15:00:00Z",
              publishedAt: "2026-04-01T08:00:00Z",
              changeSummary: "Added mandatory implant & sponge count verification."
            }
          ],
          reviewComments: []
        },
        {
          id: "POL-2026-004",
          title: "Critical Laboratory Value Escalation & Callback SOP",
          category: "SOP",
          department: "Laboratory",
          currentVersion: "1.2",
          effectiveDate: "2026-12-15",
          reviewDate: "2027-12-15",
          status: "Draft",
          facility: "Medora Teaching Hospital — Accra",
          changeSummary: "Draft revision tightening critical Troponin and Potassium read-back escalation to 10 minutes.",
          content: "Draft SOP under departmental preparation — not yet approved or eligible for publication.",
          supportingDocs: [],
          versions: [
            {
              version: "1.2",
              status: "Draft",
              effectiveDate: "2026-12-15",
              approvedBy: null,
              approvedAt: null,
              publishedAt: null,
              changeSummary: "Draft awaiting formal submission."
            }
          ],
          reviewComments: []
        }
      ],

      // READ-ONLY SOURCE CLINICAL AUDITS (MDIR-P1-005)
      clinicalAudits: [
        {
          id: "AUD-2026-01",
          type: "Surgical Safety Compliance Audit",
          department: "Surgery",
          auditDate: "2026-11-18",
          auditor: "Internal Clinical Audit Unit (Dr. B. Mensah)",
          complianceStatus: "Partial Compliance",
          severity: "High",
          approvedForReporting: true,
          readOnlySource: true,
          facility: "Medora Teaching Hospital — Accra",
          evidenceRef: "AUD-EVID-2026-01 (40 Theatre Case Charts Reviewed)",
          findings: [
            { id: "FND-01A", description: "Sign-Out sponge count verbal read-back undocumented in 4 of 40 sampled cases (Theatre 4).", severity: "High", status: "Open" },
            { id: "FND-01B", description: "Prophylactic antibiotic timing recorded within 60 min in 95% of cases.", severity: "Low", status: "Closed" }
          ]
        },
        {
          id: "AUD-2026-02",
          type: "Medication Safety & High-Alert Storage Audit",
          department: "Intensive Care",
          auditDate: "2026-11-25",
          auditor: "Clinical Quality & Pharmacy Audit Team",
          complianceStatus: "Non-Compliant",
          severity: "Critical",
          approvedForReporting: true,
          readOnlySource: true,
          facility: "Medora Teaching Hospital — Accra",
          evidenceRef: "AUD-EVID-2026-02 (ICU Medication Carts & Pump Logs)",
          findings: [
            { id: "FND-02A", description: "Smart-pump guardrail soft-override occurred 6 times without secondary clinician documentation.", severity: "Critical", status: "Open" }
          ]
        },
        {
          id: "AUD-2026-03",
          type: "Critical Lab Result Callback Timeliness Audit",
          department: "Laboratory",
          auditDate: "2026-11-29",
          auditor: "Diagnostics Quality Auditor",
          complianceStatus: "Under Validation",
          severity: "Medium",
          approvedForReporting: false, // Unapproved finding: MUST be excluded from official regulatory reports
          readOnlySource: true,
          facility: "Medora Teaching Hospital — Accra",
          evidenceRef: "AUD-EVID-2026-03 (Preliminary Callback Log Sample)",
          findings: [
            { id: "FND-03A", description: "Preliminary finding: 3 after-hours callbacks exceeded 15 minutes (awaiting validation).", severity: "Medium", status: "Open" }
          ]
        }
      ],

      // SEPARATELY STORED GOVERNANCE FOLLOW-UP ACTIONS (MDIR-P1-005)
      auditFollowUps: [
        {
          id: "FUP-2026-01",
          auditId: "AUD-2026-01",
          findingId: "FND-01A",
          department: "Surgery",
          description: "Conduct mandatory Theatre 4 Sign-Out refresher briefing and spot-check 15 consecutive cases.",
          owner: "Prof. Kojo Mensah",
          dueDate: "2026-12-01", // Overdue relative to 2026-12-03
          status: "Overdue",
          completionEvidence: "Briefing held on 2026-11-26; 10/15 spot checks logged so far.",
          reviewHistory: [
            { timestamp: "2026-11-20T09:00:00Z", actor: "Dr. Kwame Osei-Mensah", comment: "Assigned follow-up action to Surgery Head." }
          ]
        },
        {
          id: "FUP-2026-02",
          auditId: "AUD-2026-02",
          findingId: "FND-02A",
          department: "Intensive Care",
          description: "Deploy hard-stop heparin infusion library across all ICU smart pumps and verify handover co-sign.",
          owner: "Dr. Nana Adjei",
          dueDate: "2026-12-08",
          status: "In Progress",
          completionEvidence: "18/24 ICU pumps updated with Pharmacy; remaining 6 scheduled.",
          reviewHistory: [
            { timestamp: "2026-11-26T10:30:00Z", actor: "Dr. Kwame Osei-Mensah", comment: "Linked to Policy POL-2026-001 v2.1 and QI plan QIP-2026-01." }
          ]
        }
      ],

      // EXCEPTIONAL CLINICAL ACCESS REQUESTS (MDIR-P1-006)
      exceptionalAccessRequests: [
        {
          id: "EAR-2026-301",
          requesterId: "CLIN-410",
          requesterName: "Dr. Yaw Asante",
          requesterRole: "Emergency Medicine Consultant",
          department: "Emergency",
          patientId: "PAT-9088",
          dataScope: "Restricted Psychiatry & Prior Toxicology History (Read-Only)",
          reason: "Unconscious resuscitation patient with suspected polypharmacy overdose; prior toxicology notes required to guide antidote therapy.",
          requestedDurationHours: 12,
          submittedDate: "2026-12-03",
          status: "Pending First Approval",
          facility: "Medora Teaching Hospital — Accra",
          firstApproval: null,
          secondApproval: null,
          expiresAt: null,
          activatedAt: null,
          rejectionDetails: null,
          history: [
            { timestamp: hoursAgo(2), actor: "Dr. Yaw Asante", role: "Requester", action: "Submitted", comment: "Emergency break-glass clinical governance request submitted." }
          ]
        },
        {
          id: "EAR-2026-302",
          requesterId: "CLIN-218",
          requesterName: "Dr. Nana Adjei",
          requesterRole: "ICU Consultant",
          department: "Intensive Care",
          patientId: "PAT-9012",
          dataScope: "External Referral Genetics & Prior ICU Notes (Read-Only)",
          reason: "Atypical coagulopathy assessment during sepsis management; first governance approval already logged by Deputy Medical Director.",
          requestedDurationHours: 24,
          submittedDate: "2026-12-02",
          status: "Pending Second Approval",
          facility: "Medora Teaching Hospital — Accra",
          firstApproval: {
            approverId: "MDIR-002",
            approverName: "Dr. Ama Boateng-Addo",
            approverRole: "Deputy Medical Director",
            timestamp: hoursAgo(4),
            reason: "Clinical necessity verified for coagulopathy workup; awaiting independent second approval."
          },
          secondApproval: null,
          expiresAt: null,
          activatedAt: null,
          rejectionDetails: null,
          history: [
            { timestamp: hoursAgo(6), actor: "Dr. Nana Adjei", role: "Requester", action: "Submitted", comment: "Requested 24h read-only access." },
            { timestamp: hoursAgo(4), actor: "Dr. Ama Boateng-Addo", role: "Deputy Medical Director", action: "First Approval", comment: "Clinical necessity verified; pending independent second approver." }
          ]
        },
        {
          id: "EAR-2026-303",
          requesterId: "CLIN-305",
          requesterName: "Prof. Kojo Mensah",
          requesterRole: "Consultant Surgeon",
          department: "Surgery",
          patientId: "PAT-9104",
          dataScope: "Prior Oncology Operative Notes (Read-Only)",
          reason: "Pre-operative anatomical review prior to laparoscopic intervention.",
          requestedDurationHours: 8,
          submittedDate: "2026-12-01",
          status: "Active",
          facility: "Medora Teaching Hospital — Accra",
          firstApproval: {
            approverId: "MDIR-001",
            approverName: "Dr. Kwame Osei-Mensah",
            approverRole: "Medical Director",
            timestamp: hoursAgo(12),
            reason: "Verified surgical necessity."
          },
          secondApproval: {
            approverId: "DPO-001",
            approverName: "Dr. Selorm Agbeko",
            approverRole: "Chief Privacy & Clinical Governance Officer",
            timestamp: hoursAgo(11),
            reason: "Independent privacy review passed; scoped read-only access approved.",
            simulatedIndependentEvent: true
          },
          expiresAt: hoursFromNow(6),
          activatedAt: hoursAgo(11),
          rejectionDetails: null,
          history: [
            { timestamp: hoursAgo(13), actor: "Prof. Kojo Mensah", role: "Requester", action: "Submitted", comment: "Requested pre-op history." },
            { timestamp: hoursAgo(12), actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", action: "First Approval", comment: "Verified surgical necessity." },
            { timestamp: hoursAgo(11), actor: "Dr. Selorm Agbeko", role: "Chief Privacy & Clinical Governance Officer", action: "Second Approval & Activated", comment: "Dual authorization complete; temporary simulated access active." }
          ]
        },
        {
          id: "EAR-2026-304",
          requesterId: "CLIN-112",
          requesterName: "Dr. Akosua Frimpong",
          requesterRole: "General Medicine Consultant",
          department: "General Medicine",
          patientId: "PAT-9045",
          dataScope: "Archived Haematology Notes (Read-Only)",
          reason: "Historical transfusion reaction verification.",
          requestedDurationHours: 6,
          submittedDate: "2026-11-29",
          status: "Expired",
          facility: "Medora Teaching Hospital — Accra",
          firstApproval: {
            approverId: "MDIR-001",
            approverName: "Dr. Kwame Osei-Mensah",
            approverRole: "Medical Director",
            timestamp: hoursAgo(72),
            reason: "Approved for transfusion safety check."
          },
          secondApproval: {
            approverId: "DPO-001",
            approverName: "Dr. Selorm Agbeko",
            approverRole: "Chief Privacy & Clinical Governance Officer",
            timestamp: hoursAgo(71),
            reason: "Independent co-approval recorded."
          },
          expiresAt: hoursAgo(65),
          activatedAt: hoursAgo(71),
          rejectionDetails: null,
          history: [
            { timestamp: hoursAgo(72), actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", action: "First Approval", comment: "Approved." },
            { timestamp: hoursAgo(71), actor: "Dr. Selorm Agbeko", role: "Chief Privacy & Clinical Governance Officer", action: "Second Approval & Activated", comment: "Activated for 6 hours." },
            { timestamp: hoursAgo(65), actor: "System", role: "Prototype Timer", action: "Expired", comment: "Temporary access window expired automatically." }
          ]
        }
      ],

      // CLINICAL INCIDENTS, RCA & CAPA (MDIR-P1-007)
      clinicalIncidents: [
        {
          id: "INC-2026-014",
          category: "Medication Safety",
          department: "Intensive Care",
          reportedDate: "2026-12-01",
          severity: "Critical",
          patientId: "PAT-9012",
          investigationTeam: "ICU Safety Lead + Chief Pharmacist",
          investigationStatus: "CAPA Proposed",
          reviewStatus: "Pending CAPA Approval",
          facility: "Medora Teaching Hospital — Accra",
          // Immutable original report
          originalReport: {
            reportedBy: "Senior ICU Nurse R. Mensah",
            reportedAt: "2026-12-01T06:40:00Z",
            summary: "Smart infusion pump flagged a duplicate heparin bolus entry during 06:30 shift handover. Infusion was halted immediately before administration; zero patient harm occurred (near-miss high-alert event).",
            timeline: [
              "06:25 — Night shift documented heparin rate adjustment.",
              "06:32 — Incoming shift initiated bolus entry without handover checklist sign-off.",
              "06:33 — Pump soft-alert fired; clinician paused infusion and notified ICU registrar.",
              "06:40 — Incident logged in safety register; patient coagulation panel confirmed stable."
            ],
            immediateActions: "Infusion paused, heparin syringe verified by two nurses, bedside clinician briefed, and Pharmacy notified.",
            evidence: ["SmartPump-EventLog-Bay2.csv (simulated)", "Shift-Handover-Sheet-Redacted.pdf (simulated)"]
          },
          rca: {
            status: "Completed",
            incidentDescription: "Near-miss duplicate high-alert heparin bolus attempt during morning ICU shift transition.",
            contributingFactors: "1. Smart-pump heparin profile allowed soft override rather than hard lockout.\n2. High ICU occupancy (92%) compressed handover duration.\n3. Handover sheet did not include an explicit high-alert infusion verification box.",
            identifiedRootCauses: "Absence of hard-stop smart-pump dose guardrails combined with non-standardised high-alert infusion handover verification.",
            investigationEvidence: "Pump event log, staff interviews (3 clinicians), and ICU Pharmacy audit AUD-2026-02.",
            existingFindings: "Consistent with Audit Finding FND-02A.",
            directorReviewComments: []
          },
          capa: {
            version: 1,
            status: "Pending Medical Director Review",
            correctiveAction: "Reconfigure all 24 ICU smart pumps with hard-stop heparin bolus limits and enforce mandatory two-nurse bedside co-sign.",
            preventiveAction: "Publish updated High-Alert Anticoagulation SOP (POL-2026-001 v2.1) hospital-wide and embed high-alert infusion check into handover tool.",
            owner: "Dr. Nana Adjei & Pharm. Daniel Tetteh",
            targetDate: "2026-12-12",
            proposedOutcome: "Zero unverified high-alert overrides and 100% documented handover double-checks over 60 days.",
            monitoringMethod: "Weekly smart-pump override log review and 20-chart biweekly handover audit.",
            completionEvidence: "18/24 pumps updated; policy v2.1 submitted.",
            approvalHistory: []
          },
          closureReview: {
            closed: false,
            closedBy: null,
            closedAt: null,
            closureNotes: ""
          },
          history: [
            { timestamp: "2026-12-01T06:40:00Z", actor: "Senior ICU Nurse R. Mensah", action: "Incident Reported", comment: "Original report preserved (read-only)." },
            { timestamp: "2026-12-02T13:15:00Z", actor: "ICU Safety Investigation Team", action: "RCA Completed & CAPA Proposed", comment: "Submitted CAPA v1 for Medical Director approval." }
          ]
        },
        {
          id: "INC-2026-015",
          category: "Diagnostic Delays",
          department: "Laboratory",
          reportedDate: "2026-12-02",
          severity: "High",
          patientId: "PAT-9088",
          investigationTeam: "Lab Quality Lead + ED Deputy",
          investigationStatus: "Root Cause Analysis",
          reviewStatus: "Under Investigation",
          facility: "Medora Teaching Hospital — Accra",
          originalReport: {
            reportedBy: "Dr. Yaw Asante (Emergency)",
            reportedAt: "2026-12-02T21:15:00Z",
            summary: "Critical elevated Troponin I result took 23 minutes to reach ED resuscitation bay (target <= 15 minutes) during multi-trauma surge.",
            timeline: [
              "20:42 — Critical Troponin I verified on Chemistry bench.",
              "20:45 — First call to ED triage desk went unanswered.",
              "20:58 — Lab escalated to ED Charge Nurse mobile; result read back at 21:05."
            ],
            immediateActions: "Cardiology consulted immediately upon read-back; patient stabilised.",
            evidence: ["LIS-Callback-Timestamp-Log.pdf (simulated)"]
          },
          rca: {
            status: "In Progress",
            incidentDescription: "8-minute delay beyond 15-minute critical value callback target during ED peak surge.",
            contributingFactors: "Single triage landline engaged during trauma resuscitation; secondary escalation number not auto-displayed on LIS bench screen.",
            identifiedRootCauses: "",
            investigationEvidence: "LIS call timestamps and ED shift log.",
            existingFindings: "Linked to preliminary audit AUD-2026-03 (not yet approved).",
            directorReviewComments: []
          },
          capa: {
            version: 1,
            status: "Draft",
            correctiveAction: "Add dedicated ED Resuscitation direct line to LIS critical value escalation tree.",
            preventiveAction: "Implement automated 5-minute secondary callback escalation protocol in POL-2026-004.",
            owner: "Dr. Fiifi Ofori",
            targetDate: "2026-12-18",
            proposedOutcome: ">= 98% critical value callbacks within 15 minutes.",
            monitoringMethod: "Monthly LIS critical callback turnaround report.",
            completionEvidence: "Pending RCA finalisation.",
            approvalHistory: []
          },
          closureReview: {
            closed: false,
            closedBy: null,
            closedAt: null,
            closureNotes: ""
          },
          history: [
            { timestamp: "2026-12-02T21:15:00Z", actor: "Dr. Yaw Asante", action: "Incident Reported", comment: "Logged diagnostic delay event." }
          ]
        },
        {
          id: "INC-2026-011",
          category: "Clinical Process Deviations",
          department: "Surgery",
          reportedDate: "2026-11-19",
          severity: "Medium",
          patientId: "PAT-9104",
          investigationTeam: "Surgical Governance Committee",
          investigationStatus: "Action Monitoring",
          reviewStatus: "CAPA Approved (Open Monitoring)",
          facility: "Medora Teaching Hospital — Accra",
          originalReport: {
            reportedBy: "Theatre Nurse Coordinator",
            reportedAt: "2026-11-19T17:10:00Z",
            summary: "Surgical Sign-Out documentation omitted final instrument count signature on Theatre 4 closing form; physical count was verified correct before closure.",
            timeline: [
              "16:40 — Physical sponge/instrument count verbally confirmed correct.",
              "16:55 — Form archived without circulating nurse sign-off."
            ],
            immediateActions: "Physical count verified with scrub nurse and surgeon; retrospective addendum logged without altering original record.",
            evidence: ["Theatre4-Audit-Sample.pdf (simulated)"]
          },
          rca: {
            status: "Completed",
            incidentDescription: "Omission of Sign-Out documentation signature despite completed verbal count.",
            contributingFactors: "Rapid room turnover pressure between consecutive cases.",
            identifiedRootCauses: "Lack of mandatory Sign-Out sign-off check before transfer to recovery.",
            investigationEvidence: "Audit AUD-2026-01 Finding FND-01A.",
            existingFindings: "Confirmed in surgical safety audit.",
            directorReviewComments: [
              { timestamp: "2026-11-22T10:00:00Z", actor: "Dr. Kwame Osei-Mensah", comment: "RCA accepted; proceed to CAPA monitoring." }
            ]
          },
          capa: {
            version: 1,
            status: "Approved",
            correctiveAction: "Mandate recovery handover nurse verification of completed Sign-Out form before accepting patient.",
            preventiveAction: "Biweekly theatre checklist spot audits by Nursing & Surgery.",
            owner: "Prof. Kojo Mensah",
            targetDate: "2026-12-10",
            proposedOutcome: "100% Sign-Out documentation compliance.",
            monitoringMethod: "15-case consecutive spot check.",
            completionEvidence: "10/15 consecutive cases verified 100% compliant.",
            approvalHistory: [
              { timestamp: "2026-11-23T09:30:00Z", actor: "Dr. Kwame Osei-Mensah", role: "Medical Director", action: "Approved CAPA", version: 1, reason: "Clear preventive barrier at recovery transfer." }
            ]
          },
          closureReview: {
            closed: false,
            closedBy: null,
            closedAt: null,
            closureNotes: ""
          },
          history: [
            { timestamp: "2026-11-19T17:10:00Z", actor: "Theatre Nurse Coordinator", action: "Incident Reported", comment: "Original report preserved." },
            { timestamp: "2026-11-23T09:30:00Z", actor: "Dr. Kwame Osei-Mensah", action: "CAPA Approved", comment: "Approved CAPA v1; remains open in Action Monitoring until closure review." }
          ]
        }
      ],

      // QUALITY IMPROVEMENT (MDIR-P1-009)
      qualityPlans: [
        {
          id: "QIP-2026-01",
          title: "ICU High-Alert Infusion Safety & Smart-Pump Guardrail Initiative",
          department: "Intensive Care",
          issue: "Smart-pump soft overrides and handover verification gaps (INC-2026-014, AUD-2026-02).",
          owner: "Dr. Nana Adjei",
          startDate: "2026-11-26",
          targetDate: "2027-01-31",
          status: "Active Monitoring",
          problemStatement: "6 unverified heparin pump overrides observed in November ICU audit and 1 near-miss bolus event.",
          objective: "Achieve >= 98% smart-pump guardrail compliance and zero unverified high-alert overrides.",
          baseline: "84% guardrail compliance (Nov 2026)",
          target: ">= 98% guardrail compliance (configurable internal demo target)",
          interventions: "Hard-stop pump library rollout, revised POL-2026-001 v2.1, structured handover co-sign.",
          reviewFrequency: "Biweekly",
          evidence: "Pump deployment log (18/24 completed), Pharmacy spot checks.",
          linkedIncidentId: "INC-2026-014",
          linkedAuditId: "AUD-2026-02"
        },
        {
          id: "QIP-2026-02",
          title: "ED Sepsis 1-Hour Bundle Timeliness Improvement",
          department: "Emergency",
          issue: "Door-to-antibiotic median currently 54 minutes vs internal 45-minute goal.",
          owner: "Dr. Yaw Asante",
          startDate: "2026-11-10",
          targetDate: "2027-02-15",
          status: "In Progress",
          problemStatement: "Delays in initial blood culture draw and antibiotic reconstitution during peak evening shifts.",
          objective: "Improve 1-hour sepsis bundle completion from 76% to >= 90%.",
          baseline: "76% bundle compliance (Oct 2026)",
          target: ">= 90% bundle compliance (configurable internal demo target)",
          interventions: "Triage sepsis workflow (CAP-2026-103), pre-stocked ED sepsis kit, POL-2026-002 v3.0.",
          reviewFrequency: "Monthly",
          evidence: "ED Sepsis Registry pilot extract (simulated).",
          linkedIncidentId: "",
          linkedAuditId: ""
        },
        {
          id: "QIP-2026-03",
          title: "Surgical Safety Sign-Out Documentation Reliability",
          department: "Surgery",
          issue: "Theatre 4 Sign-Out signature omissions identified in AUD-2026-01 and INC-2026-011.",
          owner: "Prof. Kojo Mensah",
          startDate: "2026-11-23",
          targetDate: "2026-12-31",
          status: "On Track",
          problemStatement: "90% Sign-Out documentation completeness in November audit (4 omissions in 40 cases).",
          objective: "Sustain 100% documented Sign-Out verification prior to recovery transfer.",
          baseline: "90% documented Sign-Out (Nov 2026)",
          target: "100% documented Sign-Out (internal demo target)",
          interventions: "Recovery transfer gate check and biweekly spot audits.",
          reviewFrequency: "Biweekly",
          evidence: "10/15 consecutive post-intervention cases verified 100%.",
          linkedIncidentId: "INC-2026-011",
          linkedAuditId: "AUD-2026-01"
        }
      ],

      clinicalKpis: [
        {
          id: "KPI-01",
          name: "Surgical Safety Checklist Completeness",
          definition: "Percentage of sampled operative cases with complete Sign-In, Time-Out, and Sign-Out documentation.",
          period: "Q4 2026",
          department: "Surgery",
          numerator: 114,
          denominator: 120,
          unit: "%",
          baseline: 90.0,
          target: 98.0,
          higherIsBetter: true,
          reviewStatus: "Approved",
          approvedForReporting: true
        },
        {
          id: "KPI-02",
          name: "Adult Sepsis 1-Hour Bundle Compliance",
          definition: "Percentage of confirmed adult ED sepsis cases completing all 1-hour bundle elements.",
          period: "Q4 2026",
          department: "Emergency",
          numerator: 68,
          denominator: 82,
          unit: "%",
          baseline: 76.0,
          target: 90.0,
          higherIsBetter: true,
          reviewStatus: "Approved",
          approvedForReporting: true
        },
        {
          id: "KPI-03",
          name: "Hand Hygiene Observation Compliance",
          definition: "Observed compliant hand hygiene moments across inpatient wards.",
          period: "Q4 2026",
          department: "Nursing",
          numerator: 472,
          denominator: 500,
          unit: "%",
          baseline: 91.5,
          target: 94.0,
          higherIsBetter: true,
          reviewStatus: "Approved",
          approvedForReporting: true
        },
        {
          id: "KPI-04",
          name: "Critical Lab Value Callback <= 15 Minutes",
          definition: "Percentage of critical laboratory results communicated and read back within 15 minutes.",
          period: "Q4 2026",
          department: "Laboratory",
          numerator: 89,
          denominator: 94,
          unit: "%",
          baseline: 92.0,
          target: 96.0,
          higherIsBetter: true,
          reviewStatus: "Approved",
          approvedForReporting: true
        },
        {
          id: "KPI-05",
          name: "ICU High-Alert Smart-Pump Guardrail Adherence",
          definition: "Percentage of high-alert infusions administered without unverified soft overrides.",
          period: "Q4 2026",
          department: "Intensive Care",
          numerator: 132,
          denominator: 150,
          unit: "%",
          baseline: 84.0,
          target: 98.0,
          higherIsBetter: true,
          reviewStatus: "Pending Validation",
          approvedForReporting: false // Must be excluded from official regulatory reports!
        },
        {
          id: "KPI-06",
          name: "Paediatric Oncology Central Line Bundle (Edge Case: No Cases)",
          definition: "Demonstrates safe handling of zero-denominator / missing data without NaN or Infinity.",
          period: "Q4 2026",
          department: "Outpatient",
          numerator: 0,
          denominator: 0,
          unit: "%",
          baseline: null,
          target: 95.0,
          higherIsBetter: true,
          reviewStatus: "Draft",
          approvedForReporting: false
        }
      ],

      qualityOutcomes: [
        {
          id: "OUT-01",
          planId: "QIP-2026-01",
          initiative: "ICU High-Alert Infusion Safety & Smart-Pump Guardrail Initiative",
          baselineResult: "84% guardrail compliance; 6 overrides/month",
          currentResult: "88% guardrail compliance (18/24 pumps updated)",
          targetResult: ">= 98% compliance; 0 unverified overrides",
          recordedOutcome: "Improving — pump library rollout 75% complete",
          followUpStatus: "Active Monitoring",
          evidence: "Pharmacy smart-pump log (2026-12-01)",
          linkedIncidentId: "INC-2026-014",
          linkedAuditId: "AUD-2026-02",
          reviewHistory: [
            { timestamp: "2026-12-01T15:00:00Z", actor: "Dr. Kwame Osei-Mensah", comment: "Reviewed interim pump rollout metrics; maintain biweekly check." }
          ]
        },
        {
          id: "OUT-02",
          planId: "QIP-2026-03",
          initiative: "Surgical Safety Sign-Out Documentation Reliability",
          baselineResult: "90% Sign-Out completeness (Nov Audit)",
          currentResult: "95% Q4 aggregate; 100% across latest 10 spot-checked cases",
          targetResult: "100% documented Sign-Out",
          recordedOutcome: "On Track — recovery transfer gate effective",
          followUpStatus: "Pending Final 5 Spot Checks",
          evidence: "Theatre 4 Audit Spot-Check Log",
          linkedIncidentId: "INC-2026-011",
          linkedAuditId: "AUD-2026-01",
          reviewHistory: [
            { timestamp: "2026-11-30T11:20:00Z", actor: "Dr. Ama Boateng-Addo", comment: "Positive trend; complete remaining 5 cases before closure review." }
          ]
        }
      ],

      accreditationCriteria: [
        { id: "ACC-01", domain: "Medication Management & High-Alert Safety", criterion: "Documented high-alert medication SOP and override monitoring", policyId: "POL-2026-001", auditId: "AUD-2026-02", status: "Action In Progress", evidenceRef: "POL-2026-001 v2.0 (Published); v2.1 Under Review; FUP-2026-02" },
        { id: "ACC-02", domain: "Surgical & Anaesthesia Safety", criterion: "Consistent WHO Surgical Safety Checklist documentation", policyId: "POL-2026-003", auditId: "AUD-2026-01", status: "Partially Met — Follow-up Active", evidenceRef: "POL-2026-003 v1.4 (Published); FUP-2026-01" },
        { id: "ACC-03", domain: "Emergency & Sepsis Care", criterion: "Evidence-informed sepsis recognition protocol with periodic review", policyId: "POL-2026-002", auditId: "", status: "Approved — Pending Publication", evidenceRef: "POL-2026-002 v3.0 (Approved)" }
      ],

      notifications: [
        { id: "NTF-01", title: "Critical Patient Safety Alert: ICU Heparin Near-Miss", desc: "INC-2026-014 CAPA v1 awaiting Medical Director review.", time: "3h ago", category: "Critical Patient Safety Alerts", priority: "Critical", mandatory: true, unread: true, route: "incidents?incidentId=INC-2026-014" },
        { id: "NTF-02", title: "ICU Occupancy Escalation (>90%)", desc: "Intensive Care at 22/24 beds (92%).", time: "5h ago", category: "Critical Patient Safety Alerts", priority: "Critical", mandatory: true, unread: true, route: "departments?dept=Intensive%20Care" },
        { id: "NTF-03", title: "High-Risk Medication Approval Pending", desc: "CAP-2026-102 — Liposomal Amphotericin B (PAT-9045).", time: "6h ago", category: "Clinical Approval Requests", priority: "Warning", mandatory: false, unread: true, route: "approvals?tab=medications&requestId=CAP-2026-102" },
        { id: "NTF-04", title: "Exceptional Access Awaiting Second Approval", desc: "EAR-2026-302 already has 1st approval from Dr. Ama Boateng-Addo.", time: "4h ago", category: "Exceptional Access Requests", priority: "Warning", mandatory: false, unread: true, route: "access?requestId=EAR-2026-302" },
        { id: "NTF-05", title: "Overdue Audit Follow-Up Action", desc: "FUP-2026-01 (Theatre 4 Sign-Out spot-check) passed due date 2026-12-01.", time: "1d ago", category: "Clinical Audit Follow-ups", priority: "Warning", mandatory: false, unread: true, route: "audits?tab=followups&auditId=AUD-2026-01" }
      ],

      notificationCategories: [
        { key: "criticalSafety", label: "Critical Patient Safety Alerts", desc: "High-severity patient safety alerts and mandatory governance escalations.", mandatory: true },
        { key: "clinicalApprovals", label: "Clinical Approval Requests", desc: "Care plans, high-risk medications, and clinical workflow submissions.", mandatory: false },
        { key: "policyReviews", label: "Policy Review Requests", desc: "SOPs, clinical protocols, and version approvals.", mandatory: false },
        { key: "auditFollowups", label: "Clinical Audit Follow-ups", desc: "Overdue or newly assigned clinical audit follow-up actions.", mandatory: false },
        { key: "exceptionalAccess", label: "Exceptional Access Requests", desc: "Dual-approval break-glass clinical access submissions.", mandatory: false },
        { key: "clinicalIncidents", label: "Clinical Incidents", desc: "New clinical incident reports and investigation updates.", mandatory: false },
        { key: "capaReviews", label: "CAPA Reviews", desc: "Corrective and Preventive Action plans awaiting approval.", mandatory: false },
        { key: "departmentIssues", label: "Department Issues", desc: "Capacity strain, staffing coverage alerts, and operational issues.", mandatory: false },
        { key: "qualityUpdates", label: "Quality Improvement Updates", desc: "QI plan milestones, KPI variances, and outcome monitoring.", mandatory: false },
        { key: "regulatoryReports", label: "Regulatory Report Updates", desc: "Approved report exports and scheduled governance reporting.", mandatory: false }
      ],

      userPreferences: {
        "MDIR-001": {
          criticalSafety: true,
          clinicalApprovals: true,
          policyReviews: true,
          auditFollowups: true,
          exceptionalAccess: true,
          clinicalIncidents: true,
          capaReviews: true,
          departmentIssues: true,
          qualityUpdates: true,
          regulatoryReports: true
        },
        "MDIR-002": {
          criticalSafety: true,
          clinicalApprovals: true,
          policyReviews: true,
          auditFollowups: true,
          exceptionalAccess: true,
          clinicalIncidents: true,
          capaReviews: true,
          departmentIssues: true,
          qualityUpdates: false,
          regulatoryReports: true
        }
      },

      supportTickets: [
        {
          id: "TKT-2026-019",
          subject: "Clarify Q4 Accreditation Evidence Export Format",
          category: "Regulatory Reporting",
          priority: "Medium",
          status: "Resolved (Simulated)",
          submittedBy: "Dr. Kwame Osei-Mensah",
          createdAt: "2026-11-24T10:15:00Z",
          description: "Confirmed PDF and CSV export formats exclude draft policies and unapproved audit findings."
        }
      ],

      // CONSENT MANAGEMENT & GOVERNANCE AUTHORIZATION RECORDS
      consentRecords: [
        {
          id: "CNS-2026-101",
          facility: "Medora Hospital",
          patientId: "PAT-9012",
          patientName: "Fictional Patient A.K. (MRN-9012)",
          department: "Intensive Care",
          consentType: "Critical Care & Invasive Intervention Consent",
          relatedService: "ICU Sepsis Step-Down & Central Line Care",
          requestedDate: "2026-12-01",
          expiryDate: "2027-01-31",
          consentStatus: "Verified Valid",
          documentStatus: "Uploaded & Signed",
          fileName: "CNS-2026-101_PAT9012_Signed.pdf (simulated)",
          witnessedBy: "Senior ICU Nurse R. Mensah",
          verifiedBy: "Dr. Kwame Osei-Mensah (MDIR-001)",
          verifiedAt: "2026-12-01T14:15:00Z",
          governanceNotes: "Signed proxy consent verified on admission; valid for active ICU stay."
        },
        {
          id: "CNS-2026-102",
          facility: "Medora Hospital",
          patientId: "PAT-9045",
          patientName: "Fictional Patient M.D. (MRN-9045)",
          department: "General Medicine",
          consentType: "High-Risk Antimicrobial & Care Program Consent",
          relatedService: "Off-Formulary Liposomal Amphotericin B / CAP-2026-102",
          requestedDate: "2026-12-03",
          expiryDate: "2026-12-31",
          consentStatus: "Pending Signature",
          documentStatus: "Uploaded & Signed",
          fileName: "CNS-2026-102_PAT9045_DraftSigned.pdf (simulated)",
          witnessedBy: "Dr. Akosua Frimpong",
          verifiedBy: null,
          verifiedAt: null,
          governanceNotes: "Signed patient form uploaded by Ward 3B; awaiting Medical Director consent governance verification."
        },
        {
          id: "CNS-2026-103",
          facility: "Medora Hospital",
          patientId: "PAT-9088",
          patientName: "Fictional Patient K.B. (MRN-9088)",
          department: "Emergency",
          consentType: "Restricted Privacy & Emergency Toxicology Consent",
          relatedService: "Emergency Resuscitation & Restricted Records",
          requestedDate: "2026-12-03",
          expiryDate: "2026-12-10",
          consentStatus: "Missing Consent",
          documentStatus: "Missing Form",
          fileName: null,
          witnessedBy: null,
          verifiedBy: null,
          verifiedAt: null,
          governanceNotes: "Patient arrived unconscious; restricted privacy flag active. Separate from Exceptional Access break-glass workflow."
        },
        {
          id: "CNS-2026-104",
          facility: "Medora Hospital",
          patientId: "PAT-9104",
          patientName: "Fictional Patient E.N. (MRN-9104)",
          department: "Surgery",
          consentType: "Surgical & Perioperative Bridging Consent",
          relatedService: "Laparoscopic Cholecystectomy & Enoxaparin Bridging",
          requestedDate: "2026-11-28",
          expiryDate: "2026-12-28",
          consentStatus: "Verified Valid",
          documentStatus: "Uploaded & Signed",
          fileName: "CNS-2026-104_PAT9104_Surgical.pdf (simulated)",
          witnessedBy: "Prof. Kojo Mensah",
          verifiedBy: "Dr. Ama Boateng-Addo (MDIR-002)",
          verifiedAt: "2026-11-28T15:30:00Z",
          governanceNotes: "Informed surgical & anticoagulation risk discussion documented and verified."
        },
        {
          id: "CNS-2026-105",
          facility: "Medora Hospital",
          patientId: "PAT-9045",
          patientName: "Fictional Patient M.D. (MRN-9045)",
          department: "Outpatient",
          consentType: "Longitudinal Care Program Enrollment Consent",
          relatedService: "Cardiometabolic Comprehensive Care Program (16 Weeks)",
          requestedDate: "2026-11-15",
          expiryDate: "2026-11-30",
          consentStatus: "Expired",
          documentStatus: "Uploaded & Signed",
          fileName: "CNS-2026-105_PAT9045_Expired.pdf (simulated)",
          witnessedBy: "Dr. Esi Kwakye",
          verifiedBy: "Dr. Kwame Osei-Mensah (MDIR-001)",
          verifiedAt: "2026-11-15T10:00:00Z",
          governanceNotes: "Initial consent window expired; fresh signature required before program re-enrollment."
        }
      ],

      consentAuditHistory: [
        {
          id: "CAH-1001",
          timestamp: "2026-12-01T14:15:00Z",
          eventType: "Consent Verified",
          consentId: "CNS-2026-101",
          patientId: "PAT-9012",
          patientName: "Fictional Patient A.K. (MRN-9012)",
          actor: "Dr. Kwame Osei-Mensah (MDIR-001)",
          details: "Verified signed proxy consent for Critical Care & Invasive Intervention."
        },
        {
          id: "CAH-1002",
          timestamp: "2026-12-03T08:45:00Z",
          eventType: "Missing Consent Flagged",
          consentId: "CNS-2026-103",
          patientId: "PAT-9088",
          patientName: "Fictional Patient K.B. (MRN-9088)",
          actor: "Dr. Yaw Asante (Emergency)",
          details: "Emergency resuscitation patient unable to sign; consent status remains Missing Consent."
        }
      ],

      governanceAuditLog: [
        {
          id: "LOG-1001",
          timestamp: "2026-12-02T11:30:00Z",
          module: "Clinical Policies",
          action: "Approved Policy Version",
          actor: "Dr. Kwame Osei-Mensah (MDIR-001)",
          details: "Approved POL-2026-002 v3.0 (Adult Sepsis Recognition & 1-Hour Resuscitation Protocol)."
        },
        {
          id: "LOG-1002",
          timestamp: "2026-11-28T16:45:00Z",
          module: "Clinical Approvals",
          action: "Approved High-Risk Medication",
          actor: "Dr. Kwame Osei-Mensah (MDIR-001)",
          details: "Approved CAP-2026-104 v1 (PAT-9104 Perioperative Bridging) with prototype digital attribution."
        }
      ]
    };
  },

  syncIncidentsFromBridge() {
    if (!this._cache || !window.MedoraBridge || !Array.isArray(this._cache.clinicalIncidents)) return;
    try {
      window.MedoraBridge.list("incidents").forEach(inc => {
        if (!inc || !inc.id) return;
        const ex = this._cache.clinicalIncidents.find(x => x && x.id === inc.id);
        if (ex) {
          if (inc.status && ex.status !== inc.status) ex.status = inc.status;
        } else {
          this._cache.clinicalIncidents.unshift({
            id: inc.id,
            title: inc.title || inc.id,
            category: inc.incidentType || "Department Incident",
            severity: inc.priority || "Medium",
            status: inc.status || "Reported",
            reportedAt: inc.reportedAt || new Date().toISOString(),
            reportedBy: inc.reportedBy || "Department Lead",
            location: inc.location || "",
            description: inc.description || "",
            closureReview: inc.closureReview || { status: "Pending", reviewedBy: "", reviewedAt: "", notes: "" },
            capa: inc.capa || { required: false, summary: "", owner: "", dueDate: "", status: "Open" },
            history: Array.isArray(inc.timeline) ? inc.timeline.slice() : [],
            source: "MedoraBridge"
          });
        }
      });
    } catch (_e) {}
  },

  get() {
    if (this._cache) {
      this.syncIncidentsFromBridge();
      return this._cache;
    }
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = this._normalizeSingleHospital(JSON.parse(raw));
        // Backfill newly added governance datasets for existing prototype caches
        const defaults = this._normalizeSingleHospital(this.getDefaultData());
        if (Array.isArray(parsed.clinicalApprovals) && !parsed.clinicalApprovals.some(r => r.type === "Care Program")) {
          defaults.clinicalApprovals.filter(r => r.type === "Care Program").forEach(item => parsed.clinicalApprovals.push(item));
        }
        if (!Array.isArray(parsed.consentRecords) || parsed.consentRecords.length === 0) {
          parsed.consentRecords = defaults.consentRecords;
        }
        if (!Array.isArray(parsed.consentAuditHistory)) {
          parsed.consentAuditHistory = defaults.consentAuditHistory;
        }
        this._cache = parsed;
        this.enforceExpiries(false);
        return this._cache;
      }
    } catch (e) {
      /* fallback to defaults */
    }
    this._cache = this._normalizeSingleHospital(this.getDefaultData());
    this.save();
    return this._cache;
  },

  _normalizeSingleHospital(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const legacy = new Set(["Medora Teaching Hospital — Accra", "City General Hospital", "Medora Medical Center"]);
    const target = "Medora Hospital";
    const walk = (node) => {
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          if (typeof node[i] === "string" && legacy.has(node[i])) node[i] = target;
          else if (node[i] && typeof node[i] === "object") walk(node[i]);
        }
      } else if (node && typeof node === "object") {
        for (const k of Object.keys(node)) {
          if (typeof node[k] === "string" && (k === "facility" || k === "activeFacility" || k === "name" || k === "hospital") && legacy.has(node[k])) {
            node[k] = target;
          } else if (node[k] && typeof node[k] === "object") {
            walk(node[k]);
          }
        }
      }
    };
    walk(obj);
    return obj;
  },

  save() {
    if (!this._cache) return;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._cache));
    } catch (e) {
      /* ignore quota errors in prototype */
    }
  },

  resetDemoData() {
    this._cache = this.getDefaultData();
    this.save();
    this.logAudit("System", "Reset Demo Data", "Prototype dataset restored to default demonstration state.");
    return this._cache;
  },

  getActiveFacility() {
    const raw = this.get().meta.activeFacility;
    if (raw && raw !== "Medora Teaching Hospital — Accra") return raw;
    return "Medora Hospital";
  },

  setActiveFacility(name) {
    this.get().meta.activeFacility = name;
    this.save();
  },

  _requireAuthenticatedActor(explicitActor) {
    if (explicitActor && explicitActor.id) return explicitActor;
    if (typeof Auth !== "undefined" && Auth.isAuthenticated && Auth.isAuthenticated()) {
      return Auth.getCurrentUser();
    }
    return null;
  },

  logAudit(module, action, details, actorOverride) {
    const db = this.get();
    let actorLabel = actorOverride;
    if (!actorLabel) {
      const u = (typeof Auth !== "undefined" && Auth.isAuthenticated && Auth.isAuthenticated()) ? Auth.getCurrentUser() : null;
      actorLabel = u ? `${u.name} (${u.id})` : "System";
    }
    db.governanceAuditLog.unshift({
      id: this.uid("LOG"),
      timestamp: this.nowIso(),
      module,
      action,
      actor: actorLabel,
      details
    });
    if (db.governanceAuditLog.length > 250) {
      db.governanceAuditLog = db.governanceAuditLog.slice(0, 250);
    }
    this.save();
  },

  pushNotification(title, desc, category, priority = "Info", route = "dashboard", mandatory = false) {
    const db = this.get();
    db.notifications.unshift({
      id: this.uid("NTF"),
      title,
      desc,
      time: "Just now",
      category,
      priority,
      mandatory: !!mandatory,
      unread: true,
      route
    });
    this.save();
  },

  // =========================================================================
  // KPI CALCULATION HELPER (Handles missing data & zero/invalid denominators)
  // =========================================================================
  computeKpiMetrics(kpi) {
    if (!kpi || kpi.denominator == null || kpi.numerator == null || isNaN(kpi.denominator) || isNaN(kpi.numerator) || Number(kpi.denominator) <= 0) {
      return {
        valid: false,
        actual: null,
        actualDisplay: "N/A (Invalid/Zero Denominator)",
        variance: null,
        varianceDisplay: "—",
        status: "Insufficient Data",
        tone: "neutral"
      };
    }
    const actual = Number(((Number(kpi.numerator) / Number(kpi.denominator)) * 100).toFixed(1));
    const hasTarget = kpi.target != null && !isNaN(kpi.target);
    const variance = hasTarget ? Number((actual - Number(kpi.target)).toFixed(1)) : null;
    let status = "Monitored";
    let tone = "neutral";
    if (hasTarget) {
      const meets = kpi.higherIsBetter !== false ? actual >= kpi.target : actual <= kpi.target;
      const near = kpi.higherIsBetter !== false ? actual >= (kpi.target - 5) : actual <= (kpi.target + 5);
      if (meets) { status = "On Target"; tone = "green"; }
      else if (near) { status = "Watch"; tone = "amber"; }
      else { status = "Below Target"; tone = "red"; }
    }
    return {
      valid: true,
      actual,
      actualDisplay: `${actual}%`,
      variance,
      varianceDisplay: variance == null ? "—" : `${variance > 0 ? "+" : ""}${variance}%`,
      status,
      tone
    };
  },

  // =========================================================================
  // DASHBOARD COUNTERS — Single Source of Truth
  // =========================================================================
  getDashboardCounts() {
    const db = this.get();
    this.enforceExpiries(false);
    const activeFacility = this.getActiveFacility();
    const inFac = (arr) => (arr || []).filter(item => !item.facility || item.facility === activeFacility);

    const scopedSafety = inFac(db.safetyAlerts);
    const scopedApprovals = inFac(db.clinicalApprovals);
    const scopedPolicies = inFac(db.clinicalPolicies);
    const scopedFollowUps = inFac(db.auditFollowUps);
    const scopedAudits = inFac(db.clinicalAudits);
    const scopedAccess = inFac(db.exceptionalAccessRequests);
    const scopedIncidents = inFac(db.clinicalIncidents);
    const scopedKpis = inFac(db.clinicalKpis);

    const activeSafetyAlerts = scopedSafety.filter(a => a.status !== "Resolved").length;
    const criticalSafetyAlerts = scopedSafety.filter(a => a.severity === "Critical" && a.status !== "Resolved").length;
    const unresolvedEscalations = scopedSafety.filter(a => a.status === "Escalated" || (a.severity === "Critical" && a.status !== "Resolved")).length;

    const pendingApprovals = scopedApprovals.filter(r => r.status === "Pending Clinical Review" || r.status === "Re-Review Required").length;
    const pendingPolicies = scopedPolicies.filter(p => p.status === "Submitted for Review" || p.status === "Under Review" || p.status === "Approved").length;
    const pendingPolicyReviews = scopedPolicies.filter(p => p.status === "Submitted for Review" || p.status === "Under Review").length;
    const overdueFollowUps = scopedFollowUps.filter(f => f.status === "Overdue" || (f.status !== "Completed" && f.dueDate < this.todayDate())).length;
    const openAuditFindings = scopedAudits.reduce((sum, a) => sum + (a.findings || []).filter(f => f.status === "Open").length, 0);

    const pendingAccess = scopedAccess.filter(r => r.status === "Pending First Approval" || r.status === "Pending Second Approval").length;
    const activeAccess = scopedAccess.filter(r => r.status === "Active").length;
    const scopedConsents = inFac(db.consentRecords);
    const pendingConsents = scopedConsents.filter(c => c.consentStatus === "Pending Signature" || c.consentStatus === "Missing Consent").length;

    const openIncidents = scopedIncidents.filter(i => !i.closureReview.closed).length;
    const seriousIncidents = scopedIncidents.filter(i => !i.closureReview.closed && (i.severity === "Critical" || i.severity === "High")).length;
    const pendingCapa = scopedIncidents.filter(i => i.capa && i.capa.status === "Pending Medical Director Review").length;

    const approvedKpis = scopedKpis.filter(k => k.approvedForReporting);
    const validKpis = approvedKpis.map(k => this.computeKpiMetrics(k)).filter(m => m.valid);
    const avgQualityPct = validKpis.length
      ? Number((validKpis.reduce((acc, m) => acc + m.actual, 0) / validKpis.length).toFixed(1))
      : null;

    return {
      activeSafetyAlerts,
      criticalSafetyAlerts,
      unresolvedEscalations,
      pendingApprovals,
      pendingPolicies,
      pendingPolicyReviews,
      overdueFollowUps,
      openAuditFindings,
      pendingAccess,
      activeAccess,
      pendingConsents,
      openIncidents,
      seriousIncidents,
      pendingCapa,
      avgQualityPct
    };
  },

  // =========================================================================
  // MDIR-P1-003: CLINICAL APPROVAL ACTIONS (Enforced Rules)
  // =========================================================================
  decideClinicalApproval(requestId, decision, reason, confirmSignature, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const db = this.get();
    const req = db.clinicalApprovals.find(r => r.id === requestId);
    if (!req) return { ok: false, error: "Clinical approval request not found." };

    const allowed = ["Approve", "Reject", "Return for Revision"];
    if (!allowed.includes(decision)) return { ok: false, error: "Unsupported decision action." };

    if (decision === "Approve" && req.status === "Approved") {
      return { ok: false, error: `Request ${req.id} (v${req.version}) is already Approved. Duplicate approval blocked.` };
    }
    if (!["Pending Clinical Review", "Re-Review Required", "Returned for Revision"].includes(req.status) && decision !== "Return for Revision") {
      return { ok: false, error: `Request ${req.id} is in terminal status '${req.status}'.` };
    }

    const cleanReason = String(reason || "").trim();
    if ((decision === "Reject" || decision === "Return for Revision") && cleanReason.length < 8) {
      return { ok: false, error: "A documented clinical reason (at least 8 characters) is required for rejection or revision." };
    }
    if (decision === "Approve" && !confirmSignature) {
      return { ok: false, error: "Explicit approval confirmation and prototype digital attribution are required." };
    }

    const ts = this.nowIso();
    if (decision === "Approve") {
      req.status = "Approved";
      // Preserve exact approved version snapshot
      req.approvedVersionSnapshot = {
        version: req.version,
        reference: req.reference,
        detailsCopy: JSON.parse(JSON.stringify(req.details)),
        approvedBy: actor.name,
        actorId: actor.id,
        role: actor.roleShort,
        timestamp: ts,
        signatureNote: `Prototype Digital Attribution: ${actor.id} (${actor.name}) — v${req.version}`
      };
    } else if (decision === "Reject") {
      req.status = "Rejected";
    } else {
      req.status = "Returned for Revision";
    }

    req.history.push({
      timestamp: ts,
      actor: actor.name,
      actorId: actor.id,
      role: actor.roleShort,
      action: decision === "Approve" ? "Approved" : (decision === "Reject" ? "Rejected" : "Returned for Revision"),
      version: req.version,
      comment: cleanReason || `Approved version v${req.version} with prototype digital attribution.`
    });

    this.logAudit("Clinical Approvals", `${decision} (${req.id})`, `${req.type} ${req.id} v${req.version} -> ${req.status}. ${cleanReason}`, `${actor.name} (${actor.id})`);
    this.pushNotification(
      `Clinical Approval ${req.status}: ${req.id}`,
      `${req.department} notified of Medical Director decision on ${req.reference}.`,
      "Clinical Approval Requests",
      decision === "Reject" ? "Warning" : "Info",
      `approvals?requestId=${req.id}`
    );
    this.save();
    return { ok: true, request: req };
  },

  // Simulate post-approval modification -> MUST force re-review and preserve prior approved snapshot
  reviseClinicalApprovalRequest(requestId, updatedRationale, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const req = db.clinicalApprovals.find(r => r.id === requestId);
    if (!req) return { ok: false, error: "Request not found." };

    req.version += 1;
    req.rationale = String(updatedRationale || req.rationale);
    req.status = "Re-Review Required";
    req.history.push({
      timestamp: this.nowIso(),
      actor: req.clinician,
      role: "Requesting Clinician (Simulated Revision)",
      action: "Modified — Re-Review Required",
      version: req.version,
      comment: `Request modified after prior decision; previous approved snapshot v${req.approvedVersionSnapshot ? req.approvedVersionSnapshot.version : req.version - 1} preserved.`
    });
    this.logAudit("Clinical Approvals", "Request Modified — Re-Review Required", `${req.id} bumped to v${req.version}; prior approved version preserved.`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, request: req };
  },

  // =========================================================================
  // MDIR-P1-004: CLINICAL POLICY MANAGEMENT (Create, Submit, Version Control & Publish Gate)
  // =========================================================================
  createClinicalPolicy(payload, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const title = String(payload.title || "").trim();
    const content = String(payload.content || "").trim();
    const department = String(payload.department || "").trim();
    const category = payload.category || "Clinical Protocol";
    const submitForReview = !!payload.submitForReview;

    if (title.length < 5) return { ok: false, error: "Protocol/SOP title must be at least 5 characters." };
    if (content.length < 15) return { ok: false, error: "Protocol/SOP content must be at least 15 characters." };
    if (!department) return { ok: false, error: "Responsible department is required." };

    const db = this.get();
    const version = String(payload.version || "1.0").trim() || "1.0";
    const initialStatus = submitForReview ? "Submitted for Review" : "Draft";
    const effectiveDate = payload.effectiveDate || this.todayDate();
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const reviewDate = payload.reviewDate || nextYear.toISOString().slice(0, 10);

    const policy = {
      id: this.uid("POL"),
      title,
      category,
      department,
      currentVersion: version,
      effectiveDate,
      reviewDate,
      status: initialStatus,
      facility: this.getActiveFacility(),
      changeSummary: String(payload.changeSummary || `Initial ${category} v${version} created.`).trim(),
      content,
      supportingDocs: [],
      versions: [
        {
          version,
          status: initialStatus,
          effectiveDate,
          approvedBy: null,
          approvedAt: null,
          publishedAt: null,
          changeSummary: String(payload.changeSummary || `Initial ${category} v${version} created.`).trim()
        }
      ],
      reviewComments: [
        {
          timestamp: this.nowIso(),
          actor: actor.name,
          role: actor.roleShort,
          comment: submitForReview ? `Created and submitted v${version} for governance review.` : `Created Draft v${version}.`
        }
      ]
    };

    db.clinicalPolicies.unshift(policy);
    this.logAudit("Clinical Policies", "Created Protocol / SOP", `${policy.id} (${policy.category}) v${version} created as ${initialStatus}.`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, policy };
  },

  submitPolicyForReview(policyId, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const pol = db.clinicalPolicies.find(p => p.id === policyId);
    if (!pol) return { ok: false, error: "Policy not found." };
    if (pol.status !== "Draft" && pol.status !== "Returned for Revision") {
      return { ok: false, error: "Only Draft or Returned policies can be submitted for review." };
    }
    const curVer = pol.versions.find(v => v.version === pol.currentVersion);
    pol.status = "Submitted for Review";
    if (curVer) curVer.status = "Submitted for Review";
    pol.reviewComments.push({
      timestamp: this.nowIso(),
      actor: actor.name,
      role: actor.roleShort,
      comment: `Submitted v${pol.currentVersion} for Medical Director governance review.`
    });
    this.logAudit("Clinical Policies", "Submitted Policy for Review", `${pol.id} v${pol.currentVersion} submitted for review.`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, policy: pol };
  },

  decidePolicyVersion(policyId, decision, comment, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const db = this.get();
    const pol = db.clinicalPolicies.find(p => p.id === policyId);
    if (!pol) return { ok: false, error: "Policy not found." };

    const cleanComment = String(comment || "").trim();
    if ((decision === "Reject" || decision === "Return for Revision") && cleanComment.length < 8) {
      return { ok: false, error: "Documented review reason (at least 8 characters) is required." };
    }

    const curVer = pol.versions.find(v => v.version === pol.currentVersion);
    if (!curVer) return { ok: false, error: "Active policy version record missing." };

    if (decision === "Approve") {
      if (pol.status === "Draft") {
        return { ok: false, error: "Draft policies must be submitted for review before approval." };
      }
      pol.status = "Approved";
      curVer.status = "Approved";
      curVer.approvedBy = `${actor.name} (${actor.id})`;
      curVer.approvedAt = this.nowIso();
    } else if (decision === "Reject") {
      pol.status = "Rejected";
      curVer.status = "Rejected";
    } else if (decision === "Return for Revision") {
      pol.status = "Returned for Revision";
      curVer.status = "Returned for Revision";
    } else {
      return { ok: false, error: "Invalid policy decision." };
    }

    pol.reviewComments.push({
      timestamp: this.nowIso(),
      actor: actor.name,
      role: actor.roleShort,
      comment: `${decision} v${pol.currentVersion}: ${cleanComment || "Approved by Medical Director."}`
    });

    this.logAudit("Clinical Policies", `${decision} Policy Version`, `${pol.id} v${pol.currentVersion} -> ${pol.status}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, policy: pol };
  },

  publishApprovedPolicy(policyId, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const db = this.get();
    const pol = db.clinicalPolicies.find(p => p.id === policyId);
    if (!pol) return { ok: false, error: "Policy not found." };

    const curVer = pol.versions.find(v => v.version === pol.currentVersion);
    if (!curVer || pol.status !== "Approved" || curVer.status !== "Approved") {
      return { ok: false, error: "Publication blocked: Only Approved policy versions may be published." };
    }

    // Preserve previous published versions by marking them Superseded without deleting/overwriting them
    pol.versions.forEach(v => {
      if (v.version !== pol.currentVersion && v.status === "Published") {
        v.status = "Superseded";
      }
    });

    const ts = this.nowIso();
    pol.status = "Published";
    curVer.status = "Published";
    curVer.publishedAt = ts;
    curVer.publishedBy = `${actor.name} (${actor.id})`;

    pol.reviewComments.push({
      timestamp: ts,
      actor: actor.name,
      role: actor.roleShort,
      comment: `Published guideline v${pol.currentVersion}. Prior published versions preserved as Superseded.`
    });

    this.logAudit("Clinical Policies", "Published Clinical Guideline", `${pol.id} v${pol.currentVersion} published; prior version history preserved.`, `${actor.name} (${actor.id})`);
    this.pushNotification(
      `Policy Published: ${pol.id} v${pol.currentVersion}`,
      `${pol.department} notified of newly published guideline: ${pol.title}.`,
      "Policy Review Requests",
      "Info",
      `policies?tab=published&policyId=${pol.id}`
    );
    this.save();
    return { ok: true, policy: pol };
  },

  // =========================================================================
  // MDIR-P1-005: CLINICAL AUDITS (Read-Only Source Evidence + Separate Follow-Ups)
  // =========================================================================
  mutateSourceAuditRecord() {
    // Explicitly enforce read-only invariant at handler level
    return {
      ok: false,
      error: "Governance restriction: Source clinical audit reports and findings are strictly read-only and cannot be edited or deleted."
    };
  },

  createAuditFollowUp(payload, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const db = this.get();
    const audit = db.clinicalAudits.find(a => a.id === payload.auditId);
    if (!audit) return { ok: false, error: "Referenced clinical audit not found." };
    if (!payload.description || String(payload.description).trim().length < 6) {
      return { ok: false, error: "Follow-up action description is required." };
    }
    if (!payload.owner || !payload.dueDate) {
      return { ok: false, error: "Responsible owner and due date are required." };
    }

    const item = {
      id: this.uid("FUP"),
      auditId: audit.id,
      findingId: payload.findingId || (audit.findings[0] ? audit.findings[0].id : "GENERAL"),
      department: audit.department,
      description: String(payload.description).trim(),
      owner: String(payload.owner).trim(),
      dueDate: payload.dueDate,
      status: payload.dueDate < this.todayDate() ? "Overdue" : "Assigned",
      completionEvidence: "",
      reviewHistory: [
        { timestamp: this.nowIso(), actor: actor.name, comment: "Governance follow-up action created separately from read-only source audit." }
      ]
    };
    db.auditFollowUps.unshift(item);
    this.logAudit("Clinical Audits", "Created Follow-Up Action", `${item.id} linked to ${audit.id} / ${item.findingId} (Owner: ${item.owner}).`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, followUp: item };
  },

  updateAuditFollowUp(followUpId, status, evidenceNote, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const item = db.auditFollowUps.find(f => f.id === followUpId);
    if (!item) return { ok: false, error: "Follow-up action not found." };

    item.status = status;
    if (evidenceNote) item.completionEvidence = String(evidenceNote).trim();
    item.reviewHistory.push({
      timestamp: this.nowIso(),
      actor: actor.name,
      comment: `Status updated to ${status}${evidenceNote ? " — " + evidenceNote : ""}`
    });
    this.logAudit("Clinical Audits", "Updated Follow-Up Action", `${item.id} -> ${status}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, followUp: item };
  },

  // =========================================================================
  // MDIR-P1-006: EXCEPTIONAL CLINICAL ACCESS (Dual Independent Approval + Expiry)
  // =========================================================================
  enforceExpiries(shouldSave = true) {
    if (!this._cache) return;
    const nowMs = Date.now();
    let changed = false;
    (this._cache.exceptionalAccessRequests || []).forEach(req => {
      if (req.status === "Active" && req.expiresAt) {
        const expMs = new Date(req.expiresAt).getTime();
        if (!isNaN(expMs) && expMs <= nowMs) {
          req.status = "Expired";
          req.history.push({
            timestamp: this.nowIso(),
            actor: "System",
            role: "Prototype Expiry Enforcer",
            action: "Expired",
            comment: "Temporary exceptional access automatically expired."
          });
          changed = true;
        }
      }
    });
    if (changed && shouldSave) this.save();
  },

  approveExceptionalAccess(requestId, stage, reason, durationHours, approverOverride) {
    const approver = this._requireAuthenticatedActor(approverOverride);
    if (!approver) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };

    const db = this.get();
    this.enforceExpiries(false);
    const req = db.exceptionalAccessRequests.find(r => r.id === requestId);
    if (!req) return { ok: false, error: "Access request not found." };

    if (req.status === "Rejected" || req.status === "Expired" || req.status === "Revoked") {
      return { ok: false, error: `Cannot approve request in '${req.status}' state.` };
    }
    if (approver.id === req.requesterId || approver.name === req.requesterName) {
      return { ok: false, error: "Policy violation: Self-approval of exceptional access is strictly prohibited." };
    }

    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 8) {
      return { ok: false, error: "A documented clinical/governance reason (at least 8 characters) is required." };
    }

    const hrs = Number(durationHours || req.requestedDurationHours);
    if (isNaN(hrs) || hrs <= 0 || hrs > 72) {
      return { ok: false, error: "Explicit expiry duration between 1 and 72 hours is required." };
    }
    req.requestedDurationHours = hrs;

    const ts = this.nowIso();

    if (stage === "first") {
      if (req.status !== "Pending First Approval") {
        return { ok: false, error: "Request is not awaiting First Approval." };
      }
      req.firstApproval = {
        approverId: approver.id,
        approverName: approver.name,
        approverRole: approver.roleShort || approver.role || "Authorized Approver",
        timestamp: ts,
        reason: cleanReason
      };
      // CRITICAL RULE: Do NOT activate access after first approval alone!
      req.status = "Pending Second Approval";
      req.history.push({
        timestamp: ts,
        actor: approver.name,
        role: req.firstApproval.approverRole,
        action: "First Approval Recorded",
        comment: `${cleanReason} (Access remains INACTIVE pending independent second approval.)`
      });
      this.logAudit("Exceptional Access", "First Approval Recorded", `${req.id} for ${req.patientId} approved (1/2) by ${approver.name}. Remains inactive.`, `${approver.name} (${approver.id})`);
      this.save();
      return { ok: true, request: req };
    }

    if (stage === "second") {
      if (req.status !== "Pending Second Approval" || !req.firstApproval) {
        return { ok: false, error: "Request must have a valid First Approval before Second Approval." };
      }
      // CRITICAL RULE: Prevent duplicate approver (same person cannot approve twice)
      if (req.firstApproval.approverId === approver.id || req.firstApproval.approverName === approver.name) {
        return { ok: false, error: "Dual-approval violation: The same individual cannot provide both First and Second Approval. An independent authorized approver is required." };
      }

      const expIso = new Date(Date.now() + hrs * 3600 * 1000).toISOString();
      req.secondApproval = {
        approverId: approver.id,
        approverName: approver.name,
        approverRole: approver.roleShort || approver.role || "Independent Authorized Approver",
        timestamp: ts,
        reason: cleanReason,
        simulatedIndependentEvent: !!approver.simulatedIndependentEvent
      };
      req.status = "Active";
      req.activatedAt = ts;
      req.expiresAt = expIso;
      req.history.push({
        timestamp: ts,
        actor: approver.name,
        role: req.secondApproval.approverRole,
        action: "Second Approval & Activated (Simulated)",
        comment: `${cleanReason} — Scoped to ${req.patientId} (${req.dataScope}) until ${this.formatDateTime(expIso)}. Patient consent record untouched.`
      });
      this.logAudit("Exceptional Access", "Dual Approval Complete — Active", `${req.id} (${req.patientId}) activated by independent 2nd approver ${approver.name}; expires ${expIso}.`, `${approver.name} (${approver.id})`);
      this.save();
      return { ok: true, request: req };
    }

    return { ok: false, error: "Invalid approval stage." };
  },

  rejectExceptionalAccess(requestId, reason, approverOverride) {
    const approver = this._requireAuthenticatedActor(approverOverride);
    if (!approver) return { ok: false, error: "Authentication required." };

    const db = this.get();
    const req = db.exceptionalAccessRequests.find(r => r.id === requestId);
    if (!req) return { ok: false, error: "Access request not found." };

    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 8) {
      return { ok: false, error: "A documented rejection reason (at least 8 characters) is required." };
    }

    const ts = this.nowIso();
    req.status = "Rejected";
    req.activatedAt = null;
    req.expiresAt = null;
    req.rejectionDetails = {
      rejectedBy: approver.name,
      actorId: approver.id,
      timestamp: ts,
      reason: cleanReason
    };
    req.history.push({
      timestamp: ts,
      actor: approver.name,
      role: approver.roleShort || "Medical Director",
      action: "Rejected",
      comment: `${cleanReason} (Access activation permanently blocked.)`
    });
    this.logAudit("Exceptional Access", "Rejected Access Request", `${req.id} rejected by ${approver.name}: ${cleanReason}`, `${approver.name} (${approver.id})`);
    this.save();
    return { ok: true, request: req };
  },

  revokeExceptionalAccess(requestId, reason, approverOverride) {
    const approver = this._requireAuthenticatedActor(approverOverride);
    if (!approver) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const req = db.exceptionalAccessRequests.find(r => r.id === requestId);
    if (!req || req.status !== "Active") return { ok: false, error: "Only Active access permissions can be revoked." };

    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 6) return { ok: false, error: "Revocation reason is required." };

    req.status = "Revoked";
    req.history.push({
      timestamp: this.nowIso(),
      actor: approver.name,
      role: approver.roleShort || "Medical Director",
      action: "Revoked",
      comment: cleanReason
    });
    this.logAudit("Exceptional Access", "Revoked Active Access", `${req.id} revoked: ${cleanReason}`, `${approver.name} (${approver.id})`);
    this.save();
    return { ok: true, request: req };
  },

  // =========================================================================
  // MDIR-P1-007: CLINICAL INCIDENTS, RCA & CAPA (Preserve Original + Separate Closure)
  // =========================================================================
  mutateOriginalIncidentReport() {
    return {
      ok: false,
      error: "Governance restriction: Original clinical incident reports are immutable and cannot be overwritten or deleted."
    };
  },

  addRcaReviewComment(incidentId, comment, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const inc = db.clinicalIncidents.find(i => i.id === incidentId);
    if (!inc) return { ok: false, error: "Incident not found." };

    const clean = String(comment || "").trim();
    if (clean.length < 6) return { ok: false, error: "Review comment must be at least 6 characters." };

    const ts = this.nowIso();
    inc.rca.directorReviewComments.push({ timestamp: ts, actor: actor.name, comment: clean });
    inc.history.push({ timestamp: ts, actor: actor.name, action: "RCA Review Comment", comment: clean });
    this.logAudit("Incident Review", "RCA Review Comment", `${inc.id}: ${clean}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, incident: inc };
  },

  decideCapa(incidentId, decision, reason, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };
    const db = this.get();
    const inc = db.clinicalIncidents.find(i => i.id === incidentId);
    if (!inc || !inc.capa) return { ok: false, error: "Incident or CAPA plan not found." };

    const allowed = ["Approve CAPA", "Reject CAPA", "Return for Revision"];
    if (!allowed.includes(decision)) return { ok: false, error: "Invalid CAPA decision." };

    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 8) {
      return { ok: false, error: "A documented governance reason (at least 8 characters) is required for CAPA decisions." };
    }

    const ts = this.nowIso();
    if (decision === "Approve CAPA") {
      inc.capa.status = "Approved";
      // CRITICAL RULE: CAPA approval alone MUST NOT mark the incident as closed!
      inc.investigationStatus = "Action Monitoring";
      inc.reviewStatus = "CAPA Approved (Open Monitoring)";
    } else if (decision === "Reject CAPA") {
      inc.capa.status = "Rejected";
      inc.reviewStatus = "CAPA Rejected";
    } else {
      inc.capa.status = "Returned for Revision";
      inc.capa.version += 1;
      inc.reviewStatus = "CAPA Returned for Revision";
    }

    inc.capa.approvalHistory.push({
      timestamp: ts,
      actor: actor.name,
      role: actor.roleShort,
      action: decision,
      version: inc.capa.version,
      reason: cleanReason
    });

    inc.history.push({
      timestamp: ts,
      actor: actor.name,
      action: decision,
      comment: `${cleanReason}${decision === "Approve CAPA" ? " (Incident remains OPEN in Action Monitoring until formal Closure Review.)" : ""}`
    });

    this.logAudit("Incident Review", `${decision} (${inc.id})`, `${inc.id} CAPA v${inc.capa.version} -> ${inc.capa.status}. Incident closed: ${inc.closureReview.closed}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, incident: inc };
  },

  closeIncidentAfterReview(incidentId, closureNotes, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const inc = db.clinicalIncidents.find(i => i.id === incidentId);
    if (!inc) return { ok: false, error: "Incident not found." };

    if (!inc.capa || inc.capa.status !== "Approved") {
      return { ok: false, error: "Closure blocked: CAPA must be approved and monitored before formal incident closure." };
    }
    const cleanNotes = String(closureNotes || "").trim();
    if (cleanNotes.length < 10) {
      return { ok: false, error: "Documented closure verification notes (at least 10 characters) are required." };
    }

    const ts = this.nowIso();
    inc.closureReview = {
      closed: true,
      closedBy: `${actor.name} (${actor.id})`,
      closedAt: ts,
      closureNotes: cleanNotes
    };
    inc.investigationStatus = "Closed";
    inc.reviewStatus = "Closed After Verification";
    inc.history.push({
      timestamp: ts,
      actor: actor.name,
      action: "Closure Review Completed",
      comment: cleanNotes
    });

    // Resolve any linked safety alerts only after formal incident closure
    db.safetyAlerts.forEach(a => {
      if (a.incidentId === inc.id) a.status = "Resolved";
    });

    this.logAudit("Incident Review", "Incident Closed", `${inc.id} closed after formal closure review.`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, incident: inc };
  },

  // =========================================================================
  // MDIR-P1-010: APPROVED-DATA-ONLY REGULATORY REPORT BUILDER
  // =========================================================================
  generateRegulatoryReportDataset(reportType, filters = {}) {
    const db = this.get();
    const dept = filters.department && filters.department !== "All" ? filters.department : null;
    const includePreviewUnapproved = !!filters.preliminaryPreview;

    if (reportType === "kpi") {
      const kpis = db.clinicalKpis.filter(k => {
        if (!includePreviewUnapproved && !k.approvedForReporting) return false;
        if (dept && k.department !== dept) return false;
        return true;
      }).map(k => ({ ...k, computed: this.computeKpiMetrics(k) }));
      return {
        reportType: "Clinical KPI Report",
        officialApprovedOnly: !includePreviewUnapproved,
        excludedCount: db.clinicalKpis.filter(k => !k.approvedForReporting).length,
        rows: kpis
      };
    }

    if (reportType === "safety") {
      const incidents = db.clinicalIncidents.filter(i => {
        if (dept && i.department !== dept) return false;
        if (!includePreviewUnapproved && i.rca.status !== "Completed") return false;
        return true;
      });
      const audits = db.clinicalAudits.filter(a => {
        if (dept && a.department !== dept) return false;
        if (!includePreviewUnapproved && !a.approvedForReporting) return false;
        return true;
      });
      const alerts = db.safetyAlerts.filter(a => !dept || a.department === dept);
      const followUps = db.auditFollowUps.filter(f => !dept || f.department === dept);
      return {
        reportType: "Patient Safety Report",
        officialApprovedOnly: !includePreviewUnapproved,
        excludedAuditCount: db.clinicalAudits.filter(a => !a.approvedForReporting).length,
        incidents,
        audits,
        alerts,
        followUps
      };
    }

    if (reportType === "accreditation") {
      const policies = db.clinicalPolicies.filter(p => {
        if (dept && p.department !== dept) return false;
        if (!includePreviewUnapproved && (p.status !== "Published" && p.status !== "Approved")) return false;
        return true;
      });
      const audits = db.clinicalAudits.filter(a => {
        if (dept && a.department !== dept) return false;
        if (!includePreviewUnapproved && !a.approvedForReporting) return false;
        return true;
      });
      const followUps = db.auditFollowUps.filter(f => !dept || f.department === dept);
      return {
        reportType: "Accreditation Readiness Report (Prototype — Does Not Establish Regulatory Compliance)",
        officialApprovedOnly: !includePreviewUnapproved,
        excludedDraftPolicies: db.clinicalPolicies.filter(p => p.status === "Draft" || p.status === "Under Review" || p.status === "Rejected").length,
        excludedAudits: db.clinicalAudits.filter(a => !a.approvedForReporting).length,
        criteria: db.accreditationCriteria,
        policies,
        audits,
        followUps
      };
    }

    return null;
  },

  // =========================================================================
  // MDIR-P1-008: DEPARTMENT PERFORMANCE & SUPERVISION HELPERS
  // =========================================================================
  getDepartmentPerformanceScore(dept) {
    if (!dept) return 0;
    if (typeof dept.performanceScorePct === "number") return dept.performanceScorePct;
    const hygiene = dept.safetyIndicators && typeof dept.safetyIndicators.handHygienePct === "number" ? dept.safetyIndicators.handHygienePct : 92;
    const staff = typeof dept.staffingCoveragePct === "number" ? dept.staffingCoveragePct : 90;
    return Math.round((hygiene * 0.55) + (staff * 0.45));
  },

  addDepartmentSupervisionNote(deptId, note, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Authentication required." };
    const db = this.get();
    const dept = db.departments.find(d => d.id === deptId);
    if (!dept) return { ok: false, error: "Department not found." };
    const clean = String(note || "").trim();
    if (clean.length < 6) return { ok: false, error: "Supervision note must be at least 6 characters." };
    if (!Array.isArray(dept.supervisionNotes)) dept.supervisionNotes = [];
    dept.supervisionNotes.unshift({
      timestamp: this.nowIso(),
      actor: `${actor.name} (${actor.id})`,
      head: dept.head,
      note: clean
    });
    this.logAudit("Department Oversight", "Recorded Department Supervision Note", `${dept.name} (Head: ${dept.head}): ${clean}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, department: dept };
  },

  // =========================================================================
  // CONSENT MANAGEMENT & GOVERNANCE OVERSIGHT
  // =========================================================================
  verifyConsentRecord(consentId, note, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };
    const db = this.get();
    const rec = (db.consentRecords || []).find(r => r.id === consentId);
    if (!rec) return { ok: false, error: "Consent authorization record not found." };
    if (rec.consentStatus === "Revoked" || rec.consentStatus === "Expired") {
      return { ok: false, error: `Cannot verify a consent record in '${rec.consentStatus}' state. Log a fresh consent form instead.` };
    }
    if (!rec.fileName || rec.documentStatus === "Missing Form") {
      return { ok: false, error: "Verification blocked: Cannot verify consent without an uploaded signed consent document." };
    }

    const cleanNote = String(note || "").trim();
    const ts = this.nowIso();
    rec.consentStatus = "Verified Valid";
    rec.documentStatus = "Uploaded & Signed";
    rec.verifiedBy = `${actor.name} (${actor.id})`;
    rec.verifiedAt = ts;
    if (cleanNote) rec.governanceNotes = cleanNote;

    db.consentAuditHistory = db.consentAuditHistory || [];
    db.consentAuditHistory.unshift({
      id: this.uid("CAH"),
      timestamp: ts,
      eventType: "Consent Verified",
      consentId: rec.id,
      patientId: rec.patientId,
      patientName: rec.patientName,
      actor: `${actor.name} (${actor.id})`,
      details: cleanNote || `Verified signed ${rec.consentType} (${rec.fileName}).`
    });

    this.logAudit("Consent Management", "Verified Consent Authorization", `${rec.id} (${rec.patientId}) verified valid.`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, record: rec };
  },

  escalateConsentRecord(consentId, note, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };
    const db = this.get();
    const rec = (db.consentRecords || []).find(r => r.id === consentId);
    if (!rec) return { ok: false, error: "Consent authorization record not found." };

    const cleanNote = String(note || "").trim();
    if (cleanNote.length < 8) {
      return { ok: false, error: "A documented escalation reason (at least 8 characters) is required." };
    }
    const ts = this.nowIso();
    if (!rec.fileName) {
      rec.consentStatus = "Missing Consent";
      rec.documentStatus = "Missing Form";
    }
    rec.governanceNotes = `ESCALATED: ${cleanNote}`;

    db.consentAuditHistory = db.consentAuditHistory || [];
    db.consentAuditHistory.unshift({
      id: this.uid("CAH"),
      timestamp: ts,
      eventType: "Consent Escalated",
      consentId: rec.id,
      patientId: rec.patientId,
      patientName: rec.patientName,
      actor: `${actor.name} (${actor.id})`,
      details: `Escalated to ${rec.department}: ${cleanNote}`
    });

    this.pushNotification(
      `Consent Escalation: ${rec.id} (${rec.patientId})`,
      `${rec.department} notified: ${cleanNote}`,
      "Clinical Approval Requests",
      "Warning",
      `consent?consentId=${rec.id}`
    );
    this.logAudit("Consent Management", "Escalated Consent Issue", `${rec.id} (${rec.department}): ${cleanNote}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, record: rec };
  },

  revokeConsentRecord(consentId, reason, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };
    const db = this.get();
    const rec = (db.consentRecords || []).find(r => r.id === consentId);
    if (!rec) return { ok: false, error: "Consent authorization record not found." };

    const cleanReason = String(reason || "").trim();
    if (cleanReason.length < 8) {
      return { ok: false, error: "A documented revocation/invalidation reason (at least 8 characters) is required." };
    }
    const ts = this.nowIso();
    rec.consentStatus = "Revoked";
    rec.governanceNotes = `REVOKED: ${cleanReason}`;

    db.consentAuditHistory = db.consentAuditHistory || [];
    db.consentAuditHistory.unshift({
      id: this.uid("CAH"),
      timestamp: ts,
      eventType: "Consent Revoked",
      consentId: rec.id,
      patientId: rec.patientId,
      patientName: rec.patientName,
      actor: `${actor.name} (${actor.id})`,
      details: cleanReason
    });

    this.logAudit("Consent Management", "Revoked Consent Governance Clearance", `${rec.id} (${rec.patientId}) revoked: ${cleanReason}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, record: rec };
  },

  createConsentRecord(payload, actorOverride) {
    const actor = this._requireAuthenticatedActor(actorOverride);
    if (!actor) return { ok: false, error: "Mandatory Medical Director authentication and MFA verification required." };
    const db = this.get();

    const patient = (db.patients || []).find(p => p.id === payload.patientId);
    if (!patient) return { ok: false, error: "Valid fictional patient reference is required." };
    const consentType = String(payload.consentType || "").trim();
    const department = String(payload.department || "").trim();
    const relatedService = String(payload.relatedService || "").trim();
    if (!consentType || !department || relatedService.length < 4) {
      return { ok: false, error: "Consent type, department, and related clinical service/program are required." };
    }

    const fileName = String(payload.fileName || "").trim() || null;
    const verifyNow = !!(payload.verifyNow && fileName);
    const ts = this.nowIso();

    const rec = {
      id: this.uid("CNS"),
      facility: this.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.refName,
      department,
      consentType,
      relatedService,
      requestedDate: this.todayDate(),
      expiryDate: payload.expiryDate || "2027-01-31",
      consentStatus: verifyNow ? "Verified Valid" : (fileName ? "Pending Signature" : "Missing Consent"),
      documentStatus: fileName ? "Uploaded & Signed" : "Missing Form",
      fileName,
      witnessedBy: String(payload.witnessedBy || actor.name).trim(),
      verifiedBy: verifyNow ? `${actor.name} (${actor.id})` : null,
      verifiedAt: verifyNow ? ts : null,
      governanceNotes: String(payload.governanceNotes || "").trim() || "Logged in Consent Governance Registry (prototype)."
    };

    db.consentRecords = db.consentRecords || [];
    db.consentRecords.unshift(rec);
    db.consentAuditHistory = db.consentAuditHistory || [];
    db.consentAuditHistory.unshift({
      id: this.uid("CAH"),
      timestamp: ts,
      eventType: verifyNow ? "Consent Logged & Verified" : "Consent Logged",
      consentId: rec.id,
      patientId: rec.patientId,
      patientName: rec.patientName,
      actor: `${actor.name} (${actor.id})`,
      details: `${rec.consentType} (${rec.consentStatus}) for ${rec.relatedService}.`
    });

    this.logAudit("Consent Management", "Logged Consent Record", `${rec.id} (${rec.patientId}) -> ${rec.consentStatus}`, `${actor.name} (${actor.id})`);
    this.save();
    return { ok: true, record: rec };
  },

  // =========================================================================
  // MDIR-P1-011: NOTIFICATION PREFERENCES (Critical Alerts Cannot Be Disabled)
  // =========================================================================
  getNotificationPrefs(userId) {
    const db = this.get();
    if (!db.userPreferences[userId]) {
      db.userPreferences[userId] = {};
      db.notificationCategories.forEach(c => { db.userPreferences[userId][c.key] = true; });
    }
    // Always enforce mandatory critical safety alerts ON
    db.userPreferences[userId].criticalSafety = true;
    return db.userPreferences[userId];
  },

  updateNotificationPref(userId, key, enabled, actorOverride) {
    const db = this.get();
    const cat = db.notificationCategories.find(c => c.key === key);
    if (!cat) return { ok: false, error: "Unknown notification category." };
    if (cat.mandatory && !enabled) {
      return {
        ok: false,
        error: "Governance safety rule: Critical Patient Safety Alerts and mandatory escalations cannot be disabled."
      };
    }
    const prefs = this.getNotificationPrefs(userId);
    prefs[key] = !!enabled;
    this.logAudit("Settings", "Notification Preference Updated", `${cat.label} set to ${prefs[key] ? "Enabled" : "Disabled"} for ${userId}.`, actorOverride ? `${actorOverride.name} (${actorOverride.id})` : undefined);
    this.save();
    return { ok: true, prefs };
  }
};

window.DataStore = DataStore;
