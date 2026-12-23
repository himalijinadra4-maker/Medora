/**
 * SHARED-LAB-FLOW.JS — Connected Doctor -> Nurse (IPD) & Lab Technician (OPD) Sample Collection Engine
 * Single shared order & specimen lifecycle bridge stored in localStorage ("medora_shared_lab_orders_v1")
 * and synchronized across tabs + optional same-origin /api/shared-lab-orders server endpoint.
 */

const SharedLabFlow = {
  STORAGE_KEY: "medora_shared_lab_orders_v1",
  SYNC_API: "/api/shared-lab-orders",
  SCHEMA_VERSION: 2,
  _listeners: [],
  _syncStarted: false,
  _lastUpdatedAt: 0,

  ORDER_STATUSES: [
    "Ordered",
    "Pending Collection",
    "Collected",
    "In Transit",
    "Received",
    "Processing",
    "Result Entered",
    "Awaiting Verification",
    "Verified",
    "Published"
  ],

  SAMPLE_STATUSES: [
    "Not Collected",
    "Collected",
    "Sent to Lab",
    "Received",
    "Accepted",
    "Rejected",
    "Recollection Required"
  ],

  REJECTION_REASONS: [
    "Hemolyzed Specimen",
    "Clotted EDTA Specimen",
    "Quantity Not Sufficient (QNS)",
    "Mislabeled / Unlabeled Container",
    "Incorrect Tube / Anticoagulant",
    "Lipemic / Contaminated Sample",
    "Leaking or Broken Transport Container",
    "Exceeded Transport Stability Window"
  ],

  STANDING_PROTOCOLS: [
    {
      id: "PROT-SEPSIS",
      name: "Sepsis Bundle · Serum Lactate & Blood Cultures",
      category: "Critical Care Standing Protocol",
      sampleType: "Grey Top Oxalate + Blood Culture Bottles",
      tubeType: "Grey Top (2mL) + Aerobic/Anaerobic Bottles",
      priority: "STAT",
      fastingRequired: false,
      clinicalNotes: "Nursing standing protocol for SIRS/fever > 38.3°C or suspected sepsis."
    },
    {
      id: "PROT-POSTOP",
      name: "Post-Op 6-Hour Hemoglobin & Electrolytes",
      category: "Surgical Standing Protocol",
      sampleType: "Whole Blood (EDTA) + Serum SST",
      tubeType: "Lavender EDTA (3mL) + Gold SST (5mL)",
      priority: "Urgent",
      fastingRequired: false,
      clinicalNotes: "Standard post-operative monitoring per surgical care pathway."
    },
    {
      id: "PROT-CHESTPAIN",
      name: "Acute Chest Pain · Serial hs-Troponin-I + ECG Correlation",
      category: "Cardiology Standing Protocol",
      sampleType: "Serum (Gold Top SST)",
      tubeType: "Gold Top SST (5mL)",
      priority: "STAT",
      fastingRequired: false,
      clinicalNotes: "Triggered by nursing triage for acute chest discomfort."
    },
    {
      id: "PROT-ANTICOAG",
      name: "Pre-Dose Anticoagulation PT / INR Check",
      category: "Pharmacy / Nursing Standing Protocol",
      sampleType: "Sodium Citrate Plasma (Light Blue Top)",
      tubeType: "Light Blue Top 3.2% Citrate (2.7mL)",
      priority: "Urgent",
      fastingRequired: false,
      clinicalNotes: "Verify INR prior to evening warfarin / anticoagulant dose."
    },
    {
      id: "PROT-DKA",
      name: "Hyperglycemia / DKA Protocol · BMP + Venous Blood Gas",
      category: "Endocrine Standing Protocol",
      sampleType: "Lithium Heparin Plasma + Heparin Syringe",
      tubeType: "Green Top PST (4mL) + VBG Syringe",
      priority: "STAT",
      fastingRequired: false,
      clinicalNotes: "Standing nursing protocol for bedside capillary glucose > 250 mg/dL."
    }
  ],

  _nowIso() {
    return new Date().toISOString().slice(0, 16).replace("T", " ");
  },

  _shortTime() {
    return "Today, " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  },

  esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  _defaultOrders() {
    return [
      // FLOW A (IPD): Nurse collects bedside sample -> Handover Send to Lab -> Lab Receiving -> Verification -> Processing
      {
        id: "ORD-SH-1001",
        patientId: "PT-1001",
        patientName: "Rahul Sharma",
        patientDob: "1978-05-14",
        age: 48,
        gender: "Male",
        mrn: "MRN-PT1001",
        careSetting: "IPD",
        wardOrClinic: "Ward 2 · Bed 204-A",
        allergies: "Penicillin",
        diagnosis: "Essential Hypertension & Type 2 Diabetes",
        facility: "City General Hospital",
        orderedBy: "Dr. Rajesh Mehta, MD",
        orderedAt: "Today, 07:45 AM",
        testName: "Complete Blood Count (CBC) + Renal Panel",
        testCategory: "Hematology / Chemistry",
        sampleType: "Whole Blood (EDTA) + Serum SST",
        tubeType: "Lavender EDTA (3mL) + Gold SST (5mL)",
        fastingRequired: false,
        clinicalNotes: "Morning inpatient trend check prior to antihypertensive adjustment.",
        priority: "STAT",
        assignedCollector: "Nurse",
        barcode: "BC-1001-IPD",
        orderStatus: "Pending Collection",
        sampleStatus: "Not Collected",
        identityVerified: false,
        verifiedIdentifiers: [],
        collectionSite: "",
        collectedVolume: "",
        collectedBy: "",
        collectedAt: "",
        transportMethod: "",
        canisterCode: "",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "",
        verifiedSampleBy: "",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "",
        refRange: "WBC 4.0-11.0 K/uL | Cr 0.7-1.3 mg/dL",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 07:45 AM", actor: "Dr. Rajesh Mehta, MD", event: "Doctor created IPD Lab Test Order -> Assigned to Nurse Portal Collection Queue (Ordered -> Pending Collection)" }
        ]
      },
      {
        id: "ORD-SH-1002",
        patientId: "PT-1002",
        patientName: "Priya Patel",
        patientDob: "1966-11-02",
        age: 60,
        gender: "Female",
        mrn: "MRN-PT1002",
        careSetting: "IPD",
        wardOrClinic: "Cardiac ICU · Bed 105-B",
        allergies: "Sulfa Drugs",
        diagnosis: "Post-MI Telemetry & Rule-out Re-infarction",
        facility: "City General Hospital",
        orderedBy: "Dr. Sneha Shah, MD",
        orderedAt: "Today, 08:10 AM",
        testName: "High-Sensitivity Troponin-I (hs-TnI)",
        testCategory: "Cardiac Biomarkers",
        sampleType: "Serum (Gold Top SST)",
        tubeType: "Gold Top SST (5mL)",
        fastingRequired: false,
        clinicalNotes: "Serial 3-hour cardiac troponin; prioritize immediate pneumatic dispatch.",
        priority: "STAT",
        assignedCollector: "Nurse",
        barcode: "BC-1002-IPD",
        orderStatus: "Pending Collection",
        sampleStatus: "Not Collected",
        identityVerified: false,
        verifiedIdentifiers: [],
        collectionSite: "",
        collectedVolume: "",
        collectedBy: "",
        collectedAt: "",
        transportMethod: "",
        canisterCode: "",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "",
        verifiedSampleBy: "",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "ng/L",
        refRange: "< 14 ng/L",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 08:10 AM", actor: "Dr. Sneha Shah, MD", event: "Doctor ordered STAT hs-Troponin-I -> Routed to Nurse Collection Tasks" }
        ]
      },
      // FLOW A IN TRANSIT: Already collected & sent by Nurse -> Waiting in Lab Receiving Queue!
      {
        id: "ORD-SH-1005",
        patientId: "PT-1005",
        patientName: "Kavita Desai",
        patientDob: "1989-08-22",
        age: 37,
        gender: "Female",
        mrn: "MRN-PT1005",
        careSetting: "IPD",
        wardOrClinic: "Ward 2 · Bed 208-A",
        allergies: "None Known",
        diagnosis: "Acute Asthma / Hepatic Baseline",
        facility: "City General Hospital",
        orderedBy: "Dr. Rajesh Mehta, MD",
        orderedAt: "Today, 07:15 AM",
        testName: "Comprehensive Liver Function Panel (LFT)",
        testCategory: "Clinical Chemistry",
        sampleType: "Serum (Gold Top SST)",
        tubeType: "Gold Top SST (5mL)",
        fastingRequired: true,
        clinicalNotes: "Confirm ALT/AST & total bilirubin before systemic steroid escalation.",
        priority: "Routine",
        assignedCollector: "Nurse",
        barcode: "BC-1005-IPD",
        orderStatus: "In Transit",
        sampleStatus: "Sent to Lab",
        identityVerified: true,
        verifiedIdentifiers: ["Full Name", "Date of Birth", "MRN Wristband"],
        collectionSite: "Right median cubital vein",
        collectedVolume: "5.0 mL",
        collectedBy: "Sarah Johnson, RN",
        collectedAt: "Today, 07:55 AM",
        transportMethod: "Pneumatic Tube Station #3",
        canisterCode: "CAN-PT-1005",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "Today, 08:02 AM",
        sentToLabBy: "Sarah Johnson, RN",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "",
        verifiedSampleBy: "",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "U/L",
        refRange: "ALT 7-56 U/L | AST 10-40 U/L | Bili 0.1-1.2 mg/dL",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 07:15 AM", actor: "Dr. Rajesh Mehta, MD", event: "Ordered LFT Panel (IPD Ward 2)" },
          { at: "Today, 07:55 AM", actor: "Sarah Johnson, RN", event: "Verified 2 identifiers & collected 5.0 mL SST (BC-1005-IPD)" },
          { at: "Today, 08:02 AM", actor: "Sarah Johnson, RN", event: "Sample handover dispatched via Pneumatic Tube #3 -> In Transit (Waiting in Lab Receiving Queue)" }
        ]
      },
      // FLOW A REJECTED / RECOLLECTION REQUIRED: Shows back in Nurse Portal Pending Collection AND Lab Rejection Log!
      {
        id: "ORD-SH-1006",
        patientId: "PT-1003",
        patientName: "Amit Shah",
        patientDob: "1958-03-19",
        age: 68,
        gender: "Male",
        mrn: "MRN-PT1003",
        careSetting: "IPD",
        wardOrClinic: "Ward 3 · Bed 301-A",
        allergies: "Aspirin",
        diagnosis: "COPD Exacerbation & Hypercapnia",
        facility: "City General Hospital",
        orderedBy: "Dr. Vikram Joshi, MD",
        orderedAt: "Today, 06:50 AM",
        testName: "Arterial Blood Gas (ABG) + Lactate",
        testCategory: "Blood Gas / Critical Care",
        sampleType: "Heparinized Arterial Blood",
        tubeType: "Pre-heparinized ABG Syringe (2.0 mL)",
        fastingRequired: false,
        clinicalNotes: "Keep specimen chilled on ice slurry; prevent air bubbles.",
        priority: "STAT",
        assignedCollector: "Nurse",
        barcode: "BC-1006-RE1",
        orderStatus: "Pending Collection",
        sampleStatus: "Recollection Required",
        identityVerified: false,
        verifiedIdentifiers: [],
        collectionSite: "",
        collectedVolume: "",
        collectedBy: "",
        collectedAt: "",
        transportMethod: "",
        canisterCode: "",
        tempCondition: "Wet Ice Slurry (2-8°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "Today, 07:40 AM",
        verifiedSampleBy: "Marcus Chen, MLS",
        rejectionReason: "Quantity Not Sufficient (QNS)",
        rejectionNotes: "Initial syringe had air bubbles and <0.6 mL volume. Redraw 2.0 mL arterial specimen in chilled heparin syringe.",
        recollectCount: 1,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "pH / mmHg",
        refRange: "pH 7.35-7.45 | pCO2 35-45 mmHg | pO2 80-100 mmHg",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 06:50 AM", actor: "Dr. Vikram Joshi, MD", event: "Ordered STAT ABG + Lactate (IPD Ward 3)" },
          { at: "Today, 07:18 AM", actor: "Sarah Johnson, RN", event: "Collected sample & sent to Lab" },
          { at: "Today, 07:40 AM", actor: "Marcus Chen, MLS", event: "Sample REJECTED at Lab Verification: Quantity Not Sufficient (QNS) -> Recollection Required sent to Nurse" }
        ]
      },
      // FLOW B (OPD): Lab Technician collects directly -> Direct to Processing!
      {
        id: "ORD-SH-1003",
        patientId: "PT-OP201",
        patientName: "Ananya Verma",
        patientDob: "1992-07-08",
        age: 34,
        gender: "Female",
        mrn: "MRN-OP201",
        careSetting: "OPD",
        wardOrClinic: "OPD Phlebotomy Bay · Walk-in",
        allergies: "None Known",
        diagnosis: "Dyslipidemia & Glycemic Screening",
        facility: "City General Hospital",
        orderedBy: "Dr. Sarah Bennett, MD",
        orderedAt: "Today, 08:20 AM",
        testName: "HbA1c + Fasting Lipid Profile",
        testCategory: "Endocrinology / Lipids",
        sampleType: "Whole Blood (EDTA) + Fasting Serum SST",
        tubeType: "Lavender EDTA (3mL) + Gold SST (5mL)",
        fastingRequired: true,
        clinicalNotes: "Confirm 10-hour fasting prior to draw.",
        priority: "Routine",
        assignedCollector: "Lab Technician",
        barcode: "BC-1003-OPD",
        orderStatus: "Pending Collection",
        sampleStatus: "Not Collected",
        identityVerified: false,
        verifiedIdentifiers: [],
        collectionSite: "",
        collectedVolume: "",
        collectedBy: "",
        collectedAt: "",
        transportMethod: "Direct Lab Phlebotomy (Bay 2)",
        canisterCode: "",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "",
        verifiedSampleBy: "",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "% | mg/dL",
        refRange: "HbA1c < 5.7% | LDL < 100 mg/dL | TG < 150 mg/dL",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 08:20 AM", actor: "Dr. Sarah Bennett, MD", event: "Doctor created OPD Lab Order -> Added directly to Lab Pending Collection Queue" }
        ]
      },
      {
        id: "ORD-SH-1004",
        patientId: "PT-OP204",
        patientName: "Vikram Malhotra",
        patientDob: "1974-01-29",
        age: 52,
        gender: "Male",
        mrn: "MRN-OP204",
        careSetting: "OPD",
        wardOrClinic: "OPD Endocrinology Wing",
        allergies: "Iodine Contrast",
        diagnosis: "Hypothyroidism Follow-Up",
        facility: "City General Hospital",
        orderedBy: "Dr. Katherine Lee, MD",
        orderedAt: "Today, 08:30 AM",
        testName: "Thyroid Panel (TSH, Free T3, Free T4)",
        testCategory: "Immunoassay",
        sampleType: "Serum (Gold Top SST)",
        tubeType: "Gold Top SST (5mL)",
        fastingRequired: false,
        clinicalNotes: "Evaluate levothyroxine dose response.",
        priority: "Urgent",
        assignedCollector: "Lab Technician",
        barcode: "BC-1004-OPD",
        orderStatus: "Pending Collection",
        sampleStatus: "Not Collected",
        identityVerified: false,
        verifiedIdentifiers: [],
        collectionSite: "",
        collectedVolume: "",
        collectedBy: "",
        collectedAt: "",
        transportMethod: "Direct Lab Phlebotomy (Bay 1)",
        canisterCode: "",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "",
        receivedBy: "",
        storageLocation: "",
        verifiedSampleAt: "",
        verifiedSampleBy: "",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "",
        analyzer: "",
        qcPassed: false,
        resultValue: "",
        resultUnit: "mIU/L",
        refRange: "TSH 0.40-4.50 mIU/L | FT4 0.8-1.8 ng/dL",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 08:30 AM", actor: "Dr. Katherine Lee, MD", event: "Doctor created OPD Lab Order -> Added directly to Lab Pending Collection Queue" }
        ]
      },
      // PROCESSING SAMPLE (Accepted IPD / OPD ready for Result Entry)
      {
        id: "ORD-SH-1007",
        patientId: "PT-1004",
        patientName: "Neha Mehta",
        patientDob: "1984-09-12",
        age: 42,
        gender: "Female",
        mrn: "MRN-PT1004",
        careSetting: "IPD",
        wardOrClinic: "Post-Op Ward · Bed 202-B",
        allergies: "Latex",
        diagnosis: "Post-Op Tibia ORIF",
        facility: "City General Hospital",
        orderedBy: "Dr. Gregory House, MD",
        orderedAt: "Today, 06:40 AM",
        testName: "Basic Metabolic Panel (BMP) + Magnesium",
        testCategory: "Clinical Chemistry",
        sampleType: "Lithium Heparin Plasma (Green Top)",
        tubeType: "Green Top PST (4mL)",
        fastingRequired: false,
        clinicalNotes: "Post-operative electrolyte monitoring.",
        priority: "Urgent",
        assignedCollector: "Nurse",
        barcode: "BC-1007-IPD",
        orderStatus: "Processing",
        sampleStatus: "Accepted",
        identityVerified: true,
        verifiedIdentifiers: ["Full Name", "Date of Birth", "MRN Wristband"],
        collectionSite: "Left cephalic vein",
        collectedVolume: "4.0 mL",
        collectedBy: "Sarah Johnson, RN",
        collectedAt: "Today, 07:05 AM",
        transportMethod: "Pneumatic Tube Station #2",
        canisterCode: "CAN-PT-1007",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "Today, 07:10 AM",
        sentToLabBy: "Sarah Johnson, RN",
        receivedAt: "Today, 07:16 AM",
        receivedBy: "Elena Morales, PBT",
        storageLocation: "Chemistry Analyzer Rack A1",
        verifiedSampleAt: "Today, 07:18 AM",
        verifiedSampleBy: "Marcus Chen, MLS",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "Marcus Chen, MLS",
        analyzer: "Cobas c503 Chemistry Analyzer",
        qcPassed: true,
        resultValue: "",
        resultUnit: "mmol/L",
        refRange: "Na 136-145 | K 3.5-5.1 | Mg 1.7-2.4",
        resultFlag: "",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "",
        enteredAt: "",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 06:40 AM", actor: "Dr. Gregory House, MD", event: "Ordered BMP + Magnesium (IPD Post-Op)" },
          { at: "Today, 07:05 AM", actor: "Sarah Johnson, RN", event: "Collected sample (BC-1007-IPD) & verified patient identity" },
          { at: "Today, 07:10 AM", actor: "Sarah Johnson, RN", event: "Dispatched to Lab -> In Transit" },
          { at: "Today, 07:16 AM", actor: "Elena Morales, PBT", event: "Received & Verified Accepted at Lab -> Processing started" }
        ]
      },
      // AWAITING VERIFICATION + CRITICAL RESULT
      {
        id: "ORD-SH-1008",
        patientId: "PT-OP209",
        patientName: "Rohan Kulkarni",
        patientDob: "1955-12-03",
        age: 71,
        gender: "Male",
        mrn: "MRN-OP209",
        careSetting: "OPD",
        wardOrClinic: "OPD Nephrology Clinic",
        allergies: "NSAIDs",
        diagnosis: "CKD Stage 4 Surveillance",
        facility: "City General Hospital",
        orderedBy: "Dr. Sarah Bennett, MD",
        orderedAt: "Today, 06:15 AM",
        testName: "Serum Potassium & Creatinine",
        testCategory: "Clinical Chemistry",
        sampleType: "Serum (Gold Top SST)",
        tubeType: "Gold Top SST (5mL)",
        fastingRequired: false,
        clinicalNotes: "Rule out acute hyperkalemia on ACEi therapy.",
        priority: "STAT",
        assignedCollector: "Lab Technician",
        barcode: "BC-1008-OPD",
        orderStatus: "Awaiting Verification",
        sampleStatus: "Accepted",
        identityVerified: true,
        verifiedIdentifiers: ["Full Name", "Date of Birth"],
        collectionSite: "Right median cubital vein",
        collectedVolume: "5.0 mL",
        collectedBy: "Elena Morales, PBT",
        collectedAt: "Today, 06:30 AM",
        transportMethod: "Direct Lab Phlebotomy",
        canisterCode: "",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "",
        sentToLabBy: "",
        receivedAt: "Today, 06:30 AM",
        receivedBy: "Elena Morales, PBT",
        storageLocation: "Cobas Chemistry STAT Bay",
        verifiedSampleAt: "Today, 06:30 AM",
        verifiedSampleBy: "Elena Morales, PBT",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "Marcus Chen, MLS",
        analyzer: "Cobas c503 Chemistry Analyzer",
        qcPassed: true,
        resultValue: "K+ 6.4 mmol/L | Cr 3.2 mg/dL",
        resultUnit: "mmol/L | mg/dL",
        refRange: "K+ 3.5-5.1 mmol/L | Cr 0.7-1.3 mg/dL",
        resultFlag: "Critical High",
        isCritical: true,
        criticalAcknowledged: false,
        enteredBy: "Marcus Chen, MLS",
        enteredAt: "Today, 07:05 AM",
        verifiedBy: "",
        verifiedAt: "",
        publishedAt: "",
        timeline: [
          { at: "Today, 06:15 AM", actor: "Dr. Sarah Bennett, MD", event: "Ordered STAT Serum Potassium & Creatinine (OPD)" },
          { at: "Today, 06:30 AM", actor: "Elena Morales, PBT", event: "OPD direct collection (BC-1008-OPD) -> Moved directly to Processing" },
          { at: "Today, 07:05 AM", actor: "Marcus Chen, MLS", event: "Result Entered (K+ 6.4 mmol/L CRITICAL HIGH) -> Awaiting Pathologist Verification" }
        ]
      },
      // PUBLISHED REPORT -> Available in Doctor & Nurse Portals!
      {
        id: "ORD-SH-1009",
        patientId: "PT-1001",
        patientName: "Rahul Sharma",
        patientDob: "1978-05-14",
        age: 48,
        gender: "Male",
        mrn: "MRN-PT1001",
        careSetting: "IPD",
        wardOrClinic: "Ward 2 · Bed 204-A",
        allergies: "Penicillin",
        diagnosis: "Type 2 Diabetes Surveillance",
        facility: "City General Hospital",
        orderedBy: "Dr. Rajesh Mehta, MD",
        orderedAt: "Today, 05:30 AM",
        testName: "Fasting Plasma Glucose (FPG)",
        testCategory: "Clinical Chemistry",
        sampleType: "Sodium Fluoride Plasma (Grey Top)",
        tubeType: "Grey Top NaF/Oxalate (2mL)",
        fastingRequired: true,
        clinicalNotes: "Early morning fasting glycemic check.",
        priority: "Routine",
        assignedCollector: "Nurse",
        barcode: "BC-1009-IPD",
        orderStatus: "Published",
        sampleStatus: "Accepted",
        identityVerified: true,
        verifiedIdentifiers: ["Full Name", "Date of Birth", "MRN Wristband"],
        collectionSite: "Left antecubital vein",
        collectedVolume: "2.0 mL",
        collectedBy: "Sarah Johnson, RN",
        collectedAt: "Today, 06:00 AM",
        transportMethod: "Pneumatic Tube Station #3",
        canisterCode: "CAN-PT-1009",
        tempCondition: "Ambient (20-25°C)",
        sentToLabAt: "Today, 06:08 AM",
        sentToLabBy: "Sarah Johnson, RN",
        receivedAt: "Today, 06:14 AM",
        receivedBy: "Elena Morales, PBT",
        storageLocation: "Archive Rack C3",
        verifiedSampleAt: "Today, 06:16 AM",
        verifiedSampleBy: "Marcus Chen, MLS",
        rejectionReason: "",
        rejectionNotes: "",
        recollectCount: 0,
        assignedTech: "Marcus Chen, MLS",
        analyzer: "Cobas c503 Chemistry Analyzer",
        qcPassed: true,
        resultValue: "148 mg/dL",
        resultUnit: "mg/dL",
        refRange: "70 - 99 mg/dL (Fasting)",
        resultFlag: "High",
        isCritical: false,
        criticalAcknowledged: false,
        enteredBy: "Marcus Chen, MLS",
        enteredAt: "Today, 06:42 AM",
        verifiedBy: "Dr. Hannah Sterling, MD",
        verifiedAt: "Today, 06:58 AM",
        publishedAt: "Today, 06:58 AM",
        timeline: [
          { at: "Today, 05:30 AM", actor: "Dr. Rajesh Mehta, MD", event: "Ordered Fasting Plasma Glucose (IPD)" },
          { at: "Today, 06:00 AM", actor: "Sarah Johnson, RN", event: "Collected sample (BC-1009-IPD)" },
          { at: "Today, 06:08 AM", actor: "Sarah Johnson, RN", event: "Handover Sent to Lab" },
          { at: "Today, 06:16 AM", actor: "Marcus Chen, MLS", event: "Received & Accepted -> Processing" },
          { at: "Today, 06:42 AM", actor: "Marcus Chen, MLS", event: "Result Entered: 148 mg/dL (High)" },
          { at: "Today, 06:58 AM", actor: "Dr. Hannah Sterling, MD", event: "Verified & Report Published -> Available in Doctor & Nurse Portals" }
        ]
      }
    ];
  },

  initSync() {
    if (this._syncStarted) return;
    this._syncStarted = true;
    this.get();

    // Cross-tab instant synchronization within same browser origin
    window.addEventListener("storage", (e) => {
      if (e.key === this.STORAGE_KEY) {
        this._emitChange();
      }
    });

    // Optional same-origin server sync for multi-device testing (silently ignored on static hosting)
    this.pullFromServer(true);
    setInterval(() => {
      if (!document.hidden) {
        this.pullFromServer(false);
      }
    }, 3500);
  },

  pullFromServer(seedIfEmpty = false) {
    if (typeof fetch !== "function" || location.protocol === "file:") return;
    fetch(this.SYNC_API, { cache: "no-store" })
      .then(r => (r.ok ? r.json() : null))
      .then(remote => {
        if (!remote) return;
        if (remote.empty && seedIfEmpty) {
          this._pushToServer(this.get());
          return;
        }
        if (Array.isArray(remote.orders) && remote.updatedAt && remote.updatedAt > this._lastUpdatedAt) {
          const local = this.get();
          if (!local.updatedAt || remote.updatedAt > local.updatedAt) {
            this._lastUpdatedAt = remote.updatedAt;
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(remote));
            this._emitChange();
          }
        }
      })
      .catch(() => {});
  },

  _pushToServer(payload) {
    if (typeof fetch !== "function" || location.protocol === "file:") return;
    fetch(this.SYNC_API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).catch(() => {});
  },

  onChange(fn) {
    if (typeof fn === "function") {
      this._listeners.push(fn);
    }
  },

  _emitChange() {
    this._listeners.forEach(fn => {
      try {
        fn(this.getOrders());
      } catch (e) {
        // ignore listener error
      }
    });
  },

  get() {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === this.SCHEMA_VERSION && Array.isArray(parsed.orders) && parsed.orders.length > 0) {
          this._lastUpdatedAt = parsed.updatedAt || 0;
          return parsed;
        }
      }
    } catch (e) {
      // fall through to seed
    }
    const seeded = {
      version: this.SCHEMA_VERSION,
      updatedAt: Date.now(),
      orders: this._defaultOrders()
    };
    this._lastUpdatedAt = seeded.updatedAt;
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(seeded));
    } catch (e) {}
    return seeded;
  },

  save(db) {
    const target = db || this.get();
    target.version = this.SCHEMA_VERSION;
    target.updatedAt = Date.now();
    this._lastUpdatedAt = target.updatedAt;
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(target));
    this._pushToServer(target);
    this._emitChange();
    return target;
  },

  resetDemoData() {
    const fresh = {
      version: this.SCHEMA_VERSION,
      updatedAt: Date.now(),
      orders: this._defaultOrders()
    };
    return this.save(fresh);
  },

  getOrders() {
    return this.get().orders || [];
  },

  getOrderById(orderId) {
    return this.getOrders().find(o => o.id === orderId) || null;
  },

  _generateBarcode(orderId, suffix = "") {
    const clean = String(orderId || "").replace(/[^A-Z0-9]/gi, "").slice(-4) || String(Math.floor(1000 + Math.random() * 9000));
    return `BC-${clean}${suffix ? "-" + suffix : ""}`;
  },

  // -------------------------------------------------------------------------
  // STEP 1: DOCTOR CREATES LAB TEST ORDER (IPD -> Nurse | OPD -> Lab Tech)
  // -------------------------------------------------------------------------
  createDoctorOrder({
    patientId,
    patientName,
    patientDob = "1985-04-18",
    age = 41,
    gender = "Female",
    mrn = "",
    careSetting = "IPD",
    wardOrClinic = "",
    orderedBy = "Dr. Sarah Bennett, MD",
    testName = "Complete Blood Count (CBC)",
    testCategory = "Hematology",
    sampleType = "Whole Blood (EDTA)",
    tubeType = "Lavender Top EDTA (3mL)",
    fastingRequired = false,
    priority = "Routine",
    clinicalNotes = "",
    facility = "City General Hospital",
    allergies = "None Known",
    diagnosis = "Clinical Evaluation"
  }) {
    const db = this.get();
    const isIpd = String(careSetting).toUpperCase() === "IPD";
    const num = 1010 + db.orders.length;
    const id = `ORD-SH-${num}`;
    const resolvedPatientId = patientId || `PT-${num}`;
    const resolvedMrn = mrn || `MRN-${resolvedPatientId}`;
    const barcode = this._generateBarcode(id, isIpd ? "IPD" : "OPD");
    const ts = this._shortTime();

    const newOrder = {
      id,
      patientId: resolvedPatientId,
      patientName: patientName || "Patient",
      patientDob,
      age,
      gender,
      mrn: resolvedMrn,
      careSetting: isIpd ? "IPD" : "OPD",
      wardOrClinic: wardOrClinic || (isIpd ? "Ward 2 · Bed 210-A" : "OPD Walk-In Phlebotomy"),
      allergies,
      diagnosis,
      facility,
      orderedBy,
      orderedAt: ts,
      authorizationType: "Existing Doctor Order",
      authorizationStatus: "Authorized",
      testName,
      testCategory,
      sampleType,
      tubeType,
      fastingRequired: Boolean(fastingRequired),
      clinicalNotes,
      priority,
      assignedCollector: isIpd ? "Nurse" : "Lab Technician",
      barcode,
      orderStatus: "Pending Collection",
      sampleStatus: "Not Collected",
      identityVerified: false,
      verifiedIdentifiers: [],
      collectionSite: "",
      collectedVolume: "",
      collectedBy: "",
      collectedAt: "",
      transportMethod: isIpd ? "" : "Direct Lab Phlebotomy",
      canisterCode: "",
      tempCondition: "Ambient (20-25°C)",
      sentToLabAt: "",
      sentToLabBy: "",
      receivedAt: "",
      receivedBy: "",
      storageLocation: "",
      verifiedSampleAt: "",
      verifiedSampleBy: "",
      rejectionReason: "",
      rejectionNotes: "",
      recollectCount: 0,
      assignedTech: "",
      analyzer: "",
      qcPassed: false,
      resultValue: "",
      resultUnit: "",
      refRange: "Refer to CAP standard interval",
      resultFlag: "",
      isCritical: false,
      criticalAcknowledged: false,
      doctorNotifiedAt: "",
      doctorNotifiedBy: "",
      doctorNotificationNote: "",
      enteredBy: "",
      enteredAt: "",
      verifiedBy: "",
      verifiedAt: "",
      publishedAt: "",
      timeline: [
        {
          at: ts,
          actor: orderedBy,
          event: `Order Status: Ordered -> Pending Collection (${isIpd ? "IPD Ward -> Nurse Collection Task" : "OPD Walk-in -> Lab Pending Collection Queue"})`
        }
      ]
    };

    db.orders.unshift(newOrder);
    this.save(db);
    return { ok: true, order: newOrder };
  },

  // -------------------------------------------------------------------------
  // BRANCH 2: STANDING PROTOCOL -> INITIATE PROTOCOL-BASED ORDER (NURSE)
  // -------------------------------------------------------------------------
  initiateProtocolOrder(patient = {}, protocolId, nurseName = "Sarah Johnson, RN") {
    const proto = this.STANDING_PROTOCOLS.find(p => p.id === protocolId) || this.STANDING_PROTOCOLS[0];
    const db = this.get();
    const num = 1010 + db.orders.length;
    const id = `ORD-SH-${num}`;
    const resolvedPatientId = patient.id || patient.patientId || `PT-${num}`;
    const resolvedMrn = patient.mrn || `MRN-${resolvedPatientId}`;
    const barcode = this._generateBarcode(id, "PRT");
    const ts = this._shortTime();

    const newOrder = {
      id,
      patientId: resolvedPatientId,
      patientName: patient.name || patient.patientName || "Rahul Sharma",
      patientDob: patient.dob || patient.patientDob || "1978-05-14",
      age: patient.age || 48,
      gender: patient.gender || "Male",
      mrn: resolvedMrn,
      careSetting: "IPD",
      wardOrClinic: patient.room || patient.wardOrClinic || "Ward 2 · Bed 204-A",
      allergies: patient.allergies || "None Known",
      diagnosis: patient.condition || patient.diagnosis || "Protocol-Initiated Assessment",
      facility: patient.hospital || patient.facility || "City General Hospital",
      orderedBy: `${nurseName} (Standing Protocol)`,
      orderedAt: ts,
      authorizationType: "Standing Protocol",
      authorizationStatus: "Authorized",
      protocolId: proto.id,
      protocolName: proto.name,
      testName: proto.name,
      testCategory: proto.category,
      sampleType: proto.sampleType,
      tubeType: proto.tubeType,
      fastingRequired: proto.fastingRequired,
      clinicalNotes: proto.clinicalNotes,
      priority: proto.priority,
      assignedCollector: "Nurse",
      barcode,
      orderStatus: "Pending Collection",
      sampleStatus: "Not Collected",
      identityVerified: false,
      verifiedIdentifiers: [],
      collectionSite: "",
      collectedVolume: "",
      collectedBy: "",
      collectedAt: "",
      transportMethod: "",
      canisterCode: "",
      tempCondition: "Ambient (20-25°C)",
      sentToLabAt: "",
      sentToLabBy: "",
      receivedAt: "",
      receivedBy: "",
      storageLocation: "",
      verifiedSampleAt: "",
      verifiedSampleBy: "",
      rejectionReason: "",
      rejectionNotes: "",
      recollectCount: 0,
      assignedTech: "",
      analyzer: "",
      qcPassed: false,
      resultValue: "",
      resultUnit: "",
      refRange: "Refer to CAP standard interval",
      resultFlag: "",
      isCritical: false,
      criticalAcknowledged: false,
      doctorNotifiedAt: "",
      doctorNotifiedBy: "",
      doctorNotificationNote: "",
      enteredBy: "",
      enteredAt: "",
      verifiedBy: "",
      verifiedAt: "",
      publishedAt: "",
      timeline: [
        {
          at: ts,
          actor: nurseName,
          event: `Standing Protocol Initiated (${proto.id}: ${proto.name}) -> Authorized & Ready to Collect Specimen`
        }
      ]
    };

    db.orders.unshift(newOrder);
    this.save(db);
    return { ok: true, order: newOrder };
  },

  // -------------------------------------------------------------------------
  // BRANCH 3: NO AUTHORIZATION -> REQUEST DOCTOR ORDER -> DOCTOR APPROVES
  // -------------------------------------------------------------------------
  requestDoctorOrder(patient = {}, {
    testName = "Serum Electrolytes (Na+/K+/Cl-)",
    testCategory = "Clinical Chemistry",
    sampleType = "Serum (Gold Top SST)",
    tubeType = "Gold Top SST (5mL)",
    priority = "Urgent",
    clinicalIndication = "New-onset clinical symptoms observed during nursing round.",
    nurseName = "Sarah Johnson, RN",
    doctorName = "Dr. Rajesh Mehta, MD"
  } = {}) {
    const db = this.get();
    const num = 1010 + db.orders.length;
    const id = `ORD-SH-${num}`;
    const resolvedPatientId = patient.id || patient.patientId || `PT-${num}`;
    const resolvedMrn = patient.mrn || `MRN-${resolvedPatientId}`;
    const barcode = this._generateBarcode(id, "REQ");
    const ts = this._shortTime();

    const newOrder = {
      id,
      patientId: resolvedPatientId,
      patientName: patient.name || patient.patientName || "Rahul Sharma",
      patientDob: patient.dob || patient.patientDob || "1978-05-14",
      age: patient.age || 48,
      gender: patient.gender || "Male",
      mrn: resolvedMrn,
      careSetting: "IPD",
      wardOrClinic: patient.room || patient.wardOrClinic || "Ward 2 · Bed 204-A",
      allergies: patient.allergies || "None Known",
      diagnosis: patient.condition || patient.diagnosis || "Nursing Escalation Request",
      facility: patient.hospital || patient.facility || "City General Hospital",
      orderedBy: doctorName,
      orderedAt: ts,
      authorizationType: "Doctor Order Request",
      authorizationStatus: "Awaiting Doctor Approval",
      requestedBy: nurseName,
      testName,
      testCategory,
      sampleType,
      tubeType,
      fastingRequired: false,
      clinicalNotes: clinicalIndication,
      priority,
      assignedCollector: "Nurse",
      barcode,
      orderStatus: "Ordered",
      sampleStatus: "Not Collected",
      identityVerified: false,
      verifiedIdentifiers: [],
      collectionSite: "",
      collectedVolume: "",
      collectedBy: "",
      collectedAt: "",
      transportMethod: "",
      canisterCode: "",
      tempCondition: "Ambient (20-25°C)",
      sentToLabAt: "",
      sentToLabBy: "",
      receivedAt: "",
      receivedBy: "",
      storageLocation: "",
      verifiedSampleAt: "",
      verifiedSampleBy: "",
      rejectionReason: "",
      rejectionNotes: "",
      recollectCount: 0,
      assignedTech: "",
      analyzer: "",
      qcPassed: false,
      resultValue: "",
      resultUnit: "",
      refRange: "Refer to CAP standard interval",
      resultFlag: "",
      isCritical: false,
      criticalAcknowledged: false,
      doctorNotifiedAt: "",
      doctorNotifiedBy: "",
      doctorNotificationNote: "",
      enteredBy: "",
      enteredAt: "",
      verifiedBy: "",
      verifiedAt: "",
      publishedAt: "",
      timeline: [
        {
          at: ts,
          actor: nurseName,
          event: `No Authorization -> Requested Doctor Order from ${doctorName}: ${testName} (${clinicalIndication})`
        }
      ]
    };

    db.orders.unshift(newOrder);
    this.save(db);
    return { ok: true, order: newOrder };
  },

  doctorApproveOrderRequest(orderId, { doctorName = "Dr. Rajesh Mehta, MD" } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    const ts = this._shortTime();
    ord.orderedBy = doctorName;
    ord.authorizationStatus = "Authorized";
    ord.authorizationType = "Doctor Approved Order";
    ord.orderStatus = "Pending Collection";
    ord.barcode = this._generateBarcode(ord.id, "IPD");
    ord.timeline.push({
      at: ts,
      actor: doctorName,
      event: `Doctor Approved & Placed Order (${ord.id}) -> Authorized & Ready for Collect Specimen`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  nurseNotifyDoctorOfResult(orderId, {
    nurseName = "Sarah Johnson, RN",
    channel = "Direct Physician Call / Read-Back",
    note = "Reviewed published lab report and notified ordering physician."
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    const ts = this._shortTime();
    ord.doctorNotifiedAt = ts;
    ord.doctorNotifiedBy = nurseName;
    ord.doctorNotificationNote = `${channel}: ${note}`;
    if (ord.isCritical) ord.criticalAcknowledged = true;
    ord.timeline.push({
      at: ts,
      actor: nurseName,
      event: `Reviewed Result & Notified Doctor (${ord.orderedBy}) via ${channel}: ${note}`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // FLOW A (IPD): NURSE VERIFIES IDENTITY, BARCODES & COLLECTS SAMPLE
  // -------------------------------------------------------------------------
  nurseVerifyAndCollect(orderId, {
    nurseName = "Sarah Johnson, RN",
    dobVerified = true,
    mrnVerified = true,
    site = "Right median cubital vein",
    volume = "5.0 mL",
    fastingChecked = true
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (ord.authorizationStatus === "Awaiting Doctor Approval") {
      return { ok: false, error: "Order is not yet authorized. Wait for Doctor Approval before collecting specimen." };
    }
    if (!dobVerified || !mrnVerified) {
      return { ok: false, error: "Both patient identifiers (Full Name/MRN and Date of Birth) must be verified before collection." };
    }
    if (ord.fastingRequired && !fastingChecked) {
      return { ok: false, error: "Fasting status must be confirmed prior to drawing this specimen." };
    }

    const ts = this._shortTime();
    if (!ord.barcode || ord.sampleStatus === "Recollection Required" || ord.sampleStatus === "Rejected") {
      ord.rejectedBarcodes = ord.rejectedBarcodes || [];
      if (ord.barcode && !ord.rejectedBarcodes.includes(ord.barcode)) ord.rejectedBarcodes.push(ord.barcode);
      ord.barcode = this._generateBarcode(ord.id, ord.recollectCount ? `R${ord.recollectCount}` : "IPD");
    }
    ord.identityVerified = true;
    ord.verifiedIdentifiers = ["Full Name", "Date of Birth", "MRN Wristband"];
    ord.collectionSite = site;
    ord.collectedVolume = volume;
    ord.collectedBy = nurseName;
    ord.collectedAt = ts;
    ord.orderStatus = "Collected";
    ord.sampleStatus = "Collected";
    ord.rejectionReason = "";
    ord.rejectionNotes = "";
    ord.timeline.push({
      at: ts,
      actor: nurseName,
      event: `2-ID verified (${ord.mrn}), barcode ${ord.barcode} generated/scanned, sample collected (${site}, ${volume}) -> Order: Collected | Sample: Collected`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // FLOW A (IPD): NURSE HANDOVER -> SEND SAMPLE TO LABORATORY
  // -------------------------------------------------------------------------
  nurseHandoverSendToLab(orderId, {
    nurseName = "Sarah Johnson, RN",
    transportMethod = "Pneumatic Tube Station #3",
    canisterCode = "",
    tempCondition = "Ambient (20-25°C)",
    notes = ""
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (ord.orderStatus !== "Collected") {
      return { ok: false, error: "Sample must be in Collected status before Lab Handover." };
    }

    const ts = this._shortTime();
    ord.transportMethod = transportMethod;
    ord.canisterCode = canisterCode || `CAN-${ord.id.replace("ORD-SH-", "")}`;
    ord.tempCondition = tempCondition;
    ord.sentToLabAt = ts;
    ord.sentToLabBy = nurseName;
    ord.orderStatus = "In Transit";
    ord.sampleStatus = "Sent to Lab";
    ord.timeline.push({
      at: ts,
      actor: nurseName,
      event: `Handover dispatched to Laboratory via ${transportMethod} (${ord.canisterCode}) -> Order: In Transit | Sample: Sent to Lab (Now visible in Lab Receiving Queue)`
    });
    if (notes) {
      ord.timeline.push({ at: ts, actor: nurseName, event: `Handover Note: ${notes}` });
    }
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // FLOW B (OPD): LAB TECHNICIAN DIRECT COLLECTION -> DIRECT TO PROCESSING!
  // -------------------------------------------------------------------------
  labCollectOpdSample(orderId, {
    techName = "Elena Morales, PBT",
    dobVerified = true,
    mrnVerified = true,
    consentVerified = true,
    fastingChecked = true,
    specimenConfirmed = true,
    site = "Right median cubital vein",
    volume = "5.0 mL",
    analyzer = "Cobas c503 / Sysmex XN-1000"
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (!dobVerified || !mrnVerified) {
      return { ok: false, error: "Patient identity verification (Name + DOB/MRN) is required." };
    }
    if (!consentVerified || ord.consentStatus === "Denied") {
      return { ok: false, error: "Patient consent verification is required before specimen collection." };
    }
    if (ord.fastingRequired && !fastingChecked) {
      return { ok: false, error: "Fasting status verification is required prior to drawing this specimen." };
    }
    if (!specimenConfirmed) {
      return { ok: false, error: "Confirm specimen eligibility and tube selection before collection." };
    }

    const ts = this._shortTime();
    if (!ord.barcode || ord.sampleStatus === "Recollection Required" || ord.sampleStatus === "Rejected") {
      ord.rejectedBarcodes = ord.rejectedBarcodes || [];
      if (ord.barcode && !ord.rejectedBarcodes.includes(ord.barcode)) ord.rejectedBarcodes.push(ord.barcode);
      ord.barcode = this._generateBarcode(ord.id, ord.recollectCount ? `OR${ord.recollectCount}` : "OPD");
    }
    ord.identityVerified = true;
    ord.consentVerified = true;
    ord.verifiedIdentifiers = ["Full Name", "Date of Birth", "Photo ID / MRN"];
    ord.collectionSite = site;
    ord.collectedVolume = volume;
    ord.collectedBy = techName;
    ord.collectedAt = ts;
    ord.receivedBy = techName;
    ord.receivedAt = ts;
    ord.storageLocation = "Direct Lab Collection Bench";
    ord.assignedTech = techName;
    ord.analyzer = analyzer;
    ord.rejectionReason = "";
    ord.rejectionNotes = "";
    // OPD Flow: Collect Sample -> Generate Barcode -> Verify Specimen -> Processing (no duplicate Receive step)
    ord.sampleStatus = "Collected";
    ord.orderStatus = "Received";
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `OPD sample collected & barcoded (${ord.barcode}, ${site}) -> Queued directly for Specimen Verification (no duplicate intake receipt required)`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // FLOW A (IPD): LAB TECHNICIAN RECEIVES SAMPLE AT LAB RECEIVING QUEUE
  // -------------------------------------------------------------------------
  labReceiveSample(orderId, {
    techName = "Elena Morales, PBT",
    storageLocation = "Central Intake Rack R1"
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (ord.sampleStatus === "Rejected" || ord.sampleStatus === "Recollection Required") {
      return { ok: false, error: `This action is not available because the sample has already been rejected (${ord.rejectionReason || "sample issue"}). Please collect a new replacement sample first.` };
    }
    if (ord.orderStatus === "Received" || ord.sampleStatus === "Received" || ord.orderStatus === "Processing") {
      return { ok: false, error: `Sample ${ord.barcode} has already been received (${ord.orderStatus}). Continue to sample verification or testing.` };
    }
    if (ord.orderStatus !== "In Transit" && ord.sampleStatus !== "Sent to Lab") {
      return { ok: false, error: "Only samples sent by a nurse and currently in transit can be received here." };
    }

    const ts = this._shortTime();
    ord.receivedAt = ts;
    ord.receivedBy = techName;
    ord.storageLocation = storageLocation;
    ord.orderStatus = "Received";
    ord.sampleStatus = "Received";
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `Sample scanned & received at Laboratory Intake (${storageLocation}) -> Awaiting Sample Verification`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // LAB SAMPLE VERIFICATION: ACCEPT (-> PROCESSING) OR REJECT (-> RECOLLECTION)
  // -------------------------------------------------------------------------
  labVerifySample(orderId, {
    techName = "Marcus Chen, MLS",
    decision = "Accept",
    patientConfirmed = true,
    specimenConfirmed = true,
    rejectionReason = "",
    rejectionNotes = "",
    requireRecollection = true,
    analyzer = "Cobas c503 / Sysmex XN-1000"
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (ord.sampleStatus === "Rejected" || ord.sampleStatus === "Recollection Required") {
      return { ok: false, error: `This action is not available because the sample (${ord.barcode}) has already been rejected (${ord.rejectionReason || "sample issue"}). Collect a replacement sample first.` };
    }
    if (decision === "Accept" && (!patientConfirmed || !specimenConfirmed)) {
      return { ok: false, error: "Please confirm both patient identity and sample condition before accepting." };
    }

    const ts = this._shortTime();
    ord.verifiedSampleAt = ts;
    ord.verifiedSampleBy = techName;

    if (decision === "Accept") {
      ord.sampleStatus = "Accepted";
      ord.orderStatus = "Processing";
      ord.assignedTech = techName;
      ord.analyzer = analyzer;
      ord.qcPassed = false;
      ord.rejectionReason = "";
      ord.rejectionNotes = "";
      ord.timeline.push({
        at: ts,
        actor: techName,
        event: `Sample Verified & Accepted (${ord.sampleType}) -> Moved to Test Processing (${analyzer})`
      });
    } else {
      const reason = rejectionReason || "Specimen Integrity Issue";
      ord.recollectCount = (ord.recollectCount || 0) + 1;
      ord.rejectionReason = reason;
      ord.rejectionNotes = rejectionNotes || `Rejected by ${techName}: ${reason}`;
      ord.collectedBy = "";
      ord.collectedAt = "";
      ord.sentToLabAt = "";
      ord.sentToLabBy = "";
      ord.receivedAt = "";
      ord.receivedBy = "";
      if (requireRecollection) {
        ord.sampleStatus = "Recollection Required";
        ord.orderStatus = "Pending Collection";
        ord.timeline.push({
          at: ts,
          actor: techName,
          event: `Sample REJECTED (${reason}) -> Status: Recollection Required (Returned to ${ord.assignedCollector} Collection Queue)`
        });
      } else {
        ord.sampleStatus = "Rejected";
        ord.orderStatus = "Pending Collection";
        ord.timeline.push({
          at: ts,
          actor: techName,
          event: `Sample REJECTED (${reason}) -> ${ord.rejectionNotes}`
        });
      }
    }

    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // LAB TEST PROCESSING & RESULT ENTRY
  // -------------------------------------------------------------------------
  labUpdateProcessing(orderId, { techName = "Marcus Chen, MLS", analyzer = "Cobas c503 Chemistry Analyzer", qcPassed = true } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    const ts = this._shortTime();
    ord.assignedTech = techName;
    ord.analyzer = analyzer;
    ord.qcPassed = Boolean(qcPassed);
    ord.orderStatus = "Processing";
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `Analyzer run started (${analyzer}, QC ${qcPassed ? "Passed" : "Pending"})`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  labEnterResult(orderId, {
    techName = "Marcus Chen, MLS",
    resultValue = "",
    resultUnit = "",
    refRange = "",
    resultFlag = "",
    clinicalNotes = "",
    qcPassed = null,
    submitForVerification = true,
    analytes = null
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (ord.sampleStatus === "Rejected" || ord.sampleStatus === "Recollection Required") {
      return { ok: false, error: "This action is not available because the sample has already been rejected. Collect a new replacement sample first." };
    }
    if (typeof qcPassed === "boolean") {
      ord.qcPassed = qcPassed;
    }

    let computedSummary = String(resultValue || "").trim();
    let computedFlag = resultFlag || "";

    if (Array.isArray(analytes) && analytes.length > 0) {
      const cleanAnalytes = analytes.map(a => ({ ...a, value: String(a.value == null ? "" : a.value).trim() }));
      const invalidNum = cleanAnalytes.filter(a => a.value !== "" && a.mode !== "qualitative" && Number.isNaN(Number(a.value)));
      if (invalidNum.length > 0) {
        return { ok: false, error: `Please enter a valid number for: ${invalidNum.map(a => a.name).join(", ")}.` };
      }
      const missing = cleanAnalytes.filter(a => a.value === "");
      if (submitForVerification && missing.length > 0) {
        return { ok: false, error: `Please enter values for all required tests (${missing.map(a => a.name).join(", ")}) or click Save Draft.` };
      }
      if (!submitForVerification && cleanAnalytes.every(a => a.value === "")) {
        return { ok: false, error: "Enter at least one test result before saving a draft." };
      }
      ord.analytes = cleanAnalytes;
      const nonEmpty = cleanAnalytes.filter(a => a.value !== "");
      computedSummary = nonEmpty.map(a => `${a.name}: ${a.value}${a.unit ? " " + a.unit : ""}`).join(" | ");
      const flags = cleanAnalytes.map(a => String(a.flag || "")).filter(Boolean);
      if (flags.some(f => f.toUpperCase().includes("CRITICAL HIGH"))) computedFlag = "Critical High";
      else if (flags.some(f => f.toUpperCase().includes("CRITICAL LOW"))) computedFlag = "Critical Low";
      else if (flags.some(f => f.toUpperCase().includes("CRITICAL"))) computedFlag = "Critical High";
      else if (flags.some(f => f.toUpperCase().includes("HIGH"))) computedFlag = "High";
      else if (flags.some(f => f.toUpperCase().includes("LOW"))) computedFlag = "Low";
      else if (flags.some(f => f.toUpperCase().includes("ABNORMAL"))) computedFlag = "Abnormal";
      else if (nonEmpty.length === cleanAnalytes.length && nonEmpty.every(a => String(a.flag || "").toLowerCase() === "normal")) computedFlag = "Normal";
      else computedFlag = computedFlag || "Pending";
    } else {
      if (!computedSummary) {
        return { ok: false, error: "Please enter a test result." };
      }
    }

    if (submitForVerification && !ord.qcPassed) {
      return { ok: false, error: "Quality Control (QC) must pass before submitting results for review." };
    }

    const ts = this._shortTime();
    ord.resultValue = computedSummary;
    if (resultUnit && !ord.resultUnit) ord.resultUnit = resultUnit;
    if (refRange) ord.refRange = refRange;
    if (clinicalNotes !== undefined) ord.resultNotes = clinicalNotes;
    ord.resultFlag = computedFlag || "Pending";
    ord.isCritical = String(ord.resultFlag).toLowerCase().includes("critical");
    ord.enteredBy = techName;
    ord.enteredAt = ts;
    ord.orderStatus = submitForVerification ? "Awaiting Verification" : "Result Entered";
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `${submitForVerification ? "Submitted Results for Review" : "Saved Result Draft"}: ${ord.resultValue} [${ord.resultFlag}]${clinicalNotes ? " · " + clinicalNotes : ""}`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  labSubmitForVerification(orderId, { techName = "Marcus Chen, MLS" } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (!ord.qcPassed) {
      return { ok: false, error: "Quality Control (QC) clearance must pass before submitting for Pathologist verification." };
    }
    const ts = this._shortTime();
    ord.orderStatus = "Awaiting Verification";
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `Submitted Result (${ord.resultValue}) -> Awaiting Verification by Pathologist`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // AUTHORIZED VERIFICATION & REPORT PUBLICATION -> DOCTOR & NURSE PORTALS
  // -------------------------------------------------------------------------
  labVerifyResult(orderId, {
    verifierName = "Dr. Hannah Sterling, MD",
    action = "verify_publish", // "verify" | "publish" | "verify_publish" | "return"
    returnNotes = "",
    attestConfirmed = false,
    canVerify = true
  } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    if (!canVerify) {
      return { ok: false, error: "Only an authorized Pathologist can verify or publish diagnostic results." };
    }
    if (action !== "return") {
      if (!ord.qcPassed) {
        return { ok: false, error: "Quality Control (QC) is not passed. Result cannot be verified or published." };
      }
      if (!attestConfirmed) {
        return { ok: false, error: "Confirm Pathologist verification attestation before signing off." };
      }
    }

    const ts = this._shortTime();
    if (action === "return") {
      ord.orderStatus = "Processing";
      ord.timeline.push({
        at: ts,
        actor: verifierName,
        event: `Returned for Repeat Analysis: ${returnNotes || "Pathologist requested verification re-run"}`
      });
    } else if (action === "verify") {
      ord.verifiedBy = verifierName;
      ord.verifiedAt = ts;
      ord.orderStatus = "Verified";
      ord.timeline.push({
        at: ts,
        actor: verifierName,
        event: `Result Verified by ${verifierName} -> Ready to Publish`
      });
    } else {
      ord.verifiedBy = ord.verifiedBy || verifierName;
      ord.verifiedAt = ord.verifiedAt || ts;
      ord.publishedAt = ts;
      ord.orderStatus = "Published";
      ord.timeline.push({
        at: ts,
        actor: verifierName,
        event: `Report Verified & Published -> Immediately visible in Doctor Portal & Nurse Lab Results`
      });
    }

    this.save(db);
    return { ok: true, order: ord };
  },

  labAcknowledgeCritical(orderId, { techName = "Dr. Hannah Sterling, MD", notifiedDoctor = "Attending Physician", notes = "" } = {}) {
    const db = this.get();
    const ord = db.orders.find(o => o.id === orderId);
    if (!ord) return { ok: false, error: "Order not found." };
    const ts = this._shortTime();
    ord.criticalAcknowledged = true;
    ord.timeline.push({
      at: ts,
      actor: techName,
      event: `Critical Value Callback Logged with ${notifiedDoctor}${notes ? ": " + notes : ""}`
    });
    this.save(db);
    return { ok: true, order: ord };
  },

  // -------------------------------------------------------------------------
  // SHARED UI & BARCODE RENDERING HELPERS
  // -------------------------------------------------------------------------
  getOrderStatusMeta(status) {
    const map = {
      "Ordered": { bg: "#F3F4F6", fg: "#374151", border: "#D1D5DB" },
      "Pending Collection": { bg: "#FEF3C7", fg: "#92400E", border: "#FDE68A" },
      "Collected": { bg: "#E0F2FE", fg: "#075985", border: "#BAE6FD" },
      "In Transit": { bg: "#EDE9FE", fg: "#5B21B6", border: "#DDD6FE" },
      "Received": { bg: "#DBEAFE", fg: "#1E40AF", border: "#BFDBFE" },
      "Processing": { bg: "#E0E7FF", fg: "#3730A3", border: "#C7D2FE" },
      "Result Entered": { bg: "#FCE7F3", fg: "#9D174D", border: "#FBCFE8" },
      "Awaiting Verification": { bg: "#FEF3C7", fg: "#9A3412", border: "#FED7AA" },
      "Verified": { bg: "#DCFCE7", fg: "#166534", border: "#BBF7D0" },
      "Published": { bg: "#DCFCE7", fg: "#15803D", border: "#86EFAC" }
    };
    return map[status] || { bg: "#F3F4F6", fg: "#374151", border: "#E5E7EB" };
  },

  getSampleStatusMeta(status) {
    const map = {
      "Not Collected": { bg: "#F3F4F6", fg: "#4B5563", border: "#D1D5DB" },
      "Collected": { bg: "#E0F2FE", fg: "#0369A1", border: "#BAE6FD" },
      "Sent to Lab": { bg: "#EDE9FE", fg: "#5B21B6", border: "#DDD6FE" },
      "Received": { bg: "#DBEAFE", fg: "#1D4ED8", border: "#BFDBFE" },
      "Accepted": { bg: "#DCFCE7", fg: "#166534", border: "#BBF7D0" },
      "Rejected": { bg: "#FEE2E2", fg: "#991B1B", border: "#FECACA" },
      "Recollection Required": { bg: "#FEE2E2", fg: "#B91C1C", border: "#FCA5A5" }
    };
    return map[status] || { bg: "#F3F4F6", fg: "#374151", border: "#E5E7EB" };
  },

  renderStatusPill(status, type = "order") {
    const meta = type === "sample" ? this.getSampleStatusMeta(status) : this.getOrderStatusMeta(status);
    return `<span style="display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; background:${meta.bg}; color:${meta.fg}; border:1px solid ${meta.border}; white-space:nowrap;">${this.esc(status)}</span>`;
  },

  renderBarcodeSvg(code, height = 44) {
    const str = String(code || "BC-0000");
    let x = 4;
    const bars = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      const w1 = (c % 3) + 1;
      const g1 = ((c >> 2) % 2) + 1;
      const w2 = ((c >> 3) % 2) + 1;
      const g2 = ((c >> 4) % 2) + 1;
      bars.push(`<rect x="${x}" y="2" width="${w1}" height="${height - 4}" fill="#111827"/>`);
      x += w1 + g1;
      bars.push(`<rect x="${x}" y="2" width="${w2}" height="${height - 4}" fill="#111827"/>`);
      x += w2 + g2;
    }
    const width = Math.max(150, x + 4);
    return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" style="max-width:220px; display:block; margin:0 auto; background:#FFFFFF;">${bars.join("")}</svg>`;
  },

  renderQrSvg(payload, size = 56) {
    const text = String(payload || "MEDORA");
    const cells = 11;
    let rects = "";
    const cellSize = size / cells;
    let hash = 7;
    for (let i = 0; i < text.length; i++) {
      hash = (hash * 31 + text.charCodeAt(i)) & 0x7fffffff;
    }
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const corner = (r < 3 && c < 3) || (r < 3 && c >= cells - 3) || (r >= cells - 3 && c < 3);
        const bit = corner ? (r === 1 && c === 1 ? false : true) : (((hash >> ((r * cells + c) % 24)) + r * 3 + c * 5) % 2 === 0);
        if (bit) {
          rects += `<rect x="${(c * cellSize).toFixed(2)}" y="${(r * cellSize).toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" fill="#111827"/>`;
        }
      }
    }
    return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="display:block; background:#FFFFFF;">${rects}</svg>`;
  },

  renderPipelineBar(order) {
    const idx = Math.max(0, this.ORDER_STATUSES.indexOf(order.orderStatus));
    const steps = order.careSetting === "OPD"
      ? ["Ordered", "Pending Collection", "Processing", "Result Entered", "Awaiting Verification", "Verified", "Published"]
      : ["Ordered", "Pending Collection", "Collected", "In Transit", "Received", "Processing", "Result Entered", "Awaiting Verification", "Verified", "Published"];
    return `
      <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
        ${steps.map(st => {
          const stIdx = this.ORDER_STATUSES.indexOf(st);
          const done = stIdx <= idx;
          const current = st === order.orderStatus;
          return `<span style="font-size:10.5px; padding:3px 7px; border-radius:6px; font-weight:${current ? "700" : "500"}; background:${current ? "#111827" : (done ? "#DCFCE7" : "#F3F4F6")}; color:${current ? "#FFFFFF" : (done ? "#166534" : "#6B7280")}; border:1px solid ${current ? "#111827" : (done ? "#BBF7D0" : "#E5E7EB")};">${done && !current ? "✓ " : ""}${this.esc(st)}</span>`;
        }).join("")}
      </div>
    `;
  },

  resolveAnalytesForOrder(ord, catalogue = []) {
    if (ord && Array.isArray(ord.analytes) && ord.analytes.length > 0) {
      return ord.analytes.map(a => ({ ...a }));
    }
    const name = String((ord && ord.testName) || "").toLowerCase();
    const cats = Array.isArray(catalogue) ? catalogue : [];
    const matched = [];
    const addFromCat = (cat) => {
      if (!cat || !Array.isArray(cat.analytes)) return;
      cat.analytes.forEach(a => {
        if (!matched.some(m => m.name === a.name)) {
          matched.push({
            catTestId: cat.id,
            name: a.name,
            value: "",
            unit: a.unit || "",
            refRange: `${a.refMin} – ${a.refMax}`,
            refMin: a.refMin,
            refMax: a.refMax,
            critLow: a.critLow,
            critHigh: a.critHigh,
            previous: "—",
            flag: "Pending",
            mode: "numeric"
          });
        }
      });
    };

    if (name.includes("basic metabolic") || name.includes("bmp")) {
      addFromCat(cats.find(c => c.id === "CAT-01"));
    }
    if (name.includes("cbc") || name.includes("complete blood")) {
      addFromCat(cats.find(c => c.id === "CAT-03"));
    }
    if (name.includes("thyroid") || name.includes("tsh")) {
      addFromCat(cats.find(c => c.id === "CAT-05"));
    }
    if (name.includes("hba1c") || name.includes("glucose")) {
      addFromCat(cats.find(c => c.id === "CAT-04"));
    }
    if (name.includes("lipid") || name.includes("cholesterol")) {
      addFromCat(cats.find(c => c.id === "CAT-06"));
    }
    if (name.includes("troponin")) {
      addFromCat(cats.find(c => c.id === "CAT-02"));
    }
    if (name.includes("potassium") && name.includes("creatinine") && matched.length === 0) {
      const cat1 = cats.find(c => c.id === "CAT-01");
      if (cat1) {
        cat1.analytes.filter(a => a.name.includes("Potassium") || a.name.includes("Creatinine")).forEach(a => {
          matched.push({
            catTestId: cat1.id,
            name: a.name,
            value: "",
            unit: a.unit || "",
            refRange: `${a.refMin} – ${a.refMax}`,
            refMin: a.refMin,
            refMax: a.refMax,
            critLow: a.critLow,
            critHigh: a.critHigh,
            previous: "—",
            flag: "Pending",
            mode: "numeric"
          });
        });
      }
    }
    if (name.includes("magnesium") && !matched.some(m => m.name.toLowerCase().includes("magnesium"))) {
      matched.push({
        catTestId: "CAT-01",
        name: "Serum Magnesium (Mg2+)",
        value: "",
        unit: "mg/dL",
        refRange: "1.7 – 2.4",
        refMin: 1.7,
        refMax: 2.4,
        critLow: 1.0,
        critHigh: 4.5,
        previous: "—",
        flag: "Pending",
        mode: "numeric"
      });
    }
    if (name.includes("renal") && !matched.some(m => m.name.toLowerCase().includes("creatinine"))) {
      const cat1 = cats.find(c => c.id === "CAT-01");
      if (cat1) {
        cat1.analytes.filter(a => a.name.includes("Creatinine") || a.name.includes("Potassium") || a.name.includes("Sodium")).forEach(a => {
          if (!matched.some(m => m.name === a.name)) {
            matched.push({
              catTestId: cat1.id,
              name: a.name,
              value: "",
              unit: a.unit || "",
              refRange: `${a.refMin} – ${a.refMax}`,
              refMin: a.refMin,
              refMax: a.refMax,
              critLow: a.critLow,
              critHigh: a.critHigh,
              previous: "—",
              flag: "Pending",
              mode: "numeric"
            });
          }
        });
      }
    }
    if (matched.length === 0) {
      matched.push({
        catTestId: "",
        name: (ord && ord.testName) || "Test Result",
        value: (ord && ord.resultValue) || "",
        unit: (ord && ord.resultUnit) || "",
        refRange: (ord && ord.refRange) || "Qualitative",
        refMin: null,
        refMax: null,
        critLow: null,
        critHigh: null,
        previous: "—",
        flag: (ord && ord.resultFlag) || "Pending",
        mode: (ord && ord.refRange && /\d/.test(ord.refRange)) ? "numeric" : "qualitative"
      });
    }
    return matched;
  }
};

window.SharedLabFlow = SharedLabFlow;
SharedLabFlow.initSync();
