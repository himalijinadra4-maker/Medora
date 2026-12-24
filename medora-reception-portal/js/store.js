/**
 * MEDORA RECEPTION PORTAL — CENTRALIZED REACTIVE STORE
 * Manages reactive state, LocalStorage persistence, facility filtering,
 * live queue synchronization, notifications, and append-only audit trail.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_reception_store_v10';
  let listeners = [];

  function normalizeWards(wards) {
    if (!Array.isArray(wards)) return;
    wards.forEach(w => {
      if (!w.wardName) w.wardName = w.name;
      if (!w.name) w.name = w.wardName;
      if (!w.category) w.category = 'General Ward';
      if (w.dailyRate === undefined) w.dailyRate = 180.00;
      if (!Array.isArray(w.beds) || w.beds.length === 0) {
        const total = w.totalBeds || 6;
        const avail = (w.availableBeds !== undefined) ? w.availableBeds : 3;
        w.beds = [];
        for (let i = 1; i <= total; i++) {
          const isAvail = i <= avail;
          w.beds.push({
            bed: `Bed ${i}`,
            room: `Room ${Math.ceil(i / 2)}`,
            category: w.category,
            dailyRate: w.dailyRate,
            status: isAvail ? 'Available' : 'Occupied',
            patientName: isAvail ? '' : 'Inpatient Assigned'
          });
        }
      } else {
        w.beds.forEach(b => {
          if (!b.category) b.category = w.category;
          if (b.dailyRate === undefined) b.dailyRate = w.dailyRate;
        });
      }
      w.totalBeds = w.beds.length;
      w.availableBeds = w.beds.filter(b => b.status === 'Available').length;
      w.occupiedBeds = w.beds.filter(b => b.status === 'Occupied').length;
      w.unavailableBeds = w.beds.filter(b => ['Reserved', 'Cleaning', 'Maintenance'].includes(b.status)).length;
    });
  }

  function calculateAgeFromDob(dobStr) {
    if (!dobStr) return null;
    const dob = new Date(dobStr);
    if (isNaN(dob.getTime())) return null;
    const now = new Date();
    let years = now.getFullYear() - dob.getFullYear();
    let months = now.getMonth() - dob.getMonth();
    let days = now.getDate() - dob.getDate();
    if (days < 0) {
      months--;
      const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }
    if (years > 0) {
      return { value: years, unit: 'Years', years, display: `${years} yrs` };
    }
    if (months > 0) {
      return { value: months, unit: 'Months', years: 0, display: `${months} mo${months === 1 ? '' : 's'}` };
    }
    const safeDays = Math.max(0, days);
    return { value: safeDays, unit: 'Days', years: 0, display: `${safeDays} day${safeDays === 1 ? '' : 's'}` };
  }

  function formatPatientAge(p) {
    if (!p) return 'Unknown';
    if (p.ageInputMode === 'estimated' || !p.dob) {
      if (p.ageValue !== undefined && p.ageValue !== null && p.ageValue !== '') {
        const unit = p.ageUnit || 'Years';
        return `${p.ageValue} ${unit} (Estimated)`;
      }
      if (p.age !== undefined && p.age !== null && p.age !== '') {
        return `${p.age} yrs (Estimated)`;
      }
      return 'Age Unknown';
    }
    const calc = calculateAgeFromDob(p.dob);
    return calc ? calc.display : `${p.age || 0} yrs`;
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
      admissionRequests: JSON.parse(JSON.stringify(data.admissionRequests || [])),
      transferRequests: JSON.parse(JSON.stringify(data.transferRequests || [])),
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
      universalMedoraRegistry: JSON.parse(JSON.stringify(data.universalMedoraRegistry || [])),
      facilityPricingCatalog: JSON.parse(JSON.stringify(data.facilityPricingCatalog || {})),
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
          'walkins', 'queue', 'admissions', 'admissionRequests', 'transferRequests', 'wardsData', 'referrals',
          'labAppointments', 'pharmacyOrders', 'carePrograms', 'identityRecords',
          'duplicateRecords', 'mergeRequests',
          'consentRecords', 'guardians', 'administrativeDocuments', 'legacyScans',
          'invoices', 'careProgramBilling', 'packageBilling', 'subscriptionBilling',
          'conversations', 'notifications', 'auditLogs', 'queueHistory',
          'clinicalAlerts', 'staffNotifications', 'escalations', 'supportTickets',
          'universalMedoraRegistry'
        ];

        const preserveUserMutationsKeys = [
          'clinicalAlerts', 'staffNotifications', 'notifications', 'conversations', 'auditLogs',
          'patients', 'consentRecords', 'administrativeDocuments', 'identityRecords',
          'appointments', 'walkins', 'queue', 'queueHistory', 'admissions', 'admissionRequests', 'transferRequests', 'wardsData',
          'invoices', 'doctors', 'universalMedoraRegistry'
        ];

        arrayKeys.forEach(key => {
          if (Array.isArray(defaultState[key])) {
            if (!Array.isArray(savedState[key]) || savedState[key].length === 0) {
              savedState[key] = JSON.parse(JSON.stringify(defaultState[key]));
            } else {
              defaultState[key].forEach(seedItem => {
                const idProp = seedItem.id ? 'id' : (seedItem.medoraId ? 'medoraId' : (seedItem.bookingId ? 'bookingId' : (seedItem.token ? 'token' : null)));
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

        if (!savedState.facilityPricingCatalog || !savedState.facilityPricingCatalog.outpatientServices) {
          savedState.facilityPricingCatalog = JSON.parse(JSON.stringify(defaultState.facilityPricingCatalog));
        }

        if (!savedState.settings) savedState.settings = defaultState.settings;
        if (!savedState.receptionist) savedState.receptionist = defaultState.receptionist;
        if (!savedState.onlineStatus) savedState.onlineStatus = 'Online';
        savedState.activeFacilityId = 'st-jude'; // Permanently pinned to St. Jude Medical Center
        normalizeWards(savedState.wardsData);
        normalizeClinicalAlertsState(savedState);
        ensureTodayDemoAppointments(savedState);
        return savedState;
      }
    } catch (e) {
      console.warn('LocalStorage access warning:', e);
    }

    normalizeWards(defaultState.wardsData);
    normalizeClinicalAlertsState(defaultState);
    ensureTodayDemoAppointments(defaultState);
    return defaultState;
  }

  function ensureTodayDemoAppointments(targetState) {
    if (!targetState) return;
    if (!Array.isArray(targetState.appointments)) targetState.appointments = [];
    const today = new Date();
    const fmtDate = (offset) => {
      const d = new Date(today);
      d.setDate(d.getDate() + offset);
      return d.toISOString().split('T')[0];
    };
    const todayStr = fmtDate(0);
    const tomorrowStr = fmtDate(1);
    const plus2Str = fmtDate(2);

    const hasToday = targetState.appointments.some(a => a && a.date === todayStr);
    if (hasToday) return;

    const pats = Array.isArray(targetState.patients) ? targetState.patients : [];
    const docs = Array.isArray(targetState.doctors) ? targetState.doctors : [];
    const facId = targetState.activeFacilityId || 'st-jude';
    const pickPat = (i, fallbackName, fallbackMrn) => pats[i % (pats.length || 1)] || { id: 'P-DEMO-' + i, name: fallbackName, mrn: fallbackMrn, hospitalPatientId: fallbackMrn };
    const pickDoc = (i) => docs[i % (docs.length || 1)] || { id: 'DOC-101', name: 'Dr. Michael Owusu', department: 'General Medicine' };

    const p0 = pickPat(0, 'Kwame Mensah', 'MRN-2026-101');
    const p1 = pickPat(1, 'Ama Osei', 'MRN-2026-102');
    const p2 = pickPat(2, 'Yaw Boateng', 'MRN-2026-103');
    const p3 = pickPat(3, 'Abena Asante', 'MRN-2026-104');
    const p4 = pickPat(4, 'Kofi Darko', 'MRN-2026-105');
    const p5 = pickPat(5, 'Efua Nyarko', 'MRN-2026-106');
    const d0 = pickDoc(0);
    const d1 = pickDoc(1);

    const seedAppts = [
      {
        id: 'APT-TODAY-001',
        encounterId: 'ENC-TODAY-001',
        date: todayStr,
        time: '09:00 AM',
        patientId: p0.id,
        patientName: p0.name,
        hospitalPatientId: p0.hospitalPatientId || p0.id,
        mrn: p0.mrn,
        appointmentCategory: 'Doctor Appointment',
        serviceName: 'General Consultation',
        doctorId: d0.id,
        doctorName: d0.name,
        department: d0.department,
        type: 'General Consultation',
        status: 'Scheduled',
        facilityId: facId,
        notes: 'Routine outpatient checkup'
      },
      {
        id: 'APT-TODAY-002',
        encounterId: 'ENC-TODAY-002',
        date: todayStr,
        time: '09:30 AM',
        patientId: p1.id,
        patientName: p1.name,
        hospitalPatientId: p1.hospitalPatientId || p1.id,
        mrn: p1.mrn,
        appointmentCategory: 'Laboratory Appointment',
        serviceName: 'Complete Blood Count (CBC)',
        orderReference: 'LAB-2026-401',
        referringDoctor: d0.name,
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Laboratory',
        type: 'Laboratory Appointment',
        status: 'Confirmed',
        facilityId: facId,
        notes: 'Morning fasting collection slot'
      },
      {
        id: 'APT-TODAY-003',
        encounterId: 'ENC-TODAY-003',
        date: todayStr,
        time: '10:30 AM',
        patientId: p2.id,
        patientName: p2.name,
        hospitalPatientId: p2.hospitalPatientId || p2.id,
        mrn: p2.mrn,
        appointmentCategory: 'Imaging / Radiology Appointment',
        modality: 'X-ray',
        serviceName: 'X-ray — Chest X-ray (PA/Lateral)',
        orderReference: 'IMG-2026-218',
        referringDoctor: d1.name,
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Imaging & Radiology',
        type: 'Imaging / Radiology Appointment',
        status: 'Scheduled',
        facilityId: facId,
        notes: ''
      },
      {
        id: 'APT-TODAY-004',
        encounterId: 'ENC-TODAY-004',
        date: todayStr,
        time: '11:00 AM',
        patientId: p3.id,
        patientName: p3.name,
        hospitalPatientId: p3.hospitalPatientId || p3.id,
        mrn: p3.mrn,
        appointmentCategory: 'Doctor Appointment',
        serviceName: 'Follow-up Consultation',
        doctorId: d1.id,
        doctorName: d1.name,
        department: d1.department,
        type: 'Follow-up Consultation',
        status: 'Confirmed',
        facilityId: facId,
        notes: 'Follow-up review'
      },
      {
        id: 'APT-TODAY-005',
        encounterId: 'ENC-TODAY-005',
        date: todayStr,
        time: '01:30 PM',
        patientId: p4.id,
        patientName: p4.name,
        hospitalPatientId: p4.hospitalPatientId || p4.id,
        mrn: p4.mrn,
        appointmentCategory: 'Other Department Appointment',
        serviceName: 'Physical Therapy Assessment',
        referralReference: 'REF-2026-089',
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Physiotherapy',
        type: 'Other Department Appointment',
        status: 'Scheduled',
        facilityId: facId,
        notes: 'Initial rehab scheduling'
      },
      {
        id: 'APT-TODAY-006',
        encounterId: 'ENC-TODAY-006',
        date: todayStr,
        time: '02:30 PM',
        patientId: p5.id,
        patientName: p5.name,
        hospitalPatientId: p5.hospitalPatientId || p5.id,
        mrn: p5.mrn,
        appointmentCategory: 'Laboratory Appointment',
        serviceName: 'HbA1c (Glycated Hemoglobin)',
        orderReference: 'LAB-2026-409',
        referringDoctor: d1.name,
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Laboratory',
        type: 'Laboratory Appointment',
        status: 'Checked-in',
        facilityId: facId,
        notes: ''
      },
      {
        id: 'APT-UP-001',
        encounterId: 'ENC-UP-001',
        date: tomorrowStr,
        time: '09:00 AM',
        patientId: p0.id,
        patientName: p0.name,
        hospitalPatientId: p0.hospitalPatientId || p0.id,
        mrn: p0.mrn,
        appointmentCategory: 'Imaging / Radiology Appointment',
        modality: 'CT Scan',
        serviceName: 'CT Scan — CT Head (Non-Contrast)',
        orderReference: 'IMG-2026-225',
        referringDoctor: d0.name,
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Imaging & Radiology',
        type: 'Imaging / Radiology Appointment',
        status: 'Scheduled',
        facilityId: facId,
        notes: ''
      },
      {
        id: 'APT-UP-002',
        encounterId: 'ENC-UP-002',
        date: tomorrowStr,
        time: '10:00 AM',
        patientId: p3.id,
        patientName: p3.name,
        hospitalPatientId: p3.hospitalPatientId || p3.id,
        mrn: p3.mrn,
        appointmentCategory: 'Doctor Appointment',
        serviceName: 'Teleconsultation',
        doctorId: d0.id,
        doctorName: d0.name,
        department: d0.department,
        type: 'Teleconsultation',
        status: 'Confirmed',
        facilityId: facId,
        notes: ''
      },
      {
        id: 'APT-UP-003',
        encounterId: 'ENC-UP-003',
        date: plus2Str,
        time: '11:30 AM',
        patientId: p4.id,
        patientName: p4.name,
        hospitalPatientId: p4.hospitalPatientId || p4.id,
        mrn: p4.mrn,
        appointmentCategory: 'Other Department Appointment',
        serviceName: 'Nutritional Assessment',
        referralReference: 'REF-2026-094',
        doctorId: null,
        doctorName: 'Not Assigned',
        department: 'Dietetics & Nutrition',
        type: 'Other Department Appointment',
        status: 'Scheduled',
        facilityId: facId,
        notes: ''
      }
    ];

    const existingIds = new Set(targetState.appointments.map(a => a && a.id));
    seedAppts.forEach(a => {
      if (!existingIds.has(a.id)) targetState.appointments.unshift(a);
    });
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

  function getFacilityAdmissionRequests() {
    return (state.admissionRequests || []).filter(r => !r.facilityId || r.facilityId === state.activeFacilityId);
  }

  function getFacilityTransferRequests() {
    return (state.transferRequests || []).filter(r => !r.facilityId || r.facilityId === state.activeFacilityId);
  }

  function getCanonicalDischargeStatus(adm) {
    if (!adm) return 'Pending Doctor Approval';
    if (adm.status === 'Discharged' || adm.dischargeStatus === 'Discharged') return 'Discharged';
    if (adm.dischargeStatus === 'Administrative Processing' || adm.status === 'Administrative Processing') return 'Administrative Processing';
    if (adm.dischargeStatus === 'Discharge Approved' || adm.status === 'Discharge Approved' || adm.status === 'Ready for Discharge' || adm.clinicalDischargeAuthorized) {
      return 'Discharge Approved';
    }
    return 'Pending Doctor Approval';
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
    const pendingPayments = invs.filter(i => i.status === 'Unpaid' || i.status === 'Pending' || i.status === 'Partially Paid');
    const emergencyAdmissions = adms.filter(a => a.type && a.type.toLowerCase().includes('emergency'));

    const pendingIdCount = (idRecs.filter(i => i.verificationStatus === 'Pending' || i.verificationStatus === 'Pending Verification').length) ||
      (patients.filter(p => p.identityStatus === 'Pending Verification').length);
    const dupCount = dupRecs.length;
    const missingConsentCount = (consentRecs.filter(c => ['Missing', 'Expired', 'Pending Acceptance', 'Pending'].includes(c.status) || ['Missing', 'Expired', 'Pending Acceptance', 'Pending'].includes(c.consentStatus)).length) ||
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

  function generateUniqueHospitalPatientId() {
    let suffix = Math.floor(10000 + Math.random() * 89999);
    while (state.patients.some(p => p.hospitalPatientId === `ST-${suffix}` || p.mrn === `MRN-${suffix}`)) {
      suffix = Math.floor(10000 + Math.random() * 89999);
    }
    return { suffix, hospitalPatientId: `ST-${suffix}`, mrn: `MRN-${suffix}` };
  }

  function generateUniqueMedoraId() {
    let maxNum = 20;
    const allIds = [
      ...(state.patients || []).map(p => p.medoraId),
      ...(state.universalMedoraRegistry || []).map(r => r.medoraId)
    ];
    allIds.forEach(id => {
      if (id && /^MED-PAT-(\d+)$/.test(id)) {
        const num = parseInt(id.replace('MED-PAT-', ''), 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `MED-PAT-${String(maxNum + 1).padStart(3, '0')}`;
  }

  function generateNextTempPatientId() {
    const year = new Date().getFullYear();
    let maxNum = 0;
    const checkId = (id) => {
      if (!id) return;
      const m = String(id).match(/^TEMP-(\d{4})-(\d+)$/);
      if (m) {
        const n = parseInt(m[2], 10);
        if (n > maxNum) maxNum = n;
      }
    };
    (state.patients || []).forEach(p => {
      checkId(p.tempPatientId);
      checkId(p.mrn);
      checkId(p.hospitalPatientId);
      if (Array.isArray(p.historicalTempIds)) p.historicalTempIds.forEach(checkId);
    });
    (state.identityRecords || []).forEach(r => {
      checkId(r.tempPatientId);
      checkId(r.mrn);
    });
    return `TEMP-${year}-${String(maxNum + 1).padStart(3, '0')}`;
  }

  // Patient Registration (Supports DOB vs Estimated Age toggle without fabricating DOB)
  function registerPatient(patientData) {
    const { suffix, hospitalPatientId, mrn: newMrn } = generateUniqueHospitalPatientId();
    const newId = 'P-' + suffix;
    const newMedoraId = patientData.medoraId || generateUniqueMedoraId();
    const newHealthId = patientData.healthId || ('MID-GH-' + Math.floor(100000 + Math.random() * 900000));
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
      : (hasSignedConsentFile ? 'Document Uploaded — Awaiting Confirmation' : 'Pending Acceptance');

    // Age & DOB handling: NEVER fabricate a DOB when Age mode is selected
    const ageInputMode = patientData.ageInputMode === 'estimated' ? 'estimated' : 'dob';
    let finalDob = null;
    let dobVerified = false;
    let ageNum = null;
    let ageValue = null;
    let ageUnit = 'Years';
    let ageDisplay = 'Unknown';

    if (ageInputMode === 'dob' && patientData.dob) {
      finalDob = patientData.dob;
      dobVerified = true;
      const calc = calculateAgeFromDob(finalDob);
      ageNum = calc ? calc.years : 0;
      ageValue = calc ? calc.value : 0;
      ageUnit = calc ? calc.unit : 'Years';
      ageDisplay = calc ? calc.display : `${ageNum} yrs`;
    } else {
      finalDob = null;
      dobVerified = false;
      ageValue = patientData.ageValue !== undefined && patientData.ageValue !== '' ? parseInt(patientData.ageValue, 10) : null;
      ageUnit = patientData.ageUnit || 'Years';
      ageNum = ageUnit === 'Years' ? (ageValue || 0) : 0;
      ageDisplay = ageValue !== null ? `${ageValue} ${ageUnit} (Estimated Age)` : 'Age Unknown';
    }

    const newPatient = {
      id: newId,
      mrn: newMrn,
      hospitalPatientId,
      medoraId: newMedoraId,
      healthId: newHealthId,
      name: `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() || 'Anonymous Patient',
      dob: finalDob,
      dobVerified,
      ageInputMode,
      age: ageNum,
      ageValue,
      ageUnit,
      ageDisplay,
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
      registeredBy: `${state.receptionist.name} (${state.receptionist.staffId})`,
      bloodGroupAdminAuthorized: patientData.bloodGroup || 'Administrative Masked',
      enrolledProgram: patientData.careProgramName || patientData.careProgram || 'None',
      isNewRegistration: true,
      registrationFeeBilled: false
    };

    state.patients.unshift(newPatient);

    // Sync registered patient record to shared MedoraBridge (non-clinical identifiers only)
    if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
      try {
        window.MedoraBridge.upsert('patients', {
          id: newPatient.id,
          hospitalPatientId: newPatient.hospitalPatientId || newPatient.id,
          medoraId: newPatient.medoraId || '',
          mrn: newPatient.mrn,
          name: newPatient.name,
          gender: newPatient.gender,
          dob: newPatient.dob,
          phone: newPatient.phone,
          consentStatus: newPatient.consentStatus,
          facilityId: newPatient.facilityId
        }, 'medora-reception-portal');
      } catch (_e) {}
    }

    // Register in demonstration universalMedoraRegistry as well
    if (!Array.isArray(state.universalMedoraRegistry)) state.universalMedoraRegistry = [];
    if (!state.universalMedoraRegistry.some(r => r.medoraId === newPatient.medoraId)) {
      state.universalMedoraRegistry.unshift({
        medoraId: newPatient.medoraId,
        healthId: newPatient.healthId,
        name: newPatient.name,
        dob: newPatient.dob,
        dobVerified: newPatient.dobVerified,
        ageInputMode: newPatient.ageInputMode,
        age: newPatient.age,
        ageValue: newPatient.ageValue,
        ageUnit: newPatient.ageUnit,
        ageDisplay: newPatient.ageDisplay,
        gender: newPatient.gender,
        phone: newPatient.phone,
        email: newPatient.email,
        address: newPatient.address,
        ghanaCardId: newPatient.ghanaCardId,
        identityStatus: newPatient.identityStatus,
        facilityAssociations: [
          { facilityId: 'st-jude', facilityName: 'St. Jude Medical Center', facilityPatientId: newPatient.hospitalPatientId }
        ]
      });
    }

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

    // Automatically generate applicable Registration Fee for eligible new non-anonymous patients
    if (newPatient.regType !== 'Anonymous' && !newPatient.isTemporary) {
      autoGenerateRegistrationCharge(newPatient.id);
    }

    save();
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

  // --- EMERGENCY PATIENT REGISTRATION (Temporary Patient ID, Zero Blocking Fields) ---
  function registerEmergencyPatient(emerData = {}) {
    const tempPatientId = generateNextTempPatientId();
    const newId = 'P-' + tempPatientId;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const arrivalDateTime = (emerData.arrivalDateTime || '').trim() || `${todayStr} ${timeStr}`;
    const displayName = (emerData.name || '').trim() || 'Unknown Emergency Patient';
    const estAgeVal = (emerData.estimatedAge !== undefined && emerData.estimatedAge !== '') ? parseInt(emerData.estimatedAge, 10) : null;
    const estAgeUnit = emerData.estimatedAgeUnit || 'Years';
    const staffLabel = `${state.receptionist.name} (${state.receptionist.staffId})`;

    const newPatient = {
      id: newId,
      mrn: tempPatientId,
      hospitalPatientId: tempPatientId,
      tempPatientId,
      isTemporary: true,
      medoraId: null,
      healthId: 'PENDING-VERIFICATION',
      name: displayName,
      dob: null,
      dobVerified: false,
      ageInputMode: 'estimated',
      age: estAgeUnit === 'Years' ? (estAgeVal || null) : null,
      ageValue: estAgeVal,
      ageUnit: estAgeUnit,
      ageDisplay: estAgeVal !== null ? `~${estAgeVal} ${estAgeUnit} (Estimated)` : 'Unknown',
      gender: emerData.gender || 'Unknown',
      phone: (emerData.phone || '').trim() || 'Not Available',
      email: '',
      address: 'Not Available (Emergency Arrival)',
      arrivalDateTime,
      emergencyReason: (emerData.reason || '').trim() || 'Emergency Unscheduled Arrival',
      guardian: {
        name: (emerData.guardianName || '').trim(),
        relationship: (emerData.guardianRelationship || '').trim(),
        phone: (emerData.guardianPhone || '').trim()
      },
      emergencyContact: {
        name: (emerData.emergencyContactName || emerData.guardianName || '').trim() || 'Not Available',
        relationship: (emerData.emergencyContactRelationship || emerData.guardianRelationship || '').trim() || 'Unknown',
        phone: (emerData.emergencyContactPhone || emerData.guardianPhone || '').trim() || 'Not Available'
      },
      emergencyNotes: (emerData.notes || '').trim(),
      regType: 'Emergency Temporary',
      identityStatus: 'Pending Verification',
      ghanaCardId: 'Not Provided',
      insurance: { provider: 'Emergency Provisional', policyNumber: `EMERG-${tempPatientId}`, expiry: 'N/A' },
      consentStatus: 'Emergency Care — Pending Consent',
      consentSigned: false,
      facilityId: state.activeFacilityId,
      regDate: `${todayStr} ${timeStr}`,
      registeredBy: staffLabel,
      bloodGroupAdminAuthorized: 'Pending Determination',
      enrolledProgram: 'None'
    };

    state.patients.unshift(newPatient);

    // Sync registered patient record to shared MedoraBridge (non-clinical identifiers only)
    if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
      try {
        window.MedoraBridge.upsert('patients', {
          id: newPatient.id,
          hospitalPatientId: newPatient.hospitalPatientId || newPatient.id,
          medoraId: newPatient.medoraId || '',
          mrn: newPatient.mrn,
          name: newPatient.name,
          gender: newPatient.gender,
          dob: newPatient.dob,
          phone: newPatient.phone,
          consentStatus: newPatient.consentStatus,
          facilityId: newPatient.facilityId
        }, 'medora-reception-portal');
      } catch (_e) {}
    }

    // Add to Identity Verification Queue for later reconciliation
    if (!Array.isArray(state.identityRecords)) state.identityRecords = [];
    state.identityRecords.unshift({
      id: 'ID-' + Math.floor(1000 + Math.random() * 9000),
      facilityId: state.activeFacilityId,
      patientId: newPatient.id,
      tempPatientId,
      isTemporary: true,
      patientName: newPatient.name,
      mrn: tempPatientId,
      healthId: 'PENDING-VERIFICATION',
      identityRef: 'Temporary Emergency ID',
      idNumber: tempPatientId,
      verificationMethod: 'Emergency Rapid Intake',
      idType: 'Temporary Emergency Record',
      verificationStatus: 'Pending Verification',
      status: 'Pending Verification',
      verifiedBy: 'Unassigned',
      dateVerified: 'Pending',
      notes: `Emergency arrival (${arrivalDateTime}): ${newPatient.emergencyReason}. Registered by ${staffLabel}.`
    });

    // Guardian record if provided
    if (emerData.guardianName && emerData.guardianName.trim()) {
      state.guardians.unshift({
        id: 'GRD-' + Math.floor(100 + Math.random() * 900),
        facilityId: state.activeFacilityId,
        patientId: newPatient.id,
        linkedPatientId: newPatient.id,
        patientName: newPatient.name,
        linkedPatientName: newPatient.name,
        mrn: tempPatientId,
        guardianName: emerData.guardianName.trim(),
        name: emerData.guardianName.trim(),
        relationship: (emerData.guardianRelationship || 'Emergency Companion').trim(),
        phone: (emerData.guardianPhone || 'Not Provided').trim(),
        email: 'N/A',
        legalDocType: 'Emergency Intake Representation',
        status: 'Pending Verification'
      });
    }

    state.notifications.unshift({
      id: 'NOTIF-EMR-' + Math.floor(1000 + Math.random() * 9000),
      facilityId: state.activeFacilityId,
      title: `Emergency Temporary ID Issued: ${tempPatientId}`,
      category: 'Emergency Registration',
      desc: `${newPatient.name} (${tempPatientId}) registered for emergency care: ${newPatient.emergencyReason}. Identity Pending Verification.`,
      priority: 'High',
      type: 'Priority Alert',
      time: 'Just now',
      read: false,
      acknowledged: false,
      relatedRoute: 'identity'
    });

    addAuditLog('Emergency Registration', 'Create Temporary Emergency Patient', `${tempPatientId} (${newPatient.name})`, `Pending Verification · Reason: ${newPatient.emergencyReason}`);
    save();
    return newPatient;
  }

  // --- UPDATE TEMPORARY PATIENT DETAILS (No Existing Medora Account Confirmed) ---
  function updateTemporaryPatientDetails(patientId, details) {
    const p = state.patients.find(x => x.id === patientId || x.tempPatientId === patientId || x.mrn === patientId);
    if (!p) return null;

    const oldTempId = p.tempPatientId || p.mrn;
    const { hospitalPatientId, mrn: newMrn } = generateUniqueHospitalPatientId();
    const newMedoraId = generateUniqueMedoraId();
    const newHealthId = 'MID-GH-' + Math.floor(100000 + Math.random() * 900000);
    const fullName = `${details.firstName || ''} ${details.lastName || ''}`.trim() || details.name || p.name;

    if (!Array.isArray(p.historicalTempIds)) p.historicalTempIds = [];
    if (oldTempId && !p.historicalTempIds.includes(oldTempId)) {
      p.historicalTempIds.push(oldTempId);
    }

    // Handle DOB vs Estimated Age without fabricating DOB
    const ageInputMode = details.ageInputMode === 'estimated' ? 'estimated' : 'dob';
    if (ageInputMode === 'dob' && details.dob) {
      p.dob = details.dob;
      p.dobVerified = true;
      p.ageInputMode = 'dob';
      const calc = calculateAgeFromDob(details.dob);
      p.age = calc ? calc.years : 0;
      p.ageValue = calc ? calc.value : 0;
      p.ageUnit = calc ? calc.unit : 'Years';
      p.ageDisplay = calc ? calc.display : `${p.age} yrs`;
    } else if (details.ageValue !== undefined && details.ageValue !== '') {
      p.dob = null;
      p.dobVerified = false;
      p.ageInputMode = 'estimated';
      p.ageValue = parseInt(details.ageValue, 10);
      p.ageUnit = details.ageUnit || 'Years';
      p.age = p.ageUnit === 'Years' ? p.ageValue : 0;
      p.ageDisplay = `${p.ageValue} ${p.ageUnit} (Estimated Age)`;
    }

    p.name = fullName;
    p.gender = details.gender || p.gender;
    p.phone = (details.phone || '').trim() || p.phone;
    p.email = (details.email || '').trim() || p.email;
    p.address = (details.address || '').trim() || p.address;
    p.ghanaCardId = (details.ghanaCardId || '').trim() || p.ghanaCardId;
    if (details.emergencyContactName) {
      p.emergencyContact = {
        name: details.emergencyContactName.trim(),
        relationship: (details.emergencyRelationship || 'Relative').trim(),
        phone: (details.emergencyPhone || 'N/A').trim()
      };
    }

    p.mrn = newMrn;
    p.hospitalPatientId = hospitalPatientId;
    p.medoraId = newMedoraId;
    p.healthId = newHealthId;
    p.isTemporary = false;
    p.regType = 'Standard (Converted from Emergency)';
    const hasIdNum = !!(p.ghanaCardId && p.ghanaCardId !== 'Not Provided' && p.ghanaCardId !== 'Pending Verification');
    p.identityStatus = (details.markVerified || hasIdNum) ? 'Verified' : 'Pending Verification';
    p.identityUpdatedAt = formatCurrentTimestamp();
    p.identityUpdatedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;

    // Propagate updated name & MRN across connected admissions, queue, walkins, appointments, invoices, consents, identityRecords
    const syncRef = (arr) => {
      (arr || []).forEach(rec => {
        if (rec.patientId === p.id || rec.mrn === oldTempId) {
          rec.patientName = p.name;
          rec.mrn = p.mrn;
          if (rec.medoraId !== undefined) rec.medoraId = p.medoraId;
          rec.historicalTempId = oldTempId;
        }
      });
    };
    syncRef(state.admissions);
    syncRef(state.queue);
    syncRef(state.walkins);
    syncRef(state.appointments);
    syncRef(state.invoices);
    syncRef(state.consentRecords);
    syncRef(state.administrativeDocuments);
    (state.wardsData || []).forEach(w => {
      (w.beds || []).forEach(b => {
        if (b.patientId === p.id) b.patientName = p.name;
      });
    });

    const idRec = (state.identityRecords || []).find(r => r.patientId === p.id || r.tempPatientId === oldTempId);
    if (idRec) {
      idRec.patientName = p.name;
      idRec.mrn = p.mrn;
      idRec.medoraId = p.medoraId;
      idRec.healthId = p.healthId;
      idRec.isTemporary = false;
      idRec.historicalTempId = oldTempId;
      idRec.idNumber = p.ghanaCardId || p.mrn;
      idRec.identityRef = p.ghanaCardId || p.mrn;
      idRec.verificationStatus = p.identityStatus;
      idRec.status = p.identityStatus;
      idRec.verifiedBy = p.identityStatus === 'Verified' ? p.identityUpdatedBy : 'Unassigned';
      idRec.dateVerified = p.identityStatus === 'Verified' ? p.identityUpdatedAt : 'Pending';
      idRec.notes = `Updated from Temporary ID ${oldTempId}. Historical reference retained.`;
    }

    addAuditLog('Patient Identity', 'Update Temporary Patient Details', `${oldTempId} → ${p.name} (${p.hospitalPatientId} / ${p.medoraId})`, `Status: ${p.identityStatus} · Historical Temp ID Preserved`);
    save();
    return p;
  }

  // --- UNIVERSAL MEDORA ID LOOKUP (Authorized Demographics Only — No External Clinical Exposure) ---
  function lookupUniversalMedoraPatient(queryId) {
    const clean = (queryId || '').trim().toUpperCase();
    if (!clean) return { found: false, error: 'Please enter a Universal Medora ID.' };

    const reg = (state.universalMedoraRegistry || []).find(r =>
      (r.medoraId && r.medoraId.toUpperCase() === clean) ||
      (r.healthId && r.healthId.toUpperCase() === clean)
    );

    const localMatch = getFacilityPatients().find(p =>
      !p.isTemporary &&
      ((p.medoraId && p.medoraId.toUpperCase() === clean) ||
       (p.healthId && p.healthId.toUpperCase() === clean))
    );

    if (!reg && !localMatch) {
      return { found: false, query: clean };
    }

    const record = reg ? JSON.parse(JSON.stringify(reg)) : {
      medoraId: localMatch.medoraId || localMatch.healthId,
      healthId: localMatch.healthId,
      name: localMatch.name,
      dob: localMatch.dob,
      dobVerified: localMatch.dobVerified !== false && !!localMatch.dob,
      age: localMatch.age,
      ageValue: localMatch.ageValue || localMatch.age,
      ageUnit: localMatch.ageUnit || 'Years',
      ageDisplay: localMatch.ageDisplay || formatPatientAge(localMatch),
      gender: localMatch.gender,
      phone: localMatch.phone,
      email: localMatch.email,
      address: localMatch.address,
      ghanaCardId: localMatch.ghanaCardId,
      identityStatus: localMatch.identityStatus,
      facilityAssociations: [
        { facilityId: 'st-jude', facilityName: 'St. Jude Medical Center', facilityPatientId: localMatch.hospitalPatientId || localMatch.mrn }
      ]
    };

    return {
      found: true,
      record,
      alreadyRegisteredLocally: !!localMatch,
      localPatient: localMatch || null
    };
  }

  // --- REGISTER EXISTING MEDORA PATIENT AT ST. JUDE MEDICAL CENTER ---
  function registerExistingMedoraPatient(medoraId) {
    const lookup = lookupUniversalMedoraPatient(medoraId);
    if (!lookup.found) {
      return { error: `Universal Medora ID "${medoraId}" was not found in the Medora directory.` };
    }
    if (lookup.alreadyRegisteredLocally) {
      return { duplicate: true, patient: lookup.localPatient };
    }

    const rec = lookup.record;
    const { suffix, hospitalPatientId, mrn } = generateUniqueHospitalPatientId();
    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const staffLabel = `${state.receptionist.name} (${state.receptionist.staffId})`;

    const newPatient = {
      id: 'P-' + suffix,
      mrn,
      hospitalPatientId,
      medoraId: rec.medoraId,
      healthId: rec.healthId || ('MID-GH-' + Math.floor(100000 + Math.random() * 900000)),
      name: rec.name,
      dob: rec.dob || null,
      dobVerified: !!rec.dob,
      ageInputMode: rec.dob ? 'dob' : 'estimated',
      age: rec.age,
      ageValue: rec.ageValue || rec.age,
      ageUnit: rec.ageUnit || 'Years',
      ageDisplay: rec.ageDisplay || (rec.dob ? `${rec.age} yrs` : `${rec.age} Years (Estimated Age)`),
      gender: rec.gender || 'Not Specified',
      phone: rec.phone || 'Not Disclosed',
      email: rec.email || 'N/A',
      address: rec.address || 'N/A',
      emergencyContact: { name: 'To be confirmed at facility', relationship: 'Pending', phone: 'N/A' },
      regType: 'Existing Medora Patient',
      identityStatus: rec.identityStatus || 'Verified',
      ghanaCardId: rec.ghanaCardId || 'Verified via Medora ID',
      insurance: { provider: 'Self-Pay / To Be Verified', policyNumber: 'PENDING', expiry: 'N/A' },
      consentStatus: 'Pending Acceptance',
      consentSigned: false,
      facilityId: state.activeFacilityId,
      regDate: `${todayStr} ${timeStr}`,
      registeredBy: staffLabel,
      bloodGroupAdminAuthorized: 'Administrative Masked',
      enrolledProgram: 'None',
      otherFacilityAssociations: (rec.facilityAssociations || []).slice()
    };

    state.patients.unshift(newPatient);

    // Sync registered patient record to shared MedoraBridge (non-clinical identifiers only)
    if (window.MedoraBridge && typeof window.MedoraBridge.upsert === 'function') {
      try {
        window.MedoraBridge.upsert('patients', {
          id: newPatient.id,
          hospitalPatientId: newPatient.hospitalPatientId || newPatient.id,
          medoraId: newPatient.medoraId || '',
          mrn: newPatient.mrn,
          name: newPatient.name,
          gender: newPatient.gender,
          dob: newPatient.dob,
          phone: newPatient.phone,
          consentStatus: newPatient.consentStatus,
          facilityId: newPatient.facilityId
        }, 'medora-reception-portal');
      } catch (_e) {}
    }

    // Append St. Jude Medical Center association to universalMedoraRegistry
    const regItem = (state.universalMedoraRegistry || []).find(r => r.medoraId === rec.medoraId);
    if (regItem) {
      if (!Array.isArray(regItem.facilityAssociations)) regItem.facilityAssociations = [];
      if (!regItem.facilityAssociations.some(f => f.facilityId === 'st-jude')) {
        regItem.facilityAssociations.push({
          facilityId: 'st-jude',
          facilityName: 'St. Jude Medical Center',
          facilityPatientId: hospitalPatientId
        });
      }
    }

    state.identityRecords.unshift({
      id: 'ID-' + Math.floor(1000 + Math.random() * 9000),
      facilityId: state.activeFacilityId,
      patientId: newPatient.id,
      patientName: newPatient.name,
      mrn: newPatient.mrn,
      medoraId: newPatient.medoraId,
      healthId: newPatient.healthId,
      identityRef: newPatient.ghanaCardId,
      idNumber: newPatient.ghanaCardId,
      verificationMethod: 'Universal Medora ID Verification',
      idType: 'Medora Universal ID',
      verificationStatus: newPatient.identityStatus,
      status: newPatient.identityStatus,
      verifiedBy: staffLabel,
      dateVerified: `${todayStr} ${timeStr}`,
      notes: `Registered at St. Jude Medical Center (${hospitalPatientId}) using Universal Medora ID ${newPatient.medoraId}. External clinical records remain isolated.`
    });

    addAuditLog('Patient Registration', 'Register Existing Medora Patient', `${newPatient.name} (${newPatient.medoraId} → ${hospitalPatientId})`, 'Registered at St. Jude Medical Center');
    save();
    return { duplicate: false, patient: newPatient };
  }

  // --- LINK TEMPORARY EMERGENCY PATIENT TO EXISTING MEDORA ID (Preserves All Records & Historical Temp ID) ---
  function linkTemporaryToExistingMedora(tempPatientId, medoraId, verificationNotes = '') {
    const tempPatient = state.patients.find(p => p.id === tempPatientId || p.tempPatientId === tempPatientId || p.mrn === tempPatientId);
    if (!tempPatient || !tempPatient.isTemporary) {
      return { error: 'Temporary emergency patient record not found or already reconciled.' };
    }

    const lookup = lookupUniversalMedoraPatient(medoraId);
    if (!lookup.found) {
      return { error: `Medora ID "${medoraId}" not found in registry.` };
    }

    // Ensure the Medora patient is registered locally at St. Jude Medical Center
    let targetPatient = lookup.localPatient;
    if (!targetPatient) {
      const regRes = registerExistingMedoraPatient(medoraId);
      if (regRes.error) return regRes;
      targetPatient = regRes.patient;
    }

    const oldTempId = tempPatient.tempPatientId || tempPatient.mrn;
    const oldPatientInternalId = tempPatient.id;
    const timestamp = formatCurrentTimestamp();
    const actor = `${state.receptionist.name} (${state.receptionist.staffId})`;

    // Retain historical Temporary Patient ID on target master record
    if (!Array.isArray(targetPatient.historicalTempIds)) targetPatient.historicalTempIds = [];
    if (!targetPatient.historicalTempIds.includes(oldTempId)) {
      targetPatient.historicalTempIds.push(oldTempId);
    }
    if (!Array.isArray(targetPatient.emergencyReconciliationHistory)) targetPatient.emergencyReconciliationHistory = [];
    targetPatient.emergencyReconciliationHistory.unshift({
      tempPatientId: oldTempId,
      tempName: tempPatient.name,
      arrivalDateTime: tempPatient.arrivalDateTime || tempPatient.regDate,
      emergencyReason: tempPatient.emergencyReason || '',
      linkedAt: timestamp,
      linkedBy: actor,
      notes: verificationNotes || 'Side-by-side identity verification confirmed by reception staff.'
    });

    // Re-associate ALL connected records (preserving emergency records, consultations, admissions, docs, billing, queue)
    const reassignRecords = (arr) => {
      (arr || []).forEach(item => {
        if (item.patientId === oldPatientInternalId || item.mrn === oldTempId || item.tempPatientId === oldTempId) {
          item.historicalTempId = oldTempId;
          item.patientId = targetPatient.id;
          item.patientName = targetPatient.name;
          item.mrn = targetPatient.mrn;
          if (item.medoraId !== undefined) item.medoraId = targetPatient.medoraId;
          if (item.isTemporary !== undefined) item.isTemporary = false;
        }
      });
    };

    reassignRecords(state.admissions);
    reassignRecords(state.appointments);
    reassignRecords(state.queue);
    reassignRecords(state.walkins);
    reassignRecords(state.queueHistory);
    reassignRecords(state.invoices);
    reassignRecords(state.consentRecords);
    reassignRecords(state.administrativeDocuments);
    reassignRecords(state.guardians);
    reassignRecords(state.notifications);
    reassignRecords(state.clinicalAlerts);

    (state.wardsData || []).forEach(w => {
      (w.beds || []).forEach(b => {
        if (b.patientId === oldPatientInternalId) {
          b.patientId = targetPatient.id;
          b.patientName = targetPatient.name;
        }
      });
    });

    // Update temporary identity record to Linked & Reconciled (retain as historical reference)
    const idRec = (state.identityRecords || []).find(r => r.patientId === oldPatientInternalId || r.tempPatientId === oldTempId);
    if (idRec) {
      idRec.isTemporary = false;
      idRec.linkedToPatientId = targetPatient.id;
      idRec.linkedToMedoraId = targetPatient.medoraId;
      idRec.linkedToMrn = targetPatient.mrn;
      idRec.linkedToName = targetPatient.name;
      idRec.verificationStatus = 'Linked & Reconciled';
      idRec.status = 'Linked & Reconciled';
      idRec.verifiedBy = actor;
      idRec.dateVerified = timestamp;
      idRec.notes = `Temporary ID ${oldTempId} linked to ${targetPatient.name} (${targetPatient.medoraId} / ${targetPatient.hospitalPatientId || targetPatient.mrn}). ${verificationNotes || ''}`.trim();
    }

    // Mark temporary patient stub as archived/linked so it doesn't duplicate active lists while preserving trace
    tempPatient.isTemporary = false;
    tempPatient.linkedAndRetired = true;
    tempPatient.linkedToPatientId = targetPatient.id;
    tempPatient.linkedToMedoraId = targetPatient.medoraId;
    tempPatient.linkedAt = timestamp;
    tempPatient.identityStatus = 'Linked & Reconciled';

    // Remove retired stub from active patients list (trace preserved on targetPatient.historicalTempIds + identityRecords + auditLogs)
    state.patients = state.patients.filter(p => p.id !== oldPatientInternalId);

    addAuditLog(
      'Patient Identity',
      'Link Temporary ID to Medora ID',
      `${oldTempId} → ${targetPatient.name} (${targetPatient.medoraId} / ${targetPatient.hospitalPatientId || targetPatient.mrn})`,
      'Records Preserved & Historical Temp ID Retained'
    );
    save();
    return { success: true, targetPatient, historicalTempId: oldTempId };
  }

  // --- DOCTOR AVAILABILITY & SLOT CALCULATOR ---
  function getDoctorSlotsForDate(doctorId, dateStr) {
    const doc = state.doctors.find(d => d.id === doctorId);
    if (!doc) return [];
    const todayStr = new Date().toISOString().split('T')[0];
    const targetDate = dateStr || todayStr;
    const allSlots = doc.slots || ['08:30 AM', '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '01:30 PM', '02:00 PM', '03:00 PM', '03:30 PM'];

    const apptsOnDate = (state.appointments || []).filter(a =>
      a.doctorId === doctorId &&
      a.date === targetDate &&
      a.status !== 'Cancelled'
    );

    const unavailableList = Array.isArray(doc.unavailableSlots) ? doc.unavailableSlots : [];
    const blockedTimes = Array.isArray(doc.blockedSlots) ? doc.blockedSlots : [];
    const seedBookedToday = (targetDate === todayStr && Array.isArray(doc.bookedSlots)) ? doc.bookedSlots : [];

    return allSlots.map(time => {
      const unavailObj = unavailableList.find(u => (typeof u === 'string' ? u === time : u.time === time));
      if (unavailObj || blockedTimes.includes(time)) {
        return {
          time,
          status: 'Unavailable',
          reason: (unavailObj && unavailObj.reason) || 'Blocked / Unavailable'
        };
      }
      const matchedAppt = apptsOnDate.find(a => a.time === time);
      if (matchedAppt) {
        return {
          time,
          status: 'Booked',
          appointmentId: matchedAppt.id,
          patientName: matchedAppt.patientName,
          apptStatus: matchedAppt.status
        };
      }
      if (seedBookedToday.includes(time)) {
        return {
          time,
          status: 'Booked',
          appointmentId: null,
          patientName: 'Reserved Consultation'
        };
      }
      return { time, status: 'Available' };
    });
  }

  // Cross-portal appointment sync helper (MedoraBridge)
  function syncAppointmentToBridge(appt, action = 'upsert') {
    if (!appt || !window.MedoraBridge || typeof window.MedoraBridge.upsert !== 'function') return;
    try {
      const cat = appt.appointmentCategory || 'Doctor Appointment';
      const workflowTarget =
        cat === 'Laboratory Appointment' ? 'laboratory-scheduling' :
        cat === 'Imaging / Radiology Appointment' ? 'imaging-scheduling' :
        cat === 'Other Department Appointment' ? 'department-scheduling' :
        'doctor-appointments';
      window.MedoraBridge.upsert('appointments', {
        id: appt.id,
        encounterId: appt.encounterId || null,
        appointmentCategory: cat,
        workflowTarget,
        type: appt.type || cat,
        serviceName: appt.serviceName || '',
        modality: appt.modality || '',
        orderReference: appt.orderReference || '',
        referralReference: appt.referralReference || '',
        referringDoctor: appt.referringDoctor || '',
        patientId: appt.patientId,
        patientName: appt.patientName,
        mrn: appt.mrn || '',
        doctorId: appt.doctorId || null,
        doctorName: appt.doctorName || 'Not Assigned',
        department: appt.department || 'General Medicine',
        date: appt.date,
        time: appt.time,
        status: appt.status || 'Scheduled',
        facilityId: appt.facilityId || state.activeFacilityId,
        notes: appt.notes || '',
        isClinicalOrder: false,
        syncAction: action
      }, 'medora-reception-portal');
    } catch (_e) {
      // Keep local workflow functional even if bridge is unavailable
    }
  }

  // Appointment Management
  function bookAppointment(apptData) {
    const category = apptData.appointmentCategory || 'Doctor Appointment';
    const isDoctorAppt = category === 'Doctor Appointment';
    const doctor = apptData.doctorId ? state.doctors.find(d => d.id === apptData.doctorId) : null;
    const patient = state.patients.find(p => p.id === apptData.patientId);

    // Availability, Blocked & Double Booking Check (when a doctor is assigned)
    if (doctor) {
      const dateSlots = getDoctorSlotsForDate(doctor.id, apptData.date);
      const slotInfo = dateSlots.find(s => s.time === apptData.time);
      if (slotInfo && slotInfo.status === 'Unavailable') {
        throw new Error(`Time slot ${apptData.time} is unavailable (${slotInfo.reason}) for ${doctor.name}.`);
      }
      const existing = state.appointments.find(a =>
        a.doctorId === doctor.id &&
        a.date === apptData.date &&
        a.time === apptData.time &&
        a.status !== 'Cancelled'
      );
      if (existing || (slotInfo && slotInfo.status === 'Booked')) {
        throw new Error(`Time slot ${apptData.time} is already booked for ${doctor.name} on ${apptData.date}. Please choose another slot.`);
      }
    } else {
      // Duplicate prevention for non-doctor scheduled appointments (same patient + category + service + date + time)
      const dupNonDoc = state.appointments.find(a =>
        a.patientId === apptData.patientId &&
        (a.appointmentCategory || 'Doctor Appointment') === category &&
        a.date === apptData.date &&
        a.time === apptData.time &&
        a.status !== 'Cancelled'
      );
      if (dupNonDoc) {
        throw new Error(`An identical ${category} is already booked for this patient on ${apptData.date} at ${apptData.time}.`);
      }
    }

    const defaultDept =
      category === 'Laboratory Appointment' ? 'Laboratory' :
      category === 'Imaging / Radiology Appointment' ? 'Imaging & Radiology' :
      (apptData.department || (doctor ? doctor.department : 'Not Assigned'));

    const newAppt = {
      id: 'APT-2026-' + Math.floor(100 + Math.random() * 900) + '-' + Date.now().toString(36).slice(-2).toUpperCase(),
      encounterId: 'ENC-2026-' + Math.floor(200 + Math.random() * 799),
      date: apptData.date,
      time: apptData.time,
      patientId: patient ? patient.id : 'P-UNKNOWN',
      patientName: patient ? patient.name : (apptData.patientName || 'Registered Patient'),
      hospitalPatientId: patient ? (patient.hospitalPatientId || patient.id) : '',
      mrn: patient ? patient.mrn : 'MRN-NEW',
      appointmentCategory: category,
      serviceName: apptData.serviceName || '',
      modality: apptData.modality || '',
      orderReference: apptData.orderReference || '',
      referralReference: apptData.referralReference || '',
      referringDoctor: apptData.referringDoctor || '',
      doctorId: doctor ? doctor.id : null,
      doctorName: doctor ? doctor.name : 'Not Assigned',
      department: doctor ? (apptData.department || doctor.department) : defaultDept,
      type: apptData.type || (isDoctorAppt ? 'General Consultation' : category),
      status: 'Scheduled',
      linkedInvoiceId: null,
      billingStatus: isDoctorAppt ? 'Pending' : 'Not Generated',
      facilityId: state.activeFacilityId,
      notes: apptData.notes || ''
    };

    state.appointments.unshift(newAppt);

    const todayStr = new Date().toISOString().split('T')[0];
    if (doctor && apptData.date === todayStr) {
      if (!Array.isArray(doctor.bookedSlots)) doctor.bookedSlots = [];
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

    addAuditLog('Appointment Management', 'Book Appointment', `${newAppt.id} (${newAppt.patientName})`, `${category} | ${newAppt.date} ${newAppt.time} — ${newAppt.doctorName}`);
    if (isDoctorAppt && doctor) {
      autoGenerateConsultationCharge(newAppt.id);
    }
    syncAppointmentToBridge(newAppt, 'create');
    save();
    return newAppt;
  }

  function rescheduleAppointment(id, newDate, newTime, reason = '') {
    const appt = state.appointments.find(a => a.id === id);
    if (!appt) return false;

    const doctor = appt.doctorId ? state.doctors.find(d => d.id === appt.doctorId) : null;
    const todayStr = new Date().toISOString().split('T')[0];

    // Check if new slot is blocked or already booked by another appointment (when a doctor is assigned)
    if (doctor) {
      const targetSlots = getDoctorSlotsForDate(doctor.id, newDate);
      const slotInfo = targetSlots.find(s => s.time === newTime);
      if (slotInfo && slotInfo.status === 'Unavailable') {
        throw new Error(`Slot ${newTime} on ${newDate} is unavailable (${slotInfo.reason}).`);
      }
      const conflicting = state.appointments.find(a =>
        a.id !== id &&
        a.doctorId === doctor.id &&
        a.date === newDate &&
        a.time === newTime &&
        a.status !== 'Cancelled'
      );
      if (conflicting) {
        throw new Error(`Slot ${newTime} on ${newDate} is already booked for ${appt.doctorName}. Please select another available slot.`);
      }
    }

    const oldDate = appt.date;
    const oldTime = appt.time;
    const oldSchedule = `${oldDate} at ${oldTime}`;

    // Release previously booked slot from doctor.bookedSlots if it was today and no other active appt holds it
    if (doctor && Array.isArray(doctor.bookedSlots) && oldDate === todayStr) {
      const stillBooked = state.appointments.some(a =>
        a.id !== id && a.doctorId === appt.doctorId && a.date === todayStr && a.time === oldTime && a.status !== 'Cancelled'
      );
      if (!stillBooked) {
        doctor.bookedSlots = doctor.bookedSlots.filter(s => s !== oldTime);
      }
    }

    appt.date = newDate;
    appt.time = newTime;
    appt.status = 'Rescheduled';
    if (!Array.isArray(appt.rescheduleHistory)) appt.rescheduleHistory = [];
    appt.rescheduleHistory.unshift({
      from: oldSchedule,
      to: `${newDate} at ${newTime}`,
      reason: reason || 'Patient / Schedule Request',
      updatedAt: formatCurrentTimestamp(),
      updatedBy: `${state.receptionist.name} (${state.receptionist.staffId})`
    });

    // Reserve new slot on doctor.bookedSlots if today
    if (doctor && newDate === todayStr) {
      if (!Array.isArray(doctor.bookedSlots)) doctor.bookedSlots = [];
      if (!doctor.bookedSlots.includes(newTime)) {
        doctor.bookedSlots.push(newTime);
      }
    }

    if (state.carePrograms && appt.type === 'Care Program Appointment') {
      const prog = state.carePrograms.find(p => p.patientId === appt.patientId || p.mrn === appt.mrn);
      if (prog) {
        prog.nextReviewDate = newDate;
        prog.status = 'Scheduled Review';
        prog.lastScheduledTime = newTime;
      }
    }

    addAuditLog('Appointment Management', 'Reschedule Appointment', `${appt.id} (${appt.patientName})`, `Released ${oldSchedule} → Booked ${newDate} at ${newTime}`);
    syncAppointmentToBridge(appt, 'reschedule');
    save();
    return true;
  }

  function cancelAppointment(id, reason) {
    const appt = state.appointments.find(a => a.id === id);
    if (appt) {
      appt.status = 'Cancelled';
      appt.cancelReason = reason || 'Patient Request';
      // Release slot on today's doctor.bookedSlots
      const todayStr = new Date().toISOString().split('T')[0];
      const doctor = state.doctors.find(d => d.id === appt.doctorId);
      if (doctor && Array.isArray(doctor.bookedSlots) && appt.date === todayStr) {
        const stillBooked = state.appointments.some(a =>
          a.id !== id && a.doctorId === appt.doctorId && a.date === todayStr && a.time === appt.time && a.status !== 'Cancelled'
        );
        if (!stillBooked) {
          doctor.bookedSlots = doctor.bookedSlots.filter(s => s !== appt.time);
        }
      }
      addAuditLog('Appointment Management', 'Cancel Appointment', `${appt.id} (${appt.patientName})`, reason || 'Patient Request');
      syncAppointmentToBridge(appt, 'cancel');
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
      syncAppointmentToBridge(appt, 'confirm');
      save();
      return true;
    }
    return false;
  }

  function updateQueuePriority(token, priority, reason = '') {
    const normalizedPrio = priority === 'Routine' ? 'Normal' : priority;
    const qItem = state.queue.find(q => q.token === token);
    if (qItem) {
      qItem.priority = normalizedPrio;
      qItem.priorityReason = (reason || '').trim() || 'Administrative priority update';
      qItem.priorityUpdatedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
      qItem.priorityUpdatedAt = formatCurrentTimestamp();
    }
    const wlk = state.walkins.find(w => w.token === token);
    if (wlk) {
      wlk.priority = normalizedPrio;
    }
    addAuditLog('Queue Management', 'Administrative Priority Assignment', `Token ${token}`, `Set to ${normalizedPrio}${reason ? ' — ' + reason : ''}`);
    save();
    return true;
  }

  function blockDoctorSlot(doctorId, slot, reason) {
    const doc = state.doctors.find(d => d.id === doctorId);
    if (doc) {
      if (!doc.blockedSlots) doc.blockedSlots = [];
      if (!doc.unavailableSlots) doc.unavailableSlots = [];
      if (!doc.blockedSlots.includes(slot)) {
        doc.blockedSlots.push(slot);
      }
      if (!doc.unavailableSlots.some(u => (typeof u === 'string' ? u === slot : u.time === slot))) {
        doc.unavailableSlots.push({ time: slot, reason: reason || 'Administrative Block' });
      }
      addAuditLog('Doctor Schedule', 'Block Consultation Slot', `${doc.name} — ${slot}`, reason || 'Administrative Block');
      save();
      return true;
    }
    return false;
  }

  function generateNextQueueToken() {
    let maxNum = 100;
    const scan = (t) => {
      if (!t) return;
      const m = String(t).match(/^Q-(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    };
    (state.queue || []).forEach(q => scan(q.token));
    (state.walkins || []).forEach(w => scan(w.token));
    (state.queueHistory || []).forEach(h => scan(h.token));
    return `Q-${maxNum + 1}`;
  }

  function generateQueueToken(tokenData) {
    const token = generateNextQueueToken();
    const doctor = state.doctors.find(d => d.id === tokenData.doctorId) || suggestAvailableDoctor(tokenData.department);
    const patient = state.patients.find(p => p.id === tokenData.patientId || p.mrn === tokenData.patientId);
    const arrivalTime = (tokenData.arrivalTime || '').trim() || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const priority = tokenData.priority === 'Routine' ? 'Normal' : (tokenData.priority || 'Normal');

    // Prevent duplicate active queue entries for the same patient in the same doctor queue
    const existingActive = state.queue.find(q =>
      q.patientId === (patient ? patient.id : tokenData.patientId) &&
      q.doctorId === (doctor ? doctor.id : tokenData.doctorId) &&
      ['Waiting', 'Called', 'In Consultation'].includes(q.status)
    );
    if (existingActive) {
      throw new Error(`Patient already has an active queue token (${existingActive.token}) with ${existingActive.doctorName}.`);
    }

    const entry = {
      token,
      patientId: patient ? patient.id : tokenData.patientId,
      patientName: patient ? patient.name : (tokenData.patientName || 'Patient'),
      mrn: patient ? patient.mrn : (tokenData.mrn || 'MRN-RECORD'),
      department: tokenData.department || (doctor ? doctor.department : 'General Medicine'),
      doctorId: doctor ? doctor.id : 'DOC-101',
      doctorName: doctor ? doctor.name : 'Attending Physician',
      room: doctor ? (doctor.room || 'Consulting Room 1') : 'Consulting Room 1',
      arrivalTime,
      waitingDuration: 'Just arrived',
      priority,
      reason: tokenData.reason || 'Outpatient Queue Token',
      status: 'Waiting',
      facilityId: state.activeFacilityId
    };

    state.queue.push(entry);
    addAuditLog('Queue Management', 'Generate Queue Token', `Token ${token} (${entry.patientName})`, `${entry.doctorName} · Priority: ${priority}`);
    save();
    return entry;
  }

  // Walk-in & Live Queue Management
  function registerWalkin(walkinData) {
    const token = generateNextQueueToken();
    const doctor = state.doctors.find(d => d.id === walkinData.doctorId) || suggestAvailableDoctor(walkinData.department);
    const patient = state.patients.find(p => p.id === walkinData.patientId);
    const arrivalTime = (walkinData.arrivalTime || '').trim() || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const priority = walkinData.priority === 'Routine' ? 'Normal' : (walkinData.priority || 'Normal');

    // Prevent duplicate active queue entry for same patient & doctor
    const existingActive = state.queue.find(q =>
      q.patientId === walkinData.patientId &&
      q.doctorId === (doctor ? doctor.id : walkinData.doctorId) &&
      ['Waiting', 'Called', 'In Consultation'].includes(q.status)
    );
    if (existingActive) {
      throw new Error(`${walkinData.patientName} already has active queue token ${existingActive.token} with ${existingActive.doctorName}.`);
    }

    const newWalkin = {
      id: 'WLK-' + token.replace('Q-', ''),
      token,
      patientId: walkinData.patientId,
      patientName: patient ? patient.name : walkinData.patientName,
      mrn: patient ? patient.mrn : (walkinData.mrn || 'MRN-RECORD'),
      arrivalTime,
      department: walkinData.department || (doctor ? doctor.department : 'General Medicine'),
      doctorId: doctor ? doctor.id : 'DOC-101',
      doctorName: doctor ? doctor.name : 'Attending Physician',
      priority,
      status: 'Waiting',
      encounterId: 'ENC-WLK-' + Math.floor(200 + Math.random() * 799),
      linkedInvoiceId: null,
      billingStatus: 'Pending',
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
      mrn: newWalkin.mrn,
      department: newWalkin.department,
      doctorId: newWalkin.doctorId,
      doctorName: newWalkin.doctorName,
      room: doctor ? (doctor.room || 'Consulting Room 1') : 'Consulting Room 1',
      arrivalTime: newWalkin.arrivalTime,
      waitingDuration: 'Just arrived',
      priority: newWalkin.priority,
      reason: newWalkin.reason,
      status: 'Waiting',
      facilityId: state.activeFacilityId
    });

    if (newWalkin.priority === 'Emergency') {
      state.notifications.unshift({
        id: 'NOTIF-URGENT-' + token.replace('Q-', ''),
        facilityId: state.activeFacilityId,
        title: `Emergency Queue Token Issued: ${token}`,
        desc: `${newWalkin.patientName} queued with Emergency Priority for ${newWalkin.doctorName}.`,
        type: 'Priority Alert',
        priority: 'High',
        time: 'Just now',
        read: false,
        acknowledged: false,
        relatedRoute: 'queue'
      });
    }

    addAuditLog('Walk-in Management', 'Register Walk-in', `Token ${token} (${newWalkin.patientName})`, `Doctor: ${newWalkin.doctorName} · Priority: ${newWalkin.priority}`);
    autoGenerateConsultationCharge(newWalkin.id);
    save();
    return newWalkin;
  }

  function getDoctorActiveConsultation(doctorId, excludeToken = null) {
    return (state.queue || []).find(q =>
      (!q.facilityId || q.facilityId === state.activeFacilityId) &&
      q.doctorId === doctorId &&
      q.token !== excludeToken &&
      (q.status === 'Called' || q.status === 'In Consultation' || q.status === 'Serving')
    ) || null;
  }

  function callNextPatient(doctorId = null) {
    const waitingItems = state.queue.filter(q =>
      (!q.facilityId || q.facilityId === state.activeFacilityId) &&
      q.status === 'Waiting' &&
      (!doctorId || q.doctorId === doctorId)
    );

    if (waitingItems.length === 0) {
      return { called: null, reason: 'No waiting patients in queue.' };
    }

    // Prioritize Emergency > Priority > Normal/Routine, preserving FIFO arrival order within same priority
    const pMap = { Emergency: 3, Priority: 2, Urgent: 2, Normal: 1, Routine: 1 };
    const sorted = waitingItems.slice().sort((a, b) => (pMap[b.priority] || 1) - (pMap[a.priority] || 1));

    // Respect single active consultation per doctor — pick first eligible patient whose doctor is free!
    const eligible = sorted.find(q => !getDoctorActiveConsultation(q.doctorId, q.token));
    if (!eligible) {
      const busyDocs = [...new Set(sorted.map(q => q.doctorName))].join(', ');
      return {
        called: null,
        blocked: true,
        reason: `Cannot call next patient: assigned doctor(s) (${busyDocs}) already have an active Called or In Consultation patient. Complete or mark No Show on an active consultation first.`
      };
    }

    eligible.status = 'Called';
    eligible.calledAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const wlk = state.walkins.find(w => w.token === eligible.token);
    if (wlk) wlk.status = 'Called';

    addAuditLog('Queue Management', 'Call Next Patient', `Token ${eligible.token} (${eligible.patientName})`, `Called for ${eligible.doctorName} (${eligible.department})`);
    save();
    return { called: eligible };
  }

  function updateQueueStatus(token, status) {
    const item = state.queue.find(q => q.token === token);
    if (!item) return { ok: false, error: 'Queue entry not found.' };

    const canonicalStatus = status === 'Serving' ? 'Called' : status;

    // Prevent creating a second active consultation for the SAME doctor (different doctors remain independent!)
    if (canonicalStatus === 'Called' || canonicalStatus === 'In Consultation') {
      const activeForDoctor = getDoctorActiveConsultation(item.doctorId, token);
      if (activeForDoctor) {
        return {
          ok: false,
          blocked: true,
          error: `${item.doctorName} already has an active consultation (${activeForDoctor.token} — ${activeForDoctor.patientName}, Status: ${activeForDoctor.status}). Complete that consultation before calling another patient for the same doctor.`
        };
      }
    }

    item.status = canonicalStatus;
    if (canonicalStatus === 'Called') {
      item.calledAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (canonicalStatus === 'In Consultation') {
      item.consultationStartedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (canonicalStatus === 'Completed' || canonicalStatus === 'No Show') {
      item.completedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (!Array.isArray(state.queueHistory)) state.queueHistory = [];
      state.queueHistory.unshift({
        id: 'QH-' + Math.floor(1000 + Math.random() * 9000),
        token: item.token,
        patientId: item.patientId,
        patientName: item.patientName,
        mrn: item.mrn || 'MRN-RECORD',
        department: item.department,
        doctorId: item.doctorId,
        doctorName: item.doctorName,
        date: new Date().toISOString().split('T')[0],
        arrivalTime: item.arrivalTime || '08:30 AM',
        consultationTime: item.consultationStartedAt || item.calledAt || 'N/A',
        checkoutTime: item.completedAt,
        waitingDuration: item.waitingDuration || '10 mins',
        priority: item.priority || 'Normal',
        status: canonicalStatus,
        finalStatus: canonicalStatus,
        facilityId: state.activeFacilityId
      });
    }

    const wlk = state.walkins.find(w => w.token === token);
    if (wlk) wlk.status = canonicalStatus;

    addAuditLog('Queue Management', 'Update Queue Status', `Token ${token} (${item.patientName})`, `Status → ${canonicalStatus}`);
    save();
    return { ok: true, item };
  }

  function transferQueue(token, newDepartment, doctorId, reason, priority) {
    const item = state.queue.find(q => q.token === token);
    if (!item) return { ok: false, error: 'Queue entry not found.' };
    if (!['Waiting', 'Called'].includes(item.status)) {
      return { ok: false, error: `Only Waiting or Called patients can be transferred (current status: ${item.status}).` };
    }

    const oldDept = item.department;
    const oldDoctorName = item.doctorName;
    const oldDoctorId = item.doctorId;

    const doc = doctorId ? state.doctors.find(d => d.id === doctorId) : suggestAvailableDoctor(newDepartment);
    if (!doc) return { ok: false, error: 'Please select a valid available destination doctor.' };
    if (doc.id === oldDoctorId && (!newDepartment || newDepartment === oldDept)) {
      return { ok: false, error: 'Please select a different destination doctor.' };
    }

    const targetDept = newDepartment || doc.department;
    const normalizedPrio = priority === 'Routine' ? 'Normal' : (priority || item.priority);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Preserve transfer history in queueHistory without creating duplicate active queue entries
    if (!Array.isArray(state.queueHistory)) state.queueHistory = [];
    state.queueHistory.unshift({
      id: 'QH-TRF-' + Math.floor(1000 + Math.random() * 9000),
      token: item.token,
      patientId: item.patientId,
      patientName: item.patientName,
      mrn: item.mrn || 'MRN-RECORD',
      department: `${oldDept} → ${targetDept}`,
      doctorId: oldDoctorId,
      doctorName: `${oldDoctorName} → ${doc.name}`,
      date: new Date().toISOString().split('T')[0],
      arrivalTime: item.arrivalTime || nowTime,
      consultationTime: 'Transferred',
      checkoutTime: nowTime,
      waitingDuration: item.waitingDuration || '0 mins',
      priority: normalizedPrio,
      status: 'Transferred',
      finalStatus: `Transferred to ${doc.name}`,
      reason: reason || 'Doctor Queue Transfer',
      facilityId: state.activeFacilityId
    });

    // Update existing queue entry in place (preserves original visit & token, zero duplicates!)
    item.previousDoctor = oldDoctorName;
    item.previousDepartment = oldDept;
    item.doctorId = doc.id;
    item.doctorName = doc.name;
    item.room = doc.room || item.room;
    item.department = targetDept;
    item.priority = normalizedPrio;
    item.transferReason = reason || 'Doctor Queue Transfer';
    item.transferredAt = nowTime;
    item.wasTransferred = true;
    item.status = 'Waiting';

    const wlk = state.walkins.find(w => w.token === token);
    if (wlk) {
      wlk.department = targetDept;
      wlk.doctorId = doc.id;
      wlk.doctorName = doc.name;
      wlk.priority = normalizedPrio;
      wlk.status = 'Waiting';
    }

    addAuditLog('Queue Management', 'Transfer to Another Doctor', `Token ${token} (${item.patientName})`, `${oldDoctorName} (${oldDept}) → ${doc.name} (${targetDept}). Reason: ${item.transferReason}`);
    save();
    return { ok: true, item };
  }

  // Check-in / Check-out (Strictly separate from Inpatient Discharge!)
  function completeCheckin(appointmentId) {
    const appt = state.appointments.find(a => a.id === appointmentId);
    if (appt) {
      const now = new Date();
      appt.status = 'Checked-in';
      appt.checkinDate = now.toISOString().split('T')[0];
      appt.checkinTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const doctor = appt.doctorId ? state.doctors.find(d => d.id === appt.doctorId) : null;

      // Ensure single queue entry exists per appointment/department (no duplicates)
      const existingQueue = state.queue.find(q =>
        ((q.appointmentId && q.appointmentId === appt.id) ||
         (q.patientId === appt.patientId && q.department === appt.department && (q.doctorId || null) === (appt.doctorId || null))) &&
        ['Waiting', 'Called', 'In Consultation'].includes(q.status)
      );
      if (!existingQueue) {
        const token = generateNextQueueToken();
        state.queue.push({
          token,
          appointmentId: appt.id,
          appointmentCategory: appt.appointmentCategory || 'Doctor Appointment',
          serviceName: appt.serviceName || '',
          patientId: appt.patientId,
          patientName: appt.patientName,
          mrn: appt.mrn || 'MRN-RECORD',
          department: appt.department,
          doctorId: appt.doctorId || null,
          doctorName: appt.doctorName || 'Not Assigned',
          room: doctor ? (doctor.room || 'Consulting Room 1') : `${appt.department || 'Service'} Desk`,
          arrivalTime: appt.checkinTime,
          waitingDuration: '0 mins',
          priority: 'Normal',
          status: 'Waiting',
          facilityId: state.activeFacilityId
        });
      }

      addAuditLog('Check-in / Check-out', 'Complete Outpatient Check-in', `${appt.id} (${appt.patientName})`, `Arrived ${appt.checkinDate} ${appt.checkinTime} → ${appt.department} Queue`);
      syncAppointmentToBridge(appt, 'checkin');
      save();
      return true;
    }
    return false;
  }

  function completeCheckout(appointmentId) {
    const appt = state.appointments.find(a => a.id === appointmentId);
    if (appt) {
      const now = new Date();
      appt.status = 'Completed Visit';
      appt.checkoutDate = now.toISOString().split('T')[0];
      appt.checkoutTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      // Mark matching outpatient queue item completed (NEVER touches inpatient admissions!)
      const qItem = state.queue.find(q => q.patientId === appt.patientId && !['Completed', 'No Show'].includes(q.status));
      if (qItem) {
        qItem.status = 'Completed';
      }

      if (!Array.isArray(state.queueHistory)) state.queueHistory = [];
      state.queueHistory.unshift({
        id: 'QH-' + Math.floor(1000 + Math.random() * 9000),
        token: qItem ? qItem.token : appt.id,
        patientId: appt.patientId,
        patientName: appt.patientName,
        mrn: appt.mrn || 'MRN-RECORD',
        department: appt.department,
        doctorId: appt.doctorId,
        doctorName: appt.doctorName,
        date: appt.checkoutDate,
        arrivalTime: appt.checkinTime || (qItem ? qItem.arrivalTime : '08:30 AM'),
        consultationTime: appt.time,
        checkoutTime: appt.checkoutTime,
        waitingDuration: qItem ? qItem.waitingDuration : '15 mins',
        totalDuration: '45 mins',
        priority: qItem ? qItem.priority : 'Normal',
        status: 'Completed Visit',
        finalStatus: 'Outpatient Check-out Completed',
        billingStatus: 'Cleared',
        facilityId: appt.facilityId || state.activeFacilityId
      });

      addAuditLog('Check-in / Check-out', 'Complete Outpatient Check-out', `${appt.id} (${appt.patientName})`, `Checked out ${appt.checkoutDate} ${appt.checkoutTime} (Outpatient only — inpatient status unchanged)`);
      save();
      return true;
    }
    return false;
  }

  // --- ADMISSION, BED AVAILABILITY, TRANSFER & DISCHARGE MANAGEMENT ---
  function getFacilityPricingCatalog() {
    const fallback = (window.MedoraData && window.MedoraData.facilityPricingCatalog) || {
      currency: 'GHS',
      outpatientServices: [],
      inpatientServices: [],
      bedRates: { 'General Ward': 180, 'Semi-Private Rooms': 320, 'Private Rooms': 550, 'Emergency / Observation': 280 },
      configuredPaymentMethods: ['Cash', 'Mobile Money', 'Card Terminal', 'Bank Transfer']
    };
    return JSON.parse(JSON.stringify(state.facilityPricingCatalog || fallback));
  }

  function updateBedStatus(wardName, bedNumber, newStatus) {
    const allowed = ['Available', 'Occupied', 'Reserved', 'Cleaning', 'Maintenance'];
    if (!allowed.includes(newStatus)) return false;
    const ward = (state.wardsData || []).find(w => w.wardName === wardName || w.name === wardName);
    if (!ward) return false;
    const bedObj = (ward.beds || []).find(b => b.bed === bedNumber);
    if (!bedObj) return false;
    if (bedObj.status === 'Occupied' && newStatus !== 'Occupied') {
      throw new Error(`Bed ${bedNumber} is currently occupied by ${bedObj.patientName || 'an admitted patient'}. Transfer or discharge the patient first.`);
    }
    bedObj.status = newStatus;
    if (newStatus !== 'Occupied') {
      bedObj.patientId = null;
      bedObj.patientName = '';
      bedObj.admissionId = null;
    }
    normalizeWards(state.wardsData);
    addAuditLog('Admissions & Beds', 'Update Bed Status', `${ward.wardName} — ${bedNumber}`, `Status → ${newStatus}`);
    save();
    return true;
  }

  function calculateAdmissionBill(admissionId) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) return null;

    const pricing = getFacilityPricingCatalog();
    const patient = (state.patients || []).find(p => p.id === adm.patientId) || {};
    const bedPeriods = Array.isArray(adm.bedOccupancyHistory) && adm.bedOccupancyHistory.length
      ? adm.bedOccupancyHistory
      : [{
          ward: adm.ward,
          category: adm.wardCategory || 'General Ward',
          bed: adm.bed,
          dailyRate: (pricing.bedRates && pricing.bedRates[adm.wardCategory]) || 180.00,
          startDate: (adm.admissionDate || '').split(' ')[0] || new Date().toISOString().split('T')[0],
          endDate: adm.dischargeDate ? adm.dischargeDate.split(' ')[0] : null,
          billableDays: 1,
          active: adm.status !== 'Discharged'
        }];

    let bedChargesTotal = 0;
    const bedLineItems = bedPeriods.map(p => {
      const days = Math.max(1, parseInt(p.billableDays, 10) || 1);
      const rate = parseFloat(p.dailyRate) || (pricing.bedRates && pricing.bedRates[p.category]) || 180.00;
      const amount = days * rate;
      bedChargesTotal += amount;
      return {
        category: 'Bed & Room',
        description: `${p.category || p.ward} (${p.bed}) — ${p.startDate}${p.endDate ? ' to ' + p.endDate : ' (Active)'}`,
        qty: `${days} day${days === 1 ? '' : 's'}`,
        unitPrice: rate,
        amount
      };
    });

    // Deduplicate recorded services by serviceRecordId to prevent double billing
    // Distinguish Ordered / Cancelled (non-billable) vs Completed / Billable services
    const seenIds = new Set();
    const serviceLineItems = [];
    const nonBillableServices = [];
    let servicesTotal = 0;
    let consultationChargesTotal = 0;
    let diagnosticChargesTotal = 0;
    let procedureChargesTotal = 0;
    let otherChargesTotal = 0;

    (adm.recordedServices || []).forEach(s => {
      const key = s.serviceRecordId || `${s.category}|${s.description}|${s.date}`;
      if (seenIds.has(key)) return;
      seenIds.add(key);
      const qty = Math.max(1, parseInt(s.qty, 10) || 1);
      const unitPrice = parseFloat(s.unitPrice) || 0;
      const status = s.serviceStatus || 'Completed';
      const isBillable = status === 'Completed' || status === 'Billable';
      const amount = isBillable ? (qty * unitPrice) : 0;

      const entry = {
        serviceRecordId: key,
        patientId: s.patientId || adm.patientId,
        admissionId: s.admissionId || adm.id,
        code: s.code || '',
        category: s.category || 'Inpatient Service',
        description: s.description,
        qty: String(qty),
        unitPrice,
        amount,
        date: s.date || '',
        serviceDateTime: s.serviceDateTime || s.date || '',
        serviceStatus: status,
        isBillable
      };

      if (!isBillable) {
        nonBillableServices.push(entry);
        return;
      }

      servicesTotal += amount;
      const catLow = (entry.category || '').toLowerCase();
      if (catLow.includes('consult')) consultationChargesTotal += amount;
      else if (catLow.includes('lab') || catLow.includes('radiol') || catLow.includes('diag')) diagnosticChargesTotal += amount;
      else if (catLow.includes('proc') || catLow.includes('surg')) procedureChargesTotal += amount;
      else otherChargesTotal += amount;

      serviceLineItems.push(entry);
    });

    const totalCharges = bedChargesTotal + servicesTotal;
    const linkedInv = (state.invoices || []).find(i => i.admissionId === adm.id || i.id === adm.linkedInvoiceId);
    const paymentsRecorded = linkedInv ? (parseFloat(linkedInv.paidAmount) || 0) : (parseFloat(adm.depositPaid) || 0);
    const outstandingBalance = Math.max(0, totalCharges - paymentsRecorded);
    const paymentStatus = outstandingBalance <= 0.009 ? 'Paid' : (paymentsRecorded > 0 ? 'Partially Paid' : 'Unpaid');
    const activePeriod = bedPeriods.find(p => p.active) || bedPeriods[bedPeriods.length - 1];
    const currentDailyBedRate = activePeriod ? (parseFloat(activePeriod.dailyRate) || 180.00) : ((pricing.bedRates && pricing.bedRates[adm.wardCategory]) || 180.00);

    return {
      admissionId: adm.id,
      invoiceId: linkedInv ? linkedInv.id : (adm.linkedInvoiceId || `INV-DIS-${adm.id.replace('ADM-', '')}`),
      isFinalized: !!(linkedInv && linkedInv.isDischargeBill),
      patientId: adm.patientId,
      patientName: adm.patientName,
      medoraId: patient.medoraId || adm.medoraId || null,
      hospitalPatientId: patient.hospitalPatientId || adm.hospitalPatientId || adm.mrn || patient.mrn || adm.patientId,
      mrn: adm.mrn || patient.mrn || adm.patientId,
      assignedDoctor: adm.doctorName,
      ward: adm.ward,
      room: adm.room || 'Room 1',
      bed: adm.bed,
      currentDailyBedRate,
      admissionStatus: adm.status,
      dischargeStatus: getCanonicalDischargeStatus(adm),
      admissionDate: adm.admissionDate,
      dischargeDate: adm.actualDischargeDate || adm.dischargeDate || adm.proposedDischargeDate || 'Inpatient (Active)',
      totalStayDays: bedPeriods.reduce((s, p) => s + (Math.max(1, parseInt(p.billableDays, 10) || 1)), 0),
      bedPeriods,
      bedLineItems,
      serviceLineItems,
      nonBillableServices,
      allRecordedServices: [...serviceLineItems, ...nonBillableServices],
      allLineItems: [...bedLineItems, ...serviceLineItems],
      bedChargesTotal,
      consultationChargesTotal,
      diagnosticChargesTotal,
      procedureChargesTotal,
      otherChargesTotal,
      servicesTotal,
      totalCharges,
      paymentsRecorded,
      outstandingBalance,
      paymentStatus,
      policyNote: pricing.billingPolicyNote
    };
  }

  function syncAdmissionInvoice(admissionId, isDischargeBill = false) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) return null;
    const calc = calculateAdmissionBill(admissionId);
    if (!calc) return null;

    let inv = (state.invoices || []).find(i => i.admissionId === admissionId || i.id === adm.linkedInvoiceId);
    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (inv) {
      inv.totalAmount = calc.totalCharges;
      inv.paidAmount = calc.paymentsRecorded;
      inv.outstandingAmount = calc.outstandingBalance;
      inv.status = calc.paymentStatus;
      inv.isDischargeBill = inv.isDischargeBill || isDischargeBill;
      inv.billingType = inv.isDischargeBill
        ? `Consolidated Final Discharge Bill (${adm.id})`
        : `Inpatient Charges (${adm.id} — ${adm.ward})`;
      inv.lineItems = calc.allLineItems;
    } else {
      inv = {
        id: 'INV-2026-' + Math.floor(200 + Math.random() * 790),
        facilityId: state.activeFacilityId,
        billingCategory: 'Inpatient',
        admissionId: adm.id,
        isDischargeBill,
        patientId: adm.patientId,
        patientName: adm.patientName,
        mrn: calc.mrn,
        medoraId: calc.medoraId,
        billingType: isDischargeBill ? `Consolidated Final Discharge Bill (${adm.id})` : `Inpatient Admission Charges (${adm.id})`,
        dateIssued: `${todayStr} ${timeStr}`,
        invoiceDate: `${todayStr} ${timeStr}`,
        date: todayStr,
        paymentDate: calc.paymentsRecorded > 0 ? todayStr : 'Pending',
        paymentReference: calc.paymentsRecorded > 0 ? `PAY-${Date.now().toString().slice(-5)}` : 'Pending',
        totalAmount: calc.totalCharges,
        paidAmount: calc.paymentsRecorded,
        outstandingAmount: calc.outstandingBalance,
        status: calc.paymentStatus,
        paymentMethod: calc.paymentsRecorded > 0 ? 'Cash' : 'Pending Collection',
        recordedBy: `${state.receptionist.name} (${state.receptionist.staffId})`,
        cashier: `${state.receptionist.name} (${state.receptionist.staffId})`,
        lineItems: calc.allLineItems
      };
      state.invoices.unshift(inv);
      adm.linkedInvoiceId = inv.id;
    }
    return inv;
  }

  function addInpatientServiceCharge(admissionId, serviceCode, qty = 1, serviceStatus = 'Completed') {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    const pricing = getFacilityPricingCatalog();
    const srv = (pricing.inpatientServices || []).find(s => s.code === serviceCode);
    if (!srv) throw new Error('Selected service not found in administrator pricing catalog.');

    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (!Array.isArray(adm.recordedServices)) adm.recordedServices = [];

    // Prevent duplicate billing of identical active/completed service record on the same day
    const duplicateSameDay = adm.recordedServices.find(s => s.code === serviceCode && s.date === todayStr && s.serviceStatus !== 'Cancelled');
    if (duplicateSameDay) {
      throw new Error(`"${srv.description}" is already recorded on ${todayStr} for ${adm.id}. Duplicate billing is prevented.`);
    }

    const validStatuses = ['Ordered', 'Completed', 'Cancelled', 'Billable'];
    const cleanStatus = validStatuses.includes(serviceStatus) ? serviceStatus : 'Completed';
    const cleanQty = Math.max(1, parseInt(qty, 10) || 1);

    const record = {
      serviceRecordId: `SRV-${adm.id}-${Date.now().toString().slice(-4)}`,
      patientId: adm.patientId,
      admissionId: adm.id,
      code: srv.code,
      category: srv.category,
      description: srv.description,
      qty: cleanQty,
      unitPrice: srv.unitPrice, // Strictly from read-only admin catalog
      amount: (cleanStatus === 'Completed' || cleanStatus === 'Billable') ? (cleanQty * srv.unitPrice) : 0,
      date: todayStr,
      serviceDateTime: `${todayStr} ${timeStr}`,
      serviceStatus: cleanStatus
    };
    adm.recordedServices.push(record);
    const existingInv = (state.invoices || []).find(i => i.admissionId === admissionId || i.id === adm.linkedInvoiceId);
    syncAdmissionInvoice(admissionId, !!(existingInv && existingInv.isDischargeBill));
    addAuditLog('Inpatient Billing', 'Record Inpatient Service', `${adm.id} — ${srv.description} [${cleanStatus}]`, `Unit GHS ${srv.unitPrice.toFixed(2)} × ${cleanQty}`);
    save();
    return record;
  }

  function updateInpatientServiceStatus(admissionId, serviceRecordId, newStatus) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm || !Array.isArray(adm.recordedServices)) throw new Error('Admission or service record not found.');
    const rec = adm.recordedServices.find(s => s.serviceRecordId === serviceRecordId);
    if (!rec) throw new Error('Service record not found.');
    const validStatuses = ['Ordered', 'Completed', 'Cancelled', 'Billable'];
    if (!validStatuses.includes(newStatus)) throw new Error('Invalid service status.');
    rec.serviceStatus = newStatus;
    rec.amount = (newStatus === 'Completed' || newStatus === 'Billable') ? ((parseInt(rec.qty, 10) || 1) * (parseFloat(rec.unitPrice) || 0)) : 0;
    const existingInv = (state.invoices || []).find(i => i.admissionId === admissionId || i.id === adm.linkedInvoiceId);
    syncAdmissionInvoice(admissionId, !!(existingInv && existingInv.isDischargeBill));
    addAuditLog('Inpatient Billing', 'Update Service Billing Status', `${adm.id} — ${rec.serviceRecordId}`, `Status -> ${newStatus}`);
    save();
    return rec;
  }

  function generateFinalDischargeBill(admissionId) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    if (!adm.clinicalDischargeAuthorized) {
      throw new Error('Cannot generate final discharge bill: clinical discharge approval from the attending doctor is required first.');
    }
    const existingInv = (state.invoices || []).find(i => (i.admissionId === admissionId || i.id === adm.linkedInvoiceId) && i.isDischargeBill);
    if (existingInv) {
      const synced = syncAdmissionInvoice(admissionId, true);
      save();
      return { existing: true, invoice: synced, bill: calculateAdmissionBill(admissionId) };
    }
    const inv = syncAdmissionInvoice(admissionId, true);
    addAuditLog('Inpatient Billing', 'Generate Final Discharge Bill', `${inv.id} (${adm.id} — ${adm.patientName})`, `Consolidated Total: GHS ${inv.totalAmount.toFixed(2)}`);
    save();
    return { existing: false, invoice: inv, bill: calculateAdmissionBill(admissionId) };
  }

  function createAdmissionRequest(admData) {
    const newAdmId = 'ADM-2026-' + Math.floor(100 + Math.random() * 900);
    const pricing = getFacilityPricingCatalog();
    const todayStr = new Date().toISOString().split('T')[0];
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const admissionDateStr = (admData.admissionDateTime || '').trim() || `${todayStr} ${timeStr}`;

    // Verify bed is strictly Available (prevents double allocation!)
    let matchedWard = null;
    let matchedBed = null;
    (state.wardsData || []).forEach(w => {
      if (w.wardName === admData.ward || w.name === admData.ward) {
        const b = (w.beds || []).find(x => x.bed === admData.bed);
        if (b) {
          matchedWard = w;
          matchedBed = b;
        }
      }
    });

    if (!matchedBed) {
      throw new Error(`Selected bed ${admData.bed} could not be located in ${admData.ward}.`);
    }
    if (matchedBed.status !== 'Available') {
      throw new Error(`Bed ${admData.bed} is currently ${matchedBed.status} and cannot be allocated. Please select an Available bed.`);
    }

    const patient = (state.patients || []).find(p => p.id === admData.patientId) || {};
    const wardCategory = matchedBed.category || (matchedWard && matchedWard.category) || 'General Ward';
    const dailyRate = parseFloat(matchedBed.dailyRate) || (pricing.bedRates && pricing.bedRates[wardCategory]) || 180.00;
    const isEmer = (admData.type || '').toLowerCase().includes('emergency');

    const newAdm = {
      id: newAdmId,
      admissionRequestId: admData.admissionRequestId || null,
      sourceAppointmentId: admData.sourceAppointmentId || null,
      sourceEncounterId: admData.sourceEncounterId || null,
      clinicalReason: (admData.clinicalReason || '').trim() || '',
      patientId: admData.patientId,
      patientName: admData.patientName,
      mrn: patient.mrn || admData.mrn || admData.patientId,
      hospitalPatientId: patient.hospitalPatientId || patient.mrn || admData.mrn || admData.patientId,
      medoraId: patient.medoraId || admData.medoraId || null,
      isTemporary: !!patient.isTemporary || !!admData.isTemporary,
      tempPatientId: patient.tempPatientId || null,
      admissionDate: admissionDateStr,
      type: isEmer ? 'Emergency' : 'Planned',
      admissionCategory: isEmer ? 'Emergency' : 'Planned',
      doctorId: admData.doctorId || 'DOC-101',
      doctorName: admData.doctorName || 'Attending Physician',
      department: admData.department || 'General Medicine',
      ward: matchedWard.wardName || admData.ward,
      wardCategory,
      room: matchedBed.room || admData.room || 'Room 1',
      bed: matchedBed.bed,
      expectedDuration: admData.expectedDuration || '2–3 Days',
      guardian: (admData.guardian || '').trim() || (isEmer ? 'Not Available (Emergency Intake)' : 'On File'),
      careProgram: admData.careProgram || 'None',
      emergencyContactVerified: !!admData.emergencyContactVerified,
      notes: (admData.notes || '').trim(),
      status: 'Admitted',
      dischargeStatus: 'Pending Doctor Approval',
      clinicalDischargeAuthorized: false,
      dischargeCoordination: 'Active inpatient stay (Pending Doctor Approval for discharge)',
      bedOccupancyHistory: [
        {
          ward: matchedWard.wardName || admData.ward,
          category: wardCategory,
          bed: matchedBed.bed,
          dailyRate,
          startDate: admissionDateStr.split(' ')[0] || todayStr,
          endDate: null,
          billableDays: 1,
          active: true
        }
      ],
      transferHistory: [],
      recordedServices: (isEmer && !admData.sourceAppointmentId && !admData.sourceEncounterId) ? [
        { serviceRecordId: `SRV-${newAdmId}-1`, patientId: admData.patientId, admissionId: newAdmId, code: 'OPD-EMR-01', category: 'Consultation', description: 'Emergency Admission Assessment', qty: 1, unitPrice: 180.00, amount: 180.00, date: todayStr, serviceDateTime: `${todayStr} ${timeStr}`, serviceStatus: 'Completed' }
      ] : [],
      depositPaid: 0.00,
      facilityId: state.activeFacilityId
    };

    // Mark bed occupied
    matchedBed.status = 'Occupied';
    matchedBed.patientId = newAdm.patientId;
    matchedBed.patientName = newAdm.isTemporary ? `${newAdm.patientName} (${newAdm.mrn})` : newAdm.patientName;
    matchedBed.admissionId = newAdm.id;
    normalizeWards(state.wardsData);

    state.admissions.unshift(newAdm);
    syncAdmissionInvoice(newAdm.id, false);

    addAuditLog('Admissions & Beds', 'Create Admission & Allocate Bed', `${newAdm.id} (${newAdm.patientName})`, `${newAdm.type} · ${newAdm.ward} / ${newAdm.bed} (GHS ${dailyRate.toFixed(2)}/day)`);
    save();
    return newAdm;
  }

  function processAdmissionRequest(requestId, admData) {
    const req = (state.admissionRequests || []).find(r => r.id === requestId);
    if (!req) throw new Error('Doctor admission request not found.');
    if (req.status !== 'Pending') {
      throw new Error(`Admission request ${requestId} has already been processed (Status: ${req.status}).`);
    }

    const newAdm = createAdmissionRequest({
      ...admData,
      admissionRequestId: req.id,
      sourceAppointmentId: req.sourceAppointmentId || null,
      sourceEncounterId: req.sourceEncounterId || null,
      clinicalReason: req.clinicalReason,
      patientId: req.patientId,
      patientName: req.patientName,
      mrn: req.mrn,
      medoraId: req.medoraId,
      doctorId: admData.doctorId || req.requestingDoctorId,
      doctorName: admData.doctorName || req.requestingDoctorName,
      department: admData.department || req.department,
      type: admData.type || req.admissionType,
      expectedDuration: admData.expectedDuration || req.expectedDuration
    });

    req.status = 'Admitted';
    req.linkedAdmissionId = newAdm.id;
    req.processedAt = formatCurrentTimestamp();
    req.processedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
    req.assignedWard = newAdm.ward;
    req.assignedRoom = newAdm.room;
    req.assignedBed = newAdm.bed;

    addAuditLog('Admissions & Beds', 'Process Doctor Admission Request', `${req.id} → ${newAdm.id} (${req.patientName})`, `Bed ${newAdm.bed} in ${newAdm.ward} assigned; preserved original doctor request`);
    save();
    return { request: req, admission: newAdm };
  }

  function processTransferRequest(transferReqId, newWard, newRoom, newBed, transferDateTime = '', notes = '') {
    const req = (state.transferRequests || []).find(r => r.id === transferReqId);
    if (!req) throw new Error('Doctor transfer request not found.');
    if (req.status !== 'Pending') {
      throw new Error(`Transfer request ${transferReqId} is already ${req.status}. Duplicate transfer prevented.`);
    }

    const reasonText = notes ? `${req.transferReason} — ${notes}` : req.transferReason;
    transferBed(req.admissionId, newWard, newRoom, newBed, reasonText, transferDateTime);

    const adm = (state.admissions || []).find(a => a.id === req.admissionId);
    if (adm && Array.isArray(adm.transferHistory) && adm.transferHistory.length) {
      adm.transferHistory[0].transferRequestId = req.id;
      adm.transferHistory[0].requestedByDoctor = req.requestingDoctorName;
    }

    req.status = 'Completed';
    req.completedAt = (transferDateTime || '').trim() || formatCurrentTimestamp();
    req.completedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
    req.destinationWard = newWard;
    req.destinationRoom = newRoom;
    req.destinationBed = newBed;

    addAuditLog('Admissions & Beds', 'Process Doctor Transfer Request', `${req.id} (${req.admissionId} · ${req.patientName})`, `Transferred to ${newWard} / ${newBed}; Request Completed`);
    save();
    return { request: req, admission: adm };
  }

  function beginAdministrativeDischarge(admissionId) {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    const curStatus = getCanonicalDischargeStatus(adm);
    if (curStatus === 'Pending Doctor Approval' || !adm.clinicalDischargeAuthorized) {
      throw new Error('Cannot process discharge: doctor clinical discharge approval is required first. Receptionists cannot approve clinical discharge.');
    }
    if (curStatus === 'Discharged') {
      return { admission: adm, invoice: syncAdmissionInvoice(admissionId, true) };
    }
    if (curStatus === 'Discharge Approved') {
      adm.status = 'Administrative Processing';
      adm.dischargeStatus = 'Administrative Processing';
      adm.processingStartedAt = formatCurrentTimestamp();
      adm.processingStartedBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
      adm.dischargeCoordination = `Administrative discharge processing started by ${adm.processingStartedBy}`;
      addAuditLog('Admissions & Beds', 'Start Administrative Discharge Processing', `${adm.id} (${adm.patientName})`, 'Status → Administrative Processing');
    }
    const inv = syncAdmissionInvoice(admissionId, true);
    save();
    return { admission: adm, invoice: inv };
  }

  function transferBed(admissionId, newWard, newRoom, newBed, transferReason = '', transferDateTime = '') {
    const adm = state.admissions.find(a => a.id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    if (adm.status === 'Discharged') throw new Error('Cannot transfer a discharged patient.');

    // Validate destination bed is strictly Available (prevents double allocation!)
    let destWard = null;
    let destBed = null;
    (state.wardsData || []).forEach(w => {
      if (w.wardName === newWard || w.name === newWard) {
        const b = (w.beds || []).find(x => x.bed === newBed);
        if (b) {
          destWard = w;
          destBed = b;
        }
      }
    });

    if (!destBed) throw new Error(`Destination bed ${newBed} not found in ${newWard}.`);
    if (destBed.status !== 'Available') {
      throw new Error(`Destination bed ${newBed} is ${destBed.status}. Only Available beds can be allocated.`);
    }

    const oldWard = adm.ward;
    const oldBed = adm.bed;
    const todayStr = new Date().toISOString().split('T')[0];
    const nowStamp = (transferDateTime || '').trim() || formatCurrentTimestamp();

    // Update previous bed status to Cleaning (per hospital turnover process)
    (state.wardsData || []).forEach(w => {
      const b = (w.beds || []).find(x => x.bed === oldBed && (w.wardName === oldWard || w.name === oldWard));
      if (b) {
        b.status = 'Cleaning';
        b.patientId = null;
        b.patientName = '';
        b.admissionId = null;
        b.notes = `Vacated by transfer (${adm.id}) — awaiting housekeeping clearance`;
      }
    });

    // Occupy destination bed
    destBed.status = 'Occupied';
    destBed.patientId = adm.patientId;
    destBed.patientName = adm.isTemporary ? `${adm.patientName} (${adm.mrn})` : adm.patientName;
    destBed.admissionId = adm.id;
    normalizeWards(state.wardsData);

    // Close previous bed occupancy period & open new period with destination bed's configured daily rate
    const pricing = getFacilityPricingCatalog();
    const newCategory = destBed.category || (destWard && destWard.category) || 'General Ward';
    const newRate = parseFloat(destBed.dailyRate) || (pricing.bedRates && pricing.bedRates[newCategory]) || 180.00;

    if (!Array.isArray(adm.bedOccupancyHistory)) adm.bedOccupancyHistory = [];
    const activePeriod = adm.bedOccupancyHistory.find(p => p.active);
    if (activePeriod) {
      activePeriod.active = false;
      activePeriod.endDate = nowStamp.split(' ')[0] || todayStr;
      activePeriod.billableDays = Math.max(1, parseInt(activePeriod.billableDays, 10) || 1);
    }
    adm.bedOccupancyHistory.push({
      ward: destWard.wardName || newWard,
      category: newCategory,
      bed: destBed.bed,
      dailyRate: newRate,
      startDate: nowStamp.split(' ')[0] || todayStr,
      endDate: null,
      billableDays: 1,
      active: true
    });

    if (!Array.isArray(adm.transferHistory)) adm.transferHistory = [];
    adm.transferHistory.unshift({
      id: 'TRF-' + Math.floor(100 + Math.random() * 900),
      date: nowStamp,
      fromWard: oldWard,
      fromBed: oldBed,
      toWard: destWard.wardName || newWard,
      toBed: destBed.bed,
      reason: (transferReason || '').trim() || 'Administrative Ward / Room Transfer',
      recordedBy: `${state.receptionist.name} (${state.receptionist.staffId})`
    });

    adm.ward = destWard.wardName || newWard;
    adm.wardCategory = newCategory;
    adm.room = destBed.room || newRoom;
    adm.bed = destBed.bed;

    // Recalculate inpatient billing automatically
    syncAdmissionInvoice(adm.id, adm.status === 'Ready for Discharge');

    addAuditLog('Admissions & Beds', 'Patient Ward / Bed Transfer', `${adm.id} (${adm.patientName})`, `${oldWard} (${oldBed} → Cleaning) to ${adm.ward} (${adm.bed}, GHS ${newRate.toFixed(2)}/day)`);
    save();
    return true;
  }

  function completeAdministrativeDischarge(admissionId, dischargeDateTime = '') {
    const adm = (state.admissions || []).find(a => a.id === admissionId);
    if (!adm) throw new Error('Admission record not found.');
    if (!adm.clinicalDischargeAuthorized) {
      throw new Error('Administrative discharge blocked: an authorized clinical discharge decision from the attending physician is required first.');
    }
    if (adm.status === 'Discharged' || adm.dischargeStatus === 'Discharged') {
      throw new Error('This admission has already been discharged.');
    }

    const nowStamp = (dischargeDateTime || '').trim() || formatCurrentTimestamp();
    const staffLabel = `${state.receptionist.name} (${state.receptionist.staffId})`;
    adm.status = 'Discharged';
    adm.dischargeStatus = 'Discharged';
    adm.dischargeDate = nowStamp;
    adm.actualDischargeDate = nowStamp;
    adm.dischargedBy = staffLabel;
    adm.dischargeCoordination = `Administrative discharge completed by ${staffLabel} on ${nowStamp}`;

    // Close active bed occupancy period
    if (Array.isArray(adm.bedOccupancyHistory)) {
      adm.bedOccupancyHistory.forEach(p => {
        if (p.active) {
          p.active = false;
          p.endDate = nowStamp.split(' ')[0];
        }
      });
    }

    // Move bed to Cleaning turnover status
    (state.wardsData || []).forEach(w => {
      const b = (w.beds || []).find(x => x.bed === adm.bed && (w.wardName === adm.ward || w.name === adm.ward));
      if (b) {
        b.status = 'Cleaning';
        b.patientId = null;
        b.patientName = '';
        b.admissionId = null;
        b.notes = `Discharged (${adm.id}) — awaiting turnover cleaning`;
      }
    });
    normalizeWards(state.wardsData);

    // Finalize consolidated discharge bill (NEVER auto-marks unpaid invoices as Paid!)
    const inv = syncAdmissionInvoice(adm.id, true);

    addAuditLog('Admissions & Beds', 'Complete Administrative Discharge', `${adm.id} (${adm.patientName})`, `Discharged ${nowStamp} by ${staffLabel} · Bed ${adm.bed} → Cleaning · Invoice ${inv ? inv.id + ' (' + inv.status + ')' : ''}`);
    save();
    return { admission: adm, invoice: inv };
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

  // =========================================================================
  // OPD BILLING RULES, RECEPTION CASHIER SESSION & CENTRAL BILLING HANDOFF
  // =========================================================================
  function getFacilityBillingRules() {
    const pricing = getFacilityPricingCatalog();
    const defaults = {
      appointmentBookingFeeEnabled: false,
      registrationFeeAppliesToNewPatientsOnly: true,
      allowStandardAndFollowupTogether: false,
      allowPartialOpdPayments: true,
      opdQueuePolicy: {
        requirePaymentBeforeQueue: false,
        allowApprovedCredit: true,
        emergencyAlwaysExempt: true,
        policyNote: 'Emergency visits and approved credit accounts are always exempt; standard OPD queue payment timing follows configured hospital billing rules.'
      }
    };
    const merged = Object.assign({}, defaults, pricing.billingRules || {}, state.billingPolicyOverrides || {});
    return JSON.parse(JSON.stringify(merged));
  }

  function setFacilityBillingRuleForDemo(ruleKey, value) {
    const allowedKeys = ['appointmentBookingFeeEnabled', 'registrationFeeAppliesToNewPatientsOnly', 'allowStandardAndFollowupTogether', 'allowPartialOpdPayments'];
    if (!allowedKeys.includes(ruleKey)) return false;
    if (!state.billingPolicyOverrides) state.billingPolicyOverrides = {};
    state.billingPolicyOverrides[ruleKey] = !!value;
    save();
    return true;
  }

  function getReceptionCashierSession() {
    const pricing = getFacilityPricingCatalog();
    const cfg = pricing.receptionCashierConfig || {};
    const defCashier = cfg.defaultCashier || { name: 'Sarah Boateng', staffId: 'CSH-2026-004', role: 'Reception Cashier' };
    const defCounter = cfg.defaultCounter || 'Reception Counter 1 (OPD Front Desk)';
    const defShift = cfg.activeShift || {
      shiftId: 'SHF-2026-AM-01',
      label: 'SHF-2026-AM-01 (07:30 AM – 04:30 PM Morning Shift)',
      startedAt: `${new Date().toISOString().split('T')[0]} 07:30 AM`,
      status: 'Open'
    };

    const current = state.activeCashierSession || {};
    const cashierName = current.cashierName || defCashier.name;
    const cashierStaffId = current.cashierStaffId || defCashier.staffId;
    const cashierRole = current.cashierRole || defCashier.role;
    return {
      cashierName,
      cashierStaffId,
      cashierRole,
      cashierLabel: `${cashierName} (${cashierStaffId})`,
      counter: current.counter || defCounter,
      shiftId: current.shiftId || defShift.shiftId,
      shiftLabel: current.shiftLabel || defShift.label,
      shiftStatus: current.shiftStatus || defShift.status || 'Open',
      authorizedCashiers: cfg.authorizedCashiers || [defCashier],
      paymentCounters: cfg.paymentCounters || [defCounter]
    };
  }

  function setReceptionCashierSession(updates = {}) {
    const cur = getReceptionCashierSession();
    const pricing = getFacilityPricingCatalog();
    const cfg = pricing.receptionCashierConfig || {};
    const cashiers = cfg.authorizedCashiers || [];
    let matched = null;
    if (updates.cashierStaffId) {
      matched = cashiers.find(c => c.staffId === updates.cashierStaffId);
    } else if (updates.cashierName) {
      matched = cashiers.find(c => c.name === updates.cashierName);
    }
    state.activeCashierSession = {
      cashierName: matched ? matched.name : (updates.cashierName || cur.cashierName),
      cashierStaffId: matched ? matched.staffId : (updates.cashierStaffId || cur.cashierStaffId),
      cashierRole: matched ? matched.role : (updates.cashierRole || cur.cashierRole),
      counter: updates.counter || cur.counter,
      shiftId: updates.shiftId || cur.shiftId,
      shiftLabel: updates.shiftLabel || cur.shiftLabel,
      shiftStatus: updates.shiftStatus || cur.shiftStatus
    };
    save();
    return getReceptionCashierSession();
  }

  function getConfiguredConsultationService(consultationType = 'In-person Consultation', department = 'General Medicine') {
    const pricing = getFacilityPricingCatalog();
    const services = pricing.outpatientServices || [];
    const typeLow = (consultationType || '').toLowerCase();
    const deptLow = (department || '').toLowerCase();

    if (typeLow.includes('follow-up') || typeLow.includes('follow up')) {
      return services.find(s => s.code === 'OPD-FUP-01') || { code: 'OPD-FUP-01', category: 'Follow-up Consultation Fee', description: 'Follow-up Outpatient Consultation', unitPrice: 80.00 };
    }
    if (typeLow.includes('tele')) {
      return services.find(s => s.code === 'OPD-TEL-01') || { code: 'OPD-TEL-01', category: 'OPD Consultation Fee', description: 'Teleconsultation Session', unitPrice: 120.00 };
    }
    if (typeLow.includes('emergency') || deptLow.includes('emergency')) {
      return services.find(s => s.code === 'OPD-EMR-01') || { code: 'OPD-EMR-01', category: 'OPD Consultation Fee', description: 'Emergency Triage Assessment', unitPrice: 180.00 };
    }
    const isSpecialistDept = deptLow.includes('cardio') || deptLow.includes('ortho') || deptLow.includes('neuro') || deptLow.includes('pedi');
    if (isSpecialistDept) {
      return services.find(s => s.code === 'OPD-CON-02') || { code: 'OPD-CON-02', category: 'OPD Consultation Fee', description: 'Specialist Doctor Consultation', unitPrice: 250.00 };
    }
    return services.find(s => s.code === 'OPD-CON-01') || { code: 'OPD-CON-01', category: 'OPD Consultation Fee', description: 'General Doctor Consultation', unitPrice: 150.00 };
  }

  function resolveApplicableOpdCharges({ patient = {}, record = {}, sourceKind = 'appointment' } = {}) {
    const pricing = getFacilityPricingCatalog();
    const services = pricing.outpatientServices || [];
    const rules = getFacilityBillingRules();
    const consultationType = sourceKind === 'walkin'
      ? (record.priority === 'Emergency' ? 'Emergency Walk-in Consultation' : 'In-person Consultation (Walk-in)')
      : (record.type || 'In-person Consultation');
    const typeLow = consultationType.toLowerCase();
    const isFollowup = typeLow.includes('follow-up') || typeLow.includes('follow up');

    const applicableCharges = [];
    const addedCodes = new Set();

    function pushSrv(srv, chargeCategory) {
      if (!srv || addedCodes.has(srv.code)) return;
      addedCodes.add(srv.code);
      applicableCharges.push({
        code: srv.code,
        category: chargeCategory || srv.category,
        description: srv.description,
        qty: 1,
        unitPrice: parseFloat(srv.unitPrice) || 0,
        amount: parseFloat(srv.unitPrice) || 0
      });
    }

    // 1. Follow-up Consultation Fee OR Standard OPD Consultation Fee (mutually exclusive unless policy explicitly permits both)
    if (isFollowup) {
      const fupSrv = services.find(s => s.code === 'OPD-FUP-01') || { code: 'OPD-FUP-01', category: 'Follow-up Consultation Fee', description: 'Follow-up Outpatient Consultation', unitPrice: 80.00 };
      pushSrv(fupSrv, 'Follow-up Consultation Fee');
      if (rules.allowStandardAndFollowupTogether) {
        const stdSrv = getConfiguredConsultationService('In-person Consultation', record.department);
        pushSrv(stdSrv, 'OPD Consultation Fee');
      }
    } else {
      const consultSrv = getConfiguredConsultationService(consultationType, record.department);
      pushSrv(consultSrv, 'OPD Consultation Fee');
    }

    // 2. Appointment Booking Fee — ONLY when configured/enabled by hospital AND scheduled appointment (not walk-in)
    if (sourceKind === 'appointment' && rules.appointmentBookingFeeEnabled === true) {
      const bkgSrv = services.find(s => s.code === 'OPD-BKG-01') || { code: 'OPD-BKG-01', category: 'Appointment Booking Fee', description: 'Hospital Appointment Booking Fee', unitPrice: 25.00 };
      pushSrv(bkgSrv, 'Appointment Booking Fee');
    }

    // 3. Registration Fee — ONLY when patient is a new non-anonymous/non-temporary registration and registration fee has not already been billed
    const hasExistingRegInv = patient && patient.id && (state.invoices || []).some(i =>
      i.patientId === patient.id &&
      (i.chargeKey === `REG:${patient.id}` || (Array.isArray(i.lineItems) && i.lineItems.some(l => l.code === 'OPD-REG-01')))
    );
    const isRegEligible = !!(
      patient &&
      patient.isNewRegistration === true &&
      !patient.registrationFeeBilled &&
      !hasExistingRegInv &&
      !patient.isTemporary &&
      patient.regType !== 'Anonymous'
    );
    if (isRegEligible) {
      const regSrv = services.find(s => s.code === 'OPD-REG-01') || { code: 'OPD-REG-01', category: 'Registration Fee', description: 'New Patient Registration Fee', unitPrice: 50.00 };
      pushSrv(regSrv, 'Registration Fee');
    }

    const totalPayable = applicableCharges.reduce((sum, c) => sum + c.amount, 0);
    return {
      applicableCharges,
      serviceCodes: applicableCharges.map(c => c.code),
      totalPayable,
      includesFollowup: addedCodes.has('OPD-FUP-01'),
      includesStandardConsultation: addedCodes.has('OPD-CON-01') || addedCodes.has('OPD-CON-02') || addedCodes.has('OPD-TEL-01') || addedCodes.has('OPD-EMR-01'),
      includesBookingFee: addedCodes.has('OPD-BKG-01'),
      includesRegistrationFee: addedCodes.has('OPD-REG-01')
    };
  }

  function getQueueBillingEligibility(record = {}, paymentStatus = 'Pending', patient = {}) {
    const rules = getFacilityBillingRules();
    const isEmergency = (record.priority === 'Emergency') || ((record.type || '').toLowerCase().includes('emergency'));
    const hasCredit = !!(patient && (patient.creditApproved || (patient.insurance && patient.insurance.provider && !patient.insurance.provider.toLowerCase().includes('self-pay') && !patient.insurance.provider.toLowerCase().includes('unspecified'))));

    if (paymentStatus === 'Paid') {
      return { eligible: true, code: 'CLEARED_PAID', label: 'Cleared — Paid' };
    }
    if (isEmergency && rules.opdQueuePolicy && rules.opdQueuePolicy.emergencyAlwaysExempt) {
      return { eligible: true, code: 'EXEMPT_EMERGENCY', label: 'Exempt — Emergency Priority' };
    }
    if (paymentStatus === 'Partially Paid' && rules.allowPartialOpdPayments) {
      return { eligible: true, code: 'ELIGIBLE_PARTIAL', label: 'Eligible — Partially Paid' };
    }
    if (hasCredit && rules.opdQueuePolicy && rules.opdQueuePolicy.allowApprovedCredit) {
      return { eligible: true, code: 'EXEMPT_CREDIT', label: 'Eligible — Approved Credit / Insured' };
    }
    if (rules.opdQueuePolicy && rules.opdQueuePolicy.requirePaymentBeforeQueue) {
      return { eligible: false, code: 'HOLD_UNPAID', label: 'Payment Required Before Queue' };
    }
    return { eligible: true, code: 'PENDING_ALLOWED', label: 'Payment Pending (Policy Permitted)' };
  }

  function autoGenerateRegistrationCharge(patientId) {
    const patient = (state.patients || []).find(p => p.id === patientId);
    if (!patient) return null;
    if (patient.isTemporary || patient.regType === 'Anonymous') return null;

    const chargeKey = `REG:${patient.id}`;
    const existing = (state.invoices || []).find(i =>
      i.patientId === patient.id &&
      (i.chargeKey === chargeKey || (Array.isArray(i.lineItems) && i.lineItems.some(l => l.code === 'OPD-REG-01')))
    );
    if (existing) {
      patient.registrationFeeBilled = true;
      return { existing: true, invoice: existing };
    }

    const inv = generateInvoice({
      billingCategory: 'Outpatient',
      chargeKey,
      serviceDepartment: 'Registration Desk',
      consultationType: 'New Patient Registration',
      patientId: patient.id,
      patientName: patient.name,
      mrn: patient.mrn,
      billingType: 'Registration Fee — New Patient Registration',
      serviceCodes: ['OPD-REG-01'],
      paidImmediate: false,
      autoGenerated: true
    });
    patient.registrationFeeBilled = true;
    patient.registrationInvoiceId = inv.id;
    return { existing: false, invoice: inv };
  }

  function autoGenerateConsultationCharge(apptOrWalkinId) {
    const info = getConsultationBillingInfo(apptOrWalkinId);
    if (!info) return null;
    if (info.record && (info.record.status === 'Cancelled' || info.record.status === 'Missed')) return null;
    if (info.invoice) {
      return { existing: true, invoice: info.invoice, info };
    }
    return generateConsultationBill(apptOrWalkinId, { paidImmediate: false, autoGenerated: true });
  }

  function ensureAutoGeneratedOpdCharges() {
    let createdCount = 0;
    const appts = getFacilityAppointments();
    appts.forEach(a => {
      if (a.status === 'Cancelled' || a.status === 'Missed') return;
      const res = autoGenerateConsultationCharge(a.id);
      if (res && !res.existing) createdCount++;
    });
    const walkins = getFacilityWalkins();
    walkins.forEach(w => {
      if (w.status === 'Cancelled' || w.status === 'No Show') return;
      const res = autoGenerateConsultationCharge(w.id);
      if (res && !res.existing) createdCount++;
    });
    const patients = getFacilityPatients();
    patients.forEach(p => {
      if (p.isNewRegistration && !p.registrationFeeBilled && !p.isTemporary && p.regType !== 'Anonymous') {
        const res = autoGenerateRegistrationCharge(p.id);
        if (res && !res.existing) createdCount++;
      }
    });
    if (createdCount > 0) save();
    return createdCount;
  }

  function getConsultationBillingInfo(apptOrWalkinId) {
    if (!apptOrWalkinId) return null;
    let sourceKind = 'appointment';
    let record = (state.appointments || []).find(a => a.id === apptOrWalkinId || (a.encounterId && a.encounterId === apptOrWalkinId));
    if (!record) {
      sourceKind = 'walkin';
      record = (state.walkins || []).find(w => w.id === apptOrWalkinId || (w.encounterId && w.encounterId === apptOrWalkinId));
    }
    if (!record) return null;

    const patient = (state.patients || []).find(p => p.id === record.patientId || p.mrn === record.mrn) || {};
    const consultationType = sourceKind === 'walkin'
      ? (record.priority === 'Emergency' ? 'Emergency Walk-in Consultation' : 'In-person Consultation (Walk-in)')
      : (record.type || 'In-person Consultation');
    const configuredService = getConfiguredConsultationService(consultationType, record.department);
    const resolved = resolveApplicableOpdCharges({ patient, record, sourceKind });
    const encounterId = record.encounterId || `ENC-${record.id}`;
    const chargeKey = `${sourceKind === 'walkin' ? 'WLK' : 'APT'}:${record.id}`;

    const inv = (state.invoices || []).find(i =>
      (i.billingCategory || 'Outpatient') === 'Outpatient' && (
        (i.chargeKey && i.chargeKey === chargeKey) ||
        (record.linkedInvoiceId && i.id === record.linkedInvoiceId) ||
        (i.appointmentId && i.appointmentId === record.id) ||
        (encounterId && i.encounterId && i.encounterId === encounterId)
      )
    ) || null;

    const applicableCharges = (inv && Array.isArray(inv.lineItems) && inv.lineItems.length) ? inv.lineItems : resolved.applicableCharges;
    const totalAmount = inv ? (parseFloat(inv.totalAmount) || 0) : resolved.totalPayable;
    const paidAmount = inv ? (parseFloat(inv.paidAmount) || 0) : 0;
    const outstandingBalance = inv ? Math.max(0, parseFloat((totalAmount - paidAmount).toFixed(2))) : resolved.totalPayable;
    const rawStatus = inv ? inv.status : 'Pending';
    const paymentStatus = rawStatus === 'Paid' ? 'Paid' : (rawStatus === 'Partially Paid' ? 'Partially Paid' : 'Pending');
    const queueEligibility = getQueueBillingEligibility(record, paymentStatus, patient);

    return {
      found: true,
      sourceKind,
      recordId: record.id,
      chargeKey,
      record,
      patient,
      patientId: record.patientId,
      patientName: record.patientName || patient.name,
      mrn: record.mrn || patient.mrn || record.patientId,
      hospitalPatientId: patient.hospitalPatientId || record.mrn || patient.mrn || record.patientId,
      medoraId: patient.medoraId || null,
      encounterId,
      doctorId: record.doctorId || null,
      doctorName: record.doctorName || 'Attending Physician',
      department: record.department || 'General Medicine',
      consultationType,
      appointmentDateTime: sourceKind === 'walkin' ? `${new Date().toISOString().split('T')[0]} ${record.arrivalTime || ''}`.trim() : `${record.date || ''} ${record.time || ''}`.trim(),
      configuredService,
      applicableCharges,
      consultationFee: configuredService.unitPrice,
      invoice: inv,
      invoiceId: inv ? inv.id : null,
      receiptNumber: inv ? (inv.receiptNumber || null) : null,
      totalAmount,
      paidAmount,
      outstandingBalance,
      paymentStatus,
      queueEligibility,
      failedAttemptsCount: inv && Array.isArray(inv.paymentAttempts) ? inv.paymentAttempts.filter(a => a.status === 'Failed').length : 0,
      doctorPortalBillingSnapshot: {
        appointmentId: record.id,
        encounterId,
        consultationFee: configuredService.unitPrice,
        totalPayable: totalAmount,
        invoiceReference: inv ? inv.id : null,
        receiptNumber: inv ? (inv.receiptNumber || null) : null,
        paymentStatus,
        queueEligibility: queueEligibility.label,
        readOnlyForDoctor: true
      }
    };
  }

  function generateConsultationBill(apptOrWalkinId, options = {}) {
    const info = getConsultationBillingInfo(apptOrWalkinId);
    if (!info) throw new Error('Outpatient consultation record not found.');

    // Duplicate prevention: return existing invoice instead of creating another charge
    if (info.invoice) {
      return { existing: true, invoice: info.invoice, info };
    }

    const extraCodes = Array.isArray(options.extraServiceCodes) ? options.extraServiceCodes : [];
    const baseCodes = info.applicableCharges.map(c => c.code).filter(Boolean);
    const serviceCodes = [...baseCodes, ...extraCodes];
    const chargeLabels = info.applicableCharges.map(c => c.category || c.description).join(' + ');

    const newInv = generateInvoice({
      billingCategory: 'Outpatient',
      chargeKey: info.chargeKey,
      appointmentId: info.recordId,
      encounterId: info.encounterId,
      doctorId: info.doctorId,
      doctorName: info.doctorName,
      serviceDepartment: info.department,
      consultationType: info.consultationType,
      patientId: info.patientId,
      patientName: info.patientName,
      mrn: info.mrn,
      billingType: `${chargeLabels} — ${info.department}`,
      serviceCodes,
      paymentMethod: options.paymentMethod || 'Cash',
      paidImmediate: !!options.paidImmediate,
      autoGenerated: !!options.autoGenerated
    });

    // If registration fee was included in this invoice, mark patient registrationFeeBilled = true
    if (serviceCodes.includes('OPD-REG-01') && info.patient && info.patient.id) {
      const pRef = (state.patients || []).find(p => p.id === info.patient.id);
      if (pRef) pRef.registrationFeeBilled = true;
    }

    info.record.linkedInvoiceId = newInv.id;
    info.record.encounterId = info.encounterId;
    info.record.billingStatus = newInv.status === 'Unpaid' ? 'Pending' : newInv.status;
    info.record.paymentStatus = info.record.billingStatus;
    info.record.doctorPortalBillingSnapshot = getConsultationBillingInfo(apptOrWalkinId).doctorPortalBillingSnapshot;

    // Update any matching active queue entry in-place (never duplicate queue entries)
    const matchingQ = (state.queue || []).find(q =>
      (q.appointmentId && q.appointmentId === info.recordId) ||
      (q.patientId === info.patientId && q.doctorId === info.doctorId && q.status !== 'Completed')
    );
    if (matchingQ) {
      const updatedInfo = getConsultationBillingInfo(apptOrWalkinId);
      matchingQ.invoiceId = newInv.id;
      matchingQ.paymentStatus = updatedInfo.paymentStatus;
      matchingQ.queueBillingEligibility = updatedInfo.queueEligibility.label;
      matchingQ.doctorPortalBillingSnapshot = updatedInfo.doctorPortalBillingSnapshot;
    }

    save();
    return { existing: false, invoice: newInv, info: getConsultationBillingInfo(apptOrWalkinId) };
  }

  function getFacilityPaymentHistory(billingTypeFilter = 'All') {
    const invs = getFacilityInvoices();
    const txns = [];
    invs.forEach(inv => {
      const catCode = inv.billingCategory === 'Inpatient' ? 'IPD' : 'OPD';
      if (billingTypeFilter === 'OPD' && catCode !== 'OPD') return;
      if (billingTypeFilter === 'IPD' && catCode !== 'IPD') return;

      if (Array.isArray(inv.paymentHistory) && inv.paymentHistory.length > 0) {
        inv.paymentHistory.forEach(ph => {
          txns.push({
            paymentReference: ph.reference || inv.paymentReference || 'PAY-RECORDED',
            receiptNumber: ph.receiptNumber || inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`,
            invoiceId: inv.id,
            patientId: inv.patientId,
            patientName: inv.patientName,
            mrn: inv.mrn,
            billingCategory: inv.billingCategory || 'Outpatient',
            billingTypeCode: catCode,
            billingType: inv.billingType,
            serviceDepartment: ph.serviceDepartment || inv.serviceDepartment || 'General Medicine',
            collectingCounter: ph.collectingCounter || inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)',
            shiftId: ph.shiftId || inv.shiftId || 'SHF-2026-AM-01',
            amount: parseFloat(ph.amount) || 0,
            totalInvoiceAmount: parseFloat(inv.totalAmount) || 0,
            outstandingAmount: parseFloat(inv.outstandingAmount) || 0,
            date: ph.date || inv.paymentDate || inv.date,
            method: ph.method || inv.paymentMethod || 'Cash',
            recordedBy: ph.recordedBy || inv.recordedBy || inv.cashier || 'Sarah Boateng (CSH-2026-004)',
            status: inv.status,
            txnStatus: ph.status || 'Confirmed',
            admissionId: inv.admissionId || null,
            appointmentId: inv.appointmentId || null,
            facilityId: inv.facilityId
          });
        });
      } else if ((parseFloat(inv.paidAmount) || 0) > 0) {
        txns.push({
          paymentReference: inv.paymentReference || 'PAY-RECORDED',
          receiptNumber: inv.receiptNumber || `REC-${inv.id.replace('INV-', '')}`,
          invoiceId: inv.id,
          patientId: inv.patientId,
          patientName: inv.patientName,
          mrn: inv.mrn,
          billingCategory: inv.billingCategory || 'Outpatient',
          billingTypeCode: catCode,
          billingType: inv.billingType,
          serviceDepartment: inv.serviceDepartment || 'General Medicine',
          collectingCounter: inv.collectingCounter || 'Reception Counter 1 (OPD Front Desk)',
          shiftId: inv.shiftId || 'SHF-2026-AM-01',
          amount: parseFloat(inv.paidAmount) || 0,
          totalInvoiceAmount: parseFloat(inv.totalAmount) || 0,
          outstandingAmount: parseFloat(inv.outstandingAmount) || 0,
          date: inv.paymentDate || inv.date,
          method: inv.paymentMethod || 'Cash',
          recordedBy: inv.recordedBy || inv.cashier || 'Sarah Boateng (CSH-2026-004)',
          status: inv.status,
          txnStatus: 'Confirmed',
          admissionId: inv.admissionId || null,
          appointmentId: inv.appointmentId || null,
          facilityId: inv.facilityId
        });
      }
    });
    return txns;
  }

  function ensureCentralBillingState() {
    if (!state.centralBilling || typeof state.centralBilling !== 'object') {
      state.centralBilling = {
        patientLedger: [],
        receiptHistory: [],
        failedPayments: [],
        handoffLog: []
      };
    }
    if (!Array.isArray(state.centralBilling.patientLedger)) state.centralBilling.patientLedger = [];
    if (!Array.isArray(state.centralBilling.receiptHistory)) state.centralBilling.receiptHistory = [];
    if (!Array.isArray(state.centralBilling.failedPayments)) state.centralBilling.failedPayments = [];
    if (!Array.isArray(state.centralBilling.handoffLog)) state.centralBilling.handoffLog = [];
    return state.centralBilling;
  }

  function syncPaymentToCentralBilling(inv, txn) {
    const cb = ensureCentralBillingState();
    const ledgerId = `LDG-${inv.id}-${txn.reference}`;
    if (!cb.patientLedger.some(l => l.ledgerId === ledgerId)) {
      cb.patientLedger.unshift({
        ledgerId,
        facilityId: inv.facilityId || state.activeFacilityId,
        patientId: inv.patientId,
        patientName: inv.patientName,
        mrn: inv.mrn,
        invoiceId: inv.id,
        billingTypeCode: inv.billingCategory === 'Inpatient' ? 'IPD' : 'OPD',
        paymentReference: txn.reference,
        receiptNumber: txn.receiptNumber,
        serviceDepartment: txn.serviceDepartment,
        collectingCounter: txn.collectingCounter,
        cashier: txn.recordedBy,
        shiftId: txn.shiftId,
        debit: 0,
        credit: txn.amount,
        balanceAfter: inv.outstandingAmount,
        timestamp: txn.date
      });
    }
    if (!cb.receiptHistory.some(r => r.receiptNumber === txn.receiptNumber)) {
      cb.receiptHistory.unshift({
        receiptNumber: txn.receiptNumber,
        paymentReference: txn.reference,
        invoiceId: inv.id,
        facilityId: inv.facilityId || state.activeFacilityId,
        patientId: inv.patientId,
        patientName: inv.patientName,
        mrn: inv.mrn,
        billingTypeCode: inv.billingCategory === 'Inpatient' ? 'IPD' : 'OPD',
        amount: txn.amount,
        method: txn.method,
        serviceDepartment: txn.serviceDepartment,
        collectingCounter: txn.collectingCounter,
        cashier: txn.recordedBy,
        shiftId: txn.shiftId,
        issuedAt: txn.date
      });
    }
    cb.handoffLog.unshift({
      id: `HND-${Date.now().toString().slice(-5)}`,
      invoiceId: inv.id,
      paymentReference: txn.reference,
      receiptNumber: txn.receiptNumber,
      serviceDepartment: txn.serviceDepartment,
      collectingCounter: txn.collectingCounter,
      cashier: txn.recordedBy,
      shiftId: txn.shiftId,
      syncedModules: ['Central Patient Ledger', 'Invoice Management', 'Payment History', 'Receipt History', 'Billing Dashboard', 'Department-wise Collections', 'Reception Counter Collections', 'Cashier Shift Records', 'Outstanding Payments', 'Audit Logs'],
      timestamp: txn.date
    });
  }

  function getCentralBillingSnapshot() {
    const cb = ensureCentralBillingState();
    const invs = getFacilityInvoices();
    const txns = getFacilityPaymentHistory('All');
    const facId = state.activeFacilityId;

    // Department-wise Collections (keyed strictly by original serviceDepartment)
    const deptMap = {};
    // Reception Counter Collections (keyed strictly by actual collectingCounter)
    const counterMap = {};
    // Cashier Shift Records
    const shiftMap = {};

    txns.forEach(t => {
      const dept = t.serviceDepartment || 'General Medicine';
      if (!deptMap[dept]) deptMap[dept] = { department: dept, opdAmount: 0, ipdAmount: 0, totalAmount: 0, txnCount: 0 };
      deptMap[dept].totalAmount = parseFloat((deptMap[dept].totalAmount + t.amount).toFixed(2));
      if (t.billingTypeCode === 'OPD') deptMap[dept].opdAmount = parseFloat((deptMap[dept].opdAmount + t.amount).toFixed(2));
      else deptMap[dept].ipdAmount = parseFloat((deptMap[dept].ipdAmount + t.amount).toFixed(2));
      deptMap[dept].txnCount++;

      const ctr = t.collectingCounter || 'Reception Counter 1 (OPD Front Desk)';
      if (!counterMap[ctr]) counterMap[ctr] = { counter: ctr, totalAmount: 0, txnCount: 0, methods: {} };
      counterMap[ctr].totalAmount = parseFloat((counterMap[ctr].totalAmount + t.amount).toFixed(2));
      counterMap[ctr].txnCount++;
      counterMap[ctr].methods[t.method] = parseFloat(((counterMap[ctr].methods[t.method] || 0) + t.amount).toFixed(2));

      const sKey = `${t.shiftId || 'SHF-2026-AM-01'}|${t.recordedBy}|${ctr}`;
      if (!shiftMap[sKey]) {
        shiftMap[sKey] = { shiftId: t.shiftId || 'SHF-2026-AM-01', cashier: t.recordedBy, counter: ctr, totalCollected: 0, txnCount: 0, failedCount: 0 };
      }
      shiftMap[sKey].totalCollected = parseFloat((shiftMap[sKey].totalCollected + t.amount).toFixed(2));
      shiftMap[sKey].txnCount++;
    });

    const failedList = cb.failedPayments.filter(f => !f.facilityId || f.facilityId === facId);
    failedList.forEach(f => {
      const sKey = `${f.shiftId || 'SHF-2026-AM-01'}|${f.cashier}|${f.collectingCounter}`;
      if (!shiftMap[sKey]) {
        shiftMap[sKey] = { shiftId: f.shiftId || 'SHF-2026-AM-01', cashier: f.cashier, counter: f.collectingCounter, totalCollected: 0, txnCount: 0, failedCount: 0 };
      }
      shiftMap[sKey].failedCount++;
    });

    const totalBilled = invs.reduce((s, i) => s + (parseFloat(i.totalAmount) || 0), 0);
    const totalCollected = invs.reduce((s, i) => s + (parseFloat(i.paidAmount) || 0), 0);
    const totalOutstanding = invs.reduce((s, i) => s + Math.max(0, (parseFloat(i.totalAmount) || 0) - (parseFloat(i.paidAmount) || 0)), 0);
    const opdCollected = txns.filter(t => t.billingTypeCode === 'OPD').reduce((s, t) => s + t.amount, 0);
    const ipdCollected = txns.filter(t => t.billingTypeCode === 'IPD').reduce((s, t) => s + t.amount, 0);

    // Unified Patient Ledger & Receipt History (combining seeded paid invoices + live handoff records)
    const ledgerSeen = new Set();
    const patientLedger = [];
    cb.patientLedger.filter(l => !l.facilityId || l.facilityId === facId).forEach(l => {
      ledgerSeen.add(l.paymentReference);
      patientLedger.push(l);
    });
    txns.forEach(t => {
      if (!ledgerSeen.has(t.paymentReference)) {
        ledgerSeen.add(t.paymentReference);
        patientLedger.push({
          ledgerId: `LDG-${t.invoiceId}-${t.paymentReference}`,
          facilityId: facId,
          patientId: t.patientId,
          patientName: t.patientName,
          mrn: t.mrn,
          invoiceId: t.invoiceId,
          billingTypeCode: t.billingTypeCode,
          paymentReference: t.paymentReference,
          receiptNumber: t.receiptNumber,
          serviceDepartment: t.serviceDepartment,
          collectingCounter: t.collectingCounter,
          cashier: t.recordedBy,
          shiftId: t.shiftId,
          debit: 0,
          credit: t.amount,
          balanceAfter: t.outstandingAmount,
          timestamp: t.date
        });
      }
    });

    const receiptSeen = new Set();
    const receiptHistory = [];
    cb.receiptHistory.filter(r => !r.facilityId || r.facilityId === facId).forEach(r => {
      receiptSeen.add(r.receiptNumber);
      receiptHistory.push(r);
    });
    txns.forEach(t => {
      if (!receiptSeen.has(t.receiptNumber)) {
        receiptSeen.add(t.receiptNumber);
        receiptHistory.push({
          receiptNumber: t.receiptNumber,
          paymentReference: t.paymentReference,
          invoiceId: t.invoiceId,
          facilityId: facId,
          patientId: t.patientId,
          patientName: t.patientName,
          mrn: t.mrn,
          billingTypeCode: t.billingTypeCode,
          amount: t.amount,
          method: t.method,
          serviceDepartment: t.serviceDepartment,
          collectingCounter: t.collectingCounter,
          cashier: t.recordedBy,
          shiftId: t.shiftId,
          issuedAt: t.date
        });
      }
    });

    const outstandingInvoices = invs.filter(i => ((parseFloat(i.totalAmount) || 0) - (parseFloat(i.paidAmount) || 0)) > 0.009);

    return {
      facilityId: facId,
      billingDashboard: {
        totalBilled: parseFloat(totalBilled.toFixed(2)),
        totalCollected: parseFloat(totalCollected.toFixed(2)),
        totalOutstanding: parseFloat(totalOutstanding.toFixed(2)),
        opdCollected: parseFloat(opdCollected.toFixed(2)),
        ipdCollected: parseFloat(ipdCollected.toFixed(2)),
        invoiceCount: invs.length,
        outstandingCount: outstandingInvoices.length,
        receiptCount: receiptHistory.length,
        failedPaymentCount: failedList.length
      },
      patientLedger,
      invoiceManagement: invs,
      paymentHistory: txns,
      receiptHistory,
      departmentCollections: Object.values(deptMap),
      counterCollections: Object.values(counterMap),
      cashierShifts: Object.values(shiftMap),
      outstandingPayments: outstandingInvoices,
      failedPayments: failedList,
      auditLogs: getFacilityAuditLogs().filter(a => (a.module || '').toLowerCase().includes('billing') || (a.module || '').toLowerCase().includes('payment')),
      handoffLog: cb.handoffLog
    };
  }

  // Billing & Invoices (Read-only admin pricing, no unconfirmed discount/refund/tax rules)
  function generateInvoice(invData) {
    // Prevent duplicate outpatient invoice for the same chargeKey / appointment / encounter
    if ((invData.billingCategory || 'Outpatient') === 'Outpatient') {
      const existing = (state.invoices || []).find(i =>
        (i.billingCategory || 'Outpatient') === 'Outpatient' &&
        ((invData.chargeKey && i.chargeKey === invData.chargeKey) ||
         (invData.appointmentId && i.appointmentId === invData.appointmentId) ||
         (invData.encounterId && i.encounterId === invData.encounterId))
      );
      if (existing) return existing;
    }

    const pricing = getFacilityPricingCatalog();
    let lineItems = [];
    let finalAmount = 0;

    if (Array.isArray(invData.serviceCodes) && invData.serviceCodes.length > 0) {
      const catalog = [...(pricing.outpatientServices || []), ...(pricing.inpatientServices || [])];
      const seen = new Set();
      invData.serviceCodes.forEach(code => {
        if (seen.has(code)) return; // Prevent duplicate billing of same service
        seen.add(code);
        const srv = catalog.find(s => s.code === code);
        if (srv) {
          lineItems.push({
            code: srv.code,
            category: srv.category,
            description: srv.description,
            qty: 1,
            unitPrice: srv.unitPrice,
            amount: srv.unitPrice
          });
          finalAmount += srv.unitPrice;
        }
      });
    } else {
      finalAmount = parseFloat(invData.amount) || 150.00;
      lineItems = [{
        description: invData.billingType || 'General Doctor Consultation',
        qty: 1,
        unitPrice: finalAmount,
        amount: finalAmount
      }];
    }

    const todayStr = new Date().toISOString().substring(0, 10);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const session = getReceptionCashierSession();
    const staffLabel = session.cashierLabel;
    const patient = (state.patients || []).find(p => p.id === invData.patientId) || {};
    const paidImmediate = !!invData.paidImmediate;
    const paidAmount = paidImmediate ? finalAmount : 0.00;
    const outstandingAmount = Math.max(0, finalAmount - paidAmount);
    const status = outstandingAmount <= 0.009 ? 'Paid' : (paidAmount > 0 ? 'Partially Paid' : 'Unpaid');
    const payRef = paidImmediate ? ('PAY-2026-' + Math.floor(1000 + Math.random() * 8999)) : 'Pending';
    const receiptNum = paidImmediate ? ('REC-2026-' + Math.floor(1000 + Math.random() * 8999)) : null;
    const serviceDept = invData.serviceDepartment || 'General Medicine';

    const newInv = {
      id: 'INV-2026-' + Math.floor(200 + Math.random() * 790),
      billingCategory: invData.billingCategory || 'Outpatient',
      chargeKey: invData.chargeKey || null,
      autoGenerated: !!invData.autoGenerated,
      admissionId: invData.admissionId || null,
      appointmentId: invData.appointmentId || null,
      encounterId: invData.encounterId || null,
      doctorId: invData.doctorId || null,
      doctorName: invData.doctorName || null,
      serviceDepartment: serviceDept,
      consultationType: invData.consultationType || null,
      patientId: invData.patientId,
      hospitalPatientId: patient.hospitalPatientId || invData.mrn || patient.mrn || invData.patientId,
      patientName: invData.patientName || patient.name || 'Patient',
      mrn: invData.mrn || patient.mrn || 'MRN-RECORD',
      medoraId: patient.medoraId || null,
      billingType: invData.billingType || (lineItems.map(l => l.description).join(', ')),
      dateIssued: `${todayStr} ${timeStr}`,
      invoiceDate: `${todayStr} ${timeStr}`,
      date: todayStr,
      paymentDate: paidImmediate ? `${todayStr} ${timeStr}` : 'Pending',
      paymentReference: payRef,
      receiptNumber: receiptNum,
      collectingCounter: session.counter,
      shiftId: session.shiftId,
      totalAmount: finalAmount,
      paidAmount,
      outstandingAmount,
      status,
      paymentMethod: paidImmediate ? (invData.paymentMethod || 'Cash') : 'Pending Collection',
      recordedBy: staffLabel,
      cashier: paidImmediate ? staffLabel : 'Unassigned',
      lineItems,
      paymentHistory: paidImmediate ? [{
        reference: payRef,
        receiptNumber: receiptNum,
        date: `${todayStr} ${timeStr}`,
        amount: paidAmount,
        method: invData.paymentMethod || 'Cash',
        status: 'Confirmed',
        serviceDepartment: serviceDept,
        collectingCounter: session.counter,
        shiftId: session.shiftId,
        recordedBy: staffLabel
      }] : [],
      paymentAttempts: [],
      facilityId: state.activeFacilityId
    };
    state.invoices.unshift(newInv);
    if (paidImmediate && newInv.paymentHistory[0]) {
      syncPaymentToCentralBilling(newInv, newInv.paymentHistory[0]);
    }
    addAuditLog('Billing & Payments', invData.autoGenerated ? 'Auto-Generate Applicable Charge' : 'Generate Invoice', `${newInv.id} (${newInv.billingCategory} · ${serviceDept} · GHS ${newInv.totalAmount.toFixed(2)})`, `Status: ${newInv.status}`);
    save();
    return newInv;
  }

  function receivePayment(invoiceId, paymentMethod, amountPaid, customPaymentRef = '', customDateTime = '', cashierOptions = {}) {
    const inv = state.invoices.find(i => i.id === invoiceId);
    if (inv) {
      const parsed = parseFloat(amountPaid);
      const currentOutstanding = Math.max(0, parseFloat(((parseFloat(inv.totalAmount) || 0) - (parseFloat(inv.paidAmount) || 0)).toFixed(2)));
      if (currentOutstanding <= 0.009) {
        return { ok: false, error: 'Invoice is already fully paid.' };
      }
      const amt = (!isNaN(parsed) && parsed > 0) ? Math.min(parsed, currentOutstanding) : currentOutstanding;
      const rules = getFacilityBillingRules();
      if (amt < currentOutstanding - 0.009 && !rules.allowPartialOpdPayments && (inv.billingCategory || 'Outpatient') === 'Outpatient') {
        return { ok: false, error: 'Partial payments are not permitted under the configured OPD billing policy.' };
      }

      const stamp = (customDateTime || '').trim() || formatCurrentTimestamp();
      const session = getReceptionCashierSession();
      const cashierLabel = cashierOptions.cashierLabel || session.cashierLabel;
      const counter = cashierOptions.collectingCounter || session.counter;
      const shiftId = cashierOptions.shiftId || session.shiftId;
      const serviceDepartment = inv.serviceDepartment || 'General Medicine';
      const payRef = (customPaymentRef || '').trim() || ('PAY-2026-' + Math.floor(1000 + Math.random() * 8999));
      const receiptNumber = 'REC-2026-' + Math.floor(1000 + Math.random() * 8999);

      inv.paidAmount = parseFloat(((parseFloat(inv.paidAmount) || 0) + amt).toFixed(2));
      inv.outstandingAmount = Math.max(0, parseFloat((inv.totalAmount - inv.paidAmount).toFixed(2)));
      inv.status = inv.outstandingAmount <= 0.009 ? 'Paid' : (inv.paidAmount > 0 ? 'Partially Paid' : 'Unpaid');
      inv.paymentMethod = paymentMethod || 'Cash';
      inv.paymentDate = stamp;
      inv.paymentReference = payRef;
      inv.receiptNumber = receiptNumber;
      inv.collectingCounter = counter;
      inv.shiftId = shiftId;
      inv.recordedBy = cashierLabel;
      inv.cashier = cashierLabel;

      const txn = {
        reference: payRef,
        receiptNumber,
        date: stamp,
        amount: amt,
        method: inv.paymentMethod,
        status: 'Confirmed',
        serviceDepartment,
        collectingCounter: counter,
        shiftId,
        recordedBy: cashierLabel
      };

      if (!Array.isArray(inv.paymentHistory)) inv.paymentHistory = [];
      inv.paymentHistory.unshift(txn);

      // Sync payment to all 10 Central Billing records
      syncPaymentToCentralBilling(inv, txn);

      // Sync payment status back to linked appointment, walk-in, and existing Doctor Queue entry (no duplicates!)
      if (inv.appointmentId || inv.encounterId) {
        const cleanStatus = inv.status === 'Unpaid' ? 'Pending' : inv.status;
        const linkedAppt = (state.appointments || []).find(a => a.id === inv.appointmentId || (inv.encounterId && a.encounterId === inv.encounterId));
        if (linkedAppt) {
          linkedAppt.linkedInvoiceId = inv.id;
          linkedAppt.billingStatus = cleanStatus;
          linkedAppt.paymentStatus = cleanStatus;
          linkedAppt.receiptNumber = receiptNumber;
          linkedAppt.lastPaymentReference = payRef;
          const refreshedInfo = getConsultationBillingInfo(linkedAppt.id);
          if (refreshedInfo) linkedAppt.doctorPortalBillingSnapshot = refreshedInfo.doctorPortalBillingSnapshot;
        }
        const linkedWalkin = (state.walkins || []).find(w => w.id === inv.appointmentId || (inv.encounterId && w.encounterId === inv.encounterId));
        if (linkedWalkin) {
          linkedWalkin.linkedInvoiceId = inv.id;
          linkedWalkin.billingStatus = cleanStatus;
          linkedWalkin.paymentStatus = cleanStatus;
          linkedWalkin.receiptNumber = receiptNumber;
          linkedWalkin.lastPaymentReference = payRef;
        }
        // Update matching active Doctor Queue entry in-place (NEVER create duplicate queue item)
        const matchingQueueItem = (state.queue || []).find(q =>
          (q.appointmentId && q.appointmentId === inv.appointmentId) ||
          (q.patientId === inv.patientId && (!inv.doctorId || q.doctorId === inv.doctorId) && q.status !== 'Completed')
        );
        if (matchingQueueItem) {
          const patientRec = (state.patients || []).find(p => p.id === inv.patientId) || {};
          const elig = getQueueBillingEligibility(linkedAppt || linkedWalkin || matchingQueueItem, cleanStatus, patientRec);
          matchingQueueItem.invoiceId = inv.id;
          matchingQueueItem.paymentStatus = cleanStatus;
          matchingQueueItem.receiptNumber = receiptNumber;
          matchingQueueItem.queueBillingEligibility = elig.label;
          matchingQueueItem.doctorPortalBillingSnapshot = {
            appointmentId: inv.appointmentId || null,
            encounterId: inv.encounterId || null,
            invoiceReference: inv.id,
            receiptNumber,
            paymentStatus: cleanStatus,
            queueEligibility: elig.label,
            readOnlyForDoctor: true
          };
        }
      }

      // Sync deposit/payment back to admission if linked (IPD)
      if (inv.admissionId) {
        const adm = (state.admissions || []).find(a => a.id === inv.admissionId);
        if (adm) adm.depositPaid = inv.paidAmount;
      }

      addAuditLog('Billing & Payments', 'Collect Payment & Sync Central Billing', `${inv.id} (${payRef} / ${receiptNumber} · GHS ${amt.toFixed(2)})`, `Dept: ${serviceDepartment} · Counter: ${counter} · Cashier: ${cashierLabel} · Shift: ${shiftId} · Status: ${inv.status}`);
      save();
      return { ok: true, invoice: inv, paymentReference: payRef, receiptNumber, transaction: txn };
    }
    return { ok: false, error: 'Invoice not found.' };
  }

  function recordFailedPayment(invoiceId, paymentMethod, attemptedAmount, failureReason = 'Payment gateway / terminal declined', customPaymentRef = '', customDateTime = '', cashierOptions = {}) {
    const inv = state.invoices.find(i => i.id === invoiceId);
    if (!inv) return { ok: false, error: 'Invoice not found.' };

    const stamp = (customDateTime || '').trim() || formatCurrentTimestamp();
    const session = getReceptionCashierSession();
    const cashierLabel = cashierOptions.cashierLabel || session.cashierLabel;
    const counter = cashierOptions.collectingCounter || session.counter;
    const shiftId = cashierOptions.shiftId || session.shiftId;
    const failRef = (customPaymentRef || '').trim() || ('FAIL-2026-' + Math.floor(1000 + Math.random() * 8999));
    const amt = parseFloat(attemptedAmount) || parseFloat(inv.outstandingAmount) || 0;

    const attempt = {
      reference: failRef,
      invoiceId: inv.id,
      facilityId: inv.facilityId || state.activeFacilityId,
      patientId: inv.patientId,
      patientName: inv.patientName,
      amount: amt,
      method: paymentMethod || 'Mobile Money',
      status: 'Failed',
      failureReason: failureReason || 'Transaction declined',
      receiptNumber: null, // Strictly NO receipt generated for failed payment!
      serviceDepartment: inv.serviceDepartment || 'General Medicine',
      collectingCounter: counter,
      cashier: cashierLabel,
      shiftId,
      date: stamp
    };

    if (!Array.isArray(inv.paymentAttempts)) inv.paymentAttempts = [];
    inv.paymentAttempts.unshift(attempt);
    inv.lastFailedAttempt = attempt;

    const cb = ensureCentralBillingState();
    cb.failedPayments.unshift(attempt);

    addAuditLog('Billing & Payments', 'Failed Payment Attempt', `${inv.id} (${failRef} · GHS ${amt.toFixed(2)})`, `Method: ${attempt.method} · Reason: ${attempt.failureReason} · No receipt generated · Balance unchanged`);
    save();
    return { ok: true, failed: true, attempt, invoice: inv };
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
      if (record.isDigitalLink) {
        console.warn('Receptionists cannot accept or verify a digital consent link on behalf of the patient.');
        return null;
      }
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

  // --- DIGITAL CONSENT LINK WORKFLOW (Receptionists NEVER accept on behalf of patient) ---
  function generateNextConsentLinkRef() {
    const year = new Date().getFullYear();
    let maxNum = 5;
    (state.consentRecords || []).forEach(c => {
      const m = String(c.requestRef || c.id || '').match(/^CSL-\d{4}-(\d+)$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return `CSL-${year}-${String(maxNum + 1).padStart(3, '0')}`;
  }

  function sendDigitalConsentLink(linkData) {
    const patient = (state.patients || []).find(p => p.id === linkData.patientId || p.mrn === linkData.patientId);
    const requestRef = generateNextConsentLinkRef();
    const nowStamp = formatCurrentTimestamp();
    const todayStr = new Date().toISOString().split('T')[0];
    const staffLabel = `${state.receptionist.name} (${state.receptionist.staffId})`;
    const categories = Array.isArray(linkData.permittedCategories) && linkData.permittedCategories.length
      ? linkData.permittedCategories
      : ['Demographics & Contact', 'Appointment & Visit Coordination'];

    // Status MUST always start as Pending Acceptance (NEVER auto-accepted!)
    const newRecord = {
      id: requestRef,
      requestRef,
      isDigitalLink: true,
      facilityId: state.activeFacilityId,
      relevantFacility: 'St. Jude Medical Center',
      patientId: patient ? patient.id : linkData.patientId,
      patientName: patient ? patient.name : (linkData.patientName || 'Patient'),
      mrn: patient ? patient.mrn : (linkData.mrn || linkData.patientId),
      consentType: linkData.consentType || 'General Healthcare Treatment Consent',
      type: linkData.consentType || 'General Healthcare Treatment Consent',
      consentPurpose: (linkData.consentPurpose || '').trim() || 'Treatment & Facility Care Coordination',
      relatedService: (linkData.consentPurpose || '').trim() || 'Facility Care Coordination',
      permittedCategories: categories,
      deliveryMethod: linkData.deliveryMethod || 'SMS',
      recipientContact: (linkData.recipientContact || '').trim() || (patient ? (patient.phone || patient.email) : 'Verified Contact'),
      sentAt: nowStamp,
      acceptedAt: null,
      status: 'Pending Acceptance',
      consentStatus: 'Pending Acceptance',
      documentStatus: 'Digital Link Sent (Awaiting Patient)',
      signedDate: 'Pending Patient Acceptance',
      dateRequested: todayStr,
      dateReceived: 'Pending',
      expiryDate: '7 Days from Dispatch',
      witness: `Sent by ${staffLabel}`,
      documentRef: `${requestRef} (Digital Link)`,
      docRef: `${requestRef} (Digital Link)`,
      resendCount: 0,
      simulatedLinkUrl: `https://consent.medora.demo/verify/${requestRef}`,
      notes: 'Simulated digital consent link dispatched. Actual SMS/email delivery and patient authentication require backend integration.'
    };

    if (!Array.isArray(state.consentRecords)) state.consentRecords = [];
    state.consentRecords.unshift(newRecord);
    addAuditLog('Consent Management', 'Send Digital Consent Link (Simulated)', `${requestRef} (${newRecord.patientName})`, `Sent via ${newRecord.deliveryMethod} → Pending Acceptance`);
    save();
    return newRecord;
  }

  function resendDigitalConsentLink(consentId) {
    const record = (state.consentRecords || []).find(c => c.id === consentId || c.requestRef === consentId);
    if (!record) return null;
    if (record.consentStatus === 'Accepted' || record.status === 'Accepted') {
      return { blocked: true, reason: 'Consent has already been accepted by the patient.' };
    }
    const nowStamp = formatCurrentTimestamp();
    record.sentAt = nowStamp;
    record.status = 'Pending Acceptance';
    record.consentStatus = 'Pending Acceptance';
    record.documentStatus = 'Digital Link Resent (Awaiting Patient)';
    record.resendCount = (record.resendCount || 0) + 1;
    record.lastResentBy = `${state.receptionist.name} (${state.receptionist.staffId})`;
    addAuditLog('Consent Management', 'Resend Digital Consent Link (Simulated)', `${record.requestRef || record.id} (${record.patientName})`, `Resent #${record.resendCount} via ${record.deliveryMethod || 'SMS'}`);
    save();
    return { blocked: false, record };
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
    getFacilityAdmissionRequests,
    getFacilityTransferRequests,
    getCanonicalDischargeStatus,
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
    sendDigitalConsentLink,
    resendDigitalConsentLink,
    getSupportTickets,
    addSupportTicket,
    getOnlineStatus,
    setOnlineStatus,
    toggleOnlineStatus,
    checkDuplicatePatient,
    suggestAvailableDoctor,
    calculateAgeFromDob,
    formatPatientAge,
    generateNextTempPatientId,
    registerEmergencyPatient,
    updateTemporaryPatientDetails,
    lookupUniversalMedoraPatient,
    registerExistingMedoraPatient,
    linkTemporaryToExistingMedora,
    getDoctorSlotsForDate,
    generateQueueToken,
    getDoctorActiveConsultation,
    getFacilityPricingCatalog,
    getFacilityBillingRules,
    setFacilityBillingRuleForDemo,
    getReceptionCashierSession,
    setReceptionCashierSession,
    getConfiguredConsultationService,
    resolveApplicableOpdCharges,
    getQueueBillingEligibility,
    autoGenerateRegistrationCharge,
    autoGenerateConsultationCharge,
    ensureAutoGeneratedOpdCharges,
    getConsultationBillingInfo,
    generateConsultationBill,
    getFacilityPaymentHistory,
    getCentralBillingSnapshot,
    recordFailedPayment,
    updateBedStatus,
    calculateAdmissionBill,
    syncAdmissionInvoice,
    addInpatientServiceCharge,
    updateInpatientServiceStatus,
    generateFinalDischargeBill,
    processAdmissionRequest,
    processTransferRequest,
    beginAdministrativeDischarge,
    completeAdministrativeDischarge,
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
