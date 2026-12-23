/**
 * MEDORA RECEPTION PORTAL — LABORATORY COORDINATION (REC-P1-017)
 * Front-desk screen to book a lab appointment and print the lab request form.
 * Capabilities:
 * 1. Book Laboratory Appointment (Facility phlebotomy collection token)
 * 2. Print Laboratory Request Form (Official lab intake & collection form)
 * 3. View Laboratory Appointment Status (Multi-step diagnostic tracking pipeline)
 * 4. Home Collection Appointment (Mobile phlebotomist dispatch with home address & phone)
 * Strict access control: reception staff cannot view laboratory results, clinical interpretations, or abnormal diagnostic values.
 */

window.MedoraLaboratoryPage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function render(container) {
    const store = window.MedoraStore;
    const labs = (store && store.getFacilityLabAppointments) ? store.getFacilityLabAppointments() : [];

    const todayCount = labs.length;
    const scheduled = labs.filter(l => l.status === 'Scheduled').length;
    const pending = labs.filter(l => l.status === 'Pending Collection' || l.status === 'Processing').length;
    const completed = labs.filter(l => l.status === 'Completed' || l.status === 'Sample Collected' || l.status === 'Ready for Physician Review').length;

    let selectedType = 'All';
    let selectedStatus = 'All';
    let searchQuery = '';

    function getFilteredLabs() {
      return labs.filter(l => {
        const colType = l.collectionType || '';
        const isHome = colType.toLowerCase().includes('home') || l.isHomeCollection;
        const matchesType = selectedType === 'All' ||
          (selectedType === 'Home' && isHome) ||
          (selectedType === 'Facility' && !isHome);

        const st = l.status || 'Scheduled';
        const matchesStatus = selectedStatus === 'All' || st.toLowerCase() === selectedStatus.toLowerCase();

        const pName = l.patientName || '';
        const bId = l.bookingId || l.id || '';
        const rRef = l.requestRef || l.authRequestRef || '';
        const matchesSearch = !searchQuery ||
          pName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          bId.toLowerCase().includes(searchQuery.toLowerCase()) ||
          rRef.toLowerCase().includes(searchQuery.toLowerCase());

        return matchesType && matchesStatus && matchesSearch;
      });
    }

    function updateTable() {
      const filtered = getFilteredLabs();
      const tbody = document.getElementById('labs-table-tbody');
      if (tbody) {
        tbody.innerHTML = renderLabRows(filtered);
      }
    }

    const html = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Laboratory Coordination</h1>
          <p class="page-subtitle">Coordinate facility phlebotomy appointments, home specimen collection and laboratory request forms.</p>
        </div>
        <div class="page-header-actions" style="display:flex; gap:8px;">
          <button class="btn btn-secondary" id="btn-book-home-lab">
            ${icons.get('plus')} Home Collection Appointment
          </button>
          <button class="btn btn-primary" id="btn-book-lab">
            ${icons.get('plus')} Book Laboratory Appointment
          </button>
        </div>
      </div>

      <!-- Confidentiality Mask Notice -->
      <div style="background:#EEEEEE; border:1px solid #DDDDDD; border-radius:var(--border-radius); padding:10px 14px; margin-bottom:18px; font-size:12px; color:#555555; display:flex; align-items:center; gap:10px;">
        ${icons.get('shieldCheck')}
        <span><strong>DIAGNOSTIC PRIVACY ENFORCED:</strong> Reception staff do not have access to laboratory results, clinical interpretations, or abnormal diagnostic values. Diagnostic records are masked and restricted to authorized clinical pathology personnel.</span>
      </div>

      <!-- Table Card -->
      <div class="card">
        <div class="filter-bar" style="margin-bottom:14px;">
          <div class="filter-left" style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <div class="search-box">
              ${icons.get('search')}
              <input type="text" class="form-control" id="lab-search-input" placeholder="Search by patient, booking ID, or request ref..." />
            </div>

            <select class="select-filter" id="lab-type-filter">
              <option value="All">All Collection Types</option>
              <option value="Facility">Facility Phlebotomy</option>
              <option value="Home">Home Collection Appointment</option>
            </select>

            <select class="select-filter" id="lab-status-filter">
              <option value="All">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Pending Collection">Pending Collection</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Patient Name</th>
                <th>Request Reference</th>
                <th>Appointment Date & Time</th>
                <th>Collection Type</th>
                <th>Location / Address</th>
                <th>Appointment Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody id="labs-table-tbody">
              ${renderLabRows(labs)}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    function renderLabRows(records) {
      if (!records || !records.length) {
        return `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--text-secondary);">No laboratory bookings found matching criteria.</td></tr>`;
      }

      return records.map(l => {
        const bookingId = l.bookingId || l.id || 'LAB-REQ';
        const patientName = l.patientName || 'Unknown Patient';
        const mrn = l.mrn || 'MRN-RECORD';
        const requestRef = l.requestRef || l.authRequestRef || 'LR-PENDING';
        const appointmentDate = l.appointmentDate || l.orderDate || 'Today';
        const collectionType = l.collectionType || l.testType || 'Phlebotomy';
        const isHome = collectionType.toLowerCase().includes('home') || l.isHomeCollection;
        const collectionLocation = l.collectionLocation || l.room || 'Phlebotomy Bay';
        const status = l.status || 'Scheduled';
        const isCompleted = status === 'Completed' || status === 'Sample Collected';
        const isPending = status === 'Pending Collection' || status === 'Processing';

        let badgeClass = 'badge-neutral';
        if (isCompleted) badgeClass = 'badge-success';
        else if (isPending) badgeClass = 'badge-warning';

        return `
          <tr>
            <td class="text-mono" style="font-weight:600;">${bookingId}</td>
            <td>
              <div style="font-weight:600;">${window.MedoraComponents.renderPatientNameLink(patientName, l.patientId, l.mrn)}</div>
              <div class="text-mono" style="font-size:11px; color:var(--text-secondary);">${mrn}</div>
            </td>
            <td class="text-mono" style="font-size:12px; color:#555555;">${requestRef}</td>
            <td style="font-size:12px; font-weight:500;">${appointmentDate}</td>
            <td>
              <span class="badge ${isHome ? 'badge-warning' : 'badge-neutral'}">
                ${isHome ? `${icons.get('clock')} Home Collection` : collectionType}
              </span>
            </td>
            <td style="font-size:12px; max-width:180px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${collectionLocation}">
              ${collectionLocation}
            </td>
            <td>
              <span class="badge ${badgeClass}">
                ${status}
              </span>
            </td>
            <td style="text-align:right;">
              <div class="table-actions" style="justify-content:flex-end; display:flex; gap:6px;">
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openLabStatusModal('${bookingId}')" title="View Laboratory Appointment Status">
                  ${icons.get('clock')} Status
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.printLabSlip('${bookingId}')" title="Print Laboratory Request Form">
                  ${icons.get('printer')} Request Form
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewLabDetailsModal('${bookingId}')" title="View Administrative Details">
                  Details
                </button>
                <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openRescheduleLabModal('${bookingId}')" title="Reschedule Appointment">
                  Reschedule
                </button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const searchInput = document.getElementById('lab-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchQuery = e.target.value;
        updateTable();
      };
    }

    const typeFilter = document.getElementById('lab-type-filter');
    if (typeFilter) {
      typeFilter.onchange = (e) => {
        selectedType = e.target.value;
        updateTable();
      };
    }

    const statusFilter = document.getElementById('lab-status-filter');
    if (statusFilter) {
      statusFilter.onchange = (e) => {
        selectedStatus = e.target.value;
        updateTable();
      };
    }

    const homeBtn = document.getElementById('btn-book-home-lab');
    if (homeBtn) {
      homeBtn.onclick = () => window.MedoraActions.openBookLabModal('home');
    }

    const bookBtn = document.getElementById('btn-book-lab');
    if (bookBtn) {
      bookBtn.onclick = () => window.MedoraActions.openBookLabModal();
    }
  }

  return { render };
})();
