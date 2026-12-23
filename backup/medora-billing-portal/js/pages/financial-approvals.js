/**
 * MEDORA BILLING PORTAL — FINANCIAL APPROVALS (BILL-P1-019)
 * Tabs: Pending Approvals, Approved, Rejected, Approval History.
 * Supports all 5 approval workflows: Discount, Refund, Bill Cancellation, Payment Void, Insurance Claim Approval.
 */

window.FinancialApprovalsPage = (function() {
  'use strict';

  function isOwnRequest(request, staff) {
    return request.requestedById === staff.staffId || request.requestedBy?.split(' (')[0] === staff.name;
  }

  let activeTab = 'pending'; // 'pending' | 'approved' | 'rejected' | 'history'
  let searchQuery = '';
  let typeFilter = 'all';

  function render(container, params = {}) {
    if (params.approvalId) queueMicrotask(() => openDetail(params.approvalId));
    if (params && params.tab) activeTab = params.tab;
    const ic = MedoraComponents.getIcon;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const staff = MedoraStore.getStaffProfile();
    const all = MedoraStore.getState().financialApprovals;

    const counts = {
      pending: all.filter(a => a.status === 'Pending').length,
      approved: all.filter(a => a.status === 'Approved').length,
      rejected: all.filter(a => a.status === 'Rejected').length,
      history: all.length
    };

    const filtered = all.filter(a => {
      if (activeTab === 'pending' && a.status !== 'Pending') return false;
      if (activeTab === 'approved' && a.status !== 'Approved') return false;
      if (activeTab === 'rejected' && a.status !== 'Rejected') return false;
      if (typeFilter !== 'all' && a.requestType !== typeFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (q && !a.id.toLowerCase().includes(q) && !a.patientName.toLowerCase().includes(q) && !a.sourceId.toLowerCase().includes(q)) return false;
      return true;
    });

    const showDecisionCols = activeTab !== 'pending';

    container.innerHTML = `
      <div class="page-header">
        <div class="page-title-group">
          <h1 class="page-title">Financial Approvals</h1>
          <p class="page-subtitle">Centralized authorization queue for discounts, refunds, bill cancellations, payment voids, and insurance claims.</p>
        </div>
      </div>

      <div class="tabs-header">
        <button class="tab-btn ${activeTab === 'pending' ? 'active' : ''}" onclick="FinancialApprovalsPage.switchTab('pending')">Pending Approvals <span class="tab-count">${counts.pending}</span></button>
        <button class="tab-btn ${activeTab === 'approved' ? 'active' : ''}" onclick="FinancialApprovalsPage.switchTab('approved')">Approved <span class="tab-count">${counts.approved}</span></button>
        <button class="tab-btn ${activeTab === 'rejected' ? 'active' : ''}" onclick="FinancialApprovalsPage.switchTab('rejected')">Rejected <span class="tab-count">${counts.rejected}</span></button>
        <button class="tab-btn ${activeTab === 'history' ? 'active' : ''}" onclick="FinancialApprovalsPage.switchTab('history')">Approval History <span class="tab-count">${counts.history}</span></button>
      </div>

      <div class="filter-bar">
        <div class="search-input-wrapper">
          <span class="search-icon">${ic('search')}</span>
          <input type="text" class="form-control" id="fa-search" placeholder="Search request ID, patient name, or source reference..." value="${esc(searchQuery)}" />
        </div>
        <select class="form-control" id="fa-type" style="width:auto; min-width:190px;">
          <option value="all">All Request Types</option>
          <option value="Refund Approval" ${typeFilter === 'Refund Approval' ? 'selected' : ''}>Refund Approval</option>
          <option value="Insurance Write-Off" ${typeFilter === 'Insurance Write-Off' ? 'selected' : ''}>Insurance Write-Off</option>
          <option value="Discount Approval" ${typeFilter === 'Discount Approval' ? 'selected' : ''}>Discount Approval</option>
          <option value="Bill Cancellation" ${typeFilter === 'Bill Cancellation' ? 'selected' : ''}>Bill Cancellation</option>
          <option value="Payment Void" ${typeFilter === 'Payment Void' ? 'selected' : ''}>Payment Void</option>
          <option value="Insurance Claim Approval" ${typeFilter === 'Insurance Claim Approval' ? 'selected' : ''}>Insurance Claim Approval</option>
        </select>
      </div>

      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Request Type</th>
                <th>Source Ref</th>
                <th>Patient</th>
                <th>Amount</th>
                <th>Requested By</th>
                <th>Date</th>
                <th>Reason</th>
                ${showDecisionCols ? '<th>Decision By & Remarks</th>' : ''}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="${showDecisionCols ? 11 : 10}" style="text-align:center; padding:24px;">No approval requests in this view.</td></tr>` : filtered.map(a => {
                const isSelf = isOwnRequest(a, staff);
                const canDecide = a.status === 'Pending' && staff.permissions.canApproveFinancials && !isSelf;
                return `
                  <tr>
                    <td class="text-mono semibold">${esc(a.id)}</td>
                    <td>${esc(a.requestType)}</td>
                    <td class="text-mono">${esc(a.sourceId)}</td>
                    <td>${a.patientId ? MedoraComponents.renderPatientNameLink(a.patientName, a.patientId) : esc(a.patientName)}</td>
                    <td class="amount-cell">${fmt(a.amount)}</td>
                    <td>${esc(a.requestedBy)}</td>
                    <td>${esc(a.requestDate)}</td>
                    <td>${esc(a.reason)}</td>
                    ${showDecisionCols ? `<td>${a.reviewer ? `<strong>${esc(a.reviewer)}</strong><br/><span class="text-sub">${esc(a.decisionDate || '')}${a.decisionNote ? ' · ' + esc(a.decisionNote) : ''}</span>` : '-'}</td>` : ''}
                    <td>${MedoraComponents.renderBadge(a.status)}</td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn btn-secondary btn-sm" title="View Request Details" onclick="FinancialApprovalsPage.openDetail('${a.id}')">${ic('eye')}</button>
                        ${canDecide ? `
                          <button type="button" class="btn btn-primary btn-sm" onclick="FinancialApprovalsPage.openApproveModal('${a.id}')">Approve</button>
                          <button type="button" class="btn btn-outline-danger btn-sm" onclick="FinancialApprovalsPage.openRejectModal('${a.id}')">Reject</button>
                        ` : (a.status === 'Pending' && isSelf ? `<span class="text-sub" title="Users cannot approve their own requests">Self-Submitted</span>` : '')}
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

    container.querySelector('#fa-search').oninput = (e) => { searchQuery = e.target.value; MedoraComponents.preserveSearchFocus(e, () => render(container)); };
    container.querySelector('#fa-type').onchange = (e) => { typeFilter = e.target.value; render(container); };
  }

  function switchTab(tab) {
    activeTab = tab;
    MedoraRouter.navigate(`financial-approvals?tab=${tab}`);
  }

  function openApproveModal(approvalId) {
    const a = MedoraStore.getState().financialApprovals.find(ap => ap.id === approvalId);
    const staff = MedoraStore.getStaffProfile();
    if (!a || a.status !== 'Pending' || !staff.permissions.canApproveFinancials || isOwnRequest(a, staff)) return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    MedoraComponents.openModal({
      title: `Confirm Approval — ${esc(a.id)}`,
      bodyHtml: `
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:13px; line-height:1.8;">
          <div><strong>Request Type:</strong> ${esc(a.requestType)}</div>
          <div><strong>Patient:</strong> ${esc(a.patientName)}</div>
          <div><strong>Source Reference:</strong> <span class="text-mono">${esc(a.sourceId)}</span></div>
          <div><strong>Requested Amount:</strong> <strong class="amount-cell">${fmt(a.amount)}</strong></div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Approval Remarks (Optional)</label>
          <input type="text" class="form-control" id="apr-note" placeholder="Optional authorization remarks..." />
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" id="btn-confirm-apr">Confirm Approval</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-apr').onclick = () => {
          const note = overlay.querySelector('#apr-note').value.trim();
          const res = MedoraStore.processApproval(a.id, 'Approved', note || 'Approved by authorized finance officer');
          if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Request ${a.id} approved and source record updated.`, 'success');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openRejectModal(approvalId) {
    const a = MedoraStore.getState().financialApprovals.find(ap => ap.id === approvalId);
    if (!a || a.status !== 'Pending') return;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;

    MedoraComponents.openModal({
      title: `Confirm Rejection — ${esc(a.id)}`,
      bodyHtml: `
        <div style="background:#FFF8F8; border:1px solid #FECACA; border-radius:6px; padding:12px 14px; margin-bottom:14px; font-size:13px; line-height:1.8;">
          <div><strong>Request Type:</strong> ${esc(a.requestType)} · <strong>Patient:</strong> ${esc(a.patientName)}</div>
          <div><strong>Source Ref:</strong> <span class="text-mono">${esc(a.sourceId)}</span> · <strong>Amount:</strong> <span class="amount-cell">${fmt(a.amount)}</span></div>
        </div>
        <div class="form-group" style="margin-bottom:0;">
          <label class="form-label">Rejection Reason <span class="required">*</span></label>
          <textarea class="form-control" id="rej-note" rows="2" placeholder="Provide mandatory reason for rejecting this request..." required></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-rej">Confirm Rejection</button>
      `,
      onRender: (overlay) => {
        overlay.querySelector('#btn-confirm-rej').onclick = () => {
          const note = overlay.querySelector('#rej-note').value.trim();
          if (!note) { MedoraComponents.showToast('Rejection reason is mandatory.', 'warning'); return; }
          const res = MedoraStore.processApproval(a.id, 'Rejected', note);
          if (!res.ok) { MedoraComponents.showToast(res.error, 'error'); return; }
          MedoraComponents.closeModal();
          MedoraComponents.showToast(`Request ${a.id} rejected.`, 'warning');
          MedoraRouter.handleRouteChange();
        };
      }
    });
  }

  function openDetail(approvalId) {
    const state = MedoraStore.getState();
    const a = state.financialApprovals.find(ap => ap.id === approvalId);
    if (!a) return;
    const staff = MedoraStore.getStaffProfile();
    const reference = state.refunds.find(r => r.id === a.sourceId)?.paymentId ||
      state.discounts.find(d => d.id === a.sourceId)?.invoiceId ||
      state.insuranceClaims.find(c => c.id === a.sourceId)?.invoiceId || a.sourceId;
    const patientId = a.patientId || state.refunds.find(r => r.id === a.sourceId)?.patientId;
    const pt = patientId ? MedoraStore.getPatientById(patientId) : null;
    const esc = MedoraComponents.escapeHtml;
    const fmt = MedoraStore.formatMoney;
    const isSelf = isOwnRequest(a, staff);
    const canDecide = a.status === 'Pending' && staff.permissions.canApproveFinancials && !isSelf;

    MedoraComponents.openModal({
      title: `Approval Request Details — ${esc(a.id)}`,
      bodyHtml: `
        <div style="font-size:13px; line-height:1.85;">
          <div><strong>Request ID:</strong> <span class="text-mono">${esc(a.id)}</span></div>
          <div><strong>Request Type:</strong> ${esc(a.requestType)}</div>
          <div><strong>Source Reference:</strong> <span class="text-mono">${esc(a.sourceId)}</span></div>
          <div><strong>Original Transaction:</strong> <span class="text-mono">${esc(reference)}</span></div>
          <div><strong>Patient:</strong> ${esc(a.patientName)} ${pt ? `(<span class="text-mono">${esc(pt.universalMedoraId || pt.id)}</span>)` : ''}</div>
          <div><strong>Assigned Facility:</strong> ${esc(MedoraData.facilities.find(f => f.id === (a.facilityId || pt?.facilityId))?.name || staff.assignedCenter)}</div>
          <div><strong>Requested Amount:</strong> <span class="amount-cell">${fmt(a.amount)}</span></div>
          <div><strong>Requested By:</strong> ${esc(a.requestedBy)} (${esc(a.requesterRole || 'Staff')})</div>
          <div><strong>Request Date:</strong> ${esc(a.requestDate)}</div>
          <div><strong>Reason:</strong> ${esc(a.reason)}</div>
          <div><strong>Status:</strong> ${MedoraComponents.renderBadge(a.status)}</div>
          <div><strong>Approval History:</strong> ${a.reviewer ? `${esc(a.status)} by ${esc(a.reviewer)} on ${esc(a.decisionDate)}` : 'Awaiting decision'}</div>
          ${a.decisionNote ? `<div><strong>Decision Remarks:</strong> ${esc(a.decisionNote)}</div>` : ''}
          ${a.status === 'Pending' && isSelf ? `<div class="form-hint" style="color:var(--critical-text); margin-top:8px;">Self-approval is prohibited: another authorized finance approver must review this request.</div>` : ''}
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" onclick="MedoraComponents.closeModal()">Close</button>
        ${canDecide ? `
          <button type="button" class="btn btn-outline-danger" onclick="MedoraComponents.closeModal(); FinancialApprovalsPage.openRejectModal('${a.id}')">Reject</button>
          <button type="button" class="btn btn-primary" onclick="MedoraComponents.closeModal(); FinancialApprovalsPage.openApproveModal('${a.id}')">Approve</button>
        ` : ''}
      `
    });
  }

  return { render, switchTab, openApproveModal, openRejectModal, openDetail };
})();
