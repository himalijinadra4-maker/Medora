/**
 * MEDORA BILLING PORTAL — REFUNDS & DISCOUNTS (BILL-P1-008 & BILL-P1-009)
 * Tabs: Refund Requests, Refund History, Discount Requests, Discount History, Discount Rules.
 * Supports 7 refund statuses: Draft, Pending Approval, Approved, Rejected, Processing, Completed, Failed.
 */

window.RefundsDiscountsPage = (function() {
  'use strict';

  let activeTab = 'refund-req'; // 'refund-req' | 'refund-hist' | 'disc-req' | 'disc-hist' | 'disc-rules'

  function render(container, params = {}) {
    if (params && params.tab) activeTab = params.tab;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const state = MedoraStore.getState();

    const refPending = state.refunds.filter(r => ['Draft', 'Pending Approval', 'Approval Pending', 'Approved', 'Processing'].includes(r.status));
    const refHistory = state.refunds;
    const discPending = state.discounts.filter(d => d.status === 'Pending Approval');
    const discHistory = state.discounts;

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Refunds & Discounts</h1>
          <p class="page-subtitle">Manage refund requests, authorized refund processing, discount requests, and institutional discount rules.</p>
        </div>
        <div class="page-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openDiscountModal()">
            ${ic('plus')} Request Discount
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="RefundsDiscountsPage.openRefundModal()">
            ${ic('plus')} Create Refund Request
          </button>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'refund-req' ? 'active' : ''}" onclick="RefundsDiscountsPage.switchTab('refund-req')">Refund Requests <span class="tab-count">${refPending.length}</span></button>
        <button class="tab-btn ${activeTab === 'refund-hist' ? 'active' : ''}" onclick="RefundsDiscountsPage.switchTab('refund-hist')">Refund History <span class="tab-count">${refHistory.length}</span></button>
        <button class="tab-btn ${activeTab === 'disc-req' ? 'active' : ''}" onclick="RefundsDiscountsPage.switchTab('disc-req')">Discount Requests <span class="tab-count">${discPending.length}</span></button>
        <button class="tab-btn ${activeTab === 'disc-hist' ? 'active' : ''}" onclick="RefundsDiscountsPage.switchTab('disc-hist')">Discount History <span class="tab-count">${discHistory.length}</span></button>
        <button class="tab-btn ${activeTab === 'disc-rules' ? 'active' : ''}" onclick="RefundsDiscountsPage.switchTab('disc-rules')">Discount Rules</button>
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          ${renderBody(refPending, refHistory, discPending, discHistory, fmt, esc, ic)}
        </div>
      </div>
    `;
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`refunds-discounts?tab=${tab}`);
  }

  function renderBody(refPending, refHistory, discPending, discHistory, fmt, esc, ic) {
    if (activeTab === 'refund-req' || activeTab === 'refund-hist') {
      const rows = activeTab === 'refund-req' ? refPending : refHistory;
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Refund ID</th>
              <th>Patient</th>
              <th>Invoice / Payment</th>
              <th>Eligible / Requested</th>
              <th>Reason</th>
              <th>Requested By</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:24px;">No refund records found.</td></tr>` : rows.map(r => `
              <tr>
                <td class="text-mono semibold">${esc(r.id)}</td>
                <td>${MedoraComponents.renderPatientNameLink(r.patientName, r.patientId)}</td>
                <td class="text-mono">${esc(r.invoiceId)}<br/><span class="text-sub">${esc(r.paymentId)}</span></td>
                <td class="amount-cell">${fmt(r.requestedAmount)}<br/><span class="text-sub">of ${fmt(r.eligibleAmount)}</span></td>
                <td>${esc(r.reason)}</td>
                <td>${esc(r.requestedBy)}<br/><span class="text-sub">${esc(r.requestDate)}</span></td>
                <td>${MedoraComponents.renderBadge(r.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(r.patientId)}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openRefundDetailModal('${r.id}')">Details</button>
                    ${r.status === 'Draft' ? `<button type="button" class="btn btn-primary btn-sm" onclick="RefundsDiscountsPage.submitDraftRefund('${r.id}')">Submit</button>` : ''}
                    ${(r.status === 'Pending Approval' || r.status === 'Approval Pending') ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openLinkedApproval('${r.id}')">In Approvals</button>` : ''}
                    ${r.status === 'Approved' ? `<button type="button" class="btn btn-primary btn-sm" onclick="RefundsDiscountsPage.openProcessRefundModal('${r.id}')">Process Refund</button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    if (activeTab === 'disc-req' || activeTab === 'disc-hist') {
      const rows = activeTab === 'disc-req' ? discPending : discHistory;
      return `
        <table class="table">
          <thead>
            <tr>
              <th>Discount ID</th>
              <th>Patient</th>
              <th>Invoice</th>
              <th>Category & Basis</th>
              <th>Calculated Amt</th>
              <th>Reason</th>
              <th>Requested By</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px;">No discount records found.</td></tr>` : rows.map(d => `
              <tr>
                <td class="text-mono semibold">${esc(d.id)}</td>
                <td>${MedoraComponents.renderPatientNameLink(d.patientName, d.patientId)}</td>
                <td class="text-mono">${esc(d.invoiceId)}</td>
                <td><strong>${esc(d.discountType)}</strong><br/><span class="text-sub">${d.valueType === 'Percentage' ? `${d.value}%` : fmt(d.value)}</span></td>
                <td class="amount-cell">${fmt(d.calculatedAmount)}</td>
                <td>${esc(d.reason)}</td>
                <td>${esc(d.requestedBy)}<br/><span class="text-sub">${esc(d.requestDate)}</span></td>
                <td>${MedoraComponents.renderBadge(d.status)}</td>
                <td>
                  <div class="table-actions">
                    <button type="button" class="btn btn-secondary btn-sm" title="View Patient Details" onclick="MedoraRouter.navigate('patient-detail?patientId=${encodeURIComponent(d.patientId)}')">${ic('eye')}</button>
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openDiscountDetailModal('${d.id}')">Details</button>
                    ${d.status === 'Pending Approval' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="RefundsDiscountsPage.openLinkedApproval('${d.id}')">In Approvals</button>` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }

    // Discount Rules (No patient eye icons)
    const rules = [
      { type: 'Percentage Discount', basis: 'Percentage (%)', limit: 'Pending Policy Confirmation (Demo)', scope: 'Configurable (Demo)', approval: 'Finance Approval Required Above Limit', status: 'Active' },
      { type: 'Fixed Amount Discount', basis: 'Fixed Amount (GHS)', limit: 'Pending Policy Confirmation (Demo)', scope: 'Configurable (Demo)', approval: 'Finance Approval Required Above Limit', status: 'Active' },
      { type: 'Staff Discount', basis: 'Percentage (%)', limit: 'Pending Policy Confirmation (Demo)', scope: 'Verified Hospital Staff', approval: 'HR / Finance Approval', status: 'Active' },
      { type: 'Promotional Discount', basis: 'Percentage (%)', limit: 'Not Configured', scope: 'Campaign-Specific', approval: 'Admin Configured', status: 'Active' },
      { type: 'Charity Discount', basis: 'Fixed Amount (GHS)', limit: 'Pending Policy Confirmation (Demo)', scope: 'Welfare Assessment', approval: 'Finance Manager Approval Mandatory', status: 'Active' },
      { type: 'Care Program Discount', basis: 'Fixed Amount (GHS)', limit: 'Plan-Configured', scope: 'Enrolled Program Members', approval: 'Auto-linked to Enrollment', status: 'Active' },
      { type: 'Subscription Discount', basis: 'Percentage (%)', limit: 'Plan-Configured', scope: 'Active Wellness Subscribers', approval: 'Plan-Configured', status: 'Active' }
    ];
    return `
      <div style="padding:12px 16px; background:#FAFBFB; border-bottom:1px solid var(--border-light); font-size:12px; color:var(--text-secondary);">
        <strong>Demo Configuration Notice:</strong> Discount limits and thresholds are read-only for billing staff and await final client policy confirmation.
      </div>
      <table class="table">
        <thead><tr><th>Discount Category</th><th>Calculation Basis</th><th>Discount Limit</th><th>Eligibility Scope</th><th>Approval Requirement</th><th>Status</th></tr></thead>
        <tbody>
          ${rules.map(r => `<tr><td><strong>${esc(r.type)}</strong></td><td>${esc(r.basis)}</td><td>${esc(r.limit)}</td><td>${esc(r.scope)}</td><td>${esc(r.approval)}</td><td>${MedoraComponents.renderBadge(r.status)}</td></tr>`).join('')}
        </tbody>
      </table>
    `;
  }

  function submitDraftRefund(refundId) {
    const state = MedoraStore.getState();
    const ref = state.refunds.find(r => r.id === refundId);
    if (!ref || ref.status !== 'Draft') return;
    ref.status = 'Pending Approval';
    state.financialApprovals.unshift({
      id: `APR-2026-${String(state.financialApprovals.length + 1).padStart(2, '0')}`,
      requestType: 'Refund Approval',
      sourceId: ref.id,
      patientName: ref.patientName,
      amount: ref.requestedAmount,
      requestedBy: ref.requestedBy,
      requestDate: MedoraData.today,
      reason: ref.reason,
      status: 'Pending',
      reviewer: null,
      decisionDate: null,
      decisionNote: ''
    });
    MedoraStore.addAuditLog({ category: 'Refund Processing', action: 'Refund Submitted for Approval', relatedRecord: ref.id, description: `Submitted draft refund ${ref.id} to Financial Approvals.` });
    MedoraStore.notify('refunds-updated');
    MedoraComponents.showToast(`Refund ${ref.id} submitted for approval.`, 'success');
    MedoraRouter.handleRouteChange();
  }

  function openProcessRefundModal(refundId) {
    const r = MedoraStore.getState().refunds.find(ref => ref.id === refundId);
    if (!r || r.status !== 'Approved' || !MedoraStore.getStaffProfile().permissions.canProcessRefund) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const methods = MedoraStore.paymentMethods();

    MedoraComponents.openModal({
      title: `Confirm Refund Processing — ${esc(r.id)}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; font-size:13px; line-height:1.8; margin-bottom:14px;">
          <div><strong>Patient:</strong> ${esc(r.patientName)}</div>
          <div><strong>Original Payment:</strong> <span class="text-mono">${esc(r.paymentId)}</span></div>
          <div><strong>Invoice Reference:</strong> <span class="text-mono">${esc(r.invoiceId)}</span></div>
          <div><strong>Approved Refund Amount:</strong> <strong class="amount-cell">${fmt(r.requestedAmount)}</strong></div>
        </div>
        <div class="form-grid">
          <label>Payout or failure reference <input class="form-control" id="pr-refund-reference" required></label>
          <label>Confirmed outcome <select class="form-control" id="pr-refund-outcome"><option>Completed</option><option>Failed</option></select></label>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Refund Payout Method <span class="required">*</span></label>
          <select class="form-control" id="pr-refund-method">
            ${methods.map(m => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
          </select>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-proc-ref">Record Refund Outcome</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-proc-ref').onclick = () => {
          const method = overlay.querySelector('#pr-refund-method').value;
          const res = MedoraStore.processRefundPayout(r.id, method, overlay.querySelector('#pr-refund-reference').value,
            overlay.querySelector('#pr-refund-outcome').value);
          if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Refund ${r.id} · ${res.refund.status} (${res.refund.refundTxRef}).`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openRefundDetailModal(refundId) {
    const r = MedoraStore.getState().refunds.find(x => x.id === refundId);
    if (!r) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Refund Details — ${esc(r.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Refund Reference:</strong> <span class="text-mono">${esc(r.id)}</span></div>
          <div><strong>Patient:</strong> ${esc(r.patientName)} (${esc(r.patientId)})</div>
          <div><strong>Invoice Reference:</strong> <span class="text-mono">${esc(r.invoiceId)}</span></div>
          <div><strong>Original Payment:</strong> <span class="text-mono">${esc(r.paymentId)}</span></div>
          <div><strong>Requested Amount:</strong> <span class="amount-cell">${fmt(r.requestedAmount)}</span></div>
          <div><strong>Reason:</strong> ${esc(r.reason)}</div>
          <div><strong>Requested By:</strong> ${esc(r.requestedBy)} (${esc(r.requestDate)})</div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(r.status)}</div>
          ${r.approvedBy ? `<div><strong>Approved By:</strong> ${esc(r.approvedBy)}</div>` : ''}
          ${r.processedBy ? `<div><strong>Processed By:</strong> ${esc(r.processedBy)} on ${esc(r.processedDate)}</div>` : ''}
          ${r.refundTxRef ? `<div><strong>Refund Transaction Ref:</strong> <span class="text-mono">${esc(r.refundTxRef)}</span> (${esc(r.refundMethod)})</div>` : ''}
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openDiscountDetailModal(discountId) {
    const d = MedoraStore.getState().discounts.find(x => x.id === discountId);
    if (!d) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    MedoraComponents.openModal({
      title: `Discount Details — ${esc(d.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Discount Reference:</strong> <span class="text-mono">${esc(d.id)}</span></div>
          <div><strong>Patient:</strong> ${esc(d.patientName)} (${esc(d.patientId)})</div>
          <div><strong>Invoice Reference:</strong> <span class="text-mono">${esc(d.invoiceId)}</span></div>
          <div><strong>Category:</strong> ${esc(d.discountType)} (${esc(d.valueType)}: ${d.valueType === 'Percentage' ? d.value + '%' : fmt(d.value)})</div>
          <div><strong>Calculated Discount:</strong> <span class="amount-cell">${fmt(d.calculatedAmount)}</span></div>
          <div><strong>Reason:</strong> ${esc(d.reason)}</div>
          <div><strong>Requested By:</strong> ${esc(d.requestedBy)} (${esc(d.requestDate)})</div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(d.status)}</div>
          ${d.approvedBy ? `<div><strong>Reviewed By:</strong> ${esc(d.approvedBy)}</div>` : ''}
        </div>
      `,
      footerHtml: `<button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal()">Close</button>`
    });
  }

  function openRefundModal(prePaymentId = '') {
    const state = MedoraStore.getState();
    const paidPayments = MedoraStore.getFacilityRecords(state.payments).filter(p => p.status === 'Paid');
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    if (paidPayments.length === 0) {
      MedoraComponents.showToast('No eligible paid payments available for refund.', 'info');
      return;
    }

    const selPay = paidPayments.find(p => p.id === prePaymentId) || paidPayments[0];

    MedoraComponents.openModal({
      title: 'Create Refund Request',
      size: 'lg',
      bodyHtml: `
        <form id="form-req-refund">
          <div class="form-group">
            <label class="form-label">Original Paid Payment <span class="required">*</span></label>
            <select class="form-control" id="rr-pay" required>
              ${paidPayments.map(p => `<option value="${esc(p.id)}" ${p.id === selPay.id ? 'selected' : ''}>${esc(p.id)} — ${esc(p.patientName)} (${esc(p.invoiceId)} · ${fmt(p.amount)})</option>`).join('')}
            </select>
          </div>
          <div id="rr-pay-summary" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;"></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Requested Refund Amount (GHS) <span class="required">*</span></label>
              <input type="number" step="0.01" min="0.01" class="form-control" id="rr-amt" required />
            </div>
            <div class="form-group">
              <label class="form-label">Submission Mode</label>
              <select class="form-control" id="rr-mode">
                <option value="submit">Submit for Approval (Pending Approval)</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Refund Reason <span class="required">*</span></label>
            <textarea class="form-control" id="rr-reason" rows="2" placeholder="Specify reason for refund..." required></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-rr">Submit Refund Request</button>
      `,
      onRender: (overlay) => {
        const paySel = overlay.querySelector('#rr-pay');
        const sumBox = overlay.querySelector('#rr-pay-summary');
        const amtInp = overlay.querySelector('#rr-amt');

        const updatePaySummary = () => {
          const pay = paidPayments.find(p => p.id === paySel.value);
          if (!pay) return;
          const s = MedoraStore.getPaymentRefundSummary(pay.id);
          sumBox.innerHTML = `
            <div><strong>Patient:</strong> ${esc(pay.patientName)}</div>
            <div><strong>Payment / Invoice:</strong> <span class="text-mono">${esc(pay.id)} / ${esc(pay.invoiceId)}</span></div>
            <div><strong>Original Payment:</strong> <span class="amount-cell">${fmt(s.originalAmount)}</span> (${esc(pay.method)})</div>
            <div><strong>Processed Refunds:</strong> <span class="amount-cell">${fmt(s.processedAmount)}</span></div>
            <div><strong>Pending Refunds:</strong> <span class="amount-cell">${fmt(s.pendingAmount)}</span></div>
            <div><strong>Remaining Eligible:</strong> <strong class="amount-cell">${fmt(s.remainingEligible)}</strong></div>
          `;
          amtInp.max = s.remainingEligible;
          if (!amtInp.value || parseFloat(amtInp.value) > s.remainingEligible) {
            amtInp.value = s.remainingEligible > 0 ? s.remainingEligible.toFixed(2) : '';
          }
        };

        paySel.onchange = updatePaySummary;
        updatePaySummary();

        overlay.querySelector('#btn-submit-rr').onclick = () => {
          const paymentId = paySel.value;
          const amount = parseFloat(amtInp.value);
          const reason = overlay.querySelector('#rr-reason').value.trim();
          const saveAsDraft = overlay.querySelector('#rr-mode').value === 'draft';
          if (!reason || !amount) { MedoraComponents.showToast('Enter refund amount and reason.', 'warning'); return; }
          const res = MedoraStore.createRefundRequest({ paymentId, amount, reason, saveAsDraft });
          if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Refund request ${res.refund.id} (${res.refund.status}).`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openDiscountModal() {
    const invs = MedoraStore.getFacilityRecords(MedoraStore.getState().invoices).filter(i => i.status !== 'Cancelled' && i.status !== 'Paid');
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    const categoryBasisMap = {
      'Percentage Discount': 'Percentage',
      'Fixed Amount Discount': 'Fixed Amount',
      'Staff Discount': 'Percentage',
      'Promotional Discount': 'Percentage',
      'Charity Discount': 'Fixed Amount',
      'Care Program Discount': 'Fixed Amount',
      'Subscription Discount': 'Percentage'
    };

    MedoraComponents.openModal({
      title: 'Request Invoice Discount',
      size: 'lg',
      bodyHtml: `
        <form id="form-req-disc">
          <div class="form-group">
            <label class="form-label">Target Invoice <span class="required">*</span></label>
            <select class="form-control" id="dr-inv" required>
              ${invs.map(i => `<option value="${esc(i.id)}">${esc(i.id)} — ${esc(i.patientName)} (Balance: ${fmt(i.outstandingBalance)})</option>`).join('')}
            </select>
          </div>
          <div id="dr-inv-summary" style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:12.5px; display:grid; grid-template-columns:1fr 1fr; gap:6px 14px;"></div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Discount Category <span class="required">*</span></label>
              <select class="form-control" id="dr-type">
                ${Object.keys(categoryBasisMap).map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Calculation Method (Configured)</label>
              <input type="text" class="form-control" id="dr-vtype" value="Percentage" readonly />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" id="dr-val-label">Discount Percentage (%) <span class="required">*</span></label>
            <input type="number" step="0.01" min="0.01" class="form-control" id="dr-val" value="10" required />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label class="form-label">Reason <span class="required">*</span></label>
            <textarea class="form-control" id="dr-reason" rows="2" required placeholder="Explain discount justification..."></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-submit-dr">Submit Discount Request</button>
      `,
      onRender: (overlay) => {
        const invSel = overlay.querySelector('#dr-inv');
        const typeSel = overlay.querySelector('#dr-type');
        const vTypeInp = overlay.querySelector('#dr-vtype');
        const valLbl = overlay.querySelector('#dr-val-label');
        const valInp = overlay.querySelector('#dr-val');
        const sumBox = overlay.querySelector('#dr-inv-summary');

        const updatePreview = () => {
          const basis = categoryBasisMap[typeSel.value] || 'Fixed Amount';
          vTypeInp.value = basis;
          valLbl.innerHTML = basis === 'Percentage'
            ? 'Discount Percentage (%) <span class="required">*</span>'
            : 'Discount Amount (GHS) <span class="required">*</span>';

          const inv = invs.find(i => i.id === invSel.value);
          if (!inv) return;
          const v = parseFloat(valInp.value) || 0;
          const proposed = basis === 'Percentage' ? MedoraStore.roundMoney((inv.subtotal * v) / 100) : MedoraStore.roundMoney(v);
          const revTotal = MedoraStore.roundMoney(Math.max(0, inv.totalAmount - proposed));
          const revBal = MedoraStore.roundMoney(Math.max(0, inv.outstandingBalance - proposed));
          sumBox.innerHTML = `
            <div><strong>Original Invoice Total:</strong> <span class="amount-cell">${fmt(inv.totalAmount)}</span></div>
            <div><strong>Existing Discounts:</strong> <span class="amount-cell">${fmt(inv.discountAmount)}</span></div>
            <div><strong>Amount Paid:</strong> <span class="amount-cell">${fmt(inv.paidAmount)}</span></div>
            <div><strong>Current Balance:</strong> <span class="amount-cell">${fmt(inv.outstandingBalance)}</span></div>
            <div><strong>Proposed Discount:</strong> <strong class="amount-cell">${fmt(proposed)}</strong></div>
            <div><strong>Expected Balance (After Approval):</strong> <strong class="amount-cell">${fmt(revBal)}</strong> (Total: ${fmt(revTotal)})</div>
          `;
        };

        invSel.onchange = updatePreview;
        typeSel.onchange = updatePreview;
        valInp.oninput = updatePreview;
        updatePreview();

        overlay.querySelector('#btn-submit-dr').onclick = () => {
          const invoiceId = invSel.value;
          const discountType = typeSel.value;
          const valueType = vTypeInp.value;
          const value = parseFloat(valInp.value);
          const reason = overlay.querySelector('#dr-reason').value.trim();
          if (!reason || !value) { MedoraComponents.showToast('Enter discount value and reason.', 'warning'); return; }
          const res = MedoraStore.createDiscountRequest({ invoiceId, discountType, valueType, value, reason });
          if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Discount request ${res.discount.id} sent to Financial Approvals.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openLinkedApproval(sourceId) {
    const requests = MedoraStore.getState().financialApprovals.filter(a => a.sourceId === sourceId);
    const request = requests.find(a => a.status === 'Pending') || requests[0];
    if (!request) return MedoraComponents.showToast('No linked approval request is available.', 'info');
    MedoraRouter.navigate(`financial-approvals?approvalId=${encodeURIComponent(request.id)}`);
  }

  return {
    openLinkedApproval,
    render,
    switchTab,
    submitDraftRefund,
    openProcessRefundModal,
    openRefundDetailModal,
    openDiscountDetailModal,
    openRefundModal,
    openDiscountModal
  };
})();
