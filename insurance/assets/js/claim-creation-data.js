/**
 * CLAIM-CREATION-DATA.JS — Centralized Data for INS-P1-007 Claim Creation
 * Reuses patient, policy, eligibility, pre-auth, and copayment datasets.
 * Keeps generated/unsubmitted claims separate from Claims Dashboard submitted totals.
 */
const ClaimCreationData = {
  CLAIMS_KEY: "medora_ins_created_claims",

  getCompletedEpisodes() {
    const d = (off) => Utils.getRelativeDateISO(off);
    return [
      {
        visitId: "VST-2026-4102",
        admissionId: "ADM-2026-902",
        patientId: "PAT-8842",
        patientName: "Ananya Deshmukh",
        dob: "1986-09-22",
        gender: "Female",
        visitType: "Day Care",
        department: "Gynecology",
        treatingDoctor: "Dr. Meenakshi Rao",
        admissionDate: d(-2),
        serviceStartDate: d(-2),
        serviceCompletionDate: d(-1),
        dischargeDate: d(-1),
        serviceStatus: "Completed",
        insuranceProvider: "HDFC ERGO Health",
        policyId: "HE-55102934",
        recommendedClaimType: "Cashless",
        billReference: "BILL-2026-88102",
        billingDate: d(-1),
        billingStatus: "Finalized",
        billingDepartment: "Medora Inpatient & Day Care Billing",
        clinicalInfo: {
          primaryDiagnosis: "Ovarian Cyst (Benign)",
          diagnosisCode: "N83.2",
          secondaryDiagnosis: "",
          procedureName: "Laparoscopic Cystectomy (Day Care)",
          procedureCode: "GYN-LAP-204",
          serviceDate: d(-2),
          treatingDoctor: "Dr. Meenakshi Rao",
          medicalNecessitySummary: "Symptomatic benign ovarian cyst >6cm excised laparoscopically."
        },
        billingLines: [
          { lineId: "BL-4102-01", serviceId: "SRV-4102-A", date: d(-2), code: "GYN-LAP-204", description: "Laparoscopic Cystectomy Procedure", category: "Surgical Procedure", qty: 1, unitPrice: 80000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4102-02", serviceId: "SRV-4102-B", date: d(-2), code: "DC-SUITE-01", description: "Day Care Suite & Nursing Care", category: "Hospital Room Charges", qty: 1, unitPrice: 7500, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4102-03", serviceId: "SRV-4102-C", date: d(-2), code: "MED-CONS-09", description: "Non-Medical Surgical Consumables", category: "Medication", qty: 1, unitPrice: 5000, discount: 0, contractualAdj: 0, coverageStatus: "Not Covered" }
        ]
      },
      {
        visitId: "VST-2026-4199",
        admissionId: "ADM-2026-999",
        patientId: "PAT-8873",
        patientName: "Aarav Sen",
        dob: "1983-01-30",
        gender: "Male",
        visitType: "IPD",
        department: "Emergency & Trauma",
        treatingDoctor: "Dr. V. Krishnan",
        admissionDate: d(-4),
        serviceStartDate: d(-4),
        serviceCompletionDate: d(0),
        dischargeDate: d(0),
        serviceStatus: "Completed",
        insuranceProvider: "ICICI Lombard",
        policyId: "IL-33299100",
        recommendedClaimType: "Cashless",
        billReference: "BILL-2026-88199",
        billingDate: d(0),
        billingStatus: "Finalized",
        billingDepartment: "Medora Trauma & IPD Billing",
        emergencyException: true,
        clinicalInfo: {
          primaryDiagnosis: "Polytrauma — Blunt Chest & Extremity Injury",
          diagnosisCode: "T07",
          secondaryDiagnosis: "",
          procedureName: "Emergency Polytrauma Stabilization & ICU Admission",
          procedureCode: "EMG-TRM-901",
          serviceDate: d(-4),
          treatingDoctor: "Dr. V. Krishnan",
          medicalNecessitySummary: "Emergency trauma resuscitation and 4-day ICU stabilization."
        },
        billingLines: [
          { lineId: "BL-4199-01", serviceId: "SRV-4199-A", date: d(-4), code: "EMG-TRM-901", description: "Emergency Trauma Stabilization", category: "Surgical Procedure", qty: 1, unitPrice: 85000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4199-02", serviceId: "SRV-4199-B", date: d(-4), code: "ICU-STAY-04", description: "Trauma ICU Charges (4 Days)", category: "ICU Charges", qty: 4, unitPrice: 15000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4199-03", serviceId: "SRV-4199-C", date: d(-3), code: "RAD-CT-01", description: "Trauma CT & Lab Diagnostics", category: "Radiology Services", qty: 1, unitPrice: 40000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" }
        ]
      },
      {
        visitId: "VST-2026-4101",
        admissionId: "ADM-2026-901",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        dob: "1978-05-14",
        gender: "Male",
        visitType: "IPD",
        department: "Cardiology",
        treatingDoctor: "Dr. R. Subramanian",
        admissionDate: d(-5),
        serviceStartDate: d(-5),
        serviceCompletionDate: d(-2),
        dischargeDate: d(-2),
        serviceStatus: "Completed",
        insuranceProvider: "Star Health Insurance",
        policyId: "SH-90441288",
        recommendedClaimType: "Cashless",
        billReference: "BILL-2026-88101",
        billingDate: d(-2),
        billingStatus: "Finalized",
        billingDepartment: "Medora Cardiac Billing",
        clinicalInfo: {
          primaryDiagnosis: "Coronary Artery Disease — Unstable Angina",
          diagnosisCode: "I20.0",
          secondaryDiagnosis: "",
          procedureName: "Coronary Angiography & Stent Evaluation",
          procedureCode: "CARD-ANG-102",
          serviceDate: d(-4),
          treatingDoctor: "Dr. R. Subramanian",
          medicalNecessitySummary: "Diagnostic coronary angiography for unstable angina."
        },
        billingLines: [
          { lineId: "BL-4101-01", serviceId: "SRV-4101-A", date: d(-4), code: "CARD-ANG-102", description: "Coronary Angiography & Stent Package", category: "Surgical Procedure", qty: 1, unitPrice: 120000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4101-02", serviceId: "SRV-4101-B", date: d(-5), code: "WARD-PVT-03", description: "Cardiac ICU & Room (3 Days)", category: "Hospital Room Charges", qty: 3, unitPrice: 6500, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4101-03", serviceId: "SRV-4101-C", date: d(-4), code: "LAB-CARD-01", description: "Diagnostic & Lab Panel", category: "Laboratory Tests", qty: 1, unitPrice: 5500, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4101-04", serviceId: "SRV-4101-D", date: d(-2), code: "CONS-KIT-01", description: "Non-Medical Consumables Kit", category: "Other Billable Services", qty: 1, unitPrice: 2500, discount: 0, contractualAdj: 0, coverageStatus: "Not Covered" }
        ]
      },
      {
        visitId: "VST-2026-4211",
        admissionId: "ADM-2026-911",
        patientId: "PAT-8875",
        patientName: "Vikram Joshi",
        dob: "1975-10-09",
        gender: "Male",
        visitType: "IPD",
        department: "Urology",
        treatingDoctor: "Dr. M. Hegde",
        admissionDate: d(-3),
        serviceStartDate: d(-3),
        serviceCompletionDate: d(-1),
        dischargeDate: d(-1),
        serviceStatus: "Completed",
        insuranceProvider: "Bajaj Allianz",
        policyId: "BA-99120044",
        recommendedClaimType: "Cashless",
        billReference: "BILL-2026-88211",
        billingDate: d(-1),
        billingStatus: "Pending",
        billingDepartment: "Medora IPD Billing",
        clinicalInfo: {
          primaryDiagnosis: "Ureteric Calculus",
          diagnosisCode: "N20.1",
          secondaryDiagnosis: "",
          procedureName: "URSL Laser Lithotripsy",
          procedureCode: "URO-LITH-112",
          serviceDate: d(-2),
          treatingDoctor: "Dr. M. Hegde",
          medicalNecessitySummary: "8mm ureteric stone removed via URSL laser lithotripsy."
        },
        billingLines: [
          { lineId: "BL-4211-01", serviceId: "SRV-4211-A", date: d(-2), code: "URO-LITH-112", description: "URSL Laser Lithotripsy", category: "Surgical Procedure", qty: 1, unitPrice: 64000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4211-02", serviceId: "SRV-4211-B", date: d(-3), code: "WARD-02", description: "Room & Nursing (2 Days)", category: "Hospital Room Charges", qty: 2, unitPrice: 6000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" }
        ]
      },
      {
        visitId: "VST-2026-4109",
        admissionId: "OPD-2026-409",
        patientId: "PAT-8849",
        patientName: "Deepak Kulkarni",
        dob: "1981-08-11",
        gender: "Male",
        visitType: "OPD",
        department: "Neurology",
        treatingDoctor: "Dr. A. Deshpande",
        admissionDate: d(-1),
        serviceStartDate: d(-1),
        serviceCompletionDate: d(-1),
        dischargeDate: d(-1),
        serviceStatus: "Completed",
        insuranceProvider: "HDFC ERGO Health",
        policyId: "HE-55109921",
        recommendedClaimType: "Reimbursement",
        billReference: "BILL-2026-88109",
        billingDate: d(-1),
        billingStatus: "Finalized",
        billingDepartment: "Medora OPD Billing",
        clinicalInfo: {
          primaryDiagnosis: "Recurrent Migraine",
          diagnosisCode: "G43.9",
          secondaryDiagnosis: "",
          procedureName: "MRI Brain with Contrast & Neuro Consult",
          procedureCode: "NEU-MRI-11",
          serviceDate: d(-1),
          treatingDoctor: "Dr. A. Deshpande",
          medicalNecessitySummary: "OPD neurology evaluation and contrast MRI brain."
        },
        billingLines: [
          { lineId: "BL-4109-01", serviceId: "SRV-4109-A", date: d(-1), code: "CON-NEU-01", description: "Neurology OPD Consultation", category: "Consultation", qty: 1, unitPrice: 1500, discount: 0, contractualAdj: 0, coverageStatus: "Covered" },
          { lineId: "BL-4109-02", serviceId: "SRV-4109-B", date: d(-1), code: "RAD-MRI-02", description: "MRI Brain with Contrast", category: "Radiology Services", qty: 1, unitPrice: 17000, discount: 0, contractualAdj: 0, coverageStatus: "Covered" }
        ]
      }
    ];
  },

  getCreatedClaims() {
    const saved = localStorage.getItem(this.CLAIMS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const fmtDT = (off, tm) => `${Utils.formatDate(d(off))}, ${tm}`;
    const epRajesh = this.getCompletedEpisodes().find(e => e.visitId === "VST-2026-4101");

    const seed = [
      {
        claimId: "CLM-GEN-2026-0001",
        claimVersion: 1,
        previousClaimVersionId: "",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        visitId: "VST-2026-4101",
        visitType: "IPD",
        department: "Cardiology",
        policyId: "SH-90441288",
        eligibilityVerificationId: "ELG-2026-0001",
        authorizationRequestId: "PRE-2026-0001",
        authorizationNumber: "AUTH-SH-992011",
        copaymentCalculationId: "COP-2026-0001",
        copaymentCalculationVersion: 1,
        billReference: "BILL-2026-88101",
        insuranceProvider: "Star Health Insurance",
        claimType: "Cashless",
        serviceStartDate: d(-5),
        serviceCompletionDate: d(-2),
        admissionDate: d(-5),
        dischargeDate: d(-2),
        completedServiceIds: ["SRV-4101-A", "SRV-4101-B", "SRV-4101-C"],
        billingLineIds: ["BL-4101-01", "BL-4101-02", "BL-4101-03"],
        requiredClinicalInformation: epRajesh.clinicalInfo,
        serviceCharges: epRajesh.billingLines.slice(0, 3),
        grossServiceCharges: 145000,
        discounts: 0,
        netServiceCharges: 145000,
        eligibleServiceCharges: 145000,
        nonCoveredCharges: 0,
        contractualAdjustments: 0,
        deductible: 0,
        copayment: 0,
        coinsuranceAmount: 0,
        patientResponsibility: 0,
        proposedClaimAmount: 145000,
        unresolvedAmount: 0,
        requiredDocuments: [
          { name: "Final Bill", type: "Billing", required: true, status: "Attached", source: "Billing", addedDate: d(-1) },
          { name: "Discharge Summary", type: "Clinical", required: true, status: "Attached", source: "Pre-Auth", addedDate: d(-1) }
        ],
        creationStatus: "Superseded",
        submissionStatus: "Not Submitted",
        emergencyException: false,
        generatedBy: "Priya Nair (INS-1001)",
        generatedAt: d(-1),
        generatedDateTime: fmtDT(-1, "12:10 PM"),
        updatedAt: d(0),
        remarks: "Superseded by v2 after adding consumables line.",
        claimHistory: [
          { action: "Claim Generated (v1)", dateTime: fmtDT(-1, "12:10 PM"), by: "Priya Nair (INS-1001)", remarks: "Generated from VST-2026-4101." },
          { action: "Marked Superseded by CLM-GEN-2026-0002", dateTime: fmtDT(0, "09:40 AM"), by: "Priya Nair (INS-1001)", remarks: "Revised with v2." }
        ]
      },
      {
        claimId: "CLM-GEN-2026-0002",
        claimVersion: 2,
        previousClaimVersionId: "CLM-GEN-2026-0001",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        visitId: "VST-2026-4101",
        visitType: "IPD",
        department: "Cardiology",
        policyId: "SH-90441288",
        eligibilityVerificationId: "ELG-2026-0001",
        authorizationRequestId: "PRE-2026-0001",
        authorizationNumber: "AUTH-SH-992011",
        copaymentCalculationId: "COP-2026-0002",
        copaymentCalculationVersion: 2,
        billReference: "BILL-2026-88101",
        insuranceProvider: "Star Health Insurance",
        claimType: "Cashless",
        serviceStartDate: d(-5),
        serviceCompletionDate: d(-2),
        admissionDate: d(-5),
        dischargeDate: d(-2),
        completedServiceIds: ["SRV-4101-A", "SRV-4101-B", "SRV-4101-C", "SRV-4101-D"],
        billingLineIds: ["BL-4101-01", "BL-4101-02", "BL-4101-03", "BL-4101-04"],
        requiredClinicalInformation: epRajesh.clinicalInfo,
        serviceCharges: epRajesh.billingLines,
        grossServiceCharges: 147500,
        discounts: 0,
        netServiceCharges: 147500,
        eligibleServiceCharges: 145000,
        nonCoveredCharges: 2500,
        contractualAdjustments: 0,
        deductible: 0,
        copayment: 0,
        coinsuranceAmount: 0,
        patientResponsibility: 2500,
        proposedClaimAmount: 145000,
        unresolvedAmount: 0,
        requiredDocuments: [
          { name: "Insurance Membership Details", type: "Policy", required: true, status: "Attached", source: "Policy Details", addedDate: d(0) },
          { name: "Eligibility Verification Summary", type: "Eligibility", required: true, status: "Attached", source: "Eligibility Check", addedDate: d(0) },
          { name: "Pre-Authorization Approval", type: "Authorization", required: true, status: "Attached", source: "Pre-Authorization", addedDate: d(0) },
          { name: "Final Bill", type: "Billing", required: true, status: "Attached", source: "Billing", addedDate: d(0) },
          { name: "Itemized Bill", type: "Billing", required: true, status: "Attached", source: "Billing", addedDate: d(0) },
          { name: "Claim Form", type: "Form", required: true, status: "Attached", source: "Claim Creation", addedDate: d(0) },
          { name: "Discharge Summary", type: "Clinical", required: true, status: "Attached", source: "Clinical Summary", addedDate: d(0) }
        ],
        creationStatus: "Generated",
        submissionStatus: "Not Submitted",
        emergencyException: false,
        generatedBy: "Priya Nair (INS-1001)",
        generatedAt: d(0),
        generatedDateTime: fmtDT(0, "09:40 AM"),
        updatedAt: d(0),
        remarks: "Revised v2 claim ready for submission.",
        claimHistory: [
          { action: "Claim Revised & Generated (v2)", dateTime: fmtDT(0, "09:40 AM"), by: "Priya Nair (INS-1001)", remarks: "Updated with COP-2026-0002." }
        ]
      },
      {
        claimId: "CLM-GEN-2026-0003",
        claimVersion: 1,
        previousClaimVersionId: "",
        patientId: "PAT-8849",
        patientName: "Deepak Kulkarni",
        visitId: "VST-2026-4109",
        visitType: "OPD",
        department: "Neurology",
        policyId: "HE-55109921",
        eligibilityVerificationId: "",
        authorizationRequestId: "",
        authorizationNumber: "",
        copaymentCalculationId: "",
        copaymentCalculationVersion: 0,
        billReference: "BILL-2026-88109",
        insuranceProvider: "HDFC ERGO Health",
        claimType: "Reimbursement",
        serviceStartDate: d(-1),
        serviceCompletionDate: d(-1),
        admissionDate: d(-1),
        dischargeDate: d(-1),
        completedServiceIds: ["SRV-4109-A", "SRV-4109-B"],
        billingLineIds: ["BL-4109-01", "BL-4109-02"],
        requiredClinicalInformation: this.getCompletedEpisodes().find(e => e.visitId === "VST-2026-4109").clinicalInfo,
        serviceCharges: this.getCompletedEpisodes().find(e => e.visitId === "VST-2026-4109").billingLines,
        grossServiceCharges: 18500,
        discounts: 0,
        netServiceCharges: 18500,
        eligibleServiceCharges: 18500,
        nonCoveredCharges: 0,
        contractualAdjustments: 0,
        deductible: 0,
        copayment: 0,
        coinsuranceAmount: 0,
        patientResponsibility: 0,
        proposedClaimAmount: 18500,
        unresolvedAmount: 0,
        requiredDocuments: [
          { name: "Final Bill", type: "Billing", required: true, status: "Attached", source: "Billing", addedDate: d(0) },
          { name: "Payment Proof", type: "Financial", required: true, status: "Missing", source: "Pending", addedDate: "" }
        ],
        creationStatus: "Pending Information",
        submissionStatus: "Not Submitted",
        emergencyException: false,
        generatedBy: "Arjun Mehta (INS-1002)",
        generatedAt: d(0),
        generatedDateTime: fmtDT(0, "10:15 AM"),
        updatedAt: d(0),
        remarks: "Pending eligibility DOB confirmation and reimbursement payment proof.",
        claimHistory: [
          { action: "Saved as Pending Information", dateTime: fmtDT(0, "10:15 AM"), by: "Arjun Mehta (INS-1002)", remarks: "Awaiting eligibility & payment proof." }
        ]
      },
      {
        claimId: "CLM-GEN-2026-0006",
        claimVersion: 1,
        previousClaimVersionId: "",
        patientId: "PAT-8845",
        patientName: "Suresh Babu",
        visitId: "VST-2026-4105",
        visitType: "IPD",
        department: "Orthopedics",
        policyId: "NB-61209341",
        eligibilityVerificationId: "ELG-2026-0003",
        authorizationRequestId: "",
        authorizationNumber: "",
        copaymentCalculationId: "",
        copaymentCalculationVersion: 0,
        billReference: "BILL-2026-88105",
        insuranceProvider: "Niva Bupa Health",
        claimType: "Reimbursement",
        serviceStartDate: d(-10),
        serviceCompletionDate: d(-8),
        admissionDate: d(-10),
        dischargeDate: d(-8),
        completedServiceIds: ["SRV-4105-A"],
        billingLineIds: ["BL-4105-01"],
        requiredClinicalInformation: { primaryDiagnosis: "Lumbar Disc Herniation", diagnosisCode: "M51.2", procedureName: "Lumbar Discectomy", procedureCode: "ORT-DSC-01", medicalNecessitySummary: "Surgical decompression." },
        serviceCharges: [{ lineId: "BL-4105-01", date: d(-9), code: "ORT-DSC-01", description: "Lumbar Discectomy", category: "Surgical Procedure", qty: 1, unitPrice: 48500, discount: 0, coverageStatus: "Covered" }],
        grossServiceCharges: 48500, discounts: 0, netServiceCharges: 48500, eligibleServiceCharges: 48500, nonCoveredCharges: 0, contractualAdjustments: 0, deductible: 0, copayment: 0, coinsuranceAmount: 0, patientResponsibility: 0,
        proposedClaimAmount: 48500, unresolvedAmount: 0,
        requiredDocuments: [{ name: "Discharge Summary", type: "Clinical", required: true, status: "Missing", source: "Pending", addedDate: "" }],
        creationStatus: "Generated",
        submissionStatus: "Submitted",
        insurerClaimReference: "INS-CLM-881006",
        insurerProcessingStatus: "Rejected",
        rejectionReference: "REJ-NB-401",
        rejectionCode: "REJ-DOC-04",
        rejectionCategory: "Missing Supporting Documents",
        rejectionReason: "Signed discharge summary & indoor case papers missing.",
        correctionStatus: "Awaiting Correction",
        rejectionEvents: [{ rejectionReference: "REJ-NB-401", rejectionDate: d(-1), rejectionCode: "REJ-DOC-04", rejectionCategory: "Missing Supporting Documents", rejectionReason: "Signed discharge summary & indoor case papers missing.", resubmissionPermitted: true }],
        generatedBy: "Priya Nair (INS-1001)", generatedAt: d(-3), generatedDateTime: fmtDT(-3, "10:00 AM"), submittedAt: d(-2), submittedDateTime: fmtDT(-2, "11:00 AM"), updatedAt: d(-1),
        claimHistory: [{ event: "Claim Rejected", status: "Rejected", dateTime: fmtDT(-1, "03:00 PM"), updatedBy: "Niva Bupa TPA", remarks: "REJ-DOC-04: Missing discharge summary." }]
      },
      {
        claimId: "CLM-GEN-2026-0009",
        claimVersion: 1, patientId: "PAT-8846", patientName: "Meera Joshi", visitId: "VST-2026-4106", visitType: "IPD", department: "General Surgery",
        policyId: "CH-44901277", billReference: "BILL-2026-88106", insuranceProvider: "Star Health Insurance", claimType: "Cashless",
        serviceStartDate: d(-8), serviceCompletionDate: d(-6), admissionDate: d(-8), dischargeDate: d(-6),
        requiredClinicalInformation: { primaryDiagnosis: "Cholelithiasis", diagnosisCode: "K80.2", procedureName: "Laparoscopic Cholecystectomy", procedureCode: "SUR-CHO-01", medicalNecessitySummary: "Symptomatic gallstones." },
        serviceCharges: [], netServiceCharges: 100000, patientResponsibility: 0, proposedClaimAmount: 100000, unresolvedAmount: 0,
        creationStatus: "Generated", submissionStatus: "Submitted", insurerClaimReference: "INS-CLM-881009", insurerProcessingStatus: "Paid",
        approvedAmount: 100000, reportedPaidAmount: 100000, generatedBy: "Priya Nair (INS-1001)", generatedAt: d(-6), submittedAt: d(-5), updatedAt: d(-1),
        claimHistory: [{ event: "Insurer Reported Full Payment", status: "Paid", dateTime: fmtDT(-1, "02:00 PM"), updatedBy: "Star Health TPA", remarks: "PAY-SH-9001 settled ₹1,00,000." }]
      },
      {
        claimId: "CLM-GEN-2026-0010",
        claimVersion: 1, patientId: "PAT-8852", patientName: "Sneha Patel", visitId: "VST-2026-4112", visitType: "IPD", department: "Gynecology",
        policyId: "CH-44908833", billReference: "BILL-2026-88112", insuranceProvider: "HDFC ERGO Health", claimType: "Cashless",
        serviceStartDate: d(-6), serviceCompletionDate: d(-4), admissionDate: d(-6), dischargeDate: d(-4),
        requiredClinicalInformation: { primaryDiagnosis: "Uterine Fibroid", diagnosisCode: "D25.9", procedureName: "Myomectomy", procedureCode: "GYN-MYO-01", medicalNecessitySummary: "Symptomatic fibroid." },
        serviceCharges: [], netServiceCharges: 80000, patientResponsibility: 0, proposedClaimAmount: 80000, unresolvedAmount: 0,
        creationStatus: "Generated", submissionStatus: "Submitted", insurerClaimReference: "INS-CLM-881010", insurerProcessingStatus: "Approved",
        approvedAmount: 80000, reportedPaidAmount: 50000, generatedBy: "Arjun Mehta (INS-1002)", generatedAt: d(-4), submittedAt: d(-3), updatedAt: d(0),
        claimHistory: [{ event: "Partial Installment Reported", status: "Approved", dateTime: fmtDT(0, "10:00 AM"), updatedBy: "HDFC ERGO TPA", remarks: "PAY-HE-9002 ₹50,000 of ₹80,000." }]
      },
      {
        claimId: "CLM-GEN-2026-0011",
        claimVersion: 1, patientId: "PAT-8857", patientName: "Siddharth Menon", visitId: "VST-2026-4117", visitType: "IPD", department: "Neurology",
        policyId: "IL-33298800", billReference: "BILL-2026-88117", insuranceProvider: "ICICI Lombard", claimType: "Cashless",
        serviceStartDate: d(-7), serviceCompletionDate: d(-5), admissionDate: d(-7), dischargeDate: d(-5),
        requiredClinicalInformation: { primaryDiagnosis: "Lumbar Radiculopathy", diagnosisCode: "M54.1", procedureName: "Microdiscectomy", procedureCode: "NEU-MIC-01", medicalNecessitySummary: "Nerve root decompression." },
        serviceCharges: [], netServiceCharges: 80000, patientResponsibility: 0, proposedClaimAmount: 80000, unresolvedAmount: 0,
        creationStatus: "Generated", submissionStatus: "Submitted", insurerClaimReference: "INS-CLM-881011", insurerProcessingStatus: "Paid",
        approvedAmount: 80000, reportedPaidAmount: 75000, generatedBy: "Arjun Mehta (INS-1002)", generatedAt: d(-5), submittedAt: d(-4), updatedAt: d(0),
        claimHistory: [{ event: "Final Payment Reported (Short ₹5,000)", status: "Paid", dateTime: fmtDT(0, "11:00 AM"), updatedBy: "ICICI Lombard TPA", remarks: "PAY-IL-9003 ₹75,000 remitted." }]
      },
      {
        claimId: "CLM-GEN-2026-0012",
        claimVersion: 1, patientId: "PAT-8851", patientName: "Rohan Chatterjee", visitId: "VST-2026-4111", visitType: "IPD", department: "ENT",
        policyId: "BA-77829012", billReference: "BILL-2026-88111", insuranceProvider: "Bajaj Allianz", claimType: "Cashless",
        serviceStartDate: d(-6), serviceCompletionDate: d(-4), admissionDate: d(-6), dischargeDate: d(-4),
        requiredClinicalInformation: { primaryDiagnosis: "Deviated Nasal Septum", diagnosisCode: "J34.2", procedureName: "Septoplasty", procedureCode: "ENT-SEP-01", medicalNecessitySummary: "Airway obstruction." },
        serviceCharges: [], netServiceCharges: 60000, patientResponsibility: 0, proposedClaimAmount: 60000, unresolvedAmount: 0,
        creationStatus: "Generated", submissionStatus: "Submitted", insurerClaimReference: "INS-CLM-881012", insurerProcessingStatus: "Paid",
        approvedAmount: 60000, reportedPaidAmount: 65000, generatedBy: "Priya Nair (INS-1001)", generatedAt: d(-4), submittedAt: d(-3), updatedAt: d(0),
        claimHistory: [{ event: "Overpayment Reported", status: "Paid", dateTime: fmtDT(0, "11:30 AM"), updatedBy: "Bajaj Allianz TPA", remarks: "PAY-BA-9004 ₹65,000 remitted against ₹60,000." }]
      },
      {
        claimId: "CLM-GEN-2026-0013",
        claimVersion: 1, patientId: "PAT-8842", patientName: "Ananya Deshmukh", visitId: "VST-2026-4102", visitType: "Day Care", department: "Gynecology",
        policyId: "HE-55102934", billReference: "BILL-2026-88102", insuranceProvider: "HDFC ERGO Health", claimType: "Cashless",
        serviceStartDate: d(-3), serviceCompletionDate: d(-2), admissionDate: d(-3), dischargeDate: d(-2),
        requiredClinicalInformation: { primaryDiagnosis: "Ovarian Cyst (Benign)", diagnosisCode: "N83.2", procedureName: "Laparoscopic Cystectomy", procedureCode: "GYN-LAP-204", medicalNecessitySummary: "Symptomatic cyst." },
        serviceCharges: [], netServiceCharges: 100000, patientResponsibility: 0, proposedClaimAmount: 100000, unresolvedAmount: 20000,
        creationStatus: "Generated", submissionStatus: "Submitted", insurerClaimReference: "INS-CLM-881013", insurerProcessingStatus: "Partially Approved",
        approvedAmount: 80000, reportedPaidAmount: 50000, approvalConditions: "₹20,000 disallowed across Diagnostics sub-limit, Consumables, and Room rent cap.",
        claimLines: [
          {
            claimLineId: "CL-0013-01", serviceDate: d(-3), serviceCode: "GYN-LAP-204", serviceDescription: "Laparoscopic Cystectomy Surgery", quantity: 1,
            claimedAmount: 60000, approvedAmount: 60000, reportedPaidAmount: 40000, lineStatus: "Approved", rejectionReason: "",
            lineStatusHistory: [{ previousStatus: "Pending", newStatus: "Approved", dateTime: fmtDT(-1, "10:00 AM"), source: "Simulated Insurer" }]
          },
          {
            claimLineId: "CL-0013-02", serviceDate: d(-3), serviceCode: "RAD-USG-02", serviceDescription: "Diagnostic Tests & Ultrasound", quantity: 1,
            claimedAmount: 15000, approvedAmount: 10000, reportedPaidAmount: 0, lineStatus: "Approved", rejectionReason: "Diagnostic sub-limit capped at ₹10,000.",
            proposedResolution: "Authorized Contractual Adjustment",
            lineStatusHistory: [{ previousStatus: "Pending", newStatus: "Approved", dateTime: fmtDT(-1, "10:00 AM"), source: "Simulated Insurer" }]
          },
          {
            claimLineId: "CL-0013-03", serviceDate: d(-3), serviceCode: "MED-CONS-09", serviceDescription: "Non-Medical Surgical Consumables", quantity: 1,
            claimedAmount: 10000, approvedAmount: 0, reportedPaidAmount: 0, lineStatus: "Rejected", rejectionReason: "Non-medical consumables excluded under Clause 4.2.",
            proposedResolution: "Confirmed Patient Responsibility",
            lineStatusHistory: [{ previousStatus: "Pending", newStatus: "Rejected", dateTime: fmtDT(-1, "10:00 AM"), source: "Simulated Insurer" }]
          },
          {
            claimLineId: "CL-0013-04", serviceDate: d(-2), serviceCode: "DC-SUITE-01", serviceDescription: "Day Care Room Charges", quantity: 1,
            claimedAmount: 15000, approvedAmount: 10000, reportedPaidAmount: 10000, lineStatus: "Paid", rejectionReason: "Room rent capped at ₹10,000.",
            proposedResolution: "Insurer Clarification Required",
            lineStatusHistory: [
              { previousStatus: "Pending", newStatus: "Approved", dateTime: fmtDT(-1, "10:00 AM"), source: "Simulated Insurer" },
              { previousStatus: "Approved", newStatus: "Paid", dateTime: fmtDT(0, "09:30 AM"), source: "Simulated Insurer" }
            ]
          }
        ],
        partialApproval: {
          resolutionStatus: "Under Review",
          resolutionHistory: [
            { eventType: "Partial Approval Received", dateTime: fmtDT(-1, "10:00 AM"), recordedBy: "HDFC ERGO TPA", remarks: "Approved ₹80,000 of ₹1,00,000 across 4 service lines." }
          ]
        },
        generatedBy: "Arjun Mehta (INS-1002)", generatedAt: d(-2), submittedAt: d(-2), updatedAt: d(0),
        claimHistory: [{ event: "Partially Approved by Insurer", status: "Partially Approved", dateTime: fmtDT(-1, "10:00 AM"), updatedBy: "HDFC ERGO TPA", remarks: "Approved ₹80,000; ₹50,000 reported paid." }]
      }
    ];

    localStorage.setItem(this.CLAIMS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveCreatedClaims(list) {
    localStorage.setItem(this.CLAIMS_KEY, JSON.stringify(list));
  },

  findDuplicateClaim(patientId, visitId, policyId, billingLineIds) {
    const activeStatuses = ["Draft", "Pending Information", "Ready for Generation", "Generated"];
    return this.getCreatedClaims().find(c =>
      c.patientId === patientId &&
      c.visitId === visitId &&
      c.policyId === policyId &&
      activeStatuses.includes(c.creationStatus) &&
      (c.billingLineIds || []).some(id => (billingLineIds || []).includes(id))
    ) || null;
  }
};
