/**
 * PREAUTH-DATA.JS — Centralized Data Source for INS-P1-004 Pre-Authorization
 * Reuses patient, policy, and eligibility data from EligibilityData.
 */
const PreAuthData = {
  REQUESTS_KEY: "medora_ins_preauth_requests",

  REQUIRED_DOCS_TEMPLATE: [
    { id: "doc-card", name: "Insurance Membership Card", type: "Identity / Policy", required: true },
    { id: "doc-id", name: "Patient Identity Proof", type: "Identity", required: true },
    { id: "doc-advice", name: "Doctor's Admission Advice", type: "Clinical", required: true },
    { id: "doc-summary", name: "Clinical Summary", type: "Clinical", required: true },
    { id: "doc-diag", name: "Diagnosis Report", type: "Diagnostic", required: true },
    { id: "doc-plan", name: "Treatment Plan", type: "Clinical", required: true },
    { id: "doc-est", name: "Estimated Treatment Cost", type: "Financial", required: true },
    { id: "doc-inv", name: "Relevant Investigation Reports", type: "Diagnostic", required: false },
    { id: "doc-prev", name: "Previous Medical Records", type: "Clinical", required: false }
  ],

  getRequests() {
    const saved = localStorage.getItem(this.REQUESTS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const fmtDT = (off, tm) => `${Utils.formatDate(d(off))}, ${tm}`;

    const seed = [
      {
        requestId: "PRE-2026-0001",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        visitId: "VST-2026-4101",
        policyId: "SH-90441288",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-774101",
        insuranceProvider: "Star Health Insurance",
        department: "Cardiology",
        treatingDoctor: "Dr. R. Subramanian",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Planned cardiac inpatient procedure requires insurer pre-approval.",
        treatmentDetails: "Coronary Angiography & Stent Evaluation",
        procedureCode: "CARD-ANG-102",
        diagnosis: "Coronary Artery Disease — Unstable Angina",
        diagnosisCode: "I20.0",
        clinicalJustification: "Positive stress test with exertional angina; diagnostic angiography indicated.",
        plannedAdmissionDate: d(1),
        plannedServiceDate: d(1),
        expectedLos: 3,
        expectedDischargeDate: d(4),
        treatmentLocation: "Cath Lab & Cardiac ICU",
        priority: "Routine",
        costBreakdown: { consultation: 3000, room: 19500, procedure: 75000, doctor: 22000, diagnostic: 12000, medication: 8500, nursing: 3500, other: 1500 },
        estimatedTreatmentCost: 145000,
        requestedAmount: 145000,
        approvedAmount: 145000,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 0,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: "Uploaded", uploadedDate: d(-1), uploadedBy: "Priya Nair (INS-1001)", fileName: `${t.id}.pdf`
        })),
        insurerAuthorizationNumber: "AUTH-SH-992011",
        approvalDate: d(0),
        validFrom: d(0),
        validUntil: d(14),
        approvedProcedure: "Coronary Angiography & Stent Evaluation",
        approvedLos: 3,
        approvalConditions: "Subject to NPPA stent ceiling and final itemized billing.",
        insurerRemarks: "Approved for full requested amount.",
        responseReference: "RESP-SH-5501",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Approved",
        emergencyException: false,
        officerRemarks: "Authorization approved; patient scheduled for admission.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(-1, "09:30 AM"),
        submittedAt: d(-1),
        submittedDateTime: fmtDT(-1, "10:15 AM"),
        expectedResponseDate: d(0),
        updatedAt: d(0),
        statusHistory: [
          { event: "Draft Created", status: "Draft", dateTime: fmtDT(-1, "09:30 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Insurance Portal", remarks: "Pre-approval packet initiated." },
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-1, "10:15 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Simulated Insurer", remarks: "Submitted ref INS-REF-774101." },
          { event: "Insurer Decision Recorded", status: "Approved", dateTime: fmtDT(0, "11:20 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Star Health TPA", remarks: "Auth AUTH-SH-992011 issued for ₹1,45,000." }
        ]
      },
      {
        requestId: "PRE-2026-0002",
        patientId: "PAT-8842",
        patientName: "Ananya Deshmukh",
        visitId: "VST-2026-4102",
        policyId: "HE-55102934",
        eligibilityVerificationId: "ELG-2026-0002",
        insurerSubmissionReference: "INS-REF-774102",
        insuranceProvider: "HDFC ERGO Health",
        department: "Gynecology",
        treatingDoctor: "Dr. Meenakshi Rao",
        admissionType: "Day Care",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Day care surgical procedure requires pre-approval under corporate policy.",
        treatmentDetails: "Laparoscopic Cystectomy (Day Care)",
        procedureCode: "GYN-LAP-204",
        diagnosis: "Ovarian Cyst (Benign)",
        diagnosisCode: "N83.2",
        clinicalJustification: "Persistent symptomatic ovarian cyst >6cm.",
        plannedAdmissionDate: d(2),
        plannedServiceDate: d(2),
        expectedLos: 1,
        expectedDischargeDate: d(2),
        treatmentLocation: "Day Care OT Suite",
        priority: "Routine",
        costBreakdown: { consultation: 2000, room: 5000, procedure: 52000, doctor: 18000, diagnostic: 6500, medication: 5000, nursing: 2500, other: 1500 },
        estimatedTreatmentCost: 92500,
        requestedAmount: 77500,
        approvedAmount: 67500,
        nonCoveredCharges: 1500,
        estimatedPatientContribution: 25000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(-1), uploadedBy: "Arjun Mehta (INS-1002)", fileName: t.required ? `${t.id}.pdf` : ""
        })),
        insurerAuthorizationNumber: "AUTH-HE-440192",
        approvalDate: d(0),
        validFrom: d(0),
        validUntil: d(5),
        approvedProcedure: "Laparoscopic Cystectomy (Day Care)",
        approvedLos: 1,
        approvalConditions: "₹80,000 surgical sub-limit, ₹5,000 deductible, and 10% co-payment applied.",
        insurerRemarks: "Partially approved as per corporate group sub-limit.",
        responseReference: "RESP-HE-8810",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Partially Approved",
        emergencyException: false,
        officerRemarks: "Patient informed about ₹25,000 estimated contribution.",
        createdBy: "Arjun Mehta (INS-1002)",
        createdAt: fmtDT(-1, "02:00 PM"),
        submittedAt: d(-1),
        submittedDateTime: fmtDT(-1, "03:00 PM"),
        expectedResponseDate: d(0),
        updatedAt: d(0),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-1, "03:00 PM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Simulated Insurer", remarks: "Submitted to Medi Assist TPA." },
          { event: "Insurer Decision Recorded", status: "Partially Approved", dateTime: fmtDT(0, "10:05 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "HDFC ERGO TPA", remarks: "Approved ₹67,500 (diff ₹10,000 due to co-pay/consumables)." }
        ]
      },
      {
        requestId: "PRE-2026-0003",
        patientId: "PAT-8874",
        patientName: "Meera Nair",
        visitId: "VST-2026-4210",
        policyId: "CH-77410022",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-774103",
        insuranceProvider: "Care Health Insurance",
        department: "General Surgery",
        treatingDoctor: "Dr. K. Venkat",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Inpatient surgical admission requires pre-authorization.",
        treatmentDetails: "Laparoscopic Hernia Repair",
        procedureCode: "SUR-HER-310",
        diagnosis: "Inguinal Hernia",
        diagnosisCode: "K40.9",
        clinicalJustification: "Symptomatic reducible inguinal hernia requiring mesh repair.",
        plannedAdmissionDate: d(2),
        plannedServiceDate: d(2),
        expectedLos: 2,
        expectedDischargeDate: d(4),
        treatmentLocation: "General Surgery Ward",
        priority: "Routine",
        costBreakdown: { consultation: 1500, room: 10000, procedure: 42000, doctor: 15000, diagnostic: 4500, medication: 5000, nursing: 2000, other: 0 },
        estimatedTreatmentCost: 80000,
        requestedAmount: 80000,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 80000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(0), uploadedBy: "Priya Nair (INS-1001)", fileName: t.required ? `${t.id}.pdf` : ""
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "",
        responseReference: "",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Submitted",
        emergencyException: false,
        officerRemarks: "Awaiting insurer response.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(0, "09:15 AM"),
        submittedAt: d(0),
        submittedDateTime: fmtDT(0, "09:40 AM"),
        expectedResponseDate: d(1),
        updatedAt: d(0),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(0, "09:40 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Simulated Insurer", remarks: "Submitted to Care Health TPA." }
        ]
      },
      {
        requestId: "PRE-2026-0004",
        patientId: "PAT-8875",
        patientName: "Vikram Joshi",
        visitId: "VST-2026-4211",
        policyId: "BA-99120044",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-774104",
        insuranceProvider: "Bajaj Allianz",
        department: "Urology",
        treatingDoctor: "Dr. M. Hegde",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Planned surgical admission requires pre-approval.",
        treatmentDetails: "URSL Laser Lithotripsy",
        procedureCode: "URO-LITH-112",
        diagnosis: "Ureteric Calculus",
        diagnosisCode: "N20.1",
        clinicalJustification: "8mm mid-ureteric stone with mild hydronephrosis.",
        plannedAdmissionDate: d(3),
        plannedServiceDate: d(3),
        expectedLos: 2,
        expectedDischargeDate: d(5),
        treatmentLocation: "Urology OT",
        priority: "Urgent",
        costBreakdown: { consultation: 1500, room: 10000, procedure: 48000, doctor: 16000, diagnostic: 6000, medication: 4500, nursing: 2000, other: 0 },
        estimatedTreatmentCost: 88000,
        requestedAmount: 79200,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 8800,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(-1), uploadedBy: "Arjun Mehta (INS-1002)", fileName: t.required ? `${t.id}.pdf` : ""
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "Medical adjudicator reviewing CT KUB report.",
        responseReference: "",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Under Review",
        emergencyException: false,
        officerRemarks: "10% co-payment expected.",
        createdBy: "Arjun Mehta (INS-1002)",
        createdAt: fmtDT(-1, "11:00 AM"),
        submittedAt: d(-1),
        submittedDateTime: fmtDT(-1, "11:30 AM"),
        expectedResponseDate: d(1),
        updatedAt: d(0),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-1, "11:30 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Simulated Insurer", remarks: "Submitted to Paramount TPA." },
          { event: "Insurer Review Started", status: "Under Review", dateTime: fmtDT(0, "08:45 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Bajaj Allianz TPA", remarks: "Under medical team evaluation." }
        ]
      },
      {
        requestId: "PRE-2026-0005",
        patientId: "PAT-8844",
        patientName: "Kavita Krishnan",
        visitId: "VST-2026-4104",
        policyId: "BA-77820145",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-774105",
        insuranceProvider: "Bajaj Allianz",
        department: "Orthopedics",
        treatingDoctor: "Dr. S. Kulkarni",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Major orthopedic surgery requires pre-authorization.",
        treatmentDetails: "Total Knee Replacement (Unilateral)",
        procedureCode: "ORT-TKR-401",
        diagnosis: "Severe Osteoarthritis Right Knee",
        diagnosisCode: "M17.11",
        clinicalJustification: "Grade IV tricompartmental osteoarthritis failing conservative therapy.",
        plannedAdmissionDate: d(3),
        plannedServiceDate: d(3),
        expectedLos: 5,
        expectedDischargeDate: d(8),
        treatmentLocation: "Orthopedic Wing",
        priority: "Routine",
        costBreakdown: { consultation: 2000, room: 15000, procedure: 135000, doctor: 30000, diagnostic: 8000, medication: 12000, nursing: 5000, other: 3000 },
        estimatedTreatmentCost: 210000,
        requestedAmount: 55000,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 155000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.id === "doc-inv" ? "Missing" : (t.required ? "Uploaded" : "Not Required"), uploadedDate: t.id === "doc-inv" ? "" : d(-2), uploadedBy: t.id === "doc-inv" ? "" : "Priya Nair (INS-1001)", fileName: t.id === "doc-inv" ? "" : `${t.id}.pdf`
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "Please provide standing AP/Lateral knee X-ray report and implant sticker quotation.",
        responseReference: "QUERY-BA-201",
        rejectionReason: "",
        additionalInfoRequest: {
          requestedInfo: "Standing Knee X-ray report & implant quotation",
          requestedDocuments: "Relevant Investigation Reports",
          insurerRemarks: "Required to confirm implant category and remaining balance coverage.",
          requestDate: d(-1),
          dueDate: d(2)
        },
        cancellationReason: "",
        status: "Additional Information Required",
        emergencyException: false,
        officerRemarks: "Requested X-ray PDF from Orthopedics OPD.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(-2, "10:00 AM"),
        submittedAt: d(-2),
        submittedDateTime: fmtDT(-2, "10:45 AM"),
        expectedResponseDate: d(2),
        updatedAt: d(-1),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-2, "10:45 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Simulated Insurer", remarks: "Submitted for available ₹55,000 balance." },
          { event: "Additional Information Requested", status: "Additional Information Required", dateTime: fmtDT(-1, "04:10 PM"), updatedBy: "Priya Nair (INS-1001)", source: "Bajaj Allianz TPA", remarks: "Standing Knee X-ray & implant quotation requested." }
        ]
      },
      {
        requestId: "PRE-2026-0006",
        patientId: "PAT-8861",
        patientName: "Nikhil Kamath",
        visitId: "VST-2026-4121",
        policyId: "SH-90446622",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-774106",
        insuranceProvider: "Star Health Insurance",
        department: "Dermatology",
        treatingDoctor: "Dr. N. Kapoor",
        admissionType: "Day Care",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Day care laser procedure submitted for insurer confirmation.",
        treatmentDetails: "Cosmetic Laser Scar Revision",
        procedureCode: "DERM-LAS-09",
        diagnosis: "Post-Acne Facial Scarring",
        diagnosisCode: "L90.5",
        clinicalJustification: "Fractional CO2 laser resurfacing.",
        plannedAdmissionDate: d(4),
        plannedServiceDate: d(4),
        expectedLos: 1,
        expectedDischargeDate: d(4),
        treatmentLocation: "Dermatology Day Care",
        priority: "Routine",
        costBreakdown: { consultation: 1500, room: 0, procedure: 38000, doctor: 5000, diagnostic: 0, medication: 2500, nursing: 0, other: 0 },
        estimatedTreatmentCost: 47000,
        requestedAmount: 47000,
        approvedAmount: 0,
        nonCoveredCharges: 47000,
        estimatedPatientContribution: 47000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(-3), uploadedBy: "Arjun Mehta (INS-1002)", fileName: t.required ? `${t.id}.pdf` : ""
        })),
        insurerAuthorizationNumber: "",
        approvalDate: d(-2),
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "Rejected under Clause 4.8 — Cosmetic procedures are permanently excluded.",
        responseReference: "RESP-SH-9100",
        rejectionReason: "Cosmetic / aesthetic procedure excluded under Policy Clause 4.8.",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Rejected",
        emergencyException: false,
        officerRemarks: "Referred to billing desk for self-pay discussion.",
        createdBy: "Arjun Mehta (INS-1002)",
        createdAt: fmtDT(-3, "01:15 PM"),
        submittedAt: d(-3),
        submittedDateTime: fmtDT(-3, "01:40 PM"),
        expectedResponseDate: d(-2),
        updatedAt: d(-2),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-3, "01:40 PM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Simulated Insurer", remarks: "Submitted for formal insurer ruling." },
          { event: "Insurer Decision Recorded", status: "Rejected", dateTime: fmtDT(-2, "11:00 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Star Health TPA", remarks: "Rejected — cosmetic exclusion." }
        ]
      },
      {
        requestId: "PRE-2026-0007",
        patientId: "PAT-8849",
        patientName: "Deepak Kulkarni",
        visitId: "VST-2026-4109",
        policyId: "HE-55109921",
        eligibilityVerificationId: "",
        insurerSubmissionReference: "",
        insuranceProvider: "HDFC ERGO Health",
        department: "Neurology",
        treatingDoctor: "Dr. A. Deshpande",
        admissionType: "OPD",
        authorizationRequired: "Unable to Determine",
        authorizationRequirementReason: "Patient DOB mismatch in eligibility record; saved as draft pending verification.",
        treatmentDetails: "MRI Brain with Contrast & Neuro Consult",
        procedureCode: "NEU-MRI-11",
        diagnosis: "Recurrent Migraine / Headache",
        diagnosisCode: "G43.9",
        clinicalJustification: "Rule out structural etiology.",
        plannedAdmissionDate: d(2),
        plannedServiceDate: d(2),
        expectedLos: 0,
        expectedDischargeDate: d(2),
        treatmentLocation: "Radiology & Neurology OPD",
        priority: "Routine",
        costBreakdown: { consultation: 1500, room: 0, procedure: 0, doctor: 0, diagnostic: 17000, medication: 0, nursing: 0, other: 0 },
        estimatedTreatmentCost: 18500,
        requestedAmount: 18500,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 18500,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Missing" : "Not Required", uploadedDate: "", uploadedBy: "", fileName: ""
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "",
        responseReference: "",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Draft",
        emergencyException: false,
        officerRemarks: "Awaiting patient DOB correction & document upload.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(0, "08:50 AM"),
        submittedAt: "",
        submittedDateTime: "",
        expectedResponseDate: "",
        updatedAt: d(0),
        statusHistory: [
          { event: "Draft Created", status: "Draft", dateTime: fmtDT(0, "08:50 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Insurance Portal", remarks: "Saved as draft pending identity & doc upload." }
        ]
      },
      {
        requestId: "PRE-2026-0008",
        patientId: "PAT-8855",
        patientName: "Harishankar Verma",
        visitId: "VST-2026-4115",
        policyId: "NI-10297711",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-773800",
        insuranceProvider: "New India Assurance",
        department: "Pulmonology",
        treatingDoctor: "Dr. P. Malhotra",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Inpatient bronchoscopy requires pre-approval.",
        treatmentDetails: "Bronchoscopy & Inpatient Care",
        procedureCode: "PUL-BRN-22",
        diagnosis: "Persistent Chronic Cough / Consolidation",
        diagnosisCode: "J18.9",
        clinicalJustification: "Diagnostic bronchoscopy & BAL.",
        plannedAdmissionDate: d(-10),
        plannedServiceDate: d(2),
        expectedLos: 2,
        expectedDischargeDate: d(-8),
        treatmentLocation: "Pulmonology Ward",
        priority: "Routine",
        costBreakdown: { consultation: 1500, room: 8000, procedure: 30000, doctor: 10000, diagnostic: 5000, medication: 3500, nursing: 0, other: 0 },
        estimatedTreatmentCost: 58000,
        requestedAmount: 58000,
        approvedAmount: 55000,
        nonCoveredCharges: 3000,
        estimatedPatientContribution: 3000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(-25), uploadedBy: "Priya Nair (INS-1001)", fileName: `${t.id}.pdf`
        })),
        insurerAuthorizationNumber: "AUTH-NI-102900",
        approvalDate: d(-22),
        validFrom: d(-22),
        validUntil: d(-8),
        approvedProcedure: "Bronchoscopy & Inpatient Care",
        approvedLos: 2,
        approvalConditions: "Valid for 14 days from approval date.",
        insurerRemarks: "Approved earlier; validity window has now expired.",
        responseReference: "RESP-NI-100",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Expired",
        emergencyException: false,
        officerRemarks: "Admission postponed; reauthorization required.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(-25, "10:00 AM"),
        submittedAt: d(-25),
        submittedDateTime: fmtDT(-25, "10:30 AM"),
        expectedResponseDate: d(-22),
        updatedAt: d(-8),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-25, "10:30 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Simulated Insurer", remarks: "Submitted to MDIndia TPA." },
          { event: "Insurer Decision Recorded", status: "Approved", dateTime: fmtDT(-22, "02:00 PM"), updatedBy: "Priya Nair (INS-1001)", source: "New India TPA", remarks: "Approved ₹55,000 valid until " + Utils.formatDate(d(-8)) },
          { event: "Authorization Expired", status: "Expired", dateTime: fmtDT(-7, "09:00 AM"), updatedBy: "System Rule", source: "Insurance Portal", remarks: "Validity period ended without admission." }
        ]
      },
      {
        requestId: "PRE-2026-0009",
        patientId: "PAT-8876",
        patientName: "Rohan Das",
        visitId: "VST-2026-4212",
        policyId: "NI-55019283",
        eligibilityVerificationId: "ELG-2026-0001",
        insurerSubmissionReference: "INS-REF-773990",
        insuranceProvider: "New India Assurance",
        department: "General Medicine",
        treatingDoctor: "Dr. R. Subramanian",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Inpatient admission.",
        treatmentDetails: "Elective Observation & Cardiac Workup",
        procedureCode: "MED-OBS-01",
        diagnosis: "Hypertension Evaluation",
        diagnosisCode: "I10",
        clinicalJustification: "Elective inpatient workup.",
        plannedAdmissionDate: d(1),
        plannedServiceDate: d(1),
        expectedLos: 2,
        expectedDischargeDate: d(3),
        treatmentLocation: "Medical Ward",
        priority: "Routine",
        costBreakdown: { consultation: 1500, room: 8000, procedure: 0, doctor: 5000, diagnostic: 10000, medication: 2500, nursing: 1000, other: 0 },
        estimatedTreatmentCost: 28000,
        requestedAmount: 28000,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 28000,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(-3), uploadedBy: "Arjun Mehta (INS-1002)", fileName: `${t.id}.pdf`
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "",
        responseReference: "",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "Patient opted for outpatient evaluation instead of planned IPD admission.",
        status: "Cancelled",
        emergencyException: false,
        officerRemarks: "Cancelled at patient's request.",
        createdBy: "Arjun Mehta (INS-1002)",
        createdAt: fmtDT(-3, "09:00 AM"),
        submittedAt: d(-3),
        submittedDateTime: fmtDT(-3, "09:30 AM"),
        expectedResponseDate: "",
        updatedAt: d(-2),
        statusHistory: [
          { event: "Request Submitted", status: "Submitted", dateTime: fmtDT(-3, "09:30 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Simulated Insurer", remarks: "Submitted." },
          { event: "Request Cancelled", status: "Cancelled", dateTime: fmtDT(-2, "10:15 AM"), updatedBy: "Arjun Mehta (INS-1002)", source: "Insurance Portal", remarks: "Patient opted for OPD evaluation." }
        ]
      },
      {
        requestId: "PRE-2026-0010",
        patientId: "PAT-8873",
        patientName: "Aarav Sen",
        visitId: "VST-2026-4199",
        policyId: "IL-33299100",
        eligibilityVerificationId: "ELG-2026-0005",
        insurerSubmissionReference: "INS-REF-774199",
        insuranceProvider: "ICICI Lombard",
        department: "Emergency & Trauma",
        treatingDoctor: "Dr. V. Krishnan",
        admissionType: "IPD",
        authorizationRequired: "Pre-Authorization Required",
        authorizationRequirementReason: "Emergency – Authorization May Follow. Retrospective pre-auth submitted within 24 hours of admission.",
        treatmentDetails: "Emergency Polytrauma Stabilization & ICU Admission",
        procedureCode: "EMG-TRM-901",
        diagnosis: "Polytrauma — Blunt Chest & Extremity Injury",
        diagnosisCode: "T07",
        clinicalJustification: "Immediate emergency ICU stabilization required on arrival.",
        plannedAdmissionDate: d(0),
        plannedServiceDate: d(0),
        expectedLos: 5,
        expectedDischargeDate: d(5),
        treatmentLocation: "Trauma ICU",
        priority: "Emergency",
        costBreakdown: { consultation: 3000, room: 40000, procedure: 85000, doctor: 25000, diagnostic: 15000, medication: 12000, nursing: 5000, other: 0 },
        estimatedTreatmentCost: 185000,
        requestedAmount: 185000,
        approvedAmount: 0,
        nonCoveredCharges: 0,
        estimatedPatientContribution: 0,
        supportingDocuments: this.REQUIRED_DOCS_TEMPLATE.map(t => ({
          ...t, status: t.required ? "Uploaded" : "Not Required", uploadedDate: d(0), uploadedBy: "Priya Nair (INS-1001)", fileName: `${t.id}.pdf`
        })),
        insurerAuthorizationNumber: "",
        approvalDate: "",
        validFrom: "",
        validUntil: "",
        approvedProcedure: "",
        approvedLos: 0,
        approvalConditions: "",
        insurerRemarks: "",
        responseReference: "",
        rejectionReason: "",
        additionalInfoRequest: null,
        cancellationReason: "",
        status: "Submitted",
        emergencyException: true,
        officerRemarks: "Emergency exception logged; clinical care proceeded without delay.",
        createdBy: "Priya Nair (INS-1001)",
        createdAt: fmtDT(0, "08:40 AM"),
        submittedAt: d(0),
        submittedDateTime: fmtDT(0, "09:10 AM"),
        expectedResponseDate: d(1),
        updatedAt: d(0),
        statusHistory: [
          { event: "Emergency Exception Recorded", status: "Draft", dateTime: fmtDT(0, "08:40 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Insurance Portal", remarks: "Emergency – Authorization May Follow." },
          { event: "Retrospective Request Submitted", status: "Submitted", dateTime: fmtDT(0, "09:10 AM"), updatedBy: "Priya Nair (INS-1001)", source: "Simulated Insurer", remarks: "Submitted to ICICI Lombard TPA." }
        ]
      }
    ];

    localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveRequests(list) {
    localStorage.setItem(this.REQUESTS_KEY, JSON.stringify(list));
  },

  findActiveDuplicate(patientId, policyId, visitId, treatment) {
    const activeStatuses = ["Draft", "Submitted", "Under Review", "Additional Information Required", "Approved", "Partially Approved"];
    const norm = String(treatment || "").trim().toLowerCase();
    return this.getRequests().find(r =>
      r.patientId === patientId &&
      r.policyId === policyId &&
      r.visitId === visitId &&
      r.treatmentDetails.trim().toLowerCase() === norm &&
      activeStatuses.includes(r.status)
    ) || null;
  },

  getSubmittedRequests() {
    return this.getRequests().filter(r => r.status !== "Draft" && r.status !== "Not Required");
  },

  simulatedInsurerFeed: {
    "PRE-2026-0003": {
      version: 2,
      responseReference: "RESP-CH-3019",
      status: "Approved",
      insurerAuthorizationNumber: "AUTH-CH-771200",
      approvedAmount: 80000,
      approvedProcedure: "Laparoscopic Hernia Repair",
      approvedLos: 2,
      approvalConditions: "Approved for twin-sharing ward; itemized final bill required at discharge.",
      insurerRemarks: "Simulated insurer approval received via Care Health TPA.",
      validDays: 14
    },
    "PRE-2026-0010": {
      simulateFailureOnce: true,
      version: 2,
      responseReference: "RESP-IL-4199",
      status: "Under Review",
      insurerRemarks: "Emergency trauma stabilization acknowledged; medical team reviewing ICU notes."
    }
  },

  _syncFailedOnce: {},
  LAST_SYNC_KEY: "medora_ins_preauth_last_sync",

  getLastSync() {
    return localStorage.getItem(this.LAST_SYNC_KEY) || "Not synced yet";
  },

  syncRequestStatus(requestId) {
    const list = this.getRequests();
    const r = list.find(item => item.requestId === requestId);
    if (!r) return { ok: false, message: "Request not found." };

    const feed = this.simulatedInsurerFeed[requestId];
    const nowStr = Utils.formatDateTime(new Date());

    if (feed && feed.simulateFailureOnce && !this._syncFailedOnce[requestId]) {
      this._syncFailedOnce[requestId] = true;
      r.syncStatus = "Sync Failed";
      r.lastSyncedAt = nowStr;
      this.saveRequests(list);
      return { ok: false, message: "Unable to refresh status from simulated insurer gateway. Please retry." };
    }

    if (!feed || (r.latestResponseVersion && r.latestResponseVersion >= feed.version) || r.responseReference === feed.responseReference) {
      r.syncStatus = "Up to Date";
      r.lastSyncedAt = nowStr;
      localStorage.setItem(this.LAST_SYNC_KEY, nowStr);
      this.saveRequests(list);
      return { ok: true, updated: false, message: "Authorization status is already up to date." };
    }

    const prevStatus = r.status;
    r.status = feed.status;
    r.responseReference = feed.responseReference;
    r.latestResponseVersion = feed.version;
    r.lastInsurerResponseAt = nowStr;
    r.lastSyncedAt = nowStr;
    r.syncStatus = "Synced";
    r.updatedAt = Utils.getRelativeDateISO(0);
    r.insurerRemarks = feed.insurerRemarks || r.insurerRemarks;

    if (feed.status === "Approved" || feed.status === "Partially Approved") {
      r.insurerAuthorizationNumber = feed.insurerAuthorizationNumber;
      r.approvedAmount = feed.approvedAmount;
      r.approvedProcedure = feed.approvedProcedure || r.treatmentDetails;
      r.approvedLos = feed.approvedLos || r.expectedLos;
      r.approvalDate = Utils.getRelativeDateISO(0);
      r.validFrom = Utils.getRelativeDateISO(0);
      r.validUntil = Utils.getRelativeDateISO(feed.validDays || 14);
      r.approvalConditions = feed.approvalConditions || "";
      r.estimatedPatientContribution = Math.max(0, r.estimatedTreatmentCost - r.approvedAmount);
    }

    r.statusHistory.push({
      event: `Status Synchronized (${prevStatus} → ${feed.status})`,
      previousStatus: prevStatus,
      status: feed.status,
      dateTime: nowStr,
      updatedBy: "System Sync",
      source: "Status Synchronization",
      responseReference: feed.responseReference,
      remarks: feed.insurerRemarks
    });

    localStorage.setItem(this.LAST_SYNC_KEY, nowStr);
    this.saveRequests(list);
    return { ok: true, updated: true, message: `${requestId} updated to ${feed.status}.` };
  },

  syncAllRequests() {
    const submitted = this.getSubmittedRequests();
    let updatedCount = 0;
    let failCount = 0;
    submitted.forEach(req => {
      const res = this.syncRequestStatus(req.requestId);
      if (!res.ok) failCount++;
      else if (res.updated) updatedCount++;
    });
    const nowStr = Utils.formatDateTime(new Date());
    localStorage.setItem(this.LAST_SYNC_KEY, nowStr);
    return { updatedCount, failCount, lastSync: nowStr };
  }
};
