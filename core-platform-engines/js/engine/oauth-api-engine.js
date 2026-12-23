/**
 * CORE-P1-015 — API AUTHENTICATION (OAUTH 2.0) — INFRASTRUCTURE ONLY
 * Priority: Medium | Dependency: CORE-4 (Professional Identity & Permissions)
 *
 * Shared backend authentication contract for registered external systems
 * (pharmacies, insurers, external labs, diagnostic centres, partner hospitals).
 *
 * SECURITY INVARIANTS:
 *  - No client secrets or credentials stored in frontend code.
 *  - Sensitive tokens are NEVER written to activity/audit logs.
 *  - No public FHIR endpoints exposed.
 *  - Kept completely separate from normal professional login.
 *  - No separate UI management screen.
 */

(function (global) {
  "use strict";

  const REGISTERED_APPS = Object.freeze([
    { appId: "EXT-PHARM-01", name: "Partner Pharmacy Connector", type: "External Pharmacy", allowedScopes: ["prescriptions:read"], facilityId: "CTX-HOSP-001", active: true },
    { appId: "EXT-INS-01", name: "National Insurance Gateway", type: "Insurance Provider", allowedScopes: ["claims:submit", "claims:status"], facilityId: "CTX-HOSP-001", active: true },
    { appId: "EXT-LIS-01", name: "External Lab Interface", type: "External Laboratory", allowedScopes: ["lab_orders:read", "lab_results:write"], facilityId: "CTX-HOSP-001", active: true },
    { appId: "EXT-DIAG-01", name: "Partner Diagnostic Centre", type: "Diagnostic Centre", allowedScopes: ["imaging_orders:read"], facilityId: "CTX-HOSP-002", active: true }
  ]);

  const OAuthApiEngine = {
    _revokedTokenIds: new Set(),
    _processedRequestKeys: new Set(),

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    getRegisteredAppsMetadata() {
      // Metadata only — never includes credentials or secrets
      return REGISTERED_APPS.map(a => ({
        appId: a.appId,
        name: a.name,
        type: a.type,
        allowedScopes: a.allowedScopes.slice(),
        facilityId: a.facilityId,
        active: a.active
      }));
    },

    /**
     * Simulate OAuth 2.0 client_credentials token check & issuance.
     * Raw tokens are never logged.
     */
    issueScopedToken({ appId, requestedScopes = [], facilityId }) {
      if (this._isOffline()) {
        return { ok: false, reason: "offline_rejected", message: "External authentication requires online verification." };
      }
      const app = REGISTERED_APPS.find(a => a.appId === appId && a.active);
      if (!app) {
        this._logAuth(appId, "Rejected — Unregistered App", facilityId);
        return { ok: false, reason: "invalid_client" };
      }
      if (facilityId && app.facilityId !== facilityId) {
        this._logAuth(appId, "Rejected — Facility Scope Mismatch", facilityId);
        return { ok: false, reason: "facility_forbidden" };
      }
      const grantedScopes = requestedScopes.filter(s => app.allowedScopes.includes(s));
      if (grantedScopes.length === 0) {
        this._logAuth(appId, "Rejected — Insufficient Scope", app.facilityId);
        return { ok: false, reason: "invalid_scope" };
      }

      const tokenId = "TOK-" + Date.now().toString(36).toUpperCase();
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      this._logAuth(appId, `Token Issued (${grantedScopes.join(", ")})`, app.facilityId);

      // Return opaque descriptor (no secrets stored or logged)
      return {
        ok: true,
        tokenType: "Bearer",
        tokenId,
        appId: app.appId,
        facilityId: app.facilityId,
        scopes: grantedScopes,
        expiresAt
      };
    },

    validateRequest({ token, requiredScope, idempotencyKey }) {
      if (this._isOffline()) return { ok: false, reason: "offline_rejected" };
      if (!token || !token.tokenId || this._revokedTokenIds.has(token.tokenId)) {
        return { ok: false, reason: "invalid_or_revoked_token" };
      }
      if (new Date(token.expiresAt).getTime() <= Date.now()) {
        return { ok: false, reason: "token_expired" };
      }
      if (!token.scopes.includes(requiredScope)) {
        this._logAuth(token.appId, `Denied Scope: ${requiredScope}`, token.facilityId);
        return { ok: false, reason: "scope_denied" };
      }
      if (idempotencyKey && this._processedRequestKeys.has(idempotencyKey)) {
        return { ok: false, reason: "duplicate_request" };
      }
      if (idempotencyKey) this._processedRequestKeys.add(idempotencyKey);
      return { ok: true, appId: token.appId, facilityId: token.facilityId };
    },

    revokeToken(tokenId, appId = "unknown") {
      if (!tokenId) return false;
      this._revokedTokenIds.add(tokenId);
      this._logAuth(appId, "Token Revoked", "");
      return true;
    },

    _logAuth(appId, outcome, facilityId) {
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-015 OAuth 2.0",
          activityType: "API Auth",
          action: outcome,
          recordRef: appId || "unknown-app",
          facility: facilityId || "Shared",
          details: "External integration authentication event (no tokens or secrets recorded)."
        });
      }
    }
  };

  global.CoreOAuthEngine = OAuthApiEngine;
})(window);
