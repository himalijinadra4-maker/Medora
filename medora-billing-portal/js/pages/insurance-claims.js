/**
 * MEDORA BILLING PORTAL — INSURANCE CLAIMS
 * Tabs: All Claims, Pending Claims, Approved Claims, Rejected Claims.
 * Connects approved insurer receivables to Accounts Receivable without double-counting or premature settlement.
 */

window.InsuranceClaimsPage = (function() {
  'use strict';

  let activeTab = 'all'; // 'all' | 'pending' | 'approved' | 'rejected'
  let searchQuery = '';
  let providerFilter = 'all';

  function render(container, params = {}) {
    if (params.claimId && MedoraStore.getFacilityRecords(MedoraStore.getState().insuranceClaims).some(c => c.id === params.claimId)) {
      queueMicrotask(() => openClaimDetailModal(params.claimId));
    }
    if (params && params.tab && ['all', 'pending', 'approved', 'rejected'].includes(params.tab)) {
      activeTab = params.tab;
    }

    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const claims = MedoraStore.getFacilityRecords(MedoraStore.getState().insuranceClaims);
    const providers = [...new Set(claims.map(c => c.provider).filter(Boolean))];

    const counts = {
      all: claims.length,
      pending: claims.filter(c => c.status === 'Pending').length,
      approved: claims.filter(c => ['Approved', 'Partially Approved', 'Settled'].includes(c.status)).length,
      rejected: claims.filter(c => c.status === 'Rejected').length
    };

    const filtered = claims.filter(c => {
      if (activeTab === 'pending' && c.status !== 'Pending') return false;
      if (activeTab === 'approved' && !['Approved', 'Partially Approved', 'Settled'].includes(c.status)) return false;
      if (activeTab === 'rejected' && c.status !== 'Rejected') return false;
      if (providerFilter !== 'all' && c.provider !== providerFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const hit = [c.id, c.patientName, c.patientId, c.invoiceId, c.provider, c.policyRef]
          .some(v => v && String(v).toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Insurance Claims</h1>
          <p class="page-subtitle">Track claim submissions, insurer decisions, approved receivables, and insurer settlements.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-primary btn-sm" onclick="InsuranceClaimsPage.openNewClaimModal()">
            ${ic('plus')} Record Claim Information
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'all' ? 'active' : ''}" onclick="InsuranceClaimsPage.switchTab('all')">All Claims <span class="tab-count">${counts.all}</span></button>
        <button class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" onclick="InsuranceClaimsPage.switchTab('pending')">Pending Claims <span class="tab-count">${counts.pending}</span></button>
        <button class="tab-btn ${activeTab === 'approved' ? 'active' : ''}" onclick="InsuranceClaimsPage.switchTab('approved')">Approved Claims <span class="tab-count">${counts.approved}</span></button>
        <button class="tab-btn ${activeTab === 'rejected' ? 'active' : ''}" onclick="InsuranceClaimsPage.switchTab('rejected')">Rejected Claims <span class="tab-count">${counts.rejected}</span></button>
      </div>

      <div class="filter-bar">
        <div class="search-input-wrapper">
          <span class="search-icon">${ic('search')}</span>
          <input type="text" class="form-control" id="ic-search" placeholder="Search patient name, claim ref, invoice #, or insurance provider..." value="${esc(searchQuery)}" />
        </div>
        <select class="form-control" id="ic-provider" style="width:auto; min-width:180px;">
          <option value="all">All Insurance Providers</option>
          ${providers.map(p => `<option value="${esc(p)}" ${providerFilter === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}
        </select>
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Claim Ref</th>
                <th>Patient</th>
                <th>Insurance Provider</th>
                <th>Policy Ref</th>
                <th>Invoice #</th>
                <th>Claimed</th>
                <th>Approved</th>
                <th>Insurer Receivable</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="11" style="text-align:center; padding:24px;">No insurance claims in this view.</td></tr>` : filtered.map(c => {
                const receivable = ['Approved', 'Partially Approved'].includes(c.status) ? MedoraStore.roundMoney(c.approvedAmount - (c.settledAmount || 0)) : 0;
                return `
                  <tr>
                    <td class="text-mono semibold">${esc(c.id)}</td>
                    <td>${MedoraComponents.renderPatientNameLink(c.patientName, c.patientId)}</td>
                    <td>${esc(c.provider)}</td>
                    <td class="text-mono">${esc(c.policyRef)}</td>
                    <td class="text-mono">${esc(c.invoiceId)}</td>
                    <td class="amount-cell">${fmt(c.claimedAmount)}</td>
                    <td class="amount-cell">${fmt(c.approvedAmount)}</td>
                    <td class="amount-cell">${fmt(receivable)}</td>
                    <td>${MedoraComponents.renderBadge(c.status)}</td>
                    <td>${esc(c.submissionDate)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(c.patientId)}')">${ic('eye')}</button>
                        <button type="button" class="btn btn-secondary btn-sm" onclick="InsuranceClaimsPage.openClaimDetailModal('${c.id}')">View Claim</button>
                        ${c.status === 'Pending' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InsuranceClaimsPage.openInsurerDecisionModal('${c.id}')">Record Decision</button>` : ''}
                        ${receivable > 0 ? `<button type="button" class="btn btn-primary btn-sm" onclick="InsuranceClaimsPage.openSettlementModal('${c.id}')">Record Settlement</button>` : ''}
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

    container.querySelector('#ic-search').oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    container.querySelector('#ic-provider').onchange = (e) => { providerFilter = e.target.value; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`insurance-claims?tab=${tab}`);
  }

  function openInsurerDecisionModal(claimId) {
    const state = MedoraStore.getState();
    const c = MedoraStore.getFacilityRecords(state.insuranceClaims).find(clm => clm.id === claimId);
    if (!c || c.status !== 'Pending') return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const patient = MedoraStore.getPatientById(c.patientId);
    const invoice = state.invoices.find(i => i.id === c.invoiceId);

    MedoraComponents.openModal({
      title: `Record Insurer Decision — ${esc(c.id)}`,
      bodyHtml: `
        <section class="billing-detail-section"><h4>Claim Information</h4><dl class="form-grid ledger-detail-fields">
          ${Object.entries({ Claim: c.id, Patient: c.patientName, MRN: patient?.mrn,
            Encounter: c.encounterId || invoice?.encounterId, Provider: c.provider, Policy: c.policyRef,
            Invoice: c.invoiceId, Claimed: fmt(c.claimedAmount), Status: c.status }).map(([label, value]) =>
            `<div><dt class="form-label">${esc(label)}</dt><dd>${esc(value || '—')}</dd></div>`).join('')}
        </dl></section>
        <form id="form-ins-decision">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Insurer Decision <span class="required">*</span></label>
              <select class="form-control" id="id-dec">
                <option value="Approved">Approved by Insurer</option>
                <option value="Partially Approved">Partially Approved by Insurer</option>
                <option value="Rejected">Rejected by Insurer</option>
              </select>
            </div>
            <div class="form-group" id="id-amt-grp">
              <label class="form-label">Confirmed Approved Amount <span class="required">*</span></label>
              <input type="number" step="0.01" min="0" max="${c.claimedAmount}" class="form-control" id="id-amt" value="${c.claimedAmount.toFixed(2)}" required />
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Insurer Reference <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="id-ref" required />
            </div>
            <div class="form-group">
              <label class="form-label">Decision Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="id-date" value="${MedoraData.today}" required />
            </div>
          </div>
          <div class="form-group" id="id-rej-grp" hidden>
            <label class="form-label" id="id-reason-label" for="id-reason">Decision Reason</label>
            <textarea class="form-control" id="id-reason" rows="2"></textarea>
          </div>
          <div class="form-grid">
            <label class="form-group"><span class="form-label">Decision Remarks</span><input class="form-control" id="id-remarks"></label>
            <label class="form-group"><span class="form-label">Supporting Document Reference</span><input class="form-control" id="id-document"></label>
            <label class="form-group"><span class="form-label">Recorded By</span><input class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly></label>
          </div>
          <output id="id-summary" class="billing-detail-section" aria-live="polite"></output>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-id">Save Decision</button>
      `,
      onRender: (overlay) => {
        const decSel = overlay.querySelector('#id-dec');
        const form = overlay.querySelector('#form-ins-decision');
        const amount = overlay.querySelector('#id-amt');
        const reason = overlay.querySelector('#id-reason');
        const rejGrp = overlay.querySelector('#id-rej-grp');
        function preview() {
          const approved = Number(amount.value) || 0;
          overlay.querySelector('#id-summary').textContent = 'Claimed ' + fmt(c.claimedAmount) + ' · Approved ' + fmt(approved) +
            ' · Unapproved ' + fmt(MedoraStore.roundMoney(c.claimedAmount - approved)) +
            ' · Previously settled ' + fmt(c.settledAmount || 0) +
            ' · Remaining insurer receivable ' + fmt(Math.max(0, approved - (c.settledAmount || 0)));
        }
        decSel.onchange = () => {
          const partial = decSel.value === 'Partially Approved';
          const rejected = decSel.value === 'Rejected';
          amount.readOnly = !partial;
          amount.min = partial ? '0.01' : '0';
          amount.max = partial ? MedoraStore.roundMoney(c.claimedAmount - 0.01) : c.claimedAmount;
          amount.value = partial ? '' : rejected ? '0.00' : c.claimedAmount.toFixed(2);
          rejGrp.hidden = !partial && !rejected;
          reason.required = partial || rejected;
          overlay.querySelector('#id-reason-label').textContent = partial ? 'Partial Approval Reason' : 'Rejection Reason';
          preview();
        };
        amount.oninput = preview;
        decSel.onchange();
        overlay.querySelector('#btn-save-id').onclick = () => {
          if (!form.reportValidity()) return;
          const dec = decSel.value;
          const insRef = overlay.querySelector('#id-ref').value.trim();
          const decDate = overlay.querySelector('#id-date').value;
          const result = MedoraStore.recordInsurerDecision({ id: c.id, outcome: dec, reference: insRef, date: decDate,
            amount: amount.value, reason: reason.value, remarks: overlay.querySelector('#id-remarks').value,
            documentReference: overlay.querySelector('#id-document').value });
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          MedoraComponents.closeModal();
          MedoraComponents.showToast('Insurer decision recorded.', 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openSettlementModal(claimId) {
    const state = MedoraStore.getState();
    const c = state.insuranceClaims.find(clm => clm.id === claimId);
    if (!c || !['Approved', 'Partially Approved'].includes(c.status)) return;
    const settled = c.settledAmount || 0;
    const outstanding = MedoraStore.roundMoney(c.approvedAmount - settled);
    if (outstanding <= 0) return;

    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const accounts = MedoraStore.getFacilityRecords(MedoraStore.getState().billingConfig.bankAccounts).filter(a => a.active);

    MedoraComponents.openModal({
      title: `Record Insurance Settlement — ${esc(c.id)}`,
      size: 'lg',
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;">
          <div><strong>Claim Reference:</strong> <span class="text-mono">${esc(c.id)}</span></div>
          <div><strong>Patient:</strong> ${esc(c.patientName)}</div>
          <div><strong>Insurance Provider:</strong> ${esc(c.provider)}</div>
          <div><strong>Linked Invoice:</strong> <span class="text-mono">${esc(c.invoiceId)}</span></div>
          <div><strong>Approved Amount:</strong> <span class="amount-cell">${fmt(c.approvedAmount)}</span></div>
          <div><strong>Previously Settled:</strong> <span class="amount-cell">${fmt(settled)}</span></div>
          <div><strong>Outstanding Receivable:</strong> <strong class="amount-cell">${fmt(outstanding)}</strong></div>
        </div>
        <form id="form-ins-settle">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Settlement Amount <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" max="${outstanding}" class="form-control" id="is-amt" value="${outstanding.toFixed(2)}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Settlement Date <span class="required">*</span></label>
              <input type="date" class="form-control" id="is-date" value="${MedoraData.today}" required />
            </div>
            <div class="form-group">
              <label class="form-label">Payment Method <span class="required">*</span></label>
              <select class="form-control" id="is-method">
                <option value="Insurance Payment">Insurance Payment</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Transaction Reference <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="is-ref" required />
            </div>
          </div>
          <div class="form-grid">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Recorded By</label>
              <input type="text" class="form-control" value="${esc(MedoraStore.getStaffProfile().name)}" readonly />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Notes</label>
              <input type="text" class="form-control" id="is-notes" placeholder="Remittance notes..." />
            </div>
          </div>
          <div class="form-grid">
            <label class="form-group"><span class="form-label">Insurer Remittance Reference</span><input class="form-control" id="is-remittance" required></label>
            <label class="form-group"><span class="form-label">Authorized Hospital Bank Account</span><select class="form-control" id="is-bank">
              <option value="">Select account</option>
              ${accounts.map(a => `<option value="${esc(a.id)}">${esc(a.bank + ' · ' + a.maskedNumber + ' · ' + a.holder)}</option>`).join('')}
            </select></label>
          </div>
          <label><input type="checkbox" id="is-confirmed" required> Remittance verified (demo)</label>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-is">Confirm Settlement</button>
      `,
      onRender: (overlay) => {
        const form = overlay.querySelector('#form-ins-settle');
        const methodField = overlay.querySelector('#is-method');
        const bankField = overlay.querySelector('#is-bank');
        methodField.onchange = () => { bankField.required = methodField.value === 'Bank Transfer'; };
        overlay.querySelector('#btn-save-is').onclick = () => {
          if (!form.reportValidity()) return;
          const amt = parseFloat(overlay.querySelector('#is-amt').value);
          const method = overlay.querySelector('#is-method').value;
          const txRef = overlay.querySelector('#is-ref').value.trim();
          const notes = overlay.querySelector('#is-notes').value.trim();
          if (!amt || amt <= 0 || amt > outstanding || !txRef) {
            MedoraComponents.showToast('Enter a valid settlement amount and transaction reference.', 'error');
            return;
          }

          const result = MedoraStore.recordInsurerSettlement({
            claimId: c.id, amount: amt, method, transactionRef: txRef, date: overlay.querySelector('#is-date').value,
            remittanceReference: overlay.querySelector('#is-remittance').value, bankAccountId: bankField.value,
            confirmed: overlay.querySelector('#is-confirmed').checked, notes
          });
          if (!result.ok) {
            MedoraComponents.showToast(result.error, 'error');
            return;
          }

          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Settlement of ${fmt(amt)} recorded for ${c.id}.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openClaimDetailModal(claimId) {
    const c = MedoraStore.getState().insuranceClaims.find(clm => clm.id === claimId);
    if (!c) return;
    const pt = MedoraStore.getPatientById(c.patientId) || {};
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const settled = c.settledAmount || 0;
    const receivable = ['Approved', 'Partially Approved'].includes(c.status) ? MedoraStore.roundMoney(c.approvedAmount - settled) : 0;
    const invoice = MedoraStore.getState().invoices.find(i => i.id === c.invoiceId);
    const writeOffLimit = invoice && Math.min(c.unallocatedAmount ?? c.claimedAmount, invoice.outstandingBalance - receivable);
    const canRequestWriteOff = (c.status === 'Rejected' || c.unallocatedAmount > 0 && ['Partially Approved', 'Settled'].includes(c.status)) &&
      !c.writeOffNoteId && writeOffLimit > 0 && MedoraStore.getStaffProfile().permissions.canGenerateInvoice;

    MedoraComponents.openModal({
      title: `Insurance Claim — ${esc(c.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Claim Reference:</strong> <span class="text-mono">${esc(c.id)}</span></div>
          <div><strong>Patient:</strong> ${esc(c.patientName)} (${esc(c.patientId)} · <span class="text-mono">${esc(pt.mrn || '-')}</span>)</div>
          <div><strong>Insurance Provider:</strong> ${esc(c.provider)}</div>
          <div><strong>Policy Reference:</strong> <span class="text-mono">${esc(c.policyRef)}</span></div>
          <div><strong>Linked Invoice:</strong> <span class="text-mono">${esc(c.invoiceId)}</span></div>
          <div><strong>Claimed Amount:</strong> <span class="amount-cell">${fmt(c.claimedAmount)}</span></div>
          <div><strong>Approved Amount:</strong> <span class="amount-cell">${fmt(c.approvedAmount)}</span></div>
          <div><strong>Settled Amount:</strong> <span class="amount-cell">${fmt(settled)}</span></div>
          <div><strong>Outstanding Insurance Receivable:</strong> <strong class="amount-cell">${fmt(receivable)}</strong></div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(c.status)}</div>
          <div><strong>Coverage reference:</strong> ${esc(c.coverageReference || '—')}</div>
          <div><strong>Pre-authorization:</strong> ${esc(c.preAuthorizationStatus || (c.admissionId ? 'Recorded on admission' : '—'))} ${esc(c.preAuthorizationReference || '')}</div>
          ${c.preAuthorizedAmount ? `<div><strong>Pre-authorized amount:</strong> ${fmt(c.preAuthorizedAmount)}</div>` : ''}
          <div><strong>Internal financial review:</strong> ${esc(c.internalApprovalStatus || '—')}</div>
          <div><strong>Eligible charges:</strong> ${esc(c.eligibleItems?.map(index => invoice?.items[index]?.description).filter(Boolean).join(', ') || '—')}</div>
          <div><strong>Open patient balance:</strong> ${invoice ? fmt(MedoraStore.getPatientPayable(invoice)) : '—'}</div>
          ${c.writeOffNoteId ? `<div><strong>Approved write-off:</strong> ${fmt(c.writeOffAmount)} · ${esc(c.writeOffNoteId)}</div>` : ''}
          <div><strong>Submitted:</strong> ${esc(c.submissionDate)} · <strong>Recorded By:</strong> ${esc(c.decisionRecordedBy || c.recordedBy || 'Attribution missing')}</div>
          ${c.insurerRef ? `<div><strong>Insurer Decision Ref:</strong> <span class="text-mono">${esc(c.insurerRef)}</span> (${esc(c.decisionDate || '')})</div>` : ''}
          ${c.rejectionReason ? `<div style="color:var(--critical-text);"><strong>Rejection Reason:</strong> ${esc(c.rejectionReason)}</div>` : ''}
          ${c.partialApprovalReason ? `<div><strong>Partial Approval Reason:</strong> ${esc(c.partialApprovalReason)}</div>` : ''}
          ${c.unallocatedAmount > (c.writeOffAmount || 0) ? `<div><strong>Unapproved Amount Under Review:</strong> ${fmt(c.unallocatedAmount - (c.writeOffAmount || 0))}</div>` : ''}
          ${c.decisionDocumentReference ? `<div><strong>Supporting Reference:</strong> ${esc(c.decisionDocumentReference)}</div>` : ''}
          <div><strong>Notes:</strong> ${esc(c.notes || '-')}</div>
        </div>
        <div class="form-hint" style="margin-top:10px;">Pending and rejected claims carry zero approved insurer receivable.</div>
      `,
      footerHtml: `<button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${c.status === 'Prepared' && MedoraStore.getStaffProfile().permissions.canGenerateInvoice ? '<button type="button" id="submit-prepared-claim" class="btn btn-primary">Record Submission</button>' : ''}
        ${canRequestWriteOff ? '<button type="button" id="request-insurance-writeoff" class="btn btn-primary">Request Write-Off</button>' : ''}`,
      onRender: overlay => {
        const writeOff = overlay.querySelector('#request-insurance-writeoff');
        if (writeOff) writeOff.onclick = () => MedoraComponents.openModal({
          title: 'Request Insurance Write-Off',
          bodyHtml: `<form id="insurance-writeoff-form" class="form-grid">
            <label>Amount <input class="form-control" name="amount" type="number" step="0.01" min="0.01" max="${writeOffLimit}" required></label>
            <label>Reason <input class="form-control" name="reason" required></label></form>`,
          footerHtml: '<button class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button><button class="btn btn-primary" form="insurance-writeoff-form">Request Review</button>',
          onRender: panel => {
            panel.querySelector('form').onsubmit = event => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              const result = MedoraStore.requestInsuranceWriteOff(c.id, fields.get('amount'), fields.get('reason'));
              if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
              MedoraComponents.closeModal();
              MedoraComponents.showToast('Write-off submitted for financial approval.', 'success');
            };
          }
        });
        const submit = overlay.querySelector('#submit-prepared-claim');
        if (submit) submit.onclick = () => {
          const result = MedoraStore.submitPreparedClaim(c.id);
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          MedoraComponents.closeModal();
          MedoraRouter.navigate('insurance-claims?tab=pending');
        };
      }
    });
  }

  function openNewClaimModal(selectedInvoiceId = '') {
    const state = MedoraStore.getState();
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const invs = MedoraStore.getFacilityRecords(state.invoices).filter(i => {
      const patient = MedoraStore.getPatientById(i.patientId);
      return ['Unpaid', 'Partially Paid'].includes(i.status) && i.outstandingBalance > 0 &&
        patient?.insuranceProvider && patient.insuranceProvider !== 'Self-Pay' && patient.policyNumber &&
        !state.insuranceClaims.some(c => c.invoiceId === i.id && !['Rejected', 'Pre-authorization'].includes(c.status));
    });
    if (!invs.length) return MedoraComponents.showToast('No open insured invoice is eligible for a new claim.', 'info');

    MedoraComponents.openModal({
      title: 'Record Insurance Claim Information',
      size: 'lg',
      bodyHtml: `
        <form id="form-new-claim">
          <div class="form-group">
            <label class="form-label">Select Invoice <span class="required">*</span></label>
            <select class="form-control" id="nc-inv" required>
              ${invs.map(i => `<option value="${esc(i.id)}" ${i.id === selectedInvoiceId ? 'selected' : ''}>${esc(i.id)} — ${esc(i.patientName)} (Balance: ${fmt(i.outstandingBalance)})</option>`).join('')}
            </select>
          </div>
          <div id="nc-inv-info" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:10px 14px; margin-bottom:14px; font-size:12.5px; display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px;"></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Insurance Provider <span class="required">*</span></label>
              <input type="text" class="form-control" id="nc-prov" readonly />
            </div>
            <div class="form-group">
              <label class="form-label">Policy Reference <span class="required">*</span></label>
              <input type="text" class="form-control text-mono" id="nc-pol" readonly />
            </div>
          </div>
          <div class="form-group"><button type="button" class="btn btn-secondary btn-sm" id="nc-coverage">Record Coverage / Pre-authorization</button></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Claimed Amount <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" class="form-control" id="nc-amt" required />
            </div>
            <div class="form-group">
              <label class="form-label">Notes</label>
              <input type="text" class="form-control" id="nc-notes" placeholder="Claim submission notes..." />
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-save-nc">Prepare Claim</button>
      `,
      onRender: (overlay) => {
        const invSel = overlay.querySelector('#nc-inv');
        const infoBox = overlay.querySelector('#nc-inv-info');
        const provInp = overlay.querySelector('#nc-prov');
        const polInp = overlay.querySelector('#nc-pol');
        const amtInp = overlay.querySelector('#nc-amt');

        const submit = overlay.querySelector('#btn-save-nc');
        const coverageButton = overlay.querySelector('#nc-coverage');
        function syncInvoiceInfo() {
          const inv = invs.find(i => i.id === invSel.value);
          const patient = MedoraStore.getPatientById(inv?.patientId);
          const coverage = inv?.insuranceCoverage;
          provInp.value = patient?.insuranceProvider === 'Self-Pay' ? '' : patient?.insuranceProvider || '';
          polInp.value = patient?.policyNumber || '';
          const claimLimit = Math.min(coverage?.approvedAmount || 0, inv?.outstandingBalance || 0);
          amtInp.max = claimLimit;
          amtInp.value = claimLimit ? claimLimit.toFixed(2) : '';
          amtInp.disabled = !coverage?.approvedAmount;
          submit.disabled = !coverage?.approvedAmount;
          coverageButton.disabled = !provInp.value || !polInp.value;
          infoBox.innerHTML = [
            ['Patient', patient?.name || '—'], ['Invoice Total', fmt(inv?.totalAmount)], ['Paid Amount', fmt(inv?.paidAmount)],
            ['Outstanding Invoice Balance', fmt(inv?.outstandingBalance)],
            ['Verified Eligibility', coverage?.approvedAmount ? fmt(coverage.approvedAmount) : coverage?.outcome === 'Rejected' ? 'Rejected' : 'Verification pending'],
            ['Estimated Patient Share', coverage?.approvedAmount ? fmt(Math.max(0, inv.totalAmount - coverage.approvedAmount)) : '—']
          ].map(([label, value]) => '<span>' + esc(label) + ' <strong>' + esc(value) + '</strong></span>').join('');
        }
        invSel.onchange = syncInvoiceInfo;
        syncInvoiceInfo();
        coverageButton.onclick = () => openCoverageModal(invs.find(i => i.id === invSel.value));
        submit.onclick = () => {
          const result = MedoraStore.recordInsuranceClaim({ invoiceId: invSel.value, amount: amtInp.value,
            notes: overlay.querySelector('#nc-notes').value.trim(), submit: false });
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          MedoraRouter.navigate('insurance-claims?tab=all');
          openClaimDetailModal(result.claim.id);
        };
      }
    });
  }

  function openCoverageModal(invoice) {
    if (!invoice) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const coverage = invoice.insuranceCoverage;
    MedoraComponents.openModal({
      title: 'Record Verified Coverage / Pre-authorization',
      bodyHtml: `<form id="insurance-coverage-form">
        <div class="form-hint">Record the insurer’s documented response and eligible charges.</div>
        <div class="form-grid">
          <label>Coverage verification reference <input class="form-control" name="reference" value="${esc(coverage?.reference || '')}" required></label>
          <label>Pre-authorization reference <input class="form-control" name="authorization" value="${esc(coverage?.authorization || '')}"></label>
          <label>Pre-authorization status <select class="form-control" name="outcome" required>
            <option value="">Select documented status</option>${['Not Required', 'Requested', 'Approved', 'Partially Approved', 'Rejected'].map(status =>
              `<option ${coverage?.outcome === status ? 'selected' : ''}>${status}</option>`).join('')}</select></label>
          <label>Verified eligible amount <input class="form-control" name="amount" type="number" step="0.01" min="0.01" value="${coverage?.approvedAmount || ''}"></label>
        </div>
        <fieldset><legend>Eligible invoice charges</legend>
          ${invoice.items.map((item, index) => `<div><label><input type="checkbox" name="item" value="${index}" ${coverage?.items.includes(index) ? 'checked' : ''}>
            ${esc(item.description)} · ${fmt(item.total)}</label></div>`).join('')}
        </fieldset>
      </form>`,
      footerHtml: '<button type="button" class="btn btn-secondary" id="insurance-coverage-back">Back</button><button class="btn btn-primary" form="insurance-coverage-form">Save Coverage</button>',
      onRender: overlay => {
        overlay.querySelector('#insurance-coverage-back').onclick = () => openNewClaimModal(invoice.id);
        overlay.querySelector('form').onsubmit = event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const result = MedoraStore.saveInsuranceCoverage({ invoiceId: invoice.id, reference: fields.get('reference'),
            authorization: fields.get('authorization'), outcome: fields.get('outcome'), approvedAmount: fields.get('amount'),
            eligibleItems: fields.getAll('item').map(Number) });
          if (!result.ok) return MedoraComponents.showToast(result.error, 'error');
          openNewClaimModal(invoice.id);
        };
      }
    });
  }

  return { render, switchTab, openInsurerDecisionModal, openSettlementModal, openClaimDetailModal, openNewClaimModal };
})();
