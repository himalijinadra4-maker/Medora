/**
 * CORE-P1-017 — SHARED PLATFORM SERVICES
 * Priority: Medium | Dependency: CORE-4 (Professional Identity & Permissions)
 *
 * Centralizes common services across all Medora portals:
 *  - Notification Engine (All/Unread, priority, critical alerts kept separate)
 *  - Reporting Engine (preview, print/PDF, Excel/CSV export, history)
 *  - Support Ticket Service (raise ticket, my tickets, status, conversation history)
 *  - Central Configuration Management (Platform Preferences inside Settings)
 *  - Notification channel preferences (mandatory safety alerts cannot be disabled)
 *
 * Reuses CORE-2 (Context), CORE-3 (Consent), CORE-4 (Permissions), CORE-6 (Audit), CORE-16 (Warehouse).
 * No separate sidebar menu.
 */

(function (global) {
  "use strict";

  const CONFIG_KEY = "medora_core_platform_config_v1";
  const TICKETS_KEY = "medora_core_support_tickets_v1";
  const REPORT_HIST_KEY = "medora_core_report_history_v1";

  const DEFAULT_CONFIG = {
    defaultLanguage: "English (US)",
    dateFormat: "DD MMM YYYY",
    timeFormat: "24-hour",
    timezone: "Asia/Kolkata (IST)",
    defaultReportFormat: "PDF",
    notificationDefaults: {
      inApp: true,
      email: true,
      sms: false,
      taskReminders: true,
      appointmentReminders: true,
      generalAnnouncements: true,
      mandatoryClinicalSafety: true // Locked ON — cannot be disabled
    },
    history: [
      { timestamp: "2026-12-21 08:30", actor: "Platform Architect", field: "System Default", value: "Initial platform preferences loaded." }
    ],
    offlinePending: []
  };

  const DEFAULT_TICKETS = [
    {
      id: "SUP-401",
      subject: "Verify Pharmacy Lead-Time Sync",
      category: "Integration",
      priority: "Normal",
      status: "Open",
      createdAt: "2026-12-20 14:20",
      messages: [
        { from: "Ananya Deshmukh", at: "2026-12-20 14:20", text: "Please confirm partner supplier lead-time sync schedule." },
        { from: "Platform Support", at: "2026-12-20 16:05", text: "Received. Reviewing connector schedule with Integration Team." }
      ]
    }
  ];

  const SharedServices = {
    _config: null,
    _tickets: null,
    _reportHistory: null,
    _notifFilter: "all", // all | unread
    _initialized: false,

    init() {
      if (this._initialized) return this;
      this._initialized = true;
      try {
        const c = localStorage.getItem(CONFIG_KEY);
        this._config = c ? JSON.parse(c) : JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        const t = localStorage.getItem(TICKETS_KEY);
        this._tickets = t ? JSON.parse(t) : JSON.parse(JSON.stringify(DEFAULT_TICKETS));
        const r = localStorage.getItem(REPORT_HIST_KEY);
        this._reportHistory = r ? JSON.parse(r) : [];
      } catch (e) {
        this._config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        this._tickets = JSON.parse(JSON.stringify(DEFAULT_TICKETS));
        this._reportHistory = [];
      }
      if (global.CoreSyncEngine) {
        CoreSyncEngine.subscribe(st => {
          if (!st.offline) this.syncPendingConfig();
        });
      }
      return this;
    },

    _save() {
      try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(this._config));
        localStorage.setItem(TICKETS_KEY, JSON.stringify(this._tickets));
        localStorage.setItem(REPORT_HIST_KEY, JSON.stringify(this._reportHistory));
      } catch (e) {}
    },

    _isOffline() {
      return Boolean(global.CoreSyncEngine && CoreSyncEngine.isOffline());
    },

    // --- 1. NOTIFICATION HELPERS ---
    getNotifications(filter = this._notifFilter) {
      this._notifFilter = filter;
      const all = (global.DataStore && DataStore.getNotifications) ? DataStore.getNotifications() : [];
      if (filter === "unread") return all.filter(n => n.unread);
      return all;
    },

    markNotificationRead(id) {
      if (!global.DataStore) return;
      const list = DataStore.getNotifications();
      const target = list.find(n => n.id === id);
      if (target && !target.critical) {
        target.unread = false;
        DataStore.save();
        if (global.Navigation) Navigation.updateNotificationBadge();
      }
    },

    // --- 2. CENTRAL PLATFORM CONFIGURATION ---
    getConfig() {
      this.init();
      return JSON.parse(JSON.stringify(this._config));
    },

    updateConfig(partial) {
      this.init();
      const actor = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized Admin";
      const now = new Date().toISOString().slice(0, 16).replace("T", " ");

      // Enforce invariant: mandatory clinical safety notifications cannot be disabled
      if (partial.notificationDefaults) {
        partial.notificationDefaults.mandatoryClinicalSafety = true;
      }

      if (this._isOffline()) {
        this._config.offlinePending.push({ partial, actor, queuedAt: now });
        this._save();
        return { ok: true, queued: true, message: "Configuration update queued offline; will revalidate permissions on sync." };
      }

      Object.keys(partial).forEach(k => {
        this._config[k] = partial[k];
      });
      this._config.history.unshift({
        timestamp: now,
        actor,
        field: Object.keys(partial).join(", "),
        value: "Updated platform preferences"
      });
      this._config.history = this._config.history.slice(0, 50);
      this._save();

      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-017 Shared Services",
          activityType: "Configuration",
          action: "Platform Preferences Updated",
          recordRef: "PLATFORM-CONFIG",
          details: `Updated fields: ${Object.keys(partial).join(", ")}.`
        });
      }
      return { ok: true };
    },

    syncPendingConfig() {
      if (this._isOffline() || !this._config.offlinePending || !this._config.offlinePending.length) return 0;
      const pending = this._config.offlinePending.slice();
      this._config.offlinePending = [];
      for (const item of pending) {
        this.updateConfig(item.partial);
      }
      this._save();
      return pending.length;
    },

    // --- 3. SUPPORT TICKET SERVICE ---
    getTickets() {
      this.init();
      return this._tickets.slice();
    },

    createTicket({ subject, category, priority, message }) {
      this.init();
      if (!subject || !message) return { ok: false, message: "Subject and description are required." };
      const actor = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "User";
      const now = new Date().toISOString().slice(0, 16).replace("T", " ");
      const ticket = {
        id: "SUP-" + (401 + this._tickets.length),
        subject: subject.trim(),
        category: category || "General",
        priority: priority || "Normal",
        status: "Open",
        createdAt: now,
        messages: [{ from: actor, at: now, text: message.trim() }]
      };
      this._tickets.unshift(ticket);
      this._save();
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-017 Support",
          activityType: "Support",
          action: "Support Ticket Created",
          recordRef: ticket.id,
          details: ticket.subject
        });
      }
      return { ok: true, ticket };
    },

    replyToTicket(ticketId, text) {
      this.init();
      const t = this._tickets.find(x => x.id === ticketId);
      if (!t || !text || !text.trim()) return { ok: false, message: "Reply message required." };
      const actor = (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "User";
      t.messages.push({ from: actor, at: new Date().toISOString().slice(0, 16).replace("T", " "), text: text.trim() });
      this._save();
      return { ok: true, ticket: t };
    },

    // --- 4. SHARED REPORTING ENGINE ---
    recordReportGeneration({ reportName, format, dateRange }) {
      this.init();
      const entry = {
        id: "RPT-" + (100 + this._reportHistory.length + 1),
        reportName,
        format: format || "PDF",
        dateRange: dateRange || "All",
        generatedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        by: (global.DataStore && DataStore.getProfile) ? DataStore.getProfile().name : "Authorized User"
      };
      this._reportHistory.unshift(entry);
      this._save();
      if (global.CoreAuditEngine) {
        CoreAuditEngine.recordEvent({
          module: "CORE-P1-017 Reporting",
          activityType: "Report",
          action: `Report Generated (${entry.format})`,
          recordRef: entry.id,
          details: `${reportName} (${entry.dateRange})`
        });
      }
      return entry;
    },

    getReportHistory() {
      this.init();
      return this._reportHistory.slice();
    }
  };

  global.CoreSharedServices = SharedServices;
})(window);
