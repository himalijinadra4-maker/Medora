/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — STAFF MANAGEMENT
 * Covers HADM-P1-003 (User Management), HADM-P1-004 (Role & Permission),
 * HADM-P1-006 (Doctor Management & Leave), HADM-P1-021 (Staff Scheduling),
 * and HADM-P1-034 (Healthcare Team Management).
 */

window.MedoraStaffManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'all';
  let selectedStaffId = null;

  // All Staff filters
  let searchQuery = '';
  let roleFilter = 'All';
  let deptFilter = 'All';
  let branchFilter = 'All';
  let statusFilter = 'All';

  // Staff Scheduling filters
  let schSearch = '';
  let schRole = 'All';
  let schDept = 'All';
  let schDate = '';

  const ROLE_GROUPS = [
    { group: 'Clinical Staff', roles: ['Doctor'] },
    { group: 'Nursing Staff', roles: ['Nurse'] },
    { group: 'Pharmacy Staff', roles: ['Pharmacist'] },
    { group: 'Laboratory Staff', roles: ['Lab Technician'] },
    { group: 'Imaging Staff', roles: ['Radiologist', 'Imaging Technician'] },
    { group: 'Allied Health Professionals', roles: ['Physiotherapist', 'Psychologist', 'Dietitian', 'Occupational Therapist', 'Speech Therapist'] },
    { group: 'Administrative Staff', roles: ['Receptionist', 'Billing Officer', 'Front Desk', 'Customer Support'] }
  ];

  const allStaffRoles = ROLE_GROUPS.flatMap(g => g.roles.map(role => ({ role, category: g.group })));
  const ADMIN_ROLES = ['Receptionist', 'Billing Officer', 'Front Desk', 'Customer Support'];
  const ALLIED_ROLES = ['Physiotherapist', 'Psychologist', 'Dietitian', 'Occupational Therapist', 'Speech Therapist'];
  const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function getCategoryForRole(role) {
    const found = allStaffRoles.find(r => r.role === role);
    return found ? found.category : 'Staff';
  }

  function getDepartmentsForRoleAndBranch(state, role, branchId) {
    const depts = state.departments || [];
    const byBranch = depts.filter(d => !d.branchId || d.branchId === branchId);
    const pool = byBranch.length ? byBranch : depts;
    if (role === 'Pharmacist') {
      const ph = pool.filter(d => /pharm/i.test(d.name));
      return ph.length ? ph : pool;
    }
    if (role === 'Lab Technician') {
      const lab = pool.filter(d => /lab|path/i.test(d.name));
      return lab.length ? lab : pool;
    }
    if (role === 'Radiologist' || role === 'Imaging Technician') {
      const img = pool.filter(d => /imag|rad/i.test(d.name));
      return img.length ? img : pool;
    }
    if (ADMIN_ROLES.includes(role)) {
      const adm = pool.filter(d => /recep|admit|admin|bill|front|support|outpatient|opd/i.test(d.name));
      return adm.length ? adm : pool;
    }
    return pool;
  }

  function formatLeavePeriod(lv) {
    if (!lv) return 'None';
    return lv.fromDate === lv.toDate ? lv.fromDate : `${lv.fromDate} – ${lv.toDate}`;
  }

  function calcDaysInclusive(fromDate, toDate) {
    if (!fromDate || !toDate) return 0;
    const d1 = new Date(fromDate + 'T00:00:00');
    const d2 = new Date(toDate + 'T00:00:00');
    if (isNaN(d1) || isNaN(d2) || d2 < d1) return 0;
    return Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
  }

  function hasLeaveOverlap(leaveRequests, staffId, fromDate, toDate, excludeId = null) {
    return (leaveRequests || []).some(lv => {
      if (lv.staffId !== staffId) return false;
      if (excludeId && lv.id === excludeId) return false;
      if (lv.status === 'Rejected' || lv.status === 'Cancelled') return false;
      return !(toDate < lv.fromDate || fromDate > lv.toDate);
    });
  }

  function render(container, subTab) {
    if (subTab === 'add') {
      activeTab = 'all';
      selectedStaffId = null;
    } else if (subTab && ['all', 'doctors', 'affiliations', 'scheduling', 'teams'].includes(subTab)) {
      activeTab = subTab;
      selectedStaffId = null;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    if (selectedStaffId) {
      renderStaffDetail(container, store, state, selectedStaffId);
      return;
    }

    const canCreate = store.hasPermission('Staff Management', 'create');
    const canEdit = store.hasPermission('Staff Management', 'edit');
    let contextualActionHtml = '';
    if (activeTab === 'all' && canCreate) {
      contextualActionHtml = `<button type="button" class="btn btn-primary btn-sm" id="btn-add-staff">${icons.get('plus')} Add Staff</button>`;
    } else if (activeTab === 'doctors' && canCreate) {
      contextualActionHtml = `<button type="button" class="btn btn-primary btn-sm" id="btn-add-doctor">${icons.get('plus')} Add Doctor</button>`;
    } else if (activeTab === 'affiliations' && canCreate) {
      contextualActionHtml = `<button type="button" class="btn btn-primary btn-sm" id="btn-invite-pro-top">${icons.get('plus')} Invite Existing Medora Professional</button>`;
    } else if (activeTab === 'scheduling' && canEdit) {
      contextualActionHtml = `<button type="button" class="btn btn-primary btn-sm" id="btn-assign-shift-top">${icons.get('plus')} Assign Shift</button>`;
    } else if (activeTab === 'teams' && canCreate) {
      contextualActionHtml = `<button type="button" class="btn btn-primary btn-sm" id="btn-create-team-top">${icons.get('plus')} Create Team</button>`;
    }

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Staff Management</h1>
          <p class="page-subtitle">Manage hospital personnel, doctors, professional affiliations, shift schedules, and healthcare teams.</p>
        </div>
        <div class="page-header-actions">${contextualActionHtml}</div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" data-tab="all">All Staff (${state.staff.length})</button>
        <button class="tab-btn ${activeTab === 'doctors' ? 'active' : ''}" data-tab="doctors">Doctor Management (${state.staff.filter(s => s.role === 'Doctor').length})</button>
        <button class="tab-btn ${activeTab === 'affiliations' ? 'active' : ''}" data-tab="affiliations">Affiliations (${state.affiliations.length})</button>
        <button class="tab-btn ${activeTab === 'scheduling' ? 'active' : ''}" data-tab="scheduling">Staff Scheduling</button>
        <button class="tab-btn ${activeTab === 'teams' ? 'active' : ''}" data-tab="teams">Healthcare Teams (${state.healthcareTeams.length})</button>
      </div>

      <div id="staff-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    document.getElementById('btn-add-staff')?.addEventListener('click', () => openStaffFormModal(store, state, null, false));
    document.getElementById('btn-add-doctor')?.addEventListener('click', () => openStaffFormModal(store, state, null, true));
    document.getElementById('btn-invite-pro-top')?.addEventListener('click', () => {
      openInviteProfessionalModal(store, store.getState());
    });
    document.getElementById('btn-assign-shift-top')?.addEventListener('click', () => openShiftModal(store, state, null));
    document.getElementById('btn-create-team-top')?.addEventListener('click', () => openCreateTeamModal(store, state));

    const el = document.getElementById('staff-tab-content');
    if (activeTab === 'all') renderAllStaff(el, store, state);
    if (activeTab === 'doctors') renderDoctors(el, store, state);
    if (activeTab === 'affiliations') renderAffiliations(el, store, state);
    if (activeTab === 'scheduling') renderScheduling(el, store, state);
    if (activeTab === 'teams') renderTeams(el, store, state);

    if (subTab === 'add') {
      openStaffFormModal(store, state, null, false);
    }
  }

  function renderAllStaff(el, store, state) {
    if (Array.isArray(state.staff) && !state.staff.some(x => x && x.id === 'STF-NUR-24')) {
      state.staff.push({
        id: 'STF-NUR-24',
        medoraProId: 'MPI-NUR-1024',
        portalAccountId: 'NUR-1024',
        linkedStaffId: 'EMP-024',
        name: 'Sarah Johnson, RN',
        role: 'Nurse',
        category: 'Clinical',
        designation: 'Registered Nurse',
        departmentId: (state.departments && state.departments[0]) ? state.departments[0].id : '',
        branchId: (state.branches && state.branches[0]) ? state.branches[0].id : '',
        status: 'Active',
        availability: 'On Duty',
        email: 'sarah.johnson@medora.org',
        phone: ''
      });
    }
    const canEdit = store.hasPermission('Staff Management', 'edit');
    const filtered = state.staff.filter(s => {
      const q = searchQuery.toLowerCase();
      const matchQ = !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || (s.medoraProId || '').toLowerCase().includes(q);
      const matchRole = roleFilter === 'All' || s.role === roleFilter;
      const matchDept = deptFilter === 'All' || s.departmentId === deptFilter;
      const matchBranch = branchFilter === 'All' || s.branchId === branchFilter;
      const matchStatus = statusFilter === 'All' || s.status === statusFilter;
      return matchQ && matchRole && matchDept && matchBranch && matchStatus;
    });

    el.innerHTML = `
      <div class="filter-bar">
        <div class="search-input-wrap">
          ${icons.get('search')}
          <input type="text" class="form-control" id="stf-search" placeholder="Search staff name, ID, or Medora Pro ID..." value="${searchQuery}" />
        </div>
        <select class="form-control" id="stf-role-filter">
          <option value="All">All Roles</option>
          ${allStaffRoles.map(r => `<option value="${r.role}" ${roleFilter === r.role ? 'selected' : ''}>${r.role}</option>`).join('')}
        </select>
        <select class="form-control" id="stf-dept-filter">
          <option value="All">All Departments</option>
          ${state.departments.map(d => `<option value="${d.id}" ${deptFilter === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
        </select>
        <select class="form-control" id="stf-branch-filter">
          <option value="All">All Branches</option>
          ${state.branches.map(b => `<option value="${b.id}" ${branchFilter === b.id ? 'selected' : ''}>${b.shortName}</option>`).join('')}
        </select>
        <select class="form-control" id="stf-status-filter">
          <option value="All">All Statuses</option>
          <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Suspended" ${statusFilter === 'Suspended' ? 'selected' : ''}>Suspended</option>
          <option value="Pending Verification" ${statusFilter === 'Pending Verification' ? 'selected' : ''}>Pending Verification</option>
        </select>
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Staff ID</th>
                <th>Staff Name</th>
                <th>Role / Specialty</th>
                <th>Department</th>
                <th>Branch</th>
                <th>Status</th>
                <th>Availability</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(s => {
                const dept = store.getDepartment(s.departmentId);
                const br = store.getBranch(s.branchId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${s.id}</td>
                    <td>
                      <div style="font-weight:600;">${s.name}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${s.medoraProId}</div>
                    </td>
                    <td>
                      <div>${s.role}</div>
                      <div style="font-size:11.5px; color:var(--text-secondary);">${s.specialty || s.designation || s.category}</div>
                    </td>
                    <td>${dept ? dept.name : 'Unassigned'}</td>
                    <td style="font-size:12px;">${br ? br.shortName : s.branchId}</td>
                    <td><span class="badge ${s.status === 'Active' ? 'badge-success' : (s.status === 'Pending Verification' ? 'badge-warning' : 'badge-critical')}">${s.status}</span></td>
                    <td><span class="badge ${s.status === 'Suspended' ? 'badge-critical' : (s.availability === 'On Leave' ? 'badge-warning' : 'badge-neutral')}">${s.status === 'Suspended' ? 'Unavailable — Suspended' : s.availability}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm btn-view-stf" data-id="${s.id}">View</button>
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm btn-edit-stf" data-id="${s.id}">Edit</button>` : ''}
                      ${canEdit ? `<button type="button" class="btn ${s.status === 'Suspended' ? 'btn-primary' : 'btn-outline-danger'} btn-sm btn-toggle-stf" data-id="${s.id}">${s.status === 'Suspended' ? 'Reactivate' : 'Suspend'}</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('stf-search')?.addEventListener('input', (e) => { searchQuery = e.target.value; renderAllStaff(el, store, store.getState()); });
    document.getElementById('stf-role-filter')?.addEventListener('change', (e) => { roleFilter = e.target.value; renderAllStaff(el, store, store.getState()); });
    document.getElementById('stf-dept-filter')?.addEventListener('change', (e) => { deptFilter = e.target.value; renderAllStaff(el, store, store.getState()); });
    document.getElementById('stf-branch-filter')?.addEventListener('change', (e) => { branchFilter = e.target.value; renderAllStaff(el, store, store.getState()); });
    document.getElementById('stf-status-filter')?.addEventListener('change', (e) => { statusFilter = e.target.value; renderAllStaff(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-stf').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedStaffId = btn.getAttribute('data-id');
        render(document.getElementById('module-view'));
      });
    });
    el.querySelectorAll('.btn-edit-stf').forEach(btn => {
      btn.addEventListener('click', () => {
        const st = state.staff.find(x => x.id === btn.getAttribute('data-id'));
        if (st) openStaffFormModal(store, state, st, false);
      });
    });
    el.querySelectorAll('.btn-toggle-stf').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const st = state.staff.find(x => x.id === id);
        if (!st) return;
        if (st.status === 'Suspended') {
          openReactivateStaffModal(store, state, st);
        } else {
          openSuspendStaffModal(store, state, st);
        }
      });
    });
  }

  function openSuspendStaffModal(store, state, st) {
    const dept = store.getDepartment(st.departmentId);
    const br = store.getBranch(st.branchId);
    const today = window.MedoraData.dates.today;
    const nowDt = `${today}T${new Date().toTimeString().slice(0, 5)}`;

    const upcomingAppts = (state.appointments || []).filter(a => a.doctorId === st.id && a.date >= today && a.status !== 'Cancelled');
    const activeAdms = (state.admissions || []).filter(a => a.doctorId === st.id && a.status === 'Active');
    const upcomingShifts = (state.staffSchedules || []).filter(sch => sch.staffId === st.id);
    const pendingTasks = (state.tasks || []).filter(t => t.assignedTo === st.id && t.status !== 'Completed');
    const hodDepts = (state.departments || []).filter(d => d.hodStaffId === st.id);
    const teamAssigns = (state.healthcareTeams || []).filter(t => t.memberIds.includes(st.id) || t.leadId === st.id);

    comp.openModal({
      title: 'Suspend Staff Member',
      width: '660px',
      bodyHtml: `
        <div class="split-grid-3" style="padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12px; margin-bottom:14px;">
          <div><strong>Staff Name:</strong> ${st.name}</div>
          <div><strong>Staff ID:</strong> <span class="text-mono">${st.id}</span></div>
          <div><strong>Role / Specialty:</strong> ${st.role}${st.specialty ? ` (${st.specialty})` : ''}</div>
          <div><strong>Department:</strong> ${dept ? dept.name : 'Unassigned'}</div>
          <div><strong>Facility & Branch:</strong> ${state.hospitalProfile.name} (${br ? br.shortName : st.branchId})</div>
          <div><strong>Current Status:</strong> <span class="badge badge-success">${st.status}</span></div>
        </div>

        <div style="padding:10px 12px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12px; color:var(--warning-text); margin-bottom:14px;">
          <strong>Operational Impact Assessment:</strong>
          ${upcomingAppts.length} upcoming appointment(s) • ${activeAdms.length} active inpatient responsibility(ies) • ${upcomingShifts.length} shift(s) • ${pendingTasks.length} pending task(s) • ${hodDepts.length} Dept Head assignment(s) • ${teamAssigns.length} healthcare team(s).
          <div style="margin-top:4px;">Suspension applies only to this facility affiliation. Existing records are flagged for safe handover/reassignment and are never deleted.</div>
        </div>

        <form id="form-suspend-staff">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Suspension Reason <span class="required">*</span></label>
              <select class="form-control" id="sus-reason" required>
                <option value="Credential / License Verification">Credential / License Verification</option>
                <option value="License Expiry">License Expiry</option>
                <option value="Administrative Investigation">Administrative Investigation</option>
                <option value="Policy Violation">Policy Violation</option>
                <option value="Security Concern">Security Concern</option>
                <option value="Authorized Management Decision">Authorized Management Decision</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Effective From <span class="required">*</span></label>
              <input type="datetime-local" class="form-control" id="sus-from" value="${nowDt}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Suspension Duration <span class="required">*</span></label>
              <select class="form-control" id="sus-dur">
                <option value="Until Further Notice">Until Further Notice</option>
                <option value="Fixed Period">Fixed Period</option>
              </select>
            </div>
            <div class="form-group" id="sus-end-wrap" style="display:none;">
              <label class="form-label">Suspension End Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sus-end" value="${window.MedoraData.dates.next5Days}" />
            </div>
            <div class="form-group">
              <label class="form-label">Supporting Document (Optional)</label>
              <input type="file" class="form-control" id="sus-doc" />
            </div>
            <div class="form-group">
              <label class="form-label">Suspended By</label>
              <input type="text" class="form-control" value="${state.adminProfile.name} (${state.adminProfile.adminId})" readonly />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Administrative Justification <span class="required">*</span></label>
            <textarea class="form-control" id="sus-just" rows="2" placeholder="Document formal administrative justification..." required></textarea>
          </div>
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; margin-bottom:12px; cursor:pointer;">
            <input type="checkbox" id="sus-confirm-cb" required />
            <span>I confirm facility-scoped suspension and handover flagging for ${st.name}.</span>
          </label>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm">Confirm Suspension</button>
          </div>
        </form>
      `,
      onMount: () => {
        const durEl = document.getElementById('sus-dur');
        const endWrap = document.getElementById('sus-end-wrap');
        durEl.addEventListener('change', () => {
          endWrap.style.display = durEl.value === 'Fixed Period' ? 'block' : 'none';
        });

        document.getElementById('form-suspend-staff').addEventListener('submit', (e) => {
          e.preventDefault();
          const reason = document.getElementById('sus-reason').value;
          const effFrom = document.getElementById('sus-from').value;
          const duration = durEl.value;
          const endDate = duration === 'Fixed Period' ? document.getElementById('sus-end').value : 'Until Further Notice';
          const justification = document.getElementById('sus-just').value.trim();
          const confirmed = document.getElementById('sus-confirm-cb').checked;
          if (!justification || !confirmed) {
            comp.showToast('Provide justification and check confirmation.', 'error');
            return;
          }
          const isFuture = effFrom.slice(0, 10) > today;
          comp.closeModal();
          store.update(s => {
            const target = s.staff.find(x => x.id === st.id);
            if (!target) return;
            if (!Array.isArray(target.suspensionHistory)) target.suspensionHistory = [];
            target.suspensionHistory.unshift({
              id: 'SUS-' + Math.floor(100 + Math.random() * 899),
              reason,
              effectiveFrom: effFrom.replace('T', ' '),
              duration,
              endDate,
              justification,
              suspendedBy: `${s.adminProfile.name} (${s.adminProfile.adminId})`,
              status: isFuture ? 'Scheduled' : 'Active Suspension',
              reactivation: null
            });
            if (!isFuture) {
              target.status = 'Suspended';
              target.availability = 'Unavailable — Suspended';
              if (window.MedoraBridge && (target.linkedStaffId || target.id)) {
                const empKey = target.linkedStaffId || target.id;
                const existingEmp = window.MedoraBridge.findById('employees', empKey) || { id: empKey };
                window.MedoraBridge.upsert('employees', Object.assign({}, existingEmp, { id: empKey, accountStatus: 'Suspended', suspendedReason: reason, suspendedAt: new Date().toISOString() }), 'medora-facility-admin-portal');
                window.MedoraBridge.notify({ title: `Account Suspended: ${target.name}`, targetPortal: 'all', staffId: empKey, sourcePortal: 'medora-facility-admin-portal' });
              }
              upcomingAppts.forEach(a => {
                const appt = s.appointments.find(x => x.id === a.id);
                if (appt) appt.rescheduleRequired = true;
              });
              pendingTasks.forEach(t => {
                const tsk = s.tasks.find(x => x.id === t.id);
                if (tsk) tsk.reassignmentNeeded = true;
              });
            }
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Staff Governance',
              title: `${isFuture ? 'Scheduled ' : ''}Staff Suspension: ${target.name}`,
              message: `${reason} (Effective ${effFrom.replace('T', ' ')}). ${upcomingAppts.length} appointment(s) & ${pendingTasks.length} task(s) flagged for handover.`,
              time: today,
              read: false
            });
            store.addAuditLog('Staff Suspension', 'Staff Management', isFuture ? 'Scheduled' : 'Suspended', `${isFuture ? 'Scheduled suspension' : 'Suspended'} ${target.name} (${target.id}). Reason: ${reason}.`);
          });
          comp.showToast(isFuture ? `Future suspension scheduled for ${st.name}.` : `${st.name} suspended within facility scope.`);
        });
      }
    });
  }

  function openReactivateStaffModal(store, state, st) {
    const today = window.MedoraData.dates.today;
    const latestSus = (st.suspensionHistory && st.suspensionHistory[0]) || null;

    comp.openModal({
      title: 'Reactivate Staff Member',
      width: '560px',
      bodyHtml: `
        <div class="split-grid-2" style="padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px; margin-bottom:14px;">
          <div><strong>Staff Name & ID:</strong> ${st.name} (<span class="text-mono">${st.id}</span>)</div>
          <div><strong>Current Status:</strong> <span class="badge badge-critical">${st.status}</span></div>
          <div><strong>Previous Suspension Reason:</strong> ${latestSus ? latestSus.reason : 'Not recorded'}</div>
          <div><strong>Suspension Start Date:</strong> <span class="text-mono">${latestSus ? latestSus.effectiveFrom : 'Not recorded'}</span></div>
        </div>
        <form id="form-reactivate-staff">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Effective Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="re-date" value="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Reactivated By</label>
              <input type="text" class="form-control" value="${state.adminProfile.name} (${state.adminProfile.adminId})" readonly />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Reactivation Reason <span class="required">*</span></label>
            <textarea class="form-control" id="re-reason" rows="2" placeholder="e.g. Credentials verified and cleared for duty" required></textarea>
          </div>
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; margin-bottom:8px; cursor:pointer;">
            <input type="checkbox" id="re-cred-cb" required />
            <span>Credential / Eligibility verification confirmed for ${st.role}.</span>
          </label>
          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; margin-bottom:12px; cursor:pointer;">
            <input type="checkbox" id="re-confirm-cb" required />
            <span>Confirm reactivation (previously reassigned tasks/cancelled appointments remain unchanged).</span>
          </label>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Reactivation</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-reactivate-staff').addEventListener('submit', (e) => {
          e.preventDefault();
          const reason = document.getElementById('re-reason').value.trim();
          const effDate = document.getElementById('re-date').value;
          comp.closeModal();
          store.update(s => {
            const target = s.staff.find(x => x.id === st.id);
            if (!target) return;
            target.status = 'Active';
            if (window.MedoraBridge && (target.linkedStaffId || target.id)) {
              const empKey = target.linkedStaffId || target.id;
              const existingEmp = window.MedoraBridge.findById('employees', empKey) || { id: empKey };
              window.MedoraBridge.upsert('employees', Object.assign({}, existingEmp, { id: empKey, accountStatus: 'Active', reactivatedAt: new Date().toISOString() }), 'medora-facility-admin-portal');
              window.MedoraBridge.notify({ title: `Account Reactivated: ${target.name}`, targetPortal: 'all', staffId: empKey, sourcePortal: 'medora-facility-admin-portal' });
            }
            store.syncStaffLeaveDates(target.id);
            if (target.suspensionHistory && target.suspensionHistory[0]) {
              target.suspensionHistory[0].status = 'Reactivated';
              target.suspensionHistory[0].reactivation = {
                date: effDate,
                reason,
                reactivatedBy: `${s.adminProfile.name} (${s.adminProfile.adminId})`
              };
            }
            store.addAuditLog('Staff Reactivation', 'Staff Management', 'Reactivated', `Reactivated ${target.name} (${target.id}) effective ${effDate}. Reason: ${reason}`);
          });
          comp.showToast(`${st.name} reactivated.`);
        });
      }
    });
  }

  function renderStaffDetail(container, store, state, staffId) {
    const s = store.getStaff(staffId);
    if (!s) { selectedStaffId = null; render(container); return; }
    const dept = store.getDepartment(s.departmentId);
    const br = store.getBranch(s.branchId);
    const schedules = state.staffSchedules.filter(sch => sch.staffId === s.id);
    const canEdit = store.hasPermission('Staff Management', 'edit');

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-back-staff" style="margin-bottom:8px;">${icons.get('chevronLeft')} Back to Staff Directory</button>
          <h1 class="page-title">${s.name}</h1>
          <p class="page-subtitle">${s.role} • Staff ID: <span class="text-mono">${s.id}</span> • Medora Pro ID: <span class="text-mono">${s.medoraProId}</span></p>
        </div>
        <div class="page-header-actions">
          ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-detail-edit-stf">Edit Profile</button>` : ''}
          ${canEdit ? `<button type="button" class="btn btn-outline-danger btn-sm" id="btn-remove-facility-stf">Remove Hospital Affiliation</button>` : ''}
        </div>
      </div>

      <div class="split-grid-2">
        <div class="card" style="padding:18px;">
          <h3 style="margin-bottom:12px;">Personal & Professional Information</h3>
          <div style="display:grid; gap:8px; font-size:13px;">
            <div><strong>Category:</strong> ${s.category}</div>
            <div><strong>Specialty / Designation:</strong> ${s.specialty || s.designation || 'N/A'}</div>
            <div><strong>Qualifications:</strong> ${s.qualifications || 'Verified Credential'}</div>
            <div><strong>License / Reg No.:</strong> <span class="text-mono">${s.licenseNumber || 'N/A'}</span> (<span class="badge badge-mint">${s.licenseStatus || 'N/A'}</span>)</div>
            <div><strong>Email:</strong> ${s.email}</div>
            <div><strong>Phone:</strong> ${s.phone}</div>
          </div>
        </div>

        <div class="card" style="padding:18px;">
          <h3 style="margin-bottom:12px;">Facility Assignment & Status</h3>
          <div style="display:grid; gap:8px; font-size:13px;">
            <div><strong>Assigned Department:</strong> ${dept ? dept.name : 'Unassigned'}</div>
            <div><strong>Assigned Branch:</strong> ${br ? br.name : s.branchId}</div>
            <div><strong>Account Status:</strong> <span class="badge ${s.status === 'Active' ? 'badge-success' : 'badge-critical'}">${s.status}</span></div>
            <div><strong>Availability:</strong> <span class="badge ${s.status === 'Suspended' ? 'badge-critical' : 'badge-neutral'}">${s.status === 'Suspended' ? 'Unavailable — Suspended' : s.availability}</span></div>
            <div><strong>Assigned Shifts:</strong> ${schedules.length ? schedules.map(sch => `${sch.shiftType} (${sch.startTime}-${sch.endTime})`).join(', ') : 'None assigned'}</div>
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:16px;" id="medoraIdentityLinkCard">
        <div class="card-header"><div class="card-title">${icons.get('shield')}<span>Portal Account ↔ HR Employee Link</span></div></div>
        <div style="padding:16px 18px;font-size:13px;" id="medoraIdentityLinkBody"></div>
      </div>

      <div class="card" style="margin-top:16px;">
        <div class="card-header"><div class="card-title">${icons.get('audit')}<span>Suspension & Reactivation History</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead><tr><th>Ref</th><th>Reason</th><th>Effective From</th><th>Duration / End</th><th>Acting Admin</th><th>Status</th><th>Reactivation Details</th></tr></thead>
            <tbody>
              ${(s.suspensionHistory && s.suspensionHistory.length) ? s.suspensionHistory.map(h => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${h.id}</td>
                  <td>${h.reason}</td>
                  <td class="text-mono" style="font-size:12px;">${h.effectiveFrom}</td>
                  <td style="font-size:12px;">${h.duration}${h.endDate && h.endDate !== 'Until Further Notice' ? ` (${h.endDate})` : ''}</td>
                  <td style="font-size:12px;">${h.suspendedBy}</td>
                  <td><span class="badge ${h.status === 'Reactivated' ? 'badge-success' : 'badge-critical'}">${h.status}</span></td>
                  <td style="font-size:12px;">${h.reactivation ? `${h.reactivation.date} by ${h.reactivation.reactivatedBy} — ${h.reactivation.reason}` : '—'}</td>
                </tr>
              `).join('') : `<tr><td colspan="7" style="text-align:center; padding:16px; color:var(--text-muted);">No suspension or reactivation history recorded.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('btn-back-staff').addEventListener('click', () => {
      selectedStaffId = null;
      render(container);
    });
    document.getElementById('btn-detail-edit-stf')?.addEventListener('click', () => openStaffFormModal(store, state, s, false));
    document.getElementById('btn-remove-facility-stf')?.addEventListener('click', () => {
      comp.confirmAction({
        title: 'Remove Facility Affiliation',
        message: `Remove <strong>${s.name}</strong> from ${state.hospitalProfile.name}? Their universal Medora professional identity (<span class="text-mono">${s.medoraProId}</span>) and historical patient records will be preserved.`,
        confirmLabel: 'Remove Affiliation',
        danger: true,
        onConfirm: () => {
          store.update(st => {
            st.staff = st.staff.filter(x => x.id !== s.id);
            store.addAuditLog('Staff Affiliation', 'Staff Management', 'Removed', `Removed facility affiliation for ${s.name} (${s.medoraProId}); universal Medora identity preserved.`);
          });
          selectedStaffId = null;
          comp.showToast('Hospital affiliation removed. Universal Medora identity preserved.');
        }
      });
    });

    // Portal Account <-> HR Employee Identity Linking (MedoraIdentity)
    const linkBody = container.querySelector('#medoraIdentityLinkBody');
    if (linkBody && window.MedoraIdentity) {
      const renderLinkPanel = () => {
        const portalKey = String(s.role || 'staff').toLowerCase().includes('nurse') ? 'nurse-portal'
          : String(s.role || '').toLowerCase().includes('doctor') ? 'medora-doctor-portal'
          : String(s.role || '').toLowerCase().includes('lab') ? 'laboratory-portal'
          : String(s.role || '').toLowerCase().includes('reception') ? 'medora-reception-portal'
          : String(s.role || '').toLowerCase().includes('bill') ? 'medora-billing-portal'
          : String(s.role || '').toLowerCase().includes('imag') ? 'medora-imaging-portal'
          : String(s.role || '').toLowerCase().includes('radio') ? 'MEDORA-Radiologist-Portal'
          : 'medora-facility-admin-portal';
        const portalAcctId = s.portalAccountId || (allLinks.find(l => l.status === 'Active')?.portalAccountId) || '';
        const linkedId = portalAcctId ? window.MedoraIdentity.getLinkedStaffId(portalKey, portalAcctId) : null;
        const activeLink = portalAcctId ? allLinks.find(l => l.portalAccountId === portalAcctId && l.status === 'Active') : null;
        const hrEmps = window.MedoraBridge ? window.MedoraBridge.list('employees') : [];
        const options = hrEmps.map(e => `<option value="${e.id}" ${linkedId === e.id ? 'selected' : ''}>${e.id} — ${e.name} (${e.department || 'General'})</option>`).join('');
        linkBody.innerHTML = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;margin-bottom:12px;">
            <div><strong>Facility Staff ID:</strong> <span class="text-mono">${s.id}</span></div>
            <div><strong>Portal Account ID:</strong> <span class="text-mono">${portalAcctId || 'Not Specified'}</span></div>
            <div><strong>Portal Scope:</strong> ${portalKey}</div>
            <div><strong>Linked HR Employee ID:</strong> <span class="text-mono">${linkedId || 'Unlinked'}</span></div>
            <div><strong>Status:</strong> <span class="badge ${linkedId ? 'badge-success' : 'badge-warning'}">${linkedId ? 'Linked' : 'Unlinked'}</span></div>
            <div><strong>Last Linked:</strong> ${activeLink ? activeLink.linkedAt.slice(0, 10) : '—'}</div>
            <div><strong>Linked By:</strong> ${activeLink ? activeLink.linkedBy : '—'}</div>
          </div>
          ${canEdit ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <input type="text" id="midPortalAcctInput" class="form-control" placeholder="Portal Account ID (e.g. NUR-1024)" value="${portalAcctId}" style="max-width:210px;">
              <select id="midHrEmpSelect" class="form-control" style="max-width:280px;">
                <option value="">-- Select HR Employee --</option>
                ${options}
              </select>
              <button type="button" class="btn btn-primary btn-sm" id="btnMidLink">${linkedId ? 'Reassign Link' : 'Link Account'}</button>
              ${linkedId ? `<button type="button" class="btn btn-outline-danger btn-sm" id="btnMidUnlink">Unlink Account</button>` : ''}
            </div>
            <div id="midLinkMsg" style="margin-top:8px;font-size:12px;"></div>
          ` : `<div style="font-size:12px;color:#6B7280;">Read-only: edit permission required to modify account links.</div>`}
        `;
        const linkBtn = linkBody.querySelector('#btnMidLink');
        if (linkBtn) {
          linkBtn.addEventListener('click', () => {
            const acctVal = (linkBody.querySelector('#midPortalAcctInput')?.value || '').trim();
            const hrId = linkBody.querySelector('#midHrEmpSelect')?.value || '';
            const msgEl = linkBody.querySelector('#midLinkMsg');
            if (!acctVal || !hrId) { if (msgEl) { msgEl.style.color = '#DC2626'; msgEl.textContent = 'Enter a Portal Account ID and select an HR employee.'; } return; }
            // Validate target HR employee exists BEFORE removing any previous link
            const hrTarget = window.MedoraBridge ? window.MedoraBridge.findById('employees', hrId) : null;
            if (window.MedoraBridge && !hrTarget) {
              if (msgEl) { msgEl.style.color = '#DC2626'; msgEl.textContent = `HR employee '${hrId}' not found. Previous link preserved.`; }
              return;
            }
            if (linkedId && linkedId !== hrId) {
              if (!window.confirm(`Reassign ${acctVal} from ${linkedId} to ${hrId}?`)) return;
              const ul = window.MedoraIdentity.unlinkAccount(portalKey, acctVal, state.adminProfile?.name || 'Facility Admin');
              if (!ul.ok) { if (msgEl) { msgEl.style.color = '#DC2626'; msgEl.textContent = ul.error; } return; }
            }
            const res = window.MedoraIdentity.linkAccount({ portal: portalKey, portalAccountId: acctVal, hrEmployeeId: hrId, role: s.role, linkedBy: state.adminProfile?.name || 'Facility Admin' });
            if (res.ok) {
              s.portalAccountId = acctVal;
              s.linkedStaffId = hrId;
              comp.showToast(`Linked ${acctVal} to HR employee ${hrId}.`);
              renderLinkPanel();
            } else if (msgEl) {
              msgEl.style.color = '#DC2626';
              msgEl.textContent = res.error;
            }
          });
        }
        const unlinkBtn = linkBody.querySelector('#btnMidUnlink');
        if (unlinkBtn) {
          unlinkBtn.addEventListener('click', () => {
            if (!portalAcctId || !window.confirm(`Unlink portal account ${portalAcctId} from HR employee ${linkedId}?`)) return;
            const ul = window.MedoraIdentity.unlinkAccount(portalKey, portalAcctId, state.adminProfile?.name || 'Facility Admin');
            if (!ul.ok) { comp.showToast(ul.error || 'Failed to unlink account.'); return; }
            s.linkedStaffId = null;
            comp.showToast(`Unlinked ${portalAcctId} from ${linkedId}.`);
            renderLinkPanel();
          });
        }
      };
      renderLinkPanel();
    }
  }

  // =========================================================================
  // ADD / EDIT STAFF MEMBER MODAL (HADM-P1-003 / P1-004 / P1-006)
  // =========================================================================
  function openStaffFormModal(store, state, existing = null, doctorOnlyMode = false) {
    const initialRole = existing ? existing.role : (doctorOnlyMode ? 'Doctor' : 'Doctor');
    const initialBranch = existing ? existing.branchId : (state.ui.activeBranchId || state.branches[0]?.id);
    const modalTitle = existing
      ? `Edit Staff — ${existing.name}`
      : (doctorOnlyMode ? 'Add Doctor' : 'Add New Staff Member');
    const submitLabel = existing
      ? 'Save Staff Changes'
      : (doctorOnlyMode ? 'Add Doctor' : 'Add Staff Member');

    comp.openModal({
      title: modalTitle,
      width: '640px',
      bodyHtml: `
        <form id="form-staff-member" novalidate>
          <div id="sf-dup-alert" style="display:none; padding:10px 12px; margin-bottom:12px; border-radius:6px; background:var(--warning-bg); border:1px solid var(--warning-border); color:var(--warning-text); font-size:12.5px;"></div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="sf-name" value="${existing ? existing.name : ''}" placeholder="e.g. Dr. Kwabena Mensah" required />
            </div>
            <div class="form-group">
              <label class="form-label">Role <span class="required">*</span></label>
              <select class="form-control" id="sf-role" ${doctorOnlyMode && !existing ? 'disabled' : ''}>
                ${ROLE_GROUPS.map(g => `
                  <optgroup label="${g.group}">
                    ${g.roles.map(r => `<option value="${r}" ${initialRole === r ? 'selected' : ''}>${r}</option>`).join('')}
                  </optgroup>
                `).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch <span class="required">*</span></label>
              <select class="form-control" id="sf-branch">
                ${state.branches.map(b => `<option value="${b.id}" ${initialBranch === b.id ? 'selected' : ''}>${b.shortName} (${b.name})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="sf-dept"></select>
            </div>
            <div class="form-group" id="sf-spec-group">
              <label class="form-label" id="sf-spec-label">Specialty / Designation</label>
              <input type="text" class="form-control" id="sf-spec" value="${existing ? (existing.specialty || existing.designation || '') : ''}" placeholder="e.g. Cardiology" />
            </div>
            <div class="form-group" id="sf-lic-group">
              <label class="form-label" id="sf-lic-label">License / Professional Registration No.</label>
              <input type="text" class="form-control text-mono" id="sf-lic" value="${existing ? (existing.licenseNumber || '') : ''}" placeholder="e.g. MDC-GH-..." />
            </div>
            <div class="form-group" id="sf-unit-group" style="display:none; grid-column:1 / -1;">
              <label class="form-label" id="sf-unit-label">Assigned Unit</label>
              <select class="form-control" id="sf-unit"></select>
            </div>
            <div class="form-group">
              <label class="form-label">Email Address <span class="required">*</span></label>
              <input type="email" class="form-control" id="sf-email" value="${existing ? existing.email : ''}" placeholder="staff@stjude-health.org" required />
            </div>
            <div class="form-group">
              <label class="form-label">Phone Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="sf-phone" value="${existing ? existing.phone : ''}" placeholder="+233 24 555 0100" required />
            </div>
          </div>
          <div style="font-size:11.5px; color:var(--text-secondary); margin-top:4px;">
            Internal Staff ID is generated automatically upon saving. Existing Medora professionals should be invited via the <strong>Affiliations</strong> tab.
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${submitLabel}</button>
          </div>
        </form>
      `,
      onMount: () => {
        const roleEl = document.getElementById('sf-role');
        const branchEl = document.getElementById('sf-branch');
        const deptEl = document.getElementById('sf-dept');
        const specGroup = document.getElementById('sf-spec-group');
        const specLabel = document.getElementById('sf-spec-label');
        const specInput = document.getElementById('sf-spec');
        const licGroup = document.getElementById('sf-lic-group');
        const licLabel = document.getElementById('sf-lic-label');
        const licInput = document.getElementById('sf-lic');
        const unitGroup = document.getElementById('sf-unit-group');
        const unitLabel = document.getElementById('sf-unit-label');
        const unitSelect = document.getElementById('sf-unit');

        function syncDynamicFields() {
          const role = roleEl.value;
          const branchId = branchEl.value;
          const depts = getDepartmentsForRoleAndBranch(state, role, branchId);
          const prevDept = existing ? existing.departmentId : deptEl.value;
          deptEl.innerHTML = depts.map(d => `<option value="${d.id}" ${prevDept === d.id ? 'selected' : ''}>${d.name}</option>`).join('');

          unitGroup.style.display = 'none';
          licGroup.style.display = 'block';
          specGroup.style.display = 'block';

          if (role === 'Doctor') {
            specLabel.innerHTML = 'Specialty <span class="required">*</span>';
            specInput.placeholder = 'e.g. Cardiology, Pediatrics, General Medicine';
            licLabel.innerHTML = 'Professional License / Registration No. <span class="required">*</span>';
            licInput.placeholder = 'e.g. MDC-GH-48210';
          } else if (role === 'Nurse') {
            specLabel.innerHTML = 'Nursing Designation <span class="required">*</span>';
            specInput.placeholder = 'e.g. Senior Nursing Officer, ICU Nurse';
            licLabel.innerHTML = 'Nursing Registration No. <span class="required">*</span>';
            licInput.placeholder = 'e.g. NMC-GH-11294';
          } else if (role === 'Pharmacist') {
            specLabel.innerHTML = 'Pharmacy Designation';
            specInput.placeholder = 'e.g. Clinical Pharmacist';
            licLabel.innerHTML = 'Pharmacy Registration No. <span class="required">*</span>';
            licInput.placeholder = 'e.g. PC-GH-33021';
            unitGroup.style.display = 'block';
            unitLabel.textContent = 'Assigned Pharmacy';
            unitSelect.innerHTML = `<option value="Main Dispensary">Main Inpatient & OPD Pharmacy</option><option value="Satellite Pharmacy">Satellite Branch Pharmacy</option>`;
          } else if (role === 'Lab Technician') {
            specLabel.innerHTML = 'Laboratory Discipline';
            specInput.placeholder = 'e.g. Hematology & Microbiology';
            licLabel.innerHTML = 'Lab Registration No. <span class="required">*</span>';
            licInput.placeholder = 'e.g. AHPC-LAB-8812';
            unitGroup.style.display = 'block';
            unitLabel.textContent = 'Assigned Laboratory';
            unitSelect.innerHTML = `<option value="Central Clinical Lab">Central Clinical Laboratory</option><option value="Microbiology Lab">Microbiology & Pathology Unit</option>`;
          } else if (role === 'Radiologist' || role === 'Imaging Technician') {
            specLabel.innerHTML = role === 'Radiologist' ? 'Imaging Subspecialty' : 'Modality Specialty';
            specInput.placeholder = 'e.g. Diagnostic Radiology / CT & MRI';
            licLabel.innerHTML = 'Professional Registration No. <span class="required">*</span>';
            licInput.placeholder = 'e.g. MDC-RAD-2201';
            unitGroup.style.display = 'block';
            unitLabel.textContent = 'Assigned Imaging Center';
            unitSelect.innerHTML = `<option value="Diagnostic Imaging Center">Diagnostic Imaging Center (CT / MRI / X-Ray)</option><option value="Ultrasound Suite">Ultrasound & Mammography Suite</option>`;
          } else if (ALLIED_ROLES.includes(role)) {
            specLabel.innerHTML = 'Specialty / Professional Designation <span class="required">*</span>';
            specInput.placeholder = `e.g. Senior ${role}`;
            licLabel.innerHTML = 'Registration Details (if applicable)';
            licInput.placeholder = 'e.g. AHPC-GH-...';
          } else {
            // Administrative Staff: hide clinical specialty & professional license
            specLabel.innerHTML = 'Administrative Designation';
            specInput.placeholder = `e.g. Senior ${role}`;
            licGroup.style.display = 'none';
            licInput.value = '';
          }
        }

        roleEl.addEventListener('change', syncDynamicFields);
        branchEl.addEventListener('change', syncDynamicFields);
        syncDynamicFields();

        document.getElementById('form-staff-member').addEventListener('submit', (e) => {
          e.preventDefault();
          const dupAlert = document.getElementById('sf-dup-alert');
          dupAlert.style.display = 'none';

          const name = document.getElementById('sf-name').value.trim();
          const role = roleEl.value;
          const branchId = branchEl.value;
          const deptId = deptEl.value;
          const spec = specInput.value.trim();
          const lic = licInput.value.trim();
          const email = document.getElementById('sf-email').value.trim();
          const phone = document.getElementById('sf-phone').value.trim();
          const assignedUnit = unitGroup.style.display !== 'none' ? unitSelect.value : '';

          if (!name || !role || !deptId || !branchId || !email || !phone) {
            comp.showToast('Please fill in all required fields.', 'error');
            return;
          }
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            comp.showToast('Please enter a valid email address.', 'error');
            return;
          }
          if (!/^[+\d\s()-]{7,20}$/.test(phone)) {
            comp.showToast('Please enter a valid phone number.', 'error');
            return;
          }
          if ((role === 'Doctor' || role === 'Nurse' || ALLIED_ROLES.includes(role)) && !spec) {
            comp.showToast('Specialty / Designation is required for this role.', 'error');
            return;
          }
          if (['Doctor', 'Nurse', 'Pharmacist', 'Lab Technician', 'Radiologist', 'Imaging Technician'].includes(role) && !lic) {
            comp.showToast('Professional License / Registration Number is required for this role.', 'error');
            return;
          }

          // Check existing Medora professional / duplicate staff account
          if (!existing) {
            const dupStaff = state.staff.find(s =>
              s.email.toLowerCase() === email.toLowerCase() ||
              s.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '') ||
              (lic && s.licenseNumber && s.licenseNumber.toLowerCase() === lic.toLowerCase())
            );
            const dupAff = state.affiliations.find(a =>
              a.name.toLowerCase() === name.toLowerCase()
            );
            if (dupStaff || dupAff) {
              const refId = dupStaff ? dupStaff.medoraProId : dupAff.medoraProId;
              dupAlert.innerHTML = `
                <strong>Existing Medora Professional / Duplicate Account Detected (${refId}):</strong>
                An account or professional identity with matching email, phone, or license already exists.
                Please use the <strong>Affiliations</strong> workflow (<a href="#/staff-management/affiliations" onclick="window.MedoraComponents.closeModal()" style="color:inherit; text-decoration:underline;">Invite Existing Medora Professional</a>) instead of creating a duplicate identity.
              `;
              dupAlert.style.display = 'block';
              return;
            }
          }

          const category = getCategoryForRole(role);
          const isClinical = !ADMIN_ROLES.includes(role);
          const payload = {
            name,
            role,
            category,
            departmentId: deptId,
            branchId,
            specialty: isClinical ? (spec || role) : '',
            designation: !isClinical ? (spec || role) : (spec || role),
            assignedUnit,
            licenseNumber: isClinical ? (lic || 'Pending Verification') : 'N/A (Administrative)',
            email,
            phone
          };

          const newName = name;
          const newRole = role;
          comp.closeModal();
          store.update(s => {
            if (existing) {
              const target = s.staff.find(x => x.id === existing.id);
              if (target) Object.assign(target, payload);
              store.addAuditLog('Staff Update', 'Staff Management', 'Updated', `Updated staff profile for ${newName} (${newRole}).`);
            } else {
              const newId = 'STF-' + Math.floor(1000 + Math.random() * 8999);
              s.staff.unshift({
                id: newId,
                medoraProId: 'MPRO-' + Math.floor(10000 + Math.random() * 89999),
                ...payload,
                status: 'Active',
                availability: 'Available',
                consultationFee: newRole === 'Doctor' ? 180 : 0,
                licenseStatus: isClinical ? (lic ? 'Verified' : 'Pending Verification') : 'Not Required',
                qualifications: isClinical ? 'Verified Credential' : 'Administrative Staff',
                leaveDates: []
              });
              store.addAuditLog('Staff Create', 'Staff Management', 'Created', `Created new staff account ${newName} (${newId}, Role: ${newRole}, Branch: ${branchId}).`);
            }
          });
          comp.showToast(existing ? 'Staff record updated.' : `${newName} (${newRole}) added to All Staff.`);
        });
      }
    });
  }

  // =========================================================================
  // DOCTOR MANAGEMENT & LEAVE WORKFLOW
  // =========================================================================
  function renderDoctors(el, store, state) {
    const doctors = state.staff.filter(s => s.role === 'Doctor');
    const canEdit = store.hasPermission('Staff Management', 'edit');
    const today = window.MedoraData.dates.today;

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('staff')}<span>Doctor Management & Leave Governance</span></div>
          <span class="text-sub">Approved leave automatically blocks appointment slots without silently deleting existing bookings</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Doctor</th>
                <th>Specialty & Dept</th>
                <th>Consultation Fee</th>
                <th>Verification</th>
                <th>Availability</th>
                <th>Leave Period</th>
                <th>Leave Request Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${doctors.map(d => {
                const dept = store.getDepartment(d.departmentId);
                const docLeaves = (state.leaveRequests || []).filter(lv => lv.staffId === d.id);
                const pendingLv = docLeaves.find(lv => lv.status === 'Pending Approval');
                const activeOrUpcomingLv = docLeaves.find(lv => lv.status === 'Approved' && lv.toDate >= today);
                const displayLv = pendingLv || activeOrUpcomingLv;
                const lvStatusLabel = pendingLv ? 'Pending Approval' : (activeOrUpcomingLv ? 'Approved' : 'None');
                const lvBadgeClass = pendingLv ? 'badge-warning' : (activeOrUpcomingLv ? 'badge-mint' : 'badge-neutral');
                const periodText = displayLv ? formatLeavePeriod(displayLv) : ((d.leaveDates && d.leaveDates.length) ? `${d.leaveDates[0]} – ${d.leaveDates[d.leaveDates.length - 1]}` : 'None');

                return `
                  <tr>
                    <td>
                      <div style="font-weight:600;">${d.name}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${d.medoraProId} • ${d.licenseNumber}</div>
                    </td>
                    <td>
                      <div>${d.specialty}</div>
                      <div style="font-size:11.5px; color:var(--text-secondary);">${dept ? dept.name : ''}</div>
                    </td>
                    <td style="font-weight:600;">${comp.formatCurrency(d.consultationFee)}</td>
                    <td><span class="badge badge-mint">${d.licenseStatus}</span></td>
                    <td><span class="badge ${d.status === 'Suspended' ? 'badge-critical' : (d.availability === 'On Leave' ? 'badge-critical' : 'badge-success')}">${d.status === 'Suspended' ? 'Unavailable — Suspended' : d.availability}</span></td>
                    <td class="text-mono" style="font-size:12px;">${periodText}</td>
                    <td><span class="badge ${lvBadgeClass}">${lvStatusLabel}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${canEdit && pendingLv ? `<button type="button" class="btn btn-primary btn-sm btn-review-leave" data-id="${d.id}" data-lv-id="${pendingLv.id}">Review Request</button>` : ''}
                      ${canEdit && !pendingLv ? `<button type="button" class="btn btn-secondary btn-sm btn-manage-leave" data-id="${d.id}">Manage Leave</button>` : ''}
                      <button type="button" class="btn btn-secondary btn-sm btn-view-doc" data-id="${d.id}">Profile</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-manage-leave').forEach(btn => {
      btn.addEventListener('click', () => {
        openManageLeaveModal(store, store.getState(), btn.getAttribute('data-id'));
      });
    });

    el.querySelectorAll('.btn-review-leave').forEach(btn => {
      btn.addEventListener('click', () => {
        openReviewLeaveModal(store, store.getState(), btn.getAttribute('data-lv-id'));
      });
    });

    el.querySelectorAll('.btn-view-doc').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedStaffId = btn.getAttribute('data-id');
        render(document.getElementById('module-view'));
      });
    });
  }

  function openManageLeaveModal(store, state, doctorId) {
    const doc = store.getStaff(doctorId);
    if (!doc) return;
    const dept = store.getDepartment(doc.departmentId);
    const today = window.MedoraData.dates.today;
    const docLeaves = (state.leaveRequests || []).filter(lv => lv.staffId === doctorId);
    const upcoming = docLeaves.filter(lv => lv.status === 'Approved' && lv.toDate >= today);
    const pending = docLeaves.filter(lv => lv.status === 'Pending Approval');
    const history = docLeaves.filter(lv => !['Approved', 'Pending Approval'].includes(lv.status) || lv.toDate < today);

    comp.openModal({
      title: `Manage Leave — ${doc.name}`,
      width: '680px',
      bodyHtml: `
        <div class="split-grid-3" style="margin-bottom:14px; padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px;">
          <div><div class="text-sub">Doctor Name</div><strong>${doc.name}</strong></div>
          <div><div class="text-sub">Department</div><strong>${dept ? dept.name : 'Unassigned'}</strong></div>
          <div><div class="text-sub">Current Availability</div><span class="badge ${doc.status === 'Suspended' ? 'badge-critical' : (doc.availability === 'On Leave' ? 'badge-critical' : 'badge-success')}">${doc.status === 'Suspended' ? 'Unavailable — Suspended' : doc.availability}</span></div>
        </div>

        <div class="split-grid-2" style="margin-bottom:14px; gap:12px;">
          <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:12px; font-weight:600; margin-bottom:6px;">Upcoming / Active Approved Leaves (${upcoming.length})</div>
            ${upcoming.length ? upcoming.map(lv => `
              <div style="font-size:12px; padding:5px 0; border-bottom:1px solid #F3F4F6; display:flex; justify-content:space-between; align-items:center;">
                <span><strong>${formatLeavePeriod(lv)}</strong> · ${lv.leaveType}</span>
                <button type="button" class="btn btn-secondary btn-xs btn-cancel-lv" data-lv-id="${lv.id}">Cancel</button>
              </div>
            `).join('') : `<div class="text-sub">No upcoming approved leaves.</div>`}
          </div>
          <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px;">
            <div style="font-size:12px; font-weight:600; margin-bottom:6px;">Pending Leave Requests (${pending.length})</div>
            ${pending.length ? pending.map(lv => `
              <div style="font-size:12px; padding:5px 0; border-bottom:1px solid #F3F4F6; display:flex; justify-content:space-between; align-items:center;">
                <span><strong>${formatLeavePeriod(lv)}</strong> · ${lv.leaveType}</span>
                <button type="button" class="btn btn-primary btn-xs btn-open-review-lv" data-lv-id="${lv.id}">Review</button>
              </div>
            `).join('') : `<div class="text-sub">No pending requests.</div>`}
          </div>
        </div>

        <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; margin-bottom:14px;">
          <div style="font-size:12px; font-weight:600; margin-bottom:6px;">Leave History (${history.length})</div>
          ${history.length ? history.slice(0, 4).map(lv => `
            <div style="font-size:12px; padding:4px 0; display:flex; justify-content:space-between;">
              <span>${formatLeavePeriod(lv)} · ${lv.leaveType} (${lv.totalDuration})</span>
              <span class="badge badge-neutral">${lv.status}</span>
            </div>
          `).join('') : `<div class="text-sub">No prior leave history recorded.</div>`}
        </div>

        <form id="form-add-doc-leave" style="border-top:1px solid var(--border-light); padding-top:12px;">
          <h4 style="font-size:13px; font-weight:600; margin-bottom:10px;">Add Authorized Leave</h4>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Leave Type <span class="required">*</span></label>
              <select class="form-control" id="ml-type">
                <option value="Annual Leave">Annual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Conference / CME">Conference / CME</option>
                <option value="Emergency Leave">Emergency Leave</option>
                <option value="Administrative Leave">Administrative Leave</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Duration Mode <span class="required">*</span></label>
              <select class="form-control" id="ml-mode">
                <option value="Full Day">Full Day</option>
                <option value="Partial Day">Partial Day</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">From Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="ml-from" value="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">To Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="ml-to" value="${today}" required />
            </div>
            <div class="form-group" id="ml-start-wrap" style="display:none;">
              <label class="form-label">Start Time</label>
              <input type="time" class="form-control" id="ml-start" value="08:00" />
            </div>
            <div class="form-group" id="ml-end-wrap" style="display:none;">
              <label class="form-label">End Time</label>
              <input type="time" class="form-control" id="ml-end" value="12:00" />
            </div>
            <div class="form-group">
              <label class="form-label">Total Duration (Auto-Calculated)</label>
              <input type="text" class="form-control" id="ml-duration" value="1 day" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Reason <span class="required">*</span></label>
              <input type="text" class="form-control" id="ml-reason" placeholder="Reason for leave..." required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Administrator Remarks</label>
            <input type="text" class="form-control" id="ml-remarks" placeholder="Optional coordination notes..." />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Approved Leave</button>
          </div>
        </form>
      `,
      onMount: () => {
        const fromEl = document.getElementById('ml-from');
        const toEl = document.getElementById('ml-to');
        const modeEl = document.getElementById('ml-mode');
        const startWrap = document.getElementById('ml-start-wrap');
        const endWrap = document.getElementById('ml-end-wrap');
        const durEl = document.getElementById('ml-duration');

        const recalc = () => {
          const isPartial = modeEl.value === 'Partial Day';
          startWrap.style.display = isPartial ? 'block' : 'none';
          endWrap.style.display = isPartial ? 'block' : 'none';
          if (isPartial) {
            toEl.value = fromEl.value;
            durEl.value = `Partial (${document.getElementById('ml-start').value} - ${document.getElementById('ml-end').value})`;
          } else {
            const days = calcDaysInclusive(fromEl.value, toEl.value);
            durEl.value = days > 0 ? `${days} ${days === 1 ? 'day' : 'days'}` : 'Invalid range';
          }
        };

        fromEl.addEventListener('change', recalc);
        toEl.addEventListener('change', recalc);
        modeEl.addEventListener('change', recalc);
        document.getElementById('ml-start').addEventListener('change', recalc);
        document.getElementById('ml-end').addEventListener('change', recalc);

        document.querySelectorAll('.btn-open-review-lv').forEach(b => {
          b.addEventListener('click', () => {
            openReviewLeaveModal(store, store.getState(), b.getAttribute('data-lv-id'));
          });
        });

        document.querySelectorAll('.btn-cancel-lv').forEach(b => {
          b.addEventListener('click', () => {
            const lvId = b.getAttribute('data-lv-id');
            store.update(s => {
              const lv = s.leaveRequests.find(x => x.id === lvId);
              if (lv) {
                lv.status = 'Cancelled';
                lv.remarks = (lv.remarks ? lv.remarks + ' | ' : '') + 'Cancelled by Facility Administrator';
                store.syncStaffLeaveDates(doctorId);
                store.addAuditLog('Leave Cancelled', 'Doctor Management', 'Cancelled', `Cancelled leave ${lvId} for ${doc.name}.`);
              }
            });
            comp.showToast('Leave entry cancelled.');
            openManageLeaveModal(store, store.getState(), doctorId);
          });
        });

        document.getElementById('form-add-doc-leave').addEventListener('submit', (e) => {
          e.preventDefault();
          const fromDate = fromEl.value;
          const toDate = toEl.value;
          const mode = modeEl.value;
          const reason = document.getElementById('ml-reason').value.trim();
          if (!fromDate || !toDate || !reason || toDate < fromDate) {
            comp.showToast('Please enter a valid date range and reason.', 'error');
            return;
          }
          if (hasLeaveOverlap(state.leaveRequests, doctorId, fromDate, toDate)) {
            comp.showToast('Overlapping leave entry detected for this doctor.', 'error');
            return;
          }
          store.update(s => {
            s.leaveRequests.unshift({
              id: 'LV-' + Math.floor(200 + Math.random() * 799),
              staffId: doctorId,
              leaveType: document.getElementById('ml-type').value,
              fromDate,
              toDate,
              durationType: mode,
              startTime: mode === 'Partial Day' ? document.getElementById('ml-start').value : '',
              endTime: mode === 'Partial Day' ? document.getElementById('ml-end').value : '',
              totalDuration: durEl.value,
              reason,
              requestedDate: today,
              status: 'Approved',
              remarks: document.getElementById('ml-remarks').value.trim(),
              decidedBy: `${s.adminProfile.name} (${s.adminProfile.adminId})`
            });
            store.syncStaffLeaveDates(doctorId);
            store.addAuditLog('Doctor Leave Approved', 'Doctor Management', 'Approved', `Scheduled approved leave (${fromDate} to ${toDate}) for ${doc.name}.`);
          });
          comp.closeModal();
          comp.showToast(`Leave saved and synchronized across Appointments and Staff Scheduling.`);
        });
      }
    });
  }

  function openReviewLeaveModal(store, state, lvId) {
    const lv = (state.leaveRequests || []).find(x => x.id === lvId);
    if (!lv) return;
    const doc = store.getStaff(lv.staffId);
    const dept = doc ? store.getDepartment(doc.departmentId) : null;
    const affectedAppts = (state.appointments || []).filter(a =>
      a.doctorId === lv.staffId && a.date >= lv.fromDate && a.date <= lv.toDate && a.status !== 'Cancelled'
    );

    comp.openModal({
      title: `Review Leave Request — ${doc ? doc.name : lv.staffId}`,
      width: '620px',
      bodyHtml: `
        <div class="split-grid-2" style="font-size:12.5px; gap:10px; margin-bottom:14px;">
          <div><strong>Doctor Name:</strong> ${doc ? doc.name : lv.staffId}</div>
          <div><strong>Professional ID:</strong> <span class="text-mono">${doc ? doc.medoraProId : 'N/A'}</span></div>
          <div><strong>Department:</strong> ${dept ? dept.name : 'Unassigned'}</div>
          <div><strong>Leave Type:</strong> ${lv.leaveType}</div>
          <div><strong>From Date:</strong> <span class="text-mono">${lv.fromDate}</span></div>
          <div><strong>To Date:</strong> <span class="text-mono">${lv.toDate}</span></div>
          <div><strong>Total Duration:</strong> ${lv.totalDuration}</div>
          <div><strong>Requested Date:</strong> <span class="text-mono">${lv.requestedDate}</span></div>
          <div><strong>Request Status:</strong> <span class="badge badge-warning">${lv.status}</span></div>
          <div style="grid-column:1 / -1;"><strong>Reason for Leave:</strong> ${lv.reason}</div>
        </div>

        <div style="border:1px solid ${affectedAppts.length ? 'var(--warning-border)' : 'var(--border-light)'}; background:${affectedAppts.length ? 'var(--warning-bg)' : '#FAFAFA'}; padding:10px 12px; border-radius:6px; margin-bottom:14px;">
          <div style="font-size:12.5px; font-weight:600; margin-bottom:4px;">Affected Appointments (${affectedAppts.length})</div>
          ${affectedAppts.length ? affectedAppts.map(a => {
            const pat = store.getPatient(a.patientId);
            return `<div style="font-size:12px;">• <span class="text-mono">${a.id}</span> — ${pat ? pat.name : a.patientId} on ${a.date} at ${a.time} (${a.status})</div>`;
          }).join('') + `<div style="font-size:11.5px; margin-top:4px; color:var(--warning-text);">Approving leave will block new bookings for these dates and flag affected appointments for Reception rescheduling (never silently cancelled).</div>` : `<div class="text-sub">No scheduled appointments conflict with this leave window.</div>`}
        </div>

        <div class="form-group">
          <label class="form-label">Administrator Remarks <span class="text-sub">(Required when rejecting)</span></label>
          <textarea class="form-control" id="rlv-remarks" rows="2" placeholder="Enter approval notes or rejection reason..."></textarea>
        </div>

        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
          <button type="button" class="btn btn-danger btn-sm" id="btn-rlv-reject">Reject</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-rlv-approve">Approve Leave</button>
        </div>
      `,
      onMount: () => {
        document.getElementById('btn-rlv-reject').addEventListener('click', () => {
          const remarks = document.getElementById('rlv-remarks').value.trim();
          if (!remarks) {
            comp.showToast('A reason is required when rejecting a leave request.', 'error');
            return;
          }
          store.update(s => {
            const target = s.leaveRequests.find(x => x.id === lvId);
            if (target) {
              target.status = 'Rejected';
              target.remarks = remarks;
              target.decidedBy = `${s.adminProfile.name} (${s.adminProfile.adminId})`;
              store.syncStaffLeaveDates(target.staffId);
              s.notifications.unshift({
                id: 'NTF-' + Math.floor(100 + Math.random() * 899),
                category: 'Leave Decision',
                title: `Leave Request Rejected (${doc ? doc.name : lv.staffId})`,
                message: `Leave (${lv.fromDate} – ${lv.toDate}) rejected: ${remarks}`,
                time: window.MedoraData.dates.today,
                read: false
              });
              store.addAuditLog('Leave Rejected', 'Doctor Management', 'Rejected', `Rejected leave request ${lvId} for ${doc ? doc.name : lv.staffId}. Reason: ${remarks}`);
            }
          });
          comp.closeModal();
          comp.showToast('Leave request rejected and doctor notified.', 'warning');
        });

        document.getElementById('btn-rlv-approve').addEventListener('click', () => {
          const remarks = document.getElementById('rlv-remarks').value.trim();
          if (hasLeaveOverlap(state.leaveRequests, lv.staffId, lv.fromDate, lv.toDate, lv.id)) {
            comp.showToast('Overlapping approved leave already exists for these dates.', 'error');
            return;
          }
          store.update(s => {
            const target = s.leaveRequests.find(x => x.id === lvId);
            if (target) {
              target.status = 'Approved';
              target.remarks = remarks || 'Approved by Facility Administrator';
              target.decidedBy = `${s.adminProfile.name} (${s.adminProfile.adminId})`;
              store.syncStaffLeaveDates(target.staffId);
              affectedAppts.forEach(a => {
                const appt = s.appointments.find(x => x.id === a.id);
                if (appt) appt.rescheduleRequired = true;
              });
              s.notifications.unshift({
                id: 'NTF-' + Math.floor(100 + Math.random() * 899),
                category: 'Leave Decision',
                title: `Leave Request Approved (${doc ? doc.name : lv.staffId})`,
                message: `Approved ${lv.fromDate} – ${lv.toDate}. ${affectedAppts.length} appointment(s) flagged for rescheduling.`,
                time: window.MedoraData.dates.today,
                read: false
              });
              store.addAuditLog('Leave Approved', 'Doctor Management', 'Approved', `Approved leave ${lvId} (${lv.fromDate}–${lv.toDate}) for ${doc ? doc.name : lv.staffId}.`);
            }
          });
          comp.closeModal();
          comp.showToast('Leave approved and synchronized across portals.');
        });
      }
    });
  }

  // =========================================================================
  // AFFILIATIONS
  // =========================================================================
  const VERIFIED_MEDORA_REGISTRY = [
    { medoraProId: 'MPRO-99301', name: 'Dr. Nadia Mensah', role: 'Doctor', specialty: 'Neurology' },
    { medoraProId: 'MPRO-99315', name: 'Dr. Samuel Owusu', role: 'Doctor', specialty: 'Cardiology' },
    { medoraProId: 'MPRO-99328', name: 'Dr. Patricia Boateng', role: 'Doctor', specialty: 'Pediatrics' },
    { medoraProId: 'MPRO-99342', name: 'Dr. Kofi Agyeman', role: 'Doctor', specialty: 'Emergency Medicine' },
    { medoraProId: 'MPRO-99356', name: 'Nurse Abigail Ofori', role: 'Nurse', specialty: 'Critical Care Nursing' },
    { medoraProId: 'MPRO-99364', name: 'Pharm. Richard Tetteh', role: 'Pharmacist', specialty: 'Clinical Pharmacy' },
    { medoraProId: 'MPRO-99371', name: 'Dr. Evelyn Dankwah', role: 'Radiologist', specialty: 'Diagnostic Radiology' },
    { medoraProId: 'MPRO-99385', name: 'Tech. Isaac Appiah', role: 'Lab Technician', specialty: 'Hematology & Microbiology' }
  ];

  function getEligibleDepartmentsForPro(pro, departments) {
    const active = departments.filter(d => d.status === 'Active');
    if (!pro) return active;
    const spec = (pro.specialty || '').toLowerCase();
    const role = (pro.role || '').toLowerCase();
    const matched = active.filter(d => {
      const dn = d.name.toLowerCase();
      if (spec && dn.includes(spec.split(' ')[0])) return true;
      if (role === 'pharmacist' && dn.includes('pharm')) return true;
      if (role === 'lab technician' && dn.includes('lab')) return true;
      if (role === 'radiologist' && (dn.includes('imag') || dn.includes('radio'))) return true;
      if ((role === 'doctor' || role === 'nurse') && d.type !== 'Administrative') return true;
      return false;
    });
    return matched.length ? matched : active;
  }

  function openInviteProfessionalModal(store, state) {
    const activeBranches = state.branches || [];
    const defaultBranchId = state.ui.activeBranchId || (activeBranches[0]?.id || 'st-jude');
    const registryMap = new Map();
    VERIFIED_MEDORA_REGISTRY.forEach(p => registryMap.set(p.medoraProId, p));
    state.staff.forEach(s => {
      if (s.medoraProId && !registryMap.has(s.medoraProId)) {
        registryMap.set(s.medoraProId, { medoraProId: s.medoraProId, name: s.name, role: s.role, specialty: s.specialty || s.role });
      }
    });
    const verifiedPros = Array.from(registryMap.values());
    const initPro = verifiedPros[0] || null;
    const initDepts = getEligibleDepartmentsForPro(initPro, state.departments);

    comp.openModal({
      title: 'Invite Existing Medora Professional',
      width: '640px',
      bodyHtml: `
        <form id="form-invite-pro-modal">
          <div class="form-group">
            <label class="form-label">Search &amp; Select Verified Professional <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'inv-pro-select',
              value: initPro ? initPro.medoraProId : '',
              placeholder: 'Search by Medora Professional ID or name...',
              searchPlaceholder: 'Type Medora Pro ID (e.g. MPRO-99301) or name...',
              options: verifiedPros.map(p => ({
                value: p.medoraProId,
                label: `${p.name} (${p.medoraProId})`,
                meta: `${p.role} • ${p.specialty}`,
                searchText: `${p.medoraProId} ${p.name} ${p.role} ${p.specialty}`
              }))
            })}
            <div class="text-sub" style="margin-top:4px;">Verified Medora professional registry lookup (simulated dataset). Manual arbitrary account creation is disabled.</div>
          </div>

          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Medora Professional ID</label>
              <input type="text" class="form-control text-mono" id="inv-mpro-id" value="${initPro ? initPro.medoraProId : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Full Name</label>
              <input type="text" class="form-control" id="inv-pro-name" value="${initPro ? initPro.name : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Professional Role</label>
              <input type="text" class="form-control" id="inv-pro-role" value="${initPro ? initPro.role : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Specialty</label>
              <input type="text" class="form-control" id="inv-pro-specialty" value="${initPro ? initPro.specialty : ''}" readonly />
            </div>
            <div class="form-group" id="inv-dept-wrap">
              <label class="form-label">Assigned Department <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'inv-pro-dept',
                value: initDepts[0]?.id || '',
                placeholder: 'Select department...',
                searchPlaceholder: 'Search department...',
                options: initDepts.map(d => ({ value: d.id, label: d.name, meta: d.code || d.id, searchText: `${d.name} ${d.code || ''}` }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'inv-pro-branch',
                value: defaultBranchId,
                placeholder: 'Select branch...',
                searchPlaceholder: 'Search branch...',
                options: activeBranches.map(b => ({ value: b.id, label: b.shortName, meta: b.name, searchText: `${b.shortName} ${b.name}` }))
              })}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Invitation Message (Optional)</label>
            <textarea class="form-control" id="inv-pro-msg" rows="2" placeholder="Optional onboarding or scheduling details for the invited professional..."></textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px; padding-top:10px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Send Affiliation Invite</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        const syncSelectedPro = (mproId) => {
          const pro = registryMap.get(mproId);
          document.getElementById('inv-mpro-id').value = pro ? pro.medoraProId : '';
          document.getElementById('inv-pro-name').value = pro ? pro.name : '';
          document.getElementById('inv-pro-role').value = pro ? pro.role : '';
          document.getElementById('inv-pro-specialty').value = pro ? pro.specialty : '';

          const eligibleDepts = getEligibleDepartmentsForPro(pro, state.departments);
          const deptWrap = document.getElementById('inv-dept-wrap');
          if (deptWrap) {
            deptWrap.innerHTML = `
              <label class="form-label">Assigned Department <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'inv-pro-dept',
                value: eligibleDepts[0]?.id || '',
                placeholder: 'Select department...',
                searchPlaceholder: 'Search department...',
                options: eligibleDepts.map(d => ({ value: d.id, label: d.name, meta: d.code || d.id, searchText: `${d.name} ${d.code || ''}` }))
              })}
            `;
            comp.bindSearchableSelects(deptWrap);
          }
        };

        comp.bindSearchableSelects(overlay, (id, val) => {
          if (id === 'inv-pro-select') syncSelectedPro(val);
        });

        document.getElementById('form-invite-pro-modal').addEventListener('submit', (e) => {
          e.preventDefault();
          const mproId = document.getElementById('inv-mpro-id').value.trim();
          const pro = registryMap.get(mproId);
          const deptId = document.getElementById('inv-pro-dept')?.value || '';
          const branchId = document.getElementById('inv-pro-branch')?.value || '';
          const invMsg = document.getElementById('inv-pro-msg').value.trim();

          if (!pro || !deptId || !branchId) {
            comp.showToast('Please select a verified professional, department, and branch.', 'error');
            return;
          }

          const dupActiveStaff = state.staff.some(st =>
            st.medoraProId === pro.medoraProId &&
            st.departmentId === deptId &&
            (!st.branchId || st.branchId === branchId) &&
            st.status !== 'Inactive'
          );
          if (dupActiveStaff) {
            comp.showToast(`${pro.name} (${pro.medoraProId}) already holds an active affiliation in this department and branch.`, 'warning');
            return;
          }

          const dupAff = state.affiliations.find(a =>
            a.medoraProId === pro.medoraProId &&
            a.departmentId === deptId &&
            (!a.branchId || a.branchId === branchId) &&
            ['Invitation Sent', 'Pending Request', 'Approved', 'Active Affiliation'].includes(a.status)
          );
          if (dupAff) {
            comp.showToast(`An affiliation record (${dupAff.id} — ${dupAff.status}) already exists for ${pro.name} in this scope.`, 'warning');
            return;
          }

          const existingAffIds = new Set(state.affiliations.map(a => a.id));
          let newAffId;
          do {
            newAffId = 'AFF-' + Math.floor(100 + Math.random() * 899);
          } while (existingAffIds.has(newAffId));

          const today = window.MedoraData.dates.today;
          const deptObj = store.getDepartment(deptId);
          const branchObj = activeBranches.find(b => b.id === branchId);

          comp.closeModal();
          store.update(s => {
            s.affiliations.unshift({
              id: newAffId,
              medoraProId: pro.medoraProId,
              name: pro.name,
              role: pro.role,
              specialty: pro.specialty,
              departmentId: deptId,
              branchId,
              requestDate: today,
              status: 'Invitation Sent',
              direction: 'Invited by Facility',
              invitationMessage: invMsg,
              invitedBy: s.adminProfile.name,
              simulatedDelivery: true
            });
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Staffing & Affiliations',
              title: `Affiliation Invitation Sent (${newAffId})`,
              message: `Simulated portal invitation sent to ${pro.name} (${pro.medoraProId}) for ${deptObj ? deptObj.name : deptId} at ${branchObj ? branchObj.shortName : branchId}. Awaiting professional acceptance.`,
              time: today,
              read: false
            });
            store.addAuditLog(
              'Affiliation Invite',
              'Staff Management',
              'Sent',
              `Invited verified Medora professional ${pro.name} (${pro.medoraProId}) to ${deptObj ? deptObj.name : deptId} (${branchObj ? branchObj.shortName : branchId}); Status: Invitation Sent.`
            );
          });
          comp.showToast(`Affiliation invitation ${newAffId} sent to ${pro.name} (simulated portal notification).`);
        });
      }
    });
  }

  function renderAffiliations(el, store, state) {
    const canApprove = store.hasPermission('Staff Management', 'approve');
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('staff')}<span>Professional Affiliations & Requests (${state.affiliations.length})</span></div>
          <span class="text-sub">Simulated cross-portal affiliation workflow • Acceptance &amp; facility authorization required before activation</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Affiliation ID</th>
                <th>Medora Pro ID</th>
                <th>Professional</th>
                <th>Specialty / Dept</th>
                <th>Direction</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.affiliations.map(a => {
                const dept = store.getDepartment(a.departmentId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${a.id}</td>
                    <td class="text-mono" style="font-size:12px;">${a.medoraProId}</td>
                    <td><strong>${a.name}</strong></td>
                    <td>${a.specialty} • ${dept ? dept.name : ''}</td>
                    <td style="font-size:12px;">${a.direction}</td>
                    <td><span class="badge ${a.status.includes('Active') || a.status === 'Approved' ? 'badge-success' : (a.status === 'Rejected' ? 'badge-critical' : 'badge-warning')}">${a.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      ${a.status === 'Invitation Sent' ? `<span class="text-muted" style="font-size:12px;">Awaiting Professional Acceptance</span>` : ''}
                      ${canApprove && a.status === 'Pending Request' ? `
                        <button type="button" class="btn btn-success btn-sm btn-aff-approve" data-id="${a.id}">Approve</button>
                        <button type="button" class="btn btn-danger btn-sm btn-aff-reject" data-id="${a.id}">Reject</button>
                      ` : ''}
                      ${canApprove && a.status === 'Approved' ? `<button type="button" class="btn btn-primary btn-sm btn-aff-activate" data-id="${a.id}">Activate</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-aff-approve').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const a = s.affiliations.find(x => x.id === id);
          if (a) a.status = 'Approved';
        });
        comp.showToast('Affiliation approved.');
      });
    });

    el.querySelectorAll('.btn-aff-reject').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const a = s.affiliations.find(x => x.id === id);
          if (a) a.status = 'Rejected';
        });
        comp.showToast('Affiliation rejected.', 'warning');
      });
    });

    el.querySelectorAll('.btn-aff-activate').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const a = s.affiliations.find(x => x.id === id);
          if (a) {
            a.status = 'Active Affiliation';
            if (!s.staff.some(st => st.medoraProId === a.medoraProId)) {
              s.staff.push({
                id: 'STF-AFF-' + Math.floor(10 + Math.random() * 89),
                medoraProId: a.medoraProId, name: a.name, role: 'Doctor', category: 'Clinical Staff',
                departmentId: a.departmentId, specialty: a.specialty, branchId: a.branchId,
                status: 'Active', availability: 'Available', consultationFee: 200,
                licenseNumber: 'Verified External', licenseStatus: 'Verified', qualifications: 'Affiliated Specialist',
                email: 'affiliated@medora.health', phone: '+233 24 555 0199', leaveDates: []
              });
            }
          }
        });
        comp.showToast('Affiliation activated and added to facility roster.');
      });
    });
  }

  // =========================================================================
  // STAFF SCHEDULING (Simplified Layout + Filters + Assign/Edit/View)
  // =========================================================================
  function renderScheduling(el, store, state) {
    const canEdit = store.hasPermission('Staff Management', 'edit');
    const selectedDayCode = schDate ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(schDate + 'T00:00:00').getDay()] : '';

    const filtered = state.staffSchedules.filter(sch => {
      const st = store.getStaff(sch.staffId);
      const q = schSearch.toLowerCase();
      if (q && !(st && (st.name.toLowerCase().includes(q) || st.id.toLowerCase().includes(q))) && !sch.staffId.toLowerCase().includes(q)) return false;
      if (schRole !== 'All' && (!st || st.role !== schRole)) return false;
      if (schDept !== 'All' && sch.departmentId !== schDept) return false;
      if (schDate) {
        const from = sch.fromDate || sch.date;
        const to = sch.toDate || '';
        if (from && schDate < from && !sch.days.includes(selectedDayCode)) return false;
        if (to && schDate > to) return false;
        if (sch.days && sch.days.length && !sch.days.includes(selectedDayCode)) return false;
      }
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="margin-bottom:14px;">
        <div class="search-input-wrap">
          ${icons.get('search')}
          <input type="text" class="form-control" id="sch-search" placeholder="Search Staff Name or Staff ID..." value="${schSearch}" />
        </div>
        <select class="form-control" id="sch-role-filter">
          <option value="All">All Roles</option>
          ${allStaffRoles.map(r => `<option value="${r.role}" ${schRole === r.role ? 'selected' : ''}>${r.role}</option>`).join('')}
        </select>
        <select class="form-control" id="sch-dept-filter">
          <option value="All">All Departments</option>
          ${state.departments.map(d => `<option value="${d.id}" ${schDept === d.id ? 'selected' : ''}>${d.name}</option>`).join('')}
        </select>
        <input type="date" class="form-control" id="sch-date-filter" value="${schDate}" style="max-width:160px;" title="Filter by Date" />
        <button type="button" class="btn btn-secondary btn-sm" id="btn-sch-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('clock')}<span>Staff Shift & Leave Schedule (${filtered.length})</span></div>
          <span class="text-sub">Overlapping shift conflicts and approved leave conflicts are blocked</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Shift ID</th>
                <th>Staff Member</th>
                <th>Role</th>
                <th>Department</th>
                <th>Shift Name</th>
                <th>Date / Working Days</th>
                <th>Working Hours</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(sch => {
                const st = store.getStaff(sch.staffId);
                const dept = store.getDepartment(sch.departmentId);
                const checkDate = schDate || window.MedoraData.dates.today;
                const onLeaveThatDate = store.isStaffOnLeaveOnDate(sch.staffId, checkDate);
                const displayStatus = onLeaveThatDate ? 'On Leave' : sch.status;
                const badgeCls = onLeaveThatDate ? 'badge-warning' : (sch.status === 'On Duty' ? 'badge-success' : 'badge-neutral');
                const dateRangeText = sch.fromDate && sch.toDate ? `${sch.fromDate} – ${sch.toDate}` : (sch.date || '');
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${sch.id}</td>
                    <td><strong>${st ? st.name : sch.staffId}</strong><div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${sch.staffId}</div></td>
                    <td>${st ? st.role : ''}</td>
                    <td>${dept ? dept.name : ''}</td>
                    <td>${sch.shiftType}</td>
                    <td style="font-size:12px;">${sch.days.join(', ')}${dateRangeText ? `<div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${dateRangeText}</div>` : ''}</td>
                    <td class="text-mono" style="font-size:12px;">${sch.startTime} – ${sch.endTime}</td>
                    <td><span class="badge ${badgeCls}">${displayStatus}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-shift" data-id="${sch.id}">View Details</button>
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-xs btn-edit-shift" data-id="${sch.id}">Edit Shift</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center; padding:20px; color:var(--text-muted);">No schedules match the selected filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('sch-search')?.addEventListener('input', (e) => { schSearch = e.target.value; renderScheduling(el, store, store.getState()); });
    document.getElementById('sch-role-filter')?.addEventListener('change', (e) => { schRole = e.target.value; renderScheduling(el, store, store.getState()); });
    document.getElementById('sch-dept-filter')?.addEventListener('change', (e) => { schDept = e.target.value; renderScheduling(el, store, store.getState()); });
    document.getElementById('sch-date-filter')?.addEventListener('change', (e) => { schDate = e.target.value; renderScheduling(el, store, store.getState()); });
    document.getElementById('btn-sch-clear')?.addEventListener('click', () => {
      schSearch = ''; schRole = 'All'; schDept = 'All'; schDate = '';
      renderScheduling(el, store, store.getState());
    });

    el.querySelectorAll('.btn-view-shift').forEach(btn => {
      btn.addEventListener('click', () => {
        const sch = state.staffSchedules.find(x => x.id === btn.getAttribute('data-id'));
        if (!sch) return;
        const st = store.getStaff(sch.staffId);
        const dept = store.getDepartment(sch.departmentId);
        const br = st ? store.getBranch(st.branchId) : null;
        comp.openModal({
          title: `Shift Details — ${sch.id}`,
          width: '500px',
          bodyHtml: `
            <div class="split-grid-2" style="font-size:12.5px; gap:10px;">
              <div><strong>Shift ID:</strong> <span class="text-mono">${sch.id}</span></div>
              <div><strong>Status:</strong> <span class="badge badge-neutral">${sch.status}</span></div>
              <div><strong>Staff Member:</strong> ${st ? st.name : sch.staffId}</div>
              <div><strong>Role:</strong> ${st ? st.role : '—'}</div>
              <div><strong>Department:</strong> ${dept ? dept.name : '—'}</div>
              <div><strong>Assigned Branch:</strong> ${br ? br.shortName : '—'}</div>
              <div><strong>Shift Name:</strong> ${sch.shiftType}</div>
              <div><strong>Working Hours:</strong> <span class="text-mono">${sch.startTime} – ${sch.endTime}</span></div>
              <div style="grid-column:1 / -1;"><strong>Working Days:</strong> ${sch.days.join(', ')}</div>
              <div style="grid-column:1 / -1;"><strong>Effective Period:</strong> ${sch.fromDate ? `${sch.fromDate} – ${sch.toDate || sch.fromDate}` : (sch.date || 'Recurring')}</div>
              ${sch.notes ? `<div style="grid-column:1 / -1;"><strong>Notes:</strong> ${sch.notes}</div>` : ''}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-edit-shift').forEach(btn => {
      btn.addEventListener('click', () => {
        const sch = state.staffSchedules.find(x => x.id === btn.getAttribute('data-id'));
        if (sch) openShiftModal(store, state, sch);
      });
    });
  }

  function openShiftModal(store, state, existing = null) {
    const today = window.MedoraData.dates.today;
    const initStaffId = existing ? existing.staffId : (state.staff[0]?.id || '');
    const initStaff = store.getStaff(initStaffId);
    const initDept = initStaff ? store.getDepartment(initStaff.departmentId) : null;
    const initBr = initStaff ? store.getBranch(initStaff.branchId) : null;
    const initDays = existing ? existing.days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

    comp.openModal({
      title: existing ? `Edit Shift — ${existing.id}` : 'Assign Staff Shift',
      width: '620px',
      bodyHtml: `
        <form id="form-assign-shift">
          <div class="split-grid-2">
            <div class="form-group" style="grid-column:1 / -1;">
              <label class="form-label">Staff Member <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'sh-staff',
                value: initStaffId,
                placeholder: 'Select staff member...',
                searchPlaceholder: 'Search staff name, ID or role...',
                options: state.staff.filter(s => s.status !== 'Suspended').map(s => ({ value: s.id, label: `${s.name} (${s.role})`, meta: s.id, searchText: `${s.name} ${s.id} ${s.role}` }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Role</label>
              <input type="text" class="form-control" id="sh-role-ro" value="${initStaff ? initStaff.role : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Department</label>
              <input type="text" class="form-control" id="sh-dept-ro" value="${initDept ? initDept.name : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch</label>
              <input type="text" class="form-control" id="sh-branch-ro" value="${initBr ? initBr.shortName : ''}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Shift Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="sh-name" value="${existing ? existing.shiftType : 'Morning Clinic'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">From Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sh-from" value="${existing ? (existing.fromDate || existing.date || today) : today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">To Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sh-to" value="${existing ? (existing.toDate || existing.date || today) : today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Start Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="sh-start" value="${existing ? existing.startTime : '08:00'}" required />
            </div>
            <div class="form-group">
              <label class="form-label">End Time <span class="required">*</span> <span class="text-sub">(Overnight supported)</span></label>
              <input type="time" class="form-control" id="sh-end" value="${existing ? existing.endTime : '16:00'}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Working Days <span class="required">*</span></label>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
              ${DAYS_OF_WEEK.map(day => `
                <label style="display:inline-flex; align-items:center; gap:5px; font-size:12.5px; cursor:pointer;">
                  <input type="checkbox" class="sh-day-cb" value="${day}" ${initDays.includes(day) ? 'checked' : ''} /> ${day}
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Notes (Optional)</label>
            <input type="text" class="form-control" id="sh-notes" value="${existing && existing.notes ? existing.notes : ''}" placeholder="Optional shift instructions..." />
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Shift' : 'Assign Shift'}</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay, (id, val) => {
          if (id === 'sh-staff') {
            const st = store.getStaff(val);
            const dept = st ? store.getDepartment(st.departmentId) : null;
            const br = st ? store.getBranch(st.branchId) : null;
            document.getElementById('sh-role-ro').value = st ? st.role : '';
            document.getElementById('sh-dept-ro').value = dept ? dept.name : '';
            document.getElementById('sh-branch-ro').value = br ? br.shortName : '';
          }
        });

        document.getElementById('form-assign-shift').addEventListener('submit', (e) => {
          e.preventDefault();
          const staffId = document.getElementById('sh-staff').value;
          const shiftType = document.getElementById('sh-name').value.trim();
          const fromDate = document.getElementById('sh-from').value;
          const toDate = document.getElementById('sh-to').value;
          const start = document.getElementById('sh-start').value;
          const end = document.getElementById('sh-end').value;
          const notes = document.getElementById('sh-notes').value.trim();
          const days = Array.from(document.querySelectorAll('.sh-day-cb:checked')).map(cb => cb.value);

          if (!staffId || !shiftType || !fromDate || !toDate || !start || !end) {
            comp.showToast('Please complete all required shift fields.', 'error');
            return;
          }
          if (toDate < fromDate) {
            comp.showToast('To Date must be on or after From Date.', 'error');
            return;
          }
          if (!days.length) {
            comp.showToast('Select at least one working day.', 'error');
            return;
          }
          if (start === end) {
            comp.showToast('Shift start and end times cannot be identical.', 'error');
            return;
          }

          // Check approved leave conflict in date range
          const leaveConflict = (state.leaveRequests || []).some(lv =>
            lv.staffId === staffId && lv.status === 'Approved' && !(toDate < lv.fromDate || fromDate > lv.toDate)
          );
          if (leaveConflict) {
            comp.showToast('Approved leave conflict detected during the selected date range.', 'error');
            return;
          }

          // Check overlapping shifts on shared working days
          const overlap = state.staffSchedules.some(sch => {
            if (existing && sch.id === existing.id) return false;
            if (sch.staffId !== staffId) return false;
            const sharedDay = sch.days.some(d => days.includes(d));
            if (!sharedDay) return false;
            return !(end <= sch.startTime || start >= sch.endTime);
          });
          if (overlap) {
            comp.showToast('Overlapping shift detected for this staff member on selected working days.', 'error');
            return;
          }

          const st = store.getStaff(staffId);
          store.update(s => {
            if (existing) {
              const target = s.staffSchedules.find(x => x.id === existing.id);
              if (target) {
                Object.assign(target, { staffId, departmentId: st ? st.departmentId : target.departmentId, shiftType, fromDate, toDate, days, startTime: start, endTime: end, notes });
              }
              store.addAuditLog('Staff Schedule', 'Staff Scheduling', 'Updated', `Updated shift ${existing.id} for ${st ? st.name : staffId}.`);
            } else {
              s.staffSchedules.push({
                id: 'SCH-' + Math.floor(10 + Math.random() * 89),
                staffId,
                departmentId: st ? st.departmentId : 'DEPT-01',
                shiftType,
                days,
                startTime: start,
                endTime: end,
                date: fromDate,
                fromDate,
                toDate,
                notes,
                status: 'Scheduled'
              });
              store.addAuditLog('Staff Schedule', 'Staff Scheduling', 'Created', `Assigned shift ${shiftType} to ${st ? st.name : staffId} (${start}-${end}).`);
            }
          });
          comp.closeModal();
          comp.showToast(existing ? 'Shift updated.' : 'Shift assigned.');
        });
      }
    });
  }

  // =========================================================================
  // HEALTHCARE TEAMS & DEPARTMENT ALLOCATION
  // =========================================================================
  function renderTeams(el, store, state) {
    const canEdit = store.hasPermission('Staff Management', 'edit');
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('staff')}<span>Healthcare Teams & Department Allocation</span></div>
          <span class="text-sub">Operational team allocation only; does not override professional licensing</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Team ID</th>
                <th>Team Name</th>
                <th>Department</th>
                <th>Assigned Branch</th>
                <th>Team Lead</th>
                <th>Total Members</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.healthcareTeams.map(t => {
                const dept = store.getDepartment(t.departmentId);
                const br = store.getBranch(t.branchId || (dept && dept.branchId) || state.ui.activeBranchId);
                const lead = store.getStaff(t.leadId || t.memberIds[0]);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${t.id}</td>
                    <td><strong>${t.name}</strong></td>
                    <td>${dept ? dept.name : t.departmentId}</td>
                    <td style="font-size:12px;">${br ? br.shortName : 'Main Campus'}</td>
                    <td>${lead ? lead.name : 'Unassigned'}</td>
                    <td><span class="badge badge-neutral">${t.memberIds.length} Members</span></td>
                    <td><span class="badge ${t.status === 'Active' ? 'badge-success' : 'badge-neutral'}">${t.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-team" data-id="${t.id}">View Details</button>
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-xs btn-manage-team" data-id="${t.id}">Manage Team</button>` : ''}
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-xs btn-alloc-team" data-id="${t.id}">Department Allocation</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-team').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = state.healthcareTeams.find(x => x.id === btn.getAttribute('data-id'));
        if (!t) return;
        const dept = store.getDepartment(t.departmentId);
        const members = t.memberIds.map(id => store.getStaff(id)).filter(Boolean);
        comp.openModal({
          title: `Team Details — ${t.name}`,
          width: '540px',
          bodyHtml: `
            <div style="font-size:12.5px; display:grid; gap:8px; margin-bottom:12px;">
              <div><strong>Team ID:</strong> <span class="text-mono">${t.id}</span></div>
              <div><strong>Department:</strong> ${dept ? dept.name : t.departmentId}</div>
              <div><strong>Status:</strong> <span class="badge badge-success">${t.status}</span></div>
              ${t.purpose ? `<div><strong>Operational Purpose:</strong> ${t.purpose}</div>` : ''}
            </div>
            <div style="font-weight:600; font-size:12.5px; margin-bottom:6px;">Assigned Team Members (${members.length})</div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:8px;">
              ${members.map(m => `<div style="padding:5px 0; border-bottom:1px solid #F3F4F6; font-size:12.5px; display:flex; justify-content:space-between;"><span><strong>${m.name}</strong> (${m.role})</span><span class="badge badge-neutral">${m.availability}</span></div>`).join('')}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-manage-team').forEach(btn => {
      btn.addEventListener('click', () => openManageTeamModal(store, state, btn.getAttribute('data-id')));
    });

    el.querySelectorAll('.btn-alloc-team').forEach(btn => {
      btn.addEventListener('click', () => openDeptAllocationModal(store, state, btn.getAttribute('data-id')));
    });
  }

  function openCreateTeamModal(store, state) {
    comp.openModal({
      title: 'Create Healthcare Team',
      width: '600px',
      bodyHtml: `
        <form id="form-create-team">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Team Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="ct-name" placeholder="e.g. Surgical Recovery Team" required />
            </div>
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="ct-dept">
                ${state.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch <span class="required">*</span></label>
              <select class="form-control" id="ct-branch">
                ${state.branches.map(b => `<option value="${b.id}">${b.shortName}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Team Lead <span class="required">*</span></label>
              <select class="form-control" id="ct-lead">
                ${state.staff.filter(s => s.status === 'Active').map(s => `<option value="${s.id}">${s.name} (${s.role})</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Team Members (Search & Select)</label>
            <input type="text" class="form-control" id="ct-member-search" placeholder="Filter staff by name or role..." style="margin-bottom:6px;" />
            <div id="ct-members-box" style="max-height:140px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px; padding:8px;">
              ${state.staff.filter(s => s.status === 'Active').map(s => `
                <label class="ct-mem-item" data-search="${(s.name + ' ' + s.role).toLowerCase()}" style="display:flex; align-items:center; gap:8px; padding:4px 0; font-size:12.5px; cursor:pointer;">
                  <input type="checkbox" class="ct-member-cb" value="${s.id}" /> ${s.name} <span style="color:var(--text-muted);">(${s.role})</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Operational Purpose</label>
              <input type="text" class="form-control" id="ct-purpose" placeholder="e.g. Inpatient ward coordination" />
            </div>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select class="form-control" id="ct-status">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Create Team</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('ct-member-search').addEventListener('input', (e) => {
          const q = e.target.value.toLowerCase();
          document.querySelectorAll('.ct-mem-item').forEach(el => {
            el.style.display = (!q || el.getAttribute('data-search').includes(q)) ? 'flex' : 'none';
          });
        });
        document.getElementById('form-create-team').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = document.getElementById('ct-name').value.trim();
          const leadId = document.getElementById('ct-lead').value;
          const memberIds = Array.from(new Set([leadId, ...Array.from(document.querySelectorAll('.ct-member-cb:checked')).map(c => c.value)]));
          store.update(s => {
            s.healthcareTeams.push({
              id: 'TEAM-' + Math.floor(10 + Math.random() * 89),
              name,
              departmentId: document.getElementById('ct-dept').value,
              branchId: document.getElementById('ct-branch').value,
              leadId,
              memberIds,
              purpose: document.getElementById('ct-purpose').value.trim(),
              status: document.getElementById('ct-status').value
            });
            store.addAuditLog('Healthcare Team', 'Staff Management', 'Created', `Created healthcare team ${name} with ${memberIds.length} member(s).`);
          });
          comp.closeModal();
          comp.showToast('Healthcare team created.');
        });
      }
    });
  }

  function openManageTeamModal(store, state, teamId) {
    const team = state.healthcareTeams.find(t => t.id === teamId);
    if (!team) return;
    const dept = store.getDepartment(team.departmentId);

    comp.openModal({
      title: `Manage Team — ${team.name}`,
      width: '600px',
      bodyHtml: `
        <form id="form-manage-team">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Team Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="mt-name" value="${team.name}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Department</label>
              <input type="text" class="form-control" value="${dept ? dept.name : team.departmentId}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Team Lead</label>
              <select class="form-control" id="mt-lead">
                ${state.staff.filter(s => s.status !== 'Suspended').map(s => `<option value="${s.id}" ${(team.leadId || team.memberIds[0]) === s.id ? 'selected' : ''}>${s.name} (${s.role})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Add Eligible Member</label>
              <div style="display:flex; gap:6px;">
                <select class="form-control" id="mt-add-member">
                  <option value="">Select staff to add...</option>
                  ${state.staff.filter(s => s.status !== 'Suspended' && !team.memberIds.includes(s.id)).map(s => `<option value="${s.id}">${s.name} (${s.role})</option>`).join('')}
                </select>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-mt-add">Add</button>
              </div>
            </div>
          </div>

          <div style="font-size:12.5px; font-weight:600; margin:8px 0 6px;">Current Team Members</div>
          <div id="mt-members-list" style="max-height:180px; overflow-y:auto; border:1px solid var(--border-light); border-radius:6px; padding:8px; margin-bottom:14px;"></div>

          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Team Changes</button>
          </div>
        </form>
      `,
      onMount: () => {
        let currentMemberIds = [...team.memberIds];
        const renderMemList = () => {
          const listEl = document.getElementById('mt-members-list');
          listEl.innerHTML = currentMemberIds.map(id => {
            const m = store.getStaff(id);
            if (!m) return '';
            return `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:5px 0; border-bottom:1px solid #F3F4F6; font-size:12.5px;">
                <span><strong>${m.name}</strong> · ${m.role} <span class="badge ${m.status === 'Suspended' ? 'badge-critical' : 'badge-neutral'}" style="margin-left:6px;">${m.status === 'Suspended' ? 'Unavailable — Suspended' : m.availability}</span></span>
                <button type="button" class="btn btn-secondary btn-xs btn-mt-rem" data-id="${m.id}">Remove</button>
              </div>
            `;
          }).join('') || `<div class="text-sub">No members assigned.</div>`;
          listEl.querySelectorAll('.btn-mt-rem').forEach(b => {
            b.addEventListener('click', () => {
              const remId = b.getAttribute('data-id');
              currentMemberIds = currentMemberIds.filter(x => x !== remId);
              renderMemList();
            });
          });
        };
        renderMemList();

        document.getElementById('btn-mt-add').addEventListener('click', () => {
          const val = document.getElementById('mt-add-member').value;
          if (val && !currentMemberIds.includes(val)) {
            currentMemberIds.push(val);
            renderMemList();
          }
        });

        document.getElementById('form-manage-team').addEventListener('submit', (e) => {
          e.preventDefault();
          const newName = document.getElementById('mt-name').value.trim();
          const newLead = document.getElementById('mt-lead').value;
          if (!currentMemberIds.includes(newLead)) currentMemberIds.push(newLead);
          store.update(s => {
            const t = s.healthcareTeams.find(x => x.id === teamId);
            if (t) {
              t.name = newName;
              t.leadId = newLead;
              t.memberIds = currentMemberIds;
              store.addAuditLog('Healthcare Team', 'Staff Management', 'Updated', `Updated team ${t.name} (${t.memberIds.length} members).`);
            }
          });
          comp.closeModal();
          comp.showToast('Healthcare team updated.');
        });
      }
    });
  }

  function openDeptAllocationModal(store, state, teamId) {
    const team = state.healthcareTeams.find(t => t.id === teamId);
    if (!team) return;
    const curDept = store.getDepartment(team.departmentId);
    const br = store.getBranch(team.branchId || state.ui.activeBranchId);
    const today = window.MedoraData.dates.today;

    comp.openModal({
      title: `Department Allocation — ${team.name}`,
      width: '540px',
      bodyHtml: `
        <form id="form-dept-alloc">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Team / Unit</label>
              <input type="text" class="form-control" value="${team.name}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Current Department</label>
              <input type="text" class="form-control" value="${curDept ? curDept.name : team.departmentId}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Branch</label>
              <input type="text" class="form-control" value="${br ? br.shortName : 'Main Campus'}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Target Department <span class="required">*</span></label>
              <select class="form-control" id="da-target-dept" required>
                ${state.departments.map(d => `<option value="${d.id}" ${d.id === team.departmentId ? 'selected' : ''}>${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Effective From Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="da-from" value="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Effective To Date (Optional)</label>
              <input type="date" class="form-control" id="da-to" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Reason / Administrative Notes <span class="required">*</span></label>
            <textarea class="form-control" id="da-reason" rows="2" placeholder="Operational justification for department allocation..." required></textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Allocation</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-dept-alloc').addEventListener('submit', (e) => {
          e.preventDefault();
          const targetDeptId = document.getElementById('da-target-dept').value;
          const fromDate = document.getElementById('da-from').value;
          const toDate = document.getElementById('da-to').value;
          const reason = document.getElementById('da-reason').value.trim();
          if (toDate && toDate < fromDate) {
            comp.showToast('Effective To Date cannot be before Effective From Date.', 'error');
            return;
          }
          const targetDept = store.getDepartment(targetDeptId);
          store.update(s => {
            const t = s.healthcareTeams.find(x => x.id === teamId);
            if (t) t.departmentId = targetDeptId;
            s.departmentAllocations.unshift({
              id: 'ALLOC-' + Math.floor(100 + Math.random() * 899),
              teamId,
              fromDeptId: team.departmentId,
              toDeptId: targetDeptId,
              effectiveFrom: fromDate,
              effectiveTo: toDate || 'Ongoing',
              reason,
              allocatedBy: s.adminProfile.name
            });
            store.addAuditLog('Department Allocation', 'Staff Management', 'Saved', `Allocated team ${team.name} to ${targetDept ? targetDept.name : targetDeptId} (Effective ${fromDate}).`);
          });
          comp.closeModal();
          comp.showToast('Department allocation saved.');
        });
      }
    });
  }

  return { render };
})();
