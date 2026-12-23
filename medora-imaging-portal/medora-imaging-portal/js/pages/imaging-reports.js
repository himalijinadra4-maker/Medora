/**
 * MEDORA IMAGING PORTAL — IMAGING & REPORTS OPERATIONAL WORKSPACE
 * Combines Examination Workspace (scan start gated by Patient Verification, notes,
 * imaging file upload, image preview & zoom, prototype DICOM label) and
 * Read-only Radiologist coordination and report tracking.
 */

window.ImagingReportsPage = (function() {
  'use strict';

  let activeTab = 'awaiting';
  let zoomLevel = 1;

  function render(container, params = {}) {
    if (params.tab) activeTab = params.tab;
    if (params.coordination || params.mode === 'report') return ImagingWorkflow.renderCoordination(container, params);
    if (params.studyId) return renderExaminationWorkspace(container, params.studyId);

    const studies = ImagingWorkflow.visibleStudies();
    const esc = MedoraComponents.escapeHtml;

    let filtered = studies;
    if (activeTab === 'awaiting') filtered = studies.filter(s => s.studyStatus === 'Awaiting Scan');
    else if (activeTab === 'in-progress') filtered = studies.filter(s => s.studyStatus === 'In Progress');
    else if (activeTab === 'completed') filtered = studies.filter(s => s.studyStatus === 'Completed Scan');


    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Scan Management</h1>
          <p class="page-subtitle">Examination execution, image acquisition, and PACS transfer.</p>
        </div>
      </div>

      <div class="tabs-header">
        <button type="button" class="tab-btn ${activeTab === 'awaiting' ? 'active' : ''}" data-irtab="awaiting">
          Awaiting Scan <span class="tab-count">${studies.filter(s => s.studyStatus === 'Awaiting Scan').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'in-progress' ? 'active' : ''}" data-irtab="in-progress">
          In Progress <span class="tab-count">${studies.filter(s => s.studyStatus === 'In Progress').length}</span>
        </button>
        <button type="button" class="tab-btn ${activeTab === 'completed' ? 'active' : ''}" data-irtab="completed">
          Completed Scans <span class="tab-count">${studies.filter(s => s.studyStatus === 'Completed Scan').length}</span>
        </button>
      </div>

      <div class="card" style="padding:0; overflow:hidden;">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Study ID</th>
                <th>Order ID</th>
                <th>Patient Name</th>
                <th>Examination</th>
                <th>Modality</th>
                <th>Assigned Technician</th>
                <th>Assigned Radiologist</th>
                <th>Examination Date</th>
                <th>Report Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="10" style="text-align:center; padding:32px; color:var(--text-secondary);">No imaging studies in this stage.</td></tr>
              ` : filtered.map(s => {
                const stateRef = MedoraStore.getState();
                const ord = (stateRef.imagingOrders || []).find(o => o.id === s.orderId) || {};
                const apt = stateRef.appointments.find(a => a.orderId === s.orderId && ['Checked-In', 'Verified', 'Examination In Progress'].includes(a.status)) ||
                  stateRef.appointments.find(a => a.id === ord.appointmentId && a.status !== 'Cancelled');
                let actionButtons = '';
                if (activeTab === 'awaiting') {
                  actionButtons = ImagingWorkflow.examinationAction(apt) || (apt
                    ? `<button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation?aptId=${apt.id}')">View Appointment</button>`
                    : `<button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('check-in-preparation')">Open Appointments</button>`);
                } else if (activeTab === 'in-progress') {
                  actionButtons = ImagingWorkflow.examinationAction(apt) || `<button type="button" class="btn btn-primary btn-sm" onclick="ImagingReportsPage.openStudyWorkspace('${s.id}', 'exam')">Resume Examination</button>`;
                } else if (activeTab === 'completed') {
                  actionButtons = `<button type="button" class="btn btn-secondary btn-sm" onclick="ImagingReportsPage.openStudyWorkspace('${s.id}', 'exam')">View Examination</button>`;
                }

                return `
                <tr>
                  <td class="text-mono semibold">${esc(s.id)}</td>
                  <td class="text-mono">${esc(s.orderId)}</td>
                  <td>${MedoraComponents.renderPatientNameLink(s.patientName, s.patientId)}</td>
                  <td>${esc(s.examination)}</td>
                  <td><span class="tag-chip">${esc(s.modality)}</span></td>
                  <td>${esc(s.technician)}</td>
                  <td>
                    <div>${esc(s.radiologist)}</div>
                    ${ord.orderingDoctor ? `<div class="text-sub" style="font-size:10.5px;">Ref: ${esc(ord.orderingDoctor)}</div>` : ''}
                  </td>
                  <td>${esc(s.examDate)}</td>
                  <td>
                    <div>${MedoraComponents.renderBadge(s.reportStatus === 'Not Started' ? s.studyStatus : s.reportStatus)}</div>
                    ${s.reportStatus === 'Verified Report' ? `<div class="text-sub" style="font-size:10.5px; margin-top:2px;">${esc(s.releaseStatus || 'Pending Release')}</div>` : ''}
                  </td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      ${actionButtons}
                    </div>
                  </td>
                </tr>
              `; }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-irtab]').forEach(btn => {
      btn.onclick = () => {
        activeTab = btn.getAttribute('data-irtab');
        render(container);
      };
    });
  }

  function renderExaminationWorkspace(container, studyId) {
    const state = MedoraStore.getState();
    const study = ImagingWorkflow.visibleStudies().find(s => s.id === studyId);
    if (!study) {
      render(container, { tab: 'awaiting' });
      return;
    }

    const order = state.imagingOrders.find(o => o.id === study.orderId) || {};
    const localToday = MedoraData.getRelDate ? MedoraData.getRelDate(0) : MedoraData.today;
    const apt = (state.appointments || []).find(a => a.orderId === study.orderId && a.status === 'Examination In Progress') ||
                (state.appointments || []).find(a => a.orderId === study.orderId && a.date === localToday && a.status !== 'Cancelled') ||
                (state.appointments || []).find(a => a.orderId === study.orderId && a.status !== 'Cancelled') ||
                null;
    const patient = state.patients.find(p => p.id === study.patientId) || {};
    const verif = state.verifications[study.orderId];
    const consent = MedoraStore.getPatientConsentState(study.patientId);
    const isVerified = verif && verif.status === 'Verified' && consent.isAuthorized;
    const esc = MedoraComponents.escapeHtml;
    const ic = MedoraComponents.getIcon;
    const canView = consent.isAuthorized;
    const activeFile = canView && study.files && study.files[0];

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="ImagingReportsPage.backToList()">
          ${ic('chevronLeft')} Back to Scan Management
        </button>
        <div style="display:flex; gap:8px;">
          ${study.studyStatus === 'Completed Scan' && canView ? `<button class="btn btn-secondary btn-sm" onclick="ImagingWorkflow.openTransfer('${study.id}')">Image Quality &amp; PACS</button>` : ''}
          <button type="button" class="btn btn-secondary btn-sm" onclick="ImagingReportsPage.openStudyWorkspace('${study.id}', 'report')">
            View Report Status &rarr;
          </button>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <h1 style="font-size:20px; margin:0;">Examination Workspace — ${esc(study.examination)}</h1>
              <span class="text-mono tag-chip">${esc(study.id)}</span>
              ${MedoraComponents.renderBadge(study.studyStatus)}
            </div>
            <div class="text-sub" style="margin-top:4px;">
              Patient: ${MedoraComponents.renderPatientNameLink(study.patientName, study.patientId)} (${esc(study.mrn)}) · Order: <span class="text-mono">${esc(study.orderId)}</span>${apt ? ` · Appointment: <span class="text-mono">${esc(apt.id)}</span>` : ''} · Room: <strong>${esc(study.room)}</strong> · Technician: <strong>${esc(study.technician)}</strong>${apt && apt.examStartTime ? ` · Started: <strong>${esc(apt.examStartTime)}</strong>` : ''}
            </div>
          </div>
          <div style="display:flex; gap:8px;">
            ${study.studyStatus === 'Awaiting Scan' && apt && ImagingWorkflow.canStartExamination(apt) ? `
              <button type="button" class="btn btn-primary" id="btn-start-exam">${ic('check')} Start Examination</button>
            ` : ''}
            ${study.studyStatus === 'In Progress' ? `
              <button type="button" class="btn btn-mint" id="btn-complete-exam">${ic('check')} Complete Examination</button>
            ` : ''}
          </div>
        </div>
      </div>

      ${!isVerified ? `
        <div class="masked-data-notice" style="margin-bottom:18px; background:var(--critical-bg); border-color:#FECACA; color:var(--critical-text);">
          <span><strong>Verification Gate Active:</strong> Patient identity, doctor order, consent (${esc(consent.status)}), and exam preparation checklist must be verified before starting routine scan.</span>
          <button type="button" class="btn btn-secondary btn-sm" onclick="PatientsPage.openVerifyOrder('${study.orderId}')">Complete Verification</button>
        </div>
      ` : ''}

      <div class="imaging-workspace-grid">
        <!-- Left: Image Upload + Prototype DICOM/Image Preview with Zoom -->
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ic('imaging-reports')} Imaging Acquisition & File Upload</div>
            <div>
              <input type="file" id="exam-file-upload" accept="image/*,.dcm,.pdf" style="display:none;" />
              <button type="button" class="btn btn-secondary btn-sm" id="btn-upload-scan">${ic('upload')} Upload Imaging Files</button>
            </div>
          </div>

          <div class="dicom-prototype-viewport" style="margin-bottom:16px;">
            <div class="dicom-viewport-toolbar">
              <span><strong>[PROTOTYPE DICOM / IMAGE VIEWER]</strong> ${activeFile ? esc(activeFile.name) : 'No file selected'}</span>
              <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="btn btn-secondary btn-sm" style="height:24px; padding:0 8px;" id="btn-zoom-out">${ic('zoomOut')}</button>
                <span class="text-mono" id="zoom-pct-label">${Math.round(zoomLevel * 100)}%</span>
                <button type="button" class="btn btn-secondary btn-sm" style="height:24px; padding:0 8px;" id="btn-zoom-in">${ic('zoomIn')}</button>
                <button type="button" class="btn btn-secondary btn-sm" style="height:24px; padding:0 8px;" id="btn-zoom-reset">Reset</button>
              </div>
            </div>
            <div class="dicom-viewport-canvas">
              ${activeFile && activeFile.previewUrl ? `
                <img id="dicom-preview-img" src="${activeFile.previewUrl}" alt="${esc(activeFile.name)}" style="max-width:100%; transform:scale(${zoomLevel}); transform-origin:center; transition:transform 0.15s ease; border-radius:4px;" />
              ` : `
                <div style="text-align:center; color:#94A3B8; padding:40px 20px;">
                  <div>No imaging files uploaded yet for ${esc(study.id)}.</div>
                  <div style="font-size:11px; margin-top:4px;">Use "Upload Imaging Files" above to attach PNG/JPEG/DICOM prototype files.</div>
                </div>
              `}
            </div>
          </div>

          <h4 style="font-size:13px; margin-bottom:8px;">Uploaded Imaging Files (${(canView ? study.files || [] : []).length})</h4>
          ${(study.files || []).length === 0 ? `<div class="text-sub">No files attached yet.</div>` : `
            <table class="table">
              <thead><tr><th>Filename</th><th>File Type</th><th>Upload Date</th><th>Uploaded By</th></tr></thead>
              <tbody>
                ${study.files.map(f => `
                  <tr>
                    <td class="text-mono semibold" style="font-size:12px;">${esc(f.name)}</td>
                    <td><span class="tag-chip">${esc(f.fileType)}</span></td>
                    <td style="font-size:11.5px;">${esc(f.uploadDate)}</td>
                    <td style="font-size:11.5px;">${esc(f.uploadedBy)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `}
        </div>

        <!-- Right: Summary, Verification Checklist & Examination Notes -->
        <div style="display:flex; flex-direction:column; gap:16px;">
          <div class="card">
            <div class="card-header"><div class="card-title">${ic('user')} Patient &amp; Order Summary</div></div>
            <div style="font-size:12.5px; line-height:1.7;">
              <div><strong>Patient:</strong> ${MedoraComponents.renderPatientNameLink(patient.name || study.patientName, patient.id || study.patientId)} (${esc(MedoraComponents.formatPatientAgeDob(patient))} · ${esc(patient.gender || 'Unknown')})</div>
              <div>${MedoraComponents.renderPatientIdsBadgeLine(patient)}</div>
              <div><strong>Encounter:</strong> ${MedoraComponents.renderBadge((order.encounterType || study.encounterType) === 'IPD' ? 'Inpatient — IPD' : 'Outpatient — OPD')} ${order.admissionId ? `<span class="text-mono">${esc(order.admissionId)}</span>` : (order.encounterId ? `<span class="text-mono">${esc(order.encounterId)}</span>` : '')}</div>
              <div><strong>Ordering Doctor:</strong> ${esc(order.orderingDoctor || '—')}</div>
              <div><strong>Clinical Indication:</strong> ${esc(canView ? order.clinicalIndication || '—' : 'Masked under consent')}</div>
              <div><strong>Contrast:</strong> ${esc(order.contrastRequired || 'None')}</div>
              <div><strong>Verification Checklist Status:</strong> ${MedoraComponents.renderBadge(isVerified ? 'Verified' : 'Pending Verification')}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header"><div class="card-title">${ic('fileText')} Examination Notes</div></div>
            <div class="form-group">
              <label class="form-label">Technologist Acquisition Notes</label>
              <textarea class="form-control" id="exam-notes-input" rows="5" placeholder="Record patient tolerance, contrast flow rate, views acquired, or positioning adjustments...">${esc(canView ? study.examNotes || '' : '')}</textarea>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-save-exam-notes">Record Examination Notes</button>
          </div>
        </div>
      </div>
    `;

    if (canView) attachExamListeners(container, study, isVerified);
    else container.querySelectorAll('#btn-start-exam, #btn-complete-exam, #btn-upload-scan, #btn-save-exam-notes').forEach(button => button.disabled = true);
  }

  function attachExamListeners(container, study, isVerified) {
    const startBtn = container.querySelector('#btn-start-exam');
    if (startBtn) {
      startBtn.onclick = () => {
        if (!isVerified) {
          MedoraComponents.showToast('Routine examination blocked: Complete Patient Verification & Consent checks first.', 'error', 4200);
          return;
        }
        const appointment = MedoraStore.getState().appointments.find(a => a.orderId === study.orderId && a.status === 'Verified');
        if (appointment) AppointmentsPage.startExamination(appointment.id);
        else MedoraComponents.showToast('A verified check-in is required.', 'warning');
      };
    }

    const completeBtn = container.querySelector('#btn-complete-exam');
    if (completeBtn) {
      completeBtn.onclick = () => {
        const appointment = MedoraStore.getState().appointments.find(a => a.orderId === study.orderId && a.status === 'Examination In Progress');
        if (appointment) AppointmentsPage.openCompleteExamModal(appointment.id);
        else MedoraComponents.showToast('Open the active examination appointment to complete this scan.', 'warning');
      };
    }

    const saveNotesBtn = container.querySelector('#btn-save-exam-notes');
    if (saveNotesBtn) {
      saveNotesBtn.onclick = () => {
        study.examNotes = container.querySelector('#exam-notes-input').value;
        MedoraStore.saveState();
        MedoraComponents.showToast('Examination notes recorded.', 'success');
      };
    }

    const uploadBtn = container.querySelector('#btn-upload-scan');
    const fileInput = container.querySelector('#exam-file-upload');
    if (uploadBtn && fileInput) {
      uploadBtn.onclick = () => fileInput.click();
      fileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const staff = MedoraStore.getStaffProfile();
        const addFile = (previewUrl) => {
          if (!MedoraStore.isAuthenticated() || !ImagingWorkflow.visibleStudies().includes(study) ||
            !MedoraStore.getPatientConsentState(study.patientId).isAuthorized || ImagingWorkflow.transferStatus(study) === 'Transferred') {
            return MedoraComponents.showToast('Image acquisition is closed for this study.', 'warning');
          }
          study.files = study.files || [];
          study.files.unshift({
            id: 'FIL-' + crypto.randomUUID(),
            name: file.name,
            fileType: file.type || (file.name.endsWith('.dcm') ? 'DICOM (Prototype)' : 'Uploaded Document'),
            uploadDate: MedoraStore.nowTimeStr(),
            uploadedBy: `${staff.name} (${staff.staffId})`,
            previewUrl
          });
          MedoraStore.addAuditLog({
            category: 'Image Upload History',
            activity: 'Imaging File Uploaded',
            recordId: study.id,
            module: 'Imaging & Reports',
            details: `Uploaded ${file.name} for ${study.patientName}.`
          });
          MedoraStore.saveState();
          MedoraComponents.showToast(`Uploaded ${file.name} to study ${study.id}.`, 'success');
          renderExaminationWorkspace(container, study.id);
        };
        if (file.type && file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = ev => addFile(ev.target.result);
          reader.readAsDataURL(file);
        } else {
          addFile('');
        }
      };
    }

    const updateZoom = (val) => {
      zoomLevel = Math.max(0.5, Math.min(2.5, val));
      const img = container.querySelector('#dicom-preview-img');
      const lbl = container.querySelector('#zoom-pct-label');
      if (img) img.style.transform = `scale(${zoomLevel})`;
      if (lbl) lbl.textContent = `${Math.round(zoomLevel * 100)}%`;
    };
    const zin = container.querySelector('#btn-zoom-in');
    const zout = container.querySelector('#btn-zoom-out');
    const zres = container.querySelector('#btn-zoom-reset');
    if (zin) zin.onclick = () => updateZoom(zoomLevel + 0.25);
    if (zout) zout.onclick = () => updateZoom(zoomLevel - 0.25);
    if (zres) zres.onclick = () => updateZoom(1);
  }

  function openStudyWorkspace(studyId, mode = 'exam') {
    const route = mode === 'report' ? 'radiologist-coordination' : 'scan-management';
    MedoraRouter.navigate(route + '?studyId=' + encodeURIComponent(studyId));
  }

  function backToList() {
    MedoraRouter.navigate('scan-management');
  }

  return { render, openStudyWorkspace, backToList };
})();
