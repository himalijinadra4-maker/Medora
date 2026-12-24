/**
 * MEDORA IMAGING PORTAL — CENTRALIZED APPLICATION STATE & STORE
 * Single source of truth across all 15 modules with non-sensitive demo persistence.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_imaging_portal_state_v2';

  const defaultState = {
    isAuthenticated: false,
    pendingApprovalUser: null,
    sidebarCollapsed: false,
    onlineStatus: 'Online',
    staffProfile: JSON.parse(JSON.stringify(MedoraData.staffProfile)),
    facilityServicePricing: JSON.parse(JSON.stringify(MedoraData.facilityServicePricing || {})),
    admissions: JSON.parse(JSON.stringify(MedoraData.admissions || [])),
    externalImagingRecords: JSON.parse(JSON.stringify(MedoraData.externalImagingRecords || [])),
    releasedDoctorReports: [],
    reconciledTempIds: [],
    patients: JSON.parse(JSON.stringify(MedoraData.patients)),
    imagingOrders: JSON.parse(JSON.stringify(MedoraData.imagingOrders)),
    appointments: JSON.parse(JSON.stringify(MedoraData.appointments)),
    verifications: JSON.parse(JSON.stringify(MedoraData.verifications)),
    studies: JSON.parse(JSON.stringify(MedoraData.studies)),
    billingRecords: JSON.parse(JSON.stringify(MedoraData.billingRecords)),
    criticalFindings: JSON.parse(JSON.stringify(MedoraData.criticalFindings)),
    leaveRequests: [],
    clinicalAccessRequests: [
      { id: 'ACCESS-DEMO-01', patientId: 'P-10294', encounterId: 'ENC-IPD-2026-101', orderId: 'IMG-ORD-2026-101',
        requestedBy: 'IMG-2026-018', department: 'Radiology & Imaging', scope: 'Linked Imaging Procedure',
        categories: ['Relevant Clinical History'], requestedAt: MedoraData.yesterday, status: 'Pending' },
      { id: 'ACCESS-DEMO-02', patientId: 'P-10419', encounterId: 'ENC-OPD-2026-103', orderId: 'IMG-ORD-2026-103',
        requestedBy: 'IMG-2026-018', department: 'Radiology & Imaging', scope: 'Linked Imaging Procedure',
        categories: ['Previous Imaging Reports'], requestedAt: MedoraData.yesterday, status: 'Rejected' },
      { id: 'ACCESS-DEMO-03', patientId: 'P-10711', encounterId: 'ENC-OPD-2026-105', orderId: 'IMG-ORD-2026-105',
        requestedBy: 'IMG-2026-018', department: 'Radiology & Imaging', scope: 'Linked Imaging Procedure',
        categories: ['Previous Imaging Studies'], requestedAt: MedoraData.yesterday, status: 'Revoked' }
    ],
    consentRecords: JSON.parse(JSON.stringify(MedoraData.consentRecords)),
    conversations: JSON.parse(JSON.stringify(MedoraData.conversations)),
    notifications: JSON.parse(JSON.stringify(MedoraData.notifications)),
    auditLogs: JSON.parse(JSON.stringify(MedoraData.auditLogs)),
    supportTickets: JSON.parse(JSON.stringify(MedoraData.supportData.tickets)),
    settings: {
      notifyNewOrders: true,
      notifyAppointments: true,
      notifyUrgentExams: true, // locked critical safety
      notifyVerificationReq: true,
      notifyDoctorMessages: true,
      notifyPatientMessages: true,
      audibleCriticalAlert: true,
      language: 'English (US / International)',
      dateFormat: 'YYYY-MM-DD',
      timeFormat: '12-Hour (AM/PM)',
      mfaEnabled: true
    }
  };

  let state = loadState();
  const listeners = [];
  saveState();
  function reconcileCompatState(s) {
    if (!s.facilityServicePricing) s.facilityServicePricing = JSON.parse(JSON.stringify(MedoraData.facilityServicePricing || {}));
    if (!Array.isArray(s.admissions)) s.admissions = JSON.parse(JSON.stringify(MedoraData.admissions || []));
    if (!Array.isArray(s.externalImagingRecords)) s.externalImagingRecords = JSON.parse(JSON.stringify(MedoraData.externalImagingRecords || []));
    if (!Array.isArray(s.releasedDoctorReports)) s.releasedDoctorReports = [];
    if (!Array.isArray(s.reconciledTempIds)) s.reconciledTempIds = [];

    const mergeByKey = (list, defaults, key) => {
      const defMap = {};
      (defaults || []).forEach(item => { defMap[item[key]] = item; });
      (list || []).forEach(item => {
        const def = defMap[item[key]];
        if (!def) return;
        Object.keys(def).forEach(k => {
          if (typeof item[k] === 'undefined') item[k] = JSON.parse(JSON.stringify(def[k]));
        });
      });
    };

    mergeByKey(s.patients, MedoraData.patients, 'id');
    mergeByKey(s.imagingOrders, MedoraData.imagingOrders, 'id');
    mergeByKey(s.studies, MedoraData.studies, 'id');
    mergeByKey(s.billingRecords, MedoraData.billingRecords, 'orderId');
    mergeByKey(s.consentRecords, MedoraData.consentRecords, 'id');

    // Ensure emergency & cross-facility demo records exist unless reconciled
    (MedoraData.patients || []).forEach(dp => {
      if (dp.isEmergencyTemp && s.reconciledTempIds.includes(dp.id)) return;
      if (!s.patients.some(p => p.id === dp.id)) s.patients.push(JSON.parse(JSON.stringify(dp)));
    });
    (MedoraData.imagingOrders || []).forEach(ord => {
      if (!s.imagingOrders.some(o => o.id === ord.id)) s.imagingOrders.push(JSON.parse(JSON.stringify(ord)));
    });
    (MedoraData.studies || []).forEach(st => {
      if (!s.studies.some(x => x.id === st.id)) s.studies.push(JSON.parse(JSON.stringify(st)));
    });
    (MedoraData.consentRecords || []).forEach(cr => {
      if (!s.consentRecords.some(c => c.id === cr.id)) s.consentRecords.push(JSON.parse(JSON.stringify(cr)));
    });

    for (const fixture of defaultState.clinicalAccessRequests) {
      if (!s.clinicalAccessRequests.some(item => item.id === fixture.id)) s.clinicalAccessRequests.push({ ...fixture });
    }

    // Restore superseded demo bookings as history while retaining one live booking per order.
    const retired = [...MedoraData.appointments.filter(item => /^IMG-APT-(309|31[0-3])$/.test(item.id)), ...MedoraData.demoAppointmentBackfill];
    const restoredIds = new Set(retired.map(item => item.id));
    for (const fixture of retired) {
      let item = s.appointments.find(record => record.id === fixture.id);
      if (!item) { item = { ...fixture }; s.appointments.push(item); }
      if (['Cancelled', 'Checked-Out', 'Examination Completed'].includes(item.status)) continue;
      item.originalWorkflowStatus = item.status;
      item.status = item.checkInStatus = item.queueStatus = 'Cancelled';
      item.cancelReason = 'Superseded demonstration booking for the same order.';
    }
    for (const order of s.imagingOrders) {
      if (restoredIds.has(order.appointmentId)) order.appointmentId = s.appointments.find(item =>
        item.orderId === order.id && item.status !== 'Cancelled')?.id || null;
    }

    if (!s.imagingDemoBusinessDate) {
      s.imagingDemoBusinessDate = MedoraData.getRelDate(0);
      s.leaveRequests.push({ id: 'LEAVE-DEMO-01', staffId: MedoraData.staffProfile.staffId,
        type: 'Personal Leave', startDate: MedoraData.getRelDate(-6), endDate: MedoraData.getRelDate(-6), status: 'Rejected',
        reason: 'Fictional leave history example.' });
      const samples = [
        ['102','X-Ray Suite 1','10:30 AM',0], ['105','Ultrasound Room 2','02:30 PM',0], ['101','CT Suite A','03:30 PM',0],
        ['105','Ultrasound Room 2','09:30 AM',0,true], ['102','X-Ray Suite 1','08:30 AM',0,true], ['104','MRI Suite 1','11:30 AM',0,true],
        ['106','X-Ray Suite 1','11:30 AM',1], ['103','X-Ray Suite 1','09:30 AM',2], ['104','MRI Suite 1','11:00 AM',3]
      ];
      samples.forEach(([sourceId, room, time, offset, arrived], index) => {
        const source = s.imagingOrders.find(item => item.id === 'IMG-ORD-2026-' + sourceId);
        const id = 'IMG-ORD-DEMO-' + (index + 1);
        const appointmentId = 'IMG-APT-DEMO-' + (index + 1);
        if (!source || s.imagingOrders.some(item => item.id === id)) return;
        const date = MedoraData.getRelDate(offset);
        const technician = MedoraData.technicians[source.modality === 'Ultrasound' ? 2 : ['MRI','CT Scan'].includes(source.modality) ? 1 : 0];
        s.imagingOrders.push({ ...source, id, appointmentId, orderDate: s.imagingDemoBusinessDate, orderTime: '07:30 AM',
          encounterId: 'ENC-IMAGING-DEMO-' + (index + 1), orderStatus: 'Scheduled', scheduledTime: time,
          verificationStatus: 'Verified', activityHistory: [] });
        s.appointments.push({ id: appointmentId, orderId: id, patientId: source.patientId, patientName: source.patientName, mrn: source.mrn,
          examination: source.examination, modality: source.modality, room, technician, date, time, priority: source.priority,
          referringDoctor: source.orderingDoctor, status: arrived ? 'Checked-In' : 'Scheduled',
          checkInStatus: arrived ? 'Checked-In' : 'Pending Arrival', queueStatus: arrived ? 'Awaiting Verification' : 'Scheduled',
          arrivalTime: arrived ? time : '', queueToken: arrived ? 'IMG-DEMO-' + (index + 1) : '',
          checkInDateTime: arrived ? date + ' ' + time : '', isWalkIn: index === 4, notes: 'Fictional demonstration booking.' });
      });
    }
    return s;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Always require explicit authentication on fresh load unless active session flag kept in sessionStorage
        const activeSession = sessionStorage.getItem('medora_img_session') === '1';
        return reconcileCompatState(Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed, {
          isAuthenticated: activeSession && !!parsed.isAuthenticated
        }));
      }
    } catch (e) {
      // Fallback safely to default state
    }
    const loaded = reconcileCompatState(JSON.parse(JSON.stringify(defaultState)));
    if (window.MedoraBridge && Array.isArray(loaded.orders)) {
      try {
        window.MedoraBridge.list("imagingOrders").forEach(function (ord) {
          if (ord && ord.id && !loaded.orders.some(function (x) { return x && x.id === ord.id; })) {
            loaded.orders.unshift({
              id: ord.id,
              patientId: ord.patientId,
              patientName: ord.patientName,
              modality: ord.modality || "Diagnostic Study",
              date: ord.date || new Date().toISOString().split("T")[0],
              status: "Pending",
              orderedBy: ord.orderedBy || "Doctor Portal",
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
      // Persist only non-sensitive demonstration data
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (state.isAuthenticated) {
        sessionStorage.setItem('medora_img_session', '1');
      } else {
        sessionStorage.removeItem('medora_img_session');
      }
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function notify(event, data) {
    listeners.forEach(fn => {
      try { fn(event, data); } catch (e) {}
    });
  }

  function subscribe(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function resetDemoData() {
    state = JSON.parse(JSON.stringify(defaultState));
    state.isAuthenticated = true;
    saveState();
    notify('state-reset');
  }

  function getState() {
    return state;
  }

  // Auth & Profile
  function isAuthenticated() { return !!state.isAuthenticated; }
  function setAuthenticated(val) {
    state.isAuthenticated = !!val;
    saveState();
    notify('auth-change', val);
  }

  function getStaffProfile() { return state.staffProfile; }
  function updateStaffProfile(patch) {
    state.staffProfile = Object.assign({}, state.staffProfile, patch);
    saveState();
    notify('profile-updated', state.staffProfile);
  }

  function getOnlineStatus() { return state.onlineStatus || 'Online'; }
  function setOnlineStatus(status) {
    state.onlineStatus = status === 'Offline' ? 'Offline' : 'Online';
    saveState();
    notify('status-updated', state.onlineStatus);
  }

  function isSidebarCollapsed() { return !!state.sidebarCollapsed; }
  function setSidebarCollapsed(val) {
    state.sidebarCollapsed = !!val;
    saveState();
  }

  function getAuthorizedModalities() {
    const p = state.staffProfile || {};
    const role = String(p.operationalRole || 'Imaging Coordinator');
    if (role === 'Imaging Department Head' || role === 'Imaging Coordinator') return ['ALL'];
    if (Array.isArray(p.authorizedModalities) && p.authorizedModalities.length) return p.authorizedModalities;
    return ['ALL'];
  }

  function hasFullAccess() {
    return getAuthorizedModalities().includes('ALL');
  }

  function isDepartmentHead() {
    return (state.staffProfile || {}).operationalRole === 'Imaging Department Head';
  }

  function isCoordinator() {
    return (state.staffProfile || {}).operationalRole === 'Imaging Coordinator';
  }

  function isTechnician() {
    return !hasFullAccess();
  }

  function canAccessModality(modality) {
    const auth = getAuthorizedModalities();
    if (auth.includes('ALL')) return true;
    const norm = String(modality || '').trim().toLowerCase().replace(/\s+/g, '');
    return auth.some(m => {
      const am = String(m || '').trim().toLowerCase().replace(/\s+/g, '');
      return norm === am || norm.includes(am) || am.includes(norm);
    });
  }

  function getRoleModalityLabel() {
    const auth = getAuthorizedModalities();
    return auth.includes('ALL') ? 'Imaging' : auth[0];
  }

  function getSummaryMetrics() {
    const today = MedoraData.getRelDate ? MedoraData.getRelDate(0) : MedoraData.today;
    const orders = (state.imagingOrders || []).filter(o => canAccessModality(o.modality));
    const apts = (state.appointments || []).filter(a => canAccessModality(a.modality));
    const studies = (state.studies || []).filter(s => canAccessModality(s.modality));
    const findings = (state.criticalFindings || []).filter(f => !f.modality || canAccessModality(f.modality));
    const convs = state.conversations || [];
    const notifs = state.notifications || [];

    return {
      todayOrders: orders.filter(o => o.orderDate === today).length,
      pendingRequests: orders.filter(o => o.orderStatus === 'Pending Request').length,
      scheduledPatients: apts.filter(a => a.date === today && a.status !== 'Cancelled' && a.status !== 'Checked-Out').length,
      awaitingScan: studies.filter(s => s.studyStatus === 'Awaiting Scan').length,
      completedScans: studies.filter(s => s.studyStatus === 'Completed Scan').length,
      pendingReports: studies.filter(s => ['Ready for Reporting', 'In Progress', 'Draft'].includes(ImagingWorkflow.reportingStatus(s))).length,
      awaitingVerification: studies.filter(s => s.reportStatus === 'Awaiting Verification').length,
      urgentRequests: orders.filter(o => o.priority === 'Urgent' || o.priority === 'STAT').length,
      todayAppointments: apts.filter(a => a.date === today && a.status !== 'Cancelled' && a.status !== 'Checked-Out').length,
      unreadMessages: convs.filter(c => c.unread).length,
      unreadNotifications: notifs.filter(n => !n.read).length,
      pendingCriticalFindings: findings.filter(f => f.acknowledgementStatus !== 'Acknowledged').length
    };
  }

  // Critical Alert Banner helper
  function getActiveBannerCriticalFinding() {
    return (state.criticalFindings || []).find(f =>
      f.acknowledgementStatus !== 'Acknowledged' && !f.localBannerAckBy
    ) || null;
  }

  function acknowledgeBannerLocally(findingId) {
    const f = (state.criticalFindings || []).find(item => item.id === findingId);
    if (!f) return;
    f.localBannerAckBy = state.staffProfile.name;
    f.history = f.history || [];
    f.history.unshift({
      time: nowTimeStr(),
      actor: `${state.staffProfile.name} (${state.staffProfile.staffId})`,
      action: 'Local banner awareness acknowledged by imaging staff (Ordering physician acknowledgement still pending)'
    });
    addAuditLog({
      category: 'User Activity',
      activity: 'Local Critical Banner Acknowledged',
      recordId: f.id,
      module: 'Critical Findings',
      details: `Imaging staff acknowledged alert banner locally; ordering physician (${f.orderingDoctor}) acknowledgement remains pending.`
    });
    saveState();
    notify('alerts-updated', f);
  }

  function nowTimeStr() {
    const d = new Date();
    const t = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${MedoraData.today} ${t}`;
  }

  // Audit logger
  function addAuditLog(entry) {
    state.auditLogs.unshift({
      time: entry.time || nowTimeStr(),
      user: entry.user || `${state.staffProfile.name} (${state.staffProfile.staffId})`,
      category: entry.category || 'User Activity',
      activity: entry.activity || 'Action Recorded',
      recordId: entry.recordId || 'SYSTEM',
      module: entry.module || 'Imaging Portal',
      details: entry.details || ''
    });
    saveState();
    notify('audit-updated');
  }

  // Notification helper
  function addNotification(notif) {
    state.notifications.unshift({
      id: 'NTF-' + Math.floor(100 + Math.random() * 900),
      type: notif.type || 'System Alert',
      title: notif.title || 'Imaging Update',
      message: notif.message || '',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      read: false,
      route: notif.route || 'dashboard'
    });
    saveState();
    notify('notifications-updated');
  }

  // Consent lookup helper for consistent restrictions across modules
  // Strictly separates local/procedure imaging consent from cross-facility external record consent
  function getPatientConsentState(patientId) {
    const p = state.patients.find(pt => pt.id === patientId);
    const allRecords = (state.consentRecords || []).filter(c => c.patientId === patientId);
    const records = allRecords.filter(c => c.consentCategory === 'Procedure-Specific Imaging Consent' ||
      (!c.consentCategory && ['Imaging Examination Consent', 'Contrast Procedure Consent'].includes(c.consentType)));
    const isBlockedDigital = (c) => ['Declined', 'Revoked', 'Expired'].includes(c.digitalStatus);

    const hasRestricted = records.some(c => c.consentStatus === 'Restricted' || c.digitalStatus === 'Declined' || c.digitalStatus === 'Revoked') || (p && p.consentStatus === 'Restricted');
    const hasExpired = records.some(c => c.consentStatus === 'Expired' || c.digitalStatus === 'Expired' || isConsentExpired(c)) || (p && p.consentStatus === 'Expired');
    const hasPending = records.some(c => c.consentStatus === 'Pending Consent' || c.consentStatus === 'Consent Requested' || c.consentStatus === 'Awaiting Verification' || c.digitalStatus === 'Pending' || c.digitalStatus === 'Not Available') || (p && (p.consentStatus === 'Pending Consent' || p.consentStatus === 'Not Available'));
    const allAuthorized = records.length > 0 && records.every(c => c.consentStatus === 'Authorized' && !isBlockedDigital(c));
    return {
      status: hasRestricted ? 'Restricted' : (hasExpired ? 'Expired' : (hasPending ? ((p && p.consentStatus === 'Not Available') ? 'Not Available' : 'Pending Consent') : (p ? p.consentStatus : 'Authorized'))),
      isRestricted: hasRestricted,
      isExpired: hasExpired,
      isPending: hasPending,
      isAuthorized: Boolean(!hasRestricted && !hasExpired && !hasPending && (allAuthorized || (p && p.consentStatus === 'Authorized')))
    };
  }

  function isConsentExpired(record) {
    const expiry = record.expiresAt || record.expiryDate;
    if (!expiry || expiry === '—') return false;
    if (/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return expiry < MedoraData.getRelDate(0);
    return !Number.isFinite(Date.parse(expiry)) || Date.parse(expiry) <= Date.now();
  }

  function hasClinicalAccess(order, category) {
    if (!isAuthenticated() || !order) return false;
    return state.clinicalAccessRequests.some(record =>
      record.status === 'Approved' && record.approvedAt && record.approvedBy && record.expiresAt &&
      record.approvedBy !== state.staffProfile.staffId && !isConsentExpired(record) &&
      record.requestedBy === state.staffProfile.staffId && record.department === state.staffProfile.department &&
      record.patientId === order.patientId && record.encounterId === order.encounterId && record.orderId === order.id &&
      record.task === order.examination && Array.isArray(record.categories) && record.categories.includes(category));
  }

  // Cross-facility external imaging consent & access gate
  function getExternalImagingAccess(patientId) {
    const p = (state.patients || []).find(pt => pt.id === patientId) || {};
    const externalRecords = (state.externalImagingRecords || []).filter(r =>
      r.patientId === patientId || (p.universalMedoraId && r.universalMedoraId === p.universalMedoraId)
    );
    const crossConsent = (state.consentRecords || []).find(c =>
      c.patientId === patientId && c.consentCategory === 'Cross-Facility Data-Sharing Consent'
    );
    const cfReg = p.crossFacilityRegistration || null;
    const isAuthorized = Boolean(
      crossConsent &&
      crossConsent.consentStatus === 'Authorized' &&
      crossConsent.digitalStatus === 'Accepted' && !isConsentExpired(crossConsent)
    );
    const permittedCats = (crossConsent && Array.isArray(crossConsent.permittedCategories)) ? crossConsent.permittedCategories : [];
    const authorizedRecords = isAuthorized
      ? externalRecords.filter(r => permittedCats.includes(r.recordCategory))
      : [];

    return {
      isCrossFacility: Boolean(cfReg && cfReg.isCrossFacility) || externalRecords.length > 0,
      homeFacilityName: (cfReg && cfReg.homeFacilityName) || (externalRecords[0] ? externalRecords[0].sourceFacilityName : ''),
      registrationConsentStatus: (cfReg && cfReg.registrationConsentStatus) || 'Not Applicable',
      crossConsentRecord: crossConsent || null,
      externalConsentStatus: crossConsent ? (crossConsent.digitalStatus || crossConsent.consentStatus) : 'Not Available',
      isExternalAuthorized: isAuthorized,
      permittedCategories: permittedCats,
      validityPeriod: crossConsent ? `${crossConsent.recordedDate} to ${crossConsent.expiryDate || '—'}` : '—',
      totalExternalCount: externalRecords.length,
      authorizedRecords,
      restrictedNotice: 'External imaging records require authorized cross-facility consent before access.'
    };
  }

  // Live read-only Admission lookup (reflects Reception Portal transfers immediately)
  function getAdmissionForOrder(order) {
    if (!order || order.encounterType !== 'IPD') return null;
    const list = state.admissions || [];
    return list.find(a => a.id === order.admissionId) ||
           list.find(a => a.patientId === order.patientId && a.facilityId === (order.facilityId || 'st-jude')) ||
           null;
  }

  // Simulated Inter-Portal Consumer: Reception bed/ward transfer (preserves all orders, scans & billing)
  function applyAdmissionTransferUpdate(admissionId, newWard, newRoom, newBed) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) return null;
    adm.ward = newWard;
    adm.room = newRoom;
    adm.bed = newBed;
    addAuditLog({
      category: 'User Activity',
      activity: 'Inpatient Ward/Bed Transfer Synced (Simulated Reception)',
      recordId: admissionId,
      module: 'Imaging Orders',
      details: `Updated read-only bed location to ${newWard}, ${newRoom}, ${newBed} while preserving existing orders and scans.`
    });
    saveState();
    notify('admissions-updated', adm);
    return adm;
  }

  // Simulated Inter-Portal Consumer: Authorized Reception Temporary Identity Reconciliation
  function consumeAuthorizedIdentityUpdate(payload) {
    if (!payload || !payload.temporaryPatientId) return null;
    const tempId = payload.temporaryPatientId;
    const p = (state.patients || []).find(pt => pt.id === tempId || pt.temporaryPatientId === tempId);
    if (!p) return null;

    const newUniversalId = payload.universalMedoraId || p.universalMedoraId || 'MED-UNV-RECONCILED';
    const newLocalId = payload.localPatientId || p.localPatientId;
    const newName = payload.name || p.name;
    const newMrn = payload.mrn || p.mrn;

    p.historicalTempIds = p.historicalTempIds || [];
    if (!p.historicalTempIds.includes(tempId)) p.historicalTempIds.push(tempId);
    p.universalMedoraId = newUniversalId;
    p.localPatientId = newLocalId;
    p.name = newName;
    p.mrn = newMrn;
    p.isEmergencyTemp = false;
    p.isUnknownPatient = false;
    if (typeof payload.dob !== 'undefined') p.dob = payload.dob;
    if (typeof payload.age !== 'undefined') { p.age = payload.age; p.isEstimatedAge = !!payload.isEstimatedAge; }
    if (payload.gender) p.gender = payload.gender;
    if (payload.phone) p.phone = payload.phone;

    const patchCollection = (arr) => {
      (arr || []).forEach(item => {
        if (item.patientId === tempId || item.temporaryPatientId === tempId) {
          item.temporaryPatientId = tempId;
          item.universalMedoraId = newUniversalId;
          item.localPatientId = newLocalId;
          item.patientName = newName;
          item.mrn = newMrn;
        }
      });
    };

    patchCollection(state.imagingOrders);
    patchCollection(state.appointments);
    patchCollection(state.studies);
    patchCollection(state.billingRecords);
    patchCollection(state.consentRecords);
    patchCollection(state.criticalFindings);
    patchCollection(state.admissions);

    if (!state.reconciledTempIds.includes(tempId)) state.reconciledTempIds.push(tempId);
    addAuditLog({
      category: 'User Activity',
      activity: 'Temporary Identity Reconciled (Simulated Reception)',
      recordId: tempId,
      module: 'Patients',
      details: `Linked ${tempId} to ${newUniversalId} (${newName}); preserved orders, scans, reports, and billing without duplication.`
    });
    saveState();
    notify('identity-reconciled', p);
    return p;
  }

  // Facility Pricing Lookup (Admin-configured, read-only)
  function getConfiguredServicePrice(serviceCodeOrExam, facilityId = 'st-jude') {
    const catalog = (state.facilityServicePricing || {})[facilityId] || [];
    const key = String(serviceCodeOrExam || '').trim().toLowerCase();
    const match = catalog.find(item =>
      item.serviceCode.toLowerCase() === key ||
      item.examination.toLowerCase() === key
    );
    if (!match) return { found: false, serviceCode: null, price: null };
    return {
      found: typeof match.price === 'number' && !Number.isNaN(match.price),
      serviceCode: match.serviceCode,
      price: typeof match.price === 'number' ? match.price : null
    };
  }

  // Idempotent Billable Imaging Service Integration (OPD / IPD, duplicate-charge proof)
  function recordBillableImagingService(studyId) {
    const study = (state.studies || []).find(s => s.id === studyId);
    if (!study) return null;
    const order = (state.imagingOrders || []).find(o => o.id === study.orderId);
    if (!order || order.orderStatus === 'Cancelled' || study.studyStatus !== 'Completed Scan') {
      return null;
    }

    const patient = (state.patients || []).find(pt => pt.id === order.patientId) || {};
    const facilityId = order.facilityId || 'st-jude';
    const serviceRef = `IMG-BILL-REF-${order.id}`;
    const existing = (state.billingRecords || []).find(b =>
      b.serviceReference === serviceRef || b.orderId === order.id
    );

    const pricing = getConfiguredServicePrice(order.serviceCode || order.examination, facilityId);
    const hasPrice = pricing.found && pricing.price !== null;
    const encounterType = order.encounterType || 'OPD';
    const completionDateTime = nowTimeStr();
    const integrationStatus = !hasPrice
      ? 'Requires Pricing Configuration'
      : (encounterType === 'IPD'
        ? `Linked to Inpatient Billing Account (${order.admissionId || 'IPD'})`
        : `Synced to Reception OPD Billing (${order.encounterId || 'OPD'})`);

    if (existing) {
      // Prevent duplicate charge: update completion metadata only once if not yet marked billable
      if (existing.serviceCompletionStatus !== 'Completed & Billable') {
        existing.serviceReference = serviceRef;
        existing.imagingOrderId = order.id;
        existing.universalMedoraId = patient.universalMedoraId || order.universalMedoraId || null;
        existing.localPatientId = patient.localPatientId || order.localPatientId || null;
        existing.temporaryPatientId = patient.temporaryPatientId || order.temporaryPatientId || null;
        existing.encounterType = encounterType;
        existing.encounterId = order.encounterId || null;
        existing.admissionId = order.admissionId || null;
        existing.serviceCode = pricing.serviceCode || order.serviceCode || 'UNCONFIGURED';
        existing.serviceCompletionStatus = hasPrice ? 'Completed & Billable' : 'Requires Pricing Configuration';
        existing.serviceCompletionDateTime = completionDateTime;
        existing.configuredServicePrice = pricing.price;
        existing.calculatedAmount = hasPrice ? pricing.price * (existing.quantity || 1) : null;
        existing.charges = hasPrice ? existing.calculatedAmount : 0;
        existing.billingIntegrationStatus = integrationStatus;
        if (hasPrice && existing.paymentStatus === 'Pending') {
          existing.outstandingBalance = Math.max(0, existing.charges - (existing.paidAmount || 0));
        }
        addAuditLog({
          category: 'User Activity',
          activity: 'Billable Imaging Service Linked',
          recordId: serviceRef,
          module: 'Billing Status',
          details: `Marked ${order.examination} (${encounterType}) as ${existing.serviceCompletionStatus} via unique ref ${serviceRef}.`
        });
        saveState();
      }
      return existing;
    }

    const amount = hasPrice ? pricing.price : null;
    const newRecord = {
      invoiceNumber: 'INV-IMG-' + Math.floor(810 + Math.random() * 180),
      serviceReference: serviceRef,
      orderId: order.id,
      imagingOrderId: order.id,
      imagingServiceId: order.imagingServiceId || ('SVC-' + order.id),
      serviceCode: pricing.serviceCode || order.serviceCode || 'UNCONFIGURED',
      patientId: order.patientId,
      universalMedoraId: patient.universalMedoraId || order.universalMedoraId || null,
      localPatientId: patient.localPatientId || order.localPatientId || null,
      temporaryPatientId: patient.temporaryPatientId || order.temporaryPatientId || null,
      facilityId,
      encounterType,
      encounterId: order.encounterId || null,
      admissionId: order.admissionId || null,
      patientName: order.patientName,
      mrn: order.mrn,
      examination: order.examination,
      configuredServicePrice: pricing.price,
      quantity: 1,
      charges: hasPrice ? amount : 0,
      calculatedAmount: amount,
      paidAmount: 0.00,
      outstandingBalance: hasPrice ? amount : 0,
      paymentStatus: hasPrice ? 'Pending' : 'Requires Pricing',
      insuranceStatus: encounterType === 'IPD'
        ? `IPD Discharge Invoice Queue (${order.admissionId || 'Inpatient'})`
        : `OPD Reception Billing Queue (${order.encounterId || 'Outpatient'})`,
      serviceCompletionStatus: hasPrice ? 'Completed & Billable' : 'Requires Pricing Configuration',
      serviceCompletionDateTime: completionDateTime,
      billingIntegrationStatus: integrationStatus,
      billingDate: MedoraData.today
    };

    state.billingRecords.unshift(newRecord);
    addAuditLog({
      category: 'User Activity',
      activity: 'Billable Imaging Service Recorded',
      recordId: serviceRef,
      module: 'Billing Status',
      details: `Created unique ${encounterType} billing reference ${serviceRef} for completed scan ${order.id}.`
    });
    saveState();
    return newRecord;
  }

  // Automatic Simulated Report Release to Ordering Doctor (no duplicate releases)
  function searchGlobal(query) {
    const q = (query || '').trim().toLowerCase();
    if (!q) return [];
    const results = [];

    // Patients
    state.patients.forEach(p => {
      if (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.mrn.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Patient',
          title: p.name,
          subtitle: `${p.mrn} · ${p.id} · ${p.age}y ${p.gender}`,
          route: `patients?patientId=${p.id}`
        });
      }
    });

    // Imaging Orders
    state.imagingOrders.forEach(o => {
      if (
        o.id.toLowerCase().includes(q) ||
        o.examination.toLowerCase().includes(q) ||
        o.modality.toLowerCase().includes(q) ||
        o.orderingDoctor.toLowerCase().includes(q) ||
        o.patientName.toLowerCase().includes(q) ||
        o.mrn.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Imaging Order',
          title: `${o.id} — ${o.examination}`,
          subtitle: `${o.patientName} (${o.mrn}) · ${o.orderingDoctor} · ${o.orderStatus}`,
          route: `imaging-orders?orderId=${o.id}`
        });
      }
    });

    // Appointments
    state.appointments.forEach(a => {
      if (
        a.id.toLowerCase().includes(q) ||
        a.patientName.toLowerCase().includes(q) ||
        a.examination.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Appointment',
          title: `${a.id} — ${a.patientName}`,
          subtitle: `${a.date} ${a.time} · ${a.room} · ${a.status}`,
          route: `check-in-preparation?aptId=${a.id}`
        });
      }
    });

    // Diagnostic Studies / Reports
    state.studies.forEach(s => {
      if (
        (s.reportId && s.reportId.toLowerCase().includes(q)) ||
        s.id.toLowerCase().includes(q) ||
        s.examination.toLowerCase().includes(q) ||
        s.patientName.toLowerCase().includes(q)
      ) {
        results.push({
          type: s.reportId ? 'Report / Study' : 'Study',
          title: `${s.reportId || s.id} — ${s.examination}`,
          subtitle: `${s.patientName} (${s.mrn}) · ${s.reportStatus}`,
          route: `imaging-reports?studyId=${s.id}`
        });
      }
    });

    return results.slice(0, 12);
  }

  // Send message / doctor clarification helper
  function sendChatMessage(convId, text, attachmentName) {
    const conv = state.conversations.find(c => c.id === convId);
    if (!conv) return null;
    const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const fullText = attachmentName ? `${text}\n[Attachment: ${attachmentName}]` : text;
    conv.messages.push({ sender: 'outgoing', text: fullText, time: t });
    conv.lastMessage = fullText;
    conv.timestamp = t;
    conv.unread = false;
    saveState();
    notify('messages-updated');
    return conv;
  }

  function sendClarificationToDoctor(doctorName, orderId, patientName, subject, messageText) {
    let conv = state.conversations.find(c => c.recipientName.toLowerCase().includes(doctorName.toLowerCase()));
    const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const formatted = `[Order Clarification — ${orderId} | ${patientName}] ${subject}: ${messageText}`;
    if (!conv) {
      conv = {
        id: 'CONV-' + Math.floor(10 + Math.random() * 90),
        recipientName: doctorName,
        recipientRole: 'Ordering Doctor',
        category: 'Ordering Doctors',
        unread: false,
        timestamp: t,
        lastMessage: formatted,
        messages: []
      };
      state.conversations.unshift(conv);
    }
    conv.messages.push({ sender: 'outgoing', text: formatted, time: t });
    conv.lastMessage = formatted;
    conv.timestamp = t;

    const order = state.imagingOrders.find(o => o.id === orderId);
    if (order) {
      order.activityHistory = order.activityHistory || [];
      order.activityHistory.unshift({
        time: nowTimeStr(),
        actor: `${state.staffProfile.name} (${state.staffProfile.staffId})`,
        event: `Order Clarification Sent to ${doctorName}: ${subject}`
      });
    }

    addAuditLog({
      category: 'Imaging Order History',
      activity: 'Order Clarification Sent',
      recordId: orderId,
      module: 'Imaging Orders',
      details: `Sent clarification to ${doctorName}: ${subject}`
    });
    saveState();
    notify('messages-updated');
  }

  // Play subtle Web Audio API chime for critical finding
  function playCriticalAlertChime() {
    if (!state.settings.audibleCriticalAlert) return false;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      [880, 1046.5, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.08, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.15);
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    getState,
    saveState,
    subscribe,
    resetDemoData,
    isAuthenticated,
    setAuthenticated,
    getStaffProfile,
    updateStaffProfile,
    getOnlineStatus,
    setOnlineStatus,
    isSidebarCollapsed,
    setSidebarCollapsed,
    isTechnician,
    isDepartmentHead,
    isCoordinator,
    hasFullAccess,
    getAuthorizedModalities,
    canAccessModality,
    getRoleModalityLabel,
    getSummaryMetrics,
    getActiveBannerCriticalFinding,
    acknowledgeBannerLocally,
    nowTimeStr,
    addAuditLog,
    addNotification,
    getPatientConsentState,
    isConsentExpired,
    hasClinicalAccess,
    getExternalImagingAccess,
    getAdmissionForOrder,
    applyAdmissionTransferUpdate,
    consumeAuthorizedIdentityUpdate,
    getConfiguredServicePrice,
    recordBillableImagingService,
    searchGlobal,
    sendChatMessage,
    sendClarificationToDoctor,
    playCriticalAlertChime
  };
})();
