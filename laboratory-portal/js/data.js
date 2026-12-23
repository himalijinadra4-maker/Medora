/**
 * DATA.JS — MEDORA LABORATORY PORTAL DATASTORE (v1)
 * LocalStorage persistence, multi-facility scoping, consent-masking helpers,
 * critical value auto-evaluator, and immutable SHA-256 audit chain.
 */

const LAB_STORAGE_KEY = "medora_lab_portal_data_v1";

const DEFAULT_LAB_DATA = {
  seedVersion: 3,
  activeFacility: "City General Hospital Lab",
  facilities: [
    {
      id: "FAC-01",
      name: "City General Hospital Lab",
      code: "CGH-CLIA-88412",
      accreditation: "CAP / ISO 15189 Accredited",
      address: "420 Clinical Plaza, Wing B, Metro City",
      phone: "+1 (555) 210-4400",
      hours: "24/7 STAT · Routine 07:00–19:00"
    }
  ],

  // Role-based laboratory staff accounts (LAB-P1-001) — passwords stored as demo hashes, never plaintext in remember-me
  staffAccounts: [
    {
      id: "LAB-2001",
      username: "hannah.sterling",
      email: "hannah.sterling@medoralab.demo",
      demoPass: "LabDir#2026",
      name: "Dr. Hannah Sterling",
      credentials: "MD, FCAP",
      role: "Pathologist",
      roleShort: "Pathologist",
      roleBadge: "PATHOLOGIST · SIGN-OFF ENABLED",
      department: "Clinical Pathology & Verification",
      workingHours: "07:30 – 16:30 (Mon–Fri)",
      phone: "+1 (555) 210-4411",
      licenseNo: "PATH-99412-NY",
      licenseStatus: "Verified",
      medoraStatus: "Verified Senior Signatory",
      mfaRequired: true,
      mfaDemoCode: "482910",
      canVerifyResults: true,
      canCancelOrders: true,
      facility: "City General Hospital Lab",
      photo: ""
    },
    {
      id: "LAB-2042",
      username: "marcus.chen",
      email: "marcus.chen@medoralab.demo",
      demoPass: "LabMls#2026",
      name: "Marcus Chen",
      credentials: "MLS (ASCP)",
      role: "Medical Lab Scientist (MLS)",
      roleShort: "MLS Scientist",
      roleBadge: "MLS · PROCESSING & ENTRY",
      department: "Hematology & Clinical Chemistry",
      workingHours: "07:00 – 19:00 (Day Shift)",
      phone: "+1 (555) 210-4425",
      licenseNo: "MLS-67304-NY",
      licenseStatus: "Verified",
      medoraStatus: "Verified Lab Scientist",
      mfaRequired: true,
      mfaDemoCode: "739204",
      canVerifyResults: false,
      canCancelOrders: false,
      facility: "City General Hospital Lab",
      photo: ""
    },
    {
      id: "LAB-2088",
      username: "elena.morales",
      email: "elena.morales@medoralab.demo",
      demoPass: "LabPhleb#2026",
      name: "Elena Morales",
      credentials: "PBT (ASCP)",
      role: "Phlebotomy & Accessioning Tech",
      roleShort: "Phlebotomy Tech",
      roleBadge: "PHLEBOTOMY · ACCESSIONING",
      department: "Specimen Collection & Accessioning",
      workingHours: "06:00 – 14:30 (Morning Draw)",
      phone: "+1 (555) 210-4488",
      licenseNo: "PBT-34918-NY",
      licenseStatus: "Verified",
      medoraStatus: "Verified Technician",
      mfaRequired: false,
      mfaDemoCode: "112233",
      canVerifyResults: false,
      canCancelOrders: false,
      facility: "City General Hospital Lab",
      photo: ""
    }
  ],

  doctors: [
    { id: "DOC-01", name: "Dr. Rajesh Mehta", department: "Internal Medicine", phone: "+1 (555) 019-2831", pager: "PG-401", email: "r.mehta@medora.health" },
    { id: "DOC-02", name: "Dr. Sneha Shah", department: "Cardiology", phone: "+1 (555) 019-4822", pager: "PG-205", email: "s.shah@medora.health" },
    { id: "DOC-03", name: "Dr. Anita Patel", department: "Pulmonology", phone: "+1 (555) 019-7819", pager: "PG-312", email: "a.patel@medora.health" },
    { id: "DOC-04", name: "Dr. Vikram Joshi", department: "Emergency Medicine", phone: "+1 (555) 019-3320", pager: "PG-911", email: "v.joshi@medora.health" },
    { id: "DOC-05", name: "Dr. Priya Nair", department: "Endocrinology", phone: "+1 (555) 019-6120", pager: "PG-518", email: "p.nair@medora.health" }
  ],

  patients: [
    {
      id: "PT-1001",
      mrn: "MRN-884101",
      facility: "City General Hospital Lab",
      name: "Rahul Sharma",
      dob: "1978-04-12",
      age: 48,
      gender: "Male",
      bloodGroup: "B+",
      phone: "+1 (555) 401-2291",
      visitId: "VIS-2026-8812",
      visitType: "Inpatient · Ward 2 (204-A)",
      orderingDoctorId: "DOC-01",
      orderingDoctor: "Dr. Rajesh Mehta",
      diagnosis: "Uncontrolled Type 2 Diabetes & Stage 2 Hypertension",
      allergies: ["Penicillin", "Sulfa Drugs"],
      careProgram: "Cardiometabolic Care Program",
      carePlanCustodian: "Sarah Johnson, RN (Care Coordinator)",
      consentPermissions: {
        diagnosis: true,
        allergies: true,
        previousLabs: true,
        rpmData: true,
        wearableData: true,
        contactNotifications: true
      },
      consentUpdatedAt: "2026-11-28 09:15",
      rpmData: [
        { date: "2026-12-01 07:10", metric: "Blood Glucose (Fasting)", value: "312 mg/dL", status: "Critical", sourceType: "device_home", device: "Dexcom Home CGM #DX-441", context: "Home Fasting Pre-Breakfast" },
        { date: "2026-11-29 10:30", metric: "Blood Glucose (Venous)", value: "178 mg/dL", status: "Elevated", sourceType: "clinical_facility", device: "Cobas c503 Analyzer (In-Facility)", context: "Clinic Spot Check" },
        { date: "2026-12-01 07:15", metric: "Blood Pressure", value: "168/102 mmHg", status: "High", sourceType: "device_home", device: "Omron Cellular Cuff #OM-219", context: "Home Seated Morning" },
        { date: "2026-12-01 07:16", metric: "Heart Rate", value: "88 bpm", status: "Normal", sourceType: "device_home", device: "Omron Cellular Cuff #OM-219", context: "Home Resting" },
        { date: "2026-12-01 07:17", metric: "Oxygen Saturation (SpO2)", value: "97 %", status: "Normal", sourceType: "device_home", device: "Nonin Home PulseOx #NX-108", context: "Home Room Air" },
        { date: "2026-12-01 07:18", metric: "Body Temperature", value: "98.6 °F", status: "Normal", sourceType: "device_home", device: "Withings Thermo #WT-52", context: "Home Morning" },
        { date: "2026-11-29 10:15", metric: "Weight", value: "86.4 kg", status: "Stable", sourceType: "clinical_facility", device: "Calibrated Clinic Scale #SC-04", context: "Outpatient Visit" }
      ],
      wearableSummary: "Avg HR 84 bpm · 4,820 steps/day · Sleep 6.1h (Apple Watch Series 10)",
      previousLabs: [
        { date: "2026-11-01", test: "HbA1c", value: "8.9 %", ref: "4.0–5.6 %", flag: "High" },
        { date: "2026-11-15", test: "Serum Potassium", value: "4.6 mmol/L", ref: "3.5–5.1 mmol/L", flag: "Normal" }
      ]
    },
    {
      id: "PT-1002",
      mrn: "MRN-884102",
      facility: "City General Hospital Lab",
      name: "Priya Patel",
      dob: "1992-09-21",
      age: 34,
      gender: "Female",
      bloodGroup: "O+",
      phone: "+1 (555) 401-3342",
      visitId: "VIS-2026-8819",
      visitType: "Inpatient · Cardiac Ward (105-B)",
      orderingDoctorId: "DOC-02",
      orderingDoctor: "Dr. Sneha Shah",
      diagnosis: "Post-NSTEMI Acute Coronary Recovery (Confidential Psychiatry Comorbidity)",
      allergies: ["Aspirin (Bronchospasm)", "NSAIDs"],
      careProgram: "Cardiac Rehabilitation Program",
      carePlanCustodian: "Dr. Sneha Shah / Cardiac Care Desk",
      // CONSENT RESTRICTED CATEGORIES — must mask gracefully, never error!
      consentPermissions: {
        diagnosis: false,
        allergies: false,
        previousLabs: true,
        rpmData: true,
        wearableData: false,
        contactNotifications: false
      },
      consentUpdatedAt: "2026-11-30 14:20",
      rpmData: [
        { date: "2026-12-01 06:40", metric: "Resting Heart Rate", value: "118 bpm", status: "Elevated", sourceType: "device_home", device: "Withings Home ECG Patch" },
        { date: "2026-11-30 16:00", metric: "SpO2", value: "96 %", status: "Normal", sourceType: "clinical_facility", device: "Philips Bedside Telemetry (In-Facility)" }
      ],
      wearableSummary: "Restricted wearable stream",
      previousLabs: [
        { date: "2026-11-29", test: "High-Sensitivity Troponin I", value: "18 ng/L", ref: "< 14 ng/L", flag: "High" },
        { date: "2026-11-25", test: "LDL Cholesterol", value: "142 mg/dL", ref: "< 100 mg/dL", flag: "High" }
      ]
    },
    {
      id: "PT-1003",
      mrn: "MRN-884103",
      facility: "City General Hospital Lab",
      name: "Amit Shah",
      dob: "1964-01-17",
      age: 62,
      gender: "Male",
      bloodGroup: "A+",
      phone: "+1 (555) 401-4453",
      visitId: "VIS-2026-8824",
      visitType: "Emergency · ED Bay 4",
      orderingDoctorId: "DOC-04",
      orderingDoctor: "Dr. Vikram Joshi",
      diagnosis: "Acute Renal Injury & Suspected Hyperkalemia",
      allergies: ["None Known"],
      careProgram: "Renal Protection Pathway",
      carePlanCustodian: "ED Critical Care Coordinator",
      consentPermissions: {
        diagnosis: true,
        allergies: true,
        previousLabs: true,
        rpmData: true,
        wearableData: true,
        contactNotifications: true
      },
      consentUpdatedAt: "2026-12-01 07:45",
      rpmData: [
        { date: "2026-12-01 06:15", metric: "Home Weight Gain", value: "+3.2 kg / 48h", status: "Alert", sourceType: "device_home", device: "Cellular Smart Scale #SC-112" },
        { date: "2026-12-01 07:50", metric: "ED BP Check", value: "174/98 mmHg", status: "High", sourceType: "clinical_facility", device: "ED Triage Monitor (In-Facility)" }
      ],
      wearableSummary: "Resting HR 92 bpm · Low mobility alert",
      previousLabs: [
        { date: "2026-11-10", test: "Serum Potassium", value: "5.2 mmol/L", ref: "3.5–5.1 mmol/L", flag: "High" },
        { date: "2026-11-10", test: "Serum Creatinine", value: "1.9 mg/dL", ref: "0.7–1.3 mg/dL", flag: "High" }
      ]
    },
    {
      id: "PT-1004",
      mrn: "MRN-884104",
      facility: "City General Hospital Lab",
      name: "Neha Mehta",
      dob: "1997-06-30",
      age: 29,
      gender: "Female",
      bloodGroup: "AB+",
      phone: "+1 (555) 401-5564",
      visitId: "VIS-2026-8831",
      visitType: "Outpatient · Home Collection",
      orderingDoctorId: "DOC-05",
      orderingDoctor: "Dr. Priya Nair",
      diagnosis: "Hypothyroidism Follow-up & Iron Deficiency Anemia",
      allergies: ["Codeine"],
      careProgram: "Endocrine Wellness Program",
      carePlanCustodian: "Endocrine Nurse Navigator",
      consentPermissions: {
        diagnosis: true,
        allergies: true,
        previousLabs: true,
        rpmData: false,
        wearableData: false,
        contactNotifications: true
      },
      consentUpdatedAt: "2026-11-27 11:00",
      rpmData: [
        { date: "2026-11-30 08:00", metric: "Basal Temperature", value: "97.4 °F", status: "Normal", sourceType: "device_home", device: "Home Smart Thermometer" }
      ],
      wearableSummary: "Restricted by patient",
      previousLabs: [
        { date: "2026-09-12", test: "TSH", value: "7.8 mIU/L", ref: "0.4–4.0 mIU/L", flag: "High" },
        { date: "2026-09-12", test: "Hemoglobin", value: "10.2 g/dL", ref: "12.0–15.5 g/dL", flag: "Low" }
      ]
    },
    {
      id: "PT-1005",
      mrn: "MRN-884105",
      facility: "City General Hospital Lab",
      name: "Kavita Desai",
      dob: "1971-11-08",
      age: 55,
      gender: "Female",
      bloodGroup: "B+",
      phone: "+1 (555) 401-6675",
      visitId: "VIS-2026-8840",
      visitType: "Walk-In · Self-Requested",
      orderingDoctorId: "DOC-03",
      orderingDoctor: "Dr. Anita Patel",
      diagnosis: "Annual Preventive Metabolic Screening",
      allergies: ["Latex"],
      careProgram: "None",
      carePlanCustodian: "Primary Care Desk",
      consentPermissions: {
        diagnosis: true,
        allergies: true,
        previousLabs: true,
        rpmData: true,
        wearableData: true,
        contactNotifications: true
      },
      consentUpdatedAt: "2026-11-29 10:10",
      rpmData: [],
      wearableSummary: "Avg HR 71 bpm · 8,400 steps/day",
      previousLabs: [
        { date: "2026-05-10", test: "Total Cholesterol", value: "212 mg/dL", ref: "< 200 mg/dL", flag: "High" }
      ]
    }
  ],

  // Test Catalogue (LAB-P1-013)
  testCatalogue: [
    {
      id: "CAT-01",
      code: "LOINC-2823-3 / CPT-84132",
      name: "Basic Metabolic Panel (BMP) + Potassium",
      category: "Biochemistry",
      price: 45,
      tat: "1 hr (STAT) / 4 hrs",
      sampleType: "Serum (SST Gold Top)",
      reportFormat: "Structured Numeric + Reference Flags",
      analytes: [
        { name: "Serum Potassium (K+)", unit: "mmol/L", refMin: 3.5, refMax: 5.1, critLow: 2.8, critHigh: 6.2 },
        { name: "Serum Sodium (Na+)", unit: "mmol/L", refMin: 136, refMax: 145, critLow: 120, critHigh: 160 },
        { name: "Serum Creatinine", unit: "mg/dL", refMin: 0.7, refMax: 1.3, critLow: 0.2, critHigh: 5.0 },
        { name: "Blood Glucose", unit: "mg/dL", refMin: 70, refMax: 100, critLow: 45, critHigh: 400 }
      ]
    },
    {
      id: "CAT-02",
      code: "LOINC-89579-7 / CPT-84484",
      name: "High-Sensitivity Cardiac Troponin I",
      category: "Cardiology Biomarkers",
      price: 85,
      tat: "45 mins (STAT)",
      sampleType: "Lithium Heparin Plasma (Green Top)",
      reportFormat: "STAT Quantitative + Serial Delta",
      analytes: [
        { name: "hs-Troponin I", unit: "ng/L", refMin: 0, refMax: 14, critLow: -1, critHigh: 52 }
      ]
    },
    {
      id: "CAT-03",
      code: "LOINC-58410-2 / CPT-85025",
      name: "Complete Blood Count (CBC) with Differential",
      category: "Hematology",
      price: 32,
      tat: "2 hrs",
      sampleType: "Whole Blood (EDTA Lavender Top)",
      reportFormat: "Structured Numeric + Histogram",
      analytes: [
        { name: "Hemoglobin (Hb)", unit: "g/dL", refMin: 12.0, refMax: 16.5, critLow: 7.0, critHigh: 20.0 },
        { name: "WBC Count", unit: "x10^9/L", refMin: 4.0, refMax: 11.0, critLow: 2.0, critHigh: 30.0 },
        { name: "Platelet Count", unit: "x10^9/L", refMin: 150, refMax: 450, critLow: 50, critHigh: 1000 }
      ]
    },
    {
      id: "CAT-04",
      code: "LOINC-4548-4 / CPT-83036",
      name: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      category: "Endocrinology",
      price: 50,
      tat: "4 hrs",
      sampleType: "Whole Blood (EDTA) + Fluoride Oxalate",
      reportFormat: "Structured Numeric + 90-Day Trend",
      analytes: [
        { name: "HbA1c", unit: "%", refMin: 4.0, refMax: 5.6, critLow: 0, critHigh: 12.0 },
        { name: "Fasting Plasma Glucose", unit: "mg/dL", refMin: 70, refMax: 99, critLow: 45, critHigh: 350 }
      ]
    },
    {
      id: "CAT-05",
      code: "LOINC-3016-3 / CPT-84443",
      name: "Thyroid Profile (TSH, Free T4)",
      category: "Endocrinology",
      price: 68,
      tat: "6 hrs",
      sampleType: "Serum (SST Gold Top)",
      reportFormat: "Structured Immunoassay Report",
      analytes: [
        { name: "TSH", unit: "mIU/L", refMin: 0.4, refMax: 4.0, critLow: 0.05, critHigh: 25.0 },
        { name: "Free T4", unit: "ng/dL", refMin: 0.8, refMax: 1.8, critLow: 0.3, critHigh: 4.5 }
      ]
    },
    {
      id: "CAT-06",
      code: "LOINC-24331-1 / CPT-80061",
      name: "Comprehensive Lipid Panel",
      category: "Biochemistry",
      price: 55,
      tat: "6 hrs",
      sampleType: "Serum (Fasting SST Gold Top)",
      reportFormat: "Structured Numeric + Cardiovascular Risk",
      analytes: [
        { name: "Total Cholesterol", unit: "mg/dL", refMin: 120, refMax: 200, critLow: 0, critHigh: 350 },
        { name: "LDL Cholesterol", unit: "mg/dL", refMin: 0, refMax: 100, critLow: 0, critHigh: 250 },
        { name: "Triglycerides", unit: "mg/dL", refMin: 0, refMax: 150, critLow: 0, critHigh: 500 }
      ]
    }
  ],

  // Laboratory Orders (LAB-P1-004, 007, 008, 009, 014)
  labOrders: [
    {
      id: "ORD-2026-4101",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      doctorId: "DOC-04",
      doctorName: "Dr. Vikram Joshi",
      testId: "CAT-01",
      testName: "Basic Metabolic Panel (BMP) + Potassium",
      category: "Biochemistry",
      priority: "STAT",
      source: "Emergency",
      orderDate: "2026-12-01",
      orderTime: "08:05",
      dueTime: "09:05",
      overdue: true,
      status: "Pending Verification",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed (Level 1 & 2)",
      processingNotes: "Analyzer Cobas c503 run #4412 completed. Verified hemolysis index = 0 (no pseudohyperkalemia).",
      rejectionReason: "",
      sampleId: "SMP-8801",
      resultId: "RES-9001"
    },
    {
      id: "ORD-2026-4102",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      doctorId: "DOC-02",
      doctorName: "Dr. Sneha Shah",
      testId: "CAT-02",
      testName: "High-Sensitivity Cardiac Troponin I",
      category: "Cardiology Biomarkers",
      priority: "STAT",
      source: "Care Program",
      orderDate: "2026-12-01",
      orderTime: "08:25",
      dueTime: "09:10",
      overdue: false,
      status: "Pending Verification",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed",
      processingNotes: "Serial 2-hour Troponin I delta +222%. Flagged for immediate pathologist verification.",
      rejectionReason: "",
      sampleId: "SMP-8802",
      resultId: "RES-9002"
    },
    {
      id: "ORD-2026-4105",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      doctorId: "DOC-01",
      doctorName: "Dr. Rajesh Mehta",
      testId: "CAT-03",
      testName: "Complete Blood Count (CBC) with Differential",
      category: "Hematology",
      priority: "Routine",
      source: "Doctor Order",
      orderDate: "2026-12-01",
      orderTime: "09:30",
      dueTime: "11:30",
      overdue: false,
      status: "New",
      assignedTech: "Unassigned",
      qcStatus: "Not Started",
      processingNotes: "",
      rejectionReason: "",
      sampleId: null,
      resultId: null
    },
    {
      id: "ORD-2026-4106",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      doctorId: "DOC-02",
      doctorName: "Dr. Sneha Shah",
      testId: "CAT-06",
      testName: "Comprehensive Lipid Panel",
      category: "Biochemistry",
      priority: "Routine",
      source: "Care Program",
      orderDate: "2026-11-30",
      orderTime: "08:00",
      dueTime: "14:00",
      overdue: false,
      status: "Verified & Published",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed",
      processingNotes: "Fasting verified 12h.",
      rejectionReason: "",
      sampleId: "SMP-8806",
      resultId: "RES-9006"
    },
    {
      id: "ORD-2026-4107",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      doctorId: "DOC-04",
      doctorName: "Dr. Vikram Joshi",
      testId: "CAT-03",
      testName: "Complete Blood Count (CBC) with Differential",
      category: "Hematology",
      priority: "Urgent",
      source: "Emergency",
      orderDate: "2026-12-01",
      orderTime: "08:15",
      dueTime: "10:15",
      overdue: false,
      status: "Recollection Required",
      assignedTech: "Elena Morales",
      qcStatus: "Pre-Analytical Reject",
      processingNotes: "Specimen clotted in EDTA tube; recollection requested.",
      rejectionReason: "Clotted EDTA Specimen",
      sampleId: "SMP-8807",
      resultId: null
    },
    {
      id: "ORD-2026-4108",
      facility: "City General Hospital Lab",
      patientId: "PT-1005",
      patientName: "Kavita Desai",
      doctorId: "DOC-03",
      doctorName: "Dr. Anita Patel",
      testId: "CAT-06",
      testName: "Comprehensive Lipid Panel",
      category: "Biochemistry",
      priority: "Routine",
      source: "Self-Requested",
      orderDate: "2026-12-01",
      orderTime: "09:00",
      dueTime: "15:00",
      overdue: false,
      status: "Received",
      assignedTech: "Marcus Chen",
      qcStatus: "Not Started",
      processingNotes: "Walk-in wellness package.",
      rejectionReason: "",
      sampleId: "SMP-8808",
      resultId: null
    },
    {
      id: "ORD-2026-4109",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      doctorId: "DOC-05",
      doctorName: "Dr. Priya Nair",
      testId: "CAT-01",
      testName: "Basic Metabolic Panel (BMP) + Potassium",
      category: "Biochemistry",
      priority: "Urgent",
      source: "Doctor Order",
      orderDate: "2026-12-08",
      orderTime: "09:45",
      dueTime: "11:45",
      overdue: false,
      status: "New",
      assignedTech: "Unassigned",
      qcStatus: "Not Started",
      processingNotes: "Pre-consultation electrolyte check.",
      rejectionReason: "",
      sampleId: null,
      resultId: null
    },
    {
      id: "ORD-2026-4111",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      doctorId: "DOC-02",
      doctorName: "Dr. Sneha Shah",
      testId: "CAT-04",
      testName: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      category: "Endocrinology",
      priority: "Urgent",
      source: "Care Program",
      orderDate: "2026-12-08",
      orderTime: "08:50",
      dueTime: "12:50",
      overdue: false,
      status: "Recollection Required",
      assignedTech: "Elena Morales",
      qcStatus: "Pre-Analytical Reject",
      processingNotes: "Insufficient specimen volume in Lavender EDTA tube; redraw requested.",
      rejectionReason: "Insufficient Specimen Volume (QNS)",
      sampleId: "SMP-8811",
      resultId: null
    },
    {
      id: "ORD-2026-4114",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      doctorId: "DOC-04",
      doctorName: "Dr. Vikram Joshi",
      testId: "CAT-05",
      testName: "Thyroid Profile (TSH, Free T4)",
      category: "Endocrinology",
      priority: "Routine",
      source: "Doctor Order",
      orderDate: "2026-12-08",
      orderTime: "08:55",
      dueTime: "14:55",
      overdue: false,
      status: "Received",
      assignedTech: "Marcus Chen",
      qcStatus: "Not Started",
      processingNotes: "Serum sample received at immunoassay intake; ready for bench start.",
      rejectionReason: "",
      sampleId: "SMP-8814",
      resultId: null
    },
    {
      id: "ORD-2026-4117",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      doctorId: "DOC-01",
      doctorName: "Dr. Rajesh Mehta",
      testId: "CAT-06",
      testName: "Comprehensive Lipid Panel",
      category: "Biochemistry",
      priority: "Routine",
      source: "Care Program",
      orderDate: "2026-12-08",
      orderTime: "07:50",
      dueTime: "13:50",
      overdue: false,
      status: "Completed",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed (Level 1 & 2)",
      processingNotes: "Analyzer run completed; QC passed; ready for result entry.",
      rejectionReason: "",
      sampleId: "SMP-8817",
      resultId: null
    },
    {
      id: "ORD-2026-4118",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      doctorId: "DOC-05",
      doctorName: "Dr. Priya Nair",
      testId: "CAT-03",
      testName: "Complete Blood Count (CBC) with Differential",
      category: "Hematology",
      priority: "Urgent",
      source: "Doctor Order",
      orderDate: "2026-12-08",
      orderTime: "08:05",
      dueTime: "10:05",
      overdue: false,
      status: "Completed",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed (Level 1 & 2)",
      processingNotes: "Sysmex XN-1000 run completed; QC passed; ready for result entry.",
      rejectionReason: "",
      sampleId: "SMP-8818",
      resultId: null
    },
    {
      id: "ORD-2026-4119",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      doctorId: "DOC-01",
      doctorName: "Dr. Rajesh Mehta",
      testId: "CAT-04",
      testName: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      category: "Endocrinology",
      priority: "Routine",
      source: "Care Program",
      orderDate: "2026-12-07",
      orderTime: "08:15",
      dueTime: "12:15",
      overdue: false,
      status: "Verified & Published",
      assignedTech: "Marcus Chen",
      qcStatus: "QC Passed (Level 1 & 2)",
      processingNotes: "Verified and published to patient record.",
      rejectionReason: "",
      sampleId: "SMP-8819",
      resultId: "RES-9019"
    }
  ],

  // Samples (LAB-P1-005 & LAB-P1-006)
  samples: [
    {
      id: "SMP-8801",
      barcode: "MED-2026-8801-K",
      orderId: "ORD-2026-4101",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      sampleType: "Serum (SST Gold Top)",
      collectedAt: "2026-12-01 08:12",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "In Testing",
      storageLocation: "Chem Analyzer Deck A · Slot 04",
      notes: "STAT draw ED Bay 4, tourniquet < 45 sec.",
      rejectionReason: "",
      history: [
        { time: "2026-12-01 08:12", event: "Sample Collected & Barcoded", actor: "Elena Morales" },
        { time: "2026-12-01 08:18", event: "Received & Centrifuged at Central Lab", actor: "Marcus Chen" },
        { time: "2026-12-01 08:22", event: "Loaded on Cobas c503", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8802",
      barcode: "MED-2026-8802-T",
      orderId: "ORD-2026-4102",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      sampleType: "Lithium Heparin Plasma (Green Top)",
      collectedAt: "2026-12-01 08:30",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "In Testing",
      storageLocation: "Immunoassay Bench 2 · Rack C1",
      notes: "2-hour serial cardiac draw.",
      rejectionReason: "",
      history: [
        { time: "2026-12-01 08:30", event: "Sample Collected & Barcoded", actor: "Elena Morales" },
        { time: "2026-12-01 08:35", event: "Received STAT", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8803",
      barcode: "MED-2026-8803-G",
      orderId: "ORD-2026-4103",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      sampleType: "Whole Blood (EDTA) + Fluoride Oxalate",
      collectedAt: "2026-12-01 08:55",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Received",
      storageLocation: "Hematology Fridge #2 · Shelf B3",
      notes: "Fasting status confirmed by ward nurse.",
      rejectionReason: "",
      history: [
        { time: "2026-12-01 08:55", event: "Sample Collected", actor: "Elena Morales" },
        { time: "2026-12-01 09:04", event: "Received & Accessioned", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8804",
      barcode: "MED-2026-8804-H",
      orderId: "ORD-2026-4104",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      sampleType: "Serum (SST Gold Top)",
      collectedAt: "",
      collectorName: "Elena Morales",
      identityVerified: false,
      consentVerified: true,
      homeCollection: true,
      verificationStatus: "Pending Collection",
      status: "Pending Collection",
      storageLocation: "Home Phlebotomy Dispatch Kit #04",
      notes: "Home collection route — confirm morning levothyroxine dose timing.",
      rejectionReason: "",
      history: [
        { time: "2026-12-01 09:10", event: "Home Collection Label Queued", actor: "System" }
      ]
    },
    {
      id: "SMP-8806",
      barcode: "MED-2026-8806-L",
      orderId: "ORD-2026-4106",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      sampleType: "Serum (Fasting SST Gold Top)",
      collectedAt: "2026-11-30 08:15",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Stored",
      storageLocation: "Archive Freezer -20°C · Rack F4 · Pos 12",
      notes: "Retained for 7-day stability archive.",
      rejectionReason: "",
      history: [
        { time: "2026-11-30 08:15", event: "Sample Collected", actor: "Elena Morales" },
        { time: "2026-11-30 08:30", event: "Received & Processed", actor: "Marcus Chen" },
        { time: "2026-11-30 13:45", event: "Archived in Freezer F4", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8807",
      barcode: "MED-2026-8807-R",
      orderId: "ORD-2026-4107",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      sampleType: "Whole Blood (EDTA Lavender Top)",
      collectedAt: "2026-12-01 08:20",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Rejected",
      status: "Rejected",
      storageLocation: "Biohazard Discard Log #BD-19",
      notes: "Visible micro-clots detected at hematology accessioning.",
      rejectionReason: "Clotted EDTA Specimen — Recollection Requested",
      history: [
        { time: "2026-12-01 08:20", event: "Sample Collected", actor: "Elena Morales" },
        { time: "2026-12-01 08:29", event: "Sample Rejected (Clotted EDTA)", actor: "Marcus Chen" },
        { time: "2026-12-01 08:30", event: "Recollection Request Sent to ED Bay 4", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8808",
      barcode: "MED-2026-8808-W",
      orderId: "ORD-2026-4108",
      facility: "City General Hospital Lab",
      patientId: "PT-1005",
      patientName: "Kavita Desai",
      sampleType: "Serum (Fasting SST Gold Top)",
      collectedAt: "2026-12-01 09:05",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Received",
      storageLocation: "MCD Intake Rack R1",
      notes: "Walk-in fasting draw.",
      rejectionReason: "",
      history: [
        { time: "2026-12-01 09:05", event: "Sample Collected", actor: "Elena Morales" },
        { time: "2026-12-01 09:12", event: "Received at MCD Bench", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8810",
      barcode: "MED-2026-8810-L",
      orderId: "ORD-2026-4110",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      sampleType: "Serum (Fasting SST Gold Top)",
      collectedAt: "",
      collectorName: "Elena Morales",
      identityVerified: false,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Pending Collection",
      status: "Pending Collection",
      storageLocation: "Phlebotomy Bay 2",
      notes: "Fasting lipid draw queued.",
      rejectionReason: "",
      history: [{ time: "2026-12-08 09:15", event: "Order Accepted — Collection Queued", actor: "Elena Morales" }]
    },
    {
      id: "SMP-8811",
      barcode: "MED-2026-8811-R",
      orderId: "ORD-2026-4111",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      sampleType: "Whole Blood (EDTA) + Fluoride Oxalate",
      collectedAt: "2026-12-08 08:55",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Rejected",
      status: "Rejected",
      storageLocation: "Biohazard Discard Log #BD-22",
      notes: "Underfilled EDTA tube (<0.5 mL).",
      rejectionReason: "Insufficient Specimen Volume (QNS)",
      history: [
        { time: "2026-12-08 08:55", event: "Sample Collected", actor: "Elena Morales" },
        { time: "2026-12-08 09:05", event: "Rejected (QNS) — Recollection Requested", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8812",
      barcode: "MED-2026-8812-T",
      orderId: "ORD-2026-4112",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      sampleType: "Serum (SST Gold Top)",
      collectedAt: "2026-12-08 08:40",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Collected",
      storageLocation: "Courier Tray #1 — Ready for Receiving",
      notes: "2-ID verified; ready for lab accessioning.",
      rejectionReason: "",
      history: [{ time: "2026-12-08 08:40", event: "Sample Collected & Barcoded", actor: "Elena Morales" }]
    },
    {
      id: "SMP-8813",
      barcode: "MED-2026-8813-B",
      orderId: "ORD-2026-4113",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      sampleType: "Serum (SST Gold Top)",
      collectedAt: "2026-12-08 08:48",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Collected",
      storageLocation: "Pneumatic Tube Intake — Ready for Receiving",
      notes: "Urgent CCU draw; awaiting lab intake confirmation.",
      rejectionReason: "",
      history: [{ time: "2026-12-08 08:48", event: "Sample Collected & Barcoded", actor: "Elena Morales" }]
    },
    {
      id: "SMP-8814",
      barcode: "MED-2026-8814-T",
      orderId: "ORD-2026-4114",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      sampleType: "Serum (SST Gold Top)",
      collectedAt: "2026-12-08 09:00",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Received",
      storageLocation: "Immunoassay Intake Rack I2",
      notes: "Received and accessioned; ready for bench processing.",
      rejectionReason: "",
      history: [
        { time: "2026-12-08 09:00", event: "Sample Collected & Barcoded", actor: "Elena Morales" },
        { time: "2026-12-08 09:10", event: "Received & Accessioned at Lab", actor: "Marcus Chen" }
      ]
    },
    {
      id: "SMP-8817",
      barcode: "MED-2026-8817-L",
      orderId: "ORD-2026-4117",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      sampleType: "Serum (Fasting SST Gold Top)",
      collectedAt: "2026-12-08 08:00",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Processed",
      storageLocation: "Chemistry Rack B2",
      notes: "Analyzer run complete.",
      rejectionReason: "",
      history: [{ time: "2026-12-08 08:25", event: "Processed on Cobas c503 (QC Passed)", actor: "Marcus Chen" }]
    },
    {
      id: "SMP-8818",
      barcode: "MED-2026-8818-C",
      orderId: "ORD-2026-4118",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      sampleType: "Whole Blood (EDTA Lavender Top)",
      collectedAt: "2026-12-08 08:15",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Processed",
      storageLocation: "Hematology Rack H1",
      notes: "Sysmex XN-1000 run complete.",
      rejectionReason: "",
      history: [{ time: "2026-12-08 08:32", event: "Processed on Sysmex XN-1000 (QC Passed)", actor: "Marcus Chen" }]
    },
    {
      id: "SMP-8819",
      barcode: "MED-2026-8819-H",
      orderId: "ORD-2026-4119",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      sampleType: "Whole Blood (EDTA) + Fluoride Oxalate",
      collectedAt: "2026-12-07 08:30",
      collectorName: "Elena Morales",
      identityVerified: true,
      consentVerified: true,
      homeCollection: false,
      verificationStatus: "Verified",
      status: "Stored",
      storageLocation: "Archive Freezer -20°C · Rack F2",
      notes: "Archived post-publication.",
      rejectionReason: "",
      history: [{ time: "2026-12-07 10:15", event: "Processed & Verified", actor: "Dr. Hannah Sterling" }]
    }
  ],

  // Laboratory Results (LAB-P1-008, 009, 012)
  results: [
    {
      id: "RES-9001",
      orderId: "ORD-2026-4101",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      doctorName: "Dr. Vikram Joshi",
      testName: "Basic Metabolic Panel (BMP) + Potassium",
      enteredBy: "Marcus Chen, MLS",
      enteredAt: "2026-12-01 08:48",
      status: "Pending Verification",
      comments: "Repeat potassium run on second aliquot confirmed 6.6 mmol/L. Zero hemolysis.",
      attachments: [
        { name: "cobas_c503_potassium_trace.pdf", type: "application/pdf", size: "142 KB" }
      ],
      analytes: [
        { name: "Serum Potassium (K+)", value: "6.6", unit: "mmol/L", refRange: "3.5–5.1", previous: "5.2", flag: "CRITICAL HIGH" },
        { name: "Serum Sodium (Na+)", value: "138", unit: "mmol/L", refRange: "136–145", previous: "140", flag: "Normal" },
        { name: "Serum Creatinine", value: "2.8", unit: "mg/dL", refRange: "0.7–1.3", previous: "1.9", flag: "Abnormal High" },
        { name: "Blood Glucose", value: "118", unit: "mg/dL", refRange: "70–100", previous: "106", flag: "Abnormal High" }
      ],
      digitalSignature: null,
      sharedToPatientRecord: false
    },
    {
      id: "RES-9002",
      orderId: "ORD-2026-4102",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      doctorName: "Dr. Sneha Shah",
      testName: "High-Sensitivity Cardiac Troponin I",
      enteredBy: "Marcus Chen, MLS",
      enteredAt: "2026-12-01 08:58",
      status: "Pending Verification",
      comments: "Marked rise from 18 ng/L to 148 ng/L (>8x baseline). Critical cardiology alert initiated.",
      attachments: [],
      analytes: [
        { name: "hs-Troponin I", value: "148", unit: "ng/L", refRange: "< 14", previous: "18", flag: "CRITICAL HIGH" }
      ],
      digitalSignature: null,
      sharedToPatientRecord: false
    },
    {
      id: "RES-9003",
      orderId: "ORD-2026-4103",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      doctorName: "Dr. Rajesh Mehta",
      testName: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      enteredBy: "Marcus Chen, MLS",
      enteredAt: "2026-12-01 09:20",
      status: "Draft",
      comments: "Draft entry awaiting final HPLC chromatogram verification.",
      attachments: [],
      analytes: [
        { name: "HbA1c", value: "9.4", unit: "%", refRange: "4.0–5.6", previous: "8.9", flag: "Abnormal High" },
        { name: "Fasting Plasma Glucose", value: "294", unit: "mg/dL", refRange: "70–99", previous: "178", flag: "Abnormal High" }
      ],
      digitalSignature: null,
      sharedToPatientRecord: false
    },
    {
      id: "RES-9006",
      orderId: "ORD-2026-4106",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      doctorName: "Dr. Sneha Shah",
      testName: "Comprehensive Lipid Panel",
      enteredBy: "Marcus Chen, MLS",
      enteredAt: "2026-11-30 11:20",
      status: "Verified & Published",
      comments: "LDL improving on statin therapy; continues above post-MI target (<70 mg/dL).",
      attachments: [],
      analytes: [
        { name: "Total Cholesterol", value: "194", unit: "mg/dL", refRange: "120–200", previous: "224", flag: "Normal" },
        { name: "LDL Cholesterol", value: "118", unit: "mg/dL", refRange: "< 100", previous: "142", flag: "Abnormal High" },
        { name: "Triglycerides", value: "136", unit: "mg/dL", refRange: "< 150", previous: "158", flag: "Normal" }
      ],
      digitalSignature: {
        signerName: "Dr. Hannah Sterling, MD, FCAP",
        licenseNo: "PATH-99412-NY",
        signedAt: "2026-11-30 12:05:14",
        signatureHash: "SIG-9F4C2A8E71D0B443"
      },
      sharedToPatientRecord: true
    },
    {
      id: "RES-9019",
      orderId: "ORD-2026-4119",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      doctorName: "Dr. Rajesh Mehta",
      testName: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      enteredBy: "Marcus Chen, MLS",
      enteredAt: "2026-12-07 09:40",
      verifiedBy: "Dr. Hannah Sterling, MD, FCAP",
      verifiedAt: "2026-12-07 10:15",
      status: "Verified & Published",
      comments: "Improved glycemic control compared to November baseline (8.9%).",
      attachments: [],
      analytes: [
        { name: "HbA1c", value: "8.1", unit: "%", refRange: "4.0–5.6", previous: "8.9", flag: "Abnormal High" },
        { name: "Fasting Plasma Glucose", value: "134", unit: "mg/dL", refRange: "70–100", previous: "164", flag: "Abnormal High" }
      ],
      digitalSignature: {
        signerName: "Dr. Hannah Sterling, MD, FCAP",
        licenseNo: "PATH-99412-NY",
        signedAt: "2026-12-07 10:15:22",
        signatureHash: "SIG-4B8E1C9023A7D510"
      },
      sharedToPatientRecord: true
    }
  ],

  // Critical Results Queue (LAB-P1-010)
  criticalResults: [
    {
      id: "CRIT-501",
      facility: "City General Hospital Lab",
      orderId: "ORD-2026-4101",
      resultId: "RES-9001",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      analyte: "Serum Potassium (K+)",
      value: "6.6 mmol/L",
      threshold: "> 6.2 mmol/L (Panic High)",
      orderingDoctor: "Dr. Vikram Joshi",
      assignedDepartment: "Emergency Medicine · ED Bay 4",
      flaggedAt: "2026-12-01 08:48",
      status: "Pending Notification",
      notifiedAt: "",
      notifiedVia: "",
      acknowledgedBy: "",
      acknowledgedAt: "",
      readBackNotes: "",
      history: [
        { time: "2026-12-01 08:48", note: "Auto-flagged CRITICAL HIGH by Cobas c503 interface" }
      ]
    },
    {
      id: "CRIT-502",
      facility: "City General Hospital Lab",
      orderId: "ORD-2026-4102",
      resultId: "RES-9002",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      analyte: "hs-Troponin I",
      value: "148 ng/L",
      threshold: "> 52 ng/L (Acute Myocardial Injury)",
      orderingDoctor: "Dr. Sneha Shah",
      assignedDepartment: "Cardiology · Cardiac Ward 105-B",
      flaggedAt: "2026-12-01 08:58",
      status: "Notified · Awaiting Ack",
      notifiedAt: "2026-12-01 09:01",
      notifiedVia: "STAT Pager (PG-205) + Cardiac Ward Direct",
      acknowledgedBy: "",
      acknowledgedAt: "",
      readBackNotes: "",
      history: [
        { time: "2026-12-01 08:58", note: "Auto-flagged CRITICAL HIGH (delta +130 ng/L)" },
        { time: "2026-12-01 09:01", note: "Escalation dispatched to Dr. Sneha Shah (PG-205)" }
      ]
    },
    {
      id: "CRIT-498",
      facility: "City General Hospital Lab",
      orderId: "ORD-2026-4088",
      resultId: "RES-8988",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      analyte: "Venous Blood Glucose",
      value: "418 mg/dL",
      threshold: "> 400 mg/dL",
      orderingDoctor: "Dr. Rajesh Mehta",
      assignedDepartment: "Internal Medicine · Ward 2",
      flaggedAt: "2026-11-29 18:10",
      status: "Acknowledged",
      notifiedAt: "2026-11-29 18:12",
      notifiedVia: "Direct Phone Read-Back",
      acknowledgedBy: "Dr. Rajesh Mehta",
      acknowledgedAt: "2026-11-29 18:15",
      readBackNotes: "Value 418 mg/dL read back verbatim; IV insulin protocol initiated.",
      history: [
        { time: "2026-11-29 18:10", note: "Flagged CRITICAL HIGH" },
        { time: "2026-11-29 18:15", note: "Read-back acknowledged by Dr. Rajesh Mehta" }
      ]
    }
  ],

  // Dedicated Clinical Alerts Queue (LAB-P1-027)
  clinicalAlerts: [
    {
      id: "ALT-901",
      facility: "City General Hospital Lab",
      severity: "CRITICAL",
      title: "Panic Potassium 6.6 mmol/L — Unnotified (>15 min SLA)",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      orderId: "ORD-2026-4101",
      custodian: "ED Critical Care Coordinator",
      custodianNotified: false,
      createdAt: "2026-12-01 08:48",
      acknowledged: false,
      acknowledgedBy: "",
      acknowledgedAt: "",
      actionTaken: ""
    },
    {
      id: "ALT-902",
      facility: "City General Hospital Lab",
      severity: "CRITICAL",
      title: "Acute hs-Troponin I Rise (148 ng/L) — Cardiac Care Plan Custodian Alert",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      orderId: "ORD-2026-4102",
      custodian: "Dr. Sneha Shah / Cardiac Care Desk",
      custodianNotified: true,
      createdAt: "2026-12-01 08:58",
      acknowledged: false,
      acknowledgedBy: "",
      acknowledgedAt: "",
      actionTaken: ""
    }
  ],

  // Appointments (LAB-P1-017)
  appointments: [
    {
      id: "APT-301",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      testName: "Thyroid Profile (TSH, Free T4)",
      date: "2026-12-01",
      time: "10:30 AM",
      type: "Home Sample Collection",
      program: "Endocrine Wellness Program",
      phlebotomist: "Elena Morales",
      addressOrBay: "742 Elm Street, Apt 4B",
      status: "Scheduled"
    },
    {
      id: "APT-302",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      testName: "Complete Blood Count (CBC) with Differential",
      date: "2026-12-01",
      time: "11:00 AM",
      type: "Care Program Lab Appointment",
      program: "Cardiometabolic Care Program",
      phlebotomist: "Elena Morales",
      addressOrBay: "Phlebotomy Bay 2",
      status: "Scheduled"
    },
    {
      id: "APT-303",
      facility: "City General Hospital Lab",
      patientId: "PT-1005",
      patientName: "Kavita Desai",
      testName: "Comprehensive Lipid Panel",
      date: "2026-12-01",
      time: "09:00 AM",
      type: "Walk-in Registration",
      program: "Self-Requested",
      phlebotomist: "Elena Morales",
      addressOrBay: "MCD Draw Station 1",
      status: "Completed"
    }
  ],

  // Care Program Laboratory Tracking (LAB-P1-024)
  careProgramLabs: [
    {
      id: "CPL-01",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      programName: "Cardiometabolic Care Program",
      cycleWeek: "Week 8 of 16",
      testName: "Glycated Hemoglobin (HbA1c) & Fasting Glucose",
      orderId: "ORD-2026-4103",
      dueDate: "2026-12-01",
      status: "In Progress",
      timeline: [
        { milestone: "Week 1 Baseline Lipid + HbA1c", date: "2026-10-12", state: "Completed" },
        { milestone: "Week 4 Renal + Fasting Glucose", date: "2026-11-02", state: "Completed" },
        { milestone: "Week 8 Interim HbA1c (Active)", date: "2026-12-01", state: "In Progress" },
        { milestone: "Week 16 Program Graduation Panel", date: "2027-01-25", state: "Scheduled" }
      ]
    },
    {
      id: "CPL-02",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      programName: "Cardiac Rehabilitation Program",
      cycleWeek: "Week 3 of 12",
      testName: "High-Sensitivity Cardiac Troponin I",
      orderId: "ORD-2026-4102",
      dueDate: "2026-12-01",
      status: "Pending Verification",
      timeline: [
        { milestone: "Week 1 Post-PCI Baseline Panel", date: "2026-11-12", state: "Completed" },
        { milestone: "Week 2 Lipid Optimization Check", date: "2026-11-30", state: "Completed" },
        { milestone: "Week 3 Unscheduled Chest Pain Troponin", date: "2026-12-01", state: "Critical Review" }
      ]
    },
    {
      id: "CPL-03",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      programName: "Endocrine Wellness Program",
      cycleWeek: "Week 6 of 12",
      testName: "Thyroid Profile (TSH, Free T4)",
      orderId: "ORD-2026-4104",
      dueDate: "2026-12-01",
      status: "Sample Pending",
      timeline: [
        { milestone: "Week 1 Baseline TSH & Ferritin", date: "2026-10-20", state: "Completed" },
        { milestone: "Week 6 Dose Titration TSH/Free T4", date: "2026-12-01", state: "Sample Pending" }
      ]
    }
  ],

  // RPM Triggered Lab Requests (LAB-P1-025)
  rpmLabRequests: [
    {
      id: "RPM-REQ-01",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      triggerParameter: "Fasting Blood Glucose",
      homeReading: "312 mg/dL",
      homeDevice: "Dexcom Home CGM #DX-441",
      homeTimestamp: "2026-12-01 07:10",
      clinicalBaseline: "178 mg/dL (Cobas c503 · 2026-11-29)",
      linkedOrderId: "ORD-2026-4103",
      requestedTest: "HbA1c & Confirmatory Venous Glucose",
      status: "Order In Progress"
    },
    {
      id: "RPM-REQ-02",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      triggerParameter: "Rapid Weight Gain (+3.2 kg / 48h)",
      homeReading: "+3.2 kg fluid retention alert",
      homeDevice: "Cellular Smart Scale #SC-112",
      homeTimestamp: "2026-12-01 06:15",
      clinicalBaseline: "Creatinine 1.9 mg/dL · K+ 5.2 mmol/L (2026-11-10)",
      linkedOrderId: "ORD-2026-4101",
      requestedTest: "STAT Basic Metabolic Panel + Potassium",
      status: "Critical Result Pending Verification"
    }
  ],

  // Consent Documentation Records (Consent Management)
  consentRecords: [
    {
      id: "CNS-101",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      mrn: "MRN-884101",
      consentType: "Diagnostic Lab Testing Consent",
      relatedService: "HbA1c & Fasting Glucose Panel",
      date: "2026-11-18",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      signedBy: "Rahul Sharma",
      notes: "Signed at inpatient intake; includes RPM confirmatory testing."
    },
    {
      id: "CNS-102",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      mrn: "MRN-884102",
      consentType: "Cardiac Biomarker & Telemetry Consent",
      relatedService: "Serial hs-Troponin I STAT",
      date: "2026-11-28",
      consentStatus: "Pending Signature",
      documentStatus: "Pending Document",
      signedBy: "",
      notes: "Awaiting patient signature for extended clinical correlation."
    },
    {
      id: "CNS-103",
      facility: "City General Hospital Lab",
      patientId: "PT-1003",
      patientName: "Amit Shah",
      mrn: "MRN-884103",
      consentType: "General Laboratory & Venipuncture Consent",
      relatedService: "ED STAT Basic Metabolic Panel",
      date: "2026-11-19",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      signedBy: "Amit Shah",
      notes: "Verified at ED Bay 4 admission."
    },
    {
      id: "CNS-104",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      mrn: "MRN-884104",
      consentType: "Home Phlebotomy & Thyroid Panel Consent",
      relatedService: "TSH + Free T4 (Home Draw)",
      date: "2026-11-20",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      signedBy: "Neha Mehta",
      notes: "Home collection authorization signed via Patient Portal."
    },
    {
      id: "CNS-105",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      mrn: "MRN-884102",
      consentType: "Clinical Diagnosis & Allergy Sharing Consent",
      relatedService: "Cardiology Lab Verification",
      date: "2026-11-30",
      consentStatus: "Missing Consent",
      documentStatus: "Missing Form",
      signedBy: "",
      notes: "Required before unmasking restricted diagnosis & allergy fields."
    },
    {
      id: "CNS-106",
      facility: "City General Hospital Lab",
      patientId: "PT-1001",
      patientName: "Rahul Sharma",
      mrn: "MRN-884101",
      consentType: "Wearable & Continuous CGM Sync Consent",
      relatedService: "Cardiometabolic Care Program",
      date: "2026-10-12",
      consentStatus: "Expired",
      documentStatus: "Pending",
      signedBy: "Rahul Sharma",
      notes: "Annual renewal required for continuous telemetry feed."
    },
    {
      id: "CNS-107",
      facility: "City General Hospital Lab",
      patientId: "PT-1005",
      patientName: "Kavita Desai",
      mrn: "MRN-884105",
      consentType: "Preventive Metabolic Screening Consent",
      relatedService: "Comprehensive Lipid & Metabolic Panel",
      date: "2026-11-25",
      consentStatus: "Verified Valid",
      documentStatus: "Uploaded & Signed",
      signedBy: "Kavita Desai",
      notes: "Walk-in screening authorization signed at reception."
    }
  ],

  // Consent Access Requests & History (LAB-P1-026)
  consentRequests: [
    {
      id: "CON-701",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      categoriesRequested: ["Diagnosis", "Allergies"],
      requestedBy: "Dr. Hannah Sterling",
      reason: "Clinical correlation required for elevated hs-Troponin I (148 ng/L) verification.",
      requestedAt: "2026-12-01 09:05",
      status: "Pending Patient Approval"
    }
  ],
  consentHistory: [
    { time: "2026-11-30 14:20", patientId: "PT-1002", patientName: "Priya Patel", action: "Restricted Diagnosis, Allergies, Wearable & Direct Contact", actor: "Patient Portal" },
    { time: "2026-11-28 09:15", patientId: "PT-1001", patientName: "Rahul Sharma", action: "Granted Full Clinical Lab & RPM Access", actor: "Patient Portal" },
    { time: "2026-11-27 11:00", patientId: "PT-1004", patientName: "Neha Mehta", action: "Granted Lab & Diagnosis; Restricted RPM/Wearables", actor: "Patient Portal" }
  ],

  // Doctor Communication Threads (LAB-P1-015)
  doctorThreads: [
    {
      id: "THR-DOC-04",
      doctorId: "DOC-04",
      doctorName: "Dr. Vikram Joshi",
      department: "Emergency Medicine",
      orderId: "ORD-2026-4101",
      unread: 1,
      messages: [
        { sender: "Dr. Vikram Joshi", role: "Doctor", time: "08:08", text: "STAT BMP + K+ sent for Amit Shah (ED Bay 4). Patient has peaked T-waves on ECG, please expedite.", outgoing: false },
        { sender: "Marcus Chen, MLS", role: "Lab", time: "08:30", text: "EDTA CBC tube arrived clotted — recollection request logged for Bay 4. BMP serum is running on Cobas c503 now.", outgoing: true }
      ]
    },
    {
      id: "THR-DOC-02",
      doctorId: "DOC-02",
      doctorName: "Dr. Sneha Shah",
      department: "Cardiology",
      orderId: "ORD-2026-4102",
      unread: 0,
      messages: [
        { sender: "Marcus Chen, MLS", role: "Lab", time: "09:01", text: "CRITICAL RESULT NOTICE: Serial hs-Troponin I for Priya Patel is 148 ng/L (previous 18 ng/L). Pending Dr. Sterling verification & awaiting your read-back.", outgoing: true }
      ]
    },
    {
      id: "THR-DOC-01",
      doctorId: "DOC-01",
      doctorName: "Dr. Rajesh Mehta",
      department: "Internal Medicine",
      orderId: "ORD-2026-4103",
      unread: 0,
      messages: [
        { sender: "Dr. Rajesh Mehta", role: "Doctor", time: "08:42", text: "Rahul Sharma's home CGM spiked to 312 mg/dL. Please add HbA1c + venous fasting glucose confirmation.", outgoing: false }
      ]
    }
  ],

  // Patient Communication Dispatches (LAB-P1-016)
  patientComms: [
    {
      id: "PCOM-01",
      facility: "City General Hospital Lab",
      patientId: "PT-1004",
      patientName: "Neha Mehta",
      type: "Home Collection Reminder",
      channel: "SMS + App Push",
      mode: "Automated",
      sentAt: "2026-12-01 08:00",
      status: "Delivered",
      preview: "Reminder: Phlebotomist Elena Morales is scheduled for home draw today at 10:30 AM."
    },
    {
      id: "PCOM-02",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      type: "Consent Request Notification",
      channel: "Encrypted Portal",
      mode: "Manual",
      sentAt: "2026-12-01 09:05",
      status: "Delivered (Consent-Safe)",
      preview: "Laboratory requested temporary clinical context access for active test verification."
    },
    {
      id: "PCOM-03",
      facility: "City General Hospital Lab",
      patientId: "PT-1002",
      patientName: "Priya Patel",
      type: "Notify Report Ready",
      channel: "Encrypted Portal",
      mode: "Automated",
      sentAt: "2026-11-30 12:06",
      status: "Delivered",
      preview: "Your finalized laboratory report (ORD-2026-4106) is available in your Medora Health Record."
    }
  ],

  // Central Notifications Feed (LAB-P1-021)
  notifications: [
    { id: "NTF-01", facility: "City General Hospital Lab", category: "Critical Result", priority: "Critical", patientId: "PT-1003", title: "CRITICAL K+ 6.6 mmol/L — Amit Shah", desc: "Panic potassium detected on ORD-2026-4101. Immediate doctor notification required.", time: "08:48", unread: true, consentCategory: null, route: "critical-alerts/critical" },
    { id: "NTF-02", facility: "City General Hospital Lab", category: "Escalation Alert", priority: "Critical", patientId: "PT-1002", title: "Escalated hs-Troponin I (148 ng/L) — Priya Patel", desc: "Awaiting cardiology read-back & clinical correlation.", time: "09:01", unread: true, consentCategory: "diagnosis", route: "critical-alerts/alerts" },
    { id: "NTF-03", facility: "City General Hospital Lab", category: "Result Verification Request", priority: "High", patientId: "PT-1003", title: "2 Results Awaiting Pathologist Digital Sign-Off", desc: "ORD-2026-4101 (BMP) and ORD-2026-4102 (Troponin I) queued.", time: "09:02", unread: true, consentCategory: null, route: "testing-results/verification" },
    { id: "NTF-04", facility: "City General Hospital Lab", category: "Recollection Alert", priority: "High", patientId: "PT-1003", title: "Recollection Required — Clotted EDTA Tube", desc: "SMP-8807 rejected for Amit Shah; replacement tube pending from ED Bay 4.", time: "08:30", unread: true, consentCategory: null, route: "samples/management" },
    { id: "NTF-05", facility: "City General Hospital Lab", category: "New Lab Order", priority: "Medium", patientId: "PT-1001", title: "New CBC Order — Rahul Sharma", desc: "Dr. Rajesh Mehta submitted ORD-2026-4105 (Routine).", time: "09:30", unread: true, consentCategory: null, route: "orders-queue/orders" },
    { id: "NTF-06", facility: "City General Hospital Lab", category: "Sample Collection Due", priority: "Medium", patientId: "PT-1004", title: "Home Collection Due 10:30 AM — Neha Mehta", desc: "TSH & Free T4 SST tube draw assigned to Elena Morales.", time: "09:15", unread: false, consentCategory: null, route: "samples/collection" },
    { id: "NTF-07", facility: "City General Hospital Lab", category: "Care Program Test Alert", priority: "Medium", patientId: "PT-1001", title: "RPM-Triggered Care Program Test — Rahul Sharma", desc: "Home CGM spike 312 mg/dL triggered confirmatory HbA1c + Glucose.", time: "08:40", unread: false, consentCategory: "rpmData", route: "patients-care/rpm" },
    { id: "NTF-08", facility: "City General Hospital Lab", category: "Consent Approval", priority: "Medium", patientId: "PT-1002", title: "Pending Consent Request — Priya Patel", desc: "Requested Diagnosis & Allergies view for active cardiac test verification.", time: "09:05", unread: false, consentCategory: "diagnosis", route: "consent" },
    { id: "NTF-09", facility: "City General Hospital Lab", category: "Doctor Message", priority: "High", patientId: "PT-1003", title: "Message from Dr. Vikram Joshi (ED)", desc: "Requested expedited BMP + Potassium due to ECG changes.", time: "08:08", unread: true, consentCategory: null, route: "communications/doctors" }
  ],

  // Inventory & Equipment Requests (LAB-P1-018)
  inventoryItems: [
    { id: "INV-01", name: "EDTA Lavender Vacuum Tubes (4 mL)", category: "Collection Tubes", stock: 420, reorderLevel: 200, unit: "Tubes", status: "In Stock" },
    { id: "INV-02", name: "SST Gold Top Serum Tubes (5 mL)", category: "Collection Tubes", stock: 140, reorderLevel: 200, unit: "Tubes", status: "Low Stock" },
    { id: "INV-03", name: "hs-Troponin I Reagent Pack (100 Tests)", category: "Reagents", stock: 2, reorderLevel: 4, unit: "Packs", status: "Critical Low" },
    { id: "INV-04", name: "Cobas ISE Potassium Electrode Kit", category: "Reagents", stock: 6, reorderLevel: 3, unit: "Kits", status: "In Stock" },
    { id: "INV-05", name: "Thermal Barcode Labels (50x25mm)", category: "Laboratory Supplies", stock: 1200, reorderLevel: 500, unit: "Labels", status: "In Stock" },
    { id: "INV-06", name: "Nitrile Powder-Free Gloves (M)", category: "Laboratory Supplies", stock: 18, reorderLevel: 25, unit: "Boxes", status: "Low Stock" }
  ],
  inventoryRequests: [
    { id: "REQ-401", type: "Request Reagents", item: "hs-Troponin I Reagent Pack (100 Tests)", quantity: "6 Packs", priority: "Urgent", requestedBy: "Marcus Chen", date: "2026-12-01 08:50", status: "Submitted to Procurement" },
    { id: "REQ-402", type: "Equipment Maintenance Request", item: "Sysmex XN-1000 Hematology Analyzer", quantity: "Preventive Calibration", priority: "Routine", requestedBy: "Marcus Chen", date: "2026-11-30 15:20", status: "Scheduled (2026-12-03)" }
  ],

  // Billing Status — Read-Only (LAB-P1-019)
  billingRecords: [
    { invoiceNo: "INV-2026-99101", orderId: "ORD-2026-4101", facility: "City General Hospital Lab", patientName: "Amit Shah", testName: "BMP + Potassium (STAT)", charges: 45, paymentStatus: "Billed to Inpatient Account", insuranceStatus: "Pre-Authorized (BlueCross)", careProgramBilling: "Covered under Renal Pathway", packageBilling: "Standard Individual" },
    { invoiceNo: "INV-2026-99102", orderId: "ORD-2026-4102", facility: "City General Hospital Lab", patientName: "Priya Patel", testName: "hs-Cardiac Troponin I", charges: 85, paymentStatus: "Pending Claim", insuranceStatus: "Verified (Aetna PPO)", careProgramBilling: "Cardiac Rehab Bundled", packageBilling: "Care Program Bundle" },
    { invoiceNo: "INV-2026-99103", orderId: "ORD-2026-4103", facility: "City General Hospital Lab", patientName: "Rahul Sharma", testName: "HbA1c & Fasting Glucose", charges: 50, paymentStatus: "Paid", insuranceStatus: "Approved (Cigna)", careProgramBilling: "Cardiometabolic Covered", packageBilling: "Quarterly Diabetes Pack" },
    { invoiceNo: "INV-2026-99104", orderId: "ORD-2026-4104", facility: "City General Hospital Lab", patientName: "Neha Mehta", testName: "Thyroid Profile (TSH, Free T4)", charges: 68, paymentStatus: "Co-Pay Collected", insuranceStatus: "Active (UnitedHealth)", careProgramBilling: "Endocrine Wellness Eligible", packageBilling: "Home Collection + Panel" },
    { invoiceNo: "INV-2026-99106", orderId: "ORD-2026-4106", facility: "City General Hospital Lab", patientName: "Priya Patel", testName: "Comprehensive Lipid Panel", charges: 55, paymentStatus: "Paid", insuranceStatus: "Settled (Aetna PPO)", careProgramBilling: "Cardiac Rehab Bundled", packageBilling: "Care Program Bundle" },
    { invoiceNo: "INV-2026-99108", orderId: "ORD-2026-4108", facility: "City General Hospital Lab", patientName: "Kavita Desai", testName: "Comprehensive Lipid Panel", charges: 55, paymentStatus: "Paid (Self-Pay)", insuranceStatus: "Self-Pay / No Claim", careProgramBilling: "N/A", packageBilling: "Preventive Wellness Package" }
  ],

  // Immutable Audit Log (LAB-P1-022) — append-only, zero edit/delete
  auditLog: [
    { id: "AUD-1006", timestamp: "2026-12-01 09:05:11", category: "User Activity", actor: "Dr. Hannah Sterling (LAB-2001)", role: "Pathologist", action: "Consent Access Requested", details: "Requested Diagnosis & Allergies access for PT-1002 (ORD-2026-4102)", hash: "8a91f4c0d23e7b11a54f9e20c31b8d42" },
    { id: "AUD-1005", timestamp: "2026-12-01 08:58:02", category: "Result Entry", actor: "Marcus Chen (LAB-2042)", role: "MLS", action: "Submitted Critical Result", details: "Entered hs-Troponin I = 148 ng/L (CRITICAL HIGH) for ORD-2026-4102", hash: "4c10e7b8a92d3f05e12c8a44b7901d6e" },
    { id: "AUD-1004", timestamp: "2026-12-01 08:48:34", category: "Result Entry", actor: "Marcus Chen (LAB-2042)", role: "MLS", action: "Submitted Critical Result", details: "Entered K+ = 6.6 mmol/L (CRITICAL HIGH) for ORD-2026-4101", hash: "7d3e9a21f84b6c03d91a5e78c204f1a9" },
    { id: "AUD-1003", timestamp: "2026-12-01 08:29:19", category: "Sample Collection", actor: "Marcus Chen (LAB-2042)", role: "MLS", action: "Sample Rejected", details: "Rejected SMP-8807 (Clotted EDTA) for PT-1003; triggered recollection", hash: "1b5f8c30e42a9d77f63c2b18a904e5d1" },
    { id: "AUD-1002", timestamp: "2026-12-01 08:12:04", category: "Sample Collection", actor: "Elena Morales (LAB-2088)", role: "Phlebotomy Tech", action: "Sample Collected & Barcoded", details: "Collected SMP-8801 (MED-2026-8801-K) for PT-1003; 2-ID & consent verified", hash: "9e2a4b61c80f3d55b17e9a30d48c6f22" },
    { id: "AUD-1001", timestamp: "2026-11-30 12:05:14", category: "Result Verification", actor: "Dr. Hannah Sterling (LAB-2001)", role: "Pathologist", action: "Digitally Signed & Published", details: "Verified RES-9006 (Lipid Panel) for PT-1002 · Signature SIG-9F4C2A8E71D0B443", hash: "3f8c1d49a72b5e60c94d2f81e30a7b15" }
  ],

  // User Settings (LAB-P1-023)
  settings: {
    language: "English (US)",
    criticalSoundEnabled: true,
    notifyNewOrder: true,
    notifyCritical: true,
    notifyVerification: true,
    notifyDoctorChat: true,
    notifyRecollection: true,
    printerModel: "Zebra ZD421 Thermal (300 DPI)",
    labelSize: "50mm x 25mm (Standard Tube)",
    barcodeSymbology: "Code 128 + QR Dual Label",
    autoPrintOnCollect: true,
    reportHeaderStyle: "Medora CAP/ISO 15189 Clinical Header",
    includeReferenceRanges: true,
    includeTrendGraphs: true,
    includeDigitalSignatureBlock: true
  },

  // Laboratory Leave & Hospital Holidays (Configurable facility allocations — not statutory entitlements)
  labLeaveConfig: {
    allocationLabel: "Configurable Facility Leave Allocations (Not Statutory Entitlements)",
    defaultAllocations: {
      annual: 18,
      sick: 8,
      casual: 6
    }
  },

  staffAvailability: {
    "LAB-2001": "On Duty",
    "LAB-2042": "On Duty",
    "LAB-2088": "On Duty"
  },

  labLeaveBalancesByStaff: {
    "LAB-2001": {
      annual: { total: 18, remaining: 15 },
      sick: { total: 8, remaining: 7 },
      casual: { total: 6, remaining: 5 }
    },
    "LAB-2042": {
      annual: { total: 18, remaining: 14 },
      sick: { total: 8, remaining: 6 },
      casual: { total: 6, remaining: 5 }
    },
    "LAB-2088": {
      annual: { total: 18, remaining: 16 },
      sick: { total: 8, remaining: 8 },
      casual: { total: 6, remaining: 4 }
    }
  },

  // HR & Payroll Portal Aligned Leave Requests (Simulated HR Sync)
  labLeaveRequests: [
    {
      id: "LV-LAB-103",
      professionalId: "PATH-99412-NY",
      staffId: "LAB-2001",
      staffName: "Dr. Hannah Sterling",
      role: "Pathologist",
      department: "Clinical Pathology & Verification",
      facility: "City General Hospital Lab",
      leaveType: "Annual Leave",
      startDate: "2026-12-24",
      endDate: "2026-12-26",
      durationDays: 3,
      session: "Full Day",
      reliefCoverage: "Dr. Vikram Rao, MD (Covering Pathologist)",
      reliefStatus: "Pending Acceptance",
      reason: "Year-end family travel; critical sign-off escalation matrix handed over.",
      supportingDocName: "",
      status: "Pending Approval",
      appliedOn: "2026-12-01",
      approverIdentity: "",
      decisionReason: "",
      decidedAt: "",
      origin: "Laboratory Portal (Simulated HR Sync)",
      balanceDeducted: false,
      activityHistory: [
        { at: "2026-12-01 09:20", actor: "Dr. Hannah Sterling (LAB-2001)", action: "Submitted", note: "Requested 3 days Annual Leave; proposed relief Dr. Vikram Rao, MD (Pending Acceptance)." }
      ]
    },
    {
      id: "LV-LAB-102",
      professionalId: "MLS-67304-NY",
      staffId: "LAB-2042",
      staffName: "Marcus Chen",
      role: "Medical Lab Scientist (MLS)",
      department: "Hematology & Clinical Chemistry",
      facility: "City General Hospital Lab",
      leaveType: "Sick Leave",
      startDate: "2026-11-12",
      endDate: "2026-11-13",
      durationDays: 2,
      session: "Full Day",
      reliefCoverage: "Priya Nair, MLS (ASCP) — Hematology & Chemistry",
      reliefStatus: "Accepted",
      reason: "Acute viral fever recovery; Cobas c503 QC log handed off.",
      supportingDocName: "medical_note_chen.pdf",
      status: "Approved",
      appliedOn: "2026-11-11",
      approverIdentity: "Abena Mensah (HR & Payroll Manager - Simulated)",
      decisionReason: "Approved with medical certificate; bench coverage confirmed.",
      decidedAt: "2026-11-11 16:40",
      origin: "Laboratory Portal (Simulated HR Sync)",
      balanceDeducted: true,
      activityHistory: [
        { at: "2026-11-11 08:15", actor: "Marcus Chen (LAB-2042)", action: "Submitted", note: "Requested 2 days Sick Leave with medical_note_chen.pdf." },
        { at: "2026-11-11 16:40", actor: "Abena Mensah (HR & Payroll Manager - Simulated)", action: "Approved", note: "Approved with medical certificate; 2 days deducted from Sick Leave." }
      ]
    },
    {
      id: "LV-LAB-101",
      professionalId: "PBT-34918-NY",
      staffId: "LAB-2088",
      staffName: "Elena Morales",
      role: "Phlebotomy & Accessioning Tech",
      department: "Specimen Collection & Accessioning",
      facility: "City General Hospital Lab",
      leaveType: "Casual Leave",
      startDate: "2026-11-20",
      endDate: "2026-11-21",
      durationDays: 2,
      session: "Full Day",
      reliefCoverage: "Carlos Rivera, PBT (ASCP) — Inpatient Draw",
      reliefStatus: "Accepted",
      reason: "Personal family commitment; morning draw route reassigned.",
      supportingDocName: "",
      status: "Approved",
      appliedOn: "2026-11-15",
      approverIdentity: "Abena Mensah (HR & Payroll Manager - Simulated)",
      decisionReason: "Approved; morning inpatient draw covered.",
      decidedAt: "2026-11-16 11:05",
      origin: "Laboratory Portal (Simulated HR Sync)",
      balanceDeducted: true,
      activityHistory: [
        { at: "2026-11-15 10:10", actor: "Elena Morales (LAB-2088)", action: "Submitted", note: "Requested 2 days Casual Leave." },
        { at: "2026-11-16 11:05", actor: "Abena Mensah (HR & Payroll Manager - Simulated)", action: "Approved", note: "Approved; 2 days deducted from Casual Leave." }
      ]
    }
  ],

  // Configured Hospital Holidays (Rotational / Essential Lab Roster Policies — not automatic off-duty)
  labHospitalHolidays: [
    { isoDate: "2026-12-25", date: "Dec 25, 2026", day: "Friday", name: "Christmas Day", type: "Public Holiday", facility: "City General Hospital Lab", policy: "2x Holiday Duty Pay / Rotational Lab Coverage" },
    { isoDate: "2027-01-01", date: "Jan 01, 2027", day: "Friday", name: "New Year's Day", type: "Public Holiday", facility: "City General Hospital Lab", policy: "2x Holiday Duty Pay / Rotational Lab Coverage" },
    { isoDate: "2027-01-26", date: "Jan 26, 2027", day: "Tuesday", name: "Republic Day", type: "Public Holiday", facility: "All Medora Facilities", policy: "Essential STAT Bench Skeleton Roster" },
    { isoDate: "2027-03-22", date: "Mar 22, 2027", day: "Monday", name: "Holi Festival", type: "Restricted Holiday", facility: "City General Hospital Lab", policy: "Optional Off (Apply 7 days prior)" },
    { isoDate: "2027-03-26", date: "Mar 26, 2027", day: "Friday", name: "Good Friday", type: "Restricted Holiday", facility: "All Medora Facilities", policy: "Optional Off (Apply 7 days prior)" },
    { isoDate: "2027-08-15", date: "Aug 15, 2027", day: "Sunday", name: "Independence Day", type: "Public Holiday", facility: "All Medora Facilities", policy: "2x Holiday Duty Pay / Rotational Lab Coverage" },
    { isoDate: "2027-10-29", date: "Oct 29, 2027", day: "Friday", name: "Diwali", type: "Public Holiday", facility: "City General Hospital Lab", policy: "Festival Shift Swap Allowed" }
  ]
};

const DataStore = {
  _cache: null,

  get() {
    if (!this._cache) {
      try {
        const raw = localStorage.getItem(LAB_STORAGE_KEY);
        if (raw) {
          this._cache = JSON.parse(raw);
        }
      } catch (e) {
        console.warn("Unable to read lab portal storage, resetting defaults.", e);
      }
      if (!this._cache) {
        this._cache = JSON.parse(JSON.stringify(DEFAULT_LAB_DATA));
        this._normalizeSingleHospital(this._cache);
        this.save();
      } else {
        if (this._cache.seedVersion !== DEFAULT_LAB_DATA.seedVersion) {
          this._cache.labOrders = JSON.parse(JSON.stringify(DEFAULT_LAB_DATA.labOrders));
          this._cache.samples = JSON.parse(JSON.stringify(DEFAULT_LAB_DATA.samples));
          this._cache.results = JSON.parse(JSON.stringify(DEFAULT_LAB_DATA.results));
          this._cache.seedVersion = DEFAULT_LAB_DATA.seedVersion;
          this._normalizeSingleHospital(this._cache);
          this.save();
        } else {
          this._normalizeSingleHospital(this._cache);
        }
      }
    }
    return this._cache;
  },

  _normalizeSingleHospital(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const legacy = new Set(["City General Hospital Lab", "City General Hospital", "Medora Medical Center"]);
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
      localStorage.setItem(LAB_STORAGE_KEY, JSON.stringify(this._cache));
    } catch (e) {
      console.warn("LocalStorage save failed:", e);
    }
  },

  resetDemoData() {
    this._cache = JSON.parse(JSON.stringify(DEFAULT_LAB_DATA));
    this.save();
    return this._cache;
  },

  escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  nowTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  },

  todayDate() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  },

  nowTimeShort() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  // Deterministic lightweight SHA-like hex fingerprint for synchronous audit chain integrity
  computeHash(input) {
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const hex = (n) => (n >>> 0).toString(16).padStart(8, "0");
    return `${hex(h1)}${hex(h2)}${hex(h1 ^ 0x9e3779b9)}${hex(h2 ^ 0x85ebca6b)}`;
  },

  // Prototype Client-Side Audit Logger (LAB-P1-022) — strictly read-only in UI; browser storage is not tamper-proof
  logAudit(category, action, details, meta = null) {
    const data = this.get();
    const isActorObj = meta && meta.name && meta.id && !meta.affectedRecord;
    const user = isActorObj ? meta : ((window.Auth && Auth.getCurrentUser()) || data.staffAccounts[0]);
    const prevHash = data.auditLog.length > 0 ? data.auditLog[0].hash : "0000000000000000";
    const ts = this.nowTimestamp();
    const actorLabel = `${user.name} (${user.id})`;
    const affectedRecord = (!isActorObj && meta && meta.affectedRecord) || "";
    const previousValue = (!isActorObj && meta && meta.previousValue != null) ? String(meta.previousValue) : "";
    const newValue = (!isActorObj && meta && meta.newValue != null) ? String(meta.newValue) : "";
    const payload = `${prevHash}|${ts}|${category}|${user.id}|${actorLabel}|${action}|${affectedRecord}|${previousValue}|${newValue}|${details}`;
    const entry = {
      id: `AUD-${1000 + data.auditLog.length + 1}`,
      timestamp: ts,
      category: category || "User Activity",
      userId: user.id,
      actor: actorLabel,
      role: user.roleShort || user.role || "Lab Staff",
      action,
      affectedRecord,
      previousValue,
      newValue,
      details,
      prevHash,
      hash: this.computeHash(payload)
    };
    data.auditLog.unshift(entry);
    this.save();
    return entry;
  },

  getActiveFacility() {
    const raw = this.get().activeFacility;
    if (raw && raw !== "City General Hospital Lab" && raw !== "City General Hospital") return raw;
    return "Medora Hospital";
  },

  setActiveFacility(name) {
    const data = this.get();
    data.activeFacility = name;
    this.save();
  },

  getPatientById(id) {
    return (this.get().patients || []).find(p => p.id === id) || null;
  },

  // Consent Safety Helpers (LAB-P1-003, 005, 011, 016, 021, 026)
  canViewConsent(patient, category) {
    if (!patient || !category) return true;
    if (!patient.consentPermissions) return true;
    return patient.consentPermissions[category] !== false;
  },

  renderConsentField(patient, category, allowedHtml, label = "Restricted Category") {
    if (this.canViewConsent(patient, category)) {
      return allowedHtml;
    }
    const pid = patient ? this.escapeHtml(patient.id) : "";
    return `
      <span class="consent-masked-chip" title="Hidden per active patient consent preferences">
        <i data-lucide="lock"></i>
        <span>${this.escapeHtml(label)} — Consent Restricted</span>
        <button class="btn-link" style="font-size:11px; margin-left:4px; text-decoration:underline;" onclick="event.stopPropagation(); SafetyClinicalModule.openConsentRequestModal('${pid}', '${this.escapeHtml(category)}')">Request Access</button>
      </span>
    `;
  },

  // Facility-scoped getters
  getOrders() {
    const fac = this.getActiveFacility();
    return (this.get().labOrders || []).filter(o => o.facility === fac);
  },

  getSamples() {
    const fac = this.getActiveFacility();
    return (this.get().samples || []).filter(s => s.facility === fac);
  },

  getResults() {
    const fac = this.getActiveFacility();
    return (this.get().results || []).filter(r => r.facility === fac);
  },

  getCriticalResults() {
    const fac = this.getActiveFacility();
    return (this.get().criticalResults || []).filter(c => c.facility === fac);
  },

  getClinicalAlerts() {
    const fac = this.getActiveFacility();
    return (this.get().clinicalAlerts || []).filter(a => a.facility === fac);
  },

  getPatients() {
    const fac = this.getActiveFacility();
    return (this.get().patients || []).filter(p => p.facility === fac);
  },

  getAppointments() {
    const fac = this.getActiveFacility();
    return (this.get().appointments || []).filter(a => a.facility === fac);
  },

  getCareProgramLabs() {
    const fac = this.getActiveFacility();
    return (this.get().careProgramLabs || []).filter(c => c.facility === fac);
  },

  getRpmRequests() {
    const fac = this.getActiveFacility();
    return (this.get().rpmLabRequests || []).filter(r => r.facility === fac);
  },

  getNotifications() {
    const fac = this.getActiveFacility();
    return (this.get().notifications || []).filter(n => n.facility === fac);
  },

  getBillingRecords() {
    const fac = this.getActiveFacility();
    return (this.get().billingRecords || []).filter(b => b.facility === fac);
  },

  formatGHS(amount) {
    const num = Number(amount);
    return `GHS ${(Number.isFinite(num) ? num : 0).toFixed(2)}`;
  },

  getOrderBillingSummary(order) {
    if (!order) return null;
    const data = this.get();
    const catalogue = data.testCatalogue || [];
    const patient = this.getPatientById(order.patientId);
    const billingRec = (data.billingRecords || []).find(b => b.orderId === order.id) || null;

    // Resolve selected tests using historical snapshot on order first, then catalogue fallback
    let selectedTests = [];
    if (Array.isArray(order.selectedTests) && order.selectedTests.length > 0) {
      selectedTests = order.selectedTests.map(st => ({
        testId: st.testId,
        testCode: st.testCode || "—",
        testName: st.testName || "Laboratory Test",
        sampleType: st.sampleType || "Standard Specimen",
        unitPrice: Number(st.unitPrice || 0)
      }));
    } else {
      const cat = catalogue.find(t => t.id === order.testId);
      const fallbackPrice = order.estimatedCharges != null
        ? Number(order.estimatedCharges)
        : (billingRec ? Number(billingRec.charges || 0) : Number((cat && cat.price) || 0));
      selectedTests = [{
        testId: order.testId || (cat && cat.id) || "",
        testCode: (cat && cat.code) || "—",
        testName: order.testName || (cat && cat.name) || "Laboratory Test",
        sampleType: (cat && cat.sampleType) || "Standard Specimen",
        unitPrice: fallbackPrice
      }];
    }

    const estimatedCharges = order.estimatedCharges != null
      ? Number(order.estimatedCharges)
      : +selectedTests.reduce((sum, t) => sum + Number(t.unitPrice || 0), 0).toFixed(2);

    const hasInvoice = Boolean(billingRec && billingRec.invoiceNo);
    const invoicedCharges = hasInvoice ? Number(billingRec.charges || 0) : null;
    const totalCharges = hasInvoice ? invoicedCharges : estimatedCharges;

    let amountPaid = 0;
    if (hasInvoice) {
      if (billingRec.amountPaid != null && !Number.isNaN(Number(billingRec.amountPaid))) {
        amountPaid = Number(billingRec.amountPaid);
      } else if (/^paid/i.test(billingRec.paymentStatus || "")) {
        amountPaid = totalCharges;
      } else if (/co-pay/i.test(billingRec.paymentStatus || "")) {
        amountPaid = +(totalCharges * 0.2).toFixed(2);
      }
    }

    const outstandingAmount = Math.max(0, +(totalCharges - amountPaid).toFixed(2));
    const paymentStatus = hasInvoice ? (billingRec.paymentStatus || "Pending Claim") : "Invoice Pending";
    const insuranceStatus = billingRec
      ? (billingRec.insuranceStatus || "Pending Verification")
      : (patient && patient.careProgram && patient.careProgram !== "None"
        ? "Care Program / Pending Verification"
        : "Pending Billing Verification");
    const careProgramBilling = billingRec && billingRec.careProgramBilling && billingRec.careProgramBilling !== "N/A"
      ? billingRec.careProgramBilling
      : (patient && patient.careProgram && patient.careProgram !== "None" ? `${patient.careProgram} (Pending Claim)` : "");
    const packageBilling = billingRec && billingRec.packageBilling && billingRec.packageBilling !== "N/A" && billingRec.packageBilling !== "Standard Individual"
      ? billingRec.packageBilling
      : "";

    return {
      orderId: order.id,
      selectedTests,
      estimatedCharges,
      invoicedCharges,
      totalCharges,
      hasInvoice,
      invoiceNo: hasInvoice ? billingRec.invoiceNo : "Invoice Pending",
      amountPaid,
      outstandingAmount,
      paymentStatus,
      insuranceStatus,
      careProgramBilling,
      packageBilling,
      isEstimatedOnly: !hasInvoice
    };
  },

  // Automatic Flag Evaluator for Numeric Results (LAB-P1-008)
  evaluateAnalyteValue(testId, analyteName, rawVal) {
    const str = String(rawVal == null ? "" : rawVal).trim();
    if (!str) {
      return { flag: "Pending", isAbnormal: false, isCritical: false };
    }
    const num = Number(str);
    if (Number.isNaN(num)) {
      return { flag: "Invalid Number", isAbnormal: false, isCritical: false };
    }
    const catalogue = this.get().testCatalogue || [];
    const cat = catalogue.find(t => t.id === testId);
    let def = cat && (cat.analytes || []).find(a => a.name === analyteName);
    if (!def) {
      for (const item of catalogue) {
        const match = (item.analytes || []).find(a => a.name === analyteName);
        if (match) { def = match; break; }
      }
    }
    if (!def) {
      return { flag: "Entered", isAbnormal: false, isCritical: false };
    }
    if (def.critHigh !== undefined && num > def.critHigh) {
      return { flag: "CRITICAL HIGH", isAbnormal: true, isCritical: true };
    }
    if (def.critLow !== undefined && def.critLow >= 0 && num < def.critLow) {
      return { flag: "CRITICAL LOW", isAbnormal: true, isCritical: true };
    }
    if (num > def.refMax) {
      return { flag: "Abnormal High", isAbnormal: true, isCritical: false };
    }
    if (num < def.refMin) {
      return { flag: "Abnormal Low", isAbnormal: true, isCritical: false };
    }
    return { flag: "Normal", isAbnormal: false, isCritical: false };
  }
};

window.DataStore = DataStore;
