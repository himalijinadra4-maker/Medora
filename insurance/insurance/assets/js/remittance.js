/**
 * Medora Insurance Claims Portal - INS-P1-022 Electronic Remittance Advice Processing
 * Manages simulated electronic remittance advice, file import & preview, deterministic claim matching,
 * financial validation, discrepancy detection, and Payment Reconciliation integration.
 */
window.RemittanceData = (function () {
  'use strict';

  const STORAGE_KEY = 'medora_ins_remittances';

  function relDate(offset) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seedRemittances() {
    return [
      {
        remittanceId: 'REM-2026-001',
        remittanceVersion: 1,
        insuranceProvider: 'ICICI Lombard',
        insurerRemittanceReference: 'ERA-ICICI-77810',
        paymentReference: 'NEFT-ICICI-901244',
        remittanceDate: relDate(-3),
        receivedAt: relDate(-3),
        paymentDate: relDate(-2),
        currency: 'INR',
        totalRemittanceAmount: 80000,
        matchedAmount: 80000,
        unmatchedAmount: 0,
        processingStatus: 'Processed',
        processingReference: 'PROC-REM-1001',
        processedBy: 'Finance Officer',
        processedAt: relDate(-2),
        providerAdjustments: [],
        claimEntries: [
          {
            entryId: 'ENT-001',
            insurerClaimReference: 'INS-CLM-100001',
            matchedClaimId: 'CLM-GEN-2026-0001',
            claimVersion: 1,
            submittedAmount: 85000,
            approvedAmount: 80000,
            disallowedAmount: 5000,
            reportedPaymentAmount: 80000,
            adjustmentAmount: -5000,
            adjustmentReason: 'Standard Room Rent Cap',
            matchingStatus: 'Automatically Matched',
            lineAllocations: []
          }
        ],
        remittanceHistory: [
          { dateTime: relDate(-3) + ' 10:15', action: 'Remittance Received', user: 'Simulated Insurer', ref: 'ERA-ICICI-77810', prev: '—', next: 'Received', outcome: 'Success', remarks: 'Electronic remittance received' },
          { dateTime: relDate(-2) + ' 14:20', action: 'Remittance Processed', user: 'Finance Officer', ref: 'PROC-REM-1001', prev: 'Matched', next: 'Processed', outcome: 'Success', remarks: 'Expected payment allocation created; awaiting confirmed hospital receipt' }
        ]
      },
      {
        remittanceId: 'REM-2026-002',
        remittanceVersion: 1,
        insuranceProvider: 'Star Health Insurance',
        insurerRemittanceReference: 'ERA-STAR-55291',
        paymentReference: 'UTR-STAR-338192',
        remittanceDate: relDate(-2),
        receivedAt: relDate(-2),
        paymentDate: relDate(-1),
        currency: 'INR',
        totalRemittanceAmount: 85000,
        matchedAmount: 90000,
        unmatchedAmount: 0,
        processingStatus: 'Requires Review',
        providerAdjustments: [
          { adjRef: 'PADJ-STAR-01', category: 'Provider-Level Adjustment', amount: -5000, reason: 'Prior Overpayment Recovery Offset' }
        ],
        claimEntries: [
          {
            entryId: 'ENT-002',
            insurerClaimReference: 'INS-CLM-100002',
            matchedClaimId: 'CLM-GEN-2026-0002',
            claimVersion: 1,
            submittedAmount: 45000,
            approvedAmount: 40000,
            disallowedAmount: 5000,
            reportedPaymentAmount: 40000,
            adjustmentAmount: -5000,
            adjustmentReason: 'Copayment 10%',
            matchingStatus: 'Automatically Matched',
            lineAllocations: []
          },
          {
            entryId: 'ENT-003',
            insurerClaimReference: 'INS-CLM-100003',
            matchedClaimId: 'CLM-GEN-2026-0003',
            claimVersion: 1,
            submittedAmount: 32000,
            approvedAmount: 30000,
            disallowedAmount: 2000,
            reportedPaymentAmount: 30000,
            adjustmentAmount: -2000,
            adjustmentReason: 'Non-Covered Consumables',
            matchingStatus: 'Automatically Matched',
            lineAllocations: []
          },
          {
            entryId: 'ENT-004',
            insurerClaimReference: 'INS-CLM-100004',
            matchedClaimId: 'CLM-GEN-2026-0004',
            claimVersion: 1,
            submittedAmount: 20000,
            approvedAmount: 20000,
            disallowedAmount: 0,
            reportedPaymentAmount: 20000,
            adjustmentAmount: 0,
            adjustmentReason: '—',
            matchingStatus: 'Automatically Matched',
            lineAllocations: []
          }
        ],
        remittanceHistory: [
          { dateTime: relDate(-2) + ' 11:00', action: 'Remittance Received', user: 'Simulated Insurer', ref: 'ERA-STAR-55291', prev: '—', next: 'Received', outcome: 'Success', remarks: 'Consolidated 3-claim remittance with -₹5,000 provider-level adjustment' }
        ]
      },
      {
        remittanceId: 'REM-2026-003',
        remittanceVersion: 1,
        insuranceProvider: 'HDFC ERGO',
        insurerRemittanceReference: 'ERA-HDFC-41902',
        paymentReference: 'NEFT-HDFC-774120',
        remittanceDate: relDate(-1),
        receivedAt: relDate(-1),
        paymentDate: relDate(0),
        currency: 'INR',
        totalRemittanceAmount: 90000,
        matchedAmount: 70000,
        unmatchedAmount: 20000,
        processingStatus: 'Partially Matched',
        providerAdjustments: [],
        claimEntries: [
          {
            entryId: 'ENT-005',
            insurerClaimReference: 'INS-CLM-100005',
            matchedClaimId: 'CLM-GEN-2026-0005',
            claimVersion: 1,
            submittedAmount: 75000,
            approvedAmount: 70000,
            disallowedAmount: 5000,
            reportedPaymentAmount: 70000,
            adjustmentAmount: -5000,
            adjustmentReason: 'Deductible Applied',
            matchingStatus: 'Automatically Matched',
            lineAllocations: []
          },
          {
            entryId: 'ENT-006',
            insurerClaimReference: 'INS-UNKNOWN-9981',
            matchedClaimId: '',
            claimVersion: null,
            submittedAmount: 20000,
            approvedAmount: 20000,
            disallowedAmount: 0,
            reportedPaymentAmount: 20000,
            adjustmentAmount: 0,
            adjustmentReason: '—',
            matchingStatus: 'Unmatched',
            lineAllocations: []
          }
        ],
        remittanceHistory: [
          { dateTime: relDate(-1) + ' 09:30', action: 'Remittance Received', user: 'Simulated Insurer', ref: 'ERA-HDFC-41902', prev: '—', next: 'Partially Matched', outcome: 'Warning', remarks: '1 unmatched entry (INS-UNKNOWN-9981, ₹20,000)' }
        ]
      }
    ];
  }

  function getRemittances() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedRemittances();
    saveRemittances(seeded);
    return seeded;
  }

  function saveRemittances(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  return { getRemittances, saveRemittances };
})();

