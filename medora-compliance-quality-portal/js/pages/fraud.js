/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — BILLING FRAUD & ABUSE (CQO-P1-003)
 * Functional 7-step grayscale investigation workflow with persisted stage state,
 * stage-specific workspaces, clickable completed steps, and separated prototype simulations.
 */
window.FraudPage = (function() {
  'use strict';

  let currentTab = 'all'; // 'all' | 'duplicate' | 'upcoding' | 'outliers' | 'audit-trail'
  let filters = { search: '', facility: 'active', department: 'all', priority: 'all', status: 'all', dateFrom: '', dateTo: '' };
  let detailFlagId = null;
  let viewingStage = null; // null means follow flag's currentStage

  const STAGES = [
    'Detected',
    'Investigation',
    'Evidence Review',
    'Findings',
    'Corrective Action',
    'Verification',
    'Resolved'
  ];

  function fmtMoney(flag, val) {
    const cur = (flag && flag.currency) || 'GHS';
    return `${cur} ${Number(val || 0).toFixed(2)}`;
  }

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const state = S.getState();
    const activeFacility = S.getActiveFacility();

    if (params.status === 'active') filters.status = 'active';
    if (params.highlightId) {
      detailFlagId = params.highlightId;
      viewingStage = null;
    }

    if (detailFlagId) {
      const flag = state.fraudFlags.find(f => f.id === detailFlagId);
      if (flag) {
        renderDetailView(container, flag);
        return;
      }
      detailFlagId = null;
    }

    const facilityIdFilter = filters.facility === 'active' ? activeFacility.id : filters.facility;
    let flags = state.fraudFlags.filter(f => {
      if (facilityIdFilter !== 'all' && f.facilityId !== facilityIdFilter) return false;
      if (currentTab === 'duplicate' && f.detectionType !== 'Duplicate Billing') return false;
      if (currentTab === 'upcoding' && f.detectionType !== 'Upcoding Detection') return false;
      if (filters.department !== 'all' && f.department !== filters.department) return false;
      if (filters.priority !== 'all' && f.priority !== filters.priority) return false;
      if (filters.status === 'active' && ['Resolved', 'Dismissed — No Violation Found'].includes(f.status)) return false;
      if (filters.status !== 'all' && filters.status !== 'active' && f.status !== filters.status) return false;
      if (filters.dateFrom && f.detectedDate.slice(0, 10) < filters.dateFrom) return false;
      if (filters.dateTo && f.detectedDate.slice(0, 10) > filters.dateTo) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const hay = `${f.id} ${f.invoiceRef} ${f.providerName} ${f.patientId} ${f.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Billing Fraud &amp; Abuse Detection</h1>
          <div class="text-sub" style="margin-top:4px;">
            Investigate suspected billing anomalies from the Billing &amp; Finance Portal. Flags indicate suspected anomalies, not proven fraud.
          </div>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'all' ? 'active' : ''}" data-tab="all">All Fraud Flags</button>
        <button type="button" class="tab-item ${currentTab === 'duplicate' ? 'active' : ''}" data-tab="duplicate">Duplicate Billing</button>
        <button type="button" class="tab-item ${currentTab === 'upcoding' ? 'active' : ''}" data-tab="upcoding">Upcoding Detection</button>
        <button type="button" class="tab-item ${currentTab === 'outliers' ? 'active' : ''}" data-tab="outliers">Provider Outliers</button>
        <button type="button" class="tab-item ${currentTab === 'audit-trail' ? 'active' : ''}" data-tab="audit-trail">Restricted Fraud Audit Trail</button>
      </div>

      ${currentTab === 'outliers' ? renderOutliersTab(state, activeFacility) :
        currentTab === 'audit-trail' ? renderAuditTrailTab(state) :
        renderFlagsTab(flags)}
    `;

    container.querySelectorAll('.tab-item').forEach(btn => {
      btn.onclick = () => { currentTab = btn.dataset.tab; render(container); };
    });

    if (currentTab !== 'outliers' && currentTab !== 'audit-trail') {
      bindFlagsFilters(container, activeFacility);
    }
  }

  function renderFlagsTab(flags) {
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    return `
      <div class="filter-bar">
        <div class="filter-search-wrap">
          <span class="filter-search-icon">${I.get('search')}</span>
          <input type="text" id="fraud-search" placeholder="Search Flag ID, Invoice Ref, Provider, or Patient ID..." value="${C.esc(filters.search)}" />
        </div>
        <div id="fraud-dept-select"></div>
        <select class="filter-control" id="fraud-priority">
          <option value="all">All Priorities</option>
          <option value="Critical" ${filters.priority === 'Critical' ? 'selected' : ''}>Critical</option>
          <option value="High" ${filters.priority === 'High' ? 'selected' : ''}>High</option>
          <option value="Medium" ${filters.priority === 'Medium' ? 'selected' : ''}>Medium</option>
          <option value="Low" ${filters.priority === 'Low' ? 'selected' : ''}>Low</option>
        </select>
        <select class="filter-control" id="fraud-status">
          <option value="all">All Statuses</option>
          <option value="active" ${filters.status === 'active' ? 'selected' : ''}>Unresolved Only</option>
          <option value="New Flag" ${filters.status === 'New Flag' ? 'selected' : ''}>New Flag</option>
          <option value="Under Investigation" ${filters.status === 'Under Investigation' ? 'selected' : ''}>Under Investigation</option>
          <option value="Awaiting Evidence" ${filters.status === 'Awaiting Evidence' ? 'selected' : ''}>Awaiting Evidence</option>
          <option value="Confirmed Billing Issue" ${filters.status === 'Confirmed Billing Issue' ? 'selected' : ''}>Confirmed Billing Issue</option>
          <option value="Corrective Action In Progress" ${filters.status === 'Corrective Action In Progress' ? 'selected' : ''}>Corrective Action In Progress</option>
          <option value="Pending Verification" ${filters.status === 'Pending Verification' ? 'selected' : ''}>Pending Verification</option>
          <option value="Corrective Action Verified" ${filters.status === 'Corrective Action Verified' ? 'selected' : ''}>Corrective Action Verified</option>
          <option value="Resolved" ${filters.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
          <option value="Dismissed — No Violation Found" ${filters.status === 'Dismissed — No Violation Found' ? 'selected' : ''}>Dismissed</option>
        </select>
        <button type="button" class="btn btn-secondary btn-sm" id="fraud-clear">Clear Filters</button>
      </div>

      <div class="table-wrap">
        ${flags.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Flag ID</th>
                <th>Detection Type</th>
                <th>Invoice Ref</th>
                <th>Patient ID</th>
                <th>Department</th>
                <th>Provider</th>
                <th>Flagged Amt</th>
                <th>Detected</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Linked CAPA</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${flags.map(f => `
                <tr>
                  <td class="text-mono semibold">${C.esc(f.id)}</td>
                  <td>${C.esc(f.detectionType)}</td>
                  <td class="text-mono">${C.esc(f.invoiceRef)}</td>
                  <td class="text-mono">${C.esc(f.patientId)}</td>
                  <td>${C.esc(f.department)}</td>
                  <td>${C.esc(f.providerName)}</td>
                  <td class="semibold">${fmtMoney(f, f.flaggedAmount)}</td>
                  <td>${C.esc(f.detectedDate.slice(0, 10))}</td>
                  <td>${C.renderBadge(f.priority)}</td>
                  <td>${C.renderBadge(f.status)}</td>
                  <td>${f.linkedCapaId ? `<a href="javascript:void(0)" class="text-mono" style="text-decoration:underline;" onclick="IncidentsCapaPage.openCapaDetails('${f.linkedCapaId}')">${C.esc(f.linkedCapaId)}</a>` : '—'}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="FraudPage.openFlag('${f.id}')">View Details</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No fraud flags match your filters.')}
      </div>
    `;
  }

  function bindFlagsFilters(container, activeFacility) {
    const C = window.MedoraComponents;
    const deptOpts = [{ value: 'all', label: 'All Departments' }].concat(activeFacility.departments.map(d => ({ value: d, label: d })));
    C.mountSearchableSelect(container.querySelector('#fraud-dept-select'), {
      options: deptOpts,
      value: filters.department,
      placeholder: 'Department',
      onChange: v => { filters.department = v; render(container); }
    });
    container.querySelector('#fraud-search').oninput = e => { filters.search = e.target.value; render(container); };
    container.querySelector('#fraud-priority').onchange = e => { filters.priority = e.target.value; render(container); };
    container.querySelector('#fraud-status').onchange = e => { filters.status = e.target.value; render(container); };
    container.querySelector('#fraud-clear').onclick = () => {
      filters = { search: '', facility: 'active', department: 'all', priority: 'all', status: 'all', dateFrom: '', dateTo: '' };
      render(container);
    };
  }

  function renderOutliersTab(state, activeFacility) {
    const C = window.MedoraComponents;
    const rows = state.providerOutliers.filter(o => o.facilityId === activeFacility.id);
    return `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-body" style="padding:12px 16px; background:var(--warning-bg); color:var(--warning-text); border-radius:8px; font-size:12.5px;">
          <strong>Statistical Outlier Notice:</strong> Statistical deviation identifies billing patterns above peer baselines for review. Statistical deviation alone does not classify a provider as fraudulent.
        </div>
      </div>
      <div class="table-wrap">
        ${rows.length ? `
          <table class="medora-table">
            <thead>
              <tr><th>Provider</th><th>Department</th><th>Period</th><th>Transactions</th><th>Avg Billed</th><th>Peer Baseline</th><th>Deviation</th><th>Flag Status</th><th>Explanation</th></tr>
            </thead>
            <tbody>
              ${rows.map(o => `
                <tr>
                  <td class="semibold">${C.esc(o.providerName)}</td>
                  <td>${C.esc(o.department)}</td>
                  <td>${C.esc(o.period)}</td>
                  <td>${o.txCount}</td>
                  <td>GHS ${o.avgBilled.toFixed(2)}</td>
                  <td>GHS ${o.baselineAvg.toFixed(2)}</td>
                  <td class="semibold">${C.esc(o.deviation)}</td>
                  <td>${C.renderBadge(o.flagStatus)}</td>
                  <td style="max-width:280px;">${C.esc(o.explanation)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No statistical provider outliers recorded for this facility.')}
      </div>
    `;
  }

  function renderAuditTrailTab(state) {
    const C = window.MedoraComponents;
    return `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-body" style="padding:12px 16px; font-size:12.5px; color:var(--text-secondary);">
          <strong>Restricted Read-Only Fraud Audit Trail (Frontend Demonstration):</strong> Records every investigation action, evidence request/review, finding, CAPA update, and resolution. Read-only; production requires immutable WORM audit storage.
        </div>
      </div>
      <div class="table-wrap">
        <table class="medora-table">
          <thead>
            <tr><th>Audit Event ID</th><th>Related Flag</th><th>Invoice Ref</th><th>Acting User</th><th>Action</th><th>Transition / Outcome</th><th>Timestamp</th><th>Notes / Evidence Ref</th></tr>
          </thead>
          <tbody>
            ${state.restrictedFraudAuditTrail.map(a => `
              <tr>
                <td class="text-mono">${C.esc(a.id)}</td>
                <td class="text-mono semibold">${C.esc(a.flagId)}</td>
                <td class="text-mono">${C.esc(a.invoiceRef)}</td>
                <td>${C.esc(a.user)}</td>
                <td>${C.esc(a.action)}</td>
                <td>${C.renderBadge(a.outcome)}</td>
                <td>${C.esc(a.timestamp)}</td>
                <td style="max-width:240px;">${C.esc(a.notes || a.evidenceRef)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDetailView(container, flag) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const state = S.getState();
    const linkedCapa = flag.linkedCapaId ? state.capas.find(c => c.id === flag.linkedCapaId) : null;
    const activeStage = S.getFlagStage(flag);
    if (viewingStage === null || viewingStage > activeStage) viewingStage = activeStage;
    const isReviewingPast = viewingStage < activeStage;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-back-fraud" style="margin-bottom:8px;">← Back to Fraud Flags</button>
          <h1>Fraud Investigation: ${C.esc(flag.id)}</h1>
          <div class="text-sub">${C.esc(flag.summary)} · ${C.renderBadge(flag.status)} ${C.renderBadge(flag.priority)}</div>
        </div>
      </div>

      <!-- Functional 7-Step Grayscale Wireframe Progress Bar -->
      <div class="card" style="margin-bottom:16px; padding:12px 16px; background:#FFFFFF;">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
          ${STAGES.map((label, idx) => {
            const labelText = (flag.status === 'Dismissed — No Violation Found' && idx === 6) ? 'Dismissed' : label;
            const isCompleted = idx < activeStage || (idx === 6 && activeStage === 6);
            const isCurrent = idx === activeStage && activeStage < 6;
            const isViewed = idx === viewingStage;
            const isFuture = idx > activeStage;

            const circleBg = isCompleted ? '#25282E' : isCurrent ? '#17201D' : '#F1F3F5';
            const circleColor = (isCompleted || isCurrent) ? '#FFFFFF' : '#78817E';
            const borderCol = isViewed ? '#17201D' : isFuture ? '#DFE4E1' : '#5B6461';

            return `
              <button type="button" class="stage-step-btn" data-stage="${idx}"
                style="display:inline-flex; align-items:center; gap:7px; padding:6px 10px; border-radius:6px; border:1px solid ${isViewed ? '#17201D' : 'transparent'}; background:${isViewed ? '#F1F3F5' : 'transparent'}; cursor:${isFuture ? 'not-allowed' : 'pointer'}; opacity:${isFuture ? '0.55' : '1'};"
                title="${isFuture ? 'Complete current stage before advancing' : `Open Step ${idx + 1}: ${labelText}`}">
                <span style="width:21px; height:21px; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; background:${circleBg}; color:${circleColor}; border:1px solid ${borderCol};">
                  ${isCompleted ? '✓' : idx + 1}
                </span>
                <span style="font-size:12px; font-weight:${isViewed || isCurrent ? '700' : '500'}; color:${isFuture ? '#78817E' : '#17201D'}; white-space:nowrap;">
                  ${C.esc(labelText)}
                </span>
                ${idx < STAGES.length - 1 ? '<span style="color:#919A96; margin-left:4px;">→</span>' : ''}
              </button>
            `;
          }).join('')}
        </div>
      </div>

      ${isReviewingPast ? `
        <div style="margin-bottom:14px; padding:10px 14px; background:#F1F3F5; border:1px solid #DFE4E1; border-radius:8px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
          <span style="font-size:12.5px; color:#17201D;">
            <strong>Reviewing Completed Step ${viewingStage + 1} (${C.esc(STAGES[viewingStage])}):</strong> Read-only historical view. Current active stage is Step ${activeStage + 1} (${C.esc(STAGES[activeStage])}).
          </span>
          <button type="button" class="btn btn-primary btn-sm" id="btn-return-active-stage">Return to Current Step (${activeStage + 1})</button>
        </div>
      ` : ''}

      <!-- Persistent Section 1: Fraud Flag Information -->
      <div class="detail-section">
        <div class="detail-section-title">Fraud Flag Information</div>
        <div class="detail-grid">
          <div><div class="detail-item-label">Fraud Flag ID</div><div class="detail-item-value text-mono">${C.esc(flag.id)}</div></div>
          <div><div class="detail-item-label">Detection Type</div><div class="detail-item-value">${C.esc(flag.detectionType)}</div></div>
          <div><div class="detail-item-label">Detection Date &amp; Time</div><div class="detail-item-value">${C.esc(flag.detectedDate)}</div></div>
          <div><div class="detail-item-label">Source Module</div><div class="detail-item-value">${C.esc(flag.sourceModule)}</div></div>
          <div><div class="detail-item-label">Facility &amp; Department</div><div class="detail-item-value">${C.esc(flag.branch)} · ${C.esc(flag.department)}</div></div>
          <div><div class="detail-item-label">Current Investigation Status</div><div class="detail-item-value">${C.renderBadge(flag.status)}</div></div>
        </div>
      </div>

      <!-- Persistent Section 2: Read-Only Billing Information -->
      <div class="detail-section">
        <div class="detail-section-title">Read-Only Billing Information (Finalized Invoices Cannot Be Edited Here)</div>
        <div class="detail-grid">
          <div><div class="detail-item-label">Invoice Reference</div><div class="detail-item-value text-mono">${C.esc(flag.invoiceRef)}</div></div>
          <div><div class="detail-item-label">Patient Identifier</div><div class="detail-item-value text-mono">${C.esc(flag.patientId)}</div></div>
          <div><div class="detail-item-label">Associated Provider</div><div class="detail-item-value">${C.esc(flag.providerName)}</div></div>
          <div><div class="detail-item-label">Billed Service</div><div class="detail-item-value">${C.esc(flag.billedService)}</div></div>
          <div><div class="detail-item-label">Configured Service Rate</div><div class="detail-item-value">${fmtMoney(flag, flag.configuredRate)}</div></div>
          <div><div class="detail-item-label">Actual Billed Amount</div><div class="detail-item-value">${fmtMoney(flag, flag.actualBilled)} (Flagged Diff: <strong>${fmtMoney(flag, flag.flaggedAmount)}</strong>)</div></div>
          <div><div class="detail-item-label">Related Transactions</div><div class="detail-item-value text-mono">${C.esc((flag.relatedTransactions || []).join(', '))}</div></div>
        </div>
      </div>

      <!-- Stage-Specific Workspace -->
      <div id="stage-workspace">
        ${renderStageWorkspace(viewingStage, flag, linkedCapa, isReviewingPast)}
      </div>
    `;

    container.querySelector('#btn-back-fraud').onclick = () => { detailFlagId = null; viewingStage = null; render(container); };

    container.querySelectorAll('.stage-step-btn').forEach(btn => {
      btn.onclick = () => {
        const target = Number(btn.dataset.stage);
        if (target > activeStage) {
          C.showToast('Mandatory investigation stages cannot be skipped.', 'warning');
          return;
        }
        viewingStage = target;
        renderDetailView(container, flag);
      };
    });

    const retActive = container.querySelector('#btn-return-active-stage');
    if (retActive) {
      retActive.onclick = () => { viewingStage = activeStage; renderDetailView(container, flag); };
    }

    bindStageWorkspaceEvents(container, viewingStage, flag, linkedCapa, isReviewingPast);
  }

  function renderStageWorkspace(stage, flag, linkedCapa, readOnly) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const evReqs = flag.evidenceRequests || [];
    const subEvs = flag.submittedEvidence || [];
    const pendingReqs = evReqs.filter(r => r.status === 'Pending Response');
    const allEvReviewed = subEvs.every(e => e.reviewStatus === 'Accepted');
    const canCompleteEvReview = pendingReqs.length === 0 && (subEvs.length === 0 || allEvReviewed);

    // STEP 1 — DETECTED
    if (stage === 0) {
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 1 — Detected: Initial Detection Evidence</div>
          <div class="detail-grid" style="margin-bottom:14px;">
            <div><div class="detail-item-label">Reason Flagged</div><div class="detail-item-value">${C.esc(flag.reasonFlagged)}</div></div>
            <div><div class="detail-item-label">Detection Rule</div><div class="detail-item-value text-mono">${C.esc(flag.detectionRule)}</div></div>
            <div><div class="detail-item-label">Audit Reference</div><div class="detail-item-value text-mono">${C.esc(flag.auditRef)}</div></div>
            <div><div class="detail-item-label">Initial Evidence</div><div class="detail-item-value">${C.esc((flag.evidence || []).join(' · ') || 'System transaction log')}</div></div>
          </div>
          ${!readOnly ? `
            <div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-primary" id="btn-start-inv">Start Investigation</button>
              ${linkedCapa ? `<button type="button" class="btn btn-secondary" onclick="IncidentsCapaPage.openCapaDetails('${linkedCapa.id}')">View Linked CAPA (${C.esc(linkedCapa.id)})</button>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }

    // STEP 2 — INVESTIGATION
    if (stage === 1) {
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 2 — Investigation Workspace</div>
          <div class="detail-grid" style="margin-bottom:14px;">
            <div><div class="detail-item-label">Investigating Officer</div><div class="detail-item-value">${C.esc(flag.investigator)}</div></div>
            <div><div class="detail-item-label">Investigation Started</div><div class="detail-item-value">${C.esc(flag.investigationStartedAt || flag.detectedDate)}</div></div>
            <div><div class="detail-item-label">Related Transactions</div><div class="detail-item-value text-mono">${C.esc((flag.relatedTransactions || []).join(', '))}</div></div>
            <div><div class="detail-item-label">Initial / Investigation Notes</div><div class="detail-item-value">${C.esc(flag.notes || 'None recorded')}</div></div>
          </div>
          ${!readOnly ? `
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="btn-step2-update">Update Investigation</button>
              <button type="button" class="btn btn-secondary" id="btn-step2-req-ev">Request Evidence</button>
              ${linkedCapa ? `<button type="button" class="btn btn-secondary" onclick="IncidentsCapaPage.openCapaDetails('${linkedCapa.id}')">View Linked CAPA</button>` : ''}
              <button type="button" class="btn btn-primary" id="btn-step2-next">Save &amp; Proceed to Evidence Review →</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    // STEP 3 — EVIDENCE REVIEW
    if (stage === 2) {
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 3 — Evidence Review</div>
          <div style="margin-bottom:12px;">
            <div class="detail-item-label">Detection Evidence</div>
            <div class="detail-item-value">${C.esc(flag.reasonFlagged)} · <span class="text-mono">${C.esc((flag.evidence || []).join(', '))}</span></div>
          </div>

          <div style="margin-bottom:12px;">
            <strong style="font-size:12px;">Evidence Requests (${evReqs.length}):</strong>
            ${evReqs.length ? evReqs.map(r => `
              <div style="margin-top:6px; padding:8px 10px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div>
                  <span class="text-mono semibold">${C.esc(r.id)}</span> · ${C.esc(r.evidenceType)} · To: ${C.esc(r.staffName)} · Due: ${C.esc(r.dueDate)} · ${C.renderBadge(r.status)}
                  <div class="text-sub">${C.esc(r.description)}</div>
                </div>
                ${!readOnly && r.status === 'Pending Response' ? `<button type="button" class="btn btn-secondary btn-sm btn-send-rem" data-req="${r.id}">Send Reminder</button>` : ''}
              </div>
            `).join('') : '<div class="text-sub">No additional evidence requested (existing detection evidence may be sufficient).</div>'}
          </div>

          ${subEvs.length ? `
            <div style="margin-bottom:14px;">
              <strong style="font-size:12px;">Submitted Documents &amp; Staff Explanations (${subEvs.length}):</strong>
              ${subEvs.map(e => `
                <div style="margin-top:6px; padding:8px 10px; background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                  <div>
                    <span class="text-mono semibold">${C.esc(e.id)}</span> (${C.esc(e.requestId)}) · ${C.esc(e.submittedBy)} · ${C.renderBadge(e.reviewStatus)}
                    <div class="text-sub">Attachment: <span class="text-mono">${C.esc(e.attachment)}</span> — ${C.esc(e.explanation)}</div>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-secondary btn-sm btn-view-ev" data-ev="${e.id}">View Evidence</button>
                    ${!readOnly && e.reviewStatus === 'Pending Officer Review' ? `<button type="button" class="btn btn-primary btn-sm btn-accept-ev" data-ev="${e.id}">Accept Evidence</button>` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${!readOnly ? `
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
              <button type="button" class="btn btn-secondary" id="btn-step3-req-ev">Request Additional Evidence</button>
              <button type="button" class="btn btn-primary" id="btn-step3-complete" ${!canCompleteEvReview ? 'disabled title="Receive and accept pending evidence before completing review"' : ''}>Complete Evidence Review →</button>
            </div>
            ${pendingReqs.length ? `
              <div style="padding:10px 12px; background:#F8FAFA; border:1px dashed #B8C2BD; border-radius:6px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div class="text-sub"><strong>Prototype Simulation (Billing Dept):</strong> Simulate Billing staff submitting requested evidence for demo continuity.</div>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-sim-billing-ev">Simulate Billing Evidence Received</button>
              </div>
            ` : ''}
          ` : ''}
        </div>
      `;
    }

    // STEP 4 — FINDINGS
    if (stage === 3) {
      const OUTCOMES = [
        'Confirmed Billing Error',
        'Confirmed Policy Violation',
        'Suspected Intentional Fraud — Requires Escalation',
        'Insufficient Evidence — Return to Evidence Review',
        'No Billing Anomaly Found'
      ];
      const curOut = OUTCOMES.includes(flag.outcome) ? flag.outcome : 'Confirmed Billing Error';
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 4 — Investigation Findings &amp; Determination</div>
          <div class="form-group">
            <label class="form-label">Investigation Findings <span class="required">*</span></label>
            <textarea class="form-control" id="s4-findings" ${readOnly ? 'readonly style="background:#F3F4F6;"' : ''} placeholder="Document factual investigation findings...">${C.esc(flag.findings || '')}</textarea>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Reviewed Evidence References</label>
              <input type="text" class="form-control text-mono" id="s4-ev" ${readOnly ? 'readonly style="background:#F3F4F6;"' : ''} value="${C.esc((flag.evidence || []).join(', '))}" />
            </div>
            <div class="form-group">
              <label class="form-label">Root Cause <span class="required">*</span></label>
              <input type="text" class="form-control" id="s4-root" ${readOnly ? 'readonly style="background:#F3F4F6;"' : ''} value="${C.esc(flag.rootCause || '')}" placeholder="e.g. Duplicate charge retry or clerical error" />
            </div>
            <div class="form-group">
              <label class="form-label">Investigation Outcome <span class="required">*</span></label>
              <select class="form-control" id="s4-outcome" ${readOnly ? 'disabled' : ''}>
                ${OUTCOMES.map(o => `<option value="${o}" ${curOut === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Recommended Action</label>
              <input type="text" class="form-control" id="s4-rec" ${readOnly ? 'readonly style="background:#F3F4F6;"' : ''} value="${C.esc(flag.recommendedAction || '')}" placeholder="e.g. Issue credit memo via Billing Portal" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Investigation Notes</label>
            <input type="text" class="form-control" id="s4-notes" ${readOnly ? 'readonly style="background:#F3F4F6;"' : ''} value="${C.esc(flag.notes || '')}" />
          </div>
          ${!readOnly ? `
            <div id="s4-escalation-wrap" style="display:${curOut === 'Suspected Intentional Fraud — Requires Escalation' ? 'block' : 'none'}; margin-bottom:12px;">
              <label class="form-label">Authorized Management Escalation Recipient <span class="required">*</span></label>
              <select class="form-control" id="s4-esc-recp">
                <option value="Michael Adu (Facility Administrator)">Michael Adu (Facility Administrator)</option>
                <option value="Patricia Mensah (Finance Manager)">Patricia Mensah (Finance Manager)</option>
                <option value="Medical Director & Legal Governance">Medical Director &amp; Legal Governance</option>
              </select>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;" id="s4-actions">
              <button type="button" class="btn btn-primary" id="btn-s4-proceed">Save Findings &amp; Proceed to Corrective Action →</button>
              <button type="button" class="btn btn-secondary" id="btn-s4-return-ev" style="display:none;">Return to Evidence Review</button>
              <button type="button" class="btn btn-danger" id="btn-s4-dismiss" style="display:none;">Dismiss Flag</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    // STEP 5 — CORRECTIVE ACTION
    if (stage === 4) {
      const staffOpts = window.MedoraData.staffDirectory.filter(s => s.facilityId === flag.facilityId && s.status === 'Active');
      const isAssigned = Boolean(flag.billingRouting);
      const hasDeptEvidence = linkedCapa && Boolean(linkedCapa.evidenceSubmitted);
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 5 — Corrective Action (Linked CAPA: ${C.esc(flag.linkedCapaId)})</div>
          ${!isAssigned && !readOnly ? `
            <div class="form-grid-2">
              <div class="form-group"><label class="form-label">Linked CAPA ID</label><input type="text" class="form-control text-mono" value="${C.esc(flag.linkedCapaId)}" readonly style="background:#F3F4F6;" /></div>
              <div class="form-group">
                <label class="form-label">Responsible Department <span class="required">*</span></label>
                <select class="form-control" id="s5-dept">
                  <option value="Billing & Finance">Billing &amp; Finance</option>
                  <option value="${C.esc(flag.department)}">${C.esc(flag.department)}</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Assigned Staff Member <span class="required">*</span></label>
                <select class="form-control" id="s5-staff">
                  ${staffOpts.map(s => `<option value="${s.id}" ${linkedCapa && linkedCapa.assignedStaffId === s.id ? 'selected' : ''}>${C.esc(s.name)} — ${C.esc(s.role)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label class="form-label">Due Date <span class="required">*</span></label><input type="date" class="form-control" id="s5-due" value="${(linkedCapa && linkedCapa.dueDate) || S.todayStr()}" required /></div>
            </div>
            <div class="form-grid-2">
              <div class="form-group"><label class="form-label">Corrective Action <span class="required">*</span></label><textarea class="form-control" id="s5-corr" required>${C.esc(flag.recommendedAction || (linkedCapa && linkedCapa.correctiveAction) || '')}</textarea></div>
              <div class="form-group"><label class="form-label">Preventive Action <span class="required">*</span></label><textarea class="form-control" id="s5-prev" required>${C.esc((linkedCapa && linkedCapa.preventiveAction) || '')}</textarea></div>
            </div>
            <div class="form-group"><label class="form-label">Verification Criteria <span class="required">*</span></label><input type="text" class="form-control" id="s5-ver" value="${C.esc((linkedCapa && linkedCapa.verificationCriteria) || 'Credit memo / billing adjustment receipt')}" required /></div>
            <button type="button" class="btn btn-primary" id="btn-s5-assign">Assign Corrective Action</button>
          ` : `
            <div class="detail-grid" style="margin-bottom:14px;">
              <div><div class="detail-item-label">Linked CAPA Status</div><div class="detail-item-value text-mono"><a href="javascript:void(0)" style="text-decoration:underline;" onclick="IncidentsCapaPage.openCapaDetails('${linkedCapa.id}')">${C.esc(linkedCapa.id)}</a> ${C.renderBadge(linkedCapa.status)}</div></div>
              <div><div class="detail-item-label">Responsible Staff &amp; Due Date</div><div class="detail-item-value">${C.esc(linkedCapa.assignedStaffName)} · Due ${C.esc(linkedCapa.dueDate)}</div></div>
              <div><div class="detail-item-label">Corrective Action</div><div class="detail-item-value">${C.esc(linkedCapa.correctiveAction)}</div></div>
              <div><div class="detail-item-label">Submitted Evidence</div><div class="detail-item-value text-mono">${C.esc(linkedCapa.evidenceSubmitted || 'Pending Billing Department submission')}</div></div>
            </div>
            ${!readOnly ? `
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;">
                <button type="button" class="btn btn-secondary" id="btn-s5-req-upd">Request Progress Update</button>
                <button type="button" class="btn btn-outline-danger" onclick="IncidentsCapaPage.openCapaDetails('${linkedCapa.id}')">Escalate Overdue Action</button>
                <button type="button" class="btn btn-primary" id="btn-s5-next" ${!hasDeptEvidence ? 'disabled title="Department must submit completion evidence before verification"' : ''}>Proceed to Verification →</button>
              </div>
              <div style="padding:10px 12px; background:#F8FAFA; border:1px dashed #B8C2BD; border-radius:6px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                <div class="text-sub"><strong>Prototype Simulation (Billing Dept):</strong> Simulate Billing progress update or completion evidence submission.</div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-secondary btn-sm" id="btn-s5-sim-prog">Simulate Progress Update</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="btn-s5-sim-ev">Simulate Completion Evidence</button>
                </div>
              </div>
            ` : ''}
          `}
        </div>
      `;
    }

    // STEP 6 — VERIFICATION
    if (stage === 5) {
      const capaClosed = linkedCapa && linkedCapa.status === 'Closed';
      return `
        <div class="detail-section">
          <div class="detail-section-title">Step 6 — Verification &amp; Closure</div>
          <div class="detail-grid" style="margin-bottom:14px;">
            <div><div class="detail-item-label">Linked CAPA Status</div><div class="detail-item-value text-mono">${C.esc(linkedCapa.id)} ${C.renderBadge(linkedCapa.status)}</div></div>
            <div><div class="detail-item-label">Submitted Evidence</div><div class="detail-item-value text-mono">${C.esc(linkedCapa.evidenceSubmitted || 'None')}</div></div>
            <div><div class="detail-item-label">Verification Criteria</div><div class="detail-item-value">${C.esc(linkedCapa.verificationCriteria)}</div></div>
            <div><div class="detail-item-label">Department Notes</div><div class="detail-item-value">${C.esc(linkedCapa.notes || 'None')}</div></div>
          </div>
          ${!readOnly ? `
            <div class="form-group">
              <label class="form-label">Officer Verification Notes</label>
              <textarea class="form-control" id="s6-ver-notes" placeholder="Document verification observations...">${C.esc(flag.verificationNotes || '')}</textarea>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary" id="btn-s6-view-ev">View Submitted Evidence</button>
              ${!capaClosed ? `<button type="button" class="btn btn-outline-danger" id="btn-s6-return">Return for Correction</button>` : ''}
              ${!capaClosed ? `<button type="button" class="btn btn-primary" id="btn-s6-close-capa">Verify &amp; Close CAPA</button>` : ''}
              <button type="button" class="btn btn-primary" id="btn-s6-resolve" ${!capaClosed ? 'disabled title="Verify & Close CAPA before resolving flag"' : ''}>Resolve Flag →</button>
            </div>
          ` : ''}
        </div>
      `;
    }

    // STEP 7 — RESOLVED / DISMISSED
    const isDismissed = flag.status === 'Dismissed — No Violation Found';
    return `
      <div class="detail-section">
        <div class="detail-section-title">Step 7 — ${isDismissed ? 'Dismissed' : 'Resolved'} Investigation Summary (Read-Only)</div>
        <div class="detail-grid" style="margin-bottom:14px;">
          <div><div class="detail-item-label">Fraud Flag ID</div><div class="detail-item-value text-mono">${C.esc(flag.id)}</div></div>
          <div><div class="detail-item-label">Final Status</div><div class="detail-item-value">${C.renderBadge(isDismissed ? 'Dismissed' : 'Resolved')}</div></div>
          <div><div class="detail-item-label">Investigation Findings</div><div class="detail-item-value">${C.esc(flag.findings || '—')}</div></div>
          <div><div class="detail-item-label">Investigation Outcome</div><div class="detail-item-value">${C.esc(flag.outcome || '—')}</div></div>
          <div><div class="detail-item-label">Corrective &amp; Preventive Actions</div><div class="detail-item-value">${linkedCapa ? `${C.esc(linkedCapa.correctiveAction)} / ${C.esc(linkedCapa.preventiveAction)}` : 'N/A'}</div></div>
          <div><div class="detail-item-label">Reviewed Evidence</div><div class="detail-item-value text-mono">${C.esc((flag.evidence || []).join(', ') || 'None')}</div></div>
          <div><div class="detail-item-label">Linked CAPA Status</div><div class="detail-item-value">${linkedCapa ? `${C.esc(linkedCapa.id)} (${C.esc(linkedCapa.status)})` : 'N/A'}</div></div>
          <div><div class="detail-item-label">${isDismissed ? 'Dismissed By' : 'Resolved By'} &amp; Date/Time</div><div class="detail-item-value">${C.esc(flag.resolvedBy || flag.investigator)} · ${C.esc(flag.resolutionDate || '—')}</div></div>
        </div>
        <div class="detail-item-label" style="margin-bottom:6px;">Complete Activity History</div>
        <ul style="padding-left:18px; font-size:12px; color:var(--text-secondary);">
          ${(flag.investigationHistory || [`${flag.detectedDate} — Flag detected`]).map(h => `<li>${C.esc(h)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  function bindStageWorkspaceEvents(container, stage, flag, linkedCapa, readOnly) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    if (readOnly) return;

    // Step 1
    const startBtn = container.querySelector('#btn-start-inv');
    if (startBtn) startBtn.onclick = () => openStartInvestigationModal(container, flag);

    // Step 2
    const s2Upd = container.querySelector('#btn-step2-update');
    if (s2Upd) s2Upd.onclick = () => openStep2UpdateModal(container, flag);
    const s2Req = container.querySelector('#btn-step2-req-ev');
    if (s2Req) s2Req.onclick = () => openRequestEvidenceModal(container, flag, true);
    const s2Next = container.querySelector('#btn-step2-next');
    if (s2Next) {
      s2Next.onclick = () => {
        S.updateFraudFlag(flag.id, { currentStage: 2 }, 'Proceeded to Evidence Review');
        viewingStage = 2;
        renderDetailView(container, flag);
      };
    }

    // Step 3
    const s3Req = container.querySelector('#btn-step3-req-ev');
    if (s3Req) s3Req.onclick = () => openRequestEvidenceModal(container, flag, true);
    container.querySelectorAll('.btn-send-rem').forEach(b => {
      b.onclick = () => {
        S.updateFraudFlag(flag.id, {}, `Sent Evidence Reminder (${b.dataset.req})`);
        C.showToast(`Reminder sent (simulated) for ${b.dataset.req}.`, 'info');
        renderDetailView(container, flag);
      };
    });
    container.querySelectorAll('.btn-view-ev').forEach(b => {
      b.onclick = () => {
        const ev = (flag.submittedEvidence || []).find(x => x.id === b.dataset.ev);
        if (!ev) return;
        C.showModal({
          title: `Submitted Evidence — ${ev.id}`,
          size: 'sm',
          bodyHtml: `<p><strong>Attachment:</strong> <span class="text-mono">${C.esc(ev.attachment)}</span></p><p style="margin-top:6px;"><strong>Submitted By:</strong> ${C.esc(ev.submittedBy)}</p><p style="margin-top:6px;"><strong>Explanation:</strong> ${C.esc(ev.explanation)}</p>`,
          footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
        });
      };
    });
    container.querySelectorAll('.btn-accept-ev').forEach(b => {
      b.onclick = () => {
        S.reviewFraudEvidence(flag.id, b.dataset.ev, 'accept', 'Accepted by Compliance Officer');
        C.showToast('Evidence accepted.', 'success');
        renderDetailView(container, flag);
      };
    });
    const simEv = container.querySelector('#btn-sim-billing-ev');
    if (simEv) {
      simEv.onclick = () => {
        const pending = (flag.evidenceRequests || []).find(r => r.status === 'Pending Response');
        if (pending) {
          S.simulateBillingEvidenceResponse(flag.id, pending.id);
          C.showToast('Simulated Billing Department evidence received.', 'success');
          renderDetailView(container, flag);
        }
      };
    }
    const s3Complete = container.querySelector('#btn-step3-complete');
    if (s3Complete && !s3Complete.disabled) {
      s3Complete.onclick = () => {
        S.updateFraudFlag(flag.id, { status: 'Under Investigation', currentStage: 3 }, 'Completed Evidence Review');
        viewingStage = 3;
        renderDetailView(container, flag);
      };
    }

    // Step 4
    const s4Out = container.querySelector('#s4-outcome');
    if (s4Out) {
      const syncS4Buttons = () => {
        const val = s4Out.value;
        const pBtn = container.querySelector('#btn-s4-proceed');
        const rBtn = container.querySelector('#btn-s4-return-ev');
        const dBtn = container.querySelector('#btn-s4-dismiss');
        const escWrap = container.querySelector('#s4-escalation-wrap');
        escWrap.style.display = val === 'Suspected Intentional Fraud — Requires Escalation' ? 'block' : 'none';
        pBtn.style.display = ['Confirmed Billing Error', 'Confirmed Policy Violation', 'Suspected Intentional Fraud — Requires Escalation'].includes(val) ? 'inline-flex' : 'none';
        rBtn.style.display = val === 'Insufficient Evidence — Return to Evidence Review' ? 'inline-flex' : 'none';
        dBtn.style.display = val === 'No Billing Anomaly Found' ? 'inline-flex' : 'none';
      };
      s4Out.onchange = syncS4Buttons;
      syncS4Buttons();

      const saveS4Data = () => {
        const findings = container.querySelector('#s4-findings').value.trim();
        const rootCause = container.querySelector('#s4-root').value.trim();
        if (!findings || !rootCause) { C.showToast('Investigation findings and root cause are required.', 'error'); return null; }
        return {
          findings,
          rootCause,
          outcome: s4Out.value,
          recommendedAction: container.querySelector('#s4-rec').value.trim(),
          notes: container.querySelector('#s4-notes').value.trim()
        };
      };

      container.querySelector('#btn-s4-proceed').onclick = () => {
        const d = saveS4Data();
        if (!d) return;
        const escRecp = d.outcome === 'Suspected Intentional Fraud — Requires Escalation' ? container.querySelector('#s4-esc-recp').value : '';
        const ts = S.nowStr();
        const hist = flag.investigationHistory || [];
        hist.unshift(`${ts} — Findings recorded: [${d.outcome}] ${d.findings}${escRecp ? ` (Escalated to ${escRecp})` : ''}`);
        S.updateFraudFlag(flag.id, { ...d, status: 'Confirmed Billing Issue', currentStage: 4, escalatedTo: escRecp, investigationHistory: hist }, `Findings Recorded (${d.outcome})`, d.findings);
        viewingStage = 4;
        window.MedoraApp.renderShell();
      };

      container.querySelector('#btn-s4-return-ev').onclick = () => {
        const d = saveS4Data();
        if (!d) return;
        S.updateFraudFlag(flag.id, { ...d, status: 'Awaiting Evidence', currentStage: 2 }, 'Returned from Findings to Evidence Review', d.findings);
        viewingStage = 2;
        window.MedoraApp.renderShell();
      };

      container.querySelector('#btn-s4-dismiss').onclick = () => {
        const d = saveS4Data();
        if (!d) return;
        S.updateFraudFlag(flag.id, { ...d, status: 'No Anomaly Found' }, 'Findings Recorded (No Billing Anomaly Found)', d.findings);
        openDismissModal(container, flag, linkedCapa);
      };
    }

    // Step 5
    const s5Assign = container.querySelector('#btn-s5-assign');
    if (s5Assign) {
      s5Assign.onclick = () => {
        const corr = container.querySelector('#s5-corr').value.trim();
        const prev = container.querySelector('#s5-prev').value.trim();
        if (!corr || !prev) { C.showToast('Corrective and preventive actions are required.', 'error'); return; }
        S.routeFraudCorrectiveAction(flag.id, {
          department: container.querySelector('#s5-dept').value,
          assignedStaffId: container.querySelector('#s5-staff').value,
          priority: flag.priority,
          dueDate: container.querySelector('#s5-due').value,
          rootCause: flag.rootCause || linkedCapa.rootCause,
          correctiveAction: corr,
          preventiveAction: prev,
          verificationCriteria: container.querySelector('#s5-ver').value.trim()
        });
        C.showToast(`Corrective action assigned via ${flag.linkedCapaId}.`, 'success');
        window.MedoraApp.renderShell();
      };
    }
    const s5ReqUpd = container.querySelector('#btn-s5-req-upd');
    if (s5ReqUpd && linkedCapa) {
      s5ReqUpd.onclick = () => {
        S.updateCapa(linkedCapa.id, {}, `Requested Progress Update from ${linkedCapa.assignedStaffName}`);
        C.showToast('Progress update request sent (simulated).', 'info');
        renderDetailView(container, flag);
      };
    }
    const s5SimProg = container.querySelector('#btn-s5-sim-prog');
    if (s5SimProg && linkedCapa) {
      s5SimProg.onclick = () => {
        S.updateCapa(linkedCapa.id, { status: 'In Progress', notes: 'Simulated Billing Dept: Credit memo drafted and awaiting supervisor sign-off.' }, 'Simulated Dept Progress Update');
        C.showToast('Simulated department progress update recorded.', 'info');
        renderDetailView(container, flag);
      };
    }
    const s5SimEv = container.querySelector('#btn-s5-sim-ev');
    if (s5SimEv && linkedCapa) {
      s5SimEv.onclick = () => {
        S.simulateCapaEvidenceSubmission(linkedCapa.id, `${flag.invoiceRef}_Credit_Memo_Receipt.pdf`, 'Simulated Billing Dept completion evidence uploaded.');
        viewingStage = 5;
        C.showToast('Simulated completion evidence submitted. Moved to Step 6 Verification.', 'success');
        window.MedoraApp.renderShell();
      };
    }
    const s5Next = container.querySelector('#btn-s5-next');
    if (s5Next && !s5Next.disabled) {
      s5Next.onclick = () => {
        S.updateFraudFlag(flag.id, { status: 'Pending Verification', currentStage: 5 }, 'Proceeded to Verification');
        viewingStage = 5;
        renderDetailView(container, flag);
      };
    }

    // Step 6
    const s6ViewEv = container.querySelector('#btn-s6-view-ev');
    if (s6ViewEv && linkedCapa) {
      s6ViewEv.onclick = () => IncidentsCapaPage.openCapaDetails(linkedCapa.id);
    }
    const s6Return = container.querySelector('#btn-s6-return');
    if (s6Return && linkedCapa) {
      s6Return.onclick = () => {
        C.showModal({
          title: `Return CAPA for Correction — ${linkedCapa.id}`,
          size: 'sm',
          bodyHtml: `<div class="form-group"><label class="form-label">Reason for Returning <span class="required">*</span></label><textarea class="form-control" id="s6-ret-rsn" required></textarea></div>`,
          footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-danger" id="s6-ret-ok">Return to Step 5</button>`,
          onOpen: m => {
            m.querySelector('#s6-ret-ok').onclick = () => {
              const rsn = m.querySelector('#s6-ret-rsn').value.trim();
              if (!rsn) { C.showToast('Mandatory reason required.', 'error'); return; }
              S.updateCapa(linkedCapa.id, { status: 'In Progress', notes: `Returned for correction: ${rsn}` }, `Returned CAPA for Correction: ${rsn}`);
              viewingStage = 4;
              C.closeModal();
              C.showToast('Returned to Step 5 (Corrective Action).', 'warning');
              window.MedoraApp.renderShell();
            };
          }
        });
      };
    }
    const s6CloseCapa = container.querySelector('#btn-s6-close-capa');
    if (s6CloseCapa && linkedCapa) {
      s6CloseCapa.onclick = () => {
        const notes = container.querySelector('#s6-ver-notes').value.trim();
        flag.verificationNotes = notes || 'Verified against criteria';
        S.updateCapa(linkedCapa.id, { status: 'Closed' }, 'Verified & Closed CAPA');
        C.showToast(`${linkedCapa.id} verified & closed. You may now resolve the flag.`, 'success');
        renderDetailView(container, flag);
      };
    }
    const s6Resolve = container.querySelector('#btn-s6-resolve');
    if (s6Resolve && !s6Resolve.disabled) {
      s6Resolve.onclick = () => openResolveModal(container, flag, linkedCapa);
    }
  }

  function openStartInvestigationModal(container, flag) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const officer = S.getState().officer;
    const startTs = S.nowStr();
    C.showModal({
      title: `Start Fraud Investigation — ${flag.id}`,
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Fraud Flag ID</label><input type="text" class="form-control text-mono" value="${C.esc(flag.id)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Investigation Officer</label><input type="text" class="form-control" value="${C.esc(officer.name)} (${C.esc(officer.medoraId)})" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Investigation Start Date &amp; Time</label><input type="text" class="form-control" value="${C.esc(startTs)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Current Status</label><input type="text" class="form-control" value="${C.esc(flag.status)}" readonly style="background:#F3F4F6;" /></div>
        </div>
        <div class="form-group">
          <label class="form-label">Initial Investigation Notes</label>
          <textarea class="form-control" id="si-notes" placeholder="Enter initial review notes..."></textarea>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-primary" id="si-confirm">Start Investigation</button>`,
      onOpen: m => {
        m.querySelector('#si-confirm').onclick = () => {
          const notes = m.querySelector('#si-notes').value.trim();
          const history = flag.investigationHistory || [];
          history.unshift(`${startTs} — Investigation started by ${officer.name} (${officer.medoraId})${notes ? `: ${notes}` : ''}`);
          S.updateFraudFlag(flag.id, {
            status: 'Under Investigation',
            currentStage: 1,
            investigator: `${officer.name} (${officer.medoraId})`,
            investigationStartedAt: startTs,
            notes: notes || flag.notes,
            investigationHistory: history
          }, 'Investigation Started', notes);
          viewingStage = 1;
          C.closeModal();
          C.showToast(`${flag.id} moved to Step 2: Investigation.`, 'info');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openStep2UpdateModal(container, flag) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    C.showModal({
      title: `Update Investigation — ${flag.id}`,
      bodyHtml: `<div class="form-group"><label class="form-label">Investigation Notes <span class="required">*</span></label><textarea class="form-control" id="s2-notes" required>${C.esc(flag.notes || '')}</textarea></div>`,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-primary" id="s2-save">Save Notes</button>`,
      onOpen: m => {
        m.querySelector('#s2-save').onclick = () => {
          const nt = m.querySelector('#s2-notes').value.trim();
          if (!nt) { C.showToast('Notes are required.', 'error'); return; }
          S.updateFraudFlag(flag.id, { notes: nt }, 'Updated Investigation Notes', nt);
          C.closeModal();
          renderDetailView(container, flag);
        };
      }
    });
  }

  function openRequestEvidenceModal(container, flag, moveToStage3) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const staffOpts = window.MedoraData.staffDirectory.filter(s => s.facilityId === flag.facilityId && s.status === 'Active');
    C.showModal({
      title: `Request Evidence — ${flag.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Fraud Flag ID</label><input type="text" class="form-control text-mono" value="${C.esc(flag.id)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Invoice Reference</label><input type="text" class="form-control text-mono" value="${C.esc(flag.invoiceRef)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Responsible Department</label><select class="form-control" id="re-dept"><option value="Billing & Finance">Billing &amp; Finance</option><option value="${C.esc(flag.department)}">${C.esc(flag.department)}</option></select></div>
          <div class="form-group"><label class="form-label">Requested Staff Member</label><select class="form-control" id="re-staff">${staffOpts.map(s => `<option value="${s.id}" ${s.department === 'Billing & Finance' ? 'selected' : ''}>${C.esc(s.name)} — ${C.esc(s.role)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label">Evidence Type</label><select class="form-control" id="re-type"><option value="Invoice and transaction records">Invoice and transaction records</option><option value="Service charge justification">Service charge justification</option><option value="Billing staff explanation">Billing staff explanation</option><option value="Authorized supporting documentation">Authorized supporting documentation</option><option value="Other supporting evidence">Other supporting evidence</option></select></div>
          <div class="form-group"><label class="form-label">Response Due Date</label><input type="date" class="form-control" id="re-due" value="${S.todayStr()}" required /></div>
        </div>
        <div class="form-group"><label class="form-label">Information Required / Request Description <span class="required">*</span></label><textarea class="form-control" id="re-desc" required></textarea></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-primary" id="re-submit">Send Evidence Request</button>`,
      onOpen: m => {
        m.querySelector('#re-submit').onclick = () => {
          const desc = m.querySelector('#re-desc').value.trim();
          if (!desc) { C.showToast('Description is required.', 'error'); return; }
          S.requestFraudEvidence(flag.id, {
            department: m.querySelector('#re-dept').value,
            staffId: m.querySelector('#re-staff').value,
            evidenceType: m.querySelector('#re-type').value,
            description: desc,
            dueDate: m.querySelector('#re-due').value,
            awaiting: true
          });
          if (moveToStage3) viewingStage = 2;
          C.closeModal();
          C.showToast('Evidence request sent and moved to Step 3: Evidence Review.', 'success');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openResolveModal(container, flag, linkedCapa) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const officer = S.getState().officer;
    const ts = S.nowStr();
    C.showModal({
      title: `Resolve Fraud Flag — ${flag.id}`,
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group"><label class="form-label">Fraud Flag ID</label><input type="text" class="form-control text-mono" value="${C.esc(flag.id)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Investigation Outcome</label><input type="text" class="form-control" value="${C.esc(flag.outcome)}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Linked CAPA Status</label><input type="text" class="form-control" value="${C.esc(linkedCapa ? `${linkedCapa.id} (${linkedCapa.status})` : 'N/A')}" readonly style="background:#F3F4F6;" /></div>
          <div class="form-group"><label class="form-label">Resolved By &amp; Timestamp</label><input type="text" class="form-control" value="${C.esc(officer.name)} · ${C.esc(ts)}" readonly style="background:#F3F4F6;" /></div>
        </div>
        <div class="form-group"><label class="form-label">Resolution Summary <span class="required">*</span></label><textarea class="form-control" id="rf-summary" required></textarea></div>
        <div class="form-group"><label class="form-label">Verification Notes <span class="required">*</span></label><textarea class="form-control" id="rf-ver-notes" required>${C.esc(flag.verificationNotes || '')}</textarea></div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-primary" id="rf-confirm">Resolve Flag</button>`,
      onOpen: m => {
        m.querySelector('#rf-confirm').onclick = () => {
          const summary = m.querySelector('#rf-summary').value.trim();
          const verNotes = m.querySelector('#rf-ver-notes').value.trim();
          if (!summary || !verNotes) { C.showToast('Resolution summary and verification notes are required.', 'error'); return; }
          const history = flag.investigationHistory || [];
          history.unshift(`${ts} — Resolved by ${officer.name} (${officer.medoraId}): ${summary}`);
          S.updateFraudFlag(flag.id, {
            status: 'Resolved',
            currentStage: 6,
            resolutionSummary: summary,
            verificationNotes: verNotes,
            resolvedBy: `${officer.name} (${officer.medoraId})`,
            investigationHistory: history
          }, 'Fraud Flag Resolved', summary);
          viewingStage = 6;
          C.closeModal();
          C.showToast(`${flag.id} resolved.`, 'success');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openDismissModal(container, flag, linkedCapa) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const officer = S.getState().officer;
    C.showModal({
      title: `Dismiss Fraud Flag — ${flag.id}`,
      bodyHtml: `
        <div class="form-group"><label class="form-label">Dismissal Reason <span class="required">*</span></label><textarea class="form-control" id="df-reason" required></textarea></div>
        ${linkedCapa ? `<div class="form-group"><label class="form-label">Linked CAPA (${C.esc(linkedCapa.id)}) Disposition</label><select class="form-control" id="df-capa-disp"><option value="Closed — No Violation Found">Close Linked CAPA (No Violation Found)</option><option value="Retained">Retain Linked CAPA for Preventive Review</option></select></div>` : ''}
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button type="button" class="btn btn-danger" id="df-confirm">Dismiss Flag</button>`,
      onOpen: m => {
        m.querySelector('#df-confirm').onclick = () => {
          const reason = m.querySelector('#df-reason').value.trim();
          if (!reason) { C.showToast('Dismissal reason is required.', 'error'); return; }
          const ts = S.nowStr();
          const history = flag.investigationHistory || [];
          history.unshift(`${ts} — Dismissed by ${officer.name} (${officer.medoraId}): ${reason}`);
          const dispEl = m.querySelector('#df-capa-disp');
          if (dispEl && linkedCapa && dispEl.value.startsWith('Closed')) {
            S.updateCapa(linkedCapa.id, { status: 'Closed', notes: `Closed upon dismissal of ${flag.id}: ${reason}` }, `Closed CAPA (${flag.id} dismissed)`);
          }
          S.updateFraudFlag(flag.id, {
            status: 'Dismissed — No Violation Found',
            currentStage: 6,
            outcome: `No Billing Anomaly Found — ${reason}`,
            resolvedBy: `${officer.name} (${officer.medoraId})`,
            investigationHistory: history
          }, 'Fraud Flag Dismissed', reason);
          viewingStage = 6;
          C.closeModal();
          C.showToast(`${flag.id} dismissed.`, 'info');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openFlag(id) {
    detailFlagId = id;
    viewingStage = null;
    const container = document.getElementById('page-content');
    if (container) render(container);
  }

  return { render, openFlag };
})();
