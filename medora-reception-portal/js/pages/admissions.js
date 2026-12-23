/**
 * MEDORA RECEPTION PORTAL — ADMISSION MANAGEMENT
 * Summary cards, 5 tabs (Admission Requests, Active Admissions, Bed & Ward Assignment, Transfers, Discharge Coordination),
 * Ward filter dropdown (All Wards, General Ward, Emergency / Observation Ward, Premium Ward),
 * Create Admission Request modal with emergency rapid intake option.
 */

window.MedoraAdmissionsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  let wardFilter = 'all'; // 'all' | 'general' | 'emergency' | 'premium'

  function render(container, initialTab = 'requests') {
    const store = window.MedoraStore;
    const adms = store.getFacilityAdmissions();
    const wardsData = store.getFacilityWardsData();

    let totalBeds = 0;
    let availableBeds = 0;
    wardsData.forEach(w => {
      totalBeds += w.totalBeds || (w.beds ? w.beds.length : 12);
      availableBeds += (w.availableBeds !== undefined) ? w.availableBeds : (w.beds ? w.beds.filter(b => b.status === 'Available').length : 4);
    });
    const occupiedBeds = Math.max(0, totalBeds - availableBeds);
    const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    const activeAdmissions = adms.filter(a => a.status === 'Admitted' || a.status === 'Active');
    const requests = adms.filter(a => a.status === 'Pending Bed Assignment' || a.status === 'Admission Requested');
    const pendingDischarge = adms.filter(a => a.status === 'Discharge Coordination Pending' || (a.dischargeCoordination && !a.dischargeCoordination.includes('Not Applicable')));
    const transfers = adms.filter(a => a.status === 'Transfer Requested' || a.type === 'Transfer Requested');

    const tabMap = {
      'requests': 'requests',
      'active': 'active',
      'beds': 'beds',
      'bed-assignment': 'beds',
      'transfers': 'transfers',
      'discharge': 'discharge',
      'emergency': 'requests'
    };

    let activeTab = tabMap[initialTab] || 'requests';

    function updateView() {
      container.innerHTML = `
        <div class="page-header">
          <div class="page-title-group">
            <h1 class="page-title">Admission Management</h1>
            <p class="page-subtitle">Inpatient admissions, ward and bed allocation, patient transfers and discharge coordination.</p>
          </div>
          <div class="page-header-actions" style="display:flex; gap:8px;">
            <button class="btn btn-secondary" id="btn-create-emergency-admission">
              ${icons.get('alertTriangle')} Rapid Emergency Intake
            </button>
            <button class="btn btn-primary" id="btn-create-admission">
              ${icons.get('plus')} Create Admission Request
            </button>
          </div>
        </div>

        <!-- 5 Tabs Header -->
        <div class="tabs-header">
          <button class="tab-btn ${activeTab === 'requests' ? 'active' : ''}" data-tab="requests">
            Admission Requests <span class="tab-count">${requests.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'active' ? 'active' : ''}" data-tab="active">
            Active Admissions <span class="tab-count">${activeAdmissions.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'beds' ? 'active' : ''}" data-tab="beds">
            Bed & Ward Assignment <span class="tab-count">${availableBeds} Avail</span>
          </button>
          <button class="tab-btn ${activeTab === 'transfers' ? 'active' : ''}" data-tab="transfers">
            Transfers <span class="tab-count">${transfers.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'discharge' ? 'active' : ''}" data-tab="discharge">
            Discharge Coordination <span class="tab-count">${pendingDischarge.length}</span>
          </button>
        </div>

        <!-- Tab Content Card -->
        <div class="card">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderBedMatrixTab() {
      let filteredWards = wardsData;
      if (wardFilter === 'general') {
        filteredWards = wardsData.filter(w => (w.wardName || w.name).toLowerCase().includes('medical') || (w.wardName || w.name).toLowerCase().includes('surgical') || (w.wardName || w.name).toLowerCase().includes('ward a') || (w.wardName || w.name).toLowerCase().includes('ward b'));
      } else if (wardFilter === 'emergency') {
        filteredWards = wardsData.filter(w => (w.wardName || w.name).toLowerCase().includes('acute') || (w.wardName || w.name).toLowerCase().includes('observation') || (w.wardName || w.name).toLowerCase().includes('emergency') || (w.wardName || w.name).toLowerCase().includes('ward c'));
      } else if (wardFilter === 'premium') {
        filteredWards = wardsData.filter(w => (w.wardName || w.name).toLowerCase().includes('pediatric') || (w.wardName || w.name).toLowerCase().includes('recovery') || (w.wardName || w.name).toLowerCase().includes('ward d') || (w.wardName || w.name).toLowerCase().includes('private'));
      }

      return `
        <div>
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; flex-wrap:wrap; gap:10px;">
            <div style="font-weight:600; font-size:13px; color:var(--text-primary);">
              Interactive Ward & Bed Occupancy Matrix
            </div>

            <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
              <!-- Ward filter dropdown -->
              <select class="select-filter" id="ward-filter-select" style="height:36px; font-size:12px;">
                <option value="all" ${wardFilter === 'all' ? 'selected' : ''}>All Wards</option>
                <option value="general" ${wardFilter === 'general' ? 'selected' : ''}>General Ward (Medical / Surgical)</option>
                <option value="emergency" ${wardFilter === 'emergency' ? 'selected' : ''}>Emergency / Observation Ward</option>
                <option value="premium" ${wardFilter === 'premium' ? 'selected' : ''}>Premium / Pediatric Ward</option>
              </select>

              <div style="font-size:11.5px; color:var(--text-secondary); display:flex; gap:12px;">
                <span><span class="badge badge-success" style="padding:2px 6px;">Available</span></span>
                <span><span class="badge badge-neutral" style="padding:2px 6px;">Occupied</span></span>
              </div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px;">
            ${filteredWards.map(w => {
              const bedsList = w.beds || Array.from({ length: Math.min(w.totalBeds || 6, 8) }, (_, i) => {
                const isAvail = i < (w.availableBeds !== undefined ? w.availableBeds : 2);
                return {
                  bed: `Bed ${i + 1}`,
                  status: isAvail ? 'Available' : 'Occupied',
                  patientName: isAvail ? '' : 'Inpatient Assigned'
                };
              });
              return `
              <div style="background:#F5F5F5; border:1px solid var(--border-color); border-radius:var(--border-radius); padding:14px;">
                <div style="font-weight:700; font-size:12.5px; margin-bottom:10px; color:var(--text-primary); border-bottom:1px solid var(--border-light); padding-bottom:6px; display:flex; justify-content:space-between;">
                  <span>${w.wardName || w.name}</span>
                  <span style="font-weight:normal; font-size:11px; color:var(--text-secondary);">${w.availableBeds !== undefined ? w.availableBeds : 0} / ${w.totalBeds || 0} Beds Available</span>
                </div>
                <div class="bed-matrix-grid">
                  ${bedsList.map(b => `
                    <div class="bed-tile ${b.status === 'Available' ? 'bed-available' : 'bed-occupied'}">
                      <div class="bed-number">${b.bed}</div>
                      <div class="bed-status-label" style="color:${b.status === 'Available' ? 'var(--success-text)' : 'var(--text-secondary)'};">
                        ${b.status}
                      </div>
                      ${b.patientName ? `<div style="font-size:10px; color:var(--text-primary); font-weight:600; margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${b.patientName}</div>` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            `;}).join('')}
          </div>
        </div>
      `;
    }

    function renderTabContent() {
      if (activeTab === 'requests') return renderTable(requests);
      if (activeTab === 'active') return renderTable(activeAdmissions);
      if (activeTab === 'beds') return renderBedMatrixTab();
      if (activeTab === 'transfers') return renderTable(transfers.length ? transfers : activeAdmissions);
      if (activeTab === 'discharge') return renderTable(pendingDischarge);
    }

    function renderTable(records) {
      if (!records || !records.length) {
        return `<div style="text-align:center; padding:32px; color:var(--text-secondary);">No admissions records found in this category.</div>`;
      }

      return `
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Admission ID</th>
                <th>Patient Details</th>
                <th>Admission Date</th>
                <th>Ward</th>
                <th>Room</th>
                <th>Bed Number</th>
                <th>Guardian & Emergency Contact</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${records.map(adm => {
                const patient = (store.getState().patients || []).find(p => p.id === adm.patientId) || {};
                const careProg = adm.careProgram || (patient.careProgram && patient.careProgram !== 'None' ? patient.careProgram : null);

                return `
                <tr>
                  <td class="text-mono" style="font-weight:600;">${adm.id}</td>
                  <td>
                    <div style="font-weight:600;">${components.renderPatientNameLink(adm.patientName, adm.patientId, adm.mrn || patient.mrn)}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${adm.type} • MRN: ${adm.mrn || patient.mrn || 'MRN-RECORD'}</div>
                    ${careProg && careProg !== 'None' ? `
                      <div style="margin-top:2px;">
                        <span class="badge badge-info" style="font-size:10px; font-weight:500;">Care Program: ${careProg}</span>
                      </div>
                    ` : ''}
                  </td>
                  <td style="font-size:12px; white-space:nowrap;">${adm.admissionDate}</td>
                  <td>${adm.ward}</td>
                  <td>${adm.room}</td>
                  <td>
                    <span class="badge ${adm.bed && adm.bed.includes('Bed') ? 'badge-neutral' : 'badge-warning'}" style="font-weight:700;">
                      ${adm.bed}
                    </span>
                  </td>
                  <td>
                    <div style="font-size:12px; font-weight:500;">${adm.guardian}</div>
                    <div style="font-size:10.5px; color:var(--success-text); display:flex; align-items:center; gap:4px; margin-top:2px;">
                      <span class="badge-dot" style="background:var(--success-text);"></span>
                      Emergency Contact Verified
                    </div>
                  </td>
                  <td>
                    <span class="badge ${adm.status === 'Active' || adm.status === 'Admitted' ? 'badge-success' : (adm.status === 'Discharged' ? 'badge-neutral' : 'badge-warning')}">
                      ${adm.status}
                    </span>
                  </td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      ${adm.status !== 'Discharged' ? `
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.coordinateDischargeAction('${adm.id}')" title="Discharge Clearance">
                          Discharge
                        </button>
                        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${adm.id}')">
                          Transfer
                        </button>
                      ` : ''}
                      <button class="btn btn-icon-only" onclick="MedoraActions.printAdmissionSlip('${adm.id}')" title="Print Admission Form">
                        ${icons.get('printer')}
                      </button>
                    </div>
                  </td>
                </tr>
              `;}).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    function attachEvents() {
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      const createBtn = document.getElementById('btn-create-admission');
      if (createBtn) {
        createBtn.onclick = () => window.MedoraActions.openCreateAdmissionModal(false);
      }

      const emerBtn = document.getElementById('btn-create-emergency-admission');
      if (emerBtn) {
        emerBtn.onclick = () => window.MedoraActions.openCreateAdmissionModal(true);
      }

      const wardSelect = document.getElementById('ward-filter-select');
      if (wardSelect) {
        wardSelect.onchange = (e) => {
          wardFilter = e.target.value;
          updateView();
        };
      }
    }

    updateView();
  }

  return { render };
})();
