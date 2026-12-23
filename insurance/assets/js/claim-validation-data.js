/**
 * CLAIM-VALIDATION-DATA.JS — Validation Reports & Coding Correction Store (INS-P1-008)
 * Preserves historical validation reports separately from current claim status.
 */
const ClaimValidationData = {
  REPORTS_KEY: "medora_ins_validation_reports",
  CORRECTIONS_KEY: "medora_ins_coding_corrections",

  getReports() {
    const saved = localStorage.getItem(this.REPORTS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) { /* fallback */ }
    }

    const d = (off) => Utils.getRelativeDateISO(off);
    const fmtDT = (off, tm) => `${Utils.formatDate(d(off))}, ${tm}`;
    const claims = ClaimCreationData.getCreatedClaims();
    const clm2 = claims.find(c => c.claimId === "CLM-GEN-2026-0002");

    const seed = [];
    if (clm2) {
      const evalRes = ClaimValidationEngine.run(clm2, []);
      seed.push({
        validationId: "VAL-2026-0001",
        claimId: clm2.claimId,
        claimVersion: clm2.claimVersion,
        validationRuleVersion: evalRes.validationRuleVersion,
        codingReferenceVersion: evalRes.codingReferenceVersion,
        validationResults: evalRes.results,
        totalApplicableChecks: evalRes.totalApplicableChecks,
        passedChecks: evalRes.passedChecks,
        blockingErrors: evalRes.blockingErrors,
        warnings: evalRes.warnings,
        unresolvedReviews: evalRes.unresolvedReviews,
        passPercentage: evalRes.passPercentage,
        warningAcknowledgements: [],
        overallStatus: evalRes.overallStatus,
        validatedBy: "Priya Nair (INS-1001)",
        validatedAt: d(0),
        validatedDateTime: fmtDT(0, "10:00 AM"),
        reviewRemarks: "Initial validation passed."
      });
    }

    localStorage.setItem(this.REPORTS_KEY, JSON.stringify(seed));
    return seed;
  },

  saveReports(list) {
    localStorage.setItem(this.REPORTS_KEY, JSON.stringify(list));
  },

  getLatestReportForClaim(claimId) {
    const reports = this.getReports().filter(r => r.claimId === claimId);
    return reports.length ? reports[0] : null;
  },

  getCorrectionRequests() {
    try {
      return JSON.parse(localStorage.getItem(this.CORRECTIONS_KEY) || "[]");
    } catch (e) {
      return [];
    }
  },

  addCorrectionRequest(req) {
    const list = this.getCorrectionRequests();
    list.unshift(req);
    localStorage.setItem(this.CORRECTIONS_KEY, JSON.stringify(list));
  }
};
