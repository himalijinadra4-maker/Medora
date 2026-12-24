/**
 * MEDORA PLATFORM SUPPORT PANEL — CENTRALIZED STATE STORE
 * Manages non-sensitive demonstration state with localStorage persistence,
 * facility scope filtering, dynamic KPIs, and automatic audit logging.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_psup_state_v2';
  const listeners = [];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function nowStamp() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    const h = d.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(h12)}:${pad(d.getMinutes())} ${ampm}`;
  }

  function createInitialState() {
    return {
      authenticated: false,
      activeFacilityId: 'all',
      sidebarCollapsed: false,
      profile: deepClone(MedoraData.DEFAULT_PROFILE),
      notificationPrefs: {
        ticketAssignments: true,
        integrationAlerts: true,
        serverAlerts: true,
        backupAlerts: true,
        securityNotifications: true
      },
      users: deepClone(MedoraData.USERS),
      recoveryRequests: deepClone(MedoraData.RECOVERY_REQUESTS),
      recoveryHistory: deepClone(MedoraData.RECOVERY_HISTORY),
      tickets: deepClone(MedoraData.TICKETS),
      alerts: deepClone(MedoraData.ALERTS),
      devices: deepClone(MedoraData.DEVICES),
      auditLogs: deepClone(MedoraData.AUDIT_LOGS),
      loginHistory: deepClone(MedoraData.LOGIN_HISTORY),
      configChanges: deepClone(MedoraData.CONFIG_CHANGES),
      leaveBalances: { annual: 14, sick: 8, casual: 5, emergency: 3 },
      leaveRequests: [
        { id: 'LV-2026-01', leaveType: 'Annual Leave', startDate: '2026-12-24', endDate: '2026-12-26', totalDays: 3, reason: 'Year-end family travel (handoff covered by Priya Nair)', handoffOfficer: 'Priya Nair (MED-PSUP-004)', status: 'Pending', appliedAt: '2026-12-15' },
        { id: 'LV-2026-02', leaveType: 'Sick Leave', startDate: '2026-11-18', endDate: '2026-11-19', totalDays: 2, reason: 'Seasonal viral fever recovery', handoffOfficer: 'Priya Nair (MED-PSUP-004)', status: 'Approved', appliedAt: '2026-11-18' },
        { id: 'LV-2026-03', leaveType: 'Casual Leave', startDate: '2026-10-09', endDate: '2026-10-09', totalDays: 1, reason: 'Personal administrative errand', handoffOfficer: 'Devon Brooks (MED-SEC-002)', status: 'Approved', appliedAt: '2026-10-04' },
        { id: 'LV-2026-04', leaveType: 'Annual Leave', startDate: '2026-09-14', endDate: '2026-09-15', totalDays: 2, reason: 'Rescheduled due to platform maintenance window', handoffOfficer: 'Priya Nair (MED-PSUP-004)', status: 'Cancelled', appliedAt: '2026-09-01' }
      ],
      availabilitySettings: {
        shiftHours: '08:00 AM – 05:00 PM',
        workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        onCallRotation: true,
        handoffBackupOfficer: 'Priya Nair (MED-PSUP-004)',
        autoRouteTicketsWhenUnavailable: true
      },
      resolvedTodayCount: 2
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign(createInitialState(), parsed);
      }
    } catch (e) {}
    const loaded = createInitialState();
    if (window.MedoraBridge && Array.isArray(loaded.tickets)) {
      try {
        window.MedoraBridge.list("supportTickets").forEach(function (tkt) {
          if (tkt && tkt.id && !loaded.tickets.some(function (x) { return x && x.id === tkt.id; })) {
            loaded.tickets.unshift({
              id: tkt.id,
              subject: tkt.subject || tkt.title || "Portal Support Request",
              category: tkt.category || "General",
              status: tkt.status || "Open",
              priority: tkt.priority || "Normal",
              createdAt: tkt.date || tkt.createdAt || new Date().toISOString().split("T")[0],
              submittedBy: tkt.createdBy || tkt.sourcePortal || "Portal User",
              source: "MedoraBridge"
            });
          }
        });
      } catch (_err) {}
    }
    return loaded;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function emit(event, payload) {
    saveState();
    listeners.forEach(fn => {
      try { fn(event, payload); } catch (e) {}
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  function filterByFacility(items) {
    if (!state.activeFacilityId || state.activeFacilityId === 'all') return items;
    return items.filter(item => !item.facilityId || item.facilityId === 'all' || item.facilityId === state.activeFacilityId);
  }

  function addAuditLog(action, target, ticketId = '-', outcome = 'Success') {
    const nextNum = 5001 + state.auditLogs.length;
    state.auditLogs.unshift({
      id: `AUD-${nextNum}`,
      staffName: state.profile.name,
      staffId: state.profile.staffId,
      action,
      target,
      ticketId: ticketId || '-',
      timestamp: nowStamp(),
      outcome
    });
    emit('audit-updated');
  }

  function getSummaryMetrics() {
    const tickets = filterByFacility(state.tickets);
    const alerts = filterByFacility(state.alerts);
    const devices = filterByFacility(state.devices);
    const users = filterByFacility(state.users);

    const openTickets = tickets.filter(t => !['Resolved', 'Closed'].includes(t.status)).length;
    const criticalAlerts = alerts.filter(a => !a.resolved && a.severity === 'Critical').length;
    const slaBreached = tickets.filter(t => t.slaStatus === 'Breached' && !['Resolved', 'Closed'].includes(t.status)).length;
    const degradedServices = MedoraData.SERVICES.filter(s => s.status !== 'Operational').length;
    const systemAvailability = degradedServices === 0 ? '99.98%' : (degradedServices === 1 ? '99.10%' : '98.45%');
    const registeredDevices = devices.length;
    const integrationFailures = MedoraData.INTEGRATIONS.filter(i => i.status !== 'Operational').length;
    const pendingAccountIssues = users.filter(u => u.accountStatus === 'Locked' || u.mfaStatus.includes('Re-enrollment')).length;
    const backupFailures = MedoraData.BACKUP_JOBS.filter(b => b.status === 'Failed').length;
    const resolvedToday = state.resolvedTodayCount + tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length - 1;

    return {
      openTickets,
      criticalAlerts,
      slaBreached,
      systemAvailability,
      registeredDevices,
      integrationFailures,
      pendingAccountIssues,
      backupFailures,
      resolvedToday: Math.max(0, resolvedToday),
      unreadAlerts: alerts.filter(a => !a.acknowledged && !a.resolved).length
    };
  }

  return {
    subscribe,
    nowStamp,
    isAuthenticated: () => !!state.authenticated,
    setAuthenticated: (val) => {
      state.authenticated = !!val;
      if (val) {
        state.profile.lastLogin = nowStamp();
        state.loginHistory.unshift({
          userId: `${state.profile.staffId} (${state.profile.name})`,
          date: nowStamp(),
          result: 'Success (MFA Verified)',
          device: 'Support Workstation 01',
          sessionStatus: 'Active',
          securityInfo: 'Simulated MFA session'
        });
      }
      emit('auth-changed', val);
    },
    getActiveFacilityId: () => state.activeFacilityId,
    getActiveFacility: () => MedoraData.FACILITIES.find(f => f.id === state.activeFacilityId) || MedoraData.FACILITIES[0],
    setActiveFacilityId: (id) => {
      state.activeFacilityId = id;
      emit('facility-change', id);
    },
    isSidebarCollapsed: () => !!state.sidebarCollapsed,
    toggleSidebar: () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      emit('sidebar-toggled', state.sidebarCollapsed);
    },
    getProfile: () => state.profile,
    updateProfile: (updates) => {
      Object.assign(state.profile, updates);
      addAuditLog('Profile Updated', `${state.profile.name} (${state.profile.staffId})`, '-', 'Success');
      emit('profile-updated');
    },
    setOnlineStatus: (status) => {
      state.profile.onlineStatus = status;
      emit('profile-updated');
    },
    getNotificationPrefs: () => state.notificationPrefs,
    updateNotificationPrefs: (prefs) => {
      state.notificationPrefs = Object.assign({}, state.notificationPrefs, prefs, {
        serverAlerts: true,
        backupAlerts: true,
        securityNotifications: true
      });
      addAuditLog('Notification Preferences Updated', 'Platform Support Settings', '-', 'Success');
      emit('settings-updated');
    },

    // Filtered Getters
    getUsers: () => filterByFacility(state.users),
    getAllUsers: () => state.users,
    getUserById: (id) => state.users.find(u => u.id === id || u.medoraId === id),
    getRecoveryRequests: () => filterByFacility(state.recoveryRequests),
    getRecoveryHistory: () => state.recoveryHistory,

    getTickets: () => filterByFacility(state.tickets),
    getAllTickets: () => state.tickets,
    getTicketById: (id) => state.tickets.find(t => t.id === id),
    findActiveTicketByIncident: (alertId, serviceId) => {
      return state.tickets.find(t => !['Resolved', 'Closed'].includes(t.status) && ((alertId && t.linkedAlertId === alertId) || (serviceId && t.linkedServiceId === serviceId)));
    },

    getAlerts: () => filterByFacility(state.alerts),
    getAllAlerts: () => state.alerts,
    getAlertById: (id) => state.alerts.find(a => a.id === id),

    getDevices: () => filterByFacility(state.devices),
    getAllDevices: () => state.devices,
    getDeviceById: (id) => state.devices.find(d => d.id === id),

    getAuditLogs: () => state.auditLogs,
    getLoginHistory: () => state.loginHistory,
    getConfigChanges: () => state.configChanges,
    getLeaveBalances: () => state.leaveBalances,
    getLeaveRequests: () => state.leaveRequests,
    getAvailabilitySettings: () => state.availabilitySettings,
    getSummaryMetrics,

    applyLeave: (payload) => {
      const nextNum = 1 + state.leaveRequests.length;
      const id = `LV-2026-${String(nextNum).padStart(2, '0')}`;
      const start = new Date(payload.startDate);
      const end = new Date(payload.endDate);
      const diff = Math.max(1, Math.round((end - start) / 86400000) + 1);
      const rec = {
        id,
        leaveType: payload.leaveType,
        startDate: payload.startDate,
        endDate: payload.endDate,
        totalDays: diff,
        reason: payload.reason,
        handoffOfficer: payload.handoffOfficer,
        status: 'Pending',
        appliedAt: nowStamp().split(' ')[0]
      };
      state.leaveRequests.unshift(rec);
      if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
        try {
          const prof = state.officer || state.profile || {};
          const sid = prof.staffId || prof.employeeId || 'PSUP-001';
          window.MedoraBridge.upsert('leaveRequests', {
            id,
            staffId: sid,
            employeeId: sid,
            staffName: prof.name || 'Platform Support Officer',
            role: 'Platform Support Officer',
            department: 'Platform & IT Support',
            type: rec.leaveType,
            startDate: rec.startDate,
            endDate: rec.endDate,
            reason: rec.reason,
            status: 'Pending',
            sourcePortal: 'medora-platform-support-portal'
          }, 'medora-platform-support-portal');
          if (typeof window.MedoraBridge.notify === 'function') {
            window.MedoraBridge.notify({ title: 'Leave Request Pending — ' + (prof.name || sid), targetPortal: 'hr-payroll', sourcePortal: 'medora-platform-support-portal', details: `${rec.leaveType} (${rec.startDate} to ${rec.endDate})` });
          }
        } catch (_e) {}
      }
      addAuditLog('Leave Request Submitted', `${id} — ${rec.leaveType} (${diff}d)`, '-', 'Pending');
      emit('settings-updated');
      return rec;
    },

    cancelLeave: (leaveId) => {
      const l = state.leaveRequests.find(x => x.id === leaveId);
      if (!l || l.status !== 'Pending') return;
      l.status = 'Cancelled';
      addAuditLog('Leave Request Cancelled', `${l.id} — ${l.leaveType}`, '-', 'Cancelled');
      emit('settings-updated');
    },

    updateAvailabilitySettings: (updates) => {
      state.availabilitySettings = Object.assign({}, state.availabilitySettings, updates);
      addAuditLog('Staff Availability Updated', `${state.profile.name} (${state.profile.staffId})`, '-', 'Success');
      emit('settings-updated');
    },

    // Mutations
    performUserRecovery: (userId, actionType, method, ticketId, reason) => {
      const user = state.users.find(u => u.id === userId);
      if (!user) return;
      const stamp = nowStamp();

      if (actionType === 'Unlock Account') {
        user.accountStatus = 'Active';
        user.failedAttempts = 0;
        user.lockReason = '';
      } else if (actionType === 'Reset MFA') {
        user.mfaStatus = 'Re-enrollment Required';
      }

      user.supportActions.unshift({
        date: stamp,
        action: `${actionType} (Simulated)`,
        by: `${state.profile.name} (${state.profile.staffId})`,
        ticket: ticketId || '-',
        reason
      });

      state.recoveryHistory.unshift({
        id: `REC-HIS-${10 + state.recoveryHistory.length}`,
        userName: user.name,
        medoraId: user.medoraId,
        action: actionType,
        method,
        ticketId: ticketId || '-',
        performedBy: `${state.profile.name} (${state.profile.staffId})`,
        timestamp: stamp,
        outcome: 'Completed (Simulated)'
      });

      state.recoveryRequests.forEach(r => {
        if (r.userId === userId && r.status === 'Pending Verification') {
          r.status = 'Completed';
        }
      });

      addAuditLog(`${actionType} (Simulated)`, `${user.name} (${user.medoraId})`, ticketId || '-', 'Success');
      emit('users-updated');
    },

    createTicket: (payload) => {
      // Prevent duplicate active tickets for the same technical incident
      if (payload.linkedAlertId || payload.linkedServiceId) {
        const existing = state.tickets.find(t =>
          !['Resolved', 'Closed'].includes(t.status) &&
          ((payload.linkedAlertId && t.linkedAlertId === payload.linkedAlertId) ||
           (payload.linkedServiceId && t.linkedServiceId === payload.linkedServiceId))
        );
        if (existing) return existing;
      }

      const nextNum = 1001 + state.tickets.length;
      const id = `TKT-${nextNum}`;
      const facObj = MedoraData.FACILITIES.find(f => f.id === payload.facilityId) || { id: 'all', name: 'Platform-Wide' };
      const hasTeam = !!(payload.assignedTeam && payload.assignedTeam.trim());
      const assignedStaff = (payload.assignedTo && payload.assignedTo.trim()) ? payload.assignedTo : 'Unassigned';
      const initialStatus = hasTeam ? 'Assigned' : 'New';

      const ticket = {
        id,
        title: payload.title,
        source: payload.source || 'Manually Created',
        reportedBy: payload.reportedBy || state.profile.name,
        createdBy: payload.createdBy || `${state.profile.name} (${state.profile.staffId})`,
        userId: payload.userId || state.profile.staffId,
        userRole: payload.userRole || 'Staff',
        facilityId: facObj.id,
        facility: facObj.id === 'all' ? 'Platform-Wide' : facObj.name,
        affectedPortal: payload.affectedPortal || 'All Portals / Platform-Wide',
        category: payload.category || 'Other Technical Issue',
        priority: payload.priority || 'Medium',
        assignedTeam: hasTeam ? payload.assignedTeam : 'Unassigned',
        assignedTo: assignedStaff,
        createdDate: nowStamp(),
        responseDeadline: 'Demo Target: +1h',
        resolutionDeadline: 'Demo Target: +4h',
        remainingTime: '4h 00m',
        slaStatus: 'On Track',
        status: initialStatus,
        linkedAlertId: payload.linkedAlertId || '',
        linkedServiceId: payload.linkedServiceId || '',
        linkedDeviceId: payload.linkedDeviceId || '',
        description: payload.description,
        attachments: payload.attachment ? [payload.attachment] : [],
        investigationNotes: [],
        internalComments: [],
        communicationHistory: [],
        requestedInfo: [],
        userResponses: [],
        escalationDetails: null,
        resolutionDetails: null,
        resolutionNotes: '',
        timeline: [
          { time: nowStamp(), actor: payload.createdBy || state.profile.name, text: `Ticket ${id} created (${payload.source || 'Manually Created'}).${hasTeam ? ` Assigned to ${payload.assignedTeam} (${assignedStaff}).` : ''}` }
        ]
      };
      state.tickets.unshift(ticket);
      addAuditLog('Ticket Created', `${id} — ${ticket.title}`, id, 'Success');
      emit('tickets-updated');
      return ticket;
    },

    updateTicket: (ticketId, updater, auditAction, auditOutcome = 'Success') => {
      const t = state.tickets.find(item => item.id === ticketId);
      if (!t) return null;
      updater(t, nowStamp(), `${state.profile.name} (${state.profile.staffId})`);
      if (auditAction) {
        addAuditLog(auditAction, `${t.id} (${t.facility})`, t.id, auditOutcome);
      }
      emit('tickets-updated');
      return t;
    },

    acknowledgeAlert: (alertId) => {
      const a = state.alerts.find(item => item.id === alertId);
      if (!a || a.acknowledged) return;
      a.acknowledged = true;
      a.acknowledgedBy = `${state.profile.name} (${state.profile.staffId})`;
      addAuditLog('Alert Acknowledged', `${a.id} — ${a.title}`, a.linkedTicketId || '-', 'Success');
      emit('alerts-updated');
    },

    linkAlertToTicket: (alertId, ticketId) => {
      const a = state.alerts.find(item => item.id === alertId);
      if (a) {
        a.linkedTicketId = ticketId;
        emit('alerts-updated');
      }
    },

    enrollDevice: (payload) => {
      const nextNum = 1 + state.devices.length;
      const id = `DEV-${String(nextNum).padStart(3, '0')}`;
      const facObj = MedoraData.FACILITIES.find(f => f.id === payload.facilityId) || MedoraData.FACILITIES[1];
      const dev = {
        id,
        name: payload.name,
        type: payload.type,
        identifier: payload.identifier || id,
        os: payload.os,
        associatedUser: '',
        department: '-',
        facilityId: facObj.id,
        facility: facObj.name,
        enrollmentDate: nowStamp().split(' ')[0],
        lastActive: nowStamp(),
        status: 'Active',
        sessionStatus: 'Signed Out',
        enrollmentStatus: 'Enrolled',
        securityCapabilities: ['MDM Managed', 'Encrypted Storage', 'Remote Logout', 'Remote Wipe'],
        linkedTickets: [],
        wipeRequest: null,
        activityHistory: [
          { time: nowStamp(), event: `Device enrolled (ID: ${payload.identifier || id}) by ${state.profile.name}` }
        ]
      };
      state.devices.unshift(dev);
      addAuditLog('Device Enrolled', `${id} — ${dev.name}`, '-', 'Success');
      emit('devices-updated');
      return dev;
    },

    remoteLogoutDevice: (deviceId, reason) => {
      const d = state.devices.find(item => item.id === deviceId);
      if (!d) return;
      d.sessionStatus = 'Terminated (Remote Logout)';
      d.activityHistory.unshift({
        time: nowStamp(),
        event: `Remote logout executed (Simulated) by ${state.profile.name}. Reason: ${reason}`
      });
      addAuditLog('Remote Logout (Simulated)', `${d.id} — ${d.name} (${d.associatedUser || 'Device'})`, d.linkedTickets[0] || '-', 'Success');
      emit('devices-updated');
    },

    requestRemoteWipe: (deviceId, reason, ticketId) => {
      const d = state.devices.find(item => item.id === deviceId);
      if (!d) return;
      d.status = 'Pending Wipe Authorization';
      d.wipeRequest = {
        requestedBy: `${state.profile.name} (${state.profile.staffId})`,
        reason,
        wipeScope: 'MEDORA App Data & Cached Credentials (Simulated)',
        ticketId: ticketId || '-',
        authStatus: 'Pending Authorization',
        authorizedBy: null,
        executionStatus: 'Not Executed'
      };
      d.activityHistory.unshift({
        time: nowStamp(),
        event: `Remote wipe requested by ${state.profile.name}. Pending authorization.`
      });
      addAuditLog('Remote Wipe Requested (Simulated)', `${d.id} — ${d.name}`, ticketId || '-', 'Pending Authorization');
      emit('devices-updated');
    },

    approveRemoteWipe: (deviceId, authRef) => {
      const d = state.devices.find(item => item.id === deviceId);
      if (!d || !d.wipeRequest) return;
      d.wipeRequest.authStatus = 'Authorized';
      d.wipeRequest.authorizedBy = authRef || 'Security Authorization Verified (Simulated)';
      d.activityHistory.unshift({
        time: nowStamp(),
        event: `Remote wipe authorization recorded: ${d.wipeRequest.authorizedBy}`
      });
      addAuditLog('Remote Wipe Authorized (Simulated)', `${d.id} — ${d.name}`, d.wipeRequest.ticketId, 'Authorized');
      emit('devices-updated');
    },

    executeRemoteWipe: (deviceId) => {
      const d = state.devices.find(item => item.id === deviceId);
      if (!d || !d.wipeRequest || d.wipeRequest.authStatus !== 'Authorized') return;
      d.status = 'Wiped (Simulated)';
      d.sessionStatus = 'Terminated';
      d.wipeRequest.executionStatus = 'Executed (Simulated)';
      d.activityHistory.unshift({
        time: nowStamp(),
        event: `Simulated remote wipe confirmed & executed by ${state.profile.name}`
      });
      addAuditLog('Remote Wipe Executed (Simulated)', `${d.id} — ${d.name}`, d.wipeRequest.ticketId, 'Success');
      emit('devices-updated');
    }
  };
})();
