/**
 * MEDORA RECEPTION PORTAL — PATIENT SEARCH & DIRECTORY LIST
 * Dedicated patient lookup by Name, MRN, Health ID, Mobile, National ID, DOB, or Status.
 * Supports contextual filters (All, Verified, Pending Verification, Care Program).
 */

window.MedoraSearchPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container, initialFilter = null) {
    const store = window.MedoraStore;
    const patients = store.getFacilityPatients();
    const appts = store.getFacilityAppointments();
    const carePrograms = store.getFacilityCarePrograms ? store.getFacilityCarePrograms() : [];

    let query = '';
    let searchCriteria = 'all'; // 'all' | 'name' | 'mrn' | 'healthId' | 'phone' | 'nationalId'
    let statusFilter = initialFilter === 'pending-id' ? 'pending-id' : 'all'; // 'all' | 'verified' | 'pending-id' | 'care-program'

    function searchPatients() {
      const q = query.trim().toLowerCase();

      return patients.filter(p => {
        // Status filter
        if (statusFilter === 'verified' && p.identityStatus !== 'Verified') return false;
        if (statusFilter === 'pending-id' && p.identityStatus === 'Verified') return false;
        if (statusFilter === 'care-program') {
          const isEnrolled = carePrograms.some(c => c.patientId === p.id || c.patientName === p.name);
          if (!isEnrolled && !p.careProgramEnrolled) return false;
        }

        if (!q) return true;

        if (searchCriteria === 'name') return p.name.toLowerCase().includes(q);
        if (searchCriteria === 'mrn') return p.mrn.toLowerCase().includes(q);
        if (searchCriteria === 'healthId') return (p.healthId || '').toLowerCase().includes(q);
        if (searchCriteria === 'phone') return (p.phone || '').includes(q);
        if (searchCriteria === 'nationalId') return (p.ghanaCardId || '').toLowerCase().includes(q);
        if (searchCriteria === 'dob') return (p.dob || '').includes(q);
        if (searchCriteria === 'appointment') return appts.some(a => a.patientId === p.id && a.id.toLowerCase().includes(q));

        // 'all': matches across any field including appointment ID
        const matchAppointment = appts.some(a => a.patientId === p.id && a.id.toLowerCase().includes(q));

        return (
          p.name.toLowerCase().includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          (p.healthId && p.healthId.toLowerCase().includes(q)) ||
          (p.phone && p.phone.includes(q)) ||
          (p.ghanaCardId && p.ghanaCardId.toLowerCase().includes(q)) ||
          (p.dob && p.dob.includes(q)) ||
          matchAppointment
        );
      });
    }

    function updateView() {
      const results = searchPatients();
      const tbody = document.getElementById('search-results-tbody');
      if (tbody) {
        tbody.innerHTML = renderResultsRows(results);
      }
      const countLabel = document.getElementById('search-count-label');
      if (countLabel) {
        countLabel.textContent = `${results.length} patient${results.length === 1 ? '' : 's'} displayed`;
      }
    }

    const html = `
      <div class="card" style="margin-bottom: 20px;">
        <div style="display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
          <div style="flex:1; min-width:280px; position:relative;">
            <div style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#666666;">
              ${icons.get('search')}
            </div>
            <input type="text" 
                   class="form-control" 
                   id="patient-search-input" 
                   style="height:40px; padding-left:36px; font-size:13px;" 
                   placeholder="Search by MRN, Name, Mobile Number, National ID, Date of Birth, or Appointment #..." 
                   value="${query}" />
          </div>

          <select class="select-filter" id="search-criteria-select" style="height:40px; font-size:13px;">
            <option value="all" ${searchCriteria === 'all' ? 'selected' : ''}>Search All Identifiers</option>
            <option value="mrn" ${searchCriteria === 'mrn' ? 'selected' : ''}>MRN (Medical Record #)</option>
            <option value="name" ${searchCriteria === 'name' ? 'selected' : ''}>Patient Full Name</option>
            <option value="phone" ${searchCriteria === 'phone' ? 'selected' : ''}>Mobile Phone Number</option>
            <option value="nationalId" ${searchCriteria === 'nationalId' ? 'selected' : ''}>National ID / Ghana Card</option>
            <option value="dob" ${searchCriteria === 'dob' ? 'selected' : ''}>Date of Birth (YYYY-MM-DD)</option>
            <option value="appointment" ${searchCriteria === 'appointment' ? 'selected' : ''}>Appointment Number (e.g. APT-101)</option>
            <option value="healthId" ${searchCriteria === 'healthId' ? 'selected' : ''}>MEDORA Health ID</option>
          </select>

          <select class="select-filter" id="search-status-filter" style="height:40px; font-size:13px;">
            <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>All Patients</option>
            <option value="verified" ${statusFilter === 'verified' ? 'selected' : ''}>Verified Identity</option>
            <option value="pending-id" ${statusFilter === 'pending-id' ? 'selected' : ''}>Pending ID Verification</option>
            <option value="care-program" ${statusFilter === 'care-program' ? 'selected' : ''}>Care Program Enrolled</option>
          </select>

          <button class="btn btn-secondary" id="search-clear-btn" style="height:40px;">
            Clear
          </button>
        </div>

        <div style="display:flex; align-items:center; gap:8px; margin-top:12px; font-size:11.5px; color:#666666; flex-wrap:wrap;">
          <span>Quick Lookups:</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="Samuel Mensah" style="color:#111111; text-decoration:underline;">Samuel Mensah (Name)</a>
          <span>•</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="MRN-101" style="color:#111111; text-decoration:underline;">MRN-101</a>
          <span>•</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="+233 24 555 0192" style="color:#111111; text-decoration:underline;">Mobile (+233 24 555 0192)</a>
          <span>•</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="GHA-892104712-4" style="color:#111111; text-decoration:underline;">Ghana Card (GHA-892104712-4)</a>
          <span>•</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="1984-05-12" style="color:#111111; text-decoration:underline;">DOB (1984-05-12)</a>
          <span>•</span>
          <a href="javascript:void(0)" class="quick-filter-link" data-q="APT-101" style="color:#111111; text-decoration:underline;">Appointment (APT-101)</a>
        </div>
      </div>

      <!-- Results Table -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">
            ${icons.get('registration')}
            <span>Patient Master Index</span>
          </div>
          <span style="font-size:12px; color:#666666;" id="search-count-label">
            ${patients.length} patients displayed
          </span>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Registration Date</th>
                <th>Contact Info</th>
                <th>Upcoming Appointment</th>
                <th>Identity Status</th>
                <th>Consent</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="search-results-tbody">
              ${renderResultsRows(searchPatients())}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderResultsRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:32px; color:#666666;">No patients found matching the selected search or filter criteria.</td></tr>`;
      }

      return records.map(p => {
        const patientAppts = appts.filter(a => a.patientId === p.id && a.status !== 'Cancelled');
        const nextAppt = patientAppts.length ? `<span class="text-mono" style="font-weight:600;">${patientAppts[0].id}</span> • ${patientAppts[0].date} (${patientAppts[0].time})` : 'None Scheduled';

        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                ${components.renderAvatar(p.name, 36)}
                <div>
                  <div style="font-weight:600; font-size:13.5px; color:#111111;">${components.renderPatientNameLink(p.name, p.id, p.mrn)}</div>
                  <div class="text-mono" style="font-size:11px; color:#555555;">
                    ${p.mrn} • ${p.healthId || 'MID-PENDING'}
                  </div>
                  <div style="font-size:11px; color:#777777;">
                    DOB: ${p.dob || 'N/A'} (${p.age || 30}y, ${p.gender || 'Not specified'})
                  </div>
                </div>
              </div>
            </td>
            <td style="font-size:12px; color:#555555;">${p.regDate || '2026-01-15'}</td>
            <td>
              <div style="font-weight:500; font-size:12.5px;">${p.phone || 'No Phone'}</div>
              <div style="font-size:11px; color:#777777;">${p.address || p.email || 'Accra Central'}</div>
            </td>
            <td>
              <span style="font-size:12px; font-weight:500; color:#111111;">${nextAppt}</span>
            </td>
            <td>
              <span class="badge ${p.identityStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
                <span class="badge-dot"></span>
                ${p.identityStatus || 'Pending Verification'}
              </span>
            </td>
            <td>
              <span class="badge ${p.consentSigned || p.consentStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
                ${p.consentSigned || p.consentStatus === 'Verified' ? 'Consent Signed' : 'Pending Consent'}
              </span>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end;">
                ${p.regType === 'Anonymous' || p.anonymous ? `
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConvertAnonymousModal('${p.id}')" title="Convert Anonymous to Full Registration">
                    ${icons.get('check')} Convert
                  </button>
                ` : ''}
                <a href="#patient-profile?id=${p.id}" class="btn btn-secondary btn-sm" title="View Administrative Profile">
                  ${icons.get('eye')} View
                </a>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openEditPatientModal('${p.id}')" title="Edit Demographic Info">
                  Edit
                </button>
                <button class="btn btn-icon-only" onclick="MedoraActions.printRegistrationSlip('${p.id}')" title="Print Official Registration Slip">
                  ${icons.get('printer')}
                </button>
                <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookForPatient('${p.id}')" title="Book Appointment">
                  ${icons.get('plus')} Book
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Search events
    const input = document.getElementById('patient-search-input');
    if (input) {
      input.oninput = (e) => {
        query = e.target.value;
        updateView();
      };
    }

    const criteriaSelect = document.getElementById('search-criteria-select');
    if (criteriaSelect) {
      criteriaSelect.onchange = (e) => {
        searchCriteria = e.target.value;
        updateView();
      };
    }

    const statusSelect = document.getElementById('search-status-filter');
    if (statusSelect) {
      statusSelect.onchange = (e) => {
        statusFilter = e.target.value;
        updateView();
      };
    }

    const clearBtn = document.getElementById('search-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => {
        query = '';
        if (input) input.value = '';
        if (statusSelect) statusSelect.value = 'all';
        statusFilter = 'all';
        updateView();
      };
    }

    // Quick filter chips
    document.querySelectorAll('.quick-filter-link').forEach(link => {
      link.onclick = (e) => {
        const q = e.target.getAttribute('data-q');
        query = q;
        if (input) input.value = q;
        updateView();
      };
    });
  }

  return { render };
})();
