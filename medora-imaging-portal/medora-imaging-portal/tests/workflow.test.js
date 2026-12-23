'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function loadPortal() {
  const storage = () => {
    const entries = new Map();
    return { getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value), removeItem: key => entries.delete(key) };
  };
  const content = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const document = { addEventListener() {}, querySelectorAll: () => [], getElementById: id => id === 'page-content' ? content : null };
  const app = vm.createContext({ URLSearchParams, document, location: { hash: '' }, addEventListener() {},
    crypto: require('node:crypto').webcrypto, localStorage: storage(), sessionStorage: storage() });
  app.window = app;
  for (const [, file] of read('index.html').matchAll(/<script src="([^"?]+)/g)) {
    vm.runInContext(read(file), app, { filename: file });
  }
  let modal;
  Object.assign(app.MedoraComponents, { openModal: options => { modal = options; }, closeModal() {}, showToast() {} });
  return { app, content, store: app.MedoraStore, workflow: app.ImagingWorkflow, getModal: () => modal };
}

function submitModal(modal, submitSelector, controls, queryAll = () => []) {
  const submit = {};
  modal.onRender({ querySelector: selector => selector === submitSelector ? submit : controls[selector],
    querySelectorAll: queryAll });
  submit.onclick();
}

test('Order receipt, verification, and cancellation preserve order and patient references', () => {
  const { app, store, workflow, getModal } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const order = state.imagingOrders.find(item => item.id === 'IMG-ORD-2026-110');
  assert.equal(workflow.canSchedule(order), false);
  workflow.receiveOrder(order.id);
  assert.ok(order.receivedAt);
  workflow.verifyOrder(order.id);
  const verify = checked => submitModal(getModal(), '#verify-order-save',
    { '#order-verification-notes': { value: 'Reviewed' } }, () => Array(checked).fill({}));
  verify(0);
  assert.equal(workflow.canSchedule(order), false);
  verify(4);
  assert.equal(workflow.canSchedule(order), true);
  const appointment = state.appointments.find(item => item.id === 'IMG-APT-303');
  const scheduledOrder = state.imagingOrders.find(item => item.id === appointment.orderId);
  app.AppointmentsPage.openRescheduleModal(appointment.id);
  const date = app.MedoraData.getRelDate(2);
  submitModal(getModal(), '#btn-save-resched', {
    '#resched-date': { value: date }, '#resched-time': { value: '09:30 AM' }, '#resched-room': { value: 'MRI Suite 1' }
  });
  assert.equal(appointment.date, date);
  assert.equal(appointment.patientId, scheduledOrder.patientId);
  app.AppointmentsPage.openCancelModal(appointment.id);
  submitModal(getModal(), '#btn-confirm-cancel-apt', { '#cancel-apt-reason': { value: 'Patient rescheduling' } });
  assert.equal(appointment.status, 'Cancelled');
  assert.equal(scheduledOrder.appointmentId, null);
  assert.equal(workflow.canSchedule(scheduledOrder), true);
});

test('Nurse requests require upstream authorization when indicated', () => {
  const { store, workflow } = loadPortal();
  store.setAuthenticated(true);
  const orders = store.getState().imagingOrders;
  const blocked = orders.find(order => order.id === 'IMG-ORD-2026-N01');
  const permitted = orders.find(order => order.id === 'IMG-ORD-2026-N02');
  workflow.receiveOrder(blocked.id);
  workflow.receiveOrder(permitted.id);
  assert.equal(blocked.receivedAt, undefined);
  assert.equal(workflow.canSchedule(blocked), false);
  assert.ok(permitted.receivedAt);
  assert.equal(permitted.requestingNurseId, blocked.requestingNurseId);
});

