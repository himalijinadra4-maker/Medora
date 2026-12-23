/**
 * RECONCILIATION-ENGINE.JS — Reusable Financial Reconciliation Engine (INS-P1-012)
 * Separate from UI rendering. Enforces 2-decimal INR rounding, no double-counting,
 * and distinct insurer-reported vs hospital-confirmed receipt tracking.
 */
const ReconciliationEngine = {
  round2(val) {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  },

  formatINR2(val) {
    const num = this.round2(val || 0);
    return "₹" + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  calcAvailableRefundable(confirmedAmount, processedRefunds = 0, reversals = 0, activeReservations = 0) {
    return Math.max(0, this.round2(
      (Number(confirmedAmount) || 0) -
      (Number(processedRefunds) || 0) -
      (Number(reversals) || 0) -
      (Number(activeReservations) || 0)
    ));
  },

  calculate(input) {
    const approvedAmount = Math.max(0, this.round2(input.approvedAmount || 0));
    const reportedPaidAmount = Math.max(0, this.round2(input.reportedPaidAmount || 0));

    // Only Approved & Applied adjustments affect Expected Net Payable
    const appliedAdjustments = (input.adjustments || []).filter(a => a.approvalStatus === "Applied");
    const adjustmentNetEffect = this.round2(appliedAdjustments.reduce((s, a) => s + (Number(a.financialEffect) || 0), 0));
    const expectedNetPayable = Math.max(0, this.round2(approvedAmount + adjustmentNetEffect));

    // Sum valid confirmed payment allocations minus confirmed cash refunds & reversals
    const validAllocations = (input.allocations || []).filter(al => !al.reversed);
    const grossConfirmed = Math.max(0, this.round2(validAllocations.reduce((s, al) => s + (Number(al.allocatedAmount) || 0), 0)));
    const processedRefunds = Math.max(0, this.round2(input.processedRefunds || 0));
    const applicableReversals = Math.max(0, this.round2(input.applicableReversals || 0));
    const confirmedReceivedAmount = Math.max(0, this.round2(grossConfirmed - processedRefunds - applicableReversals));

    const difference = this.round2(confirmedReceivedAmount - expectedNetPayable);
    const outstandingAmount = Math.max(0, this.round2(expectedNetPayable - confirmedReceivedAmount));
    const overpaymentAmount = Math.max(0, this.round2(confirmedReceivedAmount - expectedNetPayable));
    const underpaymentAmount = (input.isFinalPayment && difference < 0) ? Math.abs(difference) : 0;

    let resultStatus = "Awaiting Payment";
    if (input.isReconciled) {
      resultStatus = "Reconciled";
    } else if (confirmedReceivedAmount === 0 && reportedPaidAmount > 0) {
      resultStatus = "Awaiting Receipt Confirmation";
    } else if (confirmedReceivedAmount === 0) {
      resultStatus = "Awaiting Payment";
    } else if (difference === 0) {
      resultStatus = adjustmentNetEffect !== 0 ? "Matched After Adjustment" : "Matched";
    } else if (difference > 0) {
      resultStatus = "Overpayment";
    } else if (input.isFinalPayment) {
      resultStatus = "Underpayment";
    } else {
      resultStatus = "Partially Received";
    }

    return {
      approvedAmount,
      adjustmentNetEffect,
      expectedNetPayable,
      reportedPaidAmount,
      confirmedReceivedAmount,
      difference,
      outstandingAmount,
      overpaymentAmount,
      underpaymentAmount,
      resultStatus
    };
  }
};
