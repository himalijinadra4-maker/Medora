/**
 * MEDORA DOCTOR PORTAL — CLINICAL ACTIONS & MODAL WORKFLOWS
 * Centralized handlers for creating and modifying clinical records.
 */

window.MedoraActions = (function() {
  'use strict';

  // =========================================================================
  // 1. APPOINTMENTS ACTIONS
  // =========================================================================
  function openBookAppointmentModal(preselectedPatientId = null) {
    const patients = MedoraStore.getPatients();
    const today = new Date().toISOString().split('T')[0];

    const bodyHtml = `
      <form id="book-appointment-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="apt-patient-id" required>
            <option value="">-- Choose Patient --</option>
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === preselectedPatientId ? 'selected' : ''}>
                ${p.name} (${p.id}) — ${p.conditions[0]}
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Appointment Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="apt-date" value="${today}" min="${today}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Appointment Time <span class="required">*</span></label>
            <select class="form-control" id="apt-time" required>
              <option value="09:00 AM">09:00 AM</option>
              <option value="09:45 AM">09:45 AM</option>
              <option value="10:30 AM">10:30 AM</option>
              <option value="11:15 AM">11:15 AM</option>
              <option value="01:30 PM">01:30 PM</option>
              <option value="02:15 PM">02:15 PM</option>
              <option value="03:00 PM">03:00 PM</option>
              <option value="04:00 PM">04:00 PM</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Consultation Type <span class="required">*</span></label>
          <select class="form-control" id="apt-type" required>
            <option value="In-Person Consultation">In-Person Consultation</option>
            <option value="Video Consultation">Video Consultation (Telemedicine)</option>
            <option value="Follow-up Consultation">Follow-up Consultation</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Reason for Visit / Chief Complaint <span class="required">*</span></label>
          <input type="text" class="form-control" id="apt-reason" placeholder="e.g. Hypertension review, lab follow-up, symptom check" required />
        </div>

        <div class="form-group">
          <label class="form-label">Additional Instructions / Clinical Notes</label>
          <textarea class="form-control" id="apt-notes" rows="2" placeholder="Fasting instructions, Bring medication bottles..."></textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Book Patient Consultation Appointment',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-booking">Book Appointment</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#book-appointment-form');
        const submitBtn = overlay.querySelector('#btn-submit-booking');

        submitBtn.onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#apt-patient-id').value;
          const patient = MedoraStore.getPatientById(patientId);
          const date = overlay.querySelector('#apt-date').value;
          const time = overlay.querySelector('#apt-time').value;
          const type = overlay.querySelector('#apt-type').value;
          const reason = overlay.querySelector('#apt-reason').value;

          // Conflict check demonstration
          const existing = MedoraStore.getAppointments().find(a => a.date === date && a.time === time);
          if (existing) {
            MedoraComponents.showToast(`Warning: Time slot ${time} on ${date} conflicts with ${existing.patientName}. Slot booked as priority double-booked.`, 'warning');
          }

          MedoraStore.addAppointment({
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            date: date,
            time: time,
            type: type,
            reason: reason,
            checkInStatus: 'Scheduled',
            consultationStatus: 'Scheduled'
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Appointment successfully confirmed for ${patient.name}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openAddWalkInModal() {
    const patients = MedoraStore.getPatients();
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const bodyHtml = `
      <form id="walkin-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="walkin-patient-id" required>
            <option value="">-- Choose Walk-in Patient --</option>
            ${patients.map(p => `
              <option value="${p.id}">${p.name} (${p.id}) — ${p.conditions[0]}</option>
            `).join('')}
          </select>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Arrival Time</label>
            <input type="text" class="form-control" id="walkin-time" value="${timeStr}" readonly />
          </div>
          <div class="form-group">
            <label class="form-label">Triage Priority <span class="required">*</span></label>
            <select class="form-control" id="walkin-priority" required>
              <option value="Urgent">Urgent - Triage Level 2</option>
              <option value="Moderate" selected>Moderate - Triage Level 3</option>
              <option value="Routine">Non-urgent - Triage Level 4</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Chief Complaint / Triage Presentation <span class="required">*</span></label>
          <input type="text" class="form-control" id="walkin-reason" placeholder="e.g. Acute chest discomfort, acute wheezing, laceration" required />
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Register Walk-in Patient Consultation',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-walkin">Register Walk-in</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#walkin-form');
        const submitBtn = overlay.querySelector('#btn-submit-walkin');

        submitBtn.onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#walkin-patient-id').value;
          const patient = MedoraStore.getPatientById(patientId);
          const reason = overlay.querySelector('#walkin-reason').value;

          MedoraStore.addAppointment({
            patientId: patientId,
            patientName: patient ? patient.name : 'Walk-in Patient',
            date: new Date().toISOString().split('T')[0],
            time: timeStr,
            type: 'Walk-in Consultation',
            reason: reason,
            checkInStatus: 'Checked-In',
            consultationStatus: 'Scheduled',
            room: 'Triage Room 1'
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Walk-in registered. Patient checked into Triage Room 1.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openRescheduleModal(aptId) {
    const apt = MedoraStore.getAppointments().find(a => a.id === aptId);
    if (!apt) return;

    const bodyHtml = `
      <form id="reschedule-form">
        <p style="margin-bottom:14px; font-size:13px; color:var(--text-secondary);">
          Rescheduling consultation for <strong>${apt.patientName}</strong> (${apt.type}).
        </p>
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">New Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="reschedule-date" value="${apt.date}" required />
          </div>
          <div class="form-group">
            <label class="form-label">New Time Slot <span class="required">*</span></label>
            <select class="form-control" id="reschedule-time" required>
              <option value="09:00 AM">09:00 AM</option>
              <option value="10:00 AM">10:00 AM</option>
              <option value="11:30 AM">11:30 AM</option>
              <option value="01:15 PM">01:15 PM</option>
              <option value="02:30 PM">02:30 PM</option>
              <option value="03:45 PM">03:45 PM</option>
            </select>
          </div>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Reschedule Patient Appointment',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-reschedule">Update Schedule</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-submit-reschedule').onclick = () => {
          const newDate = overlay.querySelector('#reschedule-date').value;
          const newTime = overlay.querySelector('#reschedule-time').value;
          MedoraStore.rescheduleAppointment(aptId, newDate, newTime);
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Appointment rescheduled to ${newDate} at ${newTime}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function confirmCancelAppointment(aptId) {
    const apt = MedoraStore.getAppointments().find(a => a.id === aptId);
    if (!apt) return;

    MedoraComponents.confirmDialog(
      'Cancel Appointment',
      `Are you sure you wish to cancel the appointment for <strong>${apt.patientName}</strong> scheduled on ${apt.date} at ${apt.time}? This action will update clinical scheduling records.`,
      'Confirm Cancellation',
      () => {
        MedoraStore.cancelAppointment(aptId, 'Cancelled per physician request');
        MedoraComponents.showToast('Appointment cancelled.', 'info');
        MedoraRouter.handleRouteChange();
      }
    );
  }

  // =========================================================================
  // 2. PATIENTS & BARCODE/QR SIMULATOR
  // =========================================================================
  function openBarcodeScanModal() {
    const patients = MedoraStore.getPatients();

    const bodyHtml = `
      <div style="text-align:center; padding: 10px 0;">
        <div style="display:inline-flex; padding:16px; border: 2px dashed #B8C4BF; border-radius:12px; margin-bottom:16px; background:#FAFBFB;">
          ${MedoraComponents.getIcon('qrCode')}
        </div>
        <h4 style="font-size:14px; font-weight:600; margin-bottom:4px;">Simulated Clinical Barcode & Wristband Scanner</h4>
        <p style="font-size:12px; color:var(--text-secondary); max-width:380px; margin:0 auto 18px auto;">
          In a production hospital environment, an optical 2D barcode reader scans the patient wristband to instantly retrieve the verified EHR record.
        </p>

        <div class="form-group" style="text-align:left;">
          <label class="form-label">Simulate Scan from Registered Facility Patient:</label>
          <select class="form-control" id="sim-barcode-patient">
            ${patients.map(p => `<option value="${p.id}">[BARCODE: ${p.id}] ${p.name} — DOB: ${p.dob}</option>`).join('')}
          </select>
        </div>

        <div class="form-group" style="text-align:left;">
          <label class="form-label">Or Enter Patient ID Manually:</label>
          <input type="text" class="form-control" id="sim-manual-id" placeholder="e.g. P-10294" />
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Scan Patient Barcode / Wristband',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" id="btn-scan-load">Load Patient Chart</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-scan-load').onclick = () => {
          const manual = overlay.querySelector('#sim-manual-id').value.trim();
          const selected = overlay.querySelector('#sim-barcode-patient').value;
          const targetId = manual || selected;

          const p = MedoraStore.getPatientById(targetId);
          if (p) {
            MedoraComponents.closeModal();
            MedoraComponents.showToast(`Verified Barcode match: ${p.name} (${p.id}).`, 'success');
            MedoraRouter.navigate(`patients/chart?id=${p.id}`);
          } else {
            MedoraComponents.showToast(`No patient found matching ID "${targetId}" in ${MedoraStore.getActiveFacility().name}.`, 'error');
          }
        };
      }
    });
  }

  // =========================================================================
  // 3. E-PRESCRIPTIONS WORKFLOW
  // =========================================================================
  function openNewPrescriptionModal(preselectedPatientId = null) {
    const patients = MedoraStore.getPatients();
    let selectedPatient = preselectedPatientId ? MedoraStore.getPatientById(preselectedPatientId) : patients[0];
    if (!selectedPatient && patients.length > 0) selectedPatient = patients[0];

    const DRUG_INGREDIENTS = {
      'metformin': ['metformin', 'glucophage', 'glumetza', 'riomet'],
      'lisinopril': ['lisinopril', 'prinivil', 'zestril'],
      'atorvastatin': ['atorvastatin', 'lipitor'],
      'losartan': ['losartan', 'cozaar'],
      'carvedilol': ['carvedilol', 'coreg'],
      'furosemide': ['furosemide', 'lasix'],
      'empagliflozin': ['empagliflozin', 'jardiance'],
      'amlodipine': ['amlodipine', 'norvasc'],
      'metoprolol': ['metoprolol', 'lopressor', 'toprol'],
      'warfarin': ['warfarin', 'coumadin'],
      'aspirin': ['aspirin', 'asa', 'ecotrin'],
      'clopidogrel': ['clopidogrel', 'plavix'],
      'levothyroxine': ['levothyroxine', 'synthroid'],
      'digoxin': ['digoxin', 'lanoxin'],
      'hydrochlorothiazide': ['hydrochlorothiazide', 'hctz', 'microzide']
    };

    function getActiveIngredient(medName) {
      if (!medName) return '';
      const clean = medName.toLowerCase().replace(/[^a-z0-9]/g, ' ');
      for (const [key, variants] of Object.entries(DRUG_INGREDIENTS)) {
        for (const v of variants) {
          if (clean.includes(v)) return key;
        }
      }
      return clean.trim().split(' ')[0] || clean;
    }

    function createMedRowHtml(index) {
      return `
        <div class="med-row" data-index="${index}" style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px solid #F0F2F2; padding-bottom:6px;">
            <strong style="font-size:12px; color:var(--text-primary);">Medication Item #${index + 1}</strong>
            <button type="button" class="btn btn-secondary btn-sm btn-remove-med" style="height:26px; padding:0 8px; color:var(--critical); font-size:11px;">
              ${MedoraComponents.getIcon('x')} Remove
            </button>
          </div>
          <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div>
              <label class="form-label" style="font-size:11px;">Medication Name & Formulation <span class="required">*</span></label>
              <input type="text" class="form-control med-name" placeholder="e.g. Lisinopril, Metformin HCl ER, Atorvastatin..." required />
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Strength <span class="required">*</span></label>
              <input type="text" class="form-control med-strength" placeholder="e.g. 10 mg, 500 mg, 25 mcg..." required />
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Route <span class="required">*</span></label>
              <select class="form-control med-route" required>
                <option value="" disabled selected>Select route...</option>
                <option value="Oral">Oral</option>
                <option value="Sublingual">Sublingual</option>
                <option value="Inhalation">Inhalation</option>
                <option value="Subcutaneous">Subcutaneous (SubQ)</option>
                <option value="Intramuscular">Intramuscular (IM)</option>
                <option value="Intravenous">Intravenous (IV)</option>
                <option value="Topical">Topical</option>
                <option value="Transdermal">Transdermal</option>
                <option value="Ophthalmic">Ophthalmic</option>
                <option value="Otic">Otic</option>
              </select>
            </div>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <div>
              <label class="form-label" style="font-size:11px;">Frequency <span class="required">*</span></label>
              <input type="text" class="form-control med-freq" placeholder="e.g. Once Daily, BID, TID..." required />
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Duration <span class="required">*</span></label>
              <input type="text" class="form-control med-duration" placeholder="e.g. 30 Days, 90 Days..." required />
            </div>
            <div>
              <label class="form-label" style="font-size:11px;">Dispense Quantity <span class="required">*</span></label>
              <input type="text" class="form-control med-qty" placeholder="e.g. 30 Tablets, 90 Capsules..." required />
            </div>
          </div>
          <div style="margin-bottom:10px;">
            <label class="form-label" style="font-size:11px;">Drug Intake Instructions <span class="required">*</span></label>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px;">
              <select class="form-control med-intake-select" required>
                <option value="" disabled selected>Select intake instructions...</option>
                <option value="Before Food">Before Food</option>
                <option value="After Food">After Food</option>
                <option value="With Food">With Food</option>
                <option value="Empty Stomach">Empty Stomach</option>
                <option value="With or Without Food">With or Without Food</option>
                <option value="As Directed">As Directed</option>
                <option value="Custom Instructions">Custom Instructions</option>
              </select>
              <input type="text" class="form-control med-custom-intake" placeholder="Specify custom intake instructions..." style="display:none;" />
            </div>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Medication-Specific Notes</label>
            <input type="text" class="form-control med-item-notes" placeholder="e.g. Take with full glass of water, do not crush, monitor BP..." />
          </div>
        </div>
      `;
    }

    function createDiagRowHtml(index, name = '', icd = '', classification = 'Chronic', notes = '') {
      return `
        <div class="diag-row" data-index="${index}" style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:8px; display:grid; grid-template-columns: 2fr 1fr 1fr 2fr auto; gap:8px; align-items:end;">
          <div>
            <label class="form-label" style="font-size:11px;">Diagnosis Name <span class="required">*</span></label>
            <input type="text" class="form-control diag-name" placeholder="e.g. Type 2 Diabetes" value="${name}" required />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">ICD-10 Code</label>
            <input type="text" class="form-control diag-icd" placeholder="e.g. E11.9" value="${icd}" />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Classification</label>
            <select class="form-control diag-class">
              <option value="Chronic" ${classification === 'Chronic' ? 'selected' : ''}>Chronic</option>
              <option value="Acute" ${classification === 'Acute' ? 'selected' : ''}>Acute</option>
              <option value="Acute on Chronic" ${classification === 'Acute on Chronic' ? 'selected' : ''}>Acute on Chronic</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Clinical Notes</label>
            <input type="text" class="form-control diag-notes" placeholder="e.g. Primary encounter indication" value="${notes}" />
          </div>
          <div>
            <button type="button" class="btn btn-secondary btn-sm btn-remove-diag" style="height:38px; color:var(--critical);">
              ${MedoraComponents.getIcon('x')}
            </button>
          </div>
        </div>
      `;
    }

    function createDiagTestRowHtml(index) {
      return `
        <div class="diag-test-row" data-index="${index}" style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:8px; display:grid; grid-template-columns: 1fr 2fr 1fr 2fr auto; gap:8px; align-items:end;">
          <div>
            <label class="form-label" style="font-size:11px;">Diagnostic Category</label>
            <select class="form-control diag-test-cat">
              <option value="Laboratory">Laboratory</option>
              <option value="Imaging">Radiology / Imaging</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Test or Study Name <span class="required">*</span></label>
            <input type="text" class="form-control diag-test-name" placeholder="e.g. Comprehensive Metabolic Panel (CMP)" required />
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Priority</label>
            <select class="form-control diag-test-priority">
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent</option>
              <option value="Stat">Stat</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:11px;">Clinical Reason / Special Instructions</label>
            <input type="text" class="form-control diag-test-reason" placeholder="e.g. Renal safety check before dose titration..." />
          </div>
          <div>
            <button type="button" class="btn btn-secondary btn-sm btn-remove-diag-test" style="height:38px; color:var(--critical);">
              ${MedoraComponents.getIcon('x')}
            </button>
          </div>
        </div>
      `;
    }

    const defaultCondition = (selectedPatient && selectedPatient.conditions && selectedPatient.conditions[0]) || 'Primary Clinical Care';
    const initialDiagHtml = createDiagRowHtml(0, defaultCondition, 'Z00.00', 'Chronic', 'Primary encounter clinical diagnosis');
    const initialMedHtml = createMedRowHtml(0);

    const bodyHtml = `
      <form id="rx-create-form" style="max-height: calc(85vh - 140px); overflow-y: auto; padding-right: 4px;">
        <!-- Patient Selection Banner -->
        <div style="background:#F6FAF8; border:1px solid #D6E5DF; border-radius:8px; padding:12px; margin-bottom:16px;">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="rx-patient-select" required>
              ${patients.map(p => `
                <option value="${p.id}" ${p.id === selectedPatient.id ? 'selected' : ''}>
                  ${p.name} (${p.id}) · MRN: ${p.mrn || ('MRN-' + p.id.replace('P-', ''))} · Age: ${p.age} · Blood: ${p.bloodGroup}
                </option>
              `).join('')}
            </select>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <div id="rx-patient-allergies" style="font-size:11.5px; color:var(--critical); font-weight:500;">
              Known Allergies: <strong>${selectedPatient ? (selectedPatient.allergies || []).join(', ') || 'None Documented' : 'None'}</strong>
            </div>
            <div id="rx-patient-active-meds-summary" style="font-size:11px; color:var(--text-secondary);">
              Loading active medications...
            </div>
          </div>
        </div>

        <!-- Section: Associated Diagnoses -->
        <div style="margin-bottom: 18px; background:#FAFCFB; border:1px solid var(--border-light); border-radius:8px; padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">Associated Diagnoses</strong>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:1px;">Link multiple acute and chronic diagnostic classifications to this prescription</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-diag-row">
              ${MedoraComponents.getIcon('plus')} Add Diagnosis
            </button>
          </div>
          <div id="rx-diagnoses-container">
            ${initialDiagHtml}
          </div>
        </div>

        <!-- Section: Prescribed Medications & Regimen -->
        <div style="margin-bottom: 18px;">
          <div style="margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">Prescribed Medications & Regimen</strong>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:1px;">Add multiple independent medications with dedicated intake instructions and clinical notes</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-med-row">
              ${MedoraComponents.getIcon('plus')} Add Medication
            </button>
          </div>
          <div id="medication-rows-container">
            ${initialMedHtml}
          </div>
        </div>

        <!-- Section: Associated Diagnostic Tests (Optional) -->
        <div style="margin-bottom: 18px; background:#FAFCFB; border:1px solid var(--border-light); border-radius:8px; padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">Associated Diagnostic Tests (Optional)</strong>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:1px;">Request accompanying pathology laboratory orders or radiology imaging studies</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-diag-test-row">
              ${MedoraComponents.getIcon('plus')} Add Diagnostic Test
            </button>
          </div>
          <div id="rx-diag-tests-container">
            <!-- Dynamically added test rows -->
          </div>
          <div style="margin-top:8px; display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="rx-confirm-create-diag" checked style="cursor:pointer;" />
            <label for="rx-confirm-create-diag" style="font-size:11.5px; color:var(--text-primary); margin:0; cursor:pointer;">
              Confirm automatic requisition of associated diagnostic tests in Diagnostic Orders module
            </label>
          </div>
        </div>

        <!-- Overall Physician Notes -->
        <div class="form-group" style="margin-bottom:16px;">
          <label class="form-label">Physician Instructions & Encounter Notes</label>
          <textarea class="form-control" id="rx-physician-notes" rows="2" placeholder="Overall encounter clinical recommendations, lifestyle modifications, or pharmacy notes..."></textarea>
        </div>

        <!-- Section: Medication Safety Checks -->
        <div id="medication-safety-checks-section" style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px solid #F0F2F2; padding-bottom:6px;">
            <div>
              <strong style="font-size:13px; color:var(--text-primary);">Medication Safety Checks</strong>
              <span class="badge badge-secondary" style="font-size:10px; margin-left:6px;">Simulated Clinical Engine</span>
            </div>
            <div style="font-size:11px; color:var(--text-muted); font-style:italic;">
              Recalculates dynamically with every medication entry
            </div>
          </div>

          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:10px;">
            <!-- Duplicate Check -->
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;">
              <div style="font-size:11px; color:var(--text-secondary); margin-bottom:3px; font-weight:500;">Duplicate Drug Check</div>
              <div id="safety-status-duplicate">
                <span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>
              </div>
            </div>
            <!-- Drug-Drug Interaction -->
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;">
              <div style="font-size:11px; color:var(--text-secondary); margin-bottom:3px; font-weight:500;">Drug-Drug Interaction Check</div>
              <div id="safety-status-interaction">
                <span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>
              </div>
            </div>
            <!-- Drug-Allergy -->
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;">
              <div style="font-size:11px; color:var(--text-secondary); margin-bottom:3px; font-weight:500;">Drug-Allergy Check</div>
              <div id="safety-status-allergy">
                <span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>
              </div>
            </div>
          </div>

          <!-- Warnings Output Container -->
          <div id="safety-warnings-container" style="display:none; margin-top:8px;"></div>

          <div style="font-size:10.5px; color:var(--text-muted); line-height:1.35; margin-top:6px;">
            Simulated demonstration check comparing active medications, formulary equivalents, and patient allergy profile. Not claimed as clinically validated verification.
          </div>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Generate Digital e-Prescription',
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-rx">Sign & Issue Prescription</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#rx-create-form');
        const medContainer = overlay.querySelector('#medication-rows-container');
        const diagContainer = overlay.querySelector('#rx-diagnoses-container');
        const diagTestContainer = overlay.querySelector('#rx-diag-tests-container');
        const addMedBtn = overlay.querySelector('#btn-add-med-row');
        const addDiagBtn = overlay.querySelector('#btn-add-diag-row');
        const addDiagTestBtn = overlay.querySelector('#btn-add-diag-test-row');
        const patientSelect = overlay.querySelector('#rx-patient-select');

        function updatePatientActiveMedsSummary(patientId) {
          const activeRx = MedoraStore.getPrescriptions().filter(p => p.patientId === patientId && p.status === 'Active');
          const allMeds = [];
          activeRx.forEach(r => (r.medications || []).forEach(m => allMeds.push(m.name)));
          const summaryEl = overlay.querySelector('#rx-patient-active-meds-summary');
          if (summaryEl) {
            if (allMeds.length > 0) {
              summaryEl.innerHTML = `Active Therapies: <strong>${allMeds.join(', ')}</strong> (${allMeds.length})`;
            } else {
              summaryEl.innerHTML = `Active Therapies: <em>None currently active</em>`;
            }
          }
        }

        // Run real-time Medication Safety Checks
        function runSafetyChecks() {
          const currentPatientId = patientSelect.value;
          const patient = MedoraStore.getPatientById(currentPatientId);
          const activeRx = MedoraStore.getPrescriptions().filter(p => p.patientId === currentPatientId && p.status === 'Active');
          const activeMeds = [];
          activeRx.forEach(r => {
            (r.medications || []).forEach(m => activeMeds.push({ name: m.name, rxCode: r.rxCode }));
          });

          const currentMeds = [];
          overlay.querySelectorAll('.med-row').forEach(row => {
            const name = row.querySelector('.med-name').value.trim();
            if (name) {
              currentMeds.push({
                name: name,
                rowEl: row,
                ingredient: getActiveIngredient(name)
              });
            }
          });

          const dupStatusEl = overlay.querySelector('#safety-status-duplicate');
          const intStatusEl = overlay.querySelector('#safety-status-interaction');
          const allStatusEl = overlay.querySelector('#safety-status-allergy');
          const warnContainer = overlay.querySelector('#safety-warnings-container');

          if (currentMeds.length === 0) {
            dupStatusEl.innerHTML = `<span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>`;
            intStatusEl.innerHTML = `<span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>`;
            allStatusEl.innerHTML = `<span class="badge" style="background:#F3F4F6; color:#4B5563; font-size:10.5px;">Not Checked</span>`;
            warnContainer.style.display = 'none';
            warnContainer.innerHTML = '';
            return;
          }

          const warnings = [];

          // 1. Duplicate Drug Check
          let duplicateFound = false;
          // Check intra-form duplicates
          for (let i = 0; i < currentMeds.length; i++) {
            for (let j = i + 1; j < currentMeds.length; j++) {
              if (currentMeds[i].ingredient && currentMeds[i].ingredient === currentMeds[j].ingredient) {
                duplicateFound = true;
                warnings.push({
                  type: 'Duplicate Drug Detected',
                  severity: 'critical',
                  text: `Intra-prescription duplicate detected: "${currentMeds[i].name}" and "${currentMeds[j].name}" share active ingredient "${currentMeds[i].ingredient}". Review duplicate therapy before issuing.`
                });
              }
            }
          }

          // Check against active medications
          currentMeds.forEach(m => {
            activeMeds.forEach(am => {
              const amIng = getActiveIngredient(am.name);
              if (m.ingredient && amIng && m.ingredient === amIng) {
                duplicateFound = true;
                warnings.push({
                  type: 'Potential Duplicate Detected',
                  severity: 'critical',
                  text: `Potential Duplicate: "${m.name}" matches patient's existing active therapy "${am.name}" (Prescription ${am.rxCode}). Risk of unintended double dosing.`
                });
              }
            });
          });

          if (duplicateFound) {
            dupStatusEl.innerHTML = `<span class="badge badge-critical" style="font-size:10.5px;">⚠ Potential Duplicate Detected</span>`;
          } else {
            dupStatusEl.innerHTML = `<span class="badge badge-mint" style="font-size:10.5px;">✓ No Duplicate Detected</span>`;
          }

          // 2. Drug-Drug Interactions
          const combinedMeds = [...currentMeds.map(m => m.ingredient), ...activeMeds.map(m => getActiveIngredient(m.name))];
          let interactionFound = false;

          if (combinedMeds.includes('lisinopril') && combinedMeds.includes('losartan')) {
            interactionFound = true;
            warnings.push({
              type: 'Drug-Drug Interaction',
              severity: 'warning',
              text: `Dual RAAS Blockade: Concomitant Lisinopril (ACEi) + Losartan (ARB) increases risk of acute hypotension, renal impairment, and severe hyperkalemia.`
            });
          }
          if ((combinedMeds.includes('warfarin') || combinedMeds.includes('clopidogrel')) && combinedMeds.includes('aspirin')) {
            interactionFound = true;
            warnings.push({
              type: 'Drug-Drug Interaction',
              severity: 'warning',
              text: `Major Bleeding Risk: Anticoagulant/antiplatelet combination requires strict clinical monitoring for occult gastrointestinal hemorrhage.`
            });
          }
          if (combinedMeds.includes('carvedilol') && combinedMeds.includes('digoxin')) {
            interactionFound = true;
            warnings.push({
              type: 'Drug-Drug Interaction',
              severity: 'warning',
              text: `Conduction / Bradycardia Warning: Carvedilol + Digoxin co-administration may potentiate AV nodal blockade.`
            });
          }

          if (interactionFound) {
            intStatusEl.innerHTML = `<span class="badge" style="background:#FEF3C7; color:#92400E; font-size:10.5px;">⚠ Requires Physician Review</span>`;
          } else {
            intStatusEl.innerHTML = `<span class="badge badge-mint" style="font-size:10.5px;">✓ No Interaction Detected</span>`;
          }

          // 3. Drug-Allergy Check
          let allergyFound = false;
          const patientAllergies = (patient ? patient.allergies : []).map(a => a.toLowerCase());

          currentMeds.forEach(m => {
            const medLower = m.name.toLowerCase();
            patientAllergies.forEach(allergy => {
              if (allergy.includes('penicillin') && (medLower.includes('penicillin') || medLower.includes('amoxicillin') || medLower.includes('ampicillin'))) {
                allergyFound = true;
                warnings.push({
                  type: 'Drug-Allergy Conflict',
                  severity: 'critical',
                  text: `Allergy Conflict: Patient has documented allergy to "${allergy}". Proposed medication "${m.name}" is contraindicated.`
                });
              } else if (allergy.includes('sulfa') && (medLower.includes('bactrim') || medLower.includes('sulfamethoxazole') || medLower.includes('septra'))) {
                allergyFound = true;
                warnings.push({
                  type: 'Drug-Allergy Conflict',
                  severity: 'critical',
                  text: `Allergy Conflict: Patient has documented allergy to "${allergy}". Avoid sulfonamide antimicrobial "${m.name}".`
                });
              } else if (allergy.includes('nsaid') && (medLower.includes('ibuprofen') || medLower.includes('naproxen') || medLower.includes('ketorolac'))) {
                allergyFound = true;
                warnings.push({
                  type: 'Drug-Allergy Conflict',
                  severity: 'critical',
                  text: `Allergy Conflict: Patient has documented NSAID sensitivity. Prescribing "${m.name}" requires physician justification.`
                });
              }
            });
          });

          if (allergyFound) {
            allStatusEl.innerHTML = `<span class="badge badge-critical" style="font-size:10.5px;">⚠ Potential Allergy Conflict</span>`;
          } else {
            allStatusEl.innerHTML = `<span class="badge badge-mint" style="font-size:10.5px;">✓ No Allergy Conflict Detected</span>`;
          }

          // Render warnings banner
          if (warnings.length > 0) {
            warnContainer.style.display = 'block';
            warnContainer.innerHTML = warnings.map(w => `
              <div style="background:${w.severity === 'critical' ? '#FEF2F2' : '#FFFBEB'}; border:1px solid ${w.severity === 'critical' ? '#FCA5A5' : '#FDE68A'}; border-radius:6px; padding:8px 12px; margin-bottom:6px; font-size:11.5px; display:flex; align-items:flex-start; gap:8px;">
                <span style="color:${w.severity === 'critical' ? 'var(--critical)' : '#D97706'}; font-weight:700;">⚠</span>
                <div>
                  <strong style="color:${w.severity === 'critical' ? 'var(--critical)' : '#92400E'};">${w.type}:</strong>
                  <span style="color:var(--text-primary); margin-left:4px;">${w.text}</span>
                </div>
              </div>
            `).join('');
          } else {
            warnContainer.style.display = 'none';
            warnContainer.innerHTML = '';
          }
        }

        // Attach event listeners for intake instructions & safety check recalculation
        function attachMedRowEvents(row) {
          const intakeSelect = row.querySelector('.med-intake-select');
          const customInput = row.querySelector('.med-custom-intake');
          const nameInput = row.querySelector('.med-name');
          const removeBtn = row.querySelector('.btn-remove-med');

          if (intakeSelect && customInput) {
            intakeSelect.onchange = () => {
              if (intakeSelect.value === 'Custom Instructions') {
                customInput.style.display = 'block';
                customInput.required = true;
                customInput.focus();
              } else {
                customInput.style.display = 'none';
                customInput.required = false;
                customInput.value = '';
              }
            };
          }

          if (nameInput) {
            nameInput.addEventListener('input', runSafetyChecks);
            nameInput.addEventListener('change', runSafetyChecks);
          }

          if (removeBtn) {
            removeBtn.onclick = () => {
              const rows = medContainer.querySelectorAll('.med-row');
              if (rows.length <= 1) {
                MedoraComponents.showToast('Prescription must contain at least one medication.', 'warning');
                return;
              }
              row.remove();
              runSafetyChecks();
            };
          }
        }

        // Initialize first med row
        medContainer.querySelectorAll('.med-row').forEach(attachMedRowEvents);

        // Add medication row
        let medCount = 1;
        addMedBtn.onclick = () => {
          const temp = document.createElement('div');
          temp.innerHTML = createMedRowHtml(medCount++);
          const newRow = temp.firstElementChild;
          medContainer.appendChild(newRow);
          attachMedRowEvents(newRow);
          runSafetyChecks();
        };

        // Add diagnosis row
        let diagCount = 1;
        function attachDiagRowEvents(row) {
          const removeBtn = row.querySelector('.btn-remove-diag');
          if (removeBtn) {
            removeBtn.onclick = () => {
              const rows = diagContainer.querySelectorAll('.diag-row');
              if (rows.length <= 1) {
                MedoraComponents.showToast('At least one clinical diagnosis should remain associated.', 'warning');
                return;
              }
              row.remove();
            };
          }
        }
        diagContainer.querySelectorAll('.diag-row').forEach(attachDiagRowEvents);

        addDiagBtn.onclick = () => {
          const temp = document.createElement('div');
          temp.innerHTML = createDiagRowHtml(diagCount++, '', '', 'Chronic', '');
          const newRow = temp.firstElementChild;
          diagContainer.appendChild(newRow);
          attachDiagRowEvents(newRow);
        };

        // Add diagnostic test row
        let diagTestCount = 0;
        function attachDiagTestRowEvents(row) {
          const removeBtn = row.querySelector('.btn-remove-diag-test');
          if (removeBtn) {
            removeBtn.onclick = () => row.remove();
          }
        }

        addDiagTestBtn.onclick = () => {
          const temp = document.createElement('div');
          temp.innerHTML = createDiagTestRowHtml(diagTestCount++);
          const newRow = temp.firstElementChild;
          diagTestContainer.appendChild(newRow);
          attachDiagTestRowEvents(newRow);
        };

        // Patient selection change
        patientSelect.onchange = () => {
          const p = MedoraStore.getPatientById(patientSelect.value);
          if (p) {
            overlay.querySelector('#rx-patient-allergies').innerHTML = `Known Allergies: <strong>${(p.allergies || []).join(', ') || 'None Documented'}</strong>`;
            updatePatientActiveMedsSummary(p.id);
            runSafetyChecks();
          }
        };

        updatePatientActiveMedsSummary(selectedPatient ? selectedPatient.id : patients[0].id);
        runSafetyChecks();

        // Submit prescription
        overlay.querySelector('#btn-confirm-rx').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = patientSelect.value;
          const patient = MedoraStore.getPatientById(patientId);
          const notes = overlay.querySelector('#rx-physician-notes').value;

          // Collect Diagnoses
          const diagnoses = [];
          overlay.querySelectorAll('.diag-row').forEach(r => {
            const name = r.querySelector('.diag-name').value.trim();
            const icd = r.querySelector('.diag-icd').value.trim();
            const classification = r.querySelector('.diag-class').value;
            const dNotes = r.querySelector('.diag-notes').value.trim();
            if (name) {
              diagnoses.push({ name, icd, classification, notes: dNotes });
            }
          });

          // Collect Medications
          const medRows = overlay.querySelectorAll('.med-row');
          const medications = [];

          medRows.forEach(r => {
            const intakeSelect = r.querySelector('.med-intake-select');
            const customInput = r.querySelector('.med-custom-intake');
            let intakeInstructions = intakeSelect ? intakeSelect.value : '';
            if (intakeInstructions === 'Custom Instructions' && customInput) {
              intakeInstructions = customInput.value.trim() || 'Custom instructions';
            }

            const medNotes = r.querySelector('.med-item-notes') ? r.querySelector('.med-item-notes').value.trim() : '';

            medications.push({
              name: r.querySelector('.med-name').value.trim(),
              strength: r.querySelector('.med-strength').value.trim(),
              route: r.querySelector('.med-route').value,
              freq: r.querySelector('.med-freq').value.trim(),
              duration: r.querySelector('.med-duration').value.trim(),
              qty: r.querySelector('.med-qty').value.trim(),
              intakeInstructions: intakeInstructions,
              notes: medNotes,
              instructions: `${intakeInstructions}. ${medNotes}`.trim()
            });
          });

          if (medications.length === 0) {
            MedoraComponents.showToast('Please specify at least one medication.', 'warning');
            return;
          }

          // Create Prescription in Store
          const rx = MedoraStore.addPrescription({
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            medications: medications,
            diagnoses: diagnoses,
            physicianNotes: notes
          });

          // Process Associated Diagnostic Tests if confirmed
          const confirmCreateDiag = overlay.querySelector('#rx-confirm-create-diag');
          const diagTestRows = overlay.querySelectorAll('.diag-test-row');
          let diagCreatedCount = 0;

          if (confirmCreateDiag && confirmCreateDiag.checked && diagTestRows.length > 0) {
            diagTestRows.forEach(dRow => {
              const cat = dRow.querySelector('.diag-test-cat').value;
              const testName = dRow.querySelector('.diag-test-name').value.trim();
              const priority = dRow.querySelector('.diag-test-priority').value;
              const reason = dRow.querySelector('.diag-test-reason').value.trim() || `Prescription encounter order (${rx.rxCode})`;

              if (testName) {
                if (cat === 'Imaging') {
                  MedoraStore.addDiagnosticOrder({
                    patientId: patientId,
                    patientName: patient ? patient.name : 'Patient',
                    category: 'Imaging',
                    priority: priority,
                    testName: testName,
                    clinicalReason: reason,
                    studies: [{
                      name: testName,
                      modality: testName.includes('X-ray') ? 'Radiography' : (testName.includes('CT') ? 'Computed Tomography' : 'Diagnostic Imaging'),
                      indication: reason,
                      priority: priority
                    }]
                  });
                } else {
                  MedoraStore.addDiagnosticOrder({
                    patientId: patientId,
                    patientName: patient ? patient.name : 'Patient',
                    category: 'Laboratory',
                    priority: priority,
                    testName: testName,
                    clinicalReason: reason,
                    specialInstructions: `Encounter prescription requisition: ${rx.rxCode}`,
                    tests: [{
                      name: testName,
                      type: 'Pathology / Clinical Chemistry',
                      reason: reason,
                      instructions: `Associated with Rx ${rx.rxCode}`
                    }]
                  });
                }
                diagCreatedCount++;
              }
            });
          }

          MedoraComponents.closeModal();
          if (diagCreatedCount > 0) {
            MedoraComponents.showToast(`Prescription ${rx.rxCode} signed and ${diagCreatedCount} associated diagnostic order(s) created.`, 'success');
          } else {
            MedoraComponents.showToast(`Prescription ${rx.rxCode} successfully generated and signed.`, 'success');
          }

          // Refresh current page if in Prescriptions or Diagnostics
          const currentContainer = document.getElementById('page-content');
          if (currentContainer && window.location.hash.includes('prescriptions')) {
            PrescriptionsPage.render(currentContainer);
          } else if (currentContainer && window.location.hash.includes('diagnostic-orders')) {
            DiagnosticsPage.render(currentContainer);
          }

          openPrintPrescriptionModal(rx.id);
        };
      }
    });
  }

  function openPrintPrescriptionModal(rxId) {
    const rx = MedoraStore.getPrescriptionById(rxId);
    if (!rx) return;

    const patient = MedoraStore.getPatientById(rx.patientId);
    const facility = MedoraStore.getActiveFacility();
    const doctor = MedoraData.doctorProfile;

    const bodyHtml = `
      <div id="printable-area" class="rx-printable-sheet">
        <!-- Print Header -->
        <div class="rx-print-header">
          <div>
            <div style="font-size:18px; font-weight:700; letter-spacing:-0.01em;">${facility.name}</div>
            <div style="font-size:11px; color:#555;">${facility.type} · ${facility.department}</div>
            <div style="font-size:11px; color:#777;">${facility.address} · Tel: ${facility.phone}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:14px; font-weight:700;">${doctor.name}</div>
            <div style="font-size:11px; color:#555;">License: <strong>${doctor.license}</strong> · NPI: ${doctor.npi}</div>
            <div style="font-size:11px; color:#555;">Specialty: ${doctor.specialty}</div>
          </div>
        </div>

        <!-- Patient Demographics Box -->
        <div style="display:grid; grid-template-columns: 2fr 1fr 1fr; background:#F8FAFA; border:1px solid #DFE4E1; border-radius:6px; padding:10px 14px; margin-bottom:20px; font-size:12px;">
          <div>
            <span style="color:#777;">Patient Name:</span> <strong>${rx.patientName}</strong><br>
            <span style="color:#777;">Patient ID:</span> <strong>${rx.patientId}</strong>
          </div>
          <div>
            <span style="color:#777;">Age / Gender:</span> ${patient ? `${patient.age}y / ${patient.gender}` : '--'}<br>
            <span style="color:#777;">DOB:</span> ${patient ? patient.dob : '--'}
          </div>
          <div style="text-align:right;">
            <span style="color:#777;">Rx Code:</span> <strong>${rx.rxCode}</strong><br>
            <span style="color:#777;">Date Issued:</span> ${rx.date}
          </div>
        </div>

        <div class="rx-symbol">℞</div>

        <!-- Medications Table -->
        <table class="rx-med-table">
          <thead>
            <tr>
              <th>Medication & Formulation</th>
              <th>Strength</th>
              <th>Frequency & Route</th>
              <th>Quantity</th>
              <th>Refills</th>
            </tr>
          </thead>
          <tbody>
            ${rx.medications.map(m => `
              <tr>
                <td><strong>${m.name}</strong><br><span style="color:#666; font-size:11px;">Sig: ${m.instructions || m.freq}</span></td>
                <td>${m.strength || m.dosage || '--'}</td>
                <td>${m.freq} (${m.route || 'Oral'})</td>
                <td>${m.qty || '90 Tablets'}</td>
                <td>3 Refills</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        ${rx.physicianNotes ? `
          <div style="font-size:12px; margin-bottom:20px; padding:8px 12px; background:#F9FBFA; border-left:3px solid #272A28;">
            <strong>Physician Notes:</strong> ${rx.physicianNotes}
          </div>
        ` : ''}

        <!-- Signature Block -->
        <div class="rx-signature-block">
          <div>
            <div style="font-family: 'Brush Script MT', cursive, sans-serif; font-size:22px; color:#1C2421; text-align:center;">
              ${doctor.name}
            </div>
            <div class="rx-signature-line">
              Attending Physician Signature<br>
              <span style="font-size:10px; color:#888;">Electronically Verified & Timestamps Secured</span>
            </div>
          </div>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: `Official e-Prescription — ${rx.rxCode}`,
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="window.print()">
          ${MedoraComponents.getIcon('printer')} Print Prescription
        </button>
      `
    });
  }

  // =========================================================================
  // 4. DIAGNOSTIC ORDERS WORKFLOW
  // =========================================================================
  function openCreateDiagnosticOrderModal(preselectedPatientId = null, preselectedCategory = null) {
    const patients = MedoraStore.getPatients();
    let selectedPatient = preselectedPatientId ? MedoraStore.getPatientById(preselectedPatientId) : patients[0];
    if (!selectedPatient && patients.length > 0) selectedPatient = patients[0];

    const bodyHtml = `
      <form id="diagnostic-order-form" style="max-height: calc(85vh - 140px); overflow-y: auto; padding-right: 4px;">
        <!-- Patient Selection & MRN Header -->
        <div style="background:#F6FAF8; border:1px solid #D6E5DF; border-radius:8px; padding:12px; margin-bottom:16px;">
          <div class="form-group" style="margin-bottom:8px;">
            <label class="form-label">Select Patient <span class="required">*</span></label>
            <select class="form-control" id="diag-patient-select" required>
              ${patients.map(p => `
                <option value="${p.id}" ${p.id === selectedPatient.id ? 'selected' : ''}>
                  ${p.name} (${p.id}) · MRN: ${p.mrn || ('MRN-' + p.id.replace('P-', ''))} · Age: ${p.age} · ${p.conditions[0] || 'Care Plan'}
                </option>
              `).join('')}
            </select>
          </div>
          <div id="diag-patient-demographics" style="font-size:11.5px; color:var(--text-secondary);">
            Patient: <strong>${selectedPatient ? selectedPatient.name : ''}</strong> · ID: <strong>${selectedPatient ? selectedPatient.id : ''}</strong> · MRN: <strong style="font-family:monospace;">${selectedPatient ? (selectedPatient.mrn || ('MRN-' + selectedPatient.id.replace('P-', ''))) : ''}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; margin-bottom:14px;">
          <div class="form-group" style="margin:0;">
            <label class="form-label">Diagnostic Category <span class="required">*</span></label>
            <select class="form-control" id="diag-category" required>
              <option value="Laboratory" ${(preselectedCategory === 'Laboratory' || !preselectedCategory) ? 'selected' : ''}>Laboratory Pathology</option>
              <option value="Imaging" ${preselectedCategory === 'Imaging' ? 'selected' : ''}>Radiology & Diagnostic Imaging</option>
            </select>
          </div>
          <div class="form-group" style="margin:0;">
            <label class="form-label">Requisition Priority <span class="required">*</span></label>
            <select class="form-control" id="diag-priority" required>
              <option value="Routine">Routine</option>
              <option value="Urgent">Urgent (Within 4 hours)</option>
              <option value="Stat">Stat (Immediate critical turnaround)</option>
            </select>
          </div>
        </div>

        <!-- Section: Requested Tests / Studies with Individual Instructions -->
        <div class="form-group" id="diag-tests-container" style="background:#FAFCFB; border:1px solid var(--border-light); border-radius:8px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <div>
              <strong style="font-size:12.5px; color:var(--text-primary);">Requested Tests / Studies (Multi-Item) <span class="required">*</span></strong>
              <div style="font-size:11px; color:var(--text-secondary); margin-top:1px;">Add individual tests or imaging studies with specific clinical instructions</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-diag-item">
              ${MedoraComponents.getIcon('plus')} Add Another Test / Study
            </button>
          </div>
          <div id="diag-items-list">
            <div class="diag-item-row" style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:8px;">
              <div style="display:grid; grid-template-columns: 2fr 3fr auto; gap:8px; align-items:end;">
                <div>
                  <label class="form-label" style="font-size:11px;">Test or Study Name <span class="required">*</span></label>
                  <input type="text" class="form-control diag-item-name" placeholder="e.g. Comprehensive Metabolic Panel (CMP)" required />
                </div>
                <div>
                  <label class="form-label" style="font-size:11px;">Individual Clinical Instructions / Notes</label>
                  <input type="text" class="form-control diag-item-notes" placeholder="e.g. Fasting 8 hrs, monitor potassium, stat draw..." />
                </div>
                <div>
                  <button type="button" class="btn btn-secondary btn-sm btn-remove-diag-item" style="height:38px; color:var(--critical);">
                    ${MedoraComponents.getIcon('x')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label class="form-label">Clinical Indication / Reason for Order <span class="required">*</span></label>
          <input type="text" class="form-control" id="diag-clinical-reason" placeholder="e.g. Quarterly glycemic check, dyspnea on exertion, medication monitoring" required />
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label class="form-label">General Requisition Instructions</label>
          <textarea class="form-control" id="diag-instructions" rows="2" placeholder="Fasting 12 hours, pre-medicate contrast, transport by wheelchair..."></textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Create Diagnostic Order Requisition',
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-diag">Submit Order</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#diagnostic-order-form');
        const itemsList = overlay.querySelector('#diag-items-list');
        const patientSelect = overlay.querySelector('#diag-patient-select');

        patientSelect.onchange = () => {
          const p = MedoraStore.getPatientById(patientSelect.value);
          if (p) {
            overlay.querySelector('#diag-patient-demographics').innerHTML = `
              Patient: <strong>${p.name}</strong> · ID: <strong>${p.id}</strong> · MRN: <strong style="font-family:monospace;">${p.mrn || ('MRN-' + p.id.replace('P-', ''))}</strong>
            `;
          }
        };

        function createDiagItemHtml() {
          const div = document.createElement('div');
          div.className = 'diag-item-row';
          div.style.cssText = 'background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; margin-bottom:8px;';
          div.innerHTML = `
            <div style="display:grid; grid-template-columns: 2fr 3fr auto; gap:8px; align-items:end;">
              <div>
                <label class="form-label" style="font-size:11px;">Test or Study Name <span class="required">*</span></label>
                <input type="text" class="form-control diag-item-name" placeholder="e.g. Lipid Panel, Cardiac Troponin I, Chest X-ray PA/Lateral" required />
              </div>
              <div>
                <label class="form-label" style="font-size:11px;">Individual Clinical Instructions / Notes</label>
                <input type="text" class="form-control diag-item-notes" placeholder="e.g. Weight-bearing views, post-dialysis, non-contrast..." />
              </div>
              <div>
                <button type="button" class="btn btn-secondary btn-sm btn-remove-diag-item" style="height:38px; color:var(--critical);">
                  ${MedoraComponents.getIcon('x')}
                </button>
              </div>
            </div>
          `;
          return div;
        }

        // Add item row
        overlay.querySelector('#btn-add-diag-item').onclick = () => {
          const row = createDiagItemHtml();
          itemsList.appendChild(row);
          row.querySelector('.btn-remove-diag-item').onclick = () => {
            const rows = itemsList.querySelectorAll('.diag-item-row');
            if (rows.length <= 1) {
              MedoraComponents.showToast('Requisition must have at least one test or study.', 'warning');
              return;
            }
            row.remove();
          };
        };

        // Existing remove triggers
        overlay.querySelectorAll('.btn-remove-diag-item').forEach(btn => {
          btn.onclick = (e) => {
            const rows = itemsList.querySelectorAll('.diag-item-row');
            if (rows.length <= 1) {
              MedoraComponents.showToast('Requisition must have at least one test or study.', 'warning');
              return;
            }
            e.target.closest('.diag-item-row').remove();
          };
        });

        overlay.querySelector('#btn-submit-diag').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#diag-patient-select').value;
          const patient = MedoraStore.getPatientById(patientId);
          const category = overlay.querySelector('#diag-category').value;
          const priority = overlay.querySelector('#diag-priority').value;
          const reason = overlay.querySelector('#diag-clinical-reason').value;
          const instructions = overlay.querySelector('#diag-instructions').value;

          const rows = overlay.querySelectorAll('.diag-item-row');
          const testItems = [];
          rows.forEach(r => {
            const name = r.querySelector('.diag-item-name').value.trim();
            const notes = r.querySelector('.diag-item-notes').value.trim();
            if (name) {
              testItems.push({ name, instructions: notes || instructions });
            }
          });

          if (testItems.length === 0) {
            MedoraComponents.showToast('Please specify at least one test or study.', 'warning');
            return;
          }

          if (category === 'Imaging') {
            MedoraStore.addDiagnosticOrder({
              patientId: patientId,
              patientName: patient ? patient.name : 'Patient',
              category: 'Imaging',
              priority: priority,
              testName: testItems.map(t => t.name).join(' + '),
              clinicalReason: reason,
              specialInstructions: instructions,
              studies: testItems.map(item => ({
                name: item.name,
                modality: item.name.includes('X-ray') ? 'Radiography' : (item.name.includes('CT') ? 'Computed Tomography' : 'Diagnostic Imaging'),
                indication: reason,
                priority: priority,
                instructions: item.instructions
              }))
            });
          } else {
            MedoraStore.addDiagnosticOrder({
              patientId: patientId,
              patientName: patient ? patient.name : 'Patient',
              category: 'Laboratory',
              priority: priority,
              testName: testItems.map(t => t.name).join(' + '),
              clinicalReason: reason,
              specialInstructions: instructions,
              tests: testItems.map(item => ({
                name: item.name,
                type: 'Pathology / Clinical Chemistry',
                reason: reason,
                instructions: item.instructions
              }))
            });
          }

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Diagnostic order with ${testItems.length} test(s) submitted for ${patient ? patient.name : 'Patient'}.`, 'success');

          const currentContainer = document.getElementById('page-content');
          if (currentContainer && window.location.hash.includes('diagnostic-orders')) {
            DiagnosticsPage.render(currentContainer);
          } else {
            MedoraRouter.handleRouteChange();
          }
        };
      }
    });
  }

  function openLabResultsModal(labId) {
    const lab = MedoraStore.getLabOrders().find(l => l.id === labId);
    if (!lab) return;

    const bodyHtml = `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:16px;">
          <div>
            <strong>${lab.patientName}</strong> (${lab.patientId})<br>
            <span style="font-size:11.5px; color:var(--text-secondary);">Requisition: ${lab.id} · Priority: ${lab.priority}</span>
          </div>
          <div style="text-align:right;">
            ${MedoraComponents.renderBadge(lab.status)}<br>
            <span style="font-size:11px; color:var(--text-muted);">${lab.reportDate}</span>
          </div>
        </div>

        <table class="table" style="font-size:12.5px;">
          <thead>
            <tr>
              <th>Analyte / Test</th>
              <th>Result</th>
              <th>Units</th>
              <th>Reference Range</th>
              <th>Flag</th>
            </tr>
          </thead>
          <tbody>
            ${(lab.results || []).map(r => `
              <tr style="${r.flag === 'Critical' ? 'background:#FEF2F2;' : (r.flag === 'Abnormal' ? 'background:#FFFBEB;' : '')}">
                <td><strong>${r.testName}</strong></td>
                <td style="font-weight:600; font-size:13px; color:${r.flag === 'Critical' ? 'var(--critical)' : (r.flag === 'Abnormal' ? 'var(--warning-text)' : 'inherit')};">${r.value}</td>
                <td style="color:var(--text-secondary);">${r.unit}</td>
                <td style="color:var(--text-secondary);">${r.range}</td>
                <td>${MedoraComponents.renderBadge(r.flag)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    MedoraComponents.openModal({
      title: `Pathology Laboratory Findings — ${lab.id}`,
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${!lab.reviewed ? `
          <button class="btn btn-primary" id="btn-sign-lab">
            ${MedoraComponents.getIcon('check')} Physician Electronic Sign-off
          </button>
        ` : '<span style="font-size:12px; color:var(--success); font-weight:600;">✓ Reviewed & Signed Off</span>'}
      `,
      onRender: (overlay) => {
        const signBtn = overlay.querySelector('#btn-sign-lab');
        if (signBtn) {
          signBtn.onclick = () => {
            MedoraStore.reviewLabOrder(labId);
            MedoraComponents.closeModal();
            MedoraComponents.showToast('Laboratory findings signed off and archived.', 'success');
            MedoraRouter.handleRouteChange();
          };
        }
      }
    });
  }

  function openImagingReportModal(imgId) {
    const img = MedoraStore.getImagingReports().find(i => i.id === imgId);
    if (!img) return;

    const bodyHtml = `
      <div>
        <div style="display:flex; justify-content:space-between; background:#FAFBFB; border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:16px;">
          <div>
            <strong>${img.patientName}</strong> (${img.patientId})<br>
            <span style="font-size:12px; color:var(--text-secondary);">${img.modality}</span>
          </div>
          <div style="text-align:right;">
            <span style="font-size:11.5px; font-weight:600;">Radiologist: ${img.radiologist}</span><br>
            <span style="font-size:11px; color:var(--text-muted);">${img.date}</span>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <h4 style="font-size:12px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:4px;">Radiological Findings</h4>
          <div style="font-size:13px; line-height:1.5; background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            ${img.findings}
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <h4 style="font-size:12px; font-weight:600; text-transform:uppercase; color:var(--text-muted); margin-bottom:4px;">Diagnostic Impression</h4>
          <div style="font-size:13.5px; font-weight:600; color:var(--text-primary); background:#F3F7F5; border-left:3px solid var(--mint-text); border-radius:0 6px 6px 0; padding:12px;">
            ${img.impression}
          </div>
        </div>

        <div style="background:#111413; border-radius:8px; height:180px; display:flex; align-items:center; justify-content:center; color:#888; font-size:12px; border:1px solid #333;">
          <div style="text-align:center;">
            <span style="display:flex; justify-content:center; margin-bottom:6px;">${MedoraComponents.getIcon('eye')}</span>
            <span>PACS Digital Imaging Diagnostic Viewer (Simulated DICOM Series)</span>
          </div>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: `Radiology Report — ${img.id}`,
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="window.print()">
          ${MedoraComponents.getIcon('printer')} Print Report
        </button>
      `
    });
  }

  // =========================================================================
  // 5. CARE MANAGEMENT WORKFLOW
  // =========================================================================
  function openCreateCarePlanModal(preselectedPatientId = null) {
    if (window.CareManagementPage && typeof window.CareManagementPage.openCreateCarePlanModal === 'function') {
      window.CareManagementPage.openCreateCarePlanModal(preselectedPatientId);
      return;
    }
    const patients = MedoraStore.getPatients();
    let selectedPatient = preselectedPatientId ? MedoraStore.getPatientById(preselectedPatientId) : patients[0];

    const bodyHtml = `
      <form id="care-plan-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="cp-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === selectedPatient.id ? 'selected' : ''}>
                ${p.name} (${p.id}) — ${p.conditions[0]}
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Care Plan Title <span class="required">*</span></label>
          <input type="text" class="form-control" id="cp-title" placeholder="e.g. Comprehensive Diabetes & Cardio-Renal Risk Reduction" required />
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Associated Condition <span class="required">*</span></label>
            <input type="text" class="form-control" id="cp-condition" placeholder="e.g. Type 2 Diabetes & HTN" required />
          </div>
          <div class="form-group">
            <label class="form-label">Next Formal Follow-up Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="cp-followup" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Assigned Multidisciplinary Care Team <span class="required">*</span></label>
          <input type="text" class="form-control" id="cp-team" value="Dr. Sarah Bennett (Lead), Clinical Nurse, Registered Dietitian" required />
        </div>

        <div class="form-group">
          <label class="form-label">Target Clinical Goals & Milestones <span class="required">*</span></label>
          <textarea class="form-control" id="cp-goals" rows="3" placeholder="Target HbA1c < 7.0%, maintain home BP < 130/80 mmHg, 150 mins aerobic activity/week" required></textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Enroll Patient in Longitudinal Care Plan',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-cp">Create Care Plan</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#care-plan-form');
        overlay.querySelector('#btn-submit-cp').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#cp-patient-select').value;
          const patient = MedoraStore.getPatientById(patientId);

          MedoraStore.addCarePlan({
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            title: overlay.querySelector('#cp-title').value,
            condition: overlay.querySelector('#cp-condition').value,
            nextFollowUp: overlay.querySelector('#cp-followup').value,
            careTeam: overlay.querySelector('#cp-team').value,
            goals: overlay.querySelector('#cp-goals').value,
            progress: 15
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Care plan enrolled for ${patient.name}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  // =========================================================================
  // 6. TASKS & REFERRALS WORKFLOW
  // =========================================================================
  function openCreateTaskModal(preselectedPatientId = null) {
    const patients = MedoraStore.getPatients();
    let selectedPatient = preselectedPatientId ? MedoraStore.getPatientById(preselectedPatientId) : patients[0];

    const bodyHtml = `
      <form id="task-create-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="task-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === selectedPatient.id ? 'selected' : ''}>
                ${p.name} (${p.id})
              </option>
            `).join('')}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Task Title / Action Description <span class="required">*</span></label>
          <input type="text" class="form-control" id="task-title" placeholder="e.g. Follow up abnormal lab, coordinate spirometry" required />
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Delegated Clinical Role <span class="required">*</span></label>
            <select class="form-control" id="task-role" required>
              <option value="Nurse">Nurse (RN)</option>
              <option value="Clinical Pharmacist">Clinical Pharmacist</option>
              <option value="Dietitian">Dietitian</option>
              <option value="Laboratory Staff">Laboratory Staff</option>
              <option value="Allied Health Professional">Allied Health Professional</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Priority <span class="required">*</span></label>
            <select class="form-control" id="task-priority" required>
              <option value="Normal">Normal</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Due Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="task-due-date" value="${new Date().toISOString().split('T')[0]}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Due Time <span class="required">*</span></label>
            <input type="text" class="form-control" id="task-due-time" value="03:00 PM" required />
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Detailed Clinical Instructions</label>
          <textarea class="form-control" id="task-desc" rows="2" placeholder="Contact patient regarding titration, log vitals in chart..."></textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Delegate Clinical Responsibility',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-task">Delegate Task</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#task-create-form');
        overlay.querySelector('#btn-submit-task').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#task-patient-select').value;
          const patient = MedoraStore.getPatientById(patientId);

          MedoraStore.addTask({
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            title: overlay.querySelector('#task-title').value,
            role: overlay.querySelector('#task-role').value,
            assignee: `${overlay.querySelector('#task-role').value} Team`,
            priority: overlay.querySelector('#task-priority').value,
            dueDate: overlay.querySelector('#task-due-date').value,
            dueTime: overlay.querySelector('#task-due-time').value,
            description: overlay.querySelector('#task-desc').value
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast('Clinical task successfully delegated.', 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openCreateReferralModal(preselectedPatientId = null) {
    const patients = MedoraStore.getPatients();
    let selectedPatient = preselectedPatientId ? MedoraStore.getPatientById(preselectedPatientId) : patients[0];

    const bodyHtml = `
      <form id="referral-form">
        <div class="form-group">
          <label class="form-label">Select Patient <span class="required">*</span></label>
          <select class="form-control" id="ref-patient-select" required>
            ${patients.map(p => `
              <option value="${p.id}" ${p.id === selectedPatient.id ? 'selected' : ''}>
                ${p.name} (${p.id}) — ${p.conditions[0]}
              </option>
            `).join('')}
          </select>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px;">
          <div class="form-group">
            <label class="form-label">Referral Type <span class="required">*</span></label>
            <select class="form-control" id="ref-type" required>
              <option value="Internal">Internal (Same Facility System)</option>
              <option value="External">External Specialty Partner</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Clinical Specialty <span class="required">*</span></label>
            <select class="form-control" id="ref-specialty" required>
              <option value="Cardiology">Cardiology</option>
              <option value="Nephrology">Nephrology</option>
              <option value="Pulmonology">Pulmonology</option>
              <option value="Rheumatology">Rheumatology</option>
              <option value="Endocrinology">Endocrinology</option>
              <option value="Neurology">Neurology</option>
              <option value="Ophthalmology">Ophthalmology</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Receiving Specialist or Department <span class="required">*</span></label>
          <input type="text" class="form-control" id="ref-specialist" placeholder="e.g. Dr. Warren Hastings, MD / Department of Nephrology" required />
        </div>

        <div class="form-group">
          <label class="form-label">Reason for Specialist Referral <span class="required">*</span></label>
          <input type="text" class="form-control" id="ref-reason" placeholder="e.g. Evaluation for biologic therapy, refractory hypertension" required />
        </div>

        <div class="form-group">
          <label class="form-label">Clinical Summary & Consultation Scope <span class="required">*</span></label>
          <textarea class="form-control" id="ref-summary" rows="3" placeholder="Provide background history, pertinent laboratory findings, and specific clinical question for consulting specialist." required></textarea>
        </div>
      </form>
    `;

    MedoraComponents.openModal({
      title: 'Submit Specialist Patient Referral',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-submit-referral">Submit Referral</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#referral-form');
        overlay.querySelector('#btn-submit-referral').onclick = () => {
          if (!form.checkValidity()) {
            form.reportValidity();
            return;
          }

          const patientId = overlay.querySelector('#ref-patient-select').value;
          const patient = MedoraStore.getPatientById(patientId);

          MedoraStore.addReferral({
            patientId: patientId,
            patientName: patient ? patient.name : 'Patient',
            type: overlay.querySelector('#ref-type').value,
            specialty: overlay.querySelector('#ref-specialty').value,
            specialist: overlay.querySelector('#ref-specialist').value,
            facility: MedoraStore.getActiveFacility().name,
            reason: overlay.querySelector('#ref-reason').value,
            priority: 'Normal',
            status: 'Pending'
          });

          MedoraComponents.closeModal();
          MedoraComponents.showToast('Specialist referral submitted successfully.', 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  // =========================================================================
  // 7. CLINICAL ALERTS ACTIONS
  // =========================================================================
  function openResolveAlertModal(alertId) {
    const alert = MedoraStore.getAlerts().find(a => a.id === alertId);
    if (!alert) return;

    const bodyHtml = `
      <div>
        <p style="font-size:13px; margin-bottom:12px; color:var(--text-secondary);">
          Resolving alert for <strong>${alert.patientName}</strong> (${alert.type}).
        </p>
        <div style="background:#FFF9F9; border-left:3px solid var(--critical); padding:10px 12px; font-size:12px; margin-bottom:14px;">
          ${alert.description}
        </div>
        <div class="form-group">
          <label class="form-label">Clinical Resolution & Countermeasure Notes <span class="required">*</span></label>
          <textarea class="form-control" id="resolve-notes" rows="3" placeholder="State intervention executed (e.g. Diuretic increased, INR managed, verified stable)" required></textarea>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Resolve Clinical Alert',
      bodyHtml: bodyHtml,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-confirm-resolve">Resolve Alert</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-resolve').onclick = () => {
          const notes = overlay.querySelector('#resolve-notes').value.trim();
          if (!notes) {
            MedoraComponents.showToast('Please document resolution notes.', 'warning');
            return;
          }

          MedoraStore.resolveAlert(alertId, notes);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Clinical alert resolved and archived into audit log.', 'success');
          MedoraComponents.renderCriticalAlertBanner();
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openConsultationWorkspace(patientId, consultationId) {
    if (consultationId) {
      MedoraRouter.navigate(`consultations/workspace?id=${consultationId}&patientId=${patientId}`);
      return;
    }
    if (patientId) {
      const activeCons = MedoraStore.getConsultations().find(c => 
        (c.patientId === patientId || (c.patient && c.patient.id === patientId)) && 
        (c.status === 'In Progress' || c.status === 'Draft' || c.status === 'Scheduled' || c.status === 'Active')
      );
      if (activeCons) {
        MedoraRouter.navigate(`consultations/workspace?id=${activeCons.id}&patientId=${patientId}`);
      } else {
        MedoraRouter.navigate(`consultations/workspace?patientId=${patientId}`);
      }
    } else {
      MedoraRouter.navigate('consultations/workspace');
    }
  }

  function openConsultationDetailsModal(consultationId) {
    const c = MedoraStore.getConsultationById(consultationId);
    if (!c) {
      MedoraComponents.showToast('Consultation record not found.', 'error');
      return;
    }
    const patient = MedoraStore.getPatientById(c.patientId || (c.patient && c.patient.id));
    const pName = c.patientName || (patient && patient.name) || 'Patient';
    const pId = c.patientId || (patient && patient.id) || 'P-10294';
    const pMrn = (patient && patient.mrn) || c.mrn || ('MRN-' + pId.replace('P-', ''));
    const isCompleted = c.status === 'Completed';
    const isScheduled = c.status === 'Scheduled';
    const isInProgress = c.status === 'In Progress';
    const isDraft = c.status === 'Draft';
    const isCancelled = c.status === 'Cancelled';
    const v = (patient && patient.vitals) || {};
    const soap = c.soap || {};
    const addenda = c.addenda || [];

    const bodyHtml = `
      <div style="font-size: 13px;">
        <!-- Header summary banner -->
        <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:8px;">
            <div>
              <div style="font-size:16px; font-weight:700; color:var(--text-primary); display:flex; align-items:center; gap:8px;">
                ${pName}
                <span class="tag-chip">${pId}</span>
                <span class="tag-chip" style="font-family:monospace;">${pMrn}</span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
                Encounter ID: <strong style="font-family:monospace;">${c.id}</strong> · Date: <strong>${c.date}</strong> at <strong>${c.time}</strong> · Type: <strong>${c.type || 'In-Person Consultation'}</strong>
              </div>
            </div>
            <div style="text-align:right;">
              ${MedoraComponents.renderBadge(c.status)}
              ${isCompleted ? `
                <div style="font-size:11px; color:#10B981; font-weight:600; margin-top:4px;">
                  ✓ Signed & Locked (Read-Only)
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- Recorded Vitals snapshot -->
        <div style="margin-bottom:16px;">
          <div style="font-weight:600; font-size:12px; color:var(--text-secondary); margin-bottom:6px; text-transform:uppercase;">
            Encounter Vitals Snapshot
          </div>
          <div style="display:grid; grid-template-columns:repeat(6, 1fr); gap:8px; font-size:11.5px;">
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">Blood Pressure</span>
              <div style="font-weight:700; margin-top:2px;">${v.bp || '120/80'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">Heart Rate</span>
              <div style="font-weight:700; margin-top:2px;">${v.hr || '72 bpm'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">Temperature</span>
              <div style="font-weight:700; margin-top:2px;">${v.temp || '98.6 °F'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">SpO2</span>
              <div style="font-weight:700; margin-top:2px;">${v.spo2 || '98%'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">BMI</span>
              <div style="font-weight:700; margin-top:2px;">${v.bmi || '24.2'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px; text-align:center;">
              <span class="text-sub">Blood Glucose</span>
              <div style="font-weight:700; margin-top:2px;">${v.bloodGlucose || v.bg || '104 mg/dL'}</div>
            </div>
          </div>
        </div>

        <!-- Chief Complaint & Duration -->
        <div style="margin-bottom:14px;">
          <div style="font-weight:600; font-size:12px; color:var(--text-secondary); margin-bottom:4px; text-transform:uppercase;">
            Chief Complaint & Presenting Symptoms
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:13px;">
            <strong>${c.chiefComplaint || 'Routine medical follow-up'}</strong>
            ${c.symptoms ? `<div style="margin-top:4px; color:var(--text-secondary);">${c.symptoms}</div>` : ''}
            ${c.duration ? `<div style="margin-top:4px; font-size:11.5px; color:var(--text-muted);">Symptom Duration: ${c.duration}</div>` : ''}
          </div>
        </div>

        <!-- Full SOAP Note -->
        <div style="margin-bottom:14px;">
          <div style="font-weight:600; font-size:12px; color:var(--text-secondary); margin-bottom:6px; text-transform:uppercase;">
            Clinical Encounter Documentation (SOAP)
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; background:#FAFBFB;">
              <strong style="color:var(--text-primary); font-size:12px;">Subjective (S)</strong>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px; line-height:1.4;">
                ${soap.subjective || 'Patient presented for clinical evaluation.'}
              </div>
            </div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; background:#FAFBFB;">
              <strong style="color:var(--text-primary); font-size:12px;">Objective (O)</strong>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px; line-height:1.4;">
                ${soap.objective || 'Physical examination within normal limits.'}
              </div>
            </div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; background:#FAFBFB;">
              <strong style="color:var(--text-primary); font-size:12px;">Assessment (A)</strong>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px; line-height:1.4;">
                ${soap.assessment || c.finalDiagnosis || 'Clinical impression documented.'}
              </div>
            </div>
            <div style="border:1px solid var(--border-light); border-radius:6px; padding:10px; background:#FAFBFB;">
              <strong style="color:var(--text-primary); font-size:12px;">Plan (P)</strong>
              <div style="font-size:12.5px; color:var(--text-secondary); margin-top:4px; line-height:1.4;">
                ${soap.plan || c.treatmentInstructions || 'Continue current maintenance therapy and lifestyle plan.'}
              </div>
            </div>
          </div>
        </div>

        <!-- Cancellation Reason if Cancelled -->
        ${isCancelled ? `
          <div style="margin-bottom:14px; background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:12px;">
            <strong style="color:#991B1B; font-size:12.5px;">Encounter Cancellation Reason:</strong>
            <p style="margin:4px 0 0 0; color:#7F1D1D; font-size:12px;">
              ${c.cancellationReason || 'Appointment cancelled prior to initiation.'}
            </p>
            ${c.cancelledBy ? `<div style="font-size:11px; color:#991B1B; margin-top:4px;">Logged by: ${c.cancelledBy} ${c.cancelledAt ? 'on ' + c.cancelledAt : ''}</div>` : ''}
          </div>
        ` : ''}

        <!-- Clinical Addenda Section -->
        ${addenda.length > 0 ? `
          <div style="margin-bottom:14px;">
            <div style="font-weight:600; font-size:12px; color:var(--text-secondary); margin-bottom:6px; text-transform:uppercase;">
              Clinical Addenda (${addenda.length})
            </div>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${addenda.map(a => `
                <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:10px 12px; font-size:12px;">
                  <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                    <strong style="color:#92400E;">Addendum · ${a.author || 'Dr. Sarah Bennett, MD'}</strong>
                    <span style="color:#B45309; font-size:11px;">${a.date} ${a.time}</span>
                  </div>
                  <div style="color:#78350F; line-height:1.4;">${a.text}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Digital Signature Stamp if completed -->
        ${isCompleted ? `
          <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; margin-top:16px;">
            <div style="display:flex; align-items:center; gap:8px;">
              <span style="color:#16A34A; font-size:16px;">✓</span>
              <div>
                <strong style="color:#166534; font-size:12.5px;">Digitally Signed & Locked</strong>
                <div style="font-size:11px; color:#15803D;">Electronic Signature: ${c.signedBy || 'Dr. Sarah Bennett, MD'} (${c.signedAt || (c.date + ' ' + c.time)})</div>
              </div>
            </div>
            <span class="tag-chip" style="font-size:10px; background:#DCFCE7; color:#166534;">Verified EHR Encounter</span>
          </div>
        ` : ''}
      </div>
    `;

    let footerHtml = `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`;
    if (isCompleted) {
      footerHtml += `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal(); MedoraActions.openAddAddendumModal('${c.id}');">
          ${MedoraComponents.getIcon('plus')} Add Clinical Addendum
        </button>
        <button class="btn btn-primary" onclick="window.print()">
          ${MedoraComponents.getIcon('printer')} Print Record
        </button>
      `;
    } else if (isScheduled) {
      footerHtml += `
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openConsultationWorkspace('${pId}', '${c.id}');">
          Start Consultation
        </button>
      `;
    } else if (isInProgress) {
      footerHtml += `
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openConsultationWorkspace('${pId}', '${c.id}');">
          Resume Consultation
        </button>
      `;
    } else if (isDraft) {
      footerHtml += `
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openConsultationWorkspace('${pId}', '${c.id}');">
          Edit Consultation
        </button>
      `;
    } else if (isCancelled) {
      footerHtml += `
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openBookAppointmentModal('${pId}');">
          Reschedule Encounter
        </button>
      `;
    }

    MedoraComponents.openModal({
      title: `Clinical Encounter Record — ${c.id}`,
      size: 'lg',
      bodyHtml: bodyHtml,
      footerHtml: footerHtml
    });
  }

  function openClinicalNotesModal(consultationId) {
    let c = MedoraStore.getConsultationById(consultationId);
    if (!c) {
      const consults = MedoraStore.getConsultations().filter(item => item.patientId === consultationId);
      if (consults.length > 0) {
        c = consults[0];
      } else {
        const p = MedoraStore.getPatientById(consultationId);
        if (p) {
          c = {
            id: 'CNS-' + Math.floor(100 + Math.random() * 900),
            patientId: p.id,
            patientName: p.name,
            chiefComplaint: p.conditions ? p.conditions[0] : 'Clinical Care Encounter',
            date: new Date().toISOString().split('T')[0],
            time: '10:00 AM',
            soap: {
              subjective: `Patient reports stable condition. Adherent to current therapeutic regimen for ${p.conditions ? p.conditions.join(', ') : 'chronic care'}. No acute exacerbations.`,
              objective: `Physical exam and remote telemetry parameters stable. BP: ${p.vitals && p.vitals.bp ? p.vitals.bp : '124/80 mmHg'}, HR: ${p.vitals && p.vitals.hr ? p.vitals.hr : '72 bpm'}, SpO2: 98%.`,
              assessment: `${p.conditions ? p.conditions.join(', ') : 'Stable'}. Disease state under active outpatient management.`,
              plan: 'Continue maintenance pharmacotherapy. Reinforce dietary sodium and glycemic precautions. Routine scheduled surveillance.'
            }
          };
        }
      }
    }
    if (!c) return;
    const soap = c.soap || {};
    MedoraComponents.openModal({
      title: `Clinical Notes — ${c.patientName} (${c.id})`,
      size: 'lg',
      bodyHtml: `
        <div style="font-size: 13px;">
          <div style="margin-bottom:12px; padding-bottom:8px; border-bottom:1px solid var(--border-color);">
            <strong>Chief Complaint:</strong> ${c.chiefComplaint || 'Routine Care'}
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Encounter Date: ${c.date} ${c.time} · Provider: Dr. Sarah Bennett, MD</div>
          </div>
          <div style="display:flex; flex-direction:column; gap:12px;">
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
              <strong style="color:var(--text-primary);">Subjective (S)</strong>
              <p style="margin:4px 0 0 0; color:var(--text-secondary); line-height:1.5;">${soap.subjective || 'No subjective complaints recorded.'}</p>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
              <strong style="color:var(--text-primary);">Objective (O)</strong>
              <p style="margin:4px 0 0 0; color:var(--text-secondary); line-height:1.5;">${soap.objective || 'Physical exam normal.'}</p>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
              <strong style="color:var(--text-primary);">Assessment (A)</strong>
              <p style="margin:4px 0 0 0; color:var(--text-secondary); line-height:1.5;">${soap.assessment || 'Assessment completed.'}</p>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
              <strong style="color:var(--text-primary);">Plan (P)</strong>
              <p style="margin:4px 0 0 0; color:var(--text-secondary); line-height:1.5;">${soap.plan || 'Plan executed.'}</p>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openConsultationDetailsModal('${c.id}');">View Complete Record</button>
      `
    });
  }

  function openAddAddendumModal(consultationId) {
    const c = MedoraStore.getConsultationById(consultationId);
    if (!c) return;

    MedoraComponents.openModal({
      title: `Append Clinical Addendum — ${c.patientName} (${c.id})`,
      size: 'md',
      bodyHtml: `
        <form id="addendum-form">
          <div style="background:#F8FAFC; border:1px solid var(--border-color); border-radius:6px; padding:10px; margin-bottom:14px; font-size:12px;">
            <div>Target Record: <strong>${c.id}</strong> · ${c.date} (${c.type})</div>
            <div>Signed by: <strong>${c.signedBy || 'Dr. Sarah Bennett, MD'}</strong></div>
            <div style="color:var(--text-muted); font-size:11px; margin-top:2px;">Original signed encounter remains locked. Addendum will be permanently appended and timestamped.</div>
          </div>
          <div class="form-group" style="margin-bottom:12px;">
            <label class="form-label">Clinical Addendum Note <span class="required">*</span></label>
            <textarea class="form-control" id="addendum-text" rows="4" placeholder="Enter additional clinical findings, test results, or clarifying notes..." required></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Reason for Addendum</label>
            <input type="text" class="form-control" id="addendum-reason" value="Supplementary clinical documentation & lab correlation" />
          </div>
        </form>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-save-addendum">Save & Sign Addendum</button>
      `,
      onRender: (modalEl) => {
        modalEl.querySelector('#btn-save-addendum').onclick = () => {
          const text = modalEl.querySelector('#addendum-text').value.trim();
          const reason = modalEl.querySelector('#addendum-reason').value.trim();
          if (!text) {
            MedoraComponents.showToast('Please enter the addendum text.', 'warning');
            return;
          }
          MedoraStore.addConsultationAddendum(c.id, { text, reason });
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Clinical addendum signed and appended.', 'success');
          if (window.PatientsPage && window.PatientsPage.render) {
            const pageContainer = document.getElementById('page-content');
            if (pageContainer) window.PatientsPage.render(pageContainer);
          }
        };
      }
    });
  }

  function openCancellationReasonModal(consultationId) {
    const c = MedoraStore.getConsultationById(consultationId);
    if (!c) return;

    MedoraComponents.openModal({
      title: `Cancellation Details — ${c.patientName} (${c.id})`,
      size: 'md',
      bodyHtml: `
        <div style="font-size:13px;">
          <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:14px; margin-bottom:14px;">
            <div style="font-size:11px; font-weight:700; color:#991B1B; text-transform:uppercase;">Reason for Cancellation</div>
            <p style="margin:6px 0 0 0; color:#7F1D1D; font-size:13.5px; line-height:1.4;">
              ${c.cancellationReason || 'Patient requested cancellation prior to clinical encounter.'}
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12px;">
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;">
              <span class="text-sub">Cancelled By</span>
              <div style="font-weight:600; margin-top:2px;">${c.cancelledBy || 'Patient / Clinic Staff'}</div>
            </div>
            <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:8px 10px;">
              <span class="text-sub">Cancellation Time</span>
              <div style="font-weight:600; margin-top:2px;">${c.cancelledAt || (c.date + ' ' + c.time)}</div>
            </div>
          </div>
        </div>
      `,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openBookAppointmentModal('${c.patientId}');">
          Reschedule Patient
        </button>
      `
    });
  }

  function openPreviousVitalsModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;
    const v = patient.vitals || {};
    const history = (patient.previousVitals && patient.previousVitals.length > 0) ? patient.previousVitals : (patient.vitalsHistory || [
      { date: 'Today, 09:15 AM', bp: v.bp || '128/82', hr: v.hr || '72 bpm', pulse: v.pulse || '72 bpm', rr: v.rr || '16', spo2: v.spo2 || '98%', temp: v.temp || '98.4 °F', weight: v.weight || '76 kg', height: v.height || '178 cm', bmi: v.bmi || '24.0', bg: v.bloodGlucose || v.bg || '104 mg/dL', cholesterol: v.cholesterol || '178 mg/dL', recordedBy: 'Dr. Sarah Jenkins' },
      { date: '2026-02-14 10:30 AM', bp: '132/86 mmHg', hr: '76 bpm', pulse: '76 bpm', rr: '18', spo2: '97%', temp: '98.6 °F', weight: '76.8 kg', height: '178 cm', bmi: '24.2', bg: '112 mg/dL', cholesterol: '184 mg/dL', recordedBy: 'Dr. Sarah Jenkins' },
      { date: '2026-01-10 02:15 PM', bp: '138/90 mmHg', hr: '80 bpm', pulse: '80 bpm', rr: '18', spo2: '96%', temp: '98.5 °F', weight: '77.5 kg', height: '178 cm', bmi: '24.5', bg: '118 mg/dL', cholesterol: '192 mg/dL', recordedBy: 'Dr. Robert Chen' }
    ]);

    const content = `
      <div style="font-size: 13px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-color);">
          <div>
            <strong>${patient.name}</strong> · MRN: <span style="font-family:monospace;">${patient.mrn || patient.id}</span> · ${patient.age || '58'}y ${patient.gender || 'Male'}
          </div>
          <span class="badge badge-neutral">${history.length} Clinical Records</span>
        </div>
        <div class="table-responsive" style="max-height: 400px; overflow-y: auto;">
          <table class="table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>BP (mmHg)</th>
                <th>HR / Pulse</th>
                <th>RR</th>
                <th>SpO2</th>
                <th>Temp</th>
                <th>Weight / Ht</th>
                <th>BMI</th>
                <th>Glucose</th>
                <th>Cholesterol</th>
                <th>Recorded By</th>
              </tr>
            </thead>
            <tbody>
              ${history.map(h => `
                <tr>
                  <td style="font-weight:600; font-size:12px;">${h.date} ${h.time || ''}</td>
                  <td><span class="tag-chip" style="font-weight:600;">${h.bp || '-'}</span></td>
                  <td>${h.hr || h.pulse || '-'}</td>
                  <td>${h.rr || '-'}</td>
                  <td>${h.spo2 || '-'}</td>
                  <td>${h.temp || '-'}</td>
                  <td>${h.weight || '-'} / ${h.height || '-'}</td>
                  <td><strong style="color:var(--text-primary);">${h.bmi || '-'}</strong></td>
                  <td>${h.bg || '-'}</td>
                  <td>${h.cholesterol || '-'}</td>
                  <td style="font-size:11px; color:var(--text-muted);">${h.recordedBy || 'Attending Physician'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Review Previous Vitals & Longitudinal Readings',
      size: 'lg',
      bodyHtml: content,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openVitalTrendsModal('${patient.id}');">View Vital Trends</button>
      `
    });
  }

  function openVitalTrendsModal(patientId) {
    const patient = MedoraStore.getPatientById(patientId);
    if (!patient) return;
    const v = patient.vitals || {};

    const content = `
      <div style="font-size: 13px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; padding-bottom:12px; border-bottom:1px solid var(--border-color);">
          <div>
            <strong>${patient.name}</strong> · MRN: <span style="font-family:monospace;">${patient.mrn || patient.id}</span> · Clinical Vital Sign Trajectories
          </div>
          <span class="badge badge-success">Overall Hemodynamics Stable</span>
        </div>

        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;">
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Blood Pressure Trend</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.bp || '128/82 mmHg'}</div>
            <div style="font-size:11.5px; color:#10B981; font-weight:500;">↓ -10 mmHg systolic vs 60-day baseline</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">Target: &lt;130/80 mmHg (AHA Guideline)</div>
          </div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Heart Rate & Rhythm</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.hr || '72 bpm'}</div>
            <div style="font-size:11.5px; color:#10B981; font-weight:500;">✓ Normal Sinus Rhythm (60-100 bpm)</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">Pulse amplitude: 2+ Normal bilateral</div>
          </div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Oxygenation & Resp</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.spo2 || '98%'} · ${v.rr || '16 /min'}</div>
            <div style="font-size:11.5px; color:#10B981; font-weight:500;">✓ Ambient Room Air Saturation</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">Unlabored respiratory effort</div>
          </div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Body Mass Index (BMI)</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.bmi || '24.2'} kg/m²</div>
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">Wt: ${v.weight || '76 kg'} · Ht: ${v.height || '178 cm'}</div>
            <div style="font-size:11px; color:#10B981; margin-top:4px;">Normal Weight Range (18.5 - 24.9)</div>
          </div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Blood Glucose Level</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.bloodGlucose || v.bg || '104 mg/dL'}</div>
            <div style="font-size:11.5px; color:#10B981; font-weight:500;">Fasting Reading (Target &lt; 100-125)</div>
            <div style="font-size:11px; color:var(--text-secondary); margin-top:4px;">HbA1c Equivalent: ~5.6%</div>
          </div>
          <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px;">
            <div style="font-size:11px; color:var(--text-muted); font-weight:600; text-transform:uppercase;">Temperature & Lipids</div>
            <div style="font-size:18px; font-weight:700; margin:4px 0;">${v.temp || '98.4 °F'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); font-weight:500;">Total Chol: ${v.cholesterol || '178 mg/dL'}</div>
            <div style="font-size:11px; color:#10B981; margin-top:4px;">Afebrile · Desirable Lipid Profile</div>
          </div>
        </div>

        <div class="card" style="padding:14px; background:#F8FAFC; border:1px solid var(--border-color);">
          <div style="font-weight:600; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            ${MedoraComponents.getIcon('activity')} Longitudinal Clinical Assessment
          </div>
          <p style="font-size:12px; color:var(--text-secondary); margin:0; line-height:1.5;">
            Hemodynamic parameters demonstrate consistent stability over the trailing 90-day observation window. Pharmacotherapy adherence is correlated with normalized systemic blood pressure and fasting glycemic control. No acute clinical intervention required at this interval.
          </p>
        </div>
      </div>
    `;

    MedoraComponents.openModal({
      title: 'Vital Sign Trends & Longitudinal Trajectory Analysis',
      size: 'lg',
      bodyHtml: content,
      footerHtml: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); MedoraActions.openPreviousVitalsModal('${patient.id}');">Review Historical Records</button>
      `
    });
  }

  return {
    openBookAppointmentModal,
    openAddWalkInModal,
    openRescheduleModal,
    confirmCancelAppointment,
    openBarcodeScanModal,
    openConsultationWorkspace,
    openConsultationDetailsModal,
    openClinicalNotesModal,
    openAddAddendumModal,
    openCancellationReasonModal,
    openPreviousVitalsModal,
    openVitalTrendsModal,
    openNewPrescriptionModal,
    openPrintPrescriptionModal,
    openCreateDiagnosticOrderModal,
    openLabResultsModal,
    openImagingReportModal,
    openCreateCarePlanModal,
    openCreateCareProgramModal: () => window.CareManagementPage && window.CareManagementPage.openCreateCareProgramModal && window.CareManagementPage.openCreateCareProgramModal(),
    openCreateTaskModal,
    openCreateReferralModal,
    openResolveAlertModal,
    openEscalateModal: (pId) => window.PatientsPage && window.PatientsPage.openEscalateModal && window.PatientsPage.openEscalateModal(pId),
    openConsentDetailsModal: (id) => window.AppointmentsPage && window.AppointmentsPage.openConsentDetailsModal(id),
    openRequestAdditionalAccessModal: (pId, id) => window.AppointmentsPage && window.AppointmentsPage.openRequestAdditionalAccessModal(pId, id)
  };
})();
