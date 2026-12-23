/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — INCIDENT REPORTING & CAPA (CQO-P1-004)
 */
window.IncidentsCapaPage = (function() {
  'use strict';

  let currentTab = 'incidents'; // 'incidents' | 'near-miss' | 'capa'
  let capaFilter = 'All';
  let searchTerm = '';

  const INCIDENT_TYPES = [
    'Patient Safety', 'Medication Incident', 'Laboratory Incident', 'Imaging Incident',
    'Equipment Failure', 'Infection Control', 'Administrative Error', 'Billing Incident',
    'Data Privacy Incident', 'Workplace Safety', 'Near Miss', 'Other'
  ];

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.tab) currentTab = params.tab;
    if (params.status && currentTab === 'capa') capaFilter = params.status;

    if (params.openModal === 'report-incident') {
      setTimeout(() => openReportIncidentModal(container), 0);
    } else if (params.openModal === 'create-capa') {
      setTimeout(() => openCreateCapaModal(container), 0);
    }

    const q = searchTerm.trim().toLowerCase();
    const allInc = state.incidents.filter(i => i.facilityId === facility.id);
    const incList = allInc.filter(i => !i.isNearMiss && (!q || `${i.id} ${i.title} ${i.department} ${i.reportedBy}`.toLowerCase().includes(q)));
    const nearList = allInc.filter(i => i.isNearMiss && (!q || `${i.id} ${i.title} ${i.department} ${i.reportedBy}`.toLowerCase().includes(q)));
    const capaList = state.capas.filter(c => {
      if (c.facilityId !== facility.id) return false;
      if (capaFilter !== 'All' && c.status !== capaFilter) return false;
      if (q && !`${c.id} ${c.title} ${c.sourceRef} ${c.assignedStaffName}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Incident Reporting &amp; CAPA</h1>
          <div class="text-sub" style="margin-top:4px;">
            Manage incident and near-miss submissions across MEDORA portals and track Corrective &amp; Preventive Actions (CAPA).
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" id="btn-report-incident">${I.get('plus')} Report Incident</button>
          <button type="button" class="btn btn-secondary" id="btn-create-capa">${I.get('plus')} Create CAPA</button>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'incidents' ? 'active' : ''}" data-tab="incidents">Incident Reports (${allInc.filter(i => !i.isNearMiss).length})</button>
        <button type="button" class="tab-item ${currentTab === 'near-miss' ? 'active' : ''}" data-tab="near-miss">Near-Miss Reports (${allInc.filter(i => i.isNearMiss).length})</button>
        <button type="button" class="tab-item ${currentTab === 'capa' ? 'active' : ''}" data-tab="capa">CAPA Management (${state.capas.filter(c => c.facilityId === facility.id).length})</button>
      </div>

      <div class="filter-bar">
        <div class="filter-search-wrap">
          <span class="filter-search-icon">${I.get('search')}</span>
          <input type="text" id="inc-capa-search" placeholder="Search by ID, title, department, or staff..." value="${C.esc(searchTerm)}" />
        </div>
        ${currentTab === 'capa' ? `
          <select class="filter-control" id="capa-status-filter">
            ${['All', 'Open', 'Assigned', 'In Progress', 'Pending Verification', 'Overdue', 'Closed'].map(st => `
              <option value="${st}" ${capaFilter === st ? 'selected' : ''}>${st === 'All' ? 'All CAPA Statuses' : st}</option>
            `).join('')}
          </select>
        ` : ''}
        <button type="button" class="btn btn-secondary btn-sm" id="inc-capa-clear">Clear Filters</button>
      </div>

      ${currentTab === 'capa' ? renderCapaTable(capaList) : renderIncidentsTable(currentTab === 'near-miss' ? nearList : incList)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });
    container.querySelector('#inc-capa-search').oninput = e => { searchTerm = e.target.value; render(container); };
    const stSel = container.querySelector('#capa-status-filter');
    if (stSel) stSel.onchange = e => { capaFilter = e.target.value; render(container); };
    container.querySelector('#inc-capa-clear').onclick = () => { searchTerm = ''; capaFilter = 'All'; render(container); };
    container.querySelector('#btn-report-incident').onclick = () => openReportIncidentModal(container);
    container.querySelector('#btn-create-capa').onclick = () => openCreateCapaModal(container);

    if (params.highlightId) {
      const inc = state.incidents.find(i => i.id === params.highlightId);
      if (inc) setTimeout(() => openIncidentDetails(inc.id, container), 0);
      const cp = state.capas.find(c => c.id === params.highlightId);
      if (cp) setTimeout(() => openCapaDetails(cp.id, container), 0);
    }
  }

  function renderIncidentsTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Incident ID</th>
                <th>Title</th>
                <th>Type</th>
                <th>Department</th>
                <th>Reported By</th>
                <th>Reported Date</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Linked CAPA</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(i => `
                <tr>
                  <td class="text-mono semibold">${C.esc(i.id)}</td>
                  <td>${C.esc(i.title)}</td>
                  <td>${C.esc(i.type)}</td>
                  <td>${C.esc(i.department)}</td>
                  <td>${C.esc(i.reportedBy)}</td>
                  <td>${C.esc(i.reportedDate)}</td>
                  <td>${C.renderBadge(i.severity)}</td>
                  <td>${C.renderBadge(i.status)}</td>
                  <td class="text-mono">${i.linkedCapaId ? `<a href="javascript:void(0)" style="text-decoration:underline;" onclick="IncidentsCapaPage.openCapaDetails('${i.linkedCapaId}')">${C.esc(i.linkedCapaId)}</a>` : '—'}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="IncidentsCapaPage.openIncidentDetails('${i.id}')">View Details</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No matching incidents or near-misses.')}
      </div>
    `;
  }

  function renderCapaTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>CAPA ID</th>
                <th>Action Title</th>
                <th>Source Type</th>
                <th>Source Ref</th>
                <th>Department</th>
                <th>Assigned Staff</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td class="text-mono semibold">${C.esc(c.id)}</td>
                  <td>${C.esc(c.title)}</td>
                  <td>${C.esc(c.sourceType)}</td>
                  <td class="text-mono">${C.esc(c.sourceRef || '—')}</td>
                  <td>${C.esc(c.department)}</td>
                  <td>${C.esc(c.assignedStaffName)}</td>
                  <td>${C.renderBadge(c.priority)}</td>
                  <td>${C.esc(c.dueDate)}</td>
                  <td>${C.renderBadge(c.status)}</td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="IncidentsCapaPage.openCapaDetails('${c.id}')">View Details</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No CAPAs match the selected filter.')}
      </div>
    `;
  }

  function openReportIncidentModal(container) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const fac = S.getActiveFacility();
    const officer = S.getState().officer;

    C.showModal({
      title: 'Report Incident / Near-Miss',
      size: 'lg',
      bodyHtml: `
        <form id="form-report-incident">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Incident Title <span class="required">*</span></label>
              <input type="text" class="form-control" id="ri-title" required placeholder="Concise summary of the event" />
            </div>
            <div class="form-group">
              <label class="form-label">Incident Type (Demo Config) <span class="required">*</span></label>
              <select class="form-control" id="ri-type">
                ${INCIDENT_TYPES.map(t => `<option value="${t}">${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Facility</label>
              <input type="text" class="form-control" value="${C.esc(fac.name)}" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <select class="form-control" id="ri-dept">
                ${fac.departments.map(d => `<option value="${d}">${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Incident Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="ri-date" value="${S.todayStr()}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Incident Time <span class="required">*</span></label>
              <input type="time" class="form-control" id="ri-time" value="10:30" required />
            </div>
            <div class="form-group">
              <label class="form-label">Reported By</label>
              <input type="text" class="form-control" value="${C.esc(officer.name)} (${C.esc(officer.medoraId)})" readonly style="background:#F3F4F6;" />
            </div>
            <div class="form-group">
              <label class="form-label">Related Patient ID (Optional)</label>
              <div id="ri-patient-select"></div>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Severity <span class="required">*</span></label>
              <select class="form-control" id="ri-severity">
                <option value="Low">Low</option>
                <option value="Medium" selected>Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div class="form-group" style="display:flex; align-items:flex-end; padding-bottom:8px;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:13px; font-weight:500;">
                <input type="checkbox" id="ri-nearmiss" />
                <span>Mark as Near-Miss (No patient harm occurred)</span>
              </label>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Incident Description <span class="required">*</span></label>
            <textarea class="form-control" id="ri-desc" required placeholder="Describe what occurred..."></textarea>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Immediate Action Taken</label>
              <input type="text" class="form-control" id="ri-action" placeholder="e.g. Quarantined item, notified lead" />
            </div>
            <div class="form-group">
              <label class="form-label">Contributing Factors</label>
              <input type="text" class="form-control" id="ri-factors" placeholder="e.g. Shift overlap, look-alike labels" />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="ri-submit">Submit Incident</button>
      `,
      onOpen: m => {
        let selectedPatient = '';
        const ptOpts = [{ value: '', label: 'None / Not Applicable' }].concat(
          window.MedoraData.patientDirectory.map(p => ({ value: p.id, label: p.label }))
        );
        C.mountSearchableSelect(m.querySelector('#ri-patient-select'), {
          options: ptOpts,
          value: '',
          placeholder: 'Select Patient ID...',
          onChange: v => { selectedPatient = v; }
        });

        m.querySelector('#ri-submit').onclick = () => {
          const title = m.querySelector('#ri-title').value.trim();
          const desc = m.querySelector('#ri-desc').value.trim();
          if (!title || !desc) { C.showToast('Incident Title and Description are required.', 'error'); return; }
          const rec = S.createIncident({
            title,
            type: m.querySelector('#ri-type').value,
            facilityId: fac.id,
            department: m.querySelector('#ri-dept').value,
            date: m.querySelector('#ri-date').value,
            time: m.querySelector('#ri-time').value,
            patientId: selectedPatient,
            severity: m.querySelector('#ri-severity').value,
            isNearMiss: m.querySelector('#ri-nearmiss').checked,
            description: desc,
            immediateAction: m.querySelector('#ri-action').value.trim(),
            contributingFactors: m.querySelector('#ri-factors').value.trim()
          });
          C.closeModal();
          C.showToast(`${rec.id} submitted successfully.`, 'success');
          if (container) render(container);
          else window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openIncidentDetails(incId, container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const inc = S.getState().incidents.find(i => i.id === incId);
    if (!inc) return;
    const linkedCapa = inc.linkedCapaId ? S.getState().capas.find(c => c.id === inc.linkedCapaId) : null;

    C.showModal({
      title: `Incident Details — ${inc.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">Summary</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">Incident ID</div><div class="detail-item-value text-mono">${C.esc(inc.id)}</div></div>
            <div><div class="detail-item-label">Title</div><div class="detail-item-value">${C.esc(inc.title)}</div></div>
            <div><div class="detail-item-label">Occurrence Date &amp; Time</div><div class="detail-item-value">${C.esc(inc.reportedDate)}</div></div>
            <div><div class="detail-item-label">Type / Classification</div><div class="detail-item-value">${C.esc(inc.type)} ${inc.isNearMiss ? '(Near Miss — No Harm)' : ''}</div></div>
            <div><div class="detail-item-label">Severity &amp; Status</div><div class="detail-item-value">${C.renderBadge(inc.severity)} ${C.renderBadge(inc.status)}</div></div>
            <div><div class="detail-item-label">Reported By</div><div class="detail-item-value">${C.esc(inc.reportedBy)} (${C.esc(inc.sourcePortal)})</div></div>
            <div><div class="detail-item-label">Department</div><div class="detail-item-value">${C.esc(inc.department)}</div></div>
            <div><div class="detail-item-label">Linked CAPA &amp; Status</div><div class="detail-item-value">
              ${linkedCapa ? `<a href="javascript:void(0)" class="text-mono semibold" style="text-decoration:underline;" onclick="IncidentsCapaPage.openCapaDetails('${linkedCapa.id}')">${C.esc(linkedCapa.id)}</a> ${C.renderBadge(linkedCapa.status)}` : 'None'}
            </div></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Description, Immediate Action &amp; Investigation Findings</div>
          <p style="margin-bottom:8px;">${C.esc(inc.description)}</p>
          <div class="text-sub"><strong>Immediate Action:</strong> ${C.esc(inc.immediateAction)}</div>
          <div class="text-sub" style="margin-top:4px;"><strong>Contributing Factors:</strong> ${C.esc(inc.contributingFactors || 'None recorded')}</div>
          <div class="text-sub" style="margin-top:4px;"><strong>Investigation Findings:</strong> ${C.esc(inc.investigationNotes || 'Pending investigation findings')}</div>
        </div>
        ${inc.status === 'Closed' ? `
          <div class="detail-section">
            <div class="detail-section-title">Closure Details</div>
            <div class="detail-grid">
              <div><div class="detail-item-label">Closure Reason</div><div class="detail-item-value">${C.esc(inc.closureReason || 'Investigation completed')}</div></div>
              <div><div class="detail-item-label">Closed By &amp; Date</div><div class="detail-item-value">${C.esc(inc.closedBy || 'Grace Owusu (MED-CQO-001)')} (${C.esc(inc.closedDate || S.todayStr())})</div></div>
            </div>
          </div>
        ` : ''}
        <div class="detail-section">
          <div class="detail-section-title">Activity History</div>
          <ul style="padding-left:18px; font-size:12px; color:var(--text-secondary);">
            ${(inc.history || []).map(h => `<li>${C.esc(h)}</li>`).join('')}
          </ul>
        </div>
      `,
      footerHtml: `
        ${inc.status === 'Open' ? `<button type="button" class="btn btn-secondary" id="inc-start-inv">Start Investigation</button>` : ''}
        ${!inc.linkedCapaId ? `<button type="button" class="btn btn-primary" id="inc-create-capa">Create Linked CAPA</button>` : ''}
        ${inc.status !== 'Closed' ? `<button type="button" class="btn btn-mint" id="inc-close">Close Incident</button>` : ''}
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close Window</button>
      `,
      onOpen: m => {
        const invBtn = m.querySelector('#inc-start-inv');
        if (invBtn) {
          invBtn.onclick = () => {
            S.updateIncident(inc.id, { status: 'Under Investigation' }, 'Investigation started by Grace Owusu');
            C.closeModal();
            C.showToast(`${inc.id} is now Under Investigation.`, 'info');
            window.MedoraApp.renderShell();
          };
        }
        const capaBtn = m.querySelector('#inc-create-capa');
        if (capaBtn) {
          capaBtn.onclick = () => {
            C.closeModal();
            openCreateCapaModal(container, { sourceType: 'Incident', sourceRef: inc.id, department: inc.department });
          };
        }
        const closeBtn = m.querySelector('#inc-close');
        if (closeBtn) {
          closeBtn.onclick = () => {
            C.showModal({
              title: `Close Incident — ${inc.id}`,
              size: 'sm',
              bodyHtml: `
                <div class="form-group">
                  <label class="form-label">Closure Reason <span class="required">*</span></label>
                  <textarea class="form-control" id="inc-close-reason" required placeholder="Provide closure reason (linked CAPA status remains independent)..."></textarea>
                </div>
              `,
              footerHtml: `
                <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
                <button type="button" class="btn btn-primary" id="inc-close-confirm">Confirm Closure</button>
              `,
              onOpen: cm => {
                cm.querySelector('#inc-close-confirm').onclick = () => {
                  const reason = cm.querySelector('#inc-close-reason').value.trim();
                  if (!reason) { C.showToast('Closure reason is required.', 'error'); return; }
                  const officer = S.getState().officer;
                  S.updateIncident(inc.id, {
                    status: 'Closed',
                    closureReason: reason,
                    closedBy: `${officer.name} (${officer.medoraId})`,
                    closedDate: S.todayStr()
                  }, `Incident closed by ${officer.name}: ${reason}`);
                  C.closeModal();
                  C.showToast(`${inc.id} closed. Linked CAPA status was not altered.`, 'success');
                  window.MedoraApp.renderShell();
                };
              }
            });
          };
        }
      }
    });
  }

  function openCreateCapaModal(container, prefill = {}) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const fac = S.getActiveFacility();
    let selectedStaffId = '';
    let selectedDept = prefill.department || fac.departments[0];

    C.showModal({
      title: 'Create Corrective & Preventive Action (CAPA)',
      size: 'lg',
      bodyHtml: `
        <form id="form-create-capa">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">CAPA Title <span class="required">*</span></label>
              <input type="text" class="form-control" id="cc-title" required placeholder="Actionable CAPA summary" />
            </div>
            <div class="form-group">
              <label class="form-label">Source Type <span class="required">*</span></label>
              <select class="form-control" id="cc-source-type">
                <option value="Incident" ${prefill.sourceType === 'Incident' ? 'selected' : ''}>Incident</option>
                <option value="Fraud Flag" ${prefill.sourceType === 'Fraud Flag' ? 'selected' : ''}>Fraud Flag</option>
                <option value="Suspicious Access" ${prefill.sourceType === 'Suspicious Access' ? 'selected' : ''}>Suspicious Access</option>
                <option value="Accreditation" ${prefill.sourceType === 'Accreditation' ? 'selected' : ''}>Accreditation</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Linked Reference ID</label>
              <input type="text" class="form-control text-mono" id="cc-source-ref" value="${C.esc(prefill.sourceRef || '')}" placeholder="e.g. INC-2026-001" />
            </div>
            <div class="form-group">
              <label class="form-label">Responsible Department <span class="required">*</span></label>
              <select class="form-control" id="cc-dept">
                ${fac.departments.map(d => `<option value="${d}" ${d === selectedDept ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Staff Member <span class="required">*</span></label>
              <div id="cc-staff-select"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Priority &amp; Due Date <span class="required">*</span></label>
              <div style="display:flex; gap:8px;">
                <select class="form-control" id="cc-priority" style="width:120px;">
                  <option value="Low">Low</option>
                  <option value="Medium" selected>Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
                <input type="date" class="form-control" id="cc-due" value="${S.todayStr()}" required />
              </div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Root Cause / Investigation Finding <span class="required">*</span></label>
            <textarea class="form-control" id="cc-root" required></textarea>
          </div>
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Corrective Action <span class="required">*</span></label>
              <textarea class="form-control" id="cc-corrective" required></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Preventive Action <span class="required">*</span></label>
              <textarea class="form-control" id="cc-preventive" required></textarea>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Verification Criteria</label>
            <input type="text" class="form-control" id="cc-verify" placeholder="Required completion evidence..." />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="cc-submit">Create &amp; Assign CAPA</button>
      `,
      onOpen: m => {
        const staffOpts = window.MedoraData.staffDirectory
          .filter(st => st.facilityId === fac.id && st.status === 'Active')
          .map(st => ({ value: st.id, label: `${st.name} — ${st.department} (${st.role})` }));
        C.mountSearchableSelect(m.querySelector('#cc-staff-select'), {
          options: staffOpts,
          value: '',
          placeholder: 'Search active facility staff...',
          onChange: v => { selectedStaffId = v; }
        });

        m.querySelector('#cc-submit').onclick = () => {
          const title = m.querySelector('#cc-title').value.trim();
          const rootCause = m.querySelector('#cc-root').value.trim();
          const correctiveAction = m.querySelector('#cc-corrective').value.trim();
          const preventiveAction = m.querySelector('#cc-preventive').value.trim();
          if (!title || !rootCause || !correctiveAction || !preventiveAction || !selectedStaffId) {
            C.showToast('Please complete all required CAPA fields and assign a staff member.', 'error');
            return;
          }
          const res = S.createCapa({
            title,
            sourceType: m.querySelector('#cc-source-type').value,
            sourceRef: m.querySelector('#cc-source-ref').value.trim(),
            facilityId: fac.id,
            department: m.querySelector('#cc-dept').value,
            assignedStaffId: selectedStaffId,
            priority: m.querySelector('#cc-priority').value,
            dueDate: m.querySelector('#cc-due').value,
            rootCause,
            correctiveAction,
            preventiveAction,
            verificationCriteria: m.querySelector('#cc-verify').value.trim()
          });
          if (res.error) { C.showToast(res.error, 'warning'); return; }
          C.closeModal();
          C.showToast(`${res.capa.id} created and assigned.`, 'success');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function openCapaDetails(capaId) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const c = S.getState().capas.find(x => x.id === capaId);
    if (!c) return;
    const isClosed = c.status === 'Closed';
    const isPendingVer = c.status === 'Pending Verification';
    const isInProgressPhase = ['Open', 'Assigned', 'In Progress', 'Overdue'].includes(c.status);
    const hasEvidence = Boolean(c.evidenceSubmitted && c.evidenceSubmitted.trim());

    C.showModal({
      title: `CAPA Details — ${c.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">CAPA Overview</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">CAPA ID</div><div class="detail-item-value text-mono">${C.esc(c.id)}</div></div>
            <div><div class="detail-item-label">Status &amp; Priority</div><div class="detail-item-value">${C.renderBadge(c.status)} ${C.renderBadge(c.priority)}</div></div>
            <div><div class="detail-item-label">Source</div><div class="detail-item-value">${C.esc(c.sourceType)} (${C.esc(c.sourceRef || '—')})</div></div>
            <div><div class="detail-item-label">Assigned Staff</div><div class="detail-item-value">${C.esc(c.assignedStaffName)}</div></div>
            <div><div class="detail-item-label">Department</div><div class="detail-item-value">${C.esc(c.department)}</div></div>
            <div><div class="detail-item-label">Due Date</div><div class="detail-item-value">${C.esc(c.dueDate)}</div></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Action Plan &amp; Evidence</div>
          <p><strong>Root Cause:</strong> ${C.esc(c.rootCause)}</p>
          <p style="margin-top:6px;"><strong>Corrective Action:</strong> ${C.esc(c.correctiveAction)}</p>
          <p style="margin-top:6px;"><strong>Preventive Action:</strong> ${C.esc(c.preventiveAction)}</p>
          <p style="margin-top:6px;"><strong>Verification Criteria:</strong> ${C.esc(c.verificationCriteria || 'Standard review')}</p>
          <p style="margin-top:6px;"><strong>Submitted Evidence:</strong> <span class="text-mono">${C.esc(c.evidenceSubmitted || 'Pending department submission')}</span></p>
          <p style="margin-top:6px;"><strong>Progress / Notes:</strong> ${C.esc(c.notes || 'None')}</p>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Activity &amp; Submission History</div>
          ${(c.submissionHistory && c.submissionHistory.length) ? `
            <div style="margin-bottom:8px;">
              ${c.submissionHistory.map(sh => `<div class="text-sub" style="padding:4px 0; border-bottom:1px solid var(--border-light);"><strong>${C.esc(sh.date)}</strong> — ${C.esc(sh.submittedBy)}: <span class="text-mono">${C.esc(sh.document)}</span> (${C.esc(sh.notes)})</div>`).join('')}
            </div>
          ` : ''}
          <ul style="padding-left:18px; font-size:12px; color:var(--text-secondary);">
            ${(c.history && c.history.length ? c.history : [`CAPA ${c.id} created (${c.status})`]).map(h => `<li>${C.esc(h)}</li>`).join('')}
          </ul>
        </div>
      `,
      footerHtml: `
        ${isInProgressPhase ? `<button type="button" class="btn btn-secondary" id="capa-upd-prog">Update Progress</button>` : ''}
        ${isInProgressPhase ? `<button type="button" class="btn btn-secondary" id="capa-req-upd">Request Progress Update</button>` : ''}
        ${isInProgressPhase ? `<button type="button" class="btn btn-secondary" id="capa-sim-ev" title="Simulated Department Submission for Demo">Simulate Dept Evidence</button>` : ''}
        ${!isClosed ? `<button type="button" class="btn btn-outline-danger" id="capa-escalate">Escalate</button>` : ''}
        ${isPendingVer ? `<button type="button" class="btn btn-secondary" id="capa-return">Return for Correction</button>` : ''}
        ${!isClosed ? `<button type="button" class="btn btn-mint" id="capa-verify" ${(!isPendingVer || !hasEvidence) ? 'disabled title="Required evidence must be submitted and pending verification before closing"' : ''}>Verify &amp; Close</button>` : ''}
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `,
      onOpen: m => {
        const updBtn = m.querySelector('#capa-upd-prog');
        if (updBtn) {
          updBtn.onclick = () => {
            C.showModal({
              title: `Update CAPA Progress — ${c.id}`,
              size: 'sm',
              bodyHtml: `
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select class="form-control" id="cp-prog-st">
                    <option value="In Progress" selected>In Progress</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Progress Notes <span class="required">*</span></label>
                  <textarea class="form-control" id="cp-prog-notes" required placeholder="Record progress update..."></textarea>
                </div>
              `,
              footerHtml: `
                <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
                <button type="button" class="btn btn-primary" id="cp-prog-save">Save Progress</button>
              `,
              onOpen: pm => {
                pm.querySelector('#cp-prog-save').onclick = () => {
                  const nt = pm.querySelector('#cp-prog-notes').value.trim();
                  if (!nt) { C.showToast('Progress notes are required.', 'error'); return; }
                  S.updateCapa(c.id, { status: pm.querySelector('#cp-prog-st').value, notes: nt }, `CAPA Progress Updated: ${nt}`);
                  C.closeModal();
                  C.showToast(`${c.id} progress updated.`, 'success');
                  openCapaDetails(c.id);
                };
              }
            });
          };
        }

        const reqBtn = m.querySelector('#capa-req-upd');
        if (reqBtn) {
          reqBtn.onclick = () => {
            S.updateCapa(c.id, {}, `Requested Progress Update from ${c.assignedStaffName}`);
            C.showToast(`Simulated progress update request sent to ${c.assignedStaffName}.`, 'info');
            openCapaDetails(c.id);
          };
        }

        const simEvBtn = m.querySelector('#capa-sim-ev');
        if (simEvBtn) {
          simEvBtn.onclick = () => {
            const doc = `${c.id}_Completion_Evidence.pdf`;
            S.simulateCapaEvidenceSubmission(c.id, doc, 'Simulated department completion evidence uploaded for verification.');
            C.showToast(`Simulated department evidence (${doc}) submitted. CAPA is now Pending Verification.`, 'success');
            openCapaDetails(c.id);
            window.MedoraApp.renderShell();
          };
        }

        const escBtn = m.querySelector('#capa-escalate');
        if (escBtn) {
          escBtn.onclick = () => {
            C.showModal({
              title: `Escalate CAPA — ${c.id}`,
              size: 'sm',
              bodyHtml: `
                <div class="form-group">
                  <label class="form-label">Escalation Recipient <span class="required">*</span></label>
                  <select class="form-control" id="esc-recipient">
                    <option value="Michael Adu (Facility Administrator)">Michael Adu (Facility Administrator)</option>
                    <option value="Patricia Mensah (Finance Manager)">Patricia Mensah (Finance Manager)</option>
                    <option value="Medical Director">Medical Director</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Escalation Reason <span class="required">*</span></label>
                  <textarea class="form-control" id="esc-reason" required placeholder="State why this CAPA is being escalated..."></textarea>
                </div>
              `,
              footerHtml: `
                <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
                <button type="button" class="btn btn-danger" id="esc-confirm">Confirm Escalation</button>
              `,
              onOpen: em => {
                em.querySelector('#esc-confirm').onclick = () => {
                  const recp = em.querySelector('#esc-recipient').value;
                  const rsn = em.querySelector('#esc-reason').value.trim();
                  if (!rsn) { C.showToast('Escalation reason is required.', 'error'); return; }
                  S.updateCapa(c.id, { notes: `${c.notes ? c.notes + ' | ' : ''}Escalated to ${recp}: ${rsn}` }, `Escalated CAPA to ${recp}`);
                  C.closeModal();
                  C.showToast(`${c.id} escalated to ${recp}.`, 'warning');
                  window.MedoraApp.renderShell();
                };
              }
            });
          };
        }

        const retBtn = m.querySelector('#capa-return');
        if (retBtn) {
          retBtn.onclick = () => {
            C.showModal({
              title: `Return CAPA for Correction — ${c.id}`,
              size: 'sm',
              bodyHtml: `
                <div class="form-group">
                  <label class="form-label">Reason for Returning <span class="required">*</span></label>
                  <textarea class="form-control" id="ret-reason" required placeholder="Explain why submitted evidence is insufficient..."></textarea>
                </div>
              `,
              footerHtml: `
                <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
                <button type="button" class="btn btn-danger" id="ret-confirm">Return for Correction</button>
              `,
              onOpen: rm => {
                rm.querySelector('#ret-confirm').onclick = () => {
                  const rsn = rm.querySelector('#ret-reason').value.trim();
                  if (!rsn) { C.showToast('Mandatory reason is required when returning a CAPA.', 'error'); return; }
                  S.updateCapa(c.id, { status: 'In Progress', notes: `Returned for correction: ${rsn}` }, `Returned CAPA for Correction: ${rsn}`);
                  C.closeModal();
                  C.showToast(`${c.id} returned to ${c.assignedStaffName} for correction.`, 'warning');
                  window.MedoraApp.renderShell();
                };
              }
            });
          };
        }

        const verBtn = m.querySelector('#capa-verify');
        if (verBtn && !verBtn.disabled) {
          verBtn.onclick = () => {
            S.updateCapa(c.id, { status: 'Closed' }, 'Verified & Closed CAPA');
            C.closeModal();
            C.showToast(`${c.id} verified and closed.`, 'success');
            window.MedoraApp.renderShell();
          };
        }
      }
    });
  }

  return { render, openIncidentDetails, openCapaDetails };
})();
