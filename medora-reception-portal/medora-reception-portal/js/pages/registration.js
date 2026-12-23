/**
 * MEDORA RECEPTION PORTAL — PATIENT REGISTRATION WORKSPACE
 * Complete registration hub with summary metrics, filterable table,
 * multi-section registration modal, duplicate comparison check,
 * Ghana Card simulation, and printable registration slips.
 */

window.MedoraRegistrationPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();

    const totalPatients = patients.length;
    const today = '2026-11-20';
    const newToday = patients.filter(p => p.regDate && p.regDate.startsWith(today)).length;
    const pendingVerification = patients.filter(p => p.identityStatus === 'Pending Verification' || p.identityStatus === 'Flagged Duplicate').length;
    const anonymousRegs = patients.filter(p => p.regType === 'Anonymous').length;

    let currentFilterType = 'All';
    let currentFilterStatus = 'All';
    let searchQuery = '';

    function filterRecords() {
      return patients.filter(p => {
        const matchesSearch = !searchQuery || 
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.mrn.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.healthId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.phone.includes(searchQuery);

        const matchesType = currentFilterType === 'All' || p.regType === currentFilterType;
        const matchesStatus = currentFilterStatus === 'All' || p.identityStatus === currentFilterStatus;

        return matchesSearch && matchesType && matchesStatus;
      });
    }

    function updateTable() {
      const filtered = filterRecords();
      const tbody = document.getElementById('registration-table-body');
      if (tbody) {
        tbody.innerHTML = renderPatientRows(filtered);
      }
      const countLabel = document.getElementById('reg-count-label');
      if (countLabel) {
        countLabel.textContent = `Showing ${filtered.length} of ${patients.length} patients`;
      }
    }

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Patient Registration</h1>
          <p class="page-subtitle">Centralized patient intake, identity authentication and registration records.</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" id="btn-register-new-patient">
            ${icons.get('plus')} Register New Patient
          </button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">Total Registered Patients</span>
            <div class="stat-icon-wrapper">${icons.get('registration')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${totalPatients}</span>
            <span class="stat-meta">Facility Master Index</span>
          </div>
        </div>

        <div class="stat-card success-stat">
          <div class="stat-top">
            <span class="stat-label">New Registrations Today</span>
            <div class="stat-icon-wrapper">${icons.get('check')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${newToday}</span>
            <span class="stat-meta">Created on 20-Nov-2026</span>
          </div>
        </div>

        <div class="stat-card warning-stat">
          <div class="stat-top">
            <span class="stat-label">Pending Verification</span>
            <div class="stat-icon-wrapper">${icons.get('identity')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${pendingVerification}</span>
            <span class="stat-meta">Requires Ghana Card / Bio ID</span>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-top">
            <span class="stat-label">Anonymous Registrations</span>
            <div class="stat-icon-wrapper">${icons.get('user')}</div>
          </div>
          <div class="stat-bottom">
            <span class="stat-value">${anonymousRegs}</span>
            <span class="stat-meta">Convertible to full record</span>
          </div>
        </div>
      </div>

      <!-- Table Section -->
      <div class="card">
        <div class="filter-bar">
          <div class="filter-left">
            <div class="search-box">
              ${icons.get('search')}
              <input type="text" 
                     class="form-control" 
                     id="reg-search-input" 
                     placeholder="Search by name, MRN, Health ID or phone..." />
            </div>

            <select class="select-filter" id="filter-reg-type">
              <option value="All">All Registration Types</option>
              <option value="Standard">Standard Registration</option>
              <option value="No Phone">No Phone Registration</option>
              <option value="Anonymous">Anonymous Registration</option>
            </select>

            <select class="select-filter" id="filter-identity-status">
              <option value="All">All Verification Statuses</option>
              <option value="Verified">Verified</option>
              <option value="Pending Verification">Pending Verification</option>
              <option value="Flagged Duplicate">Flagged Duplicate</option>
            </select>
          </div>

          <div class="filter-right">
            <span style="font-size:12px; color:var(--text-secondary);" id="reg-count-label">
              Showing ${patients.length} of ${patients.length} patients
            </span>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>MRN</th>
                <th>MEDORA Health ID</th>
                <th>Age / Gender</th>
                <th>Contact Number</th>
                <th>Registration Type</th>
                <th>Identity Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="registration-table-body">
              ${renderPatientRows(patients)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderPatientRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-secondary);">No patient registration records found matching the filter criteria.</td></tr>`;
      }

      return records.map(p => {
        const isVerified = p.identityStatus === 'Verified';
        const isDuplicate = p.identityStatus === 'Flagged Duplicate';
        const statusBadgeClass = isVerified ? 'badge-success' : (isDuplicate ? 'badge-critical' : 'badge-warning');

        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                ${components.renderAvatar(p.name, 34)}
                <div>
                  <div style="font-weight:600; font-size:13px;">${components.renderPatientNameLink(p.name, p.id, p.mrn)}</div>
                  <div style="font-size:11px; color:var(--text-secondary);">${p.regDate || 'Registered'}</div>
                </div>
              </div>
            </td>
            <td class="text-mono" style="font-weight:600; color:var(--text-primary); font-size:12px;">${p.mrn}</td>
            <td class="text-mono" style="font-size:12px; color:#777777;">${p.healthId}</td>
            <td>${p.age} yrs • ${p.gender}</td>
            <td style="font-size:12px;">${p.phone}</td>
            <td>
              <span class="badge badge-neutral">${p.regType}</span>
            </td>
            <td>
              <span class="badge ${statusBadgeClass}">
                <span class="badge-dot"></span>
                ${p.identityStatus}
              </span>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end;">
                ${p.regType === 'Anonymous' ? `
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConvertAnonymousModal('${p.id}')" title="Convert Anonymous to Full Registration">
                    ${icons.get('check')} Convert
                  </button>
                ` : ''}
                <a href="#patient-profile?id=${p.id}" class="btn btn-secondary btn-sm" title="View Reception Profile">
                  ${icons.get('eye')} Profile
                </a>
                <button class="btn btn-icon-only" onclick="MedoraActions.openEditPatientModal('${p.id}')" title="Edit Demographic Info">
                  ${icons.get('settings')}
                </button>
                <button class="btn btn-icon-only" onclick="MedoraActions.printRegistrationSlip('${p.id}')" title="Print Registration Slip">
                  ${icons.get('printer')}
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Attach local search and filter events
    const searchInput = document.getElementById('reg-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTable();
      };
    }

    const typeFilter = document.getElementById('filter-reg-type');
    if (typeFilter) {
      typeFilter.onchange = (e) => {
        currentFilterType = e.target.value;
        updateTable();
      };
    }

    const statusFilter = document.getElementById('filter-identity-status');
    if (statusFilter) {
      statusFilter.onchange = (e) => {
        currentFilterStatus = e.target.value;
        updateTable();
      };
    }

    const newBtn = document.getElementById('btn-register-new-patient');
    if (newBtn) {
      newBtn.onclick = () => window.MedoraActions.openRegisterPatientModal();
    }
  }

  return { render };
})();
