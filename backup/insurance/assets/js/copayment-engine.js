/**
 * COPAYMENT-ENGINE.JS — Reusable Cost-Sharing Calculation Engine (INS-P1-006)
 * Separate from UI rendering. Enforces validation, 10-step calculation sequence,
 * non-negative balances, and exact financial reconciliation.
 */
const CopaymentEngine = {
  round2(val) {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  },

  formatINR2(val) {
    const num = this.round2(val || 0);
    return "₹" + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  validateInputs(input) {
    const errors = [];
    (input.serviceCharges || []).forEach((s, idx) => {
      if ((Number(s.quantity) || 0) <= 0) errors.push(`Row ${idx + 1}: Quantity must be greater than zero.`);
      if ((Number(s.unitPrice) || 0) < 0) errors.push(`Row ${idx + 1}: Unit price cannot be negative.`);
    });
    if ((Number(input.remainingDeductible) || 0) < 0) errors.push("Remaining deductible cannot be negative.");
    if ((Number(input.copaymentPct) || 0) < 0 || (Number(input.copaymentPct) || 0) > 100) errors.push("Copayment percentage must be between 0 and 100.");
    if ((Number(input.coinsurancePct) || 0) < 0 || (Number(input.coinsurancePct) || 0) > 100) errors.push("Co-insurance percentage must be between 0 and 100.");
    return errors;
  },

  calculate(input) {
    const charges = input.serviceCharges || [];
    const availableCoverage = Math.max(0, Number(input.availableCoverage) || 0);
    const remainingDeductible = Math.max(0, Number(input.remainingDeductible) || 0);
    const fixedCopay = Math.max(0, Number(input.fixedCopayment) || 0);
    const copayPct = Math.min(100, Math.max(0, Number(input.copaymentPct) || 0));
    const coinsurancePct = Math.min(100, Math.max(0, Number(input.coinsurancePct) || 0));
    const applyBothPct = Boolean(input.applyBothCopayAndCoinsurance);
    const subLimit = Math.max(0, Number(input.subLimit) || 0);
    const approvedAuthLimit = input.hasAuthLimit && Number(input.approvedAuthLimit) >= 0 ? Number(input.approvedAuthLimit) : null;

    // Step 1 & 2: Total & Covered vs Non-Covered
    let totalServiceCost = 0;
    let eligibleServiceAmount = 0;
    let nonCoveredAmount = 0;
    let contractualAdjustments = 0;

    charges.forEach(item => {
      const qty = Math.max(0, Number(item.quantity) || 0);
      const unit = Math.max(0, Number(item.unitPrice) || 0);
      const lineTotal = this.round2(qty * unit);
      const adj = Math.min(lineTotal, Math.max(0, Number(item.contractualAdjustment) || 0));
      totalServiceCost = this.round2(totalServiceCost + lineTotal);
      contractualAdjustments = this.round2(contractualAdjustments + adj);

      if (item.coverageStatus === "Not Covered") {
        nonCoveredAmount = this.round2(nonCoveredAmount + (lineTotal - adj));
      } else {
        eligibleServiceAmount = this.round2(eligibleServiceAmount + (lineTotal - adj));
      }
    });

    // Step 3: Service/Policy Sub-limit adjustment
    let benefitLimitAdjustment = 0;
    let eligibleAfterLimits = eligibleServiceAmount;
    if (subLimit > 0 && eligibleServiceAmount > subLimit) {
      benefitLimitAdjustment = this.round2(eligibleServiceAmount - subLimit);
      eligibleAfterLimits = subLimit;
    }

    // Step 4: Remaining Deductible
    const deductibleApplied = this.round2(Math.min(eligibleAfterLimits, remainingDeductible));
    const afterDeductible = this.round2(Math.max(0, eligibleAfterLimits - deductibleApplied));

    // Step 5: Fixed or Percentage Copayment
    const fixedCopayApplied = this.round2(Math.min(afterDeductible, fixedCopay));
    const afterFixedCopay = this.round2(Math.max(0, afterDeductible - fixedCopayApplied));

    const pctCopayAmount = copayPct > 0 ? this.round2(afterFixedCopay * (copayPct / 100)) : 0;
    const afterPctCopay = this.round2(Math.max(0, afterFixedCopay - pctCopayAmount));

    // Step 6: Co-insurance (do not duplicate if copay % already represents same obligation unless explicitly separate)
    const effectiveCoinsurancePct = (copayPct > 0 && !applyBothPct) ? 0 : coinsurancePct;
    const coinsuranceAmount = effectiveCoinsurancePct > 0 ? this.round2(afterPctCopay * (effectiveCoinsurancePct / 100)) : 0;

    // Step 7: Expected Insurer Liability Before Coverage/Auth Limits
    const expectedInsurerBeforeLimits = this.round2(Math.max(0, afterPctCopay - coinsuranceAmount));

    // Step 8: Apply Available Coverage Balance & Pre-Authorization Limit
    let insurancePayable = Math.min(expectedInsurerBeforeLimits, availableCoverage);
    let authorizationLimitAdjustment = 0;
    let unresolvedAmount = 0;

    if (approvedAuthLimit !== null && insurancePayable > approvedAuthLimit) {
      authorizationLimitAdjustment = this.round2(insurancePayable - approvedAuthLimit);
      insurancePayable = approvedAuthLimit;
      unresolvedAmount = this.round2(unresolvedAmount + authorizationLimitAdjustment);
    }

    const coverageShortfall = this.round2(Math.max(0, expectedInsurerBeforeLimits - Math.min(expectedInsurerBeforeLimits, availableCoverage)));
    if (benefitLimitAdjustment > 0) {
      unresolvedAmount = this.round2(unresolvedAmount + benefitLimitAdjustment);
    }
    if (coverageShortfall > 0) {
      unresolvedAmount = this.round2(unresolvedAmount + coverageShortfall);
    }

    insurancePayable = this.round2(Math.max(0, insurancePayable));

    // Step 9: Final Estimated Patient Responsibility
    const patientPayable = this.round2(
      nonCoveredAmount +
      deductibleApplied +
      fixedCopayApplied +
      pctCopayAmount +
      coinsuranceAmount
    );

    // Step 10: Reconciliation check
    const reconciledTotal = this.round2(patientPayable + insurancePayable + contractualAdjustments + unresolvedAmount);

    return {
      totalServiceCost,
      eligibleServiceAmount,
      nonCoveredAmount,
      contractualAdjustments,
      deductibleApplied,
      fixedCopaymentApplied: fixedCopayApplied,
      percentageCopaymentAmount: pctCopayAmount,
      coinsuranceAmount,
      benefitLimitAdjustment,
      authorizationLimitAdjustment,
      coverageShortfall,
      unresolvedAmount,
      patientPayable,
      insurancePayable,
      reconciledTotal
    };
  }
};
