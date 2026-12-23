/**
 * CORE-P1-007 — ESCALATION & ALERT ENGINE
 * Priority: High | Dependency: CORE-10 (boundary reserved)
 *
 * Shared engine integrated with existing Notifications & Critical Alert views.
 * - Escalation ladder computed from original createdAt (never resets on refresh).
 *   00 min → Initial Critical Alert (Responsible Professional)
 *   10 min → Escalated to Team
 *   20 min → Escalated to Emergency Queue
 *   30 min → Escalated to On-Call Clinician
 * - Closing a popup NEVER acknowledges an alert.
 * - Acknowledgement and resolution are separate actions.
 * - Architecturally isolated for SaMD Core integration (no automated clinical decisions).
 */

(function (global) {
  "use strict";

  const STORAGE_KEY = "medora_core_escalation_alerts_v1";

  const ESCALATION_LADDER = Object.freeze([
    { level: 0, minutes: 0, state: "Awaiting Acknowledgement", target: "Assigned Responsible Professional" },
    { level: 1, minutes: 10, state: "Escalated to Team", target: "Responsible Clinical Team" },
    { level: 2, minutes: 20, state: "Escalated to Emergency Queue", target: "Facility Emergency Queue" },
    { level: 3, minutes: 30, state: "Escalated to On-Call Clinician", target: "Designated On-Call Clinician" }
  ]);

  function _seedAlerts() {
    const now = Date.now();
    return [
      {
        id: "ALT-7001",
        patientId: "PAT-1001",
        patientName: "Aarav Patel",
        alertType: "Critical Lab Notification",
        criticalInfo: "Abnormal cardiac marker reported — review required.",
        responsibleProfessional: "Dr. Arjun Mehta",
        department: "Cardiology",
        contextId: "CTX-HOSP-001",
        hospital: "Medora Hospital",
        createdAt: new Date(now - 12 * 60 * 1000).toISOString(), // 12 min elapsed → Level 1 (Team)
        acknowledged: false,
        acknowledgedBy: "",
        acknowledgedAt: "",
        resolved: false,
        resolvedBy: "",
        resolvedAt: "",
        resolutionNotes: "",
        escalationHistory: [
          { level: 0, label: "New Critical Alert", target: "Dr. Arjun Mehta", timestamp: new Date(now - 12 * 60 * 1000).toISOString() },
          { level: 1, label: "Escalated to Team", target: "Cardiology Clinical Team", timestamp: new Date(now - 2 * 60 * 1000).toISOString() }
        ]
      },
      {
        id: "ALT-7002",
        patientId: "PAT-1003",
        patientName: "Rohan Mehta",
        alertType: "Vital Signs Escalation",
        criticalInfo: "Low oxygen saturation alert pending acknowledgement.",
        responsibleProfessional: "Sarah Johnson, RN",
        department: "Pulmonology",
        contextId: "CTX-HOSP-002",
        hospital: "Medora Heart & Care Center",
        createdAt: new Date(now - 4 * 60 * 1000).toISOString(), // 4 min elapsed → Level 0
        acknowledged: false,
        acknowledgedBy: "",
        acknowledgedAt: "",
        resolved: false,
        resolvedBy: "",
        resolvedAt: "",
        resolutionNotes: "",
        escalationHistory: [
          { level: 0, label: "New Critical Alert", target: "Sarah Johnson, RN", timestamp: new Date(now - 4 * 60 * 1000).toISOString() }
        ]
      }
    ];
  }

  const EscalationEngine = {
    LADDER: ESCALATION_LADDER,
    CORE10_BOUNDARY: { dependencyId: "CORE-10", status: "boundary_reserved", note: "Isolated for SaMD Core integration; no automated clinical decisions." },
    _alerts: null,
    _timerId: null,
    _listeners: [],
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        this._alerts = raw ? JSON.parse(raw) : _seedAlerts();
      } catch (e) {
        this._alerts = _seedAlerts();
      }
      this.evaluateTimers();
      this._save();

      // Tick every 30s to evaluate escalation timers without resetting createdAt
      this._timerId = setInterval(() => {
        if (this.evaluateTimers()) this._notify();
      }, 30000);
      return this;
    },

    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._alerts));
      } catch (e) {}
    },

    _computeTiming(alert) {
      const elapsedMs = Math.max(0, Date.now() - new Date(alert.createdAt).getTime());
      const elapsedMin = Math.floor(elapsedMs / 60000);

      let currentStep = ESCALATION_LADDER[0];
      for (const step of ESCALATION_LADDER) {
        if (elapsedMin >= step.minutes) currentStep = step;
      }

      const nextStep = ESCALATION_LADDER.find(s => s.minutes > elapsedMin) || null;
      const nextCountdownMin = nextStep ? Math.max(0, nextStep.minutes - elapsedMin) : 0;

      let status = currentStep.state;
      if (alert.resolved) status = "Resolved";
      else if (alert.acknowledged) status = "Acknowledged";

      return {
        elapsedMin,
        level: currentStep.level,
        target: currentStep.target,
        nextStep,
        nextCountdownLabel: (alert.acknowledged || alert.resolved)
          ? "Stopped"
          : (nextStep ? `${nextCountdownMin} min to L${nextStep.level}` : "Max ladder reached (retry active)"),
        status
      };
    },

    /**
     * Evaluate server-style escalation ladder strictly from original createdAt.
     * Prevents duplicate escalation entries.
     */
    evaluateTimers() {
      if (!this._alerts) return false;
      let changed = false;

      for (const alert of this._alerts) {
        if (alert.acknowledged || alert.resolved) continue;
        const timing = this._computeTiming(alert);
        const existingLevels = new Set((alert.escalationHistory || []).map(h => h.level));
        if (!existingLevels.has(timing.level)) {
          alert.escalationHistory.push({
            level: timing.level,
            label: timing.status,
            target: timing.target,
            timestamp: new Date().toISOString()
          });
          changed = true;
          this.playAlertChime();
          if (global.CoreAuditEngine) {
            CoreAuditEngine.recordEvent({
              module: "CORE-P1-007 Escalation",
              activityType: "Critical Alert",
              action: `Alert Escalated (Level ${timing.level})`,
              recordRef: alert.id,
              facility: alert.hospital,
              details: `${alert.alertType} escalated to ${timing.target} after ${timing.elapsedMin} min.`
            });
          }
        }
      }
      if (changed) this._save();
      return changed;
    },

    getAlerts(applyContext = true) {
      this.init();
      this.evaluateTimers();
      const base = applyContext && global.CoreContextEngine
        ? CoreContextEngine.filterByContext(this._alerts)
        : this._alerts.slice();
      return base.map(a => Object.assign({}, a, { timing: this._computeTiming(a) }));
    },

    getActiveUnacknowledged(applyContext = true) {
      return this.getAlerts(applyContext).filter(a => !a.acknowledged && !a.resolved);
    },

    acknowledgeAlert(alertId) {
      this.init();
      const alert = this._alerts.find(a => a.id === alertId);
      if (!alert || alert.acknowledged || alert.resolved) return { ok: false, message: "Alert already acknowledged or resolved." };

      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized Clinician";
      alert.acknowledged = true;
      alert.acknowledgedBy = prof;
      alert.acknowledgedAt = new Date().toISOString();
      alert.escalationHistory.push({
        level: "ACK",
        label: "Acknowledged",
        target: prof,
        timestamp: alert.acknowledgedAt
      });
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-007 Escalation",
          activityType: "Critical Alert",
          action: "Alert Acknowledged",
          recordRef: alert.id,
          facility: alert.hospital,
          details: `Acknowledged by ${prof}. Further ladder escalation stopped.`
        });
      }
      this._notify();
      return { ok: true, alert };
    },

    resolveAlert(alertId, notes = "") {
      this.init();
      const alert = this._alerts.find(a => a.id === alertId);
      if (!alert) return { ok: false, message: "Alert not found." };
      if (!String(notes || "").trim()) return { ok: false, message: "Resolution notes are required." };

      const prof = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized Clinician";
      if (!alert.acknowledged) {
        alert.acknowledged = true;
        alert.acknowledgedBy = prof;
        alert.acknowledgedAt = new Date().toISOString();
      }
      alert.resolved = true;
      alert.resolvedBy = prof;
      alert.resolvedAt = new Date().toISOString();
      alert.resolutionNotes = notes.trim();
      alert.escalationHistory.push({
        level: "RES",
        label: "Resolved",
        target: prof,
        timestamp: alert.resolvedAt
      });
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-007 Escalation",
          activityType: "Critical Alert",
          action: "Alert Resolved",
          recordRef: alert.id,
          facility: alert.hospital,
          reason: alert.resolutionNotes,
          details: `Resolved by ${prof}.`
        });
      }
      this._notify();
      return { ok: true, alert };
    },

    playAlertChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(780, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      } catch (e) {}
    },

    subscribe(fn) {
      if (typeof fn === "function") this._listeners.push(fn);
    },

    _notify() {
      for (const fn of this._listeners) {
        try { fn(); } catch (e) {}
      }
    }
  };

  global.CoreEscalationEngine = EscalationEngine;
})(window);
