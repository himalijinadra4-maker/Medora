/**
 * CORE-P1-012 — ANONYMIZED AI & AGGREGATION LAYER (INFRASTRUCTURE ONLY)
 * Priority: High | Dependency: CORE-16 (reserved boundary — no unapproved scope)
 * Phase: Infrastructure Only — NO visible UI, NO AI dashboard, NO AI sidebar menu.
 *
 * - Strips direct patient identifiers and checks for residual identifying patterns.
 * - Blocks downstream processing if anonymization cannot be verified.
 * - Model training is intentionally DISABLED in Phase 1.
 * - Pauses when offline and never interrupts clinical workflows.
 * - Does NOT introduce AI-generated diagnoses.
 */

(function (global) {
  "use strict";

  const DIRECT_IDENTIFIER_FIELDS = Object.freeze([
    "name",
    "fullName",
    "patientName",
    "ghanaCard",
    "phone",
    "telecom",
    "email",
    "address",
    "residentialAddress",
    "patientId",
    "mrn",
    "identifier"
  ]);

  const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
  const PHONE_RE = /(\+?\d[\d\s-]{7,}\d)/;
  const GHANA_CARD_RE = /GHA-\d{6,12}-\d/i;

  const AIAggregationLayer = {
    phase: "Phase 1 — Infrastructure Only",
    hasUI: false,
    modelTrainingEnabled: false, // Explicitly disabled in Phase 1
    core16Boundary: {
      dependencyId: "CORE-16",
      status: "boundary_reserved",
      note: "Awaiting approved CORE-16 specification. No unapproved scope implemented."
    },
    _featureStore: [],
    _processingHistory: [],
    _humanReviewRequired: true,
    _monitoringSlots: {
      biasMonitoring: "slot_ready",
      explainabilityMonitoring: "slot_ready"
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Strip direct identifiers and produce an anonymized copy.
     */
    stripDirectIdentifiers(rawRecord) {
      if (!rawRecord || typeof rawRecord !== "object") return {};
      const out = {};
      for (const [k, v] of Object.entries(rawRecord)) {
        if (DIRECT_IDENTIFIER_FIELDS.includes(k)) continue;
        if (typeof v === "string") {
          out[k] = v
            .replace(EMAIL_RE, "[REMOVED]")
            .replace(PHONE_RE, "[REMOVED]")
            .replace(GHANA_CARD_RE, "[REMOVED]");
        } else {
          out[k] = JSON.parse(JSON.stringify(v));
        }
      }
      return out;
    },

    /**
     * Validate that no direct identifier or obvious pattern remains.
     * Simple masking alone is NOT accepted as complete anonymization.
     */
    verifyAnonymization(record) {
      const issues = [];
      for (const field of DIRECT_IDENTIFIER_FIELDS) {
        if (Object.prototype.hasOwnProperty.call(record, field)) {
          issues.push(`Direct identifier field retained: ${field}`);
        }
      }
      const serialized = JSON.stringify(record);
      if (EMAIL_RE.test(serialized)) issues.push("Residual email pattern detected.");
      if (GHANA_CARD_RE.test(serialized)) issues.push("Residual Ghana Card pattern detected.");
      if (PHONE_RE.test(serialized)) issues.push("Residual phone number pattern detected.");

      return {
        verified: issues.length === 0,
        issues,
        note: issues.length === 0
          ? "Passed Phase 1 identifier check. Full statistical k-anonymity verification required server-side."
          : "Blocked downstream processing: anonymization not verified."
      };
    },

    /**
     * Collect and stage an anonymized record into the feature store infrastructure.
     * Pauses safely when offline; never interrupts clinical workflows.
     */
    stageRecord(sourceModule, rawRecord) {
      if (this._isOffline()) {
        return { ok: false, status: "paused_offline", message: "Analytics paused while offline." };
      }
      try {
        const anonymized = this.stripDirectIdentifiers(rawRecord);
        const check = this.verifyAnonymization(anonymized);
        const entry = {
          id: "ANM-" + (1000 + this._processingHistory.length + 1),
          sourceModule,
          verified: check.verified,
          issues: check.issues,
          humanReviewRequired: this._humanReviewRequired,
          processedAt: new Date().toISOString()
        };
        this._processingHistory.unshift(entry);

        if (!check.verified) {
          return { ok: false, status: "blocked_unverified", issues: check.issues };
        }

        this._featureStore.push({
          featureId: "FT-" + (1000 + this._featureStore.length + 1),
          sourceModule,
          attributes: anonymized,
          stagedAt: entry.processedAt
        });
        return { ok: true, status: "staged_for_future_pipeline", entry };
      } catch (err) {
        return { ok: false, status: "analytics_error_isolated", message: err && err.message };
      }
    },

    /**
     * Training is intentionally blocked in Phase 1.
     */
    startModelTraining() {
      return {
        ok: false,
        status: "disabled_phase_1",
        message: "Model training is disabled in Phase 1 (Infrastructure Only)."
      };
    },

    getInfrastructureStatus() {
      return {
        phase: this.phase,
        hasUI: this.hasUI,
        modelTrainingEnabled: this.modelTrainingEnabled,
        pausedOffline: this._isOffline(),
        stagedFeatureCount: this._featureStore.length,
        processingHistoryCount: this._processingHistory.length,
        humanReviewRequired: this._humanReviewRequired,
        core16Boundary: this.core16Boundary,
        monitoringSlots: this._monitoringSlots
      };
    }
  };

  global.CoreAIAggregation = AIAggregationLayer;
})(window);
