/**
 * MEDORA DOCTOR PORTAL — CLINICAL CONSULTATIONS & SOAP WORKSPACE
 */

window.ConsultationsPage = (function() {
  'use strict';

  let currentTab = 'all';
  let hasUnsavedNotes = false;

  function render(container, params) {
    // If a specific consultation workspace is opened with id or patientId, render workspace
    if (params && (params.id || params.patientId)) {
      hasUnsavedNotes = false;
      renderConsultationWorkspace(container, params);
      return;
    }

    hasUnsavedNotes = false;
    renderConsultationsOverview(container);
  }

  // =========================================================================
  // 1. CONSULTATIONS OVERVIEW PAGE
  // =========================================================================
  function renderConsultationsOverview(container) {
    const facility = MedoraStore.getActiveFacility();
    const allConsultations = MedoraStore.getConsultations();

    const scheduledCount = allConsultations.filter(c => c.status === 'Scheduled').length;
    const inProgressCount = allConsultations.filter(c => c.status === 'In Progress').length;
    const completedCount = allConsultations.filter(c => c.status === 'Completed').length;

    let filtered = allConsultations;
    if (currentTab === 'scheduled') filtered = allConsultations.filter(c => c.status === 'Scheduled');
    if (currentTab === 'in-progress') filtered = allConsultations.filter(c => c.status === 'In Progress');
    if (currentTab === 'completed') filtered = allConsultations.filter(c => c.status === 'Completed');

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Consultations</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Document electronic SOAP clinical encounters, diagnoses, and treatment plans for <strong>${facility.name}</strong>.
          </div>
        </div>
        <div style="display:flex; align-items:center; gap: 10px;">
          <button class="btn btn-primary" onclick="ConsultationsPage.openPatientSelectModal()">
            ${MedoraComponents.getIcon('plus')} New Consultation
          </button>
        </div>
      </div>

      <!-- Tabs Header -->
      <div class="tabs-header">
        <button class="tab-btn ${currentTab === 'all' ? 'active' : ''}" id="cns-tab-all">
          All Consultations <span class="tab-count">${allConsultations.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'scheduled' ? 'active' : ''}" id="cns-tab-scheduled">
          Scheduled <span class="tab-count">${scheduledCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'in-progress' ? 'active' : ''}" id="cns-tab-in-progress">
          In Progress <span class="tab-count">${inProgressCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'completed' ? 'active' : ''}" id="cns-tab-completed">
          Completed <span class="tab-count">${completedCount}</span>
        </button>
      </div>

      <!-- Consultations Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Consultation ID</th>
                <th>Patient Details</th>
                <th>Date & Time</th>
                <th>Consultation Type</th>
                <th>Chief Complaint</th>
                <th>Clinical Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr>
                  <td colspan="7">
                    <div class="empty-state">
                      <div class="empty-state-icon">${MedoraComponents.getIcon('consultations')}</div>
                      <div class="empty-state-title">No Consultations Found</div>
                      <div class="empty-state-desc">No consultation records match the active tab filter.</div>
                    </div>
                  </td>
                </tr>
              ` : filtered.map(c => `
                <tr>
                  <td><strong class="text-mono">${c.id}</strong></td>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(c.patientName, null, 28)}
                      <div>
                        <div class="semibold">${c.patientName}</div>
                        <div class="text-sub">${c.patientId}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="semibold">${c.time}</div>
                    <div class="text-sub">${c.date}</div>
                  </td>
                  <td><span class="tag-chip">${c.type}</span></td>
                  <td class="truncate" style="max-width:240px;" title="${c.chiefComplaint}">
                    ${c.chiefComplaint}
                  </td>
                  <td>${MedoraComponents.renderBadge(c.status)}</td>
                  <td style="text-align:right;">
                    ${c.status === 'Completed' ? `
                      <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('consultations/workspace?id=${c.id}')">
                        View Note
                      </button>
                    ` : (c.status === 'In Progress' ? `
                      <button class="btn btn-mint btn-sm" onclick="MedoraRouter.navigate('consultations/workspace?id=${c.id}')">
                        Resume
                      </button>
                    ` : `
                      <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('consultations/workspace?id=${c.id}')">
                        Start
                      </button>
                    `)}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Attach tab listeners
    const tabAll = container.querySelector('#cns-tab-all');
    const tabSched = container.querySelector('#cns-tab-scheduled');
    const tabProg = container.querySelector('#cns-tab-in-progress');
    const tabComp = container.querySelector('#cns-tab-completed');

    if (tabAll) tabAll.onclick = () => { currentTab = 'all'; renderConsultationsOverview(container); };
    if (tabSched) tabSched.onclick = () => { currentTab = 'scheduled'; renderConsultationsOverview(container); };
    if (tabProg) tabProg.onclick = () => { currentTab = 'in-progress'; renderConsultationsOverview(container); };
    if (tabComp) tabComp.onclick = () => { currentTab = 'completed'; renderConsultationsOverview(container); };
  }

  function openPatientSelectModal() {
    const patients = MedoraStore.getPatients();

    const bodyHtml = `
      <div>
        <p class="text-sub" style="margin-bottom:14px;">Select a registered patient to begin an electronic clinical encounter:</p>
        <div class="form-group">
          <label class="form-label">Patient Record <span class="required">*</span></label>
          <select class="form-control" id="modal-select-cns-patient">
            ${patients.map(p => `
              <option value="${p.id}">${p.name} (${p.id}) — ${p.conditions[0]}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Consultation Setting</label>
          <select class="form-control" id="modal-select-cns-type">
            <option value="In-Person Consultation">In-Person Consultation</option>
            <option value="Video Consultation">Video Consultation (Telemedicine)</option>
            <option value="Walk-in Consultation">Walk-in Consultation</option>
          </select>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Initiate Clinical Consultation',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-start-selected-cns">Open Workspace</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-start-selected-cns').onclick = () => {
          const patientId = overlay.querySelector('#modal-select-cns-patient').value;
          MedoraComponents.closeModal();
          MedoraRouter.navigate(`consultations/workspace?patientId=${patientId}`);
        };
      }
    });
  }

  // =========================================================================
  // 2. DETAILED CONSULTATION WORKSPACE
  // =========================================================================
  function renderConsultationWorkspace(container, params) {
    let consultation = null;
    let patient = null;

    if (params.id) {
      consultation = MedoraStore.getConsultationById(params.id);
      if (consultation) {
        patient = MedoraStore.getPatientById(consultation.patientId);
      }
    }

    if (!patient && params.patientId) {
      patient = MedoraStore.getPatientById(params.patientId);
      // Create new draft consultation
      consultation = {
        id: 'CNS-' + Math.floor(500 + Math.random() * 500),
        patientId: patient ? patient.id : 'P-1000',
        patientName: patient ? patient.name : 'Patient',
        date: new Date().toISOString().split('T')[0],
        time: '10:00 AM',
        type: 'In-Person Consultation',
        chiefComplaint: '',
        symptoms: '',
        duration: '',
        soap: {
          subjective: '',
          objective: patient ? `BP: ${patient.vitals.bp}. HR: ${patient.vitals.hr}. Lungs clear. Heart regular rhythm.` : '',
          assessment: '',
          plan: ''
        },
        status: 'In Progress'
      };
    }

    if (!patient) {
      container.innerHTML = `
        <div class="card" style="margin: 40px auto; max-width: 500px; text-align: center; padding: 32px;">
          <h2>No Patient Selected</h2>
          <p class="text-sub" style="margin: 8px 0 20px 0;">Please select a patient from the Consultations list to open the workspace.</p>
          <button class="btn btn-primary" onclick="MedoraRouter.navigate('consultations')">Back to Consultations</button>
        </div>
      `;
      return;
    }

    const facility = MedoraStore.getActiveFacility();
    const isCompleted = consultation.status === 'Completed';

    container.innerHTML = `
      <!-- Workspace Navigation & Actions -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 16px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${patient.id}')">
          ${MedoraComponents.getIcon('chevronLeft')} Back to Patient Profile
        </button>
        <div style="display:flex; align-items:center; gap: 8px; flex-wrap:wrap;">
          ${MedoraStore.isPrivatePractice && MedoraStore.isPrivatePractice() ? `
            <button class="btn btn-secondary btn-sm" id="btn-cns-refer-hospital" onclick="PatientsPage.openReferToHospitalModal('${patient.id}')">
              ${MedoraComponents.getIcon('send')} Refer to Hospital
            </button>
          ` : (!(MedoraStore.getPatientAdmission && MedoraStore.getPatientAdmission(patient.id)) ? `
            <button class="btn btn-secondary btn-sm" id="btn-cns-recommend-adm" onclick="PatientsPage.openRecommendAdmissionModal('${patient.id}')">
              ${MedoraComponents.getIcon('plus')} Recommend Admission
            </button>
          ` : '')}
          ${!isCompleted ? `
            <button class="btn btn-secondary btn-sm" id="btn-cns-save-draft">
              Save Draft
            </button>
            <button class="btn btn-primary btn-sm" id="btn-cns-complete">
              ${MedoraComponents.getIcon('check')} Complete & Sign Consultation
            </button>
          ` : `
            <span class="badge badge-mint" style="font-size:12px; padding: 4px 10px;">
              ✓ Consultation Finalized & Signed
            </span>
          `}
        </div>
      </div>

      <!-- Patient Header Banner Card -->
      <div class="card" style="margin-bottom: 20px; padding: 16px 20px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap: 14px;">
            ${MedoraComponents.renderAvatar(patient.name, null, 48)}
            <div>
              <div style="display:flex; align-items:center; gap: 8px; flex-wrap:wrap;">
                <h2 style="font-size:17px; margin:0;">${patient.name}</h2>
                <span class="tag-chip">${patient.id}</span>
                <span class="tag-chip" style="font-family:monospace;">${patient.mrn || ('MRN-' + patient.id.replace('P-', ''))}</span>
                <span class="tag-chip">${patient.age}y ${patient.gender}</span>
                <span class="tag-chip">Blood: ${patient.bloodGroup || 'O+'}</span>
                <span class="badge ${patient.flags && patient.flags.includes('High Risk') ? 'badge-critical' : 'badge-neutral'}">
                  ${patient.flags && patient.flags.includes('High Risk') ? 'High Risk' : 'Standard Risk'}
                </span>
                <span class="badge badge-mint">Consent: ${patient.consentStatus || 'Approved'}</span>
              </div>
              <div class="text-sub" style="margin-top:4px;">
                Facility: <strong>${facility.name}</strong> · Encounter ID: <strong class="text-mono">${consultation.id}</strong> · Type: ${consultation.type || 'In-Person Consultation'}
              </div>
              <div style="margin-top:4px; font-size:12px;">
                <strong>Active Diagnoses:</strong> ${(patient.conditions || ['Routine Care']).join(', ')}
              </div>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
            <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:6px 12px; font-size:11.5px; color:#991B1B;">
              <strong>Known Allergies:</strong> ${(patient.allergies && patient.allergies.length > 0) ? patient.allergies.join(', ') : 'No Known Drug Allergies (NKDA)'}
            </div>
            <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${patient.id}&tab=records')" title="Access full patient chart and historical records">
              ${MedoraComponents.getIcon('eye')} View Patient Medical History
            </button>
          </div>
        </div>
      </div>

      <!-- Main Two-Column SOAP Workspace Layout -->
      <div class="consultation-workspace">
        <!-- Left: Clinical Encounter Documentation Form -->
        <div>
          <!-- 1. Chief Complaint & Symptoms -->
          <div class="soap-section">
            <div class="soap-section-header">
              <div style="display:flex; align-items:center;">
                <span class="soap-letter-badge">CC</span>
                <h3 style="font-size:14px; margin:0;">Chief Complaint & Presenting Symptoms</h3>
              </div>
              <span class="text-sub">Duration: <input type="text" id="cns-duration" value="${consultation.duration || '3 days'}" placeholder="e.g., 3 days" style="width:100px; height:26px; font-size:12px; padding:2px 8px; border:1px solid var(--border-color); border-radius:4px;" ${isCompleted ? 'readonly' : ''} /></span>
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">Chief Complaint <span class="required">*</span></label>
              <input type="text" class="form-control" id="cns-chief-complaint" value="${consultation.chiefComplaint || ''}" placeholder="e.g., Elevated blood pressure spikes with exertional headache" ${isCompleted ? 'readonly' : ''} />
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">Present Illness & Subjective Symptoms</label>
              <textarea class="form-control" id="cns-symptoms" rows="2" placeholder="Onset, character, exacerbating factors, prior episodes..." ${isCompleted ? 'readonly' : ''}>${consultation.symptoms || ''}</textarea>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Relevant Medical History & Background</label>
              <textarea class="form-control" id="cns-med-history" rows="2" placeholder="Relevant past medical/surgical history..." ${isCompleted ? 'readonly' : ''}>${consultation.medHistory || (patient.conditions ? 'Chronic Conditions: ' + patient.conditions.join(', ') : '') + (patient.surgicalHistory ? ' | Surgical History: ' + patient.surgicalHistory : '')}</textarea>
            </div>
          </div>

          <!-- 2. Vitals & Physical Examination -->
          <div class="soap-section">
            <div class="soap-section-header">
              <div style="display:flex; align-items:center;">
                <span class="soap-letter-badge">VE</span>
                <h3 style="font-size:14px; margin:0;">Vitals & Physical Examination</h3>
              </div>
              <button class="btn btn-secondary btn-sm" id="btn-quick-vitals" style="padding:2px 8px; font-size:11px;" ${isCompleted ? 'disabled' : ''}>
                ${MedoraComponents.getIcon('plus')} Quick Add Vitals
              </button>
            </div>
            <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:8px; margin-bottom:14px; font-size:12px;">
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">BP</span>
                <div style="font-weight:700; font-size:13px;" id="disp-bp">${patient.vitals.bp || '120/80'}</div>
              </div>
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">Heart Rate</span>
                <div style="font-weight:700; font-size:13px;" id="disp-hr">${patient.vitals.hr || '72 bpm'}</div>
              </div>
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">Temp</span>
                <div style="font-weight:700; font-size:13px;" id="disp-temp">${patient.vitals.temp || '98.6 °F'}</div>
              </div>
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">SpO2</span>
                <div style="font-weight:700; font-size:13px;" id="disp-spo2">${patient.vitals.spo2 || '98%'}</div>
              </div>
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">Glucose</span>
                <div style="font-weight:700; font-size:13px;" id="disp-bg">${patient.vitals.bg || '104 mg/dL'}</div>
              </div>
              <div style="background:#FAFBFB; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light); text-align:center;">
                <span class="text-sub" style="font-size:10px;">BMI</span>
                <div style="font-weight:700; font-size:13px;" id="disp-bmi">${patient.vitals.bmi || '24.2'}</div>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">Physical Examination Findings</label>
              <textarea class="form-control" id="cns-physical-exam" rows="2" placeholder="Cardiovascular, pulmonary, abdominal, extremity, neurological examination findings..." ${isCompleted ? 'readonly' : ''}>${consultation.physicalExam || (consultation.soap ? consultation.soap.objective : '')}</textarea>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Clinical Observations</label>
              <textarea class="form-control" id="cns-observations" rows="2" placeholder="Clinical impressions, ambulation, patient affect, distress level..." ${isCompleted ? 'readonly' : ''}>${consultation.observations || 'Patient alert, oriented x4, no acute respiratory distress.'}</textarea>
            </div>
          </div>

          <!-- 3. Clinical Notes (SOAP + Progress Notes + Attachments) -->
          <div class="soap-section">
            <div class="soap-section-header">
              <div style="display:flex; align-items:center;">
                <span class="soap-letter-badge">CN</span>
                <h3 style="font-size:14px; margin:0;">Clinical Notes & Encounter Documentation</h3>
              </div>
              <div style="display:flex; gap:6px;">
                <button type="button" class="btn btn-secondary btn-sm" id="btn-attach-image" style="padding:2px 8px; font-size:11px;" ${isCompleted ? 'disabled' : ''}>
                  ${MedoraComponents.getIcon('plus')} Attach Image
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-attach-file" style="padding:2px 8px; font-size:11px;" ${isCompleted ? 'disabled' : ''}>
                  ${MedoraComponents.getIcon('plus')} Attach File
                </button>
              </div>
            </div>
            
            <div id="attached-files-container" style="display:flex; gap:8px; margin-bottom:12px; flex-wrap:wrap;"></div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Subjective (S)</label>
                <textarea class="form-control" id="cns-soap-s" rows="3" placeholder="Patient statements, functional changes, symptom timeline..." ${isCompleted ? 'readonly' : ''}>${consultation.soap ? consultation.soap.subjective : ''}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Objective (O)</label>
                <textarea class="form-control" id="cns-soap-o" rows="3" placeholder="Measurable findings, vitals correlation, lab results..." ${isCompleted ? 'readonly' : ''}>${consultation.soap ? consultation.soap.objective : ''}</textarea>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Assessment (A)</label>
                <textarea class="form-control" id="cns-soap-a" rows="3" placeholder="Synthesis of subjective and objective findings, clinical diagnosis..." ${isCompleted ? 'readonly' : ''}>${consultation.soap ? consultation.soap.assessment : ''}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Plan (P)</label>
                <textarea class="form-control" id="cns-soap-p" rows="3" placeholder="Actionable medical and therapeutic intervention plan..." ${isCompleted ? 'readonly' : ''}>${consultation.soap ? consultation.soap.plan : ''}</textarea>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-top:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Progress Notes</label>
                <textarea class="form-control" id="cns-progress-notes" rows="2" placeholder="Clinical progress relative to previous encounter..." ${isCompleted ? 'readonly' : ''}>${consultation.progressNotes || 'Treatment regimen tolerated; continuous monitoring advised.'}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Additional Clinical Notes</label>
                <textarea class="form-control" id="cns-add-notes" rows="2" placeholder="Multidisciplinary notes, patient education, counseling points..." ${isCompleted ? 'readonly' : ''}>${consultation.additionalNotes || ''}</textarea>
              </div>
            </div>
          </div>

          <!-- 4. Diagnosis & ICD Code Selection -->
          <div class="soap-section">
            <div class="soap-section-header">
              <div style="display:flex; align-items:center;">
                <span class="soap-letter-badge">DX</span>
                <h3 style="font-size:14px; margin:0;">Clinical Diagnoses & ICD-10 Classification</h3>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="text-sub">Classification:</span>
                <select class="form-control" id="cns-classification" style="width:auto; height:26px; font-size:11.5px; padding:2px 8px;" ${isCompleted ? 'disabled' : ''}>
                  <option value="Chronic Condition" ${consultation.classification === 'Chronic Condition' ? 'selected' : ''}>Chronic Condition</option>
                  <option value="Acute Encounter" ${consultation.classification === 'Acute Encounter' ? 'selected' : ''}>Acute Encounter</option>
                  <option value="Acute on Chronic Exacerbation" ${consultation.classification === 'Acute on Chronic Exacerbation' ? 'selected' : ''}>Acute on Chronic Exacerbation</option>
                  <option value="Resolving" ${consultation.classification === 'Resolving' ? 'selected' : ''}>Resolving</option>
                </select>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Differential Diagnosis (Manual)</label>
                <textarea class="form-control" id="cns-diff-diagnosis" rows="2" placeholder="e.g., Essential hypertension, Renal artery stenosis, White coat syndrome" ${isCompleted ? 'readonly' : ''}>${consultation.diffDiagnosis || ''}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Final Diagnosis <span class="required">*</span></label>
                <input type="text" class="form-control" id="cns-final-diagnosis" value="${consultation.finalDiagnosis || (consultation.soap ? consultation.soap.assessment : '') || (patient.conditions && patient.conditions[0]) || ''}" placeholder="e.g., Primary Essential Hypertension" ${isCompleted ? 'readonly' : ''} />
              </div>
            </div>

            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">ICD-10 Code Selection & Multi-Diagnosis Index</label>
              <div style="display:flex; gap:8px;">
                <select class="form-control" id="cns-icd-code" style="flex:1;" ${isCompleted ? 'disabled' : ''}>
                  <option value="">Select ICD-10 Code...</option>
                  <option value="I10 — Essential (primary) hypertension">I10 — Essential (primary) hypertension</option>
                  <option value="E11.9 — Type 2 diabetes mellitus without complications">E11.9 — Type 2 diabetes mellitus without complications</option>
                  <option value="I50.9 — Heart failure, unspecified">I50.9 — Heart failure, unspecified</option>
                  <option value="I25.10 — Atherosclerotic heart disease of native coronary artery">I25.10 — Atherosclerotic heart disease</option>
                  <option value="J45.909 — Unspecified asthma, uncomplicated">J45.909 — Unspecified asthma, uncomplicated</option>
                  <option value="E78.5 — Hyperlipidemia, unspecified">E78.5 — Hyperlipidemia, unspecified</option>
                  <option value="N18.3 — Chronic kidney disease, stage 3 (moderate)">N18.3 — Chronic kidney disease, stage 3</option>
                  <option value="M54.5 — Low back pain, unspecified">M54.5 — Low back pain, unspecified</option>
                  <option value="K21.9 — Gastro-esophageal reflux disease without esophagitis">K21.9 — Gastro-esophageal reflux disease</option>
                </select>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-add-diag" style="white-space:nowrap;" ${isCompleted ? 'disabled' : ''}>
                  + Add Diagnosis
                </button>
              </div>
            </div>
            
            <div id="cns-diagnoses-list" style="display:flex; gap:6px; flex-wrap:wrap;">
              ${(patient.conditions || []).map(c => `
                <span class="tag-chip" style="font-size:11.5px; display:inline-flex; align-items:center; gap:6px;">
                  🏷️ ${c}
                </span>
              `).join('')}
            </div>
          </div>

          <!-- 5. Treatment Plan -->
          <div class="soap-section" style="margin-bottom:0;">
            <div class="soap-section-header">
              <div style="display:flex; align-items:center;">
                <span class="soap-letter-badge">TP</span>
                <h3 style="font-size:14px; margin:0;">Treatment Plan & Therapeutic Instructions</h3>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">Treatment Instructions</label>
              <textarea class="form-control" id="cns-treatment-instructions" rows="2" placeholder="Specific patient instructions, dietary sodium restriction, lifestyle guidance..." ${isCompleted ? 'readonly' : ''}>${consultation.treatmentInstructions || (consultation.soap ? consultation.soap.plan : '')}</textarea>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Medication Recommendations</label>
                <textarea class="form-control" id="cns-med-recommendations" rows="2" placeholder="Proposed drug dosage titrations or adjustments..." ${isCompleted ? 'readonly' : ''}>${consultation.medRecommendations || ''}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Diagnostic Recommendations</label>
                <textarea class="form-control" id="cns-diag-recommendations" rows="2" placeholder="Recommended laboratory or imaging surveillance..." ${isCompleted ? 'readonly' : ''}>${consultation.diagRecommendations || ''}</textarea>
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Care Plan Coordination</label>
                <textarea class="form-control" id="cns-care-plan" rows="2" placeholder="Care coordinator actions, multidisciplinary goals..." ${isCompleted ? 'readonly' : ''}>${consultation.carePlan || 'Multidisciplinary care coordination plan maintained.'}</textarea>
              </div>
              <div class="form-group" style="margin-bottom:0;">
                <label class="form-label">Follow-up Instructions</label>
                <textarea class="form-control" id="cns-followup-instructions" rows="2" placeholder="Follow-up timeline, red-flag return precautions..." ${isCompleted ? 'readonly' : ''}>${consultation.followupInstructions || 'Return to clinic in 4 weeks for repeat blood pressure and renal panel review.'}</textarea>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Vitals, Simulated AI Copilot, Fast Order Actions -->
        <div>
          <!-- Compact Recorded Vitals Panel with 12 Editable Inputs & Medical Icons -->
          <div class="card" style="margin-bottom: 16px;">
            <div class="card-header" style="padding-bottom: 10px;">
              <div>
                <div class="card-title" style="display:flex; align-items:center; gap:6px;">
                  ${MedoraComponents.getIcon('activity')} Recorded Vitals
                </div>
                <div style="font-size:11px; color:var(--text-muted); margin-top:2px;">Encounter Vitals & Point-of-Care Inputs</div>
              </div>
              <span class="badge badge-neutral" style="font-size:10px;">Encounter</span>
            </div>
            
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; font-size:11.5px; margin-bottom: 12px;">
              <!-- BP -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  ${MedoraComponents.getIcon('activity')} Blood Pressure
                </label>
                <input type="text" class="form-control" id="cns-vital-bp" value="${patient.vitals.bp || '120/80'}" placeholder="120/80 mmHg" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Heart Rate -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  ❤️ Heart Rate
                </label>
                <input type="text" class="form-control" id="cns-vital-hr" value="${patient.vitals.hr || '72 bpm'}" placeholder="72 bpm" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Pulse Rate -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  💓 Pulse Rate
                </label>
                <input type="text" class="form-control" id="cns-vital-pr" value="${patient.vitals.pulse || patient.vitals.hr || '72 bpm'}" placeholder="72 bpm" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Respiratory Rate -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  🫁 Resp Rate
                </label>
                <input type="text" class="form-control" id="cns-vital-rr" value="${patient.vitals.rr || '16 /min'}" placeholder="16 /min" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Temp -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  🌡️ Temperature
                </label>
                <input type="text" class="form-control" id="cns-vital-temp" value="${patient.vitals.temp || '98.6 °F'}" placeholder="98.6 °F" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- SpO2 -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  💧 SpO2
                </label>
                <input type="text" class="form-control" id="cns-vital-spo2" value="${patient.vitals.spo2 || '98%'}" placeholder="98%" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Weight -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  ⚖️ Weight
                </label>
                <input type="text" class="form-control" id="cns-vital-weight" value="${patient.vitals.weight || '76 kg'}" placeholder="76 kg" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Height -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  📏 Height
                </label>
                <input type="text" class="form-control" id="cns-vital-height" value="${patient.vitals.height || '178 cm'}" placeholder="178 cm" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- BMI (Auto-calculated) -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  📊 BMI (Auto)
                </label>
                <input type="text" class="form-control" id="cns-vital-bmi" value="${patient.vitals.bmi || '24.0'}" readonly style="height:28px; padding:3px 6px; font-size:12px; font-weight:700; background:#EDF2F7; color:var(--text-primary);" />
              </div>

              <!-- Blood Glucose -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  🩸 Blood Glucose
                </label>
                <input type="text" class="form-control" id="cns-vital-bg" value="${patient.vitals.bloodGlucose || patient.vitals.bg || '104 mg/dL'}" placeholder="104 mg/dL" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>

              <!-- Glucose Type -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  🧪 Glucose Type
                </label>
                <select class="form-control" id="cns-vital-bg-type" style="height:28px; padding:2px 6px; font-size:11.5px; font-weight:600;">
                  <option value="Fasting" selected>Fasting</option>
                  <option value="Random">Random</option>
                  <option value="Postprandial">Postprandial</option>
                </select>
              </div>

              <!-- Total Cholesterol -->
              <div style="background:#F8FAFC; padding:6px 8px; border-radius:6px; border:1px solid var(--border-light);">
                <label style="display:flex; align-items:center; gap:4px; font-size:10.5px; font-weight:600; color:var(--text-secondary); margin-bottom:3px;">
                  🧪 Total Cholesterol
                </label>
                <input type="text" class="form-control" id="cns-vital-chol" value="${patient.vitals.cholesterol || '178 mg/dL'}" placeholder="178 mg/dL" style="height:28px; padding:3px 6px; font-size:12px; font-weight:600;" />
              </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px;">
              <button class="btn btn-secondary btn-sm" type="button" style="font-size:11.5px; padding:6px 8px; justify-content:center;" onclick="MedoraActions.openPreviousVitalsModal('${patient.id}')">
                ${MedoraComponents.getIcon('clock')} Review Previous
              </button>
              <button class="btn btn-secondary btn-sm" type="button" style="font-size:11.5px; padding:6px 8px; justify-content:center;" onclick="MedoraActions.openVitalTrendsModal('${patient.id}')">
                ${MedoraComponents.getIcon('activity')} View Trends
              </button>
            </div>
          </div>

          <!-- Clinical AI Copilot Demo Box -->
          <div class="ai-copilot-card">
            <div class="ai-copilot-header">
              <span style="display:flex; align-items:center; gap:6px;">
                ${MedoraComponents.getIcon('sparkles')} Clinical AI Copilot
              </span>
              <span class="tag-chip" style="font-size:10px; background:#E3ECE7;">Physician Review Req.</span>
            </div>
            <p style="font-size:11px; color:var(--text-secondary); margin-bottom:10px;">
              Simulated clinical decision support suggestions based on presenting symptoms and conditions:
            </p>

            <div class="ai-suggestion-item" id="ai-sugg-1">
              <div>
                <strong>ICD-10: I10</strong> — Essential Primary Hypertension
                <div style="font-size:10.5px; color:#555;">Guideline target &lt; 130/80 mmHg</div>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="ConsultationsPage.acceptAiSuggestion('ICD-10 I10 Essential Hypertension', 'ai-sugg-1')">Accept</button>
            </div>

            <div class="ai-suggestion-item" id="ai-sugg-2">
              <div>
                <strong>Requisition BMP</strong> — Assess renal function & electrolytes
                <div style="font-size:10.5px; color:#555;">Surveillance for antihypertensive therapy</div>
              </div>
              <button class="btn btn-secondary btn-sm" onclick="ConsultationsPage.acceptAiSuggestion('Order BMP electrolyte surveillance', 'ai-sugg-2')">Accept</button>
            </div>
          </div>

          <!-- Quick Clinical Actions -->
          <div class="card">
            <div class="card-header">
              <div class="card-title">Quick Clinical Actions</div>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openNewPrescriptionModal('${patient.id}')">
                ${MedoraComponents.getIcon('prescriptions')} New Prescription
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}', 'Laboratory')">
                ${MedoraComponents.getIcon('diagnostic-orders')} Order Lab Test
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openCreateDiagnosticOrderModal('${patient.id}', 'Imaging')">
                ${MedoraComponents.getIcon('diagnostic-orders')} Order Imaging
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openCreateCarePlanModal('${patient.id}')">
                ${MedoraComponents.getIcon('care-management')} Create Care Plan
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openCreateTaskModal('${patient.id}')">
                ${MedoraComponents.getIcon('tasks-referrals')} Create Clinical Task
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openCreateReferralModal('${patient.id}')">
                ${MedoraComponents.getIcon('users')} Refer Patient
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="MedoraActions.openBookAppointmentModal('${patient.id}')">
                ${MedoraComponents.getIcon('appointments')} Schedule Follow-up
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" onclick="PatientsPage.openEscalateModal ? PatientsPage.openEscalateModal('${patient.id}') : MedoraComponents.showToast('Clinical concern escalated.', 'warning')">
                ${MedoraComponents.getIcon('alertTriangle')} Escalate Concern
              </button>
              <button class="btn btn-secondary btn-sm" style="justify-content:flex-start;" id="btn-voice-note">
                ${MedoraComponents.getIcon('mic')} Dictate Voice Note (Demo)
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Consultation Footer Actions -->
      <div class="card" style="margin-top:20px; padding:16px 20px; background:#FAFAFA; border:1px solid var(--border-color); display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
        <button class="btn btn-secondary" onclick="MedoraRouter.navigate('patients?patientId=${patient.id}')">
          Cancel
        </button>
        <div style="display:flex; align-items:center; gap:10px;">
          ${!isCompleted ? `
            <button class="btn btn-secondary" id="btn-footer-save-draft">
              Save Draft
            </button>
            <button class="btn btn-secondary" id="btn-footer-save">
              Save Consultation
            </button>
            <button class="btn btn-primary" id="btn-footer-complete">
              ${MedoraComponents.getIcon('check')} Complete Consultation
            </button>
          ` : `
            <button class="btn btn-primary" onclick="MedoraRouter.navigate('patients?patientId=${patient.id}')">
              Return to Patient Profile
            </button>
          `}
        </div>
      </div>
    `;

    attachWorkspaceListeners(container, consultation, patient);
  }

  function attachWorkspaceListeners(container, consultation, patient) {
    const saveDraftTopBtn = container.querySelector('#btn-cns-save-draft');
    const completeTopBtn = container.querySelector('#btn-cns-complete');
    const saveDraftFooterBtn = container.querySelector('#btn-footer-save-draft');
    const saveFooterBtn = container.querySelector('#btn-footer-save');
    const completeFooterBtn = container.querySelector('#btn-footer-complete');
    const voiceBtn = container.querySelector('#btn-voice-note');
    const addDiagBtn = container.querySelector('#btn-add-diag');
    const attachImgBtn = container.querySelector('#btn-attach-image');
    const attachFileBtn = container.querySelector('#btn-attach-file');
    const quickVitalsBtn = container.querySelector('#btn-quick-vitals');

    function extractFormData(status) {
      const cc = container.querySelector('#cns-chief-complaint') ? container.querySelector('#cns-chief-complaint').value.trim() : '';
      const symptoms = container.querySelector('#cns-symptoms') ? container.querySelector('#cns-symptoms').value.trim() : '';
      const duration = container.querySelector('#cns-duration') ? container.querySelector('#cns-duration').value.trim() : '';
      const medHistory = container.querySelector('#cns-med-history') ? container.querySelector('#cns-med-history').value.trim() : '';
      const physicalExam = container.querySelector('#cns-physical-exam') ? container.querySelector('#cns-physical-exam').value.trim() : '';
      const observations = container.querySelector('#cns-observations') ? container.querySelector('#cns-observations').value.trim() : '';
      const subj = container.querySelector('#cns-soap-s') ? container.querySelector('#cns-soap-s').value.trim() : '';
      const obj = container.querySelector('#cns-soap-o') ? container.querySelector('#cns-soap-o').value.trim() : '';
      const assess = container.querySelector('#cns-soap-a') ? container.querySelector('#cns-soap-a').value.trim() : '';
      const plan = container.querySelector('#cns-soap-p') ? container.querySelector('#cns-soap-p').value.trim() : '';
      const progressNotes = container.querySelector('#cns-progress-notes') ? container.querySelector('#cns-progress-notes').value.trim() : '';
      const addNotes = container.querySelector('#cns-add-notes') ? container.querySelector('#cns-add-notes').value.trim() : '';
      const diffDiag = container.querySelector('#cns-diff-diagnosis') ? container.querySelector('#cns-diff-diagnosis').value.trim() : '';
      const finalDiag = container.querySelector('#cns-final-diagnosis') ? container.querySelector('#cns-final-diagnosis').value.trim() : '';
      const classification = container.querySelector('#cns-classification') ? container.querySelector('#cns-classification').value : 'Chronic Condition';
      const treatmentInstructions = container.querySelector('#cns-treatment-instructions') ? container.querySelector('#cns-treatment-instructions').value.trim() : '';
      const medRecs = container.querySelector('#cns-med-recommendations') ? container.querySelector('#cns-med-recommendations').value.trim() : '';
      const diagRecs = container.querySelector('#cns-diag-recommendations') ? container.querySelector('#cns-diag-recommendations').value.trim() : '';
      const carePlan = container.querySelector('#cns-care-plan') ? container.querySelector('#cns-care-plan').value.trim() : '';
      const followupInstructions = container.querySelector('#cns-followup-instructions') ? container.querySelector('#cns-followup-instructions').value.trim() : '';

      return {
        id: consultation.id,
        patientId: patient.id,
        patientName: patient.name,
        mrn: patient.mrn || ('MRN-' + patient.id.replace('P-', '')),
        date: consultation.date,
        time: consultation.time,
        type: consultation.type || 'In-Person Consultation',
        chiefComplaint: cc,
        symptoms: symptoms,
        duration: duration,
        medHistory: medHistory,
        physicalExam: physicalExam,
        observations: observations,
        soap: {
          subjective: subj,
          objective: obj || physicalExam,
          assessment: assess || finalDiag,
          plan: plan || treatmentInstructions
        },
        progressNotes: progressNotes,
        additionalNotes: addNotes,
        diffDiagnosis: diffDiag,
        finalDiagnosis: finalDiag,
        classification: classification,
        treatmentInstructions: treatmentInstructions,
        medRecommendations: medRecs,
        diagRecommendations: diagRecs,
        carePlan: carePlan,
        followupInstructions: followupInstructions,
        status: status
      };
    }

    function handleSave(status, navigateOnComplete) {
      const data = extractFormData(status);
      if (status === 'Completed' && !data.chiefComplaint) {
        MedoraComponents.showToast('Please specify the Chief Complaint before completing.', 'warning');
        return false;
      }

      // Persist recorded encounter vitals to patient clinical record
      const vitalsObj = {
        temp: container.querySelector('#cns-vital-temp') ? container.querySelector('#cns-vital-temp').value.trim() : (patient.vitals && patient.vitals.temp),
        bp: container.querySelector('#cns-vital-bp') ? container.querySelector('#cns-vital-bp').value.trim() : (patient.vitals && patient.vitals.bp),
        pulse: container.querySelector('#cns-vital-pr') ? container.querySelector('#cns-vital-pr').value.trim() : (patient.vitals && (patient.vitals.pulse || patient.vitals.hr)),
        hr: container.querySelector('#cns-vital-hr') ? container.querySelector('#cns-vital-hr').value.trim() : (patient.vitals && patient.vitals.hr),
        rr: container.querySelector('#cns-vital-rr') ? container.querySelector('#cns-vital-rr').value.trim() : (patient.vitals && patient.vitals.rr),
        spo2: container.querySelector('#cns-vital-spo2') ? container.querySelector('#cns-vital-spo2').value.trim() : (patient.vitals && patient.vitals.spo2),
        weight: container.querySelector('#cns-vital-weight') ? container.querySelector('#cns-vital-weight').value.trim() : (patient.vitals && patient.vitals.weight),
        height: container.querySelector('#cns-vital-height') ? container.querySelector('#cns-vital-height').value.trim() : (patient.vitals && patient.vitals.height),
        glucose: container.querySelector('#cns-vital-bg') ? container.querySelector('#cns-vital-bg').value.trim() : (patient.vitals && (patient.vitals.bloodGlucose || patient.vitals.bg)),
        glucoseType: container.querySelector('#cns-vital-bg-type') ? container.querySelector('#cns-vital-bg-type').value : 'Fasting',
        cholesterol: container.querySelector('#cns-vital-chol') ? container.querySelector('#cns-vital-chol').value.trim() : (patient.vitals && patient.vitals.cholesterol)
      };
      if (MedoraStore.savePatientVitals) {
        MedoraStore.savePatientVitals(patient.id, vitalsObj);
      }

      MedoraStore.updateConsultation(data) || MedoraStore.addConsultation(data);
      hasUnsavedNotes = false;
      if (status === 'Completed') {
        const apts = MedoraStore.getAppointments().filter(a => a.patientId === patient.id && a.status !== 'Cancelled');
        if (apts.length > 0 && apts[0].status !== 'Completed') {
          MedoraStore.updateAppointmentStatus(apts[0].id, 'Completed');
        }
        MedoraComponents.showToast(`Consultation for ${patient.name} completed and signed.`, 'success');
        if (navigateOnComplete) {
          MedoraRouter.navigate(`patients?patientId=${patient.id}&tab=consultations`);
        }
      } else if (status === 'Draft') {
        MedoraComponents.showToast('Consultation draft saved successfully.', 'info');
      } else {
        MedoraComponents.showToast('Consultation progress saved.', 'success');
      }
      return true;
    }

    // Attach live BMI calculation listener
    const weightInput = container.querySelector('#cns-vital-weight');
    const heightInput = container.querySelector('#cns-vital-height');
    const bmiInput = container.querySelector('#cns-vital-bmi');
    function updateLiveBmi() {
      if (!weightInput || !heightInput || !bmiInput) return;
      const wVal = parseFloat(weightInput.value);
      const hVal = parseFloat(heightInput.value);
      if (!isNaN(wVal) && !isNaN(hVal) && hVal > 0) {
        const hMeters = hVal > 3 ? hVal / 100 : hVal;
        bmiInput.value = (wVal / (hMeters * hMeters)).toFixed(1);
      }
    }
    if (weightInput) weightInput.addEventListener('input', updateLiveBmi);
    if (heightInput) heightInput.addEventListener('input', updateLiveBmi);

    container.querySelectorAll('input, textarea, select').forEach(el => {
      if (el.id && el.id.startsWith('cns-')) {
        el.addEventListener('input', () => { hasUnsavedNotes = true; });
        el.addEventListener('change', () => { hasUnsavedNotes = true; });
      }
    });

    if (saveDraftTopBtn) saveDraftTopBtn.onclick = () => handleSave('Draft', false);
    if (saveDraftFooterBtn) saveDraftFooterBtn.onclick = () => handleSave('Draft', false);
    if (saveFooterBtn) saveFooterBtn.onclick = () => handleSave('In Progress', false);

    if (completeTopBtn) completeTopBtn.onclick = () => handleSave('Completed', true);
    if (completeFooterBtn) completeFooterBtn.onclick = () => handleSave('Completed', true);

    if (addDiagBtn) {
      addDiagBtn.onclick = () => {
        const icdSelect = container.querySelector('#cns-icd-code');
        const selectedVal = icdSelect ? icdSelect.value : '';
        if (selectedVal) {
          const list = container.querySelector('#cns-diagnoses-list');
          if (list) {
            const chip = document.createElement('span');
            chip.className = 'tag-chip';
            chip.style.cssText = 'font-size:11.5px; display:inline-flex; align-items:center; gap:6px;';
            chip.innerHTML = `🏷️ ${selectedVal}`;
            list.appendChild(chip);
          }
          const finalDiagInput = container.querySelector('#cns-final-diagnosis');
          if (finalDiagInput && !finalDiagInput.value) {
            finalDiagInput.value = selectedVal.split('—')[1] ? selectedVal.split('—')[1].trim() : selectedVal;
          }
          MedoraComponents.showToast(`Diagnosis "${selectedVal}" added to encounter index.`, 'success');
        } else {
          MedoraComponents.showToast('Please select an ICD-10 diagnosis first.', 'warning');
        }
      };
    }

    if (attachImgBtn) {
      attachImgBtn.onclick = () => {
        const containerFiles = container.querySelector('#attached-files-container');
        if (containerFiles) {
          const chip = document.createElement('span');
          chip.className = 'badge badge-neutral';
          chip.style.cssText = 'padding:4px 8px; font-size:11px; display:inline-flex; align-items:center; gap:4px;';
          chip.innerHTML = `📷 Clinical_Photo_${Date.now().toString().slice(-4)}.jpg`;
          containerFiles.appendChild(chip);
        }
        MedoraComponents.showToast('Clinical image attached to encounter note.', 'success');
      };
    }

    if (attachFileBtn) {
      attachFileBtn.onclick = () => {
        const containerFiles = container.querySelector('#attached-files-container');
        if (containerFiles) {
          const chip = document.createElement('span');
          chip.className = 'badge badge-neutral';
          chip.style.cssText = 'padding:4px 8px; font-size:11px; display:inline-flex; align-items:center; gap:4px;';
          chip.innerHTML = `📄 Lab_Slip_Att_${Date.now().toString().slice(-4)}.pdf`;
          containerFiles.appendChild(chip);
        }
        MedoraComponents.showToast('Diagnostic document attached to encounter.', 'success');
      };
    }

    if (quickVitalsBtn) {
      quickVitalsBtn.onclick = () => {
        const curBp = patient.vitals.bp || '120/80';
        const curHr = patient.vitals.hr || '72';
        const newBp = prompt('Enter Current Blood Pressure (mmHg):', curBp);
        if (newBp && newBp.trim()) {
          const newHr = prompt('Enter Heart Rate (bpm):', curHr);
          patient.vitals.bp = newBp.trim();
          if (newHr && newHr.trim()) patient.vitals.hr = newHr.trim();
          const dispBp = container.querySelector('#disp-bp');
          const dispHr = container.querySelector('#disp-hr');
          if (dispBp) dispBp.textContent = patient.vitals.bp;
          if (dispHr) dispHr.textContent = patient.vitals.hr;
          MedoraComponents.showToast('Encounter vitals updated.', 'success');
        }
      };
    }

    if (voiceBtn) {
      voiceBtn.onclick = () => {
        MedoraComponents.showToast('Simulated Voice Dictation: "Patient reports improved exercise tolerance with no nocturnal orthopnea." appended to Subjective.', 'success');
        const subjArea = container.querySelector('#cns-soap-s');
        if (subjArea) {
          subjArea.value += (subjArea.value ? '\n' : '') + 'Dictated Note: Patient reports improved exercise tolerance with no nocturnal orthopnea.';
        }
      };
    }
  }

  function acceptAiSuggestion(suggestionText, elementId) {
    const el = document.getElementById(elementId);
    if (el) {
      el.style.opacity = '0.5';
      el.innerHTML = `<span style="color:var(--mint-text); font-weight:600;">✓ Accepted: ${suggestionText}</span>`;
    }
    const assessmentArea = document.getElementById('cns-soap-a');
    if (assessmentArea) {
      assessmentArea.value += (assessmentArea.value ? '\n' : '') + `Clinical AI Accepted: ${suggestionText}`;
    }
    MedoraComponents.showToast(`Suggestion added to Clinical Assessment.`, 'success');
  }

  return {
    render,
    openPatientSelectModal,
    acceptAiSuggestion,
    hasUnsavedChanges: () => hasUnsavedNotes,
    clearDirtyState: () => { hasUnsavedNotes = false; }
  };
})();
