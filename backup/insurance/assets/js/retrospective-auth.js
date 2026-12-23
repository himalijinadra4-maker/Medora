/**
 * Medora Insurance Claims Portal - INS-P1-028 Retrospective Authorization
 * Post-treatment authorization workflow for emergency cases where insurer policy permits.
 */
window.RetrospectiveAuthData = (function () {
  'use strict';

  const STORAGE_KEY = 'medora_ins_retro_auths';

  function relDate(offset) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seedRequests() {
    return [
      {
        authorizationRequestId: 'RETRO-2026-001',
        authorizationType: 'Retrospective Authorization',
        emergencyCaseId: 'EMG-2026-001',
        patientId: 'PAT-1001',
        patientName: 'Aarav Sharma',
        visitId: 'VIS-EMG-901',
        insuranceProvider: 'ICICI Lombard',
        policyNumber: 'POL-ICICI-44102',
        treatmentStartDate: relDate(-7),
        requestedAmount: 145000,
        provisionalAmountIndicator: false,
        approvedAmount: 145000,
        insurerAuthorizationNumber: 'AUTH-ICICI-90112',
        submissionDate: relDate(-6),
        authorizationStatus: 'Approved',
        disclosureReviewStatus: 'Verified',
        requiredDocuments: [
          { name: 'Emergency Admission Record', required: true, attached: true, ref: 'DOC-EMG-001' },
          { name: 'Treating Doctor Emergency Justification', required: true, attached: true, ref: 'DOC-EMG-002' },
          { name: 'Clinical Stabilization Record', required: true, attached: true, ref: 'STAB-7712-OK' },
          { name: 'Itemized Treatment Charges', required: true, attached: true, ref: 'BILL-EMG-901' }
        ],
        services: [
          { date: relDate(-7), code: 'EMG-SURG-01', desc: 'Emergency Orthopedic Stabilization & Fixation', qty: 1, charge: 120000 },
          { date: relDate(-7), code: 'EMG-ICU-01', desc: 'Post-Op Trauma ICU Care (1 Day)', qty: 1, charge: 25000 }
        ],
        history: [
          { dateTime: relDate(-6) + ' 11:30', action: 'Authorization Submitted', user: 'Ananya Verma', ref: 'SUB-RET-001', status: 'Submitted', remarks: 'Submitted via ICICI Lombard adapter' },
          { dateTime: relDate(-5) + ' 14:00', action: 'Authorization Approved', user: 'Simulated Insurer', ref: 'AUTH-ICICI-90112', status: 'Approved', remarks: 'Full ₹1,45,000 approved for emergency intervention' }
        ]
      },
      {
        authorizationRequestId: 'RETRO-2026-002',
        authorizationType: 'Retrospective Authorization',
        emergencyCaseId: 'EMG-2026-002',
        patientId: 'PAT-1002',
        patientName: 'Priya Sharma',
        visitId: 'VIS-EMG-902',
        insuranceProvider: 'Star Health Insurance',
        policyNumber: 'POL-STAR-99210',
        treatmentStartDate: relDate(-3),
        requestedAmount: 185000,
        provisionalAmountIndicator: true,
        approvedAmount: 0,
        submissionDate: '',
        authorizationStatus: 'Draft',
        disclosureReviewStatus: 'Pending',
        requiredDocuments: [
          { name: 'Emergency Admission Record', required: true, attached: true, ref: 'DOC-EMG-010' },
          { name: 'Treating Doctor Emergency Justification', required: true, attached: false, ref: '' },
          { name: 'Clinical Stabilization Record', required: true, attached: true, ref: 'STAB-7804-OK' },
          { name: 'Itemized Provisional Charges', required: true, attached: true, ref: 'PROV-902' }
        ],
        services: [
          { date: relDate(-3), code: 'CARD-CATH-02', desc: 'Emergency Primary Angioplasty (Provisional)', qty: 1, charge: 185000 }
        ],
        history: [
          { dateTime: relDate(-2) + ' 10:00', action: 'Authorization Draft Created', user: 'Rohan Mehta', ref: 'RETRO-2026-002', status: 'Draft', remarks: 'Awaiting Treating Doctor Emergency Justification attachment' }
        ]
      }
    ];
  }

  function getRequests() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedRequests();
    saveRequests(seeded);
    return seeded;
  }

  function saveRequests(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  return { getRequests, saveRequests };
})();

