/**
 * MEDORA DOCTOR PORTAL — PATIENTS CENTRAL WORKSPACE & EHR CHART
 * Comprehensive patient clinical directory with 8 Primary Navigation Tabs,
 * 2-level segmented pill sub-navigation, 14-section Overview screen,
 * robust medication formatting (NO [object Object]), live editable vitals
 * with auto-calculated BMI, and full clinical quick actions.
 */

window.PatientsPage = (function() {
  'use strict';

  let currentMainTab = 'all'; // 'all', 'recent', 'favorites', 'consultations', 'telemedicine'
  let currentPrimaryTab = 'overview'; // 'overview', 'records', 'consultations', 'vitals', 'treatment', 'documents', 'followups', 'consent'
  let currentSecondaryTabs = {
    records: 'history',       // 'history', 'previous', 'notes', 'diagnoses', 'allergies', 'medications', 'procedures', 'vaccinations', 'labs', 'imaging', 'referrals'
    consultations: 'history', // 'history', 'active', 'telemedicine'
    vitals: 'recorded',       // 'recorded', 'previous', 'trends', 'rpm', 'home'
    treatment: 'prescriptions',// 'prescriptions', 'diagnostics', 'careplans', 'careprograms', 'tasks', 'referrals'
    followups: 'upcoming',    // 'upcoming', 'completed', 'missed', 'notes'
    documents: 'all',         // 'all', 'labs', 'imaging', 'notes', 'prescriptions'
    consent: 'permissions'    // 'permissions', 'requests', 'audit'
  };

  let searchTerm = '';
  let flagFilter = 'all';
  let dirDocSearch = '';
  let dirDocPatient = 'all';
  let dirDocCategory = 'all';

  // Helper for safe medication formatting (PREVENTS [object Object])
  function formatMedicationText(m) {
    if (!m) return 'Unknown Medication';
    if (typeof m === 'string') return m;
    const name = m.name || 'Medication';
    const dose = m.dosage || m.strength || '';
    const freq = m.freq || m.frequency || '';
    const route = m.route || '';
    const details = [dose, route, freq].filter(Boolean).join(' · ');
    return details ? `${name} (${details})` : name;
  }

  function getMedicationObj(m) {
    if (typeof m === 'object' && m !== null) return m;
    return { name: m, dosage: 'As prescribed', freq: 'Daily', route: 'Oral', status: 'Active' };
  }

  function resetFacilityFilters() {
    searchTerm = '';
    flagFilter = 'all';
    dirDocSearch = '';
    dirDocPatient = 'all';
    dirDocCategory = 'all';
    if (!['all', 'recent', 'favorites', 'admitted', 'consultations', 'telemedicine', 'documents'].includes(currentMainTab)) {
      currentMainTab = 'all';
    }
  }

  function render(container, params = {}) {
    // If telemedicine action requested, delegate immediately to TelemedicinePage
    if (params && (params.action === 'room' || params.action === 'pre-call' || params.roomId)) {
      if (window.TelemedicinePage && typeof window.TelemedicinePage.render === 'function') {
        TelemedicinePage.render(container, params);
        return;
      }
    }

    const rawId = params ? (params.patientId || params.id) : null;
    if (rawId && rawId.startsWith('TEL-')) {
      if (window.TelemedicinePage && typeof window.TelemedicinePage.render === 'function') {
        TelemedicinePage.render(container, { action: 'room', id: rawId });
        return;
      }
    }

    const isSpecialId = rawId && (rawId.startsWith('TEL-') || rawId.startsWith('APT-') || rawId.startsWith('CNS-') || rawId.startsWith('RX-') || rawId.startsWith('LAB-') || rawId.startsWith('CP-'));
    const selectedPatientId = isSpecialId ? null : rawId;

    if (selectedPatientId) {
      if (params.tab) {
        if (['overview', 'records', 'consultations', 'vitals', 'treatment', 'documents', 'followups', 'consent'].includes(params.tab)) {
          currentPrimaryTab = params.tab;
        } else if (params.tab === 'history' || params.tab === 'notes' || params.tab === 'diagnoses' || params.tab === 'allergies') {
          currentPrimaryTab = 'records';
          currentSecondaryTabs.records = params.tab;
        } else if (params.tab === 'careplans') {
          currentPrimaryTab = 'treatment';
          currentSecondaryTabs.treatment = 'careplans';
        }
      }
      renderPatientProfile(container, selectedPatientId);
      return;
    }

    if (params && params.tab) {
      currentMainTab = params.tab;
    }

    renderPatientDirectory(container);
  }

  // =========================================================================
  // 1. PATIENT DIRECTORY & CENTRAL WORKSPACE
  // =========================================================================
  function renderPatientDirectory(container) {
    const allPatients = MedoraStore.getPatients();
    const facility = MedoraStore.getActiveFacility();
    const favoritePatients = MedoraStore.getFavoritePatients();
    const allConsultations = MedoraStore.getConsultations();
    const allTelemedicine = MedoraStore.getTelemedicine();
    const allDocuments = MedoraStore.getAllDocuments ? MedoraStore.getAllDocuments() : [];
    const admittedRecords = MedoraStore.getAdmissions ? MedoraStore.getAdmissions(false) : [];

    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;
    if (isPrivate && currentMainTab === 'admitted') {
      currentMainTab = 'all';
    }
    const allCount = allPatients.length;
    const recentCount = Math.min(allPatients.length, 5);
    const favCount = favoritePatients.length;
    const admittedCount = admittedRecords.length;
    const cnsCount = allConsultations.length;
    const teleCount = allTelemedicine.length;
    const docCount = allDocuments.length;

    let filtered = allPatients;

    if (currentMainTab === 'favorites') {
      filtered = filtered.filter(p => p.isFavorite);
    } else if (currentMainTab === 'recent') {
      filtered = filtered.slice(0, 5);
    }

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.id && p.id.toLowerCase().includes(q)) ||
        (p.mrn && p.mrn.toLowerCase().includes(q)) ||
        (p.phone && p.phone.toLowerCase().includes(q)) ||
        (p.conditions && p.conditions.some(c => c.toLowerCase().includes(q)))
      );
    }

    if (flagFilter !== 'all') {
      if (flagFilter === 'Consent Approved') {
        filtered = filtered.filter(p => (p.consentStatus || 'Approved') === 'Approved');
      } else if (flagFilter === 'Care Program') {
        filtered = filtered.filter(p => p.careProgram || (p.flags && p.flags.includes('Chronic Disease')));
      } else {
        filtered = filtered.filter(p => p.flags && p.flags.includes(flagFilter));
      }
    }

    container.innerHTML = `
      <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 10px;">
        <div>
          <h1 class="page-title" style="margin: 0 0 4px 0; font-size: 20px; font-weight: 700; color: var(--text-primary);">${isPrivate ? 'Private Practice Patients Directory' : 'Patients Clinical Directory'}</h1>
          <p class="page-subtitle" style="margin: 0; font-size: 13px; color: var(--text-secondary);">Central electronic health record directory for ${facility.name} (${facility.type})</p>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          ${isPrivate ? `
            <button class="btn btn-primary btn-sm" id="btn-register-private-patient" onclick="PatientsPage.openRegisterPrivatePatientModal()" style="height: 34px; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px;">
              ${MedoraComponents.getIcon('plus')} Register Patient
            </button>
          ` : ''}
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openBarcodeScanModal()" title="Scan Barcode / QR Patient Wristband" style="height: 34px; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px;">
            ${MedoraComponents.getIcon('qrCode')} Scan Barcode / QR
          </button>
        </div>
      </div>

      <!-- Navigation Tabs with live badge counters -->
      <div class="tabs-header" style="margin-bottom: 20px; display: flex; align-items: center; gap: 16px; border-bottom: 1px solid var(--border-color); overflow-x: auto; scrollbar-width: none; -ms-overflow-style: none; white-space: nowrap;">
        <button class="tab-btn ${currentMainTab === 'all' ? 'active' : ''}" data-tab="all">
          All Patients <span class="tab-count">${allCount}</span>
        </button>
        <button class="tab-btn ${currentMainTab === 'recent' ? 'active' : ''}" data-tab="recent">
          Recent Patients <span class="tab-count">${recentCount}</span>
        </button>
        <button class="tab-btn ${currentMainTab === 'favorites' ? 'active' : ''}" data-tab="favorites">
          Favorite Patients <span class="tab-count">${favCount}</span>
        </button>
        ${!isPrivate ? `
          <button class="tab-btn ${currentMainTab === 'admitted' ? 'active' : ''}" data-tab="admitted">
            Admitted Patients <span class="tab-count">${admittedCount}</span>
          </button>
        ` : ''}
        <button class="tab-btn ${currentMainTab === 'consultations' ? 'active' : ''}" data-tab="consultations">
          Consultations <span class="tab-count">${cnsCount}</span>
        </button>
        <button class="tab-btn ${currentMainTab === 'telemedicine' ? 'active' : ''}" data-tab="telemedicine">
          Telemedicine <span class="tab-count">${teleCount}</span>
        </button>
        <button class="tab-btn ${currentMainTab === 'documents' ? 'active' : ''}" data-tab="documents">
          Document Management <span class="tab-count">${docCount}</span>
        </button>
      </div>

      ${currentMainTab !== 'documents' ? `
        <!-- Search & Clinical Filters -->
        <div class="filter-bar" style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px;">
          <div class="search-input-wrapper" style="position: relative; display: flex; align-items: center; flex: 1; max-width: 440px;">
            <span class="search-icon" style="position: absolute; left: 12px; top: 50%; transform: translateY(-50%); pointer-events: none; z-index: 2; display: inline-flex; align-items: center; color: var(--text-muted);">${MedoraComponents.getIcon('search')}</span>
            <input type="text" class="form-control" id="patient-search-input" 
                   style="height: 38px; padding-left: 36px !important; width: 100%; box-sizing: border-box;"
                   placeholder="Search by patient name, ID, MRN, phone or diagnosis..." 
                   value="${searchTerm}" />
          </div>
          <div class="filter-actions" style="display: flex; gap: 8px; align-items: center;">
            <select class="form-control" id="patient-flag-filter" style="width: auto; height: 38px; min-width: 180px; box-sizing: border-box;">
              <option value="all" ${flagFilter === 'all' ? 'selected' : ''}>All Clinical Flags</option>
              <option value="High Risk" ${flagFilter === 'High Risk' ? 'selected' : ''}>High Risk</option>
              <option value="Chronic Disease" ${flagFilter === 'Chronic Disease' ? 'selected' : ''}>Chronic Disease</option>
              <option value="Acute Care" ${flagFilter === 'Acute Care' ? 'selected' : ''}>Acute Care</option>
              <option value="VIP" ${flagFilter === 'VIP' ? 'selected' : ''}>VIP Patient</option>
              <option value="Consent Approved" ${flagFilter === 'Consent Approved' ? 'selected' : ''}>Consent Approved</option>
              <option value="Care Program" ${flagFilter === 'Care Program' ? 'selected' : ''}>Enrolled in Care Program</option>
            </select>
            ${(searchTerm || flagFilter !== 'all') ? `
              <button class="btn btn-secondary btn-sm" id="clear-patient-filters" style="height: 38px;">Clear Filters</button>
            ` : ''}
          </div>
        </div>
      ` : ''}

      <!-- Main Directory Content -->
      <div id="patient-tab-content">
        ${currentMainTab === 'admitted' ? renderAdmittedPatientsList(admittedRecords) :
          currentMainTab === 'consultations' ? renderConsultationsList(allConsultations) :
          currentMainTab === 'telemedicine' ? renderTelemedicineList(allTelemedicine) :
          currentMainTab === 'documents' ? renderDirectoryDocumentManagement(allDocuments) :
          renderPatientsTable(filtered)}
      </div>
    `;

    attachDirectoryListeners(container);
  }

  function renderPatientsTable(patients) {
    if (patients.length === 0) {
      return `
        <div class="card" style="padding: 40px; text-align: center;">
          <div style="font-size: 28px; margin-bottom: 8px;">🔍</div>
          <h3 style="font-size: 16px; margin-bottom: 4px;">No patients found</h3>
          <p class="text-sub">Try modifying your search query or clinical filters.</p>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th style="width: 44px; text-align: center;">Fav</th>
                <th>Patient Details</th>
                <th>MRN & ID</th>
                <th>Demographics</th>
                <th>Blood Group</th>
                <th>Primary Diagnosis & Chronic Flags</th>
                <th>Consent Status</th>
                <th style="text-align: right; min-width: 250px;">Clinical Action</th>
              </tr>
            </thead>
            <tbody>
              ${patients.map(p => {
                const isHighRisk = (p.flags && p.flags.includes('High Risk')) || (p.tags && p.tags.includes('High Risk')) || p.clinicalRisk === 'High Risk' || p.riskLevel === 'High Risk';
                return `
                <tr>
                  <td style="text-align: center;">
                    <button class="btn-icon" onclick="PatientsPage.toggleFavorite('${p.id}')" title="${p.isFavorite ? 'Remove Favorite' : 'Mark Favorite'}" style="background:none; border:none; cursor:pointer;">
                      ${p.isFavorite ? MedoraComponents.getIcon('starFilled') : MedoraComponents.getIcon('star')}
                    </button>
                  </td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(p.name, null, 36)}
                      <div>
                        <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${p.id}')" style="cursor: pointer; font-size: 13.5px;">
                          ${p.name}
                        </div>
                        <div class="text-sub" style="font-size: 11.5px;">${p.phone || '(312) 555-0192'}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="font-family: monospace; font-size: 12px; font-weight: 600; color: var(--text-primary);">
                      ${p.mrn || ('MRN-' + (p.id ? p.id.replace('P-', '') : '10294'))}
                    </div>
                    <div class="text-sub" style="font-size: 11px;">${p.id}</div>
                    ${p.medoraId ? `<div class="text-sub" style="font-size: 10.5px; font-family: monospace;">${escapeHtml(p.medoraId)}</div>` : ''}
                  </td>
                  <td>
                    <div style="font-size: 12.5px;">${p.age || '58'}y · ${p.gender || 'Male'}</div>
                    <div class="text-sub" style="font-size: 11px;">DOB: ${p.dob || '1968-05-12'}</div>
                  </td>
                  <td>
                    <span class="tag-chip" style="font-weight: 600;">${p.bloodGroup || 'O+'}</span>
                  </td>
                  <td>
                    <div class="semibold" style="font-size: 12.5px;">${(p.conditions && p.conditions[0]) || 'Routine Care'}</div>
                    <div style="display: flex; gap: 4px; margin-top: 4px; flex-wrap: wrap;">
                      ${p.flags ? p.flags.map(f => `
                        <span class="badge ${f === 'High Risk' ? 'badge-critical' : (f === 'VIP' ? 'badge-warning' : 'badge-neutral')}" style="font-size: 10px; padding: 2px 6px;">
                          ${f}
                        </span>
                      `).join('') : ''}
                    </div>
                  </td>
                  <td>
                    ${MedoraComponents.renderBadge(p.consentStatus || 'Approved')}
                  </td>
                  <td style="text-align: right;">
                    <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; white-space: nowrap;">
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${p.id}')" title="Open Full Patient EHR Chart" style="height: 30px; font-size: 11.5px; padding: 4px 8px; display: inline-flex; align-items: center; gap: 4px;">
                        ${MedoraComponents.getIcon('eye')} Details
                      </button>
                      <button class="btn btn-primary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${p.id}')" title="Start Consultation" style="height: 30px; font-size: 11.5px; padding: 4px 8px; display: inline-flex; align-items: center; gap: 4px;">
                        ${MedoraComponents.getIcon('consultations')} Consult
                      </button>
                      ${isHighRisk ? `
                        <button class="btn btn-sm btn-outline-danger" onclick="PatientsPage.openEscalateModal('${p.id}')" title="Escalate High-Risk Patient" style="height: 30px; font-size: 11.5px; padding: 4px 8px; display: inline-flex; align-items: center; gap: 4px; border: 1px solid #DC2626; color: #DC2626; background: rgba(220, 38, 38, 0.05); border-radius: 4px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: all var(--transition-fast);">
                          ${MedoraComponents.getIcon('alertTriangle')} Escalate
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `;}).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAdmittedPatientsList(admissions) {
    const facility = MedoraStore.getActiveFacility();
    let list = admissions || [];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      list = list.filter(a =>
        (a.patientName && a.patientName.toLowerCase().includes(q)) ||
        (a.patientId && a.patientId.toLowerCase().includes(q)) ||
        (a.mrn && a.mrn.toLowerCase().includes(q)) ||
        (a.id && a.id.toLowerCase().includes(q)) ||
        (a.ward && a.ward.toLowerCase().includes(q)) ||
        (a.bedNumber && a.bedNumber.toLowerCase().includes(q))
      );
    }

    if (flagFilter !== 'all') {
      list = list.filter(a => {
        const pt = MedoraStore.getPatientById(a.patientId);
        if (!pt) return false;
        if (flagFilter === 'Consent Approved') return (pt.consentStatus || 'Approved') === 'Approved';
        if (flagFilter === 'Care Program') return pt.careProgram || (pt.flags && pt.flags.includes('Chronic Disease'));
        return pt.flags && pt.flags.includes(flagFilter);
      });
    }

    if (list.length === 0) {
      return `
        <div class="card" style="padding: 40px; text-align: center;">
          <div style="font-size: 28px; margin-bottom: 8px;">🏥</div>
          <h3 style="font-size: 16px; margin-bottom: 4px;">No active admitted patients</h3>
          <p class="text-sub">
            ${facility.isPrivatePractice
              ? `<strong>${facility.name}</strong> is an outpatient Private Practice workspace and does not hold hospital inpatient admissions.`
              : `No active admitted inpatients matched your filter criteria at <strong>${facility.name}</strong>.`}
          </p>
        </div>
      `;
    }

    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>MRN &amp; Patient ID</th>
                <th>Admission ID</th>
                <th>Admission Date</th>
                <th>Ward / Room</th>
                <th>Bed Number</th>
                <th>Assigned Doctor</th>
                <th>Admission Status</th>
                <th>Discharge Status</th>
                <th style="text-align: right; min-width: 195px;">Clinical Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(a => {
                const pt = MedoraStore.getPatientById(a.patientId) || {};
                const transferPending = a.transferStatus === 'Transfer Requested' || a.transferStatus === 'Pending Transfer';
                return `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(a.patientName, null, 34)}
                        <div>
                          <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${a.patientId}')" style="cursor:pointer; font-size:13px;">
                            ${a.patientName}
                          </div>
                          <div class="text-sub" style="font-size:11px;">${pt.phone || a.admissionType + ' Admission'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style="font-family:monospace; font-size:12px; font-weight:600; color:var(--text-primary);">${a.mrn || ('MRN-' + a.patientId.replace('P-', ''))}</div>
                      <div class="text-sub" style="font-size:11px;">${a.patientId}</div>
                    </td>
                    <td><span class="tag-chip" style="font-family:monospace; font-weight:600;">${a.id}</span></td>
                    <td>
                      <div style="font-size:12.5px; font-weight:500;">${a.admissionDate}</div>
                      <div class="text-sub" style="font-size:11px;">${a.admissionType}</div>
                    </td>
                    <td>
                      <div class="semibold" style="font-size:12.5px;">${a.ward}</div>
                      <div class="text-sub" style="font-size:11px;">${a.room || 'Assigned Room'}</div>
                    </td>
                    <td><span class="tag-chip" style="font-family:monospace; font-weight:600;">${a.bedNumber}</span></td>
                    <td style="font-size:12px;">${a.assignedDoctor}</td>
                    <td>
                      <div style="display:flex; flex-direction:column; align-items:flex-start; gap:4px;">
                        ${MedoraComponents.renderBadge(a.admissionStatus)}
                        ${transferPending ? MedoraComponents.renderBadge(a.transferStatus) : ''}
                      </div>
                    </td>
                    <td>
                      <div style="display:flex; flex-direction:column; align-items:flex-start; gap:4px;">
                        ${MedoraComponents.renderBadge(a.clinicalDischargeStatus || a.dischargeStatus)}
                        ${a.administrativeDischargeStatus ? `<span class="text-sub" style="font-size:10.5px;">Admin: ${a.administrativeDischargeStatus}</span>` : ''}
                      </div>
                    </td>
                    <td style="text-align: right;">
                      <div style="display:flex; align-items:center; justify-content:flex-end; gap:6px; white-space:nowrap;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${a.patientId}')" title="View Patient Details">
                          ${MedoraComponents.getIcon('eye')} View Details
                        </button>
                        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openInitiateDischargeModal('${a.patientId}')" title="${a.dischargeStatus === 'Discharge Approved' ? 'View Approved Discharge Summary' : 'Initiate Clinical Discharge'}">
                          ${a.dischargeStatus === 'Discharge Approved' ? 'Discharge Summary' : 'Initiate Discharge'}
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

  function renderConsultationActionCell(c, pId) {
    const status = c.status || 'Completed';

    if (status === 'Scheduled') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationDetailsModal('${c.id}')" title="View Details">
            ${MedoraComponents.getIcon('eye')} Details
          </button>
          <button class="btn btn-primary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${pId}', '${c.id}')" title="Start Consultation">
            ${MedoraComponents.getIcon('consultations')} Start Consultation
          </button>
        </div>
      `;
    }

    if (status === 'In Progress') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationDetailsModal('${c.id}')" title="View Details">
            ${MedoraComponents.getIcon('eye')} Details
          </button>
          <button class="btn btn-primary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${pId}', '${c.id}')" title="Resume Consultation">
            ${MedoraComponents.getIcon('consultations')} Resume Consultation
          </button>
        </div>
      `;
    }

    if (status === 'Draft') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationDetailsModal('${c.id}')" title="View Details">
            ${MedoraComponents.getIcon('eye')} Details
          </button>
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${pId}', '${c.id}')" title="Edit Consultation">
            ${MedoraComponents.getIcon('edit')} Edit Consultation
          </button>
        </div>
      `;
    }

    if (status === 'Cancelled') {
      return `
        <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationDetailsModal('${c.id}')" title="View Details">
            ${MedoraComponents.getIcon('eye')} Details
          </button>
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCancellationReasonModal('${c.id}')" title="View Cancellation Reason">
            View Cancellation Reason
          </button>
        </div>
      `;
    }

    // Completed Consultations: View Details + compact three-dot menu for View Clinical Notes, Add Follow-up, Add Clinical Addendum
    return `
      <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConsultationDetailsModal('${c.id}')" title="View Details">
          ${MedoraComponents.getIcon('eye')} Details
        </button>
        <div class="cns-actions-dropdown" style="position: relative; display: inline-block;">
          <button class="btn btn-secondary btn-sm btn-icon" onclick="PatientsPage.toggleCnsMenu('${c.id}', event)" title="More Clinical Actions" style="width: 30px; height: 30px; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; cursor: pointer;">
            ⋮
          </button>
          <div id="cns-menu-${c.id}" class="cns-dropdown-menu" style="display: none; position: absolute; right: 0; top: 100%; margin-top: 4px; background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; box-shadow: 0 4px 14px rgba(0,0,0,0.12); z-index: 100; min-width: 190px; padding: 4px 0;">
            <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 12px; font-size: 12px; background: none; border: none; cursor: pointer; display: flex; align-items: center; gap: 8px;" onclick="PatientsPage.closeAllCnsMenus(); MedoraActions.openClinicalNotesModal('${c.id}')">
              ${MedoraComponents.getIcon('fileText')} View Clinical Notes
            </button>
            <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 12px; font-size: 12px; background: none; border: none; cursor: pointer; display: flex; align-items: center; gap: 8px;" onclick="PatientsPage.closeAllCnsMenus(); PatientsPage.openAddFollowUpModal('${pId}')">
              ${MedoraComponents.getIcon('clock')} Add Follow-up
            </button>
            <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 12px; font-size: 12px; background: none; border: none; cursor: pointer; display: flex; align-items: center; gap: 8px;" onclick="PatientsPage.closeAllCnsMenus(); MedoraActions.openAddAddendumModal('${c.id}')">
              ${MedoraComponents.getIcon('plus')} Add Clinical Addendum
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderConsultationsList(consultations) {
    return `
      <div class="card" style="padding: 0; overflow: visible;">
        <div class="table-responsive" style="overflow: visible;">
          <table class="table consultations-table" style="width: 100%; table-layout: fixed;">
            <thead>
              <tr>
                <th style="width: 11%; white-space: nowrap;">Date & Time</th>
                <th style="width: 15%;">Patient</th>
                <th style="width: 10%;">Type</th>
                <th style="width: 16%;">Chief Complaint</th>
                <th style="width: 17%;">Clinical Assessment</th>
                <th style="width: 9%;">Status</th>
                <th style="width: 22%; text-align: right; white-space: nowrap;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${consultations.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-secondary);">No clinical consultations recorded.</td></tr>
              ` : consultations.map(c => {
                const p = MedoraStore.getPatientById(c.patientId || (c.patient && c.patient.id));
                const pName = c.patientName || (p && p.name) || 'Patient';
                const pId = c.patientId || (p && p.id) || 'P-10294';
                const pMrn = (p && p.mrn) || c.mrn || ('MRN-' + pId.replace('P-', ''));
                return `
                  <tr>
                    <td class="semibold" style="white-space:nowrap;">${c.date} · ${c.time}</td>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(pName, null, 30)}
                        <div>
                          <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${pId}')" style="cursor:pointer; font-size:13px;">${pName}</div>
                          <div class="text-sub" style="font-size:11px;">${pId} · <span style="font-family:monospace; font-weight:600; color:var(--text-primary);">${pMrn}</span></div>
                        </div>
                      </div>
                    </td>
                    <td><span class="tag-chip">${c.type || 'In-Person'}</span></td>
                    <td class="truncate" title="${c.chiefComplaint || ''}">${c.chiefComplaint || 'Clinical evaluation'}</td>
                    <td class="truncate" title="${c.soap ? c.soap.assessment : (c.finalDiagnosis || '')}">${c.soap ? c.soap.assessment : (c.finalDiagnosis || 'Clinical assessment recorded')}</td>
                    <td>${MedoraComponents.renderBadge(c.status)}</td>
                    <td style="text-align: right; white-space: nowrap;">
                      ${renderConsultationActionCell(c, pId)}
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

  function renderConsultationsTab(patient) {
    const consultGate = getExternalGate(patient, 'consultations');
    const localConsultations = MedoraStore.getConsultations().filter(c => 
      c.patientId === patient.id || (c.patient && c.patient.id === patient.id)
    );
    const allConsultations = localConsultations.concat(
      (consultGate.isCrossFacility && consultGate.authorized) ? (consultGate.externalItems || []) : []
    );

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Patient Consultation Ledger</h2>
          <div class="text-sub">Historical clinical encounters, SOAP documentation, and status-based actions</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${patient.id}')">
          ${MedoraComponents.getIcon('consultations')} Start Clinical Encounter
        </button>
      </div>

      ${(consultGate.isCrossFacility && !consultGate.authorized) ? `
        <div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Clinical Progress Notes')}</div>
      ` : ''}

      <div class="card" style="padding:0; overflow:visible;">
        <div class="table-responsive" style="overflow:visible;">
          <table class="table consultations-table" style="width: 100%; table-layout: fixed;">
            <thead>
              <tr>
                <th style="width: 12%; white-space:nowrap;">Date & Time</th>
                <th style="width: 12%;">Encounter ID</th>
                <th style="width: 10%;">Type</th>
                <th style="width: 19%;">Chief Complaint</th>
                <th style="width: 18%;">Clinical Assessment</th>
                <th style="width: 8%;">Status</th>
                <th style="width: 21%; text-align:right; white-space:nowrap;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allConsultations.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-secondary);">No clinical consultations recorded for this patient.</td></tr>
              ` : allConsultations.map(c => `
                <tr>
                  <td class="semibold" style="white-space:nowrap;">${c.date} ${c.time ? '· ' + c.time : ''}</td>
                  <td style="font-family:monospace; font-weight:600;">${c.id}</td>
                  <td><span class="tag-chip">${c.type || 'In-Person'}</span></td>
                  <td class="truncate" title="${c.chiefComplaint || ''}">${c.chiefComplaint || 'Clinical evaluation'}</td>
                  <td class="truncate" title="${c.soap ? c.soap.assessment : (c.finalDiagnosis || '')}">${c.soap ? c.soap.assessment : (c.finalDiagnosis || 'Assessment documented')}</td>
                  <td>${MedoraComponents.renderBadge(c.status)}</td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${String(c.id || '').startsWith('EXT-')
                      ? `<span class="tag-chip" style="font-size:11px;">Authorized External Record</span>`
                      : renderConsultationActionCell(c, patient.id)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function toggleCnsMenu(cnsId, event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById(`cns-menu-${cnsId}`);
    const wasOpen = menu && menu.style.display === 'block';
    closeAllCnsMenus();
    if (menu && !wasOpen) {
      menu.style.display = 'block';
    }
  }

  function closeAllCnsMenus() {
    document.querySelectorAll('.cns-dropdown-menu').forEach(m => {
      m.style.display = 'none';
    });
  }

  window.addEventListener('click', () => {
    closeAllCnsMenus();
  });

  function renderTelemedicineList(teleSessions) {
    return `
      <div class="card" style="padding: 0; overflow: hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Scheduled Time</th>
              <th>Patient</th>
              <th>Reason for Visit</th>
              <th>Virtual Room</th>
              <th>Waiting Status</th>
              <th>Session Status</th>
              <th style="text-align: right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${teleSessions.length === 0 ? `
              <tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-secondary);">No telemedicine appointments scheduled.</td></tr>
            ` : teleSessions.map(t => `
              <tr>
                <td class="semibold">${t.date} · ${t.time}</td>
                <td>
                  <div class="avatar-cell">
                    ${MedoraComponents.renderAvatar(t.patientName, null, 28)}
                    <div>
                      <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${t.patientId}')" style="cursor:pointer;">${t.patientName}</div>
                      <div class="text-sub" style="font-size:11px;">${t.patientId} · <span style="font-family:monospace;">${t.mrn || 'MRN-10294'}</span></div>
                    </div>
                  </div>
                </td>
                <td class="truncate" style="max-width: 200px;">${t.reason}</td>
                <td><span class="tag-chip" style="font-family:monospace;">${t.id}</span></td>
                <td>${MedoraComponents.renderBadge(t.waitingStatus)}</td>
                <td>${MedoraComponents.renderBadge(t.status)}</td>
                <td style="text-align: right;">
                  <button class="btn btn-mint btn-sm" onclick="TelemedicinePage.openPreCall('${t.id}')">
                    ${MedoraComponents.getIcon('videoOn')} Join Call
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDirectoryDocumentManagement(documents) {
    const patients = MedoraStore.getPatients();
    const categories = [
      'Laboratory Reports',
      'Imaging Reports',
      'Prescriptions',
      'Clinical Documents',
      'Referral Letters',
      'Medical Certificates',
      'Discharge Summaries',
      'Clinical Images',
      'Other Documents'
    ];

    let filtered = documents || [];
    if (dirDocPatient !== 'all') {
      filtered = filtered.filter(d => d.patientId === dirDocPatient);
    }
    if (dirDocCategory !== 'all') {
      filtered = filtered.filter(d => (d.category || '').toLowerCase() === dirDocCategory.toLowerCase());
    }
    if (dirDocSearch) {
      const q = dirDocSearch.toLowerCase();
      filtered = filtered.filter(d => 
        (d.title && d.title.toLowerCase().includes(q)) ||
        (d.name && d.name.toLowerCase().includes(q)) ||
        (d.id && d.id.toLowerCase().includes(q)) ||
        (d.patientName && d.patientName.toLowerCase().includes(q)) ||
        (d.patientId && d.patientId.toLowerCase().includes(q)) ||
        (d.category && d.category.toLowerCase().includes(q)) ||
        (d.fileName && d.fileName.toLowerCase().includes(q))
      );
    }

    return `
      <!-- Document Management Filter Bar -->
      <div class="card" style="margin-bottom: 16px; padding: 14px 16px;">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 12px; flex: 1; flex-wrap: wrap;">
            <!-- Search Documents -->
            <div class="search-input-wrapper" style="flex: 1; min-width: 240px; max-width: 380px;">
              <span class="search-icon">${MedoraComponents.getIcon('search')}</span>
              <input type="text" class="form-control" id="dir-doc-search" placeholder="Search documents by title, ID, category or patient..." value="${dirDocSearch}" />
            </div>

            <!-- Patient Filter -->
            <select class="form-control" id="dir-doc-patient-filter" style="width: auto; height: 38px; min-width: 170px;">
              <option value="all" ${dirDocPatient === 'all' ? 'selected' : ''}>All Patients</option>
              ${patients.map(p => `<option value="${p.id}" ${dirDocPatient === p.id ? 'selected' : ''}>${p.name} (${p.id})</option>`).join('')}
            </select>

            <!-- Category Filter -->
            <select class="form-control" id="dir-doc-cat-filter" style="width: auto; height: 38px; min-width: 180px;">
              <option value="all" ${dirDocCategory === 'all' ? 'selected' : ''}>All Categories</option>
              ${categories.map(c => `<option value="${c}" ${dirDocCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>

            ${(dirDocSearch || dirDocPatient !== 'all' || dirDocCategory !== 'all') ? `
              <button class="btn btn-secondary btn-sm" id="dir-doc-clear-filters" style="height: 38px;">Clear</button>
            ` : ''}
          </div>

          <button class="btn btn-primary btn-sm" onclick="PatientsPage.openDirectoryUploadDocModal()" style="height: 38px; display: inline-flex; align-items: center; gap: 6px;">
            ${MedoraComponents.getIcon('plus')} Upload Document
          </button>
        </div>
      </div>

      <!-- Document Table -->
      <div class="card" style="padding: 0; overflow: hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Document ID</th>
              <th>Document Name</th>
              <th>Patient Name</th>
              <th>Patient ID</th>
              <th>Document Category</th>
              <th>File Type</th>
              <th>Uploaded Date</th>
              <th>Uploaded By</th>
              <th style="text-align: right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.length === 0 ? `
              <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--text-secondary);">No clinical documents found matching criteria.</td></tr>
            ` : filtered.map(d => `
              <tr>
                <td class="semibold" style="font-family: monospace; font-size: 12px;">${d.id || 'DOC-301'}</td>
                <td>
                  <div class="semibold hover-link" onclick="PatientsPage.previewDocument('${d.id}')" style="cursor: pointer; font-size: 13px;">
                    📄 ${d.title || d.name || 'Clinical Document'}
                  </div>
                  ${d.description ? `<div class="text-sub" style="font-size: 11px;">${d.description}</div>` : ''}
                </td>
                <td>
                  <div class="semibold hover-link" onclick="MedoraRouter.navigate('patients?patientId=${d.patientId}')" style="cursor: pointer;">
                    ${d.patientName || 'Patient Record'}
                  </div>
                </td>
                <td>
                  <span class="tag-chip" style="font-family: monospace; font-size: 11px;">${d.patientId || 'P-10294'}</span>
                </td>
                <td>
                  <span class="badge badge-neutral" style="font-size: 11px;">${d.category || 'Clinical Documents'}</span>
                </td>
                <td>
                  <span class="tag-chip" style="font-size: 11px; font-weight: 600;">${d.fileType || (d.fileName ? d.fileName.split('.').pop().toUpperCase() : 'PDF')}</span>
                </td>
                <td class="text-sub" style="font-size: 12px;">${d.uploadDate || '2026-10-15'}</td>
                <td class="text-sub" style="font-size: 12px;">${d.uploadedBy || 'Dr. Sarah Bennett'}</td>
                <td style="text-align: right;">
                  <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px;">
                    <button class="btn btn-secondary btn-sm" style="padding: 3px 8px; font-size: 11px;" onclick="PatientsPage.previewDocument('${d.id}')" title="View Document">
                      View
                    </button>
                    <button class="btn btn-secondary btn-sm" style="padding: 3px 8px; font-size: 11px;" onclick="PatientsPage.downloadDocument('${d.id}')" title="Download Document">
                      Download
                    </button>
                    <button class="btn btn-secondary btn-sm" style="padding: 3px 8px; font-size: 11px;" onclick="PatientsPage.attachDocumentToEncounter('${d.id}', '${d.patientId}')" title="Attach to Active Encounter">
                      Attach
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function openDirectoryUploadDocModal() {
    const patients = MedoraStore.getPatients();
    const categories = [
      'Laboratory Reports',
      'Imaging Reports',
      'Prescriptions',
      'Clinical Documents',
      'Referral Letters',
      'Medical Certificates',
      'Discharge Summaries',
      'Clinical Images',
      'Other Documents'
    ];

    MedoraComponents.openModal({
      title: 'Upload Clinical Document',
      bodyHtml: `
        <form id="dir-upload-doc-form">
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="dir-upload-patient" required>
              ${patients.map(p => `<option value="${p.id}">[${p.id}] ${p.name} (MRN: ${p.mrn || 'MRN-10294'})</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">Document Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="dir-upload-title" placeholder="e.g., Echocardiogram Diagnostic Report" required />
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">Document Category <span class="required">*</span></label>
            <select class="form-control" id="dir-upload-category" required>
              ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">Description / Clinical Context</label>
            <textarea class="form-control" id="dir-upload-desc" rows="2" placeholder="Brief clinical summary or diagnostic indication..."></textarea>
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">Related Encounter (Optional)</label>
            <select class="form-control" id="dir-upload-encounter">
              <option value="">General Patient Archive (No specific encounter)</option>
              <option value="ENC-2026-1049">ENC-2026-1049 — Comprehensive Cardiology Consultation</option>
              <option value="ENC-2026-1033">ENC-2026-1033 — Urgent Clinical Follow-up</option>
              <option value="ENC-2026-0988">ENC-2026-0988 — Routine Outpatient Review</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 12px;">
            <label class="form-label">File Upload (PDF, PNG, JPG, DICOM)</label>
            <input type="file" class="form-control" id="dir-upload-file" accept=".pdf,.png,.jpg,.jpeg,.dcm" />
          </div>
        </form>
      `,
      confirmText: 'Upload Document',
      cancelText: 'Cancel',
      onConfirm: () => {
        const patientSelect = document.getElementById('dir-upload-patient');
        const patientId = patientSelect ? patientSelect.value : null;
        const titleInput = document.getElementById('dir-upload-title');
        const title = titleInput ? titleInput.value.trim() : '';
        const catSelect = document.getElementById('dir-upload-category');
        const category = catSelect ? catSelect.value : 'Clinical Documents';
        const descInput = document.getElementById('dir-upload-desc');
        const desc = descInput ? descInput.value.trim() : '';
        const encSelect = document.getElementById('dir-upload-encounter');
        const encounter = encSelect ? encSelect.value : '';
        const fileInput = document.getElementById('dir-upload-file');
        const fileName = (fileInput && fileInput.files && fileInput.files[0]) ? fileInput.files[0].name : `${title ? title.replace(/\\s+/g, '_') : 'Clinical_Doc'}.pdf`;

        if (!title) {
          MedoraComponents.showToast('Please provide a document title.', 'error');
          return;
        }

        const newDoc = {
          id: 'DOC-' + Math.floor(1000 + Math.random() * 9000),
          title: title,
          category: category,
          description: desc || 'Clinical document uploaded to patient repository.',
          relatedEncounter: encounter || null,
          fileName: fileName,
          fileType: fileName.split('.').pop().toUpperCase(),
          fileSize: '1.5 MB',
          uploadDate: new Date().toISOString().split('T')[0],
          uploadedBy: 'Dr. Sarah Bennett'
        };

        MedoraStore.addPatientDocument(patientId, newDoc);
        MedoraComponents.showToast(`Document "${title}" uploaded and indexed successfully.`, 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) renderPatientDirectory(currentContainer);
      }
    });
  }

  function attachDocumentToEncounter(docId, patientId) {
    MedoraComponents.showToast(`Document #${docId} successfully attached to active encounter for patient ${patientId}.`, 'success');
  }

  function startConsultation(patientId) {
    MedoraActions.openConsultationWorkspace(patientId);
  }

  function attachDirectoryListeners(container) {
    container.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => {
        currentMainTab = btn.getAttribute('data-tab');
        renderPatientDirectory(container);
      };
    });

    if (currentMainTab === 'documents') {
      const docSearch = container.querySelector('#dir-doc-search');
      if (docSearch) {
        docSearch.oninput = (e) => {
          dirDocSearch = e.target.value;
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) renderPatientDirectory(currentContainer);
        };
      }
      const docPatient = container.querySelector('#dir-doc-patient-filter');
      if (docPatient) {
        docPatient.onchange = (e) => {
          dirDocPatient = e.target.value;
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) renderPatientDirectory(currentContainer);
        };
      }
      const docCat = container.querySelector('#dir-doc-cat-filter');
      if (docCat) {
        docCat.onchange = (e) => {
          dirDocCategory = e.target.value;
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) renderPatientDirectory(currentContainer);
        };
      }
      const docClear = container.querySelector('#dir-doc-clear-filters');
      if (docClear) {
        docClear.onclick = () => {
          dirDocSearch = '';
          dirDocPatient = 'all';
          dirDocCategory = 'all';
          const currentContainer = document.getElementById('page-content');
          if (currentContainer) renderPatientDirectory(currentContainer);
        };
      }
      return;
    }

    const searchInput = container.querySelector('#patient-search-input');
    if (searchInput) {
      searchInput.oninput = (e) => {
        searchTerm = e.target.value;
        const filteredPatients = getFilteredPatients();
        const tabContent = container.querySelector('#patient-tab-content');
        if (tabContent && currentMainTab === 'all') {
          tabContent.innerHTML = renderPatientsTable(filteredPatients);
        }
      };
    }

    const flagSelect = container.querySelector('#patient-flag-filter');
    if (flagSelect) {
      flagSelect.onchange = (e) => {
        flagFilter = e.target.value;
        renderPatientDirectory(container);
      };
    }

    const clearBtn = container.querySelector('#clear-patient-filters');
    if (clearBtn) {
      clearBtn.onclick = () => {
        searchTerm = '';
        flagFilter = 'all';
        renderPatientDirectory(container);
      };
    }
  }

  function getFilteredPatients() {
    let patients = MedoraStore.getPatients();
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      patients = patients.filter(p => 
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.id && p.id.toLowerCase().includes(q)) ||
        (p.mrn && p.mrn.toLowerCase().includes(q)) ||
        (p.phone && p.phone.toLowerCase().includes(q))
      );
    }
    return patients;
  }

  // =========================================================================
  // 2. COMPLETE PATIENT PROFILE (8 PRIMARY TABS + SECONDARY SUB-TABS)
  // =========================================================================
  function renderPatientProfile(container, patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) {
      container.innerHTML = `
        <div class="card" style="padding: 40px; text-align: center;">
          <p>Patient record not found.</p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('patients')">Return to Patients Directory</button>
        </div>
      `;
      return;
    }

    const facility = MedoraStore.getActiveFacility();
    const vitals = patient.vitals || {};
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;
    const patientMrn = patient.mrn || ('MRN-' + (patient.id ? patient.id.replace('P-', '') : '10294'));
    const activeAdmission = (!isPrivate && MedoraStore.getPatientAdmission) ? MedoraStore.getPatientAdmission(patient.id) : null;
    const pendingAdmReq = (!isPrivate && !activeAdmission && MedoraStore.getPatientAdmissionRequest) ? MedoraStore.getPatientAdmissionRequest(patient.id) : null;

    container.innerHTML = `
      <!-- Top Patient Navigation & Context Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 12px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">
          ← Back to Patients Directory
        </button>
        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <button class="btn btn-secondary btn-sm" onclick="PatientsPage.toggleFavorite('${patient.id}')">
            ${patient.isFavorite ? MedoraComponents.getIcon('starFilled') : MedoraComponents.getIcon('star')} 
            ${patient.isFavorite ? 'Favorited' : 'Add to Favorites'}
          </button>
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">
            ${MedoraComponents.getIcon('prescriptions')} New Prescription
          </button>
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}')">
            ${MedoraComponents.getIcon('diagnostic-orders')} Order Diagnostics
          </button>
          <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openAddFollowUpModal('${patient.id}')">
            ${MedoraComponents.getIcon('clock')} Schedule Follow-up
          </button>
          ${isPrivate ? `
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openReferToHospitalModal('${patient.id}')">
              ${MedoraComponents.getIcon('send')} Refer to Hospital
            </button>
          ` : `
            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAssignNursingTaskModal('${patient.id}')">
              ${MedoraComponents.getIcon('tasks-referrals')} Assign Nursing Task
            </button>
            ${!activeAdmission ? `
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRecommendAdmissionModal('${patient.id}')">
                ${MedoraComponents.getIcon('plus')} Recommend Admission
              </button>
            ` : ''}
          `}
          <button class="btn btn-primary btn-sm" onclick="MedoraActions.openConsultationWorkspace('${patient.id}')">
            ${MedoraComponents.getIcon('consultations')} Start Encounter
          </button>

          <!-- More Actions Dropdown Menu -->
          <div style="position: relative; display: inline-block;">
            <button class="btn btn-secondary btn-sm" id="btn-patient-more-actions" onclick="PatientsPage.toggleMoreActionsMenu()">
              More Actions ▾
            </button>
            <div id="patient-more-actions-menu" style="display: none; position: absolute; right: 0; top: 100%; margin-top: 4px; background: #FFFFFF; border: 1px solid var(--border-color); border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); width: 220px; z-index: 100; padding: 4px 0;">
              ${isPrivate ? `
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); BillingPaymentsPage.openGenerateInvoiceModal('${patient.id}')">
                  ${MedoraComponents.getIcon('billing-payments')} Generate Invoice
                </button>
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); PatientsPage.openReferToHospitalModal('${patient.id}')">
                  ${MedoraComponents.getIcon('send')} Refer to Hospital
                </button>
                <div style="border-top: 1px solid var(--border-light); margin: 4px 0;"></div>
              ` : (activeAdmission ? `
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); PatientsPage.openAdmissionDetailsModal('${patient.id}')">
                  ${MedoraComponents.getIcon('eye')} View Admission Details
                </button>
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); PatientsPage.openRequestTransferModal('${patient.id}')">
                  ${MedoraComponents.getIcon('send')} Request Transfer
                </button>
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); PatientsPage.openInitiateDischargeModal('${patient.id}')">
                  ${MedoraComponents.getIcon('fileText')} ${activeAdmission.dischargeStatus === 'Discharge Approved' ? 'View Discharge Summary' : 'Initiate Discharge'}
                </button>
                <div style="border-top: 1px solid var(--border-light); margin: 4px 0;"></div>
              ` : `
                <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.toggleMoreActionsMenu(); PatientsPage.openRecommendAdmissionModal('${patient.id}')">
                  ${MedoraComponents.getIcon('plus')} Recommend Admission
                </button>
              `)}
              <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="MedoraActions.openCreateTaskModal('${patient.id}')">
                ${MedoraComponents.getIcon('tasks-referrals')} Create Clinical Task
              </button>
              <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="MedoraActions.openCreateReferralModal('${patient.id}')">
                ${MedoraComponents.getIcon('tasks-referrals')} Refer Patient
              </button>
              <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer;" onclick="PatientsPage.openRequestAccessModal('${patient.id}')">
                ${MedoraComponents.getIcon('consent')} Request Additional Access
              </button>
              <div style="border-top: 1px solid var(--border-light); margin: 4px 0;"></div>
              <button class="dropdown-item" style="width: 100%; text-align: left; padding: 8px 14px; font-size: 12.5px; background: none; border: none; cursor: pointer; color: var(--critical);" onclick="PatientsPage.openEscalateModal('${patient.id}')">
                ${MedoraComponents.getIcon('alertTriangle')} Escalate Clinical Concern
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Complete Patient Profile Header Card -->
      <div class="card" style="margin-bottom: 20px; padding: 18px 22px;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 16px;">
          <div style="display: flex; align-items: center; gap: 16px;">
            ${MedoraComponents.renderAvatar(patient.name, null, 54)}
            <div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <h1 style="font-size: 20px; margin: 0; font-weight: 700;">${patient.name}</h1>
                <span style="font-family: monospace; font-size: 12.5px; font-weight: 600; color: var(--text-primary); background: #F3F4F6; padding: 2px 8px; border-radius: 4px;">
                  ${patientMrn}
                </span>
                <span class="text-sub" style="font-size: 12px;">ID: ${patient.id}</span>
                ${activeAdmission ? `
                  <span class="badge badge-mint" style="font-size: 11px;">Admitted</span>
                  ${(activeAdmission.transferStatus === 'Transfer Requested' || activeAdmission.transferStatus === 'Pending Transfer') ? `<span class="badge badge-warning" style="font-size: 11px;">${activeAdmission.transferStatus}</span>` : ''}
                  ${activeAdmission.dischargeStatus === 'Discharge Approved' ? `<span class="badge badge-mint" style="font-size: 11px;">Discharge Approved</span>` : ''}
                ` : pendingAdmReq ? `
                  <span class="badge badge-warning" style="font-size: 11px;">Pending Admission</span>
                ` : `
                  <span class="tag-chip" style="font-size: 11px; background: #EEF3F0; color: var(--text-primary); font-weight: 600;">
                    ${patient.status || 'Active Outpatient'}
                  </span>
                `}
                ${patient.flags ? patient.flags.map(f => `
                  <span class="badge ${f === 'High Risk' ? 'badge-critical' : (f === 'VIP' ? 'badge-warning' : 'badge-neutral')}" style="font-size: 11px;">
                    ${f}
                  </span>
                `).join('') : ''}
              </div>
              <div style="font-size: 12.5px; color: var(--text-secondary); margin-top: 6px; line-height: 1.5;">
                DOB: <strong>${patient.dob || 'Not Recorded'}</strong> · 
                Age: <strong>${patient.age != null && patient.age !== '' ? patient.age : '—'}y</strong> · 
                Gender: <strong>${patient.gender || 'Unknown'}</strong> · 
                Blood Group: <strong>${patient.bloodGroup || 'O+'}</strong> · 
                Phone: <strong>${patient.phone || '(312) 555-0192'}</strong> · 
                Email: <strong>${patient.email || (patient.name.toLowerCase().replace(/[^a-z]/g, '.') + '@example.com')}</strong>
              </div>
            </div>
          </div>
          <div style="text-align: right;">
            <div style="font-size: 11px; text-transform: uppercase; font-weight: 600; color: var(--text-muted); margin-bottom: 4px;">Overall Consent Status</div>
            ${MedoraComponents.renderBadge(patient.consentStatus || 'Approved')}
            <div style="font-size: 11.5px; color: var(--text-secondary); margin-top: 4px;">Facility: <strong>${facility.name}</strong></div>
          </div>
        </div>
      </div>

      <!-- 8 Primary Navigation Tabs -->
      <div class="tabs-header" style="margin-bottom: 16px;">
        <button class="tab-btn ${currentPrimaryTab === 'overview' ? 'active' : ''}" data-ptab="overview">
          Overview
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'records' ? 'active' : ''}" data-ptab="records">
          Medical Records
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'consultations' ? 'active' : ''}" data-ptab="consultations">
          Consultations
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'vitals' ? 'active' : ''}" data-ptab="vitals">
          Vitals & RPM
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'treatment' ? 'active' : ''}" data-ptab="treatment">
          Treatment
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'documents' ? 'active' : ''}" data-ptab="documents">
          Documents
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'followups' ? 'active' : ''}" data-ptab="followups">
          Follow-ups
        </button>
        <button class="tab-btn ${currentPrimaryTab === 'consent' ? 'active' : ''}" data-ptab="consent">
          Consent & Access
        </button>
      </div>

      <!-- Active Primary Tab Workspace Container -->
      <div id="patient-workspace-view">
        ${renderPrimaryTabWorkspace(patient, currentPrimaryTab)}
      </div>
    `;

    attachProfileTabListeners(container, patient);
  }

  function renderPrimaryTabWorkspace(patient, primaryTab) {
    switch (primaryTab) {
      case 'overview': return renderOverviewTab(patient);
      case 'records': return renderMedicalRecordsWorkspace(patient);
      case 'consultations': return renderConsultationsWorkspace(patient);
      case 'vitals': return renderVitalsWorkspace(patient);
      case 'treatment': return renderTreatmentWorkspace(patient);
      case 'documents': return renderDocumentsWorkspace(patient);
      case 'followups': return renderFollowupsWorkspace(patient);
      case 'consent': return renderConsentWorkspace(patient);
      default: return renderOverviewTab(patient);
    }
  }

  // =========================================================================
  // 3. TAB 1: OVERVIEW SCREEN (ALL 14 CLINICAL INFORMATION SECTIONS)
  // =========================================================================
  function getExternalGate(patient, categoryKey) {
    const access = (MedoraStore.checkExternalCategoryAccess)
      ? MedoraStore.checkExternalCategoryAccess(patient, categoryKey)
      : { isCrossFacility: false, authorized: true };
    const externalItems = (access.isCrossFacility && access.authorized && MedoraStore.getAuthorizedExternalRecords)
      ? MedoraStore.getAuthorizedExternalRecords(patient, categoryKey)
      : [];
    return Object.assign({}, access, { externalItems });
  }

  function renderRestrictedExternalNotice(patient, categoryLabel = '') {
    const catArg = categoryLabel ? `, '${escapeHtml(categoryLabel)}'` : '';
    return `
      <div style="padding: 12px 14px; border: 1px solid var(--border-color); border-radius: 6px; background: #FAFBFB; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 8px;">
        <div style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.45;">
          This information belongs to another MEDORA facility and requires additional authorized clinical access.
        </div>
        <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${escapeHtml(patient.id)}'${catArg})">
          Request Access
        </button>
      </div>
    `;
  }

  function renderOverviewTab(patient) {
    const vitals = patient.vitals || {};
    const facility = MedoraStore.getActiveFacility();
    const activeCarePlans = MedoraStore.getCarePlans().filter(cp => cp.patientId === patient.id && cp.status !== 'Closed');
    const recentConsultations = MedoraStore.getConsultations().filter(c => c.patientId === patient.id).slice(0, 3);
    const recentLabs = MedoraStore.getLabOrders().filter(l => l.patientId === patient.id).slice(0, 3);
    const followUps = MedoraStore.getFollowUps(patient.id).filter(f => f.status !== 'Completed').slice(0, 3);
    const alerts = MedoraStore.getAlerts().filter(a => a.patientId === patient.id);
    const docs = MedoraStore.getPatientDocuments(patient.id).slice(0, 3);
    const medications = (patient.medications || []).map(getMedicationObj);
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;
    const activeAdmission = (!isPrivate && MedoraStore.getPatientAdmission) ? MedoraStore.getPatientAdmission(patient.id) : null;
    const pendingAdmReq = (!isPrivate && !activeAdmission && MedoraStore.getPatientAdmissionRequest) ? MedoraStore.getPatientAdmissionRequest(patient.id) : null;
    const privateBilling = (isPrivate && MedoraStore.getPatientBillingHistory) ? MedoraStore.getPatientBillingHistory(patient.id) : null;
    const cfMeta = (MedoraStore.getCrossFacilityOverviewMeta) ? MedoraStore.getCrossFacilityOverviewMeta(patient) : null;
    const diagGate = getExternalGate(patient, 'diagnoses');
    const rxGate = getExternalGate(patient, 'medications');
    const consultGate = getExternalGate(patient, 'consultations');
    const labGate = getExternalGate(patient, 'labs');
    const planGate = getExternalGate(patient, 'treatmentPlans');
    const docGate = getExternalGate(patient, 'documents');
    const ghanaInfo = (typeof MedoraStore.getPatientGhanaCardInfo === 'function')
      ? MedoraStore.getPatientGhanaCardInfo(patient)
      : { isAuthorized: true, ghanaCardNumber: patient.ghanaCardId || null, document: patient.ghanaCardDocument || null };

    const smallDocIcon = MedoraComponents.getIcon('fileText')
      .replace('width="18"', 'width="14"')
      .replace('height="18"', 'height="14"');
    const smallEyeIcon = MedoraComponents.getIcon('eye')
      .replace('width="18"', 'width="14"')
      .replace('height="18"', 'height="14"');

    let ghanaCardNumberHtml = '';
    let ghanaCardDocumentHtml = '';
    if (!ghanaInfo.isAuthorized) {
      ghanaCardNumberHtml = `<span style="color: var(--text-muted); font-style: italic;">Restricted (Consent Required)</span>`;
      ghanaCardDocumentHtml = `<span style="color: var(--text-muted); font-style: italic;">Restricted (Consent Required)</span>`;
    } else {
      ghanaCardNumberHtml = ghanaInfo.ghanaCardNumber
        ? `<span style="font-family: monospace; font-weight: 600;">${escapeHtml(ghanaInfo.ghanaCardNumber)}</span>`
        : `<span style="color: var(--text-muted);">Not Provided</span>`;

      if (ghanaInfo.document && ghanaInfo.document.fileName) {
        ghanaCardDocumentHtml = `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;">
            <span style="display: inline-flex; align-items: center; gap: 6px; min-width: 0; color: var(--text-primary);">
              <span style="display: inline-flex; align-items: center; color: var(--text-secondary); flex-shrink: 0;">${smallDocIcon}</span>
              <span style="word-break: break-word;">${escapeHtml(ghanaInfo.document.fileName)}</span>
            </span>
            <button type="button" class="btn btn-secondary btn-sm" style="height: 26px; padding: 2px 10px; font-size: 11.5px; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; flex-shrink: 0;" onclick="PatientsPage.viewGhanaCardDocument('${escapeHtml(patient.id)}')">
              ${smallEyeIcon} View Document
            </button>
          </div>
        `;
      } else {
        ghanaCardDocumentHtml = `<span style="color: var(--text-muted);">No Document Uploaded</span>`;
      }
    }

    return `
      ${activeAdmission ? `
        <!-- Compact Inpatient Admission Information (Admitted Patients Only) -->
        <div class="card" style="margin-bottom: 18px; padding: 16px 20px;">
          <div class="card-header" style="margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div class="card-title" style="margin:0;">${MedoraComponents.getIcon('building')} Admission Information</div>
              ${MedoraComponents.renderBadge(activeAdmission.admissionStatus)}
              ${(activeAdmission.transferStatus && activeAdmission.transferStatus !== 'None') ? MedoraComponents.renderBadge(activeAdmission.transferStatus) : ''}
              ${MedoraComponents.renderBadge(activeAdmission.dischargeStatus)}
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAssignNursingTaskModal('${patient.id}')">
                ${MedoraComponents.getIcon('tasks-referrals')} Assign Nursing Task
              </button>
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openAdmissionDetailsModal('${patient.id}')">
                ${MedoraComponents.getIcon('eye')} View Admission Details
              </button>
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestTransferModal('${patient.id}')" ${(activeAdmission.transferStatus === 'Transfer Requested' || activeAdmission.transferStatus === 'Pending Transfer') ? 'disabled title="Pending transfer request already submitted"' : ''}>
                ${MedoraComponents.getIcon('send')} Request Transfer
              </button>
              <button class="btn btn-primary btn-sm" onclick="PatientsPage.openInitiateDischargeModal('${patient.id}')">
                ${MedoraComponents.getIcon('fileText')} ${activeAdmission.dischargeStatus === 'Discharge Approved' ? 'View Discharge Summary' : 'Initiate Discharge'}
              </button>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px 16px; font-size: 12.5px; color: var(--text-primary);">
            <div><strong>Admission ID:</strong> <span style="font-family:monospace; font-weight:600;">${activeAdmission.id}</span></div>
            <div><strong>Admission Type:</strong> ${activeAdmission.admissionType}</div>
            <div><strong>Admission Date &amp; Time:</strong> ${activeAdmission.admissionDateTime}</div>
            <div><strong>Current Hospital:</strong> ${activeAdmission.facilityName || facility.name}</div>
            <div><strong>Current Ward:</strong> ${activeAdmission.ward}</div>
            <div><strong>Room Number:</strong> ${activeAdmission.room || 'N/A'}</div>
            <div><strong>Bed Number:</strong> <span style="font-family:monospace; font-weight:600;">${activeAdmission.bedNumber}</span> <span class="text-sub" style="font-size:11px;">(Read-Only)</span></div>
            <div><strong>Assigned Doctor:</strong> ${activeAdmission.assignedDoctor}</div>
            <div><strong>Expected Stay Duration:</strong> ${activeAdmission.expectedStayDuration}</div>
            <div><strong>Admission Status:</strong> ${activeAdmission.admissionStatus}</div>
            <div><strong>Transfer Status:</strong> ${activeAdmission.transferStatus || 'None'}</div>
            <div><strong>Clinical Discharge Status:</strong> ${activeAdmission.clinicalDischargeStatus || activeAdmission.dischargeStatus || 'Not Initiated'}</div>
            <div><strong>Administrative Discharge Status:</strong> ${activeAdmission.administrativeDischargeStatus || 'Pending Processing'}</div>
            ${!facility.isPrivatePractice ? `<div><strong>Discharge Billing Status (Read-Only):</strong> ${activeAdmission.dischargeBillingStatus || 'Final Bill Pending'}</div>` : ''}
          </div>
          <div style="margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--border-light); font-size: 12.5px;">
            <strong>Admission Reason:</strong> ${activeAdmission.reason}
          </div>
          ${activeAdmission.dischargeStatus === 'Discharge Approved' && activeAdmission.dischargeSummary ? `
            <div style="margin-top: 8px; padding: 8px 12px; background: #FAFBFB; border: 1px solid var(--border-light); border-radius: 6px; font-size: 12px; color: var(--text-secondary);">
              <strong>Clinical Discharge Approved:</strong> Approved by ${activeAdmission.dischargeSummary.approvedBy} (${activeAdmission.dischargeSummary.approvedByMedoraId || 'MED-DOC-001'}) on ${activeAdmission.dischargeSummary.approvedAt}. Administrative Status: <strong>${activeAdmission.administrativeDischargeStatus || 'Pending Processing'}</strong> · Billing: <strong>${activeAdmission.dischargeBillingStatus || 'Final Bill Pending'}</strong> (Read-Only).
            </div>
          ` : ''}
        </div>
      ` : pendingAdmReq ? `
        <!-- Pending Admission Recommendation Notice (Non-Admitted Patient) -->
        <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:13.5px;">Admission Recommendation Submitted (${pendingAdmReq.id})</strong>
                ${MedoraComponents.renderBadge('Pending Admission')}
              </div>
              <div class="text-sub" style="margin-top:3px; font-size:12px;">
                Type: <strong>${pendingAdmReq.admissionType}</strong> · Recommended Ward/Dept: <strong>${pendingAdmReq.recommendedDepartment}</strong> · Requested: ${pendingAdmReq.dateTime} · Reason: ${pendingAdmReq.clinicalReason}
              </div>
            </div>
            <span class="text-sub" style="font-size:11.5px;">Awaiting Reception Portal ward/bed allocation</span>
          </div>
        </div>
      ` : ''}

      ${isPrivate && privateBilling ? `
        <!-- Compact Private Practice Billing & Payment History -->
        <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
          <div class="card-header" style="margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div class="card-title" style="margin:0;">${MedoraComponents.getIcon('billing-payments')} Consultation Invoices &amp; Payment History</div>
              <span class="tag-chip">Billed: $${privateBilling.totalBilled.toFixed(2)}</span>
              <span class="tag-chip">Paid: $${privateBilling.totalPaid.toFixed(2)}</span>
              ${privateBilling.outstandingBalance > 0 ? `<span class="badge badge-warning">Balance Due: $${privateBilling.outstandingBalance.toFixed(2)}</span>` : `<span class="badge badge-mint">Settled</span>`}
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-primary btn-sm" onclick="BillingPaymentsPage.openGenerateInvoiceModal('${patient.id}')">
                ${MedoraComponents.getIcon('plus')} Generate Invoice
              </button>
              <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('billing-payments')">Open Billing Desk</button>
            </div>
          </div>
          ${privateBilling.invoices.length === 0 ? `
            <div style="font-size:12px; color:var(--text-secondary);">No private practice consultation invoices recorded yet for ${patient.name}.</div>
          ` : `
            <div class="table-responsive">
              <table class="table" style="font-size:12px;">
                <thead>
                  <tr>
                    <th>Invoice ID</th>
                    <th>Consultation Type</th>
                    <th>Date</th>
                    <th>Fee</th>
                    <th>Paid</th>
                    <th>Balance</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${privateBilling.invoices.map(inv => `
                    <tr>
                      <td style="font-family:monospace; font-weight:600;">${inv.id}</td>
                      <td>${inv.consultationType}</td>
                      <td>${inv.consultationDate || inv.issueDate}</td>
                      <td class="semibold">$${Number(inv.amount || 0).toFixed(2)}</td>
                      <td>$${Number(inv.paidAmount || 0).toFixed(2)}</td>
                      <td>$${Number(inv.balanceAmount || 0).toFixed(2)}</td>
                      <td>${MedoraComponents.renderBadge(inv.status)}</td>
                      <td style="text-align:right;">
                        ${Number(inv.balanceAmount || 0) > 0
                          ? `<button class="btn btn-primary btn-sm" onclick="BillingPaymentsPage.openRecordPaymentModal('${inv.id}')">Record Payment</button>`
                          : `<button class="btn btn-secondary btn-sm" onclick="BillingPaymentsPage.openReceiptModal('${inv.id}')">Receipt</button>`}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      ` : ''}

      ${!isPrivate ? (() => {
        const patNursingTasks = (MedoraStore.getTasks ? MedoraStore.getTasks() : []).filter(t => t.patientId === patient.id && (t.isNursingTask || t.role === 'Nurse'));
        return `
          <!-- Compact Patient Nursing Tasks Section -->
          <div class="card" style="margin-bottom: 18px; padding: 14px 18px;">
            <div class="card-header" style="margin-bottom: 10px; flex-wrap: wrap; gap: 10px;">
              <div class="card-title" style="margin:0;">${MedoraComponents.getIcon('tasks-referrals')} Nursing Tasks (${patNursingTasks.length})</div>
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openAssignNursingTaskModal('${patient.id}')">
                ${MedoraComponents.getIcon('plus')} Assign Nursing Task
              </button>
            </div>
            ${patNursingTasks.length === 0 ? `
              <div style="font-size:12px; color:var(--text-secondary);">No nursing or surgery preparation tasks assigned for ${patient.name} at ${facility.name}.</div>
            ` : `
              <div class="table-responsive">
                <table class="table" style="font-size:12px;">
                  <thead>
                    <tr>
                      <th>Task Title</th>
                      <th>Assigned Nurse</th>
                      <th>Priority</th>
                      <th>Due Date</th>
                      <th>Status</th>
                      <th style="text-align:right;">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${patNursingTasks.map(nt => {
                      const overdue = MedoraStore.isTaskOverdue && MedoraStore.isTaskOverdue(nt);
                      return `
                        <tr>
                          <td>
                            <div class="semibold">${nt.taskTitle || nt.title}</div>
                            ${nt.taskType ? `<div class="text-sub">${nt.taskType}</div>` : ''}
                          </td>
                          <td>${nt.assignedToNurseName || nt.assignee}</td>
                          <td>${MedoraComponents.renderBadge(nt.priority)}</td>
                          <td>${nt.dueDate}${nt.dueTime ? ' · ' + nt.dueTime : ''}</td>
                          <td>
                            ${MedoraComponents.renderBadge(nt.status)}
                            ${overdue ? `<span class="badge badge-critical" style="font-size:10px; margin-left:4px;">Overdue</span>` : ''}
                          </td>
                          <td style="text-align:right;">
                            <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNursingTaskDetailsModal('${nt.id}')">View Details</button>
                          </td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        `;
      })() : ''}

      ${cfMeta ? `
        <!-- Compact Cross-Facility Registration Information (Cross-Facility Patients Only) -->
        <div class="card" style="margin-bottom: 18px; padding: 16px 20px;">
          <div class="card-header" style="margin-bottom: 12px; flex-wrap: wrap; gap: 10px;">
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <div class="card-title" style="margin:0;">${MedoraComponents.getIcon('building')} Cross-Facility Registration Information</div>
              ${MedoraComponents.renderBadge(cfMeta.registrationStatus)}
              ${MedoraComponents.renderBadge(cfMeta.crossFacilityConsentStatus)}
            </div>
            <div style="display:flex; align-items:center; gap:8px;">
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${escapeHtml(patient.id)}')">
                ${MedoraComponents.getIcon('key')} Request Access
              </button>
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('consent')">
                View Consent Matrix
              </button>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px 18px; font-size: 12.5px; color: var(--text-primary);">
            <div>
              <div class="text-sub" style="font-size: 11px;">Universal Medora ID</div>
              <div class="semibold" style="font-family: monospace;">${escapeHtml(cfMeta.universalMedoraId)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Current Hospital Patient ID</div>
              <div class="semibold" style="font-family: monospace;">${escapeHtml(cfMeta.localPatientId)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Current Hospital</div>
              <div class="semibold">${escapeHtml(cfMeta.currentHospital)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Source Hospital</div>
              <div class="semibold">${escapeHtml(cfMeta.sourceHospital)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Registration Status</div>
              <div style="margin-top: 2px;">${MedoraComponents.renderBadge(cfMeta.registrationStatus)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Cross-Facility Consent Status</div>
              <div style="margin-top: 2px;">${MedoraComponents.renderBadge(cfMeta.crossFacilityConsentStatus)}</div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Approved Data Categories</div>
              <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top: 3px;">
                ${(cfMeta.approvedDataCategories || []).map(cat => `<span class="tag-chip" style="font-size:10.5px;">${escapeHtml(cat)}</span>`).join('')}
              </div>
            </div>
            <div>
              <div class="text-sub" style="font-size: 11px;">Consent Validity</div>
              <div class="semibold">${escapeHtml(cfMeta.consentValidity)}</div>
            </div>
          </div>
        </div>
      ` : ''}

      <div class="patient-overview-grid">
        <!-- 1. Personal Information Panel -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('user')} Personal & Demographic Information</div>
          </div>
          <div style="font-size: 12.5px; line-height: 1.8; color: var(--text-primary);">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
              <div><strong>DOB:</strong> ${patient.dob || '1968-05-12'}</div>
              <div><strong>Age:</strong> ${patient.age || '58'} years</div>
              <div><strong>Gender:</strong> ${patient.gender || 'Male'}</div>
              <div><strong>Blood Group:</strong> <span class="tag-chip">${patient.bloodGroup || 'O+'}</span></div>
              <div><strong>Marital Status:</strong> Married</div>
              <div><strong>Preferred Language:</strong> English</div>
              <div><strong>Emergency Contact:</strong> Eleanor Vance (Spouse) · (312) 555-0199</div>
              <div><strong>Primary Facility:</strong> ${facility.name}</div>
            </div>
            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-light);">
              <strong>Residential Address:</strong> 742 Evergreen Terrace, Chicago, IL 60601
            </div>
            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border-light); display: flex; flex-direction: column; gap: 6px;">
              <div><strong>Ghana Card Number:</strong> ${ghanaCardNumberHtml}</div>
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <strong style="flex-shrink: 0;">Ghana Card Document:</strong>
                <div style="flex: 1; min-width: 220px;">${ghanaCardDocumentHtml}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Active Diagnoses and Chronic Conditions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('activity')} Active Diagnoses & Chronic Conditions</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('records', 'diagnoses')">View All</button>
          </div>
          ${(() => {
            const localDiagList = diagGate.isCrossFacility
              ? (patient.diagnoses || [])
              : (patient.diagnoses || (patient.conditions || []).map(c => ({ name: c, icd: 'E11.9', status: 'Active', category: 'Chronic' })));
            const extDiagList = (diagGate.isCrossFacility && diagGate.authorized)
              ? (diagGate.externalItems || []).map(d => ({ name: d.description || d.name, icd: d.code || d.icd || 'I25.10', status: d.status || 'Active', category: d.recordedAt || 'Authorized External' }))
              : [];
            const combinedDiag = localDiagList.concat(extDiagList);
            return `
              <ul style="list-style: none; padding: 0; margin: 0;">
                ${combinedDiag.map(d => `
                  <li style="padding: 10px 0; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div class="semibold" style="font-size: 13px;">${typeof d === 'string' ? d : d.name}</div>
                      <div class="text-sub" style="font-size: 11px;">ICD-10: <span style="font-family:monospace; font-weight:600;">${d.icd || 'E11.9'}</span> · ${d.category || 'Chronic Condition'}</div>
                    </div>
                    <span class="badge badge-mint">${d.status || 'Active'}</span>
                  </li>
                `).join('')}
              </ul>
              ${(diagGate.isCrossFacility && !diagGate.authorized) ? renderRestrictedExternalNotice(patient, 'Diagnoses & Problem List') : ''}
            `;
          })()}
        </div>

        <!-- 3. Known Allergies & Adverse Reactions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('alertTriangle')} Known Allergies & Adverse Reactions</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('records', 'allergies')">Manage</button>
          </div>
          <ul style="list-style: none; padding: 0; margin: 0;">
            ${(patient.allergiesDetail || (patient.allergies || ['NKDA']).map(a => ({ allergen: a, reaction: a.includes('NKDA') ? 'None' : 'Anaphylaxis', severity: a.includes('NKDA') ? 'Verified Negative' : 'Severe' }))).map(a => `
              <li style="padding: 10px 0; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div class="semibold" style="font-size: 13px; color: ${a.severity === 'Severe' ? 'var(--critical)' : 'var(--text-primary)'};">
                    ${a.allergen}
                  </div>
                  <div class="text-sub" style="font-size: 11px;">Reaction: ${a.reaction}</div>
                </div>
                <span class="tag-chip" style="font-size: 11px; font-weight: 600;">${a.severity}</span>
              </li>
            `).join('')}
          </ul>
        </div>

        <!-- 4. Current Active Medications (CLEAN STRING FORMATTING, NO [object Object]) -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('prescriptions')} Current Active Medications</div>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">+ New Rx</button>
              <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('treatment', 'prescriptions')">View All</button>
            </div>
          </div>
          ${(() => {
            const localRxList = medications;
            const extRxList = (rxGate.isCrossFacility && rxGate.authorized)
              ? (rxGate.externalItems || []).map(r => ({ name: r.medication || r.name, dosage: r.dosage || '', route: r.route || 'Oral', freq: r.physician ? `Source: ${r.physician}` : 'Authorized External', status: r.status || 'Active' }))
              : [];
            const visibleRx = (rxGate.isCrossFacility && !rxGate.authorized)
              ? localRxList.filter(m => m && m._localCreated)
              : localRxList.concat(extRxList);
            return `
              <ul style="list-style: none; padding: 0; margin: 0;">
                ${visibleRx.length === 0 && !(rxGate.isCrossFacility && !rxGate.authorized) ? `
                  <li style="padding:16px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No active prescriptions documented.</li>
                ` : visibleRx.map(m => `
                  <li style="padding: 10px 0; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
                    <div>
                      <div class="semibold" style="font-size: 13px; color: var(--text-primary);">
                        ${formatMedicationText(m)}
                      </div>
                      <div class="text-sub" style="font-size: 11px;">
                        Route: ${m.route || 'Oral'} · Sig: ${m.freq || 'Daily'} · Refills: Authorized
                      </div>
                    </div>
                    <span class="badge badge-mint" style="font-size: 10.5px;">${m.status || 'Active'}</span>
                  </li>
                `).join('')}
              </ul>
              ${(rxGate.isCrossFacility && !rxGate.authorized) ? renderRestrictedExternalNotice(patient, 'Medications & Rx Orders') : ''}
            `;
          })()}
        </div>

        <!-- 5. Recent Recorded Vitals Panel -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('activity')} Recent Recorded Vitals</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('vitals', 'recorded')">Add / Edit Vitals</button>
          </div>
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 10px;">
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">Blood Pressure</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.bp || '124/82 mmHg'}</div>
            </div>
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">Heart Rate</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.hr || vitals.pulse || '72 bpm'}</div>
            </div>
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">SpO2 Saturation</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.spo2 || '98%'}</div>
            </div>
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">Body Temp</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.temp || '98.6°F'}</div>
            </div>
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">Resp. Rate</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.rr || '16 /min'}</div>
            </div>
            <div style="background: #F9FAFB; padding: 10px; border-radius: 6px; border: 1px solid var(--border-light);">
              <div class="text-sub" style="font-size: 11px;">Blood Glucose</div>
              <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">${vitals.bloodGlucose || '104 mg/dL'}</div>
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; background: #EEF3F0; padding: 8px 12px; border-radius: 6px; font-size: 12px;">
            <span>Weight: <strong>${vitals.weight || '76 kg'}</strong> · Height: <strong>${vitals.height || '178 cm'}</strong></span>
            <span style="font-weight: 700; color: var(--mint-text);">Auto BMI: ${vitals.bmi || '24.0'} kg/m²</span>
          </div>
        </div>

        <!-- 6. Family & Social History -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('fileText')} Family History & Social Determinants</div>
          </div>
          <div style="font-size: 12.5px; line-height: 1.6; color: var(--text-primary);">
            <p style="margin: 0 0 6px 0;"><strong>Cardiovascular:</strong> Paternal history of myocardial infarction at age 58. Maternal history of essential hypertension.</p>
            <p style="margin: 0 0 6px 0;"><strong>Endocrine:</strong> Type 2 Diabetes Mellitus confirmed in maternal grandmother.</p>
            <p style="margin: 0 0 6px 0;"><strong>Social Determinants:</strong> Former smoker (quit 2018). Consumes 1-2 units alcohol weekly. High adherence to Mediterranean diet.</p>
            <p style="margin: 0;"><strong>Physical Activity:</strong> Moderate aerobic walking 30 minutes, 4 days/week.</p>
          </div>
        </div>

        <!-- 7. Recent Consultations -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('consultations')} Recent Consultations</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('consultations', 'history')">Encounter History</button>
          </div>
          ${(() => {
            const visibleConsults = recentConsultations.concat((consultGate.isCrossFacility && consultGate.authorized) ? (consultGate.externalItems || []) : []).slice(0, 4);
            return `
              ${visibleConsults.length === 0 && !(consultGate.isCrossFacility && !consultGate.authorized) ? `
                <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No previous consultations on record.</div>
              ` : visibleConsults.length > 0 ? `
                <table class="table" style="font-size: 12px;">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Type</th>
                      <th>Chief Complaint</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${visibleConsults.map(c => `
                      <tr>
                        <td class="semibold">${c.date}</td>
                        <td><span class="tag-chip">${c.type}</span></td>
                        <td class="truncate" style="max-width: 140px;">${c.chiefComplaint}</td>
                        <td>${MedoraComponents.renderBadge(c.status)}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
              ${(consultGate.isCrossFacility && !consultGate.authorized) ? renderRestrictedExternalNotice(patient, 'Clinical Progress Notes') : ''}
            `;
          })()}
        </div>

        <!-- 8. Recent Diagnostic Reports -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('diagnostic-orders')} Recent Diagnostic Reports</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('records', 'labs')">All Reports</button>
          </div>
          ${(() => {
            const visibleLabs = recentLabs.concat((labGate.isCrossFacility && labGate.authorized) ? (labGate.externalItems || []) : []).slice(0, 4);
            return `
              ${visibleLabs.length === 0 && !(labGate.isCrossFacility && !labGate.authorized) ? `
                <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No diagnostic reports available.</div>
              ` : visibleLabs.length > 0 ? `
                <table class="table" style="font-size: 12px;">
                  <thead>
                    <tr>
                      <th>Test Name</th>
                      <th>Order Date</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${visibleLabs.map(l => `
                      <tr>
                        <td class="semibold">${l.testName || (l.tests && l.tests[0]) || 'Laboratory Panel'}</td>
                        <td>${l.date || l.orderDate || '2026-11-20'}</td>
                        <td>${MedoraComponents.renderBadge(l.status)}</td>
                        <td>
                          ${String(l.id || '').startsWith('EXT-')
                            ? `<span class="tag-chip" style="font-size:10.5px;">External Result</span>`
                            : `<button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="MedoraActions.openDiagnosticReportModal('${l.id}')">View</button>`}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              ` : ''}
              ${(labGate.isCrossFacility && !labGate.authorized) ? renderRestrictedExternalNotice(patient, 'Laboratory & Pathology') : ''}
            `;
          })()}
        </div>

        <!-- 9. Active Care Plans -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('care-management')} Active Care Plans</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('treatment', 'careplans')">View Plans</button>
          </div>
          ${(() => {
            const visiblePlans = activeCarePlans.concat((planGate.isCrossFacility && planGate.authorized) ? (planGate.externalItems || []) : []);
            return `
              ${visiblePlans.length === 0 && !(planGate.isCrossFacility && !planGate.authorized) ? `
                <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">Not enrolled in any active disease management plans.</div>
              ` : visiblePlans.map(cp => `
                <div style="padding: 10px 0; border-bottom: 1px solid var(--border-light);">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <span class="semibold" style="font-size: 13px;">${cp.title}</span>
                    <span style="font-size: 11px; font-weight: 700; color: var(--mint-text);">${cp.progress}%</span>
                  </div>
                  <div class="progress-bar-container" style="height: 6px; margin-bottom: 6px;">
                    <div class="progress-bar-fill mint" style="width: ${cp.progress}%;"></div>
                  </div>
                  <div class="text-sub" style="font-size: 11px;">Lead: ${cp.assignedDoctor || 'Dr. Sarah Bennett'} · Goals: ${Array.isArray(cp.goals) ? cp.goals.slice(0, 2).join(', ') : (cp.goals || 'Clinical goals established')}</div>
                </div>
              `).join('')}
              ${(planGate.isCrossFacility && !planGate.authorized) ? renderRestrictedExternalNotice(patient, 'Treatment & Care Plans') : ''}
            `;
          })()}
        </div>

        <!-- 10. Current Care Program -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('care-management')} Current Care Program</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openEnrollCareProgramModal('${patient.id}')">Manage Enrollment</button>
          </div>
          <div style="font-size: 12.5px; line-height: 1.5; color: var(--text-primary);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <strong style="font-size: 13px;">${patient.careProgram || 'Comprehensive Chronic Care Program (CCM)'}</strong>
              <span class="badge badge-mint">Enrolled</span>
            </div>
            <p style="margin: 0 0 6px 0; color: var(--text-secondary);">
              Enrollment Date: <strong>2025-10-15</strong> · Target Phase: <strong>Stabilization & Glycemic Control</strong>
            </p>
            <div style="background: #FAFBFB; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border-light); font-size: 11.5px;">
              Remote biometric monitoring threshold: Systolic BP < 135 mmHg, HbA1c < 7.0%.
            </div>
          </div>
        </div>

        <!-- 11. Upcoming Follow-ups -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('clock')} Upcoming Follow-ups</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openAddFollowUpModal('${patient.id}')">+ Schedule</button>
          </div>
          ${followUps.length === 0 ? `
            <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No upcoming follow-up appointments scheduled.</div>
          ` : followUps.map(f => `
            <div style="padding: 10px 0; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div class="semibold" style="font-size: 12.5px;">${f.type || 'Clinical Follow-up'}</div>
                <div class="text-sub" style="font-size: 11px;">Target: <strong>${f.dueDate || f.followUpDate || f.date || '2026-12-05'}</strong> · ${f.reason || 'Routine follow-up'}</div>
              </div>
              <button class="btn btn-mint btn-sm" style="padding: 3px 8px; font-size: 11px;" onclick="PatientsPage.completeFollowUp('${f.id}', '${patient.id}')">
                Complete
              </button>
            </div>
          `).join('')}
        </div>

        <!-- 12. Clinical Alerts -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('clinical-alerts')} Active Clinical Alerts</div>
            <button class="btn btn-secondary btn-sm" style="color:var(--critical);" onclick="PatientsPage.openEscalateModal('${patient.id}')">Escalate Concern</button>
          </div>
          ${alerts.length === 0 ? `
            <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No active critical alerts for this patient.</div>
          ` : alerts.map(a => `
            <div style="padding: 10px; margin-bottom: 8px; border-radius: 6px; background: ${a.severity === 'Critical' ? '#FEF2F2' : '#FFFBEB'}; border: 1px solid ${a.severity === 'Critical' ? '#F87171' : '#FDE68A'};">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <strong style="font-size:12px; color:${a.severity === 'Critical' ? 'var(--critical)' : 'var(--warning-text)'};">${a.severity.toUpperCase()}: ${a.type}</strong>
                <span class="tag-chip" style="font-size:10px;">${a.time}</span>
              </div>
              <div style="font-size:11.5px; margin-top:4px; color:var(--text-primary); line-height:1.35;">${a.description}</div>
            </div>
          `).join('')}
        </div>

        <!-- 13. Recent Documents -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('fileText')} Recent Clinical Documents</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('documents')">Documents Desk</button>
          </div>
          ${(() => {
            const visibleDocs = docs.concat((docGate.isCrossFacility && docGate.authorized) ? (docGate.externalItems || []) : []).slice(0, 4);
            return `
              ${visibleDocs.length === 0 && !(docGate.isCrossFacility && !docGate.authorized) ? `
                <div style="padding:20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No uploaded documents found.</div>
              ` : visibleDocs.map(d => `
                <div style="padding: 10px 0; border-bottom: 1px solid var(--border-light); display: flex; justify-content: space-between; align-items: center;">
                  <div>
                    <div class="semibold" style="font-size: 12.5px;">${d.title}</div>
                    <div class="text-sub" style="font-size: 11px;">${d.category || 'General'} · ${d.fileType || (d.fileName ? d.fileName.split('.').pop().toUpperCase() : 'PDF')} (${d.fileSize || d.size || '1.2 MB'}) · ${d.uploadDate || '2026-10-15'}</div>
                  </div>
                  <div style="display:flex; gap:4px;">
                    ${String(d.id || '').startsWith('EXT-')
                      ? `<span class="tag-chip" style="font-size:10.5px;">Authorized External</span>`
                      : `
                        <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="PatientsPage.previewDocument('${d.id}')">Preview</button>
                        <button class="btn btn-secondary btn-sm" style="padding:2px 8px; font-size:11px;" onclick="PatientsPage.downloadDocument('${d.id}')">Download</button>
                      `}
                  </div>
                </div>
              `).join('')}
              ${(docGate.isCrossFacility && !docGate.authorized) ? renderRestrictedExternalNotice(patient, 'Clinical Progress Notes') : ''}
            `;
          })()}
        </div>

        <!-- 14. Consent Summary -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('consent')} Patient Consent & Data Access Summary</div>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.switchPrimaryTab('consent')">Manage Permissions</button>
          </div>
          <div style="font-size: 12.5px; line-height: 1.6; color: var(--text-primary);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <span>General Medical Release:</span>
              ${MedoraComponents.renderBadge(patient.consentStatus || 'Approved')}
            </div>
            ${cfMeta ? `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 11.5px;">
                <div>• Clinical Notes: <strong>${escapeHtml(getExternalGate(patient, 'clinicalNotes').status || 'Restricted')}</strong></div>
                <div>• Diagnostic Orders: <strong>${escapeHtml(labGate.status || 'Restricted')}</strong></div>
                <div>• Prescriptions: <strong>${escapeHtml(rxGate.status || 'Restricted')}</strong></div>
                <div>• Treatment Plans: <strong>${escapeHtml(planGate.status || 'Restricted')}</strong></div>
              </div>
            ` : `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 11.5px;">
                <div>• Clinical Notes: <strong style="color:var(--mint-text);">Authorized</strong></div>
                <div>• Diagnostic Orders: <strong style="color:var(--mint-text);">Authorized</strong></div>
                <div>• Prescriptions: <strong style="color:var(--mint-text);">Authorized</strong></div>
                <div>• Behavioral Health: <strong style="color:#D97706;">Restricted</strong></div>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 4. TAB 2: MEDICAL RECORDS WORKSPACE (11 SECONDARY SUB-TABS)
  // =========================================================================
  function renderMedicalRecordsWorkspace(patient) {
    const activeSub = currentSecondaryTabs.records || 'history';

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'history' ? 'active' : ''}" data-subtab="records:history">Medical History</button>
        <button class="sub-tab-btn ${activeSub === 'previous' ? 'active' : ''}" data-subtab="records:previous">Previous Visits</button>
        <button class="sub-tab-btn ${activeSub === 'notes' ? 'active' : ''}" data-subtab="records:notes">Clinical Notes</button>
        <button class="sub-tab-btn ${activeSub === 'diagnoses' ? 'active' : ''}" data-subtab="records:diagnoses">Diagnoses</button>
        <button class="sub-tab-btn ${activeSub === 'allergies' ? 'active' : ''}" data-subtab="records:allergies">Allergies</button>
        <button class="sub-tab-btn ${activeSub === 'medications' ? 'active' : ''}" data-subtab="records:medications">Medication History</button>
        <button class="sub-tab-btn ${activeSub === 'procedures' ? 'active' : ''}" data-subtab="records:procedures">Procedures</button>
        <button class="sub-tab-btn ${activeSub === 'vaccinations' ? 'active' : ''}" data-subtab="records:vaccinations">Vaccination History</button>
        <button class="sub-tab-btn ${activeSub === 'labs' ? 'active' : ''}" data-subtab="records:labs">Laboratory Reports</button>
        <button class="sub-tab-btn ${activeSub === 'imaging' ? 'active' : ''}" data-subtab="records:imaging">Imaging Reports</button>
        <button class="sub-tab-btn ${activeSub === 'referrals' ? 'active' : ''}" data-subtab="records:referrals">Referral History</button>
      </div>

      <div id="subtab-content">
        ${renderMedicalRecordsSubTab(patient, activeSub)}
      </div>
    `;
  }

  function renderMedicalRecordsSubTab(patient, subtab) {
    switch (subtab) {
      case 'history': return renderMedicalHistoryTab(patient);
      case 'previous': return renderPreviousHistoryTab(patient);
      case 'notes': return renderProgressNotesTab(patient);
      case 'diagnoses': return renderDiagnosesTab(patient);
      case 'allergies': return renderAllergiesTab(patient);
      case 'medications': return renderMedicationHistoryTab(patient);
      case 'procedures': return renderProceduresTab(patient);
      case 'vaccinations': return renderVaccinationsTab(patient);
      case 'labs': return renderLabsTab(patient);
      case 'imaging': return renderImagingTab(patient);
      case 'referrals': return renderReferralsTab(patient);
      default: return renderMedicalHistoryTab(patient);
    }
  }

  function renderMedicalHistoryTab(patient) {
    const diagGate = getExternalGate(patient, 'diagnoses');
    const rxGate = getExternalGate(patient, 'medications');
    const notesGate = getExternalGate(patient, 'clinicalNotes');

    const localConditions = diagGate.isCrossFacility ? (patient.diagnoses || []).map(d => typeof d === 'string' ? d : d.name) : (patient.conditions || []);
    const visibleConditions = localConditions.concat((diagGate.isCrossFacility && diagGate.authorized) ? (diagGate.externalItems || []).map(d => `${d.description || d.name} (${d.code || ''})`) : []);

    const localMeds = (patient.medications || []).filter(m => !rxGate.isCrossFacility || rxGate.authorized || m._localCreated);
    const extMeds = (rxGate.isCrossFacility && rxGate.authorized) ? (rxGate.externalItems || []).map(r => ({ name: r.medication || r.name, dosage: r.dosage || '', route: r.route || 'Oral', freq: r.physician || 'External' })) : [];
    const visibleMeds = localMeds.concat(extMeds);

    return `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 20px;">
        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('activity')} Active Diagnoses & Chronic Conditions</div>
          </div>
          <ul style="list-style:none; padding:0; margin:0;">
            ${visibleConditions.map(c => `
              <li style="padding:10px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
                <span class="semibold" style="font-size:13px;">${c}</span>
                <span class="badge badge-mint">Active</span>
              </li>
            `).join('')}
          </ul>
          ${(diagGate.isCrossFacility && !diagGate.authorized) ? renderRestrictedExternalNotice(patient, 'Diagnoses & Problem List') : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('alertTriangle')} Known Allergies</div>
          </div>
          <ul style="list-style:none; padding:0; margin:0;">
            ${(patient.allergies || []).map(a => `
              <li style="padding:10px 0; border-bottom:1px solid var(--border-light); display:flex; justify-content:space-between; align-items:center;">
                <span class="semibold" style="font-size:13px; color:${a.includes('NKDA') ? 'var(--text-primary)' : 'var(--critical)'};">${a}</span>
                <span class="tag-chip">${a.includes('NKDA') ? 'Verified Negative' : 'Severe Reaction'}</span>
              </li>
            `).join('')}
          </ul>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('prescriptions')} Current Active Medications</div>
          </div>
          <ul style="list-style:none; padding:0; margin:0;">
            ${visibleMeds.map(m => `
              <li style="padding:10px 0; border-bottom:1px solid var(--border-light);">
                <div class="semibold" style="font-size:13px;">${formatMedicationText(m)}</div>
                <div class="text-sub">Maintenance regimen · Refill authorized</div>
              </li>
            `).join('')}
          </ul>
          ${(rxGate.isCrossFacility && !rxGate.authorized) ? renderRestrictedExternalNotice(patient, 'Medications & Rx Orders') : ''}
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">${MedoraComponents.getIcon('fileText')} Family History & Social Determinants</div>
          </div>
          ${(notesGate.isCrossFacility && !notesGate.authorized)
            ? renderRestrictedExternalNotice(patient, 'Clinical Progress Notes')
            : `
              <div style="font-size:12.5px; line-height:1.6; color:var(--text-primary);">
                <p><strong>Cardiovascular:</strong> Paternal history of myocardial infarction at age 58. Maternal history of essential hypertension.</p>
                <p><strong>Endocrine:</strong> Type 2 Diabetes Mellitus confirmed in maternal grandmother.</p>
                <p><strong>Social History:</strong> Former smoker (quit 2018). Consumes 1-2 units alcohol weekly. High adherence to Mediterranean diet.</p>
              </div>
            `}
        </div>
      </div>
    `;
  }

  function renderPreviousHistoryTab(patient) {
    const pastAdmissions = MedoraStore.getPatientAdmissionHistory ? MedoraStore.getPatientAdmissionHistory(patient.id) : [];
    const consultGate = getExternalGate(patient, 'consultations');

    return `
      <div class="card">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('history')} Previous Hospitalizations, Surgeries & Timeline</div>
        </div>
        ${(consultGate.isCrossFacility && !consultGate.authorized) ? renderRestrictedExternalNotice(patient, 'Clinical Progress Notes') : ''}
        <div class="timeline" style="padding: 10px 0;">
          ${pastAdmissions.map(adm => `
            <div style="border-left: 2px solid var(--border-color); padding-left: 18px; margin-left: 8px; position:relative; margin-bottom: 22px;">
              <div style="position:absolute; left:-6px; top:0; width:10px; height:10px; border-radius:50%; background:var(--primary-btn);"></div>
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div style="font-weight:600; font-size:13px;">Previous Inpatient Admission (${adm.id}) — ${adm.reason}</div>
                <span class="badge badge-neutral">Discharged</span>
              </div>
              <div class="text-sub" style="margin:2px 0 6px 0;">
                Admitted: ${adm.admissionDateTime} · ${adm.facilityName} (${adm.ward}, ${adm.room || ''} Bed ${adm.bedNumber})
                ${adm.dischargeSummary && adm.dischargeSummary.approvedAt ? ` · Clinical Discharge Approved: ${adm.dischargeSummary.approvedAt}` : ''}
              </div>
              ${adm.dischargeSummary ? `
                <div style="font-size:12px; color:var(--text-secondary); line-height:1.45; margin-bottom:6px;">
                  <strong>Final Diagnosis:</strong> ${adm.dischargeSummary.finalDiagnosis || adm.reason}<br/>
                  <strong>Treatment Summary:</strong> ${adm.dischargeSummary.treatmentSummary || 'Inpatient stabilization completed.'}
                </div>
                <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openHistoricalAdmissionModal('${patient.id}', '${adm.id}')">
                  ${MedoraComponents.getIcon('fileText')} View Discharge Summary &amp; Admission Record
                </button>
              ` : ''}
            </div>
          `).join('')}

          ${(!consultGate.isCrossFacility || consultGate.authorized) ? `
            <div style="border-left: 2px solid var(--border-color); padding-left: 18px; margin-left: 8px; position:relative; margin-bottom: 22px;">
              <div style="position:absolute; left:-6px; top:0; width:10px; height:10px; border-radius:50%; background:var(--primary-btn);"></div>
              <div style="font-weight:600; font-size:13px;">Inpatient Admission — Congestive Heart Failure Exacerbation</div>
              <div class="text-sub" style="margin:2px 0 6px 0;">March 14, 2025 · St. Jude Medical Center Inpatient Cardiology</div>
              <div style="font-size:12px; color:var(--text-secondary); line-height:1.4;">
                Admitted with acute dyspnea and bilateral lower extremity pitting edema. IV diuresis initiated with Lasix 40mg BID. Stabilized and discharged on updated oral titration.
              </div>
            </div>

            <div style="border-left: 2px solid var(--border-color); padding-left: 18px; margin-left: 8px; position:relative; margin-bottom: 22px;">
              <div style="position:absolute; left:-6px; top:0; width:10px; height:10px; border-radius:50%; background:var(--primary-btn);"></div>
              <div style="font-weight:600; font-size:13px;">Surgical Encounter — Laparoscopic Cholecystectomy</div>
              <div class="text-sub" style="margin:2px 0 6px 0;">October 22, 2021 · Metro General Hospital Outpatient Surgery</div>
              <div style="font-size:12px; color:var(--text-secondary); line-height:1.4;">
                Elective resection for symptomatic cholelithiasis. Uneventful postoperative recovery. Pathological evaluation confirmed benign chronic cholecystitis.
              </div>
            </div>
          ` : (pastAdmissions.length === 0 ? `<div style="padding: 12px 0; font-size: 12.5px; color: var(--text-secondary);">No local inpatient admissions recorded at ${MedoraStore.getActiveFacility().name}.</div>` : '')}
        </div>
      </div>
    `;
  }

  function renderProgressNotesTab(patient) {
    const notesGate = getExternalGate(patient, 'clinicalNotes');
    const localNotes = MedoraStore.getProgressNotes(patient.id) || [];
    const extNotes = (notesGate.isCrossFacility && notesGate.authorized)
      ? (notesGate.externalItems || []).map(n => ({
          id: n.id,
          title: n.condition || 'External Facility Clinical Note',
          author: n.author || notesGate.sourceFacilityName || 'Source Hospital Physician',
          date: n.date || 'External',
          encounterType: 'Authorized External Record',
          status: 'Verified External',
          soap: {
            subjective: n.symptoms || n.response || 'External clinical summary.',
            objective: n.observations || 'Recorded at source hospital.',
            assessment: n.condition || 'External assessment.',
            plan: n.response || 'Continuity of care plan.'
          }
        }))
      : [];
    const notes = localNotes.concat(extNotes);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Physician Progress Notes (SOAP)</h2>
          <div class="text-sub">Clinical encounter documentation and multidisciplinary observations</div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openVoiceNotesModal('${patient.id}')">
            ${MedoraComponents.getIcon('mic')} Dictate Voice Note
          </button>
          <button class="btn btn-primary btn-sm" onclick="PatientsPage.openAddProgressNoteModal('${patient.id}')">
            ${MedoraComponents.getIcon('plus')} Add Progress Note
          </button>
        </div>
      </div>

      ${(notesGate.isCrossFacility && !notesGate.authorized) ? `
        <div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Clinical Progress Notes')}</div>
      ` : ''}

      <div style="display:flex; flex-direction:column; gap:16px;">
        ${notes.length === 0 ? `
          <div class="card" style="padding: 24px; text-align:center; color: var(--text-secondary); font-size: 13px;">No local progress notes documented at ${MedoraStore.getActiveFacility().name} yet.</div>
        ` : notes.map(n => `
          <div class="card" style="padding:18px 20px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px;">
              <div>
                <span class="semibold" style="font-size:14px;">${n.title || 'Follow-up Progress Note'}</span>
                <div class="text-sub" style="margin-top:2px;">Author: <strong>${n.author || 'Dr. Sarah Bennett, MD'}</strong> · ${n.date} · ${n.encounterType || 'Ambulatory Visit'}</div>
              </div>
              <span class="tag-chip">${n.status || 'Signed'}</span>
            </div>
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap:12px; font-size:12.5px; line-height:1.45; background:#FAFBFB; padding:14px; border-radius:6px; border:1px solid var(--border-light);">
              <div>
                <strong style="color:var(--mint-text);">Subjective (S):</strong>
                <p style="margin:4px 0 0 0; color:var(--text-primary);">${n.soap ? n.soap.subjective : (n.content || 'Patient reports stable breathing, no orthopnea.')}</p>
              </div>
              <div>
                <strong style="color:var(--mint-text);">Objective (O):</strong>
                <p style="margin:4px 0 0 0; color:var(--text-primary);">${n.soap ? n.soap.objective : 'Vitals stable. Lungs clear to auscultation bilaterally.'}</p>
              </div>
              <div>
                <strong style="color:var(--mint-text);">Assessment (A):</strong>
                <p style="margin:4px 0 0 0; color:var(--text-primary);">${n.soap ? n.soap.assessment : 'Chronic condition compensated on current medical management.'}</p>
              </div>
              <div>
                <strong style="color:var(--mint-text);">Plan (P):</strong>
                <p style="margin:4px 0 0 0; color:var(--text-primary);">${n.soap ? n.soap.plan : 'Continue current prescription regimen. Repeat BMP in 90 days.'}</p>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderDiagnosesTab(patient) {
    const diagGate = getExternalGate(patient, 'diagnoses');
    const localDiag = diagGate.isCrossFacility
      ? (patient.diagnoses || [])
      : (patient.diagnoses || (patient.conditions || []).map(c => ({ name: c, icd: 'E11.9', status: 'Active', category: 'Chronic', date: '2025-06-12' })));
    const extDiag = (diagGate.isCrossFacility && diagGate.authorized)
      ? (diagGate.externalItems || []).map(d => ({ name: d.description || d.name, icd: d.code || d.icd || 'I25.10', status: d.status || 'Active', category: d.recordedAt || 'Authorized External', date: d.date || 'External' }))
      : [];
    const list = localDiag.concat(extDiag);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Diagnoses & Problem List</h2>
          <div class="text-sub">ICD-10 clinical diagnoses and chronicity classifications</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openAddDiagnosisModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Add Diagnosis
        </button>
      </div>

      ${(diagGate.isCrossFacility && !diagGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Diagnoses & Problem List')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Diagnosis / Condition</th>
              <th>ICD-10 Code</th>
              <th>Category</th>
              <th>Onset Date</th>
              <th>Clinical Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr><td colspan="6" style="text-align:center; padding:28px; color:var(--text-secondary);">No diagnoses recorded in current hospital chart.</td></tr>
            ` : list.map(d => `
              <tr>
                <td class="semibold">${d.name}</td>
                <td><span style="font-family:monospace; font-weight:600;">${d.icd || 'E11.9'}</span></td>
                <td><span class="tag-chip">${d.category || 'Chronic'}</span></td>
                <td>${d.date || '2025-06-12'}</td>
                <td><span class="badge badge-mint">${d.status || 'Active'}</span></td>
                <td style="text-align:right;">
                  <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Diagnosis marked as reviewed.', 'success')">Review</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAllergiesTab(patient) {
    const list = patient.allergiesDetail || (patient.allergies || ['NKDA']).map(a => ({ allergen: a, reaction: a.includes('NKDA') ? 'None' : 'Hives', severity: a.includes('NKDA') ? 'None' : 'Moderate', onset: '2021-03-15' }));

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Allergies & Sensitivities</h2>
          <div class="text-sub">Immunological hypersensitivities and contraindication alerts</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openAddAllergyModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Add Allergy
        </button>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Allergen Substance</th>
              <th>Adverse Reaction</th>
              <th>Severity Grade</th>
              <th>Onset Date</th>
              <th>Verification Status</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(a => `
              <tr>
                <td class="semibold" style="color:${a.severity === 'Severe' ? 'var(--critical)' : 'var(--text-primary)'};">${a.allergen}</td>
                <td>${a.reaction}</td>
                <td><span class="tag-chip">${a.severity}</span></td>
                <td>${a.onset || 'Recorded'}</td>
                <td><span class="badge badge-mint">Verified</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMedicationHistoryTab(patient) {
    const rxGate = getExternalGate(patient, 'medications');
    const localMeds = (patient.medications || []).map(getMedicationObj).filter(m => !rxGate.isCrossFacility || rxGate.authorized || m._localCreated);
    const extMeds = (rxGate.isCrossFacility && rxGate.authorized)
      ? (rxGate.externalItems || []).map(r => ({ name: r.medication || r.name, dosage: r.dosage || 'Standard', route: r.route || 'Oral', freq: r.physician || 'External', status: r.status || 'Active' }))
      : [];
    const meds = localMeds.concat(extMeds);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Medication History & Active Regimen</h2>
          <div class="text-sub">Current active pharmacotherapy and past prescription ledger</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} New Prescription
        </button>
      </div>

      ${(rxGate.isCrossFacility && !rxGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Medications & Rx Orders')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Medication Name & Strength</th>
              <th>Dosage</th>
              <th>Route</th>
              <th>Frequency</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${meds.length === 0 ? `
              <tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-secondary);">No medication history documented.</td></tr>
            ` : meds.map(m => `
              <tr>
                <td class="semibold">${m.name}</td>
                <td>${m.dosage || m.strength || 'Standard'}</td>
                <td><span class="tag-chip">${m.route || 'Oral'}</span></td>
                <td>${m.freq || 'Daily'}</td>
                <td><span class="badge badge-mint">${m.status || 'Active'}</span></td>
                <td style="text-align:right;">
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">Refill / Reissue</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderProceduresTab(patient) {
    const consultGate = getExternalGate(patient, 'consultations');
    if (consultGate.isCrossFacility && !consultGate.authorized) {
      return `
        <div class="card" style="padding:18px 20px;">
          <div class="card-header" style="margin-bottom: 8px;">
            <div class="card-title">${MedoraComponents.getIcon('activity')} Surgical & Interventional Procedures</div>
          </div>
          ${renderRestrictedExternalNotice(patient, 'Clinical Progress Notes')}
        </div>
      `;
    }
    const list = patient.procedures || [
      { name: 'Diagnostic Coronary Angiography', date: '2024-11-18', facility: 'St. Jude Cardiac Cath Lab', outcome: 'Normal patency, no high-grade stenosis' },
      { name: 'Diagnostic Colonoscopy', date: '2023-04-12', facility: 'Metro Endoscopy Center', outcome: 'Benign hyperplastic polyp removed' }
    ];

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('activity')} Surgical & Interventional Procedures</div>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Procedure Name</th>
              <th>Date</th>
              <th>Performing Facility</th>
              <th>Outcome / Findings</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(p => `
              <tr>
                <td class="semibold">${p.name}</td>
                <td>${p.date}</td>
                <td>${p.facility}</td>
                <td>${p.outcome}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderVaccinationsTab(patient) {
    const list = patient.vaccinations || [
      { vaccine: 'Influenza (Quadrivalent High-Dose)', date: '2025-10-10', site: 'Left Deltoid', lot: 'FL-99401' },
      { vaccine: 'Pneumococcal Conjugate (PCV20)', date: '2024-09-15', site: 'Right Deltoid', lot: 'PN-22019' },
      { vaccine: 'COVID-19 Updated Booster (mRNA)', date: '2024-11-02', site: 'Left Deltoid', lot: 'CV-88310' }
    ];

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('check')} Adult Immunization & Vaccination Ledger</div>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Vaccine Formulation</th>
              <th>Administered Date</th>
              <th>Anatomical Site</th>
              <th>Lot Number</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(v => `
              <tr>
                <td class="semibold">${v.vaccine}</td>
                <td>${v.date}</td>
                <td>${v.site}</td>
                <td style="font-family:monospace;">${v.lot}</td>
                <td><span class="badge badge-mint">Administered</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderLabsTab(patient) {
    const labGate = getExternalGate(patient, 'labs');
    const localLabs = MedoraStore.getLabOrders().filter(l => l.patientId === patient.id);
    const labs = localLabs.concat((labGate.isCrossFacility && labGate.authorized) ? (labGate.externalItems || []) : []);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Laboratory Diagnostic Reports</h2>
          <div class="text-sub">Serum chemistry, hematology, and biomarker panels</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Order Lab Test
        </button>
      </div>

      ${(labGate.isCrossFacility && !labGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Laboratory & Pathology')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Test Name</th>
              <th>Order Date</th>
              <th>Priority</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${labs.length === 0 ? `
              <tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-secondary);">No lab reports found for this patient.</td></tr>
            ` : labs.map(l => `
              <tr>
                <td style="font-family:monospace; font-weight:600;">${l.id}</td>
                <td class="semibold">${l.testName}</td>
                <td>${l.date}</td>
                <td><span class="tag-chip">${l.priority || 'Routine'}</span></td>
                <td>${MedoraComponents.renderBadge(l.status)}</td>
                <td style="text-align:right;">
                  ${String(l.id || '').startsWith('EXT-')
                    ? `<span class="text-sub" style="font-size:11.5px;">${escapeHtml(l.summary || 'External Lab Result')}</span>`
                    : `<button class="btn btn-secondary btn-sm" onclick="MedoraActions.openDiagnosticReportModal('${l.id}')">View Results</button>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderImagingTab(patient) {
    const imgGate = getExternalGate(patient, 'imaging');
    const localImaging = MedoraStore.getImagingReports().filter(i => i.patientId === patient.id);
    const imaging = localImaging.concat((imgGate.isCrossFacility && imgGate.authorized) ? (imgGate.externalItems || []) : []);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Diagnostic Imaging Reports</h2>
          <div class="text-sub">Radiology, Echocardiography, CT, and MRI studies</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Order Imaging Study
        </button>
      </div>

      ${(imgGate.isCrossFacility && !imgGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Laboratory & Pathology')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Study ID</th>
              <th>Modality & Procedure</th>
              <th>Date</th>
              <th>Clinical Findings</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${imaging.length === 0 ? `
              <tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-secondary);">No imaging studies on record for this patient.</td></tr>
            ` : imaging.map(img => `
              <tr>
                <td style="font-family:monospace; font-weight:600;">${img.id}</td>
                <td class="semibold">${img.modality} · ${img.procedure}</td>
                <td>${img.date}</td>
                <td class="truncate" style="max-width:260px;">${img.findings || img.impression || 'Report available for review'}</td>
                <td>${MedoraComponents.renderBadge(img.status)}</td>
                <td style="text-align:right;">
                  ${String(img.id || '').startsWith('EXT-')
                    ? `<span class="tag-chip" style="font-size:11px;">Authorized External</span>`
                    : `<button class="btn btn-secondary btn-sm" onclick="MedoraActions.openDiagnosticReportModal('${img.id}')">View DICOM</button>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderReferralsTab(patient) {
    const refs = MedoraStore.getReferrals().filter(r => r.patientId === patient.id);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Specialist Referral Ledger</h2>
          <div class="text-sub">Outpatient consultations and multidisciplinary handoffs</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateReferralModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} New Specialist Referral
        </button>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Referral ID</th>
              <th>Target Specialty</th>
              <th>Consulting Provider</th>
              <th>Clinical Indication</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${refs.length === 0 ? `
              <tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-secondary);">No referrals initiated for this patient.</td></tr>
            ` : refs.map(r => `
              <tr>
                <td style="font-family:monospace; font-weight:600;">${r.id}</td>
                <td class="semibold">${r.specialty}</td>
                <td>${r.consultant}</td>
                <td class="truncate" style="max-width:240px;">${r.reason}</td>
                <td>${MedoraComponents.renderBadge(r.status)}</td>
                <td style="text-align:right;">
                  <button class="btn btn-secondary btn-sm" onclick="PatientsPage.downloadReferralLetter('${r.id}')">Download Letter</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // 5. TAB 3: CONSULTATIONS WORKSPACE (3 SECONDARY SUB-TABS)
  // =========================================================================
  function renderConsultationsWorkspace(patient) {
    const activeSub = currentSecondaryTabs.consultations || 'history';

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'history' ? 'active' : ''}" data-subtab="consultations:history">Consultation History</button>
        <button class="sub-tab-btn ${activeSub === 'active' ? 'active' : ''}" data-subtab="consultations:active">Active Consultation (SOAP)</button>
        <button class="sub-tab-btn ${activeSub === 'telemedicine' ? 'active' : ''}" data-subtab="consultations:telemedicine">Telemedicine</button>
      </div>

      <div id="subtab-content">
        ${activeSub === 'active' ? renderActiveConsultationForm(patient) :
          activeSub === 'telemedicine' ? renderTelemedicineTab(patient) :
          renderConsultationsTab(patient)}
      </div>
    `;
  }

  function renderTelemedicineTab(patient) {
    const teleList = MedoraStore.getTelemedicine().filter(t => t.patientId === patient.id);
    return `
      <div class="card" style="padding: 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <div>
            <h3 style="font-size: 15px; margin: 0 0 4px 0;">Telemedicine Encounters — ${patient.name}</h3>
            <div class="text-sub">Scheduled video consultations and virtual waiting room status for this patient.</div>
          </div>
        </div>
        ${teleList.length === 0 ? `
          <div style="text-align: center; padding: 32px; color: var(--text-secondary);">
            <p>No active telemedicine encounters scheduled for this patient.</p>
            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openBookAppointmentModal('${patient.id}')">Schedule Virtual Visit</button>
          </div>
        ` : `
          <table class="table">
            <thead>
              <tr>
                <th>Scheduled Time</th>
                <th>Virtual Room ID</th>
                <th>Encounter Reason</th>
                <th>Waiting Status</th>
                <th>Status</th>
                <th style="text-align: right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${teleList.map(t => `
                <tr>
                  <td class="semibold">${t.date} · ${t.time}</td>
                  <td><span class="tag-chip" style="font-family: monospace;">${t.id}</span></td>
                  <td>${t.reason}</td>
                  <td>${MedoraComponents.renderBadge(t.waitingStatus)}</td>
                  <td>${MedoraComponents.renderBadge(t.status)}</td>
                  <td style="text-align: right;">
                    <button class="btn btn-mint btn-sm" onclick="TelemedicinePage.openPreCall('${t.id}')">
                      ${MedoraComponents.getIcon('videoOn')} Join Call
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}
      </div>
    `;
  }

  function renderActiveConsultationForm(patient) {
    return `
      <div class="card" style="padding: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <div>
            <h2 style="font-size: 16px; margin: 0;">Active Clinical Consultation Workspace</h2>
            <div class="text-sub">Document live SOAP encounter notes and order clinical interventions</div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openVoiceNotesModal('${patient.id}')">
              ${MedoraComponents.getIcon('mic')} Dictate Voice
            </button>
            <button class="btn btn-mint btn-sm" onclick="PatientsPage.saveActiveEncounter('${patient.id}')">
              ${MedoraComponents.getIcon('check')} Complete Encounter
            </button>
          </div>
        </div>

        <form id="active-consultation-form">
          <div class="form-group" style="margin-bottom: 14px;">
            <label class="form-label">Chief Complaint & Encounter Reason <span class="required">*</span></label>
            <input type="text" class="form-control" id="soap-cc" value="Follow-up chronic disease management & medication optimization" required />
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 14px;">
            <div class="form-group">
              <label class="form-label">Subjective (S) — Patient Reported Symptoms</label>
              <textarea class="form-control" id="soap-s" rows="4">Patient reports feeling generally well with improved glycemic control. Adherent to current medication regimen. No orthopnea or paroxysmal nocturnal dyspnea.</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Objective (O) — Exam & Clinical Findings</label>
              <textarea class="form-control" id="soap-o" rows="4">BP 124/82 mmHg, HR 72 bpm, SpO2 98%. Heart sounds regular, S1/S2 present. Lungs clear bilaterally. No peripheral edema noted.</textarea>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px;">
            <div class="form-group">
              <label class="form-label">Assessment (A) — Clinical Impression & ICD-10</label>
              <textarea class="form-control" id="soap-a" rows="4">Type 2 Diabetes Mellitus (E11.9) — stable, compensated on oral agent. Essential Hypertension (I10) — adequately controlled.</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Plan (P) — Medical Management & Next Steps</label>
              <textarea class="form-control" id="soap-p" rows="4">Continue Metformin 1000mg BID. Order follow-up Comprehensive Metabolic Panel and HbA1c in 90 days. Schedule clinical follow-up in 3 months.</textarea>
            </div>
          </div>

          <!-- Quick Orders Toolbar inside active encounter -->
          <div style="background: #F9FAFB; padding: 12px 16px; border-radius: 6px; border: 1px solid var(--border-light); display: flex; align-items: center; justify-content: space-between;">
            <div style="font-size: 12.5px; font-weight: 600;">Encounter Quick Actions:</div>
            <div style="display: flex; gap: 8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">
                ${MedoraComponents.getIcon('prescriptions')} Prescribe
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}')">
                ${MedoraComponents.getIcon('diagnostic-orders')} Order Diagnostics
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openCreateTaskModal('${patient.id}')">
                ${MedoraComponents.getIcon('tasks-referrals')} Assign Task
              </button>
            </div>
          </div>
        </form>
      </div>
    `;
  }

  // =========================================================================
  // 6. TAB 4: VITALS & RPM WORKSPACE (5 SECONDARY SUB-TABS)
  // =========================================================================
  function renderVitalsWorkspace(patient) {
    const activeSub = currentSecondaryTabs.vitals || 'recorded';

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'recorded' ? 'active' : ''}" data-subtab="vitals:recorded">Recorded Vitals</button>
        <button class="sub-tab-btn ${activeSub === 'previous' ? 'active' : ''}" data-subtab="vitals:previous">Previous Vitals</button>
        <button class="sub-tab-btn ${activeSub === 'trends' ? 'active' : ''}" data-subtab="vitals:trends">Vital Trends</button>
        <button class="sub-tab-btn ${activeSub === 'rpm' ? 'active' : ''}" data-subtab="vitals:rpm">Remote Patient Monitoring</button>
        <button class="sub-tab-btn ${activeSub === 'home' ? 'active' : ''}" data-subtab="vitals:home">Home Monitoring History</button>
      </div>

      <div id="subtab-content">
        ${activeSub === 'previous' ? renderPreviousVitalsTab(patient) :
          activeSub === 'trends' ? renderVitalTrendsTab(patient) :
          activeSub === 'rpm' ? renderRpmTab(patient) :
          activeSub === 'home' ? renderHomeMonitoringTab(patient) :
          renderVitalsTab(patient)}
      </div>
    `;
  }

  function renderVitalsTab(patient) {
    const v = patient.vitals || {};
    const history = patient.vitalsHistory || [
      { date: 'Today, 09:15 AM', bp: v.bp || '128/82', pulse: '72 bpm', hr: '72 bpm', rr: '16', spo2: '98%', temp: '98.4°F', weight: '76 kg', height: '178 cm', bmi: '24.0', bg: '104 mg/dL', chol: '178 mg/dL' },
      { date: '2026-02-14', bp: '132/86', pulse: '76 bpm', hr: '76 bpm', rr: '18', spo2: '97%', temp: '98.6°F', weight: '76.8 kg', height: '178 cm', bmi: '24.2', bg: '112 mg/dL', chol: '184 mg/dL' },
      { date: '2026-01-10', bp: '138/90', pulse: '80 bpm', hr: '80 bpm', rr: '18', spo2: '96%', temp: '98.5°F', weight: '77.5 kg', height: '178 cm', bmi: '24.5', bg: '118 mg/dL', chol: '192 mg/dL' }
    ];

    return `
      <div style="display:grid; grid-template-columns: 1fr 340px; gap: 20px; align-items: start;">
        <!-- Left: Vitals History Table & Clinical Trends -->
        <div>
          <div class="card" style="margin-bottom: 20px;">
            <div class="card-header">
              <div class="card-title">${MedoraComponents.getIcon('activity')} Historical Vitals & Trend Matrix</div>
            </div>
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Date / Time</th>
                    <th>BP (Sys/Dia)</th>
                    <th>Pulse / HR</th>
                    <th>SpO2</th>
                    <th>RR</th>
                    <th>Temp</th>
                    <th>Weight / Ht</th>
                    <th>BMI</th>
                    <th>Glucose</th>
                  </tr>
                </thead>
                <tbody>
                  ${history.map(h => `
                    <tr>
                      <td class="semibold">${h.date}</td>
                      <td><strong>${h.bp}</strong></td>
                      <td>${h.pulse || h.hr}</td>
                      <td>${h.spo2}</td>
                      <td>${h.rr}</td>
                      <td>${h.temp}</td>
                      <td>${h.weight}</td>
                      <td><span class="tag-chip">${h.bmi}</span></td>
                      <td>${h.bg}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Vital Trend Highlights -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">${MedoraComponents.getIcon('sparkles')} Hemodynamic Trajectory & Physician Summary</div>
            </div>
            <div style="font-size:12.5px; line-height:1.5; color:var(--text-primary);">
              <p>Blood pressure trajectory displays progressive systolic improvement (from 138 down to 124 mmHg) over the past 60 days following antihypertensive optimization. Pulse and resting heart rate remain rhythmically controlled within target normal sinus ranges (70–76 bpm).</p>
            </div>
          </div>
        </div>

        <!-- Right: EDITABLE RECORDED VITALS PANEL (12+ vitals, auto-calculated non-editable BMI) -->
        <div class="card" style="background:#FAFBFB; border:1px solid #DCE5E1;">
          <div class="card-header" style="border-bottom:1px solid #DFE4E1; padding-bottom:10px;">
            <div class="card-title" style="font-size:14px;">
              ${MedoraComponents.getIcon('activity')} Recorded Vitals Entry
            </div>
            <span class="tag-chip" style="font-size:10px;">Live Update</span>
          </div>

          <form id="vitals-entry-form" onsubmit="event.preventDefault(); PatientsPage.saveVitals('${patient.id}');">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label class="form-label" style="font-size:11px;">Body Temp (°F)</label>
                <input type="text" class="form-control" id="vit-temp" value="${v.temp || '98.6'}" placeholder="98.6" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">SpO2 Saturation (%)</label>
                <input type="text" class="form-control" id="vit-spo2" value="${v.spo2 || '98'}" placeholder="98" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label class="form-label" style="font-size:11px;">BP Systolic (mmHg)</label>
                <input type="number" class="form-control" id="vit-sys" value="${v.bp ? v.bp.split('/')[0] : '124'}" placeholder="124" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">BP Diastolic (mmHg)</label>
                <input type="number" class="form-control" id="vit-dia" value="${v.bp ? (v.bp.split('/')[1] || '').replace(/[^0-9]/g, '') : '82'}" placeholder="82" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label class="form-label" style="font-size:11px;">Pulse Rate (bpm)</label>
                <input type="number" class="form-control" id="vit-pulse" value="${v.pulse ? parseInt(v.pulse) : '72'}" placeholder="72" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">Heart Rate (bpm)</label>
                <input type="number" class="form-control" id="vit-hr" value="${v.hr ? parseInt(v.hr) : '72'}" placeholder="72" required />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label class="form-label" style="font-size:11px;">Respiratory Rate</label>
                <input type="number" class="form-control" id="vit-rr" value="${v.rr ? parseInt(v.rr) : '16'}" placeholder="16" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">Total Cholesterol</label>
                <input type="text" class="form-control" id="vit-chol" value="${v.cholesterol || '180'}" placeholder="180" />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-bottom:10px;">
              <div>
                <label class="form-label" style="font-size:11px;">Weight (kg)</label>
                <input type="number" step="0.1" class="form-control" id="vit-weight" value="${v.weight ? parseFloat(v.weight) : '76.0'}" placeholder="76.0" oninput="PatientsPage.calculateBmiLive()" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">Height (cm)</label>
                <input type="number" class="form-control" id="vit-height" value="${v.height ? parseFloat(v.height) : '178'}" placeholder="178" oninput="PatientsPage.calculateBmiLive()" required />
              </div>
            </div>

            <!-- Automatic Non-Editable BMI -->
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label" style="font-size:11px; display:flex; justify-content:space-between;">
                <span>Body Mass Index (BMI)</span>
                <span style="color:var(--mint-text); font-weight:600;">Auto-Calculated (Read-Only)</span>
              </label>
              <input type="text" class="form-control" id="vit-bmi" value="${v.bmi || '24.0'}" readonly 
                     style="background:#EEF3F0; font-weight:700; color:var(--text-primary); cursor:not-allowed;" />
            </div>

            <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap:10px; margin-bottom:14px;">
              <div>
                <label class="form-label" style="font-size:11px;">Blood Glucose (mg/dL)</label>
                <input type="text" class="form-control" id="vit-glucose" value="${v.bloodGlucose || '104'}" placeholder="104" />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">Glucose Type</label>
                <select class="form-control" id="vit-glucose-type">
                  <option value="Fasting" ${v.glucoseReadingType === 'Fasting' ? 'selected' : ''}>Fasting</option>
                  <option value="Random" ${v.glucoseReadingType !== 'Fasting' ? 'selected' : ''}>Random</option>
                </select>
              </div>
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; justify-content:center;">
              ${MedoraComponents.getIcon('check')} Save Recorded Vitals
            </button>
          </form>
        </div>
      </div>
    `;
  }

  function renderPreviousVitalsTab(patient) {
    const history = patient.vitalsHistory || [
      { date: 'Today, 09:15 AM', bp: '128/82', hr: '72 bpm', spo2: '98%', rr: '16', temp: '98.4°F', weight: '76 kg', bmi: '24.0', bg: '104 mg/dL' },
      { date: '2026-02-14', bp: '132/86', hr: '76 bpm', spo2: '97%', rr: '18', temp: '98.6°F', weight: '76.8 kg', bmi: '24.2', bg: '112 mg/dL' },
      { date: '2026-01-10', bp: '138/90', hr: '80 bpm', spo2: '96%', rr: '18', temp: '98.5°F', weight: '77.5 kg', bmi: '24.5', bg: '118 mg/dL' }
    ];

    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('history')} Complete Historical Vitals Record</div>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>BP (Sys/Dia)</th>
              <th>Heart Rate</th>
              <th>SpO2</th>
              <th>Resp Rate</th>
              <th>Body Temp</th>
              <th>Weight</th>
              <th>BMI (Auto)</th>
              <th>Glucose</th>
            </tr>
          </thead>
          <tbody>
            ${history.map(h => `
              <tr>
                <td class="semibold">${h.date}</td>
                <td><strong>${h.bp}</strong></td>
                <td>${h.hr}</td>
                <td>${h.spo2}</td>
                <td>${h.rr}</td>
                <td>${h.temp}</td>
                <td>${h.weight}</td>
                <td><span class="tag-chip">${h.bmi}</span></td>
                <td>${h.bg}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderVitalTrendsTab(patient) {
    return `
      <div class="card" style="padding: 22px;">
        <div class="card-header" style="margin-bottom: 16px;">
          <div class="card-title">${MedoraComponents.getIcon('sparkles')} Hemodynamic Trajectory & Physiological Trends</div>
          <span class="tag-chip">60-Day Telemetry Window</span>
        </div>
        <div style="font-size: 13px; color: var(--text-primary); line-height: 1.6; margin-bottom: 20px;">
          <p><strong>Blood Pressure Trend:</strong> Progressive normalization observed over the past 8 weeks. Systolic readings decreased from an average baseline of 142 mmHg to 124 mmHg following antihypertensive regimen titration.</p>
          <p><strong>Glycemic Trajectory:</strong> Fasting blood glucose maintained between 98–110 mg/dL with zero reported hypoglycemic episodes.</p>
          <p><strong>Pulse & Rhythm:</strong> Resting heart rate stable within 68–74 bpm with regular rhythm on automated cellular home monitor.</p>
        </div>

        <div style="background: #F9FAFB; border: 1px solid var(--border-light); border-radius: 6px; padding: 16px; text-align: center;">
          <div style="font-size: 12px; color: var(--text-secondary); margin-bottom: 8px;">Physiological Trajectory Summary Chart</div>
          <div style="display: flex; justify-content: space-around; align-items: flex-end; height: 120px; padding: 10px 20px; border-bottom: 2px solid var(--border-color);">
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
              <div style="width: 24px; height: 95px; background: #6B7280; border-radius: 4px;"></div>
              <span style="font-size: 10px;">Day 1 (142)</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
              <div style="width: 24px; height: 85px; background: #6B7280; border-radius: 4px;"></div>
              <span style="font-size: 10px;">Day 15 (136)</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
              <div style="width: 24px; height: 75px; background: #6B7280; border-radius: 4px;"></div>
              <span style="font-size: 10px;">Day 30 (130)</span>
            </div>
            <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
              <div style="width: 24px; height: 68px; background: var(--mint-stat); border-radius: 4px;"></div>
              <span style="font-size: 10px; font-weight: 700; color: var(--mint-text);">Today (124)</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderRpmTab(patient) {
    if (!MedoraStore.isRpmEnabled()) {
      const facility = MedoraStore.getActiveFacility();
      return `
        <div class="card" style="padding: 28px 22px; text-align:center;">
          <h3 style="font-size:15px; margin:0 0 6px 0;">Remote Patient Monitoring is not enabled for this facility.</h3>
          <p class="text-sub" style="margin:0;">Active workspace: <strong>${facility.name}</strong>. Ongoing remote monitoring telemetry is managed separately in RPM-enabled facilities.</p>
        </div>
      `;
    }

    const rpm = MedoraStore.getRemoteMonitoring().find(r => r.patientId === patient.id) || {
      device: 'Manual Entry (Primary Clinical Method)',
      status: 'Active',
      battery: 'N/A',
      lastSync: 'No readings yet',
      readings: []
    };

    return `
      <div class="card" style="padding: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;">
          <div>
            <h2 style="font-size: 16px; margin: 0;">Remote Patient Monitoring (RPM) Telemetry</h2>
            <div class="text-sub">Enrollment: <strong>${rpm.enrollmentId || rpm.id || 'New Manual RPM'}</strong> · Method/Device: <strong>${rpm.device || 'Manual Entry'}</strong> · Last Synced: ${rpm.lastSync || 'Today'}</div>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="badge badge-mint">${rpm.status || 'Active'}</span>
            <button class="btn btn-primary btn-sm" onclick="RemoteMonitoringPage.openAddManualReadingModal('${patient.id}', '${rpm.enrollmentId || rpm.id || ''}', () => MedoraRouter.handleRouteChange())">
              ${MedoraComponents.getIcon('plus')} Add Manual Reading
            </button>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Transmitted Metric</th>
              <th>Recorded Value</th>
              <th>Source</th>
              <th>Recorded By</th>
              <th>Clinical Status</th>
              <th style="text-align: right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${(rpm.readings || []).length === 0 ? `
              <tr>
                <td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No RPM readings recorded yet. Use <strong>Add Manual Reading</strong> above to log the initial patient reading.</td>
              </tr>
            ` : (rpm.readings || []).map(r => `
              <tr>
                <td class="semibold">${r.time || r.date}</td>
                <td>${r.metric || r.vitalType}</td>
                <td><strong>${r.value || r.current}</strong></td>
                <td>
                  ${(r.source || r.dataSource) === 'Manual Entry'
                    ? `<span class="badge badge-neutral">Manual Entry</span>`
                    : `<span class="text-sub">${r.source || r.dataSource || 'Telemetry'}</span>`}
                </td>
                <td class="text-sub">
                  <div>${r.recordedBy || 'Automated Sync'}</div>
                  ${r.notes ? `<div style="font-size:11px;">${r.notes}</div>` : ''}
                </td>
                <td>
                  <span class="badge ${r.alert ? 'badge-warning' : 'badge-mint'}">${r.alert ? (r.clinicalStatus || 'Threshold Exceeded') : 'Normal Range'}</span>
                </td>
                <td style="text-align: right;">
                  <button class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Reading acknowledged.', 'success')">Acknowledge</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderHomeMonitoringTab(patient) {
    return `
      <div class="card" style="padding: 22px;">
        <div class="card-header">
          <div class="card-title">${MedoraComponents.getIcon('history')} Home Device Transmission History</div>
        </div>
        <p style="font-size: 12.5px; color: var(--text-secondary); line-height: 1.5;">
          Automated cellular gateway transmissions securely uploaded from patient home medical station. All records cryptographically verified with institutional audit logging.
        </p>
      </div>
    `;
  }

  // =========================================================================
  // 7. TAB 5: TREATMENT WORKSPACE (6 SECONDARY SUB-TABS)
  // =========================================================================
  function renderTreatmentWorkspace(patient) {
    const activeSub = currentSecondaryTabs.treatment || 'prescriptions';

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'prescriptions' ? 'active' : ''}" data-subtab="treatment:prescriptions">Prescriptions</button>
        <button class="sub-tab-btn ${activeSub === 'diagnostics' ? 'active' : ''}" data-subtab="treatment:diagnostics">Diagnostic Orders</button>
        <button class="sub-tab-btn ${activeSub === 'careplans' ? 'active' : ''}" data-subtab="treatment:careplans">Care Plans</button>
        <button class="sub-tab-btn ${activeSub === 'careprograms' ? 'active' : ''}" data-subtab="treatment:careprograms">Care Programs</button>
        <button class="sub-tab-btn ${activeSub === 'tasks' ? 'active' : ''}" data-subtab="treatment:tasks">Clinical Tasks</button>
        <button class="sub-tab-btn ${activeSub === 'referrals' ? 'active' : ''}" data-subtab="treatment:referrals">Referrals</button>
      </div>

      <div id="subtab-content">
        ${activeSub === 'diagnostics' ? renderLabsTab(patient) :
          activeSub === 'careplans' ? renderCarePlansTab(patient) :
          activeSub === 'careprograms' ? renderCareProgramsTab(patient) :
          activeSub === 'tasks' ? renderTasksTab(patient) :
          activeSub === 'referrals' ? renderReferralsTab(patient) :
          renderPrescriptionsTab(patient)}
      </div>
    `;
  }

  function renderPrescriptionsTab(patient) {
    const rxGate = getExternalGate(patient, 'medications');
    const localPrescriptions = MedoraStore.getPrescriptions().filter(p => p.patientId === patient.id);
    const extPrescriptions = (rxGate.isCrossFacility && rxGate.authorized)
      ? (rxGate.externalItems || []).map(r => ({
          id: r.rxCode || r.id,
          medication: r.medication || r.name,
          dosage: r.dosage || 'Standard',
          route: r.route || 'Oral',
          quantity: 30,
          refills: 1,
          date: r.date || 'External',
          status: r.status || 'Active',
          isExternal: true
        }))
      : [];
    const prescriptions = localPrescriptions.concat(extPrescriptions);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Digital Prescriptions Management</h2>
          <div class="text-sub">Electronic prescription issuance, refills, and pharmacy transmission</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Create Prescription
        </button>
      </div>

      ${(rxGate.isCrossFacility && !rxGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Medications & Rx Orders')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Rx ID</th>
              <th>Medication & Strength</th>
              <th>Dosage & Route</th>
              <th>Dispense / Refills</th>
              <th>Issued Date</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${prescriptions.length === 0 ? `
              <tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-secondary);">No prescriptions found for this patient.</td></tr>
            ` : prescriptions.map(rx => `
              <tr>
                <td style="font-family:monospace; font-weight:600;">${rx.id}</td>
                <td class="semibold">${rx.medication}</td>
                <td>${rx.dosage} · <span class="tag-chip">${rx.route || 'Oral'}</span></td>
                <td>Qty: ${rx.quantity || 30} (Refills: ${rx.refills || 0})</td>
                <td>${rx.date}</td>
                <td>${MedoraComponents.renderBadge(rx.status)}</td>
                <td style="text-align:right;">
                  ${rx.isExternal
                    ? `<span class="tag-chip" style="font-size:11px;">Authorized External</span>`
                    : `<button class="btn btn-secondary btn-sm" onclick="MedoraActions.printPrescription('${rx.id}')">Print Rx</button>`}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCarePlansTab(patient) {
    const planGate = getExternalGate(patient, 'treatmentPlans');
    const localPlans = MedoraStore.getCarePlans().filter(cp => cp.patientId === patient.id);
    const plans = localPlans.concat((planGate.isCrossFacility && planGate.authorized) ? (planGate.externalItems || []) : []);

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Clinical Treatment &amp; Care Plans</h2>
          <div class="text-sub">Longitudinal care pathways, therapeutic milestones, and follow-up goals</div>
        </div>
      </div>
      ${(planGate.isCrossFacility && !planGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Treatment & Care Plans')}</div>` : ''}
      <div class="card" style="padding: 18px 20px;">
        ${plans.length === 0 ? `
          <div style="padding: 20px 0; text-align:center; color:var(--text-secondary); font-size:12.5px;">No active treatment or care plans recorded in this facility.</div>
        ` : plans.map(cp => `
          <div style="padding: 12px 0; border-bottom: 1px solid var(--border-light);">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span class="semibold" style="font-size:13.5px;">${escapeHtml(cp.title)}</span>
              <span class="badge badge-neutral">${cp.progress || 0}% Complete</span>
            </div>
            <div class="text-sub" style="font-size:12px;">
              Lead: ${escapeHtml(cp.assignedDoctor || 'Dr. Sarah Bennett')} · Goals: ${Array.isArray(cp.goals) ? cp.goals.map(escapeHtml).join(', ') : escapeHtml(cp.goals || 'Clinical goals established')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderCareProgramsTab(patient) {
    return `
      <div class="card" style="padding: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <div>
            <h2 style="font-size: 16px; margin: 0;">Specialized Disease Management Programs</h2>
            <div class="text-sub">Institutional chronic care protocols and multidisciplinary clinical pathways</div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="PatientsPage.openEnrollCareProgramModal('${patient.id}')">
            ${MedoraComponents.getIcon('plus')} Enroll Patient
          </button>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
          <div style="border: 1px solid var(--border-color); border-radius: 6px; padding: 16px; background: #FAFBFB;">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
              <strong style="font-size: 14px;">Cardiometabolic Risk Reduction Program</strong>
              <span class="badge badge-mint">Active</span>
            </div>
            <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.4; margin-bottom: 10px;">
              Comprehensive outpatient protocol managing concurrent Type 2 Diabetes, hypertension, and dyslipidemia.
            </p>
            <div class="progress-bar-container" style="height: 6px; margin-bottom: 6px;">
              <div class="progress-bar-fill mint" style="width: 68%;"></div>
            </div>
            <div class="text-sub" style="font-size: 11px;">Phase: Maintenance · Milestone Progress: 68%</div>
          </div>

          <div style="border: 1px dashed var(--border-color); border-radius: 6px; padding: 16px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center;">
            <strong style="font-size: 13px; margin-bottom: 4px;">Available: Heart Failure Optimization Program</strong>
            <p style="font-size: 11.5px; color: var(--text-secondary); margin-bottom: 12px;">Guideline-Directed Medical Therapy (GDMT) titration protocol.</p>
            <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openEnrollCareProgramModal('${patient.id}')">Review Eligibility</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTasksTab(patient) {
    const tasks = MedoraStore.getTasks().filter(t => t.patientId === patient.id);
    const isPrivate = MedoraStore.isPrivatePractice ? MedoraStore.isPrivatePractice() : false;

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Patient-Specific Clinical &amp; Nursing Tasks</h2>
          <div class="text-sub">Authorized nursing assignments, surgery prep, and multidisciplinary clinical tasks</div>
        </div>
        <div style="display:flex; gap:8px;">
          ${!isPrivate ? `
            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openAssignNursingTaskModal('${patient.id}')">
              ${MedoraComponents.getIcon('plus')} Assign Nursing Task
            </button>
          ` : `
            <button class="btn btn-primary btn-sm" onclick="MedoraActions.openCreateTaskModal('${patient.id}')">
              ${MedoraComponents.getIcon('plus')} Assign New Task
            </button>
          `}
        </div>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <table class="table">
          <thead>
            <tr>
              <th>Task Title</th>
              <th>Task Type</th>
              <th>Assigned To</th>
              <th>Priority</th>
              <th>Due Date</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${tasks.length === 0 ? `
              <tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-secondary);">No outstanding tasks for this patient.</td></tr>
            ` : tasks.map(t => {
              const overdue = MedoraStore.isTaskOverdue && MedoraStore.isTaskOverdue(t);
              return `
              <tr>
                <td class="semibold">${t.taskTitle || t.title}</td>
                <td><span class="tag-chip">${t.taskType || t.role || 'Clinical Task'}</span></td>
                <td>${t.assignedToNurseName || t.assignee || 'Primary Physician'}</td>
                <td>${MedoraComponents.renderBadge(t.priority)}</td>
                <td>${t.dueDate}${t.dueTime ? ' · ' + t.dueTime : ''}</td>
                <td>
                  ${MedoraComponents.renderBadge(t.status)}
                  ${overdue ? `<span class="badge badge-critical" style="font-size:10px; margin-left:4px;">Overdue</span>` : ''}
                </td>
                <td style="text-align:right;">
                  <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openNursingTaskDetailsModal('${t.id}')">View Details</button>
                </td>
              </tr>
            `;}).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // 8. TAB 6: DOCUMENTS WORKSPACE
  // =========================================================================
  function renderDocumentsWorkspace(patient) {
    const activeSub = currentSecondaryTabs.documents || 'all';
    const allDocs = MedoraStore.getPatientDocuments(patient.id) || [];

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'all' ? 'active' : ''}" data-subtab="documents:all">All Documents (${allDocs.length})</button>
        <button class="sub-tab-btn ${activeSub === 'notes' ? 'active' : ''}" data-subtab="documents:notes">Medical & Notes</button>
        <button class="sub-tab-btn ${activeSub === 'labs' ? 'active' : ''}" data-subtab="documents:labs">Lab & Diagnostic</button>
        <button class="sub-tab-btn ${activeSub === 'imaging' ? 'active' : ''}" data-subtab="documents:imaging">Imaging Scans</button>
        <button class="sub-tab-btn ${activeSub === 'consent' ? 'active' : ''}" data-subtab="documents:consent">Consent Forms</button>
      </div>

      <div id="subtab-content">
        ${renderDocumentManagementTab(patient)}
      </div>
    `;
  }

  function renderDocumentManagementTab(patient) {
    const activeSub = currentSecondaryTabs.documents || 'all';
    const docGate = getExternalGate(patient, 'documents');
    const localDocs = MedoraStore.getPatientDocuments(patient.id) || [];
    const docs = localDocs.concat((docGate.isCrossFacility && docGate.authorized) ? (docGate.externalItems || []) : []);

    const filtered = docs.filter(d => {
      if (activeSub === 'all') return true;
      const cat = String(d.category || '').toLowerCase();
      if (activeSub === 'notes') return cat.includes('medical') || cat.includes('note') || cat.includes('letter') || cat.includes('discharge');
      if (activeSub === 'labs') return cat.includes('lab') || cat.includes('diagnostic') || cat.includes('attachment');
      if (activeSub === 'imaging') return cat.includes('imag') || cat.includes('scan') || cat.includes('ecg');
      if (activeSub === 'consent') return cat.includes('consent');
      return true;
    });

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Patient Clinical Documents & Records</h2>
          <div class="text-sub">Electronic health record attachments, specialist letters, and signed consent documents</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openUploadDocModal('${escapeHtml(patient.id)}')">
          ${MedoraComponents.getIcon('plus')} Upload Document
        </button>
      </div>

      ${(docGate.isCrossFacility && !docGate.authorized) ? `<div style="margin-bottom: 14px;">${renderRestrictedExternalNotice(patient, 'Clinical Progress Notes')}</div>` : ''}

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Document ID</th>
                <th>Document Title & File</th>
                <th>Category</th>
                <th>Format / Size</th>
                <th>Uploaded Date</th>
                <th>Uploaded By</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">No clinical documents found in this category.</td></tr>
              ` : filtered.map(d => {
                const fileExt = d.fileType || (d.fileName ? d.fileName.split('.').pop().toUpperCase() : 'PDF');
                const sizeText = d.fileSize || d.size || '1.0 MB';
                const titleText = d.title || d.name || 'Clinical Document';
                return `
                  <tr>
                    <td style="font-family:monospace; font-weight:600; font-size:12px;">${escapeHtml(d.id || 'DOC-001')}</td>
                    <td>
                      <div class="semibold hover-link" style="cursor:pointer; font-size:13px;" onclick="PatientsPage.previewDocument('${escapeHtml(d.id)}')">
                        ${escapeHtml(titleText)}
                      </div>
                      <div class="text-sub" style="font-size:11px;">${escapeHtml(d.fileName || (titleText.replace(/\s+/g, '_') + '.pdf'))}${d.description ? ' · ' + escapeHtml(d.description) : ''}</div>
                    </td>
                    <td><span class="badge badge-neutral" style="font-size:11px;">${escapeHtml(d.category || 'Medical Documents')}</span></td>
                    <td><span class="tag-chip" style="font-size:11px; font-weight:600;">${escapeHtml(fileExt)}</span> <span class="text-sub" style="font-size:11px;">(${escapeHtml(sizeText)})</span></td>
                    <td class="text-sub" style="font-size:12px;">${escapeHtml(d.uploadDate || '2026-10-15')}</td>
                    <td class="text-sub" style="font-size:12px;">${escapeHtml(d.uploadedBy || 'Dr. Sarah Bennett')}</td>
                    <td style="text-align:right;">
                      <div style="display:flex; align-items:center; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-secondary btn-sm" style="padding:3px 8px; font-size:11px;" onclick="PatientsPage.previewDocument('${escapeHtml(d.id)}')">Preview</button>
                        <button class="btn btn-secondary btn-sm" style="padding:3px 8px; font-size:11px;" onclick="PatientsPage.downloadDocument('${escapeHtml(d.id)}')">Download</button>
                        <button class="btn btn-secondary btn-sm" style="padding:3px 8px; font-size:11px; color:var(--critical);" onclick="PatientsPage.deleteDocument('${escapeHtml(patient.id)}', '${escapeHtml(d.id)}')">Delete</button>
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

  // =========================================================================
  // 9. TAB 7: FOLLOW-UPS WORKSPACE (4 SECONDARY SUB-TABS)
  // =========================================================================
  function renderFollowupsWorkspace(patient) {
    const activeSub = currentSecondaryTabs.followups || 'upcoming';
    const allFollowUps = MedoraStore.getFollowUps(patient.id) || [];
    const upcoming = allFollowUps.filter(f => f.status !== 'Completed');
    const completed = allFollowUps.filter(f => f.status === 'Completed');

    return `
      <div class="sub-tabs-header" style="margin-bottom: 20px;">
        <button class="sub-tab-btn ${activeSub === 'upcoming' ? 'active' : ''}" data-subtab="followups:upcoming">Upcoming Follow-ups (${upcoming.length})</button>
        <button class="sub-tab-btn ${activeSub === 'completed' ? 'active' : ''}" data-subtab="followups:completed">Completed Follow-ups (${completed.length})</button>
        <button class="sub-tab-btn ${activeSub === 'missed' ? 'active' : ''}" data-subtab="followups:missed">Missed / Overdue</button>
        <button class="sub-tab-btn ${activeSub === 'notes' ? 'active' : ''}" data-subtab="followups:notes">Follow-up Notes</button>
      </div>

      <div id="subtab-content">
        ${renderFollowUpsTab(patient)}
      </div>
    `;
  }

  function renderFollowUpsTab(patient) {
    const activeSub = currentSecondaryTabs.followups || 'upcoming';
    const allFollowUps = MedoraStore.getFollowUps(patient.id) || [];

    const headerHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Clinical Follow-up Surveillance & Recall</h2>
          <div class="text-sub">Longitudinal care checkpoints, post-visit evaluations, and overdue recall tracking</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openAddFollowUpModal('${escapeHtml(patient.id)}')">
          ${MedoraComponents.getIcon('plus')} Schedule Follow-up
        </button>
      </div>
    `;

    if (activeSub === 'notes') {
      return `
        ${headerHtml}
        ${allFollowUps.length === 0 ? `
          <div class="card" style="padding:32px; text-align:center; color:var(--text-secondary);">No clinical follow-up notes recorded for this patient.</div>
        ` : allFollowUps.map(f => {
          const targetDate = f.dueDate || f.followUpDate || f.date || 'Scheduled';
          const noteText = f.followUpNotes || f.notes || f.completedNotes || f.reason || 'Follow-up monitoring and adherence review.';
          return `
            <div class="card" style="margin-bottom:14px;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px solid var(--border-light); padding-bottom:8px;">
                <div>
                  <strong style="font-size:13.5px;">${escapeHtml(f.type || 'Clinical Follow-up')}</strong>
                  <span class="text-sub" style="margin-left:8px; font-size:11.5px;">ID: <span style="font-family:monospace;">${escapeHtml(f.id || 'FLP')}</span> · Target: ${escapeHtml(targetDate)}</span>
                </div>
                ${MedoraComponents.renderBadge(f.status || 'Scheduled')}
              </div>
              <div style="font-size:12.5px; line-height:1.6; color:var(--text-primary); display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <div><strong>Clinical Objective:</strong> ${escapeHtml(f.reason || 'Routine surveillance')}</div>
                <div><strong>Condition Status:</strong> ${escapeHtml(f.condition || 'Stable')}</div>
                <div><strong>Treatment Response:</strong> ${escapeHtml(f.treatmentResponse || 'Tolerating prescribed regimen well')}</div>
                <div><strong>Medication Review:</strong> ${escapeHtml(f.medicationReview || 'Continue current dosages')}</div>
              </div>
              <div style="margin-top:10px; padding:10px 12px; background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px; font-size:12px;">
                <strong>Physician Follow-up Notes:</strong> ${escapeHtml(noteText)}
              </div>
            </div>
          `;
        }).join('')}
      `;
    }

    let list = [];
    let emptyMsg = 'No follow-up records found.';
    if (activeSub === 'upcoming') {
      list = allFollowUps.filter(f => f.status !== 'Completed');
      emptyMsg = 'No upcoming follow-up appointments scheduled for this patient.';
    } else if (activeSub === 'completed') {
      list = allFollowUps.filter(f => f.status === 'Completed');
      emptyMsg = 'No completed follow-up records found for this patient.';
    } else if (activeSub === 'missed') {
      list = allFollowUps.filter(f => {
        const d = f.dueDate || f.followUpDate || f.date || '';
        return f.status === 'Missed' || f.status === 'Overdue' || (f.status !== 'Completed' && d && d < '2026-11-30');
      });
      emptyMsg = 'No missed or overdue follow-ups recorded.';
    }

    return `
      ${headerHtml}
      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Follow-up ID</th>
                <th>Target Date & Time</th>
                <th>Follow-up Type</th>
                <th>Clinical Reason / Objective</th>
                <th>Condition</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-secondary);">${emptyMsg}</td></tr>
              ` : list.map(f => {
                const targetDate = f.dueDate || f.followUpDate || f.date || '2026-12-05';
                const targetTime = f.followUpTime || f.time || '10:00 AM';
                const isDone = f.status === 'Completed';
                return `
                  <tr>
                    <td style="font-family:monospace; font-weight:600; font-size:12px;">${escapeHtml(f.id || 'FLP-201')}</td>
                    <td>
                      <div class="semibold" style="font-size:12.5px;">${escapeHtml(targetDate)}</div>
                      <div class="text-sub" style="font-size:11px;">${escapeHtml(targetTime)}</div>
                    </td>
                    <td><span class="tag-chip" style="font-size:11px;">${escapeHtml(f.type || 'Clinical Follow-up')}</span></td>
                    <td style="font-size:12.5px; max-width:260px;">
                      <div class="semibold">${escapeHtml(f.reason || 'Routine Chronic Care Review')}</div>
                      ${(f.followUpNotes || f.notes) ? `<div class="text-sub" style="font-size:11px;">${escapeHtml(f.followUpNotes || f.notes)}</div>` : ''}
                    </td>
                    <td style="font-size:12px;">${escapeHtml(f.condition || 'Stable')}</td>
                    <td>${MedoraComponents.renderBadge(f.status || 'Scheduled')}</td>
                    <td style="text-align:right;">
                      ${isDone ? `
                        <span class="text-sub" style="font-size:11.5px; font-weight:500;">Completed</span>
                      ` : `
                        <button class="btn btn-mint btn-sm" style="padding:3px 10px; font-size:11.5px;" onclick="PatientsPage.completeFollowUp('${escapeHtml(f.id)}', '${escapeHtml(patient.id)}')">
                          ${MedoraComponents.getIcon('check')} Complete
                        </button>
                      `}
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

  // =========================================================================
  // 10. TAB 8: CONSENT & ACCESS WORKSPACE
  // =========================================================================
  function renderConsentWorkspace(patient) {
    const perms = patient.permissions || {
      demographics: 'Approved',
      clinicalNotes: 'Approved',
      diagnostics: 'Approved',
      prescriptions: 'Approved',
      billing: 'Not Approved',
      psychological: 'Pending'
    };

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
        <div>
          <h2 style="font-size:16px; margin:0;">Patient Consent & Category Access Matrix</h2>
          <div class="text-sub">Institutional electronic health record release permissions and category authorization</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}')">
          ${MedoraComponents.getIcon('plus')} Request Additional Access
        </button>
      </div>

      <!-- Consent Status Overview -->
      <div class="card" style="margin-bottom: 20px; padding: 18px 22px;">
        ${(() => {
          const cRec = (MedoraStore.getConsentRecords() || []).find(cr => cr.patientId === patient.id);
          const methodLabel = (cRec && cRec.consentMethod) || ((patient.consentStatus || 'Approved') === 'Approved' ? 'Digital Consent' : 'Pending Digital Acceptance');
          const channelLabel = (cRec && cRec.consentChannel) || 'Medora Patient Portal';
          return `
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
              <div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div style="font-weight: 600; font-size: 14px;">Overall General Medical Consent: ${patient.consentStatus || 'Approved'}</div>
                  <span class="badge badge-mint">${methodLabel}</span>
                </div>
                <div style="font-size: 12px; color: var(--text-secondary); margin-top: 2px;">
                  Captured via ${channelLabel} at ${MedoraStore.getActiveFacility().name}${(cRec && cRec.digitalAcceptedAt) ? ` (${cRec.digitalAcceptedAt})` : ''}.
                </div>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consent-management?patientId=${patient.id}')">
                ${MedoraComponents.getIcon('consent')} Audit Logs
              </button>
            </div>
          `;
        })()}
      </div>

      <!-- Category Permissions Table -->
      <div class="card" style="padding: 0; overflow: hidden; margin-bottom: 20px;">
        <table class="table">
          <thead>
            <tr>
              <th>Information Category</th>
              <th>Regulatory Scope</th>
              <th>Current Authorization Status</th>
              <th>Expiration / Audit</th>
              <th style="text-align: right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              const cfMeta = MedoraStore.getCrossFacilityOverviewMeta ? MedoraStore.getCrossFacilityOverviewMeta(patient) : null;
              const notesStatus = cfMeta ? (getExternalGate(patient, 'clinicalNotes').status || 'Restricted') : 'Authorized';
              const labsStatus = cfMeta ? (getExternalGate(patient, 'labs').status || 'Restricted') : 'Authorized';
              const rxStatus = cfMeta ? (getExternalGate(patient, 'medications').status || 'Restricted') : 'Authorized';
              const diagStatus = cfMeta ? (getExternalGate(patient, 'diagnoses').status || 'Restricted') : 'Authorized';
              return `
                <tr>
                  <td class="semibold">Demographics & Insurance Basic</td>
                  <td>HIPAA Treatment, Payment & Operations</td>
                  <td><span class="badge badge-mint">Authorized</span></td>
                  <td>Permanent</td>
                  <td style="text-align: right;"><span class="text-sub">Active</span></td>
                </tr>
                <tr>
                  <td class="semibold">Clinical Notes & Encounter Records</td>
                  <td>${cfMeta ? 'Cross-Facility External Release' : 'General Outpatient Electronic Release'}</td>
                  <td>${cfMeta ? MedoraComponents.renderBadge(notesStatus) : '<span class="badge badge-mint">Authorized</span>'}</td>
                  <td>${cfMeta ? escapeHtml(cfMeta.consentValidity) : 'Annual Renewal (2027)'}</td>
                  <td style="text-align: right;">
                    ${cfMeta && notesStatus !== 'Approved'
                      ? `<button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Clinical Progress Notes')">Request Access</button>`
                      : `<span class="text-sub">Active</span>`}
                  </td>
                </tr>
                <tr>
                  <td class="semibold">Diagnoses & Problem List</td>
                  <td>${cfMeta ? 'Cross-Facility External Release' : 'General Medical Release'}</td>
                  <td>${cfMeta ? MedoraComponents.renderBadge(diagStatus) : '<span class="badge badge-mint">Authorized</span>'}</td>
                  <td>${cfMeta ? escapeHtml(cfMeta.consentValidity) : 'Annual Renewal (2027)'}</td>
                  <td style="text-align: right;">
                    ${cfMeta && diagStatus !== 'Approved'
                      ? `<button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Diagnoses & Problem List')">Request Access</button>`
                      : `<span class="text-sub">Active</span>`}
                  </td>
                </tr>
                <tr>
                  <td class="semibold">Diagnostic Orders & Laboratory Results</td>
                  <td>Diagnostic Sharing Release</td>
                  <td>${cfMeta ? MedoraComponents.renderBadge(labsStatus) : '<span class="badge badge-mint">Authorized</span>'}</td>
                  <td>${cfMeta ? escapeHtml(cfMeta.consentValidity) : 'Annual Renewal (2027)'}</td>
                  <td style="text-align: right;">
                    ${cfMeta && labsStatus !== 'Approved'
                      ? `<button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Laboratory & Pathology')">Request Access</button>`
                      : `<span class="text-sub">Active</span>`}
                  </td>
                </tr>
                <tr>
                  <td class="semibold">Prescriptions & Medication Ledgers</td>
                  <td>E-Prescribing & Pharmacy Data Network</td>
                  <td>${cfMeta ? MedoraComponents.renderBadge(rxStatus) : '<span class="badge badge-mint">Authorized</span>'}</td>
                  <td>${cfMeta ? escapeHtml(cfMeta.consentValidity) : 'Annual Renewal (2027)'}</td>
                  <td style="text-align: right;">
                    ${cfMeta && rxStatus !== 'Approved'
                      ? `<button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Medications & Rx Orders')">Request Access</button>`
                      : `<span class="text-sub">Active</span>`}
                  </td>
                </tr>
              `;
            })()}
            <tr style="background: #FFFDF7;">
              <td class="semibold">Billing, Claims & Financial History</td>
              <td>Financial Privacy Release</td>
              <td>${MedoraComponents.renderBadge(perms.billing || 'Not Approved')}</td>
              <td>Restricted</td>
              <td style="text-align: right;">
                <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Billing & Financial Records')">Request Access</button>
              </td>
            </tr>
            <tr style="background: #FFFDF7;">
              <td class="semibold">Behavioral Health & Psychotherapy Notes</td>
              <td>42 CFR Part 2 Confidentiality Protection</td>
              <td>${MedoraComponents.renderBadge(perms.psychological || 'Pending')}</td>
              <td>Restricted</td>
              <td style="text-align: right;">
                <button class="btn btn-secondary btn-sm" onclick="PatientsPage.openRequestAccessModal('${patient.id}', 'Behavioral Health Records')">Request Access</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="masked-data-notice">
        <strong>Data Protection Notice:</strong> In compliance with federal patient privacy regulations, restricted information categories remain masked until the patient electronically executes the supplementary authorization release.
      </div>
    `;
  }

  // =========================================================================
  // 11. NAVIGATION & EVENT LISTENERS
  // =========================================================================
  function attachProfileTabListeners(container, patient) {
    // Primary tab clicks
    container.querySelectorAll('.tab-btn[data-ptab]').forEach(btn => {
      btn.onclick = () => {
        const ptab = btn.getAttribute('data-ptab');
        switchPrimaryTab(ptab);
      };
    });

    // Secondary sub-tab clicks (segmented pills)
    container.querySelectorAll('.sub-tab-btn[data-subtab]').forEach(btn => {
      btn.onclick = () => {
        const [prim, sub] = btn.getAttribute('data-subtab').split(':');
        if (prim && sub) {
          currentSecondaryTabs[prim] = sub;
          const workspace = container.querySelector('#subtab-content');
          if (workspace) {
            container.querySelectorAll('.sub-tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (prim === 'records') workspace.innerHTML = renderMedicalRecordsSubTab(patient, sub);
            else if (prim === 'consultations') {
              workspace.innerHTML = sub === 'active' ? renderActiveConsultationForm(patient) :
                                    sub === 'telemedicine' ? renderTelemedicineTab(patient) :
                                    renderConsultationsTab(patient);
            } else if (prim === 'vitals') {
              workspace.innerHTML = sub === 'previous' ? renderPreviousVitalsTab(patient) :
                                    sub === 'trends' ? renderVitalTrendsTab(patient) :
                                    sub === 'rpm' ? renderRpmTab(patient) :
                                    sub === 'home' ? renderHomeMonitoringTab(patient) :
                                    renderVitalsTab(patient);
            } else if (prim === 'treatment') {
              workspace.innerHTML = sub === 'diagnostics' ? renderLabsTab(patient) :
                                    sub === 'careplans' ? renderCarePlansTab(patient) :
                                    sub === 'careprograms' ? renderCareProgramsTab(patient) :
                                    sub === 'tasks' ? renderTasksTab(patient) :
                                    sub === 'referrals' ? renderReferralsTab(patient) :
                                    renderPrescriptionsTab(patient);
            } else if (prim === 'documents') {
              workspace.innerHTML = renderDocumentManagementTab(patient);
            } else if (prim === 'followups') {
              workspace.innerHTML = renderFollowUpsTab(patient);
            }
          }
        }
      };
    });
  }

  function switchPrimaryTab(primaryTabName, optionalSubTab = null) {
    currentPrimaryTab = primaryTabName;
    if (optionalSubTab && currentSecondaryTabs[primaryTabName]) {
      currentSecondaryTabs[primaryTabName] = optionalSubTab;
    }
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) {
      const hash = window.location.hash.split('?')[1] || '';
      const params = new URLSearchParams(hash);
      const patientId = params.get('patientId') || params.get('id');
      if (patientId) renderPatientProfile(currentContainer, patientId);
    }
  }

  function toggleFavorite(patientId) {
    MedoraStore.toggleFavoritePatient(patientId);
    const p = MedoraStore.getPatientById(patientId);
    MedoraComponents.showToast(`${p.name} ${p.isFavorite ? 'added to favorites' : 'removed from favorites'}.`, 'success');
    
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) {
      const hash = window.location.hash.split('?')[1] || '';
      const params = new URLSearchParams(hash);
      const selectedId = params.get('patientId') || params.get('id');
      if (selectedId) {
        renderPatientProfile(currentContainer, selectedId);
      } else {
        renderPatientDirectory(currentContainer);
      }
    }
  }

  function toggleMoreActionsMenu() {
    const menu = document.getElementById('patient-more-actions-menu');
    if (menu) {
      menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
    }
  }

  // Close more actions menu when clicking outside
  document.addEventListener('click', (e) => {
    const menu = document.getElementById('patient-more-actions-menu');
    const btn = document.getElementById('btn-patient-more-actions');
    if (menu && btn && !btn.contains(e.target) && !menu.contains(e.target)) {
      menu.style.display = 'none';
    }
  });

  // =========================================================================
  // 12. PATIENT-SPECIFIC MODALS & CLINICAL DEMONSTRATION WORKFLOWS
  // =========================================================================
  function openEscalateModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    const mrn = patient.mrn || ('MRN-' + (patient.id ? patient.id.replace('P-', '') : '10294'));
    const conditions = (patient.conditions && patient.conditions.length) ? patient.conditions.join(', ') : 'Routine Clinical Care';
    const clinicalRisk = (patient.flags && patient.flags.includes('High Risk')) ? 'High Risk' : (patient.clinicalRisk || 'High Risk');

    const roleRecipients = {
      'Nurse': [
        'Brenda Moore, RN (Lead Triage Nurse)',
        'Michael Chang, BSN, RN (Inpatient Charge Nurse)',
        'Sarah Jenkins, RN (Cardiac Care Nurse)',
        'Nurse Karen Diaz, RN (Rapid Triage Nurse)'
      ],
      'Doctor': [
        'Dr. Katherine Lee, MD (Attending Physician)',
        'Dr. Gregory House, MD (Internal Medicine)',
        'Dr. Eric Foreman, MD (Hospitalist)',
        'Dr. Sarah Bennett, MD (Primary Care Physician)'
      ],
      'Specialist': [
        'Dr. Gregory House, MD (Cardiology Specialist)',
        'Dr. Arthur Pendelton, MD (Pulmonology Specialist)',
        'Dr. Katherine Lee, MD (Rheumatology Specialist)',
        'Dr. Raymond Patel, PharmD (Clinical Pharmacology Specialist)',
        'Dr. Elena Rostova, MD (Nephrology Specialist)'
      ],
      'Emergency Response Team': [
        'Rapid Response Team Alpha (Code Blue / Acute Triage)',
        'Emergency Department On-Call Trauma Team',
        'Cardiac ICU Resuscitation Unit'
      ],
      'Care Coordinator': [
        'Angela Martin, MSW (Lead Care Coordinator)',
        'Robert Vance, LCSW (Complex Case Manager)',
        'Emily Watson, RN (Post-Acute Care Coordinator)'
      ]
    };

    const defaultRole = 'Nurse';
    const defaultRecipients = roleRecipients[defaultRole];

    MedoraComponents.openModal({
      title: 'Escalate Patient',
      bodyHtml: `
        <form id="escalate-patient-form" onsubmit="return false;">
          <!-- Patient Details (Auto-populated) -->
          <div style="background: var(--bg-hover, #F8FAFC); border: 1px solid var(--border-color, #E2E8F0); border-radius: 8px; padding: 14px 16px; margin-bottom: 16px;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 10px;">
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary, #64748B); font-weight: 600; letter-spacing: 0.5px;">Patient Name</div>
                <div style="font-size: 14.5px; font-weight: 600; color: var(--text-primary, #0F172A); margin-top: 2px;">${patient.name}</div>
              </div>
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary, #64748B); font-weight: 600; letter-spacing: 0.5px;">Patient ID & MRN</div>
                <div style="font-size: 13.5px; font-family: monospace; font-weight: 600; color: var(--text-primary, #0F172A); margin-top: 2px;">${patient.id} · ${mrn}</div>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 12px; padding-top: 10px; border-top: 1px dashed var(--border-color, #E2E8F0);">
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary, #64748B); font-weight: 600; letter-spacing: 0.5px;">Current Medical Condition</div>
                <div style="font-size: 13px; color: var(--text-primary, #0F172A); margin-top: 2px;">${conditions}</div>
              </div>
              <div>
                <div style="font-size: 11px; text-transform: uppercase; color: var(--text-secondary, #64748B); font-weight: 600; letter-spacing: 0.5px;">Clinical Risk</div>
                <div style="margin-top: 4px;">
                  <span class="badge badge-critical" style="font-size: 11px; padding: 3px 8px; font-weight: 600; background: #FEE2E2; color: #DC2626; border-radius: 4px; display: inline-flex; align-items: center; gap: 4px;">
                    ⚠️ ${clinicalRisk}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Escalate To & Select Recipient -->
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 600; font-size: 12.5px; margin-bottom: 6px; display: block;">Escalate To <span class="required" style="color: #DC2626;">*</span></label>
              <select class="form-control" id="esc-role" style="height: 38px; width: 100%; border-radius: 6px;" required>
                <option value="Nurse" selected>Nurse</option>
                <option value="Doctor">Doctor</option>
                <option value="Specialist">Specialist</option>
                <option value="Emergency Response Team">Emergency Response Team</option>
                <option value="Care Coordinator">Care Coordinator</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 600; font-size: 12.5px; margin-bottom: 6px; display: block;">Select Recipient <span class="required" style="color: #DC2626;">*</span></label>
              <select class="form-control" id="esc-recipient" style="height: 38px; width: 100%; border-radius: 6px;" required>
                ${defaultRecipients.map(r => `<option value="${r}">${r}</option>`).join('')}
              </select>
            </div>
          </div>

          <!-- Priority & Reason for Escalation -->
          <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 14px; margin-bottom: 14px;">
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 600; font-size: 12.5px; margin-bottom: 6px; display: block;">Priority <span class="required" style="color: #DC2626;">*</span></label>
              <select class="form-control" id="esc-priority" style="height: 38px; width: 100%; border-radius: 6px;" required>
                <option value="High" selected>High</option>
                <option value="Urgent">Urgent</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label class="form-label" style="font-weight: 600; font-size: 12.5px; margin-bottom: 6px; display: block;">Reason for Escalation <span class="required" style="color: #DC2626;">*</span></label>
              <input type="text" class="form-control" id="esc-reason" list="esc-reasons-list" style="height: 38px; width: 100%; border-radius: 6px;" placeholder="Select or type reason..." value="Acute Vitals Decompensation / Hemodynamic Instability" required />
              <datalist id="esc-reasons-list">
                <option value="Acute Vitals Decompensation / Hemodynamic Instability"></option>
                <option value="Critical Laboratory Alert / Severe Electrolyte Derangement"></option>
                <option value="Severe Adverse Drug Reaction / Toxicity Alert"></option>
                <option value="Rapid Cognitive or Neurological Status Decline"></option>
                <option value="Uncontrolled Glycemic Spike / Diabetic Ketoacidosis Risk"></option>
                <option value="Acute Coronary Syndrome / Arrhythmia Escalation"></option>
                <option value="Suspected Sepsis / Severe Systemic Deterioration"></option>
              </datalist>
            </div>
          </div>

          <!-- Clinical Notes / Instructions -->
          <div class="form-group" style="margin-bottom: 8px;">
            <label class="form-label" style="font-weight: 600; font-size: 12.5px; margin-bottom: 6px; display: block;">Clinical Notes / Instructions <span class="required" style="color: #DC2626;">*</span></label>
            <textarea class="form-control" id="esc-notes" rows="4" style="width: 100%; border-radius: 6px; resize: vertical; padding: 8px 10px; font-size: 13px;" placeholder="Enter specific clinical instructions, immediate bedside orders, vitals thresholds, or guidance for the recipient..." required></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()" style="padding: 8px 18px; font-size: 13px; font-weight: 500;">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-escalate-footer" onclick="PatientsPage.submitEscalation('${patient.id}')" style="background:#DC2626; color:#ffffff; font-weight:600; padding:8px 18px; border-radius:6px; cursor:pointer; display:inline-flex; align-items:center; gap:6px; border:none; font-size:13px;">
          ${MedoraComponents.getIcon('alertTriangle')} Confirm Escalation
        </button>
      `,
      onRender: (overlay) => {
        const roleSelect = overlay.querySelector('#esc-role');
        const recipientSelect = overlay.querySelector('#esc-recipient');
        if (roleSelect && recipientSelect) {
          roleSelect.addEventListener('change', (e) => {
            const selectedRole = e.target.value;
            const list = roleRecipients[selectedRole] || [];
            recipientSelect.innerHTML = list.map(r => `<option value="${r}">${r}</option>`).join('');
          });
        }
      }
    });

    // Fallback dynamic dropdown listener for Escalate To -> Select Recipient
    setTimeout(() => {
      const roleSelect = document.getElementById('esc-role');
      const recipientSelect = document.getElementById('esc-recipient');
      if (roleSelect && recipientSelect) {
        roleSelect.addEventListener('change', (e) => {
          const selectedRole = e.target.value;
          const list = roleRecipients[selectedRole] || [];
          recipientSelect.innerHTML = list.map(r => `<option value="${r}">${r}</option>`).join('');
        });
      }
    }, 20);
  }

  function submitEscalation(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    const mrn = patient.mrn || ('MRN-' + (patient.id ? patient.id.replace('P-', '') : '10294'));
    const conditions = (patient.conditions && patient.conditions.length) ? patient.conditions.join(', ') : 'Routine Clinical Care';
    const clinicalRisk = (patient.flags && patient.flags.includes('High Risk')) ? 'High Risk' : (patient.clinicalRisk || 'High Risk');

    const role = (document.getElementById('esc-role') && document.getElementById('esc-role').value) || 'Nurse';
    const recipient = (document.getElementById('esc-recipient') && document.getElementById('esc-recipient').value) || 'Brenda Moore, RN (Lead Triage Nurse)';
    const priority = (document.getElementById('esc-priority') && document.getElementById('esc-priority').value) || 'High';
    const reason = (document.getElementById('esc-reason') && document.getElementById('esc-reason').value.trim()) || 'Acute Clinical Concern';
    const notes = (document.getElementById('esc-notes') && document.getElementById('esc-notes').value.trim()) || 'Immediate clinical review requested.';

    MedoraStore.addEscalation({
      patientId: patient.id,
      patientName: patient.name,
      patientMrn: mrn,
      conditions: patient.conditions || [conditions],
      clinicalRisk: clinicalRisk,
      role: role,
      delegatedRole: role,
      escalatedTo: recipient,
      assignedRecipient: recipient,
      recipient: recipient,
      priority: priority,
      reason: reason,
      alertType: reason,
      type: 'Clinical Escalation: ' + reason,
      clinicalNotes: notes,
      clinicalInstructions: notes,
      escalationType: reason
    });

    MedoraComponents.closeModal();
    MedoraComponents.showToast(`Patient escalation confirmed and dispatched to ${recipient} [${priority}].`, 'success');

    // Re-render if on patients or profile
    const hash = window.location.hash || '';
    const container = document.getElementById('page-content');
    if (container) {
      if (hash.includes('patientId=')) {
        renderPatientProfile(container, patient.id);
      } else if (hash.includes('patients')) {
        render(container);
      }
    }
  }

  function openRequestAccessModal(patientId, preselectedCategory = '') {
    MedoraComponents.openRequestAccessModal({
      patientId,
      preselectedCategory,
      onSubmitted: () => {
        const currentContainer = document.getElementById('page-content');
        if (currentContainer && patientId) renderPatientProfile(currentContainer, patientId);
      }
    });
  }

  function openVoiceNotesModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    MedoraComponents.openModal({
      title: `Physician Voice Dictation (Interactive Demo) — ${patient.name}`,
      bodyHtml: `
        <div style="text-align:center; padding:16px 0;">
          <div id="mic-pulse-circle" style="width:72px; height:72px; border-radius:50%; background:#EEF3F0; display:flex; align-items:center; justify-content:center; margin:0 auto 16px auto; color:var(--mint-text);">
            ${MedoraComponents.getIcon('mic')}
          </div>
          <div style="font-weight:600; font-size:14px; margin-bottom:4px;" id="voice-status-text">Dictation Ready</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:16px;">Click Start Dictation to simulate real-time AI transcription into clinical SOAP format.</div>

          <div class="form-group" style="text-align:left;">
            <label class="form-label">Real-time Transcribed Text</label>
            <textarea class="form-control" id="transcribed-text" rows="4" placeholder="Transcription will stream here..."></textarea>
          </div>
        </div>
      `,
      confirmText: 'Insert into SOAP Note',
      onConfirm: () => {
        const transcribed = document.getElementById('transcribed-text').value;
        const soapSubjective = document.getElementById('soap-s');
        if (soapSubjective && transcribed) {
          soapSubjective.value += '\n[Voice Dictation]: ' + transcribed;
        }
        MedoraComponents.showToast('Voice transcription inserted into active note.', 'success');
      }
    });

    // Interactive button binding in modal
    setTimeout(() => {
      const pulseCircle = document.getElementById('mic-pulse-circle');
      const statusText = document.getElementById('voice-status-text');
      const textarea = document.getElementById('transcribed-text');

      if (pulseCircle && statusText && textarea) {
        pulseCircle.style.cursor = 'pointer';
        pulseCircle.onclick = () => {
          pulseCircle.style.background = '#FEF2F2';
          pulseCircle.style.color = 'var(--critical)';
          statusText.innerText = 'Listening & Transcribing...';
          textarea.value = 'Patient reports excellent adherence to 1000mg Metformin twice daily. Denies dizziness or peripheral numbness. Reports morning fasting fingerstick values consistently between 95 and 108 mg/dL. Recommending continuation of current medical regimen.';
        };
      }
    }, 100);
  }

  function openAddDiagnosisModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    MedoraComponents.openModal({
      title: `Add Diagnosis / Problem — ${patient.name}`,
      bodyHtml: `
        <form id="add-diagnosis-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Diagnosis / Condition Name <span class="required">*</span></label>
            <input type="text" class="form-control" id="diag-name" placeholder="e.g., Essential Hypertension, Type 2 Diabetes" required />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group">
              <label class="form-label">ICD-10 Code</label>
              <input type="text" class="form-control" id="diag-icd" placeholder="e.g., I10, E11.9" value="I10" />
            </div>
            <div class="form-group">
              <label class="form-label">Chronicity</label>
              <select class="form-control" id="diag-chronicity">
                <option value="Chronic Condition">Chronic Condition</option>
                <option value="Acute Episode">Acute Episode</option>
                <option value="Recurrent">Recurrent</option>
              </select>
            </div>
          </div>
        </form>
      `,
      confirmText: 'Add to Problem List',
      onConfirm: () => {
        const name = document.getElementById('diag-name').value;
        const icd = document.getElementById('diag-icd').value;
        const chronicity = document.getElementById('diag-chronicity').value;

        if (!patient.diagnoses) patient.diagnoses = [];
        patient.diagnoses.push({
          name: name,
          icd: icd || 'E11.9',
          category: chronicity,
          status: 'Active',
          date: 'Today'
        });
        if (!patient.conditions) patient.conditions = [];
        if (!patient.conditions.includes(name)) patient.conditions.push(name);

        MedoraStore.updatePatient(patient);
        MedoraComponents.showToast(`Diagnosis "${name}" added to patient chart.`, 'success');
        const container = document.getElementById('page-content');
        if (container) renderPatientProfile(container, patient.id);
      }
    });
  }

  function openAddAllergyModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    MedoraComponents.openModal({
      title: `Document Known Allergy — ${patient.name}`,
      bodyHtml: `
        <form id="add-allergy-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Allergen / Substance <span class="required">*</span></label>
            <input type="text" class="form-control" id="all-name" placeholder="e.g., Penicillin, Sulfa drugs, Latex" required />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group">
              <label class="form-label">Reaction Type</label>
              <input type="text" class="form-control" id="all-reaction" placeholder="e.g., Hives, Anaphylaxis, Bronchospasm" value="Hives & Urticaria" />
            </div>
            <div class="form-group">
              <label class="form-label">Severity</label>
              <select class="form-control" id="all-severity">
                <option value="Severe">Severe / Life Threatening</option>
                <option value="Moderate" selected>Moderate</option>
                <option value="Mild">Mild</option>
              </select>
            </div>
          </div>
        </form>
      `,
      confirmText: 'Save Allergy to Chart',
      onConfirm: () => {
        const name = document.getElementById('all-name').value;
        const reaction = document.getElementById('all-reaction').value;
        const severity = document.getElementById('all-severity').value;

        if (!patient.allergiesDetail) patient.allergiesDetail = [];
        patient.allergiesDetail.push({
          allergen: name,
          reaction: reaction,
          severity: severity,
          onset: 'Today'
        });
        if (!patient.allergies) patient.allergies = [];
        patient.allergies = patient.allergies.filter(a => a !== 'NKDA');
        patient.allergies.push(name);

        MedoraStore.updatePatient(patient);
        MedoraComponents.showToast(`Allergy "${name}" recorded.`, 'success');
        const container = document.getElementById('page-content');
        if (container) renderPatientProfile(container, patient.id);
      }
    });
  }

  function openAddProgressNoteModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    MedoraComponents.openModal({
      title: `Add Physician Progress Note — ${patient.name}`,
      bodyHtml: `
        <form id="add-note-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Note Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="note-title" value="Outpatient Ambulatory Follow-up" required />
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group">
              <label class="form-label">Subjective (S)</label>
              <textarea class="form-control" id="n-soap-s" rows="3">Patient reports compliance with prescribed therapy. No acute distress.</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Objective (O)</label>
              <textarea class="form-control" id="n-soap-o" rows="3">Vitals stable. Lungs clear, regular rhythm, no edema.</textarea>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Assessment (A)</label>
              <textarea class="form-control" id="n-soap-a" rows="3">Compensated chronic state under current medical management.</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Plan (P)</label>
              <textarea class="form-control" id="n-soap-p" rows="3">Maintain current medications. Repeat standard surveillance in 90 days.</textarea>
            </div>
          </div>
        </form>
      `,
      confirmText: 'Sign & Document Note',
      onConfirm: () => {
        const title = document.getElementById('note-title').value;
        const s = document.getElementById('n-soap-s').value;
        const o = document.getElementById('n-soap-o').value;
        const a = document.getElementById('n-soap-a').value;
        const p = document.getElementById('n-soap-p').value;

        MedoraStore.addProgressNote({
          patientId: patient.id,
          title: title,
          author: 'Dr. Sarah Bennett, MD',
          date: 'Today',
          encounterType: 'Ambulatory Visit',
          status: 'Signed',
          soap: { subjective: s, objective: o, assessment: a, plan: p }
        });

        MedoraComponents.showToast('Clinical progress note signed and added to chart.', 'success');
        const container = document.getElementById('page-content');
        if (container) renderPatientProfile(container, patient.id);
      }
    });
  }

  function saveActiveEncounter(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    const cc = document.getElementById('soap-cc') ? document.getElementById('soap-cc').value : 'Ambulatory Follow-up';
    const s = document.getElementById('soap-s') ? document.getElementById('soap-s').value : '';
    const o = document.getElementById('soap-o') ? document.getElementById('soap-o').value : '';
    const a = document.getElementById('soap-a') ? document.getElementById('soap-a').value : '';
    const p = document.getElementById('soap-p') ? document.getElementById('soap-p').value : '';

    MedoraStore.addConsultation({
      patientId: patient.id,
      patientName: patient.name,
      mrn: patient.mrn || ('MRN-' + patient.id.replace('P-', '')),
      date: 'Today',
      time: 'Just now',
      type: 'In-Person',
      chiefComplaint: cc,
      status: 'Completed',
      soap: { subjective: s, objective: o, assessment: a, plan: p }
    });

    MedoraComponents.showToast('Clinical encounter signed and documented successfully.', 'success');
    currentSecondaryTabs.consultations = 'history';
    const container = document.getElementById('page-content');
    if (container) renderPatientProfile(container, patient.id);
  }

  function calculateBmiLive() {
    const weightInput = document.getElementById('vit-weight');
    const heightInput = document.getElementById('vit-height');
    const bmiInput = document.getElementById('vit-bmi');
    if (!weightInput || !heightInput || !bmiInput) return;

    const w = parseFloat(weightInput.value);
    const h = parseFloat(heightInput.value);

    if (!isNaN(w) && !isNaN(h) && h > 0) {
      const heightInMeters = h / 100;
      const calculated = (w / (heightInMeters * heightInMeters)).toFixed(1);
      bmiInput.value = calculated;
    }
  }

  function saveVitals(patientId) {
    const temp = document.getElementById('vit-temp').value;
    const sys = document.getElementById('vit-sys').value;
    const dia = document.getElementById('vit-dia').value;
    const pulse = document.getElementById('vit-pulse').value;
    const hr = document.getElementById('vit-hr').value;
    const rr = document.getElementById('vit-rr').value;
    const spo2 = document.getElementById('vit-spo2').value;
    const weight = document.getElementById('vit-weight').value;
    const height = document.getElementById('vit-height').value;
    const glucose = document.getElementById('vit-glucose').value;
    const glucoseType = document.getElementById('vit-glucose-type').value;
    const chol = document.getElementById('vit-chol').value;

    const vitalsObj = {
      bp: `${sys}/${dia} mmHg`,
      temp: temp ? `${temp}°F` : '98.6°F',
      pulse: `${pulse} bpm`,
      hr: `${hr} bpm`,
      rr: `${rr} /min`,
      spo2: `${spo2}%`,
      weight: `${weight} kg`,
      height: `${height} cm`,
      bmi: document.getElementById('vit-bmi').value || '24.0',
      bloodGlucose: `${glucose} mg/dL`,
      glucoseReadingType: glucoseType,
      cholesterol: `${chol} mg/dL`
    };

    const patient = MedoraStore.getPatientById(patientId);
    if (patient) {
      patient.vitals = vitalsObj;
      if (!patient.vitalsHistory) patient.vitalsHistory = [];
      patient.vitalsHistory.unshift({
        date: 'Today, Just now',
        bp: vitalsObj.bp,
        hr: vitalsObj.hr,
        pulse: vitalsObj.pulse,
        rr: vitalsObj.rr,
        spo2: vitalsObj.spo2,
        temp: vitalsObj.temp,
        weight: vitalsObj.weight,
        height: vitalsObj.height,
        bmi: vitalsObj.bmi,
        bg: vitalsObj.bloodGlucose
      });

      MedoraStore.updatePatient(patient);
      MedoraComponents.showToast('Vitals updated and added to historical trajectory.', 'success');
      const currentContainer = document.getElementById('page-content');
      if (currentContainer) renderPatientProfile(currentContainer, patient.id);
    }
  }

  function openAddFollowUpModal(patientId) {
    MedoraComponents.openModal({
      title: 'Schedule Clinical Follow-up',
      bodyHtml: `
        <form id="followup-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Follow-up Type <span class="required">*</span></label>
            <select class="form-control" id="fu-type" required>
              <option value="In-Person Clinic Encounter">In-Person Clinic Encounter</option>
              <option value="Telemedicine Virtual Visit">Telemedicine Virtual Visit</option>
              <option value="Chronic Care Checkpoint">Chronic Care Checkpoint</option>
              <option value="Medication Adherence Review">Medication Adherence Review</option>
              <option value="Post-Hospitalization Recall">Post-Hospitalization Recall</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Target Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="fu-date" value="2026-12-15" required />
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical Rationale / Checkpoint Purpose <span class="required">*</span></label>
            <textarea class="form-control" id="fu-reason" rows="3" placeholder="Specify objective of follow-up (e.g. repeat HbA1c review, blood pressure check)..." required>Routine quarterly chronic disease surveillance and medication titration review.</textarea>
          </div>
        </form>
      `,
      confirmText: 'Schedule Follow-up',
      onConfirm: () => {
        const type = document.getElementById('fu-type').value;
        const date = document.getElementById('fu-date').value;
        const reason = document.getElementById('fu-reason').value;
        const patientObj = MedoraStore.getPatientById(patientId);

        MedoraStore.addFollowUp({
          patientId: patientId,
          patientName: patientObj ? patientObj.name : 'Patient',
          type: type,
          dueDate: date,
          followUpDate: date,
          reason: reason,
          status: 'Scheduled'
        });

        MedoraComponents.showToast('Clinical follow-up scheduled successfully.', 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) renderPatientProfile(currentContainer, patientId);
      }
    });
  }

  function completeFollowUp(followUpId, patientId) {
    MedoraStore.completeFollowUp(followUpId);
    MedoraComponents.showToast('Follow-up marked as completed.', 'success');
    const currentContainer = document.getElementById('page-content');
    if (currentContainer) renderPatientProfile(currentContainer, patientId);
  }

  function openEnrollCareProgramModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    MedoraComponents.openModal({
      title: `Enroll in Care Management Program — ${patient.name}`,
      bodyHtml: `
        <form id="enroll-program-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Care Program <span class="required">*</span></label>
            <select class="form-control" id="prog-name" required>
              <option value="Cardiometabolic Risk Reduction Program">Cardiometabolic Risk Reduction Program</option>
              <option value="Heart Failure GDMT Titration Protocol">Heart Failure GDMT Titration Protocol</option>
              <option value="Chronic Kidney Disease Stage 3 Protocol">Chronic Kidney Disease Stage 3 Protocol</option>
              <option value="Geriatric Fall Prevention & Mobility Protocol">Geriatric Fall Prevention & Mobility Protocol</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Initial Phase</label>
            <select class="form-control" id="prog-phase">
              <option value="Active Titration">Active Titration</option>
              <option value="Stabilization & Monitoring">Stabilization & Monitoring</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Care Coordinator</label>
            <input type="text" class="form-control" value="Dr. Sarah Bennett, MD" readonly style="background:#F9FAFB;" />
          </div>
        </form>
      `,
      confirmText: 'Confirm Enrollment',
      onConfirm: () => {
        const prog = document.getElementById('prog-name').value;
        patient.careProgram = prog;
        MedoraStore.updatePatient(patient);
        MedoraComponents.showToast(`Patient enrolled in "${prog}".`, 'success');
        const container = document.getElementById('page-content');
        if (container) renderPatientProfile(container, patient.id);
      }
    });
  }

  function openUploadDocModal(patientId) {
    MedoraComponents.openModal({
      title: 'Upload Clinical Document',
      bodyHtml: `
        <form id="upload-doc-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Document Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="doc-title" placeholder="e.g., Cardiology Outpatient Letter, Chest X-Ray Report" required />
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Category <span class="required">*</span></label>
            <select class="form-control" id="doc-cat" required>
              <option value="Specialist Letter">Specialist Letter</option>
              <option value="Diagnostic Imaging Scan">Diagnostic Imaging Scan</option>
              <option value="Laboratory Report">Laboratory Report</option>
              <option value="Hospital Discharge Summary">Hospital Discharge Summary</option>
              <option value="Patient Consent Release">Patient Consent Release</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Select File (PDF, PNG, JPG)</label>
            <input type="file" class="form-control" id="doc-file" accept=".pdf,.png,.jpg,.jpeg" />
          </div>
        </form>
      `,
      confirmText: 'Upload & Index Document',
      onConfirm: () => {
        const title = document.getElementById('doc-title').value;
        const cat = document.getElementById('doc-cat').value;
        const fileEl = document.getElementById('doc-file');
        const pickedFile = fileEl && fileEl.files && fileEl.files[0];
        const fileName = pickedFile ? pickedFile.name : ((title || 'Clinical_Document').replace(/\s+/g, '_') + '.pdf');
        const ext = fileName.includes('.') ? fileName.split('.').pop().toUpperCase() : 'PDF';

        MedoraStore.addPatientDocument(patientId, {
          title: title || 'Clinical Document',
          fileName: fileName,
          category: cat,
          fileType: ext,
          fileSize: pickedFile ? Math.max(1, Math.round(pickedFile.size / 1024)) + ' KB' : '1.4 MB',
          uploadDate: new Date().toISOString().split('T')[0],
          uploadedBy: 'Dr. Sarah Bennett'
        });

        MedoraComponents.showToast('Document uploaded and indexed successfully.', 'success');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer) renderPatientProfile(currentContainer, patientId);
      }
    });
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildGhanaCardSvgDataUrl(patient, cardNumber, doc) {
    const fullName = escapeHtml((patient.name || 'Patient').toUpperCase());
    const dob = escapeHtml(patient.dob || 'N/A');
    const gender = escapeHtml(patient.gender || 'N/A');
    const mrn = escapeHtml(patient.mrn || ('MRN-' + String(patient.id || '').replace('P-', '')));
    const cardNo = escapeHtml(cardNumber || 'Not Provided');
    const uploadDate = escapeHtml((doc && doc.uploadedDate) || '2026-01-15');
    const initials = escapeHtml((patient.name || 'PT').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase());

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="540" height="330" viewBox="0 0 540 330">
        <defs>
          <linearGradient id="cardBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F8FAFC"/>
            <stop offset="100%" stop-color="#EEF2F6"/>
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="536" height="326" rx="14" fill="url(#cardBg)" stroke="#CBD5E1" stroke-width="2"/>
        <rect x="2" y="2" width="536" height="54" rx="14" fill="#1F2937"/>
        <rect x="2" y="42" width="536" height="14" fill="#1F2937"/>
        <rect x="2" y="56" width="536" height="4" fill="#10B981"/>
        <text x="24" y="28" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="0.8">REPUBLIC OF GHANA · NATIONAL IDENTITY CARD</text>
        <text x="24" y="46" fill="#9CA3AF" font-family="Inter, Arial, sans-serif" font-size="10.5" font-weight="500">ECOWAS IDENTITY CARD · REGISTRATION SCAN COPY</text>

        <rect x="24" y="80" width="112" height="136" rx="8" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1.5"/>
        <circle cx="80" cy="128" r="24" fill="#475569"/>
        <text x="80" y="134" text-anchor="middle" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">${initials}</text>
        <rect x="44" y="164" width="72" height="32" rx="16" fill="#64748B" opacity="0.35"/>
        <text x="80" y="206" text-anchor="middle" fill="#475569" font-family="Inter, Arial, sans-serif" font-size="9" font-weight="600">VERIFIED PHOTO</text>

        <text x="156" y="96" fill="#64748B" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600">SURNAME &amp; GIVEN NAMES</text>
        <text x="156" y="115" fill="#0F172A" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700">${fullName}</text>

        <text x="156" y="144" fill="#64748B" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600">DATE OF BIRTH</text>
        <text x="156" y="161" fill="#1E293B" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">${dob}</text>

        <text x="320" y="144" fill="#64748B" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600">SEX</text>
        <text x="320" y="161" fill="#1E293B" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">${gender}</text>

        <text x="156" y="190" fill="#64748B" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600">PERSONAL ID NUMBER (GHANA CARD)</text>
        <text x="156" y="210" fill="#0F172A" font-family="monospace" font-size="15" font-weight="700">${cardNo}</text>

        <rect x="24" y="236" width="492" height="72" rx="8" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1"/>
        <text x="38" y="258" fill="#475569" font-family="Inter, Arial, sans-serif" font-size="10.5" font-weight="600">MEDICAL RECORD LINK: ${mrn} · PATIENT ID: ${escapeHtml(patient.id || '')}</text>
        <text x="38" y="276" fill="#64748B" font-family="Inter, Arial, sans-serif" font-size="10">Verified &amp; archived during Reception Portal intake (${uploadDate})</text>
        <text x="38" y="294" fill="#059669" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="700">STATUS: IDENTITY VERIFIED · NATIONAL IDENTITY REGISTER CHECKSUM MATCHED</text>
      </svg>
    `.trim();
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function viewGhanaCardDocument(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    const ghanaInfo = (typeof MedoraStore.getPatientGhanaCardInfo === 'function')
      ? MedoraStore.getPatientGhanaCardInfo(patient)
      : { isAuthorized: true, ghanaCardNumber: patient.ghanaCardId || null, document: patient.ghanaCardDocument || null };

    if (!ghanaInfo.isAuthorized) {
      MedoraComponents.showToast('Patient consent authorization is required to view this identity document.', 'warning');
      return;
    }

    const doc = ghanaInfo.document;
    if (!doc || !doc.fileName) {
      MedoraComponents.showToast('No Ghana Card document uploaded for this patient.', 'info');
      return;
    }

    const fileName = doc.fileName;
    const mime = String(doc.mimeType || doc.fileType || '').toLowerCase();
    const isPdf = mime.includes('pdf') || fileName.toLowerCase().endsWith('.pdf');
    const cardNumberDisplay = ghanaInfo.ghanaCardNumber || 'Not Provided';
    const patientMrn = patient.mrn || ('MRN-' + String(patient.id || '').replace('P-', ''));
    const generatedCardSvg = buildGhanaCardSvgDataUrl(patient, cardNumberDisplay, doc);

    let previewBody = '';
    if (isPdf) {
      if (doc.dataUrl && (doc.dataUrl.startsWith('data:application/pdf') || doc.dataUrl.startsWith('blob:') || doc.dataUrl.startsWith('http') || doc.dataUrl.startsWith('/'))) {
        previewBody = `
          <div style="border: 1px solid var(--border-color); border-radius: 6px; overflow: hidden; background: #F3F4F6;">
            <iframe src="${escapeHtml(doc.dataUrl)}" title="${escapeHtml(fileName)}" style="width: 100%; height: 430px; border: none; display: block; background: #FFFFFF;"></iframe>
          </div>
        `;
      } else {
        previewBody = `
          <div style="border: 1px solid var(--border-color); border-radius: 6px; overflow: hidden; background: #E5E7EB;">
            <div style="background: #1F2937; color: #F9FAFB; padding: 8px 14px; display: flex; align-items: center; justify-content: space-between; font-size: 12px;">
              <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                <span style="background: #DC2626; color: #FFFFFF; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 3px; letter-spacing: 0.4px;">PDF</span>
                <span style="font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(fileName)}</span>
              </div>
              <span style="color: #D1D5DB; font-size: 11px; flex-shrink: 0;">Page 1 of 1</span>
            </div>
            <div style="max-height: 410px; overflow-y: auto; padding: 18px;">
              <div style="max-width: 580px; margin: 0 auto; background: #FFFFFF; border: 1px solid #D1D5DB; border-radius: 4px; box-shadow: 0 2px 10px rgba(0,0,0,0.06); padding: 20px;">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid var(--border-light); padding-bottom: 10px; margin-bottom: 14px;">
                  <div>
                    <div style="font-size: 12.5px; font-weight: 700; color: var(--text-primary);">GHANA CARD REGISTRATION ARCHIVE COPY</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Archived from Reception Portal Registration Record</div>
                  </div>
                  <span class="badge badge-mint" style="font-size: 10.5px;">Verified PDF</span>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; font-size: 11.5px; color: var(--text-primary); margin-bottom: 14px; background: #F9FAFB; padding: 10px 12px; border-radius: 4px; border: 1px solid var(--border-light);">
                  <div><strong>Patient:</strong> ${escapeHtml(patient.name)}</div>
                  <div><strong>Patient ID / MRN:</strong> ${escapeHtml(patient.id)} · ${escapeHtml(patientMrn)}</div>
                  <div><strong>Ghana Card Number:</strong> <span style="font-family: monospace; font-weight: 600;">${escapeHtml(cardNumberDisplay)}</span></div>
                  <div><strong>Recorded By:</strong> ${escapeHtml(doc.uploadedBy || 'Reception Desk')}</div>
                </div>
                <div style="text-align: center;">
                  <img src="${generatedCardSvg}" alt="${escapeHtml(fileName)}" style="max-width: 100%; height: auto; border-radius: 8px; border: 1px solid #E2E8F0;" />
                </div>
              </div>
            </div>
          </div>
        `;
      }
    } else {
      const imgSrc = doc.dataUrl || generatedCardSvg;
      previewBody = `
        <div style="background: #F3F4F6; border: 1px solid var(--border-color); border-radius: 6px; padding: 18px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 280px;">
          <img src="${imgSrc}" alt="${escapeHtml(fileName)}" style="max-width: 100%; max-height: 360px; width: auto; height: auto; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,0.08); object-fit: contain; background: #FFFFFF;" />
        </div>
      `;
    }

    MedoraComponents.openModal({
      title: 'Ghana Card Document Preview',
      size: 'lg',
      bodyHtml: `
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 10px 14px; background: #F9FAFB; border: 1px solid var(--border-light); border-radius: 6px; margin-bottom: 14px; font-size: 12px;">
          <div style="display: flex; flex-direction: column; gap: 2px;">
            <div style="font-weight: 600; color: var(--text-primary);">${escapeHtml(patient.name)} <span style="font-weight: 400; color: var(--text-secondary);">(${escapeHtml(patient.id)} · ${escapeHtml(patientMrn)})</span></div>
            <div style="color: var(--text-secondary);">Ghana Card Number: <span style="font-family: monospace; font-weight: 600; color: var(--text-primary);">${escapeHtml(cardNumberDisplay)}</span></div>
          </div>
          <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <span class="tag-chip" style="font-size: 11px; font-weight: 600;">${isPdf ? 'PDF Document' : 'Image Document'} · ${escapeHtml(fileName)}</span>
            <span style="font-size: 11px; color: var(--text-muted);">Uploaded: ${escapeHtml(doc.uploadedDate || 'Verified Intake')} · ${escapeHtml(doc.uploadedBy || 'Reception Desk')}</span>
          </div>
        </div>
        ${previewBody}
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function previewDocument(docId) {
    MedoraComponents.openModal({
      title: 'Clinical Document Preview',
      bodyHtml: `
        <div style="background:#F9FAFB; border:1px solid var(--border-light); border-radius:6px; padding:24px; text-align:center;">
          <div style="font-size:36px; margin-bottom:8px;">📄</div>
          <strong style="font-size:15px; display:block; margin-bottom:4px;">Document #DOC-${docId || '301'}</strong>
          <div class="text-sub" style="margin-bottom:16px;">Format: PDF (Cryptographically Verified) · Facility Archive</div>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); padding:16px; text-align:left; font-size:12px; line-height:1.6; max-height:220px; overflow-y:auto;">
            <strong>CLINICAL CONSULTATION SUMMARY & DIAGNOSTIC FINDINGS</strong><br />
            Patient demonstrates full adherence to prescribed guideline-directed therapeutic regimen. Laboratory indices reflect compensated renal function and optimal glycemic stability. No immediate adjustments indicated.
          </div>
        </div>
      `,
      confirmText: 'Download PDF',
      onConfirm: () => {
        downloadDocument(docId);
      }
    });
  }

  function downloadDocument(docId) {
    MedoraComponents.showToast(`Downloading clinical document #${docId || 'DOC-301'}.pdf...`, 'success');
  }

  function deleteDocument(patientId, docId) {
    if (confirm('Are you sure you want to delete this clinical document?')) {
      MedoraStore.deletePatientDocument(patientId, docId);
      MedoraComponents.showToast('Document removed from patient chart.', 'success');
      const currentContainer = document.getElementById('page-content');
      if (currentContainer) renderPatientProfile(currentContainer, patientId);
    }
  }

  function downloadReferralLetter(refId) {
    MedoraComponents.showToast(`Generating and downloading referral letter #${refId || 'REF-101'}.pdf...`, 'success');
  }

  function openCloseCarePlanModal(carePlanId) {
    MedoraComponents.openModal({
      title: 'Close Clinical Care Plan',
      bodyHtml: `
        <form id="close-cp-form">
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Closure Rationale <span class="required">*</span></label>
            <select class="form-control" id="cp-reason" required>
              <option value="Clinical Goals Successfully Achieved">Clinical Goals Successfully Achieved</option>
              <option value="Transitioned to Independent Self-Management">Transitioned to Independent Self-Management</option>
              <option value="Transferred to Specialized Tertiary Program">Transferred to Specialized Tertiary Program</option>
              <option value="Patient Relocation / Discharge">Patient Relocation / Discharge</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Physician Summary Notes</label>
            <textarea class="form-control" id="cp-notes" rows="3" placeholder="Document patient milestone outcomes and follow-up plan..."></textarea>
          </div>
        </form>
      `,
      confirmText: 'Close Care Plan',
      confirmClass: 'btn-danger',
      onConfirm: () => {
        const reason = document.getElementById('cp-reason').value;
        const notes = document.getElementById('cp-notes').value;
        MedoraStore.closeCarePlan(carePlanId, `${reason} — ${notes || 'Goals met.'}`);
        MedoraComponents.showToast('Care plan closed and archived.', 'success');
        const hash = window.location.hash.split('?')[1] || '';
        const params = new URLSearchParams(hash);
        const patientId = params.get('patientId') || params.get('id');
        const currentContainer = document.getElementById('page-content');
        if (currentContainer && patientId) renderPatientProfile(currentContainer, patientId);
      }
    });
  }

  // =========================================================================
  // INPATIENT ADMISSION, TRANSFER & CLINICAL DISCHARGE WORKFLOW MODALS
  // =========================================================================
  function openRecommendAdmissionModal(patientId, onSaved = null) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;

    const existingAdm = MedoraStore.getPatientAdmission ? MedoraStore.getPatientAdmission(patientId) : null;
    if (existingAdm) {
      MedoraComponents.showToast(`${patient.name} already has an active admission (${existingAdm.id}).`, 'warning');
      return;
    }

    const existingReq = MedoraStore.getPatientAdmissionRequest ? MedoraStore.getPatientAdmissionRequest(patientId) : null;
    if (existingReq) {
      MedoraComponents.showToast(`Pending Admission request (${existingReq.id}) already exists for ${patient.name}.`, 'warning');
      return;
    }

    const facility = MedoraStore.getActiveFacility();
    const doctor = MedoraStore.getDoctorProfile ? MedoraStore.getDoctorProfile() : { name: 'Dr. Sarah Bennett, MD', medoraId: 'MED-DOC-001' };
    const medoraId = doctor.medoraId || 'MED-DOC-001';
    const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    MedoraComponents.openModal({
      title: 'Recommend Patient Admission',
      size: 'md',
      bodyHtml: `
        <form id="recommend-admission-form" novalidate>
          <div id="adm-rec-error" style="display:none; background:#FEF2F2; color:#991B1B; border:1px solid #FCA5A5; border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:12px;"></div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:11.5px; color:var(--text-secondary);">
            Clinical admission requests are routed to the <strong>Reception Portal</strong> for administrative admission, ward assignment, and bed allocation.
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Name</label>
              <input type="text" class="form-control" value="${escapeHtml(patient.name)}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient ID</label>
              <input type="text" class="form-control" value="${escapeHtml(patient.id)}" readonly style="background:#F3F4F6; font-family:monospace;" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Facility</label>
              <input type="text" class="form-control" value="${escapeHtml(facility.name)}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Admission Type <span class="required">*</span></label>
              <select class="form-control" id="adm-rec-type">
                <option value="Planned">Planned Admission</option>
                <option value="Emergency">Emergency Admission</option>
              </select>
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recommended Department / Ward <span class="required">*</span></label>
              <select class="form-control" id="adm-rec-dept">
                <option value="Cardiac Care Unit (CCU)">Cardiac Care Unit (CCU)</option>
                <option value="General Medicine Ward">General Medicine Ward</option>
                <option value="Endocrinology & Metabolic Ward">Endocrinology & Metabolic Ward</option>
                <option value="Pulmonary & Respiratory Unit">Pulmonary & Respiratory Unit</option>
                <option value="Neurology & Rheumatology Unit">Neurology & Rheumatology Unit</option>
                <option value="Intensive Care Unit (ICU)">Intensive Care Unit (ICU)</option>
                <option value="Medical Telemetry Unit">Medical Telemetry Unit</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Expected Stay Duration (Optional)</label>
              <input type="text" class="form-control" id="adm-rec-stay" placeholder="e.g., 3 Days" />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical Reason for Admission <span class="required">*</span></label>
            <textarea class="form-control" id="adm-rec-reason" rows="2" placeholder="Primary clinical indication requiring inpatient admission..." required></textarea>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical Notes</label>
            <textarea class="form-control" id="adm-rec-notes" rows="2" placeholder="Monitoring priorities, IV therapy, isolation or telemetry needs..."></textarea>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:0;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recommended By</label>
              <input type="text" class="form-control" id="adm-rec-by" value="${escapeHtml(doctor.name || 'Dr. Sarah Bennett, MD')} (${escapeHtml(medoraId)})" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Date &amp; Time</label>
              <input type="datetime-local" class="form-control" id="adm-rec-dt" value="${nowLocal}" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-adm-req">Submit Admission Request</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-submit-adm-req').onclick = () => {
          const errEl = modalEl.querySelector('#adm-rec-error');
          const res = MedoraStore.recommendPatientAdmission({
            patientId: patient.id,
            admissionType: modalEl.querySelector('#adm-rec-type').value,
            recommendedDepartment: modalEl.querySelector('#adm-rec-dept').value,
            expectedStayDuration: modalEl.querySelector('#adm-rec-stay').value,
            clinicalReason: modalEl.querySelector('#adm-rec-reason').value,
            clinicalNotes: modalEl.querySelector('#adm-rec-notes').value,
            recommendedBy: modalEl.querySelector('#adm-rec-by').value,
            dateTime: modalEl.querySelector('#adm-rec-dt').value.replace('T', ' ')
          });
          if (!res || !res.ok) {
            errEl.textContent = (res && res.error) || 'Please complete all required fields.';
            errEl.style.display = 'block';
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Admission request ${res.request.id} submitted (Pending Admission).`, 'success');
          if (typeof onSaved === 'function') {
            onSaved(res);
          } else {
            MedoraRouter.handleRouteChange();
          }
        };
      }
    });
  }

  function renderAdmissionDetailsBody(patient, adm, isHistorical = false) {
    const facility = MedoraStore.getActiveFacility();
    const transferHist = Array.isArray(adm.transferHistory) ? adm.transferHistory : [];
    const ds = adm.dischargeSummary;
    const clinicalServices = (MedoraStore.getAdmissionClinicalServices) ? MedoraStore.getAdmissionClinicalServices(adm.id) : [];
    const clinStatus = adm.clinicalDischargeStatus || adm.dischargeStatus || 'Not Initiated';
    const adminStatus = adm.administrativeDischargeStatus || (adm.admissionStatus === 'Discharged' ? 'Discharged' : 'Pending Processing');
    const billStatus = adm.dischargeBillingStatus || 'Final Bill Pending';

    return `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:12px 14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <strong style="font-size:13.5px;">Patient &amp; Admission Summary</strong>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${MedoraComponents.renderBadge(adm.admissionStatus)}
              ${(adm.transferStatus && adm.transferStatus !== 'None') ? MedoraComponents.renderBadge(adm.transferStatus) : ''}
              ${MedoraComponents.renderBadge(clinStatus)}
            </div>
          </div>
          <div style="display:grid; grid-template-columns: repeat(2, 1fr); gap:6px 14px; font-size:12.5px;">
            <div><strong>Patient Name:</strong> ${escapeHtml(patient.name)} (${escapeHtml(patient.id)})</div>
            <div><strong>MRN:</strong> ${escapeHtml(adm.mrn || ('MRN-' + patient.id.replace('P-', '')))}</div>
            <div><strong>Admission ID:</strong> <span style="font-family:monospace; font-weight:600;">${escapeHtml(adm.id)}</span></div>
            <div><strong>Admission Type:</strong> ${escapeHtml(adm.admissionType)}</div>
            <div><strong>Admission Date &amp; Time:</strong> ${escapeHtml(adm.admissionDateTime)}</div>
            <div><strong>Hospital Facility:</strong> ${escapeHtml(adm.facilityName || facility.name)}</div>
            <div><strong>Assigned Doctor:</strong> ${escapeHtml(adm.assignedDoctor)}</div>
            <div><strong>Expected Stay:</strong> ${escapeHtml(adm.expectedStayDuration || 'N/A')}</div>
            <div><strong>Clinical Discharge Status:</strong> ${escapeHtml(clinStatus)}</div>
            <div><strong>Administrative Discharge Status:</strong> ${escapeHtml(adminStatus)}</div>
            ${!facility.isPrivatePractice ? `<div><strong>Discharge Billing Status (Read-Only):</strong> ${escapeHtml(billStatus)}</div>` : ''}
          </div>
          <div style="margin-top:8px; padding-top:8px; border-top:1px solid var(--border-light); font-size:12.5px;">
            <strong>Admission Reason:</strong> ${escapeHtml(adm.reason)}
          </div>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px;">Ward &amp; Bed Assignment (Read-Only)</strong>
            <span class="text-sub" style="font-size:11px;">Managed administratively by Reception Portal</span>
          </div>
          <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:10px; font-size:12.5px;">
            <div><span class="text-sub">Current Ward</span><br/><strong>${escapeHtml(adm.ward)}</strong></div>
            <div><span class="text-sub">Room Number</span><br/><strong>${escapeHtml(adm.room || 'N/A')}</strong></div>
            <div><span class="text-sub">Bed Number</span><br/><span class="tag-chip" style="font-family:monospace; font-weight:600;">${escapeHtml(adm.bedNumber)}</span></div>
          </div>
        </div>

        <div>
          <strong style="font-size:13px; display:block; margin-bottom:6px;">Transfer History (${transferHist.length})</strong>
          ${transferHist.length === 0 ? `
            <div class="text-sub" style="font-size:12px; padding:8px 12px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              No inpatient transfer requests or ward changes recorded for this admission.
            </div>
          ` : `
            <div style="border:1px solid var(--border-light); border-radius:6px; overflow:hidden;">
              <table class="table" style="font-size:11.5px; margin:0;">
                <thead>
                  <tr>
                    <th>Request ID &amp; Time</th>
                    <th>From Ward / Bed</th>
                    <th>Destination Ward</th>
                    <th>Reason</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${transferHist.map(t => `
                    <tr>
                      <td><strong>${escapeHtml(t.id)}</strong><div class="text-sub">${escapeHtml(t.dateTime)}</div></td>
                      <td>${escapeHtml(t.fromWard)} (${escapeHtml(t.fromBed)})</td>
                      <td><strong>${escapeHtml(t.destinationWard)}</strong></td>
                      <td>${escapeHtml(t.reason)}</td>
                      <td>${MedoraComponents.renderBadge(t.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div>
          <strong style="font-size:13px; display:block; margin-bottom:6px;">Clinical Services Associated with Admission (${clinicalServices.length})</strong>
          ${clinicalServices.length === 0 ? `
            <div class="text-sub" style="font-size:12px; padding:8px 12px; background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px;">
              No inpatient consultations, prescriptions, or diagnostic orders linked to ${escapeHtml(adm.id)} yet.
            </div>
          ` : `
            <div style="border:1px solid var(--border-light); border-radius:6px; overflow:hidden;">
              <table class="table" style="font-size:11.5px; margin:0;">
                <thead>
                  <tr>
                    <th>Service Ref</th>
                    <th>Service Type</th>
                    <th>Ordering / Treating Doctor</th>
                    <th>Date &amp; Time</th>
                    <th>Service Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${clinicalServices.slice(0, 8).map(svc => `
                    <tr>
                      <td style="font-family:monospace; font-weight:600;">${escapeHtml(svc.serviceReference)}</td>
                      <td>${escapeHtml(svc.serviceType)}</td>
                      <td>${escapeHtml(svc.orderingDoctor)}</td>
                      <td>${escapeHtml(svc.serviceDateTime)}</td>
                      <td>${MedoraComponents.renderBadge(svc.serviceStatus)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>

        ${ds ? `
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:12px 14px; font-size:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <strong style="font-size:13px;">Discharge Summary (${escapeHtml(ds.id)})</strong>
              ${MedoraComponents.renderBadge(ds.status)}
            </div>
            <div><strong>Proposed / Discharge Date:</strong> ${escapeHtml(ds.proposedDischargeDate || 'N/A')}</div>
            <div style="margin-top:4px;"><strong>Final Diagnosis:</strong> ${escapeHtml(ds.finalDiagnosis || 'Pending')}</div>
            <div style="margin-top:4px;"><strong>Treatment Summary:</strong> ${escapeHtml(ds.treatmentSummary || 'Pending')}</div>
            ${ds.dischargeMedications ? `<div style="margin-top:4px;"><strong>Discharge Medications:</strong> ${escapeHtml(ds.dischargeMedications)}</div>` : ''}
            ${ds.dischargeInstructions ? `<div style="margin-top:4px;"><strong>Discharge Instructions:</strong> ${escapeHtml(ds.dischargeInstructions)}</div>` : ''}
            ${ds.approvedAt ? `<div style="margin-top:6px; color:var(--text-secondary);"><strong>Approved By:</strong> ${escapeHtml(ds.approvedBy)} (${escapeHtml(ds.approvedByMedoraId || 'MED-DOC-001')}) · ${escapeHtml(ds.approvedAt)}</div>` : ''}
          </div>
        ` : ''}

        ${!isHistorical ? `
          <div class="text-sub" style="font-size:11.5px;">
            Clinical progress notes, prescriptions, vitals, and diagnostic orders remain accessible inside the existing Patient Profile tabs.
          </div>
        ` : ''}
      </div>
    `;
  }

  function openAdmissionDetailsModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    const adm = MedoraStore.getPatientAdmission ? MedoraStore.getPatientAdmission(patientId) : null;
    if (!patient || !adm) {
      MedoraComponents.showToast('No active inpatient admission found for this patient.', 'warning');
      return;
    }

    const transferDisabled = adm.transferStatus === 'Transfer Requested' || adm.transferStatus === 'Pending Transfer';
    MedoraComponents.openModal({
      title: `Admission Details — ${adm.id}`,
      size: 'lg',
      bodyHtml: renderAdmissionDetailsBody(patient, adm, false),
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button type="button" class="btn btn-secondary" ${transferDisabled ? 'disabled title="Pending transfer already requested"' : `onclick="MedoraComponents.closeModal(); PatientsPage.openRequestTransferModal('${patient.id}')"`}>
          Request Transfer
        </button>
        <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); PatientsPage.openInitiateDischargeModal('${patient.id}')">
          ${adm.dischargeStatus === 'Discharge Approved' ? 'View Discharge Summary' : 'Initiate Discharge'}
        </button>
      `
    });
  }

  function openHistoricalAdmissionModal(patientId, admissionId) {
    const patient = MedoraStore.getPatientById(patientId);
    const history = MedoraStore.getPatientAdmissionHistory ? MedoraStore.getPatientAdmissionHistory(patientId) : [];
    const adm = history.find(h => h.id === admissionId);
    if (!patient || !adm) return;

    MedoraComponents.openModal({
      title: `Previous Admission Record — ${adm.id}`,
      size: 'lg',
      bodyHtml: renderAdmissionDetailsBody(patient, adm, true),
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openRequestTransferModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    const adm = MedoraStore.getPatientAdmission ? MedoraStore.getPatientAdmission(patientId) : null;
    if (!patient || !adm) {
      MedoraComponents.showToast('Only currently admitted patients can be transferred.', 'warning');
      return;
    }
    if (adm.transferStatus === 'Transfer Requested' || adm.transferStatus === 'Pending Transfer') {
      MedoraComponents.showToast(`A pending transfer request already exists for ${adm.id}.`, 'warning');
      return;
    }

    const doctor = MedoraStore.getDoctorProfile ? MedoraStore.getDoctorProfile() : { name: 'Dr. Sarah Bennett, MD', medoraId: 'MED-DOC-001' };
    const medoraId = doctor.medoraId || 'MED-DOC-001';
    const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    const wards = [
      'Intensive Care Unit (ICU)',
      'Cardiac Care Unit (CCU)',
      'Medical Telemetry Unit',
      'General Medicine Ward',
      'Endocrinology & Metabolic Ward',
      'Pulmonary & Respiratory Unit',
      'Neurology & Rheumatology Unit',
      'Surgical Step-Down Unit'
    ];

    MedoraComponents.openModal({
      title: `Request Patient Transfer — ${adm.id}`,
      size: 'md',
      bodyHtml: `
        <form id="transfer-request-form" novalidate>
          <div id="trf-error" style="display:none; background:#FEF2F2; color:#991B1B; border:1px solid #FCA5A5; border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:12px;"></div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:11.5px; color:var(--text-secondary);">
            Current bed allocation (<strong>${escapeHtml(adm.bedNumber)}</strong>) remains preserved until the Reception Portal completes bed assignment and administrative transfer.
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Name</label>
              <input type="text" class="form-control" value="${escapeHtml(patient.name)}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Admission ID</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.id)}" readonly style="background:#F3F4F6; font-family:monospace;" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Ward</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.ward)}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Room</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.room || 'N/A')}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Bed</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.bedNumber)}" readonly style="background:#F3F4F6; font-family:monospace;" />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Recommended Destination Ward / Department <span class="required">*</span></label>
            <select class="form-control" id="trf-dest-ward">
              ${wards.filter(w => w !== adm.ward).map(w => `<option value="${w}">${w}</option>`).join('')}
            </select>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Transfer Reason <span class="required">*</span></label>
            <textarea class="form-control" id="trf-reason" rows="2" placeholder="Clinical reason for ward/unit transfer (e.g., step-down monitoring, telemetry escalation)..." required></textarea>
          </div>

          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical Notes</label>
            <textarea class="form-control" id="trf-notes" rows="2" placeholder="Oxygen requirement, monitoring precautions, or handover notes..."></textarea>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Requested By</label>
              <input type="text" class="form-control" id="trf-by" value="${escapeHtml(doctor.name || 'Dr. Sarah Bennett, MD')} (${escapeHtml(medoraId)})" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Request Date &amp; Time</label>
              <input type="datetime-local" class="form-control" id="trf-dt" value="${nowLocal}" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-transfer">Submit Transfer Request</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-submit-transfer').onclick = () => {
          const errEl = modalEl.querySelector('#trf-error');
          const res = MedoraStore.requestPatientTransfer({
            admissionId: adm.id,
            patientId: patient.id,
            destinationWard: modalEl.querySelector('#trf-dest-ward').value,
            transferReason: modalEl.querySelector('#trf-reason').value,
            clinicalNotes: modalEl.querySelector('#trf-notes').value,
            requestedBy: modalEl.querySelector('#trf-by').value,
            dateTime: modalEl.querySelector('#trf-dt').value.replace('T', ' ')
          });
          if (!res || !res.ok) {
            errEl.textContent = (res && res.error) || 'Please check transfer request details.';
            errEl.style.display = 'block';
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Transfer request ${res.transferRequest.id} recorded (Transfer Requested). Bed ${adm.bedNumber} preserved.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openInitiateDischargeModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    const adm = MedoraStore.getPatientAdmission ? MedoraStore.getPatientAdmission(patientId) : null;
    if (!patient || !adm) {
      MedoraComponents.showToast('Active inpatient admission required to initiate clinical discharge.', 'warning');
      return;
    }

    const ds = adm.dischargeSummary || {};
    const isApproved = adm.dischargeStatus === 'Discharge Approved';
    const todayIso = new Date().toISOString().split('T')[0];

    const rxList = (MedoraStore.getPrescriptions ? MedoraStore.getPrescriptions().filter(r => r.patientId === patient.id && r.status === 'Active') : []);
    const defaultMeds = rxList.length > 0
      ? rxList.map(r => (r.medications && r.medications[0]) ? `${r.medications[0].name} ${r.medications[0].strength || r.medications[0].dosage || ''} (${r.medications[0].freq || 'Daily'})` : `${r.medication || 'Medication'} ${r.dosage || ''}`).join('; ')
      : (patient.medications || []).map(formatMedicationText).join('; ');
    const defaultDx = (patient.conditions && patient.conditions.join(', ')) || adm.reason;

    MedoraComponents.openModal({
      title: isApproved ? `Approved Clinical Discharge Summary — ${adm.id}` : `Clinical Discharge Summary — ${adm.id}`,
      size: 'lg',
      bodyHtml: `
        <form id="discharge-summary-form" novalidate>
          <div id="ds-error" style="display:none; background:#FEF2F2; color:#991B1B; border:1px solid #FCA5A5; border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:12px;"></div>

          ${isApproved ? `
            <div style="background:#FAFBFB; border:1px solid var(--border-color); border-left:4px solid var(--success); border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12px;">
              <strong>Clinical Discharge Approved:</strong> Approved by ${escapeHtml(ds.approvedBy)} (${escapeHtml(ds.approvedByMedoraId || 'MED-DOC-001')}) on ${escapeHtml(ds.approvedAt)}.<br/>
              Pending Reception Portal final discharge billing, payment clearance, and administrative bed release.
            </div>
          ` : `
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 12px; margin-bottom:14px; font-size:11.5px; color:var(--text-secondary);">
              Approving clinical discharge records physician clearance and notifies the Reception Portal for final billing &amp; administrative completion without releasing the bed from the Doctor Portal.
            </div>
          `}

          <h4 style="font-size:13px; margin:0 0 8px 0;">Patient &amp; Admission Information</h4>
          <div style="display:grid; grid-template-columns: repeat(4, 1fr); gap:10px; margin-bottom:14px; background:#FAFBFB; padding:10px 12px; border:1px solid var(--border-light); border-radius:6px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Name</label>
              <input type="text" class="form-control" value="${escapeHtml(patient.name)}" readonly style="background:#F3F4F6; height:32px; font-size:12px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient ID</label>
              <input type="text" class="form-control" value="${escapeHtml(patient.id)}" readonly style="background:#F3F4F6; height:32px; font-size:12px; font-family:monospace;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Admission ID</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.id)}" readonly style="background:#F3F4F6; height:32px; font-size:12px; font-family:monospace;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Admission Date</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.admissionDate)}" readonly style="background:#F3F4F6; height:32px; font-size:12px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Ward</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.ward)}" readonly style="background:#F3F4F6; height:32px; font-size:12px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Current Bed</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.bedNumber)}" readonly style="background:#F3F4F6; height:32px; font-size:12px; font-family:monospace;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Treating Doctor</label>
              <input type="text" class="form-control" value="${escapeHtml(adm.assignedDoctor)}" readonly style="background:#F3F4F6; height:32px; font-size:12px;" />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Proposed Discharge Date</label>
              <input type="date" class="form-control" id="ds-proposed-date" value="${escapeHtml(ds.proposedDischargeDate || todayIso)}" style="height:32px; font-size:12px;" ${isApproved ? 'readonly' : ''} />
            </div>
          </div>

          <h4 style="font-size:13px; margin:0 0 8px 0;">Clinical Discharge Information</h4>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Final Diagnosis <span class="required">*</span></label>
              <input type="text" class="form-control" id="ds-final-dx" value="${escapeHtml(ds.finalDiagnosis || defaultDx)}" ${isApproved ? 'readonly' : ''} />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Patient Condition at Discharge</label>
              <select class="form-control" id="ds-condition" ${isApproved ? 'disabled' : ''}>
                <option value="Improved" ${(ds.conditionAtDischarge || 'Improved') === 'Improved' ? 'selected' : ''}>Improved &amp; Clinically Stable</option>
                <option value="Stable" ${ds.conditionAtDischarge === 'Stable' ? 'selected' : ''}>Stable</option>
                <option value="Fair" ${ds.conditionAtDischarge === 'Fair' ? 'selected' : ''}>Fair — Close Outpatient Follow-up</option>
                <option value="Guarded" ${ds.conditionAtDischarge === 'Guarded' ? 'selected' : ''}>Guarded</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Reason for Admission</label>
            <input type="text" class="form-control" id="ds-reason" value="${escapeHtml(ds.reasonForAdmission || adm.reason)}" ${isApproved ? 'readonly' : ''} />
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Treatment Summary <span class="required">*</span></label>
              <textarea class="form-control" id="ds-treatment" rows="3" placeholder="Summarize inpatient course, response to therapy, and vitals stabilization..." ${isApproved ? 'readonly' : ''}>${escapeHtml(ds.treatmentSummary || '')}</textarea>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Procedures Performed (If Applicable)</label>
              <textarea class="form-control" id="ds-procedures" rows="3" placeholder="Optional inpatient procedures, telemetry monitoring, or infusions..." ${isApproved ? 'readonly' : ''}>${escapeHtml(ds.proceduresPerformed || '')}</textarea>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Discharge Medications</label>
            <textarea class="form-control" id="ds-meds" rows="2" ${isApproved ? 'readonly' : ''}>${escapeHtml(ds.dischargeMedications || defaultMeds)}</textarea>
          </div>

          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Discharge Instructions <span class="required">*</span></label>
            <textarea class="form-control" id="ds-instructions" rows="2" placeholder="Activity restrictions, diet precautions, red-flag return symptoms..." ${isApproved ? 'readonly' : ''}>${escapeHtml(ds.dischargeInstructions || 'Continue prescribed medications as directed; monitor daily vitals and seek immediate evaluation for chest pain, acute dyspnea, or fever.')}</textarea>
          </div>

          <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px; margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Follow-up Requirements</label>
              <input type="text" class="form-control" id="ds-followup-req" value="${escapeHtml(ds.followUpRequirements || 'Outpatient clinic review with primary specialist & repeat lab panel')}" ${isApproved ? 'readonly' : ''} />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Follow-up Date (If Applicable)</label>
              <input type="date" class="form-control" id="ds-followup-date" value="${escapeHtml(ds.followUpDate || '')}" ${isApproved ? 'readonly' : ''} />
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Additional Clinical Notes</label>
            <textarea class="form-control" id="ds-notes" rows="2" placeholder="Optional multidisciplinary handover or caregiver notes..." ${isApproved ? 'readonly' : ''}>${escapeHtml(ds.additionalNotes || '')}</textarea>
          </div>
        </form>
      `,
      footerHtml: isApproved ? `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      ` : `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="btn-ds-save-draft">Save Draft</button>
        <button type="button" class="btn btn-primary" id="btn-ds-approve">Approve Discharge</button>
      `,
      onRender: (modalEl) => {
        if (isApproved) return;
        const collectPayload = () => ({
          admissionId: adm.id,
          patientId: patient.id,
          proposedDischargeDate: modalEl.querySelector('#ds-proposed-date').value,
          finalDiagnosis: modalEl.querySelector('#ds-final-dx').value,
          conditionAtDischarge: modalEl.querySelector('#ds-condition').value,
          reasonForAdmission: modalEl.querySelector('#ds-reason').value,
          treatmentSummary: modalEl.querySelector('#ds-treatment').value,
          proceduresPerformed: modalEl.querySelector('#ds-procedures').value,
          dischargeMedications: modalEl.querySelector('#ds-meds').value,
          dischargeInstructions: modalEl.querySelector('#ds-instructions').value,
          followUpRequirements: modalEl.querySelector('#ds-followup-req').value,
          followUpDate: modalEl.querySelector('#ds-followup-date').value,
          additionalNotes: modalEl.querySelector('#ds-notes').value
        });

        modalEl.querySelector('#btn-ds-save-draft').onclick = () => {
          const res = MedoraStore.saveDischargeSummaryDraft(collectPayload());
          if (!res || !res.ok) {
            const errEl = modalEl.querySelector('#ds-error');
            errEl.textContent = (res && res.error) || 'Unable to save draft.';
            errEl.style.display = 'block';
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Discharge summary draft saved (${adm.id} — Discharge Initiated).`, 'info');
          MedoraRouter.handleRouteChange();
        };

        modalEl.querySelector('#btn-ds-approve').onclick = () => {
          const payload = collectPayload();
          const errEl = modalEl.querySelector('#ds-error');
          if (!payload.finalDiagnosis.trim() || !payload.treatmentSummary.trim() || !payload.dischargeInstructions.trim()) {
            errEl.textContent = 'Final Diagnosis, Treatment Summary, and Discharge Instructions are required to approve clinical discharge.';
            errEl.style.display = 'block';
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.confirmDialog(
            'Confirm Clinical Discharge Approval',
            `Approve clinical discharge for ${patient.name} (${adm.id})? This records physician discharge approval in the medical record and forwards coordination to Reception without releasing bed ${adm.bedNumber} until administrative discharge completion.`,
            'Confirm Approve Discharge',
            () => {
              const res = MedoraStore.approveClinicalDischarge(payload);
              if (res && res.ok) {
                MedoraComponents.showToast(`Clinical discharge approved for ${patient.name} (Discharge Approved).`, 'success');
                MedoraRouter.handleRouteChange();
              } else {
                MedoraComponents.showToast((res && res.error) || 'Failed to approve clinical discharge.', 'error');
              }
            }
          );
        };
      }
    });
  }

  // =========================================================================
  // INDEPENDENT PRACTICE PATIENT REGISTRATION & EXTERNAL HOSPITAL REFERRAL
  // =========================================================================
  function openRegisterPrivatePatientModal(onRegistered = null) {
    if (!MedoraStore.isPrivatePractice()) return;
    let activeMode = 'new';

    MedoraComponents.openModal({
      title: 'Register Private Practice Patient',
      size: 'lg',
      bodyHtml: `
        <div class="tab-nav" style="margin-bottom: 16px;">
          <button type="button" class="tab-item active" id="reg-tab-new">Register New Patient</button>
          <button type="button" class="tab-item" id="reg-tab-existing">Register Existing Medora Patient</button>
        </div>

        <div id="reg-error-banner" style="display:none; background:#FEF2F2; border:1px solid #FCA5A5; color:#991B1B; padding:10px 12px; border-radius:6px; font-size:12.5px; margin-bottom:14px;"></div>

        <!-- Mode A: Register New Patient -->
        <form id="reg-new-patient-form" onsubmit="return false;">
          <div style="display:grid; grid-template-columns: 2fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="reg-pat-name" placeholder="e.g. Samuel Boateng" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Gender <span class="required">*</span></label>
              <select class="form-control" id="reg-pat-gender">
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <!-- Age or Date of Birth Toggle (never fabricates DOB from age) -->
          <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:12px;">
            <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
              <label class="form-label" style="margin:0;">Patient Age / Date of Birth <span class="required">*</span></label>
              <div style="display:flex; gap:14px; font-size:12.5px;">
                <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                  <input type="radio" name="reg-age-mode" value="age" checked style="accent-color:#30343B;" /> Enter Age Only
                </label>
                <label style="display:flex; align-items:center; gap:6px; cursor:pointer;">
                  <input type="radio" name="reg-age-mode" value="dob" style="accent-color:#30343B;" /> Enter Date of Birth
                </label>
              </div>
            </div>
            <div id="reg-age-input-wrap">
              <input type="number" min="0" max="125" class="form-control" id="reg-pat-age" placeholder="Enter age in years (DOB will remain unrecorded)" />
            </div>
            <div id="reg-dob-input-wrap" style="display:none;">
              <input type="date" class="form-control" id="reg-pat-dob" max="${new Date().toISOString().split('T')[0]}" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Phone Number <span class="required">*</span></label>
              <input type="text" class="form-control" id="reg-pat-phone" placeholder="+1 (312) 555-4900" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Email Address</label>
              <input type="email" class="form-control" id="reg-pat-email" placeholder="patient@example.com" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 2fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Blood Group</label>
              <select class="form-control" id="reg-pat-blood">
                <option value="O+">O+</option><option value="O-">O-</option>
                <option value="A+">A+</option><option value="A-">A-</option>
                <option value="B+">B+</option><option value="B-">B-</option>
                <option value="AB+">AB+</option><option value="AB-">AB-</option>
                <option value="Unknown">Unknown</option>
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Primary Reason / Condition</label>
              <input type="text" class="form-control" id="reg-pat-condition" placeholder="e.g. Annual Wellness, Hypertension Evaluation" />
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Known Allergies</label>
              <input type="text" class="form-control" id="reg-pat-allergies" placeholder="NKDA or comma-separated" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Emergency Contact</label>
              <input type="text" class="form-control" id="reg-pat-emergency" placeholder="Name & phone" />
            </div>
          </div>

          <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer;">
            <input type="checkbox" id="reg-pat-consent" checked style="accent-color:#30343B;" />
            Patient signed initial private clinic care &amp; privacy consent at registration
          </label>
        </form>

        <!-- Mode B: Existing Medora Patient Lookup -->
        <div id="reg-existing-patient-panel" style="display:none;">
          <p class="text-sub" style="font-size:12.5px; margin-top:0;">
            Enter an existing <strong>Medora ID</strong> (e.g. <code>P-10294</code> or <code>MED-PAT-10294</code>) to link permitted baseline demographics to Independent Practice. Prior hospital records remain restricted until patient consent is granted.
          </p>
          <div style="display:flex; gap:8px; margin-bottom:14px;">
            <input type="text" class="form-control" id="reg-medora-lookup" placeholder="Search by Medora ID, Patient ID or Name..." style="flex:1;" />
            <button type="button" class="btn btn-primary" id="btn-lookup-medora-id">Lookup ID</button>
          </div>
          <div id="reg-lookup-results" style="font-size:12.5px; color:var(--text-secondary);">
            Enter a Medora ID above to verify permitted demographic details before linking.
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-private-registration">Register Patient</button>
      `,
      onRender: (modalEl) => {
        const tabNew = modalEl.querySelector('#reg-tab-new');
        const tabExisting = modalEl.querySelector('#reg-tab-existing');
        const newForm = modalEl.querySelector('#reg-new-patient-form');
        const existingPanel = modalEl.querySelector('#reg-existing-patient-panel');
        const submitBtn = modalEl.querySelector('#btn-submit-private-registration');
        const errBox = modalEl.querySelector('#reg-error-banner');
        let selectedExistingId = null;

        const switchMode = (m) => {
          activeMode = m;
          errBox.style.display = 'none';
          tabNew.classList.toggle('active', m === 'new');
          tabExisting.classList.toggle('active', m === 'existing');
          newForm.style.display = m === 'new' ? 'block' : 'none';
          existingPanel.style.display = m === 'existing' ? 'block' : 'none';
          submitBtn.textContent = m === 'new' ? 'Register Patient' : 'Link Existing Medora Patient';
        };
        tabNew.onclick = () => switchMode('new');
        tabExisting.onclick = () => switchMode('existing');

        modalEl.querySelectorAll('input[name="reg-age-mode"]').forEach(r => {
          r.onchange = () => {
            const isDob = modalEl.querySelector('input[name="reg-age-mode"]:checked').value === 'dob';
            modalEl.querySelector('#reg-age-input-wrap').style.display = isDob ? 'none' : 'block';
            modalEl.querySelector('#reg-dob-input-wrap').style.display = isDob ? 'block' : 'none';
          };
        });

        modalEl.querySelector('#btn-lookup-medora-id').onclick = () => {
          const q = modalEl.querySelector('#reg-medora-lookup').value.trim();
          const resEl = modalEl.querySelector('#reg-lookup-results');
          const matches = MedoraStore.lookupMedoraPatientDirectory(q);
          if (matches.length === 0) {
            selectedExistingId = null;
            resEl.innerHTML = `<div class="card" style="padding:12px; color:var(--text-secondary);">No matching Medora patient found for "${q}".</div>`;
            return;
          }
          selectedExistingId = matches[0].id;
          resEl.innerHTML = matches.slice(0, 4).map(m => `
            <div class="card" style="padding:12px 14px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; border:${selectedExistingId === m.id ? '1.5px solid #30343B' : '1px solid var(--border-color)'};">
              <div>
                <div class="semibold">${m.name} <span style="font-family:monospace; font-size:11.5px;">(${m.medoraId})</span></div>
                <div class="text-sub">${m.age}y · ${m.gender} · Phone: ${m.phone || 'Restricted'} · External Clinical Notes Protected</div>
              </div>
              <div>
                ${m.alreadyRegistered
                  ? `<span class="badge badge-warning">Already Registered</span>`
                  : `<button type="button" class="btn btn-secondary btn-sm btn-pick-medora" data-mid="${m.id}">Select</button>`}
              </div>
            </div>
          `).join('');
          resEl.querySelectorAll('.btn-pick-medora').forEach(btn => {
            btn.onclick = () => {
              selectedExistingId = btn.getAttribute('data-mid');
              modalEl.querySelector('#reg-medora-lookup').value = selectedExistingId;
              MedoraComponents.showToast(`Selected ${selectedExistingId} for linking.`, 'info');
            };
          });
        };

        submitBtn.onclick = () => {
          errBox.style.display = 'none';
          let res;
          if (activeMode === 'new') {
            const ageMode = modalEl.querySelector('input[name="reg-age-mode"]:checked').value;
            res = MedoraStore.registerNewPrivatePatient({
              name: modalEl.querySelector('#reg-pat-name').value,
              gender: modalEl.querySelector('#reg-pat-gender').value,
              ageMode,
              age: modalEl.querySelector('#reg-pat-age').value,
              dob: modalEl.querySelector('#reg-pat-dob').value,
              phone: modalEl.querySelector('#reg-pat-phone').value,
              email: modalEl.querySelector('#reg-pat-email').value,
              bloodGroup: modalEl.querySelector('#reg-pat-blood').value,
              conditions: modalEl.querySelector('#reg-pat-condition').value,
              allergies: modalEl.querySelector('#reg-pat-allergies').value,
              emergencyContact: modalEl.querySelector('#reg-pat-emergency').value,
              consentGranted: modalEl.querySelector('#reg-pat-consent').checked
            });
          } else {
            const query = selectedExistingId || modalEl.querySelector('#reg-medora-lookup').value.trim();
            res = MedoraStore.registerExistingMedoraPatient(query);
          }

          if (res && res.error) {
            errBox.textContent = res.error;
            errBox.style.display = 'block';
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`${res.name} (${res.id}) registered in Independent Practice.`, 'success');
          if (typeof onRegistered === 'function') {
            onRegistered(res);
          } else {
            MedoraRouter.handleRouteChange();
          }
        };
      }
    });
  }

  function openReferToHospitalModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;
    MedoraComponents.openModal({
      title: `Refer Patient to Hospital — ${patient.name}`,
      bodyHtml: `
        <form id="refer-hospital-form" onsubmit="return false;">
          <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:12px;">
            Creates an external hospital referral only. No inpatient admission, ward assignment, or bed allocation is auto-created.
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Receiving Hospital <span class="required">*</span></label>
            <select class="form-control" id="rh-hospital">
              <option value="St. Jude Medical Center">St. Jude Medical Center</option>
              <option value="Mercy General Hospital">Mercy General Hospital</option>
              <option value="Hope Valley Clinic">Hope Valley Clinic</option>
              <option value="External Regional Medical Center">External Regional Medical Center</option>
            </select>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Target Department / Team <span class="required">*</span></label>
              <input type="text" class="form-control" id="rh-dept" value="Internal Medicine / Inpatient Assessment" required />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Urgency <span class="required">*</span></label>
              <select class="form-control" id="rh-urgency">
                <option value="Emergency">Emergency / ED Evaluation</option>
                <option value="Urgent" selected>Urgent Hospital Evaluation</option>
                <option value="Routine">Scheduled Admission Workup</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Reason for Hospital Referral <span class="required">*</span></label>
            <input type="text" class="form-control" id="rh-reason" placeholder="e.g. Acute hypertensive urgency requiring inpatient stabilization" required />
          </div>
          <div class="form-group">
            <label class="form-label">Clinical Summary &amp; Vitals</label>
            <textarea class="form-control" id="rh-summary" rows="3" placeholder="Pertinent exam findings, outpatient medications, and recommended hospital workup..."></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-hospital-referral">Send Hospital Referral</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-submit-hospital-referral').onclick = () => {
          const reason = modalEl.querySelector('#rh-reason').value.trim();
          if (!reason) {
            MedoraComponents.showToast('Referral reason is required.', 'warning');
            return;
          }
          const res = MedoraStore.referPatientToHospital({
            patientId: patient.id,
            targetHospital: modalEl.querySelector('#rh-hospital').value,
            department: modalEl.querySelector('#rh-dept').value.trim(),
            urgency: modalEl.querySelector('#rh-urgency').value,
            reason,
            clinicalSummary: modalEl.querySelector('#rh-summary').value.trim()
          });
          if (res && res.error) {
            MedoraComponents.showToast(res.error, 'error');
            return;
          }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`External hospital referral (${res.id}) issued for ${patient.name}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  return {
    render,
    openRegisterPrivatePatientModal,
    openReferToHospitalModal,
    resetFacilityFilters,
    toggleFavorite,
    switchPrimaryTab,
    toggleMoreActionsMenu,
    calculateBmiLive,
    saveVitals,
    openAddProgressNoteModal,
    openAddDiagnosisModal,
    openAddAllergyModal,
    openVoiceNotesModal,
    saveActiveEncounter,
    openUploadDocModal,
    viewGhanaCardDocument,
    previewDocument,
    downloadDocument,
    deleteDocument,
    openCloseCarePlanModal,
    openAddFollowUpModal,
    completeFollowUp,
    openEnrollCareProgramModal,
    openEscalateModal,
    submitEscalation,
    openRequestAccessModal,
    downloadReferralLetter,
    openDirectoryUploadDocModal,
    attachDocumentToEncounter,
    startConsultation,
    toggleCnsMenu,
    closeAllCnsMenus,
    openRecommendAdmissionModal,
    openAdmissionDetailsModal,
    openHistoricalAdmissionModal,
    openRequestTransferModal,
    openInitiateDischargeModal
  };
})();
