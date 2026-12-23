/**
 * CORE-P1-006 — AUDIT & COMPLIANCE ENGINE
 * Priority: High | Dependency: All Platform Modules
 *
 * Shared append-only, hash-chained audit service powering existing Audit Log screens.
 * NOTE: Client-side demo simulation using deterministic hash chaining.
 * Production deployments must enforce append-only storage, cryptographic signing,
 * and 7-year retention server-side.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_audit_chain_v1";
  const OFFLINE_QUEUE_KEY = "medora_core_audit_offline_queue_v1";
  const RETENTION_YEARS = 7;

  // Deterministic lightweight hash for demo hash-chain integrity verification
  function computeHash(input) {
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
  }

  function _seedChain() {
    const seeds = [
      {
        eventId: "EVT-10001",
        timestamp: "2026-12-21T08:00:00Z",
        user: "System",
        role: "Platform Engine",
        portal: "Core Platform Engines",
        module: "CORE-P1-001 FHIR",
        activityType: "Engine Init",
        action: "FHIR R4 Data Model Initialized",
        recordRef: "CORE-P1-001",
        facility: "Medora Hospital",
        status: "Verified",
        reason: "Startup initialization",
        prevValue: "",
        newValue: "v4.0.1 (mock-demo)",
        details: "Loaded 6 mapped clinical domains with no public endpoints."
      },
      {
        eventId: "EVT-10002",
        timestamp: "2026-12-21T08:15:00Z",
        user: "Ananya Deshmukh",
        role: "Platform Architect",
        portal: "Core Platform Engines",
        module: "CORE-P1-002 Context",
        activityType: "Context Switch",
        action: "Active Context Selected",
        recordRef: "CTX-HOSP-001",
        facility: "Medora Hospital",
        status: "Verified",
        reason: "Session startup",
        prevValue: "None",
        newValue: "Medora Hospital (Hospital)",
        details: "Selected authorized primary hospital workspace."
      },
      {
        eventId: "EVT-10003",
        timestamp: "2026-12-21T08:25:00Z",
        user: "Identity Steward",
        role: "Identity Steward",
        portal: "Identity Steward",
        module: "CORE-P1-004 Identity",
        activityType: "Affiliation",
        action: "Affiliation Request Queued",
        recordRef: "AFF-3018",
        facility: "Medora Hospital",
        status: "Verified",
        reason: "Cardiology onboarding",
        prevValue: "None",
        newValue: "Pending Review",
        details: "Queued hospital affiliation request for Dr. Arjun Mehta."
      },
      {
        eventId: "EVT-10004",
        timestamp: "2026-12-21T08:40:00Z",
        user: "System Policy",
        role: "Platform Engine",
        portal: "Core Platform Engines",
        module: "CORE-P1-003 Consent",
        activityType: "Consent",
        action: "Patient Restriction Enforced",
        recordRef: "PAT-1002",
        facility: "Medora Hospital",
        status: "Verified",
        reason: "Patient directive",
        prevValue: "Default",
        newValue: "Notes/Diagnoses Restricted",
        details: "Restricted sensitive categories per patient consent record."
      },
      {
        eventId: "EVT-10005",
        timestamp: "2026-12-21T09:00:00Z",
        user: "Escalation Engine",
        role: "Platform Engine",
        portal: "Nurse Portal",
        module: "CORE-P1-007 Escalation",
        activityType: "Critical Alert",
        action: "Critical Alert Created",
        recordRef: "ALT-7001",
        facility: "Medora Hospital",
        status: "Verified",
        reason: "Threshold breach reported",
        prevValue: "",
        newValue: "New Critical Alert",
        details: "Initial alert routed to assigned responsible professional."
      }
    ];

    const chain = [];
    let prevHash = "0000000000000000";
    for (const s of seeds) {
      const payload = `${prevHash}|${s.eventId}|${s.timestamp}|${s.user}|${s.action}|${s.recordRef}`;
      const hash = computeHash(payload);
      chain.push(Object.assign({}, s, { prevHash, hash }));
      prevHash = hash;
    }
    return chain;
  }

  const AuditEngine = {
    RETENTION_YEARS,
    _events: null,
    _offlineQueue: [],
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._events = raw ? JSON.parse(raw) : _seedChain();
        const rawQ = localStorage.getItem(OFFLINE_QUEUE_KEY);
        this._offlineQueue = rawQ ? JSON.parse(rawQ) : [];
      } catch (e) {
        this._events = _seedChain();
        this._offlineQueue = [];
      }
      this._save();
      if (global.CoreSyncEngine) {
        CoreSyncEngine.subscribe(st => {
          if (!st.offline) this.syncOfflineQueue();
        });
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._events));
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(this._offlineQueue));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    /**
     * Append-only event recording. No edit or delete API exists.
     */
    recordEvent(entry = {}) {
      this.init();
      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile() : { name: "Platform User", roleLabel: "Platform Architect" };
      const ctx = global.CoreContextEngine ? CoreContextEngine.getActiveContext() : { name: "Medora Hospital" };

      const eventId = entry.eventId || ("EVT-" + (10001 + this._events.length + this._offlineQueue.length));
      const base = {
        eventId,
        timestamp: entry.timestamp || new Date().toISOString(),
        user: entry.user || prof.name,
        role: entry.role || prof.roleLabel || "Authorized User",
        portal: entry.portal || "Core Platform Engines",
        module: entry.module || "CORE-P1-006 Audit",
        activityType: entry.activityType || "Activity",
        action: entry.action || "Action Logged",
        recordRef: entry.recordRef || "—",
        facility: entry.facility || ctx.name,
        status: this._isOffline() ? "Queued Offline" : (entry.status || "Verified"),
        reason: entry.reason || "",
        prevValue: entry.prevValue || "",
        newValue: entry.newValue || "",
        details: entry.details || ""
      };

      // Deduplicate by eventId
      if (this._events.some(e => e.eventId === base.eventId) || this._offlineQueue.some(e => e.eventId === base.eventId)) {
        return null;
      }

      if (this._isOffline()) {
        this._offlineQueue.push(base);
        this._save();
        return base;
      }

      const prevHash = this._events.length > 0 ? this._events[this._events.length - 1].hash : "0000000000000000";
      const hash = computeHash(`${prevHash}|${base.eventId}|${base.timestamp}|${base.user}|${base.action}|${base.recordRef}`);
      const chained = Object.assign({}, base, { prevHash, hash });
      this._events.push(chained);
      this._save();
      return chained;
    },

    syncOfflineQueue() {
      if (!this._offlineQueue.length || this._isOffline()) return 0;
      let synced = 0;
      const pending = this._offlineQueue.slice();
      this._offlineQueue = [];
      for (const item of pending) {
        if (this._events.some(e => e.eventId === item.eventId)) continue;
        item.status = "Verified";
        const prevHash = this._events.length > 0 ? this._events[this._events.length - 1].hash : "0000000000000000";
        const hash = computeHash(`${prevHash}|${item.eventId}|${item.timestamp}|${item.user}|${item.action}|${item.recordRef}`);
        this._events.push(Object.assign({}, item, { prevHash, hash }));
        synced++;
      }
      this._save();
      return synced;
    },

    verifyIntegrity() {
      this.init();
      let prevHash = "0000000000000000";
      for (let i = 0; i < this._events.length; i++) {
        const e = this._events[i];
        const expected = computeHash(`${prevHash}|${e.eventId}|${e.timestamp}|${e.user}|${e.action}|${e.recordRef}`);
        if (e.prevHash !== prevHash || e.hash !== expected) {
          return { valid: false, brokenAt: e.eventId, checked: i + 1, total: this._events.length };
        }
        prevHash = e.hash;
      }
      return {
        valid: true,
        checked: this._events.length,
        total: this._events.length,
        queuedOffline: this._offlineQueue.length,
        retentionYears: RETENTION_YEARS
      };
    },

    getEvents(filters = {}) {
      this.init();
      const combined = [...this._events, ...this._offlineQueue].slice().reverse();
      const q = String(filters.search || "").trim().toLowerCase();

      return combined.filter(e => {
        if (q && !`${e.eventId} ${e.user} ${e.action} ${e.recordRef} ${e.module}`.toLowerCase().includes(q)) return false;
        if (filters.portal && filters.portal !== "all" && e.portal !== filters.portal) return false;
        if (filters.activityType && filters.activityType !== "all" && e.activityType !== filters.activityType) return false;
        if (filters.facility && filters.facility !== "all" && e.facility !== filters.facility) return false;
        if (filters.dateFrom && e.timestamp.slice(0, 10) < filters.dateFrom) return false;
        if (filters.dateTo && e.timestamp.slice(0, 10) > filters.dateTo) return false;
        return true;
      });
    },

    getEventById(eventId) {
      this.init();
      return [...this._events, ...this._offlineQueue].find(e => e.eventId === eventId) || null;
    },

    exportCsv(filters = {}) {
      const rows = this.getEvents(filters);
      const headers = ["Event ID", "Date & Time", "User", "Role", "Portal", "Module", "Action", "Record Reference", "Facility", "Status"];
      const esc = v => `"${String(v || "").replace(/"/g, '""')}"`;
      const lines = [headers.join(",")];
      rows.forEach(r => {
        lines.push([r.eventId, r.timestamp, r.user, r.role, r.portal, r.module, r.action, r.recordRef, r.facility, r.status].map(esc).join(","));
      });
      this.recordEvent({
        module: "CORE-P1-006 Audit",
        activityType: "Report",
        action: "Audit Report Downloaded (CSV)",
        recordRef: `${rows.length} events`,
        reason: "Authorized compliance export"
      });
      return lines.join("\n");
    }
  };

  global.CoreAuditEngine = AuditEngine;
})(window);
