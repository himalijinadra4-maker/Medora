/**
 * MEDORA AHP PORTAL — REFERRAL MANAGEMENT (AHP-P1-010)
 * Incoming, Outgoing, History, Accept (adds to caseload), Decline (requires reason),
 * and MANDATORY printable/downloadable PDF Referral Letter.
 */

window.ReferralsPage = (function() {
  'use strict';

  let activeTab = 'Incoming';

  function render(container, params) {
    if (params && params.id) {
      const r = MedoraStore.getReferrals().find(x => x.id === params.id);
      if (r) openReferralModal(r);
    }

    const esc = MedoraComponents.esc;
    const all = MedoraStore.getReferrals();
    const list = all.filter(r => {
      if (activeTab === 'History') return ['Accepted', 'Declined', 'Completed'].includes(r.status);
      return r.direction === activeTab;
    });

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Referral Management</h1>
          <div class="text-sub">Shared MEDORA referral workflow. Every submitted referral generates a printable/downloadable PDF letter.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="ReferralsPage.openNewOutgoingModal()">${MedoraComponents.getIcon('plus')} New Referral</button>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'Incoming' ? 'active' : ''}" onclick="ReferralsPage.setTab('Incoming')">Incoming Referrals (${all.filter(r => r.direction === 'Incoming').length})</button>
          <button class="ahp-tab ${activeTab === 'Outgoing' ? 'active' : ''}" onclick="ReferralsPage.setTab('Outgoing')">Outgoing Referrals (${all.filter(r => r.direction === 'Outgoing').length})</button>
          <button class="ahp-tab ${activeTab === 'History' ? 'active' : ''}" onclick="ReferralsPage.setTab('History')">Referral History</button>
        </div>

        ${list.length === 0 ? `<div class="ahp-empty-state">No referrals found in this tab.</div>` : `
          <div class="table-responsive">
            <table class="table">
              <thead><tr><th>Referral ID</th><th>Patient</th><th>MRN</th><th>Referring</th><th>Referred To</th><th>Reason</th><th>Priority</th><th>Date</th><th>Status</th><th style="text-align:right;">Action</th></tr></thead>
              <tbody>
                ${list.map(r => `
                  <tr>
                    <td class="text-mono">${esc(r.id)}</td>
                    <td class="semibold">${esc(r.patientName)}</td>
                    <td class="text-mono">${esc(r.mrn)}</td>
                    <td>${esc(r.referringProfessional)}</td>
                    <td>${esc(r.referredTo)}</td>
                    <td class="truncate" style="max-width:170px;" title="${esc(r.reason)}">${esc(r.reason)}</td>
                    <td>${MedoraComponents.renderBadge(r.priority)}</td>
                    <td>${esc(r.date)}</td>
                    <td>${MedoraComponents.renderBadge(r.status)}</td>
                    <td style="text-align:right; white-space:nowrap;">
                      <button class="btn btn-secondary btn-sm" onclick="ReferralsPage.openById('${r.id}')">View</button>
                      <button class="btn btn-secondary btn-sm" onclick="ReferralsPage.openPdfLetter('${r.id}')">PDF</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  }

  function openById(id) {
    const r = MedoraStore.getReferrals().find(x => x.id === id);
    if (r) openReferralModal(r);
  }

  function openReferralModal(r) {
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: `${r.direction} Referral — ${r.id}`,
      body: `
        <div class="ahp-form-grid">
          <div><span class="text-sub">Patient</span><div class="semibold">${esc(r.patientName)} (${esc(r.mrn)})</div></div>
          <div><span class="text-sub">Status / Priority</span><div>${MedoraComponents.renderBadge(r.status)} ${MedoraComponents.renderBadge(r.priority)}</div></div>
          <div><span class="text-sub">Referring Professional</span><div class="semibold">${esc(r.referringProfessional)}</div></div>
          <div><span class="text-sub">Referred To</span><div>${esc(r.referredTo)}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Referral Reason</span><div class="semibold">${esc(r.reason)}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Clinical Summary</span><div>${esc(r.clinicalSummary)}</div></div>
          ${r.overallCarePlan ? `<div class="ahp-form-full"><span class="text-sub">Overall Care Plan</span><div>${esc(r.overallCarePlan)}</div></div>` : ''}
          ${r.declineReason ? `<div class="ahp-form-full" style="color:var(--critical-text);"><strong>Decline Reason:</strong> ${esc(r.declineReason)}</div>` : ''}
        </div>
        ${r.direction === 'Incoming' && r.status === 'Pending' ? `
          <div style="margin-top:14px; padding-top:12px; border-top:1px solid var(--border-light);">
            <label class="form-label">Decline Reason (required if declining)</label>
            <input class="form-control" id="ref-decline-reason" placeholder="Reason for declining referral..." />
          </div>
        ` : ''}
      `,
      footer: `
        <button class="btn btn-secondary" onclick="ReferralsPage.openPdfLetter('${r.id}')">${MedoraComponents.getIcon('printer')} View / Download PDF</button>
        ${r.direction === 'Incoming' && r.status === 'Pending' ? `
          <button class="btn btn-outline-danger" id="btn-dec-ref">Decline Referral</button>
          <button class="btn btn-primary" id="btn-acc-ref">Accept Referral</button>
        ` : ''}
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
    const acc = document.getElementById('btn-acc-ref');
    if (acc) acc.onclick = () => {
      MedoraStore.acceptReferral(r.id);
      MedoraComponents.closeModal();
      MedoraComponents.showToast(`Referral ${r.id} accepted. ${r.patientName} added to your authorized caseload.`, 'success');
      MedoraRouter.resolve();
    };
    const dec = document.getElementById('btn-dec-ref');
    if (dec) dec.onclick = () => {
      const reason = document.getElementById('ref-decline-reason').value.trim();
      if (!reason) { MedoraComponents.showToast('Decline reason is required.', 'error'); return; }
      MedoraStore.declineReferral(r.id, reason);
      MedoraComponents.closeModal();
      MedoraComponents.showToast(`Referral ${r.id} declined.`, 'warning');
      MedoraRouter.resolve();
    };
  }

  function openNewOutgoingModal() {
    const patients = MedoraStore.getPatients();
    const user = MedoraStore.getCurrentUser();
    const team = MedoraStore.getCareTeam();
    const esc = MedoraComponents.esc;

    MedoraComponents.showModal({
      title: 'Create Outgoing Referral',
      size: 'lg',
      body: `
        <div class="ahp-form-grid">
          <div class="form-group"><label class="form-label">Select Existing Patient <span class="required">*</span></label><select class="form-control" id="or-pat"><option value="">-- Choose --</option>${patients.map(p => `<option value="${p.id}">${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Referring Professional</label><input class="form-control" value="${esc(user.fullName)} (${esc(user.title)})" readonly /></div>
          <div class="form-group"><label class="form-label">Receiving Discipline <span class="required">*</span></label><select class="form-control" id="or-disc"><option>Physiotherapy</option><option>Psychology</option><option>Speech Therapy</option><option>Dietitian</option><option>Occupational Therapy</option><option>Internal Medicine</option><option>Orthopedics</option></select></div>
          <div class="form-group"><label class="form-label">Receiving Professional</label><select class="form-control" id="or-rec"><option value="">-- Any Available --</option>${team.map(c => `<option value="${esc(c.name)} (${esc(c.role)})">${esc(c.name)} — ${esc(c.role)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Receiving Facility <span class="required">*</span></label><input class="form-control" id="or-fac" value="${esc(MedoraStore.getActiveFacility().name)}" /></div>
          <div class="form-group"><label class="form-label">Priority</label><select class="form-control" id="or-prio"><option>Routine</option><option>High</option><option>Urgent</option></select></div>
          <div class="form-group ahp-form-full"><label class="form-label">Referral Reason <span class="required">*</span></label><input class="form-control" id="or-reason" placeholder="Concise clinical reason for referral" /></div>
          <div class="form-group ahp-form-full"><label class="form-label">Clinical Summary <span class="required">*</span></label><textarea class="form-control" id="or-sum" placeholder="Provide relevant clinical findings and context..."></textarea></div>
          <div class="form-group ahp-form-full"><label class="form-label">Additional Instructions</label><input class="form-control" id="or-inst" /></div>
        </div>
      `,
      footer: `
        <button class="btn btn-secondary" id="btn-or-draft">Save Draft</button>
        <button class="btn btn-primary" id="btn-or-submit">Submit &amp; Generate PDF Letter</button>
      `
    });

    function save(status) {
      const pid = document.getElementById('or-pat').value;
      const reason = document.getElementById('or-reason').value.trim();
      const sum = document.getElementById('or-sum').value.trim();
      if (!pid || !reason || !sum) { MedoraComponents.showToast('Patient, Referral Reason, and Clinical Summary are required.', 'error'); return null; }
      return MedoraStore.saveOutgoingReferral({
        patientId: pid,
        receivingDiscipline: document.getElementById('or-disc').value,
        receivingProfessional: document.getElementById('or-rec').value,
        receivingFacility: document.getElementById('or-fac').value.trim(),
        priority: document.getElementById('or-prio').value,
        reason, clinicalSummary: sum,
        instructions: document.getElementById('or-inst').value.trim()
      }, status);
    }

    document.getElementById('btn-or-draft').onclick = () => {
      const r = save('Draft');
      if (r) { MedoraComponents.closeModal(); MedoraComponents.showToast(`Draft saved (${r.id}).`, 'success'); activeTab = 'Outgoing'; MedoraRouter.resolve(); }
    };
    document.getElementById('btn-or-submit').onclick = () => {
      const r = save('Submitted');
      if (r) {
        MedoraComponents.showToast(`Referral ${r.id} submitted. Generating PDF Referral Letter...`, 'success');
        activeTab = 'Outgoing';
        MedoraRouter.resolve();
        openPdfLetter(r.id);
      }
    };
  }

  function buildLetterHtml(r) {
    const esc = MedoraComponents.esc;
    const fac = MedoraStore.getActiveFacility();
    const u = MedoraStore.getCurrentUser();
    return `
      <div class="ahp-pdf-sheet" id="printable-referral-letter">
        <div class="ahp-pdf-header">
          <div>
            <div style="font-size:20px; font-weight:700; color:#0A3858; letter-spacing:0.04em;">MEDORA</div>
            <div style="font-size:12px; color:#475569;">Allied Health Professional Clinical Referral Letter</div>
            <div style="font-size:11px; color:#64748B;">${esc(fac.name)} · ${esc(fac.address || '')}</div>
          </div>
          <div style="text-align:right; font-size:12px;">
            <div><strong>Referral ID:</strong> <span class="text-mono">${esc(r.id)}</span></div>
            <div><strong>Date:</strong> ${esc(r.date)}</div>
            <div><strong>Priority:</strong> ${esc(r.priority)}</div>
          </div>
        </div>
        <div class="ahp-pdf-grid">
          <div>
            <div class="ahp-pdf-section-title">Patient Identity</div>
            <div><strong>${esc(r.patientName)}</strong></div>
            <div>MRN: <span class="text-mono">${esc(r.mrn)}</span></div>
          </div>
          <div>
            <div class="ahp-pdf-section-title">Receiving Details</div>
            <div>${esc(r.referredTo || r.receivingDiscipline)}</div>
            <div>${esc(r.receivingFacility || fac.name)}</div>
          </div>
        </div>
        <div class="ahp-pdf-section">
          <div class="ahp-pdf-section-title">Referral Reason</div>
          <div>${esc(r.reason)}</div>
        </div>
        <div class="ahp-pdf-section">
          <div class="ahp-pdf-section-title">Clinical Summary</div>
          <div>${esc(r.clinicalSummary)}</div>
        </div>
        ${r.instructions ? `<div class="ahp-pdf-section"><div class="ahp-pdf-section-title">Additional Instructions</div><div>${esc(r.instructions)}</div></div>` : ''}
        <div style="margin-top:26px; padding-top:12px; border-top:1px solid #CBD5E1; display:flex; justify-content:space-between; font-size:12px;">
          <div>
            <strong>Referring Professional:</strong> ${esc(r.referringProfessional)}<br/>
            <span style="color:#64748B;">ID: ${esc(r.referringId || u.id)} · Reg: ${esc(u.registrationNumber)}</span>
          </div>
          <div style="text-align:right; color:#64748B;">MEDORA Prototype Clinical Document<br/>Valid for workflow demonstration</div>
        </div>
      </div>
    `;
  }

  function openPdfLetter(id) {
    const r = MedoraStore.getReferrals().find(x => x.id === id);
    if (!r) return;
    MedoraComponents.showModal({
      title: `Referral Letter PDF — ${r.id}`,
      size: 'lg',
      body: buildLetterHtml(r),
      footer: `
        <button class="btn btn-secondary" id="btn-pdf-download">${MedoraComponents.getIcon('download')} Download Letter</button>
        <button class="btn btn-primary" id="btn-pdf-print">${MedoraComponents.getIcon('printer')} Print / Save as PDF</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
    document.getElementById('btn-pdf-print').onclick = () => {
      const w = window.open('', '_blank', 'width=820,height=900');
      w.document.write(`<html><head><title>Referral ${r.id}</title><style>body{font-family:Inter,Arial,sans-serif;padding:24px;}.ahp-pdf-header{display:flex;justify-content:space-between;border-bottom:2px solid #0A3858;padding-bottom:12px;margin-bottom:16px;}.ahp-pdf-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;}.ahp-pdf-section-title{font-size:11px;text-transform:uppercase;color:#475569;font-weight:700;border-bottom:1px solid #E2E8F0;padding-bottom:3px;margin-bottom:6px;}</style></head><body>${document.getElementById('printable-referral-letter').outerHTML}</body></html>`);
      w.document.close();
      w.print();
    };
    document.getElementById('btn-pdf-download').onclick = () => {
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${r.id}</title></head><body style="font-family:Arial,sans-serif;padding:24px;">${document.getElementById('printable-referral-letter').outerHTML}</body></html>`;
      const blob = new Blob([html], { type: 'text/html' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `MEDORA_Referral_${r.id}.html`;
      a.click();
      MedoraComponents.showToast('Referral letter downloaded (use Print / Save as PDF for PDF output).', 'success');
    };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, openById, openNewOutgoingModal, openPdfLetter };
})();
