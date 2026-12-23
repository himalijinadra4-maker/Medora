/**
 * Medora Insurance Claims Portal - INS-P1-026 Claims User Permissions
 * Centralized RBAC permission matrix, user role assignments, separation of duties,
 * route/action enforcement, and permission history.
 */
window.PermissionsData = (function () {
  'use strict';

  const ROLES_KEY = 'medora_ins_roles';
  const ASSIGNMENTS_KEY = 'medora_ins_role_assignments';
  const HISTORY_KEY = 'medora_ins_perm_history';
  const DEMO_ROLE_KEY = 'medora_ins_demo_active_role';

  const ALL_PERMISSION_GROUPS = [
    { group: 'Dashboard', keys: ['dashboard.view'] },
    { group: 'Eligibility & Policy', keys: ['eligibility.view', 'eligibility.verify', 'policy.view'] },
    { group: 'Pre-Authorization', keys: ['preauth.view', 'preauth.create', 'preauth.submit'] },
    { group: 'Copayment', keys: ['copayment.view', 'copayment.calculate'] },
    { group: 'Claim Creation', keys: ['claim.view', 'claim.create', 'claim.edit'] },
    { group: 'Claim Validation & Duplicate', keys: ['claim.validate', 'duplicate.review'] },
    { group: 'Claim Submission & Tracking', keys: ['claim.submit', 'claim.track', 'rfi.respond'] },
    { group: 'Rejection, Appeals & Versions', keys: ['claim.correct', 'claim.resubmit', 'claim.approve_internal', 'appeals.manage'] },
    { group: 'Remittance & Reconciliation', keys: ['remittance.process', 'reconciliation.view', 'reconciliation.complete', 'adjustment.request', 'adjustment.approve', 'refund.request', 'refund.approve'] },
    { group: 'Reports & Audit', keys: ['reports.view', 'reports.export', 'audit.view'] },
    { group: 'Administration', keys: ['insurer.adapter.view', 'insurer.adapter.create', 'insurer.adapter.activate', 'claims.permissions.view', 'claims.permissions.manage'] }
  ];

  const ALL_KEYS = ALL_PERMISSION_GROUPS.flatMap(g => g.keys);

  function seedRoles() {
    return [
      { roleId: 'ROLE-SEC-ADMIN', roleName: 'Security Administrator', description: 'Manages roles, permissions, and user assignments.', core: true, status: 'Active', permissions: [...ALL_KEYS] },
      { roleId: 'ROLE-INS-OFF', roleName: 'Insurance Officer', description: 'Handles eligibility, pre-auth, validation, submission, tracking, RFIs, corrections.', core: true, status: 'Active', permissions: ['dashboard.view', 'eligibility.view', 'eligibility.verify', 'policy.view', 'preauth.view', 'preauth.create', 'preauth.submit', 'copayment.view', 'claim.view', 'claim.validate', 'claim.submit', 'claim.track', 'rfi.respond', 'claim.correct', 'claim.resubmit', 'appeals.manage', 'reports.view'] },
      { roleId: 'ROLE-BILL-OFF', roleName: 'Billing Officer', description: 'Reviews completed services, calculates copayments, creates/edits draft claims.', core: false, status: 'Active', permissions: ['dashboard.view', 'policy.view', 'copayment.view', 'copayment.calculate', 'claim.view', 'claim.create', 'claim.edit'] },
      { roleId: 'ROLE-INS-SUP', roleName: 'Insurance Supervisor', description: 'Reviews exceptions and authorizes internal claim workflow approvals.', core: false, status: 'Active', permissions: ['dashboard.view', 'eligibility.view', 'policy.view', 'preauth.view', 'claim.view', 'claim.validate', 'claim.track', 'claim.approve_internal', 'duplicate.review', 'appeals.manage', 'reports.view', 'reports.export'] },
      { roleId: 'ROLE-FIN-OFF', roleName: 'Finance Officer', description: 'Processes remittances, records receipts, reconciles payments, requests adjustments/refunds.', core: false, status: 'Active', permissions: ['dashboard.view', 'claim.view', 'remittance.process', 'reconciliation.view', 'reconciliation.complete', 'adjustment.request', 'refund.request', 'reports.view'] },
      { roleId: 'ROLE-FIN-APP', roleName: 'Finance Approver', description: 'Approves financial adjustments and refund requests (separation of duties enforced).', core: false, status: 'Active', permissions: ['dashboard.view', 'reconciliation.view', 'adjustment.approve', 'refund.approve', 'reports.view', 'reports.export'] },
      { roleId: 'ROLE-INT-ADM', roleName: 'Integration Administrator', description: 'Configures and activates insurer adapters and field/status mappings.', core: false, status: 'Active', permissions: ['dashboard.view', 'insurer.adapter.view', 'insurer.adapter.create', 'insurer.adapter.activate'] },
      { roleId: 'ROLE-COMP-OFF', roleName: 'Compliance Officer', description: 'Reviews audit trail, duplicate claims, and compliance reports.', core: false, status: 'Active', permissions: ['dashboard.view', 'claim.view', 'duplicate.review', 'reports.view', 'reports.export', 'audit.view'] },
      { roleId: 'ROLE-RPT-USR', roleName: 'Reporting User', description: 'Views and exports authorized operational & financial reports.', core: false, status: 'Active', permissions: ['dashboard.view', 'reports.view', 'reports.export'] },
      { roleId: 'ROLE-READ-ONLY', roleName: 'Read-Only User', description: 'Views permitted claim and policy records without state-changing privileges.', core: false, status: 'Active', permissions: ['dashboard.view', 'eligibility.view', 'policy.view', 'claim.view', 'reconciliation.view', 'reports.view'] }
    ];
  }

  function seedAssignments() {
    return [
      { assignmentId: 'ASG-001', employeeId: 'EMP-1001', employeeName: 'Ananya Verma', department: 'Insurance Claims', roleId: 'ROLE-SEC-ADMIN', status: 'Active', assignedBy: 'System', assignedAt: '2026-01-10' },
      { assignmentId: 'ASG-002', employeeId: 'EMP-1002', employeeName: 'Rohan Mehta', department: 'Insurance Claims', roleId: 'ROLE-INS-OFF', status: 'Active', assignedBy: 'Ananya Verma', assignedAt: '2026-01-15' },
      { assignmentId: 'ASG-003', employeeId: 'EMP-1003', employeeName: 'Priya Nair', department: 'Billing', roleId: 'ROLE-BILL-OFF', status: 'Active', assignedBy: 'Ananya Verma', assignedAt: '2026-02-01' },
      { assignmentId: 'ASG-004', employeeId: 'EMP-1004', employeeName: 'Vikram Rao', department: 'Finance', roleId: 'ROLE-FIN-OFF', status: 'Active', assignedBy: 'Ananya Verma', assignedAt: '2026-02-05' },
      { assignmentId: 'ASG-005', employeeId: 'EMP-1005', employeeName: 'Neha Kapoor', department: 'Finance', roleId: 'ROLE-FIN-APP', status: 'Active', assignedBy: 'Ananya Verma', assignedAt: '2026-02-05' }
    ];
  }

  function getRoles() {
    try {
      const raw = localStorage.getItem(ROLES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedRoles();
    saveRoles(seeded);
    return seeded;
  }

  function saveRoles(list) { try { localStorage.setItem(ROLES_KEY, JSON.stringify(list)); } catch (e) {} }

  function getAssignments() {
    try {
      const raw = localStorage.getItem(ASSIGNMENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedAssignments();
    saveAssignments(seeded);
    return seeded;
  }

  function saveAssignments(list) { try { localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(list)); } catch (e) {} }

  function getHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) { return []; }
  }

  function addHistory(entry) {
    const list = getHistory();
    list.unshift({
      changeRef: 'PRM-' + Date.now().toString().slice(-6),
      changedAt: Utils.formatDateTime ? Utils.formatDateTime(new Date()) : new Date().toISOString().slice(0, 16),
      ...entry
    });
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 150))); } catch (e) {}
  }

  function getDemoActiveRoleId() {
    return localStorage.getItem(DEMO_ROLE_KEY) || '';
  }

  function setDemoActiveRoleId(roleId) {
    if (!roleId) localStorage.removeItem(DEMO_ROLE_KEY);
    else localStorage.setItem(DEMO_ROLE_KEY, roleId);
  }

  return {
    ALL_PERMISSION_GROUPS,
    ALL_KEYS,
    getRoles,
    saveRoles,
    getAssignments,
    saveAssignments,
    getHistory,
    addHistory,
    getDemoActiveRoleId,
    setDemoActiveRoleId
  };
})();

