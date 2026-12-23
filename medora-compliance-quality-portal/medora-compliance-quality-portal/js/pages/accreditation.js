/**
 * MEDORA COMPLIANCE & QUALITY OFFICER PORTAL — ACCREDITATION MANAGEMENT (CQO-P1-006)
 * Ghana Health Service (Facility) & ISO 15189 (Laboratory) configurable demonstration dossiers.
 */
window.AccreditationPage = (function() {
  'use strict';

  let currentTab = 'facility'; // 'facility' | 'lab' | 'documents' | 'renewals'
  let detailId = null;

  function render(container, params = {}) {
    const S = window.MedoraStore;
    const C = window.MedoraComponents;
    const I = window.MedoraIcons;
    const state = S.getState();
    const facility = S.getActiveFacility();

    if (params.highlightId) detailId = params.highlightId;
    if (detailId) {
      const acc = state.accreditations.find(a => a.id === detailId);
      if (acc) { renderDetail(container, acc); return; }
      detailId = null;
    }

    const facAcc = state.accreditations.filter(a => a.facilityId === facility.id && a.category === 'Facility Accreditation');
    const labAcc = state.accreditations.filter(a => a.facilityId === facility.id && a.category === 'Laboratory Accreditation');
    const docs = state.accreditationDocs.filter(d => d.facilityId === facility.id);
    const renewals = state.accreditations.filter(a => a.facilityId === facility.id);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Accreditation Management</h1>
          <div class="text-sub" style="margin-top:4px;">
            Track Ghana Health Service facility accreditation and ISO 15189 laboratory accreditation dossiers (demonstration configurations).
          </div>
        </div>
        <div class="page-header-actions">
          <button type="button" class="btn btn-primary" id="btn-add-acc">${I.get('plus')} Add Accreditation Record</button>
        </div>
      </div>

      <div class="tab-nav">
        <button type="button" class="tab-item ${currentTab === 'facility' ? 'active' : ''}" data-tab="facility">Facility Accreditation</button>
        <button type="button" class="tab-item ${currentTab === 'lab' ? 'active' : ''}" data-tab="lab">Laboratory Accreditation</button>
        <button type="button" class="tab-item ${currentTab === 'documents' ? 'active' : ''}" data-tab="documents">Accreditation Documents</button>
        <button type="button" class="tab-item ${currentTab === 'renewals' ? 'active' : ''}" data-tab="renewals">Renewal Tracking</button>
      </div>

      ${currentTab === 'documents' ? renderDocsTable(docs) :
        currentTab === 'renewals' ? renderRenewalsTable(renewals) :
        renderAccTable(currentTab === 'lab' ? labAcc : facAcc)}
    `;

    container.querySelectorAll('.tab-item').forEach(b => { b.onclick = () => { currentTab = b.dataset.tab; render(container); }; });
    container.querySelector('#btn-add-acc').onclick = () => openAddAccModal(container);
  }

  function renderAccTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${list.length ? `
          <table class="medora-table">
            <thead>
              <tr>
                <th>Accreditation ID</th>
                <th>Facility / Laboratory</th>
                <th>Authority</th>
                <th>Standard</th>
                <th>Completed</th>
                <th>Expiry / Renewal</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${list.map(a => {
                const done = a.checklist.filter(c => c.reviewStatus === 'Verified').length;
                return `
                  <tr>
                    <td class="text-mono semibold">${C.esc(a.id)}</td>
                    <td class="semibold">${C.esc(a.targetName)}</td>
                    <td>${C.esc(a.authority)}</td>
                    <td>${C.esc(a.standard)}</td>
                    <td>${done} / ${a.checklist.length}</td>
                    <td>${C.esc(a.renewalDueDate)}</td>
                    <td>${C.renderBadge(a.status)}</td>
                    <td><button type="button" class="btn btn-secondary btn-sm" onclick="AccreditationPage.openDetail('${a.id}')">View Dossier</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No accreditation records found for this facility.')}
      </div>
    `;
  }

  function renderDocsTable(docs) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        ${docs.length ? `
          <table class="medora-table">
            <thead>
              <tr><th>Document Name</th><th>Category</th><th>Related Accreditation</th><th>Uploaded By</th><th>Upload Date</th><th>Expiry Date</th><th>Verification</th></tr>
            </thead>
            <tbody>
              ${docs.map(d => `
                <tr>
                  <td class="semibold text-mono">${C.esc(d.name)}</td>
                  <td>${C.esc(d.category)}</td>
                  <td class="text-mono">${C.esc(d.accreditationId)}</td>
                  <td>${C.esc(d.uploadedBy)}</td>
                  <td>${C.esc(d.uploadDate)}</td>
                  <td>${C.esc(d.expiryDate)}</td>
                  <td>${C.renderBadge(d.verificationStatus)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : C.renderEmptyState('No accreditation documents uploaded yet.')}
      </div>
    `;
  }

  function renderRenewalsTable(list) {
    const C = window.MedoraComponents;
    return `
      <div class="table-wrap">
        <table class="medora-table">
          <thead>
            <tr><th>Accreditation ID</th><th>Target</th><th>Authority</th><th>Renewal Due Date</th><th>Expiry Date</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            ${list.map(a => `
              <tr>
                <td class="text-mono">${C.esc(a.id)}</td>
                <td class="semibold">${C.esc(a.targetName)}</td>
                <td>${C.esc(a.authority)}</td>
                <td>${C.esc(a.renewalDueDate)}</td>
                <td>${C.esc(a.expiryDate)}</td>
                <td>${C.renderBadge(a.status)}</td>
                <td><button type="button" class="btn btn-secondary btn-sm" onclick="MedoraComponents.showToast('Renewal reminder sent to ${C.esc(a.responsibleStaff)}','info')">Send Follow-Up</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderDetail(container, acc) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    container.innerHTML = `
      <div class="page-header">
        <div>
          <button type="button" class="btn btn-secondary btn-sm" id="acc-back" style="margin-bottom:8px;">← Back to Accreditation</button>
          <h1>${C.esc(acc.id)} — ${C.esc(acc.targetName)}</h1>
          <div class="text-sub">${C.esc(acc.authority)} · ${C.esc(acc.standard)} · ${C.renderBadge(acc.status)}</div>
        </div>
      </div>

      <div class="detail-section">
        <div class="detail-section-title">Accreditation Dossier Overview</div>
        <div class="detail-grid">
          <div><div class="detail-item-label">Accreditation Reference No.</div><div class="detail-item-value text-mono">${C.esc(acc.certificateNo)}</div></div>
          <div><div class="detail-item-label">Accreditation Status</div><div class="detail-item-value">${C.renderBadge(acc.status)}</div></div>
          <div><div class="detail-item-label">Responsible Lead</div><div class="detail-item-value">${C.esc(acc.responsibleStaff)}</div></div>
          <div><div class="detail-item-label">Issue / Accreditation Date</div><div class="detail-item-value">${C.esc(acc.issueDate || 'Pending')}</div></div>
          <div><div class="detail-item-label">Renewal Due / Expiry</div><div class="detail-item-value">${C.esc(acc.renewalDueDate)} / ${C.esc(acc.expiryDate)}</div></div>
          <div><div class="detail-item-label">Notes</div><div class="detail-item-value">${C.esc(acc.notes || 'None')}</div></div>
        </div>
      </div>

      <div class="card" style="margin-bottom:18px;">
        <div class="card-header"><div class="card-title">Requirement Checklist</div></div>
        <div class="table-wrap" style="border:none;">
          <table class="medora-table">
            <thead>
              <tr><th>Ref</th><th>Requirement Name</th><th>Department</th><th>Evidence</th><th>Review Status</th><th>Last Updated</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${acc.checklist.map((item, idx) => `
                <tr>
                  <td class="text-mono">${C.esc(item.ref)}</td>
                  <td class="semibold">${C.esc(item.name)}</td>
                  <td>${C.esc(item.department)}</td>
                  <td>${C.renderBadge(item.evidenceStatus)}</td>
                  <td>${C.renderBadge(item.reviewStatus)}</td>
                  <td>${C.esc(item.lastUpdated)}</td>
                  <td style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm btn-upload-ev" data-idx="${idx}">Upload Doc</button>
                    ${item.evidenceStatus === 'Missing'
                      ? `<button type="button" class="btn btn-secondary btn-sm btn-req-ev" data-idx="${idx}">Request Evidence</button>`
                      : `<button type="button" class="btn btn-secondary btn-sm btn-ver-ev" data-idx="${idx}">Record Review</button>`}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector('#acc-back').onclick = () => { detailId = null; render(container); };
    container.querySelectorAll('.btn-upload-ev').forEach(btn => {
      btn.onclick = () => {
        const item = acc.checklist[Number(btn.dataset.idx)];
        C.showModal({
          title: `Upload Supporting Document — ${item.ref}`,
          size: 'sm',
          bodyHtml: `
            <div class="form-group">
              <label class="form-label">Document File Name <span class="required">*</span></label>
              <input type="text" class="form-control" id="ev-doc-name" value="${C.esc(item.docName || `${item.ref}_Evidence.pdf`)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Document Category</label>
              <select class="form-control" id="ev-doc-cat">
                <option value="Audit Report">Audit Report</option>
                <option value="Certificate / Inspection">Certificate / Inspection</option>
                <option value="Proficiency Testing">Proficiency Testing</option>
                <option value="Equipment Maintenance">Equipment Maintenance</option>
              </select>
            </div>
          `,
          footerHtml: `
            <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="ev-doc-save">Upload Document</button>
          `,
          onOpen: m => {
            m.querySelector('#ev-doc-save').onclick = () => {
              const docName = m.querySelector('#ev-doc-name').value.trim();
              if (!docName) { C.showToast('Document name is required.', 'error'); return; }
              item.docName = docName;
              item.evidenceStatus = 'Uploaded';
              item.reviewStatus = 'Under Review';
              item.lastUpdated = S.todayStr();
              S.getState().accreditationDocs.unshift({
                id: `DOC-ACC-${Date.now().toString().slice(-4)}`,
                name: docName,
                category: m.querySelector('#ev-doc-cat').value,
                accreditationId: acc.id,
                facilityId: acc.facilityId,
                uploadedBy: S.getState().officer.name,
                uploadDate: S.todayStr(),
                expiryDate: acc.expiryDate,
                verificationStatus: 'Under Review'
              });
              acc.history.push(`${S.todayStr()} — Uploaded ${docName} for ${item.ref}`);
              S.logActivity('Uploaded Accreditation Document', `${acc.id} / ${docName}`, 'Success');
              S.save();
              C.closeModal();
              C.showToast('Supporting document uploaded. Official accreditation status requires verified review.', 'success');
              renderDetail(container, acc);
            };
          }
        });
      };
    });
    container.querySelectorAll('.btn-req-ev').forEach(btn => {
      btn.onclick = () => {
        const item = acc.checklist[Number(btn.dataset.idx)];
        acc.history.push(`${S.todayStr()} — Requested missing evidence (${item.ref}) from ${item.department}`);
        S.logActivity('Requested Accreditation Evidence', `${acc.id} / ${item.ref}`, 'Success');
        S.save();
        C.showToast(`Missing evidence request sent to ${item.department} department.`, 'info');
        renderDetail(container, acc);
      };
    });
    container.querySelectorAll('.btn-ver-ev').forEach(btn => {
      btn.onclick = () => {
        const item = acc.checklist[Number(btn.dataset.idx)];
        item.reviewStatus = 'Verified';
        item.lastUpdated = S.todayStr();
        acc.history.push(`${S.todayStr()} — Verified ${item.ref} evidence`);
        S.logActivity('Verified Accreditation Evidence', `${acc.id} / ${item.ref}`, 'Verified');
        S.save();
        C.showToast(`${item.ref} evidence marked Verified. Official accreditation status requires external authority confirmation.`, 'success');
        renderDetail(container, acc);
      };
    });
  }

  function openAddAccModal(container) {
    const C = window.MedoraComponents;
    const S = window.MedoraStore;
    const fac = S.getActiveFacility();
    const STANDARDS_BY_CAT = {
      'Facility Accreditation': [
        'GHS Hospital Quality & Safety Framework (Demo Config)',
        'GHS Acute Care Facility Standard (Demo Config)',
        'GHS Primary Care Quality Standard (Demo Config)'
      ],
      'Laboratory Accreditation': [
        'ISO 15189 Medical Laboratories (Demo Config)',
        'GHS Clinical Laboratory Standard (Demo Config)'
      ]
    };
    const AUTH_BY_CAT = {
      'Facility Accreditation': 'Ghana Health Service (GHS)',
      'Laboratory Accreditation': 'National Accreditation Body / ISO Assessor'
    };

    C.showModal({
      title: 'Add Accreditation Record',
      size: 'lg',
      bodyHtml: `
        <div class="form-group">
          <label class="form-label">Target Facility / Laboratory <span class="required">*</span></label>
          <input type="text" class="form-control" id="acc-target" value="${C.esc(fac.name)}" required />
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Category <span class="required">*</span></label>
            <select class="form-control" id="acc-cat">
              <option value="Facility Accreditation">Facility Accreditation</option>
              <option value="Laboratory Accreditation">Laboratory Accreditation</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Accreditation Authority <span class="required">*</span></label>
            <input type="text" class="form-control" id="acc-auth" value="${AUTH_BY_CAT['Facility Accreditation']}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Standard <span class="required">*</span></label>
            <select class="form-control" id="acc-std">
              ${STANDARDS_BY_CAT['Facility Accreditation'].map(s => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Accreditation Reference Number <span class="required">*</span></label>
            <input type="text" class="form-control text-mono" id="acc-ref" placeholder="e.g. GHS-FAC-2026-019" required />
          </div>
          <div class="form-group">
            <label class="form-label">Issue / Accreditation Date</label>
            <input type="date" class="form-control" id="acc-issue" value="${S.todayStr()}" />
          </div>
          <div class="form-group">
            <label class="form-label">Renewal Due Date <span class="required">*</span></label>
            <input type="date" class="form-control" id="acc-due" value="2027-06-30" required />
          </div>
          <div class="form-group">
            <label class="form-label">Initial Dossier Status</label>
            <select class="form-control" id="acc-status">
              <option value="Under Review">Under Review</option>
              <option value="Pending Evidence">Pending Evidence</option>
              <option value="Renewal Due Soon">Renewal Due Soon</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Supporting Document (Optional)</label>
            <input type="text" class="form-control" id="acc-doc" placeholder="e.g. Dossier_Submission.pdf" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Optional Notes</label>
          <textarea class="form-control" id="acc-notes" placeholder="Dossier scope or verification notes..."></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="acc-save">Save Record</button>
      `,
      onOpen: m => {
        const catSel = m.querySelector('#acc-cat');
        const stdSel = m.querySelector('#acc-std');
        const authInp = m.querySelector('#acc-auth');
        catSel.onchange = () => {
          const cat = catSel.value;
          stdSel.innerHTML = (STANDARDS_BY_CAT[cat] || []).map(s => `<option value="${s}">${s}</option>`).join('');
          authInp.value = AUTH_BY_CAT[cat] || '';
        };

        m.querySelector('#acc-save').onclick = () => {
          const target = m.querySelector('#acc-target').value.trim();
          const std = stdSel.value;
          const refNo = m.querySelector('#acc-ref').value.trim();
          if (!target || !std || !refNo) { C.showToast('Target, Standard, and Reference Number are required.', 'error'); return; }
          const s = S.getState();
          const id = `ACC-2026-${String(s.accreditations.length + 1).padStart(3, '0')}`;
          const docName = m.querySelector('#acc-doc').value.trim();
          const issueDate = m.querySelector('#acc-issue').value || S.todayStr();
          const dueDate = m.querySelector('#acc-due').value;
          s.accreditations.unshift({
            id,
            facilityId: fac.id,
            targetName: target,
            category: catSel.value,
            authority: authInp.value.trim(),
            standard: std,
            certificateNo: refNo,
            issueDate,
            expiryDate: dueDate,
            renewalDueDate: dueDate,
            responsibleStaff: s.officer.name,
            status: m.querySelector('#acc-status').value,
            notes: m.querySelector('#acc-notes').value.trim(),
            checklist: [{
              ref: 'REQ-01',
              name: 'Initial Dossier Submission',
              department: 'Quality & Compliance',
              evidenceStatus: docName ? 'Uploaded' : 'Missing',
              reviewStatus: docName ? 'Under Review' : 'Pending Evidence',
              lastUpdated: S.todayStr(),
              docName
            }],
            history: [`${S.todayStr()} — Dossier created (not auto-approved)`]
          });
          if (docName) {
            s.accreditationDocs.unshift({
              id: `DOC-ACC-${Date.now().toString().slice(-4)}`,
              name: docName,
              category: 'Certificate / Inspection',
              accreditationId: id,
              facilityId: fac.id,
              uploadedBy: s.officer.name,
              uploadDate: S.todayStr(),
              expiryDate: dueDate,
              verificationStatus: 'Under Review'
            });
          }
          S.logActivity('Added Accreditation Record', id, 'Success');
          S.save();
          C.closeModal();
          C.showToast(`${id} saved as ${m.querySelector('#acc-status').value}.`, 'success');
          render(container);
        };
      }
    });
  }

  function openDetail(id) {
    detailId = id;
    const container = document.getElementById('page-content');
    if (container) render(container);
  }

  return { render, openDetail };
})();