test('Image quality and failed PACS transfer gate handoff, including retry', () => {
  const { app, store, workflow, getModal } = loadPortal();
  store.setAuthenticated(true);
  const study = store.getState().studies.find(record => record.id === 'STD-2026-403');
  // Reset the completed, fictional acquisition to a pre-transfer state.
  study.pacsTransferStatus = 'Pending';
  delete study.pacsReference;
  assert.equal(workflow.recordTransfer(study.id, false, true), true);
  assert.equal(workflow.transferStatus(study), 'Pending');
  assert.equal(workflow.recordTransfer(study.id, true, false), true);
  assert.equal(workflow.reportingStatus(study), 'Not Ready');
  assert.equal(study.pacsReference, undefined);
  assert.equal(workflow.recordTransfer(study.id, true, true), true);
  assert.equal(workflow.reportingStatus(study), 'Ready for Reporting');
  workflow.assignRadiologist(study.id);
  submitModal(getModal(), '#workflow-save', { '#workflow-selection': { value: 'RAD-01' } });
  assert.equal(study.assignedRadiologistId, 'RAD-01');
  assert.ok(study.handoffAt);
  assert.equal(study.id, 'STD-2026-403');
  assert.equal(workflow.recordTransfer(study.id, true, false), false);
  const saved = JSON.parse(app.localStorage.getItem('medora_imaging_portal_state_v2'));
  assert.equal(saved.studies.find(record => record.id === study.id).pacsReference, study.pacsReference);
  assert.ok(saved.auditLogs.some(log => log.activity === 'Study Handoff Recorded'));
  assert.ok(saved.notifications.some(item => item.title === 'PACS Failed'));
});

test('Clinical access is scoped to approved records and expires', () => {
  const { store } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const order = state.imagingOrders.find(item => item.id === 'IMG-ORD-2026-110');
  const category = 'Relevant Clinical History';
  const request = { patientId: order.patientId, orderId: order.id, encounterId: order.encounterId, task: order.examination,
    requestedBy: state.staffProfile.staffId, department: state.staffProfile.department, categories: [category], status: 'Pending' };
  state.clinicalAccessRequests.push(request);
  assert.equal(store.hasClinicalAccess(order, category), false);
  Object.assign(request, { status: 'Approved', approvedBy: state.staffProfile.staffId, approvedAt: '2026-12-04', expiresAt: '2099-01-01' });
  assert.equal(store.hasClinicalAccess(order, category), false);
  request.approvedBy = 'PATIENT-PORTAL-DEMO';
  assert.equal(store.hasClinicalAccess(order, category), true);
  assert.equal(store.hasClinicalAccess(order, 'Allergies'), false);
  assert.equal(store.hasClinicalAccess({ ...order, encounterId: 'different' }, category), false);
  request.status = 'Revoked';
  assert.equal(store.hasClinicalAccess(order, category), false);
  request.status = 'Approved';
  request.expiresAt = '2000-01-01';
  assert.equal(store.hasClinicalAccess(order, category), false);
});

test('Authentication gate, technician scope, and operational screens render', () => {
  const { app, content, store, workflow, getModal } = loadPortal();
  app.MedoraRouter.handleRouteChange();
  assert.equal(content.innerHTML, '');
  store.setAuthenticated(true);
  store.updateStaffProfile({ operationalRole: 'Imaging Technician', name: 'Abena Boateng' });
  assert.ok(workflow.visibleStudies().every(study => study.technician === 'Abena Boateng'));
  assert.equal(workflow.recordTransfer('STD-2026-403', true, true), false);
  store.updateStaffProfile({ operationalRole: 'Imaging Coordinator', name: 'Daniel Mensah' });
  const pages = [
    ['DashboardPage', 'Imaging Overview'], ['ImagingOrdersPage', 'Imaging Orders'], ['AppointmentsPage', 'Check-in &amp; Preparation'],
    ['ImagingReportsPage', 'Scan Management'], ['MessagesAlertsPage', 'Messages & Alerts'], ['ReportsPage', 'Reports'],
    ['CriticalFindingsPage', 'Critical Findings'], ['ConsentManagementPage', 'Consent Management'], ['SupportPage', 'Help'],
    ['SettingsPage', 'Settings'], ['BillingStatusPage', 'Billing'], ['MedoraProfilePage', 'Profile']
  ];
  for (const [page, heading] of pages) {
    app[page].render(content);
    assert.ok(content.innerHTML.includes(heading), page);
  }
  for (const [fn, heading] of [['renderEquipment', 'Equipment Management'], ['renderStaff', 'Staff Management'],
    ['renderCoordination', 'Radiologist Coordination'], ['renderWorklist', 'Technician Worklist'],
    ['renderAccessRequests', 'Consent Management']]) {
    workflow[fn](content, {});
    assert.ok(content.innerHTML.includes(heading), fn);
  }
  app.ConsentManagementPage.viewConsent('CON-IMG-701');
  assert.ok(getModal().bodyHtml.includes('ENC-IPD-2026-101'));
  app.AppointmentsPage.render(content, { tab: 'calendar' });
  assert.ok(content.innerHTML.includes('Calendar'));
});