window.PermissionsService = (function () {
  'use strict';

  function getCurrentUser() {
    if (window.AppLayout && AppLayout.session) return AppLayout.session;
    if (window.SessionManager && SessionManager.getSession) return SessionManager.getSession();
    return { employeeId: 'EMP-1001', name: 'Insurance Officer', role: 'Security Administrator' };
  }

  function getEffectiveRole() {
    const roles = PermissionsData.getRoles();
    const demoRoleId = PermissionsData.getDemoActiveRoleId();
    if (demoRoleId) {
      const r = roles.find(x => x.roleId === demoRoleId);
      if (r) return r;
    }
    const user = getCurrentUser();
    const assignments = PermissionsData.getAssignments();
    const asg = assignments.find(a => a.employeeId === user.employeeId && a.status === 'Active');
    if (asg) {
      const r = roles.find(x => x.roleId === asg.roleId);
      if (r) return r;
    }
    // Default fallback for demo login
    return roles[0];
  }

  function hasPermission(permissionKey, context = {}) {
    const role = getEffectiveRole();
    if (!role || role.status !== 'Active') return false;
    if (!(role.permissions || []).includes(permissionKey)) return false;

    // Separation of duties check for financial approvals
    if ((permissionKey === 'adjustment.approve' || permissionKey === 'refund.approve') && context.requestedBy) {
      const user = getCurrentUser();
      if (context.requestedBy === user.name || context.requestedBy === user.employeeId) {
        return false;
      }
    }
    return true;
  }

  function requirePermission(permissionKey, context = {}) {
    if (hasPermission(permissionKey, context)) return true;
    const user = getCurrentUser();
    const role = getEffectiveRole();
    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Claims Permissions',
        category: 'Security',
        action: 'Permission Denied',
        entityType: 'Permission',
        entityId: permissionKey,
        newState: 'Denied',
        outcome: 'Blocked',
        remarks: `User ${user.name} (${role ? role.roleName : 'None'}) denied ${permissionKey}`
      });
    }
    if (window.Utils) {
      Utils.showToast(`Access Denied: You do not have permission (${permissionKey}) to perform this action.`, 'error');
    }
    return false;
  }

  function canAccessPage(page, tab) {
    if (page === 'settings' || page === 'help') return true;
    if (page === 'dashboard') return hasPermission('dashboard.view');
    if (page === 'verification') return tab === 'policy' ? hasPermission('policy.view') : hasPermission('eligibility.view');
    if (page === 'preauth') return hasPermission('preauth.view');
    if (page === 'copayment') return hasPermission('copayment.view');
    if (page === 'claims') {
      if (tab === 'validation') return hasPermission('claim.validate') || hasPermission('claim.view');
      if (tab === 'submission') return hasPermission('claim.submit') || hasPermission('claim.view');
      if (tab === 'tracking') return hasPermission('claim.track') || hasPermission('claim.view');
      if (tab === 'rejection') return hasPermission('claim.correct') || hasPermission('claim.view');
      if (tab === 'appeals') return hasPermission('appeals.manage') || hasPermission('claim.view');
      return hasPermission('claim.view');
    }
    if (page === 'reconciliation') return hasPermission('reconciliation.view') || hasPermission('remittance.process');
    if (page === 'reports-audit') return tab === 'audit' ? hasPermission('audit.view') : hasPermission('reports.view');
    return true;
  }

  return {
    getCurrentUser,
    getEffectiveRole,
    hasPermission,
    requirePermission,
    canAccessPage
  };
})();

