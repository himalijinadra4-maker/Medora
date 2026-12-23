/**
 * MEDORA AHP PORTAL — SESSION SCHEDULING (AHP-P1-008)
 * Calendar (Day / Week / Month), Upcoming, History, Book Session with working-hours
 * and overlap validation, Reschedule, Cancel (requires reason), Complete Session.
 */

window.SchedulingPage = (function() {
  'use strict';

  let activeTab = 'calendar';
  let calMode = 'week';
  let anchorDate = new Date(MedoraAHPData.TODAY + 'T12:00:00');

  function toIso(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftCalendar(dir) {
    const d = new Date(anchorDate);
    if (calMode === 'day') d.setDate(d.getDate() + dir);
    else if (calMode === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir);
    anchorDate = d;
    MedoraRouter.resolve();
  }

  function goToday() {
    anchorDate = new Date(MedoraAHPData.TODAY + 'T12:00:00');
    MedoraRouter.resolve();
  }

  function formatRangeLabel() {
    if (calMode === 'day') {
      return anchorDate.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
    if (calMode === 'month') {
      return anchorDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    const start = new Date(anchorDate);
    const dow = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - dow);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }

  function render(container, params) {
    if (params && params.action === 'book') {
      openBookModal(params.patientId || '', params.planId || '');
    }
    if (params && params.id) {
      const ses = MedoraStore.getSessions().find(s => s.id === params.id);
      if (ses) openSessionModal(ses);
    }

    const esc = MedoraComponents.esc;
    const all = MedoraStore.getSessions().sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
    const today = MedoraAHPData.TODAY;
    const upcoming = all.filter(s => ['Scheduled', 'In Progress'].includes(s.status));
    const history = all.filter(s => ['Completed', 'Cancelled', 'No-show'].includes(s.status));

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Session Scheduling</h1>
          <div class="text-sub">Shared therapy &amp; telemedicine calendar. Overlap and working-hours validation enabled.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="SchedulingPage.openBookModal()">${MedoraComponents.getIcon('plus')} Book Session</button>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'calendar' ? 'active' : ''}" onclick="SchedulingPage.setTab('calendar')">Calendar View</button>
          <button class="ahp-tab ${activeTab === 'upcoming' ? 'active' : ''}" onclick="SchedulingPage.setTab('upcoming')">Upcoming Sessions (${upcoming.length})</button>
          <button class="ahp-tab ${activeTab === 'history' ? 'active' : ''}" onclick="SchedulingPage.setTab('history')">Session History (${history.length})</button>
        </div>

        ${activeTab === 'calendar' ? `
          <div class="ahp-cal-toolbar">
            <div class="flex items-center gap-2">
              <button type="button" class="btn btn-secondary btn-sm" onclick="SchedulingPage.shiftCalendar(-1)">Prev</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SchedulingPage.goToday()">Today</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="SchedulingPage.shiftCalendar(1)">Next</button>
              <span class="semibold" style="margin-left:6px;font-size:14px;">${esc(formatRangeLabel())}</span>
            </div>
            <div class="flex gap-1">
              <button type="button" class="btn ${calMode === 'day' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="SchedulingPage.setCalMode('day')">Day</button>
              <button type="button" class="btn ${calMode === 'week' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="SchedulingPage.setCalMode('week')">Week</button>
              <button type="button" class="btn ${calMode === 'month' ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="SchedulingPage.setCalMode('month')">Month</button>
            </div>
          </div>
          ${renderCalendarGrid(all, today, calMode)}
        ` : ''}

        ${activeTab === 'upcoming' ? renderSessionTable(upcoming) : ''}
        ${activeTab === 'history' ? renderSessionTable(history) : ''}
      </div>
    `;
  }

  function pillClass(status) {
    if (status === 'Completed') return 'completed';
    if (status === 'Cancelled') return 'cancelled';
    return '';
  }

  function renderCalendarGrid(sessions, today, mode) {
    const esc = MedoraComponents.esc;
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    if (mode === 'day') {
      const iso = toIso(anchorDate);
      const daySessions = sessions.filter(s => s.date === iso);
      const hours = [];
      for (let h = 8; h <= 18; h++) hours.push(String(h).padStart(2, '0'));
      return `
        <div class="ahp-cal-day-slots">
          ${hours.map(hh => {
            const slotItems = daySessions.filter(s => (s.startTime || '').startsWith(hh + ':'));
            return `
              <div class="ahp-cal-slot">
                <div class="ahp-cal-slot-time">${hh}:00</div>
                <div class="ahp-cal-slot-body">
                  ${slotItems.map(e => `
                    <button type="button" class="ahp-cal-pill ${pillClass(e.status)}" onclick="SchedulingPage.openSessionById('${e.id}')">
                      <strong>${esc(e.startTime)}</strong> · ${esc(e.patientName)} — ${esc(e.type)} (${esc(e.mode)} · ${esc(e.status)})
                    </button>
                  `).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (mode === 'week') {
      const start = new Date(anchorDate);
      const dow = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - dow);
      const days = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const iso = toIso(d);
        days.push({ iso, num: d.getDate(), label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), evs: sessions.filter(s => s.date === iso) });
      }
      return `
        <div class="ahp-cal-weekdays">${weekdays.map(w => `<div class="ahp-cal-weekday">${w}</div>`).join('')}</div>
        <div class="ahp-cal-grid week-mode">
          ${days.map(d => `
            <div class="ahp-cal-cell ${d.iso === today ? 'today' : ''}">
              <div class="ahp-cal-cell-num"><span>${d.label}</span>${d.evs.length ? `<span class="text-muted">${d.evs.length}</span>` : ''}</div>
              ${d.evs.map(e => `
                <button type="button" class="ahp-cal-pill ${pillClass(e.status)}" title="${esc(e.startTime + ' ' + e.patientName + ' — ' + e.type)}" onclick="SchedulingPage.openSessionById('${e.id}')">
                  <strong>${esc(e.startTime)}</strong> ${esc(e.patientName)}
                </button>
              `).join('')}
            </div>
          `).join('')}
        </div>
      `;
    }

    // Month view (Mon–Sun full calendar matrix)
    const first = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1, 12);
    const startOffset = (first.getDay() + 6) % 7;
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - startOffset);
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      const iso = toIso(d);
      cells.push({
        iso,
        num: d.getDate(),
        inMonth: d.getMonth() === anchorDate.getMonth(),
        evs: sessions.filter(s => s.date === iso)
      });
    }
    return `
      <div class="ahp-cal-weekdays">${weekdays.map(w => `<div class="ahp-cal-weekday">${w}</div>`).join('')}</div>
      <div class="ahp-cal-grid">
        ${cells.map(d => `
          <div class="ahp-cal-cell ${d.inMonth ? '' : 'other-month'} ${d.iso === today ? 'today' : ''}">
            <div class="ahp-cal-cell-num"><span>${d.num}</span></div>
            ${d.evs.map(e => `
              <button type="button" class="ahp-cal-pill ${pillClass(e.status)}" title="${esc(e.startTime + ' ' + e.patientName + ' — ' + e.type)}" onclick="SchedulingPage.openSessionById('${e.id}')">
                <strong>${esc(e.startTime)}</strong> ${esc(e.patientName)}
              </button>
            `).join('')}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderSessionTable(list) {
    const esc = MedoraComponents.esc;
    if (list.length === 0) return '<div class="ahp-empty-state">No sessions found.</div>';
    return `
      <div class="table-responsive">
        <table class="table">
          <thead><tr><th>Date</th><th>Time</th><th>Patient</th><th>Session Type</th><th>Mode</th><th>Duration</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
          <tbody>
            ${list.map(s => `
              <tr>
                <td>${esc(s.date)}</td>
                <td class="semibold">${esc(s.startTime)}</td>
                <td><div class="semibold">${esc(s.patientName)}</div><div class="text-sub text-mono">${esc(s.mrn)}</div></td>
                <td>${esc(s.type)}</td>
                <td>${MedoraComponents.renderBadge(s.mode)}</td>
                <td>${s.duration} min</td>
                <td>${MedoraComponents.renderBadge(s.status)}</td>
                <td style="text-align:right; white-space:nowrap;">
                  ${s.mode === 'Virtual' && ['Scheduled', 'In Progress'].includes(s.status) ? `<button class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('telemedicine?sessionId=${s.id}')">Join</button>` : ''}
                  <button class="btn btn-secondary btn-sm" onclick="SchedulingPage.openSessionById('${s.id}')">View</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function openSessionById(id) {
    const s = MedoraStore.getSessions().find(x => x.id === id);
    if (s) openSessionModal(s);
  }

  function openSessionModal(s) {
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: `Session Details — ${s.id}`,
      body: `
        <div class="ahp-form-grid">
          <div><span class="text-sub">Patient</span><div class="semibold">${esc(s.patientName)} (${esc(s.mrn)})</div></div>
          <div><span class="text-sub">Status</span><div>${MedoraComponents.renderBadge(s.status)}</div></div>
          <div><span class="text-sub">Date &amp; Time</span><div class="semibold">${esc(s.date)} at ${esc(s.startTime)} (${s.duration} min)</div></div>
          <div><span class="text-sub">Mode / Location</span><div>${esc(s.mode)} — ${esc(s.location)}</div></div>
          <div><span class="text-sub">Type</span><div>${esc(s.type)}</div></div>
          <div><span class="text-sub">Linked Therapy Plan</span><div class="text-mono">${esc(s.planId || 'None')}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Instructions</span><div>${esc(s.instructions || '—')}</div></div>
          ${s.cancelReason ? `<div class="ahp-form-full" style="color:var(--critical-text);"><strong>Cancellation Reason:</strong> ${esc(s.cancelReason)}</div>` : ''}
        </div>
        ${['Scheduled', 'In Progress'].includes(s.status) ? `
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-light);">
            <label class="form-label">Reschedule Date / Time</label>
            <div class="flex gap-2">
              <input type="date" class="form-control" id="res-date" value="${s.date}" />
              <input type="time" class="form-control" id="res-time" value="${s.startTime}" />
              <button class="btn btn-secondary btn-sm" id="btn-do-res">Reschedule</button>
            </div>
          </div>
          <div style="margin-top:12px;">
            <label class="form-label">Cancellation Reason (required to cancel)</label>
            <div class="flex gap-2">
              <input type="text" class="form-control" id="can-reason" placeholder="Reason for cancelling session..." />
              <button class="btn btn-outline-danger btn-sm" id="btn-do-cancel">Cancel Session</button>
            </div>
          </div>
        ` : ''}
      `,
      footer: `
        <button class="btn btn-secondary" onclick="AssessmentsPage.openAddSessionNoteModal('${s.patientId}','${s.id}')">Add Session Notes</button>
        ${s.status === 'Scheduled' ? `<button class="btn btn-primary" id="btn-start-ses">Start Session</button>` : ''}
        ${['Scheduled', 'In Progress'].includes(s.status) ? `<button class="btn btn-mint" id="btn-complete-ses">Complete Session</button>` : ''}
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });

    const startBtn = document.getElementById('btn-start-ses');
    if (startBtn) startBtn.onclick = () => {
      MedoraStore.updateSessionStatus(s.id, 'In Progress');
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Session started.', 'success');
      MedoraRouter.resolve();
    };
    const compBtn = document.getElementById('btn-complete-ses');
    if (compBtn) compBtn.onclick = () => {
      MedoraStore.updateSessionStatus(s.id, 'Completed');
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Session marked Completed. Linked therapy plan session count updated (goals remain manual).', 'success');
      MedoraRouter.resolve();
    };
    const resBtn = document.getElementById('btn-do-res');
    if (resBtn) resBtn.onclick = () => {
      const r = MedoraStore.updateSessionStatus(s.id, 'Scheduled', { date: document.getElementById('res-date').value, startTime: document.getElementById('res-time').value });
      if (!r.ok) { MedoraComponents.showToast(r.message, 'error'); return; }
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Session rescheduled.', 'success');
      MedoraRouter.resolve();
    };
    const canBtn = document.getElementById('btn-do-cancel');
    if (canBtn) canBtn.onclick = () => {
      const reason = document.getElementById('can-reason').value.trim();
      if (!reason) { MedoraComponents.showToast('Cancellation reason is mandatory.', 'error'); return; }
      MedoraStore.updateSessionStatus(s.id, 'Cancelled', { cancelReason: reason });
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Session cancelled.', 'warning');
      MedoraRouter.resolve();
    };
  }

  function openBookModal(prePid, prePlanId) {
    const patients = MedoraStore.getPatients();
    const plans = MedoraStore.getTherapyPlans().filter(p => p.status === 'Active');
    const fac = MedoraStore.getActiveFacility();
    const esc = MedoraComponents.esc;

    MedoraComponents.showModal({
      title: 'Book Therapy Session',
      body: `
        <div class="ahp-form-grid">
          <div class="form-group"><label class="form-label">Select Existing Patient <span class="required">*</span></label><select class="form-control" id="bk-pat"><option value="">-- Choose Patient --</option>${patients.map(p => `<option value="${p.id}" ${p.id === prePid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Linked Therapy Plan</label><select class="form-control" id="bk-plan"><option value="">-- Optional --</option>${plans.map(p => `<option value="${p.id}" ${p.id === prePlanId ? 'selected' : ''}>${esc(p.id)} — ${esc(p.title)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Session Type <span class="required">*</span></label><input class="form-control" id="bk-type" value="Therapy Follow-up" /></div>
          <div class="form-group"><label class="form-label">Session Mode <span class="required">*</span></label><select class="form-control" id="bk-mode"><option value="In-person">In-person</option><option value="Virtual">Virtual</option></select></div>
          <div class="form-group"><label class="form-label">Session Date <span class="required">*</span></label><input type="date" class="form-control" id="bk-date" value="${MedoraAHPData.TODAY}" /></div>
          <div class="form-group"><label class="form-label">Start Time <span class="required">*</span></label><input type="time" class="form-control" id="bk-time" value="11:30" /></div>
          <div class="form-group"><label class="form-label">Duration (minutes)</label><select class="form-control" id="bk-dur"><option value="30">30 min</option><option value="45" selected>45 min</option><option value="60">60 min</option></select></div>
          <div class="form-group"><label class="form-label">Facility / Location</label><input class="form-control" id="bk-loc" value="${esc(fac.name)}" /></div>
          <div class="form-group ahp-form-full"><label class="form-label">Session Instructions</label><textarea class="form-control" id="bk-inst" placeholder="Optional preparation notes..."></textarea></div>
        </div>
      `,
      footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-confirm-book">Confirm Booking</button>`
    });

    document.getElementById('btn-confirm-book').onclick = () => {
      const res = MedoraStore.bookSession({
        patientId: document.getElementById('bk-pat').value,
        planId: document.getElementById('bk-plan').value,
        type: document.getElementById('bk-type').value.trim(),
        mode: document.getElementById('bk-mode').value,
        date: document.getElementById('bk-date').value,
        startTime: document.getElementById('bk-time').value,
        duration: document.getElementById('bk-dur').value,
        location: document.getElementById('bk-loc').value.trim(),
        instructions: document.getElementById('bk-inst').value.trim()
      });
      if (!res.ok) { MedoraComponents.showToast(res.message, 'error'); return; }
      MedoraComponents.closeModal();
      MedoraComponents.showToast(`Session ${res.session.id} booked.`, 'success');
      MedoraRouter.resolve();
    };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }
  function setCalMode(m) { calMode = m; MedoraRouter.resolve(); }

  return { render, setTab, setCalMode, shiftCalendar, goToday, openBookModal, openSessionById };
})();