test('Handoff snapshot keeps linked identities and matches the demo seed', () => {
  const { app, workflow } = loadPortal();
  const data = JSON.parse(read('data/imaging-shared-data.json'));
  for (const study of data.imagingStudies) {
    const order = data.imagingOrders.find(record => record.id === study.imagingOrderId);
    const patient = data.patients.find(record => record.id === study.patientId);
    const original = app.MedoraData.studies.find(record => record.id === study.studyId);
    assert.equal(order.patientId, study.patientId);
    assert.equal(order.encounterId, study.encounterId);
    assert.equal(patient.mrn, study.mrn);
    assert.equal(workflow.reportingStatus(original), study.reportingStatus);
    assert.equal(Boolean(study.pacsReference), study.imageAvailability);
    for (const id of study.consentIds) assert.ok(data.consentRecords.some(record => record.id === id));
  }
});

test('Verified doctor order can be scheduled, checked in, prepared, scanned, and linked to billing', () => {
  const { app, content, store, workflow, getModal } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const order = state.imagingOrders.find(item => item.id === 'IMG-ORD-2026-110');
  workflow.receiveOrder(order.id);
  workflow.verifyOrder(order.id);
  submitModal(getModal(), '#verify-order-save', { '#order-verification-notes': { value: 'Reviewed' } }, () => Array(4).fill({}));
  app.AppointmentsPage.openScheduleModal(order.id, { room: 'Ultrasound Room 2', time: '03:30 PM', tech: 'Kofi Osei (Sonographer)' });
  const schedule = {
    '#sched-order': { value: order.id }, '#sched-room': { value: 'Ultrasound Room 2',
      options: [{ value: 'Ultrasound Room 2' }], selectedOptions: [{ value: 'Ultrasound Room 2' }] },
    '#sched-tech': { value: 'Kofi Osei (Sonographer)' }, '#sched-date': { value: app.MedoraData.today },
    '#sched-time': { value: '03:30 PM' }, '#sched-notes': { value: '' }, '#sched-conflict-error': { style: {} }
  };
  for (const id of ['patient', 'pat-meta', 'doctor', 'exam', 'modality-prio', 'indication']) schedule['#sched-' + id] = {};
  submitModal(getModal(), '#btn-confirm-schedule', schedule);
  const appointment = state.appointments.find(item => item.id === order.appointmentId);
  assert.equal(appointment.patientId, order.patientId);
  const action = (label, container = content) => {
    const row = [...container.innerHTML.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)]
      .find(match => match[1].includes(appointment.id));
    const button = [...(row?.[1] || '').matchAll(/<button[^>]*onclick="([^"]+)"[^>]*>([^<]+)<\/button>/g)]
      .find(match => match[2].trim() === label);
    assert.ok(button, label + ' is missing for ' + appointment.status);
    return () => vm.runInContext(button[1], app);
  };
  app.AppointmentsPage.render(content, { tab: 'today', date: appointment.date });
  ['View Details', 'Reschedule', 'Cancel'].forEach(label => action(label));
  action('Check In')();
  assert.equal(appointment.status, 'Checked-In');
  action('Verify Patient')();
  assert.ok(getModal().bodyHtml.includes('Procedure Consent'));
  const checks = Object.fromEntries(['identity', 'request', 'doctor', 'exam', 'consent', 'contrast-allergy'].map(key => ['#pv-' + key, { checked: true }]));
  checks['#pv-pregnancy'] = { value: 'Negative' };
  checks['#pv-notes'] = { value: 'Prepared according to the linked order' };
  const checklist = [0, 1].map(index => ({ checked: true, getAttribute: () => String(index) }));
  submitModal(getModal(), '#btn-confirm-pv', checks, () => checklist);
  assert.equal(appointment.status, 'Verified');
  assert.equal(appointment.queueStatus, 'Ready for Scan');
  const start = action('Start Examination');
  app.AppointmentsPage.render(content, { tab: 'verification' });
  action('Start Examination');
  app.AppointmentsPage.render(content, { tab: 'queue' });
  action('Start Examination');
  workflow.renderWorklist(content);
  action('Start Examination');
  const occupied = { id: 'test-occupied-room', status: 'Examination In Progress', room: appointment.room, technician: 'Different technician' };
  state.appointments.push(occupied);
  start();
  assert.equal(appointment.status, 'Verified');
  state.appointments.pop();
  const verification = state.verifications[order.id];
  verification.consentVerified = false;
  start();
  assert.equal(appointment.status, 'Verified');
  verification.consentVerified = true;
  start();
  start();
  const study = state.studies.find(item => item.orderId === order.id);
  assert.equal(study.studyStatus, 'In Progress');
  assert.equal(study.patientId, order.patientId);
  study.files.push({ name: 'demo-image.png', fileType: 'PNG' });
  study.examNotes = 'Notes saved before resuming';
  app.AppointmentsPage.render(content, { tab: 'today' });
  action('Resume Examination')();
  workflow.renderWorklist(content);
  action('Resume Examination')();
  assert.equal(state.studies.filter(item => item.orderId === order.id).length, 1);
  assert.equal(study.files[0].name, 'demo-image.png');
  assert.equal(study.examNotes, 'Notes saved before resuming');
  const completeButton = {};
  content.querySelector = selector => selector === '#btn-complete-exam' ? completeButton : null;
  app.ImagingReportsPage.render(content, { studyId: study.id });
  for (const label of ['Examination Workspace', 'Upload Imaging Files', 'Uploaded Imaging Files', 'Record Examination Notes', 'Complete Examination']) {
    assert.ok(content.innerHTML.includes(label), label);
  }
  completeButton.onclick();
  submitModal(getModal(), '#btn-confirm-complete-exam', {
    '#comp-date': { value: app.MedoraData.today }, '#comp-time': { value: '04:00 PM' },
    '#comp-notes': { value: 'Acquisition complete' }, '#comp-notify-doc': { checked: false }
  });
  assert.equal(study.studyStatus, 'Completed Scan');
  assert.equal(appointment.status, 'Examination Completed');
  assert.equal(order.orderStatus, 'Completed');
  assert.equal(appointment.queueStatus, 'Completed');
  assert.equal(workflow.equipment().find(item => item.room === appointment.room).active, undefined);
  assert.equal(workflow.reportingStatus(study), 'Not Ready');
  assert.ok(state.billingRecords.some(item => item.orderId === order.id));
});

