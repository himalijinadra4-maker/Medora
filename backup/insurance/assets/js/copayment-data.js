/**
 * COPAYMENT-DATA.JS — Centralized Calculation Records Store (INS-P1-006)
 * Reuses patient, policy, eligibility, and pre-auth data from existing modules.
 */
const CopaymentData = {
  RECORDS_KEY: "medora_ins_copayment_records",

  getRecords() {
    const saved = localStorage.getItem(this.RECORDS_KEY);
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
        calculationId: "COP-2026-0001",
        calculationVersion: 1,
        previousCalculationId: "",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        visitId: "VST-2026-4101",
        visitType: "IPD",
        insuranceProvider: "Star Health Insurance",
        policyId: "SH-90441288",
        eligibilityVerificationId: "ELG-2026-0001",
        authorizationRequestId: "PRE-2026-0001",
        authorizationNumber: "AUTH-SH-992011",
        serviceCharges: [
          { name: "Coronary Angiography & Stent Package", category: "Surgical Procedure", quantity: 1, unitPrice: 120000, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Cardiac ICU & Room (3 Days)", category: "Room Charges", quantity: 3, unitPrice: 6500, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Diagnostic & Lab Panel", category: "Diagnostic Tests", quantity: 1, unitPrice: 5500, coverageStatus: "Covered", chargeType: "Confirmed" }
        ],
        totalServiceCost: 145000,
        eligibleServiceAmount: 145000,
        nonCoveredAmount: 0,
        contractualAdjustments: 0,
        remainingDeductible: 0,
        deductibleApplied: 0,
        fixedCopayment: 0,
        percentageCopayment: 0,
        coinsurancePercentage: 0,
        coinsuranceAmount: 0,
        benefitLimitAdjustment: 0,
        authorizationLimitAdjustment: 0,
        unresolvedAmount: 0,
        patientPayable: 0,
        insurancePayable: 145000,
        calculationRules: "Fully covered under Star Health Family Floater with approved pre-auth AUTH-SH-992011.",
        calculationStatus: "Superseded",
        calculatedBy: "Priya Nair (INS-1001)",
        calculatedAt: d(-1),
        calculatedDateTime: fmtDT(-1, "11:45 AM"),
        updatedAt: d(0),
        remarks: "Initial calculation superseded after adding follow-up consultation.",
        calculationHistory: [
          { action: "Calculation Completed (v1)", dateTime: fmtDT(-1, "11:45 AM"), by: "Priya Nair (INS-1001)", remarks: "Initial cost-sharing completed." },
          { action: "Marked Superseded by COP-2026-0002", dateTime: fmtDT(0, "09:15 AM"), by: "Priya Nair (INS-1001)", remarks: "Replaced by v2." }
        ]
      },
      {
        calculationId: "COP-2026-0002",
        calculationVersion: 2,
        previousCalculationId: "COP-2026-0001",
        patientId: "PAT-8841",
        patientName: "Rajesh Sharma",
        visitId: "VST-2026-4101",
        visitType: "IPD",
        insuranceProvider: "Star Health Insurance",
        policyId: "SH-90441288",
        eligibilityVerificationId: "ELG-2026-0001",
        authorizationRequestId: "PRE-2026-0001",
        authorizationNumber: "AUTH-SH-992011",
        serviceCharges: [
          { name: "Coronary Angiography & Stent Package", category: "Surgical Procedure", quantity: 1, unitPrice: 120000, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Cardiac ICU & Room (3 Days)", category: "Room Charges", quantity: 3, unitPrice: 6500, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Diagnostic & Lab Panel", category: "Diagnostic Tests", quantity: 1, unitPrice: 5500, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Non-Medical Consumables Kit", category: "Other Charges", quantity: 1, unitPrice: 2500, coverageStatus: "Not Covered", chargeType: "Confirmed" }
        ],
        totalServiceCost: 147500,
        eligibleServiceAmount: 145000,
        nonCoveredAmount: 2500,
        contractualAdjustments: 0,
        remainingDeductible: 0,
        deductibleApplied: 0,
        fixedCopayment: 0,
        percentageCopayment: 0,
        coinsurancePercentage: 0,
        coinsuranceAmount: 0,
        benefitLimitAdjustment: 0,
        authorizationLimitAdjustment: 0,
        unresolvedAmount: 0,
        patientPayable: 2500,
        insurancePayable: 145000,
        calculationRules: "v2 recalculation adding ₹2,500 non-covered consumables.",
        calculationStatus: "Completed",
        calculatedBy: "Priya Nair (INS-1001)",
        calculatedAt: d(0),
        calculatedDateTime: fmtDT(0, "09:15 AM"),
        updatedAt: d(0),
        remarks: "Recalculated with confirmed consumables.",
        calculationHistory: [
          { action: "Recalculated from COP-2026-0001 (v2)", dateTime: fmtDT(0, "09:15 AM"), by: "Priya Nair (INS-1001)", remarks: "Non-covered consumables added." }
        ]
      },
      {
        calculationId: "COP-2026-0003",
        calculationVersion: 1,
        previousCalculationId: "",
        patientId: "PAT-8842",
        patientName: "Ananya Deshmukh",
        visitId: "VST-2026-4102",
        visitType: "Day Care",
        insuranceProvider: "HDFC ERGO Health",
        policyId: "HE-55102934",
        eligibilityVerificationId: "ELG-2026-0002",
        authorizationRequestId: "PRE-2026-0002",
        authorizationNumber: "AUTH-HE-440192",
        serviceCharges: [
          { name: "Laparoscopic Cystectomy (Day Care)", category: "Surgical Procedure", quantity: 1, unitPrice: 80000, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Day Care Suite & Nursing", category: "Room Charges", quantity: 1, unitPrice: 7500, coverageStatus: "Covered", chargeType: "Confirmed" },
          { name: "Non-Medical Consumables", category: "Medication", quantity: 1, unitPrice: 5000, coverageStatus: "Not Covered", chargeType: "Confirmed" }
        ],
        totalServiceCost: 92500,
        eligibleServiceAmount: 87500,
        nonCoveredAmount: 5000,
        contractualAdjustments: 0,
        remainingDeductible: 5000,
        deductibleApplied: 5000,
        fixedCopayment: 0,
        percentageCopayment: 10,
        coinsurancePercentage: 0,
        coinsuranceAmount: 0,
        benefitLimitAdjustment: 7500,
        authorizationLimitAdjustment: 0,
        unresolvedAmount: 7500,
        patientPayable: 17500,
        insurancePayable: 67500,
        calculationRules: "₹5,000 deductible + 10% copay + ₹80,000 surgical sub-limit + partial auth AUTH-HE-440192.",
        calculationStatus: "Completed",
        calculatedBy: "Arjun Mehta (INS-1002)",
        calculatedAt: d(0),
        calculatedDateTime: fmtDT(0, "10:30 AM"),
        updatedAt: d(0),
        remarks: "₹7,500 sub-limit difference flagged as unresolved.",
        calculationHistory: [
          { action: "Calculation Completed", dateTime: fmtDT(0, "10:30 AM"), by: "Arjun Mehta (INS-1002)", remarks: "Calculated with partial pre-auth." }
        ]
      },
      {
        calculationId: "COP-2026-0004",
        calculationVersion: 1,
        previousCalculationId: "",
        patientId: "PAT-8874",
        patientName: "Meera Nair",
        visitId: "VST-2026-4210",
        visitType: "OPD",
        insuranceProvider: "Care Health Insurance",
        policyId: "CH-77410022",
        eligibilityVerificationId: "ELG-2026-0001",
        authorizationRequestId: "PRE-2026-0003",
        authorizationNumber: "",
        serviceCharges: [
          { name: "Laparoscopic Hernia Repair", category: "Surgical Procedure", quantity: 1, unitPrice: 80000, coverageStatus: "Covered", chargeType: "Estimated" }
        ],
        totalServiceCost: 80000,
        eligibleServiceAmount: 80000,
        nonCoveredAmount: 0,
        contractualAdjustments: 0,
        remainingDeductible: 0,
        deductibleApplied: 0,
        fixedCopayment: 0,
        percentageCopayment: 0,
        coinsurancePercentage: 0,
        coinsuranceAmount: 0,
        benefitLimitAdjustment: 0,
        authorizationLimitAdjustment: 0,
        unresolvedAmount: 0,
        patientPayable: 0,
        insurancePayable: 80000,
        calculationRules: "Provisional estimate pending insurer pre-authorization response.",
        calculationStatus: "Pending Authorization",
        calculatedBy: "Priya Nair (INS-1001)",
        calculatedAt: d(0),
        calculatedDateTime: fmtDT(0, "11:00 AM"),
        updatedAt: d(0),
        remarks: "Awaiting Care Health pre-auth decision.",
        calculationHistory: [
          { action: "Saved as Pending Authorization", dateTime: fmtDT(0, "11:00 AM"), by: "Priya Nair (INS-1001)", remarks: "Pre-auth PRE-2026-0003 submitted." }
        ]
      },
      {
        calculationId: "COP-2026-0005",
        calculationVersion: 1,
        previousCalculationId: "",
        patientId: "PAT-8873",
        patientName: "Aarav Sen",
        visitId: "VST-2026-4199",
        visitType: "IPD",
        insuranceProvider: "ICICI Lombard",
        policyId: "IL-33299100",
        eligibilityVerificationId: "ELG-2026-0005",
        authorizationRequestId: "PRE-2026-0010",
        authorizationNumber: "",
        serviceCharges: [
          { name: "Emergency Polytrauma Stabilization & ICU", category: "ICU Charges", quantity: 1, unitPrice: 185000, coverageStatus: "Covered", chargeType: "Estimated" }
        ],
        totalServiceCost: 185000,
        eligibleServiceAmount: 185000,
        nonCoveredAmount: 0,
        contractualAdjustments: 0,
        remainingDeductible: 0,
        deductibleApplied: 0,
        fixedCopayment: 0,
        percentageCopayment: 0,
        coinsurancePercentage: 0,
        coinsuranceAmount: 0,
        benefitLimitAdjustment: 0,
        authorizationLimitAdjustment: 0,
        unresolvedAmount: 0,
        patientPayable: 0,
        insurancePayable: 185000,
        calculationRules: "Emergency – Insurance Verification May Follow. Provisional estimate.",
        calculationStatus: "Provisional",
        calculatedBy: "Priya Nair (INS-1001)",
        calculatedAt: d(0),
        calculatedDateTime: fmtDT(0, "09:25 AM"),
        updatedAt: d(0),
        remarks: "Emergency provisional estimate; retrospective verification in progress.",
        calculationHistory: [
          { action: "Emergency Provisional Calculation", dateTime: fmtDT(0, "09:25 AM"), by: "Priya Nair (INS-1001)", remarks: "Clinical care proceeded without delay." }
        ]
      }
    ];

    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveRecords(list) {
    localStorage.setItem(this.RECORDS_KEY, JSON.stringify(list));
  }
};
