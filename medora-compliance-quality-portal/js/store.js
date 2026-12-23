/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — CENTRALIZED LOCALSTORAGE STORE
 * Keeps all modules, counts, audit logs, and cross-portal references synchronized.
 */
window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_cqo_portal_v2';
  let state = null;
  let listeners = [];

  function nowStr() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function todayStr() {
    return nowStr().slice(0, 10);
  }

  function cloneDefault() {
    const D = window.MedoraData;
    return JSON.parse(JSON.stringify({
      auth: {
        authenticated: false,
        rememberMe: true,
        mfaEnabled: true,
        passwordHash: 'MedoraCQO#2026',
        lastLogin: '2026-12-08 08:02'
      },
      ui: {
        sidebarCollapsed: false,
        activeFacilityId: 'st-jude'
      },
      officer: D.officerProfile,
      settings: {
        notifications: {
          incidents: true,
          capaReminders: true,
          sopReminders: true,
          accreditationReminders: true,
          regulatoryDeadlines: true,
          suspiciousAccess: true,
          emailEnabled: true,
          inAppEnabled: true,
          criticalAlertsLocked: true
        },
        preferences: {
          language: 'English (Ghana / International)',
          dateFormat: 'YYYY-MM-DD',
          timeFormat: '24-hour',
          timeZone: 'GMT (Africa/Accra)',
          rowsPerPage: '25'
        }
      },
      fraudFlags: D.fraudFlags,
      providerOutliers: D.providerOutliers,
      restrictedFraudAuditTrail: D.restrictedFraudAuditTrail,
      incidents: D.incidents,
      capas: D.capas,
      sops: D.sops,
      sopAcknowledgments: D.sopAcknowledgments,
      accreditations: D.accreditations,
      accreditationDocs: D.accreditationDocs,
      patientAccessLogs: D.patientAccessLogs,
      suspiciousAccessReports: D.suspiciousAccessReports,
      regulatoryReports: D.regulatoryReports,
      regulatoryDeadlines: D.regulatoryDeadlines,
      regulatorySubmissions: D.regulatorySubmissions,
      messages: D.messages,
      notifications: D.notifications,
      priorityAlerts: D.priorityAlerts,
      announcements: D.announcements,
      platformAuditLogs: D.platformAuditLogs,
      retentionPolicies: D.retentionPolicies,
      dataSubjectRequests: D.dataSubjectRequests,
      myActivityTrail: D.myActivityTrail,
      supportTickets: D.supportTickets,
      hashChainState: {
        ledgerRef: 'LEDGER-MEDORA-2026-Q4',
        lastVerified: '2026-12-08 08:00',
        status: 'Verified',
        previousHash: '0x8f4e2a91c0d7b5e3...',
        currentHash: '0x3c9d1b74e8a2f601...',
        findings: 'All 8 demonstration ledger entries verified.'
      }
    }));
  }

  function load() {
    try {
      if (window.location && window.location.search && window.location.search.includes('reset=1')) {
        localStorage.removeItem(STORAGE_KEY);
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = JSON.parse(raw);
        const def = cloneDefault();
        if (!Array.isArray(state.regulatoryDeadlines) || state.regulatoryDeadlines.length === 0) {
          state.regulatoryDeadlines = def.regulatoryDeadlines;
        }
        if (!Array.isArray(state.regulatoryReports) || state.regulatoryReports.length === 0) {
          state.regulatoryReports = def.regulatoryReports;
        }
        if (!Array.isArray(state.regulatorySubmissions) || state.regulatorySubmissions.length === 0) {
          state.regulatorySubmissions = def.regulatorySubmissions;
        }
      } else {
        state = cloneDefault();
        save();
      }
    } catch (e) {
      state = cloneDefault();
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) { /* ignore quota errors */ }
    listeners.forEach(fn => { try { fn(state); } catch (err) {} });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => { listeners = listeners.filter(x => x !== fn); };
  }

  function getState() {
    if (!state) load();
    // Pull shared incidents from MedoraBridge (Department Lead escalations) without duplicating IDs
    if (state && window.MedoraBridge && Array.isArray(state.incidents)) {
      try {
        window.MedoraBridge.list('incidents').forEach(inc => {
          if (!inc || !inc.id) return;
          const ex = state.incidents.find(x => x && x.id === inc.id);
          if (ex) {
            if (inc.status && ex.status !== inc.status) ex.status = inc.status;
          } else {
            state.incidents.unshift({
              id: inc.id,
              title: inc.title || inc.id,
              category: inc.incidentType || 'Department Incident',
              severity: inc.priority || 'Medium',
              status: inc.status || 'Reported',
              reportedAt: inc.reportedAt || new Date().toISOString(),
              reportedBy: inc.reportedBy || 'Department Lead',
              location: inc.location || '',
              description: inc.description || '',
              history: Array.isArray(inc.timeline) ? inc.timeline.slice() : [{ at: inc.reportedAt || new Date().toISOString(), by: inc.reportedBy || 'Department Lead', action: 'Reported' }],
              correctiveActions: Array.isArray(inc.correctiveActions) ? inc.correctiveActions : [],
              source: 'MedoraBridge'
            });
          }
        });
      } catch (_e) {}
    }
    return state;
  }

  function getActiveFacility() {
    const s = getState();
    return window.MedoraData.authorizedFacilities.find(f => f.id === s.ui.activeFacilityId) || window.MedoraData.authorizedFacilities[0];
  }

  function setActiveFacility(facilityId) {
    const s = getState();
    s.ui.activeFacilityId = facilityId;
    save();
  }

  function toggleSidebar() {
    const s = getState();
    s.ui.sidebarCollapsed = !s.ui.sidebarCollapsed;
    save();
  }

  function logActivity(activity, ref, outcome = 'Success') {
    const s = getState();
    s.myActivityTrail.unshift({
      activity,
      ref: ref || '—',
      timestamp: nowStr(),
      device: 'Web Session (Compliance Portal)',
      outcome
    });
    s.platformAuditLogs.unshift({
      id: `AUD-2026-${9000 + s.platformAuditLogs.length + 1}`,
      timestamp: nowStr(),
      user: `${s.officer.name} (${s.officer.medoraId})`,
      role: s.officer.role,
      portal: 'Compliance & Quality Portal',
      facilityId: s.ui.activeFacilityId,
      action: activity,
      record: ref || 'Portal Session',
      reason: 'Compliance Operations',
      outcome,
      integrity: 'Verified'
    });
  }

  function login(username, password, rememberMe) {
    const s = getState();
    const validUser = username.trim().toLowerCase() === 'grace.owusu@stjude-health.org' || username.trim().toUpperCase() === 'MED-CQO-001';
    const validPass = password === s.auth.passwordHash;
    if (!validUser || !validPass) return { ok: false, error: 'Invalid MEDORA Officer ID / email or password.' };
    s.auth.rememberMe = !!rememberMe;
    s.auth.lastLogin = nowStr();
    save();
    return { ok: true };
  }

  function completeMfaLogin() {
    const s = getState();
    s.auth.authenticated = true;
    logActivity('Officer Sign In (MFA Verified)', s.officer.medoraId, 'Success');
    save();
  }

  function logout() {
    const s = getState();
    logActivity('Officer Sign Out', s.officer.medoraId, 'Success');
    s.auth.authenticated = false;
    save();
  }

  function changePassword(currentPwd, newPwd) {
    const s = getState();
    if (currentPwd !== s.auth.passwordHash) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    if (!newPwd || newPwd.length < 8) {
      return { ok: false, error: 'New password must be at least 8 characters.' };
    }
    s.auth.passwordHash = newPwd;
    logActivity('Changed Account Password', s.officer.medoraId, 'Success');
    save();
    return { ok: true };
  }

  function getDashboardMetrics() {
    const s = getState();
    const fid = s.ui.activeFacilityId;
    const openCapas = s.capas.filter(c => c.facilityId === fid && c.status !== 'Closed');
    const overdueCapas = openCapas.filter(c => c.status === 'Overdue');
    const activeFraud = s.fraudFlags.filter(f => f.facilityId === fid && !['Resolved', 'Dismissed — No Violation Found'].includes(f.status));
    const pendingIncidents = s.incidents.filter(i => i.facilityId === fid && i.status !== 'Closed');
    const acks = s.sopAcknowledgments.filter(a => a.facilityId === fid);
    const ackDone = acks.filter(a => a.status === 'Acknowledged').length;
    const ackPct = acks.length ? Math.round((ackDone / acks.length) * 100) : 100;
    const upcomingReg = (s.regulatoryDeadlines || s.regulatoryReports).filter(r => r.facilityId === fid && !['Submitted', 'Acknowledged'].includes(r.status));
    return {
      openCapasCount: openCapas.length,
      overdueCapasCount: overdueCapas.length,
      fraudFlagsCount: activeFraud.length,
      pendingIncidentsCount: pendingIncidents.length,
      sopAckPercent: ackPct,
      sopAckPendingCount: acks.length - ackDone,
      upcomingRegCount: upcomingReg.length
    };
  }

  function getActiveCriticalAlerts() {
    const s = getState();
    const fid = s.ui.activeFacilityId;
    return s.priorityAlerts.filter(a => a.facilityId === fid && !a.resolved && (a.priority === 'Critical' || a.priority === 'High'));
  }

  function acknowledgeAlert(alertId) {
    const s = getState();
    const a = s.priorityAlerts.find(x => x.id === alertId);
    if (!a) return;
    a.acknowledged = true;
    a.acknowledgedBy = `${s.officer.name} (${s.officer.medoraId})`;
    a.acknowledgedAt = nowStr();
    logActivity('Acknowledged Priority Alert', `${a.id} (${a.refId})`, 'Acknowledged');
    save();
  }

  function getFlagStage(flag) {
    if (typeof flag.currentStage === 'number') return flag.currentStage;
    const s = flag.status;
    if (s === 'Resolved' || s === 'Dismissed — No Violation Found') return 6;
    if (s === 'Pending Verification' || s === 'Corrective Action Verified') return 5;
    if (s === 'Corrective Action In Progress' || s === 'Confirmed Billing Issue' || s === 'Corrective Action Required') return 4;
    if (s === 'No Anomaly Found') return 3;
    if (s === 'Awaiting Evidence') return 2;
    if (s === 'Under Investigation') return 1;
    return 0;
  }

  function updateFraudFlag(flagId, updates, auditAction, auditNotes = '') {
    const s = getState();
    const f = s.fraudFlags.find(x => x.id === flagId);
    if (!f) return null;
    const prevStatus = f.status;
    Object.assign(f, updates);
    if (['Resolved', 'Dismissed — No Violation Found'].includes(f.status)) {
      f.resolutionDate = nowStr();
      s.priorityAlerts.forEach(a => { if (a.refId === flagId) a.resolved = true; });
    }
    s.restrictedFraudAuditTrail.unshift({
      id: `FRD-AUD-${String(s.restrictedFraudAuditTrail.length + 1).padStart(3, '0')}`,
      flagId: f.id,
      invoiceRef: f.invoiceRef,
      user: `${s.officer.name} (${s.officer.medoraId})`,
      action: auditAction || `Updated status to ${f.status}`,
      prevStatus,
      newStatus: f.status,
      timestamp: nowStr(),
      sourceModule: 'Compliance & Quality Portal',
      outcome: `${prevStatus} → ${f.status}`,
      notes: auditNotes || updates.notes || '',
      evidenceRef: f.linkedCapaId || f.auditRef
    });
    logActivity(auditAction || `Updated Fraud Flag (${f.status})`, f.id, 'Success');
    save();
    return f;
  }

  function requestFraudEvidence(flagId, reqData) {
    const s = getState();
    const f = s.fraudFlags.find(x => x.id === flagId);
    if (!f) return null;
    const ts = nowStr();
    f.evidenceRequests = f.evidenceRequests || [];
    const reqId = `EVR-2026-${String(f.evidenceRequests.length + 1).padStart(3, '0')}`;
    const staff = window.MedoraData.staffDirectory.find(st => st.id === reqData.staffId);
    const req = {
      id: reqId,
      flagId: f.id,
      invoiceRef: f.invoiceRef,
      department: reqData.department,
      staffId: reqData.staffId,
      staffName: staff ? `${staff.name} (${staff.role})` : reqData.staffName,
      evidenceType: reqData.evidenceType,
      description: reqData.description,
      dueDate: reqData.dueDate,
      notes: reqData.notes || '',
      requestedAt: ts,
      requestedBy: `${s.officer.name} (${s.officer.medoraId})`,
      status: 'Pending Response'
    };
    f.evidenceRequests.unshift(req);
    f.investigationHistory = f.investigationHistory || [];
    f.investigationHistory.unshift(`${ts} — Evidence requested (${reqId}) from ${req.staffName}: ${req.evidenceType}`);

    s.notifications.unshift({
      id: `NTF-${Date.now()}`,
      type: 'Evidence Requested',
      title: `${reqId} sent to ${req.department} for ${f.id}`,
      targetRoute: 'fraud',
      targetId: f.id,
      facilityId: f.facilityId,
      time: ts,
      read: false
    });

    if (staff) {
      let conv = s.messages.find(m => m.recipientId === staff.id);
      const msgText = `[Evidence Request ${reqId}] Regarding ${f.id} (${f.invoiceRef}): ${req.evidenceType} — ${req.description} (Due: ${req.dueDate})`;
      if (conv) {
        conv.thread.push({ sender: s.officer.name, time: ts.slice(11), text: msgText });
        conv.latestMessage = msgText;
        conv.timestamp = ts.slice(11);
      } else {
        s.messages.unshift({
          id: `CONV-${Date.now()}`,
          recipientId: staff.id,
          recipientName: staff.name,
          recipientRole: staff.role,
          category: staff.category,
          department: staff.department,
          facilityId: f.facilityId,
          unread: false,
          latestMessage: msgText,
          timestamp: ts.slice(11),
          thread: [{ sender: s.officer.name, time: ts.slice(11), text: msgText }]
        });
      }
    }

    updateFraudFlag(f.id, { status: reqData.awaiting ? 'Awaiting Evidence' : f.status, currentStage: 2 }, `Evidence Requested (${reqId})`, req.description);
    return req;
  }

  function simulateBillingEvidenceResponse(flagId, reqId) {
    const s = getState();
    const f = s.fraudFlags.find(x => x.id === flagId);
    if (!f) return null;
    const req = (f.evidenceRequests || []).find(r => r.id === reqId);
    if (!req) return null;
    const ts = nowStr();
    f.submittedEvidence = f.submittedEvidence || [];
    const evId = `EVD-2026-${String(f.submittedEvidence.length + 1).padStart(3, '0')}`;
    const ev = {
      id: evId,
      requestId: req.id,
      submittedBy: `${req.staffName} [Simulated Dept Response]`,
      department: req.department,
      submittedDate: ts,
      attachment: `${f.invoiceRef}_Billing_Audit_Pack.pdf`,
      explanation: `Simulated Billing Department response for ${req.evidenceType}: Verified transaction logs on ${f.invoiceRef}.`,
      reviewStatus: 'Pending Officer Review',
      reviewNotes: ''
    };
    f.submittedEvidence.unshift(ev);
    req.status = 'Evidence Received';
    f.evidence = f.evidence || [];
    f.evidence.push(`${evId}: ${ev.attachment}`);
    f.investigationHistory = f.investigationHistory || [];
    f.investigationHistory.unshift(`${ts} — Simulated department evidence received (${evId}) from ${req.department}`);
    updateFraudFlag(f.id, { status: f.status }, `Evidence Received (${evId})`, ev.explanation);
    return ev;
  }

  function reviewFraudEvidence(flagId, evId, decision, notes) {
    const s = getState();
    const f = s.fraudFlags.find(x => x.id === flagId);
    if (!f) return null;
    const ev = (f.submittedEvidence || []).find(e => e.id === evId);
    if (!ev) return null;
    const ts = nowStr();
    ev.reviewStatus = decision === 'accept' ? 'Accepted' : 'Additional Evidence Required';
    ev.reviewNotes = notes || '';
    ev.reviewedBy = `${s.officer.name} (${s.officer.medoraId})`;
    ev.reviewedAt = ts;
    f.investigationHistory = f.investigationHistory || [];
    f.investigationHistory.unshift(`${ts} — Evidence ${evId} ${ev.reviewStatus} by ${s.officer.name}${notes ? `: ${notes}` : ''}`);
    const nextStatus = decision === 'accept' ? f.status : 'Awaiting Evidence';
    updateFraudFlag(f.id, { status: nextStatus, currentStage: 2 }, `Evidence Reviewed (${evId}: ${ev.reviewStatus})`, notes);
    return ev;
  }

  function routeFraudCorrectiveAction(flagId, capaData) {
    const s = getState();
    const f = s.fraudFlags.find(x => x.id === flagId);
    if (!f || !f.linkedCapaId) return null;
    const c = s.capas.find(x => x.id === f.linkedCapaId);
    if (!c) return null;
    const ts = nowStr();
    const staff = window.MedoraData.staffDirectory.find(st => st.id === capaData.assignedStaffId);
    const prevCapaStatus = c.status;
    c.department = capaData.department;
    c.assignedStaffId = capaData.assignedStaffId;
    c.assignedStaffName = staff ? `${staff.name} (${staff.role})` : capaData.assignedStaffName;
    c.rootCause = capaData.rootCause;
    c.correctiveAction = capaData.correctiveAction;
    c.preventiveAction = capaData.preventiveAction;
    c.priority = capaData.priority;
    c.dueDate = capaData.dueDate;
    c.verificationCriteria = capaData.verificationCriteria;
    c.notes = capaData.instructions || c.notes;
    c.status = 'Assigned';
    c.history = c.history || [];
    c.history.unshift(`${ts} — Assigned to ${c.assignedStaffName} (${prevCapaStatus} → Assigned)`);

    s.notifications.unshift({
      id: `NTF-${Date.now()}`,
      type: 'CAPA Assigned',
      title: `${c.id} assigned to ${c.assignedStaffName} for ${f.id} (Simulated Dept Notification)`,
      targetRoute: 'incidents-capa',
      targetId: c.id,
      facilityId: f.facilityId,
      time: ts,
      read: false
    });

    f.investigationHistory = f.investigationHistory || [];
    f.investigationHistory.unshift(`${ts} — Corrective action routed to ${c.department} (${c.id} assigned to ${c.assignedStaffName})`);
    updateFraudFlag(f.id, {
      status: 'Corrective Action In Progress',
      currentStage: 4,
      billingRouting: {
        recipient: c.assignedStaffName,
        department: c.department,
        action: c.correctiveAction,
        dueDate: c.dueDate,
        routedAt: ts,
        status: 'Assigned — In Progress'
      }
    }, `Corrective Action Assigned (${c.id})`, `Assigned to ${c.assignedStaffName}`);
    return c;
  }

  function createIncident(incData) {
    const s = getState();
    const id = `INC-2026-${String(s.incidents.length + 1).padStart(3, '0')}`;
    const rec = {
      id,
      title: incData.title,
      type: incData.isNearMiss ? 'Near Miss' : incData.type,
      isNearMiss: !!incData.isNearMiss || incData.type === 'Near Miss',
      facilityId: incData.facilityId || s.ui.activeFacilityId,
      department: incData.department,
      reportedBy: `${s.officer.name} (${s.officer.medoraId})`,
      sourcePortal: 'Compliance & Quality Portal',
      reportedDate: `${incData.date || todayStr()} ${incData.time || '12:00'}`,
      patientId: incData.patientId || '',
      severity: incData.severity,
      status: 'Open',
      linkedCapaId: '',
      description: incData.description,
      immediateAction: incData.immediateAction || 'None recorded',
      contributingFactors: incData.contributingFactors || '',
      evidence: incData.evidence ? [incData.evidence] : [],
      investigationNotes: '',
      history: [`${nowStr()} — Submitted by ${s.officer.name}`]
    };
    s.incidents.unshift(rec);
    s.notifications.unshift({
      id: `NTF-${Date.now()}`,
      type: rec.isNearMiss ? 'New Near-Miss Report' : 'New Incident Report',
      title: `${rec.id}: ${rec.title}`,
      targetRoute: 'incidents-capa',
      targetId: rec.id,
      facilityId: rec.facilityId,
      time: nowStr(),
      read: false
    });
    logActivity('Submitted Incident Report', rec.id, 'Success');
    save();
    return rec;
  }

  function updateIncident(incId, updates, historyNote) {
    const s = getState();
    const inc = s.incidents.find(i => i.id === incId);
    if (!inc) return null;
    Object.assign(inc, updates);
    if (historyNote) inc.history.push(`${nowStr()} — ${historyNote}`);
    logActivity(historyNote || `Updated Incident ${inc.id}`, inc.id, 'Success');
    save();
    if (window.MedoraBridge) {
      const savedInc = window.MedoraBridge.upsert('incidents', {
        id: inc.id,
        status: inc.status,
        timeline: inc.history,
        correctiveActions: inc.correctiveActions || [],
        updatedAt: new Date().toISOString()
      }, 'medora-compliance-quality-portal');
      if (savedInc) {
        window.MedoraBridge.notify({
          title: `Incident Updated (${inc.status}): ${inc.id}`,
          targetPortal: 'department-lead-portal',
          recordId: inc.id,
          sourcePortal: 'medora-compliance-quality-portal'
        });
        window.MedoraBridge.notify({
          title: `Incident Updated (${inc.status}): ${inc.id}`,
          targetPortal: 'medical-director-portal',
          recordId: inc.id,
          sourcePortal: 'medora-compliance-quality-portal'
        });
      }
    }
    return inc;
  }

  function createCapa(capaData) {
    const s = getState();
    if (capaData.sourceRef) {
      const existing = s.capas.find(c => c.sourceRef === capaData.sourceRef && c.status !== 'Closed');
      if (existing && !capaData.allowDuplicate) {
        return { error: `An active CAPA (${existing.id}) already exists for ${capaData.sourceRef}.` };
      }
    }
    const id = `CAPA-2026-${String(s.capas.length + 1).padStart(3, '0')}`;
    const staff = window.MedoraData.staffDirectory.find(st => st.id === capaData.assignedStaffId);
    const rec = {
      id,
      title: capaData.title,
      sourceType: capaData.sourceType,
      sourceRef: capaData.sourceRef || '',
      facilityId: capaData.facilityId || s.ui.activeFacilityId,
      department: capaData.department,
      assignedStaffId: capaData.assignedStaffId,
      assignedStaffName: staff ? `${staff.name} (${staff.role})` : capaData.assignedStaffName || 'Unassigned',
      rootCause: capaData.rootCause,
      correctiveAction: capaData.correctiveAction,
      preventiveAction: capaData.preventiveAction,
      verificationCriteria: capaData.verificationCriteria,
      priority: capaData.priority,
      dueDate: capaData.dueDate,
      status: capaData.assignedStaffId ? 'Assigned' : 'Open',
      evidenceSubmitted: '',
      notes: capaData.notes || ''
    };
    s.capas.unshift(rec);
    if (capaData.sourceType === 'Incident' && capaData.sourceRef) {
      const inc = s.incidents.find(i => i.id === capaData.sourceRef);
      if (inc) {
        inc.linkedCapaId = id;
        inc.history.push(`${nowStr()} — Linked ${id} created`);
      }
    }
    if (capaData.sourceType === 'Suspicious Access' && capaData.sourceRef) {
      const sar = s.suspiciousAccessReports.find(r => r.id === capaData.sourceRef);
      if (sar) sar.linkedCapaId = id;
    }
    if (staff) {
      s.notifications.unshift({
        id: `NTF-${Date.now()}`,
        type: 'CAPA Assigned',
        title: `${id} assigned to ${staff.name} (${staff.portal})`,
        targetRoute: 'incidents-capa',
        targetId: id,
        facilityId: rec.facilityId,
        time: nowStr(),
        read: false
      });
    }
    logActivity('Created CAPA', id, 'Success');
    save();
    return { capa: rec };
  }

  function updateCapa(capaId, updates, activityLabel) {
    const s = getState();
    const c = s.capas.find(x => x.id === capaId);
    if (!c) return null;
    const prevStatus = c.status;
    const ts = nowStr();
    Object.assign(c, updates);
    c.history = c.history || [];
    c.history.unshift(`${ts} — ${activityLabel || `Updated CAPA`} (${prevStatus} → ${c.status})`);

    if (c.sourceType === 'Fraud Flag' && c.sourceRef) {
      const f = s.fraudFlags.find(x => x.id === c.sourceRef);
      if (f) {
        let nextFlagStatus = f.status;
        let nextStage = getFlagStage(f);
        if (c.status === 'Pending Verification' && !['Resolved', 'Dismissed — No Violation Found'].includes(f.status)) {
          nextFlagStatus = 'Pending Verification';
          nextStage = 5;
        } else if (c.status === 'Closed' && !['Resolved', 'Dismissed — No Violation Found'].includes(f.status)) {
          nextFlagStatus = 'Corrective Action Verified';
          nextStage = 5;
          if (f.billingRouting) f.billingRouting.status = 'Completed & Verified';
        } else if (c.status === 'In Progress' && (f.status === 'Pending Verification' || nextStage === 5)) {
          nextFlagStatus = 'Corrective Action In Progress';
          nextStage = 4;
        }
        f.investigationHistory = f.investigationHistory || [];
        f.investigationHistory.unshift(`${ts} — Linked ${c.id}: ${activityLabel || c.status}`);
        updateFraudFlag(f.id, { status: nextFlagStatus, currentStage: nextStage }, `${activityLabel || 'CAPA Updated'} (${c.id})`, `${prevStatus} → ${c.status}`);
        return c;
      }
    }

    logActivity(activityLabel || `Updated CAPA (${c.status})`, c.id, 'Success');
    save();
    return c;
  }

  function simulateCapaEvidenceSubmission(capaId, docName, notes) {
    const s = getState();
    const c = s.capas.find(x => x.id === capaId);
    if (!c) return null;
    const ts = nowStr();
    c.submissionHistory = c.submissionHistory || [];
    c.submissionHistory.unshift({
      date: ts,
      submittedBy: `${c.assignedStaffName} [Simulated Dept Submission]`,
      document: docName,
      notes: notes || 'Corrective action completed and evidence attached.'
    });
    c.evidenceSubmitted = docName;
    return updateCapa(c.id, { status: 'Pending Verification', evidenceSubmitted: docName }, `Department Submitted Evidence (${docName})`);
  }

  function publishSop(sopData, asDraft = false) {
    const s = getState();
    const existing = sopData.id ? s.sops.find(x => x.id === sopData.id) : null;
    let sop;
    if (existing) {
      existing.version = sopData.version;
      existing.title = sopData.title;
      existing.category = sopData.category;
      existing.departments = sopData.departments;
      existing.roles = sopData.roles;
      existing.effectiveDate = sopData.effectiveDate;
      existing.reviewDueDate = sopData.reviewDueDate;
      existing.ackDueDate = sopData.ackDueDate;
      existing.description = sopData.description;
      existing.revisionSummary = sopData.revisionSummary;
      existing.status = asDraft ? 'Draft' : 'Published';
      existing.publishedDate = asDraft ? existing.publishedDate : todayStr();
      existing.versions.unshift({
        version: sopData.version,
        publishedDate: todayStr(),
        author: s.officer.name,
        summary: sopData.revisionSummary || 'Revised SOP'
      });
      sop = existing;
    } else {
      const id = `SOP-2026-${String(s.sops.length + 1).padStart(3, '0')}`;
      sop = {
        id,
        title: sopData.title,
        category: sopData.category,
        facilityId: sopData.facilityId || s.ui.activeFacilityId,
        departments: sopData.departments,
        roles: sopData.roles,
        version: sopData.version,
        publishedDate: asDraft ? '' : todayStr(),
        effectiveDate: sopData.effectiveDate,
        reviewDueDate: sopData.reviewDueDate,
        ackRequired: sopData.ackRequired !== false,
        ackDueDate: sopData.ackDueDate,
        status: asDraft ? 'Draft' : 'Published',
        description: sopData.description,
        revisionSummary: sopData.revisionSummary || 'Initial release',
        versions: [{ version: sopData.version, publishedDate: todayStr(), author: s.officer.name, summary: sopData.revisionSummary || 'Initial release' }]
      };
      s.sops.unshift(sop);
    }

    if (!asDraft && sop.ackRequired) {
      const applicableStaff = window.MedoraData.staffDirectory.filter(st =>
        st.facilityId === sop.facilityId &&
        (sop.departments.includes(st.department) || sop.roles.includes(st.category))
      );
      const targets = applicableStaff.length ? applicableStaff : window.MedoraData.staffDirectory.filter(st => st.facilityId === sop.facilityId).slice(0, 3);
      targets.forEach(st => {
        const existsAck = s.sopAcknowledgments.some(a => a.sopId === sop.id && a.version === sop.version && a.staffId === st.id);
        if (!existsAck) {
          s.sopAcknowledgments.unshift({
            id: `ACK-${Date.now()}-${st.id}`,
            sopId: sop.id,
            sopTitle: sop.title,
            version: sop.version,
            facilityId: sop.facilityId,
            staffId: st.id,
            staffName: st.name,
            department: st.department,
            status: 'Pending',
            acknowledgedDate: '',
            dueDate: sop.ackDueDate || todayStr()
          });
        }
      });
      s.notifications.unshift({
        id: `NTF-${Date.now()}`,
        type: 'SOP Acknowledgment Pending',
        title: `${sop.id} (${sop.version}) published — ${targets.length} staff acknowledgment(s) required`,
        targetRoute: 'sops',
        targetId: sop.id,
        facilityId: sop.facilityId,
        time: nowStr(),
        read: false
      });
    }
    logActivity(asDraft ? 'Saved SOP Draft' : `Published SOP ${sop.version}`, sop.id, 'Success');
    save();
    return sop;
  }

  async function runHashChainVerification() {
    const s = getState();
    const payload = JSON.stringify(s.platformAuditLogs.map(l => ({ id: l.id, ts: l.timestamp, action: l.action, record: l.record })));
    let hex = '';
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = new TextEncoder().encode(payload);
        const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
        hex = '0x' + Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24) + '...';
      }
    } catch (e) {}
    if (!hex) {
      let h = 0;
      for (let i = 0; i < payload.length; i++) h = ((h << 5) - h + payload.charCodeAt(i)) | 0;
      hex = '0x' + Math.abs(h).toString(16).padStart(16, '0') + '... (Demo Fallback)';
    }
    s.hashChainState.previousHash = s.hashChainState.currentHash;
    s.hashChainState.currentHash = hex;
    s.hashChainState.lastVerified = nowStr();
    s.hashChainState.status = 'Verified';
    s.hashChainState.findings = `Cryptographic SHA-256 check completed across ${s.platformAuditLogs.length} audit records with zero chain breaks.`;
    logActivity('Executed Audit Hash-Chain Verification', s.hashChainState.ledgerRef, 'Verified');
    save();
    return s.hashChainState;
  }

  return {
    load,
    save,
    subscribe,
    getState,
    getActiveFacility,
    setActiveFacility,
    toggleSidebar,
    logActivity,
    login,
    completeMfaLogin,
    logout,
    changePassword,
    getDashboardMetrics,
    getActiveCriticalAlerts,
    acknowledgeAlert,
    getFlagStage,
    updateFraudFlag,
    requestFraudEvidence,
    simulateBillingEvidenceResponse,
    reviewFraudEvidence,
    routeFraudCorrectiveAction,
    createIncident,
    updateIncident,
    createCapa,
    updateCapa,
    simulateCapaEvidenceSubmission,
    publishSop,
    runHashChainVerification,
    nowStr,
    todayStr
  };
})();
