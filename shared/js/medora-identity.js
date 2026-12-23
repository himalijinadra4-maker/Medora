/**
 * MEDORA-IDENTITY.JS — Authoritative Explicit Employee Identity Resolver
 *
 * Maps portal-specific account IDs (e.g. NUR-1024, LAB-2042) to authoritative
 * HR employee IDs (e.g. EMP-003) ONLY via explicit linkedStaffId records or
 * exact ID equality in MedoraBridge("employees").
 *
 * STRICT RULES:
 * - Never matches by employee name, email, or role alone.
 * - Never falls back to hardcoded demo IDs (DOC-101, REC-101, NUR-1024, etc.).
 * - Prevents accidental duplicate links or silent overwrites.
 * - Never stores credentials, passwords, or real patient data.
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_identity_links_v1";
  const SCHEMA_VERSION = 1;

  function _readStore() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { schemaVersion: SCHEMA_VERSION, links: {} };
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.links && typeof parsed.links === "object") {
        return parsed;
      }
    } catch (_e) {}
    return { schemaVersion: SCHEMA_VERSION, links: {} };
  }

  function _writeStore(store) {
    store.schemaVersion = SCHEMA_VERSION;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function _linkKey(portal, portalAccountId) {
    return `${String(portal || "").trim().toLowerCase()}::${String(portalAccountId || "").trim()}`;
  }

  const MedoraIdentity = {
    STORAGE_KEY,
    SCHEMA_VERSION,

    /**
     * Resolve explicit HR employee ID (linkedStaffId) for a portal account.
     * Returns null if unlinked — never fabricates or falls back to a dummy ID.
     */
    getLinkedStaffId(portal, portalAccountId) {
      const acct = String(portalAccountId || "").trim();
      if (!acct) return null;

      // 1. Explicit link table takes highest precedence (including explicit Unlinked state!)
      const store = _readStore();
      const entry = store.links[_linkKey(portal, acct)];
      if (entry) {
        if (entry.status === "Unlinked") return null; // Never auto-relink an explicitly unlinked account
        if (entry.status === "Active" && entry.linkedStaffId) {
          // Verify linked HR employee still exists when bridge is available
          if (global.MedoraBridge && typeof global.MedoraBridge.findById === "function") {
            const exists = global.MedoraBridge.findById("employees", entry.linkedStaffId);
            if (!exists) return null;
          }
          return entry.linkedStaffId;
        }
      }

      // 2. Exact unambiguous ID match against HR employee master (never name/email/role)
      if (global.MedoraBridge && typeof global.MedoraBridge.findById === "function") {
        const direct = global.MedoraBridge.findById("employees", acct);
        if (direct && direct.id === acct) {
          return direct.id;
        }
      }

      return null;
    },

    /** Return authoritative HR employee record for a portal account, or null if unlinked. */
    getCurrentEmployee(portal, portalAccountId) {
      const staffId = this.getLinkedStaffId(portal, portalAccountId);
      if (!staffId || !global.MedoraBridge) return null;
      return global.MedoraBridge.findById("employees", staffId) || null;
    },

    /** True only when an explicit link or exact HR ID match exists. */
    isLinked(portal, portalAccountId) {
      return Boolean(this.getLinkedStaffId(portal, portalAccountId));
    },

    /** Explicitly link a portal account ID to an existing HR employee ID. */
    linkAccount({ portal, portalAccountId, hrEmployeeId, role, linkedBy }) {
      const p = String(portal || "").trim();
      const acct = String(portalAccountId || "").trim();
      const empId = String(hrEmployeeId || "").trim();
      if (!p || !acct || !empId) {
        return { ok: false, error: "Portal, portal account ID, and HR employee ID are all required." };
      }

      // Verify target HR employee exists in bridge if available
      if (global.MedoraBridge && typeof global.MedoraBridge.findById === "function") {
        const hrEmp = global.MedoraBridge.findById("employees", empId);
        if (!hrEmp) {
          return { ok: false, error: `HR employee record '${empId}' not found in HR master.` };
        }
      }

      const store = _readStore();
      const key = _linkKey(p, acct);

      // Prevent silent overwrite of an existing different link
      if (store.links[key] && store.links[key].status === "Active" && store.links[key].linkedStaffId !== empId) {
        return { ok: false, error: `Account '${acct}' is already linked to '${store.links[key].linkedStaffId}'. Unlink first before reassigning.` };
      }

      // Prevent linking the same HR employee ID to two different active accounts on the same portal
      const dupEmp = Object.values(store.links).find(l =>
        l && l.status === "Active" && l.portal === p && l.linkedStaffId === empId && l.portalAccountId !== acct
      );
      if (dupEmp) {
        return { ok: false, error: `HR employee '${empId}' is already linked to portal account '${dupEmp.portalAccountId}' on ${p}.` };
      }

      store.links[key] = {
        portal: p,
        portalAccountId: acct,
        linkedStaffId: empId,
        role: role || "",
        linkedBy: linkedBy || "admin",
        linkedAt: new Date().toISOString(),
        status: "Active"
      };

      if (!_writeStore(store)) {
        return { ok: false, error: "Failed to persist identity link to storage." };
      }

      if (global.MedoraBridge && typeof global.MedoraBridge.logAudit === "function") {
        global.MedoraBridge.logAudit({
          action: "Link Portal Account to HR Employee",
          category: "Identity Mapping",
          recordId: empId,
          sourcePortal: p,
          details: `Linked ${p}:${acct} -> ${empId} by ${linkedBy || "admin"}`
        });
      }

      return { ok: true, link: store.links[key] };
    },

    unlinkAccount(portal, portalAccountId, actor) {
      const store = _readStore();
      const key = _linkKey(portal, portalAccountId);
      if (!store.links[key]) return { ok: false, error: "No active link found." };
      const prev = store.links[key];
      prev.status = "Unlinked";
      prev.unlinkedAt = new Date().toISOString();
      prev.unlinkedBy = actor || "admin";
      if (!_writeStore(store)) {
        return { ok: false, error: "Failed to persist unlink operation." };
      }
      if (global.MedoraBridge && typeof global.MedoraBridge.logAudit === "function") {
        global.MedoraBridge.logAudit({
          action: "Unlink Portal Account from HR Employee",
          category: "Identity Mapping",
          recordId: prev.linkedStaffId,
          sourcePortal: prev.portal,
          details: `Unlinked ${prev.portal}:${prev.portalAccountId} from ${prev.linkedStaffId} by ${actor || "admin"}`
        });
      }
      return { ok: true, link: prev };
    },

    listLinks() {
      return Object.values(_readStore().links || {});
    },

    /**
     * Safe, idempotent synthetic demo seed for Sarah Johnson (NUR-1024 <-> EMP-024 <-> STF-NUR-24).
     * Never overwrites existing links, never re-links an explicitly Unlinked account,
     * and never touches Ama Darko (EMP-003), Abena Boateng (STF-NUR-01), or Grace Owusu (STF-NUR-02).
     */
    ensureSarahJohnsonDemoSeed() {
      try {
        if (global.MedoraBridge && typeof global.MedoraBridge.findById === "function") {
          if (!global.MedoraBridge.findById("employees", "EMP-024")) {
            global.MedoraBridge.upsert("employees", {
              id: "EMP-024",
              employeeId: "EMP-024",
              facilityStaffId: "STF-NUR-24",
              portalAccountId: "NUR-1024",
              name: "Sarah Johnson, RN",
              role: "Nurse",
              designation: "Registered Nurse",
              department: "General Medicine & Ward 2",
              facility: "Medora Hospital",
              status: "Active"
            }, "hr-payroll");
          }
        }
        const store = _readStore();
        let dirty = false;
        ["nurse-portal", "nurse-portal-live"].forEach((portal) => {
          const k = _linkKey(portal, "NUR-1024");
          if (!store.links[k]) {
            store.links[k] = {
              portal,
              portalAccountId: "NUR-1024",
              facilityStaffId: "STF-NUR-24",
              linkedStaffId: "EMP-024",
              role: "Nurse",
              linkedBy: "System Demo Seed",
              linkedAt: new Date().toISOString(),
              status: "Active"
            };
            dirty = true;
          }
        });
        if (dirty) _writeStore(store);
      } catch (_e) {}
    }
  };

  MedoraIdentity.ensureSarahJohnsonDemoSeed();
  global.MedoraIdentity = MedoraIdentity;
})(window);
