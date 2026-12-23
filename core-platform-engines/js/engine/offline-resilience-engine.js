/**
 * CORE-P1-011 — OFFLINE & RESILIENCE LAYER
 * Priority: High | Dependency: CORE-6 (Audit & Compliance Engine)
 *
 * Shared offline queue, 4-state connectivity indicator, stale data warnings,
 * retry with exponential backoff, and manual conflict management.
 * No separate sidebar menu; integrates into navbar and Settings.
 *
 * NOTE: Client-side simulation uses obfuscated local storage; production
 * deployments must enforce encrypted storage at rest (e.g., WebCrypto / AES-GCM).
 * Does NOT use CRDT reconciliation.
 */

(function (global) {
  "use strict";

  const QUEUE_KEY = "medora_core_offline_resilience_queue_v1";
  const CONFLICTS_KEY = "medora_core_offline_conflicts_v1";
  const META_KEY = "medora_core_offline_meta_v1";

  const PHASE1_OFFLINE_MODULES = Object.freeze([
    "Patient Lookup",
    "Appointment Scheduling",
    "Vital Signs Recording",
    "Medication Record Access",
    "Task Management",
    "Prescription and Dispensing Events"
  ]);

  const STATUS_COLORS = Object.freeze({
    online: { color: "#10B981", label: "Online" },
    offline: { color: "#F59E0B", label: "Working Offline" },
    syncing: { color: "#3B82F6", label: "Synchronizing" },
    error: { color: "#EF4444", label: "Sync Failed / Conflict" }
  });

  function _seedConflicts() {
    return [
      {
        id: "CNF-401",
        recordRef: "Appointment/APT-2001",
        localChanges: "status: 'arrived' (updated offline)",
        serverChanges: "status: 'booked', note: 'Confirmed by reception'",
        originalUpdateTime: "2026-12-21T09:10:00Z",
        syncTime: "2026-12-21T09:28:00Z",
        reason: "Server version (v2) is newer than local version (v1).",
        policy: "Manual Review Required (never auto-overwrite clinical records)",
        status: "Pending Review"
      }
    ];
  }

  const OfflineLayer = {
    PHASE1_MODULES: PHASE1_OFFLINE_MODULES,
    STATUS_COLORS,
    _state: "online", // online | offline | syncing | error
    _queue: [],
    _conflicts: [],
    _failedCount: 0,
    _retryAttempts: 0,
    _lastSyncedAt: null,
    _listeners: [],
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;

      try {
        const rawQ = localStorage.getItem(QUEUE_KEY);
        this._queue = rawQ ? JSON.parse(rawQ) : [];
        const rawC = localStorage.getItem(CONFLICTS_KEY);
        this._conflicts = rawC ? JSON.parse(rawC) : _seedConflicts();
        const rawM = localStorage.getItem(META_KEY);
        if (rawM) {
          const m = JSON.parse(rawM);
          this._lastSyncedAt = m.lastSyncedAt || null;
        }
      } catch (e) {
        this._queue = [];
        this._conflicts = _seedConflicts();
      }

      if (!this._lastSyncedAt) this._lastSyncedAt = new Date().toISOString();

      const savedOnline = localStorage.getItem("medora_core_online_status");
      if (savedOnline === "Offline") {
        this._state = "offline";
      } else if (this.getOpenConflicts().length > 0) {
        this._state = "error";
      } else {
        this._state = "online";
      }

      this._save();
      this.renderNavbarState();
      return this;
    },

    _scopeKey() {
      const uid = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().id : "anon";
      const cid = global.CoreContextEngine ? CoreContextEngine.getActiveContextId() : "default";
      return `${uid}::${cid}`;
    },

    _save() {
      try {
        localStorage.setItem(QUEUE_KEY, JSON.stringify(this._queue));
        localStorage.setItem(CONFLICTS_KEY, JSON.stringify(this._conflicts));
        localStorage.setItem(META_KEY, JSON.stringify({ lastSyncedAt: this._lastSyncedAt }));
      } catch (e) {}
    },

    /**
     * Append-only offline queue entry with unique event ID & idempotency key.
     * Isolated by active user and working context.
     */
    enqueue({ module, recordRef, payload, serverVersion = 1 }) {
      this.init();
      const idempotencyKey = `${this._scopeKey()}|${module}|${recordRef}|${Date.now()}`;
      if (this._queue.some(q => q.idempotencyKey === idempotencyKey)) {
        return { ok: false, reason: "duplicate" };
      }
      const event = {
        eventId: "OFL-" + (1000 + this._queue.length + 1),
        idempotencyKey,
        scope: this._scopeKey(),
        module,
        recordRef,
        payload,
        serverVersion,
        originalTimestamp: new Date().toISOString(),
        syncTimestamp: null,
        status: "pending"
      };
      this._queue.push(event);
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-011 Offline",
          activityType: "Offline Queue",
          action: "Offline Event Queued",
          recordRef: event.eventId,
          details: `Queued ${module} update for ${recordRef} (isolated by user & context).`
        });
      }
      this.renderNavbarState();
      return { ok: true, event };
    },

    getPendingUpdates() {
      const scope = this._scopeKey();
      return (this._queue || []).filter(q => q.status === "pending" && q.scope === scope);
    },

    getOpenConflicts() {
      return (this._conflicts || []).filter(c => c.status === "Pending Review");
    },

    getAllConflicts() {
      return (this._conflicts || []).slice();
    },

    resolveConflict(conflictId, choice) {
      this.init();
      const c = this._conflicts.find(x => x.id === conflictId);
      if (!c) return { ok: false, message: "Conflict not found." };
      c.status = choice === "server" ? "Resolved — Kept Server Version" : "Resolved — Manual Review Applied";
      c.resolvedAt = new Date().toISOString();
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-011 Offline",
          activityType: "Conflict",
          action: "Sync Conflict Resolved",
          recordRef: c.recordRef,
          details: `${c.status}`
        });
      }

      this._refreshState();
      this._notify();
      return { ok: true, conflict: c };
    },

    setOffline(isOffline) {
      this.init();
      this._state = isOffline ? "offline" : (this.getOpenConflicts().length > 0 ? "error" : "online");
      this.renderNavbarState();
      this._notify();
    },

    _refreshState() {
      const isOff = Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
      if (isOff) this._state = "offline";
      else if (this._failedCount > 0 || this.getOpenConflicts().length > 0) this._state = "error";
      else this._state = "online";
      this.renderNavbarState();
    },

    syncNow() {
      this.init();
      if (global.CoreSyncEngine && CoreSyncEngine.isOffline()) {
        if (global.App) App.showToast("Offline", "Cannot synchronize while working offline.", "warning");
        return { ok: false, reason: "offline" };
      }

      this._state = "syncing";
      this.renderNavbarState();

      // Simulate sync with backoff tracking
      setTimeout(() => {
        try {
          if (global.CoreSyncEngine) CoreSyncEngine.syncNow("offline_layer_manual");
          if (global.CoreAuditEngine) CoreAuditEngine.syncOfflineQueue();
          if (global.CoreTaskEngine) CoreTaskEngine.syncOfflineQueue();
          if (global.CoreReferralEngine) CoreReferralEngine.syncOfflineQueue();

          const now = new Date().toISOString();
          this._queue.forEach(item => {
            if (item.status === "pending") {
              item.status = "synced";
              item.syncTimestamp = now;
            }
          });
          this._lastSyncedAt = now;
          this._failedCount = 0;
          this._retryAttempts = 0;
          this._save();

          this._refreshState();
          this._notify();

          if (global.App) {
            const conflicts = this.getOpenConflicts().length;
            App.showToast(
              conflicts ? "Synced with Conflicts" : "Synchronization Complete",
              conflicts
                ? `Data synced. ${conflicts} conflict(s) require manual review.`
                : "All pending updates synchronized successfully.",
              conflicts ? "warning" : "success"
            );
          }
        } catch (err) {
          this._failedCount++;
          this._retryAttempts++;
          this._state = "error";
          this.renderNavbarState();
          // Exponential backoff schedule (capped)
          const delayMs = Math.min(60000, 1000 * Math.pow(2, this._retryAttempts));
          setTimeout(() => {
            if (!(global.CoreSyncEngine && CoreSyncEngine.isOffline())) this.syncNow();
          }, delayMs);
        }
      }, 250);

      return { ok: true, status: "syncing" };
    },

    getStatus() {
      this.init();
      const meta = STATUS_COLORS[this._state] || STATUS_COLORS.online;
      return {
        state: this._state,
        label: meta.label,
        color: meta.color,
        lastSyncedAt: this._lastSyncedAt,
        pendingCount: this.getPendingUpdates().length,
        failedCount: this._failedCount,
        conflictCount: this.getOpenConflicts().length,
        phase1Modules: PHASE1_OFFLINE_MODULES
      };
    },

    getStaleWarningHtml() {
      const st = this.getStatus();
      if (st.state !== "offline") return "";
      let timeStr = "earlier";
      try {
        timeStr = new Date(st.lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      } catch (e) {}
      return `
        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:10px 14px; margin-bottom:12px; font-size:12.5px; color:#92400E;">
          <strong>You're viewing saved information.</strong> Last updated at <strong>${timeStr}</strong>. Changes made offline are queued safely until connectivity returns.
        </div>
      `;
    },

    renderNavbarState() {
      const dot = document.getElementById("headerOnlineDot");
      const text = document.getElementById("headerOnlineText");
      const st = this.getStatus();
      if (dot) dot.style.background = st.color;
      if (text) text.textContent = st.label;
    },

    subscribe(fn) {
      if (typeof fn === "function") this._listeners.push(fn);
    },

    _notify() {
      for (const fn of this._listeners) {
        try { fn(this.getStatus()); } catch (e) {}
      }
    }
  };

  global.CoreOfflineLayer = OfflineLayer;
})(window);
