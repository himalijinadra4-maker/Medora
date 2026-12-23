/** Operational workspaces backed by the existing Imaging store. */
window.ImagingWorkflow = (() => {
  'use strict';

  const staffIds = [MedoraData.staffProfile.staffId, ...MedoraData.imagingTechnicians.map(item => item.id)];
  const equipmentIds = ['EQ-XR-01', 'EQ-CT-01', 'EQ-MR-01', 'EQ-US-01', 'EQ-MG-01', 'EQ-FL-01'];
  const categories = ['Previous Imaging Reports', 'Previous Imaging Studies', 'Relevant Clinical History',
    'Allergies', 'Relevant Laboratory Results', 'Relevant Clinical Notes'];
  const state = () => MedoraStore.getState();
  const esc = value => MedoraComponents.escapeHtml(value ?? '—');
  const badge = value => MedoraComponents.renderBadge(value);
  const staffName = value => (value || '').split('(')[0].trim();
  const button = (label, action) => `<button type="button" class="btn btn-secondary btn-sm" onclick="${action}">${esc(label)}</button>`;

  function visibleStudies() {
    if (!MedoraStore.isTechnician()) return state().studies;
    return state().studies.filter(study => staffName(study.technician) === MedoraStore.getStaffProfile().name);
  }

  function equipment() {
    return MedoraData.imagingRooms.map((room, index) => {
      const active = state().appointments.find(item => item.room === room && item.status === 'Examination In Progress');
      const next = state().appointments.filter(item => item.room === room &&
        item.date >= MedoraData.getRelDate(0) && ['Scheduled', 'Checked-In', 'Verified'].includes(item.status))
        .sort((a, b) => a.date.localeCompare(b.date) || new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time))[0];
      return { id: equipmentIds[index], room, modality: MedoraData.modalities[index], active, next,
        status: active ? 'In Use' : ['Maintenance', 'Unavailable'].includes(state().equipmentStatus?.[room])
          ? state().equipmentStatus[room] : next ? 'Reserved' : 'Available' };
    });
  }

  function isCompatibleRoom(room, modality) {
    return equipment().some(item => item.room === room && item.modality === (modality === 'Doppler' ? 'Ultrasound' : modality));
  }

  function table(container, title, description, columns, rows, actions = '', tabs = '') {
    container.innerHTML = `
      <div class="page-header"><div class="page-title-group"><h1 class="page-title">${esc(title)}</h1>
      <p class="page-subtitle">${esc(description)}</p></div>${actions}</div>
      ${tabs}
      <div class="card"><div class="table-responsive"><table class="table">
      <thead><tr>${columns.map(column => `<th>${esc(column)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('') ||
        `<tr><td colspan="${columns.length}">No matching records.</td></tr>`}</tbody></table></div></div>`;
  }

  function slotMinutes(value) {
    const [, hours, minutes, period] = /^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i.exec(value || '') || [];
    if (!hours) return Infinity;
    return ((period ? Number(hours) % 12 + (period.toUpperCase() === 'PM' ? 12 : 0) : Number(hours)) * 60) + Number(minutes);
  }

  function technicianAvailable(label, modality, date, time) {
    const tech = MedoraData.imagingTechnicians.find(item => item.name === staffName(label));
    const profile = MedoraData.staffProfile;
    const configured = tech || (staffName(label) === profile.name ? profile : null);
    if (!configured || (tech && !tech.modalities.includes(modality === 'Doppler' ? 'Ultrasound' : modality))) return false;
    const [start, end] = (configured.workingHours || '').split(/\s*[–—]\s*/).map(slotMinutes);
    const minutes = slotMinutes(time);
    if (Number.isFinite(start) && Number.isFinite(end) && (minutes < start || minutes >= end)) return false;
    return !['Offline', 'Unavailable', 'On Leave'].includes(configured.availability) &&
      !state().leaveRequests.some(item => item.staffId === (tech?.id || profile.staffId) &&
        item.status === 'Approved' && item.startDate <= date && item.endDate >= date);
  }

  function activeExaminations(technician) {
    return state().appointments.filter(item =>
      ['Scheduled', 'Checked-In', 'Verified', 'Examination In Progress'].includes(item.status) &&
      (!technician || (item.technicianId ? item.technicianId === technician.id : staffName(item.technician) === technician.name)));
  }

  function assignedToRadiologist(study, radiologist) {
    return study.assignedRadiologistId ? study.assignedRadiologistId === radiologist.id : study.radiologist === radiologist.name;
  }

  function isPendingReporting(study) {
    return ['Ready for Reporting', 'In Progress', 'Draft', 'Pending Verification'].includes(reportingStatus(study));
  }

  function sameTechnician(a, b) {
    if (a.technicianId && b.technicianId) return a.technicianId === b.technicianId;
    return Boolean(staffName(a.technician) && staffName(a.technician) === staffName(b.technician));
  }

  function examinationAction(item) {
    if (!item) return '';
    if (item.status === 'Scheduled' && !MedoraStore.isTechnician() && item.date === MedoraData.getRelDate(0)) {
      return button('Check In', `AppointmentsPage.checkIn('${item.id}')`);
    }
    if (item.status === 'Checked-In' || (item.status === 'Verified' && !canStartExamination(item))) {
      return button('Verify Patient', `AppointmentsPage.openVerifyPatientModal('${item.id}')`);
    }
    if (item.status === 'Verified') return button('Start Examination', `AppointmentsPage.startExamination('${item.id}')`);
    if (item.status === 'Examination In Progress') return button('Resume Examination', `AppointmentsPage.resumeExamination('${item.id}')`);
    return '';
  }

  function canStartExamination(appointment) {
    const verified = state().verifications[appointment.orderId];
    return appointment.status === 'Verified' && appointment.technician && verified?.status === 'Verified' &&
      verified.identityVerified && verified.orderConfirmed && verified.doctorOrderVerified && verified.examTypeVerified && verified.consentVerified &&
      verified.prepChecklist?.every(item => item.checked) &&
      MedoraStore.getPatientConsentState(appointment.patientId).isAuthorized;
  }

  function renderWorklist(container, params = {}) {
    const technician = staffRoster().find(item => item.group === 'technicians' && item.id === params.technicianId);
    const profile = MedoraStore.getStaffProfile();
    const ownScope = MedoraStore.isTechnician() ? { id: profile.staffId, name: profile.name } : null;
    const permitted = !params.technicianId || (technician && (!ownScope || ownScope.id === technician.id));
    const queue = permitted ? activeExaminations(technician || ownScope)
      .filter(item => technician || item.status !== 'Scheduled') : [];
    table(container, 'Technician Worklist', technician ? 'Active assignments for ' + technician.name : 'Checked-in examinations and technician assignments.',
      ['Appointment', 'Patient', 'Examination', 'Priority', 'Equipment', 'Technician', 'Status', 'Actions'],
      queue.sort((a, b) => Number(['STAT', 'Urgent'].includes(b.priority)) - Number(['STAT', 'Urgent'].includes(a.priority)))
        .map(item => [
          esc(item.id), esc(item.patientName), esc(item.examination), badge(item.priority), esc(item.room),
          esc(item.technician), badge(item.status),
          button('View Details', `AppointmentsPage.openDetailsModal('${item.id}')`) + examinationAction(item) +
          (!MedoraStore.isTechnician() && ['Scheduled', 'Checked-In', 'Verified'].includes(item.status)
            ? button('Assign Technician', `ImagingWorkflow.assignTechnician('${item.id}')`) : '')
        ]));
  }

  function selectRecord(title, label, records, selected, onSubmit, context = '', submitLabel = 'Save') {
    MedoraComponents.openModal({
      title,
      bodyHtml: `${context}<label class="form-label" for="workflow-selection">${esc(label)}</label>
        <select class="form-control" id="workflow-selection">
        ${records.map(record => `<option value="${esc(record.id)}" ${record.id === selected ? 'selected' : ''}>${esc(record.name)}</option>`).join('')}
        </select>`,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="workflow-save">${esc(submitLabel)}</button>`,
      onRender: overlay => {
        overlay.querySelector('#workflow-save').onclick = () => {
          if (onSubmit(overlay.querySelector('#workflow-selection').value) === false) return;
          MedoraComponents.closeModal();
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function audit(activity, recordId, module, details) {
    MedoraStore.addAuditLog({ category: 'User Activity', activity, recordId, module, details });
    MedoraStore.saveState();
  }

  function assignTechnician(id) {
    if (MedoraStore.isTechnician()) return;
    const appointment = state().appointments.find(item => item.id === id);
    if (!appointment || !['Scheduled', 'Checked-In', 'Verified'].includes(appointment.status)) return;
    const records = MedoraData.technicians.map((name, index) => ({ name, id: staffIds[index] })).filter(record =>
      technicianAvailable(record.name, appointment.modality, appointment.date, appointment.time) &&
      !activeExaminations().some(item => item !== appointment && staffName(item.technician) === staffName(record.name) &&
        (item.status === 'Examination In Progress' || (item.date === appointment.date && slotMinutes(item.time) === slotMinutes(appointment.time)))));
    if (!records.length) return MedoraComponents.showToast('No eligible technician is available for this appointment.', 'warning');
    const assigned = appointment.technicianId || records.find(record => staffName(record.name) === staffName(appointment.technician))?.id;
    selectRecord('Assign Technician', 'Imaging Technician', records, assigned, selected => {
      const technician = records.find(record => record.id === selected);
      if (!technician) return false;
      const conflict = state().appointments.some(item => item !== appointment &&
        staffName(item.technician) === staffName(technician.name) &&
        (item.status === 'Examination In Progress' || (item.date === appointment.date &&
          item.time === appointment.time && ['Scheduled', 'Checked-In', 'Verified'].includes(item.status))));
      if (conflict) {
        MedoraComponents.showToast('The technician already has an examination in this slot.', 'warning');
        return false;
      }
      appointment.technician = technician.name;
      appointment.technicianId = technician.id;
      const study = state().studies.find(item => item.orderId === appointment.orderId);
      if (study) study.technician = staffName(technician.name);
      audit('Technician Assigned', id, 'Technician Worklist', technician.name);
      MedoraStore.addNotification({ type: 'Appointment', title: 'Technician assigned', message: `${id} · ${technician.name}`, route: 'technician-worklist' });
    }, `<p>${esc(appointment.patientName)} · ${esc(appointment.id)}<br>${esc(appointment.examination)} · ${esc(appointment.room)}</p>`, 'Save Assignment');
  }

  function renderEquipment(container) {
    table(container, 'Equipment Management', 'Configured rooms and their current operational status.',
      ['Equipment ID', 'Room', 'Modality', 'Facility', 'Status', 'Active Examination', 'Next Reservation', 'Actions'],
      equipment().map(item => [esc(item.id), esc(item.room), esc(item.modality), esc(MedoraData.facilities[0].name), badge(item.status),
        esc(item.active?.id), esc(item.next ? item.next.date + ' ' + item.next.time : '—'), !item.active && !MedoraStore.isTechnician()
          ? button('Update Availability', `ImagingWorkflow.changeEquipment('${item.id}')`) : '']));
  }

  function changeEquipment(id) {
    const item = equipment().find(record => record.id === id);
    if (!item || item.active || MedoraStore.isTechnician()) return;

    MedoraComponents.openModal({
      title: 'Update Equipment Availability',
      bodyHtml: `<p><strong>${esc(item.modality)}</strong> · ${esc(item.id)}<br>Imaging room · ${esc(item.room)}</p>
        <label class="form-label" for="equipment-availability">Availability</label>
        <select class="form-control" id="equipment-availability">
          ${[['Available','Available'],['Maintenance','Under Maintenance'],['Unavailable','Out of Service']].map(([value,label]) =>
            `<option value="${value}" ${item.status === value ? 'selected' : ''}>${label}</option>`).join('')}
        </select>
        <div id="equipment-downtime">
          <label class="form-label" for="equipment-reason">Reason</label>
          <textarea class="form-control" id="equipment-reason">${esc(state().equipmentDowntime?.[item.room]?.reason || '')}</textarea>
          <label class="form-label" for="equipment-expected">Expected Availability (optional)</label>
          <input class="form-control" type="datetime-local" id="equipment-expected" value="${esc(state().equipmentDowntime?.[item.room]?.expected || '')}">
        </div>`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="equipment-save">Save</button>',
      onRender: overlay => {
        const status = overlay.querySelector('#equipment-availability');
        const sync = () => { overlay.querySelector('#equipment-downtime').hidden = status.value === 'Available'; };
        status.onchange = sync;
        sync();
        overlay.querySelector('#equipment-save').onclick = () => {
          if (equipment().find(record => record.id === id)?.active) return;
          const reason = overlay.querySelector('#equipment-reason').value.trim();
          const expected = overlay.querySelector('#equipment-expected').value;
          if (status.value !== 'Available' && !reason) return MedoraComponents.showToast('Enter a downtime reason.', 'warning');
          state().equipmentStatus ||= {};
          state().equipmentDowntime ||= {};
          state().equipmentStatus[item.room] = status.value;
          if (status.value === 'Available') delete state().equipmentDowntime[item.room];
          else state().equipmentDowntime[item.room] = { reason, expected };
          audit('Equipment Availability Updated', id, 'Equipment Management', [status.value, reason, expected].filter(Boolean).join(' · '));
          MedoraComponents.closeModal();
          MedoraRouter.handleRouteChange();
        };
      }
    });

  }


  function staffRoster() {
    const profile = MedoraData.staffProfile;
    const facility = MedoraData.facilities.find(item => item.id === profile.facilityId)?.name;
    return [
      { id: profile.staffId, name: profile.name, group: 'coordinators', role: 'Imaging Coordinator',
        specialization: profile.designation, hours: profile.workingHours, availability: profile.availability,
        registration: profile.registrationNumber, facility, department: profile.department },
      ...MedoraData.imagingTechnicians.map(record => ({
        ...record, group: 'technicians', role: 'Imaging Technician', hours: record.workingHours,
        facility, department: profile.department
      })),
      ...MedoraData.radiologists.map(record => ({
        id: record.id, name: record.name, group: 'radiologists', role: 'Radiologist',
        specialization: record.role, registration: record.reg, hours: record.workingHours,
        availability: record.availability, facility, department: profile.department
      }))
    ];
  }

  function staffAssignments(staff) {
    if (staff.group === 'technicians') return activeExaminations(staff);
    if (staff.group === 'radiologists') return state().studies.filter(study => assignedToRadiologist(study, staff));
    return state().imagingOrders.filter(order => order.coordinatorId === staff.id &&
      !['Completed', 'Cancelled'].includes(order.orderStatus));
  }

  function renderStaff(container, params = {}) {
    const tabs = [['coordinators', 'Coordinators'], ['technicians', 'Technicians'], ['radiologists', 'Radiologists']];
    const group = tabs.some(([id]) => id === params.tab) ? params.tab : 'coordinators';
    const roster = staffRoster().filter(item => item.group === group);
    const availabilityOptions = [...new Set(roster.map(item => item.availability || 'Not recorded'))].sort();
    const isRadiologist = group === 'radiologists';
    const columns = [isRadiologist ? 'Radiologist ID' : 'Staff ID', 'Staff Name', 'Professional Role / Specialization',
      'Assigned Modality', 'Working Hours', 'Availability',
      ...(isRadiologist ? ['Assigned Studies', 'Pending Reporting Workload'] : ['Current Workload']),
      ...(group === 'coordinators' ? ['Assigned Facility'] : []), 'Actions'];
    container.innerHTML = `
      <div class="page-header"><div class="page-title-group">
        <h1 class="page-title">Staff Management</h1>
        <p class="page-subtitle">View the Imaging roster and current assignments.</p>
      </div></div>
      <div class="tabs-header" role="group" aria-label="Staff groups">
        ${tabs.map(([id, label]) => `<button type="button" class="tab-btn ${group === id ? 'active' : ''}"
          aria-pressed="${group === id}" onclick="MedoraRouter.navigate('staff-management?tab=${id}')">${label}</button>`).join('')}
      </div>
      <div class="filter-bar staff-filters">
        <div class="search-input-wrapper">
          <span class="search-icon" aria-hidden="true">${MedoraComponents.getIcon('search')}</span>
          <input type="search" id="staff-search" class="form-control" placeholder="Search staff by name or ID" aria-label="Search staff">
        </div>
        <select id="staff-availability" class="form-control" aria-label="Filter by availability">
          <option value="">All availability</option>
          ${availabilityOptions.map(value => `<option value="${esc(value)}">${esc(value)}</option>`).join('')}
        </select>
      </div>
      <div class="card staff-table-card"><div class="table-responsive"><table class="table">
        <thead><tr>${columns.map(column => `<th scope="col">${esc(column)}</th>`).join('')}</tr></thead>
        <tbody id="staff-rows">${staffRows(roster, columns.length)}</tbody>
      </table></div></div>`;

    const search = container.querySelector('#staff-search');
    const availability = container.querySelector('#staff-availability');
    const rows = container.querySelector('#staff-rows');
    if (!search || !availability || !rows) return;
    const filter = () => {
      const query = search.value.trim().toLowerCase();
      rows.innerHTML = staffRows(roster.filter(staff =>
        (!availability.value || (staff.availability || 'Not recorded') === availability.value) &&
        [staff.id, staff.name, staff.role, staff.specialization, ...(staff.modalities || [])]
          .some(value => value?.toLowerCase().includes(query))), columns.length);
    };
    search.addEventListener('input', filter);
    availability.addEventListener('change', filter);
  }

  function staffRows(roster, columnCount) {
    return roster.map(staff => {
      const assignments = staffAssignments(staff);
      const isRadiologist = staff.group === 'radiologists';
      const isCoordinator = staff.group === 'coordinators';
      const pending = isRadiologist ? assignments.filter(isPendingReporting).length : 0;
      const actions = button('View Details', `ImagingWorkflow.viewStaffDetails('${staff.id}')`) +
        (isRadiologist ? button('View Assigned Studies', `MedoraRouter.navigate('radiologist-coordination?radiologistId=${staff.id}')`) :
          isCoordinator ? '' : button('Open Worklist', `MedoraRouter.navigate('technician-worklist?technicianId=${staff.id}')`));
      return `<tr><td class="text-mono">${esc(staff.id)}</td><td class="semibold">${esc(staff.name)}</td>
        <td>${esc(staff.role)}${staff.specialization ? `<div class="text-sub">${esc(staff.specialization)}</div>` : ''}</td>
        <td>${esc(staff.modalities?.join(', ') || '—')}</td><td>${esc(staff.hours || 'Not recorded')}</td>
        <td><span class="badge badge-neutral">${esc(staff.availability || 'Not recorded')}</span></td>
        <td>${isCoordinator && !assignments.length ? '—' : assignments.length}</td>
        ${isRadiologist ? `<td>${pending}</td>` : ''}
        ${isCoordinator ? `<td>${esc(staff.facility)}</td>` : ''}
        <td><div class="table-actions staff-actions">${actions}</div></td></tr>`;
    }).join('') || `<tr><td colspan="${columnCount}">No staff match your filters.</td></tr>`;
  }

  function viewStaffDetails(id) {
    if (!MedoraStore.isAuthenticated() || MedoraStore.isTechnician()) return;
    const staff = staffRoster().find(item => item.id === id);
    if (!staff) return;
    const assignments = staffAssignments(staff);
    const details = [
      ['Staff ID', staff.id], ['Professional role', staff.role], ['Specialization', staff.specialization],
      ['Professional registration', staff.registration], ['Assigned facility', staff.facility], ['Department', staff.department],
      ['Authorized modalities', staff.modalities?.join(', ')], ['Working hours', staff.hours], ['Availability', staff.availability]
    ];
    MedoraComponents.openModal({
      title: staff.name,
      size: 'lg',
      bodyHtml: `<dl class="form-grid staff-details">
        ${details.map(([label, value]) => `<div><dt class="form-label">${esc(label)}</dt>
          <dd>${esc(value || 'Not recorded')}</dd></div>`).join('')}
        </dl><h3 class="card-title">Current assignments</h3>
        ${assignments.length ? `<ul class="staff-assignment-list">${assignments.map(record =>
          `<li><span class="text-mono">${esc(record.id)}</span> · ${esc(record.examination)} ·
          ${esc(staff.group === 'radiologists' ? reportingStatus(record) : record.status || record.orderStatus)}</li>`).join('')}</ul>` :
          '<p class="text-sub">No current assignments recorded.</p>'}`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>'
    });
  }

  function transferStatus(study) {
    if (study.pacsTransferStatus) return study.pacsTransferStatus;
    if (study.studyStatus === 'Completed Scan' && ['Verified Report', 'Awaiting Verification'].includes(study.reportStatus) &&
      study.files?.length) return 'Transferred';
    return 'Pending';
  }

  function reportingStatus(study) {
    if (transferStatus(study) !== 'Transferred') return 'Not Ready';
    return study.externalReportingStatus || ({
      'Verified Report': 'Final', 'Awaiting Verification': 'Pending Verification',
      'Pending Report': 'Ready for Reporting', 'Not Started': 'Ready for Reporting'
    }[study.reportStatus] || study.reportStatus);
  }

  function renderCoordination(container, params = {}) {
    const radiologist = MedoraData.radiologists.find(item => item.id === params.radiologistId);
    const studies = visibleStudies().filter(study =>
      (!params.radiologistId || (radiologist && assignedToRadiologist(study, radiologist))) &&
      (params.studyId ? study.id === params.studyId :
      (radiologist || study.studyStatus === 'Completed Scan') &&
      (params.tab !== 'awaiting-verification' || study.reportStatus === 'Awaiting Verification') &&
      (params.tab !== 'verified' || study.reportStatus === 'Verified Report') &&
      (params.tab !== 'pending-reports' || isPendingReporting(study))));
    const filters = [['All Studies', ''], ['Pending Reports', 'pending-reports'],
      ['Awaiting Verification', 'awaiting-verification'], ['Final Reports', 'verified']];
    table(container, 'Radiologist Coordination', radiologist ? 'Assigned studies for ' + radiologist.name : 'Track study transfer, assignment, and reporting status.',
      ['Study ID', 'Patient / MRN', 'Order', 'Examination', 'Priority', 'Completed', 'Radiologist', 'PACS', 'Reporting Status', 'Report ID', 'Actions'],
      studies.map(study => {
        const transfer = transferStatus(study);
        const consent = MedoraStore.getPatientConsentState(study.patientId);
        const report = reportingStatus(study);
        const order = state().imagingOrders.find(item => item.id === study.orderId);
        const appointment = state().appointments.find(item => item.orderId === study.orderId && item.examCompletedTime);
        return [esc(study.id), esc(study.patientName + ' · ' + study.mrn), esc(study.orderId),
          esc(study.examination + ' · ' + study.modality), badge(order?.priority || 'Routine'), esc(study.studyStatus === 'Completed Scan' ? appointment?.examCompletedTime || study.examDate : '—'),
          esc(MedoraData.radiologists.find(item => item.id === study.assignedRadiologistId)?.name || study.radiologist || 'Unassigned'), badge(transfer), badge(report), esc(consent.isAuthorized && transfer === 'Transferred' ? study.reportId : '—'),
          (report === 'Final' && consent.isAuthorized && !MedoraStore.isTechnician() && study.reportId
            ? button('View Final Report', `ImagingWorkflow.viewFinalReport('${study.id}')`) : '') +
          (study.studyStatus === 'Completed Scan' && consent.isAuthorized
            ? button('Review Transfer', `ImagingWorkflow.openTransfer('${study.id}')`) : '') +
          (transfer === 'Transferred' && !['Awaiting Verification', 'Verified Report'].includes(study.reportStatus) && !MedoraStore.isTechnician()
            ? button('Assign Radiologist', `ImagingWorkflow.assignRadiologist('${study.id}')`) : '')];
      }), '', `<div class="tabs-header">${filters.map(([label, tab]) => {
        const query = new URLSearchParams();
        if (tab) query.set('tab', tab);
        if (radiologist) query.set('radiologistId', radiologist.id);
        return `<button type="button" class="tab-btn ${(params.tab || '') === tab ? 'active' : ''}"
          onclick="MedoraRouter.navigate('radiologist-coordination?${query}')">${label}</button>`;
      }).join('')}</div>`);
  }


  function orderLifecycle(order) {
    if (order.orderStatus === 'Cancelled') return 'Cancelled';
    const appointments = state().appointments.filter(item => item.orderId === order.id && item.status !== 'Cancelled');
    const appointment = appointments.find(item => item.id === order.appointmentId) || appointments[0];
    const study = state().studies.find(item => item.orderId === order.id);
    if (study && reportingStatus(study) === 'Final') return 'Final Report';
    if (study && isPendingReporting(study)) return reportingStatus(study) === 'Ready for Reporting' ? 'Ready for Reporting' : 'Reporting';
    if (order.orderStatus === 'Completed' || study?.studyStatus === 'Completed Scan') return 'Scan Completed';
    if (order.orderStatus === 'In Progress' || appointment?.status === 'Examination In Progress') return 'In Progress';
    if (['Checked-In', 'Verified'].includes(appointment?.status)) return 'Patient Arrived';
    if (['Scheduled', 'Awaiting Scan'].includes(order.orderStatus)) return 'Scheduled';
    if (order.receivedAt) return 'Received';
    return authorization(order) === 'Authorized' ? 'Authorized' : 'Ordered';
  }

  function viewFinalReport(id) {
    const study = visibleStudies().find(item => item.id === id);
    if (!MedoraStore.isAuthenticated() || MedoraStore.isTechnician() || !study?.reportId ||
      reportingStatus(study) !== 'Final' || !MedoraStore.getPatientConsentState(study.patientId).isAuthorized) return;
    const order = state().imagingOrders.find(item => item.id === study.orderId);
    audit('Finalized Report Viewed', study.reportId, 'Radiologist Coordination', study.id);
    MedoraComponents.openModal({
      title: 'Finalized Imaging Report · ' + study.reportId,
      bodyHtml: `<p>${esc(study.patientName)} · ${esc(study.mrn)} · ${esc(study.examination)}</p>
        <p>Study ${esc(study.id)} · Order ${esc(study.orderId)} · Treating doctor ${esc(order?.orderingDoctor)}</p>
        <p>Verified by ${esc(study.verifiedBy || study.radiologist)} · ${esc(study.verifiedDate)}</p>
        <h3 class="card-title">Findings</h3><p>${esc(study.findings || 'Report content unavailable.')}</p>
        <h3 class="card-title">Impression</h3><p>${esc(study.impression || 'Report content unavailable.')}</p>`,
      footerHtml: '<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>'
    });
  }

  function assignRadiologist(id) {
    const study = visibleStudies().find(item => item.id === id);
    if (!study || MedoraStore.isTechnician() || transferStatus(study) !== 'Transferred' ||
      ['Awaiting Verification', 'Verified Report'].includes(study.reportStatus)) return;
    const assigned = MedoraData.radiologists.find(item => assignedToRadiologist(study, item));
    selectRecord('Assign Radiologist', 'Radiologist', MedoraData.radiologists, assigned?.id, selected => {
      const radiologist = MedoraData.radiologists.find(item => item.id === selected);
      if (!radiologist) return false;
      study.assignedRadiologistId = radiologist.id;
      study.radiologist = radiologist.name;
      study.handoffAt = new Date().toISOString();
      audit('Study Handoff Recorded', study.id, 'Radiologist Coordination', radiologist.id);
    });
  }

  function recordTransfer(id, quality, successful) {
    const study = visibleStudies().find(item => item.id === id);
    if (!study || study.studyStatus !== 'Completed Scan' || !study.files?.length ||
      transferStatus(study) === 'Transferred' || !MedoraStore.getPatientConsentState(study.patientId).isAuthorized) return false;
    study.imageQualityStatus = quality ? 'Passed' : 'Needs Review';
    study.pacsTransferStatus = !quality ? 'Pending' : successful ? 'Transferred' : 'Failed';
    if (study.pacsTransferStatus === 'Transferred') {
      study.pacsReference = `PACS-${study.id}`;
      study.pacsTransferredAt = new Date().toISOString();
      if (!study.reportId) study.reportStatus = 'Not Started';
    }
    audit('Demo PACS Transfer Updated', id, 'Scan Management', `${study.imageQualityStatus} · ${study.pacsTransferStatus}`);
    MedoraStore.addNotification({ type: 'Imaging Update', title: `PACS ${study.pacsTransferStatus}`, message: id,
      route: `radiologist-coordination?studyId=${id}` });
    return true;
  }

  function openTransfer(id) {
    const study = visibleStudies().find(item => item.id === id);
    if (!study || study.studyStatus !== 'Completed Scan' || !MedoraStore.getPatientConsentState(study.patientId).isAuthorized) return;
    const transferred = transferStatus(study) === 'Transferred';
    const qualityRecorded = study.imageQualityStatus === 'Passed' && Boolean(study.imageQualityReviewedAt);
    MedoraComponents.openModal({
      title: 'Image Quality and PACS Transfer',
      bodyHtml: `<p>Study ${esc(id)} · ${study.files?.length || 0} attached files</p>
        <p>Status ${badge(transferStatus(study))} · Reference ${esc(study.pacsReference || (transferred ? 'PACS-' + id : '—'))}</p>
        ${transferred ? '' : `<label><input type="checkbox" id="quality-confirm" ${study.imageQualityStatus === 'Passed' ? 'checked' : ''}> Image quality reviewed and passed</label>
        <label class="form-label" for="quality-notes">Image Quality Notes</label>
<textarea class="form-control" id="quality-notes">${esc(study.imageQualityNotes || "")}</textarea>
<label class="form-label" for="pacs-outcome">Demo transfer result</label>
        <select class="form-control" id="pacs-outcome"><option value="success">Successful transfer</option><option value="failed">Failed transfer</option></select>`}`,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${transferred ? '' : `<button class="btn btn-secondary" id="quality-save">Record Quality Review</button>
          <button class="btn btn-primary" id="pacs-save" ${qualityRecorded ? '' : 'disabled'}>Record PACS Result</button>`}`,
      onRender: overlay => {
        const save = overlay.querySelector('#pacs-save');

          const notes = overlay.querySelector('#quality-notes');
          const quality = overlay.querySelector('#quality-confirm');
          const saveQuality = overlay.querySelector('#quality-save');
          if (saveQuality) saveQuality.onclick = () => {
            if (!study.files?.length) return MedoraComponents.showToast('Attach acquired images before reviewing quality.', 'warning');
            study.imageQualityStatus = quality.checked ? 'Passed' : 'Needs Review';
            study.imageQualityNotes = notes.value.trim();
            study.imageQualityReviewedAt = new Date().toISOString();
            study.imageQualityReviewedBy = MedoraStore.getStaffProfile().staffId;
            audit('Image Quality Reviewed', id, 'Scan Management', study.imageQualityStatus);
            MedoraComponents.closeModal();
            openTransfer(id);
          };

        if (save) save.onclick = () => {
          if (!qualityRecorded || !quality.checked || !recordTransfer(id, true, overlay.querySelector('#pacs-outcome').value === 'success')) {
            MedoraComponents.showToast('Attach acquired images before recording the transfer.', 'warning');
            return;
          }
          MedoraComponents.closeModal();
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function renderAccessRequests(container, params) {
    const statuses = ['All', 'Pending', 'Approved', 'Rejected', 'Expired', 'Revoked'];
    const requests = state().clinicalAccessRequests.filter(record =>
      !MedoraStore.isTechnician() || record.requestedBy === MedoraStore.getStaffProfile().staffId);
    const statusOf = record => record.status === 'Approved' && MedoraStore.isConsentExpired(record) ? 'Expired' : record.status;
    table(container, 'Consent Management', 'Clinical access requests and decision history.',
      ['Reference', 'Patient', 'Encounter', 'Order', 'Requested By', 'Scope', 'Categories', 'Status', 'Requested', 'Expires'],
      requests.filter(record => !params.status || params.status === 'All' || statusOf(record) === params.status).map(record => [
        esc(record.id), esc(state().patients.find(patient => patient.id === record.patientId)?.name), esc(record.encounterId),
        esc(record.orderId), esc(record.requestedBy), esc(record.scope), esc(record.categories.join(', ')),
        badge(statusOf(record)), esc(record.requestedAt), esc(record.expiresAt)
      ]), `<div class="table-actions">
      ${button('Patient Consent', "MedoraRouter.navigate('consent-management?tab=all')")}
      ${statuses.map(status => button(status, `MedoraRouter.navigate('consent-management?tab=access-requests&status=${status}')`)).join('')}
      ${button('Request Clinical Access', 'ImagingWorkflow.requestClinicalAccess()')}</div>`);
  }

  function requestClinicalAccess(orderId, patientId) {
    if (!MedoraStore.isAuthenticated()) return;
    const staff = MedoraStore.getStaffProfile();
    const allowedOrders = state().imagingOrders.filter(order => order.encounterId &&
      (!MedoraStore.isTechnician() || state().appointments.some(appointment => appointment.orderId === order.id &&
        staffName(appointment.technician) === staff.name &&
        !['Cancelled', 'Checked-Out'].includes(appointment.status))));
    const patients = state().patients.filter(patient => allowedOrders.some(order => order.patientId === patient.id));
    const order = allowedOrders.find(item => item.id === orderId);
    if (orderId && !order) return;
    const patientValue = patient => `${patient.name} · ${patient.mrn}`;
    const selected = patients.find(patient => patient.id === (order?.patientId || patientId));
    MedoraComponents.openModal({
      title: 'Request Clinical Access',
      bodyHtml: `<form id="clinical-access-form">
        <label class="form-label" for="access-patient">Search and Select Patient</label>
        <input class="form-control" id="access-patient" list="access-patients" required value="${esc(selected ? patientValue(selected) : '')}" ${order ? 'readonly' : ''}>
        <datalist id="access-patients">${patients.map(patient => `<option value="${esc(patientValue(patient))}"></option>`).join('')}</datalist>
        <label class="form-label" for="access-order">Imaging Order and Related Encounter</label>
        <select class="form-control" id="access-order" required ${order ? 'disabled' : ''}></select>
        <label class="form-label" for="access-task">Access Scope · Linked Imaging Procedure</label>
        <input class="form-control" id="access-task" readonly>
        <fieldset><legend class="form-label">Required Data Categories</legend>
        ${categories.map(category => `<label class="form-label"><input type="checkbox" name="category" value="${esc(category)}"> ${esc(category)}</label>`).join('')}</fieldset>
        <label class="form-label" for="access-reason">Clinical Justification</label>
        <textarea class="form-control" id="access-reason" required rows="3"></textarea>
        <label class="form-label" for="access-duration">Requested Duration (hours)</label>
        <input class="form-control" id="access-duration" type="number" min="1" step="1" required>
        <p>Requested by ${esc(staff.name)} · ${esc(staff.staffId)}</p>
      </form>`,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="submit" form="clinical-access-form" class="btn btn-primary">Submit Access Request</button>`,
      onRender: overlay => {
        const patientInput = overlay.querySelector('#access-patient');
        const orderSelect = overlay.querySelector('#access-order');
        const selectedOrder = () => allowedOrders.find(item => item.id === orderSelect.value);
        const syncTask = () => { overlay.querySelector('#access-task').value = selectedOrder()?.examination || ''; };
        const syncOrders = () => {
          const patient = patients.find(item => patientValue(item) === patientInput.value);
          orderSelect.innerHTML = '<option value="">Select linked order</option>' +
            allowedOrders.filter(item => item.patientId === patient?.id).map(item =>
              `<option value="${esc(item.id)}">${esc(item.id)} · ${esc(item.encounterId)} · ${esc(item.examination)}</option>`).join('');
          if (order) orderSelect.value = order.id;
          syncTask();
        };
        patientInput.oninput = syncOrders;
        orderSelect.onchange = syncTask;
        syncOrders();
        overlay.querySelector('form').onsubmit = event => {
          event.preventDefault();
          const selected = selectedOrder();
          const requestedCategories = [...overlay.querySelectorAll('[name="category"]:checked')].map(input => input.value);
          const justification = overlay.querySelector('#access-reason').value.trim();
          if (!selected || !requestedCategories.length || !justification) {
            return MedoraComponents.showToast('Select an order, at least one category, and enter a justification.', 'warning');
          }
          if (state().clinicalAccessRequests.some(record => record.orderId === selected.id &&
            record.requestedBy === staff.staffId && record.status === 'Pending' &&
            requestedCategories.every(category => record.categories.includes(category)))) {
            return MedoraComponents.showToast('A pending request already covers these categories.', 'warning');
          }
          const request = {
            id: 'ACCESS-' + crypto.randomUUID(), patientId: selected.patientId, encounterId: selected.encounterId,
            orderId: selected.id, task: selected.examination, requestedBy: staff.staffId, department: staff.department,
            scope: 'Linked Imaging Procedure', categories: requestedCategories, justification,
            requestedHours: Number(overlay.querySelector('#access-duration').value),
            status: 'Pending', requestedAt: new Date().toISOString()
          };
          state().clinicalAccessRequests.unshift(request);
          audit('Clinical Access Requested', request.id, 'Consent Management', selected.id);
          MedoraStore.addNotification({ type: 'Consent', title: 'Clinical access request pending',
            message: selected.id, route: 'consent-management?tab=access-requests&status=Pending' });
          MedoraComponents.closeModal();
          MedoraRouter.navigate('consent-management?tab=access-requests&status=Pending');
        };
      }
    });
  }
  function authorization(order) {
    return order.authorizationRequired ? order.authorizationStatus || 'Pending' : 'Not Required';
  }

  function canSchedule(order) {
    return Boolean(order && ['Not Required', 'Authorized'].includes(authorization(order)) &&
      (order.verificationStatus === 'Verified' || order.appointmentId) &&
      !['Cancelled', 'Completed', 'In Progress'].includes(order.orderStatus));
  }

  function receiveOrder(id) {
    const order = state().imagingOrders.find(item => item.id === id);
    if (!order || MedoraStore.isTechnician() || order.receivedAt || order.orderStatus !== 'Pending Request' ||
      authorization(order) === 'Pending' || authorization(order) === 'Rejected') return;
    order.receivedAt = new Date().toISOString();
    order.receivedBy = MedoraStore.getStaffProfile().staffId;
    audit('Order Received', id, 'Imaging Orders', order.receivedBy);
    MedoraRouter.handleRouteChange();
  }

  function verifyOrder(id) {
    const order = state().imagingOrders.find(item => item.id === id);
    if (!order?.receivedAt || MedoraStore.isTechnician() || order.verificationStatus === 'Verified' ||
      !['Not Required', 'Authorized'].includes(authorization(order))) return;
    const checks = ['Patient and encounter match', 'Clinical request and referring doctor confirmed',
      'Examination and required authorization confirmed', 'Preparation instructions reviewed'];
    MedoraComponents.openModal({
      title: 'Verify Imaging Order',
      bodyHtml: `<p>${esc(order.id)} · ${esc(order.patientName)} · ${esc(order.encounterId)}</p>
        <p>${esc(order.examination)} · ${esc(order.orderingDoctor)} · ${esc(authorization(order))}</p>
        <p>${esc(order.preparationInstructions)}</p>
        ${checks.map(check => `<label class="form-label"><input type="checkbox" name="order-verification"> ${esc(check)}</label>`).join('')}
        <label class="form-label" for="order-verification-notes">Verification Notes</label>
        <textarea class="form-control" id="order-verification-notes"></textarea>`,
      footerHtml: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        ${button('Request Clarification', `ImagingOrdersPage.openClarifyModal('${id}')`)}
        <button class="btn btn-primary" id="verify-order-save">Verify Order</button>`,
      onRender: overlay => {
        overlay.querySelector('#verify-order-save').onclick = () => {
          if (overlay.querySelectorAll('[name="order-verification"]:checked').length !== checks.length) {
            return MedoraComponents.showToast('Complete all order verification checks.', 'warning');
          }
          order.verificationStatus = 'Verified';
          order.verifiedAt = new Date().toISOString();
          order.verifiedBy = MedoraStore.getStaffProfile().staffId;
          order.verificationNotes = overlay.querySelector('#order-verification-notes').value.trim();
          audit('Order Verified', id, 'Imaging Orders', order.verifiedBy);
          MedoraComponents.closeModal();
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }
  return { examinationAction, sameTechnician, orderLifecycle, viewFinalReport, slotMinutes, technicianAvailable, canStartExamination, isCompatibleRoom, reportingStatus, transferStatus, authorization, canSchedule, receiveOrder, verifyOrder, requestClinicalAccess, renderAccessRequests, visibleStudies, equipment, renderWorklist, renderEquipment, renderStaff, renderCoordination,
    viewStaffDetails, assignTechnician, changeEquipment, assignRadiologist, openTransfer, recordTransfer, categories };
})();


