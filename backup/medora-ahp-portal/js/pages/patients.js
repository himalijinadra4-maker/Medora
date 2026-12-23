/**
 * MEDORA AHP PORTAL — PATIENT SEARCH & PROFILE (AHP-P1-005)
 * Enforces active facility scoping and patient consent restrictions.
 * All 9 profile tabs included. No unrestricted registration or Rx prescribing.
 */

window.PatientsPage = (function() {
  'use strict';

  let searchQ = '';
  let statusFilter = 'All';
  let activeTab = 'overview';
  let page = 1;
  const pageSize = 8;

  function render(container, params) {
    if (params && params.patientId) {
      const p = MedoraStore.getPatientById(params.patientId);
      if (p) {
        MedoraStore.setSelectedPatientId(p.id);
        activeTab = params.tab || 'overview';
        renderProfile(container, p);
        return;
      }
      MedoraComponents.showToast('Patient is not authorized in the current facility context.', 'warning');
    }
    renderList(container);
  }

  function renderList(container) {
    const esc = MedoraComponents.esc;
    const all = MedoraStore.getPatients();
    const filtered = all.filter(p => {
      const matchQ = !searchQ || p.name.toLowerCase().includes(searchQ) || p.mrn.toLowerCase().includes(searchQ) || p.id.toLowerCase().includes(searchQ);
      const matchS = statusFilter === 'All' || p.status === statusFilter || p.accessStatus === statusFilter;
      return matchQ && matchS;
    });
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (page > totalPages) page = totalPages;
    const slice = filtered.slice((page - 1) * pageSize, page * pageSize);

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Patients</h1>
          <div class="text-sub">Authorized caseload for <strong>${esc(MedoraStore.getActiveFacility().name)}</strong>. Patient registration is managed by Reception.</div>
        </div>
      </div>

      <div class="card">
        <div class="ahp-toolbar">
          <div class="ahp-search-box">
            ${MedoraComponents.getIcon('search')}
            <input type="text" class="form-control" id="pat-search" value="${esc(searchQ)}" placeholder="Search by Patient Name, MRN, or ID..." />
          </div>
          <select class="form-control" id="pat-status">
            <option value="All" ${statusFilter === 'All' ? 'selected' : ''}>All Statuses</option>
            <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active</option>
            <option value="Granted" ${statusFilter === 'Granted' ? 'selected' : ''}>Consent Granted</option>
            <option value="Restricted" ${statusFilter === 'Restricted' ? 'selected' : ''}>Consent Restricted</option>
          </select>
        </div>

        ${slice.length === 0 ? `
          <div class="ahp-empty-state">${MedoraComponents.getIcon('patients')}<div>No matching authorized patients found in this facility context.</div></div>
        ` : `
          <div class="table-responsive">
            <table class="table">
              <thead>
                <tr>
                  <th>Patient Name</th>
                  <th>MRN</th>
                  <th>Age / Gender</th>
                  <th>Referral Reason</th>
                  <th>Referring Professional</th>
                  <th>Care Program</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${slice.map(p => `
                  <tr>
                    <td>
                      <div class="avatar-cell">
                        ${MedoraComponents.renderAvatar(p.name, 28)}
                        <span class="semibold">${esc(p.name)}</span>
                      </div>
                    </td>
                    <td class="text-mono">${esc(p.mrn)}</td>
                    <td>${esc(p.age)} / ${esc(p.gender)}</td>
                    <td style="max-width:200px;" class="truncate" title="${esc(p.referralReason)}">${esc(p.referralReason)}</td>
                    <td>${esc(p.referringProfessional)}</td>
                    <td>${esc(p.careProgram)}</td>
                    <td>${MedoraComponents.renderBadge(p.accessStatus === 'Restricted' ? 'Restricted' : p.status)}</td>
                    <td style="text-align:right;">
                      <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('patients?patientId=${p.id}')">View Patient</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="ahp-pagination">
            <span>Showing ${slice.length} of ${filtered.length} authorized patient(s)</span>
            <div class="flex gap-2">
              <button class="btn btn-secondary btn-sm" ${page <= 1 ? 'disabled' : ''} id="pat-prev">Prev</button>
              <span style="padding:4px 8px;">Page ${page} of ${totalPages}</span>
              <button class="btn btn-secondary btn-sm" ${page >= totalPages ? 'disabled' : ''} id="pat-next">Next</button>
            </div>
          </div>
        `}
      </div>
    `;

    const si = document.getElementById('pat-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); page = 1; renderList(container); };
    const sf = document.getElementById('pat-status');
    if (sf) sf.onchange = (e) => { statusFilter = e.target.value; page = 1; renderList(container); };
    const prev = document.getElementById('pat-prev');
    if (prev) prev.onclick = () => { page--; renderList(container); };
    const next = document.getElementById('pat-next');
    if (next) next.onclick = () => { page++; renderList(container); };
  }

  function renderProfile(container, p) {
    const esc = MedoraComponents.esc;
    const fac = MedoraStore.getActiveFacility();
    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'medical-history', label: 'Medical History' },
      { id: 'care-plan', label: 'Overall Care Plan' },
      { id: 'referral', label: 'Referral Details' },
      { id: 'care-program', label: 'Current Care Program' },
      { id: 'assessments', label: 'Assessments & Notes' },
      { id: 'therapy-plans', label: 'Therapy Plans' },
      { id: 'sessions', label: 'Session History' },
      { id: 'consent', label: 'Consent & Access' }
    ];

    container.innerHTML = `
      <!-- Compact Top Action Bar -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('patients')">${MedoraComponents.getIcon('chevronLeft')} Back to Patients Directory</button>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('assessments?action=new&patientId=${p.id}')">New Assessment</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?action=new&patientId=${p.id}')">Create Therapy Plan</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('scheduling?action=book&patientId=${p.id}')">Book Session</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddProgressNoteModal('${p.id}')">Add Progress Note</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="ReferralsPage.openNewOutgoingModal()">New Referral</button>
        </div>
      </div>

      <!-- Full-Width Patient Information Header Card -->
      <div class="ahp-patient-header" style="align-items:flex-start;">
        <div class="ahp-patient-identity" style="align-items:flex-start;">
          ${MedoraComponents.renderAvatar(p.name, 54)}
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <h2 style="margin:0;font-size:18px;">${esc(p.name)}</h2>
              ${MedoraComponents.renderBadge(p.status)}
            </div>
            <div class="text-sub" style="margin-top:4px;">
              MRN: <span class="text-mono semibold">${esc(p.mrn)}</span> · ID: <span class="text-mono">${esc(p.id)}</span>
            </div>
            <div class="text-sub" style="margin-top:3px;">
              DOB: ${esc(p.dob)} · Age: ${esc(p.age)} · Gender: ${esc(p.gender)} · Contact: ${esc(p.phone)}
            </div>
            ${(p.alerts && p.alerts.length) ? `
              <div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap;">
                ${p.alerts.map(a => `<span style="font-size:11px;font-weight:600;background:#FEE2E2;color:#B91C1C;border:1px solid #FECACA;border-radius:4px;padding:1px 7px;">Alert: ${esc(a)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;text-align:right;">
          <div>
            <div style="font-size:10.5px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:3px;">Overall Consent Status</div>
            ${MedoraComponents.renderBadge(p.accessStatus)}
          </div>
          <div>
            <div style="font-size:10.5px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">Active Facility</div>
            <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);">${esc(fac.name)}</div>
          </div>
        </div>
      </div>

      ${p.accessStatus === 'Restricted' || p.accessStatus === 'Rejected / Restricted' ? `
        <div class="ahp-consent-restricted">
          ${MedoraComponents.getIcon('lock')}
          <div><strong>Consent Restriction Active:</strong> Certain clinical sections (${esc((p.restrictedSections || []).join(', ') || 'restricted records')}) are hidden per patient consent. Use <a href="#consent" style="text-decoration:underline;font-weight:600;">Consent Management</a> to request additional access.</div>
        </div>
      ` : ''}

      <div class="card" style="padding:14px 18px;">
        <div class="ahp-tabs">
          ${tabs.map(t => `<button type="button" class="ahp-tab ${activeTab === t.id ? 'active' : ''}" onclick="PatientsPage.switchTab('${p.id}','${t.id}')">${t.label}</button>`).join('')}
        </div>
        <div id="pat-tab-content">${renderTabContent(p, activeTab)}</div>
      </div>
    `;
  }

  function switchTab(pid, tab) {
    activeTab = tab;
    const p = MedoraStore.getPatientById(pid);
    const host = document.getElementById('page-container');
    if (p && host) renderProfile(host, p);
  }

  function renderTabContent(p, tab) {
    const esc = MedoraComponents.esc;
    const assessments = MedoraStore.getAssessments().filter(a => a.patientId === p.id);
    const notes = MedoraStore.getSessionNotes().filter(n => n.patientId === p.id);
    const plans = MedoraStore.getTherapyPlans().filter(x => x.patientId === p.id);
    const activePlans = plans.filter(x => x.status === 'Active');
    const sessions = MedoraStore.getSessions().filter(s => s.patientId === p.id);
    const upcoming = sessions.filter(s => ['Scheduled', 'In Progress'].includes(s.status));
    const ref = MedoraStore.getReferrals().find(r => r.id === p.referralId);
    const consent = MedoraStore.getConsents().find(c => c.patientId === p.id);

    if (tab === 'overview') {
      const infoCard = (title, body) => `
        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;">
          <div style="font-size:13px;font-weight:600;color:var(--text-primary);padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid var(--border-light);">${title}</div>
          ${body}
        </div>
      `;
      return `
        <div class="ahp-grid-equal" style="margin:0;gap:14px;">
          ${infoCard('Personal & Demographic Information', `
            <div class="ahp-form-grid" style="gap:8px 14px;font-size:12.5px;">
              <div><span class="text-sub">Full Name</span><div class="semibold">${esc(p.name)}</div></div>
              <div><span class="text-sub">MRN</span><div class="text-mono">${esc(p.mrn)}</div></div>
              <div><span class="text-sub">Date of Birth</span><div>${esc(p.dob)}</div></div>
              <div><span class="text-sub">Age / Gender</span><div>${esc(p.age)} / ${esc(p.gender)}</div></div>
              <div class="ahp-form-full"><span class="text-sub">Authorized Contact</span><div>${esc(p.phone)}</div></div>
            </div>
          `)}
          ${infoCard('Relevant Medical History', p.accessStatus === 'Restricted' || p.accessStatus === 'Rejected / Restricted'
            ? `<div class="text-sub" style="margin-bottom:6px;"><em>Sensitive medical history sections are restricted by patient consent.</em></div><div style="font-size:12.5px;"><strong>Permitted Summary:</strong> ${esc(p.medicalHistory)}</div>`
            : `<div style="font-size:12.5px;line-height:1.55;">${esc(p.medicalHistory || 'No medical history documented.')}</div>`
          )}
          ${infoCard('Referral Information', `
            <div class="ahp-form-grid" style="gap:8px 14px;font-size:12.5px;">
              <div><span class="text-sub">Referring Professional</span><div class="semibold">${esc(ref ? ref.referringProfessional : p.referringProfessional)}</div></div>
              <div><span class="text-sub">Referral Status</span><div>${MedoraComponents.renderBadge(ref ? ref.status : 'Accepted')}</div></div>
              <div><span class="text-sub">Referral Date</span><div>${esc(ref ? ref.date : '—')}</div></div>
              <div class="ahp-form-full"><span class="text-sub">Referral Reason</span><div>${esc(ref ? ref.reason : p.referralReason)}</div></div>
            </div>
          `)}
          ${infoCard('Overall Care Plan & Current Care Program', `
            <div style="font-size:12.5px;display:flex;flex-direction:column;gap:8px;">
              <div><span class="text-sub">Current Care Program</span><div class="semibold">${esc(p.careProgram)}</div></div>
              <div><span class="text-sub">Linked Overall Care Plan</span><div>${esc(p.overallCarePlan)}</div></div>
            </div>
          `)}
          ${infoCard('Active Therapy Plans', activePlans.length === 0
            ? '<div class="text-sub">No active therapy plans for this patient.</div>'
            : activePlans.map(pl => {
                const tot = pl.goals.length || 0;
                const done = pl.goals.filter(g => g.progressStatus === 'Achieved').length;
                const pct = tot ? Math.round((done / tot) * 100) : 0;
                return `
                  <div style="padding:8px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                    <div style="min-width:0;flex:1;">
                      <div class="semibold truncate" style="font-size:12.5px;">${esc(pl.title)}</div>
                      <div class="ahp-progress-wrap" style="margin-top:4px;">
                        <div class="ahp-progress-bar"><div class="ahp-progress-fill" style="width:${pct}%;background:#404040;"></div></div>
                        <span class="text-sub">${done}/${tot} goals</span>
                      </div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?id=${pl.id}')">View</button>
                  </div>
                `;
              }).join('')
          )}
          ${infoCard('Upcoming Sessions', upcoming.length === 0
            ? '<div class="text-sub">No upcoming therapy sessions scheduled.</div>'
            : upcoming.slice(0, 4).map(s => `
                <div style="padding:8px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div>
                    <div class="semibold" style="font-size:12.5px;">${esc(s.date)} at ${esc(s.startTime)} · ${esc(s.type)}</div>
                    <div class="text-sub">${esc(s.mode)} · ${s.duration} min</div>
                  </div>
                  ${MedoraComponents.renderBadge(s.status)}
                </div>
              `).join('')
          )}
        </div>
      `;
    }
    if (tab === 'medical-history') {
      const restricted = p.accessStatus === 'Restricted' || p.accessStatus === 'Rejected / Restricted';
      const rawItems = String(p.medicalHistory || '').split(',').map(x => x.trim()).filter(Boolean);
      const surgical = rawItems.filter(x => /tka|surg|arthro|op|resect|graft|repair|implant/i.test(x));
      const conditions = rawItems.filter(x => !surgical.includes(x));
      const allergies = (p.alerts || []).filter(a => /allerg/i.test(a));
      const clinicalAlerts = (p.alerts || []).filter(a => !/allerg/i.test(a));
      const cardBox = (title, content) => `
        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;">
          <div style="font-size:13px;font-weight:600;color:var(--text-primary);padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid var(--border-light);">${title}</div>
          ${content}
        </div>
      `;
      return `
        ${restricted ? `<div class="ahp-consent-restricted">${MedoraComponents.getIcon('lock')}<div>Some prior medical history records (${esc((p.restrictedSections || []).join(', ') || 'sensitive sections')}) are restricted by patient consent and cannot be displayed.</div></div>` : ''}
        <div class="ahp-grid-equal" style="margin:0;gap:14px;">
          ${cardBox('Surgical History', surgical.length
            ? surgical.map(s => `<div style="padding:6px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:8px;"><span class="semibold" style="font-size:12.5px;">${esc(s)}</span>${MedoraComponents.renderBadge('Active')}</div>`).join('')
            : '<div class="text-sub">No surgical history documented in available record.</div>')}
          ${cardBox('Existing Medical Conditions', conditions.length
            ? conditions.map(c => `<div style="padding:6px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:8px;"><span style="font-size:12.5px;">${esc(c)}</span>${MedoraComponents.renderBadge('Active')}</div>`).join('')
            : '<div class="text-sub">No existing medical conditions documented.</div>')}
          ${cardBox('Known Allergies', allergies.length
            ? allergies.map(a => `<div style="padding:6px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:8px;"><span class="semibold" style="font-size:12.5px;">${esc(a)}</span>${MedoraComponents.renderBadge('Urgent')}</div>`).join('')
            : '<div class="text-sub">No known allergies recorded.</div>')}
          ${cardBox('Relevant Clinical Alerts', clinicalAlerts.length
            ? clinicalAlerts.map(a => `<div style="padding:6px 0;border-bottom:1px solid var(--border-light);display:flex;justify-content:space-between;align-items:center;gap:8px;"><span class="semibold" style="font-size:12.5px;">${esc(a)}</span>${MedoraComponents.renderBadge(a.toLowerCase().includes('high') ? 'Urgent' : a.toLowerCase().includes('consent') ? 'Restricted' : 'High')}</div>`).join('')
            : '<div class="text-sub">No active clinical alerts.</div>')}
        </div>
      `;
    }
    if (tab === 'care-plan') {
      const ocpText = String(p.overallCarePlan || '');
      const ocpParts = ocpText.split(':');
      const ocpId = ocpParts.length > 1 ? ocpParts[0].trim() : '—';
      const ocpObj = ocpParts.length > 1 ? ocpParts.slice(1).join(':').trim() : (ocpText || 'Not documented');
      const allGoals = [];
      plans.forEach(pl => (pl.goals || []).forEach(g => allGoals.push({ planId: pl.id, planTitle: pl.title, ...g })));
      return `
        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FAFAFA;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
            <div>
              <div class="text-sub" style="font-size:11px;font-weight:600;text-transform:uppercase;">Overall Care Plan (Read-Only)</div>
              <div style="font-size:14px;font-weight:600;margin-top:2px;">Care Plan ID: <span class="text-mono">${esc(ocpId)}</span></div>
            </div>
            ${MedoraComponents.renderBadge(p.status)}
          </div>
          <div style="font-size:12.5px;"><strong>Overall Care Objective:</strong> ${esc(ocpObj)}</div>
          <div class="text-sub" style="margin-top:4px;">Current Care Program: <strong>${esc(p.careProgram)}</strong> · Referring Professional: ${esc(p.referringProfessional)}</div>
        </div>

        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <strong style="font-size:13px;">Linked Therapy Plans (${plans.length})</strong>
            <button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?action=new&patientId=${p.id}')">Create Therapy Plan</button>
          </div>
          ${plans.length === 0 ? '<div class="text-sub">No therapy plans linked to this overall care plan yet.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Plan ID</th><th>Title</th><th>Discipline</th><th>Sessions Done</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
                <tbody>${plans.map(pl => `<tr><td class="text-mono">${esc(pl.id)}</td><td class="semibold">${esc(pl.title)}</td><td>${esc(pl.discipline)}</td><td>${pl.sessionsCompleted || 0}</td><td>${MedoraComponents.renderBadge(pl.status)}</td><td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?id=${pl.id}')">View Therapy Plan</button></td></tr>`).join('')}</tbody>
              </table>
            </div>
          `}
        </div>

        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;">
          <strong style="font-size:13px;display:block;margin-bottom:10px;">Linked Therapy Goals &amp; Recorded Progress (${allGoals.length})</strong>
          ${allGoals.length === 0 ? '<div class="text-sub">No therapy goals recorded yet.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Plan</th><th>Goal Description</th><th>Baseline</th><th>Expected Outcome</th><th>Target Date</th><th>Progress</th></tr></thead>
                <tbody>${allGoals.map(g => `<tr><td class="text-mono">${esc(g.planId)}</td><td class="semibold">${esc(g.description)}</td><td>${esc(g.baseline || '—')}</td><td>${esc(g.expectedOutcome || '—')}</td><td>${esc(g.targetDate || '—')}</td><td>${MedoraComponents.renderBadge(g.progressStatus)}</td></tr>`).join('')}</tbody>
              </table>
            </div>
          `}
        </div>
      `;
    }
    if (tab === 'referral') {
      return ref ? `
        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;">
          <div class="ahp-form-grid">
            <div><span class="text-sub">Referral ID</span><div class="semibold text-mono">${esc(ref.id)}</div></div>
            <div><span class="text-sub">Status / Priority</span><div>${MedoraComponents.renderBadge(ref.status)} ${MedoraComponents.renderBadge(ref.priority)}</div></div>
            <div><span class="text-sub">Referring Professional</span><div class="semibold">${esc(ref.referringProfessional)}</div></div>
            <div><span class="text-sub">Referral Date</span><div>${esc(ref.date)}</div></div>
            <div class="ahp-form-full"><span class="text-sub">Referral Reason</span><div class="semibold">${esc(ref.reason)}</div></div>
            <div class="ahp-form-full"><span class="text-sub">Clinical Summary</span><div>${esc(ref.clinicalSummary)}</div></div>
          </div>
          <div style="margin-top:12px;"><button type="button" class="btn btn-secondary btn-sm" onclick="ReferralsPage.openPdfLetter('${ref.id}')">View Referral Letter PDF</button></div>
        </div>
      ` : '<div class="ahp-empty-state">No linked referral record.</div>';
    }
    if (tab === 'care-program') {
      return `
        <div style="border:1px solid var(--border-color);border-radius:6px;padding:14px 16px;background:#FFFFFF;">
          <div class="ahp-form-grid">
            <div><span class="text-sub">Current Care Program</span><div class="semibold" style="font-size:14px;">${esc(p.careProgram)}</div></div>
            <div><span class="text-sub">Enrollment Status</span><div>${MedoraComponents.renderBadge(p.status)}</div></div>
            <div><span class="text-sub">Active Facility</span><div>${esc(MedoraStore.getActiveFacility().name)}</div></div>
            <div><span class="text-sub">Referring Professional</span><div>${esc(p.referringProfessional)}</div></div>
            <div class="ahp-form-full"><span class="text-sub">Linked Overall Care Plan</span><div>${esc(p.overallCarePlan)}</div></div>
          </div>
        </div>
      `;
    }
    if (tab === 'assessments') {
      return `
        <div class="flex justify-between items-center" style="margin-bottom:10px;">
          <h3>Assessments (${assessments.length})</h3>
          <button type="button" class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('assessments?action=new&patientId=${p.id}')">New Assessment</button>
        </div>
        ${assessments.length === 0 ? '<div class="text-sub" style="margin-bottom:16px;">No assessments recorded yet.</div>' : `
          <div class="table-responsive" style="margin-bottom:16px;">
            <table class="table">
              <thead><tr><th>ID</th><th>Assessment Type</th><th>Date</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>${assessments.map(a => `<tr><td class="text-mono">${esc(a.id)}</td><td>${esc(a.assessmentType)}</td><td>${esc(a.date)}</td><td>${MedoraComponents.renderBadge(a.status)}</td><td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('assessments?view=${a.id}')">View</button></td></tr>`).join('')}</tbody>
            </table>
          </div>
        `}
        <div class="flex justify-between items-center" style="margin-bottom:10px;padding-top:10px;border-top:1px solid var(--border-light);">
          <h3>Session Notes (${notes.length})</h3>
          <button type="button" class="btn btn-secondary btn-sm" onclick="AssessmentsPage.openAddSessionNoteModal('${p.id}')">Add Session Note</button>
        </div>
        ${notes.length === 0 ? '<div class="text-sub">No session notes recorded yet.</div>' : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Date</th><th>Session</th><th>Interventions</th><th>Patient Response</th></tr></thead>
              <tbody>${notes.map(n => `<tr><td>${esc(n.sessionDate)}</td><td class="text-mono">${esc(n.linkedSessionId || '—')}</td><td>${esc(n.interventions)}</td><td>${esc(n.patientResponse)}</td></tr>`).join('')}</tbody>
            </table>
          </div>
        `}
      `;
    }
    if (tab === 'therapy-plans') {
      return plans.length === 0 ? '<div class="ahp-empty-state">No therapy plans created yet.</div>' : `
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Plan ID</th><th>Title</th><th>Discipline</th><th>Sessions Done</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
            <tbody>${plans.map(x => `<tr><td class="text-mono">${esc(x.id)}</td><td class="semibold">${esc(x.title)}</td><td>${esc(x.discipline)}</td><td>${x.sessionsCompleted || 0}</td><td>${MedoraComponents.renderBadge(x.status)}</td><td style="text-align:right;"><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('therapy-plans?id=${x.id}')">View Plan</button></td></tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    }
    if (tab === 'sessions') {
      return sessions.length === 0 ? '<div class="ahp-empty-state">No sessions recorded.</div>' : `
        <div class="table-responsive">
          <table class="table">
            <thead><tr><th>Date</th><th>Time</th><th>Type</th><th>Mode</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>${sessions.map(s => `<tr><td>${esc(s.date)}</td><td>${esc(s.startTime)}</td><td>${esc(s.type)}</td><td>${MedoraComponents.renderBadge(s.mode)}</td><td>${MedoraComponents.renderBadge(s.status)}</td><td>${s.notesCompleted ? 'Completed' : 'Pending'}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      `;
    }
    if (tab === 'consent') {
      return consent ? `
        <div class="ahp-form-grid" style="margin-bottom:14px;">
          <div><span class="text-sub">Authorization Scope</span><div class="semibold">${esc(consent.scope)}</div></div>
          <div><span class="text-sub">Access Status</span><div>${MedoraComponents.renderBadge(consent.accessStatus)}</div></div>
          <div><span class="text-sub">Granted Date</span><div>${esc(consent.grantedDate)}</div></div>
          <div><span class="text-sub">Valid Until</span><div>${esc(consent.expiryDate || '—')}</div></div>
        </div>
        <div class="ahp-grid-equal" style="margin:0;">
          <div style="border:1px solid var(--border-color);border-radius:6px;padding:12px 14px;background:#FAFAFA;">
            <strong style="font-size:12px;">Permitted Information</strong>
            <div style="margin-top:6px;">${(consent.permitted || []).map(x => `<div style="font-size:12.5px;margin-bottom:3px;">• ${esc(x)}</div>`).join('') || '<span class="text-sub">None</span>'}</div>
          </div>
          <div style="border:1px dashed #525252;border-radius:6px;padding:12px 14px;background:#F5F5F5;">
            <strong style="font-size:12px;">Restricted Information</strong>
            <div style="margin-top:6px;">${(consent.restricted || []).length ? consent.restricted.map(x => `<div style="font-size:12.5px;margin-bottom:3px;">• ${esc(x)}</div>`).join('') : '<span class="text-sub">No restrictions active</span>'}</div>
          </div>
        </div>
      ` : '<div class="ahp-empty-state">No consent record found.</div>';
    }
    return '';
  }

  return { render, switchTab };
})();
