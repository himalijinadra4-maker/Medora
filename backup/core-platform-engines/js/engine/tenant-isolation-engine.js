/**
 * CORE-P1-014 — MULTI-TENANT DATA ISOLATION (BACKGROUND INFRASTRUCTURE)
 * Priority: High | Dependency: CORE-4 (Professional Identity & Permissions)
 *
 * Enforces facility-level data boundaries across the clinical data plane while
 * keeping non-clinical control-plane services shared.
 * No separate sidebar menu or management page.
 *
 * NOTE: Client-side simulation only. Production deployments must enforce
 * database row-level security (RLS), server-validated tenant IDs, and API authz.
 */

(function (global) {
  "use strict";

  const ISOLATED_DOMAINS = Object.freeze([
    "patients",
    "appointments",
    "medicalHistory",
    "labReports",
    "prescriptions",
    "clinicalDocuments",
    "billingRecords",
    "staffRecords",
    "inventory",
    "tasksAndAlerts"
  ]);

  const SHARED_CONTROL_PLANE = Object.freeze([
    "authentication",
    "professionalIdentity",
    "billingOrchestration",
    "notifications",
    "platformConfiguration"
  ]);

  const TenantIsolationEngine = {
    ISOLATED_DOMAINS,
    SHARED_CONTROL_PLANE,

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    getActiveTenant() {
      if (!global.CoreContextEngine) return null;
      return CoreContextEngine.getActiveContext();
    },

    /**
     * Builds a tenant-isolated cache/storage key so facility data never collides.
     */
    scopedKey(domain, baseKey) {
      const tenant = this.getActiveTenant();
      const tenantId = tenant ? tenant.id : "UNVERIFIED";
      return `tenant::${tenantId}::${domain}::${baseKey}`;
    },

    /**
     * Validates that access to a facility-scoped resource matches the active context.
     * Offline policy: blocks tenant resolution if facility identity cannot be verified;
     * NEVER falls back to another facility's data.
     */
    assertAccess(targetFacilityId, resourceDomain) {
      if (!ISOLATED_DOMAINS.includes(resourceDomain)) {
        return { allowed: true, plane: "shared_control_plane" };
      }

      if (this._isOffline()) {
        return {
          allowed: false,
          reason: "Online tenant verification required. Will not fall back to another facility."
        };
      }

      const active = this.getActiveTenant();
      if (!active || !active.id) {
        return {
          allowed: false,
          reason: "Active facility identity could not be verified."
        };
      }

      if (targetFacilityId && targetFacilityId !== active.id) {
        if (global.CoreAuditEngine) {
          CoreAuditEngine.recordEvent({
            module: "CORE-P1-014 Tenant Isolation",
            activityType: "Security",
            action: "Cross-Facility Access Blocked",
            recordRef: `${resourceDomain}/${targetFacilityId}`,
            facility: active.name,
            status: "Blocked",
            details: `Prevented cross-tenant read from ${targetFacilityId} while active in ${active.id}.`
          });
        }
        return {
          allowed: false,
          reason: `Cross-facility access denied. Active tenant is ${active.name} (${active.id}).`
        };
      }

      return { allowed: true, plane: "isolated_clinical_data_plane", tenantId: active.id };
    },

    filterTenantRecords(records, domain = "patients") {
      if (!Array.isArray(records)) return [];
      const check = this.assertAccess(this.getActiveTenant()?.id, domain);
      if (!check.allowed) return [];
      const activeId = this.getActiveTenant()?.id;
      return records.filter(r => !r.contextId || r.contextId === activeId);
    }
  };

  global.CoreTenantIsolation = TenantIsolationEngine;
})(window);
