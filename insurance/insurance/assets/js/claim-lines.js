/**
 * CLAIM-LINES.JS — INS-P1-017 Claim Line Status Tracking
 * Service-level adjudication tracking, line financial calculations,
 * claim-level aggregation, and line-level simulated synchronization.
 */
const ClaimLineEngine = {
  round2(val) {
    return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
  },

  computeLineMetrics(line) {
    const claimed = Math.max(0, this.round2(line.claimedAmount || 0));
    const isPending = line.lineStatus === "Pending";
    const approved = isPending ? null : Math.max(0, this.round2(line.approvedAmount || 0));
    const disallowed = isPending ? 0 : Math.max(0, this.round2(claimed - approved));
    const pendingDecision = isPending ? claimed : 0;
    const paid = Math.max(0, this.round2(line.reportedPaidAmount || 0));
    const outstanding = isPending ? 0 : Math.max(0, this.round2(approved - paid));
    const isPartial = !isPending && approved > 0 && approved < claimed;

    return {
      claimed,
      approved,
      disallowed,
      pendingDecision,
      paid,
      outstanding,
      isPartial
    };
  },

  aggregateClaim(claim) {
    const lines = claim.claimLines || [];
    if (!lines.length) {
      return {
        hasLines: false,
        lineAllocationPending: true,
        totalLines: 0,
        pendingLines: 0,
        approvedLines: 0,
        rejectedLines: 0,
        paidLines: 0,
        totalClaimed: claim.proposedClaimAmount || 0,
        totalApproved: claim.approvedAmount || 0,
        totalDisallowed: claim.disallowedAmount || 0,
        totalPending: 0,
        totalPaid: claim.reportedPaidAmount || 0,
        totalOutstanding: Math.max(0, (claim.approvedAmount || 0) - (claim.reportedPaidAmount || 0)),
        hasDiscrepancy: false
      };
    }

    let totalClaimed = 0, totalApproved = 0, totalDisallowed = 0, totalPending = 0, totalPaid = 0, totalOutstanding = 0;
    let pendingLines = 0, approvedLines = 0, rejectedLines = 0, paidLines = 0;

    lines.forEach(l => {
      const m = this.computeLineMetrics(l);
      totalClaimed = this.round2(totalClaimed + m.claimed);
      if (l.lineStatus === "Pending") {
        pendingLines++;
        totalPending = this.round2(totalPending + m.pendingDecision);
      } else if (l.lineStatus === "Rejected") {
        rejectedLines++;
        totalDisallowed = this.round2(totalDisallowed + m.disallowed);
      } else if (l.lineStatus === "Paid") {
        paidLines++;
        totalApproved = this.round2(totalApproved + (m.approved || 0));
        totalDisallowed = this.round2(totalDisallowed + m.disallowed);
        totalPaid = this.round2(totalPaid + m.paid);
        totalOutstanding = this.round2(totalOutstanding + m.outstanding);
      } else {
        approvedLines++;
        totalApproved = this.round2(totalApproved + (m.approved || 0));
        totalDisallowed = this.round2(totalDisallowed + m.disallowed);
        totalPaid = this.round2(totalPaid + m.paid);
        totalOutstanding = this.round2(totalOutstanding + m.outstanding);
      }
    });

    const hasDiscrepancy = claim.approvedAmount > 0 && Math.abs(totalApproved - claim.approvedAmount) > 1;

    return {
      hasLines: true,
      lineAllocationPending: false,
      totalLines: lines.length,
      pendingLines,
      approvedLines,
      rejectedLines,
      paidLines,
      totalClaimed,
      totalApproved,
      totalDisallowed,
      totalPending,
      totalPaid,
      totalOutstanding,
      hasDiscrepancy
    };
  }
};

