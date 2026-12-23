/**
 * PARTIAL-APPROVAL.JS — INS-P1-018 Partial Approval Management
 * Integrated inside Claim Tracking (Partially Approved filter + Manage Partial Approval workspace).
 */
const PartialApprovalModule = {
  activeClaimId: null,
  activeTab: "overview",

  RESOLUTION_METHODS: [
    "Insurer Clarification Required",
    "Additional Supporting Documents Required",
    "Billing Correction Required",
    "Coding Correction Required",
    "Eligible Line Resubmission",
    "Confirmed Patient Responsibility",
    "Authorized Contractual Adjustment",
    "Approved Write-Off",
    "Additional Insurer Approval",
    "Awaiting Payment",
    "Unable to Resolve"
  ],

  renderSummaryStrip(claims) {
    const partial = claims.filter(c => c.insurerProcessingStatus === "Partially Approved");
    const totClaimed = partial.reduce((s, c) => s + (c.proposedClaimAmount || 0), 0);
    const totApproved = partial.reduce((s, c) => s + (c.approvedAmount || 0), 0);
    const totDisallowed = partial.reduce((s, c) => s + Math.max(0, (c.proposedClaimAmount || 0) - (c.approvedAmount || 0)), 0);
    const totOutstanding = partial.reduce((s, c) => s + Math.max(0, (c.approvedAmount || 0) - (c.reportedPaidAmount || 0)), 0);

    return `
      <div class="cv-kpi-grid" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Partially Approved Claims</div><div class="fin-amount">${partial.length}</div></div>
        <div class="fin-box"><div class="fin-label">Total Claimed</div><div class="fin-amount">${ReconciliationEngine.formatINR2(totClaimed)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Total Approved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(totApproved)}</div></div>
        <div class="fin-box"><div class="fin-label">Total Disallowed</div><div class="fin-amount" style="color:#DC2626;">${ReconciliationEngine.formatINR2(totDisallowed)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Outstanding Approved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(totOutstanding)}</div></div>
      </div>
    `;
  },

  openWorkspace(claimId) {
    this.activeClaimId = claimId;
    this.activeTab = "overview";
    ClaimTrackingModule.mode = "partial";
    this.renderWorkspace(AppLayout.getModuleContainer());
  },

  backToTracking() {
    ClaimTrackingModule.mode = "list";
    this.activeClaimId = null;
    ClaimTrackingModule.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderWorkspace(container) {
    const c = ClaimCreationData.getCreatedClaims().find(cl => cl.claimId === this.activeClaimId);
    if (!c) return;

    const appAmt = c.approvedAmount || 0;
    const paidAmt = c.reportedPaidAmount || 0;
    const disallowed = Math.max(0, (c.proposedClaimAmount || 0) - appAmt);
    const outstandingApp = Math.max(0, appAmt - paidAmt);
    const appPct = c.proposedClaimAmount > 0 ? `${((appAmt / c.proposedClaimAmount) * 100).toFixed(1)}%` : "Not Available";
    const pa = c.partialApproval || { resolutionStatus: "Pending Review", resolutionHistory: [], followUpHistory: [] };

    const tabs = [
      { id: "overview", label: "Overview & Decision" },
      { id: "lines", label: "Claim Line Decisions" },
      { id: "balances", label: "Outstanding Balances" },
      { id: "history", label: "Resolution History" }
    ];

    let tabBody = "";
    if (this.activeTab === "overview") {
      tabBody = `
        <div class="elig-grid-4" style="margin-bottom:14px;">
          <div class="fin-box"><div class="fin-label">Original Claim</div><div class="fin-amount">${ReconciliationEngine.formatINR2(c.proposedClaimAmount)}</div></div>
          <div class="fin-box fin-box-insurer"><div class="fin-label">Approved (${appPct})</div><div class="fin-amount">${ReconciliationEngine.formatINR2(appAmt)}</div></div>
          <div class="fin-box"><div class="fin-label">Disallowed Amount</div><div class="fin-amount" style="color:#DC2626;">${ReconciliationEngine.formatINR2(disallowed)}</div></div>
          <div class="fin-box fin-box-patient"><div class="fin-label">Outstanding Approved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(outstandingApp)}</div></div>
        </div>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Insurer Claim Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(c.insurerClaimReference || "—")}</div></div>
          <div><div class="detail-kv-label">Insurer Status</div><div class="detail-kv-val"><span class="cl-badge cl-partially-approved">${Utils.escapeHtml(c.insurerProcessingStatus)}</span></div></div>
          <div><div class="detail-kv-label">Resolution Status</div><div class="detail-kv-val"><span class="type-badge">${Utils.escapeHtml(pa.resolutionStatus)}</span></div></div>
          <div style="grid-column:span 3;"><div class="detail-kv-label">Approval Conditions / Remarks</div><div class="detail-kv-val">${Utils.escapeHtml(c.approvalConditions || "Review disallowed lines for financial disposition or eligible correction.")}</div></div>
        </div>
      `;
    } else if (this.activeTab === "lines") {
      const lines = c.claimLines || [];
      tabBody = `
        <div class="table-scroll">
          <table class="ins-table" style="min-width:840px;">
            <thead><tr><th>Line ID</th><th>Service</th><th class="num">Claimed</th><th class="num">Approved</th><th class="num">Disallowed</th><th>Rejection Reason</th><th>Proposed Resolution</th><th>Action</th></tr></thead>
            <tbody>
              ${lines.map(l => {
                const m = ClaimLineEngine.computeLineMetrics(l);
                return `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(l.claimLineId)}</td>
                    <td>${Utils.escapeHtml(l.serviceDescription)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(m.claimed)}</td>
                    <td class="num">${m.approved === null ? "Pending" : ReconciliationEngine.formatINR2(m.approved)}</td>
                    <td class="num" style="color:#DC2626;">${ReconciliationEngine.formatINR2(m.disallowed)}</td>
                    <td>${Utils.escapeHtml(l.rejectionReason || "—")}</td>
                    <td>
                      ${m.disallowed > 0 ? `
                        <select class="ins-select" style="height:29px;" onchange="PartialApprovalModule.setLineResolution('${Utils.escapeHtml(c.claimId)}', '${Utils.escapeHtml(l.claimLineId)}', this.value)">
                          ${this.RESOLUTION_METHODS.map(rm => `<option value="${rm}" ${l.proposedResolution === rm ? "selected" : ""}>${rm}</option>`).join("")}
                        </select>
                      ` : "Approved"}
                    </td>
                    <td>
                      ${m.disallowed > 0 ? `
                        <div style="display:flex; gap:5px;">
                          <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openAdjustmentModal('${Utils.escapeHtml(c.claimId)}')">Adj.</button>
                          <button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="CopaymentModule.openView('${Utils.escapeHtml(c.copaymentCalculationId || "COP-2026-0001")}', 'details'); AppLayout.navigate('copayment');">Copay</button>
                        </div>
                      ` : "—"}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (this.activeTab === "balances") {
      tabBody = `
        <div class="elig-grid-3">
          <div class="fin-box fin-box-patient"><div class="fin-label">Outstanding Approved Balance</div><div class="fin-amount">${ReconciliationEngine.formatINR2(outstandingApp)}</div></div>
          <div class="fin-box"><div class="fin-label">Disallowed Amount</div><div class="fin-amount" style="color:#DC2626;">${ReconciliationEngine.formatINR2(disallowed)}</div></div>
          <div class="fin-box fin-box-unresolved"><div class="fin-label">Unresolved Responsibility</div><div class="fin-amount">${ReconciliationEngine.formatINR2(c.unresolvedAmount || disallowed)}</div></div>
          <div class="fin-box"><div class="fin-label">Confirmed Patient Responsibility</div><div class="fin-amount">${ReconciliationEngine.formatINR2(c.patientResponsibility || 0)}</div></div>
          <div class="fin-box"><div class="fin-label">Reported Paid Amount</div><div class="fin-amount">${ReconciliationEngine.formatINR2(paidAmt)}</div></div>
        </div>
        <div style="margin-top:14px; display:flex; gap:8px;">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PartialApprovalModule.openFollowUpModal('${Utils.escapeHtml(c.claimId)}', ${outstandingApp})">Record Payment Follow-Up</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}'); AppLayout.navigate('reconciliation', true, 'reconcile');">Reconcile Payment</button>
        </div>
      `;
    } else if (this.activeTab === "history") {
      tabBody = `
        <div class="pre-timeline">
          ${(pa.resolutionHistory || []).map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.eventType)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.recordedBy)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("") || `<p style="font-size:12.5px; color:#6B7280;">No resolution events recorded yet.</p>`}
        </div>
      `;
    }

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Manage Partial Approval — ${Utils.escapeHtml(c.claimId)}</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.insuranceProvider)} &bull; Resolution: ${Utils.escapeHtml(pa.resolutionStatus)}</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PartialApprovalModule.backToTracking()">&larr; Back</button>
          ${pa.resolutionStatus !== "Resolved" ? `<button type="button" class="ins-btn ins-btn-primary" onclick="PartialApprovalModule.completeResolution('${Utils.escapeHtml(c.claimId)}')">Complete Resolution</button>` : ""}
        </div>
      </div>

      <div class="ins-card">
        <div class="settings-tabs">
          ${tabs.map(t => `<button type="button" class="settings-tab-btn ${this.activeTab === t.id ? "active" : ""}" onclick="PartialApprovalModule.activeTab='${t.id}'; PartialApprovalModule.renderWorkspace(AppLayout.getModuleContainer());">${t.label}</button>`).join("")}
        </div>
        ${tabBody}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  setLineResolution(claimId, lineId, method) {
    const all = ClaimCreationData.getCreatedClaims();
    const c = all.find(cl => cl.claimId === claimId);
    if (!c) return;
    const l = (c.claimLines || []).find(ln => ln.claimLineId === lineId);
    if (l) l.proposedResolution = method;
    c.partialApproval = c.partialApproval || { resolutionStatus: "Under Review", resolutionHistory: [] };
    c.partialApproval.resolutionStatus = "Under Review";
    c.partialApproval.resolutionHistory.unshift({ eventType: "Disallowed Line Reviewed", dateTime: Utils.formatDateTime(new Date()), recordedBy: AppLayout.session.name, remarks: `${lineId}: ${method}` });
    ClaimCreationData.saveCreatedClaims(all);
    Utils.showToast(`Updated resolution disposition for ${lineId}.`, "info");
  },

  openFollowUpModal(claimId, outstanding) {
    AppLayout.openModal(
      `Record Outstanding Payment Follow-Up (${claimId})`,
      `
        <p style="font-size:12px; color:#6B7280; margin-bottom:10px;">Outstanding Approved Balance: <strong>${ReconciliationEngine.formatINR2(outstanding)}</strong></p>
        <div class="ins-form-group"><label class="ins-label" for="paFuMethod">Contact Method</label><select id="paFuMethod" class="ins-select"><option>Phone</option><option>Email</option><option>Insurer Portal</option><option>Other</option></select></div>
        <div class="ins-form-group"><label class="ins-label" for="paFuPerson">Contact Person</label><input type="text" id="paFuPerson" class="ins-input" placeholder="TPA / Insurer Desk"></div>
        <div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="paFuRemarks">Follow-Up Remarks</label><input type="text" id="paFuRemarks" class="ins-input" placeholder="Summary..."></div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="PartialApprovalModule.saveFollowUp('${Utils.escapeHtml(claimId)}')">Save Follow-Up</button>`
    );
  },

  saveFollowUp(claimId) {
    const method = document.getElementById("paFuMethod").value;
    const person = document.getElementById("paFuPerson").value.trim();
    const remarks = document.getElementById("paFuRemarks").value.trim();
    if (!remarks) { Utils.showToast("Remarks are required.", "error"); return; }

    const all = ClaimCreationData.getCreatedClaims();
    const c = all.find(cl => cl.claimId === claimId);
    if (!c) return;
    const nowStr = Utils.formatDateTime(new Date());
    c.partialApproval = c.partialApproval || { resolutionStatus: "Awaiting Payment", resolutionHistory: [] };
    c.partialApproval.resolutionHistory.unshift({ eventType: `Payment Follow-Up (${method})`, dateTime: nowStr, recordedBy: AppLayout.session.name, remarks: `${person ? person + ": " : ""}${remarks}` });
    c.claimHistory = c.claimHistory || [];
    c.claimHistory.push({ event: `Outstanding Balance Follow-Up (${method})`, status: c.insurerProcessingStatus, dateTime: nowStr, updatedBy: AppLayout.session.name, remarks });
    ClaimCreationData.saveCreatedClaims(all);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Partial Approval", category: "Claim Tracking", action: "Insurer Follow-Up Recorded", entityType: "Claim", entityId: claimId, claimId, outcome: "Success", remarks });
    AppLayout.closeModal();
    Utils.showToast("Follow-up recorded.", "success");
    this.renderWorkspace(AppLayout.getModuleContainer());
  },

  completeResolution(claimId) {
    const all = ClaimCreationData.getCreatedClaims();
    const c = all.find(cl => cl.claimId === claimId);
    if (!c) return;
    const nowStr = Utils.formatDateTime(new Date());
    c.partialApproval = c.partialApproval || { resolutionStatus: "Resolved", resolutionHistory: [] };
    c.partialApproval.resolutionStatus = "Resolved";
    c.partialApproval.resolvedBy = `${AppLayout.session.name} (${AppLayout.session.employeeId})`;
    c.partialApproval.resolvedAt = nowStr;
    c.partialApproval.resolutionHistory.unshift({ eventType: "Resolution Completed", dateTime: nowStr, recordedBy: c.partialApproval.resolvedBy, remarks: "All disallowed lines & balances dispositioned." });
    ClaimCreationData.saveCreatedClaims(all);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Partial Approval", category: "Claim Tracking", action: "Partial Approval Resolution Completed", entityType: "Claim", entityId: claimId, claimId, newState: "Resolved", outcome: "Success", remarks: "Partial approval resolved." });
    Utils.showToast("Partial approval resolution completed.", "success");
    this.renderWorkspace(AppLayout.getModuleContainer());
  }
};
