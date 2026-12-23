/**
 * Medora Insurance Claims Portal - INS-P1-019 Requests for Information
 * Manages insurer Additional Information Requests, Minimum Necessary disclosure review,
 * 5-step response preparation, simulated submission/acknowledgement, and overdue tracking.
 */
window.InfoRequestsData = (function () {
  'use strict';

  const STORAGE_KEY = 'medora_ins_info_requests';

  function relDate(offsetDays) {
    if (window.Utils && Utils.getRelativeDateISO) return Utils.getRelativeDateISO(offsetDays);
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function seedRequests() {
    return [
      {
        requestId: 'RFI-2026-001',
        claimId: 'CLM-2026-004',
        insurerClaimRef: 'INS-REF-90412',
        patientId: 'PAT-1004',
        patientName: 'Meera Nair',
        insuranceProvider: 'Star Health Insurance',
        requestCategory: 'Clinical Justification & Discharge Summary',
        requestedItems: [
          { id: 'DOC-1', label: 'Signed Discharge Summary (Clinical)', type: 'Document', required: true, attached: true, fileName: 'discharge_summary_pat1004.pdf', minimumNecessary: true },
          { id: 'DOC-2', label: 'Operative / Procedure Notes', type: 'Document', required: true, attached: false, fileName: '', minimumNecessary: true },
          { id: 'CLAR-1', label: 'Clarify medical necessity for extended ICU stay (2 days)', type: 'Clarification', required: true, responseText: '', minimumNecessary: true }
        ],
        requestedDate: relDate(-8),
        responseDueDate: relDate(-1), // Overdue
        assignedOfficer: 'Ananya Verma',
        status: 'Awaiting Documents',
        disclosureReviewed: false,
        minimumNecessaryVerified: false,
        submissionAttempts: 0,
        lastUpdated: relDate(-2),
        insurerMessage: 'Please furnish signed operative notes and justification for 2-day ICU stay prior to final adjudication.',
        history: [
          { date: relDate(-8), status: 'Received', note: 'Information request received from Star Health Insurance' },
          { date: relDate(-6), status: 'Under Review', note: 'Assigned to Ananya Verma for clinical document gathering' },
          { date: relDate(-2), status: 'Awaiting Documents', note: 'Discharge summary attached; awaiting operative notes from Surgery dept' }
        ]
      },
      {
        requestId: 'RFI-2026-002',
        claimId: 'CLM-2026-002',
        insurerClaimRef: 'INS-REF-88321',
        patientId: 'PAT-1002',
        patientName: 'Priya Sharma',
        insuranceProvider: 'ICICI Lombard',
        requestCategory: 'Diagnostic & Lab Reports',
        requestedItems: [
          { id: 'DOC-3', label: 'Pre-operative Pathology & Blood Panel', type: 'Document', required: true, attached: true, fileName: 'lab_panel_pat1002.pdf', minimumNecessary: true },
          { id: 'CLAR-2', label: 'Confirm date of symptom onset for policy waiting period check', type: 'Clarification', required: true, responseText: 'Acute onset documented on visit date; no prior history.', minimumNecessary: true }
        ],
        requestedDate: relDate(-5),
        responseDueDate: relDate(4),
        assignedOfficer: 'Rohan Mehta',
        status: 'Ready for Response',
        disclosureReviewed: true,
        minimumNecessaryVerified: true,
        disclosureReviewer: 'Rohan Mehta',
        disclosureNotes: 'Excluded unrelated outpatient history; only acute episode lab panel included.',
        submissionAttempts: 0,
        lastUpdated: relDate(-1),
        insurerMessage: 'Provide pre-op pathology report and confirm acute symptom onset date.',
        history: [
          { date: relDate(-5), status: 'Received', note: 'RFI received from ICICI Lombard' },
          { date: relDate(-2), status: 'Awaiting Disclosure Review', note: 'Documents assembled' },
          { date: relDate(-1), status: 'Ready for Response', note: 'Minimum Necessary disclosure approved by Rohan Mehta' }
        ]
      },
      {
        requestId: 'RFI-2026-003',
        claimId: 'CLM-2026-005',
        insurerClaimRef: 'INS-REF-91005',
        patientId: 'PAT-1005',
        patientName: 'Vikram Singh',
        insuranceProvider: 'HDFC ERGO',
        requestCategory: 'Itemized Billing & Implant Invoice',
        requestedItems: [
          { id: 'DOC-4', label: 'Manufacturer Implant Sticker & Tax Invoice', type: 'Document', required: true, attached: true, fileName: 'implant_invoice_pat1005.pdf', minimumNecessary: true }
        ],
        requestedDate: relDate(-10),
        responseDueDate: relDate(2),
        assignedOfficer: 'Ananya Verma',
        status: 'Response Submitted',
        disclosureReviewed: true,
        minimumNecessaryVerified: true,
        disclosureReviewer: 'Ananya Verma',
        submissionAttempts: 1,
        submittedAt: relDate(-1),
        submissionRef: 'RFI-SUB-55821',
        lastUpdated: relDate(-1),
        insurerMessage: 'Submit orthopedic implant barcode sticker and GST invoice.',
        history: [
          { date: relDate(-10), status: 'Received', note: 'RFI received from HDFC ERGO' },
          { date: relDate(-1), status: 'Response Submitted', note: 'Response package submitted (Ref: RFI-SUB-55821)' }
        ]
      },
      {
        requestId: 'RFI-2026-004',
        claimId: 'CLM-2026-003',
        insurerClaimRef: 'INS-REF-87109',
        patientId: 'PAT-1003',
        patientName: 'Arjun Patel',
        insuranceProvider: 'Max Bupa / Niva Bupa',
        requestCategory: 'Policy & Identity Clarification',
        requestedItems: [
          { id: 'CLAR-3', label: 'Confirm employee corporate group ID mapping', type: 'Clarification', required: true, responseText: 'Corporate Group ID GRP-4402 verified against HR roster.', minimumNecessary: true }
        ],
        requestedDate: relDate(-4),
        responseDueDate: relDate(6),
        assignedOfficer: 'Rohan Mehta',
        status: 'Submission Failed',
        disclosureReviewed: true,
        minimumNecessaryVerified: true,
        submissionAttempts: 1,
        lastError: 'Insurer gateway timeout (HTTP 504) during RFI packet upload.',
        lastUpdated: relDate(0),
        insurerMessage: 'Clarify corporate group policy mapping for dependent coverage.',
        history: [
          { date: relDate(-4), status: 'Received', note: 'RFI received from Niva Bupa' },
          { date: relDate(0), status: 'Submission Failed', note: 'Transmission failed: Insurer gateway timeout (HTTP 504)' }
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function isOverdue(req) {
    if (!req.responseDueDate) return false;
    const closedOrSent = ['Response Submitted', 'Acknowledgement Pending', 'Acknowledged', 'Closed'];
    if (closedOrSent.includes(req.status)) return false;
    const today = new Date().toISOString().slice(0, 10);
    return req.responseDueDate < today;
  }

  return {
    getRequests,
    saveRequests,
    isOverdue
  };
})();

window.InfoRequestsModule = (function () {
  'use strict';

  const state = {
    search: '',
    statusFilter: 'All',
    providerFilter: 'All',
    overdueOnly: false,
    wizardReqId: null,
    wizardStep: 1
  };

  function badgeClass(status) {
    switch (status) {
      case 'Acknowledged':
      case 'Closed': return 'badge-success';
      case 'Response Submitted':
      case 'Ready for Response': return 'badge-info';
      case 'Submission Failed':
      case 'Further Information Required': return 'badge-danger';
      default: return 'badge-warning';
    }
  }

  function renderPendingInfoView() {
    const requests = InfoRequestsData.getRequests();
    const openStatuses = ['Received', 'Under Review', 'Awaiting Documents', 'Awaiting Disclosure Review', 'Response Draft', 'Ready for Response', 'Further Information Required', 'Submission Failed'];
    const openCount = requests.filter(r => openStatuses.includes(r.status)).length;
    const awaitingDocsCount = requests.filter(r => r.status === 'Awaiting Documents' || r.status === 'Awaiting Disclosure Review').length;
    const readyCount = requests.filter(r => r.status === 'Ready for Response').length;
    const submittedCount = requests.filter(r => ['Response Submitted', 'Acknowledgement Pending', 'Acknowledged'].includes(r.status)).length;
    const overdueCount = requests.filter(r => InfoRequestsData.isOverdue(r)).length;

    const providers = [...new Set(requests.map(r => r.insuranceProvider).filter(Boolean))];

    const filtered = requests.filter(r => {
      if (state.overdueOnly && !InfoRequestsData.isOverdue(r)) return false;
      if (state.statusFilter !== 'All') {
        if (state.statusFilter === 'OPEN' && !openStatuses.includes(r.status)) return false;
        else if (state.statusFilter === 'AWAITING' && r.status !== 'Awaiting Documents' && r.status !== 'Awaiting Disclosure Review') return false;
        else if (state.statusFilter === 'SUBMITTED' && !['Response Submitted', 'Acknowledgement Pending', 'Acknowledged'].includes(r.status)) return false;
        else if (!['OPEN', 'AWAITING', 'SUBMITTED'].includes(state.statusFilter) && r.status !== state.statusFilter) return false;
      }
      if (state.providerFilter !== 'All' && r.insuranceProvider !== state.providerFilter) return false;
      if (state.search) {
        const q = state.search.toLowerCase();
        const hay = `${r.requestId} ${r.claimId} ${r.patientName} ${r.insuranceProvider} ${r.requestCategory}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const esc = Utils.escapeHtml;

    return `
      <div class="ins-rfi-wrapper">
        <div class="ins-kpi-grid" style="grid-template-columns:repeat(auto-fit,minmax(175px,1fr));margin-bottom:16px;">
          <div class="ins-kpi-card ${state.statusFilter === 'OPEN' && !state.overdueOnly ? 'active-filter' : ''}" style="cursor:pointer;" onclick="InfoRequestsModule.filterByCard('OPEN', false)">
            <div class="ins-kpi-label">Open Information Requests</div>
            <div class="ins-kpi-value">${openCount}</div>
          </div>
          <div class="ins-kpi-card ${state.statusFilter === 'AWAITING' ? 'active-filter' : ''}" style="cursor:pointer;" onclick="InfoRequestsModule.filterByCard('AWAITING', false)">
            <div class="ins-kpi-label">Awaiting Documents / Review</div>
            <div class="ins-kpi-value" style="color:var(--warning-600,#d97706);">${awaitingDocsCount}</div>
          </div>
          <div class="ins-kpi-card ${state.statusFilter === 'Ready for Response' ? 'active-filter' : ''}" style="cursor:pointer;" onclick="InfoRequestsModule.filterByCard('Ready for Response', false)">
            <div class="ins-kpi-label">Ready for Response</div>
            <div class="ins-kpi-value" style="color:var(--primary-600,#2563eb);">${readyCount}</div>
          </div>
          <div class="ins-kpi-card ${state.statusFilter === 'SUBMITTED' ? 'active-filter' : ''}" style="cursor:pointer;" onclick="InfoRequestsModule.filterByCard('SUBMITTED', false)">
            <div class="ins-kpi-label">Responses Submitted</div>
            <div class="ins-kpi-value" style="color:var(--success-600,#16a34a);">${submittedCount}</div>
          </div>
          <div class="ins-kpi-card ${state.overdueOnly ? 'active-filter' : ''}" style="cursor:pointer;" onclick="InfoRequestsModule.filterByCard('All', true)">
            <div class="ins-kpi-label">Overdue Requests</div>
            <div class="ins-kpi-value" style="color:var(--danger-600,#dc2626);">${overdueCount}</div>
          </div>
        </div>

        <div class="ins-filter-bar" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;align-items:center;">
          <input type="text" class="form-control" style="max-width:260px;" placeholder="Search Request ID, Claim ID, Patient..." value="${esc(state.search)}" oninput="InfoRequestsModule.setSearch(this.value)" />
          <select class="form-control" style="max-width:200px;" onchange="InfoRequestsModule.setProviderFilter(this.value)">
            <option value="All">All Insurers</option>
            ${providers.map(p => `<option value="${esc(p)}" ${state.providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
          </select>
          <select class="form-control" style="max-width:190px;" onchange="InfoRequestsModule.setStatusFilter(this.value)">
            <option value="All">All Statuses</option>
            ${['Received', 'Under Review', 'Awaiting Documents', 'Awaiting Disclosure Review', 'Response Draft', 'Ready for Response', 'Response Submitted', 'Acknowledged', 'Submission Failed', 'Closed'].map(s => `<option value="${s}" ${state.statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <button class="btn btn-outline btn-sm" onclick="InfoRequestsModule.clearFilters()">Clear Filters</button>
        </div>

        <div class="ins-table-responsive">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Claim ID</th>
                <th>Patient Name</th>
                <th>Insurance Provider</th>
                <th>Request Category</th>
                <th>Requested Date</th>
                <th>Response Due Date</th>
                <th>Assigned To</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="10" style="text-align:center;padding:24px;color:var(--text-muted);">No information requests match the selected filters.</td></tr>
              ` : filtered.map(r => {
                const overdue = InfoRequestsData.isOverdue(r);
                return `
                  <tr>
                    <td><strong>${esc(r.requestId)}</strong></td>
                    <td><a href="#" onclick="event.preventDefault(); ClaimTrackingModule.openTrackDetails('${esc(r.claimId)}')">${esc(r.claimId)}</a></td>
                    <td>${esc(r.patientName)} <span style="color:var(--text-muted);font-size:11px;">(${esc(r.patientId)})</span></td>
                    <td>${esc(r.insuranceProvider)}</td>
                    <td>${esc(r.requestCategory)}</td>
                    <td>${esc(Utils.formatDate(r.requestedDate))}</td>
                    <td>
                      ${r.responseDueDate ? esc(Utils.formatDate(r.responseDueDate)) : '—'}
                      ${overdue ? '<span class="badge badge-danger" style="margin-left:4px;font-size:10px;">Overdue</span>' : ''}
                    </td>
                    <td>${esc(r.assignedOfficer || 'Unassigned')}</td>
                    <td><span class="badge ${badgeClass(r.status)}">${esc(r.status)}</span></td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button class="btn btn-outline btn-xs" onclick="InfoRequestsModule.openRequestDetail('${esc(r.requestId)}')">View</button>
                        ${['Received', 'Under Review', 'Awaiting Documents', 'Awaiting Disclosure Review', 'Response Draft', 'Further Information Required'].includes(r.status) ? `
                          <button class="btn btn-primary btn-xs" onclick="InfoRequestsModule.openPrepareResponse('${esc(r.requestId)}')">Prepare Response</button>
                        ` : ''}
                        ${r.status === 'Ready for Response' ? `
                          <button class="btn btn-primary btn-xs" onclick="InfoRequestsModule.submitResponse('${esc(r.requestId)}')">Submit</button>
                        ` : ''}
                        ${r.status === 'Submission Failed' ? `
                          <button class="btn btn-danger btn-xs" onclick="InfoRequestsModule.submitResponse('${esc(r.requestId)}')">Retry</button>
                        ` : ''}
                        ${r.status === 'Response Submitted' ? `
                          <button class="btn btn-outline btn-xs" onclick="InfoRequestsModule.simulateAcknowledgement('${esc(r.requestId)}')">Sync Ack</button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderClaimInfoRequests(claim) {
    const requests = InfoRequestsData.getRequests().filter(r => r.claimId === claim.claimId);
    const esc = Utils.escapeHtml;
    if (requests.length === 0) {
      return `
        <div class="ins-card" style="padding:20px;text-align:center;">
          <p style="color:var(--text-muted);margin-bottom:10px;">No insurer information requests recorded for <strong>${esc(claim.claimId)}</strong>.</p>
          <button class="btn btn-outline btn-sm" onclick="InfoRequestsModule.createMockRequest('${esc(claim.claimId)}')">+ Log Simulated Insurer RFI</button>
        </div>
      `;
    }
    return `
      <div class="ins-card" style="padding:16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h4 style="margin:0;">Information Requests (${requests.length})</h4>
          <button class="btn btn-outline btn-sm" onclick="InfoRequestsModule.createMockRequest('${esc(claim.claimId)}')">+ Log Simulated RFI</button>
        </div>
        <table class="ins-table">
          <thead>
            <tr>
              <th>Request ID</th>
              <th>Category</th>
              <th>Requested</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${requests.map(r => `
              <tr>
                <td><strong>${esc(r.requestId)}</strong></td>
                <td>${esc(r.requestCategory)}</td>
                <td>${esc(Utils.formatDate(r.requestedDate))}</td>
                <td>${r.responseDueDate ? esc(Utils.formatDate(r.responseDueDate)) : '—'} ${InfoRequestsData.isOverdue(r) ? '<span class="badge badge-danger">Overdue</span>' : ''}</td>
                <td><span class="badge ${badgeClass(r.status)}">${esc(r.status)}</span></td>
                <td>
                  <button class="btn btn-outline btn-xs" onclick="InfoRequestsModule.openRequestDetail('${esc(r.requestId)}')">View</button>
                  <button class="btn btn-primary btn-xs" onclick="InfoRequestsModule.openPrepareResponse('${esc(r.requestId)}')">Manage</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function openRequestDetail(requestId) {
    const req = InfoRequestsData.getRequests().find(r => r.requestId === requestId);
    if (!req) return;
    const esc = Utils.escapeHtml;
    const html = `
      <div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px;background:var(--bg-subtle,#f8fafc);padding:12px;border-radius:8px;">
          <div><small style="color:var(--text-muted);">Claim ID</small><div><strong>${esc(req.claimId)}</strong></div></div>
          <div><small style="color:var(--text-muted);">Insurer</small><div><strong>${esc(req.insuranceProvider)}</strong></div></div>
          <div><small style="color:var(--text-muted);">Status</small><div><span class="badge ${badgeClass(req.status)}">${esc(req.status)}</span></div></div>
          <div><small style="color:var(--text-muted);">Patient</small><div>${esc(req.patientName)} (${esc(req.patientId)})</div></div>
          <div><small style="color:var(--text-muted);">Due Date</small><div>${req.responseDueDate ? esc(Utils.formatDate(req.responseDueDate)) : '—'}</div></div>
          <div><small style="color:var(--text-muted);">Disclosure Verified</small><div>${req.minimumNecessaryVerified ? 'Yes (' + esc(req.disclosureReviewer || 'Officer') + ')' : 'Pending'}</div></div>
        </div>
        <div class="ins-alert-banner info" style="margin-bottom:14px;">
          <strong>Insurer Request:</strong> ${esc(req.insurerMessage)}
        </div>
        <h5>Requested Items</h5>
        <ul style="margin-bottom:14px;padding-left:18px;">
          ${req.requestedItems.map(it => `
            <li style="margin-bottom:6px;">
              <strong>[${esc(it.type)}]</strong> ${esc(it.label)}
              ${it.type === 'Document' ? (it.attached ? `<span class="badge badge-success">Attached: ${esc(it.fileName)}</span>` : `<span class="badge badge-warning">Missing</span>`) : (it.responseText ? `<div style="font-size:12px;color:var(--text-muted);">Response: ${esc(it.responseText)}</div>` : `<span class="badge badge-warning">Pending Clarification</span>`)}
            </li>
          `).join('')}
        </ul>
        <h5>Activity History</h5>
        <div style="max-height:140px;overflow:auto;border:1px solid var(--border-color,#e2e8f0);border-radius:6px;padding:8px;margin-bottom:14px;">
          ${(req.history || []).map(h => `<div style="font-size:12px;margin-bottom:4px;"><strong>${esc(Utils.formatDate(h.date))}</strong> [${esc(h.status)}]: ${esc(h.note)}</div>`).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button class="btn btn-outline" onclick="AppLayout.closeModal()">Close</button>
          <button class="btn btn-primary" onclick="AppLayout.closeModal(); InfoRequestsModule.openPrepareResponse('${esc(req.requestId)}')">Prepare / Update Response</button>
        </div>
      </div>
    `;
    AppLayout.openModal(`Additional Documents — ${req.requestId}`, html, '');
  }

  function openPrepareResponse(requestId, step = 1) {
    state.wizardReqId = requestId;
    state.wizardStep = step;
    renderWizardModal();
  }

  function renderWizardModal() {
    const req = InfoRequestsData.getRequests().find(r => r.requestId === state.wizardReqId);
    if (!req) return;
    const esc = Utils.escapeHtml;
    const s = state.wizardStep;

    const steps = ['1. Review Request', '2. Documents & Clarifications', '3. Minimum Necessary Review', '4. Review Package', '5. Submit'];
    const stepBar = `
      <div style="display:flex;gap:6px;margin-bottom:16px;flex-wrap:wrap;">
        ${steps.map((lbl, idx) => {
          const active = idx + 1 === s;
          return `<span class="badge ${active ? 'badge-primary' : (idx + 1 < s ? 'badge-success' : 'badge-neutral')}" style="padding:5px 10px;">${lbl}</span>`;
        }).join('')}
      </div>
    `;

    let body = '';
    if (s === 1) {
      body = `
        <div class="ins-alert-banner info" style="margin-bottom:12px;">
          <strong>Category:</strong> ${esc(req.requestCategory)}<br/>
          <strong>Insurer Message:</strong> ${esc(req.insurerMessage)}
        </div>
        <p><strong>Claim:</strong> ${esc(req.claimId)} | <strong>Patient:</strong> ${esc(req.patientName)} | <strong>Due Date:</strong> ${esc(Utils.formatDate(req.responseDueDate))}</p>
      `;
    } else if (s === 2) {
      body = `
        <p style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">Attach required documents or enter clarifications. Only items relevant to the request should be included.</p>
        ${req.requestedItems.map((it, i) => `
          <div style="border:1px solid var(--border-color,#e2e8f0);border-radius:6px;padding:10px;margin-bottom:10px;">
            <div style="font-weight:600;margin-bottom:6px;">${esc(it.label)} <span class="badge badge-neutral">${esc(it.type)}</span></div>
            ${it.type === 'Document' ? `
              <div style="display:flex;gap:8px;align-items:center;">
                <input type="text" class="form-control" id="rfiItemFile_${i}" value="${esc(it.fileName || '')}" placeholder="e.g., operative_notes_${esc(req.patientId.toLowerCase())}.pdf" />
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('rfiItemFile_${i}').value='clinical_doc_${esc(req.patientId.toLowerCase())}_${i+1}.pdf'">Attach Sample</button>
              </div>
            ` : `
              <textarea class="form-control" id="rfiItemText_${i}" rows="2" placeholder="Enter concise clinical/billing clarification...">${esc(it.responseText || '')}</textarea>
            `}
          </div>
        `).join('')}
      `;
    } else if (s === 3) {
      body = `
        <div class="ins-alert-banner warning" style="margin-bottom:12px;">
          <strong>Minimum Necessary Information Standard:</strong> Confirm that unrelated clinical notes, sensitive personal history, or excess records are excluded.
        </div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
          <input type="checkbox" id="rfiMinNecCheck" ${req.minimumNecessaryVerified ? 'checked' : ''} />
          <span>I confirm only the minimum necessary patient and clinical information required for this RFI is included.</span>
        </label>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:10px;">
          <input type="checkbox" id="rfiDiscCheck" ${req.disclosureReviewed ? 'checked' : ''} />
          <span>Disclosure authorization and patient consent rules verified for ${esc(req.insuranceProvider)}.</span>
        </label>
        <div class="form-group">
          <label class="form-label">Disclosure Review Notes</label>
          <input type="text" id="rfiDiscNotes" class="form-control" value="${esc(req.disclosureNotes || '')}" placeholder="e.g., Redacted unrelated outpatient visit notes" />
        </div>
      `;
    } else if (s === 4) {
      body = `
        <h5>Response Package Summary</h5>
        <p><strong>Request ID:</strong> ${esc(req.requestId)} | <strong>Claim ID:</strong> ${esc(req.claimId)}</p>
        <ul>
          ${req.requestedItems.map(it => `<li>${esc(it.label)}: <strong>${it.type === 'Document' ? esc(it.fileName || 'Missing') : esc(it.responseText || 'Missing')}</strong></li>`).join('')}
        </ul>
        <p><strong>Minimum Necessary Verified:</strong> ${req.minimumNecessaryVerified ? 'Yes' : 'No'}</p>
      `;
    } else if (s === 5) {
      body = `
        <div class="ins-alert-banner info">
          Ready to transmit response package for <strong>${esc(req.requestId)}</strong> to <strong>${esc(req.insuranceProvider)}</strong> (Simulated Insurer Gateway).
        </div>
      `;
    }

    const footer = `
      <div style="display:flex;justify-content:space-between;margin-top:16px;">
        <div>
          ${s > 1 ? `<button type="button" class="btn btn-outline" onclick="InfoRequestsModule.wizardStepChange(${s - 1})">Back</button>` : ''}
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-outline" onclick="AppLayout.closeModal()">Close</button>
          ${s < 5 ? `<button type="button" class="btn btn-primary" onclick="InfoRequestsModule.wizardStepChange(${s + 1})">Save & Next</button>` : `<button type="button" class="btn btn-primary" onclick="InfoRequestsModule.submitResponse('${esc(req.requestId)}', true)">Submit Response</button>`}
        </div>
      </div>
    `;

    AppLayout.openModal(`Prepare Response — ${req.requestId}`, stepBar + body + footer, '');
  }

  function wizardStepChange(nextStep) {
    const requests = InfoRequestsData.getRequests();
    const idx = requests.findIndex(r => r.requestId === state.wizardReqId);
    if (idx === -1) return;
    const req = requests[idx];

    if (state.wizardStep === 2) {
      req.requestedItems.forEach((it, i) => {
        if (it.type === 'Document') {
          const val = (document.getElementById(`rfiItemFile_${i}`)?.value || '').trim();
          it.fileName = val;
          it.attached = Boolean(val);
        } else {
          it.responseText = (document.getElementById(`rfiItemText_${i}`)?.value || '').trim();
        }
      });
      const allReady = req.requestedItems.every(it => (it.type === 'Document' ? it.attached : Boolean(it.responseText)));
      req.status = allReady ? 'Awaiting Disclosure Review' : 'Awaiting Documents';
    } else if (state.wizardStep === 3) {
      const minNec = Boolean(document.getElementById('rfiMinNecCheck')?.checked);
      const disc = Boolean(document.getElementById('rfiDiscCheck')?.checked);
      if (nextStep > 3 && (!minNec || !disc)) {
        Utils.showToast('Both Minimum Necessary and Disclosure Review checkboxes are required.', 'warning');
        return;
      }
      req.minimumNecessaryVerified = minNec;
      req.disclosureReviewed = disc;
      req.disclosureNotes = (document.getElementById('rfiDiscNotes')?.value || '').trim();
      req.disclosureReviewer = (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()?.name) || 'Insurance Officer';
      const allItems = req.requestedItems.every(it => (it.type === 'Document' ? it.attached : Boolean(it.responseText)));
      if (minNec && disc && allItems) req.status = 'Ready for Response';
    }

    req.lastUpdated = new Date().toISOString().slice(0, 10);
    InfoRequestsData.saveRequests(requests);
    state.wizardStep = nextStep;
    renderWizardModal();
  }

  function submitResponse(requestId, fromModal = false) {
    const requests = InfoRequestsData.getRequests();
    const idx = requests.findIndex(r => r.requestId === requestId);
    if (idx === -1) return;
    const req = requests[idx];

    if (!req.minimumNecessaryVerified || !req.disclosureReviewed) {
      Utils.showToast('Complete Minimum Necessary & Disclosure Review before submitting.', 'warning');
      return;
    }

    req.submissionAttempts = (req.submissionAttempts || 0) + 1;
    req.status = 'Response Submitted';
    req.submittedAt = new Date().toISOString().slice(0, 10);
    req.submissionRef = 'RFI-SUB-' + Date.now().toString().slice(-5);
    req.lastUpdated = req.submittedAt;
    req.history = req.history || [];
    req.history.push({ date: req.submittedAt, status: 'Response Submitted', note: `Submitted response package (${req.submissionRef})` });
    InfoRequestsData.saveRequests(requests);

    if (window.AuditService) {
      AuditService.logAuditEvent({
        module: 'Claim Tracking',
        category: 'Information Request',
        action: 'RFI_RESPONSE_SUBMITTED',
        entityType: 'InfoRequest',
        entityId: requestId,
        claimId: req.claimId,
        newState: 'Response Submitted',
        outcome: 'Success',
        source: 'Pending Information',
        transactionReference: req.submissionRef,
        remarks: `Submitted RFI response for ${req.claimId}`
      });
    }

    if (fromModal) AppLayout.closeModal();
    Utils.showToast(`Response submitted for ${requestId} (${req.submissionRef})`, 'success');
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function simulateAcknowledgement(requestId) {
    const requests = InfoRequestsData.getRequests();
    const idx = requests.findIndex(r => r.requestId === requestId);
    if (idx === -1) return;
    const req = requests[idx];
    req.status = 'Acknowledged';
    req.lastUpdated = new Date().toISOString().slice(0, 10);
    req.history.push({ date: req.lastUpdated, status: 'Acknowledged', note: 'Insurer acknowledged receipt; claim returned to Processing' });
    InfoRequestsData.saveRequests(requests);

    // Update claim status back to Processing if currently Pending Information
    if (window.ClaimCreationData) {
      const claims = ClaimCreationData.getCreatedClaims();
      const cIdx = claims.findIndex(c => c.claimId === req.claimId);
      if (cIdx !== -1 && claims[cIdx].trackingStatus === 'Pending Information') {
        claims[cIdx].trackingStatus = 'Processing';
        ClaimCreationData.saveCreatedClaims(claims);
      }
    }

    Utils.showToast(`Insurer acknowledgement synced for ${requestId}`, 'success');
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function createMockRequest(claimId) {
    const claims = window.ClaimCreationData ? ClaimCreationData.getCreatedClaims() : [];
    const c = claims.find(x => x.claimId === claimId);
    if (!c) return;
    const requests = InfoRequestsData.getRequests();
    const id = 'RFI-2026-' + String(requests.length + 1).padStart(3, '0');
    const due = new Date();
    due.setDate(due.getDate() + 5);
    requests.unshift({
      requestId: id,
      claimId: c.claimId,
      insurerClaimRef: c.insurerClaimRef || ('INS-' + c.claimId),
      patientId: c.patientId,
      patientName: c.patientName,
      insuranceProvider: c.insuranceProvider,
      requestCategory: 'Supporting Clinical Documentation',
      requestedItems: [
        { id: 'DOC-NEW', label: 'Signed Treating Doctor Clinical Summary', type: 'Document', required: true, attached: false, fileName: '', minimumNecessary: true }
      ],
      requestedDate: new Date().toISOString().slice(0, 10),
      responseDueDate: due.toISOString().slice(0, 10),
      assignedOfficer: (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()?.name) || 'Insurance Officer',
      status: 'Received',
      disclosureReviewed: false,
      minimumNecessaryVerified: false,
      submissionAttempts: 0,
      lastUpdated: new Date().toISOString().slice(0, 10),
      insurerMessage: 'Please upload signed clinical summary for claim adjudication.',
      history: [{ date: new Date().toISOString().slice(0, 10), status: 'Received', note: 'Insurer RFI logged' }]
    });
    InfoRequestsData.saveRequests(requests);
    Utils.showToast(`Logged ${id} for ${claimId}`, 'info');
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function filterByCard(status, overdueOnly) {
    state.statusFilter = status;
    state.overdueOnly = Boolean(overdueOnly);
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function setSearch(val) {
    state.search = val;
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function setProviderFilter(val) {
    state.providerFilter = val;
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function setStatusFilter(val) {
    state.statusFilter = val;
    state.overdueOnly = false;
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  function clearFilters() {
    state.search = '';
    state.statusFilter = 'All';
    state.providerFilter = 'All';
    state.overdueOnly = false;
    if (window.ClaimTrackingModule && ClaimTrackingModule.refresh) ClaimTrackingModule.refresh();
  }

  return {
    renderPendingInfoView,
    renderClaimInfoRequests,
    openRequestDetail,
    openPrepareResponse,
    wizardStepChange,
    submitResponse,
    simulateAcknowledgement,
    createMockRequest,
    filterByCard,
    setSearch,
    setProviderFilter,
    setStatusFilter,
    clearFilters
  };
})();
