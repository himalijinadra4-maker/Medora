/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — TASK MANAGEMENT (HADM-P1-013)
 * Searchable Department & Staff filters (Dept filters Staff), compact horizontal row,
 * Assign Task, View Details (with Reassignment/Escalation/Completion history), Reassign, Escalate, Complete.
 */

window.MedoraTaskManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'all';
  let tskSearch = '';
  let deptFilter = 'All';
  let staffFilter = 'All';
  let prioFilter = 'All';

  function render(container, subTab) {
    if (subTab === 'assign') {
      activeTab = 'all';
    } else if (subTab && ['all', 'pending', 'in-progress', 'completed', 'escalated'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();
    const canCreate = store.hasPermission('Task Management', 'create');
    const canEdit = store.hasPermission('Task Management', 'edit');

    const statusMap = {
      'pending': 'Pending',
      'in-progress': 'In Progress',
      'completed': 'Completed',
      'escalated': 'Escalated'
    };

    const staffPool = deptFilter === 'All'
      ? state.staff
      : state.staff.filter(s => s.departmentId === deptFilter);

    const filtered = state.tasks.filter(t => {
      const mTab = activeTab === 'all' || t.status === statusMap[activeTab];
      const q = tskSearch.toLowerCase();
      const mQ = !q || t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
      const mDept = deptFilter === 'All' || t.departmentId === deptFilter;
      const mStaff = staffFilter === 'All' || t.assignedTo === staffFilter;
      const mPrio = prioFilter === 'All' || t.priority === prioFilter;
      return mTab && mQ && mDept && mStaff && mPrio;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Task Management</h1>
          <p class="page-subtitle">Assign, track, reassign, and escalate operational tasks with consent-scoped patient visibility.</p>
        </div>
        <div class="page-header-actions">
          ${canCreate ? `<button type="button" class="btn btn-primary btn-sm" id="btn-assign-task">${icons.get('plus')} Assign Task</button>` : ''}
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all">All Tasks (${state.tasks.length})</button>
        <button class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" data-tab="pending">Pending</button>
        <button class="tab-btn ${activeTab === 'in-progress' ? 'active' : ''}" data-tab="in-progress">In Progress</button>
        <button class="tab-btn ${activeTab === 'completed' ? 'active' : ''}" data-tab="completed">Completed</button>
        <button class="tab-btn ${activeTab === 'escalated' ? 'active' : ''}" data-tab="escalated">Escalated</button>
      </div>

      <div class="filter-bar" style="gap:12px; align-items:center; flex-wrap:wrap;">
        <div class="search-input-wrap" style="flex:0 1 300px; min-width:260px; max-width:320px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="tsk-search" placeholder="Search Task ID or Title..." value="${tskSearch}" />
        </div>
        <div style="min-width:190px; max-width:220px;">
          ${comp.renderSearchableSelect({
            id: 'tsk-dept-filter',
            value: deptFilter,
            placeholder: 'All Departments',
            searchPlaceholder: 'Search department...',
            options: [{ value: 'All', label: 'All Departments' }, ...state.departments.map(d => ({ value: d.id, label: d.name, searchText: d.name }))]
          })}
        </div>
        <div style="min-width:190px; max-width:220px;">
          ${comp.renderSearchableSelect({
            id: 'tsk-staff-filter',
            value: staffFilter,
            placeholder: 'All Assigned Staff',
            searchPlaceholder: 'Search staff...',
            options: [{ value: 'All', label: 'All Assigned Staff' }, ...staffPool.map(s => ({ value: s.id, label: s.name, meta: s.role, searchText: `${s.name} ${s.role}` }))]
          })}
        </div>
        <select class="form-control" id="tsk-prio-filter" style="max-width:150px;">
          <option value="All">All Priorities</option>
          <option value="Urgent" ${prioFilter === 'Urgent' ? 'selected' : ''}>Urgent</option>
          <option value="High" ${prioFilter === 'High' ? 'selected' : ''}>High</option>
          <option value="Normal" ${prioFilter === 'Normal' ? 'selected' : ''}>Normal</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-tsk-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Task ID</th>
                <th>Title & Consent Scope</th>
                <th>Patient ID</th>
                <th>Department</th>
                <th>Assigned Staff</th>
                <th>Due Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(t => {
                const pat = t.patientId ? store.getPatient(t.patientId) : null;
                const dept = store.getDepartment(t.departmentId);
                const st = store.getStaff(t.assignedTo);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px; white-space:nowrap;">${t.id}</td>
                    <td>
                      <div style="font-weight:600;">${t.title}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${t.scopeNote}</div>
                    </td>
                    <td class="text-mono" style="font-size:12px;">${pat ? pat.mrn : 'N/A'}</td>
                    <td>${dept ? dept.name : t.departmentId}</td>
                    <td>${st ? st.name : t.assignedTo}</td>
                    <td class="text-mono" style="font-size:12px; white-space:nowrap;">${t.dueDate}</td>
                    <td><span class="badge ${t.priority === 'Urgent' ? 'badge-critical' : (t.priority === 'High' ? 'badge-warning' : 'badge-neutral')}">${t.priority}</span></td>
                    <td><span class="badge ${t.status === 'Completed' ? 'badge-success' : (t.status === 'Escalated' ? 'badge-critical' : 'badge-neutral')}">${t.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-tsk-view" data-id="${t.id}">View Details</button>
                      ${canEdit && t.status !== 'Completed' ? `
                        <button type="button" class="btn btn-secondary btn-xs btn-tsk-reassign" data-id="${t.id}">Reassign</button>
                        ${t.status !== 'Escalated' ? `<button type="button" class="btn btn-outline-danger btn-xs btn-tsk-escalate" data-id="${t.id}">Escalate</button>` : ''}
                        <button type="button" class="btn btn-secondary btn-xs btn-tsk-complete" data-id="${t.id}">Complete</button>
                      ` : ''}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center; padding:18px; color:var(--text-muted);">No matching tasks found for the selected filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    comp.bindSearchableSelects(container, (id, val) => {
      if (id === 'tsk-dept-filter') { deptFilter = val; staffFilter = 'All'; render(container); }
      if (id === 'tsk-staff-filter') { staffFilter = val; render(container); }
    });

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => { activeTab = btn.getAttribute('data-tab'); render(container); });
    });
    document.getElementById('tsk-search')?.addEventListener('input', (e) => {
      tskSearch = e.target.value; render(container);
      const sEl = document.getElementById('tsk-search');
      if (sEl) { sEl.focus(); sEl.setSelectionRange(sEl.value.length, sEl.value.length); }
    });
    document.getElementById('tsk-prio-filter')?.addEventListener('change', (e) => { prioFilter = e.target.value; render(container); });
    document.getElementById('btn-tsk-clear')?.addEventListener('click', () => {
      tskSearch = ''; deptFilter = 'All'; staffFilter = 'All'; prioFilter = 'All'; render(container);
    });

    document.getElementById('btn-assign-task')?.addEventListener('click', () => openAssignModal(store, state));

    container.querySelectorAll('.btn-tsk-view').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = state.tasks.find(x => x.id === btn.getAttribute('data-id'));
        if (!t) return;
        const st = store.getStaff(t.assignedTo);
        const dept = store.getDepartment(t.departmentId);
        const pat = t.patientId ? store.getPatient(t.patientId) : null;
        comp.openModal({
          title: `Task Details — ${t.id}`,
          width: '580px',
          bodyHtml: `
            <div class="split-grid-2" style="font-size:12.5px; gap:12px; margin-bottom:14px;">
              <div><strong>Title:</strong> ${t.title}</div>
              <div><strong>Status:</strong> <span class="badge ${t.status === 'Completed' ? 'badge-success' : 'badge-neutral'}">${t.status}</span></div>
              <div><strong>Department:</strong> ${dept ? dept.name : t.departmentId}</div>
              <div><strong>Assigned Staff:</strong> ${st ? st.name : t.assignedTo}</div>
              <div><strong>Assigned By:</strong> ${t.assignedBy || state.adminProfile.name}</div>
              <div><strong>Due Date & Time:</strong> ${t.dueDate}${t.dueTime ? ' ' + t.dueTime : ''}</div>
              <div><strong>Priority:</strong> ${t.priority}</div>
              <div><strong>Permitted Patient:</strong> ${pat ? `${pat.name} (${pat.mrn})` : 'None'}</div>
              ${t.description ? `<div style="grid-column:1 / -1;"><strong>Instructions:</strong> ${t.description}</div>` : ''}
            </div>
            <div style="font-size:12px; color:var(--text-secondary); padding:8px; background:#FAFAFA; border-radius:6px; margin-bottom:10px;">
              ${t.scopeNote}
            </div>
            ${(t.reassignmentHistory && t.reassignmentHistory.length) ? `<div style="font-size:12px; margin-bottom:6px;"><strong>Reassignment History:</strong> ${t.reassignmentHistory.map(h => `${h.from} → ${h.to} (${h.reason})`).join('; ')}</div>` : ''}
            ${t.escalatedTo ? `<div style="font-size:12px; margin-bottom:6px;"><strong>Escalated To:</strong> ${store.getStaff(t.escalatedTo)?.name || t.escalatedTo} (${t.escalationReason || ''})</div>` : ''}
            ${t.completedBy ? `<div style="font-size:12px;"><strong>Completed By:</strong> ${t.completedBy} on ${t.completedAt || ''} ${t.completionNotes ? '— ' + t.completionNotes : ''}</div>` : ''}
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    container.querySelectorAll('.btn-tsk-reassign').forEach(btn => {
      btn.addEventListener('click', () => openReassignModal(store, state, btn.getAttribute('data-id')));
    });

    container.querySelectorAll('.btn-tsk-escalate').forEach(btn => {
      btn.addEventListener('click', () => openEscalateModal(store, state, btn.getAttribute('data-id')));
    });

    container.querySelectorAll('.btn-tsk-complete').forEach(btn => {
      btn.addEventListener('click', () => openCompleteTaskModal(store, state, btn.getAttribute('data-id')));
    });

    if (subTab === 'assign') openAssignModal(store, state);
  }

  function openCompleteTaskModal(store, state, taskId) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    comp.openModal({
      title: `Complete Operational Task — ${t.id}`,
      width: '440px',
      bodyHtml: `
        <form id="form-complete-task">
          <p style="font-size:12.5px; margin-bottom:10px;">Confirm completion of <strong>${t.title}</strong>.</p>
          <div class="form-group">
            <label class="form-label">Completion Verification Notes</label>
            <textarea class="form-control" id="ct-notes" rows="2" placeholder="Optional verification notes..."></textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Complete</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-complete-task').addEventListener('submit', (e) => {
          e.preventDefault();
          const notes = document.getElementById('ct-notes').value.trim();
          comp.closeModal();
          store.update(s => {
            const target = s.tasks.find(x => x.id === taskId);
            if (target) {
              target.status = 'Completed';
              target.completedBy = s.adminProfile.name;
              target.completedAt = `${window.MedoraData.dates.today} ${new Date().toTimeString().slice(0, 5)}`;
              target.completionNotes = notes;
            }
            store.addAuditLog('Task Status', 'Task Management', 'Completed', `Marked task ${taskId} completed.`);
          });
          comp.showToast(`Task ${taskId} completed.`);
        });
      }
    });
  }

  function openReassignModal(store, state, taskId) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    const curStaff = store.getStaff(t.assignedTo);
    comp.openModal({
      title: `Reassign Task — ${t.id}`,
      width: '480px',
      bodyHtml: `
        <form id="form-reassign-task">
          <div class="form-group">
            <label class="form-label">Current Assigned Staff</label>
            <input type="text" class="form-control" value="${curStaff ? curStaff.name : t.assignedTo}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">New Assigned Staff <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'rt-new-staff',
              value: t.assignedTo,
              placeholder: 'Select staff...',
              searchPlaceholder: 'Search staff name or role...',
              options: state.staff.filter(s => s.status === 'Active').map(s => ({ value: s.id, label: `${s.name} (${s.role})`, searchText: `${s.name} ${s.role}` }))
            })}
          </div>
          <div class="form-group">
            <label class="form-label">Reassignment Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="rt-reason" placeholder="Reason for reassignment..." required />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Reassignment</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        document.getElementById('form-reassign-task').addEventListener('submit', (e) => {
          e.preventDefault();
          const newId = document.getElementById('rt-new-staff').value;
          const reason = document.getElementById('rt-reason').value.trim();
          comp.closeModal();
          store.update(s => {
            const target = s.tasks.find(x => x.id === taskId);
            if (target) {
              if (!Array.isArray(target.reassignmentHistory)) target.reassignmentHistory = [];
              target.reassignmentHistory.push({ from: curStaff ? curStaff.name : target.assignedTo, to: store.getStaff(newId)?.name || newId, reason });
              target.assignedTo = newId;
              target.reassignmentReason = reason;
            }
            store.addAuditLog('Task Reassignment', 'Task Management', 'Reassigned', `Reassigned task ${taskId} to ${newId}. Reason: ${reason}`);
          });
          comp.showToast(`Task ${taskId} reassigned.`);
        });
      }
    });
  }

  function openEscalateModal(store, state, taskId) {
    const t = state.tasks.find(x => x.id === taskId);
    if (!t) return;
    const curStaff = store.getStaff(t.assignedTo);
    const dept = store.getDepartment(t.departmentId);
    const supervisors = state.staff.filter(s => s.status !== 'Suspended' && ['Doctor', 'Nurse', 'Pharmacist', 'Lab Technician', 'Radiologist'].includes(s.role));

    comp.openModal({
      title: `Escalate Task — ${t.id}`,
      width: '540px',
      bodyHtml: `
        <div class="split-grid-2" style="padding:10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12px; margin-bottom:12px;">
          <div><strong>Task:</strong> ${t.title}</div>
          <div><strong>Assigned Staff:</strong> ${curStaff ? curStaff.name : t.assignedTo}</div>
          <div><strong>Department:</strong> ${dept ? dept.name : t.departmentId}</div>
          <div><strong>Due Date / Priority:</strong> ${t.dueDate} (${t.priority})</div>
        </div>
        <form id="form-escalate-task">
          <div class="form-group">
            <label class="form-label">Escalate To (Supervisor / Department Head) <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'et-recipient',
              value: supervisors[0]?.id || '',
              placeholder: 'Select supervisor...',
              searchPlaceholder: 'Search supervisor name or role...',
              options: supervisors.map(s => ({ value: s.id, label: `${s.name} (${s.role})`, searchText: `${s.name} ${s.role}` }))
            })}
          </div>
          <div class="form-group">
            <label class="form-label">Escalation Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="et-reason" placeholder="SLA delay / operational follow-up" required />
          </div>
          <div class="form-group">
            <label class="form-label">Additional Notes (Optional)</label>
            <input type="text" class="form-control" id="et-notes" placeholder="Additional context for recipient..." />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm">Confirm Escalation</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        document.getElementById('form-escalate-task').addEventListener('submit', (e) => {
          e.preventDefault();
          const recipientId = document.getElementById('et-recipient').value;
          const reason = document.getElementById('et-reason').value.trim();
          const rec = store.getStaff(recipientId);
          comp.closeModal();
          store.update(s => {
            const target = s.tasks.find(x => x.id === taskId);
            if (target) {
              target.status = 'Escalated';
              target.escalatedTo = recipientId;
              target.escalationReason = reason;
            }
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Escalation Notifications',
              title: `Task ${taskId} Escalated to ${rec ? rec.name : recipientId}`,
              message: `${t.title} — Reason: ${reason}`,
              time: window.MedoraData.dates.today,
              read: false
            });
            store.addAuditLog('Task Escalation', 'Task Management', 'Escalated', `Escalated task ${taskId} to ${rec ? rec.name : recipientId}. Reason: ${reason}`);
          });
          comp.showToast(`Task ${taskId} escalated to ${rec ? rec.name : recipientId}.`, 'warning');
        });
      }
    });
  }

  function openAssignModal(store, state) {
    const activeDepts = state.departments.filter(d => d.status === 'Active');
    comp.openModal({
      title: 'Assign Operational Task',
      width: '580px',
      bodyHtml: `
        <form id="form-assign-task">
          <div class="form-group">
            <label class="form-label">Task Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="at-title" placeholder="e.g. Registration document collection" required />
          </div>
          <div class="form-group">
            <label class="form-label">Task Description / Operational Instructions <span class="required">*</span></label>
            <textarea class="form-control" id="at-desc" rows="2" placeholder="Operational coordination instructions only (no clinical treatment tasks)" required></textarea>
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="at-dept">
                ${activeDepts.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assign To Staff <span class="required">*</span></label>
              <select class="form-control" id="at-staff" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Due Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="at-due" value="${window.MedoraData.dates.today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Due Time (Optional)</label>
              <input type="time" class="form-control" id="at-time" value="16:00" />
            </div>
            <div class="form-group">
              <label class="form-label">Priority</label>
              <select class="form-control" id="at-prio">
                <option value="Normal">Normal</option>
                <option value="High">High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Link Patient (Optional)</label>
              ${comp.renderSearchableSelect({
                id: 'at-pat',
                value: '',
                placeholder: '-- No Patient Linked --',
                searchPlaceholder: 'Search patient name or MRN...',
                options: [{ value: '', label: '-- No Patient Linked --' }, ...state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, searchText: `${p.name} ${p.mrn}` }))]
              })}
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Assign Task</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        const deptEl = document.getElementById('at-dept');
        const staffEl = document.getElementById('at-staff');
        const syncStaff = () => {
          const dId = deptEl.value;
          const pool = state.staff.filter(s => s.status === 'Active' && s.departmentId === dId);
          const list = pool.length ? pool : state.staff.filter(s => s.status === 'Active');
          staffEl.innerHTML = list.map(s => `<option value="${s.id}">${s.name} (${s.role})</option>`).join('');
        };
        deptEl.addEventListener('change', syncStaff);
        syncStaff();

        document.getElementById('form-assign-task').addEventListener('submit', (e) => {
          e.preventDefault();
          const newId = 'TSK-' + Math.floor(200 + Math.random() * 799);
          const title = document.getElementById('at-title').value.trim();
          const description = document.getElementById('at-desc').value.trim();
          const patId = document.getElementById('at-pat').value || null;
          comp.closeModal();
          store.update(s => {
            s.tasks.unshift({
              id: newId, title, description, patientId: patId,
              departmentId: deptEl.value,
              assignedTo: staffEl.value,
              assignedBy: s.adminProfile.name,
              dueDate: document.getElementById('at-due').value,
              dueTime: document.getElementById('at-time').value,
              priority: document.getElementById('at-prio').value,
              status: 'Pending',
              scopeNote: patId ? 'Consent-scoped administrative task only; clinical record masked.' : 'Operational facility task.'
            });
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Escalation Notifications', title: `New Task Assigned: ${newId}`,
              message: title, time: window.MedoraData.dates.today, read: false
            });
            store.addAuditLog('Task Assignment', 'Task Management', 'Created', `Assigned task ${newId}: ${title}.`);
          });
          comp.showToast(`Task ${newId} assigned.`);
        });
      }
    });
  }

  return { render };
})();
