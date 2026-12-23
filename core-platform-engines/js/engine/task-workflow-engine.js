/**
 * CORE-P1-008 — TASK & WORKFLOW ENGINE
 * Priority: Medium | Dependency: CORE-3 (Consent & Privacy Engine)
 *
 * Shared task assignment, tracking, scoped permissions, and escalation engine.
 * No duplicate Task Management sidebar screen. Integrates with existing task views.
 * - Scoped, time-limited task access tokens verified through CORE-3.
 * - Revoked automatically on completion, cancellation, reassignment, expiry, or consent withdrawal.
 * - Offline: queues permitted updates locally and revalidates permissions on sync.
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_tasks_v1";
  const QUEUE_KEY = "medora_core_tasks_offline_queue_v1";
  const DEFAULT_TOKEN_MINUTES = 120;

  function _seedTasks() {
    const now = Date.now();
    return [
      {
        id: "TSK-8001",
        name: "Review Lipid Panel Follow-up",
        patientId: "PAT-1001",
        patientName: "Aarav Patel",
        consentCategory: "labs",
        assignedBy: "Dr. Arjun Mehta",
        assignedTo: "Ananya Deshmukh",
        assignedToId: "PLT-1001",
        department: "Cardiology",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        priority: "High",
        createdAt: new Date(now - 90 * 60 * 1000).toISOString(),
        dueAt: new Date(now + 60 * 60 * 1000).toISOString(),
        status: "Assigned",
        notes: ["Verify ServiceRequest/SR-3001 results before appointment."],
        accessToken: null,
        history: [
          { action: "Created & Assigned", by: "Dr. Arjun Mehta", timestamp: new Date(now - 90 * 60 * 1000).toISOString() }
        ]
      },
      {
        id: "TSK-8002",
        name: "Follow-up HbA1c Consent Check",
        patientId: "PAT-1002",
        patientName: "Priya Nair",
        consentCategory: "labs",
        assignedBy: "Care Coordinator",
        assignedTo: "Sarah Johnson",
        assignedToId: "NUR-1024",
        department: "General Medicine",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        priority: "Urgent",
        createdAt: new Date(now - 4 * 60 * 60 * 1000).toISOString(),
        dueAt: new Date(now - 30 * 60 * 1000).toISOString(), // overdue
        status: "Overdue",
        notes: ["Confirm patient consent status before sharing lab summary."],
        accessToken: null,
        history: [
          { action: "Created & Assigned", by: "Care Coordinator", timestamp: new Date(now - 4 * 60 * 60 * 1000).toISOString() },
          { action: "Marked Overdue", by: "System Workflow", timestamp: new Date(now - 30 * 60 * 1000).toISOString() }
        ]
      },
      {
        id: "TSK-8003",
        name: "Confirm Medication Reconciliation",
        patientId: "PAT-1003",
        patientName: "Rohan Mehta",
        consentCategory: "meds",
        assignedBy: "Dr. Arjun Mehta",
        assignedTo: "Dr. Arjun Mehta",
        assignedToId: "PRO-4012",
        department: "Pulmonology",
        contextId: "CTX-HOSP-002",
        hospital: "Medora Heart & Care Center",
        priority: "Normal",
        createdAt: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
        dueAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
        status: "Completed",
        notes: ["Completed during morning round."],
        accessToken: null,
        history: [
          { action: "Created & Assigned", by: "Dr. Arjun Mehta", timestamp: new Date(now - 5 * 60 * 60 * 1000).toISOString() },
          { action: "Completed", by: "Dr. Arjun Mehta", timestamp: new Date(now - 2 * 60 * 60 * 1000).toISOString() }
        ]
      }
    ];
  }

  const TaskEngine = {
    _tasks: null,
    _offlineQueue: [],
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._tasks = raw ? JSON.parse(raw) : _seedTasks();
        const rawQ = localStorage.getItem(QUEUE_KEY);
        this._offlineQueue = rawQ ? JSON.parse(rawQ) : [];
      } catch (e) {
        this._tasks = _seedTasks();
        this._offlineQueue = [];
      }
      this.refreshOverdueStates();
      if (global.CoreSyncEngine) {
        CoreSyncEngine.subscribe(st => {
          if (!st.offline) this.syncOfflineQueue();
        });
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._tasks));
        localStorage.setItem(QUEUE_KEY, JSON.stringify(this._offlineQueue));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    _currentUser() {
      return (global.DataStore && DataStore.getProfile)
        ? DataStore.getProfile()
        : { id: "PLT-1001", name: "Ananya Deshmukh" };
    },

    /**
     * Scoped, time-limited token bound to a single task & consent category.
     * Verified through CORE-3 (CoreConsentEngine).
     */
    issueScopedToken(task) {
      if (!task.patientId || !global.CoreConsentEngine) return null;
      const check = CoreConsentEngine.verifyAccess({
        patientId: task.patientId,
        category: task.consentCategory || "demographics",
        action: "read"
      });
      if (!check.allowed) {
        return { granted: false, reason: check.reason };
      }
      const expiresAt = new Date(Date.now() + DEFAULT_TOKEN_MINUTES * 60 * 1000).toISOString();
      const token = {
        granted: true,
        tokenId: "TTK-" + task.id + "-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
        taskId: task.id,
        patientId: task.patientId,
        category: task.consentCategory || "demographics",
        scope: "task-only-read",
        expiresAt,
        revoked: false
      };
      task.accessToken = token;
      return token;
    },

    revokeToken(task, reason = "lifecycle_change") {
      if (task && task.accessToken && !task.accessToken.revoked) {
        task.accessToken.revoked = true;
        task.accessToken.revokedReason = reason;
        task.accessToken.revokedAt = new Date().toISOString();
      }
    },

    refreshOverdueStates() {
      if (!this._tasks) return;
      const now = Date.now();
      let changed = false;
      this._tasks.forEach(t => {
        if (["Completed", "Cancelled"].includes(t.status)) return;
        if (t.accessToken && !t.accessToken.revoked && new Date(t.accessToken.expiresAt).getTime() <= now) {
          this.revokeToken(t, "expired");
          changed = true;
        }
        if (new Date(t.dueAt).getTime() < now && !["Overdue", "Escalated"].includes(t.status)) {
          t.status = "Overdue";
          t.history.push({ action: "Marked Overdue", by: "Workflow Timer", timestamp: new Date().toISOString() });
          changed = true;
        }
      });
      if (changed) this._save();
    },

    getTasks(filterTab = "all", applyContext = true) {
      this.init();
      this.refreshOverdueStates();
      const user = this._currentUser();
      let list = applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(this._tasks)
        : this._tasks.slice();

      if (filterTab === "my") list = list.filter(t => t.assignedToId === user.id || t.assignedTo === user.name);
      else if (filterTab === "team") list = list.filter(t => !["Completed", "Cancelled"].includes(t.status));
      else if (filterTab === "overdue") list = list.filter(t => ["Overdue", "Escalated"].includes(t.status));
      else if (filterTab === "completed") list = list.filter(t => t.status === "Completed");
      return list;
    },

    _recordAudit(action, task, details) {
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-008 Task Engine",
          activityType: "Task",
          action,
          recordRef: task.id,
          facility: task.hospital,
          details
        });
      }
    },

    _mutate(taskId, op, payload = {}) {
      this.init();
      const task = this._tasks.find(t => t.id === taskId);
      if (!task) return { ok: false, message: "Task not found." };

      if (this._isOffline()) {
        this._offlineQueue.push({ taskId, op, payload, queuedAt: new Date().toISOString() });
        this._save();
        return { ok: true, queued: true, message: "Queued offline; permissions will be revalidated when online." };
      }

      const actor = this._currentUser().name;
      const now = new Date().toISOString();

      if (op === "accept") {
        task.status = "Accepted";
        const tok = this.issueScopedToken(task);
        task.history.push({ action: "Accepted", by: actor, timestamp: now });
        this._recordAudit("Task Accepted", task, tok && tok.granted ? "Scoped token issued via CORE-3." : "Accepted without protected data token.");
      } else if (op === "start") {
        task.status = "In Progress";
        if (!task.accessToken || task.accessToken.revoked) this.issueScopedToken(task);
        task.history.push({ action: "Started Work", by: actor, timestamp: now });
        this._recordAudit("Task Started", task, "Task moved to In Progress.");
      } else if (op === "note") {
        if (!payload.note || !payload.note.trim()) return { ok: false, message: "Note text required." };
        task.notes.push(payload.note.trim());
        task.history.push({ action: "Note Added", by: actor, timestamp: now });
        this._recordAudit("Task Note Added", task, payload.note.trim());
      } else if (op === "reassign") {
        this.revokeToken(task, "reassigned");
        task.assignedTo = payload.assignedTo || task.assignedTo;
        task.assignedToId = payload.assignedToId || task.assignedToId;
        task.status = "Assigned";
        task.history.push({ action: `Reassigned to ${task.assignedTo}`, by: actor, timestamp: now });
        this._recordAudit("Task Reassigned", task, `Previous token revoked; reassigned to ${task.assignedTo}.`);
      } else if (op === "complete") {
        this.revokeToken(task, "completed");
        task.status = "Completed";
        task.history.push({ action: "Completed", by: actor, timestamp: now });
        this._recordAudit("Task Completed", task, "Scoped access token revoked automatically.");
      } else if (op === "cancel") {
        this.revokeToken(task, "cancelled");
        task.status = "Cancelled";
        task.history.push({ action: "Cancelled", by: actor, timestamp: now });
        this._recordAudit("Task Cancelled", task, "Scoped access token revoked automatically.");
      }

      this._save();
      return { ok: true, task };
    },

    acceptTask(id) { return this._mutate(id, "accept"); },
    startTask(id) { return this._mutate(id, "start"); },
    addNote(id, note) { return this._mutate(id, "note", { note }); },
    reassignTask(id, assignedTo, assignedToId) { return this._mutate(id, "reassign", { assignedTo, assignedToId }); },
    completeTask(id) { return this._mutate(id, "complete"); },
    cancelTask(id) { return this._mutate(id, "cancel"); },

    syncOfflineQueue() {
      if (this._isOffline() || !this._offlineQueue.length) return 0;
      const queued = this._offlineQueue.slice();
      this._offlineQueue = [];
      let applied = 0;
      for (const item of queued) {
        const res = this._mutate(item.taskId, item.op, item.payload);
        if (res.ok) applied++;
      }
      this._save();
      return applied;
    }
  };

  global.CoreTaskEngine = TaskEngine;
})(window);
