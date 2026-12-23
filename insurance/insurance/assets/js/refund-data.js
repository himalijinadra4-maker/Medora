/**
 * REFUND-DATA.JS — Centralized Refund & Post-Settlement Corrections Store (INS-P1-013)
 */
const RefundData = {
  REFUNDS_KEY: "medora_ins_refund_requests",

  getRefunds() {
    const saved = localStorage.getItem(this.REFUNDS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const fmtDT = (off, tm) => `${Utils.formatDate(d(off))}, ${tm}`;

    const seed = [
      {
        refundRequestId: "RFD-2026-0001",
        claimId: "CLM-GEN-2026-0012",
        claimVersionId: 1,
        originalPaymentId: "RCP-2026-0004",
        paymentReference: "PAY-BA-9004",
        reconciliationId: "",
        transactionType: "Insurer Refund",
        refundRecipientType: "Insurance Provider",
        insuranceProvider: "Bajaj Allianz",
        refundReason: "Insurer Overpayment",
        originalReceivedAmount: 65000,
        requestedAmount: 5000,
        reservedAmount: 5000,
        approvedAmount: 5000,
        processedAmount: 0,
        refundMethod: "Bank Transfer",
        refundReference: "",
        supportingReference: "REM-BA-9910",
        status: "Approved",
        requestedBy: "Arjun Mehta (INS-1002)",
        requestedAt: d(0),
        requestedDateTime: fmtDT(0, "10:15 AM"),
        approvedBy: "Simulated Authorized Finance Reviewer (FIN-9001)",
        approvedAt: fmtDT(0, "11:00 AM"),
        processedBy: "",
        processedAt: "",
        remarks: "Approved ₹5,000 overpayment refund to Bajaj Allianz.",
        refundHistory: [
          { event: "Request Submitted", status: "Pending Approval", dateTime: fmtDT(0, "10:15 AM"), by: "Arjun Mehta (INS-1002)", remarks: "Overpayment identified." },
          { event: "Approved by Finance Reviewer", status: "Approved", dateTime: fmtDT(0, "11:00 AM"), by: "Finance Reviewer (FIN-9001)", remarks: "Ready to process." }
        ]
      },
      {
        refundRequestId: "RFD-2026-0002",
        claimId: "CLM-GEN-2026-0009",
        claimVersionId: 1,
        originalPaymentId: "RCP-2026-0001",
        paymentReference: "PAY-SH-9001",
        reconciliationId: "REC-2026-0001",
        transactionType: "Insurer Refund",
        refundRecipientType: "Insurance Provider",
        insuranceProvider: "Star Health Insurance",
        refundReason: "Incorrect Settlement Amount",
        originalReceivedAmount: 100000,
        requestedAmount: 3000,
        reservedAmount: 0,
        approvedAmount: 3000,
        processedAmount: 3000,
        refundMethod: "Electronic Transfer",
        refundReference: "TXN-RFD-9901",
        supportingReference: "REM-SH-REV-01",
        status: "Processed",
        requestedBy: "Priya Nair (INS-1001)",
        requestedAt: d(-1),
        requestedDateTime: fmtDT(-1, "03:00 PM"),
        approvedBy: "Simulated Authorized Finance Reviewer (FIN-9001)",
        approvedAt: fmtDT(-1, "04:00 PM"),
        processedBy: "Priya Nair (INS-1001)",
        processedAt: fmtDT(0, "09:15 AM"),
        remarks: "Partial refund processed; reconciliation marked for review.",
        refundHistory: [
          { event: "Request Submitted", status: "Pending Approval", dateTime: fmtDT(-1, "03:00 PM"), by: "Priya Nair (INS-1001)", remarks: "Partial refund requested." },
          { event: "Approved", status: "Approved", dateTime: fmtDT(-1, "04:00 PM"), by: "Finance Reviewer (FIN-9001)", remarks: "Approved ₹3,000." },
          { event: "Refund Processed", status: "Processed", dateTime: fmtDT(0, "09:15 AM"), by: "Priya Nair (INS-1001)", remarks: "TXN-RFD-9901 confirmed." }
        ]
      },
      {
        refundRequestId: "RFD-2026-0003",
        claimId: "CLM-GEN-2026-0011",
        claimVersionId: 1,
        originalPaymentId: "RCP-2026-0003",
        paymentReference: "PAY-IL-9003",
        reconciliationId: "",
        transactionType: "Payment Correction",
        refundRecipientType: "Insurance Provider",
        insuranceProvider: "ICICI Lombard",
        refundReason: "Incorrect Deduction",
        originalReceivedAmount: 75000,
        requestedAmount: 0,
        reservedAmount: 0,
        approvedAmount: 0,
        processedAmount: 0,
        refundMethod: "Other Authorized Method",
        refundReference: "",
        supportingReference: "REM-IL-3310",
        status: "Pending Approval",
        requestedBy: "Arjun Mehta (INS-1002)",
        requestedAt: d(0),
        requestedDateTime: fmtDT(0, "11:20 AM"),
        approvedBy: "",
        approvedAt: "",
        processedBy: "",
        processedAt: "",
        remarks: "Non-cash payment allocation/TDS correction pending approval.",
        refundHistory: [
          { event: "Correction Request Submitted", status: "Pending Approval", dateTime: fmtDT(0, "11:20 AM"), by: "Arjun Mehta (INS-1002)", remarks: "Awaiting Finance Reviewer." }
        ]
      }
    ];

    localStorage.setItem(this.REFUNDS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveRefunds(list) {
    localStorage.setItem(this.REFUNDS_KEY, JSON.stringify(list));
  }
};
