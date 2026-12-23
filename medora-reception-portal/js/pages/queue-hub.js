/**
 * MEDORA RECEPTION PORTAL — QUEUE & CHECK-IN HUB
 * Unified primary tab navigation containing:
 * 1. Live Queue (real-time lounge waiting queue & now serving banner)
 * 2. Walk-in Registration (priority triage, walk-in records, token issuance)
 * 3. Check-in (arrival verification, checklist authentication, token assignment)
 * 4. Check-out (post-consultation departure, billing clearance, visit finalization)
 * 5. Queue History (completed visits historical audit, search, date filters)
 */

window.MedoraQueueHubPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container, activeTab = 'queue') {
    const store = window.MedoraStore;
    const queueList = store.getFacilityQueue();
    const walkins = store.getFacilityWalkins ? store.getFacilityWalkins() : [];
    const appts = store.getFacilityAppointments();
    const queueHistoryList = store.getFacilityQueueHistory ? store.getFacilityQueueHistory() : [];
    const patients = store.getState().patients;

    const todayDate = new Date().toISOString().split('T')[0];
    const todayAppts = appts.filter(a => a.date === todayDate);

    const waitingCount = queueList.filter(q => q.status === 'Waiting').length;
    const awaitingCheckin = todayAppts.filter(a => a.status === 'Scheduled' || a.status === 'Confirmed' || a.status === 'Pending Verification');
    const checkedInPatients = todayAppts.filter(a => a.status === 'Checked-in' || a.status === 'In Consultation');
    const readyCheckoutPatients = todayAppts.filter(a => a.status === 'Consultation Finished' || a.status === 'In Consultation');
    const completedVisits = todayAppts.filter(a => a.status === 'Completed Visit' || a.status === 'Completed');

    const tabMapping = {
      'queue': 'queue',
      'live': 'queue',
      'live-queue': 'queue',
      'walkins': 'walkins',
      'walk-in': 'walkins',
      'walkin': 'walkins',
      'checkin': 'checkin',
      'check-in': 'checkin',
      'checkout': 'checkout',
      'check-out': 'checkout',
      'history': 'history',
      'queue-history': 'history',
      // Internal tab direct routing
      'awaiting': 'checkin',
      'awaiting-checkin': 'checkin',
      'checkedin': 'checkin',
      'checked-in': 'checkin',
      'ready-checkout': 'checkin',
      'ready-for-checkout': 'checkin',
      'completed': 'checkin',
      'completed-visits': 'checkin'
    };

    let currentTab = tabMapping[activeTab] || 'queue';
    let checkinSubtab = 'awaiting';
    if (activeTab === 'checkedin' || activeTab === 'checked-in') {
      checkinSubtab = 'checkedin';
    } else if (activeTab === 'ready-checkout' || activeTab === 'ready-for-checkout') {
      checkinSubtab = 'ready-checkout';
    } else if (activeTab === 'completed' || activeTab === 'completed-visits') {
      checkinSubtab = 'completed';
    } else if (activeTab === 'awaiting' || activeTab === 'awaiting-checkin') {
      checkinSubtab = 'awaiting';
    }

    // Local filters
    let queueDeptFilter = 'All';
    let queueDoctorFilter = 'All';
    let queuePriorityFilter = 'All';
    let walkinSearchQuery = '';
    let historySearchQuery = '';
    let historyDateFilter = 'All';
    let historyDeptFilter = 'All';

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Queue & Check-in Hub</h1>
            <p class="page-subtitle">Live patient queues, walk-in registration, arrival check-in and outpatient departure coordination.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-secondary" id="hub-btn-generate-token">
              ${icons.get('queue')} Generate Token
            </button>
            <button class="btn btn-secondary" id="hub-btn-walkin-modal">
              ${icons.get('plus')} New Walk-in
            </button>
            <button class="btn btn-primary" id="hub-btn-call-next">
              ${icons.get('phone') || icons.get('bell')} Call Next Patient
            </button>
          </div>
        </div>

        <!-- Single Primary Tab Navigation -->
        <div class="tabs-header" id="queue-primary-tabs">
          <button class="tab-btn ${currentTab === 'queue' ? 'active' : ''}" data-tab="queue">
            Live Queue <span class="tab-count">${waitingCount}</span>
          </button>
          <button class="tab-btn ${currentTab === 'walkins' ? 'active' : ''}" data-tab="walkins">
            Walk-in Registration <span class="tab-count">${walkins.length}</span>
          </button>
          <button class="tab-btn ${currentTab === 'checkin' ? 'active' : ''}" data-tab="checkin">
            Check-in <span class="tab-count">${awaitingCheckin.length + checkedInPatients.length}</span>
          </button>
          <button class="tab-btn ${currentTab === 'checkout' ? 'active' : ''}" data-tab="checkout">
            Check-out <span class="tab-count">${readyCheckoutPatients.length}</span>
          </button>
          <button class="tab-btn ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
            Queue History <span class="tab-count">${queueHistoryList.length}</span>
          </button>
        </div>

        <!-- Hub Content Area -->
        <div class="hub-content" id="queue-tab-content">
          ${renderActiveTabContent()}
        </div>
      `;

      attachHubEvents();
    }

    function renderActiveTabContent() {
      if (currentTab === 'queue') return renderLiveQueueTab();
      if (currentTab === 'walkins') return renderWalkinsTab();
      if (currentTab === 'checkin') return renderCheckinTab();
      if (currentTab === 'checkout') return renderCheckoutTab();
      if (currentTab === 'history') return renderQueueHistoryTab();
      return renderLiveQueueTab();
    }

    // ==========================================
    // 1. LIVE QUEUE TAB
    // ==========================================
    function renderLiveQueueTab() {
      const doctors = store.getFacilityDoctors ? store.getFacilityDoctors() : [];
      const waitingPatients = queueList.filter(q => q.status === 'Waiting');
      const activeConsultations = queueList.filter(q => q.status === 'Called' || q.status === 'In Consultation' || q.status === 'Serving');
      const nowServing = activeConsultations[0] || null;
      const priorityCount = queueList.filter(q => q.priority === 'Emergency' || q.priority === 'Priority' || q.priority === 'Urgent').length;

      const filteredQueue = queueList.filter(q => {
        if (queueDeptFilter !== 'All' && q.department !== queueDeptFilter) return false;
        if (queueDoctorFilter !== 'All' && q.doctorId !== queueDoctorFilter) return false;
        if (queuePriorityFilter !== 'All') {
          const normP = q.priority === 'Routine' ? 'Normal' : (q.priority === 'Urgent' ? 'Priority' : q.priority);
          if (normP !== queuePriorityFilter) return false;
        }
        return true;
      });

      // Sort: Called/In Consultation first, then Waiting (Emergency > Priority > Normal), then Completed/Transferred/No Show
      const pWeight = { 'Emergency': 3, 'Priority': 2, 'Urgent': 2, 'Normal': 1, 'Routine': 1 };
      const sWeight = { 'Called': 4, 'In Consultation': 4, 'Serving': 4, 'Waiting': 3, 'Transferred': 2, 'Completed': 1, 'No Show': 1 };
      filteredQueue.sort((a, b) => {
        const sDiff = (sWeight[b.status] || 0) - (sWeight[a.status] || 0);
        if (sDiff !== 0) return sDiff;
        return (pWeight[b.priority] || 1) - (pWeight[a.priority] || 1);
      });

      return `
        <!-- Active Called / In Consultation Banner (Supports Independent Active Consultations Per Doctor) -->
        <div class="now-serving-banner" style="flex-direction:column; align-items:stretch; gap:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div class="now-serving-badge-title">Currently Called & Active Doctor Consultations (1 Active Per Doctor)</div>
            <span style="font-size:11px; color:#BBBBBB;">${activeConsultations.length} active across facility doctors</span>
          </div>
          ${activeConsultations.length ? `
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:10px;">
              ${activeConsultations.map(ac => `
                <div style="background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.16); border-radius:6px; padding:10px 14px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                  <div style="display:flex; align-items:center; gap:12px;">
                    <span class="now-serving-token" style="font-size:20px;">${ac.token}</span>
                    <div>
                      <div class="now-serving-patient-name" style="font-size:13.5px;">${window.MedoraComponents.renderPatientNameLink(ac.patientName, ac.patientId, ac.mrn, 'patient-name-link-light')}</div>
                      <div class="now-serving-doctor" style="font-size:11.5px;">${ac.doctorName} • ${ac.department}</div>
                      <span class="badge ${ac.status === 'In Consultation' ? 'badge-success' : 'badge-warning'}" style="font-size:10px; margin-top:3px;">${ac.status === 'Serving' ? 'Called' : ac.status}</span>
                    </div>
                  </div>
                  <div style="display:flex; gap:5px; flex-shrink:0;">
                    ${ac.status === 'Called' || ac.status === 'Serving' ? `
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${ac.token}', 'In Consultation')" title="Start Consultation">
                        In Consult
                      </button>
                    ` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${ac.token}', 'Completed')" title="Complete Consultation">
                      Complete
                    </button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `
            <div style="font-size:14px; color:#BBBBBB; font-weight:500;">
              No patient currently called. Click <strong>Call Next Patient</strong> or select a waiting patient below.
            </div>
          `}
        </div>

        <!-- Summary Cards -->
        <div class="stats-grid">
          <div class="stat-card warning-stat">
            <div class="stat-top">
              <span class="stat-label">Total Waiting</span>
              <div class="stat-icon-wrapper">${icons.get('queue')}</div>
            </div>
            <div class="stat-bottom">
              <span class="stat-value">${waitingPatients.length}</span>
              <span class="stat-meta">In waiting lounge</span>
            </div>
          </div>

          <div class="stat-card success-stat">
            <div class="stat-top">
              <span class="stat-label">Active Consults / Called</span>
              <div class="stat-icon-wrapper">${icons.get('check')}</div>
            </div>
            <div class="stat-bottom">
              <span class="stat-value">${activeConsultations.length}</span>
              <span class="stat-meta">${nowServing ? nowServing.token + ' · ' + nowServing.doctorName : 'Awaiting Call'}</span>
            </div>
          </div>

          <div class="stat-card alert-stat">
            <div class="stat-top">
              <span class="stat-label">Priority / Emergency</span>
              <div class="stat-icon-wrapper">${icons.get('alertTriangle')}</div>
            </div>
            <div class="stat-bottom">
              <span class="stat-value">${priorityCount}</span>
              <span class="stat-meta">Administrative priority</span>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-top">
              <span class="stat-label">Average Waiting Time</span>
              <div class="stat-icon-wrapper">${icons.get('clock')}</div>
            </div>
            <div class="stat-bottom">
              <span class="stat-value">12 mins</span>
              <span class="stat-meta">Current facility average</span>
            </div>
          </div>
        </div>

        <div class="card">
          <!-- Filter Bar -->
          <div class="filter-bar">
            <div class="filter-left">
              <select class="select-filter" id="queue-doctor-select">
                <option value="All" ${queueDoctorFilter === 'All' ? 'selected' : ''}>All Doctors</option>
                ${doctors.map(d => `<option value="${d.id}" ${queueDoctorFilter === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
              </select>

              <select class="select-filter" id="queue-dept-select">
                <option value="All" ${queueDeptFilter === 'All' ? 'selected' : ''}>All Departments</option>
                <option value="General Medicine" ${queueDeptFilter === 'General Medicine' ? 'selected' : ''}>General Medicine</option>
                <option value="Cardiology" ${queueDeptFilter === 'Cardiology' ? 'selected' : ''}>Cardiology</option>
                <option value="Orthopedics" ${queueDeptFilter === 'Orthopedics' ? 'selected' : ''}>Orthopedics</option>
                <option value="Pediatrics" ${queueDeptFilter === 'Pediatrics' ? 'selected' : ''}>Pediatrics</option>
                <option value="Neurology" ${queueDeptFilter === 'Neurology' ? 'selected' : ''}>Neurology</option>
                <option value="Emergency & Trauma" ${queueDeptFilter === 'Emergency & Trauma' ? 'selected' : ''}>Emergency & Trauma</option>
              </select>

              <select class="select-filter" id="queue-priority-select">
                <option value="All" ${queuePriorityFilter === 'All' ? 'selected' : ''}>All Priorities</option>
                <option value="Emergency" ${queuePriorityFilter === 'Emergency' ? 'selected' : ''}>Emergency</option>
                <option value="Priority" ${queuePriorityFilter === 'Priority' ? 'selected' : ''}>Priority</option>
                <option value="Normal" ${queuePriorityFilter === 'Normal' ? 'selected' : ''}>Normal</option>
              </select>
            </div>

            <div class="filter-right">
              <span style="font-size:12px; color:var(--text-secondary);">
                Showing ${filteredQueue.length} of ${queueList.length} queued patients
              </span>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Token</th>
                  <th>Patient</th>
                  <th>Patient ID / MRN</th>
                  <th>Assigned Doctor</th>
                  <th>Department</th>
                  <th>Arrival / Wait</th>
                  <th>Priority</th>
                  <th>Queue Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredQueue.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently in this queue view.</td></tr>
                ` : filteredQueue.map(q => {
                  const patient = patients.find(p => p.id === q.patientId) || {};
                  const displayPrio = q.priority === 'Routine' ? 'Normal' : (q.priority === 'Urgent' ? 'Priority' : (q.priority || 'Normal'));
                  const isEmergency = displayPrio === 'Emergency';
                  const isPriority = displayPrio === 'Priority';
                  const prioBadge = isEmergency 
                    ? `<span class="badge badge-critical"><span class="badge-dot"></span>Emergency</span>` 
                    : (isPriority ? `<span class="badge badge-warning">Priority</span>` : `<span class="badge badge-neutral">Normal</span>`);

                  const dispStatus = q.status === 'Serving' ? 'Called' : q.status;
                  let statusBadge = `<span class="badge badge-neutral">${dispStatus}</span>`;
                  if (dispStatus === 'In Consultation') statusBadge = `<span class="badge badge-success"><span class="badge-dot"></span>In Consultation</span>`;
                  else if (dispStatus === 'Called') statusBadge = `<span class="badge badge-info"><span class="badge-dot"></span>Called</span>`;
                  else if (dispStatus === 'Waiting') statusBadge = `<span class="badge badge-warning">Waiting</span>`;
                  else if (dispStatus === 'No Show') statusBadge = `<span class="badge badge-critical">No Show</span>`;
                  else if (dispStatus === 'Transferred') statusBadge = `<span class="badge badge-neutral">Transferred</span>`;

                  return `
                    <tr>
                      <td>
                        <span class="token-pill ${isEmergency ? 'token-emergency' : ''}">${q.token}</span>
                      </td>
                      <td>
                        <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(q.patientName, q.patientId, q.mrn || patient.mrn)}</div>
                        ${q.wasTransferred ? `<div style="font-size:10.5px; color:var(--info-text);">Transferred from ${q.previousDoctor || q.previousDepartment}</div>` : ''}
                      </td>
                      <td class="text-mono" style="font-size:12px;">${q.mrn || patient.hospitalPatientId || patient.mrn || 'MRN-RECORD'}</td>
                      <td>${q.doctorName}</td>
                      <td>${q.department}</td>
                      <td style="white-space:nowrap; font-size:12px;">
                        <div>${q.arrivalTime}</div>
                        <div style="color:var(--text-secondary); font-size:11px;">${q.waitingDuration || '0 mins'}</div>
                      </td>
                      <td>
                        ${prioBadge}
                        ${q.priorityReason ? `<div style="font-size:10px; color:var(--text-secondary); margin-top:2px; max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${q.priorityReason}">${q.priorityReason}</div>` : ''}
                      </td>
                      <td>${statusBadge}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          ${dispStatus === 'Waiting' ? `
                            <button class="btn btn-primary btn-sm" onclick="MedoraActions.callSpecificPatient('${q.token}')" title="Call Patient">
                              Call
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferQueueModal('${q.token}')" title="Transfer to Another Doctor">
                              Transfer
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAssignPriorityModal('${q.token}')" title="Assign Administrative Priority">
                              Priority
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${q.token}', 'No Show')" title="Mark Patient No Show">
                              No Show
                            </button>
                          ` : ''}
                          ${dispStatus === 'Called' ? `
                            <button class="btn btn-primary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${q.token}', 'In Consultation')" title="Start Consultation">
                              In Consult
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferQueueModal('${q.token}')" title="Transfer to Another Doctor">
                              Transfer
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${q.token}', 'No Show')" title="Mark Patient No Show">
                              No Show
                            </button>
                          ` : ''}
                          ${dispStatus === 'In Consultation' ? `
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${q.token}', 'Completed')" title="Complete Consultation">
                              Complete
                            </button>
                          ` : ''}
                          <button class="btn btn-icon-only" onclick="MedoraActions.printQueueSlip('${q.token}')" title="Print Token Slip">
                            ${icons.get('printer')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==========================================
    // 2. WALK-IN REGISTRATION TAB
    // ==========================================
    function renderWalkinsTab() {
      const totalWalkins = walkins.length;
      const waiting = walkins.filter(w => w.status === 'Waiting').length;
      const checkedIn = walkins.filter(w => w.status === 'In Consultation' || w.status === 'Now Serving').length;
      const completed = walkins.filter(w => w.status === 'Completed' || w.status === 'Finished').length;

      let filteredWalkins = walkins.filter(w => {
        if (walkinSearchQuery) {
          const q = walkinSearchQuery.toLowerCase();
          const mName = (w.patientName || '').toLowerCase().includes(q);
          const mToken = (w.token || '').toLowerCase().includes(q);
          const mDoc = (w.doctorName || '').toLowerCase().includes(q);
          if (!mName && !mToken && !mDoc) return false;
        }
        return true;
      });

      return `
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('walkins')}
              <span>Active Walk-in Patient Roster</span>
            </div>
            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openRegisterWalkinModal()">
              ${icons.get('plus')} New Walk-in Registration
            </button>
          </div>

          <div class="filter-bar">
            <div class="filter-left">
              <div class="search-input-wrapper" style="min-width:260px;">
                ${icons.get('search')}
                <input type="text" class="form-control" id="walkin-search-input" placeholder="Search by patient, token or doctor..." value="${walkinSearchQuery}" />
              </div>
            </div>

            <div class="filter-right">
              <span style="font-size:12px; color:var(--text-secondary);">
                Synchronized automatically with Live Queue
              </span>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Queue Number</th>
                  <th>Patient Details</th>
                  <th>Arrival Time</th>
                  <th>Target Department</th>
                  <th>Assigned Doctor</th>
                  <th>Priority</th>
                  <th>Reason for Visit</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredWalkins.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No walk-in registrations recorded matching the query.</td></tr>
                ` : filteredWalkins.map(w => {
                  const isEmer = w.priority === 'Emergency';
                  const isUrg = w.priority === 'Urgent' || w.priority === 'Priority';

                  return `
                    <tr>
                      <td>
                        <span class="token-pill ${isEmer ? 'token-emergency' : ''}">${w.token}</span>
                      </td>
                      <td>
                        <div style="font-weight:600; font-size:13px;">
                          ${window.MedoraComponents.renderPatientNameLink(w.patientName, w.patientId, w.mrn)}
                          ${w.careProgramWalkin ? '<span class="badge badge-info" style="font-size:10px; margin-left:4px; font-weight:500;">Care Program</span>' : ''}
                        </div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${w.id}</div>
                      </td>
                      <td style="white-space:nowrap;">${w.arrivalTime}</td>
                      <td>${w.department}</td>
                      <td>${w.doctorName}</td>
                      <td>
                        <span class="badge ${isEmer ? 'badge-critical' : (isUrg ? 'badge-warning' : 'badge-neutral')}">
                          ${w.priority}
                        </span>
                      </td>
                      <td style="font-size:12px; color:var(--text-secondary); max-width:200px;">${w.reason || 'Walk-in Intake'}</td>
                      <td>
                        <span class="badge ${w.status === 'In Consultation' ? 'badge-success' : (w.status === 'Completed' ? 'badge-neutral' : 'badge-warning')}">
                          ${w.status}
                        </span>
                      </td>
                      <td style="text-align:right;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          ${w.status === 'Waiting' ? `
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateQueueStatusAction('${w.token}', 'In Consultation')" title="Mark Patient Checked In">
                              Check In
                            </button>
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAssignDoctorModal('${w.token}')" title="Assign / Reassign Doctor">
                              Assign Doc
                            </button>
                          ` : ''}
                          ${w.status === 'In Consultation' || w.status === 'Serving' ? `
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.markWalkinCompleted('${w.token}')" title="Mark Patient Completed">
                              Complete
                            </button>
                          ` : ''}
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.callSpecificPatient('${w.token}')">
                            Call
                          </button>
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openQueueDetailsModal('${w.token}')">
                            Details
                          </button>
                          <button class="btn btn-icon-only" onclick="MedoraActions.printQueueSlip('${w.token}')" title="Print Token Slip">
                            ${icons.get('printer')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==========================================
    // 3. CHECK-IN TAB (ALL 4 INTERNAL TABS)
    // ==========================================
    function renderCheckinTab() {
      return `
        <div class="card">
          <!-- 4 Internal Secondary Navigation Tabs -->
          <div class="card-header" style="padding-bottom:12px; border-bottom:1px solid var(--border-light);">
            <div class="hub-subnav" id="checkin-subnav" style="margin-bottom:0; width:100%;">
              <button type="button" class="hub-subnav-btn ${checkinSubtab === 'awaiting' ? 'active' : ''}" data-subtab="awaiting">
                Awaiting Check-in (${awaitingCheckin.length})
              </button>
              <button type="button" class="hub-subnav-btn ${checkinSubtab === 'checkedin' ? 'active' : ''}" data-subtab="checkedin">
                Checked-in Patients (${checkedInPatients.length})
              </button>
              <button type="button" class="hub-subnav-btn ${checkinSubtab === 'ready-checkout' ? 'active' : ''}" data-subtab="ready-checkout">
                Ready for Check-out (${readyCheckoutPatients.length})
              </button>
              <button type="button" class="hub-subnav-btn ${checkinSubtab === 'completed' ? 'active' : ''}" data-subtab="completed">
                Completed Visits (${completedVisits.length})
              </button>
            </div>
          </div>

          ${renderCheckinSubtabContent()}
        </div>
      `;
    }

    function renderCheckinSubtabContent() {
      if (checkinSubtab === 'awaiting') return renderAwaitingCheckinSubtab();
      if (checkinSubtab === 'checkedin') return renderCheckedinPatientsSubtab();
      if (checkinSubtab === 'ready-checkout') return renderReadyCheckoutSubtab();
      if (checkinSubtab === 'completed') return renderCompletedVisitsSubtab();
      return renderAwaitingCheckinSubtab();
    }

    // --- Subtab 1: Awaiting Check-in ---
    function renderAwaitingCheckinSubtab() {
      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Name</th>
                <th>MRN</th>
                <th>Appointment Time</th>
                <th>Assigned Doctor</th>
                <th>Department</th>
                <th>Identity Verification Status</th>
                <th>Consent Status</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${awaitingCheckin.length === 0 ? `
                <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently awaiting check-in.</td></tr>
              ` : awaitingCheckin.map(a => {
                const patient = patients.find(p => p.id === a.patientId) || {};
                const idVerified = patient.identityStatus === 'Verified';
                const consentVerified = patient.consentStatus === 'Verified';
                const cBill = store.getConsultationBillingInfo ? store.getConsultationBillingInfo(a.id) : null;
                const pStatus = cBill ? cBill.paymentStatus : 'Pending';
                const pBadge = pStatus === 'Paid' ? 'badge-success' : (pStatus === 'Partially Paid' ? 'badge-warning' : 'badge-neutral');

                return `
                  <tr>
                    <td>
                      <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${patient.phone || 'Contact Verified'}</div>
                    </td>
                    <td class="text-mono" style="font-size:12px; font-weight:600;">${a.mrn || patient.mrn || 'MRN-RECORD'}</td>
                    <td style="font-weight:600; font-size:12.5px; white-space:nowrap;">${a.time}</td>
                    <td>${a.doctorName}</td>
                    <td>${a.department}</td>
                    <td>
                      <span class="badge ${idVerified ? 'badge-success' : 'badge-warning'}">
                        ${idVerified ? 'Verified (Ghana Card)' : 'Pending Identity'}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${consentVerified ? 'badge-success' : 'badge-warning'}">
                        ${consentVerified ? 'Consent Validated' : 'Missing Consent'}
                      </span>
                      <div style="margin-top:3px;">
                        <span class="badge ${pBadge}" style="font-size:10px;">OPD Fee: ${pStatus}${cBill && cBill.invoiceId ? ' (' + cBill.invoiceId + ')' : ''}</span>
                      </div>
                    </td>
                    <td>
                      <span class="badge badge-warning">
                        <span class="badge-dot"></span>
                        ${a.status}
                      </span>
                    </td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        ${cBill && !cBill.invoice ? `
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openGenerateConsultationBillModal('${a.id}')" title="Generate OPD Consultation Bill">
                            Bill (GHS ${cBill.consultationFee.toFixed(0)})
                          </button>
                        ` : (cBill && cBill.outstandingBalance > 0 ? `
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${cBill.invoice.id}')" title="Record Consultation Payment">
                            Pay
                          </button>
                        ` : '')}
                        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCheckinModal('${a.id}')" title="Verify identity, validate consent, and issue token">
                          Check-in
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')" title="View Appointment Details">
                          View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // --- Subtab 2: Checked-in Patients ---
    function renderCheckedinPatientsSubtab() {
      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Arrival Time</th>
                <th>Queue Token</th>
                <th>Patient Details</th>
                <th>MRN</th>
                <th>Assigned Doctor</th>
                <th>Department</th>
                <th>Current Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${checkedInPatients.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently in checked-in status.</td></tr>
              ` : checkedInPatients.map(a => {
                const patient = patients.find(p => p.id === a.patientId) || {};
                const qItem = queueList.find(q => q.patientId === a.patientId) || {};
                const token = qItem.token || 'T-' + a.id.replace('APT-', '');

                return `
                  <tr>
                    <td style="font-weight:600; font-size:12.5px; white-space:nowrap;">${a.checkinTime || a.time}</td>
                    <td>
                      <span class="token-pill">${token}</span>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${patient.healthId || 'MID-GH-829410'}</div>
                    </td>
                    <td class="text-mono" style="font-size:12px; font-weight:600;">${a.mrn || patient.mrn || 'MRN-RECORD'}</td>
                    <td>${a.doctorName}</td>
                    <td>${a.department}</td>
                    <td>
                      <span class="badge ${a.status === 'In Consultation' ? 'badge-success' : 'badge-neutral'}">
                        <span class="badge-dot"></span>
                        ${a.status}
                      </span>
                    </td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printVisitTokenSlip('${a.id}')" title="Print Token Slip">
                          ${icons.get('printer')} Visit Token
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')">
                          Details
                        </button>
                        ${qItem.token ? `
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openQueueDetailsModal('${qItem.token}')" title="View Queue Ticket">
                            Queue
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // --- Subtab 3: Ready for Check-out ---
    function renderReadyCheckoutSubtab() {
      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Consulting Doctor & Room</th>
                <th>Consultation Completion</th>
                <th>Billing Clearance</th>
                <th>Pending Coordination</th>
                <th>Departure Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${readyCheckoutPatients.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently awaiting departure clearance.</td></tr>
              ` : readyCheckoutPatients.map(a => {
                const cBill = store.getConsultationBillingInfo ? store.getConsultationBillingInfo(a.id) : null;
                const pStatus = cBill ? cBill.paymentStatus : 'Pending';
                const pBadge = pStatus === 'Paid' ? 'badge-success' : (pStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');
                return `
                <tr>
                  <td>
                    <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
                    <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${a.mrn || 'MRN-RECORD'} • Ref: ${a.id}</div>
                  </td>
                  <td>
                    <div style="font-weight:600;">${a.doctorName}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${a.department}</div>
                  </td>
                  <td>
                    <span class="badge ${a.status === 'Consultation Finished' ? 'badge-success' : 'badge-warning'}">
                      ${a.status === 'Consultation Finished' ? 'Consultation Finished' : 'In Consultation'}
                    </span>
                  </td>
                  <td>
                    <span class="badge ${pBadge}">
                      <span class="badge-dot"></span>
                      ${pStatus}
                    </span>
                    ${cBill ? `<div class="text-mono" style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${cBill.invoiceId || 'Not Billed'} · Bal GHS ${cBill.outstandingBalance.toFixed(2)}</div>` : ''}
                  </td>
                  <td style="font-size:12px; color:var(--text-secondary);">
                    Pharmacy Guided • Specimens Logged
                  </td>
                  <td>
                    <span class="badge badge-neutral">Eligible for Exit</span>
                  </td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      ${cBill && !cBill.invoice ? `
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openGenerateConsultationBillModal('${a.id}')">Bill</button>
                      ` : (cBill && cBill.outstandingBalance > 0 ? `
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${cBill.invoice.id}')">Pay</button>
                      ` : '')}
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCheckoutModal('${a.id}')">
                        Complete Check-out
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')">
                        Details
                      </button>
                    </div>
                  </td>
                </tr>
              `; }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // --- Subtab 4: Completed Visits ---
    function renderCompletedVisitsSubtab() {
      const records = completedVisits.length > 0 ? completedVisits : queueHistoryList.slice(0, 4);

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Token / Ref</th>
                <th>Patient Details</th>
                <th>Assigned Doctor</th>
                <th>Department</th>
                <th>Check-in Time</th>
                <th>Check-out Time</th>
                <th>Visit Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${records.length === 0 ? `
                <tr><td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">No completed visits recorded for today.</td></tr>
              ` : records.map(r => `
                <tr>
                  <td>
                    <span class="token-pill">${r.token || r.id}</span>
                  </td>
                  <td>
                    <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(r.patientName, r.patientId, r.mrn)}</div>
                    <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${r.mrn || 'MRN-RECORD'}</div>
                  </td>
                  <td>${r.doctorName}</td>
                  <td>${r.department}</td>
                  <td style="white-space:nowrap; font-size:12px;">${r.checkinTime || r.arrivalTime || '08:00 AM'}</td>
                  <td style="white-space:nowrap; font-weight:600; font-size:12.5px;">${r.checkoutTime || '08:45 AM'}</td>
                  <td>
                    <span class="badge badge-success">
                      <span class="badge-dot"></span>
                      Completed Visit
                    </span>
                  </td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      <button class="btn btn-secondary btn-sm" onclick="${r.id && r.id.startsWith('APT') ? `MedoraActions.openAppointmentDetailsModal('${r.id}')` : `MedoraActions.openQueueHistoryDetailsModal('${r.id}')`}">
                        View Details
                      </button>
                      <button class="btn btn-icon-only" onclick="MedoraComponents.showToast('Visit receipt generated.', 'success')" title="Print Visit Receipt">
                        ${icons.get('printer')}
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // ==========================================
    // 4. CHECK-OUT TAB
    // ==========================================
    function renderCheckoutTab() {
      const eligibleCheckout = appts.filter(a => a.status === 'Consultation Finished' || a.status === 'In Consultation');

      return `
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('logOut')}
              <span>Outpatient Check-out & Departure Tracking</span>
            </div>
            <span style="font-size:12px; color:var(--text-secondary);">
              Outpatient visits only — separate from inpatient discharge
            </span>
          </div>
          <div style="padding:10px 16px; background:#F5F5F5; border-bottom:1px solid #DDDDDD; font-size:12px; color:#444444;">
            <strong>Outpatient / Inpatient Separation:</strong> Completing an outpatient check-out records outpatient departure date & time and updates visit history. It NEVER discharges an admitted inpatient (use <em>Admissions &rarr; Discharge</em> for inpatient discharge).
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient Details</th>
                  <th>Consulting Doctor & Room</th>
                  <th>Consultation Completion</th>
                  <th>Billing Clearance</th>
                  <th>Pending Coordination</th>
                  <th>Departure Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${eligibleCheckout.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No patients currently awaiting departure clearance.</td></tr>
                ` : eligibleCheckout.map(a => {
                  const cBill = store.getConsultationBillingInfo ? store.getConsultationBillingInfo(a.id) : null;
                  const pStatus = cBill ? cBill.paymentStatus : 'Pending';
                  const pBadge = pStatus === 'Paid' ? 'badge-success' : (pStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');
                  return `
                  <tr>
                    <td>
                      <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(a.patientName, a.patientId, a.mrn)}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${a.mrn || 'MRN-RECORD'} • Ref: ${a.id}</div>
                    </td>
                    <td>
                      <div style="font-weight:600;">${a.doctorName}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${a.department}</div>
                    </td>
                    <td>
                      <span class="badge ${a.status === 'Consultation Finished' ? 'badge-success' : 'badge-warning'}">
                        ${a.status === 'Consultation Finished' ? 'Consultation Finished' : 'In Consultation'}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${pBadge}">
                        <span class="badge-dot"></span>
                        ${pStatus}
                      </span>
                      ${cBill ? `<div class="text-mono" style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${cBill.invoiceId || 'Not Billed'} · Bal GHS ${cBill.outstandingBalance.toFixed(2)}</div>` : ''}
                    </td>
                    <td style="font-size:12px; color:var(--text-secondary);">
                      Pharmacy Guided • Specimens Logged
                    </td>
                    <td>
                      <span class="badge badge-neutral">Eligible for Exit</span>
                    </td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        ${cBill && !cBill.invoice ? `
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openGenerateConsultationBillModal('${a.id}')">Bill</button>
                        ` : (cBill && cBill.outstandingBalance > 0 ? `
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${cBill.invoice.id}')">Pay</button>
                        ` : '')}
                        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCheckoutModal('${a.id}')">
                          Complete Check-out
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAppointmentDetailsModal('${a.id}')">
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                `; }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==========================================
    // 5. QUEUE HISTORY TAB (COMPLETELY FIXED)
    // ==========================================
    function renderQueueHistoryTab() {
      let filteredHistory = queueHistoryList.filter(h => {
        if (historyDeptFilter !== 'All' && h.department !== historyDeptFilter) return false;
        if (historyDateFilter === 'Today' && h.date !== getRelDate(0)) return false;
        if (historyDateFilter === 'Yesterday' && h.date !== getRelDate(-1)) return false;
        if (historySearchQuery) {
          const q = historySearchQuery.toLowerCase();
          const matchToken = (h.token || '').toLowerCase().includes(q);
          const matchName = (h.patientName || '').toLowerCase().includes(q);
          const matchMrn = (h.mrn || '').toLowerCase().includes(q);
          const matchDoc = (h.doctorName || '').toLowerCase().includes(q);
          if (!matchToken && !matchName && !matchMrn && !matchDoc) return false;
        }
        return true;
      });

      return `
        <div class="card">
          <!-- Filter Bar -->
          <div class="filter-bar">
            <div class="filter-left">
              <div class="search-input-wrapper" style="min-width:260px;">
                ${icons.get('search')}
                <input type="text" class="form-control" id="history-queue-search" placeholder="Search by token, patient, MRN or doctor..." value="${historySearchQuery}" />
              </div>

              <select class="select-filter" id="history-date-select">
                <option value="All" ${historyDateFilter === 'All' ? 'selected' : ''}>All Dates</option>
                <option value="Today" ${historyDateFilter === 'Today' ? 'selected' : ''}>Today</option>
                <option value="Yesterday" ${historyDateFilter === 'Yesterday' ? 'selected' : ''}>Yesterday</option>
              </select>

              <select class="select-filter" id="history-dept-select">
                <option value="All" ${historyDeptFilter === 'All' ? 'selected' : ''}>All Departments</option>
                <option value="General Medicine" ${historyDeptFilter === 'General Medicine' ? 'selected' : ''}>General Medicine</option>
                <option value="Cardiology" ${historyDeptFilter === 'Cardiology' ? 'selected' : ''}>Cardiology</option>
                <option value="Orthopedics" ${historyDeptFilter === 'Orthopedics' ? 'selected' : ''}>Orthopedics</option>
                <option value="Emergency & Trauma" ${historyDeptFilter === 'Emergency & Trauma' ? 'selected' : ''}>Emergency & Trauma</option>
                <option value="Pulmonology & Respiratory Care" ${historyDeptFilter === 'Pulmonology & Respiratory Care' ? 'selected' : ''}>Pulmonology</option>
                <option value="Family Practice & Ambulatory Care" ${historyDeptFilter === 'Family Practice & Ambulatory Care' ? 'selected' : ''}>Family Practice</option>
              </select>
            </div>

            <div class="filter-right">
              <span style="font-size:12px; color:var(--text-secondary);">
                Showing ${filteredHistory.length} of ${queueHistoryList.length} historical records
              </span>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Token Number</th>
                  <th>Patient Details</th>
                  <th>Department</th>
                  <th>Doctor</th>
                  <th>Arrival Time</th>
                  <th>Consultation Time</th>
                  <th>Check-out Time</th>
                  <th>Waiting Duration</th>
                  <th>Final Visit Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredHistory.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No historical queue records match the criteria.</td></tr>
                ` : filteredHistory.map(h => `
                  <tr>
                    <td>
                      <span class="token-pill">${h.token}</span>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:13px;">${window.MedoraComponents.renderPatientNameLink(h.patientName, h.patientId, h.mrn)}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${h.mrn} • ${h.date}</div>
                    </td>
                    <td>${h.department}</td>
                    <td>${h.doctorName}</td>
                    <td style="white-space:nowrap;">${h.arrivalTime}</td>
                    <td style="white-space:nowrap;">${h.consultationTime}</td>
                    <td style="white-space:nowrap; font-weight:600;">${h.checkoutTime}</td>
                    <td style="color:var(--text-secondary); font-size:12px;">${h.waitingDuration}</td>
                    <td>
                      <span class="badge badge-success">
                        <span class="badge-dot"></span>
                        ${h.finalStatus || h.status}
                      </span>
                    </td>
                    <td style="text-align:right;">
                      <div class="table-actions" style="justify-content:flex-end;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openQueueHistoryDetailsModal('${h.id}')" title="View Queue Record Details">
                          View Record
                        </button>
                        <button class="btn btn-icon-only" onclick="MedoraComponents.showToast('Visit summary receipt generated.', 'success');" title="Print Visit Receipt">
                          ${icons.get('printer')}
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==========================================
    // ATTACH EVENT LISTENERS
    // ==========================================
    function attachHubEvents() {
      // Primary Tab Buttons
      document.querySelectorAll('#queue-primary-tabs .tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          currentTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      // Top Actions
      const genTokenBtn = document.getElementById('hub-btn-generate-token');
      if (genTokenBtn) {
        genTokenBtn.onclick = () => window.MedoraActions.openGenerateTokenModal();
      }

      const walkinModalBtn = document.getElementById('hub-btn-walkin-modal');
      if (walkinModalBtn) {
        walkinModalBtn.onclick = () => window.MedoraActions.openRegisterWalkinModal();
      }

      const callNextBtn = document.getElementById('hub-btn-call-next');
      if (callNextBtn) {
        callNextBtn.onclick = () => window.MedoraActions.handleCallNextPatient();
      }

      // Live Queue Filters
      const queueDocSelect = document.getElementById('queue-doctor-select');
      if (queueDocSelect) {
        queueDocSelect.onchange = (e) => {
          queueDoctorFilter = e.target.value;
          updateView();
        };
      }

      const queueDeptSelect = document.getElementById('queue-dept-select');
      if (queueDeptSelect) {
        queueDeptSelect.onchange = (e) => {
          queueDeptFilter = e.target.value;
          updateView();
        };
      }

      const queuePrioSelect = document.getElementById('queue-priority-select');
      if (queuePrioSelect) {
        queuePrioSelect.onchange = (e) => {
          queuePriorityFilter = e.target.value;
          updateView();
        };
      }

      // Walkin Search
      const walkinSearchInput = document.getElementById('walkin-search-input');
      if (walkinSearchInput) {
        walkinSearchInput.oninput = (e) => {
          walkinSearchQuery = e.target.value;
          const content = document.getElementById('queue-tab-content');
          if (content) content.innerHTML = renderActiveTabContent();
          attachHubEvents();
          const inp = document.getElementById('walkin-search-input');
          if (inp) {
            inp.focus();
            inp.setSelectionRange(walkinSearchQuery.length, walkinSearchQuery.length);
          }
        };
      }

      // Check-in Internal Subnav Buttons
      document.querySelectorAll('#checkin-subnav .hub-subnav-btn').forEach(btn => {
        btn.onclick = (e) => {
          checkinSubtab = e.currentTarget.getAttribute('data-subtab');
          updateView();
        };
      });

      // Queue History Search & Filters
      const histSearchInput = document.getElementById('history-queue-search');
      if (histSearchInput) {
        histSearchInput.oninput = (e) => {
          historySearchQuery = e.target.value;
          const content = document.getElementById('queue-tab-content');
          if (content) content.innerHTML = renderActiveTabContent();
          attachHubEvents();
          const inp = document.getElementById('history-queue-search');
          if (inp) {
            inp.focus();
            inp.setSelectionRange(historySearchQuery.length, historySearchQuery.length);
          }
        };
      }

      const histDateSelect = document.getElementById('history-date-select');
      if (histDateSelect) {
        histDateSelect.onchange = (e) => {
          historyDateFilter = e.target.value;
          updateView();
        };
      }

      const histDeptSelect = document.getElementById('history-dept-select');
      if (histDeptSelect) {
        histDeptSelect.onchange = (e) => {
          historyDeptFilter = e.target.value;
          updateView();
        };
      }
    }

    // Helper date generator for tab logic
    function getRelDate(d) {
      const dt = new Date();
      dt.setDate(dt.getDate() + d);
      return dt.toISOString().split('T')[0];
    }

    updateView();
  }

  return { render };
})();
