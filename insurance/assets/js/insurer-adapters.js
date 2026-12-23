/**
 * Medora Insurance Claims Portal - INS-P1-025 Insurer Adapters
 * Centralized insurer adapter registry, field/status mappings, payload transformation/preview,
 * simulated data exchange, and exchange history.
 */
window.InsurerAdaptersData = (function () {
  'use strict';

  const ADAPTERS_KEY = 'medora_ins_adapters';
  const EXCHANGES_KEY = 'medora_ins_adapter_exchanges';

  function relDate(offset) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offset);
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seedAdapters() {
    return [
      {
        adapterId: 'ADP-ICICI-01',
        insuranceProvider: 'ICICI Lombard',
        adapterName: 'ICICI Lombard Claims REST Adapter',
        adapterVersion: 'v2.1',
        integrationMode: 'Simulation',
        dataFormat: 'JSON',
        mockEndpoint: 'sim://api.icicilombard.demo/claims/v2',
        authenticationType: 'OAuth 2.0',
        configurationReference: 'CFG-REF-ICICI-01',
        requestTimeout: 30000,
        adapterStatus: 'Active',
        configurationStatus: 'Configured',
        lastExchange: relDate(0) + ' 11:20',
        supportedOperations: [
          'Eligibility Verification', 'Policy Information Retrieval', 'Pre-Authorization Request',
          'Pre-Authorization Status', 'Claim Submission', 'Claim Status Synchronization',
          'Additional Information Response', 'Claim Resubmission'
        ],
        fieldMappings: [
          { internalField: 'claimId', insurerField: 'claim_reference', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'patientId', insurerField: 'member_mrn', dataType: 'String', required: true, rule: 'Uppercase', status: 'Mapped' },
          { internalField: 'policyNumber', insurerField: 'policy_no', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'diagnosisCode', insurerField: 'primary_icd10', dataType: 'String', required: true, rule: 'Uppercase', status: 'Mapped' },
          { internalField: 'claimAmount', insurerField: 'claimed_inr', dataType: 'Number', required: true, rule: 'Currency Formatting', status: 'Mapped' },
          { internalField: 'serviceDate', insurerField: 'service_dt', dataType: 'Date', required: true, rule: 'Date Formatting', status: 'Mapped' }
        ],
        statusMappings: [
          { insurerCode: 'SUB', description: 'Received by Insurer', internalStatus: 'Submitted', operation: 'Claim Submission', status: 'Mapped' },
          { insurerCode: 'PROC', description: 'Under Adjudication', internalStatus: 'Processing', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'INFO_REQ', description: 'Query Raised', internalStatus: 'Pending Information', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'PART_APP', description: 'Partially Approved', internalStatus: 'Partially Approved', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'APP', description: 'Approved', internalStatus: 'Approved', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'REJ', description: 'Rejected', internalStatus: 'Rejected', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'PAY', description: 'Payment Disbursed', internalStatus: 'Paid', operation: 'Remittance Advice', status: 'Mapped' }
        ],
        configurationHistory: [
          { version: 'v2.1', prev: 'v2.0', changedFields: 'statusMappings', reason: 'Added PART_APP normalization', by: 'Integration Admin', date: relDate(-10), status: 'Active' }
        ]
      },
      {
        adapterId: 'ADP-STAR-01',
        insuranceProvider: 'Star Health Insurance',
        adapterName: 'Star Health XML Gateway Adapter',
        adapterVersion: 'v1.4',
        integrationMode: 'Simulation',
        dataFormat: 'XML',
        mockEndpoint: 'sim://xml.starhealth.demo/gateway',
        authenticationType: 'API Key',
        configurationReference: 'CFG-REF-STAR-01',
        requestTimeout: 45000,
        adapterStatus: 'Active',
        configurationStatus: 'Configured',
        lastExchange: relDate(-1) + ' 16:05',
        supportedOperations: [
          'Claim Submission', 'Additional Information Response', 'Claim Status Synchronization', 'Claim Resubmission'
        ],
        fieldMappings: [
          { internalField: 'claimId', insurerField: 'ClaimNumber', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'policyNumber', insurerField: 'PolicyIdentifier', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'diagnosisCode', insurerField: 'ICDCode', dataType: 'String', required: true, rule: 'Uppercase', status: 'Mapped' },
          { internalField: 'claimAmount', insurerField: 'BilledAmount', dataType: 'Number', required: true, rule: 'Currency Formatting', status: 'Mapped' }
        ],
        statusMappings: [
          { insurerCode: 'SUBMITTED', description: 'Claim Registered', internalStatus: 'Submitted', operation: 'Claim Submission', status: 'Mapped' },
          { insurerCode: 'QUERY', description: 'Additional Docs Needed', internalStatus: 'Pending Information', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'APPROVED', description: 'Claim Sanctioned', internalStatus: 'Approved', operation: 'Claim Status Synchronization', status: 'Mapped' },
          { insurerCode: 'REJECTED', description: 'Claim Repudiated', internalStatus: 'Rejected', operation: 'Claim Status Synchronization', status: 'Mapped' }
        ],
        configurationHistory: [
          { version: 'v1.4', prev: 'v1.3', changedFields: 'fieldMappings', reason: 'Mapped ICDCode uppercase rule', by: 'Integration Admin', date: relDate(-14), status: 'Active' }
        ]
      },
      {
        adapterId: 'ADP-HDFC-01',
        insuranceProvider: 'HDFC ERGO',
        adapterName: 'HDFC ERGO Remittance & Claims Adapter',
        adapterVersion: 'v1.2',
        integrationMode: 'Simulation',
        dataFormat: 'CSV',
        mockEndpoint: 'sim://era.hdfcergo.demo/batch',
        authenticationType: 'Bearer Token',
        configurationReference: 'CFG-REF-HDFC-01',
        requestTimeout: 30000,
        adapterStatus: 'Active',
        configurationStatus: 'Configured',
        lastExchange: relDate(-1) + ' 09:30',
        supportedOperations: [
          'Claim Submission', 'Claim Status Synchronization', 'Claim Line Adjudication', 'Remittance Advice'
        ],
        fieldMappings: [
          { internalField: 'claimId', insurerField: 'CLAIM_REF', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'policyNumber', insurerField: 'POLICY_NO', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'claimAmount', insurerField: 'CLAIM_AMT', dataType: 'Number', required: true, rule: 'Currency Formatting', status: 'Mapped' }
        ],
        statusMappings: [
          { insurerCode: 'PAID', description: 'Settled via NEFT', internalStatus: 'Paid', operation: 'Remittance Advice', status: 'Mapped' },
          { insurerCode: 'PARTIAL', description: 'Partial Settlement', internalStatus: 'Partially Approved', operation: 'Remittance Advice', status: 'Mapped' }
        ],
        configurationHistory: []
      },
      {
        adapterId: 'ADP-NIVA-01',
        insuranceProvider: 'Niva Bupa',
        adapterName: 'Niva Bupa Health Exchange Adapter',
        adapterVersion: 'v1.0',
        integrationMode: 'Simulation',
        dataFormat: 'JSON',
        mockEndpoint: 'sim://api.nivabupa.demo/v1',
        authenticationType: 'API Key',
        configurationReference: 'CFG-REF-NIVA-01',
        requestTimeout: 30000,
        adapterStatus: 'Inactive',
        configurationStatus: 'Configuration Required',
        lastExchange: '—',
        supportedOperations: ['Eligibility Verification', 'Claim Submission'],
        fieldMappings: [
          { internalField: 'claimId', insurerField: 'claim_id', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' },
          { internalField: 'diagnosisCode', insurerField: '', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Missing Mapping' }
        ],
        statusMappings: [],
        configurationHistory: []
      }
    ];
  }

  function seedExchanges() {
    return [
      {
        exchangeId: 'EXC-2026-001',
        insuranceProvider: 'ICICI Lombard',
        adapterId: 'ADP-ICICI-01',
        adapterName: 'ICICI Lombard Claims REST Adapter',
        adapterVersion: 'v2.1',
        operation: 'Claim Submission',
        relatedRecordId: 'CLM-GEN-2026-0001',
        requestTimestamp: relDate(-3) + ' 10:12',
        responseTimestamp: relDate(-3) + ' 10:12',
        exchangeStatus: 'Successful',
        errorDescription: '—',
        normalizedResult: 'Submitted (SUB -> Submitted)'
      },
      {
        exchangeId: 'EXC-2026-002',
        insuranceProvider: 'Star Health Insurance',
        adapterId: 'ADP-STAR-01',
        adapterName: 'Star Health XML Gateway Adapter',
        adapterVersion: 'v1.4',
        operation: 'Claim Status Synchronization',
        relatedRecordId: 'CLM-GEN-2026-0004',
        requestTimestamp: relDate(-1) + ' 16:05',
        responseTimestamp: relDate(-1) + ' 16:05',
        exchangeStatus: 'Requires Review',
        errorDescription: 'Unknown Insurer Status: HOLD_AUDIT_99',
        normalizedResult: 'Unmapped Insurer Status (Preserved last confirmed status)'
      }
    ];
  }

  function getAdapters() {
    try {
      const raw = localStorage.getItem(ADAPTERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    const seeded = seedAdapters();
    saveAdapters(seeded);
    return seeded;
  }

  function saveAdapters(list) {
    try { localStorage.setItem(ADAPTERS_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function getExchanges() {
    try {
      const raw = localStorage.getItem(EXCHANGES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    const seeded = seedExchanges();
    saveExchanges(seeded);
    return seeded;
  }

  function saveExchanges(list) {
    try { localStorage.setItem(EXCHANGES_KEY, JSON.stringify(list.slice(0, 200))); } catch (e) {}
  }

  return { getAdapters, saveAdapters, getExchanges, saveExchanges };
})();

window.InsurerAdapterService = (function () {
  'use strict';

  function applyRule(val, rule) {
    const s = String(val ?? '');
    if (rule === 'Uppercase') return s.toUpperCase();
    if (rule === 'Lowercase') return s.toLowerCase();
    if (rule === 'Date Formatting') return s.slice(0, 10);
    if (rule === 'Currency Formatting') return Number(val || 0).toFixed(2);
    return s;
  }

  function escapeXml(str) {
    return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function transformPayload(adapter, internalPayload) {
    const mapped = {};
    const missingFields = [];
    (adapter.fieldMappings || []).forEach(m => {
      if (m.required && !m.insurerField) {
        missingFields.push(m.internalField);
        return;
      }
      if (m.insurerField) {
        mapped[m.insurerField] = applyRule(internalPayload[m.internalField], m.rule);
      }
    });

    let formatted = '';
    if (adapter.dataFormat === 'XML') {
      const tags = Object.entries(mapped).map(([k, v]) => `  <${escapeXml(k)}>${escapeXml(v)}</${escapeXml(k)}>`).join('\n');
      formatted = `<ClaimPayload version="${escapeXml(adapter.adapterVersion)}">\n${tags}\n</ClaimPayload>`;
    } else if (adapter.dataFormat === 'CSV') {
      const headers = Object.keys(mapped).join(',');
      const values = Object.values(mapped).map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
      formatted = `${headers}\n${values}`;
    } else {
      formatted = JSON.stringify(mapped, null, 2);
    }

    return { mapped, formatted, missingFields };
  }

  function mapStatus(adapter, insurerCode) {
    const found = (adapter.statusMappings || []).find(s => s.insurerCode === insurerCode);
    if (found) {
      return { mapped: true, internalStatus: found.internalStatus, description: found.description };
    }
    return { mapped: false, internalStatus: 'Requires Review', description: `Unmapped Insurer Status: ${insurerCode}` };
  }

  function executeInsurerOperation(providerName, operation, payload) {
    const adapters = InsurerAdaptersData.getAdapters();
    const adapter = adapters.find(a => a.insuranceProvider === providerName);
    if (!adapter) {
      return { ok: false, errorCode: 'ADAPTER_NOT_CONFIGURED', message: `No adapter configured for ${providerName}.` };
    }
    if (adapter.adapterStatus !== 'Active') {
      return { ok: false, errorCode: 'ADAPTER_INACTIVE', message: `Adapter ${adapter.adapterId} is Inactive.` };
    }
    if (!(adapter.supportedOperations || []).includes(operation)) {
      return { ok: false, errorCode: 'OPERATION_NOT_SUPPORTED', message: 'Operation Not Supported by Selected Insurer Adapter.' };
    }

    const transformed = transformPayload(adapter, payload || {});
    if (transformed.missingFields.length > 0) {
      return { ok: false, errorCode: 'MISSING_REQUIRED_MAPPING', message: `Missing mapping for: ${transformed.missingFields.join(', ')}` };
    }

    const exId = 'EXC-2026-' + String(InsurerAdaptersData.getExchanges().length + 1).padStart(3, '0');
    const nowStr = Utils.formatDateTime ? Utils.formatDateTime(new Date()) : new Date().toISOString().slice(0, 16);
    const exchanges = InsurerAdaptersData.getExchanges();
    exchanges.unshift({
      exchangeId: exId,
      insuranceProvider: providerName,
      adapterId: adapter.adapterId,
      adapterName: adapter.adapterName,
      adapterVersion: adapter.adapterVersion,
      operation,
      relatedRecordId: (payload && (payload.claimId || payload.requestId)) || '—',
      requestTimestamp: nowStr,
      responseTimestamp: nowStr,
      exchangeStatus: 'Successful',
      errorDescription: '—',
      normalizedResult: `Simulated ${adapter.dataFormat} exchange completed`
    });
    InsurerAdaptersData.saveExchanges(exchanges);

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Insurer Integration',
        category: 'Integration',
        action: 'Integration Exchange Completed',
        entityType: 'Exchange',
        entityId: exId,
        claimId: (payload && payload.claimId) || '—',
        newState: 'Successful',
        outcome: 'Success',
        remarks: `${adapter.adapterId} (${adapter.adapterVersion}) - ${operation}`
      });
    }

    return { ok: true, exchangeId: exId, adapterId: adapter.adapterId, adapterVersion: adapter.adapterVersion, formattedPayload: transformed.formatted };
  }

  return {
    transformPayload,
    mapStatus,
    executeInsurerOperation
  };
})();

window.InsurerAdaptersModule = (function () {
  'use strict';

  const state = {
    subTab: 'adapters', // adapters | preview | history
    search: '',
    formatFilter: 'All',
    statusFilter: 'All',
    selectedAdapterId: null
  };

  function getBadgeClass(st) {
    if (st === 'Active' || st === 'Configured' || st === 'Successful' || st === 'Mapped') return 'cl-approved';
    if (st === 'Configuration Required' || st === 'Requires Review' || st === 'Pending') return 'cl-processing';
    if (st === 'Failed' || st === 'Missing Mapping') return 'cl-rejected';
    return 'cl-not-submitted';
  }

  function render(container) {
    if (!container) return;
    const adapters = InsurerAdaptersData.getAdapters();
    const exchanges = InsurerAdaptersData.getExchanges();
    const esc = Utils.escapeHtml;

    const total = adapters.length;
    const active = adapters.filter(a => a.adapterStatus === 'Active').length;
    const inactive = adapters.filter(a => a.adapterStatus === 'Inactive').length;
    const pendingCfg = adapters.filter(a => a.configurationStatus === 'Configuration Required').length;
    const errors = exchanges.filter(e => e.exchangeStatus === 'Failed' || e.exchangeStatus === 'Requires Review').length;

    let tabContent = '';
    if (state.subTab === 'adapters') {
      const filtered = adapters.filter(a => {
        if (state.formatFilter !== 'All' && a.dataFormat !== state.formatFilter) return false;
        if (state.statusFilter !== 'All' && a.adapterStatus !== state.statusFilter) return false;
        if (state.search) {
          const q = state.search.toLowerCase();
          if (!`${a.adapterId} ${a.insuranceProvider} ${a.adapterName} ${a.dataFormat}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      tabContent = `
        <div class="table-toolbar" style="margin-bottom:10px;">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr auto;">
            <input type="text" class="ins-input" placeholder="Search Adapter ID, Provider, Name..." value="${esc(state.search)}" oninput="InsurerAdaptersModule.setSearch(this.value)" />
            <select class="ins-select" onchange="InsurerAdaptersModule.setFormatFilter(this.value)">
              <option value="All">All Formats</option>
              <option value="JSON" ${state.formatFilter === 'JSON' ? 'selected' : ''}>JSON</option>
              <option value="XML" ${state.formatFilter === 'XML' ? 'selected' : ''}>XML</option>
              <option value="CSV" ${state.formatFilter === 'CSV' ? 'selected' : ''}>CSV</option>
            </select>
            <select class="ins-select" onchange="InsurerAdaptersModule.setStatusFilter(this.value)">
              <option value="All">All Statuses</option>
              <option value="Active" ${state.statusFilter === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Inactive" ${state.statusFilter === 'Inactive' ? 'selected' : ''}>Inactive</option>
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="InsurerAdaptersModule.clearFilters()">Clear</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Adapter ID</th>
                <th>Insurance Provider</th>
                <th>Adapter Name</th>
                <th>Format</th>
                <th>Version</th>
                <th>Ops</th>
                <th>Config Status</th>
                <th>Last Exchange</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(a => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${esc(a.adapterId)}</td>
                  <td>${esc(a.insuranceProvider)}</td>
                  <td>${esc(a.adapterName)}</td>
                  <td><span class="type-badge">${esc(a.dataFormat)}</span></td>
                  <td>${esc(a.adapterVersion)}</td>
                  <td>${(a.supportedOperations || []).length}</td>
                  <td><span class="cl-badge ${getBadgeClass(a.configurationStatus)}">${esc(a.configurationStatus)}</span></td>
                  <td>${esc(a.lastExchange || '—')}</td>
                  <td><span class="cl-badge ${getBadgeClass(a.adapterStatus)}">${esc(a.adapterStatus)}</span></td>
                  <td>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="InsurerAdaptersModule.openAdapterDetail('${esc(a.adapterId)}')">Configure</button>
                      <button type="button" class="ins-btn ${a.adapterStatus === 'Active' ? 'ins-btn-secondary' : 'ins-btn-primary'} ins-btn-sm" onclick="InsurerAdaptersModule.toggleAdapterStatus('${esc(a.adapterId)}')">${a.adapterStatus === 'Active' ? 'Disable' : 'Enable'}</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.subTab === 'preview') {
      const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims() : [];
      const firstAdapter = adapters.find(a => a.adapterId === state.selectedAdapterId) || adapters[0];
      const sampleClaim = claims[0] || { claimId: 'CLM-DEMO-01', patientId: 'PAT-1001', policyNumber: 'POL-9981', diagnosisCode: 'J18.9', claimAmount: 45000, serviceDate: '2026-12-10' };
      const internalPayload = {
        claimId: sampleClaim.claimId,
        patientId: sampleClaim.patientId,
        policyNumber: sampleClaim.policyId || sampleClaim.policyNumber || 'POL-DEMO',
        diagnosisCode: (sampleClaim.diagnosisCodes && sampleClaim.diagnosisCodes[0]) || 'ICD-10-DEMO',
        claimAmount: sampleClaim.proposedClaimAmount || sampleClaim.claimAmount || 45000,
        serviceDate: sampleClaim.createdAt || '2026-12-10'
      };
      const transformed = firstAdapter ? InsurerAdapterService.transformPayload(firstAdapter, internalPayload) : { formatted: '', missingFields: [] };
      tabContent = `
        <div class="elig-banner elig-banner-info" style="margin-bottom:12px;">
          <span>Read-Only Payload Preview (does not transmit). Select an adapter to inspect transformed ${esc(firstAdapter ? firstAdapter.dataFormat : 'JSON')} structure.</span>
        </div>
        <div style="margin-bottom:12px;display:flex;gap:10px;align-items:center;">
          <label class="ins-label" style="margin:0;">Adapter:</label>
          <select class="ins-select" style="max-width:340px;" onchange="InsurerAdaptersModule.selectPreviewAdapter(this.value)">
            ${adapters.map(a => `<option value="${esc(a.adapterId)}" ${firstAdapter && firstAdapter.adapterId === a.adapterId ? 'selected' : ''}>${esc(a.insuranceProvider)} — ${esc(a.adapterName)} (${esc(a.dataFormat)})</option>`).join('')}
          </select>
        </div>
        <div class="elig-grid-2">
          <div>
            <h4>Standard Internal Payload</h4>
            <pre style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:6px;font-size:12px;overflow:auto;">${esc(JSON.stringify(internalPayload, null, 2))}</pre>
          </div>
          <div>
            <h4>Transformed Insurer Payload (${esc(firstAdapter ? firstAdapter.dataFormat : '')})</h4>
            ${transformed.missingFields.length ? `<div class="elig-banner elig-banner-danger" style="margin-bottom:8px;">Missing Required Mappings: ${esc(transformed.missingFields.join(', '))}</div>` : ''}
            <pre style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px;border-radius:6px;font-size:12px;overflow:auto;">${esc(transformed.formatted)}</pre>
          </div>
        </div>
      `;
    } else if (state.subTab === 'history') {
      tabContent = `
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Exchange ID</th>
                <th>Insurance Provider</th>
                <th>Adapter (Version)</th>
                <th>Operation</th>
                <th>Related Record</th>
                <th>Timestamp</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              ${exchanges.map(e => `
                <tr>
                  <td class="font-mono">${esc(e.exchangeId)}</td>
                  <td>${esc(e.insuranceProvider)}</td>
                  <td>${esc(e.adapterName)} (${esc(e.adapterVersion)})</td>
                  <td>${esc(e.operation)}</td>
                  <td class="font-mono">${esc(e.relatedRecordId)}</td>
                  <td>${esc(e.requestTimestamp)}</td>
                  <td><span class="cl-badge ${getBadgeClass(e.exchangeStatus)}">${esc(e.exchangeStatus)}</span></td>
                  <td>${esc(e.errorDescription !== '—' ? e.errorDescription : e.normalizedResult)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    container.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
          <div>
            <h3 style="margin:0;">Insurer Integration</h3>
            <p style="margin:0;font-size:12.5px;color:#64748b;">Manage insurer-specific adapters and simulated electronic insurance workflows.</p>
          </div>
          <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="InsurerAdaptersModule.openAddAdapterModal()">+ Add Adapter</button>
        </div>

        <div class="pre-kpi-row" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr));margin-bottom:14px;">
          <div class="pre-kpi-card"><div class="kpi-top"><span class="kpi-label">Total Adapters</span></div><div class="kpi-value">${total}</div></div>
          <div class="pre-kpi-card kpi-approved"><div class="kpi-top"><span class="kpi-label">Active</span></div><div class="kpi-value">${active}</div></div>
          <div class="pre-kpi-card"><div class="kpi-top"><span class="kpi-label">Inactive</span></div><div class="kpi-value">${inactive}</div></div>
          <div class="pre-kpi-card kpi-info-req"><div class="kpi-top"><span class="kpi-label">Pending Config</span></div><div class="kpi-value">${pendingCfg}</div></div>
          <div class="pre-kpi-card kpi-rejected"><div class="kpi-top"><span class="kpi-label">Integration Alerts</span></div><div class="kpi-value">${errors}</div></div>
        </div>

        <div class="settings-tabs" style="margin-bottom:12px;">
          <button type="button" class="settings-tab-btn ${state.subTab === 'adapters' ? 'active' : ''}" onclick="InsurerAdaptersModule.setSubTab('adapters')">Insurer Adapters</button>
          <button type="button" class="settings-tab-btn ${state.subTab === 'preview' ? 'active' : ''}" onclick="InsurerAdaptersModule.setSubTab('preview')">Payload Preview</button>
          <button type="button" class="settings-tab-btn ${state.subTab === 'history' ? 'active' : ''}" onclick="InsurerAdaptersModule.setSubTab('history')">Exchange History (${exchanges.length})</button>
        </div>

        ${tabContent}
      </div>
    `;
  }

  function toggleAdapterStatus(adapterId) {
    if (typeof PermissionsService !== 'undefined' && !PermissionsService.requirePermission('insurer.adapter.activate')) return;
    const list = InsurerAdaptersData.getAdapters();
    const adp = list.find(a => a.adapterId === adapterId);
    if (!adp) return;

    if (adp.adapterStatus !== 'Active') {
      const missing = (adp.fieldMappings || []).filter(m => m.required && !m.insurerField);
      if (missing.length > 0) {
        Utils.showToast(`Cannot enable: Missing required field mapping for ${missing.map(m => m.internalField).join(', ')}`, 'error');
        return;
      }
      adp.adapterStatus = 'Active';
      adp.configurationStatus = 'Configured';
    } else {
      adp.adapterStatus = 'Inactive';
    }
    InsurerAdaptersData.saveAdapters(list);
    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Insurer Integration',
        category: 'Integration',
        action: adp.adapterStatus === 'Active' ? 'Adapter Enabled' : 'Adapter Disabled',
        entityType: 'Adapter',
        entityId: adp.adapterId,
        newState: adp.adapterStatus,
        outcome: 'Success',
        remarks: `${adp.adapterName} (${adp.adapterVersion})`
      });
    }
    Utils.showToast(`Adapter ${adapterId} is now ${adp.adapterStatus}.`, 'success');
    AppLayout.switchSettingsTab('adapters');
  }

  function openAdapterDetail(adapterId) {
    const adp = InsurerAdaptersData.getAdapters().find(a => a.adapterId === adapterId);
    if (!adp) return;
    const esc = Utils.escapeHtml;
    const body = `
      <div>
        <div class="elig-grid-3" style="margin-bottom:12px;">
          <div><div class="detail-kv-label">Adapter ID</div><div class="detail-kv-val font-mono">${esc(adp.adapterId)}</div></div>
          <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${esc(adp.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Format / Auth</div><div class="detail-kv-val">${esc(adp.dataFormat)} / ${esc(adp.authenticationType)}</div></div>
        </div>
        <h4>Field Mappings</h4>
        <table class="ins-table" style="margin-bottom:12px;">
          <thead><tr><th>Internal Field</th><th>Insurer Field</th><th>Rule</th><th>Status</th></tr></thead>
          <tbody>
            ${(adp.fieldMappings || []).map(m => `
              <tr>
                <td class="font-mono">${esc(m.internalField)}</td>
                <td class="font-mono">${esc(m.insurerField || '—')}</td>
                <td>${esc(m.rule)}</td>
                <td><span class="cl-badge ${getBadgeClass(m.status)}">${esc(m.status)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <h4>Status Code Mappings</h4>
        <table class="ins-table">
          <thead><tr><th>Insurer Code</th><th>Description</th><th>Medora Status</th></tr></thead>
          <tbody>
            ${(adp.statusMappings || []).length === 0 ? `<tr><td colspan="3" style="color:#64748b;">No status mappings configured.</td></tr>` : adp.statusMappings.map(s => `
              <tr><td class="font-mono">${esc(s.insurerCode)}</td><td>${esc(s.description)}</td><td><strong>${esc(s.internalStatus)}</strong></td></tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    const footer = `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button>`;
    AppLayout.openModal(`Adapter Configuration — ${adp.adapterName}`, body, footer);
  }

  function openAddAdapterModal() {
    if (typeof PermissionsService !== 'undefined' && !PermissionsService.requirePermission('insurer.adapter.create')) return;
    const body = `
      <div>
        <div class="elig-grid-2" style="margin-bottom:10px;">
          <div class="ins-form-group"><label class="ins-label">Insurance Provider</label><input type="text" id="newAdpProv" class="ins-input" placeholder="e.g. Bajaj Allianz" /></div>
          <div class="ins-form-group"><label class="ins-label">Adapter Name</label><input type="text" id="newAdpName" class="ins-input" placeholder="e.g. Bajaj Claims JSON Adapter" /></div>
        </div>
        <div class="elig-grid-2">
          <div class="ins-form-group"><label class="ins-label">Data Format</label><select id="newAdpFmt" class="ins-select"><option value="JSON">JSON</option><option value="XML">XML</option><option value="CSV">CSV</option></select></div>
          <div class="ins-form-group"><label class="ins-label">Auth Type (Demo Ref Only)</label><select id="newAdpAuth" class="ins-select"><option value="OAuth 2.0">OAuth 2.0</option><option value="API Key">API Key</option><option value="Bearer Token">Bearer Token</option><option value="None">None</option></select></div>
        </div>
      </div>
    `;
    const footer = `
      <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
      <button type="button" class="ins-btn ins-btn-primary" onclick="InsurerAdaptersModule.createAdapter()">Create Adapter</button>
    `;
    AppLayout.openModal('Add Demonstration Insurer Adapter', body, footer);
  }

  function createAdapter() {
    const prov = (document.getElementById('newAdpProv').value || '').trim();
    const name = (document.getElementById('newAdpName').value || '').trim();
    const fmt = document.getElementById('newAdpFmt').value;
    const auth = document.getElementById('newAdpAuth').value;
    if (!prov || !name) { Utils.showToast('Provider and Adapter Name are required.', 'error'); return; }
    const list = InsurerAdaptersData.getAdapters();
    const id = 'ADP-DEMO-' + String(list.length + 1).padStart(2, '0');
    list.push({
      adapterId: id,
      insuranceProvider: prov,
      adapterName: name,
      adapterVersion: 'v1.0',
      integrationMode: 'Simulation',
      dataFormat: fmt,
      mockEndpoint: 'sim://demo.insurer/v1',
      authenticationType: auth,
      configurationReference: 'CFG-' + id,
      adapterStatus: 'Inactive',
      configurationStatus: 'Configuration Required',
      lastExchange: '—',
      supportedOperations: ['Claim Submission', 'Claim Status Synchronization'],
      fieldMappings: [{ internalField: 'claimId', insurerField: 'claim_ref', dataType: 'String', required: true, rule: 'Direct Mapping', status: 'Mapped' }],
      statusMappings: []
    });
    InsurerAdaptersData.saveAdapters(list);
    AppLayout.closeModal();
    Utils.showToast(`Adapter ${id} created.`, 'success');
    AppLayout.switchSettingsTab('adapters');
  }

  function setSubTab(t) { state.subTab = t; AppLayout.switchSettingsTab('adapters'); }
  function selectPreviewAdapter(id) { state.selectedAdapterId = id; AppLayout.switchSettingsTab('adapters'); }
  function setSearch(v) { state.search = v; AppLayout.switchSettingsTab('adapters'); }
  function setFormatFilter(v) { state.formatFilter = v; AppLayout.switchSettingsTab('adapters'); }
  function setStatusFilter(v) { state.statusFilter = v; AppLayout.switchSettingsTab('adapters'); }
  function clearFilters() { state.search = ''; state.formatFilter = 'All'; state.statusFilter = 'All'; AppLayout.switchSettingsTab('adapters'); }

  return {
    render,
    toggleAdapterStatus,
    openAdapterDetail,
    openAddAdapterModal,
    createAdapter,
    setSubTab,
    selectPreviewAdapter,
    setSearch,
    setFormatFilter,
    setStatusFilter,
    clearFilters
  };
})();
