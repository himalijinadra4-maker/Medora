/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — SOP MANAGEMENT (CQO-P1-005)
 * Officer publishes SOPs and tracks acknowledgments; cannot acknowledge on behalf of staff.
 */
window.SopsPage = (function() {
  'use strict';

  let currentTab = 'library'; // 'library' | 'acknowledgments' | 'history'
  let search = '';
  let deptFilter = 'all';
  let statusFilter = 'all';

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.tab) currentTab = params.tab;
    if (params.openModal === 'publish-sop') {
      setTimeout(() => openPublishSopModal(container), 0);
    }

    const q = search.trim().toLowerCase();
    const sops = state.sops.filter(s => {
      if (s.facilityId !== facility.id) return false;
      if (deptFilter !== 'all' && !s.departments.includes(deptFilter)) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q && !`${s.id} ${s.title} ${s.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const acks = state.sopAcknowledgments.filter(a => {
      if (a.facilityId !== facility.id) return false;
      if (q && !`${a.sopId} ${a.sopTitle} ${a.staffName} ${a.department}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>SOP Management</h1>
          <div class="text-sub" style="margin-top:4px;">
            Publish Standard Operating Procedures and monitor version-specific staff acknowledgments. Staff acknowledge SOPs in their own portals.
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" id="btn-new-sop">${I.get('plus')} Create / Publish SOP</button>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'library' ? 'active' : ''}" data-tab="library">SOP Library</button>
        <button type="button" class="tab-item ${currentTab === 'acknowledgments' ? 'active' : ''}" data-tab="acknowledgments">Staff Acknowledgments (${acks.filter(a => a.status === 'Pending').length} Pending)</button>
        <button type="button" class="tab-item ${currentTab === 'history' ? 'active' : ''}" data-tab="history">Version History</button>
      </div>

      <div class="filter-bar">
        <div class="filter-search-wrap">
          <span class="filter-search-icon">${I.get('search')}</span>
          <input type="text" id="sop-search" placeholder="Search SOP ID, title, or staff..." value="${C.esc(search)}" />
        </div>
        ${currentTab === 'library' ? `
          <select class="filter-control" id="sop-dept">
            <option value="all">All Departments</option>
            ${facility.departments.map(d => `<option value="${d}" ${deptFilter === d ? 'selected' : ''}>${d}</option>`).join('')}
          </select>
          <select class="filter-control" id="sop-status">
            <option value="all">All Statuses</option>
            <option value="Published" ${statusFilter === 'Published' ? 'selected' : ''}>Published</option>
            <option value="Draft" ${statusFilter === 'Draft' ? 'selected' : ''}>Draft</option>
          </select>
        ` : ''}
        <button type="button" class="btn btn-secondary btn-sm" id="sop-clear">Clear Filters</button>
      </div>

      ${currentTab === 'library' ? renderLibrary(sops, state) :
        currentTab === 'acknowledgments' ? renderAcknowledgments(acks) :
        renderVersionHistory(sops)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });
    container.querySelector('#sop-search').oninput = e => { search = e.target.value; render(container); };
    const ds = container.querySelector('#sop-dept'); if (ds) ds.onchange = e => { deptFilter = e.target.value; render(container); };
    const ss = container.querySelector('#sop-status'); if (ss) ss.onchange = e => { statusFilter = e.target.value; render(container); };
    container.querySelector('#sop-clear').onclick = () => { search = ''; deptFilter = 'all'; statusFilter = 'all'; render(container); };
    container.querySelector('#btn-new-sop').onclick = () => openPublishSopModal(container);
  }

  function renderLibrary(sops, state) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${sops.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>SOP ID</th>
                <th>SOP Title</th>
                <th>Applicable Department(s)</th>
                <th>Version</th>
                <th>Published</th>
                <th>Review Due</th>
                <th>Ack Progress</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${sops.map(s => {
                const rel = state.sopAcknowledgments.filter(a => a.sopId === s.id && a.version === s.version);
                const done = rel.filter(a => a.status === 'Acknowledged').length;
                return `
                  <tr>
                    <td class="text-mono semibold">${C.esc(s.id)}</td>
                    <td class="semibold">${C.esc(s.title)}</td>
                    <td>${C.esc(s.departments.join(', '))}</td>
                    <td class="text-mono">${C.esc(s.version)}</td>
                    <td>${C.esc(s.publishedDate || '—')}</td>
                    <td>${C.esc(s.reviewDueDate)}</td>
                    <td>${rel.length ? `${done}/${rel.length} (${Math.round((done / rel.length) * 100)}%)` : '—'}</td>
                    <td>${C.renderBadge(s.status)}</td>
                    <td>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="SopsPage.openSopDetails('${s.id}')">View Details</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No SOPs match your filters.')}
      </div>
    `;
  }

  function renderAcknowledgments(acks) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${acks.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Staff Name</th>
                <th>Staff ID</th>
                <th>Department</th>
                <th>SOP Title</th>
                <th>Required Version</th>
                <th>Status</th>
                <th>Acknowledged Date</th>
                <th>Due Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${acks.map(a => `
                <tr>
                  <td class="semibold">${C.esc(a.staffName)}</td>
                  <td class="text-mono">${C.esc(a.staffId)}</td>
                  <td>${C.esc(a.department)}</td>
                  <td>${C.esc(a.sopTitle)}</td>
                  <td class="text-mono">${C.esc(a.version)}</td>
                  <td>${C.renderBadge(a.status)}</td>
                  <td>${C.esc(a.acknowledgedDate || '—')}</td>
                  <td>${C.esc(a.dueDate)}</td>
                  <td>
                    ${a.status === 'Pending'
                      ? `<button type="button" class="btn btn-secondary btn-sm" onclick="SopsPage.sendReminder('${a.id}')">Send Reminder</button>`
                      : `<span class="text-sub">Completed</span>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No acknowledgment records found.')}
      </div>
    `;
  }

  function renderVersionHistory(sops) {
    const C = window.MedoraComponents;
    const rows = [];
    sops.forEach(s => {
      (s.versions || []).forEach(v => {
        rows.push({ sopId: s.id, title: s.title, ...v });
      });
    });
    return `
      <div class="table-wrap">
        <table class="medora-table">
          <thead>
            <tr><th>SOP ID</th><th>SOP Title</th><th>Version</th><th>Published Date</th><th>Author</th><th>Revision Summary</th></tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td class="text-mono">${C.esc(r.sopId)}</td>
                <td class="semibold">${C.esc(r.title)}</td>
                <td class="text-mono">${C.esc(r.version)}</td>
                <td>${C.esc(r.publishedDate)}</td>
                <td>${C.esc(r.author)}</td>
                <td>${C.esc(r.summary)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function openSopDetails(sopId) {
    const C = window.MedoraComponents;
    const sop = window.MedoraStore.getState().sops.find(s => s.id === sopId);
    if (!sop) return;
    C.showModal({
      title: `${sop.id} — ${sop.title}`,
      size: 'lg',
      bodyHtml: `
        <div class="detail-section">
          <div class="detail-section-title">SOP Metadata</div>
          <div class="detail-grid">
            <div><div class="detail-item-label">Current Version</div><div class="detail-item-value text-mono">${C.esc(sop.version)}</div></div>
            <div><div class="detail-item-label">Status</div><div class="detail-item-value">${C.renderBadge(sop.status)}</div></div>
            <div><div class="detail-item-label">Effective Date</div><div class="detail-item-value">${C.esc(sop.effectiveDate)}</div></div>
            <div><div class="detail-item-label">Next Review Due</div><div class="detail-item-value">${C.esc(sop.reviewDueDate)}</div></div>
            <div><div class="detail-item-label">Applicable Departments</div><div class="detail-item-value">${C.esc(sop.departments.join(', '))}</div></div>
            <div><div class="detail-item-label">Applicable Roles</div><div class="detail-item-value">${C.esc(sop.roles.join(', '))}</div></div>
          </div>
        </div>
        <div class="detail-section">
          <div class="detail-section-title">Procedure Summary</div>
          <p>${C.esc(sop.description)}</p>
          <p class="text-sub" style="margin-top:8px;"><strong>Revision Note:</strong> ${C.esc(sop.revisionSummary)}</p>
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openPublishSopModal(container) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const fac = S.getActiveFacility();
    C.showModal({
      title: 'Create / Publish SOP',
      size: 'lg',
      bodyHtml: `
        <form id="form-sop">
          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">SOP Title <span class="required">*</span></label>
              <input type="text" class="form-control" id="sop-title" required />
            </div>
            <div class="form-group">
              <label class="form-label">SOP Category <span class="required">*</span></label>
              <select class="form-control" id="sop-cat">
                <option value="Patient Safety">Patient Safety</option>
                <option value="Medication Safety">Medication Safety</option>
                <option value="Laboratory Quality">Laboratory Quality</option>
                <option value="Clinical Operations">Clinical Operations</option>
                <option value="Data Privacy">Data Privacy</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Version Number <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="sop-ver" value="v1.0" required />
            </div>
            <div class="form-group">
              <label class="form-label">Applicable Department <span class="required">*</span></label>
              <select class="form-control" id="sop-dept-sel">
                ${fac.departments.map(d => `<option value="${d}">${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Effective Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sop-eff" value="${S.todayStr()}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Acknowledgment Due Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="sop-ack-due" value="${S.todayStr()}" required />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">SOP Description <span class="required">*</span></label>
            <textarea class="form-control" id="sop-desc" required></textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Revision Summary</label>
            <input type="text" class="form-control" id="sop-rev" placeholder="Key changes in this version" />
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-secondary" id="sop-save-draft">Save Draft</button>
        <button type="button" class="btn btn-primary" id="sop-publish">Publish SOP</button>
      `,
      onOpen: m => {
        const gather = () => ({
          title: m.querySelector('#sop-title').value.trim(),
          category: m.querySelector('#sop-cat').value,
          facilityId: fac.id,
          departments: [m.querySelector('#sop-dept-sel').value],
          roles: ['Doctor', 'Nurse', 'Pharmacist', 'Laboratory Technician', 'Reception Staff'],
          version: m.querySelector('#sop-ver').value.trim(),
          effectiveDate: m.querySelector('#sop-eff').value,
          reviewDueDate: '2027-12-09',
          ackRequired: true,
          ackDueDate: m.querySelector('#sop-ack-due').value,
          description: m.querySelector('#sop-desc').value.trim(),
          revisionSummary: m.querySelector('#sop-rev').value.trim()
        });

        m.querySelector('#sop-save-draft').onclick = () => {
          const d = gather();
          if (!d.title || !d.description) { C.showToast('Title and description are required.', 'error'); return; }
          const sop = S.publishSop(d, true);
          C.closeModal();
          C.showToast(`${sop.id} saved as Draft.`, 'info');
          if (container) render(container);
        };

        m.querySelector('#sop-publish').onclick = () => {
          const d = gather();
          if (!d.title || !d.description || !d.version) { C.showToast('Title, version, and description are required.', 'error'); return; }
          if (!confirm(`Publish ${d.title} (${d.version}) and dispatch acknowledgment requirements to staff?`)) return;
          const sop = S.publishSop(d, false);
          C.closeModal();
          C.showToast(`${sop.id} (${sop.version}) published.`, 'success');
          if (container) render(container);
        };
      }
    });
  }

  function sendReminder(ackId) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const ack = S.getState().sopAcknowledgments.find(a => a.id === ackId);
    if (!ack) return;
    S.logActivity('Sent SOP Acknowledgment Reminder', `${ack.sopId} -> ${ack.staffName}`, 'Success');
    S.save();
    C.showToast(`Reminder dispatched to ${ack.staffName} (${ack.sopId} ${ack.version}).`, 'info');
  }

  return { render, openSopDetails, sendReminder };
})();