test('Submitting clinical access creates a linked pending request, notification, and audit entry', () => {
  const { app, store, workflow, getModal } = loadPortal();
  store.setAuthenticated(true);
  const order = store.getState().imagingOrders.find(item => item.id === 'IMG-ORD-2026-110');
  workflow.requestClinicalAccess(order.id);
  const form = {};
  const fields = {
    '#access-patient': { value: order.patientName + ' · ' + order.mrn },
    '#access-order': { value: '' }, '#access-task': { value: '' },
    '#access-reason': { value: 'Review previous study before acquisition' },
    '#access-duration': { value: '4' }, form
  };
  getModal().onRender({
    querySelector: key => fields[key],
    querySelectorAll: () => [{ value: 'Previous Imaging Studies' }]
  });
  form.onsubmit({ preventDefault() {} });
  const state = store.getState();
  const request = state.clinicalAccessRequests[0];
  assert.equal(request.orderId, order.id);
  assert.equal(request.encounterId, order.encounterId);
  assert.equal(request.status, 'Pending');
  assert.equal(workflow.visibleStudies().some(study => study.orderId === order.id), false);
  assert.equal(store.hasClinicalAccess(order, 'Previous Imaging Studies'), false);
  assert.ok(state.notifications.some(item => item.title === 'Clinical access request pending'));
  assert.ok(state.auditLogs.some(entry => entry.recordId === request.id));
  assert.equal(app.location.hash, '#consent-management?tab=access-requests&status=Pending');
});

