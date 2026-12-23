/**
 * MEDORA RECEPTION PORTAL — UNIFIED PATIENT DETAILS PAGE (RECEPTION LEVEL)
 * Common Patient Details view opened from Dashboard, Patients & Registration, Appointments,
 * Queue & Check-in, Admissions, Coordination, Billing, Reports, Clinical Alerts, and Consent Management.
 * Matches the Doctor Portal 8-tab layout (Overview, Medical Records, Consultations, Vitals & RPM,
 * Treatment, Documents, Follow-ups, Consent & Access) while strictly enforcing Reception RBAC.
 */

window.MedoraPatientProfilePage = (function() {
  'use strict';

  const icons = window.MedoraIcons;
  const components = window.MedoraComponents;

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getBackLabel(returnHash) {
    const clean = (returnHash || '#dashboard').replace(/^#/, '').split('?')[0];
    const map = {
      'dashboard': 'Back to Dashboard',
      'patients': 'Back to Patients & Registration',
      'search': 'Back to Patients & Registration',
      'registration': 'Back to Patients & Registration',
      'identity': 'Back to Patient Identity',
      'guardians': 'Back to Guardians',
      'documents': 'Back to Documents',
      'scanning': 'Back to Legacy Scanning',
      'appointments': 'Back to Appointments',
      'schedules': 'Back to Appointments',
      'care-programs': 'Back to Appointments',
      'queue': 'Back to Queue & Check-in',
      'walkins': 'Back to Queue & Check-in',
      'checkin': 'Back to Queue & Check-in',
      'admissions': 'Back to Admissions',
      'coordination': 'Back to Coordination',
      'departments': 'Back to Coordination',
      'referrals': 'Back to Coordination',
      'laboratory': 'Back to Coordination',
      'pharmacy': 'Back to Coordination',
      'billing': 'Back to Billing',
      'billing-reports': 'Back to Billing',
      'reports': 'Back to Reports',
      'clinical-alerts': 'Back to Clinical Alerts',
      'consent-management': 'Back to Consent Management',
      'consent': 'Back to Consent Management',
      'messages-alerts': 'Back to Messages & Alerts'
    };
    return map[clean] || 'Back';
  }

  function resolvePatientRecord(patients, patientId) {
    if (!Array.isArray(patients) || patients.length === 0) return null;
    if (!patientId) return patients[0];
    const decoded = decodeURIComponent(String(patientId)).trim().toLowerCase();
    return (
      patients.find(p => p.id && p.id.toLowerCase() === decoded) ||
      patients.find(p => p.mrn && p.mrn.toLowerCase() === decoded) ||
      patients.find(p => p.name && p.name.toLowerCase() === decoded) ||
      patients.find(p => p.name && p.name.toLowerCase().includes(decoded)) ||
      null
    );
  }

  function render(container, patientId) {
    const store = window.MedoraStore;
    const state = store.getState();
    const patients = state.patients || [];
    const patient = resolvePatientRecord(patients, patientId);
    const returnHash = window._medoraPatientReturnHash || '#dashboard';
    const backLabel = getBackLabel(returnHash);

    if (!patient) {
      container.innerHTML = `
        <div style="margin-bottom:14px;">
          <button type="button" class="btn btn-secondary btn-sm" id="prof-btn-back">
            ${icons.get('chevronLeft')} ${escapeHtml(backLabel)}
          </button>
        </div>
        <div class="card" style="padding:36px 24px; text-align:center;">
          <div style="font-size:16px; font-weight:600; color:var(--text-primary); margin-bottom:6px;">Patient Record Unavailable</div>
          <div style="font-size:13px; color:var(--text-secondary);">The requested patient identifier could not be matched in the active facility master index.</div>
        </div>
      `;
      const backBtn = document.getElementById('prof-btn-back');
      if (backBtn) backBtn.onclick = () => { window.location.hash = returnHash; };
      return;
    }

    const appts = (state.appointments || []).filter(a => a.patientId === patient.id || a.mrn === patient.mrn || a.patientName === patient.name);
    const guardians = (state.guardians || []).filter(g => g.linkedPatientId === patient.id || g.patientId === patient.id || g.mrn === patient.mrn);
    const consents = (state.consentRecords || []).filter(c => c.patientId === patient.id || c.mrn === patient.mrn || c.patientName === patient.name);
    const programs = (state.carePrograms || []).filter(c => c.patientId === patient.id || c.mrn === patient.mrn || c.patientName === patient.name);
    const docs = (state.administrativeDocuments || []).filter(d => d.patientId === patient.id || d.mrn === patient.mrn || d.patientName === patient.name);
    const scans = (state.legacyScans || []).filter(s => s.patientId === patient.id || s.mrn === patient.mrn || s.patientName === patient.name);
    const referrals = (state.referrals || []).filter(r => r.patientId === patient.id || r.mrn === patient.mrn || r.patientName === patient.name);
    const pharmacyOrders = (state.pharmacyOrders || []).filter(o => o.patientId === patient.id || o.mrn === patient.mrn || o.patientName === patient.name);
    const queueEntries = (state.queue || []).filter(q => q.patientId === patient.id || q.mrn === patient.mrn || q.patientName === patient.name);

    // Connected Inpatient Admission, Transfer, Discharge & Billing Data
    const patientAdmissions = (state.admissions || []).filter(a => a.patientId === patient.id || a.mrn === patient.mrn || (a.hospitalPatientId && a.hospitalPatientId === patient.hospitalPatientId));
    const getCanonStatus = (adm) => store.getCanonicalDischargeStatus ? store.getCanonicalDischargeStatus(adm) : (adm.dischargeStatus || (adm.status === 'Discharged' ? 'Discharged' : 'Pending Doctor Approval'));
    const activeAdm = patientAdmissions.find(a => getCanonStatus(a) !== 'Discharged') || null;
    const dischargedAdms = patientAdmissions.filter(a => getCanonStatus(a) === 'Discharged');
    const pendingAdmReq = (state.admissionRequests || []).find(r => (r.patientId === patient.id || r.mrn === patient.mrn) && r.status === 'Pending') || null;
    const activeTrfReqs = activeAdm ? (state.transferRequests || []).filter(t => t.admissionId === activeAdm.id) : [];
    const pendingTrfReq = activeTrfReqs.find(t => t.status === 'Pending') || null;
    const activeAdmBill = activeAdm && store.calculateAdmissionBill ? store.calculateAdmissionBill(activeAdm.id) : null;

    function getDischargeBadgeClass(status) {
      if (status === 'Discharge Approved') return 'badge-success';
      if (status === 'Administrative Processing') return 'badge-warning';
      if (status === 'Discharged') return 'badge-neutral';
      return 'badge-neutral';
    }

    function getBillingBadgeClass(status) {
      if (status === 'Paid') return 'badge-success';
      if (status === 'Partially Paid') return 'badge-warning';
      return 'badge-critical';
    }

    // Collect Ghana Card documents (from patient record + administrative documents)
    const ghanaCardDocs = [];
    if (patient.ghanaCardDocuments) {
      if (patient.ghanaCardDocuments.front) ghanaCardDocs.push({ ...patient.ghanaCardDocuments.front, side: 'Front' });
      if (patient.ghanaCardDocuments.back) ghanaCardDocs.push({ ...patient.ghanaCardDocuments.back, side: 'Back' });
    }
    const signedConsentDocs = Array.isArray(patient.signedConsentDocuments) ? patient.signedConsentDocuments : [];

    // Format safe emergency contact string
    const emergencyInfo = (patient.emergencyContact && typeof patient.emergencyContact === 'object')
      ? `${patient.emergencyContact.name || 'N/A'} (${patient.emergencyContact.relationship || 'Emergency Contact'}) • ${patient.emergencyContact.phone || 'N/A'}`
      : (patient.emergencyContact || 'None recorded');

    // Format safe insurance info
    const insProvider = (patient.insurance && patient.insurance.provider) || 'Self-Pay / Unspecified';
    const insPolicy = (patient.insurance && patient.insurance.policyNumber) || 'N/A';
    const insExpiry = (patient.insurance && patient.insurance.expiry) || 'N/A';

    const consentStatusLabel = patient.consentStatus === 'Verified'
      ? 'Signed Consent Received & Archived'
      : (patient.consentStatus || 'Pending Consent');
    const consentBadgeClass = patient.consentStatus === 'Verified'
      ? 'badge-success'
      : (patient.consentStatus === 'Restricted' ? 'badge-critical' : 'badge-warning');

    let activeTab = 'overview'; // 'overview' | 'medical-records' | 'consultations' | 'vitals-rpm' | 'treatment' | 'documents' | 'follow-ups' | 'consent-access'

    function updateView() {
      const totalDocCount = docs.length + scans.length;

      container.innerHTML = `
        <div style="margin-bottom:14px;">
          <button type="button" class="btn btn-secondary btn-sm" id="prof-btn-back" style="display:inline-flex; align-items:center; gap:6px;">
            ${icons.get('chevronLeft')} ${escapeHtml(backLabel)}
          </button>
        </div>

        <!-- Unified Patient Details Header -->
        <div class="patient-profile-header">
          <div class="patient-profile-info">
            <div class="patient-profile-avatar">
              ${escapeHtml((patient.name || 'PT').split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase())}
            </div>
            <div class="patient-profile-details">
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <h2 style="margin:0;">${escapeHtml(patient.name)}</h2>
                <span class="badge ${patient.identityStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
                  <span class="badge-dot"></span>${escapeHtml(patient.identityStatus || 'Pending Verification')}
                </span>
                <span class="badge ${consentBadgeClass}">
                  ${escapeHtml(consentStatusLabel)}
                </span>
                ${patient.isTemporary ? `<span class="badge badge-critical">Temporary Emergency ID: ${escapeHtml(patient.tempPatientId || patient.mrn)}</span>` : ''}
                ${Array.isArray(patient.historicalTempIds) && patient.historicalTempIds.length ? `<span class="badge badge-neutral">Historical Temp ID: ${escapeHtml(patient.historicalTempIds.join(', '))}</span>` : ''}
                ${activeAdm ? `<span class="badge badge-neutral">Inpatient: ${escapeHtml(activeAdm.id)} · ${escapeHtml(getCanonStatus(activeAdm))}</span>` : (pendingAdmReq ? `<span class="badge badge-warning">Pending Admission Request: ${escapeHtml(pendingAdmReq.id)}</span>` : (dischargedAdms.length ? `<span class="badge badge-neutral">Discharged (${escapeHtml(dischargedAdms[0].id)})</span>` : ''))}
                ${patient.regType === 'Anonymous' ? `<span class="badge badge-warning">Anonymous Patient</span>` : ''}
              </div>
              <div class="patient-profile-meta" style="margin-top:6px;">
                <span class="text-mono"><strong>Hospital ID / MRN:</strong> ${escapeHtml(patient.hospitalPatientId || patient.mrn)}</span>
                <span>•</span>
                <span class="text-mono"><strong>Universal Medora ID:</strong> ${escapeHtml(patient.medoraId || (patient.isTemporary ? 'Unlinked (Temporary)' : (patient.healthId || 'N/A')))}</span>
                <span>•</span>
                <span>${escapeHtml(store.formatPatientAge ? store.formatPatientAge(patient) : ((patient.age || 'Unknown') + ' yrs'))} (${escapeHtml(patient.gender || 'Unknown')})</span>
                <span>•</span>
                <span>${patient.dob ? ('DOB: ' + escapeHtml(patient.dob) + ' (Verified)') : '<strong style="color:#B45309;">DOB: Not Provided (Estimated Age)</strong>'}</span>
                <span>•</span>
                <span class="text-mono"><strong>Ghana Card:</strong> ${escapeHtml(patient.ghanaCardId || 'Pending Verification')}</span>
              </div>
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            ${patient.isTemporary ? `
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openUpdateTemporaryPatientModal('${escapeHtml(patient.id)}')">
                Update Patient Details
              </button>
              <button class="btn btn-primary btn-sm" onclick="MedoraActions.openLinkTemporaryToMedoraModal('${escapeHtml(patient.id)}')">
                Link to Medora ID
              </button>
            ` : (patient.regType === 'Anonymous' ? `
              <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openConvertAnonymousModal('${escapeHtml(patient.id)}')">
                ${icons.get('check')} Convert to Full Patient
              </button>
            ` : '')}
            <button class="btn btn-secondary btn-sm" id="prof-btn-edit">
              ${icons.get('settings')} Edit Demographics
            </button>
            <button class="btn btn-secondary btn-sm" id="prof-btn-slip">
              ${icons.get('printer')} Print Slip
            </button>
            <button class="btn btn-primary btn-sm" id="prof-btn-book">
              ${icons.get('plus')} Book Appointment
            </button>
          </div>
        </div>

        <!-- Reception Role-Based Access Control Notice -->
        <div class="pd-rbac-banner">
          <div style="margin-top:1px; flex-shrink:0;">${icons.get('shieldCheck')}</div>
          <div>
            <strong>Receptionist Access Scope:</strong> Full demographic, identity verification, scheduling, billing, and administrative document coordination is enabled. Restricted clinical notes, diagnoses, laboratory results, imaging interpretations, prescriptions, and clinical actions remain hidden per role permissions.
          </div>
        </div>

        <!-- 8 Doctor-Portal-Aligned Tabs -->
        <div class="tabs-header" id="patient-details-tabs">
          <button class="tab-btn ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview">
            Overview
          </button>
          <button class="tab-btn ${activeTab === 'medical-records' ? 'active' : ''}" data-tab="medical-records">
            Medical Records
          </button>
          <button class="tab-btn ${activeTab === 'consultations' ? 'active' : ''}" data-tab="consultations">
            Consultations <span class="tab-count">${appts.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'vitals-rpm' ? 'active' : ''}" data-tab="vitals-rpm">
            Vitals &amp; RPM
          </button>
          <button class="tab-btn ${activeTab === 'treatment' ? 'active' : ''}" data-tab="treatment">
            Treatment
          </button>
          <button class="tab-btn ${activeTab === 'documents' ? 'active' : ''}" data-tab="documents">
            Documents <span class="tab-count">${totalDocCount}</span>
          </button>
          <button class="tab-btn ${activeTab === 'follow-ups' ? 'active' : ''}" data-tab="follow-ups">
            Follow-ups <span class="tab-count">${referrals.length + programs.length}</span>
          </button>
          <button class="tab-btn ${activeTab === 'consent-access' ? 'active' : ''}" data-tab="consent-access">
            Consent &amp; Access <span class="tab-count">${consents.length}</span>
          </button>
        </div>

        <!-- Tab Content Card -->
        <div class="card" id="patient-details-tab-body">
          ${renderTabContent()}
        </div>
      `;

      attachEvents();
    }

    function renderRestrictedClinicalCard(title, description, boundary) {
      return `
        <div class="pd-restricted-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; gap:8px;">
            <div style="font-weight:600; font-size:13px; color:var(--text-primary);">${escapeHtml(title)}</div>
            <span class="badge badge-critical">${icons.get('lock')} Restricted</span>
          </div>
          <div style="font-size:12px; color:var(--text-secondary); margin-bottom:6px; line-height:1.45;">${escapeHtml(description)}</div>
          <div style="font-size:11px; color:var(--critical-text); font-weight:500;">${escapeHtml(boundary)}</div>
        </div>
      `;
    }

    function renderTabContent() {
      // 1. OVERVIEW
      if (activeTab === 'overview') {
        return `
          <div style="display:flex; flex-direction:column; gap:20px;">
            <!-- Demographics & Identity Verification -->
            <div>
              <div class="pd-section-title">Patient Demographics &amp; Identity Verification</div>
              <div class="pd-info-grid">
                <div class="pd-info-item">
                  <div class="pd-info-label">Full Legal Name</div>
                  <div class="pd-info-value">${escapeHtml(patient.name)}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Medical Record Number (MRN)</div>
                  <div class="pd-info-value text-mono">${escapeHtml(patient.mrn)}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">MEDORA Health ID</div>
                  <div class="pd-info-value text-mono">${escapeHtml(patient.healthId || 'N/A')}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Date of Birth &amp; Age</div>
                  <div class="pd-info-value">${patient.dob ? `${escapeHtml(patient.dob)} (${escapeHtml(store.formatPatientAge ? store.formatPatientAge(patient) : (patient.age + ' years'))})` : `${escapeHtml(store.formatPatientAge ? store.formatPatientAge(patient) : (patient.age + ' years'))} (DOB Not Provided)`}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Gender</div>
                  <div class="pd-info-value">${escapeHtml(patient.gender)}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Blood Group (Admin Authorized)</div>
                  <div class="pd-info-value">${escapeHtml(patient.bloodGroupAdminAuthorized || 'Not Recorded')}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Ghana Card Number</div>
                  <div class="pd-info-value text-mono">${escapeHtml(patient.ghanaCardId || 'Pending Verification')}</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Identity Verification Status</div>
                  <div class="pd-info-value">
                    <span class="badge ${patient.identityStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
                      <span class="badge-dot"></span>${escapeHtml(patient.identityStatus || 'Pending Verification')}
                    </span>
                  </div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Registration Type</div>
                  <div class="pd-info-value">${escapeHtml(patient.regType || 'Standard')} Registration</div>
                </div>
                <div class="pd-info-item">
                  <div class="pd-info-label">Registration Date</div>
                  <div class="pd-info-value">${escapeHtml(patient.regDate || 'On File')}</div>
                </div>
              </div>
            </div>

            <!-- Connected Inpatient Admission, Transfer & Discharge Status -->
            ${(activeAdm || pendingAdmReq || dischargedAdms.length > 0) ? (() => {
              const canonStatus = activeAdm ? getCanonStatus(activeAdm) : null;
              const transferCount = activeAdm && Array.isArray(activeAdm.transferHistory) ? activeAdm.transferHistory.length : 0;
              const transferStatusText = pendingTrfReq
                ? `Transfer Requested (${pendingTrfReq.id} -> ${pendingTrfReq.recommendedDestinationWard})`
                : (transferCount > 0 ? `${transferCount} Transfer(s) Completed` : 'No Active Transfer Request');

              const activeActionButtons = [];
              if (pendingAdmReq) {
                activeActionButtons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessAdmissionRequestModal('${escapeHtml(pendingAdmReq.id)}')">Process Admission (${escapeHtml(pendingAdmReq.id)})</button>`);
              }
              if (pendingTrfReq) {
                activeActionButtons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessTransferRequestModal('${escapeHtml(pendingTrfReq.id)}')">Process Transfer (${escapeHtml(pendingTrfReq.id)})</button>`);
              }
              if (activeAdm) {
                if (canonStatus === 'Pending Doctor Approval') {
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openTransferBedModal('${escapeHtml(activeAdm.id)}')">Transfer Bed</button>`);
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openInpatientBillingDetailsModal('${escapeHtml(activeAdm.id)}')">View Billing Details</button>`);
                } else if (canonStatus === 'Discharge Approved') {
                  activeActionButtons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessDischargeModal('${escapeHtml(activeAdm.id)}')">Process Discharge</button>`);
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDischargeSummaryModal('${escapeHtml(activeAdm.id)}')">View Discharge Summary</button>`);
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${escapeHtml(activeAdm.id)}')">View Final Bill</button>`);
                } else if (canonStatus === 'Administrative Processing') {
                  activeActionButtons.push(`<button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openProcessDischargeModal('${escapeHtml(activeAdm.id)}')">Continue Discharge</button>`);
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${escapeHtml(activeAdm.id)}')">View Final Bill</button>`);
                  activeActionButtons.push(`<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDischargeSummaryModal('${escapeHtml(activeAdm.id)}')">View Discharge Summary</button>`);
                }
              }

              return `
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:10px;">
                    <div class="pd-section-title" style="margin-bottom:0;">Inpatient Admission, Transfer &amp; Discharge Coordination</div>
                    ${activeActionButtons.length ? `<div style="display:flex; gap:6px; flex-wrap:wrap;">${activeActionButtons.join('')}</div>` : ''}
                  </div>

                  ${pendingAdmReq ? `
                    <div style="background:#F5F5F5; border:1px solid #DDDDDD; border-radius:6px; padding:12px 14px; margin-bottom:12px; font-size:12px;">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                        <div>
                          <strong>Pending Doctor Admission Request:</strong>
                          <span class="text-mono" style="font-weight:700;">${escapeHtml(pendingAdmReq.id)}</span>
                          · Requested by <strong>${escapeHtml(pendingAdmReq.requestingDoctorName || pendingAdmReq.requestingDoctor || 'Attending Doctor')}</strong> (${escapeHtml(pendingAdmReq.requestDateTime)})
                        </div>
                        <span class="badge badge-warning">Pending Bed Assignment</span>
                      </div>
                      <div style="color:var(--text-secondary);">
                        <strong>Type:</strong> ${escapeHtml(pendingAdmReq.admissionType)} ·
                        <strong>Recommended Ward:</strong> ${escapeHtml(pendingAdmReq.recommendedWard)} ·
                        <strong>Expected Stay:</strong> ${escapeHtml(pendingAdmReq.expectedDuration || pendingAdmReq.expectedStay || '—')} ·
                        <strong>Clinical Reason:</strong> ${escapeHtml(pendingAdmReq.clinicalReason)}
                      </div>
                    </div>
                  ` : ''}

                  ${activeAdm ? `
                    <div class="pd-info-grid" style="margin-bottom:${dischargedAdms.length > 0 ? '14px' : '0'};">
                      <div class="pd-info-item">
                        <div class="pd-info-label">Current Admission Status</div>
                        <div class="pd-info-value">
                          <span class="badge ${activeAdm.type === 'Emergency' ? 'badge-critical' : 'badge-neutral'}">${escapeHtml(activeAdm.status || 'Admitted')} (${escapeHtml(activeAdm.type || 'Planned')})</span>
                        </div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Admission ID</div>
                        <div class="pd-info-value text-mono">${escapeHtml(activeAdm.id)}${activeAdm.admissionRequestId ? ` <span style="font-size:11px; color:var(--text-secondary);">(${escapeHtml(activeAdm.admissionRequestId)})</span>` : ''}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Assigned Doctor</div>
                        <div class="pd-info-value">${escapeHtml(activeAdm.doctorName)} (${escapeHtml(activeAdm.department)})</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Ward</div>
                        <div class="pd-info-value">${escapeHtml(activeAdm.ward)}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Room</div>
                        <div class="pd-info-value">${escapeHtml(activeAdm.room || 'Room 1')}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Bed Number</div>
                        <div class="pd-info-value text-mono" style="font-weight:700;">${escapeHtml(activeAdm.bed)}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Admission Date</div>
                        <div class="pd-info-value">${escapeHtml(activeAdm.admissionDate)}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Expected Stay</div>
                        <div class="pd-info-value">${escapeHtml(activeAdm.expectedDuration || '—')}</div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Transfer Status</div>
                        <div class="pd-info-value">
                          <span class="badge ${pendingTrfReq ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(transferStatusText)}</span>
                        </div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Discharge Status</div>
                        <div class="pd-info-value">
                          <span class="badge ${getDischargeBadgeClass(canonStatus)}">${escapeHtml(canonStatus)}</span>
                          ${activeAdm.dischargeAuthorizedBy ? `<div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">Approved by ${escapeHtml(activeAdm.dischargeAuthorizedBy)}</div>` : `<div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">Awaiting doctor clinical clearance</div>`}
                        </div>
                      </div>
                      <div class="pd-info-item">
                        <div class="pd-info-label">Billing Status</div>
                        <div class="pd-info-value">
                          ${activeAdmBill ? `
                            <span class="badge ${getBillingBadgeClass(activeAdmBill.paymentStatus)}">${escapeHtml(activeAdmBill.paymentStatus)}</span>
                            <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
                              <span class="text-mono">${escapeHtml(activeAdmBill.invoiceId)}</span> · Bal: <strong class="text-mono">GHS ${activeAdmBill.outstandingBalance.toFixed(2)}</strong>
                            </div>
                          ` : '<span class="badge badge-neutral">Pending Billing</span>'}
                        </div>
                      </div>
                    </div>
                  ` : ''}

                  ${dischargedAdms.length > 0 ? `
                    <div class="pd-subcard" style="padding:12px 14px;">
                      <div class="pd-subcard-header" style="margin-bottom:8px;">
                        <span>Previous Admission &amp; Discharge History (Preserved Records)</span>
                        <span class="badge badge-neutral">${dischargedAdms.length} Discharged</span>
                      </div>
                      <div class="table-responsive">
                        <table class="table" style="margin-bottom:0; font-size:12px;">
                          <thead>
                            <tr>
                              <th>Admission ID</th>
                              <th>Assigned Doctor</th>
                              <th>Ward / Room / Bed</th>
                              <th>Admission Date</th>
                              <th>Actual Discharge</th>
                              <th>Discharge Status</th>
                              <th>Billing Status</th>
                              <th style="text-align:right;">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${dischargedAdms.map(dAdm => {
                              const dBill = store.calculateAdmissionBill ? store.calculateAdmissionBill(dAdm.id) : null;
                              const dPayStatus = dBill ? dBill.paymentStatus : 'Unpaid';
                              return `
                                <tr>
                                  <td class="text-mono" style="font-weight:600;">${escapeHtml(dAdm.id)}</td>
                                  <td>${escapeHtml(dAdm.doctorName)}</td>
                                  <td>${escapeHtml(dAdm.ward)} · ${escapeHtml(dAdm.room || 'Room 1')} · <span class="text-mono">${escapeHtml(dAdm.bed)}</span></td>
                                  <td style="white-space:nowrap;">${escapeHtml(dAdm.admissionDate)}</td>
                                  <td style="white-space:nowrap;">
                                    ${escapeHtml(dAdm.actualDischargeDate || dAdm.dischargeDate || '—')}
                                    ${dAdm.dischargedBy ? `<div style="font-size:10.5px; color:var(--text-secondary);">By ${escapeHtml(dAdm.dischargedBy)}</div>` : ''}
                                  </td>
                                  <td><span class="badge badge-neutral">Discharged</span></td>
                                  <td>
                                    <span class="badge ${getBillingBadgeClass(dPayStatus)}">${escapeHtml(dPayStatus)}</span>
                                    ${dBill ? `<div class="text-mono" style="font-size:10.5px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(dBill.invoiceId)} · Bal GHS ${dBill.outstandingBalance.toFixed(2)}</div>` : ''}
                                  </td>
                                  <td style="text-align:right; white-space:nowrap;">
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDischargeSummaryModal('${escapeHtml(dAdm.id)}')">View Discharge Summary</button>
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openFinalDischargeBillModal('${escapeHtml(dAdm.id)}')">View Final Invoice</button>
                                  </td>
                                </tr>
                              `;
                            }).join('')}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            })() : ''}

            <!-- Outpatient Consultation Billing & Patient Payment History (OPD & IPD) -->
            ${(() => {
              const opdConsults = appts
                .filter(a => a.status !== 'Cancelled' && a.status !== 'Missed')
                .slice(0, 5)
                .map(a => store.getConsultationBillingInfo ? store.getConsultationBillingInfo(a.id) : null)
                .filter(Boolean);
              const allPatTxns = (store.getFacilityPaymentHistory ? store.getFacilityPaymentHistory('All') : [])
                .filter(tx => tx.patientId === patient.id || tx.mrn === patient.mrn);
              if (opdConsults.length === 0 && allPatTxns.length === 0) return '';
              return `
                <div>
                  <div class="pd-section-title">Outpatient Consultation Billing &amp; Payment History</div>
                  ${opdConsults.length > 0 ? `
                    <div class="pd-subcard" style="padding:12px 14px; margin-bottom:${allPatTxns.length > 0 ? '12px' : '0'};">
                      <div class="pd-subcard-header" style="margin-bottom:8px;">
                        <span>OPD Consultation Billing (${opdConsults.length})</span>
                        <span class="badge badge-neutral">OPD</span>
                      </div>
                      <div class="table-responsive">
                        <table class="table" style="margin-bottom:0; font-size:12px;">
                          <thead>
                            <tr>
                              <th>Appointment / Date</th>
                              <th>Doctor &amp; Type</th>
                              <th>Fee</th>
                              <th>Invoice Ref</th>
                              <th>Payment Status</th>
                              <th style="text-align:right;">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${opdConsults.map(c => `
                              <tr>
                                <td>
                                  <span class="text-mono" style="font-weight:600;">${escapeHtml(c.recordId)}</span>
                                  <div style="font-size:11px; color:var(--text-secondary);">${escapeHtml(c.appointmentDateTime)}</div>
                                </td>
                                <td>
                                  <div style="font-weight:500;">${escapeHtml(c.doctorName)}</div>
                                  <div style="font-size:11px; color:var(--text-secondary);">${escapeHtml(c.consultationType)}</div>
                                </td>
                                <td class="text-mono" style="font-weight:600;">GHS ${c.consultationFee.toFixed(2)}</td>
                                <td class="text-mono">${c.invoiceId ? escapeHtml(c.invoiceId) : '<span style="color:var(--text-muted);">Not Generated</span>'}</td>
                                <td><span class="badge ${getBillingBadgeClass(c.paymentStatus)}">${escapeHtml(c.paymentStatus)}</span></td>
                                <td style="text-align:right; white-space:nowrap;">
                                  ${!c.invoice ? `
                                    <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openGenerateConsultationBillModal('${escapeHtml(c.recordId)}')">Generate Bill</button>
                                  ` : `
                                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewBillModal('${escapeHtml(c.invoice.id)}')">View Bill</button>
                                    ${c.outstandingBalance > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openReceivePaymentModal('${escapeHtml(c.invoice.id)}')">Record Payment</button>` : ''}
                                    ${c.paidAmount > 0 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewReceiptModal('${escapeHtml(c.invoice.id)}')">Receipt</button>` : ''}
                                  `}
                                </td>
                              </tr>
                            `).join('')}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ` : ''}

                  ${allPatTxns.length > 0 ? `
                    <div class="pd-subcard" style="padding:12px 14px;">
                      <div class="pd-subcard-header" style="margin-bottom:8px;">
                        <span>Recorded Payment History (OPD &amp; IPD)</span>
                        <span class="badge badge-neutral">${allPatTxns.length} Transaction(s)</span>
                      </div>
                      <div class="table-responsive">
                        <table class="table" style="margin-bottom:0; font-size:12px;">
                          <thead>
                            <tr>
                              <th>Payment Ref</th>
                              <th>Invoice Ref</th>
                              <th>Type</th>
                              <th>Amount Paid</th>
                              <th>Date &amp; Method</th>
                              <th>Status</th>
                              <th style="text-align:right;">Receipt</th>
                            </tr>
                          </thead>
                          <tbody>
                            ${allPatTxns.map(tx => `
                              <tr>
                                <td class="text-mono" style="font-weight:600;">${escapeHtml(tx.paymentReference)}</td>
                                <td class="text-mono">${escapeHtml(tx.invoiceId)}</td>
                                <td><span class="badge badge-neutral" style="font-size:10px;">${escapeHtml(tx.billingTypeCode)}</span></td>
                                <td class="text-mono" style="font-weight:700;">GHS ${tx.amount.toFixed(2)}</td>
                                <td>${escapeHtml(tx.date)} · ${escapeHtml(tx.method)}</td>
                                <td><span class="badge ${getBillingBadgeClass(tx.status)}">${escapeHtml(tx.status)}</span></td>
                                <td style="text-align:right;">
                                  <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewReceiptModal('${escapeHtml(tx.invoiceId)}')">View Receipt</button>
                                </td>
                              </tr>
                            `).join('')}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            })()}

            <!-- Ghana Card Document & Signed Consent Snapshot -->
            <div class="pd-two-col">
              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Ghana Card / Identity Document</span>
                  <span class="badge ${ghanaCardDocs.length ? 'badge-mint' : 'badge-neutral'}">
                    ${ghanaCardDocs.length ? `${ghanaCardDocs.length} Uploaded` : 'Not Uploaded'}
                  </span>
                </div>
                ${ghanaCardDocs.length ? `
                  <div style="display:flex; flex-direction:column; gap:8px;">
                    ${ghanaCardDocs.map((doc, i) => `
                      <div class="pd-doc-mini-row">
                        <div style="min-width:0;">
                          <div style="font-weight:600; font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(doc.name)}</div>
                          <div style="font-size:11px; color:var(--text-secondary);">Ghana Card (${escapeHtml(doc.side)}) · ${escapeHtml(doc.sizeLabel || 'Uploaded')}</div>
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" data-preview-ghana="${i}">View</button>
                      </div>
                    `).join('')}
                  </div>
                ` : `
                  <div style="font-size:12px; color:var(--text-secondary); line-height:1.45;">
                    No Ghana Card scan uploaded for this record yet.
                    <div style="margin-top:8px;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openUploadDocModal('${escapeHtml(patient.id)}', 'Identity Proof')">
                        ${icons.get('paperclip')} Upload Identity Document
                      </button>
                    </div>
                  </div>
                `}
              </div>

              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Signed Consent Documentation</span>
                  <span class="badge ${consentBadgeClass}">${escapeHtml(consentStatusLabel)}</span>
                </div>
                ${signedConsentDocs.length ? `
                  <div class="pd-doc-mini-row">
                    <div style="min-width:0;">
                      <div style="font-weight:600; font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${escapeHtml(signedConsentDocs[0].name)}${signedConsentDocs.length > 1 ? ` (+${signedConsentDocs.length - 1} pages)` : ''}
                      </div>
                      <div style="font-size:11px; color:var(--text-secondary);">General Outpatient Treatment Consent · ${signedConsentDocs.length} ${signedConsentDocs.length === 1 ? 'page' : 'pages'}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" id="pd-btn-preview-consent-overview">View</button>
                  </div>
                ` : `
                  <div style="font-size:12px; color:var(--text-secondary); line-height:1.45;">
                    ${consents.length ? `${consents.length} consent record(s) tracked under Consent &amp; Access.` : 'No signed consent document uploaded yet.'}
                    <div style="margin-top:8px;">
                      <button type="button" class="btn btn-secondary btn-sm" id="pd-btn-goto-consent">
                        Open Consent &amp; Access
                      </button>
                    </div>
                  </div>
                `}
              </div>
            </div>

            <!-- Contact, Emergency Contact, Insurance & Guardian -->
            <div class="pd-two-col">
              <div class="pd-subcard">
                <div class="pd-subcard-header"><span>Contact &amp; Emergency Details</span></div>
                <div class="pd-kv-list">
                  <div><span class="text-sub">Mobile Phone:</span> <strong>${escapeHtml(patient.phone || 'No phone recorded')}</strong></div>
                  <div><span class="text-sub">Email:</span> <strong>${escapeHtml(patient.email || 'N/A')}</strong></div>
                  <div><span class="text-sub">Address:</span> <strong>${escapeHtml(patient.address || 'Address on file')}</strong></div>
                  <div><span class="text-sub">Emergency Contact:</span> <strong>${escapeHtml(emergencyInfo)}</strong></div>
                </div>
              </div>

              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Insurance &amp; Guardian Summary</span>
                  <span class="badge badge-success">Eligible</span>
                </div>
                <div class="pd-kv-list">
                  <div><span class="text-sub">Insurance Provider:</span> <strong>${escapeHtml(insProvider)}</strong></div>
                  <div><span class="text-sub">Policy Number:</span> <strong class="text-mono">${escapeHtml(insPolicy)}</strong></div>
                  <div><span class="text-sub">Coverage Expiry:</span> <strong>${escapeHtml(insExpiry)}</strong></div>
                  <div>
                    <span class="text-sub">Legal Guardian:</span>
                    <strong>${guardians.length ? escapeHtml(`${guardians[0].guardianName || guardians[0].name} (${guardians[0].relationship})`) : 'None designated'}</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
      }

      // 2. MEDICAL RECORDS (Reception Restricted Administrative View)
      if (activeTab === 'medical-records') {
        return `
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div class="pd-section-title">Administrative Encounter Log (Clinical Contents Restricted)</div>
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Encounter Date</th>
                    <th>Facility</th>
                    <th>Department</th>
                    <th>Visit Type</th>
                    <th>Administrative Status</th>
                    <th>Clinical Record Access</th>
                  </tr>
                </thead>
                <tbody>
                  ${appts.length ? appts.map(a => `
                    <tr>
                      <td>${escapeHtml(a.date)} · ${escapeHtml(a.time)}</td>
                      <td>St. Jude Medical Center</td>
                      <td>${escapeHtml(a.department)}</td>
                      <td>${escapeHtml(a.type)}</td>
                      <td><span class="badge ${a.status === 'Checked-in' || a.status === 'Completed' ? 'badge-success' : 'badge-neutral'}">${escapeHtml(a.status)}</span></td>
                      <td><span class="clinical-restricted-mask">${icons.get('lock')} Clinical Notes &amp; Diagnoses Restricted</span></td>
                    </tr>
                  `).join('') : `
                    <tr>
                      <td>${escapeHtml(patient.regDate || 'On File')}</td>
                      <td>St. Jude Medical Center</td>
                      <td>Outpatient Intake</td>
                      <td>Master Registration</td>
                      <td><span class="badge badge-success">Active Index</span></td>
                      <td><span class="clinical-restricted-mask">${icons.get('lock')} Clinical Records Restricted</span></td>
                    </tr>
                  `}
                </tbody>
              </table>
            </div>

            <div class="pd-restricted-grid">
              ${renderRestrictedClinicalCard('Clinical Notes', 'Physician encounter notes, progress documentation, and clinical histories.', 'Restricted to attending physicians & licensed nursing staff.')}
              ${renderRestrictedClinicalCard('Diagnoses & ICD-10 Coding', 'Primary, secondary, and differential clinical diagnoses.', 'Restricted to authorized medical officers.')}
              ${renderRestrictedClinicalCard('Laboratory & Imaging Reports', 'Pathology values, diagnostic panels, and radiology impressions.', 'Restricted to clinicians and diagnostic specialists.')}
            </div>
          </div>
        `;
      }

      // 3. CONSULTATIONS
      if (activeTab === 'consultations') {
        return `
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
              <div class="pd-section-title" style="margin-bottom:0;">Scheduled &amp; Past Consultations (Front-Desk Coordination)</div>
              <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openBookForPatient('${escapeHtml(patient.id)}')">
                ${icons.get('plus')} Schedule Consultation
              </button>
            </div>
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Appointment ID</th>
                    <th>Date &amp; Time</th>
                    <th>Consulting Physician</th>
                    <th>Department</th>
                    <th>Consultation Type</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${appts.length ? appts.map(a => `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${escapeHtml(a.id)}</td>
                      <td>${escapeHtml(a.date)} at ${escapeHtml(a.time)}</td>
                      <td style="font-weight:600;">${escapeHtml(a.doctorName)}</td>
                      <td>${escapeHtml(a.department)}</td>
                      <td>${escapeHtml(a.type)}</td>
                      <td><span class="badge ${a.status === 'Checked-in' || a.status === 'Completed' ? 'badge-success' : (a.status === 'Cancelled' ? 'badge-critical' : 'badge-neutral')}">${escapeHtml(a.status)}</span></td>
                      <td style="text-align:right;">
                        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openRescheduleModal('${escapeHtml(a.id)}')">
                          Reschedule
                        </button>
                      </td>
                    </tr>
                  `).join('') : `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-secondary);">No consultations scheduled for this patient yet.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // 4. VITALS & RPM (Reception Restricted View)
      if (activeTab === 'vitals-rpm') {
        return `
          <div style="display:flex; flex-direction:column; gap:16px;">
            <div class="pd-section-title">Front-Desk Triage Readiness &amp; Clinical Access Boundary</div>
            ${queueEntries.length ? `
              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Active Reception Queue Status</span>
                  <span class="badge badge-warning">${escapeHtml(queueEntries[0].status)}</span>
                </div>
                <div class="pd-kv-list">
                  <div><span class="text-sub">Queue Token:</span> <strong class="text-mono">${escapeHtml(queueEntries[0].token)}</strong></div>
                  <div><span class="text-sub">Assigned Department:</span> <strong>${escapeHtml(queueEntries[0].department)}</strong></div>
                  <div><span class="text-sub">Consulting Physician:</span> <strong>${escapeHtml(queueEntries[0].doctorName || 'Assigned at Triage')}</strong></div>
                  <div><span class="text-sub">Arrival / Wait:</span> <strong>${escapeHtml(queueEntries[0].waitingDuration || queueEntries[0].arrivalTime || 'In Queue')}</strong></div>
                </div>
              </div>
            ` : ''}
            <div class="pd-restricted-grid">
              ${renderRestrictedClinicalCard('Clinical Vital Signs', 'Blood pressure, heart rate, SpO2, respiratory rate, temperature, and triage scores.', 'Visible only to Nursing / Triage and Attending Physicians.')}
              ${renderRestrictedClinicalCard('Remote Patient Monitoring (RPM)', 'Home telemetry streams, alert thresholds, and continuous biometric trends.', 'Restricted to clinical care teams; receptionists cannot view or edit telemetry.')}
            </div>
          </div>
        `;
      }

      // 5. TREATMENT (Reception Coordination & Care Program View-Only)
      if (activeTab === 'treatment') {
        return `
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div>
              <div class="pd-section-title">Care Program Enrollment (View Only)</div>
              ${programs.length ? programs.map(cp => `
                <div class="pd-subcard" style="margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                  <div>
                    <div style="font-size:14px; font-weight:600;">${escapeHtml(cp.programName)}</div>
                    <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                      Coordinator: <strong>${escapeHtml(cp.coordinator || cp.assignedDoctor || cp.department || 'Care Management Team')}</strong> • Next Review: <strong>${escapeHtml(cp.nextReviewDate || cp.nextAppointment || 'TBD')}</strong>
                    </div>
                  </div>
                  <span class="badge badge-success"><span class="badge-dot"></span>${escapeHtml(cp.status || cp.enrollmentStatus || 'Active Enrolled')}</span>
                </div>
              `).join('') : `
                <div style="font-size:12.5px; color:var(--text-secondary); padding:14px; background:#FAFAFA; border:1px dashed var(--border-color); border-radius:var(--border-radius-sm);">
                  Patient is not currently enrolled in a care program.
                </div>
              `}
            </div>

            ${pharmacyOrders.length ? `
              <div>
                <div class="pd-section-title">Pharmacy Front-Desk Pickup Status (Medications Masked)</div>
                <div class="table-responsive">
                  <table class="table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Dispensing Window</th>
                        <th>Co-Pay / Settlement</th>
                        <th>Pickup Status</th>
                        <th>Medication Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${pharmacyOrders.map(o => `
                        <tr>
                          <td class="text-mono" style="font-weight:600;">${escapeHtml(o.id)}</td>
                          <td>${escapeHtml(o.counter || 'Outpatient Dispensary')}</td>
                          <td>${escapeHtml(o.paymentStatus || 'Check Billing')}</td>
                          <td><span class="badge badge-neutral">${escapeHtml(o.status || 'Pending')}</span></td>
                          <td><span class="clinical-restricted-mask">${icons.get('lock')} Prescription Details Restricted</span></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}

            <div class="pd-restricted-grid">
              ${renderRestrictedClinicalCard('Prescriptions & Medications', 'Active medication lists, dosage instructions, and refill authorizations.', 'Restricted to licensed prescribers and hospital pharmacy staff.')}
              ${renderRestrictedClinicalCard('Clinical Treatment & Care Plans', 'Therapeutic protocols, procedural plans, and physician orders.', 'Receptionists cannot view, approve, or modify clinical treatment plans.')}
            </div>
          </div>
        `;
      }

      // 6. DOCUMENTS (Ghana Card, Signed Consents, Uploaded Registration Documents)
      if (activeTab === 'documents') {
        return `
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div class="pd-section-title" style="margin-bottom:0;">Uploaded Registration, Identity &amp; Consent Documents</div>
              <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openUploadDocModal('${escapeHtml(patient.id)}', 'Identity Proof')">
                ${icons.get('paperclip')} Upload Administrative Document
              </button>
            </div>

            <!-- Ghana Card & Signed Consent Highlights -->
            <div class="pd-two-col">
              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Ghana Card Documents (${ghanaCardDocs.length})</span>
                  <span class="text-mono" style="font-size:11.5px; color:var(--text-secondary);">${escapeHtml(patient.ghanaCardId || 'Pending')}</span>
                </div>
                ${ghanaCardDocs.length ? ghanaCardDocs.map((doc, i) => `
                  <div class="pd-doc-mini-row" style="margin-top:6px;">
                    <div style="min-width:0;">
                      <div style="font-weight:600; font-size:12.5px;">${escapeHtml(doc.name)}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${escapeHtml(doc.side)} Side · ${escapeHtml(doc.sizeLabel || 'Uploaded')}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-preview-ghana="${i}">View</button>
                  </div>
                `).join('') : `<div style="font-size:12px; color:var(--text-secondary);">No Ghana Card file uploaded directly during registration.</div>`}
              </div>

              <div class="pd-subcard">
                <div class="pd-subcard-header">
                  <span>Signed Consent Documents (${signedConsentDocs.length})</span>
                  <span class="badge ${consentBadgeClass}">${escapeHtml(consentStatusLabel)}</span>
                </div>
                ${signedConsentDocs.length ? `
                  <div class="pd-doc-mini-row" style="margin-top:6px;">
                    <div style="min-width:0;">
                      <div style="font-weight:600; font-size:12.5px;">${escapeHtml(signedConsentDocs.map(d => d.name).join(', '))}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">${signedConsentDocs.length} uploaded ${signedConsentDocs.length === 1 ? 'page' : 'pages'}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" id="pd-btn-preview-consent-docs">View</button>
                  </div>
                ` : `<div style="font-size:12px; color:var(--text-secondary);">No signed consent file uploaded directly during registration.</div>`}
              </div>
            </div>

            <!-- Full Administrative Document Table -->
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Document ID</th>
                    <th>Document Name</th>
                    <th>Category / Type</th>
                    <th>Uploaded By</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${docs.length ? docs.map((d, idx) => `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${escapeHtml(d.id)}</td>
                      <td style="font-weight:500;">${escapeHtml(d.name)}</td>
                      <td>${escapeHtml(d.type || d.category || 'Administrative')}</td>
                      <td style="font-size:12px;">${escapeHtml(d.uploadedBy || 'Reception Desk')}</td>
                      <td style="font-size:12px; white-space:nowrap;">${escapeHtml(d.uploadDate || 'On File')}</td>
                      <td><span class="badge ${String(d.status || '').toLowerCase().includes('verif') || String(d.status || '').toLowerCase().includes('archiv') ? 'badge-success' : 'badge-warning'}">${escapeHtml(d.status || 'Archived')}</span></td>
                      <td style="text-align:right;">
                        ${d.dataUrl ? `
                          <button type="button" class="btn btn-secondary btn-sm" data-preview-admindoc="${idx}">View</button>
                        ` : `
                          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openViewDocumentModal('${escapeHtml(d.id)}')">View</button>
                        `}
                      </td>
                    </tr>
                  `).join('') : `<tr><td colspan="7" style="text-align:center; padding:20px; color:var(--text-secondary);">No administrative registration documents archived for this patient.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // 7. FOLLOW-UPS
      if (activeTab === 'follow-ups') {
        const upcomingAppts = appts.filter(a => a.status !== 'Completed' && a.status !== 'Cancelled');
        return `
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div class="pd-section-title" style="margin-bottom:0;">Upcoming Appointments &amp; Specialist Referrals</div>
              <button type="button" class="btn btn-primary btn-sm" onclick="MedoraActions.openBookForPatient('${escapeHtml(patient.id)}')">
                ${icons.get('plus')} Book Follow-up Appointment
              </button>
            </div>

            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Follow-up / Referral Type</th>
                    <th>Assigned Physician / Clinic</th>
                    <th>Scheduled Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${upcomingAppts.map(a => `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${escapeHtml(a.id)}</td>
                      <td>${escapeHtml(a.type)}</td>
                      <td>${escapeHtml(a.doctorName)} (${escapeHtml(a.department)})</td>
                      <td>${escapeHtml(a.date)} at ${escapeHtml(a.time)}</td>
                      <td><span class="badge badge-warning">${escapeHtml(a.status)}</span></td>
                    </tr>
                  `).join('')}
                  ${referrals.map(r => `
                    <tr>
                      <td class="text-mono" style="font-weight:600;">${escapeHtml(r.id)}</td>
                      <td>Specialist Referral (${escapeHtml(r.specialty || r.department || 'External')})</td>
                      <td>${escapeHtml(r.referringPhysician || r.sourceFacility || 'Referring Clinic')}</td>
                      <td>${escapeHtml(r.dateReceived || r.date || 'Pending Scheduling')}</td>
                      <td><span class="badge badge-neutral">${escapeHtml(r.status || 'Pending')}</span></td>
                    </tr>
                  `).join('')}
                  ${(!upcomingAppts.length && !referrals.length) ? `
                    <tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-secondary);">No pending follow-ups or referrals recorded for this patient.</td></tr>
                  ` : ''}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // 8. CONSENT & ACCESS
      if (activeTab === 'consent-access') {
        return `
          <div style="display:flex; flex-direction:column; gap:18px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
              <div class="pd-section-title" style="margin-bottom:0;">Patient Consent &amp; Identity Verification Records</div>
              <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                <span class="badge ${patient.identityStatus === 'Verified' ? 'badge-success' : 'badge-warning'}">
                  Identity: ${escapeHtml(patient.identityStatus || 'Pending Verification')}
                </span>
                <span class="badge ${consentBadgeClass}">
                  Consent: ${escapeHtml(consentStatusLabel)}
                </span>
              </div>
            </div>

            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Consent Type</th>
                    <th>Status</th>
                    <th>Date Requested</th>
                    <th>Date Received</th>
                    <th>Document Reference</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${consents.length ? consents.map((c, idx) => {
                    const isVerified = String(c.status || '').toLowerCase().includes('verif');
                    const hasFiles = Array.isArray(c.uploadedFiles) && c.uploadedFiles.length > 0;
                    return `
                      <tr>
                        <td style="font-weight:600;">${escapeHtml(c.consentType || c.type)}</td>
                        <td>
                          <span class="badge ${isVerified ? 'badge-success' : 'badge-warning'}">
                            ${escapeHtml(c.status)}
                          </span>
                        </td>
                        <td>${escapeHtml(c.dateRequested || '—')}</td>
                        <td>${escapeHtml(c.dateReceived || 'Pending')}</td>
                        <td class="text-mono" style="font-size:11.5px;">${escapeHtml(c.documentRef || c.docRef || 'Pending')}</td>
                        <td style="text-align:right; white-space:nowrap;">
                          ${hasFiles ? `
                            <button type="button" class="btn btn-secondary btn-sm" data-preview-consent-rec="${idx}">View</button>
                          ` : ''}
                          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraActions.openUploadConsentModal('${escapeHtml(c.id)}')">
                            Update Form
                          </button>
                        </td>
                      </tr>
                    `;
                  }).join('') : `<tr><td colspan="6" style="text-align:center; padding:20px; color:var(--text-secondary);">No consent records logged for this patient.</td></tr>`}
                </tbody>
              </table>
            </div>

            <div>
              <div class="pd-section-title">Legal Guardian / Healthcare Proxy</div>
              ${guardians.length ? guardians.map(g => `
                <div class="pd-subcard" style="margin-bottom:8px;">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong>${escapeHtml(g.guardianName || g.name)} (${escapeHtml(g.relationship)})</strong>
                    <span class="badge badge-neutral">${escapeHtml(g.status || 'Active')}</span>
                  </div>
                  <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
                    Phone: ${escapeHtml(g.phone || 'N/A')} · Verification: ${escapeHtml(g.docVerification || 'On file')}
                  </div>
                </div>
              `).join('') : `
                <div style="font-size:12.5px; color:var(--text-secondary);">No legal guardian registered for this patient.</div>
              `}
            </div>
          </div>
        `;
      }

      return '';
    }

    function attachEvents() {
      const backBtn = document.getElementById('prof-btn-back');
      if (backBtn) {
        backBtn.onclick = () => {
          window.location.hash = returnHash;
        };
      }

      // Scoped tab switcher
      container.querySelectorAll('#patient-details-tabs .tab-btn').forEach(btn => {
        btn.onclick = (e) => {
          activeTab = e.currentTarget.getAttribute('data-tab');
          updateView();
        };
      });

      const editBtn = document.getElementById('prof-btn-edit');
      if (editBtn) editBtn.onclick = () => window.MedoraActions.openEditPatientModal(patient.id);

      const slipBtn = document.getElementById('prof-btn-slip');
      if (slipBtn) slipBtn.onclick = () => window.MedoraActions.printRegistrationSlip(patient.id);

      const bookBtn = document.getElementById('prof-btn-book');
      if (bookBtn) bookBtn.onclick = () => window.MedoraActions.openBookForPatient(patient.id);

      // Ghana Card preview buttons
      container.querySelectorAll('[data-preview-ghana]').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-preview-ghana'), 10);
          const doc = ghanaCardDocs[idx];
          if (doc) {
            window.MedoraActions.openUploadedDocumentPreview(`Ghana Card Document (${doc.side} Side) — ${patient.name}`, doc);
          }
        };
      });

      // Signed consent preview buttons
      ['pd-btn-preview-consent-overview', 'pd-btn-preview-consent-docs'].forEach(btnId => {
        const b = document.getElementById(btnId);
        if (b) {
          b.onclick = () => window.MedoraActions.openUploadedDocumentPreview(`Signed Consent Document — ${patient.name}`, signedConsentDocs);
        }
      });

      const gotoConsentBtn = document.getElementById('pd-btn-goto-consent');
      if (gotoConsentBtn) {
        gotoConsentBtn.onclick = () => {
          activeTab = 'consent-access';
          updateView();
        };
      }

      // Admin document binary preview buttons
      container.querySelectorAll('[data-preview-admindoc]').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-preview-admindoc'), 10);
          const doc = docs[idx];
          if (doc) {
            window.MedoraActions.openUploadedDocumentPreview(`${doc.type || doc.name} — ${patient.name}`, doc);
          }
        };
      });

      // Consent record uploaded files preview buttons
      container.querySelectorAll('[data-preview-consent-rec]').forEach(btn => {
        btn.onclick = () => {
          const idx = parseInt(btn.getAttribute('data-preview-consent-rec'), 10);
          const rec = consents[idx];
          if (rec && rec.uploadedFiles && rec.uploadedFiles.length) {
            window.MedoraActions.openUploadedDocumentPreview(`${rec.consentType || rec.type} — ${patient.name}`, rec.uploadedFiles);
          }
        };
      });
    }

    updateView();
  }

  return { render };
})();
