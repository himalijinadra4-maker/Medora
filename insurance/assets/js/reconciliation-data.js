/**
 * RECONCILIATION-DATA.JS — Centralized Payment Reconciliation Store (INS-P1-012)
 * Links payment receipts, allocations, discrepancies, adjustments & history
 * to centralized claims in ClaimCreationData.
 */
const ReconciliationData = {
  RECEIPTS_KEY: "medora_ins_payment_receipts",
  DISCREPANCIES_KEY: "medora_ins_recon_discrepancies",
  ADJUSTMENTS_KEY: "medora_ins_recon_adjustments",
  HISTORY_KEY: "medora_ins_recon_history",

  getReceipts() {
    const saved = localStorage.getItem(this.RECEIPTS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const seed = [
      {
        receiptId: "RCP-2026-0001",
        insuranceProvider: "Star Health Insurance",
        insurerPaymentReference: "PAY-SH-9001",
        bankTransactionReference: "UTR-HDFC-881201",
        paymentDate: d(-2),
        receiptDate: d(-1),
        receivedAmount: 100000,
        currency: "INR",
        paymentMethod: "Bank Transfer",
        bankAccountMasked: "XXXX-XXXX-4410",
        remittanceReference: "REM-SH-4410",
        remarks: "Full settlement for CLM-GEN-2026-0009.",
        allocations: [
          { allocationId: "ALC-01", claimId: "CLM-GEN-2026-0009", insurerClaimReference: "INS-CLM-881009", allocatedAmount: 100000, allocatedAt: d(-1), reversed: false }
        ]
      },
      {
        receiptId: "RCP-2026-0002",
        insuranceProvider: "HDFC ERGO Health",
        insurerPaymentReference: "PAY-HE-9002",
        bankTransactionReference: "UTR-ICIC-772301",
        paymentDate: d(-1),
        receiptDate: d(0),
        receivedAmount: 50000,
        currency: "INR",
        paymentMethod: "Electronic Transfer",
        bankAccountMasked: "XXXX-XXXX-4410",
        remittanceReference: "REM-HE-2201",
        remarks: "First installment for CLM-GEN-2026-0010.",
        allocations: [
          { allocationId: "ALC-02", claimId: "CLM-GEN-2026-0010", insurerClaimReference: "INS-CLM-881010", allocatedAmount: 50000, allocatedAt: d(0), reversed: false }
        ]
      },
      {
        receiptId: "RCP-2026-0003",
        insuranceProvider: "ICICI Lombard",
        insurerPaymentReference: "PAY-IL-9003",
        bankTransactionReference: "UTR-AXIS-661900",
        paymentDate: d(-1),
        receiptDate: d(0),
        receivedAmount: 75000,
        currency: "INR",
        paymentMethod: "Bank Transfer",
        bankAccountMasked: "XXXX-XXXX-4410",
        remittanceReference: "REM-IL-3310",
        remarks: "Final payment reported; ₹5,000 short of approved ₹80,000.",
        allocations: [
          { allocationId: "ALC-03", claimId: "CLM-GEN-2026-0011", insurerClaimReference: "INS-CLM-881011", allocatedAmount: 75000, allocatedAt: d(0), reversed: false }
        ]
      },
      {
        receiptId: "RCP-2026-0004",
        insuranceProvider: "Bajaj Allianz",
        insurerPaymentReference: "PAY-BA-9004",
        bankTransactionReference: "UTR-SBI-550122",
        paymentDate: d(-1),
        receiptDate: d(0),
        receivedAmount: 65000,
        currency: "INR",
        paymentMethod: "Electronic Transfer",
        bankAccountMasked: "XXXX-XXXX-4410",
        remittanceReference: "REM-BA-9910",
        remarks: "Overpayment of ₹5,000 above approved ₹60,000.",
        allocations: [
          { allocationId: "ALC-04", claimId: "CLM-GEN-2026-0012", insurerClaimReference: "INS-CLM-881012", allocatedAmount: 65000, allocatedAt: d(0), reversed: false }
        ]
      },
      {
        receiptId: "RCP-2026-0005",
        insuranceProvider: "Care Health Insurance",
        insurerPaymentReference: "PAY-CH-9005",
        bankTransactionReference: "UTR-KOTAK-440199",
        paymentDate: d(0),
        receiptDate: d(0),
        receivedAmount: 25000,
        currency: "INR",
        paymentMethod: "Bank Transfer",
        bankAccountMasked: "XXXX-XXXX-4410",
        remittanceReference: "REM-CH-UNMATCHED",
        remarks: "Unmatched remittance awaiting claim allocation.",
        allocations: []
      }
    ];

    localStorage.setItem(this.RECEIPTS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveReceipts(list) {
    localStorage.setItem(this.RECEIPTS_KEY, JSON.stringify(list));
  },

  getDiscrepancies() {
    const saved = localStorage.getItem(this.DISCREPANCIES_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const seed = [
      {
        discrepancyId: "DISC-2026-0001",
        claimId: "CLM-GEN-2026-0011",
        insuranceProvider: "ICICI Lombard",
        expectedAmount: 80000,
        receivedAmount: 75000,
        difference: -5000,
        discrepancyType: "Underpayment",
        identifiedDate: d(0),
        resolutionStatus: "Pending Clarification",
        reason: "Insurer deducted ₹5,000 TDS/processing fee without prior adjustment.",
        clarification: "",
        supportingRef: "REM-IL-3310",
        proposedResolution: "Authorized Payable Adjustment"
      },
      {
        discrepancyId: "DISC-2026-0002",
        claimId: "CLM-GEN-2026-0012",
        insuranceProvider: "Bajaj Allianz",
        expectedAmount: 60000,
        receivedAmount: 65000,
        difference: 5000,
        discrepancyType: "Overpayment",
        identifiedDate: d(0),
        resolutionStatus: "Under Review",
        reason: "Excess ₹5,000 remitted against approved ₹60,000.",
        clarification: "",
        supportingRef: "REM-BA-9910",
        proposedResolution: "Refund Required"
      }
    ];
    localStorage.setItem(this.DISCREPANCIES_KEY, JSON.stringify(seed));
    return seed;
  },

  saveDiscrepancies(list) {
    localStorage.setItem(this.DISCREPANCIES_KEY, JSON.stringify(list));
  },

  getAdjustments() {
    const saved = localStorage.getItem(this.ADJUSTMENTS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const seed = [
      {
        adjustmentId: "ADJ-2026-0001",
        claimId: "CLM-GEN-2026-0011",
        paymentReference: "PAY-IL-9003",
        adjustmentType: "Authorized Payable Reduction",
        adjustmentAmount: 5000,
        financialEffect: -5000,
        reason: "TDS statutory deduction per insurer remittance advice REM-IL-3310.",
        supportingReference: "REM-IL-3310",
        requestedBy: "Arjun Mehta (INS-1002)",
        requestedDate: d(0),
        approvalStatus: "Pending Approval",
        approvedBy: "",
        approvedAt: ""
      }
    ];
    localStorage.setItem(this.ADJUSTMENTS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveAdjustments(list) {
    localStorage.setItem(this.ADJUSTMENTS_KEY, JSON.stringify(list));
  },

  getReconHistory() {
    const saved = localStorage.getItem(this.HISTORY_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const seed = [
      {
        reconciliationId: "REC-2026-0001",
        reconciliationVersion: 1,
        claimId: "CLM-GEN-2026-0009",
        insurerClaimReference: "INS-CLM-881009",
        insuranceProvider: "Star Health Insurance",
        approvedAmount: 100000,
        adjustedExpectedPayable: 100000,
        confirmedReceivedAmount: 100000,
        finalDifference: 0,
        paymentReferences: ["PAY-SH-9001"],
        reconciledBy: "Priya Nair (INS-1001)",
        reconciledDate: d(-1),
        reconciledDateTime: `${Utils.formatDate(d(-1))}, 04:30 PM`,
        status: "Reconciled",
        remarks: "Full payment matched with UTR-HDFC-881201."
      }
    ];
    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(seed));
    return seed;
  },

  saveReconHistory(list) {
    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(list));
  }
};
