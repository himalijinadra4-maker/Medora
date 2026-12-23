/**
 * MEDORA IMAGING PORTAL — IMAGING APPOINTMENTS, PATIENT VERIFICATION & LIVE QUEUE
 * Implements IMG-P1-004 & IMG-P1-005:
 * - Tabs: Today's Schedule, Upcoming Appointments, Walk-in Patients, Live Queue, Appointment History
 * - Strict status-based actions:
 *   Scheduled/Pending Arrival -> View Details, Check-in, Reschedule, Cancel
 *   Checked-In (Awaiting Verification) -> View Details, Verify Patient
 *   Verified (Ready for Imaging) -> View Details, Start Examination
 *   Examination In Progress -> View Details, Complete Examination
 *   Examination Completed -> View Details, Check-out
 *   Checked-Out / Cancelled -> View Details only
 * - Complete 8-point Patient Verification with Consent Management integration
 * - Walk-in Registration against valid physician order & dynamic Live Queue
 */

window.AppointmentsPage = (function() {
  'use strict';

  let calendarOffset = 0;
  let selectedDate = '';
  let calendarRoom = '';
  const appointmentSlots = ['08:30 AM', '09:30 AM', '10:30 AM', '11:00 AM', '11:30 AM', '01:30 PM', '02:30 PM', '03:30 PM'];
  let activeTab = 'today'; // 'today' | 'upcoming' | 'walkins' | 'queue' | 'history'
  let highlightedAptId = null;

  function render(container, params = {}) {
    const state = MedoraStore.getState();
    const appointments = state.appointments || [];
    const actualToday = MedoraData.getRelDate(0);
    if (params.date) selectedDate = params.date;
    const businessDate = selectedDate || (appointments.some(item => item.date === actualToday && item.status !== 'Cancelled' && /^IMG-APT-[\da-f]{8}-/i.test(item.id)) ? actualToday : state.imagingDemoBusinessDate || actualToday);
    let today = businessDate;
    const ic = MedoraComponents.getIcon;

    if (params && params.aptId) {
      const target = appointments.find(a => a.id === params.aptId);
      if (target) {
        if (target.date !== actualToday && !['Cancelled', 'Checked-Out'].includes(target.status)) today = selectedDate = target.date;
        highlightedAptId = target.id;
        if (target.status === 'Checked-Out' || target.status === 'Cancelled') {
          activeTab = 'history';
        } else if (target.date > today) {
          activeTab = 'upcoming';
        } else {
          activeTab = 'today';
        }
      }
    } else if (params && params.tab) {
      activeTab = params.tab;
      highlightedAptId = null;
    }

    const tabs = [['today',"Today's Schedule"],['upcoming','Upcoming Appointments'],
      ['arrival','Awaiting Check-in'],['walkins','Walk-in Patients'],['verification','Patient Verification'],['queue','Live Queue'],['history','Appointment History'],['calendar','Calendar']];
    if (!tabs.some(([key]) => key === activeTab)) activeTab = tabs[0][0];
    const todayList = appointments
      .filter(a => a.date === today && a.status !== 'Cancelled' && a.status !== 'Checked-Out')
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
    const upcomingList = appointments
      .filter(a => a.date > actualToday && a.status !== 'Cancelled' && a.status !== 'Checked-Out')
      .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
    const walkinList = appointments.filter(a =>
      Boolean(a.isWalkIn) ||
      (a.queueToken && String(a.queueToken).startsWith('IMG-W')) ||
      (a.notes && a.notes.toLowerCase().includes('walk-in'))
    );
    const queueList = appointments.filter(a =>
      a.date === today &&
      ['Checked-In', 'Verified', 'Examination In Progress', 'Examination Completed'].includes(a.status)
    );
    const prioritySort = { STAT: 0, Urgent: 1 };
    queueList.sort((a, b) => (prioritySort[a.priority] ?? 2) - (prioritySort[b.priority] ?? 2) ||
      ImagingWorkflow.slotMinutes(a.arrivalTime) - ImagingWorkflow.slotMinutes(b.arrivalTime));
    const historyList = appointments
      .filter(a => a.status === 'Checked-Out' || a.status === 'Cancelled' || a.date < today)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Check-in &amp; Preparation</h1>
          <p class="page-subtitle">Schedule imaging appointments, manage arrivals, and prepare patients for examination.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary" id="btn-schedule-apt">
            ${ic('plus')} Schedule Imaging Appointment
          </button>
        </div>
      </div>

      <div class="tabs-header combined-imaging-tabs">
        ${tabs.map(([key,label]) => `<button type="button" class="tab-btn ${activeTab === key ? "active" : ""}" data-atab="${key}">${label}</button>`).join("")}
      </div>
      ${["today","arrival","verification","queue"].includes(activeTab) ? `<div class="filter-bar business-date-filter">
        <label for="imaging-business-date">Business date</label>
        <input class="form-control" id="imaging-business-date" type="date" value="${today}">
      </div>` : ""}
      <div id="appointments-tab-content">
        ${activeTab === "calendar" ? renderCalendar(appointments) : activeTab === "walkins" ? renderWalkinSection(walkinList) :
          activeTab === "queue" ? renderLiveQueueSection(queueList, today) : activeTab === "verification" ?
          renderAppointmentsTable(queueList.filter(a => ["Checked-In","Verified"].includes(a.status))) : activeTab === "arrival" ?
          renderAppointmentsTable(todayList.filter(a => a.status === "Scheduled")) :
          renderAppointmentsTable(activeTab === "today" ? todayList : activeTab === "upcoming" ? upcomingList : historyList)}
      </div>
    `;

    attachListeners(container);

    if (params && params.scheduleOrder) {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#check-in-preparation');
      }
      openScheduleModal(params.scheduleOrder);
    } else if (params && params.aptId) {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#check-in-preparation');
      }
      openDetailsModal(params.aptId);
    }
  }


  function renderCalendar(appointments) {
    const esc = MedoraComponents.escapeHtml;
    const base = selectedDate || MedoraStore.getState().imagingDemoBusinessDate || MedoraData.getRelDate(0);
    const days = Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(base + 'T12:00:00Z');
      date.setUTCDate(date.getUTCDate() + calendarOffset + offset);
      return date.toISOString().slice(0, 10);
    });
    const bookings = appointments.filter(item => days.includes(item.date) && item.status !== 'Cancelled' &&
      (!calendarRoom || item.room === calendarRoom));
    const slots = [...new Set([...appointmentSlots, ...bookings.map(item => item.time).filter(Boolean)])]
      .sort((a, b) => ImagingWorkflow.slotMinutes(a) - ImagingWorkflow.slotMinutes(b));
    return `<div class="card">
      <div class="filter-bar imaging-calendar-controls">
        <div class="table-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-calendar-step="-7">Previous</button>
          <button type="button" class="btn btn-secondary btn-sm" data-calendar-step="0">Today</button>
          <button type="button" class="btn btn-secondary btn-sm" data-calendar-step="7">Next</button>
        </div>
        <select class="form-control" id="imaging-calendar-room" aria-label="Filter calendar by imaging room">
          <option value="">All imaging rooms</option>
          ${MedoraData.imagingRooms.map(room => `<option value="${esc(room)}" ${room === calendarRoom ? 'selected' : ''}>${esc(room)}</option>`).join('')}
        </select>
      </div>
      <div class="table-responsive"><table class="table imaging-week">
        <thead><tr><th scope="col">Time</th>${days.map(day => {
          const label = new Date(day + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short' });
          return `<th scope="col">${esc(label)}<div class="text-sub">${esc(day)}</div></th>`;
        }).join('')}</tr></thead>
        <tbody>${slots.map(slot => `<tr><th scope="row">${esc(slot)}</th>${days.map(day => {
          const items = bookings.filter(item => item.date === day && item.time === slot);
          const roomAvailable = calendarRoom && !['Maintenance', 'Unavailable'].includes(MedoraStore.getState().equipmentStatus?.[calendarRoom]);
          const canBook = day >= MedoraData.getRelDate(0) && appointmentSlots.includes(slot) && (!calendarRoom || roomAvailable);
          return `<td>${items.length ? items.map(item => `<button type="button" class="btn btn-secondary imaging-calendar-booking"
            onclick="AppointmentsPage.openDetailsModal('${item.id}')"><strong>${esc(item.time)} · ${esc(item.patientName)}</strong>
            <span>${esc(item.examination)}</span><span>${esc(item.room)}</span>${MedoraComponents.renderBadge(item.status)}</button>`).join('') :
            canBook ? `<button type="button" class="btn btn-secondary btn-sm" data-book-day="${day}" data-book-slot="${esc(slot)}"
              aria-label="Book ${day} at ${esc(slot)}">Book</button>` : '—'}</td>`;
        }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
  }

  function renderAppointmentsTable(list) {
    const esc = MedoraComponents.escapeHtml;
    if (list.length === 0) {
      return `<div class="card" style="padding:36px; text-align:center; color:var(--text-secondary);">No imaging appointments found in this view.</div>`;
    }

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Date & Time</th>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Examination</th>
                <th>Imaging Room</th>
                <th>Assigned Technician</th>
                <th>Priority</th>
                <th>Check-in Status</th>
                <th>Appointment Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(a => {
                const orders = MedoraStore.getState().imagingOrders || [];
                const ord = orders.find(o => o.id === a.orderId);
                const refDoc = a.referringDoctor || (ord && ord.orderingDoctor) || '';
                return `
                <tr style="${highlightedAptId === a.id ? 'background:#F1F8F5;' : ''}">
                  <td class="text-mono semibold" style="font-size:11.5px;">${esc(a.id)}</td>
                  <td style="white-space:nowrap;"><strong>${esc(a.date)}</strong><div class="text-sub">${esc(a.time)}</div></td>
                  <td>
                    ${MedoraComponents.renderPatientNameLink(a.patientName, a.patientId)}
                    <div class="text-sub text-mono" style="font-size:10.5px;">${esc(a.patientId)}</div>
                  </td>
                  <td class="text-mono" style="font-size:11.5px;">${esc(a.mrn)}</td>
                  <td>
                    <div>${esc(a.examination)}</div>
                    <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin-top:2px;">
                      <span class="tag-chip" style="font-size:10px;">${esc(a.modality)}</span>
                      ${refDoc ? `<span class="text-sub" style="font-size:10.5px;">${esc(refDoc)}</span>` : ''}
                    </div>
                  </td>
                  <td><strong>${esc(a.room)}</strong></td>
                  <td style="font-size:11.5px;">${esc(a.technician)}</td>
                  <td>${MedoraComponents.renderBadge(a.priority)}</td>
                  <td>${MedoraComponents.renderBadge(a.checkInStatus)}</td>
                  <td>${MedoraComponents.renderBadge(a.status)}</td>
                  <td style="text-align:right;">${renderAppointmentActions(a)}</td>
                </tr>
              `; }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAppointmentActions(a) {
    const buttons = [
      `<button type="button" class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openDetailsModal('${a.id}')">View Details</button>`
    ];

    if (a.status === 'Scheduled') {
      if (a.date === MedoraData.getRelDate(0)) buttons.push(ImagingWorkflow.examinationAction(a));
      buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openRescheduleModal('${a.id}')">Reschedule</button>`);
      buttons.push(`<button type="button" class="btn btn-outline-danger btn-sm" onclick="AppointmentsPage.openCancelModal('${a.id}')">Cancel</button>`);
    } else {
      buttons.push(ImagingWorkflow.examinationAction(a));
      if (a.status === 'Examination Completed' && ['arrival', 'verification', 'queue', 'walkins'].includes(activeTab)) {
        buttons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="AppointmentsPage.resumeExamination('${a.id}')">View Examination</button>`);
        buttons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="AppointmentsPage.checkOut('${a.id}')">Check-out</button>`);
      }
    }
    // Checked-Out / Cancelled: View Details only

    return `<div class="table-actions" style="justify-content:flex-end;">${buttons.join('')}</div>`;
  }

  function renderWalkinSection(walkinList = []) {
    return `<div class="card-header"><div class="card-title">Walk-in Imaging Patients (${walkinList.length})</div>
      <button type="button" class="btn btn-primary btn-sm" id="add-imaging-walkin">Add Walk-in Patient</button></div>
      ${renderAppointmentsTable(walkinList)}`;
  }

  function openWalkinModal(page) {
    if (!MedoraStore.isAuthenticated() || MedoraStore.isTechnician()) return;
    const { patients, imagingOrders, appointments } = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;
    const eligibleOrders = imagingOrders.filter(order => ImagingWorkflow.canSchedule(order) &&
      !appointments.some(item => item.orderId === order.id && item.status !== 'Cancelled'));

    MedoraComponents.openModal({
      title: 'Walk-in Imaging Patient Registration',
      size: 'lg',
      bodyHtml: `
        <p class="form-hint">Existing patient and valid physician order required.</p>
        <form id="walkin-registration-form">
          <div class="form-group">
            <label class="form-label">Search Existing Patient (Name, ID, or MRN)</label>
            <div class="search-input-wrapper" style="max-width:none;">
              <span class="search-icon">${ic('search')}</span>
              <input type="text" class="form-control" id="walkin-pat-search" placeholder="Type patient name or MRN to filter..." />
            </div>
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Select Existing Patient <span class="required">*</span></label>
              <select class="form-control" id="walkin-patient-select" required>
                <option value="">-- Select Patient --</option>
                ${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)} · ${esc(p.id)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Select Existing Physician Imaging Order <span class="required">*</span></label>
              <select class="form-control" id="walkin-order-select">
                <option value="">-- Select Valid Unscheduled Order --</option>
                ${eligibleOrders.map(o => `<option value="${o.id}">${esc(o.id)} — ${esc(o.patientName)} (${esc(o.examination)})</option>`).join('')}
              </select>
            </div>
          </div>

          <div id="walkin-clarification-box" style="display:none; margin-bottom:16px; padding:12px 14px; background:var(--critical-bg); border:1px solid #FECACA; border-radius:8px; color:var(--critical-text); font-size:12.5px;">
            <div style="margin-bottom:8px;">
              <strong>Clarification / Order Verification Required:</strong> No unscheduled physician imaging order is available for this patient. Imaging staff cannot perform an examination without a valid doctor order.
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-walkin-req-clarify">Request Order Verification / Doctor Clarification</button>
          </div>

          <div class="form-grid">
            <div><label class="form-label" for="walkin-mrn">Patient MRN</label><input class="form-control" id="walkin-mrn" readonly></div>
            <div><label class="form-label" for="walkin-arrival">Arrival Date and Time</label><input class="form-control" id="walkin-arrival" readonly value="${esc(MedoraStore.nowTimeStr())}"></div>
            <div><label class="form-label" for="walkin-prep">Preparation Instructions</label><textarea class="form-control" id="walkin-prep" readonly></textarea></div>
            <div><label class="form-label" for="walkin-notes">Optional Notes</label><textarea class="form-control" id="walkin-notes"></textarea></div>
            <div class="form-group">
              <label class="form-label">Confirmed Examination</label>
              <input type="text" class="form-control" id="walkin-exam" placeholder="Auto-populated from selected imaging order" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Ordering Doctor</label>
              <input type="text" class="form-control" id="walkin-doctor" placeholder="Auto-populated" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assign Imaging Room <span class="required">*</span></label>
              <select class="form-control" id="walkin-room" required>
                ${MedoraData.imagingRooms.map(r => `<option value="${r}">${r}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assign Technician <span class="required">*</span></label>
              <select class="form-control" id="walkin-tech" required>
                ${MedoraData.technicians.map(t => `<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Confirm Priority <span class="required">*</span></label>
              <select class="form-control" id="walkin-priority">
                <option value="Routine">Routine</option>
                <option value="Urgent">Urgent</option>
                <option value="STAT">STAT</option>
              </select>
            </div>
          </div>

        </form>`,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="submit" form="walkin-registration-form" class="btn btn-primary">Register in Queue</button>`,
      onRender: overlay => bindWalkinForm(overlay, page)
    });
  }

  function waitingDuration(item) {
    const arrival = ImagingWorkflow.slotMinutes(item.arrivalTime);
    if (!Number.isFinite(arrival)) return '—';
    const end = item.examStartTime ? ImagingWorkflow.slotMinutes(item.examStartTime.slice(11)) :
      item.date === MedoraData.getRelDate(0) ? new Date().getHours() * 60 + new Date().getMinutes() : NaN;
    return Number.isFinite(end) ? Math.max(0, end - arrival) + ' min' : '—';
  }

  function renderLiveQueueSection(queueList, day) {
    const state = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:14px 18px; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:#FAFBFB;">
          <div>
            <div class="semibold" style="font-size:14px;">Live Radiology Queue — St. Jude Medical Center</div>
            <div class="text-sub">Updates dynamically after check-in, verification, scan start, completion, and check-out. Enforces single-patient room occupancy.</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" ${day === MedoraData.getRelDate(0) ? '' : 'disabled'} onclick="AppointmentsPage.callNextPatient()">
            Call Next Verified Patient
          </button>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Queue Token</th>
                <th>Patient Name & MRN</th>
                <th>Examination</th>
                <th>Imaging Room</th>
                <th>Assigned Technician</th>
                <th>Priority</th>
                <th>Arrival</th><th>Waiting Duration</th>
                <th>Verification Status</th>
                <th>Current Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${queueList.length === 0 ? `
                <tr><td colspan="11" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently active in the live imaging queue.</td></tr>
              ` : queueList.map(q => {
                const verif = state.verifications[q.orderId];
                const verifLabel = verif && verif.status === 'Verified' ? 'Verified' : 'Pending Verification';
                return `
                  <tr>
                    <td class="text-mono semibold">${esc(q.queueToken || 'IMG-Q')}</td>
                    <td>
                      ${MedoraComponents.renderPatientNameLink(q.patientName, q.patientId)}
                      <div class="text-sub text-mono" style="font-size:11px;">${esc(q.mrn)}</div>
                    </td>
                    <td>${esc(q.examination)}<div class="text-sub">${esc(q.modality)}</div></td>
                    <td><strong>${esc(q.room)}</strong></td>
                    <td style="font-size:11.5px;">${esc(q.technician)}</td>
                    <td>${MedoraComponents.renderBadge(q.priority)}</td>
                    <td>${esc(q.arrivalTime || "—")}</td>
                    <td>${waitingDuration(q)}</td>
                    <td>${MedoraComponents.renderBadge(verifLabel)}</td>
                    <td>
                      ${MedoraComponents.renderBadge(q.queueStatus || q.status)}
                      ${q.queueStatus && q.queueStatus !== q.status ? `<div class="text-sub" style="font-size:10.5px; margin-top:2px;">${esc(q.status)}</div>` : ''}
                    </td>
                    <td style="text-align:right;">${q.date === MedoraData.getRelDate(0) && ImagingWorkflow.canStartExamination(q) && q.queueStatus !== 'Patient Called' ?
                      `<button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.callPatient('${q.id}')">Call Patient</button>` : ''}
                      ${renderAppointmentActions(q)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('[data-atab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-atab');
        highlightedAptId = null;
        render(container);
      };
    });

    container.querySelectorAll('[data-calendar-step]').forEach(btn => {
      btn.onclick = () => {
        const step = Number(btn.dataset.calendarStep);
        calendarOffset = step ? calendarOffset + step : 0;
        if (!step) selectedDate = MedoraData.getRelDate(0);
        render(container);
      };
    });
    const roomFilter = container.querySelector('#imaging-calendar-room');
    if (roomFilter) roomFilter.onchange = () => { calendarRoom = roomFilter.value; render(container); };
    container.querySelectorAll('[data-book-day]').forEach(btn => {
      btn.onclick = () => openScheduleModal('', { date: btn.dataset.bookDay, time: btn.dataset.bookSlot, room: calendarRoom });
    });

    const businessDate = container.querySelector('#imaging-business-date');
    if (businessDate) businessDate.onchange = () => { selectedDate = businessDate.value; render(container); };
    const addWalkin = container.querySelector('#add-imaging-walkin');
    if (addWalkin) addWalkin.onclick = () => openWalkinModal(container);
    const schedBtn = container.querySelector('#btn-schedule-apt');
    if (schedBtn) schedBtn.onclick = () => openScheduleModal();

  }

  function bindWalkinForm(container, page) {
    const walkinSearch = container.querySelector('#walkin-pat-search');
    if (walkinSearch) {
      walkinSearch.oninput = (e) => {
        const query = e.target.value.trim().toLowerCase();
        for (const option of container.querySelector('#walkin-patient-select').options) {
          option.hidden = Boolean(option.value) && !option.text.toLowerCase().includes(query);
        }
      };
    }

    const walkinOrderSel = container.querySelector('#walkin-order-select');
    const walkinPatSel = container.querySelector('#walkin-patient-select');
    const walkinExamInp = container.querySelector('#walkin-exam');
    const walkinDocInp = container.querySelector('#walkin-doctor');
    const walkinPrioSel = container.querySelector('#walkin-priority');
    const clarBox = container.querySelector('#walkin-clarification-box');
    const reqClarBtn = container.querySelector('#btn-walkin-req-clarify');

    if (walkinPatSel && walkinOrderSel) {
      walkinPatSel.onchange = () => {
        container.querySelector('#walkin-mrn').value = MedoraStore.getState().patients.find(item => item.id === walkinPatSel.value)?.mrn || '';
        container.querySelector('#walkin-prep').value = '';
        const pid = walkinPatSel.value;
        const state = MedoraStore.getState();
        const match = (state.imagingOrders || []).find(o =>
          o.patientId === pid &&
          ImagingWorkflow.canSchedule(o) &&
          !(state.appointments || []).some(a => a.orderId === o.id && a.status !== 'Cancelled')
        );
        for (const option of walkinOrderSel.options) {
          if (!option.value) continue;
          option.hidden = option.disabled = Boolean(pid) && !state.imagingOrders.some(o => o.id === option.value && o.patientId === pid);
        }
        if (match) {
          container.querySelector('#walkin-prep').value = match.preparationInstructions || '';
          walkinOrderSel.value = match.id;
          walkinExamInp.value = `${match.examination} (${match.modality})`;
          walkinDocInp.value = match.orderingDoctor;
          walkinPrioSel.value = match.priority;
          if (clarBox) clarBox.style.display = 'none';
        } else {
          walkinOrderSel.value = '';
          walkinExamInp.value = '';
          walkinDocInp.value = '';
          if (pid && clarBox) clarBox.style.display = 'block';
        }
      };

      walkinOrderSel.onchange = () => {
        const ord = (MedoraStore.getState().imagingOrders || []).find(o => o.id === walkinOrderSel.value);
        if (ord) {
          walkinPatSel.value = ord.patientId;
          container.querySelector('#walkin-mrn').value = ord.mrn;
          container.querySelector('#walkin-prep').value = ord.preparationInstructions || '';
          walkinExamInp.value = `${ord.examination} (${ord.modality})`;
          walkinDocInp.value = ord.orderingDoctor;
          walkinPrioSel.value = ord.priority;
          if (clarBox) clarBox.style.display = 'none';
        } else {
          walkinExamInp.value = '';
          walkinDocInp.value = '';
          if (clarBox) clarBox.style.display = 'block';
        }
      };
    }

    if (reqClarBtn) {
      reqClarBtn.onclick = () => {
        const pid = walkinPatSel.value;
        const state = MedoraStore.getState();
        const pat = state.patients.find(p => p.id === pid);
        const existingOrd = state.imagingOrders.find(o => o.patientId === pid);
        if (existingOrd) {
          ImagingOrdersPage.openClarifyModal(existingOrd.id);
        } else {
          MedoraStore.addNotification({
            type: 'Doctor Message',
            title: 'Walk-in Order Verification Requested',
            message: `Requested physician imaging order confirmation for ${pat ? pat.name : 'patient'} (Simulated).`,
            route: 'messages-alerts'
          });
          MedoraComponents.showToast('Order verification / clarification request logged in Messages & Alerts (Simulated).', 'info');
        }
      };
    }

    const walkinForm = container.querySelector('#walkin-registration-form');
    if (walkinForm) {
      walkinForm.onsubmit = (e) => {
        e.preventDefault();
        const orderId = walkinOrderSel.value;
        if (!orderId) {
          if (clarBox) clarBox.style.display = 'block';
          MedoraComponents.showToast('Cannot register walk-in without a valid physician imaging order.', 'error');
          return;
        }
        const state = MedoraStore.getState();
        const order = state.imagingOrders.find(o => o.id === orderId);
        if (!ImagingWorkflow.canSchedule(order)) return MedoraComponents.showToast('A verified and authorized order is required.', 'warning');
        if (state.appointments.some(a => a.orderId === order.id && a.status !== 'Cancelled')) {
          MedoraComponents.showToast('An active appointment already exists for this imaging order.', 'warning');
          return;
        }

        const room = container.querySelector('#walkin-room').value;
        if (!ImagingWorkflow.isCompatibleRoom(room, order.modality) || ['Maintenance', 'Unavailable'].includes(state.equipmentStatus?.[room])) {
          return MedoraComponents.showToast('Select available equipment for the ordered modality.', 'warning');
        }
        const priority = container.querySelector('#walkin-priority').value;
        const tech = container.querySelector('#walkin-tech').value;
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (!ImagingWorkflow.technicianAvailable(tech, order.modality, MedoraData.getRelDate(0), nowTime)) {
          return MedoraComponents.showToast('Choose a technician available for this examination.', 'warning');
        }
        const newAptId = 'IMG-APT-' + crypto.randomUUID();
        const token = 'IMG-W' + Math.floor(10 + Math.random() * 89);

          const localToday = MedoraData.getRelDate ? MedoraData.getRelDate(0) : MedoraData.today;
          state.appointments.unshift({
          id: newAptId,
          orderId: order.id,
          patientId: order.patientId,
          patientName: order.patientName,
          mrn: order.mrn,
          examination: order.examination,
          modality: order.modality,
          room,
          technician: tech,
          referringDoctor: order.orderingDoctor,
          date: localToday,
          time: nowTime,
          priority,
          checkInStatus: 'Checked-In',
          status: 'Checked-In',
          isWalkIn: true,
          queueToken: token,
          arrivalTime: nowTime,
          waitMinutes: 1,
          queueStatus: 'Waiting',
          checkInDateTime: MedoraStore.nowTimeStr(),
          notes: container.querySelector('#walkin-notes').value.trim()
        });
        order.appointmentId = newAptId;
        order.scheduledTime = nowTime;
        order.orderStatus = 'Scheduled';
        order.activityHistory = order.activityHistory || [];
        order.activityHistory.unshift({
          time: MedoraStore.nowTimeStr(),
          actor: MedoraStore.getStaffProfile().name,
          event: `Walk-in registered (${newAptId}, Token ${token}) in ${room}`
        });

        MedoraStore.addAuditLog({
          category: 'User Activity',
          activity: 'Walk-in Patient Registered',
          recordId: newAptId,
          module: 'Appointments',
          details: `Registered walk-in for ${order.patientName} (${order.id}), token ${token}.`
        });
        MedoraStore.saveState();
        MedoraComponents.showToast(`Walk-in registered (${token}). Added to Live Queue for verification.`, 'success');
        MedoraComponents.closeModal();
        render(page, { tab: 'walkins' });
      };
    }
  }

  // Schedule Imaging Appointment Modal (linked with Imaging Orders)
  function openScheduleModal(preselectedOrderId = '', slot = {}) {
    if (MedoraStore.isTechnician()) return;
    const state = MedoraStore.getState();
    const patients = state.patients || [];
    const orders = state.imagingOrders || [];
    const appointments = state.appointments || [];
    const esc = MedoraComponents.escapeHtml;

    const timeSlots = appointmentSlots;

    MedoraComponents.openModal({
      title: 'Schedule Imaging Appointment',
      size: 'lg',
      bodyHtml: `
        <form id="schedule-imaging-apt-form">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Select Patient <span class="required">*</span></label>
              <select class="form-control" id="sched-patient" required>
                <option value="">-- Select Patient --</option>
                ${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)} · ${esc(p.id)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Imaging Order ID <span class="required">*</span></label>
              <select class="form-control" id="sched-order" required>
                <option value="">-- Select Unscheduled Imaging Order --</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Patient ID & MRN</label>
              <input type="text" class="form-control text-mono" id="sched-pat-meta" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Ordering Doctor</label>
              <input type="text" class="form-control" id="sched-doctor" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Requested Examination</label>
              <input type="text" class="form-control" id="sched-exam" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Imaging Modality & Priority</label>
              <input type="text" class="form-control" id="sched-modality-prio" readonly />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Clinical Indication (Authorized View)</label>
            <input type="text" class="form-control" id="sched-indication" readonly />
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Appointment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sched-date" min="${MedoraData.getRelDate(0)}" value="${MedoraData.getRelDate(0)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Appointment Time <span class="required">*</span></label>
              <select class="form-control" id="sched-time" required><option value="">Select an imaging order first</option></select>
            </div>
            <div class="form-group">
              <label class="form-label">Imaging Room <span class="required">*</span></label>
              <select class="form-control" id="sched-room" required><option value="">Select an imaging order first</option></select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Imaging Technician <span class="required">*</span></label>
              <select class="form-control" id="sched-tech" required><option value="">Select an imaging order first</option></select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Appointment Notes</label>
            <textarea class="form-control" id="sched-notes" rows="2" placeholder="Optional positioning, contrast prep, or patient mobility notes..."></textarea>
          </div>
          <div id="sched-conflict-error" role="status" style="display:none; padding:10px 12px; background:var(--critical-bg); color:var(--critical-text); border-radius:6px; font-size:12px;"></div>
          <div id="sched-existing-actions" class="table-actions" style="display:none;">
            <button type="button" class="btn btn-secondary btn-sm" id="sched-view-existing">View Existing Appointment</button>
            <button type="button" class="btn btn-secondary btn-sm" id="sched-reschedule-existing">Reschedule Existing Appointment</button>
            <button type="button" class="btn btn-secondary btn-sm" id="sched-review-orders">Review Imaging Order</button>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-schedule" disabled>Confirm Appointment</button>
      `,
      onRender: (overlay) => {

        const field = name => overlay.querySelector('#sched-' + name);
        const patientSelect = field('patient');
        const orderSelect = field('order');
        const roomSelect = field('room');
        const technicianSelect = field('tech');
        const dateInput = field('date');
        const timeSelect = field('time');
        const errBox = field('conflict-error');
        const confirm = overlay.querySelector('#btn-confirm-schedule');
        const setMessage = message => {
          errBox.textContent = message;
          errBox.style.display = message ? 'block' : 'none';
        };
        const setOptions = (select, options, placeholder, preferred = select.value) => {
          select.innerHTML = '<option value="">' + esc(placeholder) + '</option>' +
            options.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
          select.value = options.some(([value]) => value === preferred) ? preferred : '';
          select.disabled = options.length === 0;
        };
        const eligibleOrders = () => orders.filter(order =>
          order.patientId === patientSelect.value && ImagingWorkflow.canSchedule(order) &&
          !appointments.some(item => item.orderId === order.id && item.status !== 'Cancelled'));
        const selectedOrder = () => eligibleOrders().find(order => order.id === orderSelect.value);
        const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) &&
          date >= MedoraData.getRelDate(0) &&
          new Date(date + 'T00:00:00Z').toJSON()?.slice(0, 10) === date;
        const compatibleRooms = order => order ? MedoraData.imagingRooms.filter(room =>
          ImagingWorkflow.isCompatibleRoom(room, order.modality) &&
          !['Maintenance', 'Unavailable'].includes(state.equipmentStatus?.[room])) : [];
        const availableTechnicians = (order, date, room, time) => {
          if (!timeSlots.includes(time) || !validDate(date) || !compatibleRooms(order).includes(room)) return [];
          const bookings = appointments.filter(item => item.status !== 'Cancelled' && item.date === date &&
            ImagingWorkflow.slotMinutes(item.time) === ImagingWorkflow.slotMinutes(time));
          if (bookings.some(item => item.room === room)) return [];
          return MedoraData.technicians.filter(technician =>
            ImagingWorkflow.technicianAvailable(technician, order.modality, date, time) &&
            !bookings.some(item => ImagingWorkflow.sameTechnician(item, { technician })));
        };
        const choice = () => ({ room: roomSelect.value, tech: technicianSelect.value, date: dateInput.value, time: timeSelect.value });
        const refreshSlots = (preferred = choice()) => {
          const order = selectedOrder();
          const rooms = compatibleRooms(order);
          const room = rooms.includes(preferred.room) ? preferred.room : '';
          const date = dateInput.value;
          const techniciansAt = time => availableTechnicians(order, date, room, time);
          const times = timeSlots.filter(time => techniciansAt(time).length);
          const time = times.includes(preferred.time) ? preferred.time : '';
          const technicians = time ? techniciansAt(time) : [...new Set(times.flatMap(techniciansAt))];
          const tech = technicians.includes(preferred.tech) ? preferred.tech : '';
          const availableTimes = tech ? times.filter(candidate => techniciansAt(candidate).includes(tech)) : times;
          setOptions(roomSelect, rooms.map(value => [value, value]), 'Select compatible room', room);
          setOptions(timeSelect, availableTimes.map(value => [value, value]), 'Select available time', time);
          setOptions(technicianSelect, technicians.map(value => [value, value]), 'Select available technician', tech);
          confirm.disabled = !tech || !time;
          if (order) setMessage(!rooms.length ? 'No compatible imaging rooms are available.' :
            room && validDate(date) && !times.length ? 'No available appointment times for this room and date.' : '');
        };
        const showOrder = (preferred = {}, existingOrder) => {
          const order = selectedOrder() || existingOrder;
          const consent = order && MedoraStore.getPatientConsentState(order.patientId);
          field('doctor').value = order?.orderingDoctor || '';
          field('exam').value = order?.examination || '';
          field('modality-prio').value = order ? order.modality + ' · ' + order.priority : '';
          field('indication').value = order ? (consent.isAuthorized
            ? order.clinicalIndication || '' : '[Masked — Restricted Patient Consent]') : '';
          refreshSlots(preferred);
        };
        const selectPatient = (preferredOrderId = '', preferredSlot = {}) => {
          const patient = patients.find(item => item.id === patientSelect.value);
          field('pat-meta').value = patient ? patient.id + ' · ' + patient.mrn : '';
          const eligible = eligibleOrders();
          setOptions(orderSelect, eligible.map(item => [item.id, item.id + ' — ' + item.examination]),
            'Select unscheduled imaging order', preferredOrderId || (eligible.length === 1 ? eligible[0].id : ''));
          setMessage(patient && !eligible.length ? 'No unscheduled imaging orders available for this patient.' : '');
          const actions = field('existing-actions');
          const view = field('view-existing');
          const reschedule = field('reschedule-existing');
          const review = field('review-orders');
          const patientOrders = patient ? orders.filter(order => order.patientId === patient.id) : [];
          const existing = appointments.find(item => item.patientId === patient?.id && ['Scheduled', 'Checked-In', 'Verified', 'Examination In Progress'].includes(item.status) &&
            item.orderId === preferredOrderId) || appointments.find(item => item.patientId === patient?.id && item.status === 'Scheduled') ||
            appointments.find(item => item.patientId === patient?.id && ['Checked-In', 'Verified', 'Examination In Progress'].includes(item.status));
          const existingOrder = existing && patientOrders.find(order => order.id === existing.orderId);
          const pendingOrder = patientOrders.find(order => order.orderStatus === 'Pending Request');
          const showExisting = !eligible.length && Boolean(existingOrder);
          if (actions) {
            actions.style.display = !patient || eligible.length || (!showExisting && !pendingOrder) ? 'none' : 'flex';
            view.style.display = showExisting ? '' : 'none';
            reschedule.style.display = showExisting && existing.status === 'Scheduled' ? '' : 'none';
            review.style.display = !showExisting && pendingOrder ? '' : 'none';
            view.onclick = () => openDetailsModal(existing.id);
            reschedule.onclick = () => openRescheduleModal(existing.id);
            review.onclick = () => {
              MedoraComponents.closeModal();
              MedoraRouter.navigate('imaging-orders?orderId=' + encodeURIComponent(pendingOrder.id));
            };
          }
          if (showExisting) setMessage('No unscheduled imaging orders available for this patient. Showing details for existing appointment ' + existing.id + '.');
          else if (!eligible.length && pendingOrder) setMessage('No unscheduled imaging orders available for this patient. Review the pending order before booking.');
          showOrder(preferredSlot, showExisting ? existingOrder : undefined);
        };

        patientSelect.onchange = () => {
          field('notes').value = '';
          selectPatient();
        };
        orderSelect.onchange = () => showOrder();
        [roomSelect, dateInput, technicianSelect, timeSelect].forEach(control => {
          control.onchange = () => refreshSlots();
        });
        const preselectedOrder = orders.find(item => item.id === preselectedOrderId);
        if (preselectedOrder) patientSelect.value = preselectedOrder.patientId;
        if (slot.date) dateInput.value = slot.date;
        selectPatient(preselectedOrderId, slot);

        confirm.onclick = () => {
          const ord = selectedOrder();
          const { room, tech, date, time } = choice();
          if (!ord || !availableTechnicians(ord, date, room, time).includes(tech)) {
            confirm.disabled = true;
            setMessage('Select an eligible order and an available room, time, and technician.');
            return;
          }
          const notes = field('notes').value.trim();
          const localToday = MedoraData.getRelDate ? MedoraData.getRelDate(0) : MedoraData.today;
          const newAptId = 'IMG-APT-' + crypto.randomUUID();
          appointments.unshift({
            id: newAptId,
            orderId: ord.id,
            patientId: ord.patientId,
            patientName: ord.patientName,
            mrn: ord.mrn,
            examination: ord.examination,
            modality: ord.modality,
            room,
            technician: tech,
            referringDoctor: ord.orderingDoctor,
            date,
            time,
            priority: ord.priority,
            checkInStatus: date === localToday ? 'Pending Arrival' : 'Upcoming',
            status: 'Scheduled',
            queueToken: 'IMG-' + Math.floor(10 + Math.random() * 89),
            arrivalTime: '—',
            waitMinutes: 0,
            queueStatus: 'Scheduled',
            notes
          });

          ord.orderStatus = 'Scheduled';
          ord.appointmentId = newAptId;
          ord.scheduledTime = time;
          ord.activityHistory = ord.activityHistory || [];
          ord.activityHistory.unshift({
            time: MedoraStore.nowTimeStr(),
            actor: MedoraStore.getStaffProfile().name,
            event: `Scheduled in ${room} for ${date} at ${time} (${newAptId})`
          });

          MedoraStore.addNotification({
            type: 'Appointment Scheduled',
            title: `Appointment ${newAptId} Scheduled`,
            message: `${ord.patientName} scheduled for ${ord.examination} in ${room} (${date} ${time}).`,
            route: `check-in-preparation?aptId=${newAptId}`
          });
          MedoraStore.addAuditLog({
            category: 'Imaging Order History',
            activity: 'Imaging Appointment Scheduled',
            recordId: newAptId,
            module: 'Appointments',
            details: `Scheduled ${ord.id} (${ord.patientName}) in ${room} with ${tech} on ${date} at ${time}.`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Imaging appointment ${newAptId} scheduled.`, 'success');
          MedoraRouter.navigate('check-in-preparation?tab=' + (date > localToday ? 'upcoming' : 'today') + '&date=' + date);
        };
      }
    });
  }

  function openDetailsModal(aptId) {
    const state = MedoraStore.getState();
    const a = (state.appointments || []).find(item => item.id === aptId);
    if (!a) return;
    const order = (state.imagingOrders || []).find(o => o.id === a.orderId) || {};
    const patient = (state.patients || []).find(p => p.id === a.patientId) || { id: a.patientId, name: a.patientName, mrn: a.mrn, age: null, gender: 'Unknown' };
    const admission = MedoraStore.getAdmissionForOrder(order);
    const consent = MedoraStore.getPatientConsentState(a.patientId);
    const verif = state.verifications[a.orderId];
    const esc = MedoraComponents.escapeHtml;
    const encounterLabel = order.encounterType === 'IPD' ? 'Inpatient — IPD' : 'Outpatient — OPD';

    MedoraComponents.openModal({
      title: `Appointment Details — ${a.id}`,
      size: 'lg',
      bodyHtml: `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:13px; line-height:1.8;">
          <div><strong>Patient:</strong> ${MedoraComponents.renderPatientNameLink(a.patientName, a.patientId)} (<span class="text-mono">${esc(a.mrn)}</span>)</div>
          <div><strong>Linked Order ID:</strong> <a href="#imaging-orders?orderId=${esc(a.orderId)}" class="text-mono hover-link" onclick="MedoraComponents.closeModal()">${esc(a.orderId)}</a></div>
          <div><strong>Universal Medora ID:</strong> <span class="text-mono">${esc(patient.universalMedoraId || 'Unavailable')}</span></div>
          <div><strong>Local / Temp ID:</strong> <span class="text-mono">${esc(patient.localPatientId || patient.id)}</span>${patient.temporaryPatientId ? ` <span class="badge badge-warning">${esc(patient.temporaryPatientId)}</span>` : ''}</div>
          <div><strong>Age / DOB:</strong> ${esc(MedoraComponents.formatPatientAgeDob(patient))} · ${esc(patient.gender || 'Unknown')}</div>
          <div><strong>Encounter Type:</strong> ${MedoraComponents.renderBadge(encounterLabel)} ${order.admissionId ? `<span class="text-mono">${esc(order.admissionId)}</span>` : (order.encounterId ? `<span class="text-mono">${esc(order.encounterId)}</span>` : '')}</div>
          ${order.encounterType === 'IPD' && admission ? `<div style="grid-column:span 2; padding:6px 10px; background:#F8FAFC; border:1px solid var(--border-color); border-radius:6px;"><strong>Admission Location (Read-Only):</strong> ${esc(admission.ward)} · ${esc(admission.room)} · ${esc(admission.bed)}</div>` : ''}
          <div><strong>Examination:</strong> ${esc(a.examination)} (${esc(a.modality)})</div>
          <div><strong>Referring Doctor:</strong> ${esc(order.orderingDoctor || a.referringDoctor || '—')}</div>
          <div style="grid-column:span 2;"><strong>Clinical Indication:</strong> ${!consent.isAuthorized ? '<span class="clinical-restricted-mask">Masked — Restricted Consent</span>' : esc(order.clinicalIndication || '—')}</div>
          <div><strong>Date &amp; Time:</strong> ${esc(a.date)} at ${esc(a.time)}</div>
          <div><strong>Imaging Room:</strong> ${esc(a.room)}</div>
          <div><strong>Assigned Technician:</strong> ${esc(a.technician)}</div>
          <div><strong>Priority:</strong> ${MedoraComponents.renderBadge(a.priority)}</div>
          <div><strong>Appointment Status:</strong> ${MedoraComponents.renderBadge(a.status)}</div>
          <div><strong>Check-in Status:</strong> ${MedoraComponents.renderBadge(a.checkInStatus)}</div>
          <div><strong>Consent Status:</strong> ${MedoraComponents.renderBadge(consent.status)}</div>
          <div><strong>Verification Status:</strong> ${MedoraComponents.renderBadge(verif ? verif.status : 'Pending Verification')}</div>
        </div>
        ${a.checkInDateTime ? `<div style="margin-top:8px; font-size:12.5px;"><strong>Checked In:</strong> ${esc(a.checkInDateTime)}</div>` : ''}
        ${a.examStartTime ? `<div style="margin-top:4px; font-size:12.5px;"><strong>Exam Started:</strong> ${esc(a.examStartTime)}</div>` : ''}
        ${a.examCompletedTime ? `<div style="margin-top:4px; font-size:12.5px;"><strong>Exam Completed:</strong> ${esc(a.examCompletedTime)}</div>` : ''}
        ${a.checkOutTime ? `<div style="margin-top:4px; font-size:12.5px;"><strong>Checked Out:</strong> ${esc(a.checkOutTime)}</div>` : ''}
        <div style="margin-top:10px; padding:10px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px;">
          <strong>Notes:</strong> ${esc(a.notes || 'None')}
        </div>
        ${a.cancelReason ? `<div style="color:var(--critical); margin-top:8px; font-size:12.5px;"><strong>Cancellation Reason:</strong> ${esc(a.cancelReason)}</div>` : ''}
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  // Complete IMG-P1-005 Patient Verification Modal
  function openVerifyPatientModal(aptId) {
    const state = MedoraStore.getState();
    const apt = state.appointments.find(a => a.id === aptId);
    if (apt && MedoraStore.isTechnician() && (apt.technician || '').split('(')[0].trim() !== MedoraStore.getStaffProfile().name) return;
    if (!apt || !MedoraStore.isAuthenticated() || !['Checked-In', 'Verified'].includes(apt.status)) return;
    const order = state.imagingOrders.find(o => o.id === apt.orderId);
    const patient = state.patients.find(p => p.id === apt.patientId) || {};
    const consent = MedoraStore.getPatientConsentState(apt.patientId);
    const esc = MedoraComponents.escapeHtml;

    const existing = state.verifications[apt.orderId] || buildVerificationTemplate(order, patient);
    const procedure = state.consentRecords.find(record => record.patientId === apt.patientId &&
      record.examination === apt.examination && record.consentCategory === 'Procedure-Specific Imaging Consent');
    const scopedAccess = ImagingWorkflow.categories.filter(category => MedoraStore.hasClinicalAccess(order, category));
    const isFemale = (patient.gender || '').toLowerCase() === 'female';
    const isContrastStudy = (order && order.contrastRequired && !order.contrastRequired.toLowerCase().startsWith('no')) ||
      (order && (order.sharedAllergies || '').toLowerCase().includes('contrast'));

    MedoraComponents.openModal({
      title: `Patient Verification (IMG-P1-005) — ${apt.orderId}`,
      size: 'lg',
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:12px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div style="font-size:12.5px; line-height:1.65;">
            <div><strong>Patient:</strong> ${esc(apt.patientName)} · <strong>MRN:</strong> <span class="text-mono">${esc(apt.mrn)}</span> · <strong>Age/Gender:</strong> ${esc(patient.age)}y ${esc(patient.gender)}</div>
            <div><strong>Imaging Order ID:</strong> <span class="text-mono">${esc(apt.orderId)}</span> · <strong>Requested Examination:</strong> ${esc(apt.examination)} (${esc(apt.modality)})</div>
          </div>
          <div><strong>Procedure Consent</strong> ${MedoraComponents.renderBadge(consent.status)}
            <div>Reference ${esc(procedure?.consentReference || "—")}</div>
            <div>Verified by ${esc(existing.verifiedBy || "—")} · ${esc(existing.verifiedDate || "—")}</div>
            <div>Additional Clinical Access · ${esc(scopedAccess.join(", ") || "No scoped access approved")}</div>
            ${procedure ? `<button class="btn btn-secondary btn-sm" onclick="ConsentManagementPage.viewConsent('${procedure.id}')">View Consent Details</button>` : ""}
            <button class="btn btn-secondary btn-sm" onclick="ImagingWorkflow.requestClinicalAccess('${apt.orderId}')">Request Additional Access</button>
          </div>
        </div>

        ${!consent.isAuthorized ? `
          <div class="masked-data-notice" style="margin-bottom:14px; background:var(--critical-bg); border-color:#FECACA; color:var(--critical-text); flex-wrap:wrap;">
            <div>
              <strong>Outstanding Consent / Access Requirement (${esc(consent.status)}):</strong>
              ${consent.isRestricted
                ? 'Patient Data Access Consent is Restricted. Clinical history is masked and examination execution is blocked until patient authorization is obtained.'
                : consent.isExpired
                ? 'Patient consent has expired. Renewed patient authorization is required before examination execution.'
                : 'Patient Imaging Examination Consent is still pending. Request patient consent before proceeding.'}
            </div>
            <div style="display:flex; gap:6px; margin-top:6px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-verif-req-consent">
                ${consent.isRestricted ? 'Request Additional Access' : (consent.isExpired ? 'Request Renewal' : 'Request Consent')}
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('consent-management')">
                Open Consent Management
              </button>
            </div>
          </div>
        ` : ''}

        <form id="apt-verify-form">
          <div class="form-grid" style="margin-bottom:12px;">
            <div style="padding:12px; border:1px solid var(--border-color); border-radius:8px;">
              <div class="semibold" style="font-size:13px; margin-bottom:10px;">1–5. Mandatory Identity, Order & Consent Checks</div>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" id="pv-identity" ${existing.identityVerified ? 'checked' : ''} />
                <span>1. Verify Patient Identity (Two Identifiers / Ghana Card)</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" id="pv-request" ${existing.orderConfirmed ? 'checked' : ''} />
                <span>2. Confirm Imaging Request (${esc(apt.orderId)})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" id="pv-doctor" ${existing.doctorOrderVerified ? 'checked' : ''} />
                <span>3. Verify Doctor Order (${esc(order ? order.orderingDoctor : '')})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" id="pv-exam" ${existing.examTypeVerified ? 'checked' : ''} />
                <span>4. Verify Examination Type (${esc(apt.examination)})</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:12.5px;">
                <input type="checkbox" id="pv-consent" ${existing.consentVerified ? 'checked' : ''} ${!consent.isAuthorized ? 'disabled' : ''} />
                <span>5. Verify Consent (${esc(consent.status)})</span>
              </label>
            </div>

            <div style="padding:12px; border:1px solid var(--border-color); border-radius:8px;">
              <div class="semibold" style="font-size:13px; margin-bottom:10px;">6–7. Pregnancy & Contrast Allergy Screening</div>
              ${isFemale ? `
                <div class="form-group" style="margin-bottom:10px;">
                  <label class="form-label">6. Record Pregnancy Status (Applicable) <span class="required">*</span></label>
                  <select class="form-control" id="pv-pregnancy" style="height:34px;">
                    <option value="">-- Select Pregnancy Status --</option>
                    <option value="Negative (Screened)" ${existing.pregnancyStatus === 'Negative (Screened)' ? 'selected' : ''}>Negative (Screened)</option>
                    <option value="Not Pregnant — LMP Confirmed" ${existing.pregnancyStatus === 'Not Pregnant — LMP Confirmed' ? 'selected' : ''}>Not Pregnant — LMP Confirmed</option>
                    <option value="Positive — Hold Ionizing Study" ${existing.pregnancyStatus === 'Positive — Hold Ionizing Study' ? 'selected' : ''}>Positive — Hold Ionizing Study</option>
                  </select>
                </div>
              ` : `
                <div style="font-size:12px; color:var(--text-secondary); padding:8px; background:#FAFBFB; border-radius:6px; margin-bottom:10px;">
                  <strong>6. Pregnancy Status:</strong> Not Applicable (${esc(patient.gender || 'Male')} patient).
                </div>
              `}

              ${isContrastStudy ? `
                <label style="display:flex; align-items:center; gap:8px; margin-bottom:8px; cursor:pointer; font-size:12.5px;">
                  <input type="checkbox" id="pv-contrast-allergy" ${existing.contrastAllergyChecked ? 'checked' : ''} />
                  <span>7. Record Allergy Information for Contrast Study <span class="required">*</span></span>
                </label>
                <div class="form-group" style="margin-bottom:0;">
                  <input type="text" class="form-control" id="pv-allergy-notes" value="${esc(!consent.isAuthorized ? 'Masked — Restricted Consent' : (existing.allergyNotes || order.sharedAllergies))}" style="height:34px;" ${!consent.isAuthorized ? 'readonly' : ''} />
                </div>
              ` : `
                <div style="font-size:12px; color:var(--text-secondary); padding:8px; background:#FAFBFB; border-radius:6px;">
                  <strong>7. Contrast Allergy Check:</strong> Non-contrast study (${esc(order ? order.contrastRequired : 'No')}). Shared allergies: ${!consent.isAuthorized ? '<span class="clinical-restricted-mask">Masked</span>' : esc(order ? order.sharedAllergies : 'NKDA')}.
                </div>
              `}
            </div>
          </div>

          <div style="padding:12px; border:1px solid var(--border-color); border-radius:8px; background:#FAFCFB; margin-bottom:12px;">
            <div class="semibold" style="font-size:13px; margin-bottom:8px;">8. Preparation Checklist (${esc(apt.modality)})</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              ${(existing.prepChecklist || []).map((item, idx) => `
                <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer;">
                  <input type="checkbox" class="pv-prep-cb" data-idx="${idx}" ${item.checked ? 'checked' : ''} />
                  <span>${esc(item.label)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Verification Notes</label>
            <input type="text" class="form-control" id="pv-notes" value="${esc(existing.notes || '')}" placeholder="Optional pre-scan safety observations..." />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-pv" ${!consent.isAuthorized ? 'disabled title="Authorized consent required before confirming verification"' : ''}>
          Confirm Verification
        </button>
      `,
      onRender: (overlay) => {
        const reqConsBtn = overlay.querySelector('#btn-verif-req-consent');
        if (reqConsBtn) {
          reqConsBtn.onclick = () => {
            const conRec = (state.consentRecords || []).find(c => c.patientId === apt.patientId && c.consentStatus !== 'Authorized');
            if (conRec) {
              MedoraComponents.closeModal();
              if (consent.isRestricted) ConsentManagementPage.openRequestAccessModal(conRec.id);
              else if (consent.isExpired) ConsentManagementPage.openRequestRenewalModal(conRec.id);
              else ConsentManagementPage.openRequestConsentModal(conRec.id);
            } else {
              MedoraComponents.closeModal();
              ConsentManagementPage.openRequestModal();
            }
          };
        }

        overlay.querySelector('#btn-confirm-pv').onclick = () => {
          if (!MedoraStore.getPatientConsentState(apt.patientId).isAuthorized || !['Checked-In', 'Verified'].includes(apt.status)) {
            MedoraComponents.showToast(`Verification blocked: Patient consent is ${consent.status}.`, 'error');
            return;
          }
          const idOk = overlay.querySelector('#pv-identity').checked;
          const reqOk = overlay.querySelector('#pv-request').checked;
          const docOk = overlay.querySelector('#pv-doctor').checked;
          const examOk = overlay.querySelector('#pv-exam').checked;
          const conOk = overlay.querySelector('#pv-consent').checked;

          let pregVal = 'Not Applicable';
          if (isFemale) {
            pregVal = overlay.querySelector('#pv-pregnancy').value;
            if (!pregVal) {
              MedoraComponents.showToast('Please record Pregnancy Status for female patient.', 'warning');
              return;
            }
            if (pregVal.includes('Positive')) {
              MedoraComponents.showToast('Positive pregnancy status recorded — hold ionizing scan and clarify with ordering physician.', 'error');
              return;
            }
          }

          let allergyOk = true;
          if (isContrastStudy) {
            allergyOk = overlay.querySelector('#pv-contrast-allergy').checked;
          }

          const prepCbs = Array.from(overlay.querySelectorAll('.pv-prep-cb'));
          const allPrepOk = prepCbs.length === existing.prepChecklist.length && prepCbs.every(cb => cb.checked);

          if (!idOk || !reqOk || !docOk || !examOk || !conOk || !allergyOk || !allPrepOk) {
            MedoraComponents.showToast('All applicable mandatory verification checks and preparation items must be completed.', 'warning', 4200);
            return;
          }

          existing.identityVerified = true;
          existing.orderConfirmed = true;
          existing.doctorOrderVerified = true;
          existing.examTypeVerified = true;
          existing.consentVerified = true;
          existing.pregnancyStatus = pregVal;
          existing.contrastAllergyChecked = allergyOk;
          if (isContrastStudy && overlay.querySelector('#pv-allergy-notes')) {
            existing.allergyNotes = overlay.querySelector('#pv-allergy-notes').value;
          }
          prepCbs.forEach(cb => {
            const idx = parseInt(cb.getAttribute('data-idx'), 10);
            if (existing.prepChecklist[idx]) existing.prepChecklist[idx].checked = true;
          });
          existing.notes = overlay.querySelector('#pv-notes').value.trim();
          existing.status = 'Verified';
          existing.verifiedBy = `${state.staffProfile.name} (${state.staffProfile.staffId})`;
          existing.verifiedDate = MedoraStore.nowTimeStr();

          state.verifications[apt.orderId] = existing;
          patient.verificationStatus = 'Verified';
          apt.status = 'Verified';
          apt.queueStatus = 'Ready for Scan';
          if (order) {
            order.orderStatus = 'Awaiting Scan';
            order.activityHistory = order.activityHistory || [];
            order.activityHistory.unshift({
              time: MedoraStore.nowTimeStr(),
              actor: state.staffProfile.name,
              event: `Patient Verified for ${apt.id} — Ready for Imaging`
            });
          }

          if (!state.studies.some(s => s.orderId === apt.orderId)) {
            state.studies.unshift({
              id: 'STD-' + apt.orderId,
              orderId: apt.orderId,
              patientId: apt.patientId,
              patientName: apt.patientName,
              mrn: apt.mrn,
              examination: apt.examination,
              modality: apt.modality,
              room: apt.room,
              technician: apt.technician.split('(')[0].trim(),
              radiologist: '',
              examDate: MedoraData.today,
              studyStatus: 'Awaiting Scan',
              reportStatus: 'Not Started',
              reportId: null,
              examNotes: '',
              technique: '',
              findings: '',
              impression: '',
              additionalNotes: '',
              isCritical: false,
              files: []
            });
          }

          MedoraStore.addAuditLog({
            category: 'User Activity',
            activity: 'Patient Verification Confirmed',
            recordId: apt.id,
            module: 'Appointments',
            details: `Verified identity, order, consent, and prep checklist for ${apt.patientName} (${apt.orderId}).`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`${apt.patientName} verified and Ready for Imaging.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function buildVerificationTemplate(order, patient) {
    const mod = order ? order.modality : 'X-Ray';
    let checklist = [
      { label: 'Metallic objects removed from region of interest', checked: false },
      { label: 'Radiology gown provided where needed', checked: false }
    ];
    if (mod === 'CT Scan' && order?.contrastRequired && !order.contrastRequired.toLowerCase().startsWith('no')) {
      checklist = [
        { label: 'NPO 4 hours confirmed (if contrast ordered)', checked: false },
        { label: 'Renal function (creatinine/eGFR) reviewed', checked: false },
        { label: 'IV cannula patency confirmed', checked: false }
      ];
    } else if (mod === 'MRI') {
      checklist = [
        { label: 'MRI ferromagnetic safety questionnaire signed', checked: false },
        { label: 'Metallic jewelry, hairpins & watches removed', checked: false }
      ];
    }
    return {
      orderId: order ? order.id : '',
      patientId: patient.id || '',
      identityVerified: false,
      orderConfirmed: false,
      doctorOrderVerified: false,
      examTypeVerified: false,
      consentVerified: false,
      pregnancyStatus: '',
      contrastAllergyChecked: false,
      allergyNotes: order ? order.sharedAllergies : '',
      prepChecklist: checklist,
      status: 'Pending Verification',
      verifiedBy: '',
      verifiedDate: '',
      notes: ''
    };
  }

  function startExamination(aptId) {
    const state = MedoraStore.getState();
    const apt = state.appointments.find(a => a.id === aptId);
    if (apt && MedoraStore.isTechnician() && (apt.technician || '').split('(')[0].trim() !== MedoraStore.getStaffProfile().name) return;
    if (!apt || !MedoraStore.isAuthenticated()) return;

    if (['Maintenance', 'Unavailable'].includes(state.equipmentStatus?.[apt.room])) {
      return MedoraComponents.showToast('The assigned equipment is unavailable.', 'warning');
    }
    if (apt.status !== 'Verified') {
      MedoraComponents.showToast('Complete Patient Verification before starting the examination.', 'warning');
      return;
    }

    const consent = MedoraStore.getPatientConsentState(apt.patientId);
    if (!consent.isAuthorized) {
      MedoraComponents.showToast(`Cannot start examination: Patient consent is ${consent.status}.`, 'error');
      return;
    }

    const occupied = state.appointments.find(a =>
      a.id !== apt.id && (a.room === apt.room || ImagingWorkflow.sameTechnician(a, apt)) && a.status === 'Examination In Progress'
    );
    if (occupied) {
      MedoraComponents.showToast(`Room Conflict: ${apt.room} currently has an examination in progress for ${occupied.patientName}.`, 'error', 4500);
      return;
    }

    if (!ImagingWorkflow.canStartExamination(apt)) return MedoraComponents.showToast('Complete verification and preparation first.', 'warning');
    if (state.appointments.some(item => item.id !== apt.id && item.orderId === apt.orderId && item.status === 'Examination In Progress')) {
      return MedoraComponents.showToast('This order already has an active examination.', 'warning');
    }
    const previousStudy = state.studies.find(study => study.orderId === apt.orderId);
    if (previousStudy && previousStudy.studyStatus !== 'Awaiting Scan') {
      return MedoraComponents.showToast('This order already has an active or completed examination.', 'warning');
    }
    const nowStr = MedoraStore.nowTimeStr();
    apt.status = 'Examination In Progress';
    apt.queueStatus = 'In Room';
    apt.examStartTime = nowStr;

    const order = state.imagingOrders.find(o => o.id === apt.orderId);
    if (order) {
      order.orderStatus = 'In Progress';
      order.activityHistory = order.activityHistory || [];
      order.activityHistory.unshift({
        time: nowStr,
        actor: state.staffProfile.name,
        event: `Examination Started in ${apt.room} (${apt.id})`
      });
    }

    let study = previousStudy;
    if (!study) {
      study = {
        id: 'STD-' + apt.orderId,
        orderId: apt.orderId,
        patientId: apt.patientId,
        patientName: apt.patientName,
        mrn: apt.mrn,
        examination: apt.examination,
        modality: apt.modality,
        room: apt.room,
        technician: apt.technician.split('(')[0].trim(),
        radiologist: '',
        examDate: MedoraData.today,
        studyStatus: 'In Progress',
        reportStatus: 'Not Started',
        reportId: null,
        examNotes: '',
        technique: '',
        findings: '',
        impression: '',
        additionalNotes: '',
        isCritical: false,
        files: []
      };
      state.studies.unshift(study);
    } else {
      study.studyStatus = 'In Progress';
      study.room = apt.room;
      study.technician = apt.technician.split('(')[0].trim();
    }

    MedoraStore.addAuditLog({
      category: 'Imaging Order History',
      activity: 'Examination Started',
      recordId: apt.orderId,
      module: 'Appointments',
      details: `Started ${apt.examination} for ${apt.patientName} in ${apt.room}.`
    });
    MedoraStore.saveState();
    MedoraComponents.showToast(`Examination started in ${apt.room} for ${apt.patientName}.`, 'success');
    MedoraRouter.navigate(`imaging-reports?studyId=${study.id}&mode=exam`);
  }

  function resumeExamination(aptId) {
    const state = MedoraStore.getState();
    const apt = state.appointments.find(a => a.id === aptId);
    if (apt && MedoraStore.isTechnician() && (apt.technician || '').split('(')[0].trim() !== MedoraStore.getStaffProfile().name) return;
    if (!apt) return;

    let study = state.studies.find(s => s.orderId === apt.orderId);
    if (!study) {
      study = {
        id: 'STD-' + apt.orderId,
        orderId: apt.orderId,
        patientId: apt.patientId,
        patientName: apt.patientName,
        mrn: apt.mrn,
        examination: apt.examination,
        modality: apt.modality,
        room: apt.room,
        technician: apt.technician.split('(')[0].trim(),
        radiologist: '',
        examDate: apt.date || MedoraData.today,
        studyStatus: 'In Progress',
        reportStatus: 'Not Started',
        reportId: null,
        examNotes: '',
        technique: '',
        findings: '',
        impression: '',
        additionalNotes: '',
        isCritical: false,
        files: []
      };
      state.studies.unshift(study);
      MedoraStore.saveState();
    }

    MedoraRouter.navigate(`imaging-reports?studyId=${study.id}&mode=exam`);
  }

  function openCompleteExamModal(aptId) {
    const state = MedoraStore.getState();
    const apt = state.appointments.find(a => a.id === aptId);
    if (apt && MedoraStore.isTechnician() && (apt.technician || '').split('(')[0].trim() !== MedoraStore.getStaffProfile().name) return;
    if (!apt || !MedoraStore.isAuthenticated() || apt.status !== 'Examination In Progress') return;
    const order = state.imagingOrders.find(o => o.id === apt.orderId);
    const esc = MedoraComponents.escapeHtml;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    MedoraComponents.openModal({
      title: `Complete Examination — ${apt.id}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px; font-size:12.5px; margin-bottom:14px; line-height:1.7;">
          <div><strong>Patient:</strong> ${esc(apt.patientName)} (<span class="text-mono">${esc(apt.mrn)}</span>)</div>
          <div><strong>Order ID:</strong> <span class="text-mono">${esc(apt.orderId)}</span> · <strong>Examination:</strong> ${esc(apt.examination)}</div>
          <div><strong>Room:</strong> ${esc(apt.room)} · <strong>Ordering Doctor:</strong> ${esc(order ? order.orderingDoctor : '—')}</div>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Completion Date</label>
            <input type="date" class="form-control" id="comp-date" value="${MedoraData.today}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Completion Time</label>
            <input type="text" class="form-control" id="comp-time" value="${esc(nowTime)}" required />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Examination Completion Notes</label>
          <textarea class="form-control" id="comp-notes" rows="3" placeholder="Record image acquisition quality, patient tolerance, contrast administered, or handoff notes..."></textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer; margin-bottom:8px;">
          <input type="checkbox" id="comp-notify-doc" checked />
          <span>Notify Ordering Doctor (${esc(order ? order.orderingDoctor : 'Physician')}) that examination is complete (Simulated Messages & Alerts)</span>
        </label>
        <div class="form-hint">Complete the scan, then review image quality and record the PACS transfer.</div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-complete-exam">Complete Examination</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-complete-exam').onclick = () => {
          if (apt.status !== 'Examination In Progress' || !MedoraStore.getPatientConsentState(apt.patientId).isAuthorized) {
            return MedoraComponents.showToast('An active examination and valid procedure consent are required.', 'warning');
          }
          const cDate = overlay.querySelector('#comp-date').value || MedoraData.today;
          const cTime = overlay.querySelector('#comp-time').value.trim() || nowTime;
          const cNotes = overlay.querySelector('#comp-notes').value.trim();
          const notifyDoc = overlay.querySelector('#comp-notify-doc').checked;
          const completedAt = `${cDate} ${cTime}`;

          apt.status = 'Examination Completed';
          apt.queueStatus = 'Completed';
          apt.examCompletedTime = completedAt;
          if (cNotes) apt.notes = cNotes;

          if (order) {
            order.orderStatus = 'Completed';
            order.activityHistory = order.activityHistory || [];
            order.activityHistory.unshift({
              time: completedAt,
              actor: state.staffProfile.name,
              event: `Examination Completed (${apt.id})${cNotes ? ': ' + cNotes : ''}`
            });
          }

          let study = state.studies.find(s => s.orderId === apt.orderId);
          if (study) {
            study.studyStatus = 'Completed Scan';
            study.pacsTransferStatus = 'Pending';
            if (cNotes) study.examNotes = cNotes;
            MedoraStore.recordBillableImagingService(study.id);
          }

          if (notifyDoc && order) {
            MedoraStore.sendClarificationToDoctor(
              order.orderingDoctor,
              order.id,
              order.patientName,
              'Examination Complete',
              `${order.examination} scan completed at ${completedAt}. PACS transfer pending.${cNotes ? ' Notes: ' + cNotes : ''}`
            );
            MedoraStore.addNotification({
              type: 'Doctor Message',
              title: `Exam Complete Notification Sent (${order.id})`,
              message: `Notified ${order.orderingDoctor} that ${order.patientName}'s scan is complete.`,
              route: 'messages-alerts'
            });
          }

          MedoraStore.addAuditLog({
            category: 'Imaging Order History',
            activity: 'Examination Completed',
            recordId: apt.orderId,
            module: 'Appointments',
            details: `Examination completed at ${completedAt}. PACS transfer pending.`
          });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Examination completed for ${apt.patientName}. Ready for Check-out.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openRescheduleModal(aptId) {
    if (MedoraStore.isTechnician()) return;
    const state = MedoraStore.getState();
    const a = state.appointments.find(item => item.id === aptId);
    if (!a || a.status !== 'Scheduled') return;

    MedoraComponents.openModal({
      title: `Reschedule Appointment — ${a.id}`,
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">New Date</label>
          <input type="date" class="form-control" id="resched-date" value="${a.date}" />
        </div>
        <div class="form-group">
          <label class="form-label">New Time Slot</label>
          <select class="form-control" id="resched-time">
            ${['08:30 AM', '09:30 AM', '10:30 AM', '11:00 AM', '11:30 AM', '01:30 PM', '02:30 PM', '03:30 PM'].map(t => `<option value="${t}" ${a.time === t ? 'selected' : ''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Imaging Room</label>
          <select class="form-control" id="resched-room">
            ${MedoraData.imagingRooms.map(r => `<option value="${r}" ${a.room === r ? 'selected' : ''}>${r}</option>`).join('')}
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-resched">Save Schedule</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-save-resched').onclick = () => {
          const newDate = overlay.querySelector('#resched-date').value;
          const newTime = overlay.querySelector('#resched-time').value;
          const newRoom = overlay.querySelector('#resched-room').value;
          if (a.status !== 'Scheduled') return;
          if (!ImagingWorkflow.technicianAvailable(a.technician, a.modality, newDate, newTime)) {
            return MedoraComponents.showToast('The assigned technician is unavailable for this slot.', 'warning');
          }
          if (!newDate || !newTime || newDate < MedoraData.getRelDate(0) || !ImagingWorkflow.isCompatibleRoom(newRoom, a.modality)) {
            return MedoraComponents.showToast('Choose a valid slot and compatible equipment.', 'warning');
          }
          if (['Maintenance', 'Unavailable'].includes(state.equipmentStatus?.[newRoom])) {
            return MedoraComponents.showToast('The selected equipment is unavailable.', 'warning');
          }
          const conflict = state.appointments.find(x => x.id !== a.id && x.status !== 'Cancelled' && (x.room === newRoom || x.technician === a.technician) && x.date === newDate && ImagingWorkflow.slotMinutes(x.time) === ImagingWorkflow.slotMinutes(newTime));
          if (conflict) {
            MedoraComponents.showToast(`Conflict: ${newRoom} already booked at ${newDate} ${newTime}.`, 'error');
            return;
          }
          a.date = newDate;
          a.time = newTime;
          a.room = newRoom;
          a.checkInStatus = newDate === MedoraData.today ? 'Pending Arrival' : 'Upcoming';
          const ord = state.imagingOrders.find(o => o.id === a.orderId);
          if (ord) ord.scheduledTime = newTime;
          MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Appointment Rescheduled', recordId: a.id, module: 'Appointments', details: `Rescheduled to ${newDate} ${newTime} in ${newRoom}.` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Appointment ${a.id} rescheduled.`, 'success');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function openCancelModal(aptId) {
    if (MedoraStore.isTechnician()) return;
    const state = MedoraStore.getState();
    const a = state.appointments.find(item => item.id === aptId);
    if (!a || a.status !== 'Scheduled') return;

    MedoraComponents.openModal({
      title: `Cancel Appointment — ${a.id}`,
      bodyHtml: `
        <p style="font-size:13px; margin-bottom:12px;">Cancelling imaging appointment for <strong>${MedoraComponents.escapeHtml(a.patientName)}</strong> (${MedoraComponents.escapeHtml(a.examination)}).</p>
        <div class="form-group">
          <label class="form-label">Mandatory Cancellation Reason <span class="required">*</span></label>
          <textarea class="form-control" id="cancel-apt-reason" rows="3" placeholder="Enter reason for cancellation..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Keep Appointment</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-cancel-apt">Confirm Cancellation</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-cancel-apt').onclick = () => {
          const reason = overlay.querySelector('#cancel-apt-reason').value.trim();
          if (a.status !== 'Scheduled') return;
          if (!reason) {
            MedoraComponents.showToast('A reason is required to cancel an appointment.', 'warning');
            return;
          }
          a.status = 'Cancelled';
          a.checkInStatus = 'Cancelled';
          a.queueStatus = 'Cancelled';
          a.cancelReason = reason;
          const ord = state.imagingOrders.find(o => o.id === a.orderId);
          if (ord && ord.orderStatus === 'Scheduled') {
            ord.verificationStatus ||= 'Verified';
            ord.orderStatus = 'Pending Request';
            ord.appointmentId = null;
            ord.scheduledTime = 'Unscheduled';
            ord.activityHistory.unshift({ time: MedoraStore.nowTimeStr(), actor: state.staffProfile.name, event: `Appointment ${a.id} Cancelled (${reason}); returned order to Pending Request` });
          }
          MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Appointment Cancelled', recordId: a.id, module: 'Appointments', details: `Cancelled: ${reason}` });
          MedoraStore.saveState();
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Appointment ${a.id} cancelled.`, 'info');
          render(document.getElementById('page-content'));
        };
      }
    });
  }

  function checkIn(aptId) {
    if (!MedoraStore.isAuthenticated() || MedoraStore.isTechnician()) return;
    const state = MedoraStore.getState();
    const a = state.appointments.find(item => item.id === aptId);
    if (!a || a.status !== 'Scheduled') return;
    if (a.date !== MedoraData.getRelDate(0)) return MedoraComponents.showToast('Check in on the appointment date.', 'warning');
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    a.checkInStatus = 'Checked-In';
    a.status = 'Checked-In';
    a.arrivalTime = nowTime;
    a.checkInDateTime = MedoraStore.nowTimeStr();
    a.queueStatus = 'Waiting';
    a.queueToken ||= 'IMG-' + a.id.slice(-8).toUpperCase();
    a.waitMinutes = 0;

    MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Patient Checked-In', recordId: a.id, module: 'Appointments', details: `${a.patientName} checked in for ${a.examination}.` });
    MedoraStore.saveState();
    MedoraComponents.showToast(`${a.patientName} checked in. Proceed to Verify Patient.`, 'success');
    render(document.getElementById('page-content'), activeTab === 'arrival' ? { tab: 'verification', date: a.date } : {});
  }

  function checkOut(aptId) {
    if (MedoraStore.isTechnician()) return;
    const state = MedoraStore.getState();
    const a = state.appointments.find(item => item.id === aptId);
    if (!a) return;
    if (a.status !== 'Examination Completed') {
      MedoraComponents.showToast('Check-out is only permitted after the examination is completed.', 'warning');
      return;
    }
    a.checkInStatus = 'Checked-Out';
    a.status = 'Checked-Out';
    a.queueStatus = 'Completed';
    a.checkOutTime = MedoraStore.nowTimeStr();
    MedoraStore.addAuditLog({ category: 'User Activity', activity: 'Patient Checked-Out', recordId: a.id, module: 'Appointments', details: `${a.patientName} checked out after completed examination.` });
    MedoraStore.saveState();
    MedoraComponents.showToast(`${a.patientName} checked out and moved to Appointment History.`, 'success');
    render(document.getElementById('page-content'));
  }

  function callPatient(id) {
    if (MedoraStore.isTechnician()) return;
    const appointment = MedoraStore.getState().appointments.find(item => item.id === id);
    if (!appointment || appointment.date !== MedoraData.getRelDate(0) || !ImagingWorkflow.canStartExamination(appointment)) return;
    if (appointment.queueStatus === 'Patient Called') return;
    appointment.queueStatus = 'Patient Called';
    MedoraStore.addAuditLog({ activity: 'Patient Called', recordId: appointment.id, module: 'Check-in & Preparation', details: appointment.orderId });
    MedoraComponents.showToast(appointment.patientName + ' called from the live queue.', 'success');
    const container = document.getElementById('page-content');
    if (container) render(container, { tab: 'queue' });
  }

  function callNextPatient() {
    if (MedoraStore.isTechnician()) return;
    const today = MedoraData.getRelDate(0);
    const priority = { STAT: 0, Urgent: 1 };
    const next = MedoraStore.getState().appointments.filter(item => item.date === today &&
      item.queueStatus !== 'Patient Called' && ImagingWorkflow.canStartExamination(item))
      .sort((a, b) => (priority[a.priority] ?? 2) - (priority[b.priority] ?? 2) ||
        ImagingWorkflow.slotMinutes(a.time) - ImagingWorkflow.slotMinutes(b.time))[0];
    if (next) callPatient(next.id);
    else MedoraComponents.showToast('No verified patients are waiting to be called.', 'info');
  }

  return {
    render,
    openScheduleModal,
    openDetailsModal,
    openVerifyPatientModal,
    startExamination,
    resumeExamination,
    openCompleteExamModal,
    openRescheduleModal,
    openCancelModal,
    checkIn,
    checkOut,
    callPatient,
    callNextPatient
  };
})();
