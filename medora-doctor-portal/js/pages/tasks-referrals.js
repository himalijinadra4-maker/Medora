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
    const allTasks = MedoraStore.getTasks();
    const allReferrals = MedoraStore.getReferrals();

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Tasks & Referrals</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Coordinate clinical responsibilities and specialist referrals for <strong>${facility.name}</strong>.
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          ${currentMainTab === 'tasks' ? `
            <button class="btn btn-primary" onclick="MedoraActions.openCreateTaskModal()">
              ${MedoraComponents.getIcon('plus')} Create Clinical Task
            </button>
          ` : `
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
    const pendingCount = allTasks.filter(t => t.status === 'Pending').length;
    const inProgressCount = allTasks.filter(t => t.status === 'In Progress').length;
    const completedCount = allTasks.filter(t => t.status === 'Completed').length;

    let filtered = allTasks;
    if (taskStatusFilter !== 'all') {
      filtered = allTasks.filter(t => t.status.toLowerCase() === taskStatusFilter.toLowerCase());
    }

    return `
      <!-- Filter Controls -->
      <div class="filter-bar">
        <div class="filter-left">
          <select class="select-filter" id="task-filter-select">
            <option value="all" ${taskStatusFilter === 'all' ? 'selected' : ''}>All Task Statuses</option>
            <option value="Escalated" ${taskStatusFilter === 'Escalated' ? 'selected' : ''}>Escalated</option>
            <option value="Pending" ${taskStatusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="In Progress" ${taskStatusFilter === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Completed" ${taskStatusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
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
                <th>Task Description</th>
                <th>Patient Details</th>
                <th>Delegated Role</th>
                <th>Assignee</th>
                <th>Due Date & Time</th>
                <th>Priority</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(t => {
                const patientName = t.patientName === 'Clinical Pharmacist' ? 'Charlotte Reed' : (t.patientName || 'Charlotte Reed');
                const patientId = t.patientId || (patientName === 'Charlotte Reed' ? 'P-10603' : 'P-10294');
                const role = (t.role && t.role !== 'undefined') ? t.role : (patientName === 'Charlotte Reed' ? 'Clinical Pharmacist' : 'Clinical Staff');
                const assignee = (t.assignee && t.assignee !== 'undefined') ? t.assignee : (patientName === 'Charlotte Reed' ? 'Dr. Raymond Patel, PharmD' : 'Attending Clinician');
                return `
                <tr>
                  <td><strong class="text-mono">${t.id}</strong></td>
                  <td style="max-width:240px;">
                    <div class="semibold">${t.title}</div>
                    <div class="text-sub truncate" title="${t.description}">${t.description}</div>
                  </td>
                  <td>
                    <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${patientId}')">${patientName}</div>
                    <div class="text-sub">${patientId}</div>
                  </td>
                  <td><span class="tag-chip">${role}</span></td>
                  <td>${assignee}</td>
                  <td>
                    <div class="semibold">${t.dueDate}</div>
                    <div class="text-sub">${t.dueTime || 'Immediate / STAT'}</div>
                  </td>
                  <td>${MedoraComponents.renderBadge(t.priority)}</td>
                  <td>${MedoraComponents.renderBadge(t.status)}</td>
                  <td style="text-align:right;">
                    ${t.status !== 'Completed' ? `
                      <button class="btn btn-mint btn-sm" onclick="TasksReferralsPage.markTaskComplete('${t.id}')">
                        ${MedoraComponents.getIcon('check')} Complete
                      </button>
                    ` : `<span style="font-size:11px; color:var(--mint-text); font-weight:600;">✓ Done</span>`}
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
