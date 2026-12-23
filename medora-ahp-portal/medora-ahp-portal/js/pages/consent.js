/**
 * MEDORA AHP PORTAL — CONSENT MANAGEMENT (AHP-P1-013)
 * Monochrome shared MEDORA consent layout with 6 dynamic tabs,
 * shared table columns, Permissions view, and Request Clinical Access (Restricted Data) modal.
 * AHP cannot self-approve or unlock restricted patient information.
 */

window.ConsentPage = (function() {
  'use strict';

  let activeTab = 'all';
  let searchQ = '';
  let scopeFilter = 'All';

  const SHARED_CATEGORIES = [
    'Demographics & Identity',
    'Medical History & Diagnoses',
    'Diagnostic Reports & Imaging',
    'Assessments & Progress Notes',
    'Therapy & Care Plans',
    'Sensitive Psychological Notes',
    'Prior External Records',
    'Referral Correspondence'
  ];

  function render(container) {
    const esc = MedoraComponents.esc;
    const allConsents = MedoraStore.getConsents();
    const reqs = MedoraStore.getAccessRequests();

    const approvedList = allConsents.filter(c => ['Approved', 'Granted'].includes(c.accessStatus));
    const pendingList = allConsents.filter(c => c.accessStatus === 'Pending');
    const restrictedList = allConsents.filter(c => ['Rejected / Restricted', 'Restricted', 'Rejected'].includes(c.accessStatus));

    const historyEvents = [];
    allConsents.forEach(c => {
      (c.history || []).forEach(h => historyEvents.push({
        date: h.date, patientName: c.patientName, mrn: c.mrn, consentId: c.id, status: c.accessStatus, event: h.event
      }));
    });
    historyEvents.sort((a, b) => b.date.localeCompare(a.date));

    let currentConsents = allConsents;
    if (activeTab === 'approved') currentConsents = approvedList;
    if (activeTab === 'pending') currentConsents = pendingList;
    if (activeTab === 'restricted') currentConsents = restrictedList;

    const filtered = currentConsents.filter(c => {
      const qOk = !searchQ || c.patientName.toLowerCase().includes(searchQ) || c.mrn.toLowerCase().includes(searchQ) || c.id.toLowerCase().includes(searchQ);
      const sOk = scopeFilter === 'All' || c.scope === scopeFilter;
      return qOk && sOk;
    });

    const scopes = [...new Set(allConsents.map(c => c.scope))];

    container.innerHTML = `
      <div class="ahp-page-header">
        <div>
          <h1>Consent Management</h1>
          <div class="text-sub">View patient consent status, permitted/restricted categories, and submit additional access requests.</div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="ConsentPage.openRequestModal()">${MedoraComponents.getIcon('plus')} Request Additional Access</button>
      </div>

      <div class="card">
        <div class="ahp-tabs">
          <button class="ahp-tab ${activeTab === 'all' ? 'active' : ''}" onclick="ConsentPage.setTab('all')">All Patient Consents (${allConsents.length})</button>
          <button class="ahp-tab ${activeTab === 'approved' ? 'active' : ''}" onclick="ConsentPage.setTab('approved')">Approved (${approvedList.length})</button>
          <button class="ahp-tab ${activeTab === 'pending' ? 'active' : ''}" onclick="ConsentPage.setTab('pending')">Pending (${pendingList.length})</button>
          <button class="ahp-tab ${activeTab === 'restricted' ? 'active' : ''}" onclick="ConsentPage.setTab('restricted')">Rejected / Restricted (${restrictedList.length})</button>
          <button class="ahp-tab ${activeTab === 'requests' ? 'active' : ''}" onclick="ConsentPage.setTab('requests')">Access Requests (${reqs.length})</button>
          <button class="ahp-tab ${activeTab === 'history' ? 'active' : ''}" onclick="ConsentPage.setTab('history')">Consent History (${historyEvents.length})</button>
        </div>

        ${['all', 'approved', 'pending', 'restricted'].includes(activeTab) ? `
          <div class="ahp-toolbar" style="padding:10px;background:#FAFAFA;border:1px solid var(--border-light);border-radius:6px;">
            <div class="ahp-search-box">${MedoraComponents.getIcon('search')}<input class="form-control" id="cns-search" value="${esc(searchQ)}" placeholder="Search patient name, MRN, or consent ID..." /></div>
            <select class="form-control" id="cns-scope">
              <option value="All">All Authorization Scopes</option>
              ${scopes.map(sc => `<option value="${esc(sc)}" ${scopeFilter === sc ? 'selected' : ''}>${esc(sc)}</option>`).join('')}
            </select>
          </div>
          ${filtered.length === 0 ? '<div class="ahp-empty-state">No consent records match the selected tab and filters.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead>
                  <tr>
                    <th>Patient Details</th>
                    <th>Consent Identifier</th>
                    <th>Authorization Scope</th>
                    <th>Granted Date</th>
                    <th>Valid Until</th>
                    <th>Consent Method</th>
                    <th>Status</th>
                    <th>Permitted Categories</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${filtered.map(c => `
                    <tr>
                      <td>
                        <div class="avatar-cell">
                          ${MedoraComponents.renderAvatar(c.patientName, 28)}
                          <div>
                            <div class="semibold">${esc(c.patientName)}</div>
                            <div class="text-sub text-mono">${esc(c.mrn)}</div>
                          </div>
                        </div>
                      </td>
                      <td class="text-mono">${esc(c.id)}</td>
                      <td>${esc(c.scope)}</td>
                      <td>${esc(c.grantedDate)}</td>
                      <td>${esc(c.expiryDate || '—')}</td>
                      <td>${esc(c.consentMethod || 'Signed Digital Form')}</td>
                      <td>${MedoraComponents.renderBadge(c.accessStatus)}</td>
                      <td style="max-width:200px;">
                        <div style="display:flex;flex-wrap:wrap;gap:4px;">
                          ${(c.permitted || []).slice(0, 2).map(p => `<span class="tag-chip" style="font-size:10.5px;">${esc(p)}</span>`).join('')}
                          ${(c.permitted || []).length > 2 ? `<span class="text-sub">+${c.permitted.length - 2} more</span>` : ''}
                        </div>
                      </td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button class="btn btn-secondary btn-sm" onclick="ConsentPage.openDetail('${c.id}')">Permissions</button>
                        <button class="btn btn-primary btn-sm" onclick="ConsentPage.openRequestModal('${c.patientId}')">Request Access</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}

        ${activeTab === 'requests' ? `
          ${reqs.length === 0 ? '<div class="ahp-empty-state">No additional access requests submitted.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Request ID</th><th>Patient</th><th>Access Scope / Request Type</th><th>Requested Categories</th><th>Submitted</th><th>Status</th></tr></thead>
                <tbody>
                  ${reqs.map(r => `
                    <tr>
                      <td class="text-mono">${esc(r.id)}</td>
                      <td><div class="semibold">${esc(r.patientName)}</div><div class="text-sub text-mono">${esc(r.mrn)}</div></td>
                      <td>${esc(r.purpose || r.scope || 'Extended Clinical Access')}</td>
                      <td style="max-width:240px;">${esc(r.requestedInfo)}</td>
                      <td>${esc(r.submittedDate)}</td>
                      <td>${MedoraComponents.renderBadge(r.status)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}

        ${activeTab === 'history' ? `
          ${historyEvents.length === 0 ? '<div class="ahp-empty-state">No consent history entries.</div>' : `
            <div class="table-responsive">
              <table class="table">
                <thead><tr><th>Date</th><th>Consent ID</th><th>Patient</th><th>Status</th><th>Event Description</th></tr></thead>
                <tbody>
                  ${historyEvents.map(h => `
                    <tr>
                      <td>${esc(h.date)}</td>
                      <td class="text-mono">${esc(h.consentId)}</td>
                      <td><div class="semibold">${esc(h.patientName)}</div><div class="text-sub text-mono">${esc(h.mrn)}</div></td>
                      <td>${MedoraComponents.renderBadge(h.status)}</td>
                      <td>${esc(h.event)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        ` : ''}
      </div>
    `;

    const si = document.getElementById('cns-search');
    if (si) si.oninput = (e) => { searchQ = e.target.value.trim().toLowerCase(); render(container); };
    const sf = document.getElementById('cns-scope');
    if (sf) sf.onchange = (e) => { scopeFilter = e.target.value; render(container); };
  }

  function openDetail(id) {
    const c = MedoraStore.getConsents().find(x => x.id === id);
    if (!c) return;
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: `Consent Permissions — ${c.patientName} (${c.id})`,
      body: `
        <div class="ahp-form-grid" style="margin-bottom:14px;">
          <div><span class="text-sub">Status</span><div>${MedoraComponents.renderBadge(c.accessStatus)}</div></div>
          <div><span class="text-sub">Authorization Scope</span><div class="semibold">${esc(c.scope)}</div></div>
          <div><span class="text-sub">Validity Period</span><div>${esc(c.grantedDate)} to ${esc(c.expiryDate || 'Ongoing')}</div></div>
          <div><span class="text-sub">Consent Method</span><div>${esc(c.consentMethod || 'Signed Digital Form')}</div></div>
          <div class="ahp-form-full"><span class="text-sub">Purpose of Access</span><div>${esc(c.purpose)}</div></div>
        </div>
        <div class="ahp-grid-equal" style="margin:0;">
          <div style="padding:12px;border:1px solid var(--border-color);border-radius:6px;background:#FAFAFA;">
            <strong style="font-size:12px;">Permitted Information</strong>
            <div style="margin-top:6px;">${(c.permitted || []).map(x => `<div style="font-size:12.5px;margin-bottom:3px;">• ${esc(x)}</div>`).join('') || '<span class="text-sub">None</span>'}</div>
          </div>
          <div style="padding:12px;border:1px dashed #525252;border-radius:6px;background:#F5F5F5;">
            <strong style="font-size:12px;">Restricted Information</strong>
            <div style="margin-top:6px;">${(c.restricted || []).length ? c.restricted.map(x => `<div style="font-size:12.5px;margin-bottom:3px;">• ${esc(x)}</div>`).join('') : '<span class="text-sub">No restrictions active</span>'}</div>
          </div>
        </div>
      `,
      footer: `
        <button class="btn btn-primary" onclick="MedoraComponents.closeModal(); ConsentPage.openRequestModal('${c.patientId}')">Request Additional Access</button>
        <button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `
    });
  }

  function openRequestModal(prePid) {
    const patients = MedoraStore.getPatients();
    const esc = MedoraComponents.esc;
    MedoraComponents.showModal({
      title: 'Request Clinical Access (Restricted Data)',
      body: `
        <div class="form-group">
          <label class="form-label">Target Patient <span class="required">*</span></label>
          <select class="form-control" id="req-pat" required>
            <option value="">-- Select Target Patient --</option>
            ${patients.map(p => `<option value="${p.id}" ${p.id === prePid ? 'selected' : ''}>${esc(p.name)} (${esc(p.mrn)})</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Access Scope &amp; Request Type <span class="required">*</span></label>
          <select class="form-control" id="req-scope" required>
            <option value="">-- Select Scope / Request Type --</option>
            <option value="Temporary Care Episode Access (30 Days)">Temporary Care Episode Access (30 Days)</option>
            <option value="Specific Historical Record Review (7 Days)">Specific Historical Record Review (7 Days)</option>
            <option value="Extended Multidisciplinary Share (90 Days)">Extended Multidisciplinary Share (90 Days)</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Requested Data Categories <span class="required">*</span></label>
          <div class="ahp-checkbox-grid">
            ${SHARED_CATEGORIES.map((cat, idx) => `
              <label class="ahp-checkbox-item">
                <input type="checkbox" class="req-cat-chk" value="${esc(cat)}" id="cat-${idx}" />
                <span>${esc(cat)}</span>
              </label>
            `).join('')}
          </div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Clinical Justification <span class="required">*</span></label>
          <textarea class="form-control" id="req-just" rows="3" placeholder="Provide clear clinical justification for requesting access to restricted records..." required></textarea>
        </div>
      `,
      footer: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-access-req">Submit Access Request</button>
      `
    });

    document.getElementById('btn-submit-access-req').onclick = () => {
      const pid = document.getElementById('req-pat').value;
      const scope = document.getElementById('req-scope').value;
      const cats = [...document.querySelectorAll('.req-cat-chk:checked')].map(el => el.value);
      const just = document.getElementById('req-just').value.trim();

      if (!pid || !scope || cats.length === 0 || !just) {
        MedoraComponents.showToast('Please select patient, scope, at least one data category, and clinical justification.', 'error');
        return;
      }

      MedoraStore.submitAccessRequest({
        patientId: pid,
        requestedInfo: cats.join(', '),
        purpose: scope,
        justification: just,
        duration: scope.includes('7 Days') ? '7 Days' : scope.includes('90 Days') ? '90 Days' : '30 Days'
      });

      MedoraComponents.closeModal();
      MedoraComponents.showToast('Pending access request submitted. Restricted data remains locked until authorized.', 'success');
      activeTab = 'requests';
      MedoraRouter.resolve();
    };
  }

  function setTab(t) { activeTab = t; MedoraRouter.resolve(); }

  return { render, setTab, openDetail, openRequestModal };
})();
