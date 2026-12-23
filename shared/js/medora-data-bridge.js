/**
 * MEDORA-DATA-BRIDGE.JS — Shared Cross-Portal Demo Data Bridge
 *
 * Lightweight, versioned localStorage + BroadcastChannel/storage-event bus
 * for same-origin Medora portal demos.
 *
 * IMPORTANT:
 * - Preserves existing portal stores (e.g., medora_shared_lab_orders_v1 SCHEMA_VERSION 4,
 *   medora_reception_store_v6, medora_published_staff_tasks_v1, medora_imaging_portal_state_v2).
 * - Never clears localStorage or sessionStorage globally.
 * - Never stores real patient data, passwords, or auth secrets.
 * - Single-origin browser demo persistence only (not multi-user/cross-device production sync).
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_shared_bridge_v1";
  const SCHEMA_VERSION = 1;
  const CHANNEL_NAME = "medora_shared_bridge_channel_v1";

  const COLLECTIONS = [
    "employees",
    "patients",
    "appointments",
    "encounters",
    "vitals",
    "labOrders",
    "imagingOrders",
    "radiologyReports",
    "invoices",
    "claims",
    "referrals",
    "leaveRequests",
    "shifts",
    "attendanceRecords",
    "payslips",
    "staffTasks",
    "incidents",
    "resourceRequests",
    "permissions",
    "departments",
    "hospitalConfig",
    "supportTickets",
    "notifications",
    "auditEvents"
  ];

  const listeners = new Set();
  let channel = null;

  function _emptyState() {
    const data = {};
    for (const col of COLLECTIONS) data[col] = [];
    return {
      schemaVersion: SCHEMA_VERSION,
      hospitalName: "Medora Hospital",
      updatedAt: new Date().toISOString(),
      data
    };
  }

  function _safeRead() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return _emptyState();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || !parsed.data) return _emptyState();
      for (const col of COLLECTIONS) {
        if (!Array.isArray(parsed.data[col])) parsed.data[col] = [];
      }
      if (!parsed.schemaVersion) parsed.schemaVersion = SCHEMA_VERSION;
      return parsed;
    } catch (_err) {
      return _emptyState();
    }
  }

  function _safeWrite(state, meta) {
    state.schemaVersion = SCHEMA_VERSION;
    state.updatedAt = new Date().toISOString();
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      return false;
    }
    const payload = { type: "bridge:update", meta: meta || {}, updatedAt: state.updatedAt };
    _emit(payload);
    if (channel) {
      try { channel.postMessage(payload); } catch (_err) {}
    }
    return true;
  }

  function _emit(payload) {
    listeners.forEach((fn) => {
      try { fn(payload); } catch (_err) {}
    });
  }

  function _genId(prefix) {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  const MedoraBridge = {
    STORAGE_KEY,
    SCHEMA_VERSION,
    HOSPITAL_NAME: "Medora Hospital",

    init() {
      if (typeof global.BroadcastChannel === "function" && !channel) {
        try {
          channel = new global.BroadcastChannel(CHANNEL_NAME);
          channel.onmessage = (ev) => _emit(ev.data || { type: "bridge:update" });
        } catch (_err) {}
      }
      global.addEventListener("storage", (ev) => {
        if (ev.key === STORAGE_KEY) {
          _emit({ type: "bridge:storage", updatedAt: new Date().toISOString() });
        }
      });
      return this;
    },

    list(collection) {
      if (!COLLECTIONS.includes(collection)) return [];
      return _safeRead().data[collection].slice();
    },

    findById(collection, id) {
      if (!id) return null;
      return this.list(collection).find((r) => r && r.id === id) || null;
    },

    upsert(collection, record, sourcePortal) {
      if (!COLLECTIONS.includes(collection) || !record || typeof record !== "object") return null;
      const state = _safeRead();
      const col = state.data[collection];
      const id = record.id || _genId(collection.slice(0, 3).toUpperCase());
      const now = new Date().toISOString();
      const idx = col.findIndex((r) => r && r.id === id);

      if (idx >= 0) {
        col[idx] = Object.assign({}, col[idx], record, { id, updatedAt: now, updatedByPortal: sourcePortal || col[idx].updatedByPortal || "unknown" });
      } else {
        col.unshift(Object.assign({ createdAt: now, sourcePortal: sourcePortal || "unknown" }, record, { id, updatedAt: now }));
      }

      if (!_safeWrite(state, { collection, id, action: idx >= 0 ? "update" : "create", sourcePortal })) {
        return null;
      }
      return idx >= 0 ? col[idx] : col[0];
    },

    updateStatus(collection, id, status, meta) {
      const existing = this.findById(collection, id);
      if (!existing) return null;
      const updated = this.upsert(
        collection,
        Object.assign({}, existing, {
          status,
          statusHistory: [
            ...(Array.isArray(existing.statusHistory) ? existing.statusHistory : []),
            { status, at: new Date().toISOString(), by: (meta && meta.by) || "system", note: (meta && meta.note) || "" }
          ]
        }),
        meta && meta.sourcePortal
      );
      return updated;
    },

    logAudit(event) {
      return this.upsert("auditEvents", Object.assign({
        id: _genId("AUD"),
        timestamp: new Date().toISOString(),
        category: "Workflow"
      }, event), event && event.sourcePortal);
    },

    notify(notification) {
      return this.upsert("notifications", Object.assign({
        id: _genId("NTF"),
        unread: true,
        timestamp: new Date().toISOString()
      }, notification), notification && notification.sourcePortal);
    },

    /** Read-only snapshot of existing canonical shared Lab orders (v4) without altering them. */
    getSharedLabOrders() {
      try {
        const raw = global.localStorage.getItem("medora_shared_lab_orders_v1");
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.orders)) return parsed.orders;
        return [];
      } catch (_err) {
        return [];
      }
    },

    /** Read-only snapshot of existing published staff tasks without altering them. */
    getPublishedStaffTasks() {
      try {
        const raw = global.localStorage.getItem("medora_published_staff_tasks_v1");
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.tasks) ? parsed.tasks : []);
      } catch (_err) {
        return [];
      }
    },

    subscribe(fn) {
      if (typeof fn !== "function") return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };

  global.MedoraBridge = MedoraBridge.init();
})(window);
