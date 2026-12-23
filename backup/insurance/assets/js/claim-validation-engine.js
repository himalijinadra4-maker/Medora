/**
 * CLAIM-VALIDATION-ENGINE.JS — Reusable Claim Validation Engine (INS-P1-008)
 * Separate from UI rendering. Evaluates 10 categories, derives results from
 * centralized data, enforces submission readiness gate & invalidation rules.
 */
const ClaimValidationEngine = {
  RULE_VERSION: "2026.1.0",
  CODING_REF_VERSION: "DEMO-ICD10-PROC-v1",

  // Limited demonstration coding reference dataset (not a complete official catalogue)
  DEMO_ICD10_CODES: {
    "I20.0": "Unstable angina",
    "N83.2": "Other and unspecified ovarian cysts",
    "T07": "Unspecified multiple injuries",
    "N20.1": "Calculus of ureter",
    "G43.9": "Migraine, unspecified",
    "I10": "Essential (primary) hypertension",
    "M17.11": "Unilateral primary osteoarthritis, right knee",
    "K40.9": "Unilateral inguinal hernia"
  },

  DEMO_PROCEDURE_CODES: {
    "CARD-ANG-102": "Coronary Angiography & Stent Evaluation",
    "GYN-LAP-204": "Laparoscopic Cystectomy (Day Care)",
    "EMG-TRM-901": "Emergency Polytrauma Stabilization & ICU Admission",
    "URO-LITH-112": "URSL Laser Lithotripsy",
    "NEU-MRI-11": "MRI Brain with Contrast & Neuro Consult",
    "DC-SUITE-01": "Day Care Suite & Nursing Care",
    "WARD-PVT-03": "Cardiac ICU & Room",
    "LAB-CARD-01": "Diagnostic & Lab Panel",
    "CONS-KIT-01": "Non-Medical Consumables Kit",
    "ICU-STAY-04": "Trauma ICU Charges",
    "RAD-CT-01": "Trauma CT & Lab Diagnostics",
    "CON-NEU-01": "Neurology OPD Consultation",
    "RAD-MRI-02": "MRI Brain with Contrast"
  },

  run(claim, acknowledgedRuleIds = []) {
    const results = [];
    const add = (ruleId, category, description, result, severity, blocking, affectedField, affectedRecordId, issueMessage, recommendedResolution, responsibleDept = "Insurance Team") => {
      results.push({
        ruleId, category, description, result, severity, blocking,
        affectedField, affectedRecordId, issueMessage, recommendedResolution, responsibleDept
      });
    };

    const pol = EligibilityData.getAllPolicies().find(p => p.patientId === claim.patientId && p.policyNumber === claim.policyId);
    const elg = EligibilityData.getInitialRecords().find(e => e.verificationId === claim.eligibilityVerificationId || e.patientId === claim.patientId);
    const auth = claim.authorizationRequestId ? PreAuthData.getRequests().find(a => a.requestId === claim.authorizationRequestId) : null;
    const cop = claim.copaymentCalculationId ? CopaymentData.getRecords().find(c => c.calculationId === claim.copaymentCalculationId) : null;
    const allClaims = ClaimCreationData.getCreatedClaims();

    // 1. Patient & Claim Information
    const isCurrentActive = claim.creationStatus === "Generated" && claim.submissionStatus === "Not Submitted";
    add("VAL-PAT-01", "Patient & Claim Information", "Claim generated & not yet submitted",
      isCurrentActive ? "Passed" : "Error", isCurrentActive ? "Info" : "High", !isCurrentActive,
      "creationStatus", claim.claimId, isCurrentActive ? "" : `Claim status is ${claim.creationStatus}.`,
      "Ensure claim is Generated and Not Submitted.", "Billing Team");

    add("VAL-PAT-02", "Patient & Claim Information", "Patient & Visit identifiers present",
      (claim.patientId && claim.visitId && claim.billReference) ? "Passed" : "Error",
      (claim.patientId && claim.visitId && claim.billReference) ? "Info" : "High",
      !(claim.patientId && claim.visitId && claim.billReference),
      "visitId", claim.visitId, (claim.patientId && claim.visitId && claim.billReference) ? "" : "Missing Patient ID, Visit ID, or Bill Reference.",
      "Revise claim to link valid visit and billing reference.", "Billing Team");

    // 2. Diagnosis Codes
    const ci = claim.requiredClinicalInformation || {};
    const diagCode = (ci.diagnosisCode || "").trim();
    if (!diagCode) {
      add("VAL-DX-01", "Diagnosis Codes", "Primary diagnosis code present", "Error", "High", true,
        "diagnosisCode", claim.claimId, "Primary diagnosis code is missing.",
        "Request clinical coding correction.", "Clinical Coding Team");
    } else if (!/^[A-Z][0-9]{2}(\.[0-9A-Z]{1,4})?$/.test(diagCode)) {
      add("VAL-DX-02", "Diagnosis Codes", "Diagnosis code format valid (ICD-10)", "Error", "High", true,
        "diagnosisCode", diagCode, `Invalid ICD-10 format: ${diagCode}.`,
        "Request Coding Correction from Clinical Coding Team.", "Clinical Coding Team");
    } else if (!this.DEMO_ICD10_CODES[diagCode]) {
      add("VAL-DX-03", "Diagnosis Codes", "Diagnosis code verified in demonstration reference", "Requires Review", "Medium", true,
        "diagnosisCode", diagCode, `Code ${diagCode} not found in limited demonstration ICD-10 catalogue.`,
        "Clinical Coding Review Required — verify code manually.", "Clinical Coding Team");
    } else {
      add("VAL-DX-01", "Diagnosis Codes", "Primary diagnosis code verified", "Passed", "Info", false,
        "diagnosisCode", diagCode, "", "", "Clinical Coding Team");
    }

    // 3. Procedure Codes
    const lines = claim.serviceCharges || [];
    const missingProc = lines.some(l => !l.code);
    const unverifiedProc = lines.find(l => l.code && !this.DEMO_PROCEDURE_CODES[l.code]);
    if (missingProc) {
      add("VAL-PR-01", "Procedure Codes", "Mandatory procedure codes present on all lines", "Error", "High", true,
        "serviceCharges", claim.claimId, "One or more service lines lack a procedure/service code.",
        "Request Coding Correction or update service lines.", "Clinical Coding Team");
    } else if (unverifiedProc) {
      add("VAL-PR-02", "Procedure Codes", "Procedure codes verified in reference dataset", "Requires Review", "Medium", true,
        "procedureCode", unverifiedProc.code, `Procedure code ${unverifiedProc.code} could not be verified in demonstration reference.`,
        "Verify procedure coding compatibility.", "Clinical Coding Team");
    } else {
      add("VAL-PR-01", "Procedure Codes", "Procedure codes & quantities verified", "Passed", "Info", false,
        "serviceCharges", claim.claimId, "", "", "Clinical Coding Team");
    }

    // 4. Policy & Eligibility Rules
    if (!pol) {
      add("VAL-POL-01", "Policy & Eligibility Rules", "Insurance policy record linked", "Error", "High", true,
        "policyId", claim.policyId, "Linked insurance policy not found.", "Verify Policy Details.", "Insurance Team");
    } else {
      const validOnService = claim.serviceCompletionDate >= pol.startDate && claim.serviceCompletionDate <= pol.expiryDate;
      if (!validOnService && !claim.emergencyException) {
        add("VAL-POL-02", "Policy & Eligibility Rules", "Policy active on service completion date", "Error", "High", true,
          "policyId", pol.policyNumber, "Policy was not within validity dates on service completion date.",
          "Review policy validity dates in Policy Details.", "Insurance Team");
      } else {
        add("VAL-POL-02", "Policy & Eligibility Rules", "Policy valid on service delivery date", "Passed", "Info", false,
          "policyId", pol.policyNumber, "", "", "Insurance Team");
      }
    }

    if (!elg || elg.eligibilityStatus === "Pending Verification") {
      add("VAL-ELG-01", "Policy & Eligibility Rules", "Eligibility verification completed",
        claim.emergencyException ? "Requires Review" : "Error", "High", true,
        "eligibilityVerificationId", claim.eligibilityVerificationId || "None",
        claim.emergencyException ? "Emergency claim — retrospective eligibility verification pending." : "Eligibility verification is missing or pending.",
        "Complete Eligibility Verification in Insurance Verification.", "Insurance Team");
    } else {
      add("VAL-ELG-01", "Policy & Eligibility Rules", "Eligibility verification completed", "Passed", "Info", false,
        "eligibilityVerificationId", elg.verificationId, "", "", "Insurance Team");
    }

    // 5. Pre-Authorization
    if (!pol || !pol.preAuthRequired) {
      add("VAL-AUTH-01", "Pre-Authorization", "Pre-authorization review", "Not Applicable", "Info", false,
        "authorizationRequestId", "", "", "", "Insurance Team");
    } else if (!auth) {
      add("VAL-AUTH-01", "Pre-Authorization", "Pre-authorization record available",
        claim.emergencyException ? "Requires Review" : "Error", "High", true,
        "authorizationRequestId", "Missing",
        claim.emergencyException ? "Emergency exception — retrospective authorization required." : "Required pre-authorization is missing.",
        "Submit or link Pre-Authorization request.", "Insurance Team");
    } else if (auth.status === "Partially Approved" || (auth.approvedAmount > 0 && claim.proposedClaimAmount > auth.approvedAmount)) {
      const acked = acknowledgedRuleIds.includes("VAL-AUTH-02");
      add("VAL-AUTH-02", "Pre-Authorization", "Authorization amount & partial approval review",
        acked ? "Passed" : "Warning", "Medium", false,
        "authorizationRequestId", auth.requestId,
        acked ? "Acknowledged by officer." : `Partial approval or amount discrepancy (Approved: ${Utils.formatINR(auth.approvedAmount)} vs Proposed: ${Utils.formatINR(claim.proposedClaimAmount)}).`,
        "Review and acknowledge partial authorization conditions.", "Insurance Team");
    } else if (!["Approved", "Partially Approved"].includes(auth.status)) {
      add("VAL-AUTH-03", "Pre-Authorization", "Pre-authorization approved", "Requires Review", "High", true,
        "authorizationRequestId", auth.requestId, `Authorization status is ${auth.status}.`,
        "Track Approval in Pre-Authorization module.", "Insurance Team");
    } else {
      add("VAL-AUTH-01", "Pre-Authorization", "Pre-authorization verified", "Passed", "Info", false,
        "authorizationRequestId", auth.requestId, "", "", "Insurance Team");
    }

    // 6. Completed Services & Billing
    const badQty = lines.some(l => (Number(l.qty) || 0) <= 0 || (Number(l.unitPrice) || 0) < 0);
    add("VAL-BIL-01", "Completed Services & Billing", "Billing lines finalized & valid quantities",
      (!badQty && lines.length > 0) ? "Passed" : "Error", (!badQty && lines.length > 0) ? "Info" : "High",
      badQty || lines.length === 0, "billingLineIds", claim.billReference,
      (!badQty && lines.length > 0) ? "" : "Billing Correction Required: invalid quantities or missing lines.",
      "Revise claim billing lines.", "Billing Team");

    // 7. Financial & Copayment Validation
    const reconOk = Math.abs((claim.patientResponsibility + claim.proposedClaimAmount + claim.unresolvedAmount) - claim.netServiceCharges) < 1;
    if (!cop || Math.abs(cop.totalServiceCost - claim.netServiceCharges) > 1) {
      add("VAL-FIN-01", "Financial & Copayment Validation", "Copayment calculation matches finalized charges",
        "Error", "High", true, "copaymentCalculationId", claim.copaymentCalculationId || "None",
        "Copayment Recalculation Required — calculation missing or out of sync with claim charges.",
        "Recalculate Copayment in Copayment module.", "Billing Team");
    } else if (!reconOk) {
      add("VAL-FIN-02", "Financial & Copayment Validation", "Financial totals reconciled",
        "Error", "High", true, "proposedClaimAmount", claim.claimId,
        "Net Service Charges do not reconcile with Patient Responsibility + Proposed Claim + Unresolved.",
        "Recalculate Copayment and revise claim.", "Billing Team");
    } else {
      add("VAL-FIN-01", "Financial & Copayment Validation", "Copayment & financial reconciliation verified",
        "Passed", "Info", false, "copaymentCalculationId", cop.calculationId, "", "", "Billing Team");
    }

    // 8. Supporting Documents
    const missingDoc = (claim.requiredDocuments || []).find(d => d.required && d.status === "Missing");
    if (missingDoc) {
      add("VAL-DOC-01", "Supporting Documents", "Mandatory supporting documents attached",
        "Error", "High", true, "requiredDocuments", missingDoc.name,
        `Mandatory document missing: ${missingDoc.name}.`,
        "Resolve Missing Document in Claim Creation.", "Medical Records Team");
    } else {
      add("VAL-DOC-01", "Supporting Documents", "Mandatory supporting documents attached",
        "Passed", "Info", false, "requiredDocuments", claim.claimId, "", "", "Medical Records Team");
    }

    // 9. Duplicate Claim Detection (Centralized Engine - INS-P1-020)
    if (typeof DuplicateDetector !== "undefined") {
      const dupRes = DuplicateDetector.detectDuplicateClaims(claim, { context: "Claim Validation" });
      if (dupRes.matches.length > 0) {
        dupRes.matches.forEach((m, idx) => {
          const isBlocking = m.severity === "Blocking" && dupRes.status !== "Legitimate Exception";
          add(
            `VAL-DUP-${String(idx + 1).padStart(2, "0")}`,
            "Duplicate Claim Detection",
            `${m.category} vs ${m.matchingClaimId}`,
            dupRes.status === "Legitimate Exception" ? "Passed" : (isBlocking ? "Error" : "Warning"),
            isBlocking ? "High" : "Medium",
            isBlocking,
            "duplicateCheck",
            m.matchingClaimId,
            `${m.reasons.join("; ")}.`,
            "Compare claims and document legitimate exception or cancel duplicate.",
            "Compliance Team"
          );
        });
      } else {
        add("VAL-DUP-01", "Duplicate Claim Detection", "No duplicate or conflicting claims detected",
          "Passed", "Info", false, "duplicateCheck", claim.claimId, "", "", "Compliance Team");
      }
    } else {
      const dup = allClaims.find(other =>
        other.claimId !== claim.claimId &&
        other.patientId === claim.patientId &&
        other.visitId === claim.visitId &&
        other.policyId === claim.policyId &&
        ["Generated", "Draft", "Pending Information"].includes(other.creationStatus) &&
        (other.billingLineIds || []).some(id => (claim.billingLineIds || []).includes(id))
      );
      if (dup) {
        add("VAL-DUP-01", "Duplicate Claim Detection", "No duplicate active claim for billing lines",
          "Error", "High", true, "billingLineIds", dup.claimId,
          `Potential Duplicate Claim Detected: ${dup.claimId} covers overlapping billing lines.`,
          "Cancel or supersede duplicate claim.", "Billing Team");
      } else {
        add("VAL-DUP-01", "Duplicate Claim Detection", "No duplicate billing lines detected",
          "Passed", "Info", false, "billingLineIds", claim.claimId, "", "", "Billing Team");
      }
    }

    // 10. Privacy & Minimum Necessary Information
    const unnecessaryFlag = (claim.remarks || "").toLowerCase().includes("full ehr");
    add("VAL-PRV-01", "Privacy & Claim Completeness", "Minimum necessary patient & clinical info only",
      unnecessaryFlag ? "Error" : "Passed", unnecessaryFlag ? "High" : "Info", unnecessaryFlag,
      "requiredClinicalInformation", claim.claimId,
      unnecessaryFlag ? "Unnecessary full EHR / clinical notes flagged." : "",
      "Remove unnecessary clinical details via Claim Revision.", "Medical Records Team");

    const applicable = results.filter(r => r.result !== "Not Applicable");
    const passed = applicable.filter(r => r.result === "Passed").length;
    const blockingErrors = applicable.filter(r => r.result === "Error" && r.blocking).length;
    const warnings = applicable.filter(r => r.result === "Warning").length;
    const unresolvedReviews = applicable.filter(r => r.result === "Requires Review").length;
    const passPct = applicable.length ? Math.round((passed / applicable.length) * 100) : 0;

    let overallStatus = "Passed";
    if (blockingErrors > 0) overallStatus = "Failed";
    else if (unresolvedReviews > 0) overallStatus = "Requires Review";

    return {
      validationRuleVersion: this.RULE_VERSION,
      codingReferenceVersion: this.CODING_REF_VERSION,
      results,
      totalApplicableChecks: applicable.length,
      passedChecks: passed,
      blockingErrors,
      warnings,
      unresolvedReviews,
      passPercentage: passPct,
      overallStatus
    };
  },

  isReadyForSubmission(claim, latestReport) {
    if (!claim) return { ready: false, reason: "Claim not found." };
    if (claim.creationStatus !== "Generated") return { ready: false, reason: `Claim creation status is ${claim.creationStatus}.` };
    if (claim.submissionStatus !== "Not Submitted") return { ready: false, reason: `Claim already ${claim.submissionStatus}.` };
    if (!latestReport || claim.revalidationRequired) return { ready: false, reason: "Claim requires validation or revalidation." };
    if (latestReport.claimVersion !== claim.claimVersion) return { ready: false, reason: "Validation report is for an older claim version." };
    if (latestReport.overallStatus !== "Passed") return { ready: false, reason: `Validation status is ${latestReport.overallStatus}.` };
    if (latestReport.blockingErrors > 0) return { ready: false, reason: `${latestReport.blockingErrors} blocking error(s) remain.` };
    if (latestReport.unresolvedReviews > 0) return { ready: false, reason: `${latestReport.unresolvedReviews} mandatory review(s) unresolved.` };
    if (typeof DuplicateDetector !== "undefined") {
      const dupCheck = DuplicateDetector.detectDuplicateClaims(claim, { context: "Submission Readiness" });
      if (dupCheck.blockingCount > 0) {
        return { ready: false, reason: `Duplicate claim conflict detected (${dupCheck.blockingCount} blocking match).` };
      }
    }
    return { ready: true, reason: "Validation Passed – Ready for Submission." };
  }
};
