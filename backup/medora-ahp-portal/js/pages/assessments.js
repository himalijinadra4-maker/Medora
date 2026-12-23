/**
 * MEDORA AHP PORTAL — DYNAMIC ASSESSMENT & DOCUMENTATION (AHP-P1-006)
 * Automatically loads template matching verified registered discipline.
 * Strictly enforces BLANK unrecorded fields, units, mandatory flags, and amendments.
 */

window.AssessmentsPage = (function() {
  'use strict';

  let activeTab = 'assessments';
  let searchQ = '';
  let statusFilter = 'All';

  function render(container, params) {
    if (params && params.tab) activeTab = params.tab;
    if (params && params.action === 'new') {
      renderNewAssessmentFlow(container, params.patientId || '');
      return;
    }
    if (params && params.view) {
      const rec = MedoraStore.getAssessments().find(a => a.id === params.view);
      if (rec) { renderAssessmentDetail(container, rec); return; }
    }
    renderLanding(container);
  }

  function renderLanding(container) {
    const esc = MedoraComponents.esc;
    const user = MedoraStore.getCurrentUser();
    const tpl = MedoraStore.getDisciplineTemplate();
    const assessments = MedoraStore.getAssessments().filter(a => {
      const qOk = !searchQ || a.patientName.toLowerCase().includes(searchQ) || a.mrn.toLowerCase().includes(searchQ);
      const sOk = statusFilter === 'All' || a.status === statusFilter;
      return qOk && sOk;
    });
    const sessionNotes = MedoraStore.getSessionNotes();
    const progressNotes = MedoraStore.getProgressNotes();
    const attachments = MedoraStore.getAttachments();

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Assessment &amp; Documentation</h1>
          <div class="text-sub">Registered Discipline Template: <strong>${esc(user.discipline)}</strong> (${esc(tpl.version)})</div>
        </div>
        <div class="ahp-page-header-actions">
          <button class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddSessionNoteModal()">Add Session Note</button>
          <button class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddProgressNoteModal()">Add Progress Note</button>
          <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('assessments?action=new')">${MedoraComponents.getIcon('plus')} New Assessment</button>
        </div>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'assessments' ? 'active' : ''}" onclick="AssessmentsPage.setTab('assessments')">Assessments (${assessments.length})</button>
          <button class="ahp-tab ${activeTab === 'session-notes' ? 'active' : ''}" onclick="AssessmentsPage.setTab('session-notes')">Session Notes (${sessionNotes.length})</button>
          <button class="ahp-tab ${activeTab === 'progress-notes' ? 'active' : ''}" onclick="AssessmentsPage.setTab('progress-notes')">Progress Notes (${progressNotes.length})</button>
          <button class="ahp-tab ${activeTab === 'attachments' ? 'active' : ''}" onclick="AssessmentsPage.setTab('attachments')">Attachments (${attachments.length})</button>
        </div>

        ${activeTab === 'assessments' ? `
          <div class="ahp-toolbar">
            <div class="ahp-search-box">${MedoraComponents.getIcon('search')}<input class="form-control" id="asm-search" value="${esc(searchQ)}" placeholder="Search patient or MRN..." /></div>
            <select class="form-control" id="asm-status">
              <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
              <option value="Draft" ${statusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
              <option value="Submitted" ${statusFilter === 'Submitted' ? 'selected' : ''}>Submitted</option>
            </select>
          </div>
          ${assessments.length === 0 ? `<div class="ahp-empty-state">No assessments recorded in this facility context.</div>` : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Patient Name</th><th>MRN</th><th>Assessment Type</th><th>Date</th><th>Professional</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
                <tbody>
                  ${assessments.map(a => `
                    <tr>
                      <td class="semibold">${esc(a.patientName)}</td>
                      <td class="text-mono">${esc(a.mrn)}</td>
                      <td>${esc(a.assessmentType)}</td>
                      <td>${esc(a.date)}</td>
                      <td>${esc(a.professional)}</td>
                      <td>${MedoraComponents.renderBadge(a.status)}</td>
                      <td style="text-align:right;">
                        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments?view=${a.id}')">${a.status === 'Draft' ? 'Edit Draft' : 'View Details'}</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}

        ${activeTab === 'session-notes' ? `
          ${sessionNotes.length === 0 ? '<div class="ahp-empty-state">No session notes recorded.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Date</th><th>Patient</th><th>Session</th><th>Plan</th><th>Interventions</th><th>Patient Response</th></tr></thead>
                <tbody>
                  ${sessionNotes.map(n => `
                    <tr>
                      <td>${esc(n.sessionDate)}</td>
                      <td class="semibold">${esc(n.patientName)}</td>
                      <td class="text-mono">${esc(n.linkedSessionId || '—')}</td>
                      <td class="text-mono">${esc(n.linkedPlanId || '—')}</td>
                      <td>${esc(n.interventions)}</td>
                      <td>${esc(n.patientResponse)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}

        ${activeTab === 'progress-notes' ? `
          ${progressNotes.length === 0 ? '<div class="ahp-empty-state">No progress notes recorded.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Review Date</th><th>Patient</th><th>Plan</th><th>Goal Progress</th><th>Next Review</th></tr></thead>
                <tbody>
                  ${progressNotes.map(n => `
                    <tr>
                      <td>${esc(n.reviewDate)}</td>
                      <td class="semibold">${esc(n.patientName)}</td>
                      <td class="text-mono">${esc(n.linkedPlanId || '—')}</td>
                      <td>${esc(n.goalProgress)}</td>
                      <td>${esc(n.nextReviewDate || '—')}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}

        ${activeTab === 'attachments' ? `
          <div style="margin-bottom:12px;"><button class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddAttachmentModal()">${MedoraComponents.getIcon('paperclip')} Upload Attachment</button></div>
          ${attachments.length === 0 ? '<div class="ahp-empty-state">No attachments uploaded.</div>' : `
            <table class="table">
              <thead><tr><th>File Name</th><th>Patient</th><th>Category</th><th>Uploaded By</th><th>Date</th></tr></thead>
              <tbody>${attachments.map(att => `<tr><td class="semibold">${esc(att.fileName)}</td><td>${esc(att.patientName)}</td><td>${esc(att.category)}</td><td>${esc(att.uploadedBy)}</td><td>${esc(att.date)}</td></tr>`).join('')}</tbody>
            </table>
          `}
        ` : ''}
      </div>
    `;

    const si = document.getElementById('asm-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); renderLanding(container); };
    const sf = document.getElementById('asm-status');
    if (sf) sf.onchange = (e) => { statusFilter = e.target.value; renderLanding(container); };
  }

  function renderNewAssessmentFlow(container, prePatientId, existingDraft) {
    const esc = MedoraComponents.esc;
    const user = MedoraStore.getCurrentUser();
    const tpl = MedoraStore.getDisciplineTemplate(user.discipline);
    const patients = MedoraStore.getPatients();
    const initialPid = existingDraft ? existingDraft.patientId : prePatientId;
    const draftData = existingDraft ? existingDraft.data : {};

    container.innerHTML = `
      <div style="margin-bottom:10px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraStore.setDirty(false); MedoraRouter.navigate('assessments')">${MedoraComponents.getIcon('chevronLeft')} Back to Assessments</button>
      </div>
      <div class="card">
        <div class="card-header">
          <div>
            <h2 style="margin:0;">${esc(tpl.title)}</h2>
            <div class="text-sub">Template ID: <span class="text-mono">${esc(tpl.version)}</span> · Automatically loaded for verified discipline <strong>${esc(user.discipline)}</strong></div>
          </div>
          ${MedoraComponents.renderBadge(existingDraft ? 'Draft' : 'New')}
        </div>

        <form id="asm-form">
          <div class="ahp-form-grid" style="margin-bottom:16px; padding-bottom:14px; border-bottom:1px solid var(--border-light);">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Select Authorized Patient <span class="required">*</span></label>
              <select class="form-control" id="asm-patient" ${existingDraft ? 'disabled' : ''} required>
                <option value="">-- Choose Patient --</option>
                ${patients.map(p => `<option value="${p.id}" ${p.id === initialPid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0; display:flex; align-items:flex-end;">
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; cursor:pointer; padding:8px 10px; background:var(--facility-secondary); border:1px solid var(--border-color); border-radius:6px; width:100%;">
                <input type="checkbox" id="asm-verify" ${existingDraft ? 'checked' : ''} required />
                <span>I confirm patient identity and active consent for this assessment.</span>
              </label>
            </div>
          </div>

          <div class="ahp-form-grid">
            ${tpl.fields.map(f => {
              const val = draftData[f.key] != null ? String(draftData[f.key]) : '';
              const labelHtml = `${esc(f.label)} ${f.unit ? `<span class="field-unit">(${esc(f.unit)})</span>` : ''} ${f.required ? '<span class="required">*</span>' : '<span class="field-unit">(optional)</span>'}`;
              const fullCls = f.type === 'textarea' ? 'ahp-form-full' : '';
              if (f.type === 'textarea') {
                return `<div class="form-group ${fullCls}"><label class="form-label">${labelHtml}</label><textarea class="form-control asm-field" data-key="${f.key}" data-req="${f.required ? 1 : 0}" placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea></div>`;
              }
              if (f.type === 'select') {
                return `<div class="form-group"><label class="form-label">${labelHtml}</label><select class="form-control asm-field" data-key="${f.key}" data-req="${f.required ? 1 : 0}">${f.options.map(o => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o || '-- Unrecorded --')}</option>`).join('')}</select></div>`;
              }
              return `<div class="form-group"><label class="form-label">${labelHtml}</label><input type="${f.type}" class="form-control asm-field" data-key="${f.key}" data-req="${f.required ? 1 : 0}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''} ${f.step ? `step="${f.step}"` : ''} value="${esc(val)}" placeholder="${esc(f.placeholder || '')}" /></div>`;
            }).join('')}
          </div>

          <div class="ahp-proto-note">Clinical documentation rule: All unrecorded measurements and scores remain blank. Zero is never substituted for an unknown value.</div>

          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
            <button type="button" class="btn btn-secondary" id="btn-save-draft">Save Draft</button>
            <button type="submit" class="btn btn-primary" id="btn-submit-asm">Submit Assessment</button>
          </div>
        </form>
      </div>
    `;

    const form = document.getElementById('asm-form');
    form.addEventListener('input', () => MedoraStore.setDirty(true));

    function collectData() {
      const data = {};
      document.querySelectorAll('.asm-field').forEach(el => {
        data[el.getAttribute('data-key')] = el.value.trim();
      });
      return data;
    }

    document.getElementById('btn-save-draft').onclick = () => {
      const pid = document.getElementById('asm-patient').value;
      if (!pid) { MedoraComponents.showToast('Please select a patient first.', 'error'); return; }
      const saved = MedoraStore.saveAssessment({ id: existingDraft ? existingDraft.id : null, patientId: pid, data: collectData(), status: 'Draft' });
      if (saved) {
        MedoraComponents.showToast(`Draft saved (${saved.id}).`, 'success');
        MedoraRouter.navigate('assessments');
      }
    };

    form.onsubmit = (e) => {
      e.preventDefault();
      const pid = document.getElementById('asm-patient').value;
      if (!pid || !document.getElementById('asm-verify').checked) {
        MedoraComponents.showToast('Select a patient and verify identity/consent before submitting.', 'error');
        return;
      }
      let missing = false;
      document.querySelectorAll('.asm-field').forEach(el => {
        if (el.getAttribute('data-req') === '1' && !el.value.trim()) missing = true;
      });
      if (missing) {
        MedoraComponents.showToast('Please complete all mandatory (*) fields before submitting.', 'error');
        return;
      }
      const saved = MedoraStore.saveAssessment({ id: existingDraft ? existingDraft.id : null, patientId: pid, data: collectData(), status: 'Submitted' });
      if (saved) {
        MedoraComponents.showToast(`Assessment ${saved.id} submitted and locked.`, 'success');
        MedoraRouter.navigate('assessments?view=' + saved.id);
      }
    };
  }

  function renderAssessmentDetail(container, rec) {
    if (rec.status === 'Draft') {
      renderNewAssessmentFlow(container, rec.patientId, rec);
      return;
    }
    const esc = MedoraComponents.esc;
    const tpl = MedoraStore.getDisciplineTemplate(rec.discipline);

    container.innerHTML = `
      <div style="margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments')">${MedoraComponents.getIcon('chevronLeft')} Back to Assessments</button>
        <div class="flex gap-2">
          <button class="btn btn-secondary btn-sm" id="btn-add-amend">Add Amendment</button>
          <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?action=new&patientId=${rec.patientId}&assessmentId=${rec.id}')">Create Therapy Plan</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 style="margin:0;">${esc(rec.assessmentType)} — <span class="text-mono">${esc(rec.id)}</span></h2>
            <div class="text-sub">Patient: <strong>${esc(rec.patientName)}</strong> (${esc(rec.mrn)}) · Assessed by ${esc(rec.professional)} on ${esc(rec.date)}</div>
          </div>
          ${MedoraComponents.renderBadge(rec.status)}
        </div>

        <div class="ahp-form-grid">
          ${tpl.fields.map(f => {
            const v = rec.data && rec.data[f.key] ? rec.data[f.key] : '';
            return `<div class="${f.type === 'textarea' ? 'ahp-form-full' : ''}" style="padding:8px 10px; background:#FAFCFD; border:1px solid var(--border-light); border-radius:6px;">
              <div class="text-sub" style="font-size:11px; font-weight:600;">${esc(f.label)} ${f.unit ? `(${esc(f.unit)})` : ''}</div>
              <div style="margin-top:2px; font-size:13px;">${v ? esc(v) : '<span class="text-muted">Not recorded</span>'}</div>
            </div>`;
          }).join('')}
        </div>

        <div style="margin-top:18px; padding-top:14px; border-top:1px solid var(--border-color);">
          <h3 style="margin-bottom:8px;">Record Amendments (${(rec.amendments || []).length})</h3>
          ${(rec.amendments || []).length === 0 ? '<div class="text-sub">No amendments appended. Submitted clinical records are preserved without silent overwrite.</div>' :
            rec.amendments.map(am => `<div style="padding:8px 10px; background:var(--warning-bg); border:1px solid #FDE68A; border-radius:6px; margin-bottom:6px; font-size:12.5px;"><strong>${esc(am.date)} ${esc(am.time)} — ${esc(am.author)}:</strong> ${esc(am.note)}</div>`).join('')}
        </div>
      </div>
    `;

    document.getElementById('btn-add-amend').onclick = () => {
      MedoraComponents.showModal({
        title: 'Add Clinical Amendment',
        size: 'sm',
        body: `<div class="form-group"><label class="form-label">Amendment Note <span class="required">*</span></label><textarea class="form-control" id="amend-text" placeholder="Enter addendum / correction reason..."></textarea></div>`,
        footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-amend">Save Amendment</button>`
      });
      document.getElementById('btn-save-amend').onclick = () => {
        const txt = document.getElementById('amend-text').value.trim();
        if (!txt) { MedoraComponents.showToast('Amendment text is required.', 'error'); return; }
        MedoraStore.addAssessmentAmendment(rec.id, txt);
        MedoraComponents.closeModal();
        MedoraComponents.showToast('Amendment appended to record.', 'success');
        renderAssessmentDetail(container, MedoraStore.getAssessments().find(a => a.id === rec.id));
      };
    };
  }

  function openAddSessionNoteModal(prePatientId, preSessionId) {
    const patients = MedoraStore.getPatients();
    const plans = MedoraStore.getTherapyPlans();
    const sessions = MedoraStore.getSessions();
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: 'Add Session Note',
      body: `
        <form id="sn-form" class="ahp-form-grid">
          <div class="form-group"><label class="form-label">Patient <span class="required">*</span></label><select class="form-control" id="sn-pat" required><option value="">-- Select --</option>${patients.map(p => `<option value="${p.id}" ${p.id === prePatientId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Linked Session</label><select class="form-control" id="sn-ses"><option value="">-- Optional --</option>${sessions.map(s => `<option value="${s.id}" ${s.id === preSessionId ? 'selected' : ''}>${esc(s.id)} — ${esc(s.date)} ${esc(s.startTime)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Session Date <span class="required">*</span></label><input type="date" class="form-control" id="sn-date" value="${MedoraAHPData.TODAY}" required /></div>
          <div class="form-group"><label class="form-label">Linked Therapy Plan</label><select class="form-control" id="sn-plan"><option value="">-- Optional --</option>${plans.map(p => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></div>
          <div class="form-group ahp-form-full"><label class="form-label">Interventions Performed <span class="required">*</span></label><textarea class="form-control" id="sn-int" required placeholder="Document interventions performed..."></textarea></div>
          <div class="form-group ahp-form-full"><label class="form-label">Patient Response <span class="required">*</span></label><textarea class="form-control" id="sn-resp" required placeholder="Document patient tolerance and response..."></textarea></div>
          <div class="form-group"><label class="form-label">Clinical Observations</label><textarea class="form-control" id="sn-obs"></textarea></div>
          <div class="form-group"><label class="form-label">Next Steps</label><textarea class="form-control" id="sn-next"></textarea></div>
        </form>
      `,
      footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-sn">Save Session Note</button>`
    });
    document.getElementById('btn-save-sn').onclick = () => {
      const pid = document.getElementById('sn-pat').value;
      const intr = document.getElementById('sn-int').value.trim();
      const resp = document.getElementById('sn-resp').value.trim();
      if (!pid || !intr || !resp) { MedoraComponents.showToast('Complete required fields.', 'error'); return; }
      MedoraStore.addSessionNote({
        patientId: pid,
        linkedSessionId: document.getElementById('sn-ses').value,
        sessionDate: document.getElementById('sn-date').value,
        linkedPlanId: document.getElementById('sn-plan').value,
        interventions: intr,
        patientResponse: resp,
        clinicalObservations: document.getElementById('sn-obs').value.trim(),
        nextSteps: document.getElementById('sn-next').value.trim()
      });
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Session note saved.', 'success');
      activeTab = 'session-notes';
      MedoraRouter.resolve();
    };
  }

  function openAddProgressNoteModal(prePatientId, prePlanId) {
    const patients = MedoraStore.getPatients();
    const plans = MedoraStore.getTherapyPlans();
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: 'Add Progress Note',
      body: `
        <div class="ahp-form-grid">
          <div class="form-group"><label class="form-label">Patient <span class="required">*</span></label><select class="form-control" id="pn-pat"><option value="">-- Select --</option>${patients.map(p => `<option value="${p.id}" ${p.id === prePatientId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Linked Therapy Plan</label><select class="form-control" id="pn-plan"><option value="">-- Optional --</option>${plans.map(p => `<option value="${p.id}" ${p.id === prePlanId ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Review Date <span class="required">*</span></label><input type="date" class="form-control" id="pn-date" value="${MedoraAHPData.TODAY}" /></div>
          <div class="form-group"><label class="form-label">Next Review Date</label><input type="date" class="form-control" id="pn-next" /></div>
          <div class="form-group ahp-form-full"><label class="form-label">Goal Progress <span class="required">*</span></label><textarea class="form-control" id="pn-prog" placeholder="Describe observed progress toward therapy goals..."></textarea></div>
          <div class="form-group"><label class="form-label">Observed Changes</label><textarea class="form-control" id="pn-chg"></textarea></div>
          <div class="form-group"><label class="form-label">Challenges</label><textarea class="form-control" id="pn-chal"></textarea></div>
          <div class="form-group ahp-form-full"><label class="form-label">Recommendations</label><textarea class="form-control" id="pn-rec"></textarea></div>
        </div>
      `,
      footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-pn">Save Progress Note</button>`
    });
    document.getElementById('btn-save-pn').onclick = () => {
      const pid = document.getElementById('pn-pat').value;
      const prog = document.getElementById('pn-prog').value.trim();
      if (!pid || !prog) { MedoraComponents.showToast('Patient and Goal Progress are required.', 'error'); return; }
      MedoraStore.addProgressNote({
        patientId: pid,
        linkedPlanId: document.getElementById('pn-plan').value,
        reviewDate: document.getElementById('pn-date').value,
        goalProgress: prog,
        observedChanges: document.getElementById('pn-chg').value.trim(),
        challenges: document.getElementById('pn-chal').value.trim(),
        recommendations: document.getElementById('pn-rec').value.trim(),
        nextReviewDate: document.getElementById('pn-next').value
      });
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Progress note saved.', 'success');
      activeTab = 'progress-notes';
      MedoraRouter.resolve();
    };
  }

  function openAddAttachmentModal() {
    const patients = MedoraStore.getPatients();
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: 'Attach Clinical File (Simulated)',
      size: 'sm',
      body: `
        <div class="form-group"><label class="form-label">Patient <span class="required">*</span></label><select class="form-control" id="att-pat">${patients.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label class="form-label">File Name <span class="required">*</span></label><input type="text" class="form-control" id="att-name" placeholder="e.g., Gait_Video_Notes.pdf" /></div>
        <div class="form-group"><label class="form-label">Category</label><select class="form-control" id="att-cat"><option>Clinical Image</option><option>Home Exercise Sheet</option><option>Diagnostic Summary</option></select></div>
      `,
      footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" id="btn-save-att">Attach File</button>`
    });
    document.getElementById('btn-save-att').onclick = () => {
      const fn = document.getElementById('att-name').value.trim();
      if (!fn) { MedoraComponents.showToast('Enter a file name.', 'error'); return; }
      MedoraStore.addAttachment({ patientId: document.getElementById('att-pat').value, fileName: fn, category: document.getElementById('att-cat').value });
      MedoraComponents.closeModal();
      MedoraComponents.showToast('Attachment added.', 'success');
      activeTab = 'attachments';
      MedoraRouter.resolve();
    };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, openAddSessionNoteModal, openAddProgressNoteModal, openAddAttachmentModal };
})();
