/**
 * MEDORA AHP PORTAL — CENTRALIZED STORE
 * Simulated frontend persistence using localStorage (data) & sessionStorage (auth).
 * NOT production security. Backend integration required for real auth/encryption/consent.
 */

window.MedoraStore = (function() {
  'use strict';

  const STORAGE_KEY = 'medora_ahp_state_v2';
  const AUTH_KEY = 'medora_ahp_session_v1';
  const USERS_KEY = 'medora_ahp_users_v1';

  const listeners = [];
  let state = loadState();
  let users = loadUsers();
  let activeFacilityId = getSession()?.facilityId || 'FAC-01';
  let selectedPatientId = null;
  let dirtyFlag = false;

  function loadUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const cloned = JSON.parse(JSON.stringify(MedoraAHPData.AHP_USERS));
    localStorage.setItem(USERS_KEY, JSON.stringify(cloned));
    return cloned;
  }

  function saveUsers() {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const init = MedoraAHPData.buildInitialState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
    return init;
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function emit(event, payload) {
    listeners.forEach(fn => {
      try { fn(event, payload); } catch (e) { console.error(e); }
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
  }

  // ---- AUTH (AHP-P1-001) ----
  function getSession() {
    try {
      const raw = sessionStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function isAuthenticated() {
    return !!getSession();
  }

  function getCurrentUser() {
    const sess = getSession();
    if (!sess) return null;
    return users.find(u => u.id === sess.userId) || null;
  }

  function login(identifier, password, remember) {
    const q = String(identifier || '').trim().toLowerCase();
    const user = users.find(u =>
      (u.id.toLowerCase() === q || u.email.toLowerCase() === q) && u.password === password
    );
    if (!user) return { ok: false, message: 'Invalid Professional ID / Email or Password.' };

    const defaultFac = user.facilityIds[0] || 'FAC-01';
    activeFacilityId = defaultFac;
    sessionStorage.setItem(AUTH_KEY, JSON.stringify({
      userId: user.id,
      facilityId: defaultFac,
      loginAt: new Date().toISOString(),
      remember: !!remember
    }));
    selectedPatientId = null;
    dirtyFlag = false;
    emit('auth-change', user);
    return { ok: true, user };
  }

  function logout() {
    sessionStorage.removeItem(AUTH_KEY);
    selectedPatientId = null;
    dirtyFlag = false;
    emit('auth-change', null);
  }

  function findUserByIdentifier(identifier) {
    const q = String(identifier || '').trim().toLowerCase();
    return users.find(u => u.id.toLowerCase() === q || u.email.toLowerCase() === q) || null;
  }

  function resetPassword(identifier, newPass) {
    const u = findUserByIdentifier(identifier);
    if (!u) return false;
    u.password = newPass;
    saveUsers();
    return true;
  }

  function changePassword(currentPass, newPass) {
    const u = getCurrentUser();
    if (!u) return { ok: false, message: 'Not authenticated.' };
    if (u.password !== currentPass) return { ok: false, message: 'Current password is incorrect.' };
    if (!newPass || newPass.length < 8) return { ok: false, message: 'New password must be at least 8 characters.' };
    u.password = newPass;
    saveUsers();
    return { ok: true };
  }

  function updateProfile(patch) {
    const u = getCurrentUser();
    if (!u) return false;
    // Verified discipline, registration & affiliations are intentionally protected
    if (typeof patch.fullName === 'string' && patch.fullName.trim()) u.fullName = patch.fullName.trim();
    if (typeof patch.phone === 'string') u.phone = patch.phone.trim();
    if (typeof patch.photoDataUrl === 'string') u.photoDataUrl = patch.photoDataUrl;
    if (patch.workingHours) {
      u.workingHours = Object.assign({}, u.workingHours, patch.workingHours);
    }
    saveUsers();
    emit('profile-updated', u);
    return true;
  }

  // ---- UNSAVED DOCUMENTATION GUARD ----
  function setDirty(val) { dirtyFlag = !!val; }
  function isDirty() { return dirtyFlag; }

  // ---- FACILITY CONTEXT (AHP-P1-004) ----
  function getAuthorizedFacilities() {
    const u = getCurrentUser();
    if (!u) return [];
    return MedoraAHPData.FACILITIES.filter(f => {
      if (f.isPrivatePractice && !u.independentPracticeAuthorized) return false;
      return u.facilityIds.includes(f.id);
    });
  }

  function getActiveFacility() {
    const auth = getAuthorizedFacilities();
    const found = auth.find(f => f.id === activeFacilityId) || auth[0] || MedoraAHPData.FACILITIES[0];
    return found;
  }

  function switchFacility(facilityId) {
    const auth = getAuthorizedFacilities();
    const target = auth.find(f => f.id === facilityId);
    if (!target) return false;

    activeFacilityId = target.id;
    selectedPatientId = null;
    dirtyFlag = false;

    const sess = getSession();
    if (sess) {
      sess.facilityId = target.id;
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sess));
    }

    emit('facility-change', target);
    return true;
  }

  function setSelectedPatientId(pid) { selectedPatientId = pid; }
  function getSelectedPatientId() { return selectedPatientId; }

  // ---- FACILITY-SCOPED GETTERS ----
  function getPatients() {
    return state.patients.filter(p => p.facilityId === activeFacilityId);
  }
  function getPatientById(id) {
    return state.patients.find(p => p.id === id && p.facilityId === activeFacilityId) || null;
  }
  function getReferrals() {
    return state.referrals.filter(r => r.facilityId === activeFacilityId);
  }
  function getAssessments() {
    return state.assessments.filter(a => a.facilityId === activeFacilityId);
  }
  function getSessionNotes() {
    return state.sessionNotes.filter(n => n.facilityId === activeFacilityId);
  }
  function getProgressNotes() {
    return state.progressNotes.filter(n => n.facilityId === activeFacilityId);
  }
  function getAttachments() {
    return state.attachments.filter(a => a.facilityId === activeFacilityId);
  }
  function getTherapyPlans() {
    return state.therapyPlans.filter(p => p.facilityId === activeFacilityId);
  }
  function getSessions() {
    return state.sessions.filter(s => s.facilityId === activeFacilityId);
  }
  function getTasks() {
    const today = MedoraAHPData.TODAY;
    return state.tasks
      .filter(t => t.facilityId === activeFacilityId)
      .map(t => Object.assign({}, t, { isOverdue: t.status !== 'Completed' && t.dueDate < today }));
  }
  function getMessages() {
    return state.messages.filter(m => m.facilityId === activeFacilityId);
  }
  function getConsents() {
    return state.consents.filter(c => c.facilityId === activeFacilityId);
  }
  function getAccessRequests() {
    return state.accessRequests.filter(r => r.facilityId === activeFacilityId);
  }
  function getNotifications() {
    return state.notifications.filter(n => n.facilityId === activeFacilityId);
  }
  function getSettings() {
    return state.settings;
  }
  function getCareTeam() {
    return MedoraAHPData.CARE_TEAM.filter(c => c.facilityIds.includes(activeFacilityId));
  }
  function getDisciplineTemplate(discipline) {
    const u = getCurrentUser();
    const d = discipline || (u ? u.discipline : 'Physiotherapy');
    return MedoraAHPData.ASSESSMENT_TEMPLATES[d] || MedoraAHPData.ASSESSMENT_TEMPLATES['Physiotherapy'];
  }

  // ---- MUTATORS ----
  function genId(prefix) {
    return prefix + '-' + Math.floor(1000 + Math.random() * 9000);
  }

  // Referrals (AHP-P1-010)
  function acceptReferral(refId) {
    const ref = state.referrals.find(r => r.id === refId && r.facilityId === activeFacilityId);
    if (!ref || ref.status !== 'Pending') return false;
    ref.status = 'Accepted';

    // Add patient to authorized caseload if not already present
    const exists = state.patients.some(p => p.id === ref.patientId && p.facilityId === activeFacilityId);
    if (!exists && ref.patientSnapshot) {
      const snap = ref.patientSnapshot;
      state.patients.push({
        id: snap.id,
        mrn: snap.mrn,
        name: snap.name,
        age: snap.age,
        gender: snap.gender,
        dob: snap.dob,
        phone: snap.phone,
        facilityId: activeFacilityId,
        referralId: ref.id,
        referralReason: ref.reason,
        referringProfessional: ref.referringProfessional,
        careProgram: snap.careProgram || 'Rehabilitation Pathway',
        overallCarePlan: ref.overallCarePlan || 'Pending Care Plan Link',
        status: 'Active',
        alerts: snap.alerts || [],
        medicalHistory: snap.medicalHistory || '',
        consentScope: snap.consentScope || 'Full Rehabilitation Record',
        accessStatus: snap.accessStatus || 'Granted',
        restrictedSections: snap.restrictedSections || []
      });
      state.consents.push({
        id: genId('CNS'),
        facilityId: activeFacilityId,
        patientId: snap.id,
        patientName: snap.name,
        mrn: snap.mrn,
        scope: snap.consentScope || 'Full Rehabilitation Record',
        accessStatus: snap.accessStatus || 'Granted',
        grantedDate: MedoraAHPData.TODAY,
        expiryDate: MedoraAHPData.addDays(180),
        purpose: 'Accepted referral rehabilitation care',
        permitted: ['Demographics', 'Referral Summary', 'Care Plan', 'Assessments & Therapy Notes'],
        restricted: [],
        history: [{ date: MedoraAHPData.TODAY, event: 'Consent active upon accepted referral ' + ref.id }]
      });
    }

    state.notifications.unshift({
      id: genId('NTF'),
      facilityId: activeFacilityId,
      type: 'referral',
      severity: 'info',
      title: 'Referral Accepted: ' + ref.patientName,
      detail: 'Patient added to authorized caseload (' + ref.id + ').',
      time: 'Just now',
      read: false,
      route: 'patients?patientId=' + ref.patientId
    });
    saveState();
    emit('data-updated', 'referrals');
    return true;
  }

  function declineReferral(refId, reason) {
    const ref = state.referrals.find(r => r.id === refId && r.facilityId === activeFacilityId);
    if (!ref || ref.status !== 'Pending') return false;
    ref.status = 'Declined';
    ref.declineReason = reason;
    saveState();
    emit('data-updated', 'referrals');
    return true;
  }

  function saveOutgoingReferral(payload, status) {
    const u = getCurrentUser();
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const ref = {
      id: payload.id || ('REF-2026-' + Math.floor(100 + Math.random() * 899)),
      direction: 'Outgoing',
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      mrn: pat.mrn,
      referringProfessional: `${u.fullName} (${u.title})`,
      referringId: u.id,
      referredTo: payload.receivingProfessional || payload.receivingDiscipline,
      receivingDiscipline: payload.receivingDiscipline,
      receivingFacility: payload.receivingFacility,
      reason: payload.reason,
      clinicalSummary: payload.clinicalSummary,
      instructions: payload.instructions || '',
      priority: payload.priority,
      date: MedoraAHPData.TODAY,
      status: status || 'Submitted',
      documents: payload.documents || []
    };
    const existingIdx = state.referrals.findIndex(r => r.id === ref.id);
    if (existingIdx >= 0) state.referrals[existingIdx] = ref;
    else state.referrals.unshift(ref);
    saveState();
    emit('data-updated', 'referrals');
    return ref;
  }

  // Assessments & Documentation (AHP-P1-006)
  function saveAssessment(payload) {
    const u = getCurrentUser();
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    let rec;
    if (payload.id) {
      rec = state.assessments.find(a => a.id === payload.id);
      if (rec && rec.status === 'Draft') {
        rec.data = payload.data;
        rec.status = payload.status;
        rec.date = MedoraAHPData.TODAY;
      }
    }
    if (!rec) {
      rec = {
        id: 'ASM-2026-' + Math.floor(200 + Math.random() * 799),
        facilityId: activeFacilityId,
        patientId: pat.id,
        patientName: pat.name,
        mrn: pat.mrn,
        discipline: u.discipline,
        assessmentType: getDisciplineTemplate(u.discipline).title,
        date: MedoraAHPData.TODAY,
        professional: u.fullName,
        professionalId: u.id,
        status: payload.status || 'Draft',
        data: payload.data,
        amendments: []
      };
      state.assessments.unshift(rec);
    }
    dirtyFlag = false;
    saveState();
    emit('data-updated', 'assessments');
    return rec;
  }

  function addAssessmentAmendment(id, text) {
    const rec = state.assessments.find(a => a.id === id && a.facilityId === activeFacilityId);
    const u = getCurrentUser();
    if (!rec || !text.trim()) return false;
    rec.amendments = rec.amendments || [];
    rec.amendments.push({
      date: MedoraAHPData.TODAY,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      author: u.fullName,
      note: text.trim()
    });
    saveState();
    emit('data-updated', 'assessments');
    return true;
  }

  function addSessionNote(payload) {
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const note = {
      id: genId('SN'),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      linkedSessionId: payload.linkedSessionId || '',
      sessionDate: payload.sessionDate || MedoraAHPData.TODAY,
      linkedPlanId: payload.linkedPlanId || '',
      interventions: payload.interventions,
      patientResponse: payload.patientResponse,
      clinicalObservations: payload.clinicalObservations || '',
      nextSteps: payload.nextSteps || '',
      attachments: payload.attachments || []
    };
    state.sessionNotes.unshift(note);
    if (payload.linkedSessionId) {
      const ses = state.sessions.find(s => s.id === payload.linkedSessionId);
      if (ses) ses.notesCompleted = true;
    }
    saveState();
    emit('data-updated', 'notes');
    return note;
  }

  function addProgressNote(payload) {
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const note = {
      id: genId('PN'),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      linkedPlanId: payload.linkedPlanId || '',
      reviewDate: payload.reviewDate || MedoraAHPData.TODAY,
      goalProgress: payload.goalProgress,
      observedChanges: payload.observedChanges || '',
      challenges: payload.challenges || '',
      recommendations: payload.recommendations || '',
      nextReviewDate: payload.nextReviewDate || ''
    };
    state.progressNotes.unshift(note);
    saveState();
    emit('data-updated', 'notes');
    return note;
  }

  function addAttachment(payload) {
    const u = getCurrentUser();
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const att = {
      id: genId('ATT'),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      fileName: payload.fileName,
      category: payload.category || 'Clinical Attachment',
      uploadedBy: u.fullName,
      date: MedoraAHPData.TODAY
    };
    state.attachments.unshift(att);
    saveState();
    emit('data-updated', 'attachments');
    return att;
  }

  // Therapy Plans (AHP-P1-007)
  function saveTherapyPlan(payload) {
    const u = getCurrentUser();
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const plan = {
      id: 'TP-2026-' + Math.floor(10 + Math.random() * 89),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      mrn: pat.mrn,
      linkedAssessmentId: payload.linkedAssessmentId || '',
      linkedOverallCarePlan: payload.linkedOverallCarePlan || pat.overallCarePlan,
      title: payload.title,
      discipline: u.discipline,
      objectives: payload.objectives,
      interventions: payload.interventions,
      startDate: payload.startDate,
      expectedEndDate: payload.expectedEndDate || '',
      frequency: payload.frequency,
      duration: payload.duration,
      reviewDate: payload.reviewDate || '',
      instructions: payload.instructions || '',
      status: payload.status || 'Active',
      sessionsCompleted: 0,
      closureReason: '',
      outcomeSummary: '',
      goals: (payload.goals || []).map((g, i) => ({
        id: 'G-' + Date.now() + '-' + i,
        description: g.description,
        baseline: g.baseline || 'Unrecorded',
        expectedOutcome: g.expectedOutcome || '',
        targetDate: g.targetDate || '',
        progressStatus: g.progressStatus || 'Not Started'
      }))
    };
    state.therapyPlans.unshift(plan);
    saveState();
    emit('data-updated', 'therapyPlans');
    return plan;
  }

  function updateGoalStatus(planId, goalId, status) {
    const plan = state.therapyPlans.find(p => p.id === planId && p.facilityId === activeFacilityId);
    if (!plan) return false;
    const g = plan.goals.find(x => x.id === goalId);
    if (!g) return false;
    g.progressStatus = status;
    saveState();
    emit('data-updated', 'therapyPlans');
    return true;
  }

  function closeTherapyPlan(planId, reason, outcome) {
    const plan = state.therapyPlans.find(p => p.id === planId && p.facilityId === activeFacilityId);
    if (!plan) return false;
    plan.status = 'Closed';
    plan.closureReason = reason;
    plan.outcomeSummary = outcome;
    plan.closedDate = MedoraAHPData.TODAY;
    saveState();
    emit('data-updated', 'therapyPlans');
    return true;
  }

  // Sessions & Overlap Validation (AHP-P1-008)
  function timeToMin(t) {
    const [h, m] = String(t || '00:00').split(':').map(Number);
    return (h * 60) + (m || 0);
  }

  function validateSessionSlot(date, startTime, duration, excludeId) {
    const u = getCurrentUser();
    const sStart = timeToMin(startTime);
    const sEnd = sStart + Number(duration || 30);

    // Check working hours
    if (u && u.workingHours) {
      const wStart = timeToMin(u.workingHours.start);
      const wEnd = timeToMin(u.workingHours.end);
      if (sStart < wStart || sEnd > wEnd) {
        return { ok: false, message: `Session falls outside your configured working hours (${u.workingHours.start}–${u.workingHours.end}).` };
      }
    }

    // Check overlap across ALL non-cancelled sessions for this professional on that date
    const conflict = state.sessions.find(s => {
      if (s.id === excludeId) return false;
      if (s.status === 'Cancelled' || s.status === 'No-show') return false;
      if (s.date !== date) return false;
      const eStart = timeToMin(s.startTime);
      const eEnd = eStart + Number(s.duration || 30);
      return sStart < eEnd && sEnd > eStart;
    });

    if (conflict) {
      return { ok: false, message: `Overlaps with existing session for ${conflict.patientName} at ${conflict.startTime} (${conflict.duration} min).` };
    }
    return { ok: true };
  }

  function bookSession(payload) {
    const check = validateSessionSlot(payload.date, payload.startTime, payload.duration, null);
    if (!check.ok) return check;
    const u = getCurrentUser();
    const pat = getPatientById(payload.patientId);
    if (!pat) return { ok: false, message: 'Please select an existing authorized patient.' };

    const ses = {
      id: 'SES-2026-' + Math.floor(400 + Math.random() * 599),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      mrn: pat.mrn,
      planId: payload.planId || '',
      type: payload.type,
      date: payload.date,
      startTime: payload.startTime,
      duration: Number(payload.duration),
      mode: payload.mode,
      location: payload.mode === 'Virtual' ? 'MEDORA Telehealth Room' : (payload.location || getActiveFacility().name),
      professionalId: u.id,
      professionalName: u.fullName,
      instructions: payload.instructions || '',
      status: 'Scheduled',
      cancelReason: '',
      notesCompleted: false
    };
    state.sessions.push(ses);
    saveState();
    emit('data-updated', 'sessions');
    return { ok: true, session: ses };
  }

  function updateSessionStatus(sessionId, newStatus, extra) {
    const ses = state.sessions.find(s => s.id === sessionId && s.facilityId === activeFacilityId);
    if (!ses) return false;
    const prev = ses.status;
    ses.status = newStatus;
    if (extra && extra.cancelReason) ses.cancelReason = extra.cancelReason;
    if (extra && extra.date && extra.startTime) {
      const check = validateSessionSlot(extra.date, extra.startTime, ses.duration, ses.id);
      if (!check.ok) return check;
      ses.date = extra.date;
      ses.startTime = extra.startTime;
    }
    // Increment therapy plan completed session count — NEVER auto-mark goals achieved
    if (newStatus === 'Completed' && prev !== 'Completed' && ses.planId) {
      const plan = state.therapyPlans.find(p => p.id === ses.planId);
      if (plan) plan.sessionsCompleted = (plan.sessionsCompleted || 0) + 1;
    }
    saveState();
    emit('data-updated', 'sessions');
    return { ok: true, session: ses };
  }

  // Tasks (AHP-P1-009)
  function updateTaskStatus(taskId, status) {
    const t = state.tasks.find(x => x.id === taskId && x.facilityId === activeFacilityId);
    if (!t) return false;
    t.status = status;
    saveState();
    emit('data-updated', 'tasks');
    return true;
  }

  function addTaskNote(taskId, note) {
    const t = state.tasks.find(x => x.id === taskId && x.facilityId === activeFacilityId);
    if (!t || !note.trim()) return false;
    t.notes = t.notes || [];
    t.notes.push(`${MedoraAHPData.TODAY}: ${note.trim()}`);
    saveState();
    emit('data-updated', 'tasks');
    return true;
  }

  // Messaging (AHP-P1-011)
  function sendMessage(threadId, text, attachmentName) {
    const th = state.messages.find(m => m.id === threadId && m.facilityId === activeFacilityId);
    const u = getCurrentUser();
    if (!th || !text.trim()) return false;
    th.thread.push({
      sender: u.fullName,
      isMe: true,
      text: text.trim(),
      attachment: attachmentName || '',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    saveState();
    emit('data-updated', 'messages');
    return true;
  }

  function createThread(recipientId, patientId, firstText) {
    const u = getCurrentUser();
    const rec = MedoraAHPData.CARE_TEAM.find(c => c.id === recipientId);
    const pat = patientId ? getPatientById(patientId) : null;
    if (!rec) return null;
    const th = {
      id: genId('MSG-TH'),
      facilityId: activeFacilityId,
      participantId: rec.id,
      participantName: rec.name,
      participantRole: rec.role,
      patientId: pat ? pat.id : '',
      patientName: pat ? pat.name : '',
      unread: 0,
      thread: firstText ? [{
        sender: u.fullName,
        isMe: true,
        text: firstText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }] : []
    };
    state.messages.unshift(th);
    saveState();
    emit('data-updated', 'messages');
    return th;
  }

  function markThreadRead(threadId) {
    const th = state.messages.find(m => m.id === threadId);
    if (th && th.unread > 0) {
      th.unread = 0;
      saveState();
      emit('data-updated', 'messages');
    }
  }

  // Consent Access Requests (AHP-P1-013)
  function submitAccessRequest(payload) {
    const pat = getPatientById(payload.patientId);
    if (!pat) return null;
    const req = {
      id: genId('REQ-CNS'),
      facilityId: activeFacilityId,
      patientId: pat.id,
      patientName: pat.name,
      mrn: pat.mrn,
      requestedInfo: payload.requestedInfo,
      purpose: payload.purpose,
      justification: payload.justification,
      duration: payload.duration,
      submittedDate: MedoraAHPData.TODAY,
      status: 'Pending' // AHP can NEVER self-approve
    };
    state.accessRequests.unshift(req);
    saveState();
    emit('data-updated', 'consent');
    return req;
  }

  function markNotificationRead(id) {
    const n = state.notifications.find(x => x.id === id);
    if (n) { n.read = true; saveState(); emit('data-updated', 'notifications'); }
  }

  function updateSettings(patch) {
    state.settings = Object.assign({}, state.settings, patch);
    saveState();
    emit('settings-updated', state.settings);
  }

  // Summary metrics for Dashboard
  function getDashboardMetrics() {
    const today = MedoraAHPData.TODAY;
    const sessionsToday = getSessions().filter(s => s.date === today && s.status !== 'Cancelled');
    const patients = getPatients();
    const pendingTasks = getTasks().filter(t => t.status !== 'Completed');
    const followUps = getTherapyPlans().filter(p => p.status === 'Active' && p.reviewDate);
    return {
      todaysSessions: sessionsToday.length,
      assignedPatients: patients.length,
      pendingTasks: pendingTasks.length,
      carePlanFollowUps: followUps.length
    };
  }

  return {
    subscribe,
    isAuthenticated, getCurrentUser, login, logout, findUserByIdentifier, resetPassword, changePassword, updateProfile,
    setDirty, isDirty,
    getAuthorizedFacilities, getActiveFacility, switchFacility, setSelectedPatientId, getSelectedPatientId,
    getPatients, getPatientById, getReferrals, getAssessments, getSessionNotes, getProgressNotes, getAttachments,
    getTherapyPlans, getSessions, getTasks, getMessages, getConsents, getAccessRequests, getNotifications,
    getSettings, getCareTeam, getDisciplineTemplate, getDashboardMetrics,
    acceptReferral, declineReferral, saveOutgoingReferral,
    saveAssessment, addAssessmentAmendment, addSessionNote, addProgressNote, addAttachment,
    saveTherapyPlan, updateGoalStatus, closeTherapyPlan,
    validateSessionSlot, bookSession, updateSessionStatus,
    updateTaskStatus, addTaskNote,
    sendMessage, createThread, markThreadRead,
    submitAccessRequest, markNotificationRead, updateSettings
  };
})();
