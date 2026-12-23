/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — DEPARTMENT OPERATIONS
 * Covers HADM-P1-014 (Laboratory), HADM-P1-015 (Pharmacy — Critical),
 * HADM-P1-016 (Prescription Oversight — Critical), HADM-P1-018 (Referral Management),
 * and Imaging Operational Records with working filters, View Details modals, and clinical locks.
 */

window.MedoraDepartmentOpsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'laboratory';

  // Lab filters
  let labSearch = '', labStatus = 'All', labPrio = 'All', labTechFilter = 'All', labDate = '';
  // Pharmacy filters
  let phmSearch = '', phmStatus = 'All';
  let invSearch = '', invStatus = 'All';
  // Referral filters
  let refSearch = '', refType = 'All', refStatus = 'All';
  // Imaging filters
  let imgSearch = '', imgModality = 'All', imgExamStatus = 'All';

  const fieldBox = (lbl, val) => `
    <div>
      <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:3px;">${lbl}</div>
      <div style="font-size:13px; color:var(--text-primary); font-weight:500;">${val || 'Not recorded'}</div>
    </div>
  `;

  function render(container, subTab) {
    if (subTab && ['laboratory', 'pharmacy', 'prescriptions', 'referrals', 'imaging'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Department Operations</h1>
          <p class="page-subtitle">Operational monitoring for Laboratory, Pharmacy, Prescription Workflow, Referrals, and Imaging orders.</p>
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'laboratory' ? 'active' : ''}" data-tab="laboratory">Laboratory Management</button>
        <button class="tab-btn ${activeTab === 'pharmacy' ? 'active' : ''}" data-tab="pharmacy">Pharmacy Management</button>
        <button class="tab-btn ${activeTab === 'prescriptions' ? 'active' : ''}" data-tab="prescriptions">Prescription Oversight</button>
        <button class="tab-btn ${activeTab === 'referrals' ? 'active' : ''}" data-tab="referrals">Referral Management</button>
        <button class="tab-btn ${activeTab === 'imaging' ? 'active' : ''}" data-tab="imaging">Imaging Operational Records</button>
      </div>

      <div id="dept-ops-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    const el = document.getElementById('dept-ops-content');
    if (activeTab === 'laboratory') renderLaboratory(el, store, state);
    if (activeTab === 'pharmacy') renderPharmacy(el, store, state);
    if (activeTab === 'prescriptions') renderPrescriptions(el, store, state);
    if (activeTab === 'referrals') renderReferrals(el, store, state);
    if (activeTab === 'imaging') renderImagingOps(el, store, state);
  }

  function renderLaboratory(el, store, state) {
    const labTechs = state.staff.filter(s => s.role === 'Lab Technician' && s.status !== 'Suspended');
    const pending = state.labOrders.filter(l => l.status === 'Pending').length;
    const inProg = state.labOrders.filter(l => l.status === 'In Progress').length;
    const delayed = state.labOrders.filter(l => l.status === 'Delayed').length;
    const completed = state.labOrders.filter(l => l.status === 'Completed').length;

    const filtered = state.labOrders.filter(l => {
      const pat = store.getPatient(l.patientId);
      const q = labSearch.toLowerCase();
      if (q && !l.id.toLowerCase().includes(q) && !(pat && (pat.name.toLowerCase().includes(q) || pat.mrn.toLowerCase().includes(q)))) return false;
      if (labStatus !== 'All' && l.status !== labStatus) return false;
      if (labPrio !== 'All' && l.priority !== labPrio) return false;
      if (labTechFilter !== 'All' && l.assignedTechId !== labTechFilter) return false;
      if (labDate && l.date && l.date !== labDate) return false;
      return true;
    });

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Laboratory Clinical Results Masked', 'Administrators may assign technicians and monitor turnaround times. Clinical result values, interpretation, and verification remain restricted to Laboratory Staff and Physicians.')}

      <div class="card" style="padding:10px 14px; margin:14px 0; display:flex; gap:18px; flex-wrap:wrap; font-size:12.5px;">
        <span><strong>Pending:</strong> ${pending}</span>
        <span><strong>In Progress:</strong> ${inProg}</span>
        <span style="color:var(--critical-text);"><strong>Delayed:</strong> ${delayed}</span>
        <span style="color:var(--mint-text);"><strong>Completed:</strong> ${completed}</span>
      </div>

      <div class="filter-bar" style="gap:10px; flex-wrap:wrap; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:280px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="lab-search" placeholder="Search order ID, patient or MRN..." value="${labSearch}" />
        </div>
        <select class="form-control" id="lab-status" style="max-width:150px;">
          <option value="All">All Statuses</option>
          <option value="Pending" ${labStatus === 'Pending' ? 'selected' : ''}>Pending</option>
          <option value="In Progress" ${labStatus === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Delayed" ${labStatus === 'Delayed' ? 'selected' : ''}>Delayed</option>
          <option value="Completed" ${labStatus === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
        <select class="form-control" id="lab-prio" style="max-width:140px;">
          <option value="All">All Priorities</option>
          <option value="STAT" ${labPrio === 'STAT' ? 'selected' : ''}>STAT</option>
          <option value="Urgent" ${labPrio === 'Urgent' ? 'selected' : ''}>Urgent</option>
          <option value="Routine" ${labPrio === 'Routine' ? 'selected' : ''}>Routine</option>
        </select>
        <select class="form-control" id="lab-tech" style="max-width:180px;">
          <option value="All">All Technicians</option>
          ${labTechs.map(t => `<option value="${t.id}" ${labTechFilter === t.id ? 'selected' : ''}>${t.name}</option>`).join('')}
        </select>
        <input type="date" class="form-control" id="lab-date" value="${labDate}" style="max-width:150px;" />
        <button type="button" class="btn btn-secondary btn-sm" id="btn-lab-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('laboratory')}<span>Laboratory Operational Orders (${filtered.length})</span></div>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient</th>
                <th>Test Category</th>
                <th>Priority</th>
                <th>Assigned Technician</th>
                <th title="Turnaround Time: Expected target vs elapsed duration">TAT / Elapsed</th>
                <th>Equipment</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(l => {
                const pat = store.getPatient(l.patientId);
                const tech = store.getStaff(l.assignedTechId);
                const isAssigned = Boolean(l.assignedTechId && tech);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${l.id}</td>
                    <td>${pat ? pat.name : l.patientId}</td>
                    <td>${l.testCategory}</td>
                    <td><span class="badge ${l.priority === 'STAT' || l.priority === 'Urgent' ? 'badge-critical' : 'badge-neutral'}">${l.priority}</span></td>
                    <td>${tech ? tech.name : 'Unassigned'}</td>
                    <td class="text-mono" style="font-size:12px;" title="Target: ${l.tatTarget} | Elapsed: ${l.elapsed}">${l.tatTarget} / ${l.elapsed}</td>
                    <td style="font-size:12px;">${l.equipment}</td>
                    <td><span class="badge ${l.status === 'Delayed' ? 'badge-critical' : (l.status === 'Completed' ? 'badge-success' : 'badge-neutral')}">${l.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-lab" data-id="${l.id}">View Details</button>
                      ${l.status !== 'Completed' ? `<button type="button" class="btn btn-secondary btn-xs btn-assign-lab" data-id="${l.id}">${isAssigned ? 'Reassign Tech' : 'Assign Tech'}</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="9" style="text-align:center; padding:18px; color:var(--text-muted);">No laboratory orders match the filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('lab-search')?.addEventListener('input', (e) => {
      labSearch = e.target.value; renderLaboratory(el, store, store.getState());
      const s = document.getElementById('lab-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('lab-status')?.addEventListener('change', (e) => { labStatus = e.target.value; renderLaboratory(el, store, store.getState()); });
    document.getElementById('lab-prio')?.addEventListener('change', (e) => { labPrio = e.target.value; renderLaboratory(el, store, store.getState()); });
    document.getElementById('lab-tech')?.addEventListener('change', (e) => { labTechFilter = e.target.value; renderLaboratory(el, store, store.getState()); });
    document.getElementById('lab-date')?.addEventListener('change', (e) => { labDate = e.target.value; renderLaboratory(el, store, store.getState()); });
    document.getElementById('btn-lab-clear')?.addEventListener('click', () => {
      labSearch = ''; labStatus = 'All'; labPrio = 'All'; labTechFilter = 'All'; labDate = '';
      renderLaboratory(el, store, store.getState());
    });

    el.querySelectorAll('.btn-view-lab').forEach(btn => {
      btn.addEventListener('click', () => {
        const o = state.labOrders.find(x => x.id === btn.getAttribute('data-id'));
        if (!o) return;
        const pat = store.getPatient(o.patientId);
        const tech = store.getStaff(o.assignedTechId);
        comp.openModal({
          title: `Laboratory Order Details — ${o.id}`,
          width: '540px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Order ID', `<span class="text-mono">${o.id}</span>`)}
              ${fieldBox('Patient', pat ? `${pat.name} (${pat.mrn})` : o.patientId)}
              ${fieldBox('Test Category', o.testCategory)}
              ${fieldBox('Priority', o.priority)}
              ${fieldBox('Assigned Technician', tech ? tech.name : 'Unassigned')}
              ${fieldBox('TAT Target / Elapsed', `${o.tatTarget} / ${o.elapsed}`)}
              ${fieldBox('Equipment', o.equipment)}
              ${fieldBox('Operational Status', o.status)}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-assign-lab').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const order = state.labOrders.find(x => x.id === id);
        if (!order || order.status === 'Completed') return;
        const curTech = order.assignedTechId ? store.getStaff(order.assignedTechId) : null;
        const isReassign = Boolean(curTech);
        const pat = store.getPatient(order.patientId);
        comp.openModal({
          title: `${isReassign ? 'Reassign' : 'Assign'} Lab Technician — ${id}`,
          width: '500px',
          bodyHtml: `
            <div class="split-grid-2" style="padding:8px 10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12px; margin-bottom:12px;">
              <div><strong>Patient:</strong> ${pat ? pat.mrn : order.patientId}</div>
              <div><strong>Test Category:</strong> ${order.testCategory}</div>
              <div><strong>Priority:</strong> ${order.priority}</div>
              <div><strong>Current Tech:</strong> ${curTech ? curTech.name : 'Unassigned'}</div>
            </div>
            <form id="form-lab-tech">
              <div class="form-group">
                <label class="form-label">Select Lab Technician <span class="required">*</span></label>
                ${comp.renderSearchableSelect({
                  id: 'lt-select',
                  value: order.assignedTechId || (labTechs[0]?.id || ''),
                  placeholder: 'Select lab technician...',
                  searchPlaceholder: 'Search technician name...',
                  options: labTechs.map(t => ({ value: t.id, label: `${t.name} (${t.availability})`, searchText: `${t.name} ${t.id}` }))
                })}
              </div>
              <div class="form-group">
                <label class="form-label">${isReassign ? 'Reassignment Reason' : 'Assignment Notes'} ${isReassign ? '<span class="required">*</span>' : ''}</label>
                <input type="text" class="form-control" id="lt-reason" placeholder="e.g. Shift handover / workload balancing" ${isReassign ? 'required' : ''} />
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">${isReassign ? 'Reassign Technician' : 'Assign Technician'}</button>
              </div>
            </form>
          `,
          onMount: (overlay) => {
            comp.bindSearchableSelects(overlay);
            document.getElementById('form-lab-tech').addEventListener('submit', (e) => {
              e.preventDefault();
              const techId = document.getElementById('lt-select').value;
              const reason = document.getElementById('lt-reason').value.trim();
              if (isReassign && !reason) { comp.showToast('Reassignment reason is required.', 'error'); return; }
              comp.closeModal();
              store.update(s => {
                const o = s.labOrders.find(x => x.id === id);
                if (o) o.assignedTechId = techId;
                store.addAuditLog('Lab Resource Assignment', 'Laboratory', 'Updated', `${isReassign ? 'Reassigned' : 'Assigned'} technician ${techId} for ${id}.${reason ? ' Reason: ' + reason : ''}`);
              });
              comp.showToast('Lab technician assignment updated.');
            });
          }
        });
      });
    });
  }

  function computeInventoryStatus(item) {
    const qty = Number(item.stockLevel || 0);
    const min = Number(item.reorderThreshold || 0);
    if (qty <= 0) return 'Out of Stock';
    if (qty < min) return 'Low Stock';
    return 'Adequate';
  }

  function renderPharmacy(el, store, state) {
    const activeBranchId = state.ui.activeBranchId || 'st-jude';
    const branchOrders = state.pharmacyOrders.filter(o => !o.branchId || o.branchId === activeBranchId);
    const branchInventory = state.pharmacyInventory.filter(i => !i.branchId || i.branchId === activeBranchId);

    const pendingDisp = branchOrders.filter(p => p.status === 'Pending Dispensing').length;
    const completedDisp = branchOrders.filter(p => p.status === 'Completed Dispensing').length;
    const lowStockCount = branchInventory.filter(i => {
      const st = computeInventoryStatus(i);
      return st === 'Low Stock' || st === 'Out of Stock';
    }).length;

    const filteredOrders = branchOrders.filter(o => {
      const pat = store.getPatient(o.patientId);
      const q = phmSearch.trim().toLowerCase();
      if (q) {
        const matchOrder = o.id.toLowerCase().includes(q) || o.prescriptionRef.toLowerCase().includes(q);
        const matchPat = pat && (pat.name.toLowerCase().includes(q) || (pat.mrn || '').toLowerCase().includes(q));
        if (!matchOrder && !matchPat) return false;
      }
      if (phmStatus !== 'All' && o.status !== phmStatus) return false;
      return true;
    });

    const filteredInv = branchInventory.filter(i => {
      const q = invSearch.trim().toLowerCase();
      const computedStatus = computeInventoryStatus(i);
      if (q && !i.itemName.toLowerCase().includes(q) && !i.id.toLowerCase().includes(q) && !i.category.toLowerCase().includes(q)) return false;
      if (invStatus !== 'All' && computedStatus !== invStatus) return false;
      return true;
    });

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Licensed Pharmacist Dispensing Boundary', 'Ordinary Facility Administrators monitor pharmacy volume and inventory status only. Dispensing approval and clinical pharmacist supervision remain strictly with licensed Pharmacists.')}

      <div class="card" style="padding:10px 14px; margin:14px 0; display:flex; gap:18px; flex-wrap:wrap; font-size:12.5px;">
        <span><strong>Total Orders:</strong> ${branchOrders.length}</span>
        <span style="color:var(--warning-text);"><strong>Pending Dispensing:</strong> ${pendingDisp}</span>
        <span style="color:var(--mint-text);"><strong>Completed Dispensing:</strong> ${completedDisp}</span>
        <span style="color:var(--critical-text);"><strong>Low Stock Items:</strong> ${lowStockCount}</span>
      </div>

      <div class="split-grid-2" style="align-items:start;">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${icons.get('pharmacy')}<span>Pharmacy Operational Orders (${filteredOrders.length})</span></div>
          </div>
          <div class="filter-bar" style="padding:10px 14px; border-bottom:1px solid var(--border-light); gap:8px; flex-wrap:wrap;">
            <div class="search-input-wrap" style="flex:1; min-width:190px;">
              ${icons.get('search')}
              <input type="text" class="form-control" id="phm-search" placeholder="Search patient, MRN, order or Rx ref..." value="${phmSearch}" />
            </div>
            <select class="form-control" id="phm-status" style="max-width:185px;">
              <option value="All">All Dispensing Statuses</option>
              <option value="Pending Dispensing" ${phmStatus === 'Pending Dispensing' ? 'selected' : ''}>Pending Dispensing</option>
              <option value="Completed Dispensing" ${phmStatus === 'Completed Dispensing' ? 'selected' : ''}>Completed Dispensing</option>
            </select>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-phm-clear">Clear Filters</button>
          </div>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr><th>Order ID</th><th>Prescription Ref</th><th>Patient</th><th>Status</th><th style="text-align:right;">Action</th></tr>
              </thead>
              <tbody>
                ${filteredOrders.length ? filteredOrders.map(o => {
                  const pat = store.getPatient(o.patientId);
                  return `
                    <tr>
                      <td class="text-mono" style="font-size:12px;">${o.id}</td>
                      <td class="text-mono" style="font-size:12px;">${o.prescriptionRef}</td>
                      <td>
                        <div style="font-weight:600;">${pat ? pat.name : o.patientId}</div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${pat ? pat.mrn : ''}</div>
                      </td>
                      <td><span class="badge ${o.status.includes('Completed') ? 'badge-success' : 'badge-warning'}">${o.status}</span></td>
                      <td style="text-align:right; white-space:nowrap;"><button type="button" class="btn btn-secondary btn-xs btn-view-phm" data-id="${o.id}">View Details</button></td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-muted);">No pharmacy operational orders match the selected filters.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${icons.get('alertTriangle')}<span>Inventory Availability (${filteredInv.length})</span></div>
          </div>
          <div class="filter-bar" style="padding:10px 14px; border-bottom:1px solid var(--border-light); gap:8px; flex-wrap:wrap;">
            <div class="search-input-wrap" style="flex:1; min-width:185px;">
              ${icons.get('search')}
              <input type="text" class="form-control" id="inv-search" placeholder="Search medicine, item ID or category..." value="${invSearch}" />
            </div>
            <select class="form-control" id="inv-status" style="max-width:170px;">
              <option value="All">All Stock Statuses</option>
              <option value="Adequate" ${invStatus === 'Adequate' ? 'selected' : ''}>Adequate</option>
              <option value="Low Stock" ${invStatus === 'Low Stock' ? 'selected' : ''}>Low Stock</option>
              <option value="Out of Stock" ${invStatus === 'Out of Stock' ? 'selected' : ''}>Out of Stock</option>
            </select>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-inv-clear">Clear Filters</button>
          </div>
          <div class="table-wrapper">
            <table class="table">
              <thead>
                <tr><th>Category</th><th>Item</th><th>Stock</th><th>Status</th><th style="text-align:right;">Actions</th></tr>
              </thead>
              <tbody>
                ${filteredInv.length ? filteredInv.map(i => {
                  const st = computeInventoryStatus(i);
                  const badgeCls = st === 'Out of Stock' || st === 'Low Stock' ? 'badge-critical' : 'badge-success';
                  return `
                    <tr>
                      <td style="font-size:12px;">${i.category}</td>
                      <td>
                        <div><strong>${i.itemName}</strong></div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${i.id}</div>
                      </td>
                      <td class="text-mono" style="white-space:nowrap;">${i.stockLevel} / min ${i.reorderThreshold}</td>
                      <td><span class="badge ${badgeCls}">${st}</span></td>
                      <td style="text-align:right; white-space:nowrap;"><button type="button" class="btn btn-secondary btn-xs btn-view-inv" data-id="${i.id}">View Details</button></td>
                    </tr>
                  `;
                }).join('') : `<tr><td colspan="5" style="text-align:center; padding:18px; color:var(--text-muted);">No inventory items match the selected filters.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.getElementById('phm-search')?.addEventListener('input', (e) => {
      phmSearch = e.target.value; renderPharmacy(el, store, store.getState());
      const s = document.getElementById('phm-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('phm-status')?.addEventListener('change', (e) => { phmStatus = e.target.value; renderPharmacy(el, store, store.getState()); });
    document.getElementById('btn-phm-clear')?.addEventListener('click', () => { phmSearch = ''; phmStatus = 'All'; renderPharmacy(el, store, store.getState()); });

    document.getElementById('inv-search')?.addEventListener('input', (e) => {
      invSearch = e.target.value; renderPharmacy(el, store, store.getState());
      const s = document.getElementById('inv-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('inv-status')?.addEventListener('change', (e) => { invStatus = e.target.value; renderPharmacy(el, store, store.getState()); });
    document.getElementById('btn-inv-clear')?.addEventListener('click', () => { invSearch = ''; invStatus = 'All'; renderPharmacy(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-phm').forEach(btn => {
      btn.addEventListener('click', () => openPharmacyOrderModal(store, store.getState(), btn.getAttribute('data-id')));
    });

    el.querySelectorAll('.btn-view-inv').forEach(btn => {
      btn.addEventListener('click', () => openInventoryDetailsModal(store, store.getState(), btn.getAttribute('data-id')));
    });
  }

  function openPharmacyOrderModal(store, state, orderId) {
    const o = state.pharmacyOrders.find(x => x.id === orderId);
    if (!o) return;
    const pat = store.getPatient(o.patientId);
    const dept = store.getDepartment(o.departmentId);
    const branch = (state.branches || []).find(b => b.id === (o.branchId || state.ui.activeBranchId));
    const pharmStaff = o.assignedPharmacistId ? store.getStaff(o.assignedPharmacistId) : null;
    const assignedPharmacist = o.assignedPharmacistName || (pharmStaff ? pharmStaff.name : 'Not Assigned');
    const receivedDateTime = o.receivedDateTime || (o.createdDate ? `${o.createdDate}` : 'Not Available');
    const pendingReason = o.pendingReason || (o.status === 'Pending Dispensing' ? 'Awaiting Pharmacist Verification' : 'Not Available');
    const lastUpdated = o.lastUpdated || 'Not Available';
    const completedAt = o.status === 'Completed Dispensing' ? (o.completedDateTime || o.lastUpdated || 'Not Available') : 'Not Yet Completed';

    comp.openModal({
      title: `Pharmacy Order — ${o.id}`,
      width: '640px',
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="border:1px solid var(--border-light); border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:10px;">Order &amp; Patient Information</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px 16px;">
              ${fieldBox('Pharmacy Order ID', `<span class="text-mono">${o.id}</span>`)}
              ${fieldBox('Prescription Reference ID', `<span class="text-mono">${o.prescriptionRef}</span>`)}
              ${fieldBox('Patient Name', pat ? pat.name : o.patientId)}
              ${fieldBox('Hospital MRN', `<span class="text-mono">${pat ? (pat.mrn || 'Not Available') : 'Not Available'}</span>`)}
              ${fieldBox('Originating Department', dept ? dept.name : (o.departmentId || 'Not Available'))}
              ${fieldBox('Order Received Date & Time', `<span class="text-mono">${receivedDateTime}</span>`)}
            </div>
          </div>

          <div style="border:1px solid var(--border-light); border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:10px;">Operational Information</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px 16px;">
              ${fieldBox('Assigned Pharmacist', assignedPharmacist)}
              ${fieldBox('Pharmacy Location / Branch', branch ? branch.shortName : 'Not Available')}
              ${fieldBox('Dispensing Status', `<span class="badge ${o.status.includes('Completed') ? 'badge-success' : 'badge-warning'}">${o.status}</span>`)}
              ${fieldBox('Operational Pending Reason', pendingReason)}
              ${fieldBox('Last Updated Date & Time', `<span class="text-mono">${lastUpdated}</span>`)}
              ${fieldBox('Dispensing Completion Date & Time', `<span class="text-mono">${completedAt}</span>`)}
            </div>
          </div>

          ${comp.renderRestrictedNotice('Clinical Access Restriction', 'Facility Administrators can monitor pharmacy operational information only. Prescription contents, dosage, clinical instructions and dispensing approval remain restricted to authorized clinical professionals.')}
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openInventoryDetailsModal(store, state, itemId) {
    const item = state.pharmacyInventory.find(x => x.id === itemId);
    if (!item) return;
    const status = computeInventoryStatus(item);
    const shortfall = Math.max(0, (item.reorderThreshold || 0) - (item.stockLevel || 0));
    const branch = (state.branches || []).find(b => b.id === (item.branchId || state.ui.activeBranchId));
    const badgeCls = status === 'Out of Stock' || status === 'Low Stock' ? 'badge-critical' : 'badge-success';
    const isLowOrOut = status === 'Low Stock' || status === 'Out of Stock';
    const ntf = item.lastLowStockNotification;

    comp.openModal({
      title: `Inventory Details — ${item.id}`,
      width: '620px',
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px;">
          <div style="border:1px solid var(--border-light); border-radius:8px; padding:14px;">
            <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:10px;">Inventory Item &amp; Stock Thresholds</div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px 16px;">
              ${fieldBox('Inventory Item ID', `<span class="text-mono">${item.id}</span>`)}
              ${fieldBox('Medicine / Item Name', item.itemName)}
              ${fieldBox('Category', item.category)}
              ${fieldBox('Stock Status', `<span class="badge ${badgeCls}">${status}</span>`)}
              ${fieldBox('Available Stock Quantity', `<span class="text-mono">${item.stockLevel}</span>`)}
              ${fieldBox('Unit of Measurement', item.unit || 'Units')}
              ${fieldBox('Minimum Stock Threshold', `<span class="text-mono">${item.reorderThreshold}</span>`)}
              ${fieldBox('Shortfall Against Minimum Stock', `<span class="text-mono" style="${shortfall > 0 ? 'color:var(--critical-text);font-weight:700;' : ''}">${shortfall}</span>`)}
              ${fieldBox('Pharmacy Location / Branch', branch ? branch.shortName : 'Not Available')}
              ${fieldBox('Last Stock Updated', `<span class="text-mono">${item.lastUpdated || 'Not Available'}</span>`)}
              ${fieldBox('Replenishment Status', item.replenishmentStatus || 'Not Available')}
            </div>
          </div>

          ${ntf ? `
            <div style="border:1px solid var(--border-light); border-radius:8px; padding:12px 14px; background:#FAFAFA;">
              <div style="font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-secondary); margin-bottom:8px;">Latest Low-Stock Notification</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px 14px; font-size:12px;">
                <div><strong>Recipient:</strong> ${ntf.recipientName}</div>
                <div><strong>Priority:</strong> ${ntf.priority}</div>
                <div><strong>Sent By:</strong> ${ntf.sender}</div>
                <div><strong>Date &amp; Time:</strong> <span class="text-mono">${ntf.dateTime}</span></div>
                <div style="grid-column:1 / -1;"><strong>Status:</strong> ${ntf.status}</div>
                <div style="grid-column:1 / -1; color:var(--text-secondary);">${ntf.message}</div>
              </div>
            </div>
          ` : ''}

          <div style="font-size:11.5px; color:var(--text-secondary); padding:8px 10px; background:var(--surface-muted, #f8fafc); border:1px solid var(--border); border-radius:6px;">
            Shortfall is informational only. Inventory quantities and purchase orders remain restricted to authorized Pharmacy &amp; Inventory staff.
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>
        ${isLowOrOut ? `<button type="button" class="btn btn-primary btn-sm" id="btn-inv-notify-phm">Notify Pharmacy</button>` : ''}
      `,
      onMount: () => {
        document.getElementById('btn-inv-notify-phm')?.addEventListener('click', () => {
          comp.closeModal();
          openNotifyPharmacyModal(store, store.getState(), item.id);
        });
      }
    });
  }

  function openNotifyPharmacyModal(store, state, itemId) {
    const item = state.pharmacyInventory.find(x => x.id === itemId);
    if (!item) return;
    const shortfall = Math.max(0, (item.reorderThreshold || 0) - (item.stockLevel || 0));
    const activeBranchId = item.branchId || state.ui.activeBranchId || 'st-jude';
    const branchPharmacists = state.staff.filter(s =>
      s.role === 'Pharmacist' &&
      s.status !== 'Suspended' &&
      (!s.branchId || s.branchId === activeBranchId)
    );
    const eligibleRecipients = branchPharmacists.length
      ? branchPharmacists
      : state.staff.filter(s => s.role === 'Pharmacist' && s.status !== 'Suspended');

    const defaultRecipient = eligibleRecipients[0] || null;
    const defaultMsg = `${item.itemName} stock is below the configured minimum threshold. Please review inventory availability and coordinate replenishment.`;

    comp.openModal({
      title: 'Notify Pharmacy — Low Stock Follow-up',
      width: '580px',
      bodyHtml: `
        <form id="form-notify-phm">
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Inventory Item</label>
              <input type="text" class="form-control" value="${item.itemName} (${item.id})" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Available Stock</label>
              <input type="text" class="form-control text-mono" value="${item.stockLevel} ${item.unit || 'Units'}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Minimum Stock Threshold</label>
              <input type="text" class="form-control text-mono" value="${item.reorderThreshold} ${item.unit || 'Units'}" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Stock Shortfall</label>
              <input type="text" class="form-control text-mono" value="${shortfall} ${item.unit || 'Units'}" readonly />
            </div>
          </div>

          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Recipient (Authorized Pharmacy Staff) <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'ntf-phm-rec',
                value: defaultRecipient ? defaultRecipient.id : '',
                placeholder: 'Select pharmacy recipient...',
                searchPlaceholder: 'Search pharmacist name or ID...',
                options: eligibleRecipients.map(p => ({
                  value: p.id,
                  label: `${p.name} (${p.id})`,
                  meta: p.specialty || 'Pharmacy',
                  searchText: `${p.name} ${p.id} ${p.specialty || ''}`
                }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Priority <span class="required">*</span></label>
              <select class="form-control" id="ntf-phm-prio" required>
                <option value="Normal">Normal</option>
                <option value="High" selected>High</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Message / Administrative Instructions <span class="required">*</span></label>
            <textarea class="form-control" id="ntf-phm-msg" rows="3" required>${defaultMsg}</textarea>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px; padding-top:10px; border-top:1px solid var(--border-light);">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-ntf-phm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Send Notification</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        document.getElementById('btn-ntf-phm-cancel')?.addEventListener('click', () => {
          comp.closeModal();
          openInventoryDetailsModal(store, store.getState(), item.id);
        });

        document.getElementById('form-notify-phm').addEventListener('submit', (e) => {
          e.preventDefault();
          const recId = document.getElementById('ntf-phm-rec')?.value || '';
          const prio = document.getElementById('ntf-phm-prio').value;
          const msg = document.getElementById('ntf-phm-msg').value.trim();

          if (!recId || !msg) {
            comp.showToast('Recipient and administrative message are required.', 'error');
            return;
          }
          const recStaff = store.getStaff(recId);
          const dup = item.lastLowStockNotification &&
            item.lastLowStockNotification.recipientId === recId &&
            item.lastLowStockNotification.stockAtNotification === item.stockLevel;
          if (dup) {
            comp.showToast(`Low-stock notification for ${item.itemName} at stock ${item.stockLevel} was already sent to ${recStaff ? recStaff.name : recId}.`, 'warning');
            return;
          }

          const today = window.MedoraData.dates.today;
          const nowStr = `${today} ${new Date().toTimeString().slice(0, 5)}`;
          const senderName = state.adminProfile.name;

          comp.closeModal();
          store.update(s => {
            const targetItem = s.pharmacyInventory.find(x => x.id === item.id);
            if (targetItem) {
              targetItem.lastLowStockNotification = {
                sender: senderName,
                recipientId: recId,
                recipientName: recStaff ? recStaff.name : recId,
                dateTime: nowStr,
                priority: prio,
                message: msg,
                status: 'Sent (Simulated Portal Alert)',
                stockAtNotification: targetItem.stockLevel
              };
            }
            s.notifications.unshift({
              id: 'NTF-' + Math.floor(100 + Math.random() * 899),
              category: 'Pharmacy Inventory',
              title: `[${prio}] Low Stock Alert: ${item.itemName} (${item.id})`,
              message: `To ${recStaff ? recStaff.name : recId}: Available ${item.stockLevel} / Min ${item.reorderThreshold} (Shortfall ${shortfall}). ${msg}`,
              time: nowStr,
              read: false
            });
            store.addAuditLog(
              'Low Stock Notification',
              'Department Operations — Pharmacy',
              'Sent',
              `Sent ${prio} low-stock notification for ${item.itemName} (${item.id}, stock ${item.stockLevel}/${item.reorderThreshold}) to ${recStaff ? recStaff.name : recId}.`
            );
          });

          comp.showToast(`Notification sent to ${recStaff ? recStaff.name : recId} (simulated portal alert).`);
          openInventoryDetailsModal(store, store.getState(), item.id);
        });
      }
    });
  }

  function renderPrescriptions(el, store, state) {
    const pendingCount = state.prescriptions.filter(p => p.workflowStatus.includes('Pending')).length;
    el.innerHTML = `
      ${comp.renderRestrictedNotice('Prescription Metadata Only — Strictly Read-Only', 'Administrators cannot create, edit, approve, or clinically review prescriptions. Medicine names, dosages, and clinical instructions are hidden.')}

      <div class="card" style="padding:10px 14px; margin:14px 0; display:flex; gap:18px; flex-wrap:wrap; font-size:12.5px;">
        <span><strong>Total Prescription Refs:</strong> ${state.prescriptions.length}</span>
        <span style="color:var(--warning-text);"><strong>Pending Approval:</strong> ${pendingCount}</span>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('fileText')}<span>Prescription Workflow Queue (Metadata Only)</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Prescription Ref ID</th>
                <th>Permitted Patient ID</th>
                <th>Department</th>
                <th>Created Date</th>
                <th>Workflow Status</th>
                <th>Dispensing Status</th>
                <th>Clinical Content</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.prescriptions.map(rx => {
                const pat = store.getPatient(rx.patientId);
                const dept = store.getDepartment(rx.departmentId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px; font-weight:600;">${rx.refId}</td>
                    <td class="text-mono" style="font-size:12px;">${pat ? pat.mrn : rx.patientId}</td>
                    <td>${dept ? dept.name : rx.departmentId}</td>
                    <td class="text-mono" style="font-size:12px;">${rx.createdDate}</td>
                    <td><span class="badge ${rx.workflowStatus.includes('Pending') ? 'badge-warning' : 'badge-success'}">${rx.workflowStatus}</span></td>
                    <td>${rx.dispensingStatus}</td>
                    <td><span class="clinical-restricted-mask">${icons.get('lock')} Dosage & Instructions Masked</span></td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-rx" data-id="${rx.refId}">View Operational Details</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-rx').forEach(btn => {
      btn.addEventListener('click', () => {
        const rx = state.prescriptions.find(x => x.refId === btn.getAttribute('data-id'));
        if (!rx) return;
        const pat = store.getPatient(rx.patientId);
        const dept = store.getDepartment(rx.departmentId);
        comp.openModal({
          title: `Prescription Operational Metadata — ${rx.refId}`,
          width: '500px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px; margin-bottom:12px;">
              ${fieldBox('Prescription Ref', `<span class="text-mono">${rx.refId}</span>`)}
              ${fieldBox('Patient MRN', `<span class="text-mono">${pat ? pat.mrn : rx.patientId}</span>`)}
              ${fieldBox('Department', dept ? dept.name : rx.departmentId)}
              ${fieldBox('Created Date', `<span class="text-mono">${rx.createdDate}</span>`)}
              ${fieldBox('Workflow Status', rx.workflowStatus)}
              ${fieldBox('Dispensing Status', rx.dispensingStatus)}
            </div>
            ${comp.renderRestrictedNotice('Clinical Content Masked', 'Medication names, dosages, and clinical instructions are restricted to licensed clinicians and pharmacists.')}
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  function renderReferrals(el, store, state) {
    const filtered = state.referrals.filter(r => {
      const pat = store.getPatient(r.patientId);
      const isExternal = /external|hospital|clinic|center/i.test(r.toDeptOrFacility) && !/internal/i.test(r.toDeptOrFacility);
      const q = refSearch.toLowerCase();
      if (q && !r.id.toLowerCase().includes(q) && !r.toDeptOrFacility.toLowerCase().includes(q) && !(pat && pat.mrn.toLowerCase().includes(q))) return false;
      if (refType === 'Internal' && isExternal) return false;
      if (refType === 'External' && !isExternal) return false;
      if (refStatus !== 'All' && r.status !== refStatus) return false;
      return true;
    });

    el.innerHTML = `
      <div class="filter-bar" style="gap:10px; margin-bottom:14px;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="ref-search" placeholder="Search referral ID, MRN or destination..." value="${refSearch}" />
        </div>
        <select class="form-control" id="ref-type" style="max-width:160px;">
          <option value="All">All Types</option>
          <option value="Internal" ${refType === 'Internal' ? 'selected' : ''}>Internal</option>
          <option value="External" ${refType === 'External' ? 'selected' : ''}>External</option>
        </select>
        <select class="form-control" id="ref-status" style="max-width:180px;">
          <option value="All">All Statuses</option>
          <option value="Pending Assignment" ${refStatus === 'Pending Assignment' ? 'selected' : ''}>Pending Assignment</option>
          <option value="Assigned" ${refStatus === 'Assigned' ? 'selected' : ''}>Assigned</option>
          <option value="Urgent Referral" ${refStatus === 'Urgent Referral' ? 'selected' : ''}>Urgent Referral</option>
          <option value="Completed" ${refStatus === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-ref-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('referrals')}<span>Referral Queue & Operational Tracking (${filtered.length})</span></div>
          <span class="text-sub">PDF referral letter summary; clinical content masked for ordinary admins</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Referral ID</th>
                <th>Patient ID</th>
                <th>Originating Dept</th>
                <th>Receiving Dept / Facility</th>
                <th>Date</th>
                <th>TAT</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length ? filtered.map(r => {
                const pat = store.getPatient(r.patientId);
                const fromD = store.getDepartment(r.fromDeptId);
                const isExternal = /external|hospital|clinic|center/i.test(r.toDeptOrFacility) && !/internal/i.test(r.toDeptOrFacility);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${r.id}</td>
                    <td class="text-mono" style="font-size:12px;">${pat ? pat.mrn : r.patientId}</td>
                    <td>${fromD ? fromD.name : r.fromDeptId}</td>
                    <td><strong>${r.toDeptOrFacility}</strong></td>
                    <td class="text-mono" style="font-size:12px;">${r.date}</td>
                    <td>${r.tatHours}h</td>
                    <td><span class="badge ${r.status.includes('Urgent') ? 'badge-critical' : 'badge-neutral'}">${r.status}</span></td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-ref" data-id="${r.id}">View Details</button>
                      <button type="button" class="btn btn-secondary btn-xs btn-dl-ref-pdf" data-id="${r.id}">${icons.get('download')} PDF</button>
                      ${isExternal
                        ? `<button type="button" class="btn btn-secondary btn-xs btn-coord-ref" data-id="${r.id}">Coordinate Referral</button>`
                        : `<button type="button" class="btn btn-secondary btn-xs btn-assign-ref" data-id="${r.id}">Assign Dept</button>`}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="8" style="text-align:center; padding:18px; color:var(--text-muted);">No matching referrals found.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('ref-search')?.addEventListener('input', (e) => {
      refSearch = e.target.value; renderReferrals(el, store, store.getState());
      const s = document.getElementById('ref-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('ref-type')?.addEventListener('change', (e) => { refType = e.target.value; renderReferrals(el, store, store.getState()); });
    document.getElementById('ref-status')?.addEventListener('change', (e) => { refStatus = e.target.value; renderReferrals(el, store, store.getState()); });
    document.getElementById('btn-ref-clear')?.addEventListener('click', () => { refSearch = ''; refType = 'All'; refStatus = 'All'; renderReferrals(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-ref').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = state.referrals.find(x => x.id === btn.getAttribute('data-id'));
        if (!r) return;
        const pat = store.getPatient(r.patientId);
        const fromD = store.getDepartment(r.fromDeptId);
        comp.openModal({
          title: `Referral Details — ${r.id}`,
          width: '500px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Referral Reference', `<span class="text-mono">${r.id}</span>`)}
              ${fieldBox('Patient MRN', `<span class="text-mono">${pat ? pat.mrn : r.patientId}</span>`)}
              ${fieldBox('Originating Dept', fromD ? fromD.name : r.fromDeptId)}
              ${fieldBox('Receiving Destination', r.toDeptOrFacility)}
              ${fieldBox('Referral Date', `<span class="text-mono">${r.date}</span>`)}
              ${fieldBox('Turnaround Time', `${r.tatHours}h`)}
              ${fieldBox('Operational Status', r.status)}
              ${r.coordinationNotes ? `<div style="grid-column:1 / -1;">${fieldBox('Coordination Notes', r.coordinationNotes)}</div>` : ''}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });

    el.querySelectorAll('.btn-coord-ref').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const r = state.referrals.find(x => x.id === id);
        comp.openModal({
          title: `Coordinate External Referral — ${id}`,
          width: '460px',
          bodyHtml: `
            <form id="form-coord-ref">
              <div class="form-group">
                <label class="form-label">Receiving Facility (Clinician-Requested)</label>
                <input type="text" class="form-control" value="${r.toDeptOrFacility}" readonly />
              </div>
              <div class="form-group">
                <label class="form-label">Coordination Status</label>
                <select class="form-control" id="cr-status">
                  <option value="Coordinating Transfer">Coordinating Transfer</option>
                  <option value="Confirmed with Receiving Facility">Confirmed with Receiving Facility</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Coordination Notes <span class="required">*</span></label>
                <textarea class="form-control" id="cr-notes" rows="2" required placeholder="Receiving desk contact / transport coordination..."></textarea>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Save Coordination</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-coord-ref').addEventListener('submit', (e) => {
              e.preventDefault();
              const status = document.getElementById('cr-status').value;
              const notes = document.getElementById('cr-notes').value.trim();
              comp.closeModal();
              store.update(s => {
                const ref = s.referrals.find(x => x.id === id);
                if (ref) { ref.status = status; ref.coordinationNotes = notes; }
                store.addAuditLog('External Referral Coordination', 'Referrals', 'Updated', `Updated coordination for ${id}: ${status}.`);
              });
              comp.showToast('External referral coordination updated.');
            });
          }
        });
      });
    });

    el.querySelectorAll('.btn-dl-ref-pdf').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const r = state.referrals.find(x => x.id === id);
        const content = `MEDORA REFERRAL LETTER (OPERATIONAL SUMMARY)\nReferral ID: ${r.id}\nDate: ${r.date}\nReceiving: ${r.toDeptOrFacility}\nStatus: ${r.status}\n\n[Clinical referral details are restricted to authorized medical professionals]`;
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = r.pdfFileName.replace('.pdf', '.txt');
        a.click();
        URL.revokeObjectURL(url);
        comp.showToast(`Downloaded referral summary for ${r.id}.`);
      });
    });

    el.querySelectorAll('.btn-assign-ref').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const r = state.referrals.find(x => x.id === id);
        comp.openModal({
          title: `Operational Department Assignment — ${id}`,
          width: '440px',
          bodyHtml: `
            <form id="form-ref-dept">
              <div class="form-group">
                <label class="form-label">Clinician-Selected Destination</label>
                <input type="text" class="form-control" value="${r.toDeptOrFacility}" readonly />
              </div>
              <div class="form-group">
                <label class="form-label">Receiving Operational Department</label>
                <select class="form-control" id="ref-dept-sel">
                  ${state.departments.map(d => `<option value="${d.name} (Internal)">${d.name} (Internal)</option>`).join('')}
                </select>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
                <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Assign</button>
              </div>
            </form>
          `,
          onMount: () => {
            document.getElementById('form-ref-dept').addEventListener('submit', (e) => {
              e.preventDefault();
              const dest = document.getElementById('ref-dept-sel').value;
              comp.closeModal();
              store.update(s => {
                const ref = s.referrals.find(x => x.id === id);
                if (ref) { ref.toDeptOrFacility = dest; ref.status = 'Assigned'; }
                store.addAuditLog('Referral Assignment', 'Referrals', 'Updated', `Assigned operational department for ${id}.`);
              });
              comp.showToast('Referral department assigned.');
            });
          }
        });
      });
    });
  }

  function renderImagingOps(el, store, state) {
    const modalities = ['All', ...new Set(state.imagingOrders.map(i => i.modality))];
    const filtered = state.imagingOrders.filter(i => {
      const pat = store.getPatient(i.patientId);
      const q = imgSearch.toLowerCase();
      if (q && !i.id.toLowerCase().includes(q) && !(pat && pat.mrn.toLowerCase().includes(q))) return false;
      if (imgModality !== 'All' && i.modality !== imgModality) return false;
      if (imgExamStatus !== 'All' && i.status !== imgExamStatus) return false;
      return true;
    });

    el.innerHTML = `
      ${comp.renderRestrictedNotice('Imaging Operational Metadata Only', 'Provided for operational monitoring. Clinical imaging studies, DICOM images, and radiology reports are strictly restricted to Imaging & Medical Staff.')}

      <div class="filter-bar" style="gap:10px; margin:14px 0;">
        <div class="search-input-wrap" style="min-width:240px; max-width:300px;">
          ${icons.get('search')}
          <input type="text" class="form-control" id="img-search" placeholder="Search imaging order ID or MRN..." value="${imgSearch}" />
        </div>
        <select class="form-control" id="img-mod" style="max-width:180px;">
          ${modalities.map(m => `<option value="${m}" ${imgModality === m ? 'selected' : ''}>${m === 'All' ? 'All Modalities' : m}</option>`).join('')}
        </select>
        <select class="form-control" id="img-status" style="max-width:180px;">
          <option value="All">All Exam Statuses</option>
          <option value="Scheduled" ${imgExamStatus === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
          <option value="In Progress" ${imgExamStatus === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Completed" ${imgExamStatus === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-img-clear">Clear Filters</button>
      </div>

      <div class="card">
        <div class="card-header"><div class="card-title">${icons.get('eye')}<span>Imaging Operational Order Queue (${filtered.length})</span></div></div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Patient ID</th>
                <th>Modality</th>
                <th>Priority</th>
                <th>Scheduled Time</th>
                <th>Status</th>
                <th>Clinical Results</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(i => {
                const pat = store.getPatient(i.patientId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${i.id}</td>
                    <td class="text-mono" style="font-size:12px;">${pat ? pat.mrn : i.patientId}</td>
                    <td>${i.modality}</td>
                    <td><span class="badge ${i.priority === 'STAT' || i.priority === 'Urgent' ? 'badge-critical' : 'badge-neutral'}">${i.priority}</span></td>
                    <td class="text-mono" style="font-size:12px;">${i.scheduledTime}</td>
                    <td><span class="badge ${i.status === 'Completed' ? 'badge-success' : 'badge-neutral'}">${i.status}</span></td>
                    <td><span class="clinical-restricted-mask">${icons.get('lock')} Restricted</span></td>
                    <td style="text-align:right;"><button type="button" class="btn btn-secondary btn-xs btn-view-img" data-id="${i.id}">View Operational Details</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('img-search')?.addEventListener('input', (e) => {
      imgSearch = e.target.value; renderImagingOps(el, store, store.getState());
      const s = document.getElementById('img-search'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
    });
    document.getElementById('img-mod')?.addEventListener('change', (e) => { imgModality = e.target.value; renderImagingOps(el, store, store.getState()); });
    document.getElementById('img-status')?.addEventListener('change', (e) => { imgExamStatus = e.target.value; renderImagingOps(el, store, store.getState()); });
    document.getElementById('btn-img-clear')?.addEventListener('click', () => { imgSearch = ''; imgModality = 'All'; imgExamStatus = 'All'; renderImagingOps(el, store, store.getState()); });

    el.querySelectorAll('.btn-view-img').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = state.imagingOrders.find(x => x.id === btn.getAttribute('data-id'));
        if (!i) return;
        const pat = store.getPatient(i.patientId);
        comp.openModal({
          title: `Imaging Operational Metadata — ${i.id}`,
          width: '480px',
          bodyHtml: `
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Order ID', `<span class="text-mono">${i.id}</span>`)}
              ${fieldBox('Patient MRN', `<span class="text-mono">${pat ? pat.mrn : i.patientId}</span>`)}
              ${fieldBox('Modality', i.modality)}
              ${fieldBox('Priority', i.priority)}
              ${fieldBox('Scheduled Time', `<span class="text-mono">${i.scheduledTime}</span>`)}
              ${fieldBox('Examination Status', i.status)}
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  return { render };
})();
