/**
 * CORE-P1-010 — SaMD CORE (REGULATED CLINICAL LOGIC BOUNDARY)
 * Priority: High | Dependency: CORE-7 (Escalation & Alert Engine)
 *
 * Background clinical safety module — NO standalone management screen.
 * Isolated from billing and administrative logic.
 *
 * IMPORTANT:
 *  - Demo simulation only; does NOT claim regulatory compliance or clinical validation.
 *  - Never introduces unapproved clinical thresholds.
 *  - Never automatically diagnoses or prescribes treatment.
 *  - Preserves clinician decision-making authority.
 */

(function (global) {
  "use strict";

  const RULE_VERSION = "0.1.0-demo-boundary";

  /**
   * Requirement-to-test / test-to-requirement traceability map (stub for SaMD QMS).
   */
  const TRACEABILITY_REGISTRY = Object.freeze([
    { reqId: "CORE-P1-010-R1", component: "Escalation Bridge (CORE-7)", ruleVersion: RULE_VERSION, status: "Boundary Defined" },
    { reqId: "CORE-P1-010-R2", component: "Care Program Evaluator", ruleVersion: RULE_VERSION, status: "Awaiting Approved Rules" },
    { reqId: "CORE-P1-010-R3", component: "Device Data Filter", ruleVersion: RULE_VERSION, status: "Preserves Raw Readings" },
    { reqId: "CORE-P1-010-R4", component: "Deterministic CDS Interface", ruleVersion: RULE_VERSION, status: "Human Review Required" },
    { reqId: "CORE-P1-010-R5", component: "Safe-State Fallback", ruleVersion: RULE_VERSION, status: "Active" }
  ]);

  const SaMDCore = {
    ruleVersion: RULE_VERSION,
    traceability: TRACEABILITY_REGISTRY,
    _rawDeviceHistory: [],
    _approvedRules: [], // Intentionally empty until approved clinical rules are loaded.

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Load explicitly approved deterministic rules (never hardcode unapproved thresholds).
     */
    registerApprovedRule(rule) {
      if (!rule || !rule.id || typeof rule.evaluate !== "function" || !rule.approvedBy) {
        return { ok: false, message: "Rule requires id, evaluate(), and approvedBy metadata." };
      }
      this._approvedRules.push(Object.assign({}, rule, { version: rule.version || RULE_VERSION }));
      return { ok: true, count: this._approvedRules.length };
    },

    /**
     * Filter incoming medical device readings WITHOUT silently discarding raw data.
     * Flags missing, invalid, or conflicting readings for human review.
     */
    filterDeviceReading(reading) {
      const record = {
        receivedAt: new Date().toISOString(),
        raw: JSON.parse(JSON.stringify(reading || {})),
        flags: []
      };

      if (!reading || reading.value === undefined || reading.value === null || reading.value === "") {
        record.flags.push("missing_value");
      } else if (typeof Number(reading.value) !== "number" || Number.isNaN(Number(reading.value))) {
        record.flags.push("invalid_numeric_value");
      }

      if (!reading || !reading.unit) {
        record.flags.push("missing_unit");
      }

      if (reading && reading.conflictingReading === true) {
        record.flags.push("conflicting_reading");
      }

      record.requiresReview = record.flags.length > 0;
      record.status = record.requiresReview ? "Flagged for Review" : "Passed Structural Filter";
      this._rawDeviceHistory.unshift(record);

      if (global.CoreAuditEngine && record.requiresReview) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-010 SaMD Core",
          activityType: "Device Data",
          action: "Device Reading Flagged for Review",
          recordRef: (reading && reading.deviceId) || "device",
          details: `Flags: ${record.flags.join(", ")}. Original reading preserved.`
        });
      }

      return record;
    },

    /**
     * Evaluate approved care program / deterministic CDS rules.
     * Returns rationale & inputs used; never auto-diagnoses or prescribes.
     */
    evaluateApprovedRules(contextData = {}) {
      if (this._isOffline()) {
        return this.getSafeStateStatus("Clinical rule service unavailable offline.");
      }

      if (this._approvedRules.length === 0) {
        return {
          status: "No Approved Rules Loaded",
          clinicianReviewRequired: true,
          ruleVersion: this.ruleVersion,
          recommendations: [],
          note: "No unapproved clinical thresholds are evaluated in demo mode."
        };
      }

      const recommendations = [];
      for (const rule of this._approvedRules) {
        const result = rule.evaluate(contextData);
        if (result) {
          recommendations.push({
            ruleId: rule.id,
            ruleVersion: rule.version,
            reason: result.reason || "Rule condition met",
            recommendedAction: result.recommendedAction || "Authorized clinician review required",
            inputsUsed: contextData,
            requiresHumanReview: true,
            evaluatedAt: new Date().toISOString()
          });
        }
      }

      if (global.CoreAuditEngine && recommendations.length > 0) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-010 SaMD Core",
          activityType: "Clinical Support",
          action: "Deterministic Rule Evaluation",
          recordRef: contextData.patientId || "—",
          details: `${recommendations.length} recommendation(s) flagged for authorized clinician review.`
        });
      }

      return {
        status: "Evaluated",
        clinicianReviewRequired: true,
        ruleVersion: this.ruleVersion,
        recommendations
      };
    },

    /**
     * Bridge to CORE-P1-007 escalation alerts, preserving 10/20/30 min ladder.
     */
    getEscalationStatus() {
      if (!global.CoreEscalationEngine) {
        return this.getSafeStateStatus("Escalation engine unavailable.");
      }
      return {
        ladderMinutes: CoreEscalationEngine.LADDER.map(s => s.minutes),
        activeAlerts: CoreEscalationEngine.getActiveUnacknowledged(true),
        offlineSafeState: this._isOffline(),
        note: "Escalation timers remain active; never reports unverified normal/safe status."
      };
    },

    /**
     * Safe-state fallback when network or service fails.
     * NEVER displays an unverified normal or safe status.
     */
    getSafeStateStatus(reason = "Service or connectivity unavailable.") {
      const pendingAlerts = global.CoreEscalationEngine
        ? CoreEscalationEngine.getActiveUnacknowledged(true).length
        : 0;
      return {
        safeStateActive: true,
        verifiedSafe: false, // Explicit invariant: never claim unverified safe status
        warning: `Clinical Service Warning: ${reason}`,
        outstandingCriticalAlerts: pendingAlerts,
        retryScheduled: true,
        note: "Outstanding critical alerts remain preserved. Pending events sync after recovery."
      };
    }
  };

  global.CoreSaMDCore = SaMDCore;
})(window);
