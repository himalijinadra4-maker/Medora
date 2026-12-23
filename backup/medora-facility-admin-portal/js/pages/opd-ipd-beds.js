/**
 * MEDORA FACILITY ADMINISTRATOR PORTAL — OPD, IPD & BEDS
 * Covers HADM-P1-009 (OPD Management), HADM-P1-010 (IPD / Admission & Transfers),
 * and HADM-P1-011 (Bed Management) with integrated Transfer Status, View Details modals,
 * and Reception-aligned Admit Patient workflow.
 */

window.MedoraOpdIpdBedsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const comp = window.MedoraComponents;
  let activeTab = 'opd';
  let bedWardFilter = 'All';
  let bedStatusFilter = 'All';

  const fieldBox = (label, value) => `
    <div>
      <div style="font-size:11px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:3px;">${label}</div>
      <div style="font-size:13px; color:var(--text-primary); font-weight:500;">${value || 'Not recorded'}</div>
    </div>
  `;

  function render(container, subTab) {
    if (subTab && ['opd', 'ipd', 'discharge', 'beds'].includes(subTab)) {
      activeTab = subTab;
    }

    const store = window.MedoraStore;
    const state = store.getState();

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">OPD, IPD & Beds</h1>
          <p class="page-subtitle">Coordinate outpatient visits, inpatient admissions, ward transfers, discharge planning, and bed occupancy.</p>
        </div>
        <div class="page-header-actions">
          ${activeTab === 'ipd' && store.hasPermission('OPD / IPD / Beds', 'create') ? `<button type="button" class="btn btn-primary btn-sm" id="btn-admit-patient">${icons.get('plus')} Admit Patient</button>` : ''}
        </div>
      </div>

      <div class="tab-bar">
        <button class="tab-btn ${activeTab === 'opd' ? 'active' : ''}" data-tab="opd">OPD Management (${state.opdVisits.length})</button>
        <button class="tab-btn ${activeTab === 'ipd' ? 'active' : ''}" data-tab="ipd">IPD / Admissions (${state.admissions.filter(a => a.status === 'Active').length})</button>
        <button class="tab-btn ${activeTab === 'discharge' ? 'active' : ''}" data-tab="discharge">Discharge Planning</button>
        <button class="tab-btn ${activeTab === 'beds' ? 'active' : ''}" data-tab="beds">Bed Management (${state.beds.filter(b => b.status === 'Available').length} Free)</button>
      </div>

      <div id="oib-tab-content"></div>
    `;

    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        render(container);
      });
    });

    document.getElementById('btn-admit-patient')?.addEventListener('click', () => openAdmitModal(store, state));

    const el = document.getElementById('oib-tab-content');
    if (activeTab === 'opd') renderOpd(el, store, state);
    if (activeTab === 'ipd') renderIpd(el, store, state);
    if (activeTab === 'discharge') renderDischarge(el, store, state);
    if (activeTab === 'beds') renderBeds(el, store, state);
  }

  // =========================================================================
  // 1. OPD MANAGEMENT + VIEW DETAILS (620px)
  // =========================================================================
  function renderOpd(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('appointments')}<span>Outpatient Visit Monitoring</span></div>
          <span class="text-sub">Clinical consultation completion remains strictly with treating clinicians</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Visit ID</th>
                <th>Patient</th>
                <th>Department / Doctor</th>
                <th>Visit Type</th>
                <th>Token</th>
                <th>Consultation Status</th>
                <th>Billing</th>
                <th>Visit Status</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.opdVisits.map(v => {
                const p = store.getPatient(v.patientId);
                const d = store.getStaff(v.doctorId);
                const dept = store.getDepartment(v.departmentId);
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${v.id}</td>
                    <td><strong>${p ? p.name : v.patientId}</strong></td>
                    <td><div>${dept ? dept.name : ''}</div><div style="font-size:11.5px; color:var(--text-secondary);">${d ? d.name : ''}</div></td>
                    <td>${v.visitType}</td>
                    <td class="text-mono">${v.token}</td>
                    <td>${v.consultationStatus}</td>
                    <td><span class="badge ${v.billingStatus === 'Paid' ? 'badge-success' : 'badge-warning'}">${v.billingStatus}</span></td>
                    <td><span class="badge ${v.visitStatus === 'Completed' ? 'badge-success' : 'badge-neutral'}">${v.visitStatus}</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-xs btn-opd-details" data-id="${v.id}">View Details</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-opd-details').forEach(btn => {
      btn.addEventListener('click', () => {
        const v = state.opdVisits.find(x => x.id === btn.getAttribute('data-id'));
        if (!v) return;
        const p = store.getPatient(v.patientId);
        const d = store.getStaff(v.doctorId);
        const dept = store.getDepartment(v.departmentId);
        comp.openModal({
          title: `OPD Visit Details — ${v.id}`,
          width: '620px',
          bodyHtml: `
            <div style="padding:6px; display:grid; gap:20px;">
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
                  Patient & Visit Information
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                  ${fieldBox('Patient Name', p ? p.name : v.patientId)}
                  ${fieldBox('Medora Health ID', `<span class="text-mono">${p ? p.medoraHealthId : 'Not recorded'}</span>`)}
                  ${fieldBox('Hospital MRN', `<span class="text-mono">${p ? p.mrn : 'Not recorded'}</span>`)}
                  ${fieldBox('OPD Visit ID', `<span class="text-mono">${v.id}</span>`)}
                  ${fieldBox('Department', dept ? dept.name : 'Not recorded')}
                  ${fieldBox('Treating Doctor', d ? d.name : 'Not recorded')}
                  ${fieldBox('Visit Type', v.visitType)}
                  ${fieldBox('Visit Date', `<span class="text-mono">${v.date || 'Not recorded'}</span>`)}
                </div>
              </div>
              <div>
                <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
                  Queue & Consultation Information
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                  ${fieldBox('Queue Token', `<span class="text-mono">${v.token}</span>`)}
                  ${fieldBox('Arrival Time', v.arrivalTime || 'Not recorded')}
                  ${fieldBox('Check-in Time', v.checkInTime || (v.checkInStatus === 'Checked In' ? (v.arrivalTime || v.date) : 'Not recorded'))}
                  ${fieldBox('Check-in Status', v.checkInStatus)}
                  ${fieldBox('Consultation Status', v.consultationStatus)}
                  ${fieldBox('Check-out Status', v.visitStatus === 'Completed' ? 'Checked Out' : 'Pending')}
                  ${fieldBox('Billing Status', `<span class="badge ${v.billingStatus === 'Paid' ? 'badge-success' : 'badge-warning'}">${v.billingStatus}</span>`)}
                </div>
              </div>
            </div>
          `,
          footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`
        });
      });
    });
  }

  // =========================================================================
  // 2. IPD ADMISSIONS + INTEGRATED TRANSFER WORKFLOW + VIEW DETAILS (720px)
  // =========================================================================
  function getTransferBadge(status) {
    if (!status || status === 'No Active Request') return '<span class="badge badge-neutral">No Active Request</span>';
    if (status === 'Transfer Requested') return '<span class="badge badge-warning">Transfer Requested</span>';
    if (status === 'Awaiting Clinical Clearance') return '<span class="badge badge-warning">Awaiting Clinical Clearance</span>';
    if (status === 'Bed Allocated') return '<span class="badge badge-mint">Bed Allocated</span>';
    if (status === 'Transfer In Progress') return '<span class="badge badge-warning">Transfer In Progress</span>';
    return `<span class="badge badge-success">${status}</span>`;
  }

  function renderIpd(el, store, state) {
    const canEdit = store.hasPermission('OPD / IPD / Beds', 'edit');
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('beds')}<span>IPD Admissions & Ward Transfer Coordination</span></div>
          <span class="text-sub">Doctor-initiated and administrator-initiated transfers managed inline</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Admission ID</th>
                <th>Patient</th>
                <th>Admission Date</th>
                <th>Treating Doctor</th>
                <th>Ward / Room / Bed</th>
                <th>Status</th>
                <th>Transfer Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${state.admissions.map(a => {
                const p = store.getPatient(a.patientId);
                const doc = store.getStaff(a.doctorId);
                const tStatus = a.transferStatus || 'No Active Request';
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${a.id}</td>
                    <td><strong>${p ? p.name : a.patientId}</strong></td>
                    <td style="font-size:12px;">${a.admissionDate}</td>
                    <td>${doc ? doc.name : a.doctorId}</td>
                    <td>${a.ward} • ${a.room} (<span class="text-mono">${a.bedId}</span>)</td>
                    <td><span class="badge ${a.status === 'Active' ? 'badge-mint' : 'badge-neutral'}">${a.status}</span></td>
                    <td>
                      ${getTransferBadge(tStatus)}
                      ${a.activeTransfer?.requestedBy ? `<div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">By ${a.activeTransfer.requestedBy}</div>` : ''}
                    </td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-xs btn-view-adm" data-id="${a.id}">View Details</button>
                      ${canEdit && a.status === 'Active' && tStatus === 'Transfer Requested' ? `<button type="button" class="btn btn-primary btn-xs btn-alloc-transfer" data-id="${a.id}">Allocate Bed</button>` : ''}
                      ${canEdit && a.status === 'Active' && tStatus === 'Bed Allocated' ? `<button type="button" class="btn btn-primary btn-xs btn-complete-transfer" data-id="${a.id}">Confirm Handover</button>` : ''}
                      ${canEdit && a.status === 'Active' && (tStatus === 'No Active Request' || tStatus === 'Transfer Completed') ? `<button type="button" class="btn btn-secondary btn-xs btn-transfer-bed" data-id="${a.id}">Transfer Ward / Bed</button>` : ''}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-view-adm').forEach(btn => {
      btn.addEventListener('click', () => openAdmissionDetailsModal(store, state, btn.getAttribute('data-id')));
    });
    el.querySelectorAll('.btn-alloc-transfer').forEach(btn => {
      btn.addEventListener('click', () => openAllocateTransferBedModal(store, state, btn.getAttribute('data-id')));
    });
    el.querySelectorAll('.btn-transfer-bed').forEach(btn => {
      btn.addEventListener('click', () => openAdminTransferModal(store, state, btn.getAttribute('data-id')));
    });
    el.querySelectorAll('.btn-complete-transfer').forEach(btn => {
      btn.addEventListener('click', () => completeTransferHandover(store, state, btn.getAttribute('data-id')));
    });
  }

  function openAdmissionDetailsModal(store, state, admId) {
    const adm = state.admissions.find(x => x.id === admId);
    if (!adm) return;
    const p = store.getPatient(adm.patientId);
    const doc = store.getStaff(adm.doctorId);
    const dept = store.getDepartment(adm.departmentId);
    const bed = state.beds.find(b => b.id === adm.bedId);
    const history = adm.transferHistory || [];
    const activeReq = adm.activeTransfer && adm.transferStatus !== 'No Active Request' && adm.transferStatus !== 'Transfer Completed' ? adm.activeTransfer : null;

    comp.openModal({
      title: `Admission Details — ${adm.id}`,
      width: '730px',
      bodyHtml: `
        <div style="padding:6px; display:grid; gap:20px;">
          <div>
            <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
              Patient & Admission Information
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Patient Name', p ? p.name : adm.patientId)}
              ${fieldBox('Medora Health ID', `<span class="text-mono">${p ? p.medoraHealthId : 'Not recorded'}</span>`)}
              ${fieldBox('Hospital MRN', `<span class="text-mono">${p ? p.mrn : 'Not recorded'}</span>`)}
              ${fieldBox('Admission ID', `<span class="text-mono">${adm.id}</span>`)}
              ${fieldBox('Admission Type', adm.admissionType || 'Standard Inpatient')}
              ${fieldBox('Admission Date & Time', `<span class="text-mono">${adm.admissionDate}</span>`)}
              ${fieldBox('Admission Status', `<span class="badge ${adm.status === 'Active' ? 'badge-mint' : 'badge-neutral'}">${adm.status}</span>`)}
              ${fieldBox('Treating Doctor', doc ? doc.name : adm.doctorId)}
              ${fieldBox('Department', dept ? dept.name : adm.departmentId)}
            </div>
          </div>

          <div>
            <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
              Current Ward & Bed Information
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Ward Name', adm.ward)}
              ${fieldBox('Room Number', adm.room)}
              ${fieldBox('Bed Number', `<span class="text-mono">${adm.bedId}</span>`)}
              ${fieldBox('Bed Type', bed ? bed.type : 'Not recorded')}
              ${fieldBox('Applicable Daily Bed Rate', bed ? comp.formatCurrency(bed.dailyRate) + ' / day' : 'Not recorded')}
              ${fieldBox('Bed Allocation Date', `<span class="text-mono">${adm.bedAllocatedAt || adm.admissionDate}</span>`)}
            </div>
          </div>

          <div>
            <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
              Billing & Discharge Information
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:14px;">
              ${fieldBox('Billing Status', adm.billingStatus)}
              ${fieldBox('Clinical Clearance Status', adm.clinicalDischargeStatus)}
              ${fieldBox('Administrative Discharge Status', adm.adminDischargeStatus)}
              ${fieldBox('Expected Discharge Date', `<span class="text-mono">${adm.plannedDischargeDate || 'Not recorded'}</span>`)}
              ${adm.actualDischargeDate ? fieldBox('Actual Discharge Date', `<span class="text-mono">${adm.actualDischargeDate}</span>`) : ''}
            </div>
          </div>

          ${activeReq ? `
            <div style="border:1px solid var(--warning-border); background:var(--warning-bg); border-radius:6px; padding:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <strong style="font-size:12.5px;">Active Transfer Request (${activeReq.refId})</strong>
                ${adm.transferStatus === 'Transfer Requested' ? `<button type="button" class="btn btn-primary btn-xs" id="btn-modal-alloc-bed">Allocate Bed</button>` : ''}
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px;">
                <div><strong>Requested By:</strong> ${activeReq.requestedBy}</div>
                <div><strong>Request Date:</strong> ${activeReq.requestDate}</div>
                <div><strong>Current Ward / Bed:</strong> ${adm.ward} / ${adm.bedId}</div>
                <div><strong>Destination Ward:</strong> ${activeReq.destinationWard}</div>
                <div><strong>Allocated Bed:</strong> ${activeReq.allocatedBedId || 'Pending'}</div>
                <div><strong>Clinical Authorization:</strong> ${activeReq.clinicalAuthStatus}</div>
                <div style="grid-column:1 / -1;"><strong>Transfer Reason:</strong> ${activeReq.reason}</div>
              </div>
            </div>
          ` : ''}

          <div>
            <div style="font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:0.05em; color:var(--text-secondary); margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">
              Ward & Bed Transfer History
            </div>
            ${history.length ? `
              <div class="table-wrapper">
                <table class="table">
                  <thead><tr><th>Previous</th><th>New</th><th>Requested By</th><th>Coordinated By</th><th>Date & Time</th><th>Reason</th><th>Status</th></tr></thead>
                  <tbody>
                    ${history.map(h => `
                      <tr>
                        <td class="text-mono" style="font-size:11.5px;">${h.prevWard} / ${h.prevBed}</td>
                        <td class="text-mono" style="font-size:11.5px;">${h.newWard} / ${h.newBed}</td>
                        <td style="font-size:12px;">${h.requestedBy}</td>
                        <td style="font-size:12px;">${h.coordinatedBy}</td>
                        <td class="text-mono" style="font-size:11.5px;">${h.transferDate}</td>
                        <td style="font-size:12px;">${h.reason}</td>
                        <td><span class="badge badge-success">${h.status}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            ` : `<div class="text-sub">No transfer history available.</div>`}
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Close</button>`,
      onMount: () => {
        document.getElementById('btn-modal-alloc-bed')?.addEventListener('click', () => {
          openAllocateTransferBedModal(store, state, admId);
        });
      }
    });
  }

  function openAllocateTransferBedModal(store, state, admId) {
    const adm = state.admissions.find(x => x.id === admId);
    if (!adm || !adm.activeTransfer) return;
    const p = store.getPatient(adm.patientId);
    const req = adm.activeTransfer;
    const freeBeds = state.beds.filter(b => b.status === 'Available');
    if (!freeBeds.length) {
      comp.showToast('No available beds for allocation.', 'warning');
      return;
    }

    comp.openModal({
      title: `Allocate Bed — Doctor Transfer Request (${req.refId})`,
      width: '620px',
      bodyHtml: `
        <form id="form-alloc-transfer">
          <div class="split-grid-2" style="padding:10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px; margin-bottom:14px;">
            <div><strong>Patient:</strong> ${p ? p.name : adm.patientId}</div>
            <div><strong>Admission ID:</strong> <span class="text-mono">${adm.id}</span></div>
            <div><strong>Requested By:</strong> ${req.requestedBy}</div>
            <div><strong>Current Ward / Bed:</strong> ${adm.ward} / <span class="text-mono">${adm.bedId}</span></div>
            <div><strong>Requested Destination:</strong> ${req.destinationWard}</div>
            <div><strong>Clinical Authorization:</strong> <span class="badge badge-mint">${req.clinicalAuthStatus}</span></div>
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Available Room / Bed <span class="required">*</span></label>
              ${comp.renderSearchableSelect({
                id: 'at-bed',
                value: freeBeds[0].id,
                placeholder: 'Select available bed...',
                searchPlaceholder: 'Search bed ID, ward or room...',
                options: freeBeds.map(b => ({ value: b.id, label: `${b.id} — ${b.ward} (${b.room})`, meta: comp.formatCurrency(b.dailyRate) + '/d', searchText: `${b.id} ${b.ward} ${b.room}` }))
              })}
            </div>
            <div class="form-group">
              <label class="form-label">Applicable New Bed Rate</label>
              <input type="text" class="form-control" id="at-rate-ro" value="${comp.formatCurrency(freeBeds[0].dailyRate)} / day" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Planned Transfer Date & Time</label>
              <input type="datetime-local" class="form-control" id="at-dt" value="${window.MedoraData.dates.today}T14:00" />
            </div>
            <div class="form-group">
              <label class="form-label">Operational Notes (Optional)</label>
              <input type="text" class="form-control" id="at-notes" placeholder="Handover / nursing coordination notes" />
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Bed Allocation</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay, (id, val) => {
          if (id === 'at-bed') {
            const b = state.beds.find(x => x.id === val);
            if (b) document.getElementById('at-rate-ro').value = `${comp.formatCurrency(b.dailyRate)} / day`;
          }
        });
        document.getElementById('form-alloc-transfer').addEventListener('submit', (e) => {
          e.preventDefault();
          const newBedId = document.getElementById('at-bed').value;
          const plannedDt = document.getElementById('at-dt').value;
          comp.closeModal();
          store.update(s => {
            const targetAdm = s.admissions.find(x => x.id === admId);
            const newBed = s.beds.find(b => b.id === newBedId);
            if (targetAdm && newBed && newBed.status === 'Available') {
              newBed.status = 'Reserved';
              newBed.patientId = targetAdm.patientId;
              targetAdm.transferStatus = 'Bed Allocated';
              targetAdm.activeTransfer.allocatedBedId = newBed.id;
              targetAdm.activeTransfer.plannedDateTime = plannedDt;
              store.addAuditLog('Transfer Bed Allocated', 'IPD / Beds', 'Allocated', `Allocated bed ${newBedId} for ${admId} transfer request.`);
            }
          });
          comp.showToast(`Bed ${newBedId} allocated and reserved for transfer.`);
        });
      }
    });
  }

  function openAdminTransferModal(store, state, admId) {
    const adm = state.admissions.find(x => x.id === admId);
    if (!adm) return;
    const p = store.getPatient(adm.patientId);
    const curBed = state.beds.find(b => b.id === adm.bedId);
    const freeBeds = state.beds.filter(b => b.status === 'Available');
    if (!freeBeds.length) { comp.showToast('No available beds for transfer.', 'warning'); return; }
    const wards = Array.from(new Set(freeBeds.map(b => b.ward)));

    comp.openModal({
      title: `Transfer Ward / Bed — ${adm.id}`,
      width: '620px',
      bodyHtml: `
        <form id="form-admin-transfer">
          <div class="split-grid-2" style="padding:10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12.5px; margin-bottom:14px;">
            <div><strong>Patient:</strong> ${p ? p.name : adm.patientId}</div>
            <div><strong>Admission ID:</strong> <span class="text-mono">${adm.id}</span></div>
            <div><strong>Current Ward / Bed:</strong> ${adm.ward} / <span class="text-mono">${adm.bedId}</span></div>
            <div><strong>Current Bed Rate:</strong> ${curBed ? comp.formatCurrency(curBed.dailyRate) + '/day' : 'Not recorded'}</div>
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Destination Ward <span class="required">*</span></label>
              <select class="form-control" id="tr-ward">
                ${wards.map(w => `<option value="${w}">${w}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Available Bed <span class="required">*</span></label>
              <select class="form-control" id="tr-new-bed" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">New Bed Rate</label>
              <input type="text" class="form-control" id="tr-new-rate" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Planned Transfer Date & Time</label>
              <input type="datetime-local" class="form-control" id="tr-dt" value="${window.MedoraData.dates.today}T15:00" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Transfer Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="tr-reason" placeholder="Operational / room upgrade / isolation reason" required />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Transfer</button>
          </div>
        </form>
      `,
      onMount: () => {
        const wardEl = document.getElementById('tr-ward');
        const bedEl = document.getElementById('tr-new-bed');
        const rateEl = document.getElementById('tr-new-rate');
        const syncBeds = () => {
          const w = wardEl.value;
          const matches = freeBeds.filter(b => b.ward === w);
          bedEl.innerHTML = matches.map(b => `<option value="${b.id}" data-rate="${b.dailyRate}">${b.id} — ${b.room} (${b.type})</option>`).join('');
          const first = matches[0];
          rateEl.value = first ? `${comp.formatCurrency(first.dailyRate)} / day` : '';
        };
        wardEl.addEventListener('change', syncBeds);
        bedEl.addEventListener('change', () => {
          const opt = bedEl.options[bedEl.selectedIndex];
          if (opt) rateEl.value = `${comp.formatCurrency(opt.getAttribute('data-rate'))} / day`;
        });
        syncBeds();

        document.getElementById('form-admin-transfer').addEventListener('submit', (e) => {
          e.preventDefault();
          const newBedId = bedEl.value;
          const reason = document.getElementById('tr-reason').value.trim();
          const dt = document.getElementById('tr-dt').value || window.MedoraData.dates.today;
          comp.closeModal();
          store.update(s => {
            const targetAdm = s.admissions.find(x => x.id === admId);
            const oldBed = s.beds.find(b => b.id === targetAdm.bedId);
            const newBed = s.beds.find(b => b.id === newBedId);
            if (!targetAdm || !newBed || newBed.status !== 'Available') return;
            const prevWard = targetAdm.ward;
            const prevBed = targetAdm.bedId;
            if (oldBed) { oldBed.status = 'Available'; oldBed.patientId = null; oldBed.admissionId = null; }
            newBed.status = 'Occupied'; newBed.patientId = targetAdm.patientId; newBed.admissionId = admId;
            targetAdm.bedId = newBed.id; targetAdm.ward = newBed.ward; targetAdm.room = newBed.room;
            targetAdm.transferStatus = 'Transfer Completed';
            if (!Array.isArray(targetAdm.transferHistory)) targetAdm.transferHistory = [];
            targetAdm.transferHistory.unshift({
              prevWard, prevBed, newWard: newBed.ward, newBed: newBed.id,
              requestedBy: s.adminProfile.name, coordinatedBy: s.adminProfile.name,
              transferDate: dt.replace('T', ' '), reason, status: 'Completed'
            });
            store.addAuditLog('Ward Transfer', 'IPD / Beds', 'Completed', `Transferred ${admId} from ${prevBed} to ${newBedId}. Reason: ${reason}`);
          });
          comp.showToast('Patient transferred; both old and new bed statuses updated.');
        });
      }
    });
  }

  function completeTransferHandover(store, state, admId) {
    const adm = state.admissions.find(x => x.id === admId);
    if (!adm || !adm.activeTransfer || !adm.activeTransfer.allocatedBedId) return;
    const newBedId = adm.activeTransfer.allocatedBedId;
    store.update(s => {
      const targetAdm = s.admissions.find(x => x.id === admId);
      const oldBed = s.beds.find(b => b.id === targetAdm.bedId);
      const newBed = s.beds.find(b => b.id === newBedId);
      if (oldBed) { oldBed.status = 'Available'; oldBed.patientId = null; oldBed.admissionId = null; }
      if (newBed) {
        newBed.status = 'Occupied'; newBed.patientId = targetAdm.patientId; newBed.admissionId = admId;
        const prevWard = targetAdm.ward; const prevBed = targetAdm.bedId;
        targetAdm.ward = newBed.ward; targetAdm.room = newBed.room; targetAdm.bedId = newBed.id;
        targetAdm.transferStatus = 'Transfer Completed';
        if (!Array.isArray(targetAdm.transferHistory)) targetAdm.transferHistory = [];
        targetAdm.transferHistory.unshift({
          prevWard, prevBed, newWard: newBed.ward, newBed: newBed.id,
          requestedBy: targetAdm.activeTransfer.requestedBy,
          coordinatedBy: s.adminProfile.name,
          transferDate: window.MedoraData.dates.today,
          reason: targetAdm.activeTransfer.reason,
          status: 'Completed'
        });
        targetAdm.activeTransfer = null;
        store.addAuditLog('Transfer Handover', 'IPD / Beds', 'Completed', `Completed handover for ${admId} to ${newBedId}.`);
      }
    });
    comp.showToast(`Handover confirmed; ${newBedId} is now Occupied.`);
  }

  // =========================================================================
  // 3. DISCHARGE PLANNING & 4. BED MANAGEMENT
  // =========================================================================
  function renderDischarge(el, store, state) {
    el.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${icons.get('check')}<span>Discharge Planning & Administrative Clearance</span></div>
          <span class="text-sub">Clinical discharge clearance originates strictly from the treating physician</span>
        </div>
        <div class="table-wrapper">
          <table class="table">
            <thead>
              <tr>
                <th>Admission ID</th>
                <th>Patient</th>
                <th>Treating Doctor</th>
                <th>Clinical Discharge Status</th>
                <th>Administrative Discharge Status</th>
                <th>Billing Status</th>
                <th>Planned Discharge Date</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${state.admissions.map(a => {
                const p = store.getPatient(a.patientId);
                const doc = store.getStaff(a.doctorId);
                const canAdminDischarge = a.status === 'Active' && a.clinicalDischargeStatus === 'Cleared by Doctor';
                return `
                  <tr>
                    <td class="text-mono" style="font-size:12px;">${a.id}</td>
                    <td><strong>${p ? p.name : a.patientId}</strong></td>
                    <td>${doc ? doc.name : a.doctorId}</td>
                    <td><span class="badge ${a.clinicalDischargeStatus === 'Cleared by Doctor' ? 'badge-success' : 'badge-warning'}">${a.clinicalDischargeStatus}</span></td>
                    <td><span class="badge ${a.adminDischargeStatus === 'Completed' ? 'badge-success' : 'badge-neutral'}">${a.adminDischargeStatus}</span></td>
                    <td style="font-size:12px;">${a.billingStatus}</td>
                    <td class="text-mono" style="font-size:12px;">${a.plannedDischargeDate}</td>
                    <td style="text-align:right;">
                      ${canAdminDischarge ? `<button type="button" class="btn btn-primary btn-xs btn-admin-discharge" data-id="${a.id}">Complete Admin Discharge</button>` : `<span class="text-muted" style="font-size:11.5px;">${a.status === 'Discharged' ? 'Discharged' : 'Awaiting Doctor Clearance'}</span>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('.btn-admin-discharge').forEach(btn => {
      btn.addEventListener('click', () => {
        const admId = btn.getAttribute('data-id');
        store.update(s => {
          const adm = s.admissions.find(x => x.id === admId);
          if (adm && adm.clinicalDischargeStatus === 'Cleared by Doctor') {
            adm.adminDischargeStatus = 'Completed';
            adm.status = 'Discharged';
            adm.actualDischargeDate = window.MedoraData.dates.today;
            const bed = s.beds.find(b => b.id === adm.bedId);
            if (bed) { bed.status = 'Available'; bed.patientId = null; bed.admissionId = null; }
            store.addAuditLog('Administrative Discharge', 'IPD / Beds', 'Completed', `Completed administrative discharge for ${admId} and released bed ${adm.bedId}.`);
          }
        });
        comp.showToast('Administrative discharge completed and bed released.');
      });
    });
  }

  function renderBeds(el, store, state) {
    const total = state.beds.length;
    const occupied = state.beds.filter(b => b.status === 'Occupied').length;
    const available = state.beds.filter(b => b.status === 'Available').length;
    const reserved = state.beds.filter(b => b.status === 'Reserved').length;
    const maintenance = state.beds.filter(b => b.status === 'Maintenance').length;
    const wards = ['All', ...new Set(state.beds.map(b => b.ward))];

    const filtered = state.beds.filter(b => {
      const mw = bedWardFilter === 'All' || b.ward === bedWardFilter;
      const ms = bedStatusFilter === 'All' || b.status === bedStatusFilter;
      return mw && ms;
    });

    el.innerHTML = `
      <div class="card" style="padding:10px 14px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <div style="display:flex; gap:14px; flex-wrap:wrap; font-size:12.5px;">
          <span><strong>Total Beds:</strong> ${total}</span>
          <span><strong>Occupied:</strong> ${occupied}</span>
          <span style="color:var(--mint-text);"><strong>Available:</strong> ${available}</span>
          <span style="color:var(--warning-text);"><strong>Reserved:</strong> ${reserved}</span>
          <span style="color:var(--critical-text);"><strong>Maintenance:</strong> ${maintenance}</span>
        </div>
        <div style="display:flex; gap:8px;">
          <select class="form-control" id="bed-ward-filter" style="height:32px; font-size:12px;">
            ${wards.map(w => `<option value="${w}" ${bedWardFilter === w ? 'selected' : ''}>${w === 'All' ? 'All Wards' : w}</option>`).join('')}
          </select>
          <select class="form-control" id="bed-status-filter" style="height:32px; font-size:12px;">
            <option value="All" ${bedStatusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
            <option value="Available" ${bedStatusFilter === 'Available' ? 'selected' : ''}>Available</option>
            <option value="Occupied" ${bedStatusFilter === 'Occupied' ? 'selected' : ''}>Occupied</option>
            <option value="Reserved" ${bedStatusFilter === 'Reserved' ? 'selected' : ''}>Reserved</option>
            <option value="Maintenance" ${bedStatusFilter === 'Maintenance' ? 'selected' : ''}>Maintenance</option>
          </select>
        </div>
      </div>

      <div class="bed-grid">
        ${filtered.map(b => {
          const pat = b.patientId ? store.getPatient(b.patientId) : null;
          const res = (state.bedReservations || []).find(r => r.bedId === b.id && r.status === 'Active');
          return `
            <div class="bed-card ${b.status.toLowerCase()}">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong class="text-mono" style="font-size:12.5px;">${b.id}</strong>
                <span class="badge ${b.status === 'Available' ? 'badge-success' : (b.status === 'Reserved' ? 'badge-warning' : (b.status === 'Maintenance' ? 'badge-critical' : 'badge-neutral'))}">${b.status}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary);">${b.ward} • ${b.room} (${b.type})</div>
              <div style="font-size:12px;">Rate: <strong>${comp.formatCurrency(b.dailyRate)}/day</strong></div>
              <div style="font-size:12px;">
                ${b.status === 'Occupied' && pat ? `Occupant: <strong>${pat.name}</strong>` : (b.status === 'Reserved' ? `Reserved For: <strong>${pat ? pat.name : (res ? res.patientId : 'Assigned Patient')}</strong>${res ? `<div style="font-size:11px; color:var(--text-secondary);">Exp: ${res.validUntil}</div>` : ''}` : '<span class="text-muted">No occupant</span>')}
              </div>
              ${b.status === 'Available' ? `<button type="button" class="btn btn-secondary btn-sm btn-reserve-bed" data-id="${b.id}" style="margin-top:4px;">Reserve Bed</button>` : ''}
              ${b.status === 'Reserved' ? `<button type="button" class="btn btn-secondary btn-sm btn-release-bed" data-id="${b.id}" style="margin-top:4px;">Release Reservation</button>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('bed-ward-filter')?.addEventListener('change', (e) => { bedWardFilter = e.target.value; renderBeds(el, store, store.getState()); });
    document.getElementById('bed-status-filter')?.addEventListener('change', (e) => { bedStatusFilter = e.target.value; renderBeds(el, store, store.getState()); });

    el.querySelectorAll('.btn-reserve-bed').forEach(btn => {
      btn.addEventListener('click', () => openReserveBedModal(store, state, btn.getAttribute('data-id')));
    });

    el.querySelectorAll('.btn-release-bed').forEach(btn => {
      btn.addEventListener('click', () => openReleaseReservationModal(store, state, btn.getAttribute('data-id')));
    });
  }

  function openReserveBedModal(store, state, bedId) {
    const bed = state.beds.find(b => b.id === bedId);
    if (!bed) return;
    const today = window.MedoraData.dates.today;
    const tomorrow = window.MedoraData.dates.tomorrow;

    comp.openModal({
      title: `Reserve Bed — ${bed.id}`,
      width: '560px',
      bodyHtml: `
        <div class="split-grid-3" style="padding:10px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; font-size:12px; margin-bottom:12px;">
          <div><strong>Bed:</strong> <span class="text-mono">${bed.id}</span></div>
          <div><strong>Ward / Room:</strong> ${bed.ward} • ${bed.room}</div>
          <div><strong>Rate:</strong> ${comp.formatCurrency(bed.dailyRate)}/day</div>
        </div>
        <form id="form-reserve-bed">
          <div class="form-group">
            <label class="form-label">Reserve For Patient <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'rb-pat',
              value: state.patients[0]?.id || '',
              placeholder: 'Select patient...',
              searchPlaceholder: 'Search patient name or MRN...',
              options: state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, searchText: `${p.name} ${p.mrn}` }))
            })}
          </div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Expected Admission Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="rb-date" value="${today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Reservation Valid Until <span class="required">*</span></label>
              <input type="date" class="form-control" id="rb-until" value="${tomorrow}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Expected Arrival Time</label>
              <input type="time" class="form-control" id="rb-time" value="14:00" />
            </div>
            <div class="form-group">
              <label class="form-label">Reservation Reason <span class="required">*</span></label>
              <input type="text" class="form-control" id="rb-reason" placeholder="e.g. Post-op recovery hold" required />
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:12px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Reservation</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        document.getElementById('form-reserve-bed').addEventListener('submit', (e) => {
          e.preventDefault();
          const patId = document.getElementById('rb-pat').value;
          const validUntil = document.getElementById('rb-until').value;
          const reason = document.getElementById('rb-reason').value.trim();
          const resRef = 'RES-' + Math.floor(1000 + Math.random() * 8999);
          comp.closeModal();
          store.update(s => {
            const b = s.beds.find(x => x.id === bedId);
            if (b && b.status === 'Available') {
              b.status = 'Reserved';
              b.patientId = patId;
              s.bedReservations.unshift({
                id: resRef, bedId, patientId: patId,
                expectedDate: document.getElementById('rb-date').value,
                validUntil, reason, status: 'Active',
                reservedBy: s.adminProfile.name
              });
              store.addAuditLog('Bed Reservation', 'IPD / Beds', 'Reserved', `Reserved bed ${bedId} (${resRef}) for ${patId}.`);
            }
          });
          comp.showToast(`Bed ${bedId} reserved (${resRef}).`);
        });
      }
    });
  }

  function openReleaseReservationModal(store, state, bedId) {
    const bed = state.beds.find(b => b.id === bedId);
    const pat = bed && bed.patientId ? store.getPatient(bed.patientId) : null;
    comp.openModal({
      title: `Release Bed Reservation — ${bedId}`,
      width: '460px',
      bodyHtml: `
        <form id="form-release-res">
          <div style="font-size:12.5px; margin-bottom:10px;">
            Reserved Patient: <strong>${pat ? pat.name : (bed?.patientId || 'Assigned Patient')}</strong>
          </div>
          <div class="form-group">
            <label class="form-label">Release Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="rel-reason" placeholder="e.g. Admission cancelled / Patient transferred" required />
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-danger btn-sm">Release Reservation</button>
          </div>
        </form>
      `,
      onMount: () => {
        document.getElementById('form-release-res').addEventListener('submit', (e) => {
          e.preventDefault();
          const reason = document.getElementById('rel-reason').value.trim();
          comp.closeModal();
          store.update(s => {
            const b = s.beds.find(x => x.id === bedId);
            if (b && b.status === 'Reserved') {
              b.status = 'Available';
              b.patientId = null;
              const res = s.bedReservations.find(r => r.bedId === bedId && r.status === 'Active');
              if (res) { res.status = 'Released'; res.releaseReason = reason; }
              store.addAuditLog('Bed Reservation Released', 'IPD / Beds', 'Released', `Released reservation for ${bedId}. Reason: ${reason}`);
            }
          });
          comp.showToast(`Reservation released; ${bedId} is now Available.`);
        });
      }
    });
  }

  // =========================================================================
  // 5. ADMIT PATIENT (IPD) MODAL (680px, + Register Patient First)
  // =========================================================================
  function openAdmitModal(store, state) {
    const freeBeds = state.beds.filter(b => b.status === 'Available');
    if (!freeBeds.length) {
      comp.showToast('No available beds for new admission.', 'warning');
      return;
    }
    const nowDt = `${window.MedoraData.dates.today}T${new Date().toTimeString().slice(0, 5)}`;
    const wards = Array.from(new Set(freeBeds.map(b => b.ward)));

    comp.openModal({
      title: 'Admit Patient (IPD)',
      width: '680px',
      bodyHtml: `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#FAFAFA; border:1px solid var(--border-light); border-radius:6px; margin-bottom:14px;">
          <span style="font-size:12.5px; color:var(--text-secondary);">Search an existing registered patient below. New patient?</span>
          <a href="#/patient-management/register" onclick="window.MedoraComponents.closeModal()" class="btn btn-secondary btn-xs" style="text-decoration:none;">+ Register Patient First</a>
        </div>
        <form id="form-admit">
          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin-bottom:8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Patient Information</div>
          <div class="form-group">
            <label class="form-label">Select Registered Patient <span class="required">*</span></label>
            ${comp.renderSearchableSelect({
              id: 'adm-pat',
              value: state.patients[0]?.id || '',
              placeholder: 'Search by name, phone, MRN, Medora ID...',
              searchPlaceholder: 'Search patient name, MRN, Medora ID, phone...',
              options: state.patients.map(p => ({ value: p.id, label: `${p.name} (${p.mrn})`, meta: p.medoraHealthId, searchText: `${p.name} ${p.mrn} ${p.medoraHealthId} ${p.phone || ''}` }))
            })}
          </div>

          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin:12px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Admission Information</div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Admission Type <span class="required">*</span></label>
              <select class="form-control" id="adm-type">
                <option value="Elective Admission">Elective Admission</option>
                <option value="Emergency Admission">Emergency Admission</option>
                <option value="Post-Op Transfer">Post-Op Transfer</option>
                <option value="Doctor Recommendation">Doctor Recommendation</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Admission Date & Time</label>
              <input type="datetime-local" class="form-control" id="adm-dt" value="${nowDt}" />
            </div>
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="adm-dept">
                ${state.departments.filter(d => d.status === 'Active').map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Treating Doctor <span class="required">*</span></label>
              <select class="form-control" id="adm-doc">
                ${state.staff.filter(s => s.role === 'Doctor' && s.status !== 'Suspended').map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Admission Recommendation Ref</label>
              <input type="text" class="form-control text-mono" id="adm-rec-ref" placeholder="e.g. REC-DOC-2026-01" />
            </div>
            <div class="form-group">
              <label class="form-label">Authorization Status</label>
              <input type="text" class="form-control" value="Clinically Authorized / Pending Bed" readonly />
            </div>
          </div>

          <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-muted); margin:12px 0 8px; border-bottom:1px solid var(--border-light); padding-bottom:4px;">Ward & Bed Allocation</div>
          <div class="split-grid-2">
            <div class="form-group">
              <label class="form-label">Ward Type</label>
              <select class="form-control" id="adm-ward">
                <option value="All">All Eligible Wards</option>
                ${wards.map(w => `<option value="${w}">${w}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Available Bed <span class="required">*</span></label>
              <select class="form-control" id="adm-bed" required></select>
            </div>
            <div class="form-group">
              <label class="form-label">Configured Bed Charge / Day</label>
              <input type="text" class="form-control" id="adm-rate-ro" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Administrative Notes (Optional)</label>
              <input type="text" class="form-control" id="adm-notes" placeholder="Deposit or admission coordination note" />
            </div>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.MedoraComponents.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Confirm Admission</button>
          </div>
        </form>
      `,
      onMount: (overlay) => {
        comp.bindSearchableSelects(overlay);
        const wardEl = document.getElementById('adm-ward');
        const bedEl = document.getElementById('adm-bed');
        const rateEl = document.getElementById('adm-rate-ro');

        const syncAdmBeds = () => {
          const w = wardEl.value;
          const pool = w === 'All' ? freeBeds : freeBeds.filter(b => b.ward === w);
          bedEl.innerHTML = pool.map(b => `<option value="${b.id}" data-rate="${b.dailyRate}">${b.id} — ${b.ward} (${b.room})</option>`).join('');
          const first = pool[0];
          rateEl.value = first ? comp.formatCurrency(first.dailyRate) : '';
        };
        wardEl.addEventListener('change', syncAdmBeds);
        bedEl.addEventListener('change', () => {
          const opt = bedEl.options[bedEl.selectedIndex];
          if (opt) rateEl.value = comp.formatCurrency(opt.getAttribute('data-rate'));
        });
        syncAdmBeds();

        document.getElementById('form-admit').addEventListener('submit', (e) => {
          e.preventDefault();
          const patId = document.getElementById('adm-pat').value;
          const alreadyAdmitted = state.admissions.some(a => a.patientId === patId && a.status === 'Active');
          if (alreadyAdmitted) {
            comp.showToast('Patient already has an active IPD admission. Use Ward/Bed Transfer instead.', 'error');
            return;
          }
          const docId = document.getElementById('adm-doc').value;
          const bedId = bedEl.value;
          const admId = 'ADM-' + Math.floor(9100 + Math.random() * 800);
          comp.closeModal();
          store.update(s => {
            const bed = s.beds.find(b => b.id === bedId);
            if (!bed || bed.status !== 'Available') return;
            bed.status = 'Occupied';
            bed.patientId = patId;
            bed.admissionId = admId;
            s.admissions.unshift({
              id: admId, patientId: patId,
              admissionType: document.getElementById('adm-type').value,
              admissionDate: (document.getElementById('adm-dt').value || window.MedoraData.dates.today).replace('T', ' '),
              doctorId: docId, departmentId: document.getElementById('adm-dept').value,
              ward: bed.ward, room: bed.room, bedId: bed.id, status: 'Active',
              transferStatus: 'No Active Request',
              clinicalDischargeStatus: 'Not Cleared', adminDischargeStatus: 'Inpatient Active',
              billingStatus: 'Deposit Pending', plannedDischargeDate: window.MedoraData.dates.next2Days
            });
            store.addAuditLog('IPD Admission', 'IPD / Beds', 'Created', `Admitted ${patId} to ${bedId} (${admId}).`);
          });
          comp.showToast(`Patient admitted (${admId}) and bed ${bedId} marked Occupied.`);
        });
      }
    });
  }

  return { render };
})();
