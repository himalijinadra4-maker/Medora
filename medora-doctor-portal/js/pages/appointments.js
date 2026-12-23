/**
 * MEDORA DOCTOR PORTAL — APPOINTMENTS MANAGEMENT
 * Multi-tab scheduling workflow with encounter status, consent tracking, and acceptance/rejection controls.
 * Dedicated Consent Request Management workflow for Pending Consent Requests tab.
 */

window.AppointmentsPage = (function() {
  'use strict';

  let currentTab = 'today';
  let searchTerm = '';
  let typeFilter = 'all';
  let consentStatusFilter = 'all';

  function render(container) {
    const allAppointments = MedoraStore.getAppointments();
    const allConsentRequests = MedoraStore.getConsentRequests();
    const todayStr = new Date().toISOString().split('T')[0];

    // Counts for tabs (completed, cancelled, rejected, or past dates are excluded from Upcoming)
    const isFinished = (a) => ['Completed', 'Cancelled', 'Rejected'].includes(a.encounterStatus) || ['Completed', 'Cancelled', 'Rejected'].includes(a.consultationStatus);
    const todayCount = allAppointments.filter(a => !isFinished(a) && (a.tabCategory === 'today' || a.date === todayStr || a.checkInStatus === 'Checked-In' || a.encounterStatus === 'In Progress')).length;
    const upcomingCount = allAppointments.filter(a => !isFinished(a) && a.encounterStatus !== 'Pending' && ((a.date && a.date > todayStr) || (a.tabCategory === 'upcoming' && (!a.date || a.date >= todayStr)))).length;
    const pendingReqCount = allAppointments.filter(a => !isFinished(a) && (a.tabCategory === 'pending-requests' || a.encounterStatus === 'Pending' || a.encounterStatus === 'Pending Review' || a.checkInStatus === 'Pending')).length;
    const pendingConsentCount = allConsentRequests.length;
    const historyCount = allAppointments.filter(a => a.tabCategory === 'history' || isFinished(a)).length;

    // Filter appointments or consent requests according to active tab
    const isConsentTab = currentTab === 'pending-consent';

    let filteredAppointments = [];
    let filteredConsentRequests = [];

    if (isConsentTab) {
      filteredConsentRequests = allConsentRequests.filter(req => {
        // Search filter
        if (searchTerm) {
          const q = searchTerm.toLowerCase();
          const matchPatient = (req.patientName || '').toLowerCase().includes(q);
          const matchId = (req.patientId || '').toLowerCase().includes(q);
          const matchMrn = (req.mrn || '').toLowerCase().includes(q);
          const matchType = (req.consentType || '').toLowerCase().includes(q);
          const matchAccess = (req.requestedDataAccess || '').toLowerCase().includes(q);
          const matchReason = (req.reason || '').toLowerCase().includes(q);
          if (!matchPatient && !matchId && !matchMrn && !matchType && !matchAccess && !matchReason) {
            return false;
          }
        }

        // Consultation type filter
        if (typeFilter !== 'all') {
          if (!(req.consultationType || '').toLowerCase().includes(typeFilter.toLowerCase())) {
            return false;
          }
        }

        // Consent status filter
        if (consentStatusFilter !== 'all') {
          if (req.consentStatus !== consentStatusFilter) {
            return false;
          }
        }

        return true;
      });
    } else {
      filteredAppointments = allAppointments.filter(apt => {
        if (currentTab === 'today') {
          return !isFinished(apt) && (apt.tabCategory === 'today' || apt.date === todayStr || apt.checkInStatus === 'Checked-In' || apt.encounterStatus === 'In Progress');
        } else if (currentTab === 'upcoming') {
          return !isFinished(apt) && apt.encounterStatus !== 'Pending' && ((apt.date && apt.date > todayStr) || (apt.tabCategory === 'upcoming' && (!apt.date || apt.date >= todayStr)));
        } else if (currentTab === 'pending-requests') {
          return !isFinished(apt) && (apt.tabCategory === 'pending-requests' || apt.encounterStatus === 'Pending' || apt.encounterStatus === 'Pending Review' || apt.checkInStatus === 'Pending');
        } else if (currentTab === 'history') {
          return apt.tabCategory === 'history' || isFinished(apt);
        }
        return true;
      });

      // Apply search filter
      if (searchTerm) {
        const q = searchTerm.toLowerCase();
        filteredAppointments = filteredAppointments.filter(a => 
          (a.patientName || '').toLowerCase().includes(q) ||
          (a.patientId || '').toLowerCase().includes(q) ||
          (a.mrn || '').toLowerCase().includes(q) ||
          (a.reason || '').toLowerCase().includes(q)
        );
      }

      // Apply type filter
      if (typeFilter !== 'all') {
        filteredAppointments = filteredAppointments.filter(a => (a.type || '').toLowerCase().includes(typeFilter.toLowerCase()));
      }
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Appointments</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Consultation Schedules, Intake Check-ins, Patient Booking Requests & Consent Compliance
          </div>
        </div>
      </div>

      <!-- 5 Clean Navigation Tabs -->
      <div class="tabs-header" style="margin-bottom: 18px;">
        <button class="tab-btn ${currentTab === 'today' ? 'active' : ''}" data-tab="today">
          Today's Schedule <span class="tab-count">${todayCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'upcoming' ? 'active' : ''}" data-tab="upcoming">
          Upcoming Consultations <span class="tab-count">${upcomingCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending-requests' ? 'active' : ''}" data-tab="pending-requests">
          Pending Consultation Requests <span class="tab-count">${pendingReqCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending-consent' ? 'active' : ''}" data-tab="pending-consent">
          Pending Consent Requests <span class="tab-count">${pendingConsentCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'history' ? 'active' : ''}" data-tab="history">
          Recent History <span class="tab-count">${historyCount}</span>
        </button>
      </div>

      <!-- Search & Filters Bar -->
      <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap: 12px; flex: 1; min-width: 280px; flex-wrap: wrap;">
            <div style="position:relative; width: 100%; max-width: 360px;">
              <span style="position:absolute; left:12px; top:50%; transform:translateY(-50%); color:var(--text-muted); display:flex;">
                ${MedoraComponents.getIcon('search')}
              </span>
              <input type="text" class="form-control" id="apt-search-input" 
                     placeholder="${isConsentTab ? 'Search patient, MRN, purpose or category...' : 'Search patient, MRN, ID, reason...'}" 
                     value="${searchTerm}" style="padding-left: 36px; height: 36px;" />
            </div>

            <select class="form-control" id="apt-type-filter" style="width: 210px; height: 36px;">
              <option value="all" ${typeFilter === 'all' ? 'selected' : ''}>All Consultation Types</option>
              <option value="In-Person" ${typeFilter === 'In-Person' ? 'selected' : ''}>In-Person Consultation</option>
              <option value="${isConsentTab ? 'Teleconsultation' : 'Video'}" ${(typeFilter === 'Video' || typeFilter === 'Teleconsultation') ? 'selected' : ''}>Teleconsultation</option>
            </select>

            ${isConsentTab ? `
              <select class="form-control" id="apt-consent-status-filter" style="width: 170px; height: 36px;">
                <option value="all" ${consentStatusFilter === 'all' ? 'selected' : ''}>All Statuses</option>
                <option value="Pending" ${consentStatusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="Restricted" ${consentStatusFilter === 'Restricted' ? 'selected' : ''}>Restricted</option>
                <option value="Rejected" ${consentStatusFilter === 'Rejected' ? 'selected' : ''}>Rejected</option>
                <option value="Approved" ${consentStatusFilter === 'Approved' ? 'selected' : ''}>Approved</option>
              </select>
            ` : ''}
          </div>

          <div style="display:flex; align-items:center; gap:14px;">
            <div style="font-size: 12px; color: var(--text-secondary);">
              Showing <strong>${isConsentTab ? filteredConsentRequests.length : filteredAppointments.length}</strong> ${isConsentTab ? 'consent requests' : 'appointments'}
            </div>
            ${isConsentTab ? `
              <button class="btn btn-primary btn-sm" onclick="AppointmentsPage.openRequestAdditionalAccessModal()" style="display:flex; align-items:center; gap:6px;">
                ${MedoraComponents.getIcon('plus')} Request Additional Access
              </button>
            ` : ''}
          </div>
        </div>
      </div>

      <!-- Table Section -->
      ${isConsentTab ? renderConsentRequestsTable(filteredConsentRequests) : renderAppointmentsTable(filteredAppointments)}
    `;

    attachListeners(container);
  }

  // =========================================================================
  // DEDICATED CONSENT REQUESTS TABLE (8 Columns strictly ordered per requirement)
  // Columns:
  // 1. Request Date & Time
  // 2. Patient Name
  // 3. MRN & Identifiers
  // 4. Consultation Type
  // 5. Consent Type / Purpose
  // 6. Requested Data Access
  // 7. Consent Status
  // 8. Actions
  // (Check-in Status and Encounter Status are omitted)
  // =========================================================================
  function renderConsentRequestsTable(requests) {
    return `
      <div class="card" style="padding: 0; overflow: visible;">
        <div class="table-responsive" style="overflow: visible;">
          <table class="table consultations-table" style="width: 100%; table-layout: fixed;">
            <thead>
              <tr>
                <th style="width: 11%; white-space: nowrap; font-size: 11px; letter-spacing: 0.01em;">Request Date & Time</th>
                <th style="width: 14%; font-size: 11px; letter-spacing: 0.01em;">Patient Name</th>
                <th style="width: 10%; font-size: 11px; letter-spacing: 0.01em;">MRN & Identifiers</th>
                <th style="width: 11%; font-size: 11px; letter-spacing: 0.01em;">Consultation Type</th>
                <th style="width: 14%; font-size: 11px; letter-spacing: 0.01em;">Consent Type / Purpose</th>
                <th style="width: 15%; font-size: 11px; letter-spacing: 0.01em;">Requested Data Access</th>
                <th style="width: 11%; font-size: 11px; letter-spacing: 0.01em;">Consent Status</th>
                <th style="width: 24%; text-align: right; white-space: nowrap; font-size: 11px; letter-spacing: 0.01em;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${requests.length === 0 ? `
                <tr>
                  <td colspan="8">
                    <div style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
                      <div style="font-size: 32px; margin-bottom: 8px;">📋</div>
                      <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No consent requests found</div>
                      <div style="font-size: 12px;">There are no patient consent requests matching your active filter.</div>
                    </div>
                  </td>
                </tr>
              ` : requests.map(req => `
                <tr>
                  <!-- 1. Request Date & Time -->
                  <td class="semibold" style="font-size: 12px; white-space: nowrap;">
                    ${req.requestDate}
                  </td>

                  <!-- 2. Patient Name -->
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(req.patientName, null, 28)}
                      <div>
                        <div class="semibold hover-link" style="cursor: pointer; font-size: 13px;" onclick="MedoraRouter.navigate('patients?patientId=${req.patientId}')">
                          ${req.patientName}
                        </div>
                      </div>
                    </div>
                  </td>

                  <!-- 3. MRN & Identifiers -->
                  <td>
                    <div style="font-family: monospace; font-size: 11.5px; font-weight: 600; color: var(--text-primary);">
                      ${req.mrn || ('MRN-' + (req.patientId ? req.patientId.replace('P-', '') : '10294'))}
                    </div>
                    <div class="text-sub" style="font-size: 11px;">${req.patientId}</div>
                  </td>

                  <!-- 4. Consultation Type -->
                  <td>
                    <span class="tag-chip">${req.consultationType}</span>
                  </td>

                  <!-- 5. Consent Type / Purpose -->
                  <td>
                    <div class="semibold" style="font-size: 12.5px; line-height: 1.3;">
                      ${req.consentType}
                    </div>
                  </td>

                  <!-- 6. Requested Data Access -->
                  <td class="truncate" style="font-size: 12px; line-height: 1.3;" title="${req.requestedDataAccess}">
                    ${req.requestedDataAccess}
                  </td>

                  <!-- 7. Consent Status -->
                  <td>
                    ${MedoraComponents.renderBadge(req.consentStatus)}
                  </td>

                  <!-- 8. Actions (Status-based: Pending, Restricted, Rejected, Approved) -->
                  <td style="text-align: right; white-space: nowrap;">
                    ${renderConsentActionCell(req)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // STATUS-BASED ACTIONS CELL FOR CONSENT REQUESTS
  // - Pending: View Details (eye icon) + Send Reminder
  // - Restricted: View Permissions + Request Additional Access
  // - Rejected: View Rejection Reason + Request Again
  // - Approved: View Consent Record
  // Doctor cannot approve consent on behalf of the patient.
  // =========================================================================
  function renderConsentActionCell(req) {
    const status = req.consentStatus || 'Pending';

    if (status === 'Pending') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px; flex-wrap: nowrap;">
          <button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openConsentDetailsModal('${req.id}')" title="View Details">
            ${MedoraComponents.getIcon('eye')} Details
          </button>
          <button class="btn btn-mint btn-sm" onclick="AppointmentsPage.sendConsentReminder('${req.id}')" title="Send electronic authorization reminder to patient">
            ${MedoraComponents.getIcon('bell')} Send Reminder
          </button>
        </div>
      `;
    }

    if (status === 'Restricted') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px; flex-wrap: nowrap;">
          <button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openConsentDetailsModal('${req.id}')" title="View Patient Permissions" style="padding: 4px 6px; font-size: 11px;">
            ${MedoraComponents.getIcon('eye')} Permissions
          </button>
          <button class="btn btn-primary btn-sm" onclick="AppointmentsPage.openRequestAdditionalAccessModal('${req.patientId}', '${req.id}')" title="Request Additional Access" style="padding: 4px 6px; font-size: 11px;">
            ${MedoraComponents.getIcon('plus')} Request Access
          </button>
        </div>
      `;
    }

    if (status === 'Rejected') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px; flex-wrap: nowrap;">
          <button class="btn btn-secondary btn-sm" style="color: var(--critical);" onclick="AppointmentsPage.openRejectionReasonModal('${req.id}')" title="View Rejection Reason">
            ${MedoraComponents.getIcon('alertTriangle')} View Reason
          </button>
          <button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.requestAgain('${req.id}')" title="Re-submit request with updated clinical justification">
            ${MedoraComponents.getIcon('rotate')} Request Again
          </button>
        </div>
      `;
    }

    // Approved status
    return `
      <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px; flex-wrap: nowrap;">
        <button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openConsentDetailsModal('${req.id}')" title="View Consent Record & Permissions">
          ${MedoraComponents.getIcon('fileText')} View Record
        </button>
      </div>
    `;
  }

  // =========================================================================
  // STANDARD 9-COLUMN APPOINTMENTS TABLE (Untouched for other 4 tabs)
  // =========================================================================
  function renderAppointmentsTable(appointments) {
    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Time / Date</th>
                <th>Patient Name</th>
                <th>MRN & Identifiers</th>
                <th>Consultation Type</th>
                <th>Reason / Chief Complaint</th>
                <th>Check-in Status</th>
                <th>Encounter Status</th>
                <th>Consent Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${appointments.length === 0 ? `
                <tr>
                  <td colspan="9">
                    <div style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
                      <div style="font-size: 32px; margin-bottom: 8px;">📅</div>
                      <div style="font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px;">No appointments found</div>
                      <div style="font-size: 12px;">There are no records matching your active tab or filter.</div>
                    </div>
                  </td>
                </tr>
              ` : appointments.map(apt => `
                <tr>
                  <!-- 1. Time / Date -->
                  <td>
                    <div class="semibold" style="font-size:12.5px;">${apt.time}</div>
                    <div class="text-sub">${apt.date}</div>
                  </td>

                  <!-- 2. Patient Name -->
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(apt.patientName, null, 28)}
                      <div>
                        <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}')">${apt.patientName}</div>
                      </div>
                    </div>
                  </td>

                  <!-- 3. MRN & Identifiers -->
                  <td>
                    <div style="font-family:monospace; font-size:11.5px; font-weight:600; color:var(--text-primary);">${apt.mrn || ('MRN-' + (apt.patientId ? apt.patientId.replace('P-', '') : '10294'))}</div>
                    <div class="text-sub">${apt.patientId}</div>
                  </td>

                  <!-- 4. Consultation Type -->
                  <td>
                    <span class="tag-chip">${apt.type.replace(' Consultation', '')}</span>
                  </td>

                  <!-- 5. Reason -->
                  <td class="truncate" style="max-width:180px;" title="${apt.reason}">
                    <div style="font-size:12px; line-height:1.3;">${apt.reason}</div>
                  </td>

                  <!-- 6. Check-in Status -->
                  <td>
                    ${MedoraComponents.renderBadge(apt.checkInStatus)}
                  </td>

                  <!-- 7. Encounter Status -->
                  <td>
                    ${MedoraComponents.renderBadge(apt.encounterStatus || apt.consultationStatus || 'Scheduled')}
                  </td>

                  <!-- 8. Consent Status -->
                  <td>
                    ${MedoraComponents.renderBadge(apt.consentStatus || 'Approved')}
                  </td>

                  <!-- 9. Actions -->
                  <td style="text-align:right;">
                    <div style="display:flex; justify-content:flex-end; gap:6px;">
                      ${(apt.encounterStatus === 'Pending' || apt.encounterStatus === 'Pending Review' || apt.checkInStatus === 'Pending') ? `
                        <button class="btn btn-mint btn-sm" onclick="AppointmentsPage.acceptAppointment('${apt.id}')" title="Accept appointment request">
                          Accept
                        </button>
                        <button class="btn btn-secondary btn-sm" style="color:var(--critical);" onclick="AppointmentsPage.openRejectModal('${apt.id}')" title="Reject appointment request with mandatory reason">
                          Reject
                        </button>
                      ` : apt.encounterStatus === 'In Progress' ? `
                        <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}&tab=consultations')" title="Resume In-Progress Consultation">
                          Resume
                        </button>
                      ` : (apt.type && (apt.type.includes('Video') || apt.type.includes('Tele'))) ? `
                        <button class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('patients?tab=telemedicine&patientId=${apt.patientId}')" title="Enter Telemedicine Consultation Room">
                          ${MedoraComponents.getIcon('videoOn')} Join Teleconsultation
                        </button>
                      ` : currentTab === 'history' ? `
                        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}&tab=notes')" title="View Clinical Note">
                          View Note
                        </button>
                      ` : `
                        <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}&tab=consultations')" title="Start In-Person Consultation">
                          Start
                        </button>
                      `}
                      <button class="btn btn-secondary btn-sm" onclick="AppointmentsPage.openAppointmentDetailsModal('${apt.id}')" title="View Appointment & Consultation Billing Details">
                        Details
                      </button>
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${apt.patientId}')" title="View Patient Chart & Details">
                        ${MedoraComponents.getIcon('eye')}
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function attachListeners(container) {
    container.querySelectorAll('.tab-btn, .tab-item').forEach(btn => {
      btn.onclick = () => {
        currentTab = btn.getAttribute('data-tab');
        render(container);
      };
    });

    const searchInput = container.querySelector('#apt-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }

    const typeSelect = container.querySelector('#apt-type-filter');
    if (typeSelect) {
      typeSelect.onchange = (e) => {
        typeFilter = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }

    const consentStatusSelect = container.querySelector('#apt-consent-status-filter');
    if (consentStatusSelect) {
      consentStatusSelect.onchange = (e) => {
        consentStatusFilter = e.target.value;
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) render(currentContainer);
      };
    }
  }

  function acceptAppointment(aptId) {
    MedoraStore.acceptAppointment(aptId);
    MedoraComponents.showToast('Appointment request accepted and added to doctor schedule.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) render(currentContainer);
  }

  function openRejectModal(aptId) {
    MedoraComponents.openModal({
      title: 'Reject Consultation Request',
      bodyHtml: `
        <div style="font-size:13px; color:var(--text-secondary); margin-bottom:14px;">
          Please provide a mandatory clinical or scheduling justification for rejecting this patient's consultation request. This explanation is recorded in the permanent institutional audit trail and sent to patient scheduling.
        </div>
        <div class="form-group">
          <label class="form-label">Mandatory Rejection Justification <span class="required">*</span></label>
          <textarea class="form-control" id="reject-apt-reason" rows="4" 
                    placeholder="e.g., Physician fully booked with high-acuity surgical cases; patient redirected to urgent care or alternate provider..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-reject-apt" style="background:var(--critical); border-color:var(--critical);">Confirm Rejection</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-confirm-reject-apt').onclick = () => {
          const reason = modalEl.querySelector('#reject-apt-reason').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Rejection justification is required.', 'error');
            return;
          }
          MedoraStore.rejectAppointment(aptId, reason);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Appointment request rejected and reason logged in audit activity.', 'info');
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) render(currentContainer);
        };
      }
    });
  }

  // =========================================================================
  // CONSENT MODALS & ACTIONS
  // =========================================================================

  /**
   * Consent Request Details Modal (Requirement 4)
   * Detailed view containing:
   * - Patient details
   * - Consent request ID
   * - Consent type and purpose
   * - Request date and time
   * - Requested by
   * - Current consent status
   * - Requested data categories
   * - Approved data categories
   * - Restricted data categories
   * - Consent validity, where applicable
   * - Rejection reason, where applicable
   * - Consent request history
   * - Patient Data Access Permissions section (Demographics, Medications, Laboratory Reports,
   *   Imaging Reports, Clinical Notes, Diagnoses, Treatment Plans, Billing)
   */
  function openConsentDetailsModal(consentId) {
    const req = MedoraStore.getConsentRequestById(consentId);
    if (!req) {
      MedoraComponents.showToast('Consent request record not found.', 'error');
      return;
    }

    const patient = MedoraStore.getPatientById(req.patientId) || {
      id: req.patientId,
      name: req.patientName,
      mrn: req.mrn,
      age: 45,
      gender: 'Patient',
      dob: '1980-01-01'
    };

    const perms = (patient && patient.permissions) || req.permissions || {};
    const requestedCats = req.categories || [req.requestedDataAccess];
    const isRejected = req.consentStatus === 'Rejected';
    const isRestricted = req.consentStatus === 'Restricted';
    const isPending = req.consentStatus === 'Pending';
    const isApproved = req.consentStatus === 'Approved';

    // The 8 data access permission categories per requirement
    const categoriesMatrix = [
      {
        key: 'demographics',
        name: 'Demographics',
        icon: '👤',
        desc: 'Read-only patient demographic identity, emergency contacts & guardian records',
        status: perms.demographics || 'Approved'
      },
      {
        key: 'medications',
        name: 'Medications',
        icon: '💊',
        desc: 'Active prescriptions, titration history, dosage schedules & pharmacy fulfillment',
        status: perms.medications || 'Approved'
      },
      {
        key: 'laboratoryReports',
        name: 'Laboratory Reports',
        icon: '🧪',
        desc: 'Hematology, comprehensive metabolic panels, urinalysis & pathology studies',
        status: perms.laboratoryReports || perms.labs || (isRejected && req.consentType.includes('Lab') ? 'Rejected' : 'Approved')
      },
      {
        key: 'imagingReports',
        name: 'Imaging Reports',
        icon: '🩻',
        desc: 'Diagnostic radiology, PACS radiographs, MRI/CT scans & formal radiological reads',
        status: perms.imagingReports || (req.consentType.includes('Imaging') ? req.consentStatus : 'Approved')
      },
      {
        key: 'clinicalNotes',
        name: 'Clinical Notes',
        icon: '📝',
        desc: 'Physician encounter notes, SOAP documentation, progress notes & nursing observations',
        status: perms.clinicalNotes || perms.notes || (req.consentType.includes('Clinical Notes') ? req.consentStatus : 'Approved')
      },
      {
        key: 'diagnoses',
        name: 'Diagnoses',
        icon: '🩺',
        desc: 'Active ICD-10 clinical problem lists, chronic medical conditions & encounter assessments',
        status: perms.diagnoses || 'Approved'
      },
      {
        key: 'treatmentPlans',
        name: 'Treatment Plans',
        icon: '📋',
        desc: 'Multidisciplinary care protocols, physician clinical orders & care pathway goals',
        status: perms.treatmentPlans || perms.plans || 'Approved'
      },
      {
        key: 'billing',
        name: 'Billing',
        icon: '💳',
        desc: 'Commercial insurance claims, deductible status, copay ledger & institutional charges',
        status: perms.billing || (isRestricted || isRejected ? 'Restricted' : 'Approved')
      }
    ];

    // Compute approved vs restricted categories
    const approvedCats = categoriesMatrix.filter(c => c.status === 'Approved').map(c => c.name);
    const restrictedCats = categoriesMatrix.filter(c => c.status === 'Restricted' || c.status === 'Rejected').map(c => c.name);

    MedoraComponents.openModal({
      title: `Consent Request Record — ${req.id}`,
      size: 'lg',
      bodyHtml: `
        <!-- Patient Header Card -->
        <div style="background: #F8FAF9; border: 1px solid var(--border-color); border-radius: 8px; padding: 14px 18px; margin-bottom: 20px;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
            <div style="display:flex; align-items:center; gap: 14px;">
              ${MedoraComponents.renderAvatar(patient.name, null, 44)}
              <div>
                <div style="display:flex; align-items:center; gap: 8px; flex-wrap:wrap;">
                  <strong style="font-size: 16px; color: var(--text-primary);">${patient.name}</strong>
                  <span style="font-family: monospace; font-size: 12px; background: #FFFFFF; border: 1px solid var(--border-color); padding: 2px 6px; border-radius: 4px;">${req.patientId}</span>
                  <span style="font-family: monospace; font-size: 12px; font-weight: 600; color: var(--text-primary); background: #E6F4EA; border: 1px solid #CEEAD6; padding: 2px 6px; border-radius: 4px;">${req.mrn || patient.mrn}</span>
                </div>
                <div style="font-size: 12px; color: var(--text-secondary); margin-top: 3px;">
                  DOB: <strong>${patient.dob || '1970-01-01'}</strong> · Age: <strong>${patient.age || '45'}y</strong> · Gender: <strong>${patient.gender || 'Unknown'}</strong> · Attending: <strong>${req.requestedBy || 'Dr. Sarah Bennett, MD'}</strong>
                </div>
              </div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 11px; text-transform: uppercase; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Consent Status</div>
              ${MedoraComponents.renderBadge(req.consentStatus)}
            </div>
          </div>
        </div>

        <!-- Request Metadata Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin-bottom: 20px;">
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Consent Request ID</div>
            <div style="font-family: monospace; font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">${req.id}</div>
          </div>
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Consent Type & Purpose</div>
            <div style="font-weight: 600; font-size: 13px; color: var(--text-primary); margin-top: 2px;">${req.consentType}</div>
          </div>
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Consultation Type</div>
            <div style="font-size: 13px; color: var(--text-primary); margin-top: 2px;"><span class="tag-chip">${req.consultationType}</span></div>
          </div>
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Request Timestamp</div>
            <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 2px;">${req.requestDate}</div>
          </div>
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Requested By</div>
            <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 2px;">${req.requestedBy || 'Dr. Sarah Bennett, MD'}</div>
          </div>
          <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 10px 14px;">
            <div style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 600;">Consent Validity</div>
            <div style="font-size: 12.5px; color: var(--text-primary); margin-top: 2px;">${req.validity || 'Standard 1 Year'}</div>
          </div>
        </div>

        <!-- Scope & Category Breakdown -->
        <div style="background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
          <div style="font-size: 12px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); margin-bottom: 8px;">Requested Data Access Scope</div>
          <div style="font-size: 13px; color: var(--text-primary); margin-bottom: 12px;">${req.requestedDataAccess}</div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; font-size: 12px;">
            <div>
              <div style="font-weight: 600; color: var(--text-secondary); margin-bottom: 4px;">Requested Categories:</div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                ${requestedCats.map(c => `<span class="tag-chip" style="font-size: 11px;">${c}</span>`).join('')}
              </div>
            </div>
            <div>
              <div style="font-weight: 600; color: var(--success); margin-bottom: 4px;">Approved Categories:</div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                ${approvedCats.slice(0, 4).map(c => `<span class="badge badge-mint" style="font-size: 10.5px;">✓ ${c}</span>`).join('')}
              </div>
            </div>
            <div>
              <div style="font-weight: 600; color: #D97706; margin-bottom: 4px;">Restricted / Excluded:</div>
              <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                ${restrictedCats.length > 0 ? restrictedCats.map(c => `<span class="badge" style="background: #FEF3C7; color: #92400E; border: 1px solid #FCD34D; font-size: 10.5px;">⚠️ ${c}</span>`).join('') : '<span class="text-sub" style="font-size: 11px;">None</span>'}
              </div>
            </div>
          </div>
        </div>

        ${isRejected || req.rejectionReason ? `
          <!-- Rejection Reason Card -->
          <div style="background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 6px; padding: 14px 18px; margin-bottom: 20px;">
            <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;">
              <div>
                <div style="font-size: 13px; font-weight: 600; color: #991B1B; display: flex; align-items: center; gap: 6px;">
                  ${MedoraComponents.getIcon('alertTriangle')} Patient Stated Rejection Reason
                </div>
                <div style="font-size: 12.5px; color: #7F1D1D; margin-top: 4px; line-height: 1.4;">
                  ${req.rejectionReason || 'Patient declined consent authorization for this data category.'}
                </div>
                <div style="font-size: 11px; color: #991B1B; margin-top: 6px;">
                  Recorded: <strong>${req.responseDate || req.requestDate}</strong> via Patient Portal Electronic Verification.
                </div>
              </div>
              <button class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); AppointmentsPage.requestAgain('${req.id}')" style="flex-shrink:0;">
                ${MedoraComponents.getIcon('rotate')} Request Again
              </button>
            </div>
          </div>
        ` : ''}

        <!-- Patient Data Access Permissions Section (8 Categories) -->
        <div style="border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; margin-bottom: 20px;">
          <div style="background: #F8FAF9; padding: 12px 16px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between;">
            <div>
              <strong style="font-size: 13.5px; color: var(--text-primary);">Patient Data Access Permissions</strong>
              <div style="font-size: 11.5px; color: var(--text-secondary); margin-top: 2px;">
                Granular authorization matrix across all 8 institutional clinical and administrative domains.
              </div>
            </div>
            <span style="font-size: 11px; font-family: monospace; color: var(--text-muted);">HIPAA / 42 CFR Part 2 Compliance</span>
          </div>

          <div class="table-responsive">
            <table class="table" style="margin: 0; width: 100%;">
              <thead>
                <tr style="background: #FFFFFF;">
                  <th style="width: 28%;">Data Category</th>
                  <th style="width: 48%;">Scope Description</th>
                  <th style="width: 14%; text-align: center;">Access Status</th>
                  <th style="width: 10%; text-align: right;">Indicator</th>
                </tr>
              </thead>
              <tbody>
                ${categoriesMatrix.map(cat => `
                  <tr>
                    <td class="semibold" style="font-size: 12.5px;">
                      <span style="margin-right: 6px;">${cat.icon}</span> ${cat.name}
                    </td>
                    <td style="font-size: 12px; color: var(--text-secondary);">
                      ${cat.desc}
                    </td>
                    <td style="text-align: center;">
                      ${renderPermissionStatusBadge(cat.status)}
                    </td>
                    <td style="text-align: right;">
                      <span style="display: inline-block; width: 9px; height: 9px; border-radius: 50%; background-color: ${cat.status === 'Approved' ? 'var(--mint-text)' : (cat.status === 'Pending' || cat.status === 'Restricted' ? '#D97706' : 'var(--critical)')};"></span>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Consent Request History Timeline -->
        <div style="border: 1px solid var(--border-color); border-radius: 8px; padding: 14px 18px; background: #FFFFFF;">
          <strong style="font-size: 13.5px; color: var(--text-primary); display: block; margin-bottom: 10px;">
            Consent Request History & Audit Trail
          </strong>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${(req.history || []).map(h => `
              <div style="display: flex; align-items: flex-start; gap: 10px; font-size: 12px;">
                <span style="color: var(--text-muted); font-family: monospace; white-space: nowrap; width: 140px;">${h.time}</span>
                <span style="font-weight: 600; color: var(--text-primary); width: 180px;">${h.event}</span>
                <span style="color: var(--text-secondary); flex: 1;">${h.note}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${isPending ? `
          <button class="btn btn-mint" onclick="AppointmentsPage.sendConsentReminder('${req.id}'); MedoraComponents.closeModal();">
            ${MedoraComponents.getIcon('bell')} Send Reminder to Patient
          </button>
        ` : isRestricted ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); AppointmentsPage.openRequestAdditionalAccessModal('${req.patientId}', '${req.id}');">
            ${MedoraComponents.getIcon('plus')} Request Additional Access
          </button>
        ` : isRejected ? `
          <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); AppointmentsPage.requestAgain('${req.id}');">
            ${MedoraComponents.getIcon('rotate')} Request Again
          </button>
        ` : ''}
      `
    });
  }

  function renderPermissionStatusBadge(status) {
    if (status === 'Approved') {
      return `<span class="badge badge-mint"><span class="badge-dot"></span>Approved</span>`;
    }
    if (status === 'Pending') {
      return `<span class="badge" style="background:#FFFBEB; color:#92400E; border:1px solid #FCD34D;"><span class="badge-dot" style="background:#D97706;"></span>Pending</span>`;
    }
    if (status === 'Restricted') {
      return `<span class="badge" style="background:#FEF3C7; color:#92400E; border:1px solid #FCD34D;"><span class="badge-dot" style="background:#B45309;"></span>Restricted</span>`;
    }
    return `<span class="badge badge-critical"><span class="badge-dot"></span>Rejected</span>`;
  }

  /**
   * Send Reminder (Requirement 5)
   * Dispatches reminder notification and records it in history
   */
  function sendConsentReminder(consentId) {
    const success = MedoraStore.sendConsentReminder(consentId);
    const req = MedoraStore.getConsentRequestById(consentId);
    const patientName = (req && req.patientName) || 'Patient';

    if (success) {
      MedoraComponents.showToast(`Consent authorization reminder sent to ${patientName} via SMS & Patient Portal.`, 'success');
      const container = document.getElementById('page-content');
      if (container) render(container);
    } else {
      MedoraComponents.showToast('Unable to send reminder. Request not found.', 'error');
    }
  }

  /**
   * Request Additional Access Modal (Requirement 5)
   * Multi-category selection with reason and duration
   */
  function openRequestAdditionalAccessModal(presetPatientId = null, linkedConsentId = null) {
    MedoraComponents.openRequestAccessModal({
      patientId: presetPatientId,
      linkedConsentId: linkedConsentId,
      onSubmitted: () => {
        const container = document.getElementById('page-content');
        if (container) render(container);
      }
    });
  }

  /**
   * View Rejection Reason Modal (Requirement 3)
   */
  function openRejectionReasonModal(consentId) {
    const req = MedoraStore.getConsentRequestById(consentId);
    if (!req) return;

    MedoraComponents.openModal({
      title: `Consent Rejection Details — ${req.id}`,
      size: 'sm',
      bodyHtml: `
        <div style="background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 6px; padding: 14px 16px; margin-bottom: 16px;">
          <div style="display:flex; align-items:center; gap:8px; color:#991B1B; font-weight:600; font-size:13px; margin-bottom:6px;">
            ${MedoraComponents.getIcon('alertTriangle')} Patient Declined Electronic Authorization
          </div>
          <div style="font-size:13px; color:#7F1D1D; line-height:1.4;">
            "${req.rejectionReason || 'Patient opted out of institutional electronic disclosure.'}"
          </div>
        </div>

        <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
          <strong>Patient:</strong> ${req.patientName} (${req.patientId})<br/>
          <strong>Purpose:</strong> ${req.consentType}<br/>
          <strong>Requested Access:</strong> ${req.requestedDataAccess}<br/>
          <strong>Timestamp:</strong> ${req.responseDate || req.requestDate}<br/>
          <strong>Channel:</strong> Patient Portal Verification
        </div>

        <div style="margin-top:14px; font-size:11.5px; color:var(--text-muted); background:#F8FAF9; padding:8px 12px; border-radius:4px; border:1px solid var(--border-color);">
          Physician may submit a refreshed request with updated clinical rationale if clinically necessary.
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); AppointmentsPage.requestAgain('${req.id}')">
          ${MedoraComponents.getIcon('rotate')} Request Again
        </button>
      `
    });
  }

  /**
   * Request Again on Rejected requests (Requirement 3)
   */
  function requestAgain(consentId) {
    const req = MedoraStore.getConsentRequestById(consentId);
    if (!req) return;

    // Open Request Additional Access modal pre-filling this patient and clinical reason
    openRequestAdditionalAccessModal(req.patientId, req.id);
  }

  function openAppointmentDetailsModal(aptId) {
    const apt = MedoraStore.getAppointmentById ? MedoraStore.getAppointmentById(aptId) : MedoraStore.getAppointments().find(a => a.id === aptId);
    if (!apt) {
      MedoraComponents.showToast('Appointment record not found.', 'error');
      return;
    }

    const facility = MedoraStore.getActiveFacility();
    const patient = MedoraStore.getPatientById(apt.patientId) || {};
    const billing = MedoraStore.getAppointmentBillingInfo ? MedoraStore.getAppointmentBillingInfo(apt) : {
      consultationType: apt.type || 'In-Person Consultation',
      consultationFee: '$150.00',
      paymentStatus: 'Not Available',
      invoiceRef: null,
      paymentDate: null,
      collectedBy: null
    };
    const isTele = apt.type && (apt.type.includes('Video') || apt.type.includes('Tele'));

    MedoraComponents.openModal({
      title: `Appointment Details — ${apt.id}`,
      size: 'md',
      bodyHtml: `
        <div style="display:flex; flex-direction:column; gap:14px; font-size:13px;">
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
              <div>
                <div style="font-size:15px; font-weight:700; color:var(--text-primary);">${apt.patientName}</div>
                <div class="text-sub" style="font-size:12px;">
                  ${apt.patientId} · <span style="font-family:monospace;">${apt.mrn || patient.mrn || ('MRN-' + apt.patientId.replace('P-', ''))}</span> · Facility: <strong>${facility.name}</strong>
                </div>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                ${MedoraComponents.renderBadge(apt.checkInStatus || 'Scheduled')}
                ${MedoraComponents.renderBadge(apt.encounterStatus || apt.consultationStatus || 'Scheduled')}
              </div>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px 12px; font-size:12.5px;">
              <div><strong>Date &amp; Time:</strong> ${apt.date} at ${apt.time}</div>
              <div><strong>Location / Room:</strong> ${apt.room || 'Clinic Room'}</div>
              <div><strong>Consultation Type:</strong> ${apt.type || 'In-Person Consultation'}</div>
              <div><strong>Consent Status:</strong> ${apt.consentStatus || 'Approved'}</div>
            </div>
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-light); font-size:12.5px;">
              <strong>Reason / Chief Complaint:</strong> ${apt.reason || 'Outpatient consultation'}
            </div>
          </div>

          <!-- Consultation Billing Information -->
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; gap:8px;">
              <strong style="font-size:13px;">${facility.isPrivatePractice ? 'Independent Practice Consultation Billing' : 'Outpatient Consultation Billing Information (Read-Only)'}</strong>
              ${MedoraComponents.renderBadge(billing.paymentStatus || 'Not Available')}
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px 14px; font-size:12.5px;">
              <div><span class="text-sub">Consultation Type</span><br/><strong>${billing.consultationType || apt.type || 'In-Person Consultation'}</strong></div>
              <div><span class="text-sub">Consultation Fee</span><br/><strong>${billing.consultationFee || 'Not Available'}</strong></div>
              <div><span class="text-sub">Payment Status</span><br/><strong>${billing.paymentStatus || 'Not Available'}</strong></div>
              <div><span class="text-sub">Invoice Reference</span><br/><span style="font-family:monospace; font-weight:600;">${billing.invoiceRef || (facility.isPrivatePractice ? 'Not Invoiced Yet' : 'Not Available')}</span></div>
              <div><span class="text-sub">Payment Date</span><br/><strong>${billing.paymentDate || '—'}</strong></div>
              <div><span class="text-sub">Payment Collected By</span><br/><strong>${billing.collectedBy || '—'}</strong></div>
            </div>
            ${facility.isPrivatePractice ? `
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:12px; padding-top:10px; border-top:1px solid var(--border-light); flex-wrap:wrap;">
                <span class="text-sub" style="font-size:11.5px;">
                  ${billing.invoiceRef ? `Paid: $${Number(billing.paidAmount || 0).toFixed(2)} · Balance: $${Number(billing.balanceAmount || 0).toFixed(2)}` : 'No invoice issued for this visit yet.'}
                </span>
                <div style="display:flex; gap:6px;">
                  ${!billing.invoiceRef ? `
                    <button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); BillingPaymentsPage.openGenerateInvoiceModal('${apt.patientId}', '${apt.id}', null, '${apt.type || 'In-Person Consultation'}')">
                      Generate Invoice
                    </button>
                  ` : (Number(billing.balanceAmount || 0) > 0 ? `
                    <button type="button" class="btn btn-primary btn-sm" onclick="MedoraComponents.closeModal(); BillingPaymentsPage.openRecordPaymentModal('${billing.invoiceId || billing.invoiceRef}')">
                      Record Payment
                    </button>
                  ` : `
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.closeModal(); BillingPaymentsPage.openReceiptModal('${billing.invoiceId || billing.invoiceRef}')">
                      View Receipt
                    </button>
                  `)}
                </div>
              </div>
            ` : `
              <div class="text-sub" style="margin-top:10px; padding-top:8px; border-top:1px solid var(--border-light); font-size:11px;">
                Consultation fees are configured by Facility Administration; payments are collected by the Reception Portal. Pending payment does not block medically necessary consultations.
              </div>
            `}
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('patients?patientId=${apt.patientId}')">Open Patient Chart</button>
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraRouter.navigate('${isTele ? `patients?tab=telemedicine&patientId=${apt.patientId}` : `consultations?patientId=${apt.patientId}`}')">
          ${isTele ? 'Join Teleconsultation' : 'Start Consultation'}
        </button>
      `
    });
  }

  return {
    render,
    openAppointmentDetailsModal,
    acceptAppointment,
    openRejectModal,
    openConsentDetailsModal,
    sendConsentReminder,
    openRequestAdditionalAccessModal,
    openRejectionReasonModal,
    requestAgain
  };
})();
