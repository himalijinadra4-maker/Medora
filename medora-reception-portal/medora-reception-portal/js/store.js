/**
 * MEDORA RECEPTION PORTAL — CENTRALIZED REACTIVE STORE
 * Manages reactive state, LocalStorage persistence, facility filtering,
 * live queue synchronization, notifications, and append-only audit trail.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_reception_store_v6';
  let listeners = [];

  function normalizeWards(wards) {
    if (!Array.isArray(wards)) return;
    wards.forEach(w => {
      if (!w.wardName) w.wardName = w.name;
      if (!w.name) w.name = w.wardName;
      if (!Array.isArray(w.beds) || w.beds.length === 0) {
        const total = w.totalBeds || 12;
        const avail = (w.availableBeds !== undefined) ? w.availableBeds : 4;
        w.beds = [];
        for (let i = 1; i <= total; i++) {
          const isAvail = i <= avail;
          w.beds.push({
            bed: `Bed ${i}`,
            room: `Room ${Math.ceil(i / 4)}`,
            status: isAvail ? 'Available' : 'Occupied',
            patientName: isAvail ? '' : 'Inpatient Assigned'
          });
        }
      }
    });
  }

  function formatCurrentTimestamp() {
    const now = new Date();
    const datePart = now.toISOString().split('T')[0];
    const timePart = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${datePart} ${timePart}`;
  }

  function getCanonicalAlertStatus(alert) {
    if (!alert) return 'Pending Acknowledgement';
    const raw = (alert.status || '').trim();
    if (alert.resolved === true || raw === 'Resolved') {
      return 'Resolved';
    }
    if (alert.staffNotified === true || raw === 'Staff Notified' || raw === 'Escalated' || alert.escalated === true) {
      return 'Staff Notified';
    }
    if (alert.acknowledged === true || raw === 'Acknowledged') {
      return 'Acknowledged';
    }
    return 'Pending Acknowledgement';
  }

  function syncActiveAlertBanner(targetState) {
    if (!targetState) return;
    const facId = targetState.activeFacilityId || 'st-jude';
    const dismissedIds = (targetState.activeAlertBanner && Array.isArray(targetState.activeAlertBanner.dismissedIds))
      ? targetState.activeAlertBanner.dismissedIds
      : [];

    const alerts = (targetState.clinicalAlerts || []).filter(a => !a.facilityId || a.facilityId === facId);
    // Only consider active, unresolved, unacknowledged clinical alerts (never resolved alerts!)
    const activePending = alerts.filter(a =>
      getCanonicalAlertStatus(a) === 'Pending Acknowledgement' &&
      !dismissedIds.includes(a.id)
    );

    const topAlert = activePending.find(a => a.severity === 'Critical') || activePending[0] || null;
    if (topAlert) {
      const rawDesc = topAlert.description || '';
      const shortDetail = rawDesc.length > 96 ? rawDesc.slice(0, 93).trim() + '...' : rawDesc;
      targetState.activeAlertBanner = {
        visible: true,
        id: topAlert.linkedNotificationId || topAlert.id,
        alertId: topAlert.id,
        title: `${topAlert.title || topAlert.type} (${topAlert.patientName} · ${topAlert.mrn || topAlert.patientId})`,
        detail: shortDetail,
        severity: topAlert.severity,
        relatedRoute: 'clinical-alerts',
        dismissedIds
      };
    } else {
      targetState.activeAlertBanner = {
        visible: false,
        id: null,
        alertId: null,
        title: '',
        detail: '',
        relatedRoute: 'clinical-alerts',
        dismissedIds
      };
    }
  }

  function normalizeClinicalAlertsState(targetState) {
    if (!targetState) return;
    if (!Array.isArray(targetState.clinicalAlerts)) targetState.clinicalAlerts = [];
    if (!Array.isArray(targetState.staffNotifications)) targetState.staffNotifications = [];

    targetState.clinicalAlerts.forEach(alert => {
      if (!alert.title) alert.title = alert.type || 'Clinical Alert';
      if (!alert.type) alert.type = alert.title;
      if (!Array.isArray(alert.staffNotifications)) alert.staffNotifications = [];

      // Attach any top-level staff notification records for this alert if missing on the alert
      const matchingLogs = targetState.staffNotifications.filter(n => n.alertId === alert.id);
      matchingLogs.forEach(log => {
        if (!alert.staffNotifications.some(existing => existing.id === log.id)) {
          alert.staffNotifications.push(JSON.parse(JSON.stringify(log)));
        }
      });

      const canonical = getCanonicalAlertStatus(alert);
      alert.status = canonical;

      if (canonical === 'Resolved') {
        alert.resolved = true;
        if (!alert.resolvedBy) alert.resolvedBy = 'Authorized Clinical Professional';
        if (!alert.resolvedAt) alert.resolvedAt = alert.time || 'Recorded';
      } else if (canonical === 'Staff Notified') {
        alert.resolved = false;
        alert.acknowledged = true;
        alert.staffNotified = true;
        delete alert.escalated;
      } else if (canonical === 'Acknowledged') {
        alert.resolved = false;
        alert.acknowledged = true;
        alert.staffNotified = false;
      } else {
        alert.resolved = false;
        alert.acknowledged = false;
        alert.staffNotified = false;
      }

      if (alert.acknowledged && !alert.acknowledgedBy) {
        alert.acknowledgedBy = targetState.receptionist
          ? `${targetState.receptionist.name} (${targetState.receptionist.staffId})`
          : 'Reception Staff';
      }
      if (alert.acknowledged && !alert.acknowledgedAt) {
        alert.acknowledgedAt = alert.time || formatCurrentTimestamp();
      }
      if (alert.acknowledgementNote === undefined) alert.acknowledgementNote = '';
    });

    // Keep linked notifications synchronized with resolved/acknowledged clinical alerts
    if (Array.isArray(targetState.notifications)) {
      targetState.clinicalAlerts.forEach(alert => {
        const canonical = getCanonicalAlertStatus(alert);
        if (canonical !== 'Pending Acknowledgement') {
          targetState.notifications.forEach(n => {
            if ((alert.linkedNotificationId && n.id === alert.linkedNotificationId) || n.alertId === alert.id) {
              n.acknowledged = true;
              if (canonical === 'Resolved') {
                n.resolved = true;
                n.read = true;
              }
            }
          });
        }
      });
    }

    syncActiveAlertBanner(targetState);
  }

  function loadInitialState() {
    const data = window.MedoraData;
    const defaultState = {
      activeFacilityId: 'st-jude',
      onlineStatus: 'Online',
      sidebarCollapsed: false,
      authenticated: (function() {
        try {
          return localStorage.getItem('medora_auth_session') === 'active';
        } catch(e) {
          return false;
        }
      })(),
      authModeEnabled: true,
      activeAlertBanner: {
        visible: true,
        id: 'NOTIF-101',
        alertId: 'ALT-101',
        title: 'Emergency Intake Request (Samuel Mensah · MRN-10822)',
        detail: 'Emergency patient awaiting priority registration — Token Q-101 flagged for rapid reception intake and priority triage.',
        severity: 'Critical',
        relatedRoute: 'clinical-alerts',
        dismissedIds: []
      },
      receptionist: JSON.parse(JSON.stringify(data.receptionistProfile)),
      facilities: JSON.parse(JSON.stringify(data.facilities)),
      departments: JSON.parse(JSON.stringify(data.departments)),
      doctors: JSON.parse(JSON.stringify(data.doctors)),
      patients: JSON.parse(JSON.stringify(data.patients)),
      appointments: JSON.parse(JSON.stringify(data.appointments)),
      walkins: JSON.parse(JSON.stringify(data.walkins)),
      queue: JSON.parse(JSON.stringify(data.queue)),
      queueHistory: JSON.parse(JSON.stringify(data.queueHistory || [])),
      admissions: JSON.parse(JSON.stringify(data.admissions)),
      wardsData: JSON.parse(JSON.stringify(data.wardsData)),
      referrals: JSON.parse(JSON.stringify(data.referrals)),
      labAppointments: JSON.parse(JSON.stringify(data.labAppointments)),
      pharmacyOrders: JSON.parse(JSON.stringify(data.pharmacyOrders)),
      carePrograms: JSON.parse(JSON.stringify(data.carePrograms)),
      identityRecords: JSON.parse(JSON.stringify(data.identityRecords)),
      duplicateRecords: JSON.parse(JSON.stringify(data.duplicateRecords || [])),
      mergeRequests: JSON.parse(JSON.stringify(data.mergeRequests || [])),
      consentRecords: JSON.parse(JSON.stringify(data.consentRecords)),
      guardians: JSON.parse(JSON.stringify(data.guardians)),
      administrativeDocuments: JSON.parse(JSON.stringify(data.administrativeDocuments)),
      legacyScans: JSON.parse(JSON.stringify(data.legacyScans)),
      invoices: JSON.parse(JSON.stringify(data.invoices)),
      careProgramBilling: JSON.parse(JSON.stringify(data.careProgramBilling || [])),
      packageBilling: JSON.parse(JSON.stringify(data.packageBilling || [])),
      subscriptionBilling: JSON.parse(JSON.stringify(data.subscriptionBilling || [])),
      conversations: JSON.parse(JSON.stringify(data.conversations)),
      notifications: JSON.parse(JSON.stringify(data.notifications)),
      auditLogs: JSON.parse(JSON.stringify(data.auditLogs)),
      clinicalAlerts: JSON.parse(JSON.stringify(data.clinicalAlerts || [])),
      staffNotifications: JSON.parse(JSON.stringify(data.staffNotifications || [])),
      escalations: JSON.parse(JSON.stringify(data.escalations || [])),
      supportTickets: JSON.parse(JSON.stringify((data.supportData && data.supportData.tickets) || [])),
      settings: {
        language: 'English (US & Ghana Healthcare Standard)',
        notifyNewAppointment: true,
        notifyEmergencyWalkin: true,
        notifyDoctorDelay: true,
        notifyMissingConsent: true,
        theme: 'Medora Standard Healthcare (Doctor Portal Match)'
      }
    };

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const savedState = JSON.parse(saved);
        // Safe migration: merge missing seed items by id or token into savedState
        const arrayKeys = [
          'facilities', 'departments', 'doctors', 'patients', 'appointments',
          'walkins', 'queue', 'admissions', 'wardsData', 'referrals',
          'labAppointments', 'pharmacyOrders', 'carePrograms', 'identityRecords',
          'duplicateRecords', 'mergeRequests',
          'consentRecords', 'guardians', 'administrativeDocuments', 'legacyScans',
          'invoices', 'careProgramBilling', 'packageBilling', 'subscriptionBilling',
          'conversations', 'notifications', 'auditLogs', 'queueHistory',
          'clinicalAlerts', 'staffNotifications', 'escalations', 'supportTickets'
        ];

        const preserveUserMutationsKeys = [
          'clinicalAlerts', 'staffNotifications', 'notifications', 'conversations', 'auditLogs',
          'patients', 'consentRecords', 'administrativeDocuments', 'identityRecords'
        ];

        arrayKeys.forEach(key => {
          if (Array.isArray(defaultState[key])) {
            if (!Array.isArray(savedState[key]) || savedState[key].length === 0) {
              savedState[key] = JSON.parse(JSON.stringify(defaultState[key]));
            } else {
              defaultState[key].forEach(seedItem => {
                const idProp = seedItem.id ? 'id' : (seedItem.bookingId ? 'bookingId' : (seedItem.token ? 'token' : null));
                if (idProp) {
                  const existing = savedState[key].find(item => item[idProp] === seedItem[idProp]);
                  if (!existing) {
                    savedState[key].push(JSON.parse(JSON.stringify(seedItem)));
                  } else if (preserveUserMutationsKeys.includes(key)) {
                    // Preserve user changes across page refreshes; only backfill missing fields
                    Object.keys(seedItem).forEach(prop => {
                      if (existing[prop] === undefined) {
                        existing[prop] = JSON.parse(JSON.stringify(seedItem[prop]));
                      }
                    });
                  } else {
                    Object.assign(existing, seedItem);
                  }
                }
              });
            }
          }
        });

        if (!savedState.settings) savedState.settings = defaultState.settings;
        if (!savedState.receptionist) savedState.receptionist = defaultState.receptionist;
        if (!savedState.onlineStatus) savedState.onlineStatus = 'Online';
        savedState.activeFacilityId = 'st-jude'; // Permanently pinned to St. Jude Medical Center
        normalizeWards(savedState.wardsData);
        normalizeClinicalAlertsState(savedState);
        return savedState;
      }
    } catch (e) {
      console.warn('LocalStorage access warning:', e);
    }

    normalizeWards(defaultState.wardsData);
    normalizeClinicalAlertsState(defaultState);
    return defaultState;
  }

  let state = loadInitialState();

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage save warning:', e);
    }
    notify();
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function unsubscribe() {
      listeners = listeners.filter(l => l !== fn);
    };
  }

  function notify() {
    listeners.forEach(fn => {
      try { fn(state); } catch (err) { console.error('Store subscriber error:', err); }
    });
  }

  // --- Getters ---
  function getState() {
    return state;
  }

  function getActiveFacility() {
    return state.facilities.find(f => f.id === state.activeFacilityId) || state.facilities[0];
  }

  function getFacilityPatients() {
    return state.patients.filter(p => !p.facilityId || p.facilityId === state.activeFacilityId);
  }

  function getFacilityAppointments() {
    return state.appointments.filter(a => !a.facilityId || a.facilityId === state.activeFacilityId);
  }

  function getFacilityDoctors() {
    return state.doctors.filter(d => !d.facilityId || d.facilityId === state.activeFacilityId);
  }

  function getFacilityQueue() {
    return state.queue.filter(q => !q.facilityId || q.facilityId === state.activeFacilityId);
  }

  function getFacilityQueueHistory() {
    return (state.queueHistory || []).filter(q => !q.facilityId || q.facilityId === state.activeFacilityId);
  }

  function getFacilityInvoices() {
    return (state.invoices || []).filter(i => !i.facilityId || i.facilityId === state.activeFacilityId);
  }

  function getFacilityCareProgramBilling() {
    return (state.careProgramBilling || []).filter(i => !i.facilityId || i.facilityId === state.activeFacilityId);
  }

  function getFacilityPackageBilling() {
    return (state.packageBilling || []).filter(i => !i.facilityId || i.facilityId === state.activeFacilityId);
  }

  function getFacilitySubscriptionBilling() {
    return (state.subscriptionBilling || []).filter(i => !i.facilityId || i.facilityId === state.activeFacilityId);
  }

  function getFacilityWalkins() {
    return state.walkins.filter(w => !w.facilityId || w.facilityId === state.activeFacilityId);
  }

  function getFacilityAdmissions() {
    return state.admissions.filter(a => !a.facilityId || a.facilityId === state.activeFacilityId);
  }

  function getFacilityWardsData() {
    return state.wardsData.filter(w => !w.facilityId || w.facilityId === state.activeFacilityId);
  }

  function getFacilityDepartments() {
    return state.departments.filter(d => !d.facilityId || d.facilityId === state.activeFacilityId);
  }

  function getFacilityReferrals() {
    return state.referrals.filter(r => !r.facilityId || r.facilityId === state.activeFacilityId);
  }

  function getFacilityLabAppointments() {
    return state.labAppointments.filter(l => !l.facilityId || l.facilityId === state.activeFacilityId);
  }

  function getFacilityPharmacyOrders() {
    return state.pharmacyOrders.filter(p => !p.facilityId || p.facilityId === state.activeFacilityId);
  }

  function getFacilityCarePrograms() {
    return state.carePrograms.filter(c => !c.facilityId || c.facilityId === state.activeFacilityId);
  }

  function getFacilityIdentityRecords() {
    return (state.identityRecords || []).filter(i => !i.facilityId || i.facilityId === state.activeFacilityId);
  }

  function getFacilityDuplicateRecords() {
    return (state.duplicateRecords || []).filter(d => !d.facilityId || d.facilityId === state.activeFacilityId);
  }

  function getFacilityMergeRequests() {
    return (state.mergeRequests || []).filter(m => !m.facilityId || m.facilityId === state.activeFacilityId);
  }

  function getFacilityConsentRecords() {
    return state.consentRecords.filter(c => !c.facilityId || c.facilityId === state.activeFacilityId);
  }

  function getFacilityGuardians() {
    return state.guardians.filter(g => !g.facilityId || g.facilityId === state.activeFacilityId);
  }

  function getFacilityDocuments() {
    return state.administrativeDocuments.filter(d => !d.facilityId || d.facilityId === state.activeFacilityId);
  }

  function getFacilityLegacyScans() {
    return state.legacyScans.filter(s => !s.facilityId || s.facilityId === state.activeFacilityId);
  }

  function getFacilityConversations() {
    return (state.conversations || []).filter(c => !c.facilityId || c.facilityId === state.activeFacilityId);
  }

  function getFacilityNotifications() {
    return (state.notifications || []).filter(n => !n.facilityId || n.facilityId === state.activeFacilityId);
  }

  function getFacilityAuditLogs() {
    return (state.auditLogs || []).filter(a => !a.facilityId || a.facilityId === state.activeFacilityId);
  }

  function getUnreadNotificationsCount() {
    return state.notifications.filter(n => !n.read).length;
  }

  function getPendingAlertsCount() {
    return state.notifications.filter(n => n.type === 'Priority Alert' && !n.acknowledged).length;
  }

  function getDashboardStats() {
    const today = new Date().toISOString().split('T')[0];
    const appts = getFacilityAppointments();
    const queues = getFacilityQueue();
    const invs = getFacilityInvoices();
    const adms = getFacilityAdmissions();
    const walkins = getFacilityWalkins();
    const patients = getFacilityPatients();
    const idRecs = getFacilityIdentityRecords();
    const dupRecs = getFacilityDuplicateRecords();
    const consentRecs = getFacilityConsentRecords();
    const referrals = getFacilityReferrals();

    const todayAppts = appts.filter(a => a.date === today);
    const waitingPatients = queues.filter(q => q.status === 'Waiting');
    const checkedInPatients = appts.filter(a => a.status === 'Checked-in' || a.status === 'Checked In');
    const newRegToday = patients.filter(p => p.regDate && p.regDate.startsWith(today));
    const admissionsToday = adms.filter(a => a.admissionDate && a.admissionDate.startsWith(today));
    const pendingPayments = invs.filter(i => i.status === 'Pending' || i.status === 'Partially Paid');
    const emergencyAdmissions = adms.filter(a => a.type && a.type.toLowerCase().includes('emergency'));

    const pendingIdCount = (idRecs.filter(i => i.verificationStatus === 'Pending' || i.verificationStatus === 'Pending Verification').length) ||
      (patients.filter(p => p.identityStatus === 'Pending Verification').length);
    const dupCount = dupRecs.length;
    const missingConsentCount = (consentRecs.filter(c => c.status === 'Missing' || c.status === 'Expired').length) ||
      (patients.filter(p => !p.consentSigned).length);
    const pendingRefCount = referrals.filter(r => r.status === 'Pending' || r.status === 'Pending Scheduling' || r.status === 'Awaiting Scheduling').length;

    const dailyCollections = invs.reduce((sum, item) => sum + (parseFloat(item.paidAmount) || 0), 0);
    const unreadNotifs = state.notifications ? state.notifications.filter(n => !n.read).length : 0;

    return {
      todayAppointments: todayAppts.length,
      walkinPatients: walkins.length,
      waitingPatients: waitingPatients.length,
      checkedInPatients: checkedInPatients.length,
      newRegistrations: newRegToday.length,
      admissionsToday: admissionsToday.length,
      pendingPayments: pendingPayments.length,
      emergencyAdmissions: emergencyAdmissions.length,
      notificationsCount: unreadNotifs,
      unreadNotifications: unreadNotifs,
      pendingIdentityVerification: pendingIdCount,
      duplicatePatientRecords: dupCount,
      missingConsentForms: missingConsentCount,
      pendingReferralScheduling: pendingRefCount,
      dailyCollections: dailyCollections.toFixed(2)
    };
  }

  // --- Audit Logging (Append-only) ---
  function addAuditLog(module, action, recordRef, outcome) {
    const now = new Date();
    const timestamp = now.toISOString().replace('T', ' ').substring(0, 19);
    const newLog = {
      id: 'AUD-' + Math.floor(10000 + Math.random() * 90000),
      timestamp,
      staffName: `${state.receptionist.name} (${state.receptionist.staffId})`,
      module,
      action,
      recordRef,
      outcome,
      facilityId: state.activeFacilityId
    };
    state.auditLogs.unshift(newLog);
  }

  // --- Actions ---
  function setActiveFacility(facilityId) {
    state.activeFacilityId = facilityId;
    const fac = getActiveFacility();
    addAuditLog('Facility Selector', 'Switch Facility', fac.name, 'Active Facility Changed');
    save();
  }

  function toggleSidebar() {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    save();
  }

  function setSidebarCollapsed(collapsed) {
    state.sidebarCollapsed = !!collapsed;
    save();
  }

  function acknowledgeAlertBanner(note = '') {
    if (state.activeAlertBanner && state.activeAlertBanner.visible) {
      if (state.activeAlertBanner.alertId) {
        const res = acknowledgeClinicalAlert(
          state.activeAlertBanner.alertId,
          note || 'Acknowledged from top priority alert banner.'
        );
        if (res && !res.duplicate) {
          return res;
        }
      }
      const notif = state.notifications.find(n => n.id === state.activeAlertBanner.id);
      if (notif) {
        notif.acknowledged = true;
        notif.read = true;
      }
      if (!Array.isArray(state.activeAlertBanner.dismissedIds)) {
        state.activeAlertBanner.dismissedIds = [];
      }
      if (state.activeAlertBanner.alertId && !state.activeAlertBanner.dismissedIds.includes(state.activeAlertBanner.alertId)) {
        state.activeAlertBanner.dismissedIds.push(state.activeAlertBanner.alertId);
      }
      addAuditLog('Priority Alert Banner', 'Acknowledge Priority Alert', state.activeAlertBanner.title, 'Acknowledged & Cleared');
      syncActiveAlertBanner(state);
      save();
    }
  }

  function getOnlineStatus() {
    return state.onlineStatus || 'Online';
  }

  function setOnlineStatus(status) {
    state.onlineStatus = status === 'Offline' ? 'Offline' : 'Online';
    save();
    return state.onlineStatus;
  }

  function toggleOnlineStatus() {
    state.onlineStatus = (state.onlineStatus === 'Offline') ? 'Online' : 'Offline';
    addAuditLog('System Status', 'Toggle Online Status', state.onlineStatus, 'Status Updated');
    save();
    return state.onlineStatus;
  }

  function checkDuplicatePatient(query) {
    if (!query) return [];
    const patients = getFacilityPatients();
    const queryName = (query.name || '').trim().toLowerCase();
    const queryDob = (query.dob || '').trim();
    const queryPhone = (query.phone || '').trim().replace(/\D/g, '');
    const queryCard = (query.ghanaCardId || query.nationalId || '').trim().toLowerCase();
    const queryEmail = (query.email || '').trim().toLowerCase();

    return patients.filter(p => {
      // 1. Exact Ghana Card / National ID match
      if (queryCard && queryCard !== 'pending verification' && queryCard !== 'pending' && p.ghanaCardId) {
        const pCard = p.ghanaCardId.trim().toLowerCase();
        if (pCard === queryCard) return true;
      }
      // 2. Phone match (at least 7 digits)
      if (queryPhone && queryPhone.length >= 7 && p.phone) {
        const pPhone = p.phone.replace(/\D/g, '');
        if (pPhone && pPhone === queryPhone) return true;
      }
      // 3. Name + DOB match
      if (queryName && queryDob && p.name && p.dob) {
        const pName = p.name.trim().toLowerCase();
        if ((pName === queryName || pName.includes(queryName) || queryName.includes(pName)) && p.dob === queryDob) {
          return true;
        }
      }
      // 4. Email match
      if (queryEmail && queryEmail !== 'n/a' && p.email && p.email.toLowerCase() === queryEmail) {
        return true;
      }
      return false;
    }).map(p => {
      let matchReason = 'High Probability Match';
      if (queryCard && p.ghanaCardId && p.ghanaCardId.toLowerCase() === queryCard) {
        matchReason = 'Exact National ID Match';
      } else if (queryPhone && p.phone && p.phone.replace(/\D/g, '') === queryPhone) {
        matchReason = 'Phone Number Match';
      } else if (queryName && queryDob && p.name && p.dob === queryDob) {
        matchReason = 'Full Name & DOB Match';
      } else if (queryEmail && p.email && p.email.toLowerCase() === queryEmail) {
        matchReason = 'Email Address Match';
      }
      return {
        ...p,
        matchReason
      };
    });
  }

  function suggestAvailableDoctor(department) {
    const doctors = getFacilityDoctors();
    let candidates = doctors;
    if (department && department !== 'All' && department !== 'General') {
      const deptMatch = doctors.filter(d => 
        (d.department && d.department.toLowerCase().includes(department.toLowerCase())) || 
        (d.specialty && d.specialty.toLowerCase().includes(department.toLowerCase())) ||
        department.toLowerCase().includes((d.department || '').toLowerCase())
      );
      if (deptMatch.length > 0) candidates = deptMatch;
    }
    // Filter available doctors
    const available = candidates.filter(d => d.availabilityStatus === 'Available' || d.status === 'Available');
    if (available.length > 0) {
      return available[0];
    }
    return candidates[0] || doctors[0];
  }

  // Patient Registration
  function registerPatient(patientData) {
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const newId = 'P-' + randomSuffix;
    const newMrn = 'MRN-' + randomSuffix;
    const newHealthId = 'MID-GH-' + Math.floor(100000 + Math.random() * 900000);
    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const ghanaCardDocs = patientData.ghanaCardDocuments || { front: null, back: null };
    const signedConsentDocs = Array.isArray(patientData.signedConsentDocuments) ? patientData.signedConsentDocuments : [];
    const hasSignedConsentFile = signedConsentDocs.length > 0;
    const isConsentConfirmed = hasSignedConsentFile && !!patientData.consentSigned;

    // Uploading a Ghana Card document alone NEVER automatically verifies identity
    const simulateVerify = patientData.verifyGhanaCard !== undefined ? !!patientData.verifyGhanaCard : true;
    const hasValidGhanaCardNumber = !!(
      patientData.ghanaCardId &&
      patientData.ghanaCardId !== 'Pending Verification' &&
      !patientData.ghanaCardId.includes('Anonymous')
    );
    const computedIdentityStatus = (simulateVerify && hasValidGhanaCardNumber) ? 'Verified' : 'Pending Verification';

    const computedConsentStatus = isConsentConfirmed
      ? 'Verified'
      : (hasSignedConsentFile ? 'Document Uploaded — Awaiting Confirmation' : 'Pending');

    const newPatient = {
      id: newId,
      mrn: newMrn,
      healthId: newHealthId,
      name: `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() || 'Anonymous Patient',
      dob: patientData.dob || '1990-01-01',
      age: patientData.dob ? (2026 - parseInt(patientData.dob.substring(0, 4))) : 30,
      gender: patientData.gender || 'Not Specified',
      phone: patientData.phone || 'No Phone',
      email: patientData.email || 'N/A',
      address: patientData.address || 'N/A',
      emergencyContact: {
        name: patientData.emergencyContactName || 'None',
        relationship: patientData.emergencyRelationship || 'Relative',
        phone: patientData.emergencyPhone || 'N/A'
      },
      regType: patientData.regType || 'Standard',
      identityStatus: computedIdentityStatus,
      ghanaCardId: patientData.ghanaCardId || 'Pending Verification',
      ghanaCardDocuments: ghanaCardDocs,
      signedConsentDocuments: signedConsentDocs,
      insurance: {
        provider: patientData.insuranceProvider || 'Self-Pay',
        policyNumber: patientData.policyNumber || 'UNASSIGNED',
        expiry: patientData.insuranceExpiry || '2027-12-31'
      },
      consentStatus: computedConsentStatus,
      consentSigned: isConsentConfirmed,
      facilityId: patientData.facilityId || state.activeFacilityId,
      regDate: `${todayStr} ${timeStr}`,
      bloodGroupAdminAuthorized: patientData.bloodGroup || 'Administrative Masked',
      enrolledProgram: patientData.careProgramName || patientData.careProgram || 'None'
    };

    state.patients.unshift(newPatient);

    // Save uploaded Ghana Card / Identity documents to administrative documents
    ['front', 'back'].forEach(side => {
      const docFile = ghanaCardDocs[side];
      if (docFile && docFile.name) {
        state.administrativeDocuments.unshift({
          id: 'DOC-ID-' + Math.floor(1000 + Math.random() * 9000),
          facilityId: newPatient.facilityId,
          name: docFile.name,
          patientId: newPatient.id,
          patientName: newPatient.name,
          mrn: newPatient.mrn,
          type: `Ghana Card / Identity Document (${side === 'front' ? 'Front' : 'Back'})`,
          category: 'Identity Proof',
          side: side === 'front' ? 'Front' : 'Back',
          fileType: docFile.type || '',
          size: docFile.sizeLabel || 'Uploaded',
          dataUrl: docFile.dataUrl || '',
          uploadedBy: `${state.receptionist.name} (${state.receptionist.staffId})`,
          uploadDate: newPatient.regDate,
          status: computedIdentityStatus === 'Verified' ? 'Verified' : 'Uploaded — Pending Verification'
        });
      }
    });

    // Save uploaded signed consent document(s) & link to Consent Management
    const consentDocNames = signedConsentDocs.map(f => f.name).join(', ');
    if (hasSignedConsentFile) {
      signedConsentDocs.forEach((docFile, idx) => {
        state.administrativeDocuments.unshift({
          id: 'DOC-CNS-' + Math.floor(1000 + Math.random() * 9000),
          facilityId: newPatient.facilityId,
          name: docFile.name,
          patientId: newPatient.id,
          patientName: newPatient.name,
          mrn: newPatient.mrn,
          type: `Signed General Outpatient Consent${signedConsentDocs.length > 1 ? ` (Page ${idx + 1})` : ''}`,
          category: 'Consent Form',
          fileType: docFile.type || '',
          size: docFile.sizeLabel || 'Uploaded',
          dataUrl: docFile.dataUrl || '',
          uploadedBy: `${state.receptionist.name} (${state.receptionist.staffId})`,
          uploadDate: newPatient.regDate,
          status: isConsentConfirmed ? 'Received & Archived' : 'Awaiting Confirmation'
        });
      });
    }

    if (!Array.isArray(state.consentRecords)) state.consentRecords = [];
    state.consentRecords.unshift({
      id: 'CNS-' + Math.floor(1000 + Math.random() * 9000),
      facilityId: newPatient.facilityId,
      patientId: newPatient.id,
      patientName: newPatient.name,
      mrn: newPatient.mrn,
      consentType: 'General Outpatient Treatment Consent',
      type: 'General Outpatient Treatment Consent',
      relatedService: 'General Outpatient Consultation & Intake',
      status: isConsentConfirmed ? 'Verified Valid' : (hasSignedConsentFile ? 'Document Uploaded — Awaiting Confirmation' : 'Pending Signature'),
      consentStatus: isConsentConfirmed ? 'Verified' : 'Pending',
      documentStatus: isConsentConfirmed ? 'Uploaded & Signed' : (hasSignedConsentFile ? 'Uploaded — Pending Review' : 'Pending Document'),
      signedDate: isConsentConfirmed ? todayStr : 'Pending',
      dateRequested: todayStr,
      dateReceived: hasSignedConsentFile ? todayStr : 'Pending',
      expiryDate: '2027-12-31',
      witness: isConsentConfirmed ? `${state.receptionist.name} (${state.receptionist.staffId})` : 'Unassigned',
      documentRef: hasSignedConsentFile ? consentDocNames : 'Pending Signature',
      docRef: hasSignedConsentFile ? consentDocNames : 'Pending Signature',
      uploadedFiles: signedConsentDocs
    });

    // Link Guardian if provided
    if (patientData.guardianName) {
      state.guardians.unshift({
        id: 'GRD-' + Math.floor(100 + Math.random() * 900),
        facilityId: newPatient.facilityId,
        patientId: newPatient.id,
        patientName: newPatient.name,
        mrn: newPatient.mrn,
        guardianName: patientData.guardianName,
        relationship: patientData.guardianRelationship || 'Designated Guardian',
        phone: patientData.guardianPhone || patientData.emergencyPhone || 'N/A',
        email: patientData.guardianEmail || 'N/A',
        legalDocType: 'Guardian Representation Form',
        status: 'Active Guardian'
      });
    }

    // Create Registration Slip in Documents
    state.administrativeDocuments.unshift({
      id: 'DOC-ADM-' + Math.floor(100 + Math.random() * 900),
      facilityId: newPatient.facilityId,
      name: `Registration_Slip_${newPatient.name.replace(/\s+/g, '_')}.pdf`,
      patientId: newPatient.id,
      patientName: newPatient.name,
      type: 'Registration Form',
      uploadedBy: `${state.receptionist.name} (${state.receptionist.staffId})`,
      uploadDate: newPatient.regDate,
      status: 'Archived',
      size: '124 KB'
    });

    // Identity Queue Record
    state.identityRecords.unshift({
      id: 'IDR-' + Math.floor(100 + Math.random() * 900),
      facilityId: newPatient.facilityId,
      patientId: newPatient.id,
      patientName: newPatient.name,
      mrn: newPatient.mrn,
      healthId: newPatient.healthId,
      verificationStatus: newPatient.identityStatus,
      status: newPatient.identityStatus,
      idType: patientData.ghanaCardId ? 'Ghana Card (Simulated)' : 'Hospital Master Index',
      submissionDate: todayStr,
      notes: `Registered under ${newPatient.regType} protocol.`
    });

    // Create Notification
    state.notifications.unshift({
      id: 'NOTIF-' + Math.floor(1000 + Math.random() * 9000),
      facilityId: newPatient.facilityId,
      title: 'New Patient Intake Recorded',
      category: 'New Patient Registration',
      detail: `New ${newPatient.regType} intake: ${newPatient.name} (${newPatient.mrn}) added to master index.`,
      priority: newPatient.regType === 'Anonymous' ? 'High' : 'Normal',
      timestamp: 'Just now',
      unread: true,
      actionRoute: 'patients'
    });

    addAuditLog('Patient Registration', 'Register New Patient', `${newPatient.name} (${newPatient.mrn})`, 'Success');
    save();
    if (window.MedoraBridge) {
      window.MedoraBridge.upsert('patients', Object.assign({}, newPatient, { status: 'Active' }), 'reception');
      window.MedoraBridge.logAudit({ action: 'Register Patient', recordId: newPatient.id, sourcePortal: 'reception', details: `${newPatient.name} (${newPatient.mrn})` });
    }
    return newPatient;
  }

  function updatePatient(id, updatedData) {
    const idx = state.patients.findIndex(p => p.id === id);
    if (idx !== -1) {
      state.patients[idx] = { ...state.patients[idx], ...updatedData };
      addAuditLog('Patient Administration', 'Update Patient Info', `${state.patients[idx].name} (${id})`, 'Updated Successfully');
      save();
      return state.patients[idx];
    }
    return null;
  }

  function convertAnonymousPatient(id, fullData) {
    const p = state.patients.find(x => x.id === id);
    if (!p) return null;
    const oldName = p.name;
    p.name = `${fullData.firstName || ''} ${fullData.lastName || ''}`.trim() || p.name;
    p.dob = fullData.dob || p.dob;
    p.age = fullData.dob ? (2026 - parseInt(fullData.dob.substring(0, 4))) : p.age;
    p.gender = fullData.gender || p.gender;
    p.phone = fullData.phone || p.phone;
    p.email = fullData.email || p.email;
    p.address = fullData.address || p.address;
    p.ghanaCardId = fullData.ghanaCardId || p.ghanaCardId;
    p.regType = 'Standard';
    p.identityStatus = (fullData.ghanaCardId && fullData.ghanaCardId !== 'Pending Verification') ? 'Verified' : 'Pending Verification';
    if (fullData.insuranceProvider) {
      p.insurance = {
        provider: fullData.insuranceProvider,
        policyNumber: fullData.policyNumber || 'UNASSIGNED',
        expiry: fullData.insuranceExpiry || '2027-12-31'
      };
    }
    addAuditLog('Patient Registration', 'Convert Anonymous Patient', `${oldName} -> ${p.name} (${p.mrn})`, 'Converted to Standard');
    save();
    return p;
  }

  // Appointment Management
  function bookAppointment(apptData) {
    // Enforce live Facility Admin permission matrix (ROLE-RECEPTIONIST -> Appointments.create)
    if (window.MedoraBridge) {
      const perms = window.MedoraBridge.list('permissions') || [];
      const recRole = perms.find(r => r && (r.roleId === 'ROLE-RECEPTIONIST' || /reception/i.test(r.roleName || '')));
      if (recRole && recRole.permissions && recRole.permissions['Appointments'] && recRole.permissions['Appointments'].create === false) {
        throw new Error('Permission denied: Facility Administrator has disabled Appointment creation for Reception.');
      }
    }
    const doctor = state.doctors.find(d => d.id === apptData.doctorId);
    const patient = state.patients.find(p => p.id === apptData.patientId);

    // Availability & Double Booking Check
    const existing = state.appointments.find(a => 
      a.doctorId === apptData.doctorId &&
      a.date === apptData.date &&
      a.time === apptData.time &&
      a.status !== 'Cancelled'
    );

    if (existing) {
      throw new Error(`Time slot ${apptData.time} is already booked for ${doctor ? doctor.name : 'the doctor'}. Please choose another slot.`);
    }

    const newAppt = {
      id: 'APT-2026-' + Math.floor(100 + Math.random() * 900),
      date: apptData.date,
      time: apptData.time,
      patientId: patient ? patient.id : 'P-UNKNOWN',
      patientName: patient ? patient.name : apptData.patientName,
      mrn: patient ? patient.mrn : 'MRN-NEW',
      doctorId: doctor ? doctor.id : 'DOC-101',
      doctorName: doctor ? doctor.name : 'Attending Physician',
      department: doctor ? doctor.department : (apptData.department || 'General Medicine'),
      type: apptData.type || 'In-person Consultation',
      status: 'Scheduled',
      facilityId: state.activeFacilityId,
      notes: apptData.notes || 'Routine consultation booked via Reception Portal.'
    };

    state.appointments.unshift(newAppt);

    if (doctor) {
      if (!doctor.bookedSlots.includes(apptData.time)) {
        doctor.bookedSlots.push(apptData.time);
      }
    }

    // Care Program Coordination (REC-P1-027): Track appointment against patient's care program
    if (state.carePrograms && (newAppt.type === 'Care Program Appointment' || (newAppt.notes && newAppt.notes.includes('Care Program')))) {
      const prog = state.carePrograms.find(p => p.patientId === newAppt.patientId || p.mrn === newAppt.mrn);
      if (prog) {
        prog.nextReviewDate = newAppt.date;
        prog.status = 'Scheduled Review';
        prog.lastAppointmentId = newAppt.id;
        prog.lastScheduledTime = newAppt.time;
      }
    }

    addAuditLog('Appointment Management', 'Book Appointment', `${newAppt.id} (${newAppt.patientName})`, 'Confirmed');
    save();
    if (window.MedoraBridge) {
      window.MedoraBridge.upsert('appointments', newAppt, 'reception');
      window.MedoraBridge.notify({ title: 'New Appointment Booked', targetPortal: 'doctor', patientId: newAppt.patientId, recordId: newAppt.id, sourcePortal: 'reception' });
    }
    return newAppt;
  }

  function rescheduleAppointment(id, newDate, newTime) {
    const appt = state.appointments.find(a => a.id === id);
    if (appt) {
      const oldSchedule = `${appt.date} at ${appt.time}`;
      appt.date = newDate;
      appt.time = newTime;
      appt.status = 'Rescheduled';

      // Care Program Coordination (REC-P1-027): Track rescheduled review date
      if (state.carePrograms && appt.type === 'Care Program Appointment') {
        const prog = state.carePrograms.find(p => p.patientId === appt.patientId || p.mrn === appt.mrn);
        if (prog) {
          prog.nextReviewDate = newDate;
          prog.status = 'Scheduled Review';
          prog.lastScheduledTime = newTime;
        }
      }

      addAuditLog('Appointment Management', 'Reschedule Appointment', `${appt.id} (${appt.patientName})`, `Changed from ${oldSchedule} to ${newDate} at ${newTime}`);
      save();
      return true;
    }
    return false;
  }

  function cancelAppointment(id, reason) {
    const appt = state.appointments.find(a => a.id === id);
    if (appt) {
      appt.status = 'Cancelled';
      addAuditLog('Appointment Management', 'Cancel Appointment', `${appt.id} (${appt.patientName})`, reason || 'Patient Request');
      save();
      return true;
    }
    return false;
  }

  function confirmAppointment(id) {
    const appt = state.appointments.find(a => a.id === id);
    if (appt) {
      appt.status = 'Confirmed';
      addAuditLog('Appointment Management', 'Confirm Appointment', `${appt.id} (${appt.patientName})`, 'Confirmed');
      save();
      return true;
    }
    return false;
  }

  function updateQueuePriority(token, priority) {
    const qItem = state.queue.find(q => q.token === token);
    if (qItem) {
      qItem.priority = priority;
    }
    const wlk = state.walkins.find(w => w.token === token);
    if (wlk) {
      wlk.priority = priority;
    }
    addAuditLog('Queue Management', 'Priority Assignment', `Token ${token}`, `Set to ${priority}`);
    save();
    return true;
  }

  function blockDoctorSlot(doctorId, slot, reason) {
    const doc = state.doctors.find(d => d.id === doctorId);
    if (doc) {
      if (!doc.bookedSlots) doc.bookedSlots = [];
      if (!doc.blockedSlots) doc.blockedSlots = [];
      if (!doc.bookedSlots.includes(slot)) {
        doc.bookedSlots.push(slot);
      }
      if (!doc.blockedSlots.includes(slot)) {
        doc.blockedSlots.push(slot);
      }
      addAuditLog('Doctor Schedule', 'Block Consultation Slot', `${doc.name} — ${slot}`, reason || 'Administrative Block');
      save();
      return true;
    }
    return false;
  }

  // Walk-in & Live Queue Management
  function registerWalkin(walkinData) {
    const nextTokenNum = 100 + state.walkins.length + 1;
    const token = 'Q-' + nextTokenNum;
    const doctor = state.doctors.find(d => d.id === walkinData.doctorId);

    const newWalkin = {
      id: 'WLK-' + nextTokenNum,
      token,
      patientId: walkinData.patientId,
      patientName: walkinData.patientName,
      arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      department: walkinData.department || (doctor ? doctor.department : 'General Medicine'),
      doctorId: doctor ? doctor.id : 'DOC-101',
      doctorName: doctor ? doctor.name : 'Attending Physician',
      priority: walkinData.priority || 'Routine',
      status: 'Waiting',
      facilityId: state.activeFacilityId,
      reason: walkinData.reason || 'General Walk-in Visit',
      careProgramWalkin: !!walkinData.careProgramWalkin
    };

    state.walkins.unshift(newWalkin);

    // Sync to Live Queue
    state.queue.push({
      token,
      patientId: newWalkin.patientId,
      patientName: newWalkin.patientName,
      department: newWalkin.department,
      doctorId: newWalkin.doctorId,
      doctorName: newWalkin.doctorName,
      arrivalTime: newWalkin.arrivalTime,
      waitingDuration: 'Just arrived',
      priority: newWalkin.priority,
      status: 'Waiting',
      facilityId: state.activeFacilityId
    });

    if (newWalkin.priority === 'Emergency') {
      state.activeAlertBanner = {
        visible: true,
        id: 'NOTIF-URGENT-' + nextTokenNum,
        title: `Emergency Walk-in awaiting immediate intake: Token ${token}`,
        detail: `${newWalkin.patientName} registered with Emergency Priority flag. Clinical team notified.`,
        relatedRoute: 'queue'
      };
      state.notifications.unshift({
        id: 'NOTIF-URGENT-' + nextTokenNum,
        title: `Emergency Walk-in: Token ${token}`,
        desc: `${newWalkin.patientName} requires emergency reception intake & room placement.`,
        type: 'Priority Alert',
        time: 'Just now',
        read: false,
        acknowledged: false,
        relatedRoute: 'queue'
      });
    }

    addAuditLog('Walk-in Management', 'Register Walk-in', `Token ${token} (${newWalkin.patientName})`, `Priority: ${newWalkin.priority}`);
    save();
    return newWalkin;
  }

  function callNextPatient() {
    const facilityQueues = state.queue.filter(q => 
      (!q.facilityId || q.facilityId === state.activeFacilityId) && 
      q.status === 'Waiting'
    );

    if (facilityQueues.length === 0) {
      return null;
    }

    // Prioritize Emergency, then Priority / Urgent, then Routine
    facilityQueues.sort((a, b) => {
      const pMap = { Emergency: 3, Priority: 2, Urgent: 2, Routine: 1 };
      return (pMap[b.priority] || 1) - (pMap[a.priority] || 1);
    });

    const nextPatient = facilityQueues[0];

    // Mark current serving patients as In Progress
    state.queue.forEach(q => {
      if (q.status === 'Serving') {
        q.status = 'In Progress';
      }
    });

    nextPatient.status = 'Serving';

    // Sync to Walk-ins
    const wlk = state.walkins.find(w => w.token === nextPatient.token);
    if (wlk) {
      wlk.status = 'Now Serving';
    }

    addAuditLog('Queue Management', 'Call Next Patient', `Token ${nextPatient.token} (${nextPatient.patientName})`, `Serving in ${nextPatient.department}`);
    save();
    return nextPatient;
  }

  function updateQueueStatus(token, status) {
    const item = state.queue.find(q => q.token === token);
    if (item) {
      if (status === 'Serving') {
        state.queue.forEach(q => {
          if (q.status === 'Serving' && q.token !== token) {
            q.status = 'In Progress';
          }
        });
      }
      item.status = status;
      const wlk = state.walkins.find(w => w.token === token);
      if (wlk) {
        wlk.status = status;
      }
      addAuditLog('Queue Management', 'Update Queue Status', `Token ${token}`, `Status: ${status}`);
      save();
    }
  }

  function transferQueue(token, newDepartment, doctorId, reason, priority) {
    const item = state.queue.find(q => q.token === token);
    if (item) {
      const oldDept = item.department;
      item.previousDepartment = oldDept;
      item.department = newDepartment;
      if (doctorId) {
        const doc = state.doctors.find(d => d.id === doctorId);
        if (doc) {
          item.doctorId = doc.id;
          item.doctorName = doc.name;
        }
      }
      if (priority) {
        item.priority = priority;
      }
      item.transferReason = reason || 'Departmental Transfer';
      item.transferredAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      item.status = 'Waiting';

      // Sync to walkins if this was a walkin
      const wlk = state.walkins.find(w => w.token === token);
      if (wlk) {
        wlk.department = newDepartment;
        if (doctorId && item.doctorName) {
          wlk.doctorId = doctorId;
          wlk.doctorName = item.doctorName;
        }
        if (priority) wlk.priority = priority;
        wlk.status = 'Waiting';
      }

      // Save to queue history
      if (!state.queueHistory) state.queueHistory = [];
      state.queueHistory.unshift({
        token: item.token,
        patientName: item.patientName,
        mrn: item.mrn || 'MRN-RECORD',
        fromDepartment: oldDept,
        toDepartment: newDepartment,
        reason: reason || 'Queue Transfer',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        facilityId: state.activeFacilityId
      });

      addAuditLog('Queue Management', 'Transfer Queue', `Token ${token} (${item.patientName})`, `Transferred from ${oldDept} to ${newDepartment}. Reason: ${item.transferReason}`);
      save();
      return true;
    }
    return false;
  }

  // Check-in / Check-out
  function completeCheckin(appointmentId) {
    const appt = state.appointments.find(a => a.id === appointmentId);
    if (appt) {
      appt.status = 'Checked-in';
      const patient = state.patients.find(p => p.id === appt.patientId);

      // Also ensure queue representation exists
      const existingQueue = state.queue.find(q => q.patientId === appt.patientId && q.status === 'Waiting');
      if (!existingQueue) {
        const token = 'Q-' + Math.floor(110 + state.queue.length);
        state.queue.push({
          token,
          patientId: appt.patientId,
          patientName: appt.patientName,
          department: appt.department,
          doctorId: appt.doctorId,
          doctorName: appt.doctorName,
          arrivalTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          waitingDuration: '0 mins',
          priority: 'Routine',
          status: 'Waiting',
          facilityId: state.activeFacilityId
        });
      }

      addAuditLog('Check-in / Check-out', 'Complete Patient Check-in', `${appt.id} (${appt.patientName})`, 'Checked-in (Visit Slip Issued)');
      save();
      if (window.MedoraBridge) {
        window.MedoraBridge.upsert('appointments', appt, 'reception');
        window.MedoraBridge.updateStatus('appointments', appt.id, 'Checked-in', { sourcePortal: 'reception', by: state.receptionist?.name || 'Reception', note: 'Patient checked in at front desk' });
        window.MedoraBridge.notify({ title: `Patient Checked In: ${appt.patientName}`, targetPortal: 'doctor', patientId: appt.patientId, recordId: appt.id, sourcePortal: 'reception' });
      }
      return true;
    }
    return false;
  }

  function completeCheckout(appointmentId) {
    const appt = state.appointments.find(a => a.id === appointmentId);
    if (appt) {
      appt.status = 'Completed Visit';
      // Mark matching queue item completed
      const qItem = state.queue.find(q => q.patientId === appt.patientId && q.status !== 'Completed');
      if (qItem) {
        qItem.status = 'Completed';
      }

      // Add to queueHistory
      if (!state.queueHistory) state.queueHistory = [];
      const historyItem = {
        id: 'QH-' + Math.floor(1000 + Math.random() * 9000),
        token: qItem ? qItem.token : ('Q-' + Math.floor(100 + Math.random() * 900)),
        patientId: appt.patientId,
        patientName: appt.patientName,
        mrn: appt.mrn || 'MRN-RECORD',
        department: appt.department,
        doctorId: appt.doctorId,
        doctorName: appt.doctorName,
        date: new Date().toISOString().split('T')[0],
        arrivalTime: qItem ? qItem.arrivalTime : '08:30 AM',
        consultationTime: appt.time,
        checkoutTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        waitingDuration: qItem ? qItem.waitingDuration : '20 mins',
        totalDuration: '55 mins',
        priority: qItem ? qItem.priority : 'Routine',
        status: 'Completed Visit',
        finalStatus: 'Completed Consultation',
        billingStatus: 'Cleared',
        facilityId: appt.facilityId || state.activeFacilityId
      };
      state.queueHistory.unshift(historyItem);

      addAuditLog('Check-in / Check-out', 'Complete Visit Check-out', `${appt.id} (${appt.patientName})`, 'Administrative Checkout Completed');
      save();
      return true;
    }
    return false;
  }

  // Admission & Bed Management
  function createAdmissionRequest(admData) {
    const newAdmId = 'ADM-2026-' + Math.floor(100 + Math.random() * 900);
    const newAdm = {
      id: newAdmId,
      patientId: admData.patientId,
      patientName: admData.patientName,
      admissionDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      type: admData.type || 'Routine Inpatient Request',
      ward: admData.ward,
      room: admData.room,
      bed: admData.bed,
      guardian: admData.guardian || 'Verified Primary Contact',
      careProgram: admData.careProgram || 'None',
      emergencyContactVerified: admData.emergencyContactVerified !== false,
      status: 'Active',
      facilityId: state.activeFacilityId,
      dischargeCoordination: 'Under Active Admission'
    };

    // Mark bed occupied in wardsData
    state.wardsData.forEach(w => {
      if (w.wardName === admData.ward) {
        const targetBed = w.beds.find(b => b.bed === admData.bed);
        if (targetBed) {
          if (targetBed.status === 'Occupied') {
            throw new Error(`Selected bed ${admData.bed} is already occupied. Please select an available bed.`);
          }
          targetBed.status = 'Occupied';
          targetBed.patientName = admData.patientName;
        }
      }
    });

    state.admissions.unshift(newAdm);
    addAuditLog('Admissions', 'Create Admission', `${newAdm.id} (${newAdm.patientName})`, `Assigned to ${admData.ward} — ${admData.bed}`);
    save();
    return newAdm;
  }

  function transferBed(admissionId, newWard, newRoom, newBed) {
    const adm = state.admissions.find(a => a.id === admissionId);
    if (!adm) return false;

    // Release old bed
    state.wardsData.forEach(w => {
      const b = w.beds.find(b => b.bed === adm.bed);
      if (b) {
        b.status = 'Available';
        delete b.patientName;
      }
    });

    // Occupy new bed
    state.wardsData.forEach(w => {
      if (w.wardName === newWard) {
        const b = w.beds.find(b => b.bed === newBed);
        if (b) {
          b.status = 'Occupied';
          b.patientName = adm.patientName;
        }
      }
    });

    const oldLocation = `${adm.ward} / ${adm.bed}`;
    adm.ward = newWard;
    adm.room = newRoom;
    adm.bed = newBed;

    addAuditLog('Admissions', 'Transfer Patient Bed', `${adm.id} (${adm.patientName})`, `Transferred from ${oldLocation} to ${newWard} / ${newBed}`);
    save();
    return true;
  }

  // Referrals
  function receiveReferral(refData) {
    const newRef = {
      id: 'REF-2026-' + Math.floor(100 + Math.random() * 900),
      patientId: refData.patientId,
      patientName: refData.patientName,
      referringFacility: refData.referringFacility,
      referringDoctor: refData.referringDoctor || 'Attending Physician',
      referredDepartment: refData.referredDepartment,
      receivedDate: new Date().toISOString().substring(0, 10),
      appointmentStatus: 'Pending Scheduling',
      facilityId: state.activeFacilityId,
      administrativeNotes: refData.notes || 'Inbound external facility referral intake.'
    };
    state.referrals.unshift(newRef);
    addAuditLog('Referral Coordination', 'Receive Referral', `${newRef.id} (${newRef.patientName})`, `From: ${newRef.referringFacility}`);
    save();
    return newRef;
  }

  // Laboratory Booking & Rescheduling
  function bookLabAppointment(labData) {
    const bookingNum = Math.floor(400 + Math.random() * 500);
    const isHome = labData.isHomeCollection || (labData.collectionType && labData.collectionType.toLowerCase().includes('home'));
    const newLab = {
      id: 'LAB-' + bookingNum,
      bookingId: 'LAB-2026-' + bookingNum,
      patientId: labData.patientId,
      patientName: labData.patientName,
      mrn: labData.mrn || 'MRN-' + Math.floor(10000 + Math.random() * 90000),
      healthId: labData.healthId || 'MID-GH-' + Math.floor(100000 + Math.random() * 900000),
      requestRef: labData.authRequestRef || 'LR-2026-' + Math.floor(1000 + Math.random() * 9000),
      authRequestRef: labData.authRequestRef || 'LR-2026-' + Math.floor(1000 + Math.random() * 9000),
      appointmentDate: `${labData.date} ${labData.time}`,
      collectionType: isHome ? 'Home Collection Appointment' : (labData.collectionType || 'Phlebotomy / Venipuncture'),
      collectionLocation: isHome ? (labData.homeAddress || 'Patient Residence (Mobile Phlebotomist)') : (labData.collectionLocation || 'Phlebotomy Suite B'),
      room: isHome ? 'Home Visit (Mobile Dispatch)' : (labData.collectionLocation || 'Phlebotomy Suite B'),
      isHomeCollection: isHome,
      homeAddress: labData.homeAddress || '',
      contactPhone: labData.contactPhone || '',
      status: 'Scheduled',
      facilityId: state.activeFacilityId,
      orderingDoctor: labData.doctor || 'Attending Physician',
      priority: labData.priority || 'Routine',
      prepNotice: labData.prepNotice || (isHome ? 'Mobile phlebotomist dispatched with cold-chain collection kit.' : 'Collection token printed. Check fasting requirement.'),
      note: labData.note || (isHome ? 'Home collection appointment logged at front reception.' : 'Collection token issued at front reception.')
    };
    state.labAppointments.unshift(newLab);
    addAuditLog('Laboratory Coordination', isHome ? 'Book Home Lab Collection' : 'Book Lab Appointment', `${newLab.bookingId} (${newLab.patientName})`, `Type: ${newLab.collectionType} • Loc: ${newLab.collectionLocation}`);
    save();
    return newLab;
  }

  function rescheduleLabAppointment(bookingId, newDate, newTime) {
    const lab = state.labAppointments.find(l => l.bookingId === bookingId || l.id === bookingId);
    if (lab) {
      lab.appointmentDate = `${newDate} ${newTime}`;
      lab.status = 'Scheduled';
      addAuditLog('Laboratory Coordination', 'Reschedule Lab Appointment', `${lab.bookingId} (${lab.patientName})`, `New Slot: ${lab.appointmentDate}`);
      save();
      return lab;
    }
    return null;
  }

  // Patient Identity Verification & Merge Requests
  function verifyPatientIdentity(recordId, verifiedBy) {
    let rec = state.identityRecords.find(i => i.id === recordId || i.patientId === recordId);
    const patient = state.patients.find(p => p.id === (rec ? rec.patientId : recordId) || p.mrn === recordId);
    if (patient) {
      patient.identityStatus = 'Verified';
      patient.ghanaCardVerified = true;
    }
    const verifier = verifiedBy || (state.receptionist ? state.receptionist.name : 'Olivia Carter (REC-014)');
    const dateStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    if (rec) {
      rec.verificationStatus = 'Verified';
      rec.status = 'Verified';
      rec.dateVerified = dateStr;
      rec.verifiedBy = verifier;
    } else if (patient) {
      rec = {
        id: 'ID-' + Math.floor(100 + Math.random() * 900),
        facilityId: patient.facilityId || state.activeFacilityId,
        patientId: patient.id,
        patientName: patient.name,
        mrn: patient.mrn,
        healthId: patient.healthId,
        identityRef: patient.ghanaCardId || 'GHA-718294012-3',
        idNumber: patient.ghanaCardId || 'GHA-718294012-3',
        verificationMethod: 'Ghana Card (Biometric NIR)',
        idType: 'Ghana Card',
        verificationStatus: 'Verified',
        status: 'Verified',
        verifiedBy: verifier,
        dateVerified: dateStr,
        notes: 'Biometric chip read confirmed against national registry.'
      };
      if (!state.identityRecords) state.identityRecords = [];
      state.identityRecords.unshift(rec);
    }
    const targetName = rec ? rec.patientName : (patient ? patient.name : recordId);
    const targetRef = rec ? (rec.idNumber || rec.identityRef) : (patient ? patient.ghanaCardId : 'Ghana Card');
    addAuditLog('Patient Identity', 'Verify Ghana Card', `${targetName} (${targetRef})`, 'Biometric Match Confirmed');
    save();
    return rec;
  }

  function submitMergeRequest(mergeData) {
    const newId = 'MRG-2026-' + Math.floor(400 + Math.random() * 500);
    const newMerge = {
      id: newId,
      facilityId: state.activeFacilityId,
      sourceDuplicate: mergeData.sourceDuplicate,
      targetMaster: mergeData.targetMaster,
      submittedBy: state.receptionist ? `${state.receptionist.name} (${state.receptionist.staffId})` : 'Olivia Carter (REC-014)',
      submissionDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      reason: mergeData.reason || 'Demographic overlap detected; manual supervisor review requested.',
      status: 'Pending Supervisor Sign-off',
      notes: mergeData.notes || 'Awaiting Clinical Records Supervisor review & Master Patient Index unification.',
      dupId: mergeData.dupId || null
    };
    if (!state.mergeRequests) state.mergeRequests = [];
    state.mergeRequests.unshift(newMerge);

    // Update duplicate record status if linked
    if (mergeData.dupId) {
      const dup = (state.duplicateRecords || []).find(d => d.id === mergeData.dupId);
      if (dup) {
        dup.status = 'Merge Pending Sign-off';
      }
    }

    addAuditLog('Patient Identity', 'Submit Merge Request', `${newMerge.id}: ${newMerge.sourceDuplicate} -> ${newMerge.targetMaster}`, 'Pending Supervisor Authorization');
    save();
    return newMerge;
  }

  // Billing & Invoices
  function generateInvoice(invData) {
    const rawAmount = parseFloat(invData.amount) || 200.00;
    const discountAmount = parseFloat(invData.discountAmount) || 0.00;
    const finalAmount = Math.max(0, rawAmount - discountAmount);
    const newInv = {
      id: 'INV-2026-' + Math.floor(100 + Math.random() * 900),
      patientId: invData.patientId,
      patientName: invData.patientName,
      mrn: invData.mrn || 'MRN-RECORD',
      billingType: invData.billingType || 'General Consultation Fee',
      date: new Date().toISOString().substring(0, 10),
      subtotalAmount: rawAmount,
      discountAmount: discountAmount,
      discountReason: invData.discountReason || '',
      totalAmount: finalAmount,
      paidAmount: invData.paidImmediate ? finalAmount : 0.00,
      outstandingAmount: invData.paidImmediate ? 0.00 : finalAmount,
      status: invData.paidImmediate ? 'Paid' : 'Pending',
      paymentMethod: invData.paymentMethod || 'Cash',
      facilityId: state.activeFacilityId
    };
    state.invoices.unshift(newInv);
    addAuditLog('Billing & Payments', 'Generate Invoice', `${newInv.id} (GHS ${newInv.totalAmount.toFixed(2)})`, `Status: ${newInv.status}`);
    save();
    return newInv;
  }

  function receivePayment(invoiceId, paymentMethod, amountPaid) {
    const inv = state.invoices.find(i => i.id === invoiceId);
    if (inv) {
      const amt = parseFloat(amountPaid) || inv.outstandingAmount;
      inv.paidAmount += amt;
      inv.outstandingAmount = Math.max(0, inv.totalAmount - inv.paidAmount);
      inv.status = inv.outstandingAmount === 0 ? 'Paid' : 'Partial Payment';
      inv.paymentMethod = paymentMethod;
      addAuditLog('Billing & Payments', 'Receive Payment', `${inv.id} (GHS ${amt.toFixed(2)})`, `Method: ${paymentMethod}`);
      save();
      return true;
    }
    return false;
  }

  function recordCareProgramPayment(id, paymentMethod) {
    const item = (state.careProgramBilling || []).find(b => b.id === id);
    if (item) {
      item.paidAmount = item.amount;
      item.status = 'Active / Paid';
      item.paymentMethod = paymentMethod || 'Cash';
      addAuditLog('Care Program Billing', 'Process Copay', `${item.id} (${item.patientName})`, `Amount: GHS ${item.amount.toFixed(2)}`);
      save();
      return true;
    }
    return false;
  }

  function recordPackagePayment(id, paymentMethod) {
    const item = (state.packageBilling || []).find(b => b.id === id);
    if (item) {
      item.paidAmount = item.totalCost;
      item.status = 'Paid & Active';
      item.paymentMethod = paymentMethod || 'Cash';
      addAuditLog('Package Billing', 'Process Package Payment', `${item.id} (${item.packageName})`, `Amount: GHS ${item.totalCost.toFixed(2)}`);
      save();
      return true;
    }
    return false;
  }

  function recordSubscriptionPayment(id, paymentMethod) {
    const item = (state.subscriptionBilling || []).find(b => b.id === id);
    if (item) {
      item.status = 'Auto-Renew Active';
      item.paymentMethod = paymentMethod || 'Mobile Money';
      addAuditLog('Subscription Billing', 'Renew Subscription', `${item.id} (${item.planName})`, `Monthly Fee: GHS ${item.monthlyFee.toFixed(2)}`);
      save();
      return true;
    }
    return false;
  }

  // Messaging
  function sendMessage(conversationId, text) {
    const conv = state.conversations.find(c => c.id === conversationId);
    if (conv) {
      const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      conv.messages.push({
        sender: `${state.receptionist.name} (Reception)`,
        text,
        time: now,
        incoming: false
      });
      conv.lastMessage = text;
      conv.time = now;
      save();

      // Fictional automated reply after 1.5s
      setTimeout(() => {
        const replyText = `Acknowledged from ${conv.contactName}. Thank you for the front-desk update.`;
        const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        conv.messages.push({
          sender: conv.contactName,
          text: replyText,
          time: replyTime,
          incoming: true
        });
        conv.lastMessage = replyText;
        conv.time = replyTime;
        save();
      }, 1500);

      return true;
    }
    return false;
  }

  function createConversation(convData) {
    const id = 'MSG-' + Math.floor(1000 + Math.random() * 9000);
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const rawName = convData.contactName || 'Staff Member';
    const initials = rawName.replace(/Dr\.|Sister|Nurse|Lead/gi, '').trim().split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() || 'MD';

    const newConv = {
      id,
      facilityId: convData.facilityId || state.activeFacilityId,
      contactName: rawName,
      department: convData.department || 'General Administration',
      role: convData.role || 'Staff Coordination',
      category: convData.category || 'Doctors',
      unread: 0,
      lastMessage: convData.initialMessage || 'Channel established.',
      time: now,
      avatarInitials: initials,
      messages: [
        {
          sender: `${state.receptionist ? state.receptionist.name : 'Receptionist'} (Reception)`,
          text: convData.initialMessage || 'Secure clinical channel opened from Central Reception.',
          time: now,
          fromMe: true
        }
      ]
    };

    state.conversations.unshift(newConv);
    addAuditLog('Communication', 'Open Secure Channel', newConv.contactName, `Department: ${newConv.department}`);
    save();
    return newConv;
  }

  // Authentication & Session
  function login(userData = null) {
    state.authenticated = true;
    try {
      localStorage.setItem('medora_auth_session', 'active');
      if (userData && userData.name) {
        state.receptionist.name = userData.name;
        if (userData.email) state.receptionist.email = userData.email;
        if (userData.staffId) state.receptionist.staffId = userData.staffId;
        if (userData.department) state.receptionist.department = userData.department;
        if (userData.role) state.receptionist.role = userData.role;
      }
    } catch (e) {}
    addAuditLog('Authentication', 'Receptionist Sign In', `${state.receptionist.name} (${state.receptionist.staffId})`, 'Success');
    save();
    return true;
  }

  function logout() {
    state.authenticated = false;
    try {
      localStorage.removeItem('medora_auth_session');
    } catch (e) {}
    addAuditLog('Authentication', 'Receptionist Logout', `${state.receptionist.name} (${state.receptionist.staffId})`, 'Session Terminated');
    save();
    return true;
  }

  // Notifications
  function markNotificationRead(id) {
    const notif = state.notifications.find(n => n.id === id);
    if (notif) {
      notif.read = true;
      save();
    }
  }

  function markAllNotificationsRead() {
    state.notifications.forEach(n => { n.read = true; });
    save();
  }

  function acknowledgeAlert(id) {
    const notif = state.notifications.find(n => n.id === id);
    if (notif) {
      notif.acknowledged = true;
      notif.read = true;

      // Sync linked clinical alert if still Pending Acknowledgement
      const linkedAlert = (state.clinicalAlerts || []).find(a =>
        a.linkedNotificationId === id || (notif.alertId && a.id === notif.alertId)
      );
      if (linkedAlert && getCanonicalAlertStatus(linkedAlert) === 'Pending Acknowledgement') {
        linkedAlert.acknowledged = true;
        linkedAlert.status = 'Acknowledged';
        linkedAlert.acknowledgedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
        linkedAlert.acknowledgedAt = formatCurrentTimestamp();
        if (!linkedAlert.acknowledgementNote) {
          linkedAlert.acknowledgementNote = 'Acknowledged via Messages & Alerts feed.';
        }
      }

      syncActiveAlertBanner(state);
      addAuditLog('Notifications', 'Acknowledge Alert', notif.title, 'Acknowledged');
      save();
    }
  }

  // 26. Clinical Alerts & Administrative Staff Coordination (Reception Permissions Enforced)
  function getClinicalAlerts() {
    return (state.clinicalAlerts || []).filter(a => !a.facilityId || a.facilityId === state.activeFacilityId);
  }

  function getPendingClinicalAlertsCount() {
    return getClinicalAlerts().filter(a => getCanonicalAlertStatus(a) === 'Pending Acknowledgement').length;
  }

  function getActivePriorityBannerAlert() {
    syncActiveAlertBanner(state);
    return (state.activeAlertBanner && state.activeAlertBanner.visible) ? state.activeAlertBanner : null;
  }

  function isAlertConsentRestricted(alert) {
    if (!alert) return false;
    if (alert.privacyRestricted) return true;
    const patient = (state.patients || []).find(p => p.id === alert.patientId || p.mrn === alert.mrn);
    const consent = (state.consentRecords || []).find(c => c.patientId === alert.patientId || c.mrn === alert.mrn);
    return !!(
      (patient && (patient.consentStatus === 'Restricted' || patient.privacyRestricted)) ||
      (consent && (consent.status === 'Restricted' || consent.consentStatus === 'Restricted' || consent.privacyRestricted))
    );
  }

  function acknowledgeClinicalAlert(id, note = '') {
    const alert = (state.clinicalAlerts || []).find(a => a.id === id);
    if (!alert) return null;

    const currentStatus = getCanonicalAlertStatus(alert);
    // Prevent duplicate acknowledgement or acknowledging an already resolved alert
    if (currentStatus !== 'Pending Acknowledgement') {
      return { duplicate: true, status: currentStatus, alert };
    }

    const timestamp = formatCurrentTimestamp();
    const actor = `${state.receptionist.name} (${state.receptionist.staffId})`;

    alert.acknowledged = true;
    alert.status = 'Acknowledged';
    alert.resolved = false; // Acknowledging must NEVER resolve a clinical alert
    alert.acknowledgedBy = actor;
    alert.acknowledgedAt = timestamp;
    alert.acknowledgementNote = (note || '').trim();

    // Synchronize linked notification in Messages & Alerts
    (state.notifications || []).forEach(n => {
      if ((alert.linkedNotificationId && n.id === alert.linkedNotificationId) || n.alertId === alert.id) {
        n.acknowledged = true;
        n.read = true;
      }
    });

    syncActiveAlertBanner(state);
    addAuditLog(
      'Clinical Alerts',
      'Acknowledge Alert',
      `${alert.id} (${alert.patientName})`,
      alert.acknowledgementNote ? `Acknowledged — Note: ${alert.acknowledgementNote}` : 'Acknowledged'
    );
    save();
    return { duplicate: false, status: 'Acknowledged', alert };
  }

  function mapDepartmentToMessageCategory(department) {
    const d = (department || '').toLowerCase();
    if (d.includes('doctor')) return 'Doctors';
    if (d.includes('nurs') || d.includes('triage')) return 'Nursing';
    if (d.includes('emergency')) return 'Emergency';
    if (d.includes('lab')) return 'Laboratory';
    if (d.includes('radiology') || d.includes('imaging')) return 'Radiology';
    if (d.includes('pharm')) return 'Pharmacy';
    if (d.includes('admission')) return 'Admissions';
    if (d.includes('billing')) return 'Billing';
    if (d.includes('patient admin')) return 'Reception';
    if (d.includes('referral')) return 'Care Coordination';
    return 'Staff Coordination';
  }

  function notifyStaffForClinicalAlert(id, notificationData) {
    const alert = (state.clinicalAlerts || []).find(a => a.id === id);
    if (!alert) return null;

    const currentStatus = getCanonicalAlertStatus(alert);
    // Receptionists cannot notify staff on already clinically resolved alerts or unacknowledged alerts
    if (currentStatus === 'Resolved' || currentStatus === 'Pending Acknowledgement') {
      return { blocked: true, status: currentStatus, alert };
    }

    const department = (notificationData && notificationData.department || '').trim();
    const staffMember = (notificationData && notificationData.staffMember || '').trim();
    const notes = (notificationData && notificationData.notes || '').trim();
    if (!department || !staffMember || !notes) {
      return { error: 'Department, staff member, and coordination notes are required.' };
    }

    const timestamp = formatCurrentTimestamp();
    const shortTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const sender = `${state.receptionist.name} (${state.receptionist.staffId})`;
    const notifId = `STN-${Date.now().toString().slice(-4)}`;
    const restricted = isAlertConsentRestricted(alert);
    const displayPatient = restricted ? '[Consent Restricted Patient]' : `${alert.patientName} (${alert.mrn || alert.patientId})`;

    const record = {
      id: notifId,
      facilityId: state.activeFacilityId,
      alertId: alert.id,
      alertTitle: alert.title || alert.type,
      alertSeverity: alert.severity, // Original clinical severity preserved read-only
      patientId: alert.patientId,
      patientName: alert.patientName,
      mrn: alert.mrn || alert.patientId,
      department,
      staffMember,
      notes,
      sentBy: sender,
      timestamp,
      simulated: true,
      status: 'Staff Notified'
    };

    if (!Array.isArray(state.staffNotifications)) state.staffNotifications = [];
    state.staffNotifications.unshift(record);

    if (!Array.isArray(alert.staffNotifications)) alert.staffNotifications = [];
    alert.staffNotifications.unshift(record);

    // Update administrative coordination status ONLY; never alter severity or resolution status
    alert.staffNotified = true;
    alert.status = 'Staff Notified';
    alert.resolved = false;

    // Connect coordination notice to Messages & Alerts -> Messages
    if (!Array.isArray(state.conversations)) state.conversations = [];
    const staffBaseName = staffMember.split('(')[0].trim().toLowerCase();
    let targetConv = state.conversations.find(c =>
      (!c.facilityId || c.facilityId === state.activeFacilityId) &&
      (
        (c.contactName || '').toLowerCase().includes(staffBaseName) ||
        staffBaseName.includes((c.contactName || '').split('(')[0].trim().toLowerCase())
      )
    );

    const msgText = `[Clinical Alert Coordination · ${alert.id}] Patient: ${displayPatient} | Alert: ${alert.title || alert.type} (${alert.severity}) | Notes: ${notes} [Simulated Demo Notification]`;

    if (targetConv) {
      if (!Array.isArray(targetConv.messages)) targetConv.messages = [];
      targetConv.messages.push({
        sender: `${state.receptionist.name} (Reception)`,
        text: msgText,
        time: shortTime,
        fromMe: true,
        incoming: false
      });
      targetConv.lastMessage = msgText;
      targetConv.time = shortTime;
    } else {
      const initials = staffMember.replace(/Dr\.|Sister|Nurse|Lead|Staff/gi, '').trim()
        .split(/\s+/).map(w => w[0]).join('').substring(0, 2).toUpperCase() || 'ST';
      state.conversations.unshift({
        id: 'MSG-' + Math.floor(1000 + Math.random() * 9000),
        facilityId: state.activeFacilityId,
        contactName: staffMember,
        department,
        role: 'Staff Coordination',
        category: mapDepartmentToMessageCategory(department),
        unread: 0,
        lastMessage: msgText,
        time: shortTime,
        avatarInitials: initials,
        messages: [
          {
            sender: `${state.receptionist.name} (Reception)`,
            text: msgText,
            time: shortTime,
            fromMe: true,
            incoming: false
          }
        ]
      });
    }

    // Connect coordination record to Messages & Alerts -> Notifications
    if (!Array.isArray(state.notifications)) state.notifications = [];
    state.notifications.unshift({
      id: `NOTIF-${notifId}`,
      facilityId: state.activeFacilityId,
      category: 'Staff Coordination',
      priority: alert.severity === 'Critical' ? 'High' : 'Routine',
      type: 'Operational Alert',
      title: `Staff Notified (${alert.id}): ${department} — ${staffMember}`,
      desc: `Simulated reception coordination logged for ${displayPatient}: ${notes}`,
      time: 'Just now',
      read: false,
      acknowledged: true,
      relatedRoute: 'clinical-alerts',
      alertId: alert.id,
      patientId: alert.patientId,
      patientName: alert.patientName,
      mrn: alert.mrn || alert.patientId,
      privacyRestricted: restricted
    });

    addAuditLog(
      'Clinical Alerts',
      'Notify Staff (Simulated)',
      `${alert.id} → ${staffMember} (${department})`,
      'Staff Notified'
    );
    save();
    return { blocked: false, record, alert };
  }

  function getStaffNotifications() {
    return (state.staffNotifications || []).filter(n => !n.facilityId || n.facilityId === state.activeFacilityId);
  }

  // Legacy compatibility stubs (Reception staff cannot escalate clinically or resolve clinical alerts)
  function getEscalations() {
    return getStaffNotifications();
  }

  function escalateClinicalAlert() {
    console.warn('Clinical escalation is disabled in Reception Portal. Use notifyStaffForClinicalAlert instead.');
    return null;
  }

  function resolveClinicalAlert() {
    console.warn('Reception staff are not permitted to resolve clinical alerts. Resolution requires an authorized healthcare professional.');
    return null;
  }

  // 27. Consent Management
  function getConsentRecords() {
    return getFacilityConsentRecords();
  }

  function uploadConsentForm(consentData) {
    const newId = `CNS-${Date.now().toString().slice(-4)}`;
    const newRecord = {
      id: newId,
      facilityId: state.activeFacilityId,
      patientId: consentData.patientId,
      patientName: consentData.patientName,
      mrn: consentData.mrn || `MRN-${(consentData.patientId || '').replace('P-', '')}`,
      consentType: consentData.consentType,
      type: consentData.consentType,
      relatedService: consentData.relatedService || 'General Healthcare Service',
      status: 'Verified Valid',
      consentStatus: 'Verified',
      documentStatus: 'Uploaded & Signed',
      signedDate: consentData.signedDate || new Date().toISOString().split('T')[0],
      dateRequested: consentData.dateRequested || new Date().toISOString().split('T')[0],
      dateReceived: new Date().toISOString().split('T')[0],
      expiryDate: consentData.expiryDate || '2027-12-31',
      witness: `${state.receptionist.name} (${state.receptionist.staffId})`,
      documentRef: `DOC-${newId}.pdf`,
      docRef: `DOC-${newId}.pdf`,
      guardianInfo: consentData.guardianInfo || null,
      notes: consentData.notes || ''
    };
    if (!state.consentRecords) state.consentRecords = [];
    state.consentRecords.unshift(newRecord);
    addAuditLog('Consent Management', 'Upload Consent Form', `${newId} (${newRecord.patientName})`, 'Verified');
    save();
    return newRecord;
  }

  function requestMissingConsent(patientId, consentType, reason, method, message) {
    const patient = (state.patients || []).find(p => p.id === patientId || p.mrn === patientId);
    const newId = `CNS-${Date.now().toString().slice(-4)}`;
    const newRecord = {
      id: newId,
      facilityId: state.activeFacilityId,
      patientId: patient ? patient.id : patientId,
      patientName: patient ? patient.name : 'Patient',
      mrn: patient ? patient.mrn : `MRN-${patientId}`,
      consentType: consentType,
      type: consentType,
      relatedService: reason || 'Scheduled Consultation / Service',
      status: 'Pending Signature',
      consentStatus: 'Pending',
      documentStatus: 'Pending Document',
      signedDate: 'Pending',
      dateRequested: new Date().toISOString().split('T')[0],
      dateReceived: 'Pending',
      expiryDate: '2027-12-31',
      witness: 'Unassigned',
      documentRef: 'Pending Signature',
      docRef: 'Pending Signature',
      requestChannel: method || 'SMS & Portal',
      requestMessage: message || '',
      requestHistory: [{ date: new Date().toISOString().split('T')[0], method, reason }]
    };
    if (!state.consentRecords) state.consentRecords = [];
    state.consentRecords.unshift(newRecord);
    addAuditLog('Consent Management', 'Request Missing Consent', `${newId} via ${method}`, 'Request Sent');
    save();
    return newRecord;
  }

  function verifyConsentDocument(id) {
    const record = (state.consentRecords || []).find(c => c.id === id);
    if (record) {
      record.status = 'Verified Valid';
      record.consentStatus = 'Verified';
      record.documentStatus = 'Uploaded & Signed';
      record.witness = `${state.receptionist.name} (${state.receptionist.staffId})`;
      addAuditLog('Consent Management', 'Verify Consent Document', `${id} (${record.patientName})`, 'Verified');
      save();
      return record;
    }
    return null;
  }

  // 28. Technical Support Requests
  function getSupportTickets() {
    return state.supportTickets || [];
  }

  function addSupportTicket(ticket) {
    const newTicket = {
      id: `TKT-${new Date().getFullYear()}-${Date.now().toString().slice(-3)}`,
      subject: ticket.subject || ticket.title,
      category: ticket.category || 'General Support',
      priority: ticket.priority || 'Medium',
      date: new Date().toISOString().split('T')[0],
      status: 'Open',
      description: ticket.description || ''
    };
    if (!state.supportTickets) state.supportTickets = [];
    state.supportTickets.unshift(newTicket);
    addAuditLog('Help & Support', 'Submit Support Ticket', newTicket.id, 'Logged');
    save();
    return newTicket;
  }

  // Reset store to fresh initial state
  function resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    state = loadInitialState();
    notify();
  }

  return {
    getState,
    getActiveFacility,
    getFacilityPatients,
    getFacilityAppointments,
    getFacilityDoctors,
    getFacilityQueue,
    getFacilityQueueHistory,
    getFacilityInvoices,
    getFacilityCareProgramBilling,
    getFacilityPackageBilling,
    getFacilitySubscriptionBilling,
    getFacilityWalkins,
    getFacilityAdmissions,
    getFacilityWardsData,
    getFacilityDepartments,
    getFacilityReferrals,
    getFacilityLabAppointments,
    getFacilityPharmacyOrders,
    getFacilityCarePrograms,
    getFacilityIdentityRecords,
    getFacilityDuplicateRecords,
    getFacilityMergeRequests,
    getFacilityConsentRecords,
    getFacilityGuardians,
    getFacilityDocuments,
    getFacilityLegacyScans,
    getFacilityConversations,
    getFacilityNotifications,
    getFacilityAuditLogs,
    getClinicalAlerts,
    getCanonicalAlertStatus,
    getPendingClinicalAlertsCount,
    getActivePriorityBannerAlert,
    isAlertConsentRestricted,
    acknowledgeClinicalAlert,
    notifyStaffForClinicalAlert,
    getStaffNotifications,
    escalateClinicalAlert,
    getEscalations,
    resolveClinicalAlert,
    getConsentRecords,
    uploadConsentForm,
    requestMissingConsent,
    verifyConsentDocument,
    getSupportTickets,
    addSupportTicket,
    getOnlineStatus,
    setOnlineStatus,
    toggleOnlineStatus,
    checkDuplicatePatient,
    suggestAvailableDoctor,
    getUnreadNotificationsCount,
    getPendingAlertsCount,
    getDashboardStats,
    addAuditLog,
    setActiveFacility,
    toggleSidebar,
    setSidebarCollapsed,
    acknowledgeAlertBanner,
    registerPatient,
    updatePatient,
    convertAnonymousPatient,
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    confirmAppointment,
    blockDoctorSlot,
    registerWalkin,
    callNextPatient,
    updateQueueStatus,
    updateQueuePriority,
    transferQueue,
    completeCheckin,
    completeCheckout,
    createAdmissionRequest,
    transferBed,
    receiveReferral,
    bookLabAppointment,
    rescheduleLabAppointment,
    verifyPatientIdentity,
    submitMergeRequest,
    generateInvoice,
    receivePayment,
    recordCareProgramPayment,
    recordPackagePayment,
    recordSubscriptionPayment,
    createConversation,
    sendMessage,
    markNotificationRead,
    markAllNotificationsRead,
    acknowledgeAlert,
    login,
    logout,
    save,
    saveState: save,
    resetDemoData,
    subscribe
  };
})();
