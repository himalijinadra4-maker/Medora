/**
 * MEDORA DOCTOR PORTAL — TELEMEDICINE VIRTUAL CLINICAL VISITS
 * Live video encounters, multi-action clinical workspace, and synchronized consultation documentation.
 */

window.TelemedicinePage = (function() {
  'use strict';

  let currentTab = 'today';
  let callTimerInterval = null;
  let callSeconds = 0;
  let micActive = true;
  let cameraActive = true;
  let chatOpen = false;
  let hasUnsavedNotes = false;
  let chatMessages = [
    { sender: 'System', text: 'Encrypted telehealth connection established (256-bit AES WebRTC).', time: 'Just now' },
    { sender: 'Patient', text: 'Good morning Dr. Bennett, I am ready for the consultation.', time: 'Just now' }
  ];

  function render(container, params) {
    // If a live room or pre-call is requested with query params or subroute:
    const hash = window.location.hash || '';
    if (params && (params.action === 'room' || params.id || params.patientId || hash.includes('telemedicine/room') || hash.includes('action=room'))) {
      const activeId = params.id || params.patientId || (params.action === 'room' ? params.id : null);
      renderVideoRoom(container, activeId, params);
      return;
    }
    if (params && params.action === 'pre-call') {
      openPreCall(params.id);
      return;
    }

    renderOverview(container);
  }

  // =========================================================================
  // 1. TELEMEDICINE OVERVIEW
  // =========================================================================
  function renderOverview(container) {
    clearInterval(callTimerInterval);
    const facility = MedoraStore.getActiveFacility();
    const allTele = MedoraStore.getTelemedicine();

    const waitingCount = allTele.filter(t => t.status === 'Waiting Room').length;
    const scheduledCount = allTele.filter(t => t.status === 'Scheduled').length;
    const completedCount = allTele.filter(t => t.status === 'Completed').length;

    let filtered = allTele;
    if (currentTab === 'today') filtered = allTele.filter(t => t.status !== 'Completed');
    if (currentTab === 'completed') filtered = allTele.filter(t => t.status === 'Completed');

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Telemedicine</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Manage virtual telehealth encounters and patient digital waiting rooms for <strong>${facility.name}</strong>.
          </div>
        </div>
      </div>

      <!-- Tabs Header -->
      <div class="tabs-header">
        <button class="tab-btn ${currentTab === 'today' ? 'active' : ''}" id="tele-tab-today">
          Today's Virtual Encounters <span class="tab-count">${allTele.filter(t => t.status !== 'Completed').length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'completed' ? 'active' : ''}" id="tele-tab-completed">
          Completed Encounters <span class="tab-count">${completedCount}</span>
        </button>
      </div>

      <!-- Telemedicine Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Scheduled Time</th>
                <th>Patient Details</th>
                <th>Consultation Type</th>
                <th>Chief Reason</th>
                <th>Waiting Status</th>
                <th>Encounter Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">
                    No virtual encounters found matching the active filter.
                  </td>
                </tr>
              ` : filtered.map(t => `
                <tr>
                  <td><strong class="semibold">${t.time}</strong><div class="text-sub">${t.date}</div></td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(t.patientName, null, 28)}
                      <div>
                        <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${t.patientId}')" style="cursor:pointer;">${t.patientName}</div>
                        <div class="text-sub">${t.patientId} · <span style="font-family:monospace;">${t.mrn || ('MRN-' + t.patientId.replace('P-', ''))}</span></div>
                      </div>
                    </div>
                  </td>
                  <td><span class="tag-chip">Video Telehealth</span></td>
                  <td class="truncate" style="max-width:220px;" title="${t.reason}">${t.reason}</td>
                  <td>
                    <span style="font-size:12px; color:${t.status === 'Waiting Room' ? 'var(--mint-text)' : 'var(--text-secondary)'}; font-weight:500;">
                      ${t.waitingStatus}
                    </span>
                  </td>
                  <td>${MedoraComponents.renderBadge(t.status)}</td>
                  <td style="text-align:right;">
                    ${t.status !== 'Completed' ? `
                      <button class="btn btn-mint btn-sm" onclick="TelemedicinePage.openPreCall('${t.id}')">
                        ${MedoraComponents.getIcon('videoOn')} Join Call
                      </button>
                    ` : `
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${t.patientId}&tab=consultations')">
                        View Note
                      </button>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachOverviewListeners(container);
  }

  function attachOverviewListeners(container) {
    const tabToday = container.querySelector('#tele-tab-today');
    const tabComp = container.querySelector('#tele-tab-completed');

    if (tabToday) tabToday.onclick = () => { currentTab = 'today'; renderOverview(container); };
    if (tabComp) tabComp.onclick = () => { currentTab = 'completed'; renderOverview(container); };
  }

  // =========================================================================
  // 2. PRE-CALL SCREEN (DEVICE & CONNECTIVITY PRE-CHECK MODAL)
  // =========================================================================
  function openPreCall(teleId) {
    let tele = null;
    if (teleId) {
      tele = MedoraStore.getTelemedicineById(teleId);
      if (!tele) {
        tele = MedoraStore.getTelemedicine().find(t => t.id === teleId || t.patientId === teleId);
      }
    }
    if (!tele) {
      const pat = MedoraStore.getPatientById(teleId);
      if (pat) {
        tele = {
          id: 'TEL-' + Math.floor(800 + Math.random() * 200),
          patientId: pat.id,
          patientName: pat.name,
          mrn: pat.mrn || ('MRN-' + pat.id.replace('P-', '')),
          time: 'Now',
          date: new Date().toISOString().split('T')[0],
          reason: (pat.conditions && pat.conditions[0]) ? pat.conditions[0] + ' Virtual Follow-up' : 'Scheduled Telehealth Encounter',
          waitingStatus: 'Patient Ready in Waiting Room',
          status: 'Waiting Room',
          duration: 'Scheduled 20 min'
        };
      } else {
        tele = MedoraStore.getTelemedicine()[0];
      }
    }

    micActive = true;
    cameraActive = true;

    const bodyHtml = `
      <div style="text-align:center;">
        <div style="background:#111413; border-radius:8px; height:200px; display:flex; align-items:center; justify-content:center; color:#FFF; margin-bottom:16px; position:relative; overflow:hidden;">
          <div id="precall-cam-preview" style="width:100%; height:100%; display:flex; align-items:center; justify-content:center; background:#1C211F;">
            <svg width="68" height="68" viewBox="0 0 68 68" fill="none">
              <rect width="68" height="68" rx="34" fill="#2A302D"/>
              <circle cx="34" cy="26" r="14" fill="#4B5550"/>
              <ellipse cx="34" cy="54" rx="24" ry="16" fill="#4B5550"/>
            </svg>
          </div>
          <div style="position:absolute; bottom:10px; left:10px; background:rgba(0,0,0,0.65); backdrop-filter:blur(4px); padding:3px 10px; border-radius:4px; font-size:11.5px; color:#FFF;">
            Dr. Sarah Bennett, MD (Camera & Mic Active)
          </div>
          <div style="position:absolute; top:10px; right:10px; background:rgba(16,185,129,0.85); color:#FFF; font-size:10.5px; font-weight:600; padding:2px 8px; border-radius:12px;">
            HD Stream Ready
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:12px; margin-bottom:18px;">
          <button class="btn btn-secondary btn-sm" id="btn-toggle-precall-mic" style="display:flex; align-items:center; gap:6px;">
            ${MedoraComponents.getIcon('mic')} <span>Mic Active</span>
          </button>
          <button class="btn btn-secondary btn-sm" id="btn-toggle-precall-cam" style="display:flex; align-items:center; gap:6px;">
            ${MedoraComponents.getIcon('videoOn')} <span>Camera Active</span>
          </button>
        </div>

        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px; text-align:left; font-size:12.5px;">
          <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
            <div>Patient: <strong>${tele.patientName}</strong> (${tele.patientId})</div>
            <span class="tag-chip" style="font-family:monospace; font-size:11px;">${tele.id}</span>
          </div>
          <div style="color:var(--text-secondary); margin-bottom:4px;">Encounter Reason: <strong>${tele.reason}</strong></div>
          <div style="color:var(--mint-text); font-weight:600;">Status: ${tele.waitingStatus}</div>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Telemedicine Device & Connectivity Pre-Check',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-enter-room" style="display:flex; align-items:center; gap:6px;">
          ${MedoraComponents.getIcon('videoOn')} Join Consultation Room
        </button>
      `,
      onRender: (overlay) => {
        const micBtn = overlay.querySelector('#btn-toggle-precall-mic');
        const camBtn = overlay.querySelector('#btn-toggle-precall-cam');
        const enterBtn = overlay.querySelector('#btn-enter-room');

        if (micBtn) {
          micBtn.onclick = () => {
            micActive = !micActive;
            micBtn.innerHTML = micActive ? `${MedoraComponents.getIcon('mic')} <span>Mic Active</span>` : `${MedoraComponents.getIcon('micOff')} <span>Mic Muted</span>`;
            micBtn.style.color = micActive ? 'inherit' : 'var(--critical)';
          };
        }

        if (camBtn) {
          camBtn.onclick = () => {
            cameraActive = !cameraActive;
            camBtn.innerHTML = cameraActive ? `${MedoraComponents.getIcon('videoOn')} <span>Camera Active</span>` : `${MedoraComponents.getIcon('videoOff')} <span>Camera Off</span>`;
            const preview = overlay.querySelector('#precall-cam-preview');
            if (preview) preview.style.opacity = cameraActive ? '1' : '0.2';
          };
        }

        if (enterBtn) {
          enterBtn.onclick = () => {
            MedoraComponents.closeModal();
            MedoraRouter.navigate(`telemedicine/room?id=${encodeURIComponent(tele.id)}&patientId=${encodeURIComponent(tele.patientId)}`);
          };
        }
      }
    });
  }

  // =========================================================================
  // 3. LIVE VIDEO CONSULTATION ROOM WITH FULL CLINICAL WORKSPACE
  // =========================================================================
  function renderVideoRoom(container, teleId, params) {
    let tele = null;
    if (teleId) {
      tele = MedoraStore.getTelemedicineById(teleId);
      if (!tele) {
        tele = MedoraStore.getTelemedicine().find(t => t.id === teleId || t.patientId === teleId);
      }
    }
    if (!tele && params && params.patientId) {
      tele = MedoraStore.getTelemedicine().find(t => t.patientId === params.patientId);
    }
    if (!tele) {
      const pId = (params && params.patientId) || teleId;
      const pat = MedoraStore.getPatientById(pId);
      if (pat) {
        tele = {
          id: 'TEL-' + Math.floor(800 + Math.random() * 200),
          patientId: pat.id,
          patientName: pat.name,
          mrn: pat.mrn || ('MRN-' + pat.id.replace('P-', '')),
          time: 'Now',
          date: new Date().toISOString().split('T')[0],
          reason: (pat.conditions && pat.conditions[0]) ? pat.conditions[0] + ' Virtual Follow-up' : 'Scheduled Telehealth Encounter',
          waitingStatus: 'Patient Connected',
          status: 'In Progress',
          duration: 'Scheduled 20 min'
        };
      } else {
        tele = MedoraStore.getTelemedicine()[0];
      }
    }

    const patient = MedoraStore.getPatientById(tele.patientId) || MedoraStore.getPatients()[0];
    const facility = MedoraStore.getActiveFacility();
    const vitals = patient.vitals || {};
    const patientMrn = patient.mrn || ('MRN-' + patient.id.replace('P-', ''));

    // Check existing consultation or draft for this patient
    const existingConsultations = MedoraStore.getConsultations().filter(c => c.patientId === patient.id);
    const latestCns = existingConsultations.length > 0 ? existingConsultations[0] : null;

    let diagnosesList = patient.conditions ? [...patient.conditions] : ['Chronic Care Management'];
    hasUnsavedNotes = false;

    const initialDraft = {
      chiefComplaint: tele.reason || (patient.conditions ? patient.conditions[0] : 'Virtual Care Visit'),
      subjective: (latestCns && latestCns.soap && latestCns.soap.subjective) ? latestCns.soap.subjective : `Patient reports compliance with prescribed therapy. No acute chest pain, dyspnea, or dizziness. Remote telemetry log reviewed with physician.`,
      objective: (latestCns && latestCns.soap && latestCns.soap.objective) ? latestCns.soap.objective : `Visual respiratory effort unlabored. Speech clear and oriented. Home vitals: BP ${vitals.bp || '124/80 mmHg'}, HR ${vitals.hr || '72 bpm'}, SpO2 ${vitals.spo2 || '98%'}.`,
      assessment: (latestCns && latestCns.soap && latestCns.soap.assessment) ? latestCns.soap.assessment : `${patient.conditions ? patient.conditions.join(', ') : 'Stable Condition'} — compensated, stable outpatient course.`,
      treatmentPlan: (latestCns && latestCns.treatmentInstructions) ? latestCns.treatmentInstructions : 'Continue current medication regimen without titration. Maintain low-sodium nutrition and daily home telemetry checks.',
      clinicalNotes: (latestCns && latestCns.additionalNotes) ? latestCns.additionalNotes : 'Telemedicine consultation conducted via encrypted video stream. Patient identity, physical comfort, and telemetry corroborated.',
      followupInstructions: 'Promptly contact clinic or seek emergency care upon sudden symptom exacerbation. Routine follow-up scheduled.',
      nextFollowUpDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };

    callSeconds = 0;
    clearInterval(callTimerInterval);
    micActive = true;
    cameraActive = true;
    chatOpen = false;

    container.innerHTML = `
      <!-- Top Patient & Doctor Live Identity Banner -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
          <h2 style="font-size:16px; margin:0; display:flex; align-items:center; gap:8px;">
            ${MedoraComponents.getIcon('videoOn')} Live Teleconsultation Screen
          </h2>
          <span class="tag-chip" style="background:#E1F0EA; color:#215C49; font-weight:600; display:inline-flex; align-items:center; gap:6px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#10B981;"></span>
            Encrypted Connection Active (WebRTC)
          </span>
          <span style="font-size:12px; color:var(--text-secondary);">
            Doctor: <strong>Dr. Sarah Bennett, MD</strong> · Facility: <strong>${facility.name}</strong>
          </span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <button class="btn btn-secondary btn-sm" id="btn-top-exit-call">
            ${MedoraComponents.getIcon('chevronLeft')} Return to Patients
          </button>
        </div>
      </div>

      <!-- Main Room Two-Column Layout -->
      <div class="telemedicine-room-container">
        <!-- 1. LEFT COLUMN: Live Teleconsultation Video Stage -->
        <div class="telemedicine-video-stage" id="tele-video-stage">
          <!-- Top Stream Overlay: Patient Identity & Call Timer -->
          <div class="telemedicine-stream-overlay">
            <div style="background:rgba(0,0,0,0.72); backdrop-filter:blur(6px); color:#FFF; padding:6px 14px; border-radius:8px; font-size:12.5px; font-weight:600; display:flex; align-items:center; gap:8px;">
              <span>${patient.name}</span>
              <span style="opacity:0.75; font-size:11px;">(${patient.id} · ${patientMrn})</span>
              <span style="background:rgba(255,255,255,0.15); padding:1px 6px; border-radius:4px; font-size:11px;">${patient.age}y ${patient.gender}</span>
            </div>
            <div class="call-timer-badge">
              <span class="call-timer-dot"></span>
              <span id="call-timer-display">00:00</span>
            </div>
          </div>

          <!-- Main Patient Video Frame (High quality grayscale illustration / stream) -->
          <div class="telemedicine-main-stream" id="patient-video-stream">
            <svg width="100%" height="100%" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <rect width="600" height="400" fill="#141716"/>
              <!-- Grid Background Lines -->
              <line x1="0" y1="100" x2="600" y2="100" stroke="#1F2422" stroke-width="1"/>
              <line x1="0" y1="200" x2="600" y2="200" stroke="#1F2422" stroke-width="1"/>
              <line x1="0" y1="300" x2="600" y2="300" stroke="#1F2422" stroke-width="1"/>
              <line x1="150" y1="0" x2="150" y2="400" stroke="#1F2422" stroke-width="1"/>
              <line x1="300" y1="0" x2="300" y2="400" stroke="#1F2422" stroke-width="1"/>
              <line x1="450" y1="0" x2="450" y2="400" stroke="#1F2422" stroke-width="1"/>

              <!-- Patient Portrait Silhouette -->
              <circle cx="300" cy="155" r="65" fill="#2E3532"/>
              <ellipse cx="300" cy="325" rx="135" ry="105" fill="#2E3532"/>

              <!-- Live Audio / Waveform Visualizer -->
              <rect x="230" y="270" width="6" height="24" rx="3" fill="#4B5550"/>
              <rect x="245" y="260" width="6" height="44" rx="3" fill="#10B981"/>
              <rect x="260" y="250" width="6" height="64" rx="3" fill="#10B981"/>
              <rect x="275" y="240" width="6" height="84" rx="3" fill="#10B981"/>
              <rect x="290" y="235" width="6" height="94" rx="3" fill="#10B981"/>
              <rect x="305" y="235" width="6" height="94" rx="3" fill="#10B981"/>
              <rect x="320" y="240" width="6" height="84" rx="3" fill="#10B981"/>
              <rect x="335" y="250" width="6" height="64" rx="3" fill="#10B981"/>
              <rect x="350" y="260" width="6" height="44" rx="3" fill="#10B981"/>
              <rect x="365" y="270" width="6" height="24" rx="3" fill="#4B5550"/>

              <text x="300" y="380" text-anchor="middle" fill="#88928E" font-size="13" font-family="Inter, sans-serif">
                ${patient.name} — Live Patient Video Feed (Connected)
              </text>
            </svg>

            <!-- Small Doctor Picture-in-Picture (PIP) Preview -->
            <div class="telemedicine-pip-stream" id="doctor-pip" title="Your Camera Feed">
              <svg width="100%" height="100%" viewBox="0 0 160 110" fill="none">
                <rect width="160" height="110" fill="#2A302D"/>
                <circle cx="80" cy="45" r="22" fill="#4B5550"/>
                <ellipse cx="80" cy="95" rx="45" ry="30" fill="#4B5550"/>
                <text x="80" y="102" text-anchor="middle" fill="#FFFFFF" font-size="9" font-family="Inter, sans-serif">Dr. Sarah Bennett (You)</text>
              </svg>
            </div>

            <!-- In-Call Consultation Chat Panel (Slide-over drawer) -->
            <div id="tele-chat-panel" style="position:absolute; top:56px; right:16px; bottom:80px; width:280px; background:rgba(23,26,25,0.95); backdrop-filter:blur(8px); border:1px solid rgba(255,255,255,0.15); border-radius:8px; display:${chatOpen ? 'flex' : 'none'}; flex-direction:column; z-index:25; overflow:hidden;">
              <div style="padding:10px 12px; border-bottom:1px solid rgba(255,255,255,0.1); color:#FFF; font-size:12px; font-weight:600; display:flex; justify-content:space-between; align-items:center;">
                <span>Consultation Chat</span>
                <span id="btn-close-chat" style="cursor:pointer; font-size:14px; opacity:0.7;">✕</span>
              </div>
              <div id="tele-chat-history" style="flex:1; overflow-y:auto; padding:10px; font-size:11.5px; display:flex; flex-direction:column; gap:8px;">
                ${chatMessages.map(m => `
                  <div style="background:${m.sender === 'Doctor' ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.08)'}; padding:6px 10px; border-radius:6px; color:#EEE;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:2px; font-size:10px; opacity:0.7;">
                      <strong>${m.sender}</strong> <span>${m.time}</span>
                    </div>
                    <div>${m.text}</div>
                  </div>
                `).join('')}
              </div>
              <div style="padding:8px; border-top:1px solid rgba(255,255,255,0.1); display:flex; gap:6px;">
                <input type="text" id="tele-chat-input" class="form-control" placeholder="Type message..." style="height:28px; font-size:11px; background:#111; color:#FFF; border-color:#333;" />
                <button class="btn btn-primary btn-sm" id="btn-tele-send-chat" style="height:28px; padding:0 8px; font-size:11px;">Send</button>
              </div>
            </div>
          </div>

          <!-- Bottom Call Controls Bar -->
          <div class="telemedicine-controls-bar">
            <button class="call-ctrl-btn" id="btn-call-mic" title="Toggle Microphone (On/Off)">
              ${MedoraComponents.getIcon('mic')}
            </button>
            <button class="call-ctrl-btn" id="btn-call-cam" title="Toggle Camera (On/Off)">
              ${MedoraComponents.getIcon('videoOn')}
            </button>
            <button class="call-ctrl-btn" id="btn-call-max" title="Full-Screen Control">
              ${MedoraComponents.getIcon('maximize')}
            </button>
            <button class="call-ctrl-btn ${chatOpen ? 'active' : ''}" id="btn-call-chat" title="Consultation Chat">
              ${MedoraComponents.getIcon('messages')}
            </button>
            <button class="call-ctrl-btn btn-end-call" id="btn-end-call" title="Conclude Virtual Encounter">
              ${MedoraComponents.getIcon('phoneOff')}
            </button>
          </div>
        </div>

        <!-- 2. RIGHT COLUMN: Quick Clinical Actions & Compact Consultation Form -->
        <div class="card" style="display:flex; flex-direction:column; padding:0; overflow:hidden; height:100%; border:1px solid var(--border-color); background:#FFF;">
          <!-- Panel Header: Title & Patient Context -->
          <div class="card-header" style="padding:12px 16px; margin:0; border-bottom:1px solid var(--border-color); background:#FAFCFB; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div class="card-title" style="font-size:13.5px; display:flex; align-items:center; gap:6px;">
                ${MedoraComponents.getIcon('consultations')} Consultation Documentation
              </div>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
                ${patient.name} (${patient.id}) · Consent: <strong style="color:var(--mint-text);">${patient.consentStatus || 'Approved'}</strong>
              </div>
            </div>
            <span class="badge ${patient.flags && patient.flags.includes('High Risk') ? 'badge-critical' : 'badge-neutral'}" style="font-size:10px;">
              ${patient.flags && patient.flags.includes('High Risk') ? 'High Risk' : 'Standard'}
            </span>
          </div>

          <!-- Quick Clinical Actions Bar (4 Clickable Actions with Auto-Populated Patient) -->
          <div style="padding:8px 12px; background:#F5F8F7; border-bottom:1px solid var(--border-light); display:grid; grid-template-columns: repeat(4, 1fr); gap:6px;">
            <button class="btn btn-secondary btn-sm" id="btn-quick-notes" title="Open patient historical clinical notes" style="font-size:11px; padding:5px 6px; justify-content:center; white-space:nowrap;">
              ${MedoraComponents.getIcon('fileText')} Notes
            </button>
            <button class="btn btn-primary btn-sm" id="btn-quick-rx" title="Generate e-Prescription for patient" style="font-size:11px; padding:5px 6px; justify-content:center; white-space:nowrap;">
              ${MedoraComponents.getIcon('plus')} Rx
            </button>
            <button class="btn btn-secondary btn-sm" id="btn-quick-diag" title="Order Diagnostic Lab / Imaging" style="font-size:11px; padding:5px 6px; justify-content:center; white-space:nowrap;">
              ${MedoraComponents.getIcon('activity')} Order Lab
            </button>
            <button class="btn btn-secondary btn-sm" id="btn-quick-careplan" title="Create or Modify Care Plan" style="font-size:11px; padding:5px 6px; justify-content:center; white-space:nowrap;">
              ${MedoraComponents.getIcon('clipboard')} Care Plan
            </button>
          </div>

          <!-- Independently Scrollable Consultation Form -->
          <div id="tele-consultation-scroll-panel" style="flex:1; overflow-y:auto; padding:14px; font-size:12px; display:flex; flex-direction:column; gap:12px;">
            <!-- Patient Banner Card Summary -->
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 12px;">
              <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                <strong>${patient.name}</strong>
                <span class="text-sub" style="font-family:monospace;">${patientMrn}</span>
              </div>
              <div style="font-size:11px; color:var(--text-secondary); line-height:1.4;">
                ${patient.age}y ${patient.gender} · Blood: ${patient.bloodGroup || 'O+'} · Allergies: <span style="color:#B91C1C; font-weight:600;">${(patient.allergies && patient.allergies.length > 0) ? patient.allergies.join(', ') : 'NKDA'}</span>
              </div>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">
                <strong>Active Conditions:</strong> ${(patient.conditions || ['Routine Care']).join(', ')}
              </div>
            </div>

            <!-- Chief Complaint -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Chief Complaint <span class="required">*</span>
              </label>
              <input type="text" class="form-control" id="tele-chief-complaint" value="${initialDraft.chiefComplaint}" style="font-size:12px;" placeholder="e.g. Follow-up consultation" />
            </div>

            <!-- Subjective Observations -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Subjective Observations (Symptoms & Patient Report)
              </label>
              <textarea class="form-control" id="tele-soap-subjective" rows="2" style="font-size:11.5px;" placeholder="Patient reports symptom progression, drug tolerance, visual demeanor...">${initialDraft.subjective}</textarea>
            </div>

            <!-- Objective Observations (Telehealth Exam & Remote Vitals) -->
            <div class="form-group" style="margin-bottom:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <label class="form-label" style="font-size:11.5px; margin-bottom:0; font-weight:600;">
                  Objective Observations (Exam & Telemetry)
                </label>
                <span style="font-size:10.5px; color:var(--text-muted);">BP: ${vitals.bp || '124/80'} · HR: ${vitals.hr || '72 bpm'}</span>
              </div>
              <textarea class="form-control" id="tele-soap-objective" rows="2" style="font-size:11.5px;" placeholder="Visual respiratory effort, remote vital telemetry, demeanor...">${initialDraft.objective}</textarea>
            </div>

            <!-- Clinical Assessment -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Clinical Assessment
              </label>
              <textarea class="form-control" id="tele-soap-assessment" rows="2" style="font-size:11.5px;" placeholder="Clinical diagnostic impression and disease status...">${initialDraft.assessment}</textarea>
            </div>

            <!-- Multiple Diagnoses Interactive Container -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Multiple Diagnoses
              </label>
              <div id="tele-diagnoses-chip-box" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
                ${diagnosesList.map((d, idx) => `
                  <span class="tag-chip" style="background:#EEF2F6; color:var(--text-primary); font-size:11px; padding:3px 8px; display:inline-flex; align-items:center; gap:6px;">
                    ${d} <span class="btn-remove-diag" data-idx="${idx}" style="cursor:pointer; color:var(--text-muted); font-weight:700;">✕</span>
                  </span>
                `).join('')}
              </div>
              <div style="display:flex; gap:6px;">
                <input type="text" class="form-control" id="tele-new-diag-input" placeholder="Add diagnosis (e.g. Essential Hypertension)..." style="height:28px; font-size:11px;" />
                <button class="btn btn-secondary btn-sm" id="btn-add-tele-diag" style="height:28px; padding:0 8px; font-size:11px; white-space:nowrap;">
                  + Add
                </button>
              </div>
            </div>

            <!-- Treatment Plan -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Treatment Plan & Recommendations
              </label>
              <textarea class="form-control" id="tele-treatment-plan" rows="2" style="font-size:11.5px;" placeholder="Medication adjustments, dietary precautions, therapeutic plan...">${initialDraft.treatmentPlan}</textarea>
            </div>

            <!-- Clinical Notes -->
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" style="font-size:11.5px; margin-bottom:4px; font-weight:600;">
                Clinical Notes & Encounter Documentation
              </label>
              <textarea class="form-control" id="tele-clinical-notes" rows="2" style="font-size:11.5px;" placeholder="Detailed physician notes for medical record chart...">${initialDraft.clinicalNotes}</textarea>
            </div>

            <!-- Follow-up Instructions & Next Follow-up Date -->
            <div style="display:grid; grid-template-columns: 1fr 140px; gap:8px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px; margin-bottom:4px; font-weight:600;">
                  Follow-up Instructions
                </label>
                <input type="text" class="form-control" id="tele-followup-instructions" value="${initialDraft.followupInstructions}" style="font-size:11.5px; height:32px;" placeholder="Patient home instructions..." />
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px; margin-bottom:4px; font-weight:600;">
                  Next Follow-up Date
                </label>
                <input type="date" class="form-control" id="tele-next-followup-date" value="${initialDraft.nextFollowUpDate}" style="font-size:11.5px; height:32px;" />
              </div>
            </div>
          </div>

          <!-- Form Actions Footer (Save Draft & Save Consultation) -->
          <div style="padding:10px 14px; border-top:1px solid var(--border-color); background:#FAFCFB; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <button class="btn btn-secondary btn-sm" id="btn-save-tele-draft" style="font-size:11.5px;">
              Save Draft
            </button>
            <button class="btn btn-primary btn-sm" id="btn-save-tele-consultation" style="font-size:11.5px; display:flex; align-items:center; gap:6px;">
              ${MedoraComponents.getIcon('check')} Save Consultation
            </button>
          </div>
        </div>
      </div>
    `;

    // 1. Live Call Timer
    const timerDisplay = container.querySelector('#call-timer-display');
    callTimerInterval = setInterval(() => {
      callSeconds++;
      const m = String(Math.floor(callSeconds / 60)).padStart(2, '0');
      const s = String(callSeconds % 60).padStart(2, '0');
      if (timerDisplay) timerDisplay.textContent = `${m}:${s}`;
    }, 1000);

    // 2. Track Unsaved Changes
    const formFields = container.querySelectorAll('#tele-consultation-scroll-panel input, #tele-consultation-scroll-panel textarea');
    formFields.forEach(f => {
      f.addEventListener('input', () => { hasUnsavedNotes = true; });
    });

    // 3. Quick Clinical Actions Wiring
    const btnQuickNotes = container.querySelector('#btn-quick-notes');
    const btnQuickRx = container.querySelector('#btn-quick-rx');
    const btnQuickDiag = container.querySelector('#btn-quick-diag');
    const btnQuickCarePlan = container.querySelector('#btn-quick-careplan');

    if (btnQuickNotes) {
      btnQuickNotes.onclick = () => {
        MedoraActions.openClinicalNotesModal(patient.id);
      };
    }

    if (btnQuickRx) {
      btnQuickRx.onclick = () => {
        MedoraActions.openNewPrescriptionModal(patient.id);
      };
    }

    if (btnQuickDiag) {
      btnQuickDiag.onclick = () => {
        MedoraActions.openCreateDiagnosticOrderModal(patient.id);
      };
    }

    if (btnQuickCarePlan) {
      btnQuickCarePlan.onclick = () => {
        MedoraActions.openCreateCarePlanModal(patient.id);
      };
    }

    // 4. Diagnoses Dynamic Add/Remove
    function renderDiagChips() {
      const box = container.querySelector('#tele-diagnoses-chip-box');
      if (!box) return;
      box.innerHTML = diagnosesList.map((d, idx) => `
        <span class="tag-chip" style="background:#EEF2F6; color:var(--text-primary); font-size:11px; padding:3px 8px; display:inline-flex; align-items:center; gap:6px;">
          ${d} <span class="btn-remove-diag" data-idx="${idx}" style="cursor:pointer; color:var(--text-muted); font-weight:700;">✕</span>
        </span>
      `).join('');

      box.querySelectorAll('.btn-remove-diag').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-idx'), 10);
          diagnosesList.splice(idx, 1);
          hasUnsavedNotes = true;
          renderDiagChips();
        };
      });
    }

    const btnAddDiag = container.querySelector('#btn-add-tele-diag');
    const diagInput = container.querySelector('#tele-new-diag-input');
    if (btnAddDiag && diagInput) {
      btnAddDiag.onclick = () => {
        const val = diagInput.value.trim();
        if (val && !diagnosesList.includes(val)) {
          diagnosesList.push(val);
          diagInput.value = '';
          hasUnsavedNotes = true;
          renderDiagChips();
        }
      };
      diagInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          btnAddDiag.click();
        }
      };
    }
    renderDiagChips();

    // 5. Gather Consultation Form Data
    function extractConsultationData(status) {
      const cc = container.querySelector('#tele-chief-complaint') ? container.querySelector('#tele-chief-complaint').value.trim() : tele.reason;
      const subj = container.querySelector('#tele-soap-subjective') ? container.querySelector('#tele-soap-subjective').value.trim() : '';
      const obj = container.querySelector('#tele-soap-objective') ? container.querySelector('#tele-soap-objective').value.trim() : '';
      const assess = container.querySelector('#tele-soap-assessment') ? container.querySelector('#tele-soap-assessment').value.trim() : '';
      const plan = container.querySelector('#tele-treatment-plan') ? container.querySelector('#tele-treatment-plan').value.trim() : '';
      const notes = container.querySelector('#tele-clinical-notes') ? container.querySelector('#tele-clinical-notes').value.trim() : '';
      const followupInst = container.querySelector('#tele-followup-instructions') ? container.querySelector('#tele-followup-instructions').value.trim() : '';
      const followupDate = container.querySelector('#tele-next-followup-date') ? container.querySelector('#tele-next-followup-date').value : '';

      return {
        id: (latestCns && latestCns.status === 'Draft') ? latestCns.id : ('CNS-' + Math.floor(100 + Math.random() * 900)),
        patientId: patient.id,
        patientName: patient.name,
        mrn: patientMrn,
        date: new Date().toISOString().split('T')[0],
        time: tele.time || '11:00 AM',
        type: 'Video Telehealth Encounter',
        chiefComplaint: cc,
        duration: `${Math.max(1, Math.ceil(callSeconds / 60))} min`,
        soap: {
          subjective: subj,
          objective: obj,
          assessment: assess,
          plan: plan
        },
        diagnoses: [...diagnosesList],
        finalDiagnosis: diagnosesList.join(', '),
        treatmentInstructions: plan,
        additionalNotes: notes,
        followupInstructions: followupInst,
        nextFollowUpDate: followupDate,
        status: status
      };
    }

    // 6. Save Draft Handler
    const btnSaveDraft = container.querySelector('#btn-save-tele-draft');
    if (btnSaveDraft) {
      btnSaveDraft.onclick = () => {
        const data = extractConsultationData('Draft');
        MedoraStore.updateConsultation(data) || MedoraStore.addConsultation(data);
        hasUnsavedNotes = false;
        MedoraComponents.showToast(`Consultation draft for ${patient.name} saved successfully.`, 'info');
      };
    }

    // 7. Save Consultation (Finalize) Handler
    const btnSaveConsultation = container.querySelector('#btn-save-tele-consultation');
    if (btnSaveConsultation) {
      btnSaveConsultation.onclick = () => {
        const data = extractConsultationData('Completed');
        MedoraStore.updateConsultation(data) || MedoraStore.addConsultation(data);
        hasUnsavedNotes = false;
        MedoraComponents.showToast(`Consultation for ${patient.name} finalized and saved to medical record.`, 'success');
      };
    }

    // 8. Call Control Buttons: Mic, Camera, Fullscreen, Chat, End Call
    const micBtn = container.querySelector('#btn-call-mic');
    const camBtn = container.querySelector('#btn-call-cam');
    const maxBtn = container.querySelector('#btn-call-max');
    const chatBtn = container.querySelector('#btn-call-chat');
    const endBtn = container.querySelector('#btn-end-call');
    const topExitBtn = container.querySelector('#btn-top-exit-call');

    if (micBtn) {
      micBtn.onclick = () => {
        micActive = !micActive;
        micBtn.classList.toggle('off', !micActive);
        micBtn.innerHTML = micActive ? MedoraComponents.getIcon('mic') : MedoraComponents.getIcon('micOff');
        MedoraComponents.showToast(micActive ? 'Microphone unmuted' : 'Microphone muted', 'info');
      };
    }

    if (camBtn) {
      camBtn.onclick = () => {
        cameraActive = !cameraActive;
        camBtn.classList.toggle('off', !cameraActive);
        camBtn.innerHTML = cameraActive ? MedoraComponents.getIcon('videoOn') : MedoraComponents.getIcon('videoOff');
        const pip = container.querySelector('#doctor-pip');
        if (pip) pip.style.opacity = cameraActive ? '1' : '0.2';
        MedoraComponents.showToast(cameraActive ? 'Camera enabled' : 'Camera disabled', 'info');
      };
    }

    if (maxBtn) {
      maxBtn.onclick = () => {
        const stage = container.querySelector('#tele-video-stage');
        if (!document.fullscreenElement) {
          if (stage.requestFullscreen) stage.requestFullscreen();
        } else {
          if (document.exitFullscreen) document.exitFullscreen();
        }
      };
    }

    // Chat Drawer Toggle
    const chatPanel = container.querySelector('#tele-chat-panel');
    const closeChatBtn = container.querySelector('#btn-close-chat');
    const sendChatBtn = container.querySelector('#btn-tele-send-chat');
    const chatInput = container.querySelector('#tele-chat-input');

    if (chatBtn) {
      chatBtn.onclick = () => {
        chatOpen = !chatOpen;
        chatBtn.classList.toggle('active', chatOpen);
        if (chatPanel) chatPanel.style.display = chatOpen ? 'flex' : 'none';
      };
    }

    if (closeChatBtn) {
      closeChatBtn.onclick = () => {
        chatOpen = false;
        if (chatBtn) chatBtn.classList.remove('active');
        if (chatPanel) chatPanel.style.display = 'none';
      };
    }

    if (sendChatBtn && chatInput) {
      const handleSendMessage = () => {
        const text = chatInput.value.trim();
        if (text) {
          chatMessages.push({ sender: 'Doctor', text: text, time: 'Now' });
          const hist = container.querySelector('#tele-chat-history');
          if (hist) {
            hist.innerHTML = chatMessages.map(m => `
              <div style="background:${m.sender === 'Doctor' ? 'rgba(16,185,129,0.2)' : 'rgba(255,255,255,0.08)'}; padding:6px 10px; border-radius:6px; color:#EEE;">
                <div style="display:flex; justify-content:space-between; margin-bottom:2px; font-size:10px; opacity:0.7;">
                  <strong>${m.sender}</strong> <span>${m.time}</span>
                </div>
                <div>${m.text}</div>
              </div>
            `).join('');
            hist.scrollTop = hist.scrollHeight;
          }
          chatInput.value = '';
          MedoraComponents.showToast(`Message sent to ${patient.name}.`, 'info');
        }
      };

      sendChatBtn.onclick = handleSendMessage;
      chatInput.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleSendMessage();
        }
      };
    }

    // End Call & Return Buttons with Unsaved Notes Warning
    function exitCallSafely() {
      if (hasUnsavedNotes) {
        MedoraComponents.confirmDialog(
          'Unsaved Consultation Notes',
          'You have unsaved consultation notes for this encounter. Would you like to save them before ending the session?',
          'Save & Exit',
          () => {
            const data = extractConsultationData('Completed');
            MedoraStore.updateConsultation(data) || MedoraStore.addConsultation(data);
            hasUnsavedNotes = false;
            MedoraStore.updateTelemedicineStatus(tele.id, 'Completed');
            clearInterval(callTimerInterval);
            callTimerInterval = null;
            MedoraComponents.showToast('Encounter and consultation saved.', 'success');
            MedoraRouter.navigate('patients?tab=telemedicine');
          }
        );
        return;
      }

      MedoraComponents.confirmDialog(
        'End Virtual Consultation',
        'Are you sure you want to conclude this telemedicine encounter with ' + patient.name + '? Saved consultation notes are preserved.',
        'Conclude Call',
        () => {
          clearInterval(callTimerInterval);
          callTimerInterval = null;
          MedoraStore.updateTelemedicineStatus(tele.id, 'Completed');
          MedoraComponents.showToast('Telemedicine consultation successfully concluded.', 'success');
          MedoraRouter.navigate('patients?tab=telemedicine');
        }
      );
    }

    if (endBtn) endBtn.onclick = exitCallSafely;
    if (topExitBtn) topExitBtn.onclick = exitCallSafely;
  }

  function confirmExitCall(teleId) {
    clearInterval(callTimerInterval);
    callTimerInterval = null;
    MedoraComponents.confirmDialog(
      'End Virtual Consultation',
      'Are you sure you want to conclude this telemedicine encounter? This will save the session duration and update the appointment status to Completed.',
      'Conclude Call',
      () => {
        MedoraStore.updateTelemedicineStatus(teleId, 'Completed');
        MedoraComponents.showToast('Telemedicine consultation successfully concluded.', 'success');
        MedoraRouter.navigate('patients?tab=telemedicine');
      }
    );
  }

  return {
    render,
    openPreCall,
    confirmExitCall,
    isCallActive: () => Boolean(callTimerInterval),
    hasUnsavedChanges: () => hasUnsavedNotes,
    clearActiveSession: () => {
      if (callTimerInterval) {
        clearInterval(callTimerInterval);
        callTimerInterval = null;
      }
      hasUnsavedNotes = false;
    }
  };
})();
