/**
 * MEDORA RECEPTION PORTAL — REFERRAL COORDINATION (REC-P1-016)
 * Front-desk screen to receive incoming referrals, book the referred appointment, and track referral status.
 * Capabilities:
 * 1. Receive Referral (Intake modal with external facility, referring doctor, department, document proof)
 * 2. Schedule Referred Appointment (Dedicated specialist scheduling flow linking appointment to referral)
 * 3. Print Referral Letter (Official hospital letter with referral status, seals, confidentiality notice)
 * 4. Track Referral Status (Status pipeline: Pending Scheduling, Scheduled, In Consultation, Completed, Transferred)
 * Design & Safety Note: Must always generate a PDF letter, even if the referral isn't completed digitally.
 */

window.MedoraReferralsPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const referrals = store.getFacilityReferrals();

    const incoming = referrals.length;
    const pendingScheduling = referrals.filter(r => {
      const st = (r.status || r.appointmentStatus || '').toLowerCase();
      return st.includes('pending') || st.includes('received');
    }).length;
    const scheduled = referrals.filter(r => {
      const st = (r.status || r.appointmentStatus || '').toLowerCase();
      return st.includes('scheduled');
    }).length;
    const completed = referrals.filter(r => {
      const st = (r.status || r.appointmentStatus || '').toLowerCase();
      return st.includes('completed');
    }).length;

    let selectedStatus = 'All';
    let searchQuery = '';

    function getFilteredReferrals() {
      return referrals.filter(r => {
        const apptStatus = (r.status || r.appointmentStatus || 'Received');
        const matchesStatus = selectedStatus === 'All' || 
          apptStatus.toLowerCase() === selectedStatus.toLowerCase() ||
          (selectedStatus === 'Pending Scheduling' && (apptStatus.toLowerCase().includes('pending') || apptStatus.toLowerCase().includes('received')));
        const matchesSearch = !searchQuery ||
          r.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (r.referringFacility && r.referringFacility.toLowerCase().includes(searchQuery.toLowerCase()));
        return matchesStatus && matchesSearch;
      });
    }

    function updateTable() {
      const filtered = getFilteredReferrals();
      const tbody = document.getElementById('referrals-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderReferralRows(filtered);
      }
    }

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Referral Coordination</h1>
          <p class="page-subtitle">Inbound patient referrals from network clinics, scheduling and referral letter processing.</p>
        </div>
        <div class="page-header-actions">
          <button class="btn btn-primary" id="btn-receive-referral">
            ${icons.get('plus')} Receive Referral
          </button>
        </div>
      </div>

      <!-- Main Referrals Table -->
      <div class="card">
        <div class="filter-bar" style="margin-bottom:14px;">
          <div class="filter-left" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <div class="search-box">
              ${icons.get('search')}
              <input type="text" class="form-control" id="ref-search-input" placeholder="Search by patient, referral ID, or facility..." />
            </div>

            <select class="select-filter" id="ref-status-filter">
              <option value="All">All Statuses</option>
              <option value="Pending Scheduling">Pending Scheduling</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Referral ID</th>
                <th>Patient Details</th>
                <th>Referring Facility / Doctor</th>
                <th>Target Department</th>
                <th>Received Date</th>
                <th>Pipeline Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="referrals-table-tbody">
              ${renderReferralRows(referrals)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderReferralRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No referral records currently logged for this facility.</td></tr>`;
      }

      return records.map(r => {
        const apptStatus = r.status || r.appointmentStatus || 'Received';
        const isScheduled = apptStatus.toLowerCase().includes('scheduled');
        const isCompleted = apptStatus.toLowerCase().includes('completed');
        const referringFac = r.referringFacility || 'External Clinic';
        const referringDoc = r.referringProvider || r.referringDoctor || 'Referring Physician';
        const department = r.referredDepartment || r.receivingDepartment || 'Specialty Care';
        const dateRec = r.dateReceived || r.receivedDate || 'Recent';
        const notes = r.notes || r.administrativeNotes || 'Network Referral';

        return `
          <tr>
            <td class="text-mono" style="font-weight:600;">${r.id}</td>
            <td>
              <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(r.patientName, r.patientId, r.mrn)}</div>
              <div style="font-size:11px; color:var(--text-secondary);">${notes}</div>
            </td>
            <td>
              <div style="font-weight:500;">${referringFac}</div>
              <div style="font-size:11px; color:var(--text-muted);">${referringDoc}</div>
            </td>
            <td><strong>${department}</strong></td>
            <td style="font-size:12px;">${dateRec}</td>
            <td>
              <span class="badge ${isScheduled || isCompleted ? 'badge-success' : 'badge-warning'}">
                ${apptStatus}
              </span>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end; display:flex; gap:6px;">
                ${!isScheduled && !isCompleted ? `
                  <button class="btn btn-primary btn-sm" onclick="MedoraActions.openScheduleReferralModal('${r.id}')">
                    Schedule Appt
                  </button>
                ` : `
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openScheduleReferralModal('${r.id}')">
                    Modify Slot
                  </button>
                `}
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openUpdateReferralStatusModal('${r.id}')" title="Track & Update Referral Status">
                  ${icons.get('clock')} Track
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printReferralLetter('${r.id}')" title="Print Referral Letter">
                  ${icons.get('printer')} Letter
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.downloadReferralPDF('${r.id}')" title="Download Official Referral PDF">
                  ${icons.get('download')} PDF
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const searchInput = document.getElementById('ref-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTable();
      };
    }

    const statusFilter = document.getElementById('ref-status-filter');
    if (statusFilter) {
      statusFilter.onchange = (e) => {
        selectedStatus = e.target.value;
        updateTable();
      };
    }

    const recBtn = document.getElementById('btn-receive-referral');
    if (recBtn) {
      recBtn.onclick = () => window.MedoraActions.openReceiveReferralModal();
    }
  }

  return { render };
})();
