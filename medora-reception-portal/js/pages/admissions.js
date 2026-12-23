/**
 * MEDORA RECEPTION PORTAL — ADMISSIONS & BED MANAGEMENT
 * Consolidated 4-tab layout with connected Doctor Portal coordination workflows:
 * 1. Admissions (Doctor Admission Requests + Active/Historical Admissions + Emergency Admission)
 * 2. Bed Availability (Summary cards, ward categories, 5 bed statuses, read-only admin daily rates)
 * 3. Patient Transfers (Doctor Transfer Requests + Authorized Administrative Transfers + Transfer History)
 * 4. Discharge (4-state Discharge Management: Pending Doctor Approval, Discharge Approved, Administrative Processing, Discharged)
 */

window.MedoraAdmissionsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let wardCategoryFilter = 'all';
  let admissionStatusFilter = 'all';
  let dischargeStatusFilter = 'all';

  function render(container, initialTab = 'admissions') {
    const store = window.MedoraStore;
    const adms = store.getFacilityAdmissions ? store.getFacilityAdmissions() : [];
    const admissionRequests = store.getFacilityAdmissionRequests ? store.getFacilityAdmissionRequests() : [];
    const transferRequests = store.getFacilityTransferRequests ? store.getFacilityTransferRequests() : [];
    const wardsData = store.getFacilityWardsData ? store.getFacilityWardsData() : [];

    // Compute live bed stats across all wards
    let totalBeds = 0;
    let availableBeds = 0;
    let occupiedBeds = 0;
    let unavailableBeds = 0;
    wardsData.forEach(w => {
      const beds = w.beds || [];
      totalBeds += beds.length;
      availableBeds += beds.filter(b => b.status === 'Available').length;
      occupiedBeds += beds.filter(b => b.status === 'Occupied').length;
      unavailableBeds += beds.filter(b => ['Reserved', 'Cleaning', 'Maintenance'].includes(b.status)).length;
    });

    const pendingAdmReqs = admissionRequests.filter(r => r.status === 'Pending');
    const pendingTrfReqs = transferRequests.filter(r => r.status === 'Pending');
    const activeAdmissions = adms.filter(a => (store.getCanonicalDischargeStatus ? store.getCanonicalDischargeStatus(a) : a.status) !== 'Discharged');
    const allTransfers = [];
    adms.forEach(a => {
      (a.transferHistory || []).forEach(t => {
        allTransfers.push({ ...t, admissionId: a.id, patientId: a.patientId, patientName: a.patientName, mrn: a.mrn });
      });
    });

    const tabMap = {
      'admissions': 'admissions',
      'requests': 'admissions',
      'active': 'admissions',
      'emergency': 'admissions',
      'beds': 'beds',
      'bed-assignment': 'beds',
      'bed-availability': 'beds',
      'transfers': 'transfers',
      'discharge': 'discharge'
    };

    let activeTab = tabMap[initialTab] || 'admissions';

    function getDischargeStatus(adm) {
      return store.getCanonicalDischargeStatus ? store.getCanonicalDischargeStatus(adm) : (adm.dischargeStatus || 'Pending Doctor Approval');
    }

    function renderDischargeStatusBadge(ds) {
      if (ds === 'Discharged') return `<span class="badge badge-neutral">Discharged</span>`;
      if (ds === 'Administrative Processing') return `<span class="badge badge-warning"><span class="badge-dot"></span>Administrative Processing</span>`;
      if (ds === 'Discharge Approved') return `<span class="badge badge-success"><span class="badge-dot"></span>Discharge Approved</span>`;
      return `<span class="badge badge-neutral">Pending Doctor Approval</span>`;
    }

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Admissions &amp; Beds</h1>
            <p class="page-subtitle">Doctor admission requests, inpatient bed availability, patient transfers, and authorized discharge coordination at St. Jude Medical Center.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-secondary" id="btn-create-emergency-admission">
              ${icons.get('alertTriangle')} Emergency Admission
            </button>
            <button class="btn btn-primary" id="btn-create-admission">
              ${icons.get('plus')} Add Admission
            </button>
          </div>
        </div>

        <!-- 4 Consolidated Tabs (Existing Structure Preserved) -->
        <div class="tabs-header" id="admissions-tabs-header">
          <button class="tab-btn ${activeTab === 'admissions' ? 'active' : ''}" data-tab="admissions">
            Admissions <span class="tab-count">${adms.length + pendingAdmReqs.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'beds' ? 'active' : ''}" data-tab="beds">
            Bed Availability <span class="tab-count">${availableBeds} Avail</span>
          </button>
          <button class="tab-btn ${activeTab === 'transfers' ? 'active' : ''}" data-tab="transfers">
            Patient Transfers <span class="tab-count">${pendingTrfReqs.length} Pending</span>
          </button>
          <button class="tab-btn ${activeTab === 'discharge' ? 'active' : ''}" data-tab="discharge">
            Discharge <span class="tab-count">${adms.length}</span>
          </button>
        </div>

        <div id="admissions-tab-content">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderTabContent() {
      if (activeTab === 'admissions') return renderAdmissionsTab();
      if (activeTab === 'beds') return renderBedAvailabilityTab();
      if (activeTab === 'transfers') return renderTransfersTab();
      if (activeTab === 'discharge') return renderDischargeTab();
      return renderAdmissionsTab();
    }

    // ==========================================
    // TAB 1: ADMISSIONS (Doctor Admission Requests + Admissions Register)
    // ==========================================
    function renderAdmissionsTab() {
      const filteredAdms = adms.filter(a => {
        const ds = getDischargeStatus(a);
        if (admissionStatusFilter === 'all') return true;
        if (admissionStatusFilter === 'active') return ds !== 'Discharged';
        if (admissionStatusFilter === 'Discharged') return ds === 'Discharged';
        return ds === admissionStatusFilter;
      });

      return `
        <!-- 1. Doctor-Recommended Admission Requests -->
        <div class="card" style="margin-bottom:18px;">
          <div class="card-header" style="flex-wrap:wrap; gap:10px;">
            <div>
              <div class="card-title">
                ${icons.get('appointments')}
                <span>Admission Requests from Doctors (${pendingAdmReqs.length} Pending / ${admissionRequests.length} Total)</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                Demonstration records aligned with the Doctor Portal shared admission schema. Process pending requests to assign a ward, room, and bed.
              </div>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Request ID</th>
                  <th>Patient</th>
                  <th>Requesting Doctor</th>
                  <th>Admission Type</th>
                  <th>Clinical Reason for Admission</th>
                  <th>Recommended Ward / Dept</th>
                  <th>Expected Stay</th>
                  <th>Request Date &amp; Time</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${admissionRequests.length === 0 ? `
                  <tr><td colspan="10" style="text-align:center; padding:24px; color:var(--text-secondary);">No doctor admission requests logged.</td></tr>
                ` : admissionRequests.map(req => {
                  const isPending = req.status === 'Pending';
                  const isEmer = (req.admissionType || '').toLowerCase().includes('emergency');
                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:700;">
                        ${req.id}
                        ${req.linkedAdmissionId ? `<div style="font-size:10.5px; color:var(--text-secondary);">&rarr; ${req.linkedAdmissionId}</div>` : ''}
                      </td>
                      <td>
                        <div style="font-weight:600;">${components.renderPatientNameLink(req.patientName, req.patientId, req.mrn)}</div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${req.hospitalPatientId || req.mrn}${req.medoraId ? ' · ' + req.medoraId : ''}</div>
                      </td>
                      <td>
                        <div style="font-weight:500; font-size:12.5px;">${req.requestingDoctorName}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${req.department}</div>
                      </td>
                      <td><span class="badge ${isEmer ? 'badge-critical' : 'badge-neutral'}">${req.admissionType}</span></td>
                      <td style="font-size:12px; max-width:220px;">${req.clinicalReason}</td>
                      <td style="font-size:12px;">
                        <div style="font-weight:500;">${req.recommendedWard}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${req.recommendedWardCategory || req.department}</div>
                      </td>
                      <td style="font-size:12px; white-space:nowrap;">${req.expectedDuration}</td>
                      <td style="font-size:11.5px; white-space:nowrap; color:var(--text-secondary);">${req.requestDateTime}</td>
                      <td>
                        <span class="badge ${isPending ? 'badge-warning' : 'badge-success'}">
                          <span class="badge-dot"></span>${req.status}
                        </span>
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          <a href="#patient-profile?id=${req.patientId}" class="btn btn-secondary btn-sm">View Details</a>
                          ${isPending ? `
                            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessAdmissionRequestModal('${req.id}')">
                              Process Admission
                            </button>
                          ` : `
                            <span class="badge badge-neutral" style="font-size:11px;">Admitted (${req.assignedBed || 'Assigned'})</span>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 2. Facility Admissions Register -->
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:10px;">
            <div class="card-title">
              ${icons.get('admissions')}
              <span>Facility Admissions Register (${filteredAdms.length})</span>
            </div>
            <div style="display:flex; gap:10px; align-items:center;">
              <select class="select-filter" id="adm-status-filter" style="height:34px; font-size:12px;">
                <option value="all" ${admissionStatusFilter === 'all' ? 'selected' : ''}>All Admissions (${adms.length})</option>
                <option value="active" ${admissionStatusFilter === 'active' ? 'selected' : ''}>Active Inpatients (${activeAdmissions.length})</option>
                <option value="Discharge Approved" ${admissionStatusFilter === 'Discharge Approved' ? 'selected' : ''}>Discharge Approved</option>
                <option value="Administrative Processing" ${admissionStatusFilter === 'Administrative Processing' ? 'selected' : ''}>Administrative Processing</option>
                <option value="Discharged" ${admissionStatusFilter === 'Discharged' ? 'selected' : ''}>Discharged</option>
              </select>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Admission ID</th>
                  <th>Patient / Temp ID</th>
                  <th>Type</th>
                  <th>Assigned Doctor</th>
                  <th>Ward, Room &amp; Bed</th>
                  <th>Admission Date</th>
                  <th>Expected Stay</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredAdms.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No admissions found matching the selected filter.</td></tr>
                ` : filteredAdms.map(adm => {
                  const isEmer = (adm.type || '').toLowerCase().includes('emergency');
                  const ds = getDischargeStatus(adm);
                  const statusBadge = ds === 'Discharged'
                    ? `<span class="badge badge-neutral">Discharged</span>`
                    : (ds === 'Administrative Processing'
                      ? `<span class="badge badge-warning"><span class="badge-dot"></span>Administrative Processing</span>`
                      : (ds === 'Discharge Approved'
                        ? `<span class="badge badge-success"><span class="badge-dot"></span>Discharge Approved</span>`
                        : `<span class="badge badge-success"><span class="badge-dot"></span>Admitted</span>`));

                  return `
                    <tr>
                      <td class="text-mono" style="font-weight:700;">
                        ${adm.id}
                        ${adm.admissionRequestId ? `<div style="font-size:10px; color:var(--text-secondary);">Req: ${adm.admissionRequestId}</div>` : ''}
                      </td>
                      <td>
                        <div style="font-weight:600; display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                          ${components.renderPatientNameLink(adm.patientName, adm.patientId, adm.mrn)}
                          ${adm.isTemporary ? `<span class="badge badge-critical" style="font-size:10px;">Temporary ID</span>` : ''}
                        </div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${adm.hospitalPatientId || adm.mrn}${adm.medoraId ? ' · ' + adm.medoraId : ''}</div>
                      </td>
                      <td><span class="badge ${isEmer ? 'badge-critical' : 'badge-neutral'}">${adm.type || 'Planned'}</span></td>
                      <td>
                        <div style="font-weight:500; font-size:12.5px;">${adm.doctorName || 'Attending Physician'}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${adm.department || 'General Medicine'}</div>
                      </td>
                      <td>
                        <div style="font-weight:600; font-size:12.5px;">${adm.ward}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${adm.room || ''} · <strong class="text-mono">${adm.bed}</strong></div>
                      </td>
                      <td style="font-size:12px; white-space:nowrap;">${adm.admissionDate}</td>
                      <td style="font-size:12px;">${adm.expectedDuration || '2–3 Days'}</td>
                      <td>${statusBadge}</td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          <a href="#patient-profile?id=${adm.patientId}" class="btn btn-secondary btn-sm">View Details</a>
                          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">Bill</button>
                          ${ds !== 'Discharged' ? `
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${adm.id}')">Transfer</button>
                          ` : ''}
                          ${ds === 'Discharge Approved' || ds === 'Administrative Processing' ? `
                            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessDischargeModal('${adm.id}')">
                              ${ds === 'Administrative Processing' ? 'Continue Discharge' : 'Process Discharge'}
                            </button>
                          ` : ''}
                          <button class="btn btn-icon-only" onclick="MedoraActions.printAdmissionSlip('${adm.id}')" title="Print Admission Form">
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
    // TAB 2: BED AVAILABILITY OVERVIEW (Preserved)
    // ==========================================
    function renderBedAvailabilityTab() {
      const categories = [...new Set(wardsData.map(w => w.category || 'General Ward'))];
      const filteredWards = wardCategoryFilter === 'all'
        ? wardsData
        : wardsData.filter(w => (w.category || 'General Ward') === wardCategoryFilter);

      function bedStatusBadge(status) {
        if (status === 'Available') return `<span class="badge badge-success"><span class="badge-dot"></span>Available</span>`;
        if (status === 'Occupied') return `<span class="badge badge-critical"><span class="badge-dot"></span>Occupied</span>`;
        if (status === 'Reserved') return `<span class="badge badge-neutral">Reserved</span>`;
        if (status === 'Cleaning') return `<span class="badge badge-warning">Cleaning</span>`;
        if (status === 'Maintenance') return `<span class="badge badge-neutral">Maintenance</span>`;
        return `<span class="badge badge-neutral">${status}</span>`;
      }

      return `
        <div class="stats-grid" style="margin-bottom:18px;">
          <div class="stat-card">
            <div class="stat-top"><span class="stat-label">Total Beds</span><div class="stat-icon-wrapper">${icons.get('admissions')}</div></div>
            <div class="stat-bottom"><span class="stat-value">${totalBeds}</span><span class="stat-meta">Across ${wardsData.length} wards</span></div>
          </div>
          <div class="stat-card success-stat">
            <div class="stat-top"><span class="stat-label">Available Beds</span><div class="stat-icon-wrapper">${icons.get('check')}</div></div>
            <div class="stat-bottom"><span class="stat-value">${availableBeds}</span><span class="stat-meta">Ready for allocation</span></div>
          </div>
          <div class="stat-card alert-stat">
            <div class="stat-top"><span class="stat-label">Occupied Beds</span><div class="stat-icon-wrapper">${icons.get('user')}</div></div>
            <div class="stat-bottom"><span class="stat-value">${occupiedBeds}</span><span class="stat-meta">Assigned to inpatients</span></div>
          </div>
          <div class="stat-card warning-stat">
            <div class="stat-top"><span class="stat-label">Unavailable Beds</span><div class="stat-icon-wrapper">${icons.get('clock')}</div></div>
            <div class="stat-bottom"><span class="stat-value">${unavailableBeds}</span><span class="stat-meta">Reserved / Cleaning / Maint.</span></div>
          </div>
        </div>

        <div class="card" style="margin-bottom:16px; padding:12px 16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div style="font-size:12px; color:#444444;">
              <strong>Daily Bed Rates (Read-Only):</strong> Configured by the Facility Administrator. Only <strong>Available</strong> beds can be allocated to prevent double allocation.
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <label style="font-size:12px; color:var(--text-secondary);">Ward / Category:</label>
              <select class="select-filter" id="bed-category-filter" style="height:34px; font-size:12px;">
                <option value="all" ${wardCategoryFilter === 'all' ? 'selected' : ''}>All Ward Categories</option>
                ${categories.map(cat => `<option value="${cat}" ${wardCategoryFilter === cat ? 'selected' : ''}>${cat}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:16px;">
          ${filteredWards.map(w => {
            const beds = w.beds || [];
            const avail = beds.filter(b => b.status === 'Available').length;
            const rate = parseFloat(w.dailyRate) || 180.00;
            const safeWard = (w.wardName || w.name).replace(/'/g, "\\'");

            return `
              <div class="card" style="margin-bottom:0;">
                <div class="card-header" style="flex-wrap:wrap; gap:8px;">
                  <div>
                    <div class="card-title">${w.wardName || w.name}</div>
                    <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                      Category: <strong>${w.category || 'General Ward'}</strong> · ${w.floor || ''} · Charge Nurse: ${w.headNurse || 'Nursing Station'}
                    </div>
                  </div>
                  <div style="display:flex; align-items:center; gap:8px;">
                    <span class="badge badge-neutral">Daily Rate: GHS ${rate.toFixed(2)} / day</span>
                    <span class="badge badge-success">${avail} / ${beds.length} Available</span>
                  </div>
                </div>

                <div class="table-responsive">
                  <table class="table">
                    <thead>
                      <tr>
                        <th>Bed Number</th>
                        <th>Ward / Room</th>
                        <th>Bed Category</th>
                        <th>Occupancy Status</th>
                        <th>Assigned Patient</th>
                        <th>Daily Rate (Read-Only)</th>
                        <th style="text-align:right;">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${beds.map(b => {
                        const bRate = parseFloat(b.dailyRate) || rate;
                        const safeBed = b.bed.replace(/'/g, "\\'");
                        const preVal = `${w.wardName || w.name}|${b.room || 'Room 1'}|${b.bed}`.replace(/'/g, "\\'");

                        return `
                          <tr>
                            <td class="text-mono" style="font-weight:700;">${b.bed}</td>
                            <td style="font-size:12px;">${b.room || 'Room'} · ${w.wardName || w.name}</td>
                            <td><span class="badge badge-neutral">${b.category || w.category}</span></td>
                            <td>${bedStatusBadge(b.status)}</td>
                            <td style="font-size:12.5px;">
                              ${b.status === 'Occupied' && b.patientName
                                ? `<strong>${components.renderPatientNameLink(b.patientName, b.patientId || '', '')}</strong>${b.admissionId ? ` <span class="text-mono" style="font-size:11px; color:var(--text-secondary);">(${b.admissionId})</span>` : ''}`
                                : `<span style="color:var(--text-muted);">${b.notes || '—'}</span>`}
                            </td>
                            <td class="text-mono" style="font-weight:600; color:#333333;">GHS ${bRate.toFixed(2)}</td>
                            <td style="text-align:right; white-space:nowrap;">
                              <div class="table-actions" style="justify-content:flex-end;">
                                ${b.status === 'Available' ? `
                                  <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateAdmissionModal(false, null, '${preVal}')">Allocate Bed</button>
                                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateBedStatusAction('${safeWard}', '${safeBed}', 'Maintenance')">Maintenance</button>
                                ` : ''}
                                ${b.status === 'Cleaning' || b.status === 'Maintenance' || b.status === 'Reserved' ? `
                                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.updateBedStatusAction('${safeWard}', '${safeBed}', 'Available')">Mark Available</button>
                                ` : ''}
                                ${b.status === 'Occupied' && b.admissionId ? `
                                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${b.admissionId}')">Transfer</button>
                                ` : ''}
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
          }).join('')}
        </div>
      `;
    }

    // ==========================================
    // TAB 3: PATIENT TRANSFERS (Doctor Transfer Requests + Admin Transfers + History)
    // ==========================================
    function renderTransfersTab() {
      return `
        <!-- 1. Doctor-Submitted Patient Transfer Requests -->
        <div class="card" style="margin-bottom:18px;">
          <div class="card-header" style="flex-wrap:wrap; gap:10px;">
            <div>
              <div class="card-title">
                ${icons.get('arrowRight')}
                <span>Patient Transfer Requests from Doctors (${pendingTrfReqs.length} Pending / ${transferRequests.length} Total)</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                Process doctor-recommended ward/room transfers by allocating an eligible available destination bed. Original Admission ID and billing occupancy history are preserved.
              </div>
            </div>
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient &amp; Admission</th>
                  <th>Current Ward / Room / Bed</th>
                  <th>Recommended Destination</th>
                  <th>Transfer Reason</th>
                  <th>Requesting Doctor</th>
                  <th>Request Date &amp; Time</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${transferRequests.length === 0 ? `
                  <tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-secondary);">No doctor transfer requests submitted.</td></tr>
                ` : transferRequests.map(req => {
                  const isPending = req.status === 'Pending';
                  return `
                    <tr>
                      <td>
                        <div style="font-weight:600;">${components.renderPatientNameLink(req.patientName, req.patientId, req.mrn)}</div>
                        <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${req.admissionId} · ${req.id}</div>
                      </td>
                      <td style="font-size:12px;">
                        <div style="font-weight:500;">${req.currentWard}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${req.currentRoom} · <strong class="text-mono">${req.currentBed}</strong></div>
                      </td>
                      <td style="font-size:12px;">
                        <div style="font-weight:600;">${req.recommendedDestinationWard}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${req.recommendedDepartment || req.recommendedDestinationCategory}</div>
                      </td>
                      <td style="font-size:12px; max-width:210px;">${req.transferReason}</td>
                      <td style="font-size:12px;">${req.requestingDoctorName}</td>
                      <td style="font-size:11.5px; white-space:nowrap; color:var(--text-secondary);">${req.requestDateTime}</td>
                      <td>
                        <span class="badge ${isPending ? 'badge-warning' : 'badge-success'}">
                          <span class="badge-dot"></span>${req.status}
                        </span>
                        ${req.destinationBed ? `<div class="text-mono" style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">&rarr; ${req.destinationBed}</div>` : ''}
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          <a href="#patient-profile?id=${req.patientId}" class="btn btn-secondary btn-sm">View Details</a>
                          ${isPending ? `
                            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessTransferRequestModal('${req.id}')">
                              Process Transfer
                            </button>
                          ` : `
                            <span class="badge badge-neutral" style="font-size:11px;">Completed</span>
                          `}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 2. Authorized Administrative Transfers for Active Inpatients -->
        <div class="card" style="margin-bottom:18px;">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('admissions')}
              <span>Active Inpatients — Administrative Bed Transfer (${activeAdmissions.length})</span>
            </div>
            <span style="font-size:12px; color:var(--text-secondary);">Direct administrative ward/bed reassignment</span>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Admission ID</th>
                  <th>Patient</th>
                  <th>Current Ward &amp; Category</th>
                  <th>Current Room / Bed</th>
                  <th>Assigned Doctor</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${activeAdmissions.length === 0 ? `
                  <tr><td colspan="6" style="text-align:center; padding:24px; color:var(--text-secondary);">No active inpatients available for transfer.</td></tr>
                ` : activeAdmissions.map(adm => `
                  <tr>
                    <td class="text-mono" style="font-weight:700;">${adm.id}</td>
                    <td>
                      <div style="font-weight:600;">${components.renderPatientNameLink(adm.patientName, adm.patientId, adm.mrn)}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${adm.hospitalPatientId || adm.mrn}</div>
                    </td>
                    <td>
                      <div>${adm.ward}</div>
                      <span class="badge badge-neutral" style="font-size:10.5px;">${adm.wardCategory || 'General Ward'}</span>
                    </td>
                    <td style="font-size:12px;">${adm.room || 'Room'} · <strong class="text-mono">${adm.bed}</strong></td>
                    <td>${adm.doctorName || 'Attending Physician'}</td>
                    <td style="text-align:right;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${adm.id}')">
                        ${icons.get('arrowRight')} Record Transfer
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3. Recorded Transfer History -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">
              ${icons.get('clock')}
              <span>Recorded Ward &amp; Room Transfer History (${allTransfers.length})</span>
            </div>
          </div>
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Transfer ID</th>
                  <th>Date &amp; Time</th>
                  <th>Patient / Admission</th>
                  <th>From Ward &amp; Bed</th>
                  <th>To Ward &amp; Bed</th>
                  <th>Reason</th>
                  <th>Recorded By</th>
                </tr>
              </thead>
              <tbody>
                ${allTransfers.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No patient transfers recorded yet.</td></tr>
                ` : allTransfers.map(t => `
                  <tr>
                    <td class="text-mono" style="font-weight:600;">
                      ${t.id}
                      ${t.transferRequestId ? `<div style="font-size:10px; color:var(--text-secondary);">Req: ${t.transferRequestId}</div>` : ''}
                    </td>
                    <td style="font-size:12px; white-space:nowrap;">${t.date}</td>
                    <td>
                      <div style="font-weight:600;">${t.patientName}</div>
                      <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${t.admissionId}</div>
                    </td>
                    <td style="font-size:12px;">${t.fromWard} (<strong class="text-mono">${t.fromBed}</strong>)</td>
                    <td style="font-size:12px;">${t.toWard} (<strong class="text-mono">${t.toBed}</strong>)</td>
                    <td style="font-size:12px;">${t.reason}</td>
                    <td style="font-size:11.5px; color:var(--text-secondary);">${t.recordedBy || 'Reception'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // ==========================================
    // TAB 4: DISCHARGE MANAGEMENT (4 Required Statuses + Exact Status-Based Actions)
    // ==========================================
    function renderDischargeTab() {
      const filtered = adms.filter(a => {
        const ds = getDischargeStatus(a);
        if (dischargeStatusFilter === 'all') return true;
        return ds === dischargeStatusFilter;
      });

      const pendingCount = adms.filter(a => getDischargeStatus(a) === 'Pending Doctor Approval').length;
      const approvedCount = adms.filter(a => getDischargeStatus(a) === 'Discharge Approved').length;
      const processingCount = adms.filter(a => getDischargeStatus(a) === 'Administrative Processing').length;
      const dischargedCount = adms.filter(a => getDischargeStatus(a) === 'Discharged').length;

      return `
        <div class="card">
          <div class="card-header" style="flex-wrap:wrap; gap:10px;">
            <div>
              <div class="card-title">
                ${icons.get('check')}
                <span>Inpatient Discharge Management (${filtered.length})</span>
              </div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
                Pending Doctor Approval: <strong>${pendingCount}</strong> · Discharge Approved: <strong>${approvedCount}</strong> · Administrative Processing: <strong>${processingCount}</strong> · Discharged: <strong>${dischargedCount}</strong>
              </div>
            </div>

            <div style="display:flex; gap:8px; align-items:center;">
              <label style="font-size:12px; color:var(--text-secondary);">Discharge Status:</label>
              <select class="select-filter" id="discharge-status-filter" style="height:34px; font-size:12px;">
                <option value="all" ${dischargeStatusFilter === 'all' ? 'selected' : ''}>All Discharge Statuses (${adms.length})</option>
                <option value="Pending Doctor Approval" ${dischargeStatusFilter === 'Pending Doctor Approval' ? 'selected' : ''}>Pending Doctor Approval (${pendingCount})</option>
                <option value="Discharge Approved" ${dischargeStatusFilter === 'Discharge Approved' ? 'selected' : ''}>Discharge Approved (${approvedCount})</option>
                <option value="Administrative Processing" ${dischargeStatusFilter === 'Administrative Processing' ? 'selected' : ''}>Administrative Processing (${processingCount})</option>
                <option value="Discharged" ${dischargeStatusFilter === 'Discharged' ? 'selected' : ''}>Discharged (${dischargedCount})</option>
              </select>
            </div>
          </div>

          <div style="padding:10px 16px; background:#F5F5F5; border-bottom:1px solid #DDDDDD; font-size:12px; color:#444444;">
            <strong>Clinical Discharge Governance:</strong> Receptionists cannot approve clinical discharge on behalf of the doctor. Administrative discharge processing and billing clearance proceed only after the attending doctor's clinical discharge approval is recorded.
          </div>

          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>Patient ID</th>
                  <th>Admission ID</th>
                  <th>Assigned Doctor</th>
                  <th>Ward / Room</th>
                  <th>Bed Number</th>
                  <th>Admission Date</th>
                  <th>Discharge Approval Date</th>
                  <th>Discharge Status</th>
                  <th>Billing Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="11" style="text-align:center; padding:32px; color:var(--text-secondary);">No inpatient discharge records match the selected status filter.</td></tr>
                ` : filtered.map(adm => {
                  const ds = getDischargeStatus(adm);
                  const bill = store.calculateAdmissionBill ? store.calculateAdmissionBill(adm.id) : null;
                  const billStatus = bill ? bill.paymentStatus : 'Unpaid';
                  const billBadgeClass = billStatus === 'Paid' ? 'badge-success' : (billStatus === 'Partially Paid' ? 'badge-warning' : 'badge-critical');

                  let actionsHtml = `<a href="#patient-profile?id=${adm.patientId}" class="btn btn-secondary btn-sm">View Details</a>`;
                  if (ds === 'Discharge Approved') {
                    actionsHtml += `
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessDischargeModal('${adm.id}')">
                        Process Discharge
                      </button>
                    `;
                  } else if (ds === 'Administrative Processing') {
                    actionsHtml += `
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">
                        View Final Bill
                      </button>
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessDischargeModal('${adm.id}')">
                        Continue Discharge
                      </button>
                    `;
                  } else if (ds === 'Discharged') {
                    actionsHtml += `
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDischargeSummaryModal('${adm.id}')">
                        View Discharge Summary
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${adm.id}')">
                        View Final Invoice
                      </button>
                    `;
                  }

                  return `
                    <tr>
                      <td style="font-weight:600;">${components.renderPatientNameLink(adm.patientName, adm.patientId, adm.mrn)}</td>
                      <td class="text-mono" style="font-size:11.5px;">${adm.hospitalPatientId || adm.mrn}</td>
                      <td class="text-mono" style="font-weight:700;">${adm.id}</td>
                      <td style="font-size:12px;">${adm.doctorName}</td>
                      <td style="font-size:12px;">
                        <div>${adm.ward}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${adm.room || 'Room'}</div>
                      </td>
                      <td class="text-mono" style="font-weight:700;">${adm.bed}</td>
                      <td style="font-size:11.5px; white-space:nowrap;">${adm.admissionDate}</td>
                      <td style="font-size:11.5px; white-space:nowrap;">
                        ${adm.dischargeAuthorizedAt ? `<div>${adm.dischargeAuthorizedAt}</div><div style="font-size:10.5px; color:var(--text-secondary);">${adm.dischargeAuthorizedBy || adm.doctorName}</div>` : '<span style="color:var(--text-muted);">Awaiting Doctor</span>'}
                      </td>
                      <td>${renderDischargeStatusBadge(ds)}</td>
                      <td>
                        <span class="badge ${billBadgeClass}">${billStatus}</span>
                        ${bill ? `<div class="text-mono" style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">Bal: GHS ${bill.outstandingBalance.toFixed(2)}</div>` : ''}
                      </td>
                      <td style="text-align:right; white-space:nowrap;">
                        <div class="table-actions" style="justify-content:flex-end;">
                          ${actionsHtml}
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

    function attachEvents() {
      container.querySelectorAll('#admissions-tabs-header .tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      const createBtn = document.getElementById('btn-create-admission');
      if (createBtn) createBtn.onclick = () => window.MedoraActions.openCreateAdmissionModal(false);

      const emerBtn = document.getElementById('btn-create-emergency-admission');
      if (emerBtn) emerBtn.onclick = () => window.MedoraActions.openCreateAdmissionModal(true);

      const statusSel = document.getElementById('adm-status-filter');
      if (statusSel) {
        statusSel.onchange = (e) => {
          admissionStatusFilter = e.target.value;
          updateView();
        };
      }

      const catSel = document.getElementById('bed-category-filter');
      if (catSel) {
        catSel.onchange = (e) => {
          wardCategoryFilter = e.target.value;
          updateView();
        };
      }

      const disSel = document.getElementById('discharge-status-filter');
      if (disSel) {
        disSel.onchange = (e) => {
          dischargeStatusFilter = e.target.value;
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
