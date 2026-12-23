/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — PATIENT DATA ACCESS REVIEW (CQO-P1-007)
 * Metadata-only review. Officer cannot view clinical notes/diagnoses or alter patient consent.
 */
window.PatientAccessPage = (function() {
  'use strict';

  let currentTab = 'logs'; // 'logs' | 'suspicious' | 'cross-facility'
  let search = '';
  let roleFilter = 'all';
  let outcomeFilter = 'all';

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.tab) currentTab = params.tab;
    const q = search.trim().toLowerCase();

    const logs = state.patientAccessLogs.filter(l => {
      if (l.facilityId !== facility.id && !l.crossFacility) return false;
      if (roleFilter !== 'all' && l.staffRole !== roleFilter) return false;
      if (outcomeFilter !== 'all' && l.outcome !== outcomeFilter) return false;
      if (q && !`${l.id} ${l.patientId} ${l.accessedBy} ${l.department}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const suspicious = state.suspiciousAccessReports.filter(r => r.facilityId === facility.id && (!q || `${r.id} ${r.patientId} ${r.accessEventId} ${r.reportedReason}`.toLowerCase().includes(q)));
    const crossFacility = state.patientAccessLogs.filter(l => l.crossFacility && (!q || `${l.id} ${l.patientId} ${l.accessedBy}`.toLowerCase().includes(q)));

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Patient Data Access Review</h1>
          <div class="text-sub" style="margin-top:4px;">
            Review access metadata, authorization basis, and suspicious access referrals. Clinical records and patient consent preferences remain protected.
          </div>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'logs' ? 'active' : ''}" data-tab="logs">Patient Access Logs</button>
        <button type="button" class="tab-item ${currentTab === 'suspicious' ? 'active' : ''}" data-tab="suspicious">Suspicious Access Reports (${suspicious.filter(s => !s.status.startsWith('Closed')).length})</button>
        <button type="button" class="tab-item ${currentTab === 'cross-facility' ? 'active' : ''}" data-tab="cross-facility">Cross-Facility Access</button>
      </div>

      <div class="filter-bar">
        <div class="filter-search-wrap">
          <span class="filter-search-icon">${I.get('search')}</span>
          <input type="text" id="pa-search" placeholder="Search Patient ID, Access Event ID, or Staff Name..." value="${C.esc(search)}" />
        </div>
        ${currentTab === 'logs' ? `
          <select class="filter-control" id="pa-role">
            <option value="all">All Staff Roles</option>
            <option value="Doctor" ${roleFilter === 'Doctor' ? 'selected' : ''}>Doctor</option>
            <option value="Nurse" ${roleFilter === 'Nurse' ? 'selected' : ''}>Nurse</option>
            <option value="Reception Staff" ${roleFilter === 'Reception Staff' ? 'selected' : ''}>Reception Staff</option>
          </select>
          <select class="filter-control" id="pa-outcome">
            <option value="all">All Outcomes</option>
            <option value="Authorized" ${outcomeFilter === 'Authorized' ? 'selected' : ''}>Authorized</option>
            <option value="Flagged for Review" ${outcomeFilter === 'Flagged for Review' ? 'selected' : ''}>Flagged for Review</option>
          </select>
        ` : ''}
        <button type="button" class="btn btn-secondary btn-sm" id="pa-clear">Clear Filters</button>
      </div>

      ${currentTab === 'logs' ? renderLogsTable(logs) :
        currentTab === 'suspicious' ? renderSuspiciousTable(suspicious) :
        renderCrossFacilityTable(crossFacility)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });
    container.querySelector('#pa-search').oninput = e => { search = e.target.value; render(container); };
    const rf = container.querySelector('#pa-role'); if (rf) rf.onchange = e => { roleFilter = e.target.value; render(container); };
    const of = container.querySelector('#pa-outcome'); if (of) of.onchange = e => { outcomeFilter = e.target.value; render(container); };
    container.querySelector('#pa-clear').onclick = () => { search = ''; roleFilter = 'all'; outcomeFilter = 'all'; render(container); };

    if (params.highlightId) {
      const sar = state.suspiciousAccessReports.find(r => r.id === params.highlightId);
      if (sar) setTimeout(() => openSuspiciousDetails(sar.id, container), 0);
    }
  }

  function renderLogsTable(logs) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${logs.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Access Event ID</th>
                <th>Patient ID</th>
                <th>Accessed By</th>
                <th>Role</th>
                <th>Department</th>
                <th>Accessed Category</th>
                <th>Access Reason</th>
                <th>Timestamp</th>
                <th>Outcome</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${logs.map(l => `
                <tr>
                  <td class="text-mono semibold">${C.esc(l.id)}</td>
                  <td class="text-mono">${C.esc(l.patientId)}</td>
                  <td>${C.esc(l.accessedBy)}</td>
                  <td>${C.esc(l.staffRole)}</td>
                  <td>${C.esc(l.department)}</td>
                  <td>${C.esc(l.accessedCategory)}</td>
                  <td>${C.esc(l.accessReason)}</td>
                  <td>${C.esc(l.timestamp)}</td>
                  <td>${C.renderBadge(l.outcome)}</td>
                  <td><button type="button" class="btn btn-secondary btn-sm" onclick="PatientAccessPage.openAccessDetails('${l.id}')">View Details</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No patient access logs match your criteria.')}
      </div>
    `;
  }

  function renderSuspiciousTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Patient ID</th>
                <th>Access Event</th>
                <th>Source</th>
                <th>Reported Reason</th>
                <th>Date</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Linked CAPA</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td class="text-mono semibold">${C.esc(r.id)}</td>
                  <td class="text-mono">${C.esc(r.patientId)}</td>
                  <td class="text-mono">${C.esc(r.accessEventId)}</td>
                  <td>${C.esc(r.source)}</td>
                  <td style="max-width:240px;">${C.esc(r.reportedReason)}</td>
                  <td>${C.esc(r.reportedDate)}</td>
                  <td>${C.renderBadge(r.priority)}</td>
                  <td>${C.renderBadge(r.status)}</td>
                  <td class="text-mono">${C.esc(r.linkedCapaId || '—')}</td>
                  <td><button type="button" class="btn btn-secondary btn-sm" onclick="PatientAccessPage.openSuspiciousDetails('${r.id}')">Investigate</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No suspicious access reports found.')}
      </div>
    `;
  }

  function renderCrossFacilityTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Patient ID</th>
                <th>Originating Facility</th>
                <th>Accessing Facility</th>
                <th>Accessing Professional</th>
                <th>Purpose</th>
                <th>Consent / Auth Context</th>
                <th>Date</th>
                <th>Outcome</th>
                <th>Review Status</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(l => `
                <tr>
                  <td class="text-mono semibold">${C.esc(l.patientId)}</td>
                  <td>${C.esc(l.originatingFacility)}</td>
                  <td>${C.esc(l.accessingFacility)}</td>
                  <td>${C.esc(l.accessedBy)}</td>
                  <td>${C.esc(l.accessReason)}</td>
                  <td>${C.esc(l.consentStatus)}</td>
                  <td>${C.esc(l.timestamp)}</td>
                  <td>${C.renderBadge(l.outcome)}</td>
                  <td>${C.renderBadge(l.reviewStatus)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No cross-facility access events recorded.')}
      </div>
    `;
  }

  function openAccessDetails(eventId) {
    const C = window.MedoraComponents;
    const l = window.MedoraStore.getState().patientAccessLogs.find(x => x.id === eventId);
    if (!l) return;
    C.showModal({
      title: `Access Event Metadata — ${l.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">Metadata Only (Clinical Records Restricted)</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">Access Event ID</div><div class="detail-item-value text-mono">${C.esc(l.id)}</div></div>
            <div><div class="detail-item-label">Patient Identifier</div><div class="detail-item-value text-mono">${C.esc(l.patientId)}</div></div>
            <div><div class="detail-item-label">Acting Staff Member</div><div class="detail-item-value">${C.esc(l.accessedBy)} (${C.esc(l.staffRole)})</div></div>
            <div><div class="detail-item-label">Accessing Facility / Location</div><div class="detail-item-value">${C.esc(l.accessingFacility || l.originatingFacility)} · ${C.esc(l.department)}</div></div>
            <div><div class="detail-item-label">Source Portal</div><div class="detail-item-value">${C.esc(l.sourcePortal)}</div></div>
            <div><div class="detail-item-label">Accessed Information Category</div><div class="detail-item-value">${C.esc(l.accessedCategory)}</div></div>
            <div><div class="detail-item-label">Access Purpose</div><div class="detail-item-value">${C.esc(l.accessReason)}</div></div>
            <div><div class="detail-item-label">Consent Status at Access (Read-Only)</div><div class="detail-item-value">${C.esc(l.consentStatus)}</div></div>
            <div><div class="detail-item-label">Authorization Basis</div><div class="detail-item-value">${C.esc(l.authBasis)}</div></div>
            <div><div class="detail-item-label">Outcome &amp; Audit Ref</div><div class="detail-item-value">${C.renderBadge(l.outcome)} · <span class="text-mono">${C.esc(l.auditRef)}</span></div></div>
            <div><div class="detail-item-label">Timestamp</div><div class="detail-item-value">${C.esc(l.timestamp)}</div></div>
          </div>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openSuspiciousDetails(reportId, container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const r = S.getState().suspiciousAccessReports.find(x => x.id === reportId);
    if (!r) return;
    const isClosed = r.status.startsWith('Closed');

    C.showModal({
      title: `Suspicious Access Investigation — ${r.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">Referral Summary</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">Report ID</div><div class="detail-item-value text-mono">${C.esc(r.id)}</div></div>
            <div><div class="detail-item-label">Related Access Event</div><div class="detail-item-value text-mono">${C.esc(r.accessEventId)}</div></div>
            <div><div class="detail-item-label">Patient Identifier</div><div class="detail-item-value text-mono">${C.esc(r.patientId)}</div></div>
            <div><div class="detail-item-label">Source</div><div class="detail-item-value">${C.esc(r.source)}</div></div>
            <div><div class="detail-item-label">Status &amp; Priority</div><div class="detail-item-value">${C.renderBadge(r.status)} ${C.renderBadge(r.priority)}</div></div>
            <div><div class="detail-item-label">Linked CAPA</div><div class="detail-item-value text-mono">${C.esc(r.linkedCapaId || 'None')}</div></div>
          </div>
          <div style="margin-top:10px;">
            <div class="detail-item-label">Reported Reason</div>
            <div class="detail-item-value">${C.esc(r.reportedReason)}</div>
          </div>
          <div style="margin-top:8px;">
            <div class="detail-item-label">Investigation Notes</div>
            <div class="detail-item-value">${C.esc(r.notes || 'None')}</div>
          </div>
        </div>
      `,
      footerHtml: `
        ${!isClosed && !r.linkedCapaId ? `<button type="button" class="btn btn-secondary" id="sar-capa">Create Linked CAPA</button>` : ''}
        ${!isClosed ? `<button type="button" class="btn btn-primary" id="sar-close">Record Outcome &amp; Close</button>` : ''}
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `,
      onOpen: m => {
        const capaBtn = m.querySelector('#sar-capa');
        if (capaBtn) {
          capaBtn.onclick = () => {
            const res = S.createCapa({
              title: `Privacy access review follow-up for ${r.id}`,
              sourceType: 'Suspicious Access',
              sourceRef: r.id,
              facilityId: r.facilityId,
              department: 'Nursing',
              assignedStaffId: 'NUR-2026-008',
              priority: r.priority,
              dueDate: S.todayStr(),
              rootCause: r.reportedReason,
              correctiveAction: 'Verify shift authorization and emergency override documentation.',
              preventiveAction: 'Enforce mandatory override reason prompt.'
            });
            C.closeModal();
            if (res.error) C.showToast(res.error, 'warning');
            else C.showToast(`${res.capa.id} linked to ${r.id}.`, 'success');
            if (container) render(container);
          };
        }
        const closeBtn = m.querySelector('#sar-close');
        if (closeBtn) {
          closeBtn.onclick = () => {
            r.status = 'Closed — Reviewed';
            S.logActivity('Closed Suspicious Access Investigation', r.id, 'Success');
            S.save();
            C.closeModal();
            C.showToast(`${r.id} closed.`, 'success');
            if (container) render(container);
          };
        }
      }
    });
  }

  return { render, openAccessDetails, openSuspiciousDetails };
})();
