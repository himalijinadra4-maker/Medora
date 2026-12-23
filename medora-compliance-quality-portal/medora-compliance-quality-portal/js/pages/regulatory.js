/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — REGULATORY REPORTING (CQO-P1-008)
 * Generates reports from authorized demonstration audit/compliance data.
 * Regulatory submissions are clearly labeled as simulated.
 */
window.RegulatoryPage = (function() {
  'use strict';

  let currentTab = 'reports'; // 'reports' | 'deadlines' | 'history'

  const AUTHORITIES = [
    'Ghana Health Service',
    'FDA Ghana',
    'National Health Insurance Authority (NHIA)',
    'Data Protection Commission',
    'Professional Councils'
  ];

  const REPORT_TYPES_BY_AUTHORITY = {
    'Ghana Health Service': [
      'Patient Safety & Incident Report',
      'Compliance & Quality Report',
      'CAPA Summary Report',
      'Accreditation Compliance Report'
    ],
    'FDA Ghana': [
      'CAPA Summary Report',
      'Patient Safety & Incident Report',
      'Compliance & Quality Report'
    ],
    'National Health Insurance Authority (NHIA)': [
      'Billing Fraud & Abuse Summary',
      'Compliance & Quality Report'
    ],
    'Data Protection Commission': [
      'Patient Data Access Compliance Report',
      'Compliance & Quality Report'
    ],
    'Professional Councils': [
      'Accreditation Compliance Report',
      'Compliance & Quality Report'
    ]
  };

  function calcDaysRemaining(dueDateStr, todayStr) {
    if (!dueDateStr) return { text: '—', badge: 'Neutral' };
    const due = new Date(dueDateStr + 'T00:00:00');
    const today = new Date((todayStr || '2026-12-10') + 'T00:00:00');
    const diff = Math.round((due - today) / 86400000);
    if (diff < 0) return { text: `Overdue by ${Math.abs(diff)} day(s)`, badge: 'Overdue' };
    if (diff === 0) return { text: 'Due Today', badge: 'Due Today' };
    return { text: `${diff} day(s) remaining`, badge: diff <= 7 ? 'Due Soon' : 'Scheduled' };
  }

  function compileReportMetrics(r) {
    const state = window.MedoraStore.getState();
    const fid = r.facilityId;
    const dept = r.department || 'All Departments';
    const matchDept = (d) => dept === 'All Departments' || d === dept;

    const incidents = state.incidents.filter(i => i.facilityId === fid && matchDept(i.department));
    const capas = state.capas.filter(c => c.facilityId === fid && matchDept(c.department));
    const fraudFlags = state.fraudFlags.filter(f => f.facilityId === fid && matchDept(f.department));
    const accreditations = state.accreditations.filter(a => a.facilityId === fid);
    const accessLogs = state.patientAccessLogs.filter(l => l.facilityId === fid && matchDept(l.department));
    const auditLogs = state.platformAuditLogs.filter(a => a.facilityId === fid);

    return {
      incidents,
      nearMissCount: incidents.filter(i => i.isNearMiss).length,
      capas,
      openCapas: capas.filter(c => c.status !== 'Closed').length,
      closedCapas: capas.filter(c => c.status === 'Closed').length,
      fraudFlags,
      accreditations,
      accessLogs,
      flaggedAccess: accessLogs.filter(l => l.outcome === 'Flagged for Review').length,
      auditLogs
    };
  }

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.tab) currentTab = params.tab;
    if (params.openModal === 'generate-report') {
      setTimeout(() => openGenerateModal(container), 0);
    }

    const reports = (state.regulatoryReports || []).filter(r => r.facilityId === facility.id);
    const deadlines = (state.regulatoryDeadlines || []).filter(d => d.facilityId === facility.id && !['Submitted', 'Acknowledged'].includes(d.status));
    const history = (state.regulatorySubmissions || []).filter(s => s.facilityId === facility.id);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Regulatory Reporting</h1>
          <div class="text-sub" style="margin-top:4px;">
            Generate regulator-facing compliance filings from MEDORA audit &amp; quality records for <strong>${C.esc(facility.name)}</strong>. Submissions in this prototype are simulated.
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" id="btn-gen-reg-report">${I.get('plus')} Generate Regulatory Report</button>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'reports' ? 'active' : ''}" data-tab="reports">Regulatory Reports (${reports.length})</button>
        <button type="button" class="tab-item ${currentTab === 'deadlines' ? 'active' : ''}" data-tab="deadlines">Upcoming Deadlines (${deadlines.length})</button>
        <button type="button" class="tab-item ${currentTab === 'history' ? 'active' : ''}" data-tab="history">Submission History (${history.length})</button>
      </div>

      ${currentTab === 'reports' ? renderReportsTable(reports) :
        currentTab === 'deadlines' ? renderDeadlinesTable(deadlines) :
        renderHistory(history)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });
    container.querySelector('#btn-gen-reg-report').onclick = () => openGenerateModal(container);

    if (params.highlightId) {
      const r = reports.find(x => x.id === params.highlightId);
      if (r) setTimeout(() => openReportPreview(r.id, container), 0);
    }
  }

  function renderReportsTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Report Title</th>
                <th>Report Type</th>
                <th>Regulatory Authority</th>
                <th>Reporting Period</th>
                <th>Generated Date</th>
                <th>Generated By</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td class="text-mono semibold">${C.esc(r.id)}</td>
                  <td class="semibold">${C.esc(r.name)}</td>
                  <td>${C.esc(r.reportType || 'Compliance & Quality Report')}</td>
                  <td>${C.esc(r.authority)}</td>
                  <td>${C.esc(r.periodLabel)}</td>
                  <td>${C.esc(r.generatedDate || '—')}</td>
                  <td>${C.esc(r.generatedBy || 'Grace Owusu (MED-CQO-001)')}</td>
                  <td>${C.renderBadge(r.status)}</td>
                  <td style="white-space:nowrap;">
                    <div style="display:flex; gap:6px; flex-wrap:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.openReportPreview('${r.id}')">
                        ${r.status === 'Submitted' ? 'View Details' : 'Preview Report'}
                      </button>
                      ${r.status === 'Draft' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.openEditDraftModal('${r.id}')">Edit Draft</button>` : ''}
                      ${r.status === 'Generated' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.markReady('${r.id}')">Mark Ready</button>` : ''}
                      ${r.status === 'Ready for Submission' ? `<button type="button" class="btn btn-primary btn-sm" onclick="RegulatoryPage.openSubmitModal('${r.id}')">Submit Report</button>` : ''}
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.downloadReport('${r.id}')">Download</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No regulatory reports found for this facility.')}
      </div>
    `;
  }

  function renderDeadlinesTable(deadlines) {
    const C = window.MedoraComponents;
    const today = window.MedoraStore.todayStr();
    return `
      <div class="card" style="margin-bottom:14px;">
        <div class="card-body" style="padding:10px 14px; font-size:12px; color:var(--text-secondary);">
          <strong>Demonstration Reporting Deadlines:</strong> Configurable prototype schedule for demonstration purposes — not statutory legal advice.
        </div>
      </div>
      <div class="table-wrap">
        ${deadlines.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Report Title</th>
                <th>Regulatory Authority</th>
                <th>Reporting Period</th>
                <th>Due Date</th>
                <th>Days Remaining</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${deadlines.map(d => {
                const rem = calcDaysRemaining(d.dueDate, today);
                return `
                  <tr>
                    <td class="semibold">${C.esc(d.title)}</td>
                    <td>${C.esc(d.authority)}</td>
                    <td>${C.esc(d.periodLabel)}</td>
                    <td>${C.esc(d.dueDate)}</td>
                    <td>${C.renderBadge(rem.text)}</td>
                    <td>${C.renderBadge(d.status)}</td>
                    <td>
                      ${d.reportId
                        ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.openReportPreview('${d.reportId}')">View Report</button>`
                        : `<button type="button" class="btn btn-primary btn-sm" onclick="RegulatoryPage.openGenerateFromDeadline('${d.id}')">Generate Report</button>`}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No upcoming regulatory deadlines for this facility.')}
      </div>
    `;
  }

  function renderHistory(history) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${history.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Report ID</th>
                <th>Report Title</th>
                <th>Regulatory Authority</th>
                <th>Submitted By</th>
                <th>Submission Date</th>
                <th>Submission Reference</th>
                <th>Submission Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${history.map(h => `
                <tr>
                  <td class="text-mono semibold">${C.esc(h.reportId)}</td>
                  <td class="semibold">${C.esc(h.reportName)}</td>
                  <td>${C.esc(h.authority)}</td>
                  <td>${C.esc(h.submittedBy)}</td>
                  <td>${C.esc(h.submissionDate)}</td>
                  <td class="text-mono">${C.esc(h.reference)}</td>
                  <td>${C.renderBadge(h.status || 'Simulated — Submitted')}</td>
                  <td style="white-space:nowrap;">
                    <div style="display:flex; gap:6px;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.openReportPreview('${h.reportId}')">View Details</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RegulatoryPage.downloadReport('${h.reportId}')">Download Report</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No simulated regulatory submissions recorded yet.')}
      </div>
    `;
  }

  function openGenerateModal(container, prefill = {}) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const fac = S.getActiveFacility();
    const isEdit = Boolean(prefill.editReportId);
    const initAuth = prefill.authority || AUTHORITIES[0];
    const initTypes = REPORT_TYPES_BY_AUTHORITY[initAuth] || REPORT_TYPES_BY_AUTHORITY[AUTHORITIES[0]];
    const initType = prefill.reportType || initTypes[0];
    const initStart = prefill.periodStart || '2026-10-01';
    const initEnd = prefill.periodEnd || '2026-12-31';

    C.showModal({
      title: isEdit ? `Edit Draft Regulatory Report — ${prefill.editReportId}` : 'Generate Regulatory Report',
      size: 'lg',
      bodyHtml: `
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Facility Name</label>
            <input type="text" class="form-control" value="${C.esc(fac.name)} (${C.esc(fac.branch)})" readonly style="background:#F3F4F6;" />
          </div>
          <div class="form-group">
            <label class="form-label">Regulatory Authority <span class="required">*</span></label>
            <select class="form-control" id="gr-auth" required>
              ${AUTHORITIES.map(a => `<option value="${a}" ${a === initAuth ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Report Type <span class="required">*</span></label>
            <select class="form-control" id="gr-type" required>
              ${initTypes.map(t => `<option value="${t}" ${t === initType ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Relevant Department</label>
            <select class="form-control" id="gr-dept">
              <option value="All Departments" ${(prefill.department || 'All Departments') === 'All Departments' ? 'selected' : ''}>All Departments</option>
              ${fac.departments.map(d => `<option value="${d}" ${prefill.department === d ? 'selected' : ''}>${d}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Period Start <span class="required">*</span></label>
            <input type="date" class="form-control" id="gr-start" value="${initStart}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Period End <span class="required">*</span></label>
            <input type="date" class="form-control" id="gr-end" value="${initEnd}" required />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Report Title <span class="required">*</span></label>
            <input type="text" class="form-control" id="gr-name" value="${C.esc(prefill.name || `${initType} (${initStart} to ${initEnd})`)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Format</label>
            <select class="form-control" id="gr-fmt">
              <option value="PDF" ${prefill.format === 'PDF' ? 'selected' : ''}>PDF</option>
              <option value="CSV" ${prefill.format === 'CSV' ? 'selected' : ''}>CSV</option>
              <option value="PDF + CSV" ${(!prefill.format || prefill.format === 'PDF + CSV') ? 'selected' : ''}>PDF + CSV</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Additional Notes (Optional)</label>
          <textarea class="form-control" id="gr-notes" placeholder="Optional scope or compliance officer commentary...">${C.esc(prefill.notes || '')}</textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="gr-save-draft">Save Draft</button>
        <button type="button" class="btn btn-primary" id="gr-submit">${isEdit ? 'Save & Preview Report' : 'Generate Report'}</button>
      `,
      onOpen: m => {
        const authEl = m.querySelector('#gr-auth');
        const typeEl = m.querySelector('#gr-type');
        const nameEl = m.querySelector('#gr-name');
        const startEl = m.querySelector('#gr-start');
        const endEl = m.querySelector('#gr-end');
        let titleEdited = Boolean(prefill.name);

        nameEl.oninput = () => { titleEdited = true; };
        const syncTitle = () => {
          if (!titleEdited) nameEl.value = `${typeEl.value} (${startEl.value} to ${endEl.value})`;
        };
        authEl.onchange = () => {
          const allowed = REPORT_TYPES_BY_AUTHORITY[authEl.value] || [];
          typeEl.innerHTML = allowed.map(t => `<option value="${t}">${t}</option>`).join('');
          syncTitle();
        };
        typeEl.onchange = syncTitle;
        startEl.onchange = syncTitle;
        endEl.onchange = syncTitle;

        const saveOrGenerate = (statusVal) => {
          const name = nameEl.value.trim();
          const start = startEl.value;
          const end = endEl.value;
          if (!name || !start || !end) { C.showToast('Authority, Report Type, Title, and Period dates are required.', 'error'); return; }
          if (end < start) { C.showToast('Period End date cannot be earlier than Period Start date.', 'error'); return; }

          const s = S.getState();
          const dept = m.querySelector('#gr-dept').value;
          const relLogs = s.platformAuditLogs.filter(a => a.facilityId === fac.id).slice(0, 4).map(a => a.id);

          let targetId;
          if (isEdit) {
            const existing = s.regulatoryReports.find(x => x.id === prefill.editReportId);
            if (existing) {
              Object.assign(existing, {
                name,
                reportType: typeEl.value,
                authority: authEl.value,
                periodStart: start,
                periodEnd: end,
                periodLabel: `${start} to ${end}`,
                department: dept,
                format: m.querySelector('#gr-fmt').value,
                notes: m.querySelector('#gr-notes').value.trim(),
                generatedDate: S.todayStr(),
                status: statusVal
              });
              targetId = existing.id;
            }
          } else {
            targetId = `REG-2026-${String(s.regulatoryReports.length + 1).padStart(3, '0')}`;
            s.regulatoryReports.unshift({
              id: targetId,
              name,
              reportType: typeEl.value,
              authority: authEl.value,
              facilityId: fac.id,
              periodStart: start,
              periodEnd: end,
              periodLabel: `${start} to ${end}`,
              dueDate: prefill.dueDate || '2026-12-30',
              generatedDate: S.todayStr(),
              generatedBy: `${s.officer.name} (${s.officer.medoraId})`,
              status: statusVal,
              department: dept,
              format: m.querySelector('#gr-fmt').value,
              notes: m.querySelector('#gr-notes').value.trim(),
              auditRefs: relLogs
            });
            if (prefill.deadlineId) {
              const dl = (s.regulatoryDeadlines || []).find(d => d.id === prefill.deadlineId);
              if (dl) {
                dl.reportId = targetId;
                dl.status = statusVal === 'Draft' ? 'Draft Created' : 'In Preparation';
              }
            }
          }
          S.logActivity(statusVal === 'Draft' ? 'Saved Regulatory Report Draft' : 'Generated Regulatory Report', targetId, 'Success');
          S.save();
          C.closeModal();
          C.showToast(`${targetId} ${statusVal === 'Draft' ? 'saved as Draft' : 'generated from live facility records'}.`, 'success');
          if (container) render(container);
          else window.MedoraApp.renderShell();
          if (statusVal !== 'Draft') openReportPreview(targetId, container);
        };

        m.querySelector('#gr-save-draft').onclick = () => saveOrGenerate('Draft');
        m.querySelector('#gr-submit').onclick = () => saveOrGenerate('Generated');
      }
    });
  }

  function openEditDraftModal(reportId) {
    const r = (window.MedoraStore.getState().regulatoryReports || []).find(x => x.id === reportId);
    if (!r) return;
    openGenerateModal(document.getElementById('page-content'), {
      editReportId: r.id,
      authority: r.authority,
      reportType: r.reportType,
      name: r.name,
      periodStart: r.periodStart,
      periodEnd: r.periodEnd,
      department: r.department,
      format: r.format,
      notes: r.notes
    });
  }

  function openGenerateFromDeadline(deadlineId) {
    const d = (window.MedoraStore.getState().regulatoryDeadlines || []).find(x => x.id === deadlineId);
    if (!d) return;
    openGenerateModal(document.getElementById('page-content'), {
      deadlineId: d.id,
      authority: d.authority,
      reportType: d.reportType,
      name: d.title,
      periodStart: d.periodStart,
      periodEnd: d.periodEnd,
      department: d.department,
      dueDate: d.dueDate
    });
  }

  function openReportPreview(reportId, container) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const state = S.getState();
    const r = (state.regulatoryReports || []).find(x => x.id === reportId);
    if (!r) return;
    const fac = window.MedoraData.authorizedFacilities.find(f => f.id === r.facilityId) || S.getActiveFacility();
    const m = compileReportMetrics(r);
    const rt = r.reportType || 'Compliance & Quality Report';

    let statsHtml = '';
    if (rt.includes('Incident')) {
      statsHtml = `
        <div><div class="detail-item-label">Incidents &amp; Near-Misses</div><div class="detail-item-value">${m.incidents.length} recorded (${m.nearMissCount} near-misses)</div></div>
        <div><div class="detail-item-label">Linked CAPA Status</div><div class="detail-item-value">${m.openCapas} open · ${m.closedCapas} closed</div></div>
      `;
    } else if (rt.includes('Fraud')) {
      statsHtml = `
        <div><div class="detail-item-label">Billing Anomaly Flags (Suspected)</div><div class="detail-item-value">${m.fraudFlags.length} flagged</div></div>
        <div><div class="detail-item-label">Resolved / Verified</div><div class="detail-item-value">${m.fraudFlags.filter(f => f.status === 'Resolved').length}</div></div>
      `;
    } else if (rt.includes('Accreditation')) {
      statsHtml = `
        <div><div class="detail-item-label">Active Accreditation Dossiers</div><div class="detail-item-value">${m.accreditations.length} dossiers</div></div>
        <div><div class="detail-item-label">Renewal Due Soon</div><div class="detail-item-value">${m.accreditations.filter(a => a.status !== 'Accredited').length}</div></div>
      `;
    } else if (rt.includes('Access')) {
      statsHtml = `
        <div><div class="detail-item-label">Reviewed Access Events (Metadata Only)</div><div class="detail-item-value">${m.accessLogs.length} events (${m.flaggedAccess} flagged)</div></div>
        <div><div class="detail-item-label">Privacy Boundary</div><div class="detail-item-value">No clinical notes exposed</div></div>
      `;
    } else {
      statsHtml = `
        <div><div class="detail-item-label">Incidents / CAPAs</div><div class="detail-item-value">${m.incidents.length} incidents · ${m.openCapas} open CAPAs</div></div>
        <div><div class="detail-item-label">Audit Events Referenced</div><div class="detail-item-value">${m.auditLogs.length} platform events</div></div>
      `;
    }

    C.showModal({
      title: `Regulatory Report Preview — ${r.id}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">Report Summary</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">Facility Information</div><div class="detail-item-value">${C.esc(fac.name)} (${C.esc(fac.branch)})</div></div>
            <div><div class="detail-item-label">Regulatory Authority</div><div class="detail-item-value semibold">${C.esc(r.authority)}</div></div>
            <div><div class="detail-item-label">Report Title &amp; Type</div><div class="detail-item-value">${C.esc(r.name)} (${C.esc(rt)})</div></div>
            <div><div class="detail-item-label">Reporting Period &amp; Dept</div><div class="detail-item-value">${C.esc(r.periodLabel)} · ${C.esc(r.department || 'All Departments')}</div></div>
            <div><div class="detail-item-label">Generated By &amp; Date</div><div class="detail-item-value">${C.esc(r.generatedBy || state.officer.name)} · ${C.esc(r.generatedDate || S.todayStr())}</div></div>
            <div><div class="detail-item-label">Status</div><div class="detail-item-value">${C.renderBadge(r.status)}</div></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Compiled Compliance Records &amp; Statistics (Authorized Source Data)</div>
          <div class="detail-grid">
            ${statsHtml}
            <div><div class="detail-item-label">Supporting Audit References</div><div class="detail-item-value text-mono">${C.esc((r.auditRefs || []).join(', ') || 'None')}</div></div>
            <div><div class="detail-item-label">Additional Notes</div><div class="detail-item-value">${C.esc(r.notes || 'None')}</div></div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="RegulatoryPage.downloadReport('${r.id}')">Download (${C.esc(r.format || 'PDF')})</button>
        ${(r.status === 'Draft' || r.status === 'Generated') ? `<button type="button" class="btn btn-secondary" id="reg-mark-ready">Mark Ready for Submission</button>` : ''}
        ${r.status === 'Ready for Submission' ? `<button type="button" class="btn btn-primary" id="reg-submit-rec">Submit Report (Simulated)</button>` : ''}
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
      `,
      onOpen: mod => {
        const readyBtn = mod.querySelector('#reg-mark-ready');
        if (readyBtn) {
          readyBtn.onclick = () => {
            C.closeModal();
            markReady(r.id);
          };
        }
        const subBtn = mod.querySelector('#reg-submit-rec');
        if (subBtn) {
          subBtn.onclick = () => {
            C.closeModal();
            openSubmitModal(r.id);
          };
        }
      }
    });
  }

  function markReady(reportId) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const state = S.getState();
    const r = (state.regulatoryReports || []).find(x => x.id === reportId);
    if (!r) return;
    r.status = 'Ready for Submission';
    const dl = (state.regulatoryDeadlines || []).find(d => d.reportId === r.id);
    if (dl) dl.status = 'Ready for Submission';
    S.logActivity('Marked Regulatory Report Ready for Submission', r.id, 'Ready for Submission');
    S.save();
    C.showToast(`${r.id} is now Ready for Submission.`, 'success');
    const c = document.getElementById('page-content');
    if (c) render(c);
  }

  function openSubmitModal(reportId) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const state = S.getState();
    const r = (state.regulatoryReports || []).find(x => x.id === reportId);
    if (!r) return;

    C.showModal({
      title: `Confirm Simulated Regulatory Submission — ${r.id}`,
      size: 'sm',
      bodyHtml: `
        <div style="background:var(--warning-bg); color:var(--warning-text); padding:8px 10px; border-radius:6px; font-size:12px; margin-bottom:12px;">
          <strong>Simulation Notice:</strong> Frontend demonstration only. No external authority transmission occurs.
        </div>
        <p style="font-size:12.5px; margin-bottom:10px;"><strong>Report:</strong> ${C.esc(r.name)}<br/><strong>Authority:</strong> ${C.esc(r.authority)}</p>
        <div class="form-group">
          <label class="form-label">Demonstration Submission Reference <span class="required">*</span></label>
          <input type="text" class="form-control text-mono" id="sub-ref" value="SIM-REG-${Date.now().toString().slice(-5)}" required />
        </div>
        <div class="form-group">
          <label class="form-label">Submission Method</label>
          <input type="text" class="form-control" id="sub-method" value="Simulated Regulatory Gateway" />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="sub-confirm">Confirm Simulated Submission</button>
      `,
      onOpen: sm => {
        sm.querySelector('#sub-confirm').onclick = () => {
          const ref = sm.querySelector('#sub-ref').value.trim();
          if (!ref) { C.showToast('Submission reference is required.', 'error'); return; }
          r.status = 'Submitted';
          state.regulatorySubmissions.unshift({
            id: `SUB-2026-${String(state.regulatorySubmissions.length + 1).padStart(3, '0')}`,
            reportId: r.id,
            reportName: r.name,
            authority: r.authority,
            facilityId: r.facilityId,
            submissionDate: S.todayStr(),
            method: sm.querySelector('#sub-method').value,
            reference: ref,
            submittedBy: `${state.officer.name} (${state.officer.medoraId})`,
            status: 'Simulated — Submitted',
            receipt: 'Simulated_Receipt.pdf',
            notes: 'Simulated submission recorded in demonstration store.'
          });
          const dl = (state.regulatoryDeadlines || []).find(d => d.reportId === r.id);
          if (dl) dl.status = 'Submitted';
          S.logActivity('Recorded Simulated Regulatory Submission', r.id, 'Submitted');
          S.save();
          C.closeModal();
          C.showToast(`${r.id} submitted (Simulated) and added to Submission History.`, 'success');
          window.MedoraApp.renderShell();
        };
      }
    });
  }

  function downloadReport(reportId) {
    const C = window.MedoraComponents;
    const state = window.MedoraStore.getState();
    const r = (state.regulatoryReports || []).find(x => x.id === reportId);
    if (!r) return;
    const m = compileReportMetrics(r);
    if ((r.format || '').includes('CSV')) {
      C.exportCSV(`${r.id}.csv`,
        ['Report ID', 'Title', 'Type', 'Authority', 'Period', 'Incidents', 'Open CAPAs', 'Closed CAPAs', 'Fraud Flags', 'Status'],
        [[r.id, r.name, r.reportType || '', r.authority, r.periodLabel, m.incidents.length, m.openCapas, m.closedCapas, m.fraudFlags.length, r.status]]
      );
    } else {
      C.printOrDownloadPDF(`${r.id} — ${r.name}`, `<p><strong>Authority:</strong> ${C.esc(r.authority)}</p><p><strong>Period:</strong> ${C.esc(r.periodLabel)}</p><p><strong>Incidents:</strong> ${m.incidents.length} | <strong>Open CAPAs:</strong> ${m.openCapas} | <strong>Closed CAPAs:</strong> ${m.closedCapas}</p><p><strong>Notes:</strong> ${C.esc(r.notes || '')}</p>`);
    }
  }

  return {
    render,
    openReportPreview,
    openEditDraftModal,
    openGenerateFromDeadline,
    markReady,
    openSubmitModal,
    downloadReport
  };
})();
