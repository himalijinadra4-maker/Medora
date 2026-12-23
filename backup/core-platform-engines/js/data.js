/**
 * DATA.JS — CORE PLATFORM ENGINES PORTAL STATE & DEMO STORE
 * Separate from CORE-P1-001 FHIR clinical data engine.
 * Reuses Nurse Portal DataStore conventions for profile, settings, notifications, and audit log.
 */

const DEFAULT_PORTAL_DATA = {
  activeHospital: "Medora Hospital",
  profile: {
    id: "PLT-1001",
    name: "Ananya Deshmukh",
    title: "Lead Platform Architect",
    roleLabel: "Platform Architect",
    email: "a.deshmukh@medora.health",
    phone: "+1 (555) 014-3208",
    department: "Platform Architecture Team",
    workingHours: "09:00 AM – 05:30 PM (Standard)",
    status: "Active",
    qualifications: "B.Tech. Computer Science, HL7 FHIR R4 Certified",
    licenseNo: "ARCH-CORE-2026",
    photo: ""
  },
  settings: {
    language: "English (US)",
    timezone: "Asia/Kolkata (IST)",
    dateFormat: "DD MMM YYYY",
    notifySyncFailures: true,
    notifyConflictResolution: true,
    notifySchemaDrift: true,
    notifyOfflineMode: true,
    digestFrequency: "Daily Summary",
    compactTables: false,
    hideSensitiveIds: false
  },
  notifications: [
    {
      id: "NTF-101",
      title: "CORE-P1-001 Schema Ready",
      desc: "FHIR R4 internal data model loaded with 6 mapped clinical domains.",
      time: "Just now",
      type: "Engine",
      unread: true,
      critical: false
    },
    {
      id: "NTF-102",
      title: "Sync Policy Active",
      desc: "Background synchronization uses server-wins conflict resolution.",
      time: "12 mins ago",
      type: "Sync",
      unread: true,
      critical: false
    },
    {
      id: "NTF-103",
      title: "CORE-5 Dependency Reserved",
      desc: "Dependency boundary registered without assumed scope.",
      time: "1 hour ago",
      type: "Architecture",
      unread: true,
      critical: false
    }
  ],
  leaves: {
    balances: { annual: 14, sick: 6, casual: 4 },
    requests: [
      {
        id: "LV-201",
        type: "Annual Leave",
        startDate: "2027-01-12",
        endDate: "2027-01-14",
        days: 3,
        reason: "Planned family travel",
        status: "Approved"
      }
    ],
    holidays: [
      { name: "New Year's Day", date: "01 Jan 2027", day: "Friday" },
      { name: "Republic Day", date: "26 Jan 2027", day: "Tuesday" },
      { name: "Independence Day", date: "15 Aug 2027", day: "Sunday" }
    ]
  },
  auditLog: [
    {
      id: "AUD-1001",
      timestamp: "2026-12-21 08:30",
      actor: "System",
      action: "Engine Initialized",
      details: "CORE-P1-001 loaded in mock-demo mode with no public FHIR endpoints.",
      category: "engine"
    },
    {
      id: "AUD-1002",
      timestamp: "2026-12-21 08:31",
      actor: "CoreSyncEngine",
      action: "Initial Cache Synced",
      details: "Pulled initial FHIR R4 snapshot from MockDataProvider.",
      category: "sync"
    },
    {
      id: "AUD-1003",
      timestamp: "2026-12-21 08:32",
      actor: "Ananya Deshmukh",
      action: "Portal Session Started",
      details: "Opened Core Platform Engines portal workspace.",
      category: "auth"
    }
  ]
};

const DataStore = {
  STORAGE_KEY: "medora_core_platform_portal_v1",
  _data: null,

  _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  },

  init() {
    if (this._data) return this._data;
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        this._data = Object.assign(this._clone(DEFAULT_PORTAL_DATA), JSON.parse(raw));
      } else {
        this._data = this._clone(DEFAULT_PORTAL_DATA);
        this.save();
      }
    } catch (e) {
      this._data = this._clone(DEFAULT_PORTAL_DATA);
    }
    return this._data;
  },

  get() {
    return this._data || this.init();
  },

  save() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._data));
    } catch (e) {}
  },

  getActiveHospital() {
    return this.get().activeHospital || "Medora Hospital";
  },

  getProfile() {
    return this.get().profile || DEFAULT_PORTAL_DATA.profile;
  },

  updateProfile(partial) {
    const data = this.get();
    data.profile = Object.assign({}, data.profile, partial);
    this.save();
  },

  getSettings() {
    return this.get().settings || DEFAULT_PORTAL_DATA.settings;
  },

  updateSettings(partial) {
    const data = this.get();
    data.settings = Object.assign({}, data.settings, partial);
    this.save();
  },

  getNotifications() {
    return this.get().notifications || [];
  },

  markAllNotificationsRead() {
    const data = this.get();
    (data.notifications || []).forEach(n => { n.unread = false; });
    this.save();
  },

  getAuditLog() {
    return this.get().auditLog || [];
  },

  logActivity(action, details, category = "system") {
    const data = this.get();
    if (!Array.isArray(data.auditLog)) data.auditLog = [];
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const ts = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    data.auditLog.unshift({
      id: "AUD-" + (1000 + data.auditLog.length + 1),
      timestamp: ts,
      actor: (data.profile && data.profile.name) || "System",
      action,
      details,
      category
    });
    data.auditLog = data.auditLog.slice(0, 100);
    this.save();
  },

  escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
};

window.DEFAULT_PORTAL_DATA = DEFAULT_PORTAL_DATA;
window.DataStore = DataStore;
