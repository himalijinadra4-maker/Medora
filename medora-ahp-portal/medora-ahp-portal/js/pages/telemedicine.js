/**
 * MEDORA AHP PORTAL — TELEMEDICINE (AHP-P1-012)
 * Uses the exact same session records as Session Scheduling.
 * Proper landing page first; Virtual Session Room with video/audio toggles,
 * in-call chat, in-call documentation, and End Session opening notes WITHOUT auto-completing them.
 */

window.TelemedicinePage = (function() {
  'use strict';

  let activeTab = 'today';
  let activeSessionId = null;
  let searchQ = '';
  let micOn = true;
  let camOn = true;
  let audioOnly = false;
  let callChat = [];

  function render(container, params) {
    if (params && params.sessionId) {
      activeSessionId = params.sessionId;
    }
    if (activeSessionId) {
      const ses = MedoraStore.getSessions().find(s => s.id === activeSessionId);
      if (ses) { renderRoom(container, ses); return; }
      activeSessionId = null;
    }
    renderLanding(container);
  }

  function renderLanding(container) {
    const esc = MedoraComponents.esc;
    const today = MedoraAHPData.TODAY;
    const virtuals = MedoraStore.getSessions().filter(s => s.mode === 'Virtual');
    const todayList = virtuals.filter(s => s.date === today && s.status !== 'Cancelled');
    const upcoming = virtuals.filter(s => s.date >= today && ['Scheduled', 'In Progress'].includes(s.status));
    const completed = virtuals.filter(s => s.status === 'Completed');

    const map = { today: todayList, upcoming, completed, history: virtuals };
    const list = (map[activeTab] || todayList).filter(s =>
      !searchQ || s.patientName.toLowerCase().includes(searchQ) || s.mrn.toLowerCase().includes(searchQ) || s.type.toLowerCase().includes(searchQ)
    );

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Telemedicine</h1>
          <div class="text-sub">Virtual sessions synchronized with Session Scheduling. Live video transport is simulated in this prototype.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('scheduling?action=book')">${MedoraComponents.getIcon('plus')} Schedule Virtual Session</button>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'today' ? 'active' : ''}" onclick="TelemedicinePage.setTab('today')">Today's Virtual Sessions (${todayList.length})</button>
          <button class="ahp-tab ${activeTab === 'upcoming' ? 'active' : ''}" onclick="TelemedicinePage.setTab('upcoming')">Upcoming (${upcoming.length})</button>
          <button class="ahp-tab ${activeTab === 'completed' ? 'active' : ''}" onclick="TelemedicinePage.setTab('completed')">Completed (${completed.length})</button>
          <button class="ahp-tab ${activeTab === 'history' ? 'active' : ''}" onclick="TelemedicinePage.setTab('history')">Session History (${virtuals.length})</button>
        </div>

        <div class="ahp-toolbar">
          <div class="ahp-search-box">
            ${MedoraComponents.getIcon('search')}
            <input class="form-control" id="tele-search" value="${esc(searchQ)}" placeholder="Search patient name, MRN, or session type..." />
          </div>
        </div>

        ${list.length === 0 ? `<div class="ahp-empty-state">No virtual sessions found in this view.</div>` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Patient</th><th>Session Type</th><th>Date &amp; Time</th><th>Duration</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${list.map(s => `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(s.patientName, 30)}
                        <div>
                          <div class="semibold">${esc(s.patientName)}</div>
                          <div class="text-sub text-mono">${esc(s.mrn)}</div>
                        </div>
                      </div>
                    </td>
                    <td>${esc(s.type)}</td>
                    <td>${esc(s.date)} · ${esc(s.startTime)}</td>
                    <td>${s.duration} min</td>
                    <td>${MedoraComponents.renderBadge(s.status)}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${['Scheduled', 'In Progress'].includes(s.status)
                        ? `<button class="btn btn-primary btn-sm" onclick="TelemedicinePage.joinSession('${s.id}')">Join Session</button>`
                        : `<button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments?tab=session-notes&patientId=${s.patientId}')">View Notes</button>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    const si = document.getElementById('tele-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); renderLanding(container); };
  }

  function renderRoom(container, ses) {
    const esc = MedoraComponents.esc;
    const u = MedoraStore.getCurrentUser();

    container.innerHTML = `
      <div style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center;">
        <button class="btn btn-secondary btn-sm" onclick="TelemedicinePage.exitRoom()">${MedoraComponents.getIcon('chevronLeft')} Back to Telemedicine</button>
        <div class="text-sub">Session <span class="text-mono">${esc(ses.id)}</span> · ${esc(ses.patientName)} (${esc(ses.mrn)}) · ${MedoraComponents.renderBadge(ses.status)}</div>
      </div>

      <div class="ahp-video-layout">
        <div>
          <div class="ahp-video-stage">
            <div style="font-size:12px; opacity:0.75; margin-bottom:8px;">${audioOnly ? 'Audio-Only Telehealth Session' : 'Simulated Patient Video Stream'}</div>
            <div style="width:76px; height:76px; border-radius:50%; background:#334155; display:flex; align-items:center; justify-content:center; font-size:24px; font-weight:700; margin-bottom:10px;">${esc(ses.patientName.split(' ').map(x => x[0]).join('').slice(0,2))}</div>
            <div class="semibold" style="font-size:16px;">${esc(ses.patientName)}</div>
            <div style="font-size:12px; opacity:0.8;">${esc(ses.type)} · ${ses.duration} min</div>
            <div class="ahp-video-pip">
              <div class="semibold">${camOn && !audioOnly ? 'Camera On' : 'Camera Off'}</div>
              <div style="opacity:0.75;">${esc(u.fullName)}</div>
            </div>
          </div>

          <div class="ahp-video-controls">
            <button class="btn ${micOn ? 'btn-secondary' : 'btn-danger'} btn-sm" onclick="TelemedicinePage.toggleMic()">${MedoraComponents.getIcon('mic')} Mic: ${micOn ? 'On' : 'Muted'}</button>
            <button class="btn ${camOn ? 'btn-secondary' : 'btn-danger'} btn-sm" onclick="TelemedicinePage.toggleCam()">${MedoraComponents.getIcon('telemedicine')} Cam: ${camOn ? 'On' : 'Off'}</button>
            <button class="btn ${audioOnly ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="TelemedicinePage.toggleAudioOnly()">Audio Mode: ${audioOnly ? 'On' : 'Off'}</button>
            <button class="btn btn-danger btn-sm" onclick="TelemedicinePage.endSession('${ses.id}')">End Session</button>
          </div>
        </div>

        <div class="card" style="display:flex; flex-direction:column; gap:12px;">
          <div>
            <h3 style="margin-bottom:6px;">In-Call Documentation</h3>
            <textarea class="form-control" id="tele-note" rows="4" placeholder="Capture clinical observations during the session..."></textarea>
            <div class="text-sub" style="margin-top:4px;">Ending the call will NOT automatically mark documentation as completed.</div>
          </div>
          <div style="border-top:1px solid var(--border-light); padding-top:10px; flex:1;">
            <h3 style="margin-bottom:6px;">In-Call Chat</h3>
            <div style="max-height:140px; overflow-y:auto; margin-bottom:8px; display:flex; flex-direction:column; gap:6px;">
              ${callChat.length === 0 ? '<div class="text-sub">No chat messages yet.</div>' : callChat.map(c => `<div style="padding:5px 8px; background:var(--app-bg); border-radius:4px; font-size:12px;"><strong>${esc(c.sender)}:</strong> ${esc(c.text)}</div>`).join('')}
            </div>
            <form id="tele-chat-form" class="flex gap-2">
              <input class="form-control" id="tele-chat-input" style="height:32px;" placeholder="Message patient..." />
              <button type="submit" class="btn btn-primary btn-sm">Send</button>
            </form>
          </div>
        </div>
      </div>
    `;

    document.getElementById('tele-chat-form').onsubmit = (e) => {
      e.preventDefault();
      const v = document.getElementById('tele-chat-input').value.trim();
      if (!v) return;
      callChat.push({ sender: u.fullName, text: v });
      renderRoom(container, ses);
    };
  }

  function joinSession(id) {
    MedoraStore.updateSessionStatus(id, 'In Progress');
    activeSessionId = id;
    callChat = [];
    MedoraRouter.resolve();
  }

  function exitRoom() { activeSessionId = null; MedoraRouter.resolve(); }
  function toggleMic() { micOn = !micOn; MedoraRouter.resolve(); }
  function toggleCam() { camOn = !camOn; MedoraRouter.resolve(); }
  function toggleAudioOnly() { audioOnly = !audioOnly; MedoraRouter.resolve(); }
  function endSession(id) {
    const ses = MedoraStore.getSessions().find(s => s.id === id);
    MedoraStore.updateSessionStatus(id, 'Completed');
    activeSessionId = null;
    MedoraComponents.showToast('Virtual session ended. Please complete and submit session notes.', 'info');
    MedoraRouter.navigate('telemedicine');
    if (ses) AssessmentsPage.openAddSessionNoteModal(ses.patientId, ses.id);
  }
  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, joinSession, exitRoom, toggleMic, toggleCam, toggleAudioOnly, endSession };
})();
