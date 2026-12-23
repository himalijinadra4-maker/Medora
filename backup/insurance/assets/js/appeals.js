/**
 * Medora Insurance Claims Portal - INS-P1-023 Appeal Management
 * Manages claim appeals, supporting documents, filing deadlines, and appeal outcomes.
 */
window.AppealsData = (function () {
  'use strict';

  const STORAGE_KEY = 'medora_ins_appeals';

  function relDate(offset) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seedAppeals() {
    return [
      {
        appealId: 'APL-2026-001',
        claimId: 'CLM-GEN-2026-0006',
        insurerClaimRef: 'INS-CLM-882011',
        patientId: 'PAT-1006',
        patientName: 'Suresh Menon',
        insuranceProvider: 'Star Health Insurance',
        appealType: 'Full Rejection Appeal',
        appealedAmount: 65000,
        recoveredAmount: 0,
        filedDate: relDate(-6),
        deadlineDate: relDate(14),
        status: 'Under Review',
        reason: 'Claim rejected for alleged pre-existing condition; clinical records confirm acute trauma.',
        documents: [
          { name: 'Emergency_Trauma_Report.pdf', ref: 'DOC-APL-001', addedDate: relDate(-6), addedBy: 'Insurance Officer' },
          { name: 'Treating_Doctor_Attestation.pdf', ref: 'DOC-APL-002', addedDate: relDate(-5), addedBy: 'Insurance Officer' }
        ],
        history: [
          { date: relDate(-6), status: 'Draft', note: 'Appeal drafted against insurer rejection' },
          { date: relDate(-5), status: 'Submitted', note: 'Submitted appeal packet to Star Health Grievance Cell' },
          { date: relDate(-2), status: 'Under Review', note: 'Insurer medical board review in progress' }
        ]
      },
      {
        appealId: 'APL-2026-002',
        claimId: 'CLM-GEN-2026-0002',
        insurerClaimRef: 'INS-CLM-100002',
        patientId: 'PAT-1002',
        patientName: 'Priya Sharma',
        insuranceProvider: 'ICICI Lombard',
        appealType: 'Partial Approval / Disallowed Appeal',
        appealedAmount: 12000,
        recoveredAmount: 0,
        filedDate: relDate(-3),
        deadlineDate: relDate(10),
        status: 'Submitted',
        reason: 'ICU monitoring charges disallowed despite documented post-op vitals instability.',
        documents: [
          { name: 'ICU_Nursing_Chart_Signed.pdf', ref: 'DOC-APL-003', addedDate: relDate(-3), addedBy: 'Insurance Officer' }
        ],
        history: [
          { date: relDate(-3), status: 'Submitted', note: 'Appeal submitted with ICU nursing chart' }
        ]
      },
      {
        appealId: 'APL-2026-003',
        claimId: 'CLM-GEN-2026-0008',
        insurerClaimRef: 'INS-CLM-774019',
        patientId: 'PAT-1008',
        patientName: 'Kavita Deshmukh',
        insuranceProvider: 'HDFC ERGO',
        appealType: 'Underpayment Dispute',
        appealedAmount: 15000,
        recoveredAmount: 15000,
        filedDate: relDate(-15),
        deadlineDate: relDate(-1),
        status: 'Upheld (Approved)',
        outcomeDate: relDate(-2),
        outcomeNotes: 'Insurer accepted tariff schedule; supplementary ₹15,000 approved.',
        documents: [
          { name: 'MOU_Tariff_Schedule_Extract.pdf', ref: 'DOC-APL-004', addedDate: relDate(-15), addedBy: 'Finance Officer' }
        ],
        history: [
          { date: relDate(-15), status: 'Submitted', note: 'Underpayment dispute filed' },
          { date: relDate(-2), status: 'Upheld (Approved)', note: 'Full ₹15,000 approved on appeal' }
        ]
      },
      {
        appealId: 'APL-2026-004',
        claimId: 'CLM-GEN-2026-0009',
        insurerClaimRef: 'INS-CLM-661209',
        patientId: 'PAT-1009',
        patientName: 'Ramesh Iyer',
        insuranceProvider: 'Niva Bupa',
        appealType: 'Medical Necessity Appeal',
        appealedAmount: 22000,
        recoveredAmount: 0,
        filedDate: relDate(-20),
        deadlineDate: relDate(-5),
        status: 'Denied',
        outcomeDate: relDate(-4),
        outcomeNotes: 'Policy exclusion for experimental therapy upheld by insurer.',
        documents: [
          { name: 'Clinical_Literature_Ref.pdf', ref: 'DOC-APL-005', addedDate: relDate(-20), addedBy: 'Insurance Officer' }
        ],
        history: [
          { date: relDate(-20), status: 'Submitted', note: 'Medical necessity appeal filed' },
          { date: relDate(-4), status: 'Denied', note: 'Appeal denied per policy exclusion clause 4.2' }
        ]
      }
    ];
  }

  function getAppeals() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedAppeals();
    saveAppeals(seeded);
    return seeded;
  }

  function saveAppeals(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  return { getAppeals, saveAppeals };
})();