window.RetrospectiveAuthModule = (function () {
  'use strict';

  const state = {
    mode: 'list', // list | wizard | details
    activeReqId: null,
    wizardStep: 1,
    wizardData: null,
    search: '',
    providerFilter: 'All',
    statusFilter: 'All'
  };

  function getBadgeClass(st) {
    const s = String(st || '').toLowerCase();
    if (s === 'approved') return 'cl-approved';
    if (s.includes('partial')) return 'cl-partially-approved';
    if (s === 'submitted' || s === 'under review') return 'cl-submitted';
    if (s === 'rejected' || s.includes('fail')) return 'cl-rejected';
    return 'cl-processing';
  }

  function render(container) {
    if (!container) return;
    if (state.mode === 'wizard' && state.wizardData) {
      renderWizard(container);
      return;
    }
    if (state.mode === 'details' && state.activeReqId) {
      renderDetails(container);
      return;
    }
    renderMainPage(container);
  }

  function renderMainPage(container) {
    const list = RetrospectiveAuthData.getRequests();
    const emgEligible = (window.EmergencyData ? EmergencyData.getCases() : []).filter(c => c.retrospectiveAuthorizationPermission === 'Permitted' && !c.retrospectiveAuthorizationRequestId).length;
    const drafts = list.filter(r => r.authorizationStatus === 'Draft').length;
    const submitted = list.filter(r => ['Submitted', 'Under Review', 'Approved', 'Partially Approved', 'Rejected'].includes(r.authorizationStatus)).length;
    const awaiting = list.filter(r => ['Submitted', 'Under Review', 'Additional Information Required'].includes(r.authorizationStatus)).length;
    const approved = list.filter(r => r.authorizationStatus === 'Approved' || r.authorizationStatus === 'Partially Approved').length;
    const rejected = list.filter(r => r.authorizationStatus === 'Rejected').length;
    const providers = [...new Set(list.map(r => r.insuranceProvider).filter(Boolean))];
    const esc = Utils.escapeHtml;

    const filtered = list.filter(r => {
      if (state.providerFilter !== 'All' && r.insuranceProvider !== state.providerFilter) return false;
      if (state.statusFilter !== 'All' && r.authorizationStatus !== state.statusFilter) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        if (!`${r.authorizationRequestId} ${r.emergencyCaseId} ${r.patientName} ${r.insuranceProvider}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Approval After Treatment</h1>
          <p>Request and track insurance approval after emergency treatment.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RetrospectiveAuthModule.refresh()">
            <i data-lucide="refresh-cw"></i><span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="RetrospectiveAuthModule.startNewWizard()">
            <i data-lucide="plus"></i><span>New Authorization Request</span>
          </button>
        </div>
      </div>

      <div class="pre-kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(155px,1fr));margin-bottom:14px;">
        <div class="pre-kpi-card"><div class="kpi-top"><span class="kpi-label">Eligible EMG Cases</span></div><div class="kpi-value">${emgEligible}</div></div>
        <button type="button" class="pre-kpi-card ${state.statusFilter === 'Draft' ? 'active' : ''}" onclick="RetrospectiveAuthModule.setStatusFilter('Draft')">
          <div class="kpi-top"><span class="kpi-label">Draft Requests</span></div>
          <div class="kpi-value">${drafts}</div>
        </button>
        <div class="pre-kpi-card"><div class="kpi-top"><span class="kpi-label">Submitted Total</span></div><div class="kpi-value">${submitted}</div></div>
        <button type="button" class="pre-kpi-card kpi-info-req ${state.statusFilter === 'Submitted' ? 'active' : ''}" onclick="RetrospectiveAuthModule.setStatusFilter('Submitted')">
          <div class="kpi-top"><span class="kpi-label">Awaiting Decision</span></div>
          <div class="kpi-value">${awaiting}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${state.statusFilter === 'Approved' ? 'active' : ''}" onclick="RetrospectiveAuthModule.setStatusFilter('Approved')">
          <div class="kpi-top"><span class="kpi-label">Approved</span></div>
          <div class="kpi-value">${approved}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${state.statusFilter === 'Rejected' ? 'active' : ''}" onclick="RetrospectiveAuthModule.setStatusFilter('Rejected')">
          <div class="kpi-top"><span class="kpi-label">Rejected</span></div>
          <div class="kpi-value">${rejected}</div>
        </button>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr auto;">
            <input type="text" class="ins-input" placeholder="Search Auth ID, Emergency Case ID, Patient..." value="${esc(state.search)}" oninput="RetrospectiveAuthModule.setSearch(this.value)" />
            <select class="ins-select" onchange="RetrospectiveAuthModule.setProviderFilter(this.value)">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${esc(p)}" ${state.providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="RetrospectiveAuthModule.setStatusFilter(this.value)">
              <option value="All">All Statuses</option>
              ${['Draft', 'Submitted', 'Under Review', 'Additional Information Required', 'Approved', 'Partially Approved', 'Rejected'].map(s => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RetrospectiveAuthModule.clearFilters()">Clear</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Auth Request ID</th>
                <th>Emergency Case</th>
                <th>Patient Name</th>
                <th>Insurance Provider</th>
                <th>Treatment Date</th>
                <th class="num">Requested Amt</th>
                <th class="num">Approved Amt</th>
                <th>Submission Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="10" style="text-align:center;padding:24px;color:#64748b;">No retrospective authorization requests match these filters.</td></tr>` : filtered.map(r => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${esc(r.authorizationRequestId)}</td>
                  <td class="font-mono">${esc(r.emergencyCaseId)}</td>
                  <td>${esc(r.patientName)}</td>
                  <td>${esc(r.insuranceProvider)}</td>
                  <td>${esc(Utils.formatDate(r.treatmentStartDate))}</td>
                  <td class="num" style="font-weight:600;">${Utils.formatINR(r.requestedAmount)} ${r.provisionalAmountIndicator ? '<span class="badge badge-neutral" style="font-size:10px;">Prov</span>' : ''}</td>
                  <td class="num">${r.approvedAmount > 0 ? Utils.formatINR(r.approvedAmount) : '—'}</td>
                  <td>${r.submissionDate ? esc(Utils.formatDate(r.submissionDate)) : '—'}</td>
                  <td><span class="cl-badge ${getBadgeClass(r.authorizationStatus)}">${esc(r.authorizationStatus)}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      ${r.authorizationStatus === 'Draft' ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RetrospectiveAuthModule.continueDraft('${esc(r.authorizationRequestId)}')">Continue Draft</button>` : `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RetrospectiveAuthModule.openDetails('${esc(r.authorizationRequestId)}')">View</button>`}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function openFromEmergencyCase(caseId) {
    const existing = RetrospectiveAuthData.getRequests().find(r => r.emergencyCaseId === caseId);
    if (existing) {
      if (existing.authorizationStatus === 'Draft') continueDraft(existing.authorizationRequestId);
      else openDetails(existing.authorizationRequestId);
      return;
    }
    const emg = (window.EmergencyData ? EmergencyData.getCases() : []).find(c => c.emergencyCaseId === caseId);
    if (!emg) { startNewWizard(); return; }
    state.wizardData = {
      authorizationRequestId: 'RETRO-2026-' + String(RetrospectiveAuthData.getRequests().length + 1).padStart(3, '0'),
      authorizationType: 'Retrospective Authorization',
      emergencyCaseId: emg.emergencyCaseId,
      patientId: emg.patientId,
      patientName: emg.patientName,
      visitId: emg.visitId,
      insuranceProvider: emg.insuranceProvider,
      policyNumber: emg.policyNumber,
      treatmentStartDate: (emg.treatmentStartedAt || '').slice(0, 10),
      requestedAmount: 95000,
      provisionalAmountIndicator: true,
      approvedAmount: 0,
      authorizationStatus: 'Draft',
      disclosureReviewStatus: 'Pending',
      requiredDocuments: [
        { name: 'Emergency Admission Record', required: true, attached: true, ref: 'DOC-' + emg.emergencyCaseId },
        { name: 'Treating Doctor Emergency Justification', required: true, attached: true, ref: emg.clinicalEmergencyReference },
        { name: 'Clinical Stabilization Record', required: true, attached: Boolean(emg.stabilizationReference), ref: emg.stabilizationReference || '' },
        { name: 'Itemized Treatment Charges', required: true, attached: true, ref: 'BILL-' + emg.visitId }
      ],
      services: [
        { date: (emg.treatmentStartedAt || '').slice(0, 10), code: 'EMG-CARE-01', desc: emg.documentedEmergencyReason || 'Emergency Stabilization & Care', qty: 1, charge: 95000 }
      ],
      history: []
    };
    state.wizardStep = 1;
    state.mode = 'wizard';
  }

  function startNewWizard() {
    const emgCases = (window.EmergencyData ? EmergencyData.getCases() : []).filter(c => c.retrospectiveAuthorizationPermission === 'Permitted');
    if (emgCases.length === 0) {
      Utils.showToast('No emergency cases with Permitted retrospective authorization policy found.', 'warning');
      return;
    }
    openFromEmergencyCase(emgCases[0].emergencyCaseId);
    renderWizard(AppLayout.getModuleContainer());
  }

  function continueDraft(reqId) {
    const req = RetrospectiveAuthData.getRequests().find(r => r.authorizationRequestId === reqId);
    if (!req) return;
    state.wizardData = JSON.parse(JSON.stringify(req));
    state.wizardStep = 1;
    state.mode = 'wizard';
    renderWizard(AppLayout.getModuleContainer());
  }

  function renderWizard(container) {
    const d = state.wizardData;
    const s = state.wizardStep;
    const esc = Utils.escapeHtml;
    const steps = ['1. Emergency Case', '2. Eligibility & Policy', '3. Treatment', '4. Financial', '5. Documents & Privacy', '6. Review & Submit'];

    let stepBody = '';
    if (s === 1) {
      stepBody = `
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Emergency Case ID</div><div class="detail-kv-val font-mono">${esc(d.emergencyCaseId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${esc(d.patientName)} (${esc(d.patientId)})</div></div>
          <div><div class="detail-kv-label">Visit ID</div><div class="detail-kv-val font-mono">${esc(d.visitId)}</div></div>
          <div><div class="detail-kv-label">Treatment Date</div><div class="detail-kv-val">${esc(Utils.formatDate(d.treatmentStartDate))}</div></div>
          <div><div class="detail-kv-label">Authorization Type</div><div class="detail-kv-val"><strong>Retrospective Authorization</strong></div></div>
        </div>
      `;
    } else if (s === 2) {
      stepBody = `
        <div class="elig-banner elig-banner-success" style="margin-bottom:12px;">
          <span>Retrospective Authorization is <strong>Permitted</strong> under ${esc(d.insuranceProvider)} policy ${esc(d.policyNumber)}.</span>
        </div>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${esc(d.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${esc(d.policyNumber)}</div></div>
          <div><div class="detail-kv-label">Eligibility Status</div><div class="detail-kv-val"><span class="cl-badge cl-approved">Eligible</span></div></div>
        </div>
      `;
    } else if (s === 3) {
      stepBody = `
        <table class="ins-table">
          <thead><tr><th>Service Date</th><th>Code</th><th>Description</th><th class="num">Qty</th><th class="num">Charge</th></tr></thead>
          <tbody>
            ${(d.services || []).map(sv => `<tr><td>${esc(Utils.formatDate(sv.date))}</td><td class="font-mono">${esc(sv.code)}</td><td>${esc(sv.desc)}</td><td class="num">${sv.qty}</td><td class="num">${Utils.formatINR(sv.charge)}</td></tr>`).join('')}
          </tbody>
        </table>
      `;
    } else if (s === 4) {
      stepBody = `
        <div class="elig-grid-2">
          <div class="ins-form-group"><label class="ins-label">Requested Authorization Amount (INR)</label><input type="number" id="retReqAmt" class="ins-input" value="${Number(d.requestedAmount || 0)}" min="1" /></div>
          <div class="ins-form-group"><label class="ins-label">Billing Basis</label><input type="text" class="ins-input" value="${d.provisionalAmountIndicator ? 'Provisional Emergency Estimate' : 'Finalized Charges'}" disabled /></div>
        </div>
      `;
    } else if (s === 5) {
      stepBody = `
        <div class="elig-banner elig-banner-warning" style="margin-bottom:12px;">
          <span><strong>Minimum Necessary Information:</strong> Exclude unrelated EHR history, private notes, and excess records.</span>
        </div>
        ${(d.requiredDocuments || []).map((doc, idx) => `
          <div class="elig-checklist-row">
            <div><strong>${esc(doc.name)}</strong> ${doc.required ? '<span class="required">*</span>' : ''}</div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="cl-badge ${doc.attached ? 'cl-approved' : 'cl-rejected'}">${doc.attached ? 'Attached (' + esc(doc.ref) + ')' : 'Missing'}</span>
              ${!doc.attached ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RetrospectiveAuthModule.attachWizardDoc(${idx})">Attach Demo Doc</button>` : ''}
            </div>
          </div>
        `).join('')}
        <label style="display:flex;gap:8px;align-items:center;margin-top:12px;font-size:13px;">
          <input type="checkbox" id="retDiscChk" ${d.disclosureReviewStatus === 'Verified' ? 'checked' : ''} />
          <span>Confirm Minimum Necessary clinical information &amp; disclosure authorization verified.</span>
        </label>
      `;
    } else if (s === 6) {
      const missingDocs = (d.requiredDocuments || []).filter(x => x.required && !x.attached);
      stepBody = `
        <div class="elig-banner ${missingDocs.length === 0 && d.disclosureReviewStatus === 'Verified' ? 'elig-banner-success' : 'elig-banner-danger'}" style="margin-bottom:12px;">
          <span>${missingDocs.length === 0 && d.disclosureReviewStatus === 'Verified' ? 'All mandatory documents and disclosure checks passed. Ready to submit.' : 'Resolve missing documents or disclosure verification before submitting.'}</span>
        </div>
        <p><strong>Request ID:</strong> ${esc(d.authorizationRequestId)} | <strong>Emergency Case:</strong> ${esc(d.emergencyCaseId)} | <strong>Requested Amount:</strong> ${Utils.formatINR(d.requestedAmount)}</p>
        <div style="display:flex;flex-direction:column;gap:6px;font-size:13px;margin-top:10px;">
          <label><input type="checkbox" id="retConf1" /> I confirm that the request refers to a documented emergency treatment encounter.</label>
          <label><input type="checkbox" id="retConf2" /> I confirm that retrospective authorization is permitted under the applicable policy.</label>
          <label><input type="checkbox" id="retConf3" /> I confirm that required supporting documentation is available.</label>
          <label><input type="checkbox" id="retConf4" /> I confirm that only necessary and permitted information is included.</label>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Retrospective Authorization — ${esc(d.authorizationRequestId)}</h1>
          <p>${esc(d.patientName)} &bull; Emergency Case ${esc(d.emergencyCaseId)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RetrospectiveAuthModule.cancelWizard()">Cancel</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RetrospectiveAuthModule.saveDraft()">Save Draft</button>
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
        ${steps.map((lbl, idx) => `<span class="badge ${idx + 1 === s ? 'badge-primary' : (idx + 1 < s ? 'badge-success' : 'badge-neutral')}" style="padding:5px 10px;">${lbl}</span>`).join('')}
      </div>
      <div class="ins-card">
        ${stepBody}
        <div style="display:flex;justify-content:space-between;margin-top:16px;">
          <div>${s > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="RetrospectiveAuthModule.stepTo(${s - 1})">Back</button>` : ''}</div>
          <div>${s < 6 ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RetrospectiveAuthModule.stepTo(${s + 1})">Next</button>` : `<button type="button" class="ins-btn ins-btn-primary" onclick="RetrospectiveAuthModule.submitWizard()">Submit Authorization</button>`}</div>
        </div>
      </div>
    `;
  }

  function attachWizardDoc(idx) {
    state.wizardData.requiredDocuments[idx].attached = true;
    state.wizardData.requiredDocuments[idx].ref = 'DOC-RET-' + Date.now().toString().slice(-4);
    renderWizard(AppLayout.getModuleContainer());
  }

  function stepTo(nextStep) {
    if (state.wizardStep === 4) {
      const amt = Number(document.getElementById('retReqAmt')?.value || 0);
      if (amt > 0) state.wizardData.requestedAmount = amt;
    } else if (state.wizardStep === 5) {
      const chk = Boolean(document.getElementById('retDiscChk')?.checked);
      state.wizardData.disclosureReviewStatus = chk ? 'Verified' : 'Pending';
    }
    state.wizardStep = nextStep;
    renderWizard(AppLayout.getModuleContainer());
  }

  function saveDraft() {
    const list = RetrospectiveAuthData.getRequests();
    const idx = list.findIndex(r => r.authorizationRequestId === state.wizardData.authorizationRequestId);
    if (idx === -1) list.unshift(state.wizardData);
    else list[idx] = state.wizardData;
    RetrospectiveAuthData.saveRequests(list);
    Utils.showToast(`Draft ${state.wizardData.authorizationRequestId} saved.`, 'success');
    cancelWizard();
  }

  function submitWizard() {
    const c1 = document.getElementById('retConf1')?.checked;
    const c2 = document.getElementById('retConf2')?.checked;
    const c3 = document.getElementById('retConf3')?.checked;
    const c4 = document.getElementById('retConf4')?.checked;
    if (!c1 || !c2 || !c3 || !c4) {
      Utils.showToast('Please check all four confirmation boxes before submitting.', 'error');
      return;
    }
    const d = state.wizardData;
    const missing = (d.requiredDocuments || []).filter(x => x.required && !x.attached);
    if (missing.length > 0 || d.disclosureReviewStatus !== 'Verified') {
      Utils.showToast('Missing required documents or disclosure review.', 'error');
      return;
    }

    if (typeof InsurerAdapterService !== 'undefined') {
      const adp = InsurerAdapterService.executeInsurerOperation(d.insuranceProvider, 'Pre-Authorization Request', {
        claimId: d.authorizationRequestId,
        patientId: d.patientId,
        policyNumber: d.policyNumber,
        claimAmount: d.requestedAmount,
        serviceDate: d.treatmentStartDate
      });
      if (!adp.ok && adp.errorCode !== 'ADAPTER_NOT_CONFIGURED') {
        Utils.showToast(`Adapter Blocked: ${adp.message}`, 'error');
        return;
      }
    }

    d.authorizationStatus = 'Submitted';
    d.submissionDate = Utils.getRelativeDateISO(0);
    d.submissionReference = 'SUB-RET-' + Date.now().toString().slice(-5);
    d.history = d.history || [];
    d.history.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Authorization Submitted',
      user: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer',
      ref: d.submissionReference,
      status: 'Submitted',
      remarks: 'Retrospective authorization submitted to simulated insurer'
    });

    const list = RetrospectiveAuthData.getRequests();
    const idx = list.findIndex(r => r.authorizationRequestId === d.authorizationRequestId);
    if (idx === -1) list.unshift(d);
    else list[idx] = d;
    RetrospectiveAuthData.saveRequests(list);

    // Link back to emergency case
    if (window.EmergencyData) {
      const emgList = EmergencyData.getCases();
      const emg = emgList.find(e => e.emergencyCaseId === d.emergencyCaseId);
      if (emg) {
        emg.retrospectiveAuthorizationRequestId = d.authorizationRequestId;
        emg.authorizationStatus = 'Submitted';
        emg.insuranceProcessingStatus = 'Authorization Submitted';
        EmergencyData.saveCases(emgList);
      }
    }

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Retrospective Authorization',
        category: 'Pre-Authorization',
        action: 'Retrospective Authorization Submitted',
        entityType: 'Authorization',
        entityId: d.authorizationRequestId,
        newState: 'Submitted',
        outcome: 'Success',
        transactionReference: d.submissionReference,
        remarks: `Emergency Case ${d.emergencyCaseId}`
      });
    }

    Utils.showToast('Retrospective authorization request submitted successfully to the simulated insurer.', 'success');
    cancelWizard();
  }

  function openDetails(reqId) {
    state.activeReqId = reqId;
    state.mode = 'details';
    renderDetails(AppLayout.getModuleContainer());
  }

  function renderDetails(container) {
    const r = RetrospectiveAuthData.getRequests().find(x => x.authorizationRequestId === state.activeReqId);
    if (!r) { state.mode = 'list'; renderMainPage(container); return; }
    const esc = Utils.escapeHtml;
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Retrospective Auth — ${esc(r.authorizationRequestId)}</h1>
          <p>${esc(r.patientName)} &bull; Emergency Case ${esc(r.emergencyCaseId)} &bull; <span class="cl-badge ${getBadgeClass(r.authorizationStatus)}">${esc(r.authorizationStatus)}</span></p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RetrospectiveAuthModule.cancelWizard()">&larr; Back</button>
          ${r.authorizationStatus === 'Submitted' ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RetrospectiveAuthModule.simulateApproval('${esc(r.authorizationRequestId)}')">Simulate Insurer Approval</button>` : ''}
        </div>
      </div>
      <div class="ins-card" style="margin-bottom:14px;">
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${esc(r.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Policy Number</div><div class="detail-kv-val font-mono">${esc(r.policyNumber)}</div></div>
          <div><div class="detail-kv-label">Treatment Date</div><div class="detail-kv-val">${esc(Utils.formatDate(r.treatmentStartDate))}</div></div>
          <div><div class="detail-kv-label">Requested Amount</div><div class="detail-kv-val"><strong>${Utils.formatINR(r.requestedAmount)}</strong></div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val"><strong>${r.approvedAmount > 0 ? Utils.formatINR(r.approvedAmount) : 'Pending'}</strong></div></div>
          <div><div class="detail-kv-label">Auth Number</div><div class="detail-kv-val font-mono">${esc(r.insurerAuthorizationNumber || '—')}</div></div>
        </div>
      </div>
      <div class="ins-card">
        <h4 style="margin-top:0;">Authorization History</h4>
        <div class="pre-timeline">
          ${(r.history || []).map(h => `
            <div class="pre-timeline-item">
              <strong>${esc(h.action)}</strong>
              <div class="history-meta">${esc(h.dateTime)} &bull; ${esc(h.user)} &bull; Ref: ${esc(h.ref)}</div>
              <div class="history-remarks">${esc(h.remarks)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function simulateApproval(reqId) {
    const list = RetrospectiveAuthData.getRequests();
    const r = list.find(x => x.authorizationRequestId === reqId);
    if (!r) return;
    r.authorizationStatus = 'Approved';
    r.approvedAmount = r.requestedAmount;
    r.insurerAuthorizationNumber = 'AUTH-RET-' + Date.now().toString().slice(-5);
    r.history.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Authorization Approved',
      user: 'Simulated Insurer',
      ref: r.insurerAuthorizationNumber,
      status: 'Approved',
      remarks: `Approved ${Utils.formatINR(r.approvedAmount)} for emergency treatment`
    });
    RetrospectiveAuthData.saveRequests(list);

    if (window.EmergencyData) {
      const emgList = EmergencyData.getCases();
      const emg = emgList.find(e => e.emergencyCaseId === r.emergencyCaseId);
      if (emg) {
        emg.authorizationStatus = 'Approved';
        emg.insuranceProcessingStatus = 'Insurance Processing Completed';
        EmergencyData.saveCases(emgList);
      }
    }
    Utils.showToast(`Simulated insurer approved ${reqId} (${r.insurerAuthorizationNumber}).`, 'success');
    renderDetails(AppLayout.getModuleContainer());
  }

  function cancelWizard() { state.mode = 'list'; state.wizardData = null; state.activeReqId = null; renderMainPage(AppLayout.getModuleContainer()); }
  function refresh() { Utils.showToast('Retrospective authorizations refreshed.', 'info'); render(AppLayout.getModuleContainer()); }
  function setSearch(v) { state.search = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setProviderFilter(v) { state.providerFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setStatusFilter(v) { state.statusFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function clearFilters() { state.search = ''; state.providerFilter = 'All'; state.statusFilter = 'All'; renderMainPage(AppLayout.getModuleContainer()); }

  return {
    render,
    openFromEmergencyCase,
    startNewWizard,
    continueDraft,
    attachWizardDoc,
    stepTo,
    saveDraft,
    submitWizard,
    openDetails,
    simulateApproval,
    cancelWizard,
    refresh,
    setSearch,
    setProviderFilter,
    setStatusFilter,
    clearFilters
  };
})();
