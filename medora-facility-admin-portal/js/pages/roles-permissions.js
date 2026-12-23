/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — ROLES & PERMISSIONS (HADM-P1-004)
 * Facility Administrator role is strictly Protected (read-only: cannot self-modify,
 * self-escalate, or remove clinical/audit/financial locks).
 */

window.MedoraRolesPermissionsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let selectedRoleId = 'ROLE-FAC-ADMIN';
  let roleSearch = '';

  const adminLockedActions = {
    'Care Management': ['create', 'edit', 'delete', 'approve'],
    'Lab & Pharmacy Ops': ['approve', 'delete'],
    'Audit Logs': ['create', 'edit', 'delete', 'approve'],
    'Exceptional Clinical Access': ['approve'],
    'Roles & Permissions': ['approve'],
    'Billing & Payments': ['approve']
  };

  function isProtectedSelfRole(role, state) {
    return role && (role.id === 'ROLE-FAC-ADMIN' || role.id === state.auth.activeRoleId);
  }

  function getLockedActionsForRole(role, mod, state) {
    if (isProtectedSelfRole(role, state)) {
      return ['view', 'create', 'edit', 'delete', 'approve'];
    }
    const locks = new Set();
    if (mod === 'Audit Logs') {
      ['create', 'edit', 'delete', 'approve'].forEach(a => locks.add(a));
    }
    if (mod === 'Care Management') {
      ['approve'].forEach(a => locks.add(a));
    }
    if (mod === 'Exceptional Clinical Access') {
      ['approve'].forEach(a => locks.add(a));
    }
    if (adminLockedActions[mod] && (role.category === 'Administrative' || role.category === 'Support Staff')) {
      adminLockedActions[mod].forEach(a => locks.add(a));
    }
    return Array.from(locks);
  }

  function render(container) {
    const store = window.MedoraStore;
    const state = store.getState();
    const filteredRoles = state.roles.filter(r =>
      !roleSearch || r.name.toLowerCase().includes(roleSearch.toLowerCase()) || (r.category || '').toLowerCase().includes(roleSearch.toLowerCase())
    );
    const role = state.roles.find(r => r.id === selectedRoleId) || filteredRoles[0] || state.roles[0];
    if (role) selectedRoleId = role.id;
    const isProtected = isProtectedSelfRole(role, state);
    const modules = window.MedoraData.permissionModules;
    const canEdit = !isProtected && store.hasPermission('Roles & Permissions', 'edit');

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Roles & Permissions</h1>
          <p class="page-subtitle">Configure authorized staff role templates and module permissions. Protected roles, clinical boundaries, and audit logs remain locked.</p>
        </div>
        <div class="page-header-actions">
          ${store.hasPermission('Roles & Permissions', 'create') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-role">${icons.get('plus')} Create Role</button>` : ''}
        </div>
      </div>

      <!-- Compact Role Selection Bar -->
      <div class="card" style="padding:14px 16px; margin-bottom:16px;">
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end; justify-content:space-between;">
          <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end; flex:1;">
            <div style="min-width:220px; flex:1; max-width:280px;">
              <label class="form-label" style="margin-bottom:4px;">Search Role</label>
              <div class="search-input-wrap" style="max-width:100%;">
                ${icons.get('search')}
                <input type="text" class="form-control" id="rp-role-search" placeholder="Search role name..." value="${roleSearch}" />
              </div>
            </div>
            <div style="min-width:280px; flex:1; max-width:380px;">
              <label class="form-label" style="margin-bottom:4px;">Select Role (${filteredRoles.length})</label>
              <select class="form-control" id="rp-role-select">
                ${(filteredRoles.length ? filteredRoles : state.roles).map(r => {
                  const label = isProtectedSelfRole(r, state)
                    ? `${r.name} — Protected Role`
                    : `${r.name}${r.category ? ` (${r.category})` : ''}${r.isTemplate ? ' — Template' : ''}`;
                  return `<option value="${r.id}" ${r.id === role.id ? 'selected' : ''}>${label}</option>`;
                }).join('')}
              </select>
            </div>
          </div>
          ${!isProtected && canEdit ? `
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-edit-role">${icons.get('edit')} Edit Role</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-save-matrix">Save Matrix</button>
            </div>
          ` : ''}
        </div>
        <div style="margin-top:10px; font-size:12px; color:var(--text-secondary); display:flex; gap:16px; flex-wrap:wrap;">
          <span><strong>Category:</strong> ${role.category || 'Administrative'}</span>
          <span><strong>Department Scope:</strong> ${role.departmentScope === 'Specific Departments' && role.applicableDepartments?.length ? role.applicableDepartments.map(id => store.getDepartment(id)?.name || id).join(', ') : 'All Authorized Departments'}</span>
          <span><strong>Description:</strong> ${role.description}</span>
        </div>
        ${isProtected ? `
          <div style="margin-top:10px; font-size:12px; color:var(--text-secondary); display:flex; align-items:center; gap:6px;">
            ${icons.get('lock')}
            <span>This is a protected role. You can view your assigned permissions but cannot modify them.</span>
          </div>
        ` : ''}
      </div>

      <!-- Full-Width Permission Matrix -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            ${isProtected ? icons.get('lock') : icons.get('roles')}
            <span>${role.name} — Permission Matrix${isProtected ? ' (Read-Only)' : ''}</span>
          </div>
          <span class="text-sub">${isProtected ? 'Self-permission modification is disabled' : 'Protected clinical, financial approval, and audit permissions remain locked'}</span>
        </div>

        <div class="table-wrapper">
          <table class="table permission-matrix-table">
            <thead>
              <tr>
                <th>Module</th>
                <th>View</th>
                <th>Create</th>
                <th>Edit</th>
                <th>Delete</th>
                <th>Approve</th>
              </tr>
            </thead>
            <tbody>
              ${modules.map(mod => {
                const p = (role.permissions && role.permissions[mod]) || { view: false, create: false, edit: false, delete: false, approve: false };
                const lockedList = getLockedActionsForRole(role, mod, state);
                return `
                  <tr>
                    <td>${mod}</td>
                    ${['view', 'create', 'edit', 'delete', 'approve'].map(act => {
                      const isLocked = lockedList.includes(act);
                      return `
                        <td>
                          <input type="checkbox"
                            class="perm-cb"
                            data-mod="${mod}"
                            data-act="${act}"
                            ${p[act] ? 'checked' : ''}
                            ${(isLocked || !canEdit) ? 'disabled' : ''}
                            title="${isProtected ? 'Protected role — read-only' : (isLocked ? 'Protected by clinical/audit/financial policy' : act)}" />
                        </td>
                      `;
                    }).join('')}
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('rp-role-search')?.addEventListener('input', (e) => {
      roleSearch = e.target.value;
      const matches = state.roles.filter(r => !roleSearch || r.name.toLowerCase().includes(roleSearch.toLowerCase()));
      if (matches.length && !matches.some(m => m.id === selectedRoleId)) {
        selectedRoleId = matches[0].id;
      }
      render(container);
      const searchEl = document.getElementById('rp-role-search');
      if (searchEl) {
        searchEl.focus();
        searchEl.setSelectionRange(searchEl.value.length, searchEl.value.length);
      }
    });

    document.getElementById('rp-role-select')?.addEventListener('change', (e) => {
      selectedRoleId = e.target.value;
      render(container);
    });

    document.getElementById('btn-save-matrix')?.addEventListener('click', () => {
      if (isProtectedSelfRole(role, store.getState())) {
        comp.showToast('Protected role permissions cannot be modified.', 'error');
        return;
      }
      if (!store.hasPermission('Roles & Permissions', 'edit')) {
        comp.showToast('Insufficient authorization to modify permissions.', 'error');
        return;
      }
      const updated = {};
      container.querySelectorAll('.perm-cb').forEach(cb => {
        const mod = cb.getAttribute('data-mod');
        const act = cb.getAttribute('data-act');
        if (!updated[mod]) updated[mod] = { view: false, create: false, edit: false, delete: false, approve: false };
        const locked = getLockedActionsForRole(role, mod, state).includes(act);
        updated[mod][act] = locked ? Boolean(role.permissions?.[mod]?.[act]) : cb.checked;
      });
      store.update(s => {
        const target = s.roles.find(r => r.id === role.id);
        if (target && !isProtectedSelfRole(target, s)) {
          target.permissions = updated;
          store.addAuditLog('Roles & Permissions', 'Governance', 'Updated', `Updated permission matrix for role ${target.name}.`);
          if (window.MedoraBridge) {
            window.MedoraBridge.upsert('permissions', {
              id: target.id,
              roleId: target.id,
              roleName: target.name,
              permissions: updated
            }, 'medora-facility-admin-portal');
            window.MedoraBridge.notify({
              title: `Permissions Updated: ${target.name}`,
              targetPortal: 'all',
              recordId: target.id,
              sourcePortal: 'medora-facility-admin-portal'
            });
          }
        }
      });
      comp.showToast(`Permission matrix saved for ${role.name}.`);
    });

    document.getElementById('btn-create-role')?.addEventListener('click', () => openRoleModal(store, state, null, container));
    document.getElementById('btn-edit-role')?.addEventListener('click', () => {
      if (isProtectedSelfRole(role, store.getState())) {
        comp.showToast('Protected role cannot be edited.', 'error');
        return;
      }
      openRoleModal(store, state, role, container);
    });
  }

  function openRoleModal(store, state, existing = null, container) {
    if (existing && isProtectedSelfRole(existing, state)) {
      comp.showToast('Protected role cannot be modified.', 'error');
      return;
    }
    comp.openModal({
      title: existing ? `Edit Role — ${existing.name}` : 'Create Role',
      width: '580px',
      bodyHtml: `
        <form id="form-role-modal">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Role Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="nr-name" value="${existing ? existing.name : ''}" placeholder="e.g. Department Coordinator" required />
            </div>
            <div class="form-group">
              <label class="form-label">Role Category <span class="required">*</span></label>
              <select class="form-control" id="nr-cat">
                ${['Clinical', 'Administrative', 'Finance', 'Support Staff'].map(c => `<option value="${c}" ${(existing ? (existing.category || 'Administrative') : 'Clinical') === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
            ${!existing ? `
              <div class="form-group">
                <label class="form-label">Base Role / Copy Permissions (Optional)</label>
                <select class="form-control" id="nr-base">
                  <option value="">Start with Minimal View-Only</option>
                  ${state.roles.filter(r => !isProtectedSelfRole(r, state)).map(r => `<option value="${r.id}">${r.name}</option>`).join('')}
                </select>
              </div>
            ` : ''}
            <div class="form-group">
              <label class="form-label">Department Scope <span class="required">*</span></label>
              <select class="form-control" id="nr-scope">
                <option value="All Authorized Departments" ${(!existing || existing.departmentScope !== 'Specific Departments') ? 'selected' : ''}>All Authorized Departments</option>
                <option value="Specific Departments" ${existing && existing.departmentScope === 'Specific Departments' ? 'selected' : ''}>Specific Departments</option>
              </select>
            </div>
          </div>

          <div class="form-group" id="nr-depts-wrap" style="display:${existing && existing.departmentScope === 'Specific Departments' ? 'block' : 'none'};">
            <label class="form-label">Applicable Departments</label>
            <div style="max-height:110px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px; padding:8px; display:grid; grid-template-columns:1fr 1fr; gap:4px;">
              ${state.departments.map(d => `
                <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
                  <input type="checkbox" class="nr-dept-cb" value="${d.id}" ${existing && (existing.applicableDepartments || []).includes(d.id) ? 'checked' : ''} /> ${d.name}
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Description <span class="required">*</span></label>
            <textarea class="form-control" id="nr-desc" rows="2" required>${existing ? existing.description : ''}</textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Role' : 'Create & Configure Permissions'}</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('nr-scope').addEventListener('change', (e) => {
          document.getElementById('nr-depts-wrap').style.display = e.target.value === 'Specific Departments' ? 'block' : 'none';
        });

        document.getElementById('form-role-modal').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = document.getElementById('nr-name').value.trim();
          const category = document.getElementById('nr-cat').value;
          const departmentScope = document.getElementById('nr-scope').value;
          const applicableDepartments = departmentScope === 'Specific Departments'
            ? Array.from(document.querySelectorAll('.nr-dept-cb:checked')).map(c => c.value)
            : [];
          const description = document.getElementById('nr-desc').value.trim();

          const dup = state.roles.some(r => (!existing || r.id !== existing.id) && r.name.toLowerCase() === name.toLowerCase());
          if (dup) {
            comp.showToast('A role with this name already exists in the facility scope.', 'error');
            return;
          }

          if (existing) {
            if (isProtectedSelfRole(existing, state)) return;
            comp.closeModal();
            store.update(s => {
              const target = s.roles.find(r => r.id === existing.id);
              if (target) Object.assign(target, { name, category, departmentScope, applicableDepartments, description });
              store.addAuditLog('Roles & Permissions', 'Governance', 'Updated', `Updated role metadata for ${name}.`);
            });
            comp.showToast('Role updated.');
          } else {
            const baseId = document.getElementById('nr-base').value;
            const baseRole = baseId ? state.roles.find(r => r.id === baseId) : null;
            const copiedPerms = baseRole
              ? JSON.parse(JSON.stringify(baseRole.permissions))
              : { 'Dashboard': { view: true, create: false, edit: false, delete: false, approve: false } };
            const newId = 'ROLE-' + Math.floor(100 + Math.random() * 899);
            selectedRoleId = newId;
            comp.closeModal();
            store.update(s => {
              s.roles.push({
                id: newId,
                name,
                category,
                departmentScope,
                applicableDepartments,
                description,
                isTemplate: false,
                permissions: copiedPerms
              });
              store.addAuditLog('Roles & Permissions', 'Governance', 'Created', `Created role ${name} (${newId}).`);
            });
            comp.showToast(`Role ${name} created. Configure permissions below.`);
            render(container);
          }
        });
      }
    });
  }

  return { render };
})();
