/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — APPOINTMENTS (HADM-P1-008)
 * Tabs: Appointment List, Walk-in Registration, Queue Management, Calendar (last tab).
 * Enforces doctor leave/availability, searchable dropdowns, and slot conflict prevention.
 */

window.MedoraAppointmentsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'list';
  let calDate = null;
  let calDeptId = 'All';
  let calDocId = 'All';

  function shiftDate(dateStr, deltaDays) {
    const dt = new Date(dateStr + 'T12:00:00');
    dt.setDate(dt.getDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
  }

  function formatAmPm(t24) {
    if (!t24 || !t24.includes(':')) return t24 || '—';
    const [hStr, mStr] = t24.split(':');
    let h = parseInt(hStr, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${ampm}`;
  }

  function toMins(t24) {
    const [h, m] = (t24 || '08:00').split(':').map(n => parseInt(n, 10));
    return (isNaN(h) ? 8 : h) * 60 + (isNaN(m) ? 0 : m);
  }

  function fromMins(mins) {
    const wrapped = ((mins % 1440) + 1440) % 1440;
    const h = Math.floor(wrapped / 60);
    const m = wrapped % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function generateTimeSlots(openTime, closeTime, durationMins) {
    const dur = Math.max(5, parseInt(durationMins, 10) || 20);
    const start = toMins(openTime || '08:00');
    let end = toMins(closeTime || '17:00');
    if (end <= start) end += 1440;
    const slots = [];
    for (let m = start; m + dur <= end && slots.length < 72; m += dur) {
      slots.push(fromMins(m));
    }
    return slots;
  }

  function getDateScheduleInfo(store, state, date, docId) {
    const branchId = state.ui.activeBranchId || 'st-jude';
    const branch = (state.branches || []).find(b => b.id === branchId);
    const branchShort = branch ? branch.shortName : '';
    const dt = new Date(date + 'T12:00:00');
    const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][dt.getDay()];

    const holiday = (state.holidays || []).find(h => {
      const hs = h.startDate || h.date;
      const he = h.endDate || h.date;
      if (date < hs || date > he) return false;
      if (!h.scope || h.scope === 'All Authorized Branches') return true;
      return branchShort ? h.scope === branchShort : true;
    });

    const rawHop = holiday ? (holiday.operatingStatus || 'Closed') : null;
    const hOp = rawHop ? ((rawHop === 'Reduced Hours' || rawHop === 'Special Operating Hours') ? 'Open — Special Hours' : rawHop) : null;

    const weekly = state.workingHoursWeekly && state.workingHoursWeekly[branchId];
    const dayCfg = weekly ? weekly.find(r => r.day === dayName) : null;
    const wh = state.hospitalProfile?.workingHours || {};
    const durationMins = wh.appointmentDurationMins || 20;

    const isHolidayClosed = hOp === 'Closed';
    const isClosedWeekday = !holiday && (dayCfg ? !dayCfg.open : !(wh.workingDays || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']).includes(dayName));

    let openTime = wh.openingTime || '08:00';
    let closeTime = wh.closingTime || '17:00';
    if (hOp === 'Open — Special Hours' && holiday.openTime && holiday.closeTime) {
      openTime = holiday.openTime;
      closeTime = holiday.closeTime;
    } else if (dayCfg && dayCfg.open) {
      openTime = dayCfg.openTime;
      closeTime = dayCfg.closeTime;
    }

    const doc = docId && docId !== 'All' ? store.getStaff(docId) : null;
    const isSuspended = !!(doc && doc.status === 'Suspended');
    const onLeave = !!(doc && (store.isStaffOnLeaveOnDate(docId, date) || (doc.leaveDates || []).includes(date)));

    let blockReason = '';
    if (isHolidayClosed) blockReason = `Facility Holiday (${holiday.name} — Closed)`;
    else if (isClosedWeekday) blockReason = `OPD Closed on ${dayName}`;
    else if (isSuspended) blockReason = `${doc.name} is Suspended (Unavailable — Suspended)`;
    else if (onLeave) blockReason = `${doc.name} is on approved leave on ${date}`;

    const slots = (isHolidayClosed || isClosedWeekday) ? [] : generateTimeSlots(openTime, closeTime, durationMins);

    return {
      date, dayName, holiday, hOp, openTime, closeTime, durationMins,
      isHolidayClosed, isClosedWeekday, isSuspended, onLeave,
      isBlocked: !!(isHolidayClosed || isClosedWeekday || isSuspended || onLeave),
      blockReason, slots
    };
  }

  function render(container, subTab) {
    if (subTab === 'book') {
      activeTab = 'list';
    } else if (subTab && ['calendar', 'list', 'walkin', 'queue'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Appointments</h1>
          <p class="page-subtitle">Schedule appointments, manage walk-ins, and monitor outpatient queue tokens.</p>
        </div>
        <div class="page-header-actions">
          ${store.hasPermission('Appointments', 'create') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-book-appt">${icons.get('plus')} Book Appointment</button>` : ''}
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'list' ? 'active' : ''}" data-tab="list">Appointment List (${state.appointments.length})</button>
        <button class="tab-btn ${activeTab === 'walkin' ? 'active' : ''}" data-tab="walkin">Walk-in Registration</button>
        <button class="tab-btn ${activeTab === 'queue' ? 'active' : ''}" data-tab="queue">Queue Management</button>
        <button class="tab-btn ${activeTab === 'calendar' ? 'active' : ''}" data-tab="calendar">Calendar</button>
      </div>

      <div id="appt-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    document.getElementById('btn-book-appt')?.addEventListener('click', () => openBookModal(store, state));

    const el = document.getElementById('appt-tab-content');
    if (activeTab === 'calendar') renderCalendar(el, store, state);
    if (activeTab === 'list') renderList(el, store, state);
    if (activeTab === 'walkin') renderWalkIn(el, store, state);
    if (activeTab === 'queue') renderQueue(el, store, state);

    if (subTab === 'book') openBookModal(store, state);
  }

  function openAppointmentDetailsModal(store, state, id) {
    const appt = state.appointments.find(x => x.id === id);
    if (!appt) return;
    const p = store.getPatient(appt.patientId);
    const doc = store.getStaff(appt.doctorId);
    const dept = store.getDepartment(appt.departmentId);
    const canEdit = store.hasPermission('Appointments', 'edit');
    const canAct = canEdit && appt.status !== 'Cancelled' && appt.status !== 'Completed';

    comp.openModal({
      title: `Appointment Details — ${appt.id}`,
      width: '500px',
      bodyHtml: `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px;">
          <div><strong>Patient:</strong> ${p ? `${p.name} (${p.mrn})` : appt.patientId}</div>
          <div><strong>Doctor:</strong> ${doc ? doc.name : appt.doctorId}</div>
          <div><strong>Department:</strong> ${dept ? dept.name : appt.departmentId}</div>
          <div><strong>Status:</strong> <span class="badge ${appt.status === 'Cancelled' ? 'badge-critical' : (appt.status === 'Completed' ? 'badge-success' : 'badge-neutral')}">${appt.status}</span></div>
          <div><strong>Date:</strong> <span class="text-mono">${appt.date}</span></div>
          <div><strong>Time Slot:</strong> <span class="text-mono">${formatAmPm(appt.time)}</span></div>
          <div><strong>Appointment Type:</strong> ${appt.type || 'Standard Consultation'}</div>
          <div><strong>Consultation Mode:</strong> ${appt.consultationType || 'In-Person Consultation'}</div>
          ${appt.notes ? `<div style="grid-column:1 / -1;"><strong>Administrative Notes:</strong> ${appt.notes}</div>` : ''}
          ${appt.rescheduleRequired && appt.status !== 'Cancelled' ? `<div style="grid-column:1 / -1; padding:8px 10px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; color:var(--warning-text);"><strong>Action Required:</strong> This booking is flagged for rescheduling due to a schedule or staff availability change.</div>` : ''}
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>
        ${canAct ? `<button type="button" class="btn btn-secondary btn-sm" id="det-resched">Reschedule</button>` : ''}
        ${canAct ? `<button type="button" class="btn btn-outline-danger btn-sm" id="det-cancel">Cancel Appointment</button>` : ''}
      `,
      onMount: () => {
        document.getElementById('det-resched')?.addEventListener('click', () => {
          comp.closeModal();
          openRescheduleModal(store, store.getState(), id);
        });
        document.getElementById('det-cancel')?.addEventListener('click', () => {
          comp.closeModal();
          comp.confirmAction({
            title: 'Cancel Appointment',
            message: `Cancel appointment <strong>${id}</strong>?`,
            confirmLabel: 'Cancel Appointment',
            danger: true,
            onConfirm: () => {
              store.update(s => {
                const target = s.appointments.find(x => x.id === id);
                if (target) target.status = 'Cancelled';
                store.addAuditLog('Appointment Cancel', 'Appointments', 'Cancelled', `Cancelled appointment ${id}.`);
              });
              comp.showToast('Appointment cancelled.');
            }
          });
        });
      }
    });
  }

  function openRescheduleModal(store, state, id) {
    const appt = state.appointments.find(x => x.id === id);
    if (!appt) return;
    comp.openModal({
      title: `Reschedule Appointment — ${id}`,
      width: '420px',
      bodyHtml: `
        <form id="form-resched">
          <div class="form-group">
            <label class="form-label">New Date</label>
            <input type="date" class="form-control" id="rs-date" value="${appt.date}" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Time Slot</label>
            <input type="time" class="form-control" id="rs-time" value="${appt.time}" required />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save New Slot</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-resched').addEventListener('submit', (e) => {
          e.preventDefault();
          const newDate = document.getElementById('rs-date').value;
          const newTime = document.getElementById('rs-time').value;
          const sched = getDateScheduleInfo(store, state, newDate, appt.doctorId);
          if (sched.isBlocked) {
            comp.showToast(sched.blockReason, 'error');
            return;
          }
          const conflict = state.appointments.some(x => x.id !== id && x.doctorId === appt.doctorId && x.date === newDate && x.time === newTime && x.status !== 'Cancelled');
          if (conflict) {
            comp.showToast('Conflicting appointment slot for this doctor.', 'error');
            return;
          }
          comp.closeModal();
          store.update(s => {
            const target = s.appointments.find(x => x.id === id);
            if (target) { target.date = newDate; target.time = newTime; target.rescheduleRequired = false; }
            store.addAuditLog('Appointment Reschedule', 'Appointments', 'Updated', `Rescheduled ${id} to ${newDate} ${newTime}.`);
          });
          comp.showToast('Appointment rescheduled.');
        });
      }
    });
  }

  function renderCalendar(el, store, state) {
    const today = window.MedoraData.dates.today;
    if (!calDate) calDate = today;

    const activeDepts = state.departments.filter(d => d.status === 'Active');
    const allActiveDoctors = state.staff.filter(s => s.role === 'Doctor' && s.status !== 'Suspended');
    const deptDoctors = calDeptId === 'All'
      ? allActiveDoctors
      : allActiveDoctors.filter(d => d.departmentId === calDeptId);
    if (calDocId !== 'All' && !deptDoctors.some(d => d.id === calDocId)) {
      calDocId = 'All';
    }

    const sched = getDateScheduleInfo(store, state, calDate, calDocId);
    const dayAppts = state.appointments.filter(a => {
      if (a.date !== calDate || a.status === 'Cancelled') return false;
      if (calDeptId !== 'All' && a.departmentId !== calDeptId) return false;
      if (calDocId !== 'All' && a.doctorId !== calDocId) return false;
      return true;
    });
    const canCreate = store.hasPermission('Appointments', 'create');

    let statusBanner = '';
    if (sched.isHolidayClosed) {
      statusBanner = `<div style="padding:10px 14px; background:var(--critical-bg); border:1px solid var(--critical-border); border-radius:6px; font-size:12.5px; color:var(--critical-text); margin-bottom:12px;"><strong>Holiday Closed:</strong> ${sched.holiday.name} — OPD appointment booking is disabled on ${calDate}. Emergency, ICU &amp; Inpatient services remain open 24/7.</div>`;
    } else if (sched.isClosedWeekday) {
      statusBanner = `<div style="padding:10px 14px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12.5px; color:var(--warning-text); margin-bottom:12px;"><strong>Regularly Closed:</strong> OPD is marked Closed on ${sched.dayName}.</div>`;
    } else if (sched.hOp === 'Open — Special Hours') {
      statusBanner = `<div style="padding:10px 14px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12.5px; color:var(--warning-text); margin-bottom:12px;"><strong>Special Holiday Operating Hours (${sched.holiday.name}):</strong> ${formatAmPm(sched.openTime)} – ${formatAmPm(sched.closeTime)} (${sched.durationMins}-min slots).</div>`;
    } else if (sched.onLeave) {
      statusBanner = `<div style="padding:10px 14px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12.5px; color:var(--warning-text); margin-bottom:12px;"><strong>Doctor On Leave:</strong> ${sched.blockReason}. Booking for this doctor is blocked.</div>`;
    }

    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="cal-prev">&lt; Prev</button>
          <input type="date" class="form-control" id="cal-date" value="${calDate}" style="width:155px;" />
          <button type="button" class="btn btn-secondary btn-sm" id="cal-today">Today</button>
          <button type="button" class="btn btn-secondary btn-sm" id="cal-next">Next &gt;</button>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap; flex:1; justify-content:flex-end; min-width:340px;">
          <div style="min-width:190px;">
            ${comp.renderSearchableSelect({
              id: 'cal-dept',
              value: calDeptId,
              placeholder: 'All Departments',
              searchPlaceholder: 'Search department...',
              options: [{ value: 'All', label: 'All Departments', searchText: 'all departments' }].concat(
                activeDepts.map(d => ({ value: d.id, label: d.name, searchText: `${d.name} ${d.code || ''}` }))
              )
            })}
          </div>
          <div style="min-width:220px;">
            ${comp.renderSearchableSelect({
              id: 'cal-doc',
              value: calDocId,
              placeholder: 'All Active Doctors',
              searchPlaceholder: 'Search doctor or specialty...',
              options: [{ value: 'All', label: 'All Active Doctors', searchText: 'all active doctors' }].concat(
                deptDoctors.map(d => ({ value: d.id, label: `${d.name} (${d.specialty || 'Doctor'})`, searchText: `${d.name} ${d.specialty || ''} ${d.departmentName || ''}` }))
              )
            })}
          </div>
        </div>
      </div>

      ${statusBanner}

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('appointments')}<span>Schedule for ${calDate} (${sched.dayName})</span></div>
          <span class="text-sub">${sched.slots.length ? `${formatAmPm(sched.openTime)} – ${formatAmPm(sched.closeTime)} • ${sched.durationMins}-min slots` : 'No active OPD slots'}</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th style="width:140px;">Time Slot</th>
                <th>Scheduled Appointments &amp; Slot Availability</th>
              </tr>
            </thead>
            <tbody>
              ${sched.slots.length ? sched.slots.map(t => {
                const matches = dayAppts.filter(a => a.time === t);
                const docSlotBooked = calDocId !== 'All' && matches.some(m => m.doctorId === calDocId);
                const canBookSlot = canCreate && !sched.isBlocked && !docSlotBooked;
                return `
                  <tr>
                    <td class="text-mono" style="font-weight:600; white-space:nowrap;">${formatAmPm(t)} <span class="text-muted" style="font-weight:400; font-size:11px;">(${t})</span></td>
                    <td>
                      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                        ${matches.map(m => {
                          const p = store.getPatient(m.patientId);
                          const doc = store.getStaff(m.doctorId);
                          const cls = m.status === 'Completed' ? 'badge-success' : (m.rescheduleRequired ? 'badge-warning' : 'badge-neutral');
                          return `<button type="button" class="badge ${cls} cal-appt-pill" data-id="${m.id}" style="cursor:pointer; border:1px solid var(--border); padding:4px 8px;">${m.id}: ${p ? p.name : m.patientId} → ${doc ? doc.name : ''} (${m.status})</button>`;
                        }).join('')}
                        ${canBookSlot ? `<button type="button" class="btn btn-secondary btn-xs cal-open-slot" data-time="${t}">+ Available Slot</button>` : (!matches.length ? `<span class="text-muted" style="font-size:12px;">${sched.isBlocked ? 'Unavailable' : 'Open Slot'}</span>` : '')}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="2" style="text-align:center; padding:20px; color:var(--text-muted);">${sched.blockReason || 'No active OPD operating hours configured for this date.'}</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('cal-prev')?.addEventListener('click', () => { calDate = shiftDate(calDate, -1); renderCalendar(el, store, store.getState()); });
    document.getElementById('cal-next')?.addEventListener('click', () => { calDate = shiftDate(calDate, 1); renderCalendar(el, store, store.getState()); });
    document.getElementById('cal-today')?.addEventListener('click', () => { calDate = today; renderCalendar(el, store, store.getState()); });
    document.getElementById('cal-date')?.addEventListener('change', (e) => {
      if (e.target.value) { calDate = e.target.value; renderCalendar(el, store, store.getState()); }
    });

    comp.bindSearchableSelects(el, (id, val) => {
      if (id === 'cal-dept') {
        calDeptId = val || 'All';
        renderCalendar(el, store, store.getState());
      } else if (id === 'cal-doc') {
        calDocId = val || 'All';
        renderCalendar(el, store, store.getState());
      }
    });

    el.querySelectorAll('.cal-appt-pill').forEach(btn => {
      btn.addEventListener('click', () => openAppointmentDetailsModal(store, store.getState(), btn.getAttribute('data-id')));
    });

    el.querySelectorAll('.cal-open-slot').forEach(btn => {
      btn.addEventListener('click', () => {
        const slotTime = btn.getAttribute('data-time');
        const selDoc = calDocId !== 'All' ? store.getStaff(calDocId) : null;
        openBookModal(store, store.getState(), {
          deptId: calDeptId !== 'All' ? calDeptId : (selDoc ? selDoc.departmentId : undefined),
          docId: calDocId !== 'All' ? calDocId : undefined,
          date: calDate,
          time: slotTime
        });
      });
    });
  }

  function renderList(el, store, state) {
    const canEdit = store.hasPermission('Appointments', 'edit');
    el.innerHTML = `
      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Appointment ID</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Department</th>
                <th>Date & Time</th>
                <th>Type</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.appointments.map(a => {
                const p = store.getPatient(a.patientId);
                const d = store.getStaff(a.doctorId);
                const dept = store.getDepartment(a.departmentId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${a.id}</td>
                    <td><strong>${p ? p.name : a.patientId}</strong></td>
                    <td>${d ? d.name : a.doctorId}</td>
                    <td>${dept ? dept.name : a.departmentId}</td>
                    <td class="text-mono" style="font-size:12px;">${a.date} ${a.time}</td>
                    <td>${a.type}</td>
                    <td>
                      <span class="badge ${a.status === 'Cancelled' ? 'badge-critical' : (a.status === 'Completed' ? 'badge-success' : 'badge-neutral')}">${a.status}</span>
                      ${a.rescheduleRequired && a.status !== 'Cancelled' ? '<span class="badge badge-warning" style="margin-left:4px;">Reschedule Needed</span>' : ''}
                    </td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${canEdit && a.status !== 'Cancelled' && a.status !== 'Completed' ? `
                        <button type="button" class="btn btn-secondary btn-sm btn-resched" data-id="${a.id}">Reschedule</button>
                        <button type="button" class="btn btn-outline-danger btn-sm btn-cancel-appt" data-id="${a.id}">Cancel</button>
                      ` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-resched').forEach(btn => {
      btn.addEventListener('click', () => openRescheduleModal(store, store.getState(), btn.getAttribute('data-id')));
    });

    el.querySelectorAll('.btn-cancel-appt').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        comp.confirmAction({
          title: 'Cancel Appointment',
          message: `Cancel appointment <strong>${id}</strong>?`,
          confirmLabel: 'Cancel Appointment',
          danger: true,
          onConfirm: () => {
            store.update(s => {
              const target = s.appointments.find(x => x.id === id);
              if (target) target.status = 'Cancelled';
              store.addAuditLog('Appointment Cancel', 'Appointments', 'Cancelled', `Cancelled appointment ${id}.`);
            });
            comp.showToast('Appointment cancelled.');
          }
        });
      });
    });
  }

  function renderWalkIn(el, store, state) {
    const today = window.MedoraData.dates.today;
    const walkIns = state.opdVisits.filter(v => v.visitType === 'Walk-in Visit' || v.isWalkIn || (v.token && v.token.startsWith('Q-')));
    let wkSearch = el.getAttribute('data-wk-search') || '';
    const filtered = walkIns.filter(v => {
      const p = store.getPatient(v.patientId);
      const q = wkSearch.toLowerCase();
      return !q || v.token.toLowerCase().includes(q) || (p && (p.name.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q)));
    });

    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:280px; max-width:340px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="wk-table-search" placeholder="Search walk-in patient, MRN or token..." value="${wkSearch}" />
        </div>
        ${store.hasPermission('Appointments', 'create') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-open-walkin-modal">${icons.get('plus')} Register Walk-in Patient</button>` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('appointments')}<span>Walk-in Patients (${filtered.length})</span></div>
          <span class="text-sub">Shared live queue with Reception & Doctor Portals</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Queue Token</th>
                <th>Patient Name</th>
                <th>Hospital MRN</th>
                <th>Department</th>
                <th>Assigned Doctor</th>
                <th>Arrival Time</th>
                <th>Queue Priority</th>
                <th>Visit Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(v => {
                const p = store.getPatient(v.patientId);
                const doc = store.getStaff(v.doctorId);
                const dept = store.getDepartment(v.departmentId);
                return `
                  <tr>
                    <td class="text-mono" style="font-weight:700;">${v.token}</td>
                    <td><strong>${p ? p.name : v.patientId}</strong></td>
                    <td class="text-mono" style="font-size:12px;">${p ? p.mrn : '—'}</td>
                    <td>${dept ? dept.name : v.departmentId}</td>
                    <td>${doc ? doc.name : v.doctorId}</td>
                    <td class="text-mono" style="font-size:12px;">${v.arrivalTime || v.date || today}</td>
                    <td><span class="badge ${v.queuePriority === 'Priority' ? 'badge-warning' : 'badge-neutral'}">${v.queuePriority || 'Normal'}</span></td>
                    <td><span class="badge ${v.visitStatus === 'Active' ? 'badge-mint' : 'badge-neutral'}">${v.visitStatus}</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-xs btn-wk-view" data-id="${v.id}">View Details</button>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center; padding:18px; color:var(--text-muted);">No walk-in patients found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('wk-table-search')?.addEventListener('input', (e) => {
      el.setAttribute('data-wk-search', e.target.value);
      renderWalkIn(el, store, store.getState());
      const sEl = document.getElementById('wk-table-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });

    document.getElementById('btn-open-walkin-modal')?.addEventListener('click', () => openWalkInModal(store, state));

    el.querySelectorAll('.btn-wk-view').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = state.opdVisits.find(x => x.id === btn.getAttribute('data-id'));
        if (!v) return;
        const p = store.getPatient(v.patientId);
        const doc = store.getStaff(v.doctorId);
        const dept = store.getDepartment(v.departmentId);
        comp.openModal({
          title: `Walk-in Visit Details — ${v.token}`,
          width: '520px',
          bodyHtml: `
            <div class="split-grid-2" style="font-size:12.5px; gap:12px;">
              <div><strong>Patient Name:</strong> ${p ? p.name : v.patientId}</div>
              <div><strong>Hospital MRN:</strong> <span class="text-mono">${p ? p.mrn : 'Not recorded'}</span></div>
              <div><strong>Department:</strong> ${dept ? dept.name : v.departmentId}</div>
              <div><strong>Assigned Doctor:</strong> ${doc ? doc.name : v.doctorId}</div>
              <div><strong>Arrival Time:</strong> ${v.arrivalTime || 'Not recorded'}</div>
              <div><strong>Queue Priority:</strong> ${v.queuePriority || 'Normal'}</div>
              <div><strong>Visit Reason:</strong> ${v.visitReason || v.visitType}</div>
              <div><strong>Status:</strong> ${v.visitStatus}</div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function openWalkInModal(store, state) {
    const today = window.MedoraData.dates.today;
    const nowTime = new Date().toTimeString().slice(0, 5);
    const activeDepts = state.departments.filter(d => d.status === 'Active');

    comp.openModal({
      title: 'Register Walk-in Patient',
      width: '620px',
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px;">
          <span style="font-size:12.5px; color:var(--text-secondary);">Unregistered patient? Complete intake first.</span>
          <a href="#/patient-management/register" onclick="window.MedoraComponents.closeModal()" class="btn btn-secondary btn-xs" style="text-decoration:none;">+ Register Patient First</a>
        </div>
        <form id="form-walkin-modal">
          <div class="form-group">
            <label class="form-label">Select Registered Patient <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'wk-pat',
              value: state.patients[0]?.id || '',
              placeholder: 'Search by name, MRN, Medora ID, or phone...',
              searchPlaceholder: 'Search patient name, MRN, Medora ID, phone...',
              options: state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, meta: p.medoraHealthId, searchText: `${p.name} ${p.mrn} ${p.medoraHealthId} ${p.phone || ''}` }))
            })}
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Target Department <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'wk-dept',
                value: activeDepts[0]?.id || '',
                placeholder: 'Select department...',
                searchPlaceholder: 'Search department...',
                options: activeDepts.map(d => ({ value: d.id, label: d.name, searchText: d.name }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Doctor <span class="required">*</span></label>
              <select class="form-control" id="wk-doc" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Arrival Time</label>
              <input type="time" class="form-control" id="wk-arrival" value="${nowTime}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Administrative Queue Priority <span class="required">*</span></label>
              <select class="form-control" id="wk-prio">
                <option value="Normal" selected>Normal</option>
                <option value="Priority">Priority (Elderly / Mobility)</option>
                <option value="Urgent Desk">Urgent Desk</option>
              </select>
              <div style="font-size:11px; color:var(--text-muted); margin-top:3px;">Administrative queue priority only — not clinical triage.</div>
            </div>
          </div>
          <div id="wk-doc-msg" style="font-size:12px; margin-bottom:8px;"></div>
          <div class="form-group">
            <label class="form-label">Visit Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="wk-reason" placeholder="e.g. Routine consultation, follow-up review" required />
          </div>
          <div class="form-group">
            <label style="display:flex; align-items:center; gap:7px; font-size:12.5px; cursor:pointer;">
              <input type="checkbox" id="wk-care-prog-cb" /> Care Program Walk-in Visit
            </label>
            <div id="wk-care-prog-wrap" style="display:none; margin-top:8px;">
              <select class="form-control" id="wk-care-prog">
                ${state.carePrograms.filter(cp => cp.status === 'Active').map(cp => `<option value="${cp.id}">${cp.name}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" id="btn-wk-submit">Generate Queue Token & Add to Live Queue</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay, (id) => {
          if (id === 'wk-dept') syncEligibleDoctors();
        });
        const docEl = document.getElementById('wk-doc');
        const msgEl = document.getElementById('wk-doc-msg');
        const subBtn = document.getElementById('btn-wk-submit');

        function syncEligibleDoctors() {
          const deptId = document.getElementById('wk-dept').value;
          const activeBranch = state.ui.activeBranchId;
          const eligible = state.staff.filter(s =>
            s.role === 'Doctor' &&
            s.status === 'Active' &&
            s.departmentId === deptId &&
            (!s.branchId || s.branchId === activeBranch || true) &&
            !store.isStaffOnLeaveOnDate(s.id, today) &&
            s.availability !== 'On Leave'
          );
          if (!eligible.length) {
            docEl.innerHTML = `<option value="">No eligible doctor available</option>`;
            msgEl.innerHTML = `<span style="color:var(--critical-text);">No eligible doctor is currently available in this department (on leave or unscheduled).</span>`;
            subBtn.disabled = true;
          } else {
            docEl.innerHTML = eligible.map(d => `<option value="${d.id}">${d.name} (${d.specialty || 'Doctor'})</option>`).join('');
            msgEl.innerHTML = `<span style="color:var(--mint-text);">${eligible.length} eligible doctor(s) available for walk-in intake.</span>`;
            subBtn.disabled = false;
          }
        }
        syncEligibleDoctors();

        document.getElementById('wk-care-prog-cb').addEventListener('change', (e) => {
          document.getElementById('wk-care-prog-wrap').style.display = e.target.checked ? 'block' : 'none';
        });

        document.getElementById('form-walkin-modal').addEventListener('submit', (e) => {
          e.preventDefault();
          const patId = document.getElementById('wk-pat').value;
          const deptId = document.getElementById('wk-dept').value;
          const docId = docEl.value;
          const reason = document.getElementById('wk-reason').value.trim();
          const doc = store.getStaff(docId);

          if (!patId || !docId || !reason) return;
          if (store.isStaffOnLeaveOnDate(docId, today) || (doc && doc.availability === 'On Leave')) {
            comp.showToast(`${doc ? doc.name : docId} is on leave and unavailable.`, 'error');
            return;
          }
          const dupQueue = state.opdVisits.some(v => v.patientId === patId && v.date === today && v.visitStatus === 'Active');
          if (dupQueue) {
            comp.showToast('Patient already has an active queue entry today.', 'warning');
            return;
          }
          const token = 'Q-' + (105 + state.opdVisits.length);
          const queuePriority = document.getElementById('wk-prio').value;
          comp.closeModal();
          store.update(s => {
            s.appointments.unshift({
              id: 'APT-' + Math.floor(6000 + Math.random() * 3000),
              patientId: patId, doctorId: docId, departmentId: deptId,
              type: 'Walk-in Visit', date: today, time: nowTime, status: 'Waiting',
              notes: reason, isWalkIn: true
            });
            s.opdVisits.unshift({
              id: 'OPD-' + Math.floor(400 + Math.random() * 500),
              patientId: patId, doctorId: docId, departmentId: deptId,
              visitType: 'Walk-in Visit', token, arrivalTime: nowTime,
              queuePriority,
              visitReason: reason,
              checkInStatus: 'Checked In', consultationStatus: 'Queued', billingStatus: 'Pending',
              visitStatus: 'Active', date: today, isWalkIn: true
            });
            store.addAuditLog('Walk-in Registration', 'Appointments', 'Created', `Registered walk-in (${token}) for ${patId} with ${doc ? doc.name : docId}.`);
          });
          comp.showToast(`Queue token ${token} generated and added to Live Queue.`);
        });
      }
    });
  }

  function renderQueue(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('clock')}<span>Live Outpatient Queue</span></div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Token</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Check-in</th>
                <th>Consultation Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.opdVisits.map(v => {
                const p = store.getPatient(v.patientId);
                const d = store.getStaff(v.doctorId);
                return `
                  <tr>
                    <td class="text-mono" style="font-weight:700;">${v.token}</td>
                    <td><strong>${p ? p.name : v.patientId}</strong></td>
                    <td>${d ? d.name : v.doctorId}</td>
                    <td><span class="badge ${v.checkInStatus === 'Checked In' ? 'badge-success' : 'badge-neutral'}">${v.checkInStatus}</span></td>
                    <td>${v.consultationStatus}</td>
                    <td style="text-align:right;">
                      ${v.checkInStatus !== 'Checked In' ? `<button type="button" class="btn btn-primary btn-sm btn-checkin-opd" data-id="${v.id}">Check In</button>` : '<span class="text-muted" style="font-size:12px;">In Queue</span>'}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-checkin-opd').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const v = s.opdVisits.find(x => x.id === id);
          if (v) { v.checkInStatus = 'Checked In'; v.consultationStatus = 'Queued'; v.visitStatus = 'Active'; }
        });
        comp.showToast('Patient checked in to queue.');
      });
    });
  }

  function openBookModal(store, state, prefill = {}) {
    const today = window.MedoraData.dates.today;
    const initDate = prefill.date || today;
    const activeDepts = state.departments.filter(d => d.status === 'Active');
    const consultTypes = (state.masterData['Consultation Types'] || [{ name: 'In-Person Consultation' }]).map(c => c.name);
    const apptTypes = (state.masterData['Appointment Types'] || [{ name: 'Standard Consultation' }]).map(t => t.name);

    comp.openModal({
      title: 'Book Appointment',
      width: '600px',
      bodyHtml: `
        <form id="form-book-appt">
          <div class="form-group">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <label class="form-label">Existing Patient <span class="required">*</span></label>
              <a href="#/patient-management/register" onclick="window.MedoraComponents.closeModal()" style="font-size:11.5px; color:var(--text-secondary);">+ Register New Patient</a>
            </div>
            ${comp.renderSearchableSelect({
              id: 'ba-pat',
              value: state.patients[0]?.id || '',
              placeholder: 'Select existing patient...',
              searchPlaceholder: 'Search name, MRN or Medora Health ID...',
              options: state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, meta: p.medoraHealthId, searchText: `${p.name} ${p.mrn} ${p.medoraHealthId} ${p.phone || ''}` }))
            })}
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="ba-dept" required>
                ${activeDepts.map(d => `<option value="${d.id}" ${prefill.deptId === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Doctor <span class="required">*</span></label>
              <select class="form-control" id="ba-doc" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Consultation Type</label>
              <select class="form-control" id="ba-ctype">
                ${consultTypes.map(t => `<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Appointment Type</label>
              <select class="form-control" id="ba-type">
                ${apptTypes.map(t => `<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Appointment Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="ba-date" value="${initDate}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Available Time Slot <span class="required">*</span></label>
              <select class="form-control" id="ba-time" required></select>
            </div>
          </div>
          <div id="ba-avail-msg" style="font-size:12px; margin-bottom:10px;"></div>
          <div class="form-group">
            <label class="form-label">Administrative Notes</label>
            <input type="text" class="form-control" id="ba-notes" placeholder="Optional intake or scheduling notes" />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm" id="btn-ba-confirm">Confirm Booking</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        const deptEl = document.getElementById('ba-dept');
        const docEl = document.getElementById('ba-doc');
        const dateEl = document.getElementById('ba-date');
        const timeEl = document.getElementById('ba-time');
        const msgEl = document.getElementById('ba-avail-msg');
        const submitBtn = document.getElementById('btn-ba-confirm');

        const syncDoctors = () => {
          const deptId = deptEl.value;
          const activeDocs = state.staff.filter(s => s.role === 'Doctor' && s.status !== 'Suspended');
          const matching = activeDocs.filter(s => s.departmentId === deptId);
          const pool = matching.length ? matching : activeDocs;
          if (!pool.length) {
            docEl.innerHTML = '<option value="">No active doctors available</option>';
          } else {
            docEl.innerHTML = pool.map(d => `<option value="${d.id}" ${prefill.docId === d.id ? 'selected' : ''}>${d.name} (${d.specialty || 'Doctor'})</option>`).join('');
          }
          syncSlots();
        };

        const syncSlots = () => {
          const docId = docEl.value;
          const date = dateEl.value;
          const sched = getDateScheduleInfo(store, state, date, docId);
          if (!docId || sched.isBlocked) {
            timeEl.innerHTML = '<option value="">No slots available</option>';
            msgEl.innerHTML = `<span style="color:var(--critical-text);">${!docId ? 'No active doctor selected.' : sched.blockReason}</span>`;
            submitBtn.disabled = true;
            return;
          }
          const booked = state.appointments.filter(a => a.doctorId === docId && a.date === date && a.status !== 'Cancelled').map(a => a.time);
          const openSlots = sched.slots.filter(t => !booked.includes(t));
          timeEl.innerHTML = openSlots.length
            ? openSlots.map(t => `<option value="${t}" ${prefill.time === t ? 'selected' : ''}>${formatAmPm(t)} (${t})</option>`).join('')
            : '<option value="">All slots booked</option>';
          if (!openSlots.length) {
            msgEl.innerHTML = `<span style="color:var(--warning-text);">All configured slots are booked for this date.</span>`;
            submitBtn.disabled = true;
          } else {
            msgEl.innerHTML = `<span style="color:var(--mint-text);">${openSlots.length} open slot(s) available.</span>`;
            submitBtn.disabled = false;
          }
        };

        deptEl.addEventListener('change', syncDoctors);
        docEl.addEventListener('change', syncSlots);
        dateEl.addEventListener('change', syncSlots);
        syncDoctors();

        document.getElementById('form-book-appt').addEventListener('submit', (e) => {
          e.preventDefault();
          const patId = document.getElementById('ba-pat').value;
          const docId = docEl.value;
          const date = dateEl.value;
          const time = timeEl.value;
          if (!patId || !docId || !date || !time) return;

          const dup = state.appointments.some(a => a.patientId === patId && a.doctorId === docId && a.date === date && a.time === time && a.status !== 'Cancelled');
          if (dup) {
            comp.showToast('Duplicate booking prevented for this patient and slot.', 'error');
            return;
          }

          const newId = 'APT-' + Math.floor(6000 + Math.random() * 3000);
          store.update(s => {
            s.appointments.unshift({
              id: newId,
              patientId: patId,
              doctorId: docId,
              departmentId: deptEl.value,
              consultationType: document.getElementById('ba-ctype').value,
              type: document.getElementById('ba-type').value,
              date, time, status: 'Scheduled',
              notes: document.getElementById('ba-notes').value.trim(),
              isWalkIn: false
            });
            store.addAuditLog('Appointment Booking', 'Appointments', 'Created', `Booked appointment ${newId} for ${date} ${time}.`);
          });
          comp.closeModal();
          comp.showToast(`Appointment ${newId} booked.`);
        });
      }
    });
  }

  return { render };
})();
