/**
 * CORE-P1-001 — BACKGROUND SYNCHRONIZATION & OFFLINE READ-ONLY ENGINE
 *
 * Policies:
 *  - Read-only offline behavior: when offline, cached reads remain available
 *    and write operations are blocked rather than mutated silently.
 *  - Background synchronization: periodically pulls/pushes with the active
 *    data provider (mock provider in demo mode; swappable production adapter).
 *  - Conflict resolution: SERVER DATA ALWAYS TAKES PRIORITY.
 */

(function (global) {
  "use strict";

  const CACHE_KEY = "medora_core_p1_001_fhir_cache_v1";
  const SYNC_META_KEY = "medora_core_p1_001_sync_meta_v1";

  const SyncEngine = {
    _provider: null,
    _cache: null,
    _offline: false,
    _syncing: false,
    _intervalId: null,
    _intervalMs: 60000,
    _pendingOutbox: [],
    _listeners: [],
    _meta: {
      mode: "mock-demo",
      conflictPolicy: "server_wins",
      offlinePolicy: "read_only",
      lastSyncedAt: null,
      lastSyncStatus: "initialized",
      syncRuns: 0,
      conflictsResolved: []
    },

    init(provider) {
      this._provider = provider || global.CoreMockDataProvider;
      this._meta.mode = this._provider ? (this._provider.mode || "custom-adapter") : "unconfigured";

      // Load saved offline preference if any
      const savedStatus = localStorage.getItem("medora_core_online_status");
      this._offline = savedStatus === "Offline" || (typeof navigator !== "undefined" && navigator.onLine === false);

      // Load persisted meta/cache if present
      this._loadFromStorage();

      // Hydrate immediately if cache is empty
      if (!this._cache && this._provider) {
        this._cache = this._provider.pullServerSnapshot();
        this._meta.lastSyncedAt = new Date().toISOString();
        this._meta.lastSyncStatus = this._offline ? "offline_cache_loaded" : "synced";
        this._meta.syncRuns = 1;
        this._saveToStorage();
      }

      // Listen for browser connectivity changes
      if (typeof window !== "undefined") {
        window.addEventListener("offline", () => this.setOfflineMode(true, "network_event"));
        window.addEventListener("online", () => {
          this.setOfflineMode(false, "network_event");
          this.syncNow("reconnect");
        });
      }

      // Start background sync loop
      this.startBackgroundSync();
      return this;
    },

    /**
     * Swap in a future production backend adapter without touching consumers.
     */
    setProductionAdapter(adapter) {
      if (!adapter || typeof adapter.pullServerSnapshot !== "function") {
        throw new Error("Production adapter must implement pullServerSnapshot().");
      }
      this._provider = adapter;
      this._meta.mode = adapter.mode || "production";
      this._notify();
    },

    _loadFromStorage() {
      try {
        const rawCache = localStorage.getItem(CACHE_KEY);
        if (rawCache) this._cache = JSON.parse(rawCache);
        const rawMeta = localStorage.getItem(SYNC_META_KEY);
        if (rawMeta) {
          const parsed = JSON.parse(rawMeta);
          this._meta = Object.assign({}, this._meta, parsed);
        }
      } catch (e) {
        this._cache = null;
      }
    },

    _saveToStorage() {
      try {
        if (this._cache) localStorage.setItem(CACHE_KEY, JSON.stringify(this._cache));
        localStorage.setItem(SYNC_META_KEY, JSON.stringify(this._meta));
      } catch (e) {
        // Ignore storage quota errors in demo environments
      }
    },

    startBackgroundSync() {
      if (this._intervalId) clearInterval(this._intervalId);
      this._intervalId = setInterval(() => {
        if (!this._offline) {
          this.syncNow("background_interval");
        }
      }, this._intervalMs);
    },

    stopBackgroundSync() {
      if (this._intervalId) {
        clearInterval(this._intervalId);
        this._intervalId = null;
      }
    },

    setOfflineMode(isOffline, reason = "manual") {
      const next = Boolean(isOffline);
      const changed = this._offline !== next;
      this._offline = next;
      this._meta.lastSyncStatus = next ? "offline_read_only" : "online_ready";
      this._saveToStorage();
      if (changed) {
        if (global.DataStore && typeof global.DataStore.logActivity === "function") {
          global.DataStore.logActivity(
            next ? "Offline Read-Only Mode" : "Online Mode Restored",
            next
              ? `CORE-P1-001 switched to read-only offline cache (${reason}).`
              : `CORE-P1-001 restored online state (${reason}).`,
            "sync"
          );
        }
        this._notify();
      }
    },

    isOffline() {
      return this._offline;
    },

    isReadOnly() {
      return this._offline;
    },

    getCache() {
      if (!this._cache) {
        this._cache = this._provider ? this._provider.pullServerSnapshot() : {};
      }
      return this._cache;
    },

    /**
     * Queue a write when online. In offline mode, read-only policy rejects writes.
     */
    recordWrite(resourceType, resource) {
      if (this._offline) {
        return {
          ok: false,
          reason: "offline_read_only",
          message: "CORE-P1-001 is in read-only offline mode. Changes are not permitted while offline."
        };
      }
      this._pendingOutbox.push({
        resourceType,
        resource: JSON.parse(JSON.stringify(resource)),
        queuedAt: new Date().toISOString()
      });
      return this.syncNow("write_through");
    },

    /**
     * Perform a background or triggered synchronization pass.
     * Server data always takes priority during conflicts.
     */
    syncNow(trigger = "manual") {
      if (this._syncing) {
        return { ok: false, reason: "already_syncing" };
      }
      if (this._offline) {
        this._meta.lastSyncStatus = "skipped_offline_read_only";
        this._saveToStorage();
        this._notify();
        return { ok: false, reason: "offline_read_only" };
      }
      if (!this._provider) {
        return { ok: false, reason: "no_provider" };
      }

      this._syncing = true;
      try {
        let result;
        if (this._pendingOutbox.length > 0 && typeof this._provider.pushChanges === "function") {
          result = this._provider.pushChanges(this._pendingOutbox);
          this._pendingOutbox = [];
          this._cache = result.snapshot;
          if (Array.isArray(result.conflicts) && result.conflicts.length > 0) {
            this._meta.conflictsResolved = [
              ...result.conflicts,
              ...(this._meta.conflictsResolved || [])
            ].slice(0, 20);
          }
        } else {
          // Server-wins pull refresh
          this._cache = this._provider.pullServerSnapshot();
          result = { accepted: [], conflicts: [], syncedAt: new Date().toISOString() };
        }

        this._meta.lastSyncedAt = result.syncedAt || new Date().toISOString();
        this._meta.lastSyncStatus = "synced";
        this._meta.syncRuns = (this._meta.syncRuns || 0) + 1;
        this._meta.lastTrigger = trigger;
        this._saveToStorage();
        this._notify();
        return { ok: true, ...result };
      } catch (err) {
        this._meta.lastSyncStatus = "error";
        this._meta.lastError = err && err.message ? err.message : String(err);
        this._saveToStorage();
        this._notify();
        return { ok: false, reason: "sync_error", error: this._meta.lastError };
      } finally {
        this._syncing = false;
      }
    },

    getStatus() {
      return {
        mode: this._meta.mode,
        isMock: Boolean(this._provider && this._provider.isMock),
        offline: this._offline,
        readOnly: this._offline,
        conflictPolicy: this._meta.conflictPolicy,
        offlinePolicy: this._meta.offlinePolicy,
        lastSyncedAt: this._meta.lastSyncedAt,
        lastSyncStatus: this._meta.lastSyncStatus,
        lastTrigger: this._meta.lastTrigger || "init",
        syncRuns: this._meta.syncRuns || 0,
        pendingWrites: this._pendingOutbox.length,
        conflictsResolvedCount: (this._meta.conflictsResolved || []).length,
        recentConflicts: (this._meta.conflictsResolved || []).slice(0, 5),
        intervalSeconds: Math.round(this._intervalMs / 1000)
      };
    },

    subscribe(fn) {
      if (typeof fn === "function") {
        this._listeners.push(fn);
      }
    },

    _notify() {
      const st = this.getStatus();
      for (const fn of this._listeners) {
        try { fn(st); } catch (e) {}
      }
    }
  };

  global.CoreSyncEngine = SyncEngine;
})(window);