test('Staff workloads and destination filters follow linked assignments', () => {
  const { app, content, store, workflow, getModal } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const row = (id, html = content.innerHTML) => [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
    .find(match => match[1].includes('>' + id + '<'))?.[1];
  const cells = html => [...html.matchAll(/<td(?:\s[^>]*)?>([\s\S]*?)<\/td>/g)].map(match => match[1]);

  workflow.renderStaff(content);
  assert.equal(cells(row('IMG-2026-018'))[6], '—');
  workflow.viewStaffDetails('IMG-2026-018');
  assert.match(getModal().bodyHtml, /RAD-GH-2019-0412/);
  assert.match(getModal().bodyHtml, /No current assignments recorded/);

  for (const [id, name] of [['IMG-2026-019', 'Abena Boateng'], ['IMG-2026-020', 'Kofi Osei']]) {
    const assigned = state.appointments.filter(item => item.technician?.startsWith(name) &&
      ['Scheduled', 'Checked-In', 'Verified', 'Examination In Progress'].includes(item.status));
    workflow.renderStaff(content, { tab: 'technicians' });
    assert.equal(cells(row(id))[6], String(assigned.length));
    workflow.renderWorklist(content, { technicianId: id });
    assert.equal([...content.innerHTML.matchAll(/<td>(IMG-APT-[^<]+)/g)].length, assigned.length);
    assigned.forEach(item => assert.ok(content.innerHTML.includes(item.id)));
  }

  const appointment = state.appointments.find(item => item.status === 'Scheduled');
  const previousTechnician = appointment.technician;
  appointment.time = '03:10 PM';
  appointment.modality = 'Ultrasound';
  state.appointments.filter(item => item.technician?.startsWith('Kofi Osei') &&
    item.status === 'Examination In Progress').forEach(item => { item.status = 'Examination Completed'; });
  workflow.renderStaff(content, { tab: 'technicians' });
  const kofiBefore = Number(cells(row('IMG-2026-020'))[6]);
  workflow.assignTechnician(appointment.id);
  submitModal(getModal(), '#workflow-save', { '#workflow-selection': { value: 'IMG-2026-020' } });
  workflow.renderStaff(content, { tab: 'technicians' });
  assert.equal(Number(cells(row('IMG-2026-020'))[6]), kofiBefore + (previousTechnician.startsWith('Kofi Osei') ? 0 : 1));

  const seed = JSON.parse(read('data/imaging-shared-data.json'));
  assert.equal(JSON.stringify(app.MedoraData.radiologists), JSON.stringify(seed.radiologists));
  const validateRadiologist = id => {
    const name = seed.radiologists.find(item => item.id === id).name;
    const assigned = state.studies.filter(study => study.assignedRadiologistId ?
      study.assignedRadiologistId === id : study.radiologist === name);
    const pending = assigned.filter(study => ['Ready for Reporting', 'In Progress', 'Draft', 'Pending Verification']
      .includes(workflow.reportingStatus(study)));
    workflow.renderStaff(content, { tab: 'radiologists' });
    assert.deepEqual(cells(row(id)).slice(6, 8), [String(assigned.length), String(pending.length)]);
    workflow.renderCoordination(content, { radiologistId: id });
    const shown = [...content.innerHTML.matchAll(/<td>(STD-[^<]+)/g)].map(match => match[1]);
    assert.deepEqual(shown.sort(), Array.from(assigned, item => item.id).sort());
  };
  validateRadiologist('RAD-01');
  validateRadiologist('RAD-02');
  workflow.assignRadiologist('STD-2026-403');
  submitModal(getModal(), '#workflow-save', { '#workflow-selection': { value: 'RAD-01' } });
  validateRadiologist('RAD-01');
  validateRadiologist('RAD-02');
});

test('Targeted audit keeps nine cards, distinct arrival views, and one active CT fixture', () => {
  const { app, content, store } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const activeCt = state.appointments.filter(item => item.room === 'CT Suite A' && item.status === 'Examination In Progress');
  assert.deepEqual(Array.from(activeCt, item => item.id), ['IMG-APT-301']);
  app.DashboardPage.render(content);
  assert.equal((content.innerHTML.match(/class="stat-card/g) || []).length, 9);
  assert.match(content.innerHTML, /Today's Imaging Activity/);
  assert.doesNotMatch(content.innerHTML, /Today's Imaging Orders/);

  app.location.hash = '#appointments';
  app.MedoraRouter.handleRouteChange();
  app.AppointmentsPage.render(content, { tab: 'today' });
  assert.deepEqual(Array.from(content.innerHTML.matchAll(/data-atab="([^"]+)"/g), m => m[1]), ['today','upcoming','arrival','walkins','verification','queue','history','calendar']);
  app.AppointmentsPage.render(content, { tab: 'calendar' });
  assert.match(content.innerHTML, /Filter calendar by imaging room/);
  assert.match(content.innerHTML, /data-calendar-step="-7"/);
  assert.equal((content.innerHTML.match(/scope="col"/g) || []).length, 8);

  app.location.hash = '#check-in-preparation';
  app.MedoraRouter.handleRouteChange();
  app.AppointmentsPage.render(content, { tab: 'arrival' });
  assert.deepEqual(Array.from(content.innerHTML.matchAll(/data-atab="([^"]+)"/g), m => m[1]), ['today','upcoming','arrival','walkins','verification','queue','history','calendar']);
  assert.match(content.innerHTML, /Schedule Imaging Appointment/);
  assert.ok(state.appointments.some(item => item.id === 'IMG-APT-314' && item.status === 'Cancelled'));
  assert.ok(state.appointments.filter(item => item.date === state.imagingDemoBusinessDate && item.status === 'Checked-In').length >= 3);
  app.ImagingOrdersPage.render(content, { tab: 'pending' });
  assert.equal((content.innerHTML.match(/data-otab=/g) || []).length, 5);
  assert.match(content.innerHTML, /Pending Authorization/);
  assert.doesNotMatch(content.innerHTML, /<th>Encounter<\/th>/);
});

test('Approved leave blocks future assignment while a pending request preserves eligibility', () => {
  const { app, store, workflow } = loadPortal();
  const date = app.MedoraData.getRelDate(1);
  const leave = { staffId: 'IMG-2026-020', status: 'Pending', startDate: date, endDate: date };
  store.getState().leaveRequests.push(leave);
  const technician = 'Kofi Osei (Sonographer)';
  assert.equal(workflow.technicianAvailable(technician, 'Ultrasound', date, '11:00 AM'), true);
  assert.equal(workflow.technicianAvailable(technician, 'CT Scan', date, '11:00 AM'), false);
  leave.status = 'Approved';
  assert.equal(workflow.technicianAvailable(technician, 'Ultrasound', date, '11:00 AM'), false);
});

test('Only a finalized transferred report with patient authorization opens read-only', () => {
  const { workflow, store, getModal } = loadPortal();
  store.setAuthenticated(true);
  workflow.viewFinalReport('STD-2026-404');
  assert.equal(getModal(), undefined);
  workflow.viewFinalReport('STD-2026-405');
  assert.match(getModal().title, /RPT-2026-501/);
  assert.match(getModal().bodyHtml, /IMG-ORD-2026-105/);
  assert.doesNotMatch(getModal().bodyHtml, /<input|<textarea|<form/);
});

test('Scheduling filters existing patients, eligible orders, rooms and available staff', () => {
  const { app, store, getModal } = loadPortal();
  store.setAuthenticated(true);
  const state = store.getState();
  const fields = Object.fromEntries(['patient','order','room','tech','date','time','notes','conflict-error','pat-meta','doctor','exam','modality-prio','indication','existing-actions','view-existing','reschedule-existing','review-orders']
    .map(name => ['#sched-' + name, { value: '', style: {} }]));
  const confirm = {};
  fields['#btn-confirm-schedule'] = confirm;
  fields['#sched-date'].value = app.MedoraData.getRelDate(3);
  app.AppointmentsPage.openScheduleModal();
  getModal().onRender({ querySelector: selector => fields[selector] });
  const field = name => fields['#sched-' + name];
  const choose = (name, value) => { field(name).value = value; field(name).onchange(); };
  const marcus = state.patients.find(patient => patient.name === 'Marcus Vance');
  choose('patient', marcus.id);
  assert.equal(field('pat-meta').value, marcus.id + ' · ' + marcus.mrn);
  assert.match(field('conflict-error').textContent, /^No unscheduled imaging orders available for this patient\./);
  assert.match(field('exam').value, /CT Pulmonary Angiography/);
  assert.ok(field('order').disabled);
  assert.equal(field('existing-actions').style.display, 'flex');
  assert.equal(field('view-existing').style.display, '');
  assert.ok(confirm.disabled);

  // Model independently verified CT and ultrasound orders in this isolated test store.
  const ct = state.imagingOrders.find(order => order.id === 'IMG-ORD-2026-101');
  for (const item of state.appointments.filter(item => item.orderId === ct.id)) item.status = 'Cancelled';
  Object.assign(ct, { orderStatus: 'Pending Request', verificationStatus: 'Verified' });
  const ultrasound = state.imagingOrders.find(order => order.id === 'IMG-ORD-2026-110');
  ultrasound.verificationStatus = 'Verified';
  choose('patient', marcus.id);
  assert.equal(field('order').value, ct.id);
  assert.match(field('order').innerHTML, /IMG-ORD-2026-101/);
  assert.doesNotMatch(field('order').innerHTML, /IMG-ORD-2026-110/);
  assert.equal(field('doctor').value, ct.orderingDoctor);
  assert.equal(field('exam').value, ct.examination);
  assert.match(field('room').innerHTML, /CT Suite A/);
  assert.doesNotMatch(field('room').innerHTML, /X-Ray Suite/);
  choose('room', 'CT Suite A');
  assert.match(field('tech').innerHTML, /Abena Boateng/);
  assert.doesNotMatch(field('tech').innerHTML, /Kofi Osei/);

  const alternate = { ...ultrasound, id: 'TEST-ALTERNATE-ORDER' };
  state.imagingOrders.push(alternate);
  choose('patient', ultrasound.patientId);
  assert.equal(field('order').value, '');
  assert.match(field('order').innerHTML, /IMG-ORD-2026-110/);
  assert.match(field('order').innerHTML, /TEST-ALTERNATE-ORDER/);
  assert.equal(field('doctor').value, '');
  assert.equal(confirm.disabled, true);
  choose('order', ultrasound.id);
  assert.equal(field('order').value, ultrasound.id);
  assert.equal(field('room').value, '');
  assert.equal(field('time').value, '');
  assert.equal(field('tech').value, '');
  assert.match(field('room').innerHTML, /Ultrasound Room 2/);
  assert.doesNotMatch(field('room').innerHTML, /CT Suite A/);
  const date = field('date').value;
  state.appointments.push({ id: 'TEST-ROOM-BOOKING', date, time: '02:30 PM', room: 'Ultrasound Room 2', status: 'Scheduled' });
  state.appointments.push({ id: 'TEST-TECH-BOOKING', date, time: '01:30 PM', room: 'Other room', technician: 'Kofi Osei', status: 'Scheduled' });
  choose('room', 'Ultrasound Room 2');
  assert.doesNotMatch(field('time').innerHTML, /02:30 PM/);
  choose('tech', 'Kofi Osei (Sonographer)');
  assert.doesNotMatch(field('time').innerHTML, /01:30 PM/);
  choose('time', '03:30 PM');
  assert.equal(confirm.disabled, false);
  confirm.onclick();
  const booking = state.appointments.find(item => item.id === ultrasound.appointmentId);
  assert.equal(booking.patientId, ultrasound.patientId);
  assert.equal(booking.status, 'Scheduled');
  assert.equal(booking.checkInStatus, 'Upcoming');
  assert.match(app.location.hash, /tab=upcoming/);
  confirm.onclick();
  assert.equal(state.appointments.filter(item => item.orderId === ultrasound.id).length, 1);
});

test('Walk-in form opens in the shared modal, outside the appointment list', () => {
  const { app, content, store, getModal } = loadPortal();
  store.setAuthenticated(true);
  const addWalkin = {};
  content.querySelector = selector => selector === '#add-imaging-walkin' ? addWalkin : null;
  app.AppointmentsPage.render(content, { tab: 'walkins' });
  assert.doesNotMatch(content.innerHTML, /id="walkin-registration-form"/);
  addWalkin.onclick();
  const modal = getModal();
  assert.equal(modal.title, 'Walk-in Imaging Patient Registration');
  assert.match(modal.bodyHtml, /<form id="walkin-registration-form">/);
  assert.match(modal.footerHtml, /type="submit" form="walkin-registration-form"/);
  const form = {};
  modal.onRender({ querySelector: selector => selector === '#walkin-registration-form' ? form : null });
  assert.equal(typeof form.onsubmit, 'function');
});
