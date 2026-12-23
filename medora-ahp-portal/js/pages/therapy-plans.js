/**
 * MEDORA AHP PORTAL — THERAPY PLAN MANAGEMENT (AHP-P1-007)
 * Goals are never auto-marked achieved when sessions finish.
 * Closing a plan strictly requires a closure reason and outcome summary.
 */

window.TherapyPlansPage = (function() {
  'use strict';

  let activeTab = 'Active';
  let searchQ = '';

  function render(container, params) {
    if (params && params.action === 'new') {
      openCreateModal(params.patientId || '', params.assessmentId || '');
    }
    if (params && params.id) {
      const plan = MedoraStore.getTherapyPlans().find(p => p.id === params.id);
      if (plan) { renderDetail(container, plan); return; }
    }
    renderLanding(container);
  }

  function renderLanding(container) {
    const esc = MedoraComponents.esc;
    const all = MedoraStore.getTherapyPlans();
    const list = all.filter(p => {
      const tOk = p.status === activeTab;
      const qOk = !searchQ || p.patientName.toLowerCase().includes(searchQ) || p.title.toLowerCase().includes(searchQ);
      return tOk && qOk;
    });

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Therapy Plans</h1>
          <div class="text-sub">Discipline-specific therapy plans linked to patient assessments and overall care plans.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="TherapyPlansPage.openCreateModal()">${MedoraComponents.getIcon('plus')} Create Therapy Plan</button>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'Active' ? 'active' : ''}" onclick="TherapyPlansPage.setTab('Active')">Active Plans (${all.filter(p => p.status === 'Active').length})</button>
          <button class="ahp-tab ${activeTab === 'Completed' ? 'active' : ''}" onclick="TherapyPlansPage.setTab('Completed')">Completed Plans (${all.filter(p => p.status === 'Completed').length})</button>
          <button class="ahp-tab ${activeTab === 'Closed' ? 'active' : ''}" onclick="TherapyPlansPage.setTab('Closed')">Closed Plans (${all.filter(p => p.status === 'Closed').length})</button>
        </div>

        <div class="ahp-toolbar">
          <div class="ahp-search-box">${MedoraComponents.getIcon('search')}<input class="form-control" id="tp-search" value="${esc(searchQ)}" placeholder="Search patient or therapy plan..." /></div>
        </div>

        ${list.length === 0 ? `<div class="ahp-empty-state">No ${activeTab.toLowerCase()} therapy plans in this context.</div>` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Plan ID</th><th>Patient</th><th>Therapy Plan</th><th>Discipline</th><th>Start Date</th><th>Next Review</th><th>Goal Progress</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${list.map(p => {
                  const tot = p.goals.length || 0;
                  const done = p.goals.filter(g => g.progressStatus === 'Achieved').length;
                  const pct = tot ? Math.round((done / tot) * 100) : 0;
                  return `
                    <tr>
                      <td class="text-mono">${esc(p.id)}</td>
                      <td class="semibold">${esc(p.patientName)}</td>
                      <td>${esc(p.title)}</td>
                      <td>${esc(p.discipline)}</td>
                      <td>${esc(p.startDate)}</td>
                      <td>${esc(p.reviewDate || '—')}</td>
                      <td><div class="ahp-progress-wrap"><div class="ahp-progress-bar"><div class="ahp-progress-fill" style="width:${pct}%"></div></div><span class="text-sub">${done}/${tot}</span></div></td>
                      <td>${MedoraComponents.renderBadge(p.status)}</td>
                      <td style="text-align:right;"><button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?id=${p.id}')">View Plan</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    const si = document.getElementById('tp-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); renderLanding(container); };
  }

  function renderDetail(container, plan) {
    const esc = MedoraComponents.esc;
    const sessions = MedoraStore.getSessions().filter(s => s.planId === plan.id);
    const notes = MedoraStore.getProgressNotes().filter(n => n.linkedPlanId === plan.id);

    container.innerHTML = `
      <div style="margin-bottom:10px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans')">${MedoraComponents.getIcon('chevronLeft')} Back to Therapy Plans</button>
        <div class="flex gap-2">
          <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('scheduling?action=book&patientId=${plan.patientId}&planId=${plan.id}')">Book Session</button>
          <button class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddProgressNoteModal('${plan.patientId}','${plan.id}')">Add Progress Note</button>
          ${plan.status === 'Active' ? `<button class="btn btn-outline-danger btn-sm" id="btn-close-plan">Close Therapy Plan</button>` : ''}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header">
          <div>
            <h2 style="margin:0;">${esc(plan.title)} <span class="text-mono text-sub">(${esc(plan.id)})</span></h2>
            <div class="text-sub">Patient: <strong>${esc(plan.patientName)}</strong> (${esc(plan.mrn)}) · ${esc(plan.discipline)} · Sessions Completed: <strong>${plan.sessionsCompleted || 0}</strong></div>
          </div>
          ${MedoraComponents.renderBadge(plan.status)}
        </div>
        <div class="ahp-form-grid">
          <div><span class="text-sub">Linked Overall Care Plan</span><div class="semibold">${esc(plan.linkedOverallCarePlan)}</div></div>
          <div><span class="text-sub">Schedule &amp; Next Review</span><div>${esc(plan.frequency)} · ${esc(plan.duration)} · Review: <strong>${esc(plan.reviewDate || '—')}</strong></div></div>
          <div class="ahp-form-full"><span class="text-sub">Treatment Objectives</span><div>${esc(plan.objectives)}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Planned Interventions</span><div>${esc(plan.interventions)}</div></div>
          ${plan.status === 'Closed' ? `<div class="ahp-form-full" style="padding:10px; background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px;"><strong>Closure Reason:</strong> ${esc(plan.closureReason)}<br/><strong>Outcome Summary:</strong> ${esc(plan.outcomeSummary)}</div>` : ''}
        </div>
      </div>

      <div class="card" style="margin-bottom:16px;">
        <div class="card-header"><div class="card-title">Therapy Goals (${plan.goals.length})</div><span class="text-sub">Update goal status manually based on clinical review</span></div>
        <table class="table">
          <thead><tr><th>Goal Description</th><th>Baseline</th><th>Expected Outcome</th><th>Target Date</th><th>Progress Status</th></tr></thead>
          <tbody>
            ${plan.goals.map(g => `
              <tr>
                <td class="semibold">${esc(g.description)}</td>
                <td>${esc(g.baseline)}</td>
                <td>${esc(g.expectedOutcome || '—')}</td>
                <td>${esc(g.targetDate || '—')}</td>
                <td>
                  ${plan.status === 'Active' ? `
                    <select class="form-control" style="height:30px; width:145px;" onchange="MedoraStore.updateGoalStatus('${plan.id}','${g.id}',this.value); MedoraComponents.showToast('Goal progress updated.','success');">
                      ${['Not Started', 'In Progress', 'On Hold', 'Achieved'].map(st => `<option value="${st}" ${g.progressStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  ` : MedoraComponents.renderBadge(g.progressStatus)}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="ahp-grid-equal">
        <div class="card">
          <div class="card-header"><div class="card-title">Linked Sessions (${sessions.length})</div></div>
          ${sessions.length === 0 ? '<div class="text-sub">No sessions linked to this plan yet.</div>' : `
            <table class="table">
              <thead><tr><th>Date</th><th>Time</th><th>Mode</th><th>Status</th></tr></thead>
              <tbody>${sessions.map(s => `<tr><td>${esc(s.date)}</td><td>${esc(s.startTime)}</td><td>${MedoraComponents.renderBadge(s.mode)}</td><td>${MedoraComponents.renderBadge(s.status)}</td></tr>`).join('')}</tbody>
            </table>
          `}
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Progress Notes (${notes.length})</div></div>
          ${notes.length === 0 ? '<div class="text-sub">No progress notes recorded yet.</div>' : notes.map(n => `<div style="padding:8px 0; border-bottom:1px solid var(--border-light);"><strong>${esc(n.reviewDate)}:</strong> ${esc(n.goalProgress)}</div>`).join('')}
        </div>
      </div>
    `;

    const closeBtn = document.getElementById('btn-close-plan');
    if (closeBtn) {
      closeBtn.onclick = () => {
        MedoraComponents.showModal({
          title: 'Close Therapy Plan',
          size: 'sm',
          body: `
            <div class="form-group"><label class="form-label">Closure Reason <span class="required">*</span></label><select class="form-control" id="cp-reason"><option value="">-- Select Reason --</option><option>Goals Achieved</option><option>Patient Discharged</option><option>Transferred to Another Facility</option><option>Patient Declined Further Care</option></select></div>
            <div class="form-group"><label class="form-label">Outcome Summary <span class="required">*</span></label><textarea class="form-control" id="cp-outcome" placeholder="Summarize clinical outcome at closure..."></textarea></div>
          `,
          footer: `<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-danger" id="btn-confirm-close">Close Plan</button>`
        });
        document.getElementById('btn-confirm-close').onclick = () => {
          const r = document.getElementById('cp-reason').value;
          const o = document.getElementById('cp-outcome').value.trim();
          if (!r || !o) { MedoraComponents.showToast('Closure reason and outcome summary are mandatory.', 'error'); return; }
          MedoraStore.closeTherapyPlan(plan.id, r, o);
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Therapy plan closed.', 'success');
          renderDetail(container, MedoraStore.getTherapyPlans().find(x => x.id === plan.id));
        };
      };
    }
  }

  function openCreateModal(prePid, preAsmId) {
    const patients = MedoraStore.getPatients();
    const assessments = MedoraStore.getAssessments();
    const esc = MedoraComponents.esc;
    let goals = [{ description: '', baseline: '', expectedOutcome: '', targetDate: '' }];

    function drawGoals() {
      const wrap = document.getElementById('tp-goals-list');
      if (!wrap) return;
      wrap.innerHTML = goals.map((g, idx) => `
        <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; margin-bottom:8px; background:#FAFCFD;">
          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
            <strong style="font-size:12px;">Goal #${idx + 1}</strong>
            ${goals.length > 1 ? `<button type="button" style="color:var(--critical); font-size:11.5px;" data-rm="${idx}">Remove Goal</button>` : ''}
          </div>
          <div class="ahp-form-grid">
            <input class="form-control g-desc" data-i="${idx}" placeholder="Goal description *" value="${esc(g.description)}" />
            <input class="form-control g-base" data-i="${idx}" placeholder="Baseline observation" value="${esc(g.baseline)}" />
            <input class="form-control g-exp" data-i="${idx}" placeholder="Expected outcome" value="${esc(g.expectedOutcome)}" />
            <input type="date" class="form-control g-dt" data-i="${idx}" value="${esc(g.targetDate)}" />
          </div>
        </div>
      `).join('');
      wrap.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
        syncGoals(); goals.splice(Number(b.getAttribute('data-rm')), 1); drawGoals();
      });
    }
    function syncGoals() {
      document.querySelectorAll('#tp-goals-list .g-desc').forEach(el => { goals[Number(el.dataset.i)].description = el.value; });
      document.querySelectorAll('#tp-goals-list .g-base').forEach(el => { goals[Number(el.dataset.i)].baseline = el.value; });
      document.querySelectorAll('#tp-goals-list .g-exp').forEach(el => { goals[Number(el.dataset.i)].expectedOutcome = el.value; });
      document.querySelectorAll('#tp-goals-list .g-dt').forEach(el => { goals[Number(el.dataset.i)].targetDate = el.value; });
    }

    MedoraComponents.showModal({
      title: 'Create Therapy Plan',
      size: 'lg',
      body: `
        <div class="ahp-form-grid">
          <div class="form-group">
            <label class="form-label">Select Existing Patient <span class="required">*</span></label>
            <select class="form-control" id="tp-pat">
              <option value="">-- Choose Patient --</option>
              ${patients.map(p => `<option value="${p.id}" ${p.id === prePid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Linked Assessment</label>
            <select class="form-control" id="tp-asm"><option value="">-- Select patient first --</option></select>
          </div>
          <div class="form-group ahp-form-full">
            <label class="form-label">Linked Overall Care Plan</label>
            <input class="form-control" id="tp-ocp" placeholder="Select a patient to load their overall care plan" />
          </div>
          <div class="form-group ahp-form-full"><label class="form-label">Therapy Plan Title <span class="required">*</span></label><input class="form-control" id="tp-title" placeholder="e.g., Post-Surgical Mobility Recovery Plan" /></div>
          <div class="form-group ahp-form-full"><label class="form-label">Treatment Objectives <span class="required">*</span></label><textarea class="form-control" id="tp-obj" placeholder="Define primary clinical objectives..."></textarea></div>
          <div class="form-group ahp-form-full"><label class="form-label">Planned Interventions <span class="required">*</span></label><textarea class="form-control" id="tp-int" placeholder="List planned therapeutic interventions..."></textarea></div>
          <div class="form-group"><label class="form-label">Start Date <span class="required">*</span></label><input type="date" class="form-control" id="tp-start" value="${MedoraAHPData.TODAY}" /></div>
          <div class="form-group"><label class="form-label">Expected End Date</label><input type="date" class="form-control" id="tp-end" /></div>
          <div class="form-group"><label class="form-label">Session Frequency</label><input class="form-control" id="tp-freq" placeholder="e.g., 2x / week" /></div>
          <div class="form-group"><label class="form-label">Session Duration</label><input class="form-control" id="tp-dur" placeholder="e.g., 45 min" /></div>
          <div class="form-group"><label class="form-label">Next Review Date</label><input type="date" class="form-control" id="tp-rev" /></div>
          <div class="form-group"><label class="form-label">Additional Instructions</label><input class="form-control" id="tp-inst" placeholder="Optional precautions or guidance" /></div>
        </div>
        <div style="margin-top:8px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
            <strong style="font-size:13px;">Therapy Goals</strong>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-add-goal">+ Add Goal</button>
          </div>
          <div id="tp-goals-list"></div>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button class="btn btn-primary" id="btn-activate-plan">Activate Plan</button>
      `
    });

    function syncPatientLinks(selectedPid) {
      const asmSel = document.getElementById('tp-asm');
      const ocpInp = document.getElementById('tp-ocp');
      if (!asmSel || !ocpInp) return;
      if (!selectedPid) {
        asmSel.innerHTML = '<option value="">-- Select patient first --</option>';
        ocpInp.value = '';
        return;
      }
      const p = patients.find(x => x.id === selectedPid);
      const pAsms = assessments.filter(a => a.patientId === selectedPid);
      asmSel.innerHTML = `<option value="">-- Optional --</option>` + pAsms.map(a =>
        `<option value="${a.id}" ${a.id === preAsmId ? 'selected' : ''}>${esc(a.id)} — ${esc(a.assessmentType)} (${esc(a.date)})</option>`
      ).join('');
      ocpInp.value = p && p.overallCarePlan ? p.overallCarePlan : '';
    }

    const patSel = document.getElementById('tp-pat');
    patSel.onchange = () => syncPatientLinks(patSel.value);
    syncPatientLinks(patSel.value);

    drawGoals();
    document.getElementById('btn-add-goal').onclick = () => { syncGoals(); goals.push({ description: '', baseline: '', expectedOutcome: '', targetDate: '' }); drawGoals(); };
    document.getElementById('btn-activate-plan').onclick = () => {
      syncGoals();
      const pid = document.getElementById('tp-pat').value;
      const title = document.getElementById('tp-title').value.trim();
      const obj = document.getElementById('tp-obj').value.trim();
      const intr = document.getElementById('tp-int').value.trim();
      const startDt = document.getElementById('tp-start').value;
      const endDt = document.getElementById('tp-end').value;
      const validGoals = goals.filter(g => g.description.trim());
      if (!pid || !title || !obj || !intr || !startDt || validGoals.length === 0) {
        MedoraComponents.showToast('Select patient, enter title/objectives/interventions/start date and at least 1 goal.', 'error');
        return;
      }
      if (endDt && endDt < startDt) {
        MedoraComponents.showToast('Expected End Date cannot be earlier than Start Date.', 'error');
        return;
      }
      const created = MedoraStore.saveTherapyPlan({
        patientId: pid,
        linkedAssessmentId: document.getElementById('tp-asm').value,
        linkedOverallCarePlan: document.getElementById('tp-ocp').value.trim(),
        title, objectives: obj, interventions: intr,
        startDate: startDt,
        expectedEndDate: endDt,
        frequency: document.getElementById('tp-freq').value.trim(),
        duration: document.getElementById('tp-dur').value.trim(),
        reviewDate: document.getElementById('tp-rev').value,
        instructions: document.getElementById('tp-inst').value.trim(),
        status: 'Active',
        goals: validGoals
      });
      MedoraComponents.closeModal();
      MedoraComponents.showToast(`Therapy Plan ${created.id} activated.`, 'success');
      MedoraRouter.navigate('therapy-plans?id=' + created.id);
    };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, openCreateModal };
})();