window.PermissionsModule = (function () {
  'use strict';

  const state = {
    subTab: 'roles', // roles | matrix | assignments | history
    selectedRoleId: 'ROLE-INS-OFF'
  };

  function render(container) {
    if (!container) return;
    const roles = PermissionsData.getRoles();
    const assignments = PermissionsData.getAssignments();
    const history = PermissionsData.getHistory();
    const activeRole = PermissionsService.getEffectiveRole();
    const esc = Utils.escapeHtml;

    let body = '';
    if (state.subTab === 'roles') {
      body = `
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr><th>Role ID</th><th>Role Name</th><th>Description</th><th>Users</th><th>Permissions</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${roles.map(r => {
                const cnt = assignments.filter(a => a.roleId === r.roleId && a.status === 'Active').length;
                return `
                  <tr>
                    <td class="font-mono">${esc(r.roleId)}</td>
                    <td><strong>${esc(r.roleName)}</strong> ${r.core ? '<span class="badge badge-neutral">Core</span>' : ''}</td>
                    <td>${esc(r.description)}</td>
                    <td>${cnt}</td>
                    <td>${(r.permissions || []).length}</td>
                    <td><span class="cl-badge cl-approved">${esc(r.status)}</span></td>
                    <td><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PermissionsModule.editRole('${esc(r.roleId)}')">Edit Permissions</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.subTab === 'matrix') {
      const selRole = roles.find(r => r.roleId === state.selectedRoleId) || roles[0];
      body = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <label class="ins-label" style="margin:0;">Select Role:</label>
            <select class="ins-select" style="max-width:260px;" onchange="PermissionsModule.selectRole(this.value)">
              ${roles.map(r => `<option value="${esc(r.roleId)}" ${selRole.roleId === r.roleId ? 'selected' : ''}>${esc(r.roleName)}</option>`).join('')}
            </select>
          </div>
          <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PermissionsModule.saveMatrix('${esc(selRole.roleId)}')">Save Role Permissions</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
          ${PermissionsData.ALL_PERMISSION_GROUPS.map(g => `
            <div class="ins-card" style="padding:12px;">
              <h5 style="margin-top:0;margin-bottom:8px;">${esc(g.group)}</h5>
              ${g.keys.map(k => `
                <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;margin-bottom:4px;">
                  <input type="checkbox" class="prm-matrix-chk" value="${esc(k)}" ${(selRole.permissions || []).includes(k) ? 'checked' : ''} />
                  <span class="font-mono">${esc(k)}</span>
                </label>
              `).join('')}
            </div>
          `).join('')}
        </div>
      `;
    } else if (state.subTab === 'assignments') {
      body = `
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Employee ID</th><th>Name</th><th>Department</th><th>Assigned Role</th><th>Assigned By</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${assignments.map(a => {
                const r = roles.find(x => x.roleId === a.roleId);
                return `
                  <tr>
                    <td class="font-mono">${esc(a.employeeId)}</td>
                    <td><strong>${esc(a.employeeName)}</strong></td>
                    <td>${esc(a.department)}</td>
                    <td>${esc(r ? r.roleName : a.roleId)}</td>
                    <td>${esc(a.assignedBy)}</td>
                    <td><span class="cl-badge cl-approved">${esc(a.status)}</span></td>
                    <td>
                      <select class="ins-select" style="max-width:200px;height:30px;" onchange="PermissionsModule.changeAssignment('${esc(a.assignmentId)}', this.value)">
                        ${roles.map(rl => `<option value="${esc(rl.roleId)}" ${rl.roleId === a.roleId ? 'selected' : ''}>${esc(rl.roleName)}</option>`).join('')}
                      </select>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.subTab === 'history') {
      body = `
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Change Ref</th><th>Target</th><th>Previous</th><th>Updated</th><th>Reason</th><th>Changed By</th><th>Date</th></tr></thead>
            <tbody>
              ${history.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">No permission changes recorded yet.</td></tr>` : history.map(h => `
                <tr>
                  <td class="font-mono">${esc(h.changeRef)}</td>
                  <td>${esc(h.target)}</td>
                  <td>${esc(h.prev)}</td>
                  <td>${esc(h.next)}</td>
                  <td>${esc(h.reason)}</td>
                  <td>${esc(h.changedBy)}</td>
                  <td>${esc(h.changedAt)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div>
        <div style="margin-bottom:12px;">
          <h3 style="margin:0;">Claims User Permissions</h3>
          <p style="margin:0;font-size:12.5px;color:#64748b;">Manage role-based access and operational permissions for insurance workflows.</p>
        </div>

        <div class="elig-banner elig-banner-info" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span><strong>Prototype Demo Role Preview:</strong> Active Role = <strong>${esc(activeRole ? activeRole.roleName : 'Default')}</strong></span>
          <div style="display:flex;align-items:center;gap:8px;">
            <label style="font-size:12px;">Simulate Role:</label>
            <select class="ins-select" style="max-width:220px;height:30px;" onchange="PermissionsModule.switchDemoRole(this.value)">
              <option value="">Assigned Employee Role</option>
              ${roles.map(r => `<option value="${esc(r.roleId)}" ${PermissionsData.getDemoActiveRoleId() === r.roleId ? 'selected' : ''}>${esc(r.roleName)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="settings-tabs" style="margin-bottom:12px;">
          <button type="button" class="settings-tab-btn ${state.subTab === 'roles' ? 'active' : ''}" onclick="PermissionsModule.setSubTab('roles')">Roles (${roles.length})</button>
          <button type="button" class="settings-tab-btn ${state.subTab === 'matrix' ? 'active' : ''}" onclick="PermissionsModule.setSubTab('matrix')">Permission Matrix</button>
          <button type="button" class="settings-tab-btn ${state.subTab === 'assignments' ? 'active' : ''}" onclick="PermissionsModule.setSubTab('assignments')">User Role Assignments</button>
          <button type="button" class="settings-tab-btn ${state.subTab === 'history' ? 'active' : ''}" onclick="PermissionsModule.setSubTab('history')">Permission History (${history.length})</button>
        </div>

        ${body}
      </div>
    `;
  }

  function saveMatrix(roleId) {
    if (!PermissionsService.requirePermission('claims.permissions.manage')) return;
    const checked = Array.from(document.querySelectorAll('.prm-matrix-chk:checked')).map(el => el.value);
    const roles = PermissionsData.getRoles();
    const role = roles.find(r => r.roleId === roleId);
    if (!role) return;
    if (role.roleId === 'ROLE-SEC-ADMIN' && !checked.includes('claims.permissions.manage')) {
      Utils.showToast('Cannot remove claims.permissions.manage from Security Administrator.', 'error');
      return;
    }
    const prevCount = (role.permissions || []).length;
    role.permissions = checked;
    PermissionsData.saveRoles(roles);

    const user = PermissionsService.getCurrentUser();
    PermissionsData.addHistory({
      target: role.roleName,
      prev: `${prevCount} permissions`,
      next: `${checked.length} permissions`,
      reason: 'Updated via Permission Matrix',
      changedBy: user.name
    });
    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Claims Permissions',
        category: 'Security',
        action: 'Role Permissions Updated',
        entityType: 'Role',
        entityId: roleId,
        previousState: `${prevCount} permissions`,
        newState: `${checked.length} permissions`,
        outcome: 'Success',
        remarks: `Updated permissions for ${role.roleName}`
      });
    }
    Utils.showToast(`Saved ${checked.length} permission(s) for ${role.roleName}.`, 'success');
    AppLayout.switchSettingsTab('permissions');
  }

  function changeAssignment(assignmentId, newRoleId) {
    if (!PermissionsService.requirePermission('claims.permissions.manage')) return;
    const list = PermissionsData.getAssignments();
    const asg = list.find(a => a.assignmentId === assignmentId);
    if (!asg) return;
    const prevRole = asg.roleId;
    asg.roleId = newRoleId;
    PermissionsData.saveAssignments(list);
    const user = PermissionsService.getCurrentUser();
    PermissionsData.addHistory({
      target: `${asg.employeeName} (${asg.employeeId})`,
      prev: prevRole,
      next: newRoleId,
      reason: 'Role Assignment Changed',
      changedBy: user.name
    });
    Utils.showToast(`Updated role assignment for ${asg.employeeName}.`, 'success');
    AppLayout.switchSettingsTab('permissions');
  }

  function switchDemoRole(roleId) {
    PermissionsData.setDemoActiveRoleId(roleId);
    Utils.showToast('Simulated active role updated for prototype preview.', 'info');
    AppLayout.switchSettingsTab('permissions');
  }

  function setSubTab(t) { state.subTab = t; AppLayout.switchSettingsTab('permissions'); }
  function selectRole(id) { state.selectedRoleId = id; AppLayout.switchSettingsTab('permissions'); }
  function editRole(id) { state.selectedRoleId = id; state.subTab = 'matrix'; AppLayout.switchSettingsTab('permissions'); }

  return {
    render,
    saveMatrix,
    changeAssignment,
    switchDemoRole,
    setSubTab,
    selectRole,
    editRole
  };
})();
