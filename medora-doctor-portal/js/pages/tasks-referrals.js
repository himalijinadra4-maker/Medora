/**
 * MEDORA DOCTOR PORTAL — CLINICAL TASKS & PATIENT REFERRALS
 */

window.TasksReferralsPage = (function() {
  'use strict';

  let currentMainTab = 'tasks'; // 'tasks' or 'referrals'
  let taskStatusFilter = 'all';
  let refStatusFilter = 'all';

  function render(container) {
    const facility = MedoraStore.getActiveFacility();
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;
    const allTasks = MedoraStore.getTasks();
    const allReferrals = MedoraStore.getReferrals();

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px; flex-wrap:wrap; gap:10px;">
        <div>
          <h1>Tasks & Referrals</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Coordinate clinical responsibilities${isPrivate ? '' : ', surgical nursing assignments'} and specialist referrals for <strong>${facility.name}</strong>.
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px; flex-wrap:wrap;">
          ${currentMainTab === 'tasks' ? (isPrivate ? `
            <button class="btn btn-primary" onclick="MedoraActions.openCreateTaskModal()">
              ${MedoraComponents.getIcon('plus')} Create Clinical Task
            </button>
          ` : `
            <button class="btn btn-secondary" onclick="MedoraActions.openCreateTaskModal()">
              ${MedoraComponents.getIcon('plus')} Delegate General Task
            </button>
            <button class="btn btn-primary" id="btn-assign-nursing-task" onclick="MedoraActions.openAssignNursingTaskModal()">
              ${MedoraComponents.getIcon('plus')} Assign Task
            </button>
          `) : `
            <button class="btn btn-primary" onclick="MedoraActions.openCreateReferralModal()">
              ${MedoraComponents.getIcon('plus')} Create Specialist Referral
            </button>
          `}
        </div>
      </div>

      <!-- Main Tabs Header (Clinical Tasks vs Patient Referrals) -->
      <div class="tabs-header">
        <button class="tab-btn ${currentMainTab === 'tasks' ? 'active' : ''}" id="main-tab-tasks">
          Clinical Tasks <span class="tab-count">${allTasks.length}</span>
        </button>
        <button class="tab-btn ${currentMainTab === 'referrals' ? 'active' : ''}" id="main-tab-referrals">
          Patient Referrals <span class="tab-count">${allReferrals.length}</span>
        </button>
      </div>

      <!-- Dynamic Content Body -->
      <div id="tasks-referrals-content">
        ${currentMainTab === 'tasks' ? renderTasksTab(allTasks) : renderReferralsTab(allReferrals)}
      </div>
    `;

    attachListeners(container);
  }

  // =========================================================================
  // 1. CLINICAL TASKS SUB-TAB
  // =========================================================================
  function renderTasksTab(allTasks) {
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;
    const doctorId = MedoraStore.getDoctorMedoraId ? MedoraStore.getDoctorMedoraId() : 'MED-DOC-001';
    const baseTasks = isPrivate
      ? allTasks.filter(t => !['Pre-operative Preparation', 'Post-operative Monitoring'].includes(t.taskType))
      : allTasks;

    let filtered = baseTasks;
    if (taskStatusFilter === 'my-tasks') {
      filtered = baseTasks.filter(t => t.assignedByDoctorId === doctorId || (t.role && t.role.includes('Primary Physician')));
    } else if (taskStatusFilter === 'nursing') {
      filtered = baseTasks.filter(t => t.isNursingTask || t.role === 'Nurse');
    } else if (taskStatusFilter === 'Overdue') {
      filtered = baseTasks.filter(t => MedoraStore.isTaskOverdue && MedoraStore.isTaskOverdue(t));
    } else if (taskStatusFilter !== 'all') {
      filtered = baseTasks.filter(t => String(t.status || '').toLowerCase() === taskStatusFilter.toLowerCase());
    }

    return `
      <!-- Filter Controls -->
      <div class="filter-bar">
        <div class="filter-left">
          <select class="select-filter" id="task-filter-select">
            <option value="all" ${taskStatusFilter === 'all' ? 'selected' : ''}>All Tasks (${baseTasks.length})</option>
            <option value="my-tasks" ${taskStatusFilter === 'my-tasks' ? 'selected' : ''}>My Tasks</option>
            ${!isPrivate ? `<option value="nursing" ${taskStatusFilter === 'nursing' ? 'selected' : ''}>Assigned Nursing Tasks (${baseTasks.filter(t => t.isNursingTask || t.role === 'Nurse').length})</option>` : ''}
            <option value="Pending" ${taskStatusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="In Progress" ${taskStatusFilter === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Completed" ${taskStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
            <option value="Overdue" ${taskStatusFilter === 'Overdue' ? 'selected' : ''}>Overdue (${baseTasks.filter(t => MedoraStore.isTaskOverdue && MedoraStore.isTaskOverdue(t)).length})</option>
          </select>
        </div>
      </div>

      <!-- Tasks Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Task ID</th>
                <th>Task Title</th>
                <th>Patient</th>
                <th>Task Type</th>
                <th>Assigned To</th>
                <th>Priority</th>
                <th>Due Date &amp; Time</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No tasks match the active filter.</td></tr>
              ` : filtered.map(t => {
                const patientName = t.patientName === 'Clinical Pharmacist' ? 'Charlotte Reed' : (t.patientName || 'Patient');
                const patientId = t.patientId || 'P-10294';
                const taskType = t.taskType || (t.role === 'Nurse' ? 'General Nursing Task' : (t.role || 'Clinical Delegation'));
                const assignee = t.assignedToNurseName ? `${t.assignedToNurseName}${t.nurseWard ? ' · ' + t.nurseWard : ''}` : ((t.assignee && t.assignee !== 'undefined') ? t.assignee : 'Assigned Clinician');
                const overdue = MedoraStore.isTaskOverdue && MedoraStore.isTaskOverdue(t);
                return `
                <tr>
                  <td><strong class="text-mono">${t.taskId || t.id}</strong></td>
                  <td style="max-width:240px;">
                    <div class="semibold">${t.taskTitle || t.title}</div>
                    <div class="text-sub truncate" title="${t.instructions || t.description || ''}">${t.instructions || t.description || ''}</div>
                  </td>
                  <td>
                    <div class="semibold hover-link" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${patientId}')">${patientName}</div>
                    <div class="text-sub">${patientId}</div>
                  </td>
                  <td><span class="tag-chip">${taskType}</span></td>
                  <td style="font-size:12px;">${assignee}</td>
                  <td>${MedoraComponents.renderBadge(t.priority)}</td>
                  <td>
                    <div class="semibold">${t.dueDate || '—'}</div>
                    <div class="text-sub">${t.dueTime || 'Immediate / STAT'}</div>
                  </td>
                  <td>
                    <div style="display:flex; gap:4px; flex-wrap:wrap; align-items:center;">
                      ${MedoraComponents.renderBadge(t.status)}
                      ${overdue ? `<span class="badge badge-critical" style="font-size:10px;">Overdue</span>` : ''}
                    </div>
                  </td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNursingTaskDetailsModal('${t.id}')">
                      ${MedoraComponents.getIcon('eye')} View Details
                    </button>
                  </td>
                </tr>
              `;}).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 2. PATIENT REFERRALS SUB-TAB
  // =========================================================================
  function renderReferralsTab(allReferrals) {
    const pendingCount = allReferrals.filter(r => r.status === 'Pending').length;
    const acceptedCount = allReferrals.filter(r => r.status === 'Accepted').length;
    const completedCount = allReferrals.filter(r => r.status === 'Completed').length;

    let filtered = allReferrals;
    if (refStatusFilter !== 'all') {
      filtered = allReferrals.filter(r => r.status.toLowerCase() === refStatusFilter.toLowerCase());
    }

    return `
      <!-- Filter Controls -->
      <div class="filter-bar">
        <div class="filter-left">
          <select class="select-filter" id="ref-filter-select">
            <option value="all" ${refStatusFilter === 'all' ? 'selected' : ''}>All Referral Statuses</option>
            <option value="Pending" ${refStatusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Accepted" ${refStatusFilter === 'Accepted' ? 'selected' : ''}>Accepted</option>
            <option value="Completed" ${refStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
      </div>

      <!-- Referrals Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Referral ID</th>
                <th>Patient Details</th>
                <th>Specialist / Department</th>
                <th>Specialty</th>
                <th>Referral Reason</th>
                <th>Requisition Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => `
                <tr>
                  <td><strong class="text-mono">${r.id}</strong></td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(r.patientName, null, 28)}
                      <div>
                        <div class="semibold">${r.patientName}</div>
                        <div class="text-sub">${r.patientId}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="semibold">${r.specialist}</div>
                    <div class="text-sub">${r.facility || 'Specialty Center'}</div>
                  </td>
                  <td><span class="tag-chip">${r.specialty}</span></td>
                  <td class="truncate" style="max-width:200px;" title="${r.reason}">
                    ${r.reason}
                  </td>
                  <td>${r.date}</td>
                  <td>${MedoraComponents.renderBadge(r.priority)}</td>
                  <td>${MedoraComponents.renderBadge(r.status)}</td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      <button class="btn btn-secondary btn-sm" onclick="TasksReferralsPage.openReferralDetailsModal('${r.id}')">
                        View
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

  function attachListeners(container) {
    const tabTasks = container.querySelector('#main-tab-tasks');
    const tabRefs = container.querySelector('#main-tab-referrals');

    if (tabTasks) tabTasks.onclick = () => { currentMainTab = 'tasks'; render(container); };
    if (tabRefs) tabRefs.onclick = () => { currentMainTab = 'referrals'; render(container); };

    const taskSelect = container.querySelector('#task-filter-select');
    if (taskSelect) {
      taskSelect.onchange = (e) => {
        taskStatusFilter = e.target.value;
        render(container);
      };
    }

    const refSelect = container.querySelector('#ref-filter-select');
    if (refSelect) {
      refSelect.onchange = (e) => {
        refStatusFilter = e.target.value;
        render(container);
      };
    }
  }

  function markTaskComplete(taskId) {
    MedoraStore.updateTaskStatus(taskId, 'Completed');
    MedoraComponents.showToast('Clinical task marked as Completed.', 'success');
    render(document.getElementById('page-content'));
  }

  function openReferralDetailsModal(refId) {
    const ref = MedoraStore.getReferrals().find(r => r.id === refId);
    if (!ref) return;

    const bodyHtml = `
      <div>
        <div style="background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong>${ref.patientName}</strong> (${ref.patientId})<br>
              <span class="text-sub">Referral ID: ${ref.id} · Priority: ${ref.priority}</span>
            </div>
            ${MedoraComponents.renderBadge(ref.status)}
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <div class="text-sub">Receiving Provider & Specialty:</div>
          <div style="font-weight:600; font-size:13.5px;">${ref.specialist} — ${ref.specialty}</div>
          <div class="text-sub">${ref.facility || 'Partner Specialty Clinic'}</div>
        </div>

        <div style="margin-bottom:12px;">
          <div class="text-sub">Clinical Reason for Specialist Consultation:</div>
          <div style="font-size:13px; line-height:1.5; background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            ${ref.reason}
          </div>
        </div>

        <div style="background:#F9FBFA; border-left:3px solid var(--mint-text); border-radius:0 6px 6px 0; padding:10px; font-size:11.5px; color:var(--text-secondary);">
          <strong>Referral Governance Status:</strong> Electronic transfer encrypted under simulated HIPAA direct protocol. Patient clinical summary attached.
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: `Specialist Referral Details — ${ref.id}`,
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraRouter.navigate('patients/chart?id=${ref.patientId}'); MedoraComponents.closeModal();">
          View Patient Chart
        </button>
      `
    });
  }

  return {
    render,
    markTaskComplete,
    openReferralDetailsModal
  };
})();
