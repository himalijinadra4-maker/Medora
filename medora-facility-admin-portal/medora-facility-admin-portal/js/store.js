/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — CENTRALIZED LOCALSTORAGE STORE
 * Manages shared operational state, permission enforcement, audit trail appending,
 * and automatic exceptional clinical access expiration.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_facility_admin_state_v1';
  const listeners = new Set();

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    const d = window.MedoraData;
    return {
      auth: {
        isAuthenticated: false,
        mfaVerified: false,
        activeRoleId: 'ROLE-FAC-ADMIN',
        rememberMe: true,
        activeSessions: [
          { id: 'SES-01', device: 'Windows 11 • Chrome Workstation', location: 'Accra — Ridge Main Campus', ip: '10.24.18.42', lastActive: 'Current Session', current: true },
          { id: 'SES-02', device: 'iPad Pro • MEDORA Admin App', location: 'Accra — Airport West Annex', ip: '10.24.22.19', lastActive: 'Yesterday 18:10', current: false }
        ],
        loginHistory: [
          { timestamp: `${d.dates.today} 08:05 AM`, device: 'Chrome / Windows 11', status: 'Success (MFA)' },
          { timestamp: `${d.dates.yesterday} 08:02 AM`, device: 'Chrome / Windows 11', status: 'Success (MFA)' }
        ]
      },
      ui: {
        sidebarCollapsed: false,
        activeBranchId: 'st-jude',
        onlineStatus: 'Online'
      },
      settings: {
        language: 'English (US / International)',
        dateFormat: 'YYYY-MM-DD',
        timeFormat: '24-hour',
        notifications: {
          appointmentAlerts: true,
          labReady: true,
          imagingReady: true,
          pharmacyAlerts: true,
          admissionAlerts: true,
          billingAlerts: true,
          escalationAlerts: true,
          emergencyAlertsLocked: true // Mandatory — cannot be disabled
        }
      },
      adminProfile: clone(d.adminProfile),
      hospitalProfile: clone(d.hospitalProfile),
      branches: clone(d.branches),
      holidays: clone(d.holidays),
      departments: clone(d.departments),
      staff: clone(d.staff),
      affiliations: clone(d.affiliations),
      staffSchedules: clone(d.staffSchedules),
      healthcareTeams: clone(d.healthcareTeams),
      roles: clone(d.roles),
      patients: clone(d.patients),
      duplicateCandidates: clone(d.duplicateCandidates),
      medicalRecordCompleteness: clone(d.medicalRecordCompleteness),
      appointments: clone(d.appointments),
      opdVisits: clone(d.opdVisits),
      beds: clone(d.beds),
      admissions: clone(d.admissions),
      carePlans: clone(d.carePlans),
      carePrograms: clone(d.carePrograms),
      tasks: clone(d.tasks),
      labOrders: clone(d.labOrders),
      imagingOrders: clone(d.imagingOrders),
      pharmacyOrders: clone(d.pharmacyOrders),
      pharmacyInventory: clone(d.pharmacyInventory),
      prescriptions: clone(d.prescriptions),
      referrals: clone(d.referrals),
      invoices: clone(d.invoices),
      payments: clone(d.payments),
      discountsAndTax: clone(d.discountsAndTax),
      refunds: clone(d.refunds),
      receipts: clone(d.receipts),
      conversations: clone(d.conversations),
      announcements: clone(d.announcements),
      notifications: clone(d.notifications),
      emergencyQueue: clone(d.emergencyQueue),
      consentRecords: clone(d.consentRecords),
      consentRequests: clone(d.consentRequests),
      exceptionalAccessRequests: clone(d.exceptionalAccessRequests),
      auditLogs: clone(d.auditLogs),
      servicePricing: clone(d.servicePricing),
      masterData: clone(d.masterData),
      documents: clone(d.documents),
      reportHistory: clone(d.reportHistory),
      leaveRequests: [
        {
          id: 'LV-201',
          staffId: 'STF-DOC-02',
          leaveType: 'Annual Leave',
          fromDate: d.dates.tomorrow,
          toDate: d.dates.tomorrow,
          durationType: 'Full Day',
          startTime: '',
          endTime: '',
          totalDuration: '1 day',
          reason: 'Scheduled family travel (submitted via Doctor Portal)',
          requestedDate: d.dates.today,
          status: 'Pending Approval',
          remarks: '',
          decidedBy: ''
        },
        {
          id: 'LV-202',
          staffId: 'STF-DOC-04',
          leaveType: 'Conference / CME',
          fromDate: d.dates.today,
          toDate: d.dates.tomorrow,
          durationType: 'Full Day',
          startTime: '',
          endTime: '',
          totalDuration: '2 days',
          reason: 'West Africa Pediatric Cardiology Symposium',
          requestedDate: d.dates.yesterday,
          status: 'Approved',
          remarks: 'Approved by Medical Director; OPD slots covered.',
          decidedBy: 'Elena Vance (ADM-2026-004)'
        }
      ],
      adminLeaveRequests: [],
      departmentAllocations: [],
      recordMergeHistory: [],
      bedReservations: []
    };
  }

  let state = loadState();

  function ensureCollections(s) {
    const d = window.MedoraData;
    if (!s.ui) s.ui = { sidebarCollapsed: false, activeBranchId: 'st-jude', onlineStatus: 'Online' };
    if (!s.ui.onlineStatus) s.ui.onlineStatus = 'Online';
    if (!Array.isArray(s.leaveRequests)) {
      s.leaveRequests = [
        {
          id: 'LV-201', staffId: 'STF-DOC-02', leaveType: 'Annual Leave',
          fromDate: d.dates.tomorrow, toDate: d.dates.tomorrow, durationType: 'Full Day',
          startTime: '', endTime: '', totalDuration: '1 day',
          reason: 'Scheduled family travel (submitted via Doctor Portal)',
          requestedDate: d.dates.today, status: 'Pending Approval', remarks: '', decidedBy: ''
        },
        {
          id: 'LV-202', staffId: 'STF-DOC-04', leaveType: 'Conference / CME',
          fromDate: d.dates.today, toDate: d.dates.tomorrow, durationType: 'Full Day',
          startTime: '', endTime: '', totalDuration: '2 days',
          reason: 'West Africa Pediatric Cardiology Symposium',
          requestedDate: d.dates.yesterday, status: 'Approved',
          remarks: 'Approved by Medical Director; OPD slots covered.', decidedBy: 'Elena Vance (ADM-2026-004)'
        }
      ];
    }
    if (!Array.isArray(s.adminLeaveRequests)) s.adminLeaveRequests = [];
    if (!Array.isArray(s.departmentAllocations)) s.departmentAllocations = [];
    if (!Array.isArray(s.recordMergeHistory)) s.recordMergeHistory = [];
    if (!Array.isArray(s.bedReservations)) s.bedReservations = [];
    // Seed doctor-initiated transfer request on ADM-9001 if not set
    const adm1 = (s.admissions || []).find(a => a.id === 'ADM-9001');
    if (adm1 && !adm1.transferStatus) {
      adm1.transferStatus = 'Transfer Requested';
      adm1.activeTransfer = {
        refId: 'TRF-401',
        requestedBy: 'Dr. Marcus Vance',
        requestDate: `${d.dates.today} 09:30`,
        destinationWard: 'Private Wing',
        allocatedBedId: '',
        clinicalAuthStatus: 'Clinically Authorized',
        reason: 'Step-down private room requested by attending physician.'
      };
    }
    // Ensure Doctor availability reflects today's approved leave accurately
    const today = d.dates.today;
    (s.staff || []).forEach(st => {
      const hasApprovedToday = (s.leaveRequests || []).some(lv =>
        lv.staffId === st.id && lv.status === 'Approved' && today >= lv.fromDate && today <= lv.toDate
      );
      if (hasApprovedToday) {
        st.availability = 'On Leave';
      } else if (st.availability === 'On Leave' && !(st.leaveDates || []).includes(today)) {
        st.availability = 'Available';
      }
    });
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.hospitalProfile && parsed.staff) {
          return ensureCollections(parsed);
        }
      }
    } catch (e) {
      console.warn('Could not load saved state, using fresh demo state.', e);
    }
    return ensureCollections(createInitialState());
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage persist failed:', e);
    }
  }

  function notify() {
    listeners.forEach(fn => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    expireExceptionalAccessIfNeeded(false);
    return state;
  }

  function update(mutatorFn) {
    mutatorFn(state);
    persist();
    notify();
  }

  function resetDemoData() {
    state = createInitialState();
    persist();
    notify();
  }

  // Append-only Audit Logger (never allows edit or delete)
  function addAuditLog(eventType, department, outcome, detail, reasonCode = '') {
    const now = new Date();
    const ts = `${now.toISOString().split('T')[0]} ${now.toTimeString().slice(0, 8)}`;
    const entry = {
      id: 'AUD-' + Math.floor(1000 + Math.random() * 9000),
      timestamp: ts,
      eventType,
      actor: `${state.adminProfile.name} (${state.adminProfile.adminId})`,
      context: getActiveBranchName(),
      department: department || 'Administration',
      outcome: outcome || 'Logged',
      detail: reasonCode ? `[${reasonCode}] ${detail}` : detail
    };
    state.auditLogs.unshift(entry);
    persist();
  }

  function getActiveBranchName() {
    const b = state.branches.find(x => x.id === state.ui.activeBranchId);
    return b ? b.name : state.hospitalProfile.name;
  }

  // Permission Checker (enforces active role matrix + clinical boundaries)
  function hasPermission(moduleName, action = 'view') {
    // Fail closed: never default to state.roles[0] when activeRoleId cannot be resolved
    if (!state.auth || !state.auth.activeRoleId) return false;
    const role = state.roles.find(r => r.id === state.auth.activeRoleId);
    if (!role || !role.permissions) return false;
    const mod = role.permissions[moduleName];
    if (!mod) return false;
    return Boolean(mod[action]);
  }

  // Automatic Exceptional Clinical Access Expiry Check
  function expireExceptionalAccessIfNeeded(shouldPersistAndNotify = true) {
    const nowMs = Date.now();
    let changed = false;
    (state.exceptionalAccessRequests || []).forEach(req => {
      if (req.accessStatus === 'Active Temporary Access' && req.expiresAtMs && nowMs >= req.expiresAtMs) {
        req.accessStatus = 'Expired';
        changed = true;
        addAuditLog('Exceptional Access', 'Privacy & Compliance', 'Auto-Expired', `Temporary access ${req.id} for ${req.patientId} automatically expired.`, req.reasonCode);
      }
    });
    if (changed && shouldPersistAndNotify) {
      persist();
      notify();
    }
    return changed;
  }

  // Periodic background check every 1 second for live expiry countdowns
  setInterval(() => {
    expireExceptionalAccessIfNeeded(true);
  }, 1000);

  // Lookup Helpers
  function getPatient(id) {
    return state.patients.find(p => p.id === id);
  }

  function getStaff(id) {
    return state.staff.find(s => s.id === id);
  }

  function getDepartment(id) {
    return state.departments.find(d => d.id === id);
  }

  function getBranch(id) {
    return state.branches.find(b => b.id === id);
  }

  function getUnreadNotificationCount() {
    return state.notifications.filter(n => !n.read).length;
  }

  function getFinancialSummary() {
    const totalInvoiced = state.invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
    // Only Successful / Partial payments count as collected revenue — NEVER Failed
    const collectedRevenue = state.payments
      .filter(p => p.status === 'Successful' || p.status === 'Partial Payment')
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const outstandingAmount = state.invoices
      .reduce((sum, inv) => sum + Math.max(0, Number(inv.totalAmount || 0) - Number(inv.paidAmount || 0)), 0);
    const outstandingCount = state.invoices.filter(inv => Number(inv.totalAmount) > Number(inv.paidAmount)).length;
    return { totalInvoiced, collectedRevenue, outstandingAmount, outstandingCount };
  }

  function isStaffOnLeaveOnDate(staffId, dateStr) {
    return (state.leaveRequests || []).some(lv =>
      lv.staffId === staffId && lv.status === 'Approved' && dateStr >= lv.fromDate && dateStr <= lv.toDate
    );
  }

  function syncStaffLeaveDates(staffId) {
    const st = getStaff(staffId);
    if (!st) return;
    const today = window.MedoraData.dates.today;
    const datesSet = new Set();
    (state.leaveRequests || []).filter(lv => lv.staffId === staffId && lv.status === 'Approved').forEach(lv => {
      const cur = new Date(lv.fromDate + 'T00:00:00');
      const end = new Date(lv.toDate + 'T00:00:00');
      while (cur <= end) {
        datesSet.add(cur.toISOString().split('T')[0]);
        cur.setDate(cur.getDate() + 1);
      }
    });
    st.leaveDates = Array.from(datesSet).sort();
    if (st.status === 'Suspended') {
      st.availability = 'Unavailable — Suspended';
    } else {
      st.availability = isStaffOnLeaveOnDate(staffId, today) ? 'On Leave' : 'Available';
    }
  }

  return {
    getState,
    update,
    subscribe,
    resetDemoData,
    addAuditLog,
    getActiveBranchName,
    hasPermission,
    expireExceptionalAccessIfNeeded,
    getPatient,
    getStaff,
    getDepartment,
    getBranch,
    getUnreadNotificationCount,
    getFinancialSummary,
    isStaffOnLeaveOnDate,
    syncStaffLeaveDates
  };
})();