window.RemittanceModule = (function () {
  'use strict';

  const state = {
    mode: 'list', // list | details | print
    activeRemittanceId: null,
    detailTab: 'overview',
    search: '',
    providerFilter: 'All',
    statusFilter: 'All',
    importPreview: null
  };

  function getBadgeClass(status) {
    const map = {
      'Processed': 'cl-approved',
      'Matched': 'cl-approved',
      'Automatically Matched': 'cl-approved',
      'Manually Matched': 'cl-submitted',
      'Partially Matched': 'cl-processing',
      'Awaiting Matching': 'cl-processing',
      'Requires Review': 'cl-pending-information',
      'Unmatched': 'cl-rejected',
      'Processing Failed': 'cl-rejected',
      'Duplicate Entry': 'cl-rejected'
    };
    return map[status] || 'cl-not-submitted';
  }

  function matchRemittanceEntries(rem) {
    const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims() : [];
    let matchedSum = 0;
    let unmatchedSum = 0;

    (rem.claimEntries || []).forEach(ent => {
      if (ent.matchingStatus === 'Manually Matched' && ent.matchedClaimId) {
        matchedSum += Number(ent.reportedPaymentAmount || 0);
        return;
      }
      const candidates = claims.filter(c =>
        (ent.insurerClaimReference && c.insurerClaimReference === ent.insurerClaimReference) ||
        (ent.matchedClaimId && c.claimId === ent.matchedClaimId)
      );
      if (candidates.length === 1) {
        ent.matchedClaimId = candidates[0].claimId;
        ent.claimVersion = candidates[0].submittedClaimVersion || candidates[0].claimVersion || 1;
        ent.matchingStatus = 'Automatically Matched';
        matchedSum += Number(ent.reportedPaymentAmount || 0);
      } else if (candidates.length > 1) {
        ent.matchingStatus = 'Multiple Matches Found';
        unmatchedSum += Number(ent.reportedPaymentAmount || 0);
      } else if (ent.matchedClaimId) {
        ent.matchingStatus = 'Automatically Matched';
        matchedSum += Number(ent.reportedPaymentAmount || 0);
      } else {
        ent.matchingStatus = 'Unmatched';
        unmatchedSum += Number(ent.reportedPaymentAmount || 0);
      }
    });

    rem.matchedAmount = matchedSum;
    rem.unmatchedAmount = unmatchedSum;
    return rem;
  }

  function validateRemittanceFinancials(rem) {
    const entrySum = (rem.claimEntries || []).reduce((s, e) => s + Number(e.reportedPaymentAmount || 0), 0);
    const provAdj = (rem.providerAdjustments || []).reduce((s, a) => s + Number(a.amount || 0), 0);
    const expectedTotal = entrySum + provAdj;
    const totalMatches = Math.abs(expectedTotal - Number(rem.totalRemittanceAmount || 0)) < 1;
    const unmatchedCount = (rem.claimEntries || []).filter(e => e.matchingStatus === 'Unmatched' || e.matchingStatus === 'Multiple Matches Found').length;
    return {
      valid: totalMatches && unmatchedCount === 0 && Boolean(rem.insurerRemittanceReference) && Boolean(rem.paymentReference),
      totalMatches,
      expectedTotal,
      unmatchedCount
    };
  }

  function render(container) {
    if (!container) return;
    if (state.mode === 'details' && state.activeRemittanceId) {
      renderDetails(container);
      return;
    }
    if (state.mode === 'print' && state.activeRemittanceId) {
      renderPrint(container);
      return;
    }
    renderMainPage(container);
  }

  function renderMainPage(container) {
    const list = RemittanceData.getRemittances();
    const total = list.length;
    const awaiting = list.filter(r => ['Received', 'Imported', 'Awaiting Matching', 'Requires Review'].includes(r.processingStatus)).length;
    const partial = list.filter(r => r.processingStatus === 'Partially Matched').length;
    const processed = list.filter(r => r.processingStatus === 'Processed').length;
    const unmatchedEntries = list.reduce((s, r) => s + (r.claimEntries || []).filter(e => e.matchingStatus === 'Unmatched').length, 0);
    const totalAmount = list.reduce((s, r) => s + Number(r.totalRemittanceAmount || 0), 0);
    const providers = [...new Set(list.map(r => r.insuranceProvider).filter(Boolean))];
    const esc = Utils.escapeHtml;

    const filtered = list.filter(r => {
      if (state.statusFilter !== 'All' && r.processingStatus !== state.statusFilter) return false;
      if (state.providerFilter !== 'All' && r.insuranceProvider !== state.providerFilter) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${r.remittanceId} ${r.insurerRemittanceReference} ${r.paymentReference} ${r.insuranceProvider} ${(r.claimEntries || []).map(e => e.matchedClaimId + ' ' + e.insurerClaimReference).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Remittance Processing</h1>
          <p>Process electronic insurer remittance advice and match payment details with insurance claims.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RemittanceModule.refreshSimulated()">
            <i data-lucide="refresh-cw"></i><span>Refresh Remittance</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="RemittanceModule.openImportModal()">
            <i data-lucide="upload"></i><span>Import Remittance</span>
          </button>
        </div>
      </div>

      <div class="elig-banner elig-banner-info" style="margin-bottom:14px;">
        <i data-lucide="info"></i>
        <span><strong>Simulated Electronic Remittance Advice:</strong> Processing a remittance records insurer-reported payment allocations. Confirm actual hospital bank receipt separately in <strong>Reconciliation</strong>.</span>
      </div>

      <div class="pre-kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin-bottom:14px;">
        <button type="button" class="pre-kpi-card ${state.statusFilter === 'All' ? 'active' : ''}" onclick="RemittanceModule.setStatusFilter('All')">
          <div class="kpi-top"><span class="kpi-label">Total Remittances</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-info-req ${state.statusFilter === 'Requires Review' ? 'active' : ''}" onclick="RemittanceModule.setStatusFilter('Requires Review')">
          <div class="kpi-top"><span class="kpi-label">Awaiting / Review</span></div>
          <div class="kpi-value">${awaiting}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-partial ${state.statusFilter === 'Partially Matched' ? 'active' : ''}" onclick="RemittanceModule.setStatusFilter('Partially Matched')">
          <div class="kpi-top"><span class="kpi-label">Partially Matched</span></div>
          <div class="kpi-value">${partial}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${state.statusFilter === 'Processed' ? 'active' : ''}" onclick="RemittanceModule.setStatusFilter('Processed')">
          <div class="kpi-top"><span class="kpi-label">Processed</span></div>
          <div class="kpi-value">${processed}</div>
        </button>
        <div class="pre-kpi-card kpi-rejected">
          <div class="kpi-top"><span class="kpi-label">Unmatched Entries</span></div>
          <div class="kpi-value">${unmatchedEntries}</div>
        </div>
        <div class="pre-kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Reported Amt</span></div>
          <div class="kpi-value" style="font-size:18px;">${Utils.formatINR(totalAmount)}</div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr auto;">
            <input type="text" class="ins-input" placeholder="Search Remittance ID, Ref, Payment Ref, Claim ID..." value="${esc(state.search)}" oninput="RemittanceModule.setSearch(this.value)" />
            <select class="ins-select" onchange="RemittanceModule.setProviderFilter(this.value)">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${esc(p)}" ${state.providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
            </select>
            <select class="ins-select" onchange="RemittanceModule.setStatusFilter(this.value)">
              <option value="All">All Statuses</option>
              ${['Received', 'Imported', 'Awaiting Matching', 'Partially Matched', 'Matched', 'Requires Review', 'Processed'].map(s => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RemittanceModule.clearFilters()">Clear Filters</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Remittance ID</th>
                <th>Insurance Provider</th>
                <th>Insurer Remittance Ref</th>
                <th>Payment Ref</th>
                <th>Payment Date</th>
                <th class="num">Claims</th>
                <th class="num">Total Amount</th>
                <th class="num">Matched Amt</th>
                <th class="num">Unmatched Amt</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="11" style="text-align:center;padding:24px;color:#64748b;">No remittance records match these filters.</td></tr>` : filtered.map(r => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${esc(r.remittanceId)}</td>
                  <td>${esc(r.insuranceProvider)}</td>
                  <td class="font-mono">${esc(r.insurerRemittanceReference)}</td>
                  <td class="font-mono">${esc(r.paymentReference)}</td>
                  <td>${esc(Utils.formatDate(r.paymentDate))}</td>
                  <td class="num">${(r.claimEntries || []).length}</td>
                  <td class="num" style="font-weight:600;">${Utils.formatINR(r.totalRemittanceAmount)}</td>
                  <td class="num">${Utils.formatINR(r.matchedAmount)}</td>
                  <td class="num" style="${r.unmatchedAmount > 0 ? 'color:#dc2626;font-weight:600;' : ''}">${Utils.formatINR(r.unmatchedAmount)}</td>
                  <td><span class="cl-badge ${getBadgeClass(r.processingStatus)}">${esc(r.processingStatus)}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RemittanceModule.openDetails('${esc(r.remittanceId)}')">View</button>
                      ${r.processingStatus !== 'Processed' ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RemittanceModule.processRemittance('${esc(r.remittanceId)}')">Process</button>` : ''}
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

  function openDetails(remId, tab = 'overview') {
    state.activeRemittanceId = remId;
    state.detailTab = tab;
    state.mode = 'details';
    renderDetails(AppLayout.getModuleContainer());
  }

  function renderDetails(container) {
    const rem = RemittanceData.getRemittances().find(r => r.remittanceId === state.activeRemittanceId);
    if (!rem) { state.mode = 'list'; renderMainPage(container); return; }
    const esc = Utils.escapeHtml;
    const val = validateRemittanceFinancials(rem);

    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'entries', label: `Claim Entries (${(rem.claimEntries || []).length})` },
      { id: 'adjustments', label: 'Adjustments' },
      { id: 'history', label: 'Processing History' }
    ];

    let body = '';
    if (state.detailTab === 'overview') {
      body = `
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Remittance ID</div><div class="detail-kv-val font-mono">${esc(rem.remittanceId)}</div></div>
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${esc(rem.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Insurer Remittance Ref</div><div class="detail-kv-val font-mono">${esc(rem.insurerRemittanceReference)}</div></div>
          <div><div class="detail-kv-label">Payment Reference</div><div class="detail-kv-val font-mono">${esc(rem.paymentReference)}</div></div>
          <div><div class="detail-kv-label">Payment Date</div><div class="detail-kv-val">${esc(Utils.formatDate(rem.paymentDate))}</div></div>
          <div><div class="detail-kv-label">Processing Status</div><div class="detail-kv-val"><span class="cl-badge ${getBadgeClass(rem.processingStatus)}">${esc(rem.processingStatus)}</span></div></div>
          <div><div class="detail-kv-label">Total Remittance Amount</div><div class="detail-kv-val"><strong>${Utils.formatINR(rem.totalRemittanceAmount)}</strong></div></div>
          <div><div class="detail-kv-label">Matched Amount</div><div class="detail-kv-val">${Utils.formatINR(rem.matchedAmount)}</div></div>
          <div><div class="detail-kv-label">Unmatched Amount</div><div class="detail-kv-val">${Utils.formatINR(rem.unmatchedAmount)}</div></div>
        </div>
        <div class="elig-banner ${val.valid ? 'elig-banner-success' : 'elig-banner-warning'}">
          <i data-lucide="${val.valid ? 'check-circle-2' : 'alert-triangle'}"></i>
          <span>Financial Validation: Expected Net = ${Utils.formatINR(val.expectedTotal)} vs Remittance Total = ${Utils.formatINR(rem.totalRemittanceAmount)}. Unmatched Entries: ${val.unmatchedCount}.</span>
        </div>
      `;
    } else if (state.detailTab === 'entries') {
      body = `
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Entry ID</th>
                <th>Insurer Claim Ref</th>
                <th>Matched Claim ID</th>
                <th>Version</th>
                <th class="num">Submitted</th>
                <th class="num">Approved</th>
                <th class="num">Disallowed</th>
                <th class="num">Reported Paid</th>
                <th>Matching Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${(rem.claimEntries || []).map(e => `
                <tr>
                  <td class="font-mono">${esc(e.entryId)}</td>
                  <td class="font-mono">${esc(e.insurerClaimReference)}</td>
                  <td class="font-mono">${esc(e.matchedClaimId || '—')}</td>
                  <td>${e.claimVersion ? 'v' + e.claimVersion : '—'}</td>
                  <td class="num">${Utils.formatINR(e.submittedAmount)}</td>
                  <td class="num">${Utils.formatINR(e.approvedAmount)}</td>
                  <td class="num">${Utils.formatINR(e.disallowedAmount)}</td>
                  <td class="num" style="font-weight:600;">${Utils.formatINR(e.reportedPaymentAmount)}</td>
                  <td><span class="cl-badge ${getBadgeClass(e.matchingStatus)}">${esc(e.matchingStatus)}</span></td>
                  <td>
                    ${e.matchingStatus === 'Unmatched' || e.matchingStatus === 'Multiple Matches Found' ? `
                      <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RemittanceModule.openManualMatchModal('${esc(rem.remittanceId)}', '${esc(e.entryId)}')">Match Claim</button>
                    ` : `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openWorkspace('${esc(e.matchedClaimId)}'); AppLayout.navigate('reconciliation', true, 'reconcile');">Reconcile</button>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.detailTab === 'adjustments') {
      const adjs = [...(rem.providerAdjustments || []), ...(rem.claimEntries || []).filter(e => e.adjustmentAmount).map(e => ({ adjRef: e.entryId, category: 'Claim-Level Adjustment', amount: e.adjustmentAmount, reason: e.adjustmentReason }))];
      body = adjs.length === 0 ? `<p style="color:#64748b;">No insurer adjustments reported in this remittance.</p>` : `
        <table class="ins-table">
          <thead><tr><th>Reference</th><th>Category</th><th class="num">Amount</th><th>Reason</th></tr></thead>
          <tbody>${adjs.map(a => `<tr><td class="font-mono">${esc(a.adjRef)}</td><td>${esc(a.category)}</td><td class="num">${Utils.formatINR(a.amount)}</td><td>${esc(a.reason)}</td></tr>`).join('')}</tbody>
        </table>
      `;
    } else if (state.detailTab === 'history') {
      body = `
        <div class="pre-timeline">
          ${(rem.remittanceHistory || []).map(h => `
            <div class="pre-timeline-item">
              <strong>${esc(h.action)}</strong> <span class="badge badge-neutral">${esc(h.outcome)}</span>
              <div class="history-meta">${esc(h.dateTime)} &bull; ${esc(h.user)} &bull; Ref: ${esc(h.ref)}</div>
              <div class="history-remarks">${esc(h.remarks)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Remittance — ${esc(rem.remittanceId)}</h1>
          <p>${esc(rem.insuranceProvider)} &bull; Ref: ${esc(rem.insurerRemittanceReference)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RemittanceModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RemittanceModule.openPrint('${esc(rem.remittanceId)}')">Print Remittance Summary</button>
          ${rem.processingStatus !== 'Processed' ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RemittanceModule.processRemittance('${esc(rem.remittanceId)}')">Process Remittance</button>` : ''}
        </div>
      </div>
      <div class="ins-card">
        <div class="settings-tabs">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${state.detailTab === t.id ? 'active' : ''}" onclick="RemittanceModule.openDetails('${esc(rem.remittanceId)}', '${t.id}')">${t.label}</button>`).join('')}
        </div>
        ${body}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  }

  function openManualMatchModal(remId, entryId) {
    const rem = RemittanceData.getRemittances().find(r => r.remittanceId === remId);
    const entry = rem && (rem.claimEntries || []).find(e => e.entryId === entryId);
    if (!entry) return;
    const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims().filter(c => c.submissionStatus === 'Submitted') : [];
    const esc = Utils.escapeHtml;
    const html = `
      <form onsubmit="RemittanceModule.handleManualMatch(event, '${esc(remId)}', '${esc(entryId)}')">
        <p><strong>Insurer Claim Ref:</strong> ${esc(entry.insurerClaimReference)} &bull; <strong>Reported Payment:</strong> ${Utils.formatINR(entry.reportedPaymentAmount)}</p>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Select Matching Claim <span class="required">*</span></label>
          <select id="remMatchClaimId" class="ins-select" required>
            <option value="">Select submitted claim...</option>
            ${claims.map(c => `<option value="${esc(c.claimId)}">${esc(c.claimId)} — ${esc(c.patientName)} (${esc(c.insuranceProvider)}, ${Utils.formatINR(c.proposedClaimAmount)})</option>`).join('')}
          </select>
        </div>
        <div class="ins-form-group" style="margin-bottom:14px;">
          <label class="ins-label">Matching Reason <span class="required">*</span></label>
          <input type="text" id="remMatchReason" class="ins-input" required placeholder="e.g., Confirmed insurer claim reference mapping" />
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
          <button type="submit" class="ins-btn ins-btn-primary">Confirm Match</button>
        </div>
      </form>
    `;
    AppLayout.openModal(`Manual Claim Match — ${entryId}`, html, '');
  }

  function handleManualMatch(e, remId, entryId) {
    e.preventDefault();
    const claimId = document.getElementById('remMatchClaimId').value;
    const reason = document.getElementById('remMatchReason').value.trim();
    if (!claimId || !reason) return;

    const list = RemittanceData.getRemittances();
    const rem = list.find(r => r.remittanceId === remId);
    const entry = rem && (rem.claimEntries || []).find(x => x.entryId === entryId);
    if (!entry) return;

    entry.matchedClaimId = claimId;
    entry.claimVersion = 1;
    entry.matchingStatus = 'Manually Matched';
    entry.matchReason = reason;
    matchRemittanceEntries(rem);
    if (rem.unmatchedAmount === 0 && rem.processingStatus === 'Partially Matched') {
      rem.processingStatus = 'Matched';
    }
    rem.remittanceHistory.push({
      dateTime: Utils.formatDateTime(new Date()),
      action: 'Claim Manually Matched',
      user: (AppLayout.session && AppLayout.session.name) || 'Finance Officer',
      ref: claimId,
      prev: 'Unmatched',
      next: 'Manually Matched',
      outcome: 'Success',
      remarks: reason
    });
    RemittanceData.saveRemittances(list);
    AppLayout.closeModal();
    Utils.showToast(`Entry ${entryId} matched to ${claimId}`, 'success');
    renderDetails(AppLayout.getModuleContainer());
  }

  function processRemittance(remId) {
    const list = RemittanceData.getRemittances();
    const rem = list.find(r => r.remittanceId === remId);
    if (!rem) return;
    if (rem.processingStatus === 'Processed') {
      Utils.showToast('Remittance already processed.', 'info');
      return;
    }

    const val = validateRemittanceFinancials(rem);
    if (val.unmatchedCount > 0) {
      Utils.showToast(`Cannot process: ${val.unmatchedCount} unmatched claim entry(ies) remain.`, 'warning');
      openDetails(remId, 'entries');
      return;
    }

    const procRef = 'PROC-REM-' + Date.now().toString().slice(-5);
    const officer = (AppLayout.session && AppLayout.session.name) || 'Finance Officer';
    const nowStr = Utils.formatDateTime(new Date());

    rem.processingStatus = 'Processed';
    rem.processingReference = procRef;
    rem.processedBy = officer;
    rem.processedAt = Utils.getRelativeDateISO(0);
    rem.remittanceHistory = rem.remittanceHistory || [];
    rem.remittanceHistory.push({
      dateTime: nowStr,
      action: 'Remittance Processed',
      user: officer,
      ref: procRef,
      prev: 'Matched',
      next: 'Processed',
      outcome: 'Success',
      remarks: 'Expected payment allocation created; hospital receipt must be confirmed separately.'
    });
    RemittanceData.saveRemittances(list);

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Remittance Processing',
        category: 'Financial Reconciliation',
        action: 'Remittance Processed',
        entityType: 'Remittance',
        entityId: rem.remittanceId,
        claimId: (rem.claimEntries[0] && rem.claimEntries[0].matchedClaimId) || 'MULTIPLE',
        newState: 'Processed',
        outcome: 'Success',
        transactionReference: procRef,
        remarks: `Processed ${rem.insurerRemittanceReference} (${Utils.formatINR(rem.totalRemittanceAmount)})`
      });
    }

    Utils.showToast('Electronic remittance advice processed successfully in the demonstration environment.', 'success');
    render(AppLayout.getModuleContainer());
  }

  function openImportModal() {
    const html = `
      <div>
        <p style="font-size:13px;color:#475569;">Import a demonstration JSON or CSV electronic remittance advice file, or load a sample simulated remittance.</p>
        <div class="ins-form-group" style="margin-bottom:12px;">
          <label class="ins-label">Select JSON or CSV Remittance File</label>
          <input type="file" id="remImportFile" accept=".json,.csv" class="ins-input" onchange="RemittanceModule.handleFileSelect(this)" />
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RemittanceModule.loadSampleImport()">Load Sample Demo Remittance</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
        </div>
        <div id="remImportPreviewBox" style="margin-top:14px;"></div>
      </div>
    `;
    AppLayout.openModal('Import Insurance Payment Details', html, '');
  }

  function loadSampleImport() {
    const sample = {
      insuranceProvider: 'Bajaj Allianz',
      insurerRemittanceReference: 'ERA-BAJAJ-' + Math.floor(10000 + Math.random() * 89999),
      paymentReference: 'NEFT-BAJAJ-' + Math.floor(100000 + Math.random() * 899999),
      paymentDate: Utils.getRelativeDateISO(0),
      currency: 'INR',
      totalRemittanceAmount: 55000,
      claimEntries: [
        { entryId: 'ENT-IMP-1', insurerClaimReference: 'INS-CLM-100006', submittedAmount: 60000, approvedAmount: 55000, disallowedAmount: 5000, reportedPaymentAmount: 55000, adjustmentAmount: -5000, adjustmentReason: 'Policy Sub-limit' }
      ]
    };
    showImportPreview(sample, 'sample_era_bajaj.json');
  }

  function handleFileSelect(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const text = ev.target.result;
        let parsed = null;
        if (file.name.endsWith('.json')) {
          parsed = JSON.parse(text);
        } else {
          const lines = text.trim().split(/\r?\n/);
          const rows = lines.slice(1).map((ln, idx) => {
            const cols = ln.split(',').map(c => c.trim());
            return {
              entryId: `ENT-CSV-${idx + 1}`,
              insurerClaimReference: cols[0] || '',
              submittedAmount: Number(cols[1] || 0),
              approvedAmount: Number(cols[2] || 0),
              disallowedAmount: Math.max(0, Number(cols[1] || 0) - Number(cols[2] || 0)),
              reportedPaymentAmount: Number(cols[3] || 0),
              adjustmentAmount: Number(cols[4] || 0),
              adjustmentReason: cols[5] || 'CSV Import'
            };
          }).filter(r => r.insurerClaimReference);
          parsed = {
            insuranceProvider: 'Imported Insurer (CSV)',
            insurerRemittanceReference: 'ERA-CSV-' + Date.now().toString().slice(-5),
            paymentReference: 'PAY-CSV-' + Date.now().toString().slice(-5),
            paymentDate: Utils.getRelativeDateISO(0),
            currency: 'INR',
            totalRemittanceAmount: rows.reduce((s, r) => s + r.reportedPaymentAmount, 0),
            claimEntries: rows
          };
        }
        showImportPreview(parsed, file.name);
      } catch (err) {
        Utils.showToast('Invalid remittance file format.', 'error');
      }
    };
    reader.readAsText(file);
  }

  function showImportPreview(data, fileName) {
    const existing = RemittanceData.getRemittances();
    const isDup = existing.some(r => r.insurerRemittanceReference === data.insurerRemittanceReference);
    state.importPreview = data;
    const esc = Utils.escapeHtml;
    const box = document.getElementById('remImportPreviewBox');
    if (!box) return;
    box.innerHTML = `
      <div class="elig-banner ${isDup ? 'elig-banner-danger' : 'elig-banner-info'}" style="margin-bottom:10px;">
        <span>${isDup ? `Duplicate Remittance Detected (${esc(data.insurerRemittanceReference)}) — Import Blocked.` : `Previewing ${esc(fileName)}: ${(data.claimEntries || []).length} entry(ies), Total ${Utils.formatINR(data.totalRemittanceAmount)}`}</span>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        ${!isDup ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RemittanceModule.confirmImport()">Confirm Import</button>` : ''}
      </div>
    `;
  }

  function confirmImport() {
    const data = state.importPreview;
    if (!data) return;
    const list = RemittanceData.getRemittances();
    const newRem = matchRemittanceEntries({
      remittanceId: 'REM-2026-' + String(list.length + 1).padStart(3, '0'),
      remittanceVersion: 1,
      insuranceProvider: data.insuranceProvider,
      insurerRemittanceReference: data.insurerRemittanceReference,
      paymentReference: data.paymentReference,
      remittanceDate: Utils.getRelativeDateISO(0),
      receivedAt: Utils.getRelativeDateISO(0),
      paymentDate: data.paymentDate || Utils.getRelativeDateISO(0),
      currency: data.currency || 'INR',
      totalRemittanceAmount: Number(data.totalRemittanceAmount || 0),
      providerAdjustments: data.providerAdjustments || [],
      claimEntries: data.claimEntries || [],
      processingStatus: 'Imported',
      remittanceHistory: [
        { dateTime: Utils.formatDateTime(new Date()), action: 'Remittance Imported', user: (AppLayout.session && AppLayout.session.name) || 'Finance Officer', ref: data.insurerRemittanceReference, prev: '—', next: 'Imported', outcome: 'Success', remarks: 'Imported via Remittance Processing' }
      ]
    });
    if (newRem.unmatchedAmount > 0 && newRem.matchedAmount > 0) newRem.processingStatus = 'Partially Matched';
    else if (newRem.unmatchedAmount > 0) newRem.processingStatus = 'Awaiting Matching';
    else newRem.processingStatus = 'Matched';

    list.unshift(newRem);
    RemittanceData.saveRemittances(list);
    state.importPreview = null;
    AppLayout.closeModal();
    Utils.showToast(`Remittance ${newRem.remittanceId} imported.`, 'success');
    render(AppLayout.getModuleContainer());
  }

  function refreshSimulated() {
    Utils.showToast('Simulated electronic remittance feed is up to date.', 'info');
    render(AppLayout.getModuleContainer());
  }

  function openPrint(remId) {
    state.activeRemittanceId = remId;
    state.mode = 'print';
    renderPrint(AppLayout.getModuleContainer());
  }

  function renderPrint(container) {
    const rem = RemittanceData.getRemittances().find(r => r.remittanceId === state.activeRemittanceId);
    if (!rem) return;
    const esc = Utils.escapeHtml;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Remittance Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RemittanceModule.openDetails('${esc(rem.remittanceId)}')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print</button>
        </div>
      </div>
      <div class="ins-card">
        <h2>Medora Hospital — Electronic Remittance Advice Summary</h2>
        <p><strong>Remittance ID:</strong> ${esc(rem.remittanceId)} | <strong>Insurer:</strong> ${esc(rem.insuranceProvider)} | <strong>Payment Ref:</strong> ${esc(rem.paymentReference)}</p>
        <p><strong>Total Remittance Amount:</strong> ${Utils.formatINR(rem.totalRemittanceAmount)} | <strong>Status:</strong> ${esc(rem.processingStatus)}</p>
        <p style="font-size:12px;color:#64748b;">Note: Insurer-reported remittance advice is distinct from confirmed hospital bank receipts.</p>
      </div>
    `;
  }

  function backToList() {
    state.mode = 'list';
    state.activeRemittanceId = null;
    renderMainPage(AppLayout.getModuleContainer());
  }

  function setSearch(v) { state.search = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setProviderFilter(v) { state.providerFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function setStatusFilter(v) { state.statusFilter = v; renderMainPage(AppLayout.getModuleContainer()); }
  function clearFilters() { state.search = ''; state.providerFilter = 'All'; state.statusFilter = 'All'; renderMainPage(AppLayout.getModuleContainer()); }

  return {
    render,
    openDetails,
    openManualMatchModal,
    handleManualMatch,
    processRemittance,
    openImportModal,
    loadSampleImport,
    handleFileSelect,
    confirmImport,
    refreshSimulated,
    openPrint,
    backToList,
    setSearch,
    setProviderFilter,
    setStatusFilter,
    clearFilters
  };
})();