window.AppealsModule = (function () {
  'use strict';

  const state = {
    search: '',
    providerFilter: 'All',
    statusFilter: 'All',
    typeFilter: 'All'
  };

  function getBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('upheld') || s.includes('approved')) return 'cl-approved';
    if (s.includes('partial')) return 'cl-partially-approved';
    if (s.includes('submitted') || s.includes('review')) return 'cl-submitted';
    if (s.includes('denied') || s.includes('closed')) return 'cl-rejected';
    return 'cl-not-submitted';
  }

  function render(container) {
    if (!container) return;
    const list = AppealsData.getAppeals();
    const esc = Utils.escapeHtml;

    const total = list.length;
    const drafts = list.filter(a => a.status === 'Draft').length;
    const active = list.filter(a => ['Submitted', 'Under Review'].includes(a.status)).length;
    const upheld = list.filter(a => a.status === 'Upheld (Approved)' || a.status === 'Partially Upheld').length;
    const denied = list.filter(a => a.status === 'Denied').length;
    const totalAppealed = list.reduce((s, a) => s + Number(a.appealedAmount || 0), 0);

    const providers = [...new Set(list.map(a => a.insuranceProvider).filter(Boolean))];
    const types = [...new Set(list.map(a => a.appealType).filter(Boolean))];

    const filtered = list.filter(a => {
      if (state.statusFilter !== 'All') {
        if (state.statusFilter === 'ACTIVE' && !['Submitted', 'Under Review'].includes(a.status)) return false;
        else if (state.statusFilter === 'UPHELD' && !['Upheld (Approved)', 'Partially Upheld'].includes(a.status)) return false;
        else if (!['ACTIVE', 'UPHELD'].includes(state.statusFilter) && a.status !== state.statusFilter) return false;
      }
      if (state.providerFilter !== 'All' && a.insuranceProvider !== state.providerFilter) return false;
      if (state.typeFilter !== 'All' && a.appealType !== state.typeFilter) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${a.appealId} ${a.claimId} ${a.patientName} ${a.insuranceProvider} ${a.appealType} ${a.reason}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Appeal Management</h1>
          <p>Manage claim appeals, supporting documents and appeal outcomes.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-primary" onclick="AppealsModule.openNewAppealModal()">
            <i data-lucide="plus"></i><span>File New Appeal</span>
          </button>
        </div>
      </div>

      <div class="pre-kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(155px,1fr));margin-bottom:14px;">
        <button type="button" class="pre-kpi-card ${state.statusFilter === 'All' ? 'active' : ''}" onclick="AppealsModule.setStatusFilter('All')">
          <div class="kpi-top"><span class="kpi-label">Total Appeals</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card ${state.statusFilter === 'Draft' ? 'active' : ''}" onclick="AppealsModule.setStatusFilter('Draft')">
          <div class="kpi-top"><span class="kpi-label">Draft</span></div>
          <div class="kpi-value">${drafts}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${state.statusFilter === 'ACTIVE' ? 'active' : ''}" onclick="AppealsModule.setStatusFilter('ACTIVE')">
          <div class="kpi-top"><span class="kpi-label">Submitted / Review</span></div>
          <div class="kpi-value">${active}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${state.statusFilter === 'UPHELD' ? 'active' : ''}" onclick="AppealsModule.setStatusFilter('UPHELD')">
          <div class="kpi-top"><span class="kpi-label">Upheld</span></div>
          <div class="kpi-value">${upheld}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-rejected ${state.statusFilter === 'Denied' ? 'active' : ''}" onclick="AppealsModule.setStatusFilter('Denied')">
          <div class="kpi-top"><span class="kpi-label">Denied</span></div>
          <div class="kpi-value">${denied}</div>
        </button>
        <div class="pre-kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Appealed</span></div>
          <div class="kpi-value" style="font-size:18px;">${Utils.formatINR(totalAppealed)}</div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.5fr 1fr 1fr 1fr auto;">
            <input type="text" class="ins-input" placeholder="Search Appeal ID, Claim ID, Patient..." value="${esc(state.search)}" oninput="AppealsModule.setSearch(this.value)" />
            <select class="ins-select" onchange="AppealsModule.setProviderFilter(this.value)">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${esc(p)}" ${state.providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="AppealsModule.setTypeFilter(this.value)">
              <option value="All">All Appeal Types</option>
              ${types.map(t => `<option value="${esc(t)}" ${state.typeFilter === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="AppealsModule.setStatusFilter(this.value)">
              <option value="All">All Outcomes</option>
              ${['Draft', 'Submitted', 'Under Review', 'Upheld (Approved)', 'Partially Upheld', 'Denied'].map(s => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AppealsModule.clearFilters()">Clear</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Appeal ID</th>
                <th>Claim ID</th>
                <th>Patient Name</th>
                <th>Insurance Provider</th>
                <th>Appeal Type</th>
                <th class="num">Appealed Amt</th>
                <th class="num">Recovered Amt</th>
                <th>Filed Date</th>
                <th>Deadline</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="11" style="text-align:center;padding:24px;color:#64748b;">No appeals match the selected filters.</td></tr>` : filtered.map(a => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${esc(a.appealId)}</td>
                  <td class="font-mono">${esc(a.claimId)}</td>
                  <td>${esc(a.patientName)}</td>
                  <td>${esc(a.insuranceProvider)}</td>
                  <td>${esc(a.appealType)}</td>
                  <td class="num" style="font-weight:600;">${Utils.formatINR(a.appealedAmount)}</td>
                  <td class="num">${a.recoveredAmount > 0 ? Utils.formatINR(a.recoveredAmount) : '—'}</td>
                  <td>${esc(Utils.formatDate(a.filedDate))}</td>
                  <td>${esc(Utils.formatDate(a.deadlineDate))}</td>
                  <td><span class="cl-badge ${getBadgeClass(a.status)}">${esc(a.status)}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AppealsModule.openDetailModal('${esc(a.appealId)}')">Manage</button>
                      ${a.status === 'Draft' ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="AppealsModule.submitAppeal('${esc(a.appealId)}')">Submit</button>` : ''}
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

  function openDetailModal(appealId) {
    const a = AppealsData.getAppeals().find(x => x.appealId === appealId);
    if (!a) return;
    const esc = Utils.escapeHtml;
    const body = `
      <div>
        <div class="elig-grid-3" style="margin-bottom:12px;">
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${esc(a.claimId)}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${esc(a.patientName)} (${esc(a.patientId)})</div></div>
          <div><div class="detail-kv-label">Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(a.status)}">${esc(a.status)}</span></div></div>
          <div><div class="detail-kv-label">Insurer</div><div class="detail-kv-val">${esc(a.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Appealed Amount</div><div class="detail-kv-val"><strong>${Utils.formatINR(a.appealedAmount)}</strong></div></div>
          <div><div class="detail-kv-label">Recovered Amount</div><div class="detail-kv-val">${Utils.formatINR(a.recoveredAmount || 0)}</div></div>
        </div>
        <div class="elig-banner elig-banner-info" style="margin-bottom:12px;">
          <span><strong>Appeal Justification:</strong> ${esc(a.reason)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <h4 style="margin:0;">Supporting Documents (${(a.documents || []).length})</h4>
          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="AppealsModule.attachDoc('${esc(a.appealId)}')">+ Attach Document</button>
        </div>
        <ul style="margin-bottom:12px;padding-left:18px;font-size:13px;">
          ${(a.documents || []).map(d => `<li><strong>${esc(d.name)}</strong> (${esc(d.ref)}) — ${esc(Utils.formatDate(d.addedDate))}</li>`).join('')}
        </ul>
        ${!['Upheld (Approved)', 'Denied'].includes(a.status) ? `
          <div style="border-top:1px solid #e2e8f0;padding-top:12px;margin-top:12px;">
            <h4 style="margin-top:0;margin-bottom:8px;">Record Insurer Appeal Outcome</h4>
            <div class="elig-grid-3">
              <select id="aplOutcomeStatus" class="ins-select">
                <option value="Upheld (Approved)">Upheld (Approved)</option>
                <option value="Partially Upheld">Partially Upheld</option>
                <option value="Denied">Denied</option>
              </select>
              <input type="number" id="aplRecoveredAmt" class="ins-input" value="${Number(a.appealedAmount || 0)}" min="0" placeholder="Approved Recovery (INR)" />
              <input type="text" id="aplOutcomeNotes" class="ins-input" placeholder="Outcome remarks..." />
            </div>
          </div>
        ` : `<div class="elig-banner elig-banner-success"><span><strong>Outcome:</strong> ${esc(a.outcomeNotes || a.status)}</span></div>`}
      </div>
    `;
    const footer = `
      <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button>
      ${!['Upheld (Approved)', 'Denied'].includes(a.status) ? `<button type="button" class="ins-btn ins-btn-primary" onclick="AppealsModule.recordOutcome('${esc(a.appealId)}')">Save Outcome</button>` : ''}
    `;
    AppLayout.openModal(`Appeal Management — ${a.appealId}`, body, footer);
  }

  function attachDoc(appealId) {
    const list = AppealsData.getAppeals();
    const a = list.find(x => x.appealId === appealId);
    if (!a) return;
    const docNum = (a.documents || []).length + 1;
    a.documents = a.documents || [];
    a.documents.push({
      name: `Additional_Appeal_Evidence_${docNum}.pdf`,
      ref: `DOC-APL-${Date.now().toString().slice(-4)}`,
      addedDate: Utils.getRelativeDateISO(0),
      addedBy: (AppLayout.session && AppLayout.session.name) || 'Insurance Officer'
    });
    AppealsData.saveAppeals(list);
    Utils.showToast('Supporting document attached to appeal.', 'success');
    openDetailModal(appealId);
  }

  function recordOutcome(appealId) {
    const list = AppealsData.getAppeals();
    const a = list.find(x => x.appealId === appealId);
    if (!a) return;
    const status = document.getElementById('aplOutcomeStatus').value;
    const recAmt = Number(document.getElementById('aplRecoveredAmt').value || 0);
    const notes = (document.getElementById('aplOutcomeNotes').value || '').trim();

    a.status = status;
    a.recoveredAmount = status === 'Denied' ? 0 : recAmt;
    a.outcomeDate = Utils.getRelativeDateISO(0);
    a.outcomeNotes = notes || `Appeal ${status}`;
    a.history = a.history || [];
    a.history.push({ date: a.outcomeDate, status, note: a.outcomeNotes });
    AppealsData.saveAppeals(list);

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Appeal Management',
        category: 'Appeals',
        action: `Appeal ${status}`,
        entityType: 'Appeal',
        entityId: a.appealId,
        claimId: a.claimId,
        newState: status,
        outcome: status === 'Denied' ? 'Failed' : 'Success',
        remarks: a.outcomeNotes
      });
    }

    AppLayout.closeModal();
    Utils.showToast(`Appeal ${appealId} updated: ${status}`, 'success');
    render(AppLayout.getModuleContainer());
  }

  function submitAppeal(appealId) {
    const list = AppealsData.getAppeals();
    const a = list.find(x => x.appealId === appealId);
    if (!a) return;
    a.status = 'Submitted';
    a.filedDate = Utils.getRelativeDateISO(0);
    a.history = a.history || [];
    a.history.push({ date: a.filedDate, status: 'Submitted', note: 'Appeal submitted to insurer' });
    AppealsData.saveAppeals(list);
    Utils.showToast(`Appeal ${appealId} submitted.`, 'success');
    render(AppLayout.getModuleContainer());
  }

  function openNewAppealModal(defaultClaimId = '', defaultType = 'Full Rejection Appeal', defaultAmt = 0) {
    const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims() : [];
    const esc = Utils.escapeHtml;
    const body = `
      <div>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Select Claim</label>
          <select id="newAplClaimId" class="ins-select">
            ${claims.map(c => `<option value="${esc(c.claimId)}" ${c.claimId === defaultClaimId ? 'selected' : ''}>${esc(c.claimId)} — ${esc(c.patientName)} (${esc(c.insuranceProvider)})</option>`).join('')}
          </select>
        </div>
        <div class="elig-grid-2" style="margin-bottom:10px;">
          <div class="ins-form-group">
            <label class="ins-label">Appeal Type</label>
            <select id="newAplType" class="ins-select">
              <option value="Full Rejection Appeal" ${defaultType === 'Full Rejection Appeal' ? 'selected' : ''}>Full Rejection Appeal</option>
              <option value="Partial Approval / Disallowed Appeal" ${defaultType === 'Partial Approval / Disallowed Appeal' ? 'selected' : ''}>Partial Approval / Disallowed Appeal</option>
              <option value="Underpayment Dispute" ${defaultType === 'Underpayment Dispute' ? 'selected' : ''}>Underpayment Dispute</option>
              <option value="Medical Necessity Appeal">Medical Necessity Appeal</option>
            </select>
          </div>
          <div class="ins-form-group">
            <label class="ins-label">Appealed Amount (INR)</label>
            <input type="number" id="newAplAmt" class="ins-input" min="1" value="${defaultAmt || 15000}" />
          </div>
        </div>
        <div class="ins-form-group">
          <label class="ins-label">Appeal Justification <span class="required">*</span></label>
          <textarea id="newAplReason" class="ins-input" rows="2" placeholder="Provide clinical/tariff justification for appeal..."></textarea>
        </div>
      </div>
    `;
    const footer = `
      <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
      <button type="button" class="ins-btn ins-btn-primary" onclick="AppealsModule.createAppeal()">Create &amp; Submit Appeal</button>
    `;
    AppLayout.openModal('File New Claim Appeal', body, footer);
  }

  function createAppeal() {
    const claimId = document.getElementById('newAplClaimId').value;
    const appealType = document.getElementById('newAplType').value;
    const appealedAmount = Number(document.getElementById('newAplAmt').value || 0);
    const reason = (document.getElementById('newAplReason').value || '').trim();
    if (!claimId || appealedAmount <= 0 || !reason) {
      Utils.showToast('Please enter claim, valid amount, and justification.', 'error');
      return;
    }
    const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims() : [];
    const c = claims.find(x => x.claimId === claimId) || {};
    const list = AppealsData.getAppeals();
    const id = 'APL-2026-' + String(list.length + 1).padStart(3, '0');
    const due = new Date();
    due.setDate(due.getDate() + 15);

    list.unshift({
      appealId: id,
      claimId,
      insurerClaimRef: c.insurerClaimReference || '—',
      patientId: c.patientId || 'PAT-000',
      patientName: c.patientName || 'Patient',
      insuranceProvider: c.insuranceProvider || 'Insurer',
      appealType,
      appealedAmount,
      recoveredAmount: 0,
      filedDate: Utils.getRelativeDateISO(0),
      deadlineDate: due.toISOString().slice(0, 10),
      status: 'Submitted',
      reason,
      documents: [{ name: 'Appeal_Justification_Letter.pdf', ref: 'DOC-' + id, addedDate: Utils.getRelativeDateISO(0), addedBy: 'Insurance Officer' }],
      history: [{ date: Utils.getRelativeDateISO(0), status: 'Submitted', note: 'Appeal filed and submitted' }]
    });
    AppealsData.saveAppeals(list);

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Appeal Management',
        category: 'Appeals',
        action: 'Appeal Submitted',
        entityType: 'Appeal',
        entityId: id,
        claimId,
        newState: 'Submitted',
        outcome: 'Success',
        remarks: `${appealType}: ${Utils.formatINR(appealedAmount)}`
      });
    }

    AppLayout.closeModal();
    Utils.showToast(`Appeal ${id} created and submitted.`, 'success');
    render(AppLayout.getModuleContainer());
  }

  function setSearch(v) { state.search = v; render(AppLayout.getModuleContainer()); }
  function setProviderFilter(v) { state.providerFilter = v; render(AppLayout.getModuleContainer()); }
  function setStatusFilter(v) { state.statusFilter = v; render(AppLayout.getModuleContainer()); }
  function setTypeFilter(v) { state.typeFilter = v; render(AppLayout.getModuleContainer()); }
  function clearFilters() { state.search = ''; state.providerFilter = 'All'; state.statusFilter = 'All'; state.typeFilter = 'All'; render(AppLayout.getModuleContainer()); }

  return {
    render,
    openDetailModal,
    attachDoc,
    recordOutcome,
    submitAppeal,
    openNewAppealModal,
    createAppeal,
    setSearch,
    setProviderFilter,
    setStatusFilter,
    setTypeFilter,
    clearFilters
  };
})();
