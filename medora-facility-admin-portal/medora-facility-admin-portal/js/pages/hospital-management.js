/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — HOSPITAL MANAGEMENT (HADM-P1-002, HADM-P1-005)
 * Tabs: Hospital Profile, Departments, Branch Management, Working Hours, Holiday Calendar.
 */

window.MedoraHospitalManagementPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'profile';
  let deptSearch = '';
  let deptStatusFilter = 'All';

  function render(container, subTab) {
    if (subTab && ['profile', 'departments', 'branches', 'hours', 'holidays'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Hospital Management</h1>
          <p class="page-subtitle">Manage facility profile, registration, departments, authorized branches, working hours, and holidays.</p>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'profile' ? 'active' : ''}" data-tab="profile">Hospital Profile</button>
        <button class="tab-btn ${activeTab === 'departments' ? 'active' : ''}" data-tab="departments">Departments (${state.departments.length})</button>
        <button class="tab-btn ${activeTab === 'branches' ? 'active' : ''}" data-tab="branches">Branch Management (${state.branches.length})</button>
        <button class="tab-btn ${activeTab === 'hours' ? 'active' : ''}" data-tab="hours">Working Hours</button>
        <button class="tab-btn ${activeTab === 'holidays' ? 'active' : ''}" data-tab="holidays">Holiday Calendar (${state.holidays.length})</button>
      </div>

      <div id="hospital-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    const contentEl = document.getElementById('hospital-tab-content');
    if (activeTab === 'profile') renderProfile(contentEl, store, state);
    if (activeTab === 'departments') renderDepartments(contentEl, store, state);
    if (activeTab === 'branches') renderBranches(contentEl, store, state);
    if (activeTab === 'hours') renderWorkingHours(contentEl, store, state);
    if (activeTab === 'holidays') renderHolidays(contentEl, store, state);
  }

  function renderProfile(el, store, state) {
    const h = state.hospitalProfile;
    const canEdit = store.hasPermission('Hospital Profile', 'edit');

    el.innerHTML = `
      <div class="card" style="padding:20px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px; padding-bottom:18px; border-bottom:1px solid var(--border-light); margin-bottom:18px;">
          <div style="display:flex; align-items:center; gap:16px;">
            <div style="width:68px; height:68px; border-radius:10px; background:#262626; color:#fff; display:flex; align-items:center; justify-content:center; font-size:22px; font-weight:700; overflow:hidden; border:1px solid var(--border-color);">
              ${h.logoDataUrl ? `<img src="${h.logoDataUrl}" style="width:100%;height:100%;object-fit:cover;" />` : icons.get('hospital')}
            </div>
            <div>
              <h2 style="margin:0; font-size:18px;">${h.name}</h2>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:3px;">
                Registration: <strong class="text-mono">${h.registrationNumber}</strong> • License: <strong class="text-mono">${h.licenseNumber}</strong>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                License Valid Until: <strong>${h.licenseExpiry}</strong> • ${h.accreditation}
              </div>
            </div>
          </div>
          ${canEdit ? `
            <div>
              <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-hosp-logo">${icons.get('upload')} Upload Hospital Logo</button>
              <input type="file" id="input-hosp-logo" accept="image/*" style="display:none;" />
            </div>
          ` : ''}
        </div>

        <form id="form-hospital-profile">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Hospital Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="hp-name" value="${h.name}" ${canEdit ? '' : 'disabled'} required />
            </div>
            <div class="form-group">
              <label class="form-label">Registration Number</label>
              <input type="text" class="form-control text-mono" id="hp-reg" value="${h.registrationNumber}" ${canEdit ? '' : 'disabled'} />
            </div>
            <div class="form-group">
              <label class="form-label">License Number</label>
              <input type="text" class="form-control text-mono" id="hp-lic" value="${h.licenseNumber}" ${canEdit ? '' : 'disabled'} />
            </div>
            <div class="form-group">
              <label class="form-label">License Expiry Date</label>
              <input type="date" class="form-control" id="hp-lic-exp" value="${h.licenseExpiry}" ${canEdit ? '' : 'disabled'} />
            </div>
            <div class="form-group">
              <label class="form-label">Contact Phone <span class="required">*</span></label>
              <input type="text" class="form-control" id="hp-phone" value="${h.phone}" ${canEdit ? '' : 'disabled'} required />
            </div>
            <div class="form-group">
              <label class="form-label">Official Email <span class="required">*</span></label>
              <input type="email" class="form-control" id="hp-email" value="${h.email}" ${canEdit ? '' : 'disabled'} required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Hospital Address <span class="required">*</span></label>
            <input type="text" class="form-control" id="hp-address" value="${h.address}" ${canEdit ? '' : 'disabled'} required />
          </div>
          ${canEdit ? `
            <div style="display:flex; justify-content:flex-end; margin-top:12px;">
              <button type="submit" class="btn btn-primary">Save Hospital Profile</button>
            </div>
          ` : ''}
        </form>
      </div>
    `;

    document.getElementById('btn-upload-hosp-logo')?.addEventListener('click', () => {
      document.getElementById('input-hosp-logo').click();
    });

    document.getElementById('input-hosp-logo')?.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        store.update(s => {
          s.hospitalProfile.logoDataUrl = reader.result;
          store.addAuditLog('Hospital Profile', 'Hospital Management', 'Updated', `Uploaded hospital logo (${file.name}).`);
        });
        comp.showToast('Hospital logo updated.');
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('form-hospital-profile')?.addEventListener('submit', (e) => {
      e.preventDefault();
      store.update(s => {
        s.hospitalProfile.name = document.getElementById('hp-name').value.trim();
        s.hospitalProfile.registrationNumber = document.getElementById('hp-reg').value.trim();
        s.hospitalProfile.licenseNumber = document.getElementById('hp-lic').value.trim();
        s.hospitalProfile.licenseExpiry = document.getElementById('hp-lic-exp').value;
        s.hospitalProfile.phone = document.getElementById('hp-phone').value.trim();
        s.hospitalProfile.email = document.getElementById('hp-email').value.trim();
        s.hospitalProfile.address = document.getElementById('hp-address').value.trim();
        store.addAuditLog('Hospital Profile', 'Hospital Management', 'Updated', 'Updated hospital registration & contact profile.');
        if (window.MedoraBridge) {
          // Put canonical record ID last so s.hospitalProfile.id never overwrites MEDORA-HOSPITAL-CONFIG
          window.MedoraBridge.upsert('hospitalConfig', Object.assign({}, s.hospitalProfile, {
            hospitalId: s.hospitalProfile.id || '',
            id: 'MEDORA-HOSPITAL-CONFIG'
          }), 'medora-facility-admin-portal');
          window.MedoraBridge.notify({ title: 'Hospital Configuration Updated', targetPortal: 'all', recordId: 'MEDORA-HOSPITAL-CONFIG', sourcePortal: 'medora-facility-admin-portal' });
        }
      });
      comp.showToast('Hospital profile saved.');
    });
  }

  function renderDepartments(el, store, state) {
    const canCreate = store.hasPermission('Departments', 'create');
    const canEdit = store.hasPermission('Departments', 'edit');

    const filtered = state.departments.filter(d => {
      const matchSearch = !deptSearch || d.name.toLowerCase().includes(deptSearch.toLowerCase()) || d.id.toLowerCase().includes(deptSearch.toLowerCase());
      const matchStatus = deptStatusFilter === 'All' || d.status === deptStatusFilter;
      return matchSearch && matchStatus;
    });

    el.innerHTML = `
      <div class="filter-bar">
        <div class="search-input-wrap">
          ${icons.get('search')}
          <input type="text" class="form-control" id="dept-search" placeholder="Search department name or ID..." value="${deptSearch}" />
        </div>
        <select class="form-control" id="dept-status-filter">
          <option value="All" ${deptStatusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
          <option value="Active" ${deptStatusFilter === 'Active' ? 'selected' : ''}>Active</option>
          <option value="Inactive" ${deptStatusFilter === 'Inactive' ? 'selected' : ''}>Inactive</option>
        </select>
        ${canCreate ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-dept">${icons.get('plus')} Create Department</button>` : ''}
      </div>

      <div class="card">
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Department ID</th>
                <th>Department Name</th>
                <th>Head of Department</th>
                <th>Assigned Staff</th>
                <th>Branch</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(d => {
                const hod = store.getStaff(d.hodStaffId);
                const staffCount = state.staff.filter(s => s.departmentId === d.id).length;
                const br = store.getBranch(d.branchId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${d.id}</td>
                    <td>
                      <div style="font-weight:600;">${d.name}</div>
                      <div style="font-size:11.5px; color:var(--text-secondary);">${d.description}</div>
                    </td>
                    <td>${hod ? hod.name : 'Unassigned'}</td>
                    <td><span class="badge badge-neutral">${staffCount} Staff</span></td>
                    <td style="font-size:12px;">${br ? br.shortName : 'Main Campus'}</td>
                    <td><span class="badge ${d.status === 'Active' ? 'badge-success' : 'badge-warning'}">${d.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm btn-view-dept" data-id="${d.id}">View</button>
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm btn-edit-dept" data-id="${d.id}">Edit</button>` : ''}
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm btn-toggle-dept" data-id="${d.id}">${d.status === 'Active' ? 'Deactivate' : 'Activate'}</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('dept-search')?.addEventListener('input', (e) => {
      deptSearch = e.target.value;
      renderDepartments(el, store, store.getState());
    });
    document.getElementById('dept-status-filter')?.addEventListener('change', (e) => {
      deptStatusFilter = e.target.value;
      renderDepartments(el, store, store.getState());
    });

    function openDeptModal(existing = null) {
      const authorizedBranches = state.branches.filter(b => state.adminProfile.authorizedBranches.includes(b.id));
      const autoDeptCode = existing ? existing.id : ('DEPT-' + String(state.departments.length + 1).padStart(2, '0'));
      const initBranch = existing ? existing.branchId : (state.ui.activeBranchId || authorizedBranches[0]?.id);

      comp.openModal({
        title: existing ? `Edit Department — ${existing.name}` : 'Create Department',
        width: '660px',
        bodyHtml: `
          <form id="form-dept">
            <div class="split-grid-3">
              <div class="form-group">
                <label class="form-label">Department Code</label>
                <input type="text" class="form-control text-mono" id="df-code" value="${autoDeptCode}" readonly />
              </div>
              <div class="form-group">
                <label class="form-label">Department Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="df-name" value="${existing ? existing.name : ''}" placeholder="e.g. Cardiology" required />
              </div>
              <div class="form-group">
                <label class="form-label">Assigned Branch <span class="required">*</span></label>
                <select class="form-control" id="df-branch">
                  ${authorizedBranches.map(b => `<option value="${b.id}" ${initBranch === b.id ? 'selected' : ''}>${b.shortName}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Description (Optional)</label>
              <textarea class="form-control" id="df-desc" rows="2" placeholder="Optional department operational scope...">${existing ? (existing.description || '') : ''}</textarea>
            </div>
            <div class="split-grid-2">
              <div class="form-group">
                <label class="form-label">Head of Department (Optional)</label>
                <div id="df-hod-wrap"></div>
              </div>
              <div class="form-group">
                <label class="form-label">Status</label>
                <select class="form-control" id="df-status">
                  <option value="Active" ${!existing || existing.status === 'Active' ? 'selected' : ''}>Active</option>
                  <option value="Inactive" ${existing && existing.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <label class="form-label" style="margin:0;">Assigned Staff (Optional — Eligible Branch Staff)</label>
                <span id="df-staff-count" style="font-size:11.5px; color:var(--text-secondary); font-weight:600;">0 selected</span>
              </div>
              <div style="display:flex; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
                <input type="text" class="form-control" id="df-staff-search" placeholder="Search staff name or ID..." style="flex:1; min-width:160px; height:32px; font-size:12px;" />
                <select class="form-control" id="df-staff-role" style="max-width:150px; height:32px; font-size:12px;">
                  <option value="All">All Roles</option>
                  ${Array.from(new Set(state.staff.map(s => s.role))).map(r => `<option value="${r}">${r}</option>`).join('')}
                </select>
              </div>
              <div id="df-staff-list" style="max-height:140px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px; padding:8px; display:grid; grid-template-columns:1fr 1fr; gap:6px;"></div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Changes' : 'Create Department'}</button>
            </div>
          </form>
        `,
        onMount: (overlay) => {
          const branchEl = document.getElementById('df-branch');
          const hodWrap = document.getElementById('df-hod-wrap');
          const staffListEl = document.getElementById('df-staff-list');
          const staffSearchEl = document.getElementById('df-staff-search');
          const staffRoleEl = document.getElementById('df-staff-role');
          const countEl = document.getElementById('df-staff-count');
          let selectedSet = new Set(existing ? state.staff.filter(s => s.departmentId === existing.id).map(s => s.id) : []);

          function syncBranchStaff() {
            const brId = branchEl.value;
            const eligible = state.staff.filter(s => !s.branchId || s.branchId === brId);
            const curHod = document.getElementById('df-hod')?.value || (existing ? existing.hodStaffId : '');
            hodWrap.innerHTML = comp.renderSearchableSelect({
              id: 'df-hod',
              value: curHod || '',
              placeholder: '-- Unassigned --',
              searchPlaceholder: 'Search eligible head of dept...',
              options: [{ value: '', label: '-- Unassigned --' }, ...eligible.map(s => ({ value: s.id, label: `${s.name} (${s.role})`, searchText: `${s.name} ${s.role} ${s.id}` }))]
            });
            comp.bindSearchableSelects(hodWrap);
            renderStaffCheckboxes();
          }

          function renderStaffCheckboxes() {
            const brId = branchEl.value;
            const q = staffSearchEl.value.trim().toLowerCase();
            const rf = staffRoleEl.value;
            const eligible = state.staff.filter(s => {
              if (s.branchId && s.branchId !== brId) return false;
              if (rf !== 'All' && s.role !== rf) return false;
              if (q && !s.name.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q)) return false;
              return true;
            });
            staffListEl.innerHTML = eligible.map(s => {
              const curDept = store.getDepartment(s.departmentId)?.name || 'Unassigned';
              return `
                <label style="display:flex; align-items:flex-start; gap:6px; font-size:12px; cursor:pointer;">
                  <input type="checkbox" class="df-staff-cb" value="${s.id}" ${selectedSet.has(s.id) ? 'checked' : ''} style="margin-top:2px;" />
                  <span><strong>${s.name}</strong><div style="font-size:11px; color:var(--text-secondary);">${s.role} · ${curDept}</div></span>
                </label>
              `;
            }).join('') || `<div style="grid-column:1 / -1; font-size:12px; color:var(--text-muted);">No matching staff in selected branch.</div>`;
            countEl.textContent = `${selectedSet.size} selected`;
            staffListEl.querySelectorAll('.df-staff-cb').forEach(cb => {
              cb.addEventListener('change', () => {
                if (cb.checked) selectedSet.add(cb.value); else selectedSet.delete(cb.value);
                countEl.textContent = `${selectedSet.size} selected`;
              });
            });
          }

          branchEl.addEventListener('change', syncBranchStaff);
          staffSearchEl.addEventListener('input', renderStaffCheckboxes);
          staffRoleEl.addEventListener('change', renderStaffCheckboxes);
          syncBranchStaff();

          document.getElementById('form-dept').addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('df-name').value.trim();
            const branchId = branchEl.value;
            const desc = document.getElementById('df-desc').value.trim();
            const hod = document.getElementById('df-hod')?.value || '';
            const status = document.getElementById('df-status').value;
            const selectedStaffIds = Array.from(selectedSet);

            const duplicate = store.getState().departments.find(x =>
              x.name.toLowerCase() === name.toLowerCase() &&
              (x.branchId || 'st-jude') === branchId &&
              (!existing || x.id !== existing.id)
            );
            if (duplicate) {
              comp.showToast(`Department "${name}" already exists in this branch.`, 'error');
              return;
            }

            comp.closeModal();
            store.update(s => {
              const targetId = autoDeptCode;
              if (existing) {
                const target = s.departments.find(x => x.id === existing.id);
                if (target) {
                  target.name = name;
                  target.branchId = branchId;
                  target.description = desc;
                  target.hodStaffId = hod;
                  target.status = status;
                  if (window.MedoraBridge) window.MedoraBridge.upsert('departments', Object.assign({}, target), 'medora-facility-admin-portal');
                }
                store.addAuditLog('Department Update', 'Hospital Management', 'Updated', `Updated department ${existing.id} (${name}).`);
              } else {
                const newDept = { id: targetId, name, description: desc, hodStaffId: hod, status, branchId };
                s.departments.push(newDept);
                if (window.MedoraBridge) window.MedoraBridge.upsert('departments', Object.assign({}, newDept), 'medora-facility-admin-portal');
                store.addAuditLog('Department Create', 'Hospital Management', 'Created', `Created department ${targetId} (${name}).`);
              }
              selectedStaffIds.forEach(stId => {
                const st = s.staff.find(x => x.id === stId);
                if (st) st.departmentId = targetId;
              });
              if (hod) {
                const st = s.staff.find(x => x.id === hod);
                if (st) st.departmentId = targetId;
              }
            });
            comp.closeModal();
            comp.showToast(existing ? 'Department updated.' : 'Department created and available across all dropdowns.');
          });
        }
      });
    }

    document.getElementById('btn-create-dept')?.addEventListener('click', () => openDeptModal(null));
    el.querySelectorAll('.btn-view-dept').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.departments.find(x => x.id === btn.getAttribute('data-id'));
        if (!d) return;
        const hod = store.getStaff(d.hodStaffId);
        const br = store.getBranch(d.branchId);
        const deptStaff = state.staff.filter(s => s.departmentId === d.id);
        comp.openModal({
          title: `Department Details — ${d.name}`,
          width: '560px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px 16px; font-size:13px;">
              <div><div style="font-size:11px; color:var(--text-secondary);">Department ID</div><strong class="text-mono">${d.id}</strong></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Status</div><span class="badge ${d.status === 'Active' ? 'badge-success' : 'badge-warning'}">${d.status}</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Branch</div><span>${br ? br.name : 'Main Campus'}</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Head of Department</div><strong>${hod ? hod.name : 'Unassigned'}</strong></div>
              <div style="grid-column:1/-1;"><div style="font-size:11px; color:var(--text-secondary);">Description</div><span>${d.description}</span></div>
              <div style="grid-column:1/-1;"><div style="font-size:11px; color:var(--text-secondary);">Assigned Staff (${deptStaff.length})</div>
                <div style="margin-top:4px; display:flex; flex-wrap:wrap; gap:6px;">
                  ${deptStaff.length ? deptStaff.map(s => `<span class="badge badge-neutral">${s.name} (${s.role})</span>`).join('') : '<span class="text-muted">No staff assigned</span>'}
                </div>
              </div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
    el.querySelectorAll('.btn-edit-dept').forEach(btn => {
      btn.addEventListener('click', () => {
        const d = state.departments.find(x => x.id === btn.getAttribute('data-id'));
        if (d) openDeptModal(d);
      });
    });
    el.querySelectorAll('.btn-toggle-dept').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          const d = s.departments.find(x => x.id === id);
          if (d) {
            d.status = d.status === 'Active' ? 'Inactive' : 'Active';
            store.addAuditLog('Department Status', 'Hospital Management', 'Updated', `Set department ${d.name} to ${d.status}.`);
          }
        });
        comp.showToast('Department status updated.');
      });
    });
  }

  function renderBranches(el, store, state) {
    const authorized = state.branches.filter(b => state.adminProfile.authorizedBranches.includes(b.id));
    const canEdit = store.hasPermission('Hospital Profile', 'edit');
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('hospital')}<span>Authorized Facility Branches</span></div>
          <span class="text-sub">Restricted to authorized St. Jude Healthcare Group branches</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Entity Code</th>
                <th>Branch Name</th>
                <th>Address</th>
                <th>Contact</th>
                <th>Bed Capacity</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${authorized.map(b => `
                <tr>
                  <td class="text-mono" style="font-size:12px;">${b.entityCode}</td>
                  <td><strong>${b.name}</strong> ${b.isPrimary ? '<span class="badge badge-mint">Primary</span>' : ''}</td>
                  <td style="font-size:12.5px;">${b.address}</td>
                  <td style="font-size:12.5px;">${b.phone}</td>
                  <td>${b.bedCapacity} Beds</td>
                  <td><span class="badge ${b.status === 'Active' ? 'badge-success' : 'badge-warning'}">${b.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn btn-secondary btn-sm btn-view-branch" data-id="${b.id}">View Details</button>
                    ${canEdit ? `<button type="button" class="btn btn-secondary btn-sm btn-edit-branch" data-id="${b.id}">Edit</button>` : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-branch').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = authorized.find(x => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        comp.openModal({
          title: `Branch Details — ${b.shortName}`,
          width: '560px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px 16px; font-size:13px;">
              <div><div style="font-size:11px; color:var(--text-secondary);">Entity Code (Protected)</div><strong class="text-mono">${b.entityCode}</strong></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Status</div><span class="badge ${b.status === 'Active' ? 'badge-success' : 'badge-warning'}">${b.status}</span></div>
              <div style="grid-column:1/-1;"><div style="font-size:11px; color:var(--text-secondary);">Branch Name</div><strong>${b.name}</strong></div>
              <div style="grid-column:1/-1;"><div style="font-size:11px; color:var(--text-secondary);">Address</div><span>${b.address}</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Contact Number</div><span>${b.phone}</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Official Email</div><span>${b.email || state.hospitalProfile.email}</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Bed Capacity</div><span>${b.bedCapacity} Beds</span></div>
              <div><div style="font-size:11px; color:var(--text-secondary);">Primary Campus</div><span>${b.isPrimary ? 'Yes' : 'No'}</span></div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-edit-branch').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = authorized.find(x => x.id === btn.getAttribute('data-id'));
        if (!b) return;
        comp.openModal({
          title: `Edit Branch — ${b.shortName}`,
          width: '560px',
          bodyHtml: `
            <form id="form-edit-branch">
              <div class="split-grid-2">
                <div class="form-group">
                  <label class="form-label">Entity Code (System Protected)</label>
                  <input type="text" class="form-control text-mono" value="${b.entityCode}" disabled />
                </div>
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select class="form-control" id="eb-status">
                    <option value="Active" ${b.status === 'Active' ? 'selected' : ''}>Active</option>
                    <option value="Inactive" ${b.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Branch Name <span class="required">*</span></label>
                <input type="text" class="form-control" id="eb-name" value="${b.name}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Address <span class="required">*</span></label>
                <input type="text" class="form-control" id="eb-address" value="${b.address}" required />
              </div>
              <div class="split-grid-2">
                <div class="form-group">
                  <label class="form-label">Contact Number <span class="required">*</span></label>
                  <input type="text" class="form-control" id="eb-phone" value="${b.phone}" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Official Email</label>
                  <input type="email" class="form-control" id="eb-email" value="${b.email || state.hospitalProfile.email}" />
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Bed Capacity</label>
                <input type="number" class="form-control" id="eb-beds" value="${b.bedCapacity}" min="0" />
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Save Branch</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-edit-branch').addEventListener('submit', (e) => {
              e.preventDefault();
              store.update(s => {
                const target = s.branches.find(x => x.id === b.id);
                if (target) {
                  target.name = document.getElementById('eb-name').value.trim();
                  target.address = document.getElementById('eb-address').value.trim();
                  target.phone = document.getElementById('eb-phone').value.trim();
                  target.email = document.getElementById('eb-email').value.trim();
                  target.bedCapacity = Number(document.getElementById('eb-beds').value) || 0;
                  target.status = document.getElementById('eb-status').value;
                  store.addAuditLog('Branch Update', 'Hospital Management', 'Updated', `Updated authorized branch ${target.entityCode}.`);
                }
              });
              comp.closeModal();
              comp.showToast('Branch details updated.');
            });
          }
        });
      });
    });
  }

  function formatAmPm(t) {
    if (!t) return '—';
    const [hh, mm] = t.split(':').map(Number);
    if (isNaN(hh) || isNaN(mm)) return t;
    const ampm = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 || 12;
    return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ampm}`;
  }

  function renderWorkingHours(el, store, state) {
    const branchId = state.ui.activeBranchId || 'st-jude';
    const weekly = (state.workingHoursWeekly && state.workingHoursWeekly[branchId]) || [
      { day: 'Monday', open: true, openTime: '07:00', closeTime: '20:00' },
      { day: 'Tuesday', open: true, openTime: '07:00', closeTime: '20:00' },
      { day: 'Wednesday', open: true, openTime: '07:00', closeTime: '20:00' },
      { day: 'Thursday', open: true, openTime: '07:00', closeTime: '20:00' },
      { day: 'Friday', open: true, openTime: '07:00', closeTime: '20:00' },
      { day: 'Saturday', open: true, openTime: '08:00', closeTime: '16:00' },
      { day: 'Sunday', open: false, openTime: '', closeTime: '' }
    ];
    const meta = (state.workingHoursMeta && state.workingHoursMeta[branchId]) || {
      effectiveFrom: window.MedoraData.dates.today,
      lastUpdated: `${window.MedoraData.dates.today} 08:30`,
      lastUpdatedBy: state.adminProfile.name
    };
    const canEdit = store.hasPermission('Hospital Profile', 'edit');

    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${icons.get('clock')}<span>Regular Weekly Operating Hours — ${store.getActiveBranchName()}</span></div>
            <div class="text-sub" style="margin-top:3px;">These timings repeat every week unless overridden by a date-specific holiday or special operating schedule.</div>
          </div>
          <span class="badge badge-neutral">24/7 Emergency & Inpatient Services Always Active</span>
        </div>
        <form id="form-working-hours" style="padding:16px 20px;">
          <div class="split-grid-3" style="padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px; font-size:12.5px; align-items:end;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Schedule Effective From</label>
              <input type="date" class="form-control" id="wh-effective" value="${meta.effectiveFrom}" ${canEdit ? '' : 'disabled'} />
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Last Updated</div>
              <div class="text-mono" style="margin-top:4px;">${meta.lastUpdated}</div>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Last Updated By</div>
              <div style="margin-top:4px; font-weight:600;">${meta.lastUpdatedBy}</div>
            </div>
          </div>

          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Operating Status</th>
                  <th>Opening Time</th>
                  <th>Closing Time</th>
                  <th>Formatted Schedule</th>
                </tr>
              </thead>
              <tbody>
                ${weekly.map((row, idx) => `
                  <tr>
                    <td><strong>${row.day}</strong></td>
                    <td>
                      <select class="form-control wh-status" data-idx="${idx}" style="max-width:140px;" ${canEdit ? '' : 'disabled'}>
                        <option value="open" ${row.open ? 'selected' : ''}>Open</option>
                        <option value="closed" ${!row.open ? 'selected' : ''}>Closed</option>
                      </select>
                    </td>
                    <td><input type="time" class="form-control wh-open" data-idx="${idx}" value="${row.open ? (row.openTime || '07:00') : ''}" ${(!row.open || !canEdit) ? 'disabled' : ''} style="max-width:150px;" /></td>
                    <td><input type="time" class="form-control wh-close" data-idx="${idx}" value="${row.open ? (row.closeTime || '20:00') : ''}" ${(!row.open || !canEdit) ? 'disabled' : ''} style="max-width:150px;" /></td>
                    <td class="wh-formatted text-mono" data-idx="${idx}" style="font-size:12px; color:var(--text-secondary);">
                      ${row.open ? `${formatAmPm(row.openTime)} – ${formatAmPm(row.closeTime)}${row.closeTime < row.openTime ? ' (Overnight)' : ''}` : '—'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:12px;">
            Note: General outpatient hours do not restrict 24-hour Emergency, ICU, or Inpatient services. Closed days block regular OPD appointment booking. Overnight schedules (closing time earlier than opening time) are supported.
          </div>
          ${canEdit ? `<div style="display:flex; justify-content:flex-end; margin-top:14px;"><button type="submit" class="btn btn-primary">Save Working Hours</button></div>` : ''}
        </form>
      </div>
    `;

    const refreshFormatted = (idx) => {
      const isClosed = el.querySelector(`.wh-status[data-idx="${idx}"]`).value === 'closed';
      const openVal = el.querySelector(`.wh-open[data-idx="${idx}"]`).value;
      const closeVal = el.querySelector(`.wh-close[data-idx="${idx}"]`).value;
      const cell = el.querySelector(`.wh-formatted[data-idx="${idx}"]`);
      if (cell) {
        cell.textContent = isClosed ? '—' : `${formatAmPm(openVal)} – ${formatAmPm(closeVal)}${closeVal && openVal && closeVal < openVal ? ' (Overnight)' : ''}`;
      }
    };

    el.querySelectorAll('.wh-status').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const idx = e.target.getAttribute('data-idx');
        const isClosed = e.target.value === 'closed';
        const openEl = el.querySelector(`.wh-open[data-idx="${idx}"]`);
        const closeEl = el.querySelector(`.wh-close[data-idx="${idx}"]`);
        if (openEl) { openEl.disabled = isClosed; if (!isClosed && !openEl.value) openEl.value = '08:00'; if (isClosed) openEl.value = ''; }
        if (closeEl) { closeEl.disabled = isClosed; if (!isClosed && !closeEl.value) closeEl.value = '17:00'; if (isClosed) closeEl.value = ''; }
        refreshFormatted(idx);
      });
    });

    el.querySelectorAll('.wh-open, .wh-close').forEach(inp => {
      inp.addEventListener('change', (e) => refreshFormatted(e.target.getAttribute('data-idx')));
    });

    document.getElementById('form-working-hours')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const updatedRows = weekly.map((row, idx) => {
        const isOpen = el.querySelector(`.wh-status[data-idx="${idx}"]`).value === 'open';
        const openTime = isOpen ? (el.querySelector(`.wh-open[data-idx="${idx}"]`).value || '08:00') : '';
        const closeTime = isOpen ? (el.querySelector(`.wh-close[data-idx="${idx}"]`).value || '17:00') : '';
        return { day: row.day, open: isOpen, openTime, closeTime };
      });
      const invalid = updatedRows.find(r => r.open && (!r.openTime || !r.closeTime || r.openTime === r.closeTime));
      if (invalid) {
        comp.showToast(`Invalid operating hours for ${invalid.day}: opening and closing times cannot be identical.`, 'error');
        return;
      }
      const effFrom = document.getElementById('wh-effective').value || window.MedoraData.dates.today;
      const nowStr = `${window.MedoraData.dates.today} ${new Date().toTimeString().slice(0, 5)}`;
      store.update(s => {
        if (!s.workingHoursWeekly) s.workingHoursWeekly = {};
        if (!s.workingHoursMeta) s.workingHoursMeta = {};
        s.workingHoursWeekly[branchId] = updatedRows;
        s.workingHoursMeta[branchId] = { effectiveFrom: effFrom, lastUpdated: nowStr, lastUpdatedBy: s.adminProfile.name };
        s.hospitalProfile.workingHours.workingDays = updatedRows.filter(r => r.open).map(r => r.day);
        store.addAuditLog('Working Hours', 'Hospital Management', 'Updated', `Updated regular weekly working hours for ${branchId} (effective ${effFrom}).`);
      });
      comp.showToast('Regular weekly working hours saved.');
    });
  }

  let holSearch = '', holYear = 'All', holMonth = 'All', holOpStatus = 'All';

  function renderHolidays(el, store, state) {
    const canEdit = store.hasPermission('Hospital Profile', 'edit');
    const years = ['All', ...Array.from(new Set(state.holidays.map(h => (h.startDate || h.date || '').slice(0, 4)).filter(Boolean)))];
    const months = ['All', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

    const filtered = state.holidays.filter(h => {
      const sDate = h.startDate || h.date || '';
      const opStatus = h.operatingStatus || 'Closed';
      const q = holSearch.toLowerCase();
      if (q && !h.name.toLowerCase().includes(q)) return false;
      if (holYear !== 'All' && !sDate.startsWith(holYear)) return false;
      if (holMonth !== 'All' && sDate.slice(5, 7) !== holMonth) return false;
      if (holOpStatus !== 'All') {
        const normOp = (opStatus === 'Reduced Hours' || opStatus === 'Special Operating Hours') ? 'Open — Special Hours' : opStatus;
        if (normOp !== holOpStatus) return false;
      }
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; flex:1;">
          <div class="search-input-wrap" style="min-width:220px; max-width:260px;">
            ${icons.get('search')}
            <input type="text" class="form-control" id="hol-search" placeholder="Search holiday name..." value="${holSearch}" />
          </div>
          <select class="form-control" id="hol-year" style="max-width:110px;">
            ${years.map(y => `<option value="${y}" ${holYear === y ? 'selected' : ''}>${y === 'All' ? 'All Years' : y}</option>`).join('')}
          </select>
          <select class="form-control" id="hol-month" style="max-width:125px;">
            ${months.map(m => `<option value="${m}" ${holMonth === m ? 'selected' : ''}>${m === 'All' ? 'All Months' : 'Month ' + m}</option>`).join('')}
          </select>
          <select class="form-control" id="hol-op-filter" style="max-width:210px;">
            <option value="All">All Operating Statuses</option>
            <option value="Closed" ${holOpStatus === 'Closed' ? 'selected' : ''}>Closed</option>
            <option value="Open — Regular Hours" ${holOpStatus === 'Open — Regular Hours' ? 'selected' : ''}>Open — Regular Hours</option>
            <option value="Open — Special Hours" ${holOpStatus === 'Open — Special Hours' ? 'selected' : ''}>Open — Special Hours</option>
          </select>
        </div>
        ${canEdit ? `<button type="button" class="btn btn-primary btn-sm" id="btn-add-holiday">${icons.get('plus')} Add Holiday</button>` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('appointments')}<span>Holiday Calendar (${filtered.length})</span></div>
          <span class="text-sub">Overrides regular weekly OPD hours without closing 24/7 Emergency or Inpatient care</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Holiday / Occasion Name</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Applicable Branch</th>
                <th>Operating Status</th>
                <th>Special Timings</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(h => {
                const startD = h.startDate || h.date;
                const endD = h.endDate || h.date;
                const rawOp = h.operatingStatus || 'Closed';
                const opStatus = (rawOp === 'Reduced Hours' || rawOp === 'Special Operating Hours') ? 'Open — Special Hours' : rawOp;
                let timings = 'Not Applicable';
                if (opStatus === 'Open — Special Hours') {
                  timings = `${formatAmPm(h.openTime)} – ${formatAmPm(h.closeTime)}`;
                } else if (opStatus === 'Open — Regular Hours') {
                  const branchId = state.ui.activeBranchId || 'st-jude';
                  const dt = startD ? new Date(startD + 'T12:00:00') : null;
                  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                  const dayKey = dt ? dayNames[dt.getDay()] : null;
                  const weekly = state.workingHoursWeekly && state.workingHoursWeekly[branchId];
                  const dayCfg = (weekly && dayKey) ? weekly.find(r => r.day === dayKey) : null;
                  const wh = state.hospitalProfile?.workingHours;
                  if (dayCfg && dayCfg.open) {
                    timings = `${formatAmPm(dayCfg.openTime)} – ${formatAmPm(dayCfg.closeTime)} (Regular)`;
                  } else if (wh && wh.openingTime && wh.closingTime) {
                    timings = `${formatAmPm(wh.openingTime)} – ${formatAmPm(wh.closingTime)} (Regular)`;
                  } else {
                    timings = 'Regular Branch Hours';
                  }
                }
                const badgeCls = opStatus === 'Closed' ? 'badge-critical' : opStatus === 'Open — Regular Hours' ? 'badge-success' : 'badge-warning';
                return `
                  <tr>
                    <td><strong>${h.name}</strong></td>
                    <td class="text-mono" style="font-size:12px;">${startD}</td>
                    <td class="text-mono" style="font-size:12px;">${endD}</td>
                    <td>${h.scope}</td>
                    <td><span class="badge ${badgeCls}">${opStatus}</span></td>
                    <td class="text-mono" style="font-size:12px;">${timings}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-hol" data-id="${h.id}">View Details</button>
                      ${canEdit ? `<button type="button" class="btn btn-secondary btn-xs btn-edit-hol" data-id="${h.id}">Edit</button>` : ''}
                      ${canEdit ? `<button type="button" class="btn btn-outline-danger btn-xs btn-del-hol" data-id="${h.id}">Remove</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="7" style="text-align:center; padding:18px; color:var(--text-muted);">No holidays match the selected filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('hol-search')?.addEventListener('input', (e) => {
      holSearch = e.target.value; renderHolidays(el, store, store.getState());
      const s = document.getElementById('hol-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('hol-year')?.addEventListener('change', (e) => { holYear = e.target.value; renderHolidays(el, store, store.getState()); });
    document.getElementById('hol-month')?.addEventListener('change', (e) => { holMonth = e.target.value; renderHolidays(el, store, store.getState()); });
    document.getElementById('hol-op-filter')?.addEventListener('change', (e) => { holOpStatus = e.target.value; renderHolidays(el, store, store.getState()); });

    document.getElementById('btn-add-holiday')?.addEventListener('click', () => openHolidayModal(store, state, null));

    el.querySelectorAll('.btn-view-hol').forEach(btn => {
      btn.addEventListener('click', () => {
        const h = state.holidays.find(x => x.id === btn.getAttribute('data-id'));
        if (!h) return;
        const rawOp = h.operatingStatus || 'Closed';
        const opStatus = (rawOp === 'Reduced Hours' || rawOp === 'Special Operating Hours') ? 'Open — Special Hours' : rawOp;
        const detailTimings = opStatus === 'Closed' ? 'Not Applicable' : opStatus === 'Open — Regular Hours' ? 'Regular Branch Working Hours' : `${formatAmPm(h.openTime)} – ${formatAmPm(h.closeTime)}`;
        comp.openModal({
          title: `Holiday Details — ${h.name}`,
          width: '480px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px;">
              <div><strong>Occasion:</strong> ${h.name}</div>
              <div><strong>Operating Status:</strong> ${opStatus}</div>
              <div><strong>Start Date:</strong> <span class="text-mono">${h.startDate || h.date}</span></div>
              <div><strong>End Date:</strong> <span class="text-mono">${h.endDate || h.date}</span></div>
              <div><strong>Applicable Branch:</strong> ${h.scope}</div>
              <div><strong>Special Timings:</strong> ${detailTimings}</div>
              <div style="grid-column:1 / -1;"><strong>Reason / Description:</strong> ${h.reason || 'Facility observance.'}</div>
              <div style="grid-column:1 / -1; padding:8px 10px; background:var(--surface-muted, #f8fafc); border:1px solid var(--border); border-radius:6px; font-size:11.5px; color:var(--text-secondary);"><strong>Note:</strong> Emergency, ICU &amp; Inpatient services remain operational 24/7.</div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-primary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-edit-hol').forEach(btn => {
      btn.addEventListener('click', () => {
        const h = state.holidays.find(x => x.id === btn.getAttribute('data-id'));
        if (h) openHolidayModal(store, state, h);
      });
    });

    el.querySelectorAll('.btn-del-hol').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        store.update(s => {
          s.holidays = s.holidays.filter(x => x.id !== id);
          store.addAuditLog('Holiday Calendar', 'Hospital Management', 'Removed', `Removed holiday ${id} from facility calendar.`);
        });
        comp.showToast('Holiday removed.');
      });
    });
  }

  function openHolidayModal(store, state, existing = null) {
    const today = window.MedoraData.dates.today;
    const rawInitOp = existing ? (existing.operatingStatus || 'Closed') : 'Closed';
    const initOp = (rawInitOp === 'Reduced Hours' || rawInitOp === 'Special Operating Hours') ? 'Open — Special Hours' : rawInitOp;
    comp.openModal({
      title: existing ? `Edit Holiday — ${existing.name}` : 'Add Facility Holiday',
      width: '560px',
      bodyHtml: `
        <form id="form-hol">
          <div class="form-group">
            <label class="form-label">Holiday / Occasion Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="hol-name" value="${existing ? existing.name : ''}" placeholder="e.g. Founders Day Observance" required />
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Start Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="hol-start" value="${existing ? (existing.startDate || existing.date) : today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">End Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="hol-end" value="${existing ? (existing.endDate || existing.date) : today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Applicable Branch <span class="required">*</span></label>
              <select class="form-control" id="hol-scope">
                <option value="All Authorized Branches" ${existing && existing.scope === 'All Authorized Branches' ? 'selected' : ''}>All Authorized Branches</option>
                ${state.branches.map(b => `<option value="${b.shortName}" ${existing && existing.scope === b.shortName ? 'selected' : ''}>${b.shortName}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Operating Status <span class="required">*</span></label>
              <select class="form-control" id="hol-op-status">
                <option value="Closed" ${initOp === 'Closed' ? 'selected' : ''}>Closed</option>
                <option value="Open — Regular Hours" ${initOp === 'Open — Regular Hours' ? 'selected' : ''}>Open — Regular Hours</option>
                <option value="Open — Special Hours" ${initOp === 'Open — Special Hours' ? 'selected' : ''}>Open — Special Hours</option>
              </select>
            </div>
          </div>
          <div id="hol-times-wrap" class="split-grid-2" style="display:${initOp === 'Open — Special Hours' ? 'grid' : 'none'};">
            <div class="form-group">
              <label class="form-label">Special Opening Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="hol-open" value="${existing && existing.openTime ? existing.openTime : '08:00'}" />
            </div>
            <div class="form-group">
              <label class="form-label">Special Closing Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="hol-close" value="${existing && existing.closeTime ? existing.closeTime : '13:00'}" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Reason / Description (Optional)</label>
            <input type="text" class="form-control" id="hol-reason" value="${existing && existing.reason ? existing.reason : ''}" placeholder="Optional observance notes or internal instructions..." />
          </div>
          <div style="padding:8px 10px; background:var(--surface-muted, #f8fafc); border:1px solid var(--border); border-radius:6px; font-size:11.5px; color:var(--text-secondary); margin-bottom:10px;">
            <strong>24/7 Clinical Continuity:</strong> Emergency, ICU, and Inpatient services remain operational 24/7 regardless of OPD holiday status.
          </div>
          <div id="hol-conflict-box" style="display:none; padding:10px 12px; background:var(--warning-bg); border:1px solid var(--warning-border); border-radius:6px; font-size:12px; color:var(--warning-text); margin-bottom:10px;"></div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Holiday' : 'Add Holiday'}</button>
          </div>
        </form>
      `,
      onMount: () => {
        const opEl = document.getElementById('hol-op-status');
        const timesWrap = document.getElementById('hol-times-wrap');
        const startEl = document.getElementById('hol-start');
        const endEl = document.getElementById('hol-end');
        const conflictBox = document.getElementById('hol-conflict-box');

        const checkAppts = () => {
          const sD = startEl.value;
          const eD = endEl.value || sD;
          const affected = (state.appointments || []).filter(a => a.date >= sD && a.date <= eD && a.status !== 'Cancelled');
          if (affected.length) {
            conflictBox.innerHTML = `<strong>${affected.length} Existing Appointment(s) Affected:</strong> ${affected.slice(0, 3).map(a => `${a.id} (${a.date} ${a.time})`).join(', ')}. Saving will notify Reception & scheduling staff to coordinate rescheduling without silently cancelling bookings.`;
            conflictBox.style.display = 'block';
          } else {
            conflictBox.style.display = 'none';
          }
        };

        opEl.addEventListener('change', () => {
          timesWrap.style.display = opEl.value === 'Open — Special Hours' ? 'grid' : 'none';
        });
        startEl.addEventListener('change', checkAppts);
        endEl.addEventListener('change', checkAppts);
        checkAppts();

        document.getElementById('form-hol').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = document.getElementById('hol-name').value.trim();
          const startDate = startEl.value;
          const endDate = endEl.value;
          const scope = document.getElementById('hol-scope').value;
          const operatingStatus = opEl.value;
          const openTime = operatingStatus === 'Open — Special Hours' ? document.getElementById('hol-open').value : '';
          const closeTime = operatingStatus === 'Open — Special Hours' ? document.getElementById('hol-close').value : '';
          const reason = document.getElementById('hol-reason').value.trim();

          if (endDate < startDate) { comp.showToast('End Date cannot precede Start Date.', 'error'); return; }
          if (operatingStatus === 'Open — Special Hours' && (!openTime || !closeTime || openTime === closeTime)) {
            comp.showToast('Valid Special Opening and Closing times are required.', 'error');
            return;
          }

          const overlap = state.holidays.some(h => {
            if (existing && h.id === existing.id) return false;
            if (h.scope !== scope && scope !== 'All Authorized Branches' && h.scope !== 'All Authorized Branches') return false;
            const hs = h.startDate || h.date;
            const he = h.endDate || h.date;
            return !(endDate < hs || startDate > he);
          });
          if (overlap) {
            comp.showToast('An overlapping holiday schedule already exists for this branch and date range.', 'error');
            return;
          }

          const affected = (state.appointments || []).filter(a => a.date >= startDate && a.date <= endDate && a.status !== 'Cancelled');
          comp.closeModal();
          store.update(s => {
            if (existing) {
              const target = s.holidays.find(x => x.id === existing.id);
              if (target) Object.assign(target, { name, date: startDate, startDate, endDate, scope, operatingStatus, openTime, closeTime, reason });
              store.addAuditLog('Holiday Calendar', 'Hospital Management', 'Updated', `Updated holiday ${name} (${startDate} – ${endDate}).`);
            } else {
              s.holidays.push({
                id: 'HOL-' + Math.floor(10 + Math.random() * 89),
                date: startDate, startDate, endDate, name, scope, operatingStatus, openTime, closeTime, reason,
                type: operatingStatus === 'Closed' ? 'Facility Observance' : operatingStatus
              });
              store.addAuditLog('Holiday Calendar', 'Hospital Management', 'Created', `Added ${operatingStatus} holiday ${name} (${startDate} – ${endDate}).`);
            }
            if (affected.length) {
              affected.forEach(a => {
                const appt = s.appointments.find(x => x.id === a.id);
                if (appt) appt.rescheduleRequired = true;
              });
              s.notifications.unshift({
                id: 'NTF-' + Math.floor(100 + Math.random() * 899),
                category: 'Appointment Alerts',
                title: `Holiday Conflict: ${affected.length} Appointment(s) Flagged`,
                message: `${name} (${startDate} – ${endDate}) affects ${affected.length} booking(s). Reception notified for rescheduling.`,
                time: window.MedoraData.dates.today,
                read: false
              });
            }
          });
          comp.showToast(existing ? 'Holiday updated.' : 'Holiday added to calendar.');
        });
      }
    });
  }

  return { render };
})();
