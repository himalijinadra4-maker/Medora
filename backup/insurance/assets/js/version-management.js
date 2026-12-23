/**
 * Medora Insurance Claims Portal - INS-P1-021 Claim Resubmission & Version Management
 * Centralized claim version history, snapshot preservation, version comparison,
 * document version history, and resubmission tracking.
 */
window.VersionManager = (function () {
  'use strict';

  function getBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('validated') || s.includes('passed') || s.includes('approved') || s.includes('paid')) return 'cl-approved';
    if (s.includes('resubmitted') || s.includes('submitted')) return 'cl-submitted';
    if (s.includes('awaiting') || s.includes('pending')) return 'cl-processing';
    if (s.includes('fail') || s.includes('reject')) return 'cl-rejected';
    return 'cl-not-submitted';
  }

  function ensureVersions(claim) {
    if (!claim) return [];
    if (Array.isArray(claim.claimVersions) && claim.claimVersions.length > 0 && claim.claimVersions[0].versionId) {
      return claim.claimVersions;
    }

    const baseAmount = Number(claim.proposedClaimAmount || claim.insuranceClaimAmount || 0);
    const vNum = Number(claim.claimVersion || 1);
    const existing = Array.isArray(claim.claimVersions) ? claim.claimVersions : [];

    if (existing.length > 0) {
      claim.claimVersions = existing.map((v, idx) => {
        const num = v.version || v.versionNumber || (idx + 1);
        return {
          versionNumber: num,
          version: num,
          versionId: v.versionId || `${claim.claimId}-V${num}`,
          previousVersionId: num > 1 ? `${claim.claimId}-V${num - 1}` : null,
          label: v.label || (num === 1 ? 'Original Claim' : 'Corrected Version'),
          correctionReason: v.correctionReason || v.label || (num === 1 ? 'Initial Submission' : 'Correction'),
          correctionReference: v.correctionReference || (num > 1 ? `CORR-${claim.claimId}-${num}` : '—'),
          createdDate: v.date || claim.generatedDateTime || claim.createdAt || Utils.getRelativeDateISO(0),
          createdBy: v.createdBy || claim.createdBy || 'Insurance Officer',
          claimAmount: Number(v.amount ?? baseAmount),
          validationStatus: v.validationStatus || (num === vNum ? (claim.validationStatus || 'Awaiting Validation') : 'Passed'),
          validationReference: v.validationReference || claim.latestValidationId || `VAL-${claim.claimId}-V${num}`,
          submissionStatus: v.submissionStatus || (num === 1 && claim.submissionId ? 'Submitted' : (num === vNum ? (claim.submissionStatus || 'Not Submitted') : 'Submitted')),
          submissionReference: v.submissionReference || (num === 1 ? (claim.submissionId || '—') : `RESUB-${claim.claimId}-V${num}`),
          insurerDecision: v.insurerResponse || v.insurerDecision || (num === 1 ? (claim.insurerProcessingStatus || 'Pending') : (claim.insurerProcessingStatus || 'Pending')),
          versionStatus: v.status || v.versionStatus || (num < vNum ? 'Superseded' : (num === 1 ? 'Original' : 'Resubmitted')),
          includedLineIds: v.includedLineIds || (claim.billingLineIds || []),
          documentReferences: v.documentReferences || (claim.requiredDocuments || []).map((d, di) => ({
            docName: typeof d === 'string' ? d : (d.name || `Document ${di + 1}`),
            docRef: `DOC-${claim.claimId}-${num}-${di + 1}`,
            docVersion: `v${num}.0`,
            addedDate: v.date || claim.createdAt || Utils.getRelativeDateISO(0),
            addedBy: v.createdBy || 'Insurance Officer',
            changeReason: num === 1 ? 'Original Claim Attachment' : 'Updated for Correction',
            changeType: num === 1 ? 'Added Document' : 'Unchanged Document',
            applicableVersion: `v${num}`
          })),
          snapshot: v.snapshot || {
            patientId: claim.patientId,
            patientName: claim.patientName,
            policyId: claim.policyId,
            insuranceProvider: claim.insuranceProvider,
            diagnosisCodes: claim.diagnosisCodes || ['ICD-10 Primary'],
            procedureCodes: claim.procedureCodes || ['CPT-Standard'],
            proposedClaimAmount: Number(v.amount ?? baseAmount),
            services: (claim.services || []).map(s => ({ ...s }))
          }
        };
      });
    } else {
      claim.claimVersions = [{
        versionNumber: 1,
        version: 1,
        versionId: `${claim.claimId}-V1`,
        previousVersionId: null,
        label: 'Original Claim',
        correctionReason: 'Initial Claim Generation',
        correctionReference: '—',
        createdDate: claim.generatedDateTime || claim.createdAt || Utils.getRelativeDateISO(0),
        createdBy: claim.createdBy || 'Billing Team',
        claimAmount: baseAmount,
        validationStatus: claim.validationStatus || 'Awaiting Validation',
        validationReference: claim.latestValidationId || '—',
        submissionStatus: claim.submissionStatus || 'Not Submitted',
        submissionReference: claim.submissionId || '—',
        insurerDecision: claim.insurerProcessingStatus || 'Pending',
        versionStatus: 'Original',
        includedLineIds: claim.billingLineIds || [],
        documentReferences: (claim.requiredDocuments || ['Discharge Summary', 'Final Bill']).map((d, di) => ({
          docName: typeof d === 'string' ? d : (d.name || `Document ${di + 1}`),
          docRef: `DOC-${claim.claimId}-1-${di + 1}`,
          docVersion: 'v1.0',
          addedDate: claim.createdAt || Utils.getRelativeDateISO(0),
          addedBy: claim.createdBy || 'Billing Team',
          changeReason: 'Initial Claim Attachment',
          changeType: 'Added Document',
          applicableVersion: 'v1'
        })),
        snapshot: {
          patientId: claim.patientId,
          patientName: claim.patientName,
          policyId: claim.policyId,
          insuranceProvider: claim.insuranceProvider,
          diagnosisCodes: claim.diagnosisCodes || ['ICD-10 Primary'],
          procedureCodes: claim.procedureCodes || ['CPT-Standard'],
          proposedClaimAmount: baseAmount,
          services: (claim.services || []).map(s => ({ ...s }))
        }
      }];
    }
    return claim.claimVersions;
  }

  function renderVersionSection(claim, options = {}) {
    const readOnly = Boolean(options.readOnly);
    const versions = ensureVersions(claim);
    const esc = Utils.escapeHtml;
    const currentVer = versions[versions.length - 1];
    const totalResub = Math.max(0, versions.filter(v => v.versionNumber > 1 && v.submissionStatus === 'Submitted').length);
    const allDocs = versions.flatMap(v => v.documentReferences || []);
    const resubAttempts = (claim.submissionAttempts || []).filter(a => Number(a.claimVersion || 1) > 1 || versions.length > 1);

    return `
      <div class="vm-workspace">
        <div class="ins-card" style="margin-bottom:14px;background:var(--bg-subtle,#f8fafc);padding:14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
            <div>
              <h3 style="margin:0;font-size:15px;">Version Management — ${esc(claim.claimId)}</h3>
              <span style="font-size:12px;color:#64748b;">Original Insurer Ref: ${esc(claim.insurerClaimReference || 'Not Assigned')} &bull; ${esc(claim.patientName)} (${esc(claim.patientId)})</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${versions.length >= 2 ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="VersionManager.openCompareModal('${esc(claim.claimId)}')">Compare Versions</button>` : ''}
              ${!readOnly ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="VersionManager.openCreateCorrectionModal('${esc(claim.claimId)}')">+ Create Corrected Version</button>` : ''}
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">
            <div><small style="color:#64748b;">Current Version</small><div><strong>v${currentVer.versionNumber} (${esc(currentVer.versionId)})</strong></div></div>
            <div><small style="color:#64748b;">Version Status</small><div><span class="cl-badge ${getBadgeClass(currentVer.versionStatus)}">${esc(currentVer.versionStatus)}</span></div></div>
            <div><small style="color:#64748b;">Insurer Status</small><div><strong>${esc(claim.insurerProcessingStatus || claim.creationStatus)}</strong></div></div>
            <div><small style="color:#64748b;">Total Versions</small><div><strong>${versions.length}</strong></div></div>
            <div><small style="color:#64748b;">Total Resubmissions</small><div><strong>${totalResub}</strong></div></div>
            <div><small style="color:#64748b;">Last Modified</small><div><strong>${esc(Utils.formatDate(claim.updatedAt || currentVer.createdDate))}</strong></div></div>
          </div>
        </div>

        <div class="ins-card" style="margin-bottom:14px;">
          <h4 style="margin-top:0;margin-bottom:10px;">Claim Versions</h4>
          <div class="table-scroll">
            <table class="ins-table">
              <thead>
                <tr>
                  <th>Version #</th>
                  <th>Version ID</th>
                  <th>Created Date</th>
                  <th>Created By</th>
                  <th>Correction Reason</th>
                  <th class="num">Claim Amount</th>
                  <th>Validation</th>
                  <th>Submission</th>
                  <th>Insurer Decision</th>
                  <th>Version Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${versions.slice().reverse().map(v => `
                  <tr>
                    <td><strong>v${v.versionNumber}</strong></td>
                    <td class="font-mono">${esc(v.versionId)}</td>
                    <td>${esc(v.createdDate)}</td>
                    <td>${esc(v.createdBy)}</td>
                    <td>${esc(v.correctionReason)}</td>
                    <td class="num">${Utils.formatINR(v.claimAmount)}</td>
                    <td><span class="cl-badge ${getBadgeClass(v.validationStatus)}">${esc(v.validationStatus)}</span></td>
                    <td><span class="cl-badge ${getBadgeClass(v.submissionStatus)}">${esc(v.submissionStatus)}</span></td>
                    <td>${esc(v.insurerDecision)}</td>
                    <td><span class="cl-badge ${getBadgeClass(v.versionStatus)}">${esc(v.versionStatus)}</span></td>
                    <td>
                      <div style="display:flex;gap:5px;">
                        <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="VersionManager.openSnapshotModal('${esc(claim.claimId)}', ${v.versionNumber})">View Version</button>
                        ${v.versionNumber > 1 ? `<button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="VersionManager.openCompareModal('${esc(claim.claimId)}', ${v.versionNumber - 1}, ${v.versionNumber})">Compare</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ins-card" style="margin-bottom:14px;">
          <h4 style="margin-top:0;margin-bottom:10px;">Supporting Document Version History</h4>
          <div class="table-scroll">
            <table class="ins-table">
              <thead>
                <tr>
                  <th>Document Name</th>
                  <th>Document Ref</th>
                  <th>Doc Version</th>
                  <th>Added Date</th>
                  <th>Added By</th>
                  <th>Change Reason</th>
                  <th>Claim Version</th>
                </tr>
              </thead>
              <tbody>
                ${allDocs.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">No document version records.</td></tr>` : allDocs.map(d => `
                  <tr>
                    <td><strong>${esc(d.docName)}</strong></td>
                    <td class="font-mono">${esc(d.docRef)}</td>
                    <td>${esc(d.docVersion)}</td>
                    <td>${esc(Utils.formatDate(d.addedDate))}</td>
                    <td>${esc(d.addedBy)}</td>
                    <td>${esc(d.changeReason)} <span class="badge badge-neutral">${esc(d.changeType)}</span></td>
                    <td><strong>${esc(d.applicableVersion)}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="ins-card">
          <h4 style="margin-top:0;margin-bottom:10px;">Resubmission History</h4>
          <div class="table-scroll">
            <table class="ins-table">
              <thead>
                <tr>
                  <th>Resubmission Ref</th>
                  <th>Claim Version</th>
                  <th>Previous Sub Ref</th>
                  <th>Insurer Claim Ref</th>
                  <th>Resubmission Date</th>
                  <th>Submitted By</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                ${resubAttempts.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">No resubmission attempts recorded yet.</td></tr>` : resubAttempts.map(a => `
                  <tr>
                    <td class="font-mono">${esc(a.attemptRef)}</td>
                    <td><strong>v${a.claimVersion || 1}</strong></td>
                    <td class="font-mono">${esc(claim.submissionId || '—')}</td>
                    <td class="font-mono">${esc(a.insurerReference || claim.insurerClaimReference || '—')}</td>
                    <td>${esc(a.dateTime)}</td>
                    <td>${esc(a.by)}</td>
                    <td><span class="cl-badge ${getBadgeClass(a.result)}">${esc(a.result)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function openSnapshotModal(claimId, versionNumber) {
    const claims = ClaimCreationData.getCreatedClaims();
    const claim = claims.find(c => c.claimId === claimId);
    if (!claim) return;
    const versions = ensureVersions(claim);
    const v = versions.find(x => x.versionNumber === Number(versionNumber));
    if (!v) return;
    const esc = Utils.escapeHtml;
    const snap = v.snapshot || {};

    const html = `
      <div>
        <div class="elig-banner elig-banner-info" style="margin-bottom:12px;">
          <i data-lucide="lock"></i>
          <span>Read-only historical snapshot for <strong>${esc(v.versionId)}</strong> (${esc(v.versionStatus)}). Historical submitted versions cannot be modified.</span>
        </div>
        <div class="elig-grid-3" style="margin-bottom:14px;">
          <div><div class="detail-kv-label">Logical Claim ID</div><div class="detail-kv-val font-mono">${esc(claim.claimId)}</div></div>
          <div><div class="detail-kv-label">Version ID</div><div class="detail-kv-val font-mono">${esc(v.versionId)}</div></div>
          <div><div class="detail-kv-label">Previous Version</div><div class="detail-kv-val font-mono">${esc(v.previousVersionId || 'None')}</div></div>
          <div><div class="detail-kv-label">Patient</div><div class="detail-kv-val">${esc(snap.patientName || claim.patientName)} (${esc(snap.patientId || claim.patientId)})</div></div>
          <div><div class="detail-kv-label">Insurance / Policy</div><div class="detail-kv-val">${esc(snap.insuranceProvider || claim.insuranceProvider)} / ${esc(snap.policyId || claim.policyId)}</div></div>
          <div><div class="detail-kv-label">Claim Amount</div><div class="detail-kv-val"><strong>${Utils.formatINR(v.claimAmount)}</strong></div></div>
          <div><div class="detail-kv-label">Validation Ref</div><div class="detail-kv-val font-mono">${esc(v.validationReference)} (${esc(v.validationStatus)})</div></div>
          <div><div class="detail-kv-label">Submission Ref</div><div class="detail-kv-val font-mono">${esc(v.submissionReference)} (${esc(v.submissionStatus)})</div></div>
          <div><div class="detail-kv-label">Insurer Decision</div><div class="detail-kv-val">${esc(v.insurerDecision)}</div></div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button>
        </div>
      </div>
    `;
    AppLayout.openModal(`Claim Version Snapshot — ${v.versionId}`, html, '');
    if (window.lucide) lucide.createIcons();
  }

  function openCompareModal(claimId, v1Num, v2Num) {
    const claims = ClaimCreationData.getCreatedClaims();
    const claim = claims.find(c => c.claimId === claimId);
    if (!claim) return;
    const versions = ensureVersions(claim);
    if (versions.length < 2) {
      Utils.showToast('At least two versions are required to compare.', 'info');
      return;
    }
    const v2 = versions.find(v => v.versionNumber === Number(v2Num)) || versions[versions.length - 1];
    const v1 = versions.find(v => v.versionNumber === Number(v1Num)) || versions[versions.length - 2];
    const esc = Utils.escapeHtml;

    const fields = [
      ['Claim Amount', Utils.formatINR(v1.claimAmount), Utils.formatINR(v2.claimAmount)],
      ['Correction Reason', v1.correctionReason, v2.correctionReason],
      ['Validation Status', `${v1.validationStatus} (${v1.validationReference})`, `${v2.validationStatus} (${v2.validationReference})`],
      ['Submission Status', `${v1.submissionStatus} (${v1.submissionReference})`, `${v2.submissionStatus} (${v2.submissionReference})`],
      ['Supporting Documents', `${(v1.documentReferences || []).length} doc(s)`, `${(v2.documentReferences || []).length} doc(s)`],
      ['Included Service Lines', `${(v1.includedLineIds || []).length} line(s)`, `${(v2.includedLineIds || []).length} line(s)`]
    ];

    const html = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span>Comparing <strong>v${v1.versionNumber} (${esc(v1.versionId)})</strong> vs <strong>v${v2.versionNumber} (${esc(v2.versionId)})</strong></span>
          <label style="font-size:12.5px;display:flex;align-items:center;gap:6px;">
            <input type="checkbox" id="vmChangesOnlyChk" onchange="document.querySelectorAll('.vm-unchanged-row').forEach(r => r.style.display = this.checked ? 'none' : '')" />
            Show Changes Only
          </label>
        </div>
        <table class="ins-table" style="margin-bottom:14px;">
          <thead>
            <tr>
              <th>Field Name</th>
              <th>Previous (v${v1.versionNumber})</th>
              <th>Updated (v${v2.versionNumber})</th>
              <th>Change Type</th>
            </tr>
          </thead>
          <tbody>
            ${fields.map(f => {
              const changed = f[1] !== f[2];
              return `
                <tr class="${changed ? '' : 'vm-unchanged-row'}" style="${changed ? 'background:rgba(37,99,235,0.06);' : ''}">
                  <td><strong>${esc(f[0])}</strong></td>
                  <td>${esc(f[1])}</td>
                  <td>${esc(f[2])}</td>
                  <td><span class="badge ${changed ? 'badge-info' : 'badge-neutral'}">${changed ? 'Modified' : 'Unchanged'}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Close</button>
        </div>
      </div>
    `;
    AppLayout.openModal(`Compare Claim Versions — ${claim.claimId}`, html, '');

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Version Management',
        category: 'Claim Resubmission',
        action: 'Claim Version Compared',
        entityType: 'Claim',
        entityId: claim.claimId,
        claimId: claim.claimId,
        previousState: `v${v1.versionNumber}`,
        newState: `v${v2.versionNumber}`,
        outcome: 'Success',
        remarks: `Compared ${v1.versionId} and ${v2.versionId}`
      });
    }
  }

  function openCreateCorrectionModal(claimId) {
    const claims = ClaimCreationData.getCreatedClaims();
    const claim = claims.find(c => c.claimId === claimId);
    if (!claim) return;
    const esc = Utils.escapeHtml;
    const html = `
      <form onsubmit="VersionManager.handleCreateCorrection(event, '${esc(claimId)}')">
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Correction Reason <span class="required">*</span></label>
          <select id="vmCorrReason" class="ins-select" required>
            <option value="">Select reason...</option>
            <option value="Rejected Claim Correction">Rejected Claim Correction</option>
            <option value="Missing Supporting Document">Missing Supporting Document</option>
            <option value="Incorrect Insurance Information">Incorrect Insurance Information</option>
            <option value="Billing Correction">Billing Correction</option>
            <option value="Clinical Coding Correction">Clinical Coding Correction</option>
            <option value="Insurer-Requested Amendment">Insurer-Requested Amendment</option>
            <option value="Eligible Claim Line Resubmission">Eligible Claim Line Resubmission</option>
          </select>
        </div>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Related Insurer Response / Rejection Ref</label>
          <input type="text" id="vmCorrRef" class="ins-input" value="${esc(claim.insurerClaimReference || 'REJ-REF-01')}" />
        </div>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Updated Claim Amount (INR)</label>
          <input type="number" id="vmCorrAmt" class="ins-input" value="${Number(claim.proposedClaimAmount || 0)}" min="0" step="1" />
        </div>
        <div class="ins-form-group" style="margin-bottom:10px;">
          <label class="ins-label">Updated Supporting Document Name</label>
          <input type="text" id="vmCorrDoc" class="ins-input" placeholder="e.g., Corrected-Discharge-Summary-v2.pdf" />
        </div>
        <div class="ins-form-group" style="margin-bottom:14px;">
          <label class="ins-label">Officer Remarks <span class="required">*</span></label>
          <textarea id="vmCorrRemarks" class="ins-input" rows="2" required placeholder="Describe the specific fields or lines corrected..."></textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button>
          <button type="submit" class="ins-btn ins-btn-primary">Create Corrected Version</button>
        </div>
      </form>
    `;
    AppLayout.openModal(`Create Corrected Version — ${claim.claimId}`, html, '');
  }

  function handleCreateCorrection(e, claimId) {
    e.preventDefault();
    const reason = document.getElementById('vmCorrReason').value;
    const ref = document.getElementById('vmCorrRef').value.trim();
    const amt = Number(document.getElementById('vmCorrAmt').value || 0);
    const docName = document.getElementById('vmCorrDoc').value.trim();
    const remarks = document.getElementById('vmCorrRemarks').value.trim();
    if (!reason || !remarks) return;

    const claims = ClaimCreationData.getCreatedClaims();
    const target = claims.find(c => c.claimId === claimId);
    if (!target) return;

    const versions = ensureVersions(target);
    const prevVer = versions[versions.length - 1];
    if (prevVer.versionStatus !== 'Original') prevVer.versionStatus = 'Superseded';

    const newNum = prevVer.versionNumber + 1;
    const newVerId = `${target.claimId}-V${newNum}`;
    const officer = (window.Auth && Auth.getCurrentUser && Auth.getCurrentUser()?.name) || 'Insurance Officer';
    const nowStr = Utils.formatDateTime ? Utils.formatDateTime(new Date()) : new Date().toISOString().slice(0, 10);

    const newDocs = (prevVer.documentReferences || []).map(d => ({ ...d, changeType: 'Unchanged Document', applicableVersion: `v${newNum}` }));
    if (docName) {
      newDocs.push({
        docName,
        docRef: `DOC-${target.claimId}-${newNum}-${newDocs.length + 1}`,
        docVersion: `v${newNum}.0`,
        addedDate: Utils.getRelativeDateISO(0),
        addedBy: officer,
        changeReason: reason,
        changeType: 'Added Document',
        applicableVersion: `v${newNum}`
      });
    }

    versions.push({
      versionNumber: newNum,
      version: newNum,
      versionId: newVerId,
      previousVersionId: prevVer.versionId,
      label: reason,
      correctionReason: reason,
      correctionReference: ref,
      createdDate: nowStr,
      createdBy: officer,
      claimAmount: amt,
      validationStatus: 'Awaiting Validation',
      validationReference: '—',
      submissionStatus: 'Not Submitted',
      submissionReference: '—',
      insurerDecision: 'Pending Resubmission',
      versionStatus: 'Awaiting Validation',
      includedLineIds: target.billingLineIds || [],
      documentReferences: newDocs,
      snapshot: {
        patientId: target.patientId,
        patientName: target.patientName,
        policyId: target.policyId,
        insuranceProvider: target.insuranceProvider,
        proposedClaimAmount: amt,
        services: (target.services || []).map(s => ({ ...s }))
      }
    });

    target.claimVersion = newNum;
    target.proposedClaimAmount = amt;
    target.validationStatus = 'Awaiting Validation';
    target.revalidationRequired = true;
    target.readyForSubmission = false;
    target.submissionStatus = 'Not Submitted';
    target.correctionStatus = 'Awaiting Revalidation';
    target.updatedAt = Utils.getRelativeDateISO(0);
    target.claimHistory = target.claimHistory || [];
    target.claimHistory.push({
      event: 'Corrected Version Generated',
      previousStatus: `v${prevVer.versionNumber}`,
      status: `v${newNum} (${newVerId})`,
      dateTime: nowStr,
      updatedBy: officer,
      remarks: `${reason}: ${remarks}`
    });

    ClaimCreationData.saveCreatedClaims(claims);

    if (typeof AuditService !== 'undefined') {
      AuditService.logAuditEvent({
        module: 'Version Management',
        category: 'Claim Resubmission',
        action: 'Claim Version Created',
        entityType: 'ClaimVersion',
        entityId: newVerId,
        claimId: target.claimId,
        previousState: prevVer.versionId,
        newState: newVerId,
        outcome: 'Success',
        remarks: `${reason} — ${remarks}`
      });
    }

    AppLayout.closeModal();
    Utils.showToast(`Created corrected version ${newVerId}. Revalidation required before resubmission.`, 'success');
    if (window.RejectionModule && RejectionModule.activeClaim) {
      RejectionModule.openDetails(target.claimId);
    }
  }

  return {
    ensureVersions,
    renderVersionSection,
    openSnapshotModal,
    openCompareModal,
    openCreateCorrectionModal,
    handleCreateCorrection
  };
})();