const ClaimLinesView = {
  searchText: "",
  filterStatus: "All",

  getLineBadgeClass(status) {
    const map = {
      "Pending": "cl-processing",
      "Approved": "cl-approved",
      "Rejected": "cl-rejected",
      "Paid": "cl-paid"
    };
    return map[status] || "cl-not-submitted";
  },

  renderSection(claim) {
    const agg = ClaimLineEngine.aggregateClaim(claim);
    if (!agg.hasLines) {
      return `
        <div class="elig-banner elig-banner-info">
          <i data-lucide="info"></i>
          <span><strong>Line-Level Allocation Pending:</strong> Line-Level Decision Not Available for this claim. Claim-level financial totals are preserved.</span>
        </div>
      `;
    }

    const q = this.searchText.toLowerCase();
    const lines = (claim.claimLines || []).filter(l => {
      if (this.filterStatus !== "All" && l.lineStatus !== this.filterStatus) return false;
      if (q && !`${l.claimLineId} ${l.serviceCode} ${l.serviceDescription}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      ${agg.hasDiscrepancy ? `<div class="elig-banner elig-banner-warning"><i data-lucide="alert-triangle"></i><span><strong>Financial Discrepancy Requires Review:</strong> Sum of line-level approved amounts (${ReconciliationEngine.formatINR2(agg.totalApproved)}) differs from claim-level approved amount (${ReconciliationEngine.formatINR2(claim.approvedAmount)}).</span></div>` : ""}

      <div class="cv-kpi-grid" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Total Claimed</div><div class="fin-amount">${ReconciliationEngine.formatINR2(agg.totalClaimed)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Total Approved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(agg.totalApproved)}</div></div>
        <div class="fin-box"><div class="fin-label">Rejected / Disallowed</div><div class="fin-amount" style="color:#DC2626;">${ReconciliationEngine.formatINR2(agg.totalDisallowed)}</div></div>
        <div class="fin-box"><div class="fin-label">Reported Paid</div><div class="fin-amount" style="color:#065F46;">${ReconciliationEngine.formatINR2(agg.totalPaid)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Outstanding Approved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(agg.totalOutstanding)}</div></div>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <input type="text" id="clLineSearch" class="ins-input" style="width:240px; height:32px;" placeholder="Search Line ID, Code, Service..." value="${Utils.escapeHtml(this.searchText)}" oninput="ClaimLinesView.searchText=this.value; ClaimTrackingModule.renderTrackDetails(AppLayout.getModuleContainer());">
          <select class="ins-select" style="width:150px; height:32px;" onchange="ClaimLinesView.filterStatus=this.value; ClaimTrackingModule.renderTrackDetails(AppLayout.getModuleContainer());">
            <option value="All" ${this.filterStatus === "All" ? "selected" : ""}>All Line Statuses</option>
            ${["Pending", "Approved", "Rejected", "Paid"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>
        <div style="font-size:11.5px; color:#6B7280;">
          Total: <strong>${agg.totalLines}</strong> &bull; Approved: <strong>${agg.approvedLines}</strong> &bull; Paid: <strong>${agg.paidLines}</strong> &bull; Rejected: <strong>${agg.rejectedLines}</strong> &bull; Pending: <strong>${agg.pendingLines}</strong>
        </div>
      </div>

      <div class="table-scroll" style="border:1px solid #E5E7EB; border-radius:8px;">
        <table class="ins-table" style="min-width:960px;">
          <thead>
            <tr>
              <th>Line ID</th><th>Date</th><th>Code</th><th>Service Description</th><th class="num">Qty</th>
              <th class="num">Claimed</th><th class="num">Approved</th><th class="num">Disallowed</th><th class="num">Paid</th><th class="num">Outstanding</th>
              <th>Line Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${lines.map(l => {
              const m = ClaimLineEngine.computeLineMetrics(l);
              return `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(l.claimLineId)}</td>
                  <td>${Utils.formatDate(l.serviceDate)}</td>
                  <td class="font-mono">${Utils.escapeHtml(l.serviceCode)}</td>
                  <td style="font-weight:600;">${Utils.escapeHtml(l.serviceDescription)}</td>
                  <td class="num">${l.quantity}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(m.claimed)}</td>
                  <td class="num">${m.approved === null ? "Pending Decision" : ReconciliationEngine.formatINR2(m.approved)}</td>
                  <td class="num" style="color:${m.disallowed > 0 ? "#DC2626" : "#6B7280"};">${ReconciliationEngine.formatINR2(m.disallowed)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(m.paid)}</td>
                  <td class="num" style="font-weight:600;">${ReconciliationEngine.formatINR2(m.outstanding)}</td>
                  <td>
                    <span class="cl-badge ${this.getLineBadgeClass(l.lineStatus)}">${Utils.escapeHtml(l.lineStatus)}</span>
                    ${m.isPartial ? `<span class="type-badge" style="margin-left:4px; background:#FFFBEB; color:#92400E;">Partial</span>` : ""}
                  </td>
                  <td>
                    <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="ClaimLinesView.openLineModal('${Utils.escapeHtml(claim.claimId)}', '${Utils.escapeHtml(l.claimLineId)}')">View Line Details</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  openLineModal(claimId, lineId) {
    const claim = ClaimCreationData.getCreatedClaims().find(c => c.claimId === claimId);
    if (!claim) return;
    const line = (claim.claimLines || []).find(l => l.claimLineId === lineId);
    if (!line) return;
    const m = ClaimLineEngine.computeLineMetrics(line);
    const hist = line.lineStatusHistory || [];

    AppLayout.openModal(
      `Claim Line Details — ${line.claimLineId}`,
      `
        <div class="elig-grid-2" style="margin-bottom:12px;">
          <div><div class="detail-kv-label">Service</div><div class="detail-kv-val">${Utils.escapeHtml(line.serviceDescription)} (${Utils.escapeHtml(line.serviceCode)})</div></div>
          <div><div class="detail-kv-label">Line Status</div><div class="detail-kv-val"><span class="cl-badge ${this.getLineBadgeClass(line.lineStatus)}">${Utils.escapeHtml(line.lineStatus)}</span></div></div>
          <div><div class="detail-kv-label">Claimed Amount</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(m.claimed)}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${m.approved === null ? "Pending Decision" : ReconciliationEngine.formatINR2(m.approved)}</div></div>
          <div><div class="detail-kv-label">Disallowed Amount</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(m.disallowed)}</div></div>
          <div><div class="detail-kv-label">Reported Paid / Outstanding</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(m.paid)} / ${ReconciliationEngine.formatINR2(m.outstanding)}</div></div>
          ${line.rejectionReason ? `<div style="grid-column:span 2;"><div class="detail-kv-label">Rejection / Adjustment Reason</div><div class="detail-kv-val" style="color:#991B1B;">${Utils.escapeHtml(line.rejectionReason)}</div></div>` : ""}
        </div>
        <div style="font-size:11.5px; font-weight:700; margin-bottom:6px;">Line Status History</div>
        <div style="max-height:150px; overflow-y:auto;">
          ${hist.map(h => `<div class="elig-checklist-row"><span>${Utils.escapeHtml(h.previousStatus)} &rarr; <strong>${Utils.escapeHtml(h.newStatus)}</strong> (${Utils.escapeHtml(h.dateTime)})</span><span class="type-badge">${Utils.escapeHtml(h.source)}</span></div>`).join("") || `<p style="font-size:12px; color:#6B7280;">No line status transitions recorded.</p>`}
        </div>
      `,
      `<button type="button" class="ins-btn ins-btn-primary" onclick="AppLayout.closeModal()">Close</button>`
    );
  }
};
