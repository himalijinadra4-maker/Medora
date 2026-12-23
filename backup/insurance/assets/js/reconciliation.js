/**
 * RECONCILIATION.JS — INS-P1-012 Payment Reconciliation Module
 * Implements Overview, Reconciliation Queue & Workspace, Discrepancies,
 * Adjustments (with simulated Finance Reviewer approval), History, Reopen & Print.
 */
const PaymentReconciliationModule = {
  claims: [],
  receipts: [],
  discrepancies: [],
  adjustments: [],
  history: [],

  currentTab: "overview",
  mode: "tab", // tab | workspace | print
  searchText: "",
  filterProvider: "All",
  filterReconStatus: "All",
  activeClaimId: null,
  activeReconRecord: null,

  loadData() {
    const allClaims = ClaimCreationData.getCreatedClaims();
    this.receipts = ReconciliationData.getReceipts();
    this.discrepancies = ReconciliationData.getDiscrepancies();
    this.adjustments = ReconciliationData.getAdjustments();
    this.history = ReconciliationData.getReconHistory();

    this.claims = allClaims
      .filter(c => c.submissionStatus === "Submitted" && ["Approved", "Partially Approved", "Paid"].includes(c.insurerProcessingStatus))
      .map(c => {
        const allocations = [];
        this.receipts.forEach(r => {
          (r.allocations || []).forEach(al => {
            if (al.claimId === c.claimId) allocations.push({ ...al, receiptId: r.receiptId, paymentReference: r.insurerPaymentReference, bankRef: r.bankTransactionReference, receiptDate: r.receiptDate });
          });
        });
        const claimAdjustments = this.adjustments.filter(a => a.claimId === c.claimId);
        const completedSnap = this.history.find(h => h.claimId === c.claimId && h.status === "Reconciled");
        const isFinalPayment = c.insurerProcessingStatus === "Paid" || c.claimId === "CLM-GEN-2026-0011";

        const calc = ReconciliationEngine.calculate({
          approvedAmount: c.approvedAmount || 0,
          reportedPaidAmount: c.reportedPaidAmount || 0,
          allocations,
          adjustments: claimAdjustments,
          isFinalPayment,
          isReconciled: Boolean(completedSnap)
        });

        return { claim: c, allocations, claimAdjustments, completedSnap, calc };
      });
  },

  render(container, tab = "overview") {
    this.currentTab = tab || "overview";
    this.loadData();
    if (this.mode === "workspace" && this.activeClaimId) {
      this.renderWorkspace(container);
      return;
    }
    if (this.mode === "print" && this.activeReconRecord) {
      this.renderPrintView(container);
      return;
    }
    this.mode = "tab";

    if (this.currentTab === "overview") this.renderOverview(container);
    else if (this.currentTab === "reconcile") this.renderQueue(container);
    else if (this.currentTab === "discrepancies") this.renderDiscrepancies(container);
    else if (this.currentTab === "adjustments") this.renderAdjustments(container);
    else if (this.currentTab === "history") this.renderHistory(container);
    if (window.lucide) lucide.createIcons();
  },

  getBadgeClass(status) {
    const map = {
      "Reconciled": "cl-paid",
      "Matched": "cl-approved",
      "Matched After Adjustment": "cl-approved",
      "Partially Received": "cl-processing",
      "Underpayment": "cl-rejected",
      "Overpayment": "cl-pending-information",
      "Awaiting Payment": "cl-not-submitted",
      "Awaiting Receipt Confirmation": "cl-processing",
      "Approved": "cl-approved",
      "Applied": "cl-paid",
      "Pending Approval": "cl-processing",
      "Rejected": "cl-rejected",
      "Reopened": "cl-pending-information"
    };
    return map[status] || "cl-not-submitted";
  },

  // =========================================================================
  // TAB 1: OVERVIEW
  // =========================================================================
  renderOverview(container) {
    const totalApproved = this.claims.reduce((s, x) => s + x.calc.approvedAmount, 0);
    const totalReported = this.claims.reduce((s, x) => s + x.calc.reportedPaidAmount, 0);
    const totalConfirmed = this.claims.reduce((s, x) => s + x.calc.confirmedReceivedAmount, 0);
    const totalReconciled = this.claims.filter(x => x.calc.resultStatus === "Reconciled").reduce((s, x) => s + x.calc.confirmedReceivedAmount, 0);
    const totalOutstanding = this.claims.reduce((s, x) => s + x.calc.outstandingAmount, 0);
    const totalUnder = this.claims.reduce((s, x) => s + x.calc.underpaymentAmount, 0);
    const totalOver = this.claims.reduce((s, x) => s + x.calc.overpaymentAmount, 0);

    const unmatchedReceipts = this.receipts.filter(r => {
      const alloc = (r.allocations || []).filter(a => !a.reversed).reduce((s, a) => s + a.allocatedAmount, 0);
      return alloc < r.receivedAmount;
    });

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Payment Reconciliation</h1>
          <p>Match insurer payments with approved claims and resolve financial discrepancies.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PaymentReconciliationModule.render(AppLayout.getModuleContainer(), 'overview')">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.openRecordReceiptModal()">
            <i data-lucide="plus"></i>
            <span>+ Record Payment Receipt</span>
          </button>
        </div>
      </div>

      <div class="elig-banner elig-banner-info" style="margin-bottom:14px;">
        <i data-lucide="info"></i>
        <span>Insurer-reported payments and hospital-confirmed receipts are tracked separately using simulated payment data.</span>
      </div>

      <div class="ins-card" style="margin-bottom:14px;">
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th class="num">Approved Amount</th>
                <th class="num">Payment Reported by Insurer</th>
                <th class="num">Payment Received</th>
                <th class="num">Matched Amount</th>
                <th class="num">Remaining Amount</th>
                <th class="num">Underpayments</th>
                <th class="num">Overpayments</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="num" style="font-weight:700;">${ReconciliationEngine.formatINR2(totalApproved)}</td>
                <td class="num">${ReconciliationEngine.formatINR2(totalReported)}</td>
                <td class="num" style="font-weight:700;">${ReconciliationEngine.formatINR2(totalConfirmed)}</td>
                <td class="num" style="color:#166534;font-weight:700;">${ReconciliationEngine.formatINR2(totalReconciled)}</td>
                <td class="num">${ReconciliationEngine.formatINR2(totalOutstanding)}</td>
                <td class="num" style="color:#DC2626;">${ReconciliationEngine.formatINR2(totalUnder)}</td>
                <td class="num">${ReconciliationEngine.formatINR2(totalOver)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="ins-card">
        <div class="elig-section-title">Unallocated / Partially Allocated Hospital Payment Receipts (${unmatchedReceipts.length})</div>
        ${unmatchedReceipts.length === 0
          ? `<p style="font-size:12.5px; color:#6B7280;">All recorded hospital payment receipts are fully allocated.</p>`
          : `
            <div class="table-scroll">
              <table class="ins-table" style="min-width:720px;">
                <thead><tr><th>Receipt ID</th><th>Provider</th><th>Payment Ref</th><th>UTR / Bank Ref</th><th class="num">Received</th><th class="num">Unallocated</th><th>Action</th></tr></thead>
                <tbody>
                  ${unmatchedReceipts.map(r => {
                    const alloc = (r.allocations || []).filter(a => !a.reversed).reduce((s, a) => s + a.allocatedAmount, 0);
                    const unalloc = r.receivedAmount - alloc;
                    return `
                      <tr>
                        <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.receiptId)}</td>
                        <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
                        <td class="font-mono">${Utils.escapeHtml(r.insurerPaymentReference)}</td>
                        <td class="font-mono">${Utils.escapeHtml(r.bankTransactionReference)}</td>
                        <td class="num">${ReconciliationEngine.formatINR2(r.receivedAmount)}</td>
                        <td class="num" style="font-weight:700; color:#C2410C;">${ReconciliationEngine.formatINR2(unalloc)}</td>
                        <td><button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openAllocateModal('${Utils.escapeHtml(r.receiptId)}')">Allocate to Claim</button></td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `
        }
      </div>
    `;
  },

  // =========================================================================
  // TAB 2: RECONCILIATION QUEUE & WORKSPACE
  // =========================================================================
  renderQueue(container) {
    const q = this.searchText.toLowerCase();
    const filtered = this.claims.filter(x => {
      if (this.filterProvider !== "All" && x.claim.insuranceProvider !== this.filterProvider) return false;
      if (this.filterReconStatus !== "All" && x.calc.resultStatus !== this.filterReconStatus) return false;
      if (q && !`${x.claim.claimId} ${x.claim.insurerClaimReference} ${x.claim.patientName} ${x.claim.insuranceProvider}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const providers = Array.from(new Set(this.claims.map(x => x.claim.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Reconciliation Queue</h1>
          <p>Match approved claims with hospital-confirmed payment receipts.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.openRecordReceiptModal()">+ Record Payment Receipt</button>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.6fr 1fr 1fr auto;">
            <input type="text" id="recSearchInp" class="ins-input" placeholder="Search Claim ID, Insurer Ref, Patient, Provider..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="recProvFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="recStatusFilter" class="ins-select">
              <option value="All">All Reconciliation Statuses</option>
              ${["Awaiting Payment", "Partially Received", "Matched", "Matched After Adjustment", "Underpayment", "Overpayment", "Reconciled"].map(s => `<option value="${s}" ${this.filterReconStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.searchText=''; PaymentReconciliationModule.filterProvider='All'; PaymentReconciliationModule.filterReconStatus='All'; PaymentReconciliationModule.render(AppLayout.getModuleContainer(), 'reconcile');">Clear Filters</button>
          </div>
        </div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Claim ID</th><th>Insurer Ref</th><th>Patient Name</th><th>Provider</th>
                <th class="num">Approved Amt</th><th class="num">Reported Paid</th><th class="num">Confirmed Recd</th><th class="num">Outstanding</th>
                <th>Payment Ref</th><th>Recon Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(x => {
                const c = x.claim;
                const payRef = x.allocations.map(a => a.paymentReference).join(", ") || "—";
                return `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(c.claimId)}</td>
                    <td class="font-mono">${Utils.escapeHtml(c.insurerClaimReference || "—")}</td>
                    <td style="font-weight:600;">${Utils.escapeHtml(c.patientName)}</td>
                    <td>${Utils.escapeHtml(c.insuranceProvider)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(x.calc.approvedAmount)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(x.calc.reportedPaidAmount)}</td>
                    <td class="num" style="font-weight:600; color:#075985;">${ReconciliationEngine.formatINR2(x.calc.confirmedReceivedAmount)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(x.calc.outstandingAmount)}</td>
                    <td class="font-mono">${Utils.escapeHtml(payRef)}</td>
                    <td><span class="cl-badge ${this.getBadgeClass(x.calc.resultStatus)}">${Utils.escapeHtml(x.calc.resultStatus)}</span></td>
                    <td>
                      <button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PaymentReconciliationModule.openWorkspace('${Utils.escapeHtml(c.claimId)}')">Reconcile Payment</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("recSearchInp")?.addEventListener("input", (e) => { this.searchText = e.target.value; this.renderQueue(container); });
    document.getElementById("recProvFilter")?.addEventListener("change", (e) => { this.filterProvider = e.target.value; this.renderQueue(container); });
    document.getElementById("recStatusFilter")?.addEventListener("change", (e) => { this.filterReconStatus = e.target.value; this.renderQueue(container); });
  },

  openWorkspace(claimId) {
    this.activeClaimId = claimId;
    this.mode = "workspace";
    this.loadData();
    this.renderWorkspace(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderWorkspace(container) {
    const item = this.claims.find(x => x.claim.claimId === this.activeClaimId);
    if (!item) return;
    const c = item.claim;
    const cal = item.calc;
    const canComplete = !item.completedSnap && (cal.resultStatus === "Matched" || cal.resultStatus === "Matched After Adjustment") && cal.confirmedReceivedAmount > 0;

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Reconcile Payment — ${Utils.escapeHtml(c.claimId)}</h1>
          <p>${Utils.escapeHtml(c.patientName)} &bull; ${Utils.escapeHtml(c.insuranceProvider)} &bull; <span class="cl-badge ${this.getBadgeClass(cal.resultStatus)}">${Utils.escapeHtml(cal.resultStatus)}</span></p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PaymentReconciliationModule.mode='tab'; PaymentReconciliationModule.render(AppLayout.getModuleContainer(), 'reconcile');">&larr; Back</button>
          ${!item.completedSnap ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="PaymentReconciliationModule.openAdjustmentModal('${Utils.escapeHtml(c.claimId)}')">Request Adjustment</button>` : ""}
          <button type="button" class="ins-btn ins-btn-primary" ${!canComplete ? "disabled" : ""} onclick="PaymentReconciliationModule.completeReconciliation('${Utils.escapeHtml(c.claimId)}')">Complete Reconciliation</button>
        </div>
      </div>

      <div class="elig-grid-4" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Approved Amount</div><div class="fin-amount">${ReconciliationEngine.formatINR2(cal.approvedAmount)}</div></div>
        <div class="fin-box"><div class="fin-label">Expected Net Payable</div><div class="fin-amount">${ReconciliationEngine.formatINR2(cal.expectedNetPayable)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Confirmed Received</div><div class="fin-amount">${ReconciliationEngine.formatINR2(cal.confirmedReceivedAmount)}</div></div>
        <div class="fin-box ${cal.difference < 0 ? "fin-box-patient" : ""}"><div class="fin-label">Difference</div><div class="fin-amount">${ReconciliationEngine.formatINR2(cal.difference)}</div></div>
      </div>

      <div class="elig-grid-2">
        <div class="ins-card">
          <div class="elig-section-title">Confirmed Hospital Payment Allocations</div>
          ${item.allocations.length === 0
            ? `<p style="font-size:12.5px; color:#6B7280;">No hospital payment receipts allocated yet.</p>`
            : item.allocations.map(al => `
              <div class="elig-checklist-row">
                <div><strong>${Utils.escapeHtml(al.receiptId)}</strong> (${Utils.escapeHtml(al.paymentReference)})<div style="font-size:11.5px;color:#6B7280;">UTR: ${Utils.escapeHtml(al.bankRef)} &bull; Date: ${Utils.formatDate(al.receiptDate)}</div></div>
                <span style="font-weight:700;">${ReconciliationEngine.formatINR2(al.allocatedAmount)}</span>
              </div>
            `).join("")
          }
        </div>
        <div class="ins-card">
          <div class="elig-section-title">Authorized Financial Adjustments</div>
          ${item.claimAdjustments.length === 0
            ? `<p style="font-size:12.5px; color:#6B7280;">No adjustments recorded for this claim.</p>`
            : item.claimAdjustments.map(a => `
              <div class="elig-checklist-row">
                <div><strong>${Utils.escapeHtml(a.adjustmentId)}</strong> — ${Utils.escapeHtml(a.adjustmentType)}<div style="font-size:11.5px;color:#6B7280;">${Utils.escapeHtml(a.reason)}</div></div>
                <span class="cl-badge ${this.getBadgeClass(a.approvalStatus)}">${Utils.escapeHtml(a.approvalStatus)} (${ReconciliationEngine.formatINR2(a.financialEffect)})</span>
              </div>
            `).join("")
          }
        </div>
      </div>
    `;
  },

  completeReconciliation(claimId) {
    const item = this.claims.find(x => x.claim.claimId === claimId);
    if (!item) return;
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const recId = `REC-2026-${String(this.history.length + 1).padStart(4, "0")}`;

    const snap = {
      reconciliationId: recId,
      reconciliationVersion: 1,
      claimId: item.claim.claimId,
      insurerClaimReference: item.claim.insurerClaimReference,
      insuranceProvider: item.claim.insuranceProvider,
      approvedAmount: item.calc.approvedAmount,
      adjustedExpectedPayable: item.calc.expectedNetPayable,
      confirmedReceivedAmount: item.calc.confirmedReceivedAmount,
      finalDifference: item.calc.difference,
      paymentReferences: item.allocations.map(a => a.paymentReference),
      reconciledBy: `${s.name} (${s.employeeId})`,
      reconciledDate: Utils.getRelativeDateISO(0),
      reconciledDateTime: nowStr,
      status: "Reconciled",
      remarks: "Payment reconciliation completed."
    };

    const hist = ReconciliationData.getReconHistory();
    hist.unshift(snap);
    ReconciliationData.saveReconHistory(hist);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Payment Reconciliation", category: "Payment Reconciliation", action: "Reconciliation Completed", entityType: "Reconciliation", entityId: recId, claimId: item.claim.claimId, previousState: item.calc.resultStatus, newState: "Reconciled", outcome: "Success", transactionReference: recId, remarks: `Confirmed: ${ReconciliationEngine.formatINR2(item.calc.confirmedReceivedAmount)}` });
    Utils.showToast("Payment reconciliation completed successfully.", "success");
    this.mode = "tab";
    AppLayout.navigate("reconciliation", true, "history");
  },

  // =========================================================================
  // TAB 3: DISCREPANCIES
  // =========================================================================
  renderDiscrepancies(container) {
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap"><h1>Discrepancies</h1><p>Track and resolve underpayments, overpayments, and unmatched receipts.</p></div>
      </div>
      <div class="ins-card">
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Discrepancy ID</th><th>Claim ID</th><th>Provider</th><th class="num">Expected</th><th class="num">Received</th><th class="num">Difference</th><th>Type</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${this.discrepancies.map(d => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(d.discrepancyId)}</td>
                  <td class="font-mono">${Utils.escapeHtml(d.claimId)}</td>
                  <td>${Utils.escapeHtml(d.insuranceProvider)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(d.expectedAmount)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(d.receivedAmount)}</td>
                  <td class="num" style="font-weight:700; color:${d.difference < 0 ? "#DC2626" : "#C2410C"};">${ReconciliationEngine.formatINR2(d.difference)}</td>
                  <td><span class="cl-badge ${this.getBadgeClass(d.discrepancyType)}">${Utils.escapeHtml(d.discrepancyType)}</span></td>
                  <td><span class="type-badge">${Utils.escapeHtml(d.resolutionStatus)}</span></td>
                  <td>
                    <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openWorkspace('${Utils.escapeHtml(d.claimId)}')">Review Payment</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // TAB 4: ADJUSTMENTS (WITH SIMULATED REVIEWER APPROVAL)
  // =========================================================================
  renderAdjustments(container) {
    const underpayments = this.claims.filter(x => x.calc.underpaymentAmount > 0);
    const overpayments = this.claims.filter(x => x.calc.overpaymentAmount > 0);
    const totalUnder = underpayments.reduce((s, x) => s + x.calc.underpaymentAmount, 0);
    const totalOver = overpayments.reduce((s, x) => s + x.calc.overpaymentAmount, 0);
    const pendingAdj = this.adjustments.filter(a => a.approvalStatus === "Pending Approval").length;
    const appliedNet = this.adjustments.filter(a => a.approvalStatus === "Applied").reduce((s, a) => s + (a.financialEffect || 0), 0);

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap"><h1>Underpayment / Overpayment &amp; Payment Adjustments</h1><p>Process underpayments, overpayments, and controlled financial adjustments with Finance reviewer approval.</p></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.openAdjustmentModal()">+ Create Adjustment Request</button>
        </div>
      </div>

      <div class="pre-kpi-row" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px;">
        <div class="pre-kpi-card kpi-rejected"><div class="kpi-top"><span class="kpi-label">Underpayments (${underpayments.length})</span></div><div class="kpi-value">${ReconciliationEngine.formatINR2(totalUnder)}</div></div>
        <div class="pre-kpi-card kpi-info-req"><div class="kpi-top"><span class="kpi-label">Overpayments (${overpayments.length})</span></div><div class="kpi-value">${ReconciliationEngine.formatINR2(totalOver)}</div></div>
        <div class="pre-kpi-card"><div class="kpi-top"><span class="kpi-label">Pending Adjustments</span></div><div class="kpi-value">${pendingAdj}</div></div>
        <div class="pre-kpi-card kpi-approved"><div class="kpi-top"><span class="kpi-label">Applied Net Effect</span></div><div class="kpi-value">${ReconciliationEngine.formatINR2(appliedNet)}</div></div>
      </div>

      ${(underpayments.length > 0 || overpayments.length > 0) ? `
      <div class="ins-card" style="margin-bottom:14px;">
        <div class="elig-section-title">Detected Underpayment &amp; Overpayment Variances</div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Claim ID</th><th>Patient</th><th>Insurance Provider</th><th class="num">Expected Net</th><th class="num">Confirmed Received</th><th>Variance Type</th><th class="num">Variance Amt</th><th>Action</th></tr></thead>
            <tbody>
              ${[...underpayments, ...overpayments].map(x => {
                const isUnder = x.calc.underpaymentAmount > 0;
                const vAmt = isUnder ? x.calc.underpaymentAmount : x.calc.overpaymentAmount;
                return `
                  <tr>
                    <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(x.claim.claimId)}</td>
                    <td>${Utils.escapeHtml(x.claim.patientName)}</td>
                    <td>${Utils.escapeHtml(x.claim.insuranceProvider)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(x.calc.expectedNetPayable)}</td>
                    <td class="num">${ReconciliationEngine.formatINR2(x.calc.confirmedReceivedAmount)}</td>
                    <td><span class="cl-badge ${isUnder ? "cl-rejected" : "cl-pending-information"}">${isUnder ? "Underpayment" : "Overpayment"}</span></td>
                    <td class="num" style="font-weight:700;">${ReconciliationEngine.formatINR2(vAmt)}</td>
                    <td>
                      <div style="display:flex;gap:5px;">
                        <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openAdjustmentModal('${Utils.escapeHtml(x.claim.claimId)}')">Adjust</button>
                        ${isUnder && typeof AppealsModule !== "undefined" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="AppealsModule.openNewAppealModal('${Utils.escapeHtml(x.claim.claimId)}', 'Underpayment Dispute', ${vAmt})">Appeal</button>` : ""}
                        ${!isUnder && typeof RefundModule !== "undefined" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="AppLayout.navigate('reconciliation', true, 'refunds')">Refund</button>` : ""}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
      ` : ""}

      <div class="ins-card">
        <div class="elig-section-title">Payment Adjustment Requests</div>
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Adjustment ID</th><th>Claim ID</th><th>Type</th><th class="num">Effect</th><th>Reason &amp; Ref</th><th>Requested By</th><th>Approval Status</th><th>Action</th></tr></thead>
            <tbody>
              ${this.adjustments.map(a => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(a.adjustmentId)}</td>
                  <td class="font-mono">${Utils.escapeHtml(a.claimId)}</td>
                  <td>${Utils.escapeHtml(a.adjustmentType)}</td>
                  <td class="num" style="font-weight:700;">${ReconciliationEngine.formatINR2(a.financialEffect)}</td>
                  <td>${Utils.escapeHtml(a.reason)} (${Utils.escapeHtml(a.supportingReference)})</td>
                  <td>${Utils.escapeHtml(a.requestedBy)}</td>
                  <td><span class="cl-badge ${this.getBadgeClass(a.approvalStatus)}">${Utils.escapeHtml(a.approvalStatus)}</span></td>
                  <td>
                    <div style="display:flex; gap:5px;">
                      ${a.approvalStatus === "Pending Approval" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PaymentReconciliationModule.simApproveAdj('${Utils.escapeHtml(a.adjustmentId)}')">Sim. Reviewer Approve</button>` : ""}
                      ${a.approvalStatus === "Approved" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="PaymentReconciliationModule.applyAdj('${Utils.escapeHtml(a.adjustmentId)}')">Apply</button>` : ""}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openAdjustmentModal(claimId = "") {
    AppLayout.openModal(
      "Create Financial Adjustment Request",
      `
        <div class="ins-form-group"><label class="ins-label" for="adjClaimId">Claim ID</label><input type="text" id="adjClaimId" class="ins-input" value="${Utils.escapeHtml(claimId || "CLM-GEN-2026-0011")}"></div>
        <div class="elig-grid-2">
          <div class="ins-form-group">
            <label class="ins-label" for="adjType">Adjustment Type</label>
            <select id="adjType" class="ins-select">
              <option value="Authorized Payable Reduction">Authorized Payable Reduction (-)</option>
              <option value="Authorized Payable Increase">Authorized Payable Increase (+)</option>
              <option value="Approved Write-Off">Approved Write-Off (-)</option>
              <option value="Refund Adjustment">Refund Adjustment (+)</option>
            </select>
          </div>
          <div class="ins-form-group"><label class="ins-label" for="adjAmt">Amount (₹)</label><input type="number" id="adjAmt" class="ins-input" min="1" value="5000"></div>
        </div>
        <div class="ins-form-group"><label class="ins-label" for="adjRef">Supporting Reference (Required)</label><input type="text" id="adjRef" class="ins-input" placeholder="e.g. REM-IL-3310"></div>
        <div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="adjReason">Reason (Required)</label><input type="text" id="adjReason" class="ins-input" placeholder="Enter documented reason..."></div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.saveAdjustment()">Submit Request</button>`
    );
  },

  saveAdjustment() {
    const claimId = document.getElementById("adjClaimId").value.trim();
    const type = document.getElementById("adjType").value;
    const amt = Number(document.getElementById("adjAmt").value) || 0;
    const ref = document.getElementById("adjRef").value.trim();
    const reason = document.getElementById("adjReason").value.trim();
    if (!claimId || amt <= 0 || !ref || !reason) { Utils.showToast("All fields including reason and supporting reference are required.", "error"); return; }

    const isNeg = type.includes("Reduction") || type.includes("Write-Off");
    const list = ReconciliationData.getAdjustments();
    list.unshift({
      adjustmentId: `ADJ-2026-${String(list.length + 1).padStart(4, "0")}`,
      claimId,
      paymentReference: "N/A",
      adjustmentType: type,
      adjustmentAmount: amt,
      financialEffect: isNeg ? -amt : amt,
      reason,
      supportingReference: ref,
      requestedBy: `${AppLayout.session.name} (${AppLayout.session.employeeId})`,
      requestedDate: Utils.getRelativeDateISO(0),
      approvalStatus: "Pending Approval",
      approvedBy: "",
      approvedAt: ""
    });
    ReconciliationData.saveAdjustments(list);
    AppLayout.closeModal();
    Utils.showToast("Adjustment request submitted for Finance Reviewer approval.", "success");
    this.render(AppLayout.getModuleContainer(), "adjustments");
  },

  simApproveAdj(adjId) {
    const list = ReconciliationData.getAdjustments();
    const a = list.find(x => x.adjustmentId === adjId);
    if (!a) return;
    a.approvalStatus = "Approved";
    a.approvedBy = "Simulated Authorized Finance Reviewer (FIN-9001)";
    a.approvedAt = Utils.formatDateTime(new Date());
    ReconciliationData.saveAdjustments(list);
    Utils.showToast(`Adjustment ${adjId} approved by simulated Finance Reviewer.`, "success");
    this.render(AppLayout.getModuleContainer(), "adjustments");
  },

  applyAdj(adjId) {
    const list = ReconciliationData.getAdjustments();
    const a = list.find(x => x.adjustmentId === adjId);
    if (!a) return;
    a.approvalStatus = "Applied";
    ReconciliationData.saveAdjustments(list);
    Utils.showToast(`Adjustment ${adjId} applied to expected net payable.`, "success");
    this.render(AppLayout.getModuleContainer(), "adjustments");
  },

  // =========================================================================
  // TAB 5: RECONCILIATION HISTORY & PRINT
  // =========================================================================
  renderHistory(container) {
    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap"><h1>Reconciliation History</h1><p>Preserved snapshots of completed and reopened payment reconciliations.</p></div>
      </div>
      <div class="ins-card">
        <div class="table-scroll">
          <table class="ins-table">
            <thead><tr><th>Reconciliation ID</th><th>Ver</th><th>Claim ID</th><th>Provider</th><th class="num">Expected Payable</th><th class="num">Confirmed Recd</th><th class="num">Diff</th><th>Reconciled By</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${this.history.map(h => `
                <tr>
                  <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(h.reconciliationId)}</td>
                  <td>v${h.reconciliationVersion}</td>
                  <td class="font-mono">${Utils.escapeHtml(h.claimId)}</td>
                  <td>${Utils.escapeHtml(h.insuranceProvider)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(h.adjustedExpectedPayable)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(h.confirmedReceivedAmount)}</td>
                  <td class="num">${ReconciliationEngine.formatINR2(h.finalDifference)}</td>
                  <td>${Utils.escapeHtml(h.reconciledBy)}</td>
                  <td>${Utils.formatDate(h.reconciledDate)}</td>
                  <td><span class="cl-badge ${this.getBadgeClass(h.status)}">${Utils.escapeHtml(h.status)}</span></td>
                  <td>
                    <div style="display:flex; gap:5px;">
                      <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="PaymentReconciliationModule.openPrint('${Utils.escapeHtml(h.reconciliationId)}')">Print Summary</button>
                      ${h.status === "Reconciled" ? `<button type="button" class="ins-btn ins-btn-ghost ins-btn-sm" onclick="PaymentReconciliationModule.reopenRecon('${Utils.escapeHtml(h.reconciliationId)}')">Reopen</button>` : ""}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  reopenRecon(recId) {
    const hist = ReconciliationData.getReconHistory();
    const h = hist.find(x => x.reconciliationId === recId);
    if (!h) return;
    h.status = "Reopened";
    h.remarks = `Reopened by ${AppLayout.session.name} on ${Utils.formatDateTime(new Date())}.`;
    ReconciliationData.saveReconHistory(hist);
    Utils.showToast(`Reconciliation ${recId} reopened.`, "info");
    this.render(AppLayout.getModuleContainer(), "history");
  },

  openPrint(recId) {
    this.loadData();
    this.activeReconRecord = this.history.find(h => h.reconciliationId === recId);
    this.mode = "print";
    this.renderPrintView(AppLayout.getModuleContainer());
  },

  renderPrintView(container) {
    const h = this.activeReconRecord;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Reconciliation Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="PaymentReconciliationModule.mode='tab'; PaymentReconciliationModule.render(AppLayout.getModuleContainer(), 'history');">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:820px; margin:0 auto;">
        <div style="border-bottom:2px solid #111827; padding-bottom:12px; margin-bottom:16px; display:flex; justify-content:space-between;">
          <div>
            <h2 style="font-size:18px; font-weight:800;">MEDORA HOSPITAL — PAYMENT RECONCILIATION SUMMARY</h2>
            <p style="font-size:12px; color:#6B7280;">Simulated payment records &amp; reconciliation (not an official bank statement or ledger entry).</p>
          </div>
          <div style="text-align:right;"><div class="font-mono" style="font-weight:700;">${Utils.escapeHtml(h.reconciliationId)} (v${h.reconciliationVersion})</div></div>
        </div>
        <div class="elig-grid-3" style="margin-bottom:16px;">
          <div><div class="detail-kv-label">Claim ID / Insurer Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(h.claimId)} / ${Utils.escapeHtml(h.insurerClaimReference)}</div></div>
          <div><div class="detail-kv-label">Insurance Provider</div><div class="detail-kv-val">${Utils.escapeHtml(h.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Status</div><div class="detail-kv-val">${Utils.escapeHtml(h.status)}</div></div>
          <div><div class="detail-kv-label">Approved Amount</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(h.approvedAmount)}</div></div>
          <div><div class="detail-kv-label">Expected Net Payable</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(h.adjustedExpectedPayable)}</div></div>
          <div><div class="detail-kv-label">Confirmed Received</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(h.confirmedReceivedAmount)}</div></div>
          <div><div class="detail-kv-label">Final Difference</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(h.finalDifference)}</div></div>
          <div><div class="detail-kv-label">Reconciled By</div><div class="detail-kv-val">${Utils.escapeHtml(h.reconciledBy)}</div></div>
          <div><div class="detail-kv-label">Reconciled Date</div><div class="detail-kv-val">${Utils.escapeHtml(h.reconciledDateTime)}</div></div>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // RECORD PAYMENT RECEIPT & ALLOCATE MODALS
  // =========================================================================
  openRecordReceiptModal() {
    AppLayout.openModal(
      "Record Hospital Payment Receipt (Simulated)",
      `
        <div class="elig-grid-2">
          <div class="ins-form-group"><label class="ins-label" for="rcpProv">Insurance Provider</label><input type="text" id="rcpProv" class="ins-input" value="HDFC ERGO Health"></div>
          <div class="ins-form-group"><label class="ins-label" for="rcpPayRef">Insurer Payment Ref</label><input type="text" id="rcpPayRef" class="ins-input" value="PAY-SIM-${Math.floor(1000 + Math.random() * 9000)}"></div>
          <div class="ins-form-group"><label class="ins-label" for="rcpUtr">Bank Transaction / UTR</label><input type="text" id="rcpUtr" class="ins-input" value="UTR-SIM-${Math.floor(100000 + Math.random() * 900000)}"></div>
          <div class="ins-form-group"><label class="ins-label" for="rcpAmt">Received Amount (₹)</label><input type="number" id="rcpAmt" class="ins-input" min="1" value="30000"></div>
        </div>
        <div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="rcpRem">Finance Officer Remarks</label><input type="text" id="rcpRem" class="ins-input" placeholder="Remittance details..."></div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.saveReceipt()">Save Receipt</button>`
    );
  },

  saveReceipt() {
    const amt = Number(document.getElementById("rcpAmt").value) || 0;
    if (amt <= 0) { Utils.showToast("Received amount must be greater than zero.", "error"); return; }
    const list = ReconciliationData.getReceipts();
    list.unshift({
      receiptId: `RCP-2026-${String(list.length + 1).padStart(4, "0")}`,
      insuranceProvider: document.getElementById("rcpProv").value.trim(),
      insurerPaymentReference: document.getElementById("rcpPayRef").value.trim(),
      bankTransactionReference: document.getElementById("rcpUtr").value.trim(),
      paymentDate: Utils.getRelativeDateISO(0),
      receiptDate: Utils.getRelativeDateISO(0),
      receivedAmount: amt,
      currency: "INR",
      paymentMethod: "Bank Transfer",
      bankAccountMasked: "XXXX-XXXX-4410",
      remittanceReference: "REM-SIM",
      remarks: document.getElementById("rcpRem").value.trim(),
      allocations: []
    });
    ReconciliationData.saveReceipts(list);
    AppLayout.closeModal();
    Utils.showToast("Hospital payment receipt recorded.", "success");
    this.render(AppLayout.getModuleContainer(), this.currentTab);
  },

  openAllocateModal(receiptId) {
    const r = this.receipts.find(x => x.receiptId === receiptId);
    if (!r) return;
    const alloc = (r.allocations || []).filter(a => !a.reversed).reduce((s, a) => s + a.allocatedAmount, 0);
    const unalloc = r.receivedAmount - alloc;
    AppLayout.openModal(
      `Allocate Receipt ${receiptId} (Unallocated: ${ReconciliationEngine.formatINR2(unalloc)})`,
      `
        <div class="ins-form-group"><label class="ins-label" for="alcClaim">Target Claim ID</label><input type="text" id="alcClaim" class="ins-input" value="CLM-GEN-2026-0010"></div>
        <div class="ins-form-group" style="margin-bottom:0;"><label class="ins-label" for="alcAmt">Allocation Amount (₹)</label><input type="number" id="alcAmt" class="ins-input" max="${unalloc}" value="${unalloc}"></div>
      `,
      `<button type="button" class="ins-btn ins-btn-secondary" onclick="AppLayout.closeModal()">Cancel</button><button type="button" class="ins-btn ins-btn-primary" onclick="PaymentReconciliationModule.saveAllocation('${Utils.escapeHtml(receiptId)}', ${unalloc})">Allocate</button>`
    );
  },

  saveAllocation(receiptId, maxUnalloc) {
    const claimId = document.getElementById("alcClaim").value.trim();
    const amt = Number(document.getElementById("alcAmt").value) || 0;
    if (!claimId || amt <= 0 || amt > maxUnalloc) { Utils.showToast("Invalid allocation amount or claim ID.", "error"); return; }

    const list = ReconciliationData.getReceipts();
    const r = list.find(x => x.receiptId === receiptId);
    if (!r) return;
    r.allocations.push({ allocationId: `ALC-${Date.now()}`, claimId, insurerClaimReference: "", allocatedAmount: amt, allocatedAt: Utils.getRelativeDateISO(0), reversed: false });
    ReconciliationData.saveReceipts(list);
    AppLayout.closeModal();
    Utils.showToast(`Allocated ${ReconciliationEngine.formatINR2(amt)} to ${claimId}.`, "success");
    this.render(AppLayout.getModuleContainer(), this.currentTab);
  }
};
