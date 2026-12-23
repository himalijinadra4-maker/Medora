/**
 * REFUND.JS — INS-P1-013 Refund Management Module
 * Handles Insurer/Patient Refunds, Claim/Payment Reversals, Payment Corrections,
 * 5-step request workflow, simulated Finance Reviewer approval, processing & print.
 */
const RefundModule = {
  refunds: [],
  mode: "list", // list | workflow | details | print
  activeCard: "All",
  searchText: "",
  filterProvider: "All",
  filterType: "All",
  filterStatus: "All",
  step: 1,
  draft: null,
  activeRecord: null,

  loadData() {
    this.refunds = RefundData.getRefunds();
  },

  render(container) {
    this.loadData();
    if (this.mode === "workflow" && this.draft) { this.renderWorkflow(container); return; }
    if (this.mode === "details" && this.activeRecord) {
      const latest = this.refunds.find(r => r.refundRequestId === this.activeRecord.refundRequestId);
      if (latest) this.activeRecord = latest;
      this.renderDetails(container);
      return;
    }
    if (this.mode === "print" && this.activeRecord) { this.renderPrintView(container); return; }
    this.mode = "list";
    this.renderMainPage(container);
  },

  getBadgeClass(status) {
    const map = {
      "Draft": "cl-not-submitted",
      "Pending Approval": "cl-processing",
      "Additional Information Required": "cl-pending-information",
      "Approved": "cl-approved",
      "Rejected": "cl-rejected",
      "Processing": "cl-submitting",
      "Acknowledgement Pending": "cl-acknowledgement-pending",
      "Processed": "cl-paid",
      "Processing Failed": "cl-rejected",
      "Cancelled": "cl-not-submitted",
      "Reversed": "cl-pending-information"
    };
    return map[status] || "cl-not-submitted";
  },

  // =========================================================================
  // MAIN PAGE
  // =========================================================================
  renderMainPage(container) {
    const total = this.refunds.length;
    const pendingApp = this.refunds.filter(r => r.status === "Pending Approval").length;
    const approved = this.refunds.filter(r => r.status === "Approved").length;
    const processed = this.refunds.filter(r => r.status === "Processed").length;
    const totalRefunded = this.refunds.filter(r => r.status === "Processed").reduce((s, r) => s + (Number(r.processedAmount) || 0), 0);
    const pendingCorr = this.refunds.filter(r => ["Payment Correction", "Payment Reversal", "Claim Reversal"].includes(r.transactionType) && r.status !== "Processed").length;

    const providers = Array.from(new Set(this.refunds.map(r => r.insuranceProvider))).sort();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap">
          <h1>Refund Processing</h1>
          <p>Manage insurance refunds, claim reversals and post-settlement payment corrections.</p>
        </div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.refresh()">
            <i data-lucide="refresh-cw"></i>
            <span>Refresh</span>
          </button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="RefundModule.startNew()">
            <i data-lucide="plus"></i>
            <span>+ Create Refund Request</span>
          </button>
        </div>
      </div>

      <div class="cl-kpi-grid-6">
        <button type="button" class="pre-kpi-card ${this.activeCard === "All" ? "active" : ""}" onclick="RefundModule.onCardClick('All')">
          <div class="kpi-top"><span class="kpi-label">Total Requests</span></div>
          <div class="kpi-value">${total}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-pending ${this.activeCard === "Pending Approval" ? "active" : ""}" onclick="RefundModule.onCardClick('Pending Approval')">
          <div class="kpi-top"><span class="kpi-label">Pending Approval</span></div>
          <div class="kpi-value">${pendingApp}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeCard === "Approved" ? "active" : ""}" onclick="RefundModule.onCardClick('Approved')">
          <div class="kpi-top"><span class="kpi-label">Approved</span></div>
          <div class="kpi-value">${approved}</div>
        </button>
        <button type="button" class="pre-kpi-card kpi-approved ${this.activeCard === "Processed" ? "active" : ""}" onclick="RefundModule.onCardClick('Processed')">
          <div class="kpi-top"><span class="kpi-label">Processed Refunds</span></div>
          <div class="kpi-value">${processed}</div>
        </button>
        <div class="pre-kpi-card" style="cursor:default;">
          <div class="kpi-top"><span class="kpi-label">Total Refunded</span></div>
          <div class="kpi-value" style="font-size:16px;">${ReconciliationEngine.formatINR2(totalRefunded)}</div>
        </div>
        <div class="pre-kpi-card kpi-partial" style="cursor:default;">
          <div class="kpi-top"><span class="kpi-label">Pending Corrections</span></div>
          <div class="kpi-value">${pendingCorr}</div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-toolbar">
          <div class="elig-filter-grid" style="grid-template-columns:1.5fr 1fr 1fr 1fr auto;">
            <input type="text" id="rfdSearchInp" class="ins-input" placeholder="Search Refund ID, Claim ID, Provider, Payment Ref..." value="${Utils.escapeHtml(this.searchText)}">
            <select id="rfdProvFilter" class="ins-select">
              <option value="All">All Providers</option>
              ${providers.map(p => `<option value="${Utils.escapeHtml(p)}" ${this.filterProvider === p ? "selected" : ""}>${Utils.escapeHtml(p)}</option>`).join("")}
            </select>
            <select id="rfdTypeFilter" class="ins-select">
              <option value="All">All Transaction Types</option>
              ${["Insurer Refund", "Patient Refund", "Claim Reversal", "Payment Reversal", "Payment Correction", "Financial Adjustment"].map(t => `<option value="${t}" ${this.filterType === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
            <select id="rfdStatusFilter" class="ins-select">
              <option value="All">All Statuses</option>
              ${["Draft", "Pending Approval", "Approved", "Rejected", "Processed", "Processing Failed", "Cancelled"].map(s => `<option value="${s}" ${this.filterStatus === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RefundModule.clearFilters()">Clear Filters</button>
          </div>
        </div>

        <div class="table-scroll">
          <table class="ins-table">
            <thead>
              <tr>
                <th>Refund ID</th><th>Claim ID</th><th>Provider</th><th>Payment Ref</th><th>Transaction Type</th>
                <th class="num">Orig. Received</th><th class="num">Requested</th><th class="num">Processed</th><th>Request Date</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody id="rfdTableBody"></tbody>
          </table>
        </div>
      </div>
    `;

    this.bindMainEvents();
    this.renderTable();
  },

  bindMainEvents() {
    const sync = () => {
      this.searchText = (document.getElementById("rfdSearchInp")?.value || "").trim();
      this.filterProvider = document.getElementById("rfdProvFilter")?.value || "All";
      this.filterType = document.getElementById("rfdTypeFilter")?.value || "All";
      this.filterStatus = document.getElementById("rfdStatusFilter")?.value || "All";
      this.renderTable();
    };
    document.getElementById("rfdSearchInp")?.addEventListener("input", sync);
    ["rfdProvFilter", "rfdTypeFilter", "rfdStatusFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", sync);
    });
  },

  onCardClick(key) {
    this.activeCard = key;
    this.filterStatus = key;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  refresh() {
    this.loadData();
    this.renderMainPage(AppLayout.getModuleContainer());
    Utils.showToast("Refund records refreshed.", "info");
    if (window.lucide) lucide.createIcons();
  },

  clearFilters() {
    this.activeCard = "All";
    this.searchText = "";
    this.filterProvider = "All";
    this.filterType = "All";
    this.filterStatus = "All";
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderTable() {
    const q = this.searchText.toLowerCase();
    const filtered = this.refunds.filter(r => {
      if (this.filterStatus !== "All" && r.status !== this.filterStatus) return false;
      if (this.filterProvider !== "All" && r.insuranceProvider !== this.filterProvider) return false;
      if (this.filterType !== "All" && r.transactionType !== this.filterType) return false;
      if (q && !`${r.refundRequestId} ${r.claimId} ${r.insuranceProvider} ${r.paymentReference} ${r.refundReference}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const tbody = document.getElementById("rfdTableBody");
    tbody.innerHTML = filtered.map(r => `
      <tr>
        <td class="font-mono" style="font-weight:600;">${Utils.escapeHtml(r.refundRequestId)}</td>
        <td class="font-mono">${Utils.escapeHtml(r.claimId)}</td>
        <td>${Utils.escapeHtml(r.insuranceProvider)}</td>
        <td class="font-mono">${Utils.escapeHtml(r.paymentReference || "—")}</td>
        <td><span class="type-badge">${Utils.escapeHtml(r.transactionType)}</span></td>
        <td class="num">${ReconciliationEngine.formatINR2(r.originalReceivedAmount)}</td>
        <td class="num" style="font-weight:600;">${ReconciliationEngine.formatINR2(r.requestedAmount)}</td>
        <td class="num">${r.processedAmount > 0 ? ReconciliationEngine.formatINR2(r.processedAmount) : "—"}</td>
        <td>${Utils.formatDate(r.requestedAt)}</td>
        <td><span class="cl-badge ${this.getBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></td>
        <td>
          <div style="display:flex; gap:5px;">
            <button type="button" class="ins-btn ins-btn-secondary ins-btn-sm" onclick="RefundModule.openDetails('${Utils.escapeHtml(r.refundRequestId)}')">View Details</button>
            ${r.status === "Pending Approval" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RefundModule.simApprove('${Utils.escapeHtml(r.refundRequestId)}')">Sim. Reviewer Approve</button>` : ""}
            ${r.status === "Approved" || r.status === "Processing Failed" ? `<button type="button" class="ins-btn ins-btn-primary ins-btn-sm" onclick="RefundModule.processRefund('${Utils.escapeHtml(r.refundRequestId)}')">Process Refund</button>` : ""}
          </div>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="11" style="text-align:center; padding:24px; color:#6B7280;">No refund requests match the filters.</td></tr>`;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // 5-STEP CREATE REFUND REQUEST WORKFLOW
  // =========================================================================
  startNew() {
    this.draft = {
      searchQuery: "",
      claim: null,
      receipt: null,
      transactionType: "Insurer Refund",
      recipientType: "Insurance Provider",
      reason: "Insurer Overpayment",
      requestedAmount: 0,
      method: "Bank Transfer",
      supportingReference: "",
      remarks: "",
      confirmed: false
    };
    this.step = 1;
    this.mode = "workflow";
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  backToList() {
    this.mode = "list";
    this.draft = null;
    this.activeRecord = null;
    this.renderMainPage(AppLayout.getModuleContainer());
    if (window.lucide) lucide.createIcons();
  },

  renderWorkflow(container) {
    const steps = ["Select Claim", "Review Payment", "Refund Details", "Supporting Info", "Review & Submit"];
    let body = "";
    if (this.step === 1) body = this.renderStep1();
    else if (this.step === 2) body = this.renderStep2();
    else if (this.step === 3) body = this.renderStep3();
    else if (this.step === 4) body = this.renderStep4();
    else if (this.step === 5) body = this.renderStep5();

    container.innerHTML = `
      <div class="dash-header-bar">
        <div class="dash-title-wrap"><h1>Create Refund / Correction Request</h1></div>
        <div class="dash-controls"><button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.backToList()">&larr; Back</button></div>
      </div>
      <div class="elig-stepper" style="grid-template-columns:repeat(5, minmax(0, 1fr));">
        ${steps.map((lbl, i) => `<div class="elig-step-item ${i + 1 === this.step ? "active" : (i + 1 < this.step ? "done" : "")}"><span class="elig-step-num">${i + 1}</span><span>${lbl}</span></div>`).join("")}
      </div>
      <div class="ins-card">
        ${body}
        <div class="elig-actions-bar">
          <div class="elig-actions-group">
            ${this.step > 1 ? `<button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.step--; RefundModule.renderWorkflow(AppLayout.getModuleContainer())">&larr; Back</button>` : ""}
            <button type="button" class="ins-btn ins-btn-ghost" onclick="RefundModule.backToList()">Cancel</button>
          </div>
          <div class="elig-actions-group">
            ${this.step < 5
              ? `<button type="button" class="ins-btn ins-btn-primary" onclick="RefundModule.nextStep()">Next &rarr;</button>`
              : `<button type="button" class="ins-btn ins-btn-primary" onclick="RefundModule.submitRequest()">Submit for Approval</button>`
            }
          </div>
        </div>
      </div>
    `;
    this.bindStepEvents();
    if (window.lucide) lucide.createIcons();
  },

  renderStep1() {
    const receipts = ReconciliationData.getReceipts();
    const eligibleClaims = ClaimCreationData.getCreatedClaims().filter(c => c.submissionStatus === "Submitted");
    const q = (this.draft.searchQuery || "").toLowerCase();
    const matches = eligibleClaims.filter(c => !q || `${c.claimId} ${c.patientId} ${c.patientName} ${c.insuranceProvider}`.toLowerCase().includes(q));
    const sel = this.draft.claim;

    return `
      <div class="elig-section-title">Step 1: Select Settled / Paid Claim</div>
      <div class="ins-form-group" style="max-width:460px;">
        <input type="text" id="rfdWfSearch" class="ins-input" placeholder="Search Claim ID, Patient ID, Provider..." value="${Utils.escapeHtml(this.draft.searchQuery)}">
      </div>
      <div style="max-height:220px; overflow-y:auto;">
        ${matches.map(c => {
          const hasConfirmed = receipts.some(r => (r.allocations || []).some(a => a.claimId === c.claimId && !a.reversed));
          return `
            <div class="elig-patient-card ${sel && sel.claimId === c.claimId ? "selected" : ""}" onclick="RefundModule.selectClaim('${c.claimId}')">
              <div>
                <div style="font-weight:700; font-size:13px;">${Utils.escapeHtml(c.claimId)} — ${Utils.escapeHtml(c.patientName)} (${Utils.escapeHtml(c.patientId)})</div>
                <div style="font-size:11.5px; color:#6B7280;">${Utils.escapeHtml(c.insuranceProvider)} &bull; Approved: ${Utils.formatINR(c.approvedAmount || 0)} &bull; ${hasConfirmed ? "Confirmed Receipt Available" : "No Confirmed Receipt (Non-Cash Only)"}</div>
              </div>
              <span class="cl-badge ${ClaimSubmissionModule.getBadgeClass(c.insurerProcessingStatus)}">${Utils.escapeHtml(c.insurerProcessingStatus)}</span>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  selectClaim(claimId) {
    this.draft.claim = ClaimCreationData.getCreatedClaims().find(c => c.claimId === claimId);
    const receipts = ReconciliationData.getReceipts();
    this.draft.receipt = receipts.find(r => (r.allocations || []).some(a => a.claimId === claimId && !a.reversed)) || null;
    this.renderWorkflow(AppLayout.getModuleContainer());
  },

  renderStep2() {
    const c = this.draft.claim;
    const r = this.draft.receipt;
    const confirmedAmt = r ? (r.allocations.find(a => a.claimId === c.claimId && !a.reversed)?.allocatedAmount || 0) : 0;
    const prevRefunds = this.refunds.filter(rf => rf.claimId === c.claimId && rf.status === "Processed").reduce((s, rf) => s + rf.processedAmount, 0);
    const activeRes = this.refunds.filter(rf => rf.claimId === c.claimId && ["Pending Approval", "Approved"].includes(rf.status)).reduce((s, rf) => s + (rf.reservedAmount || 0), 0);
    const availRefund = ReconciliationEngine.calcAvailableRefundable(confirmedAmt, prevRefunds, 0, activeRes);

    return `
      <div class="elig-section-title">Step 2: Review Settlement &amp; Original Payment</div>
      <div class="elig-grid-4">
        <div class="fin-box"><div class="fin-label">Approved Amount</div><div class="fin-amount">${ReconciliationEngine.formatINR2(c.approvedAmount || 0)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Confirmed Received</div><div class="fin-amount">${ReconciliationEngine.formatINR2(confirmedAmt)}</div></div>
        <div class="fin-box"><div class="fin-label">Processed / Reserved</div><div class="fin-amount">${ReconciliationEngine.formatINR2(prevRefunds + activeRes)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Available Refundable</div><div class="fin-amount">${ReconciliationEngine.formatINR2(availRefund)}</div></div>
      </div>
    `;
  },

  renderStep3() {
    return `
      <div class="elig-section-title">Step 3: Refund or Correction Details</div>
      <div class="elig-grid-3">
        <div>
          <label class="ins-label" for="rfdType">Transaction Type</label>
          <select id="rfdType" class="ins-select">
            ${["Insurer Refund", "Patient Refund", "Claim Reversal", "Payment Reversal", "Payment Correction", "Financial Adjustment"].map(t => `<option value="${t}" ${this.draft.transactionType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="ins-label" for="rfdRecip">Refund Recipient</label>
          <select id="rfdRecip" class="ins-select">
            ${["Insurance Provider", "Patient", "Other Authorized Original Payer"].map(t => `<option value="${t}" ${this.draft.recipientType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div>
          <label class="ins-label" for="rfdReason">Refund Reason</label>
          <select id="rfdReason" class="ins-select">
            ${["Insurer Overpayment", "Duplicate Payment", "Incorrect Payment Allocation", "Incorrect Settlement Amount", "Revised Insurer Decision", "Claim Cancellation or Reversal", "Excess Patient Payment", "Billing Correction", "Incorrect Deduction", "Authorized Financial Adjustment", "Other"].map(t => `<option value="${t}" ${this.draft.reason === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div><label class="ins-label" for="rfdAmt">Requested Amount (₹)</label><input type="number" id="rfdAmt" class="ins-input" min="0" value="${this.draft.requestedAmount}"></div>
        <div><label class="ins-label" for="rfdRef">Supporting Reference</label><input type="text" id="rfdRef" class="ins-input" value="${Utils.escapeHtml(this.draft.supportingReference)}" placeholder="e.g. REM-BA-9910"></div>
        <div><label class="ins-label" for="rfdRem">Finance Officer Remarks</label><input type="text" id="rfdRem" class="ins-input" value="${Utils.escapeHtml(this.draft.remarks)}"></div>
      </div>
    `;
  },

  renderStep4() {
    return `
      <div class="elig-section-title">Step 4: Supporting Information (Simulated)</div>
      <div class="elig-checklist-row"><span>Original Payment Receipt</span><span class="type-badge">${this.draft.receipt ? "Available" : "Not Applicable"}</span></div>
      <div class="elig-checklist-row"><span>Insurer Remittance Advice / Supporting Ref</span><span class="type-badge">${this.draft.supportingReference ? "Attached" : "Missing"}</span></div>
    `;
  },

  renderStep5() {
    return `
      <div class="elig-section-title">Step 5: Review &amp; Submit for Approval</div>
      <div class="elig-grid-3" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Claim / Provider</div><div style="font-weight:700;">${Utils.escapeHtml(this.draft.claim.claimId)} (${Utils.escapeHtml(this.draft.claim.insuranceProvider)})</div></div>
        <div class="fin-box"><div class="fin-label">Transaction Type</div><div style="font-weight:700;">${Utils.escapeHtml(this.draft.transactionType)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Requested Amount</div><div class="fin-amount">${ReconciliationEngine.formatINR2(this.draft.requestedAmount)}</div></div>
      </div>
      <label class="ins-checkbox-label"><input type="checkbox" id="rfdConf" ${this.draft.confirmed ? "checked" : ""}><span>I confirm that the requested refund or correction is supported by the applicable financial records.</span></label>
    `;
  },

  bindStepEvents() {
    if (this.step === 1) {
      document.getElementById("rfdWfSearch")?.addEventListener("input", (e) => {
        this.draft.searchQuery = e.target.value;
        this.renderWorkflow(AppLayout.getModuleContainer());
        const inp = document.getElementById("rfdWfSearch");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      });
    } else if (this.step === 3) {
      document.getElementById("rfdType")?.addEventListener("change", (e) => { this.draft.transactionType = e.target.value; });
      document.getElementById("rfdRecip")?.addEventListener("change", (e) => { this.draft.recipientType = e.target.value; });
      document.getElementById("rfdReason")?.addEventListener("change", (e) => { this.draft.reason = e.target.value; });
      document.getElementById("rfdAmt")?.addEventListener("input", (e) => { this.draft.requestedAmount = Number(e.target.value) || 0; });
      document.getElementById("rfdRef")?.addEventListener("input", (e) => { this.draft.supportingReference = e.target.value; });
      document.getElementById("rfdRem")?.addEventListener("input", (e) => { this.draft.remarks = e.target.value; });
    } else if (this.step === 5) {
      document.getElementById("rfdConf")?.addEventListener("change", (e) => { this.draft.confirmed = e.target.checked; });
    }
  },

  nextStep() {
    if (this.step === 1 && !this.draft.claim) { Utils.showToast("Please select a claim.", "error"); return; }
    if (this.step === 3 && ["Insurer Refund", "Patient Refund"].includes(this.draft.transactionType)) {
      if (!this.draft.receipt) { Utils.showToast("Cash refund requires a confirmed payment receipt.", "error"); return; }
      if (this.draft.requestedAmount <= 0) { Utils.showToast("Requested refund amount must be greater than zero.", "error"); return; }
    }
    if (this.step < 5) { this.step++; this.renderWorkflow(AppLayout.getModuleContainer()); }
  },

  submitRequest() {
    if (!this.draft.confirmed) { Utils.showToast("Please check the confirmation box.", "error"); return; }
    const c = this.draft.claim;
    const r = this.draft.receipt;
    const confirmedAmt = r ? (r.allocations.find(a => a.claimId === c.claimId && !a.reversed)?.allocatedAmount || 0) : 0;
    const s = AppLayout.session;
    const nowStr = Utils.formatDateTime(new Date());
    const list = RefundData.getRefunds();
    const id = `RFD-2026-${String(list.length + 1).padStart(4, "0")}`;

    list.unshift({
      refundRequestId: id,
      claimId: c.claimId,
      claimVersionId: c.claimVersion,
      originalPaymentId: r ? r.receiptId : "",
      paymentReference: r ? r.insurerPaymentReference : "",
      reconciliationId: "",
      transactionType: this.draft.transactionType,
      refundRecipientType: this.draft.recipientType,
      insuranceProvider: c.insuranceProvider,
      refundReason: this.draft.reason,
      originalReceivedAmount: confirmedAmt,
      requestedAmount: this.draft.requestedAmount,
      reservedAmount: this.draft.requestedAmount,
      approvedAmount: 0,
      processedAmount: 0,
      refundMethod: this.draft.method,
      refundReference: "",
      supportingReference: this.draft.supportingReference,
      status: "Pending Approval",
      requestedBy: `${s.name} (${s.employeeId})`,
      requestedAt: Utils.getRelativeDateISO(0),
      requestedDateTime: nowStr,
      approvedBy: "", approvedAt: "", processedBy: "", processedAt: "",
      remarks: this.draft.remarks || "Submitted for approval.",
      refundHistory: [{ event: "Submitted for Approval", status: "Pending Approval", dateTime: nowStr, by: `${s.name} (${s.employeeId})`, remarks: this.draft.reason }]
    });

    RefundData.saveRefunds(list);
    Utils.showToast(`Refund request ${id} submitted for approval.`, "success");
    this.backToList();
  },

  simApprove(id) {
    const list = RefundData.getRefunds();
    const r = list.find(x => x.refundRequestId === id);
    if (!r) return;
    const nowStr = Utils.formatDateTime(new Date());
    r.status = "Approved";
    r.approvedAmount = r.requestedAmount;
    r.approvedBy = "Simulated Authorized Finance Reviewer (FIN-9001)";
    r.approvedAt = nowStr;
    r.refundHistory.push({ event: "Approved by Finance Reviewer", status: "Approved", dateTime: nowStr, by: r.approvedBy, remarks: "Approved for processing." });
    RefundData.saveRefunds(list);
    Utils.showToast(`Refund ${id} approved by simulated Finance Reviewer.`, "success");
    this.render(AppLayout.getModuleContainer());
  },

  processRefund(id) {
    const list = RefundData.getRefunds();
    const r = list.find(x => x.refundRequestId === id);
    if (!r) return;
    const nowStr = Utils.formatDateTime(new Date());
    const txn = `TXN-RFD-${Math.floor(1000 + Math.random() * 9000)}`;
    r.status = "Processed";
    r.processedAmount = r.approvedAmount || r.requestedAmount;
    r.reservedAmount = 0;
    r.refundReference = txn;
    r.processedBy = `${AppLayout.session.name} (${AppLayout.session.employeeId})`;
    r.processedAt = nowStr;
    r.refundHistory.push({ event: "Refund Processed (Simulated)", status: "Processed", dateTime: nowStr, by: r.processedBy, remarks: `Transaction ${txn} confirmed.` });
    RefundData.saveRefunds(list);
    if (typeof AuditService !== "undefined") AuditService.logAuditEvent({ module: "Refund Processing", category: "Refund Processing", action: "Refund Processed", entityType: "RefundRequest", entityId: id, claimId: r.claimId, previousState: "Approved", newState: "Processed", outcome: "Success", transactionReference: txn, remarks: `Processed ${ReconciliationEngine.formatINR2(r.processedAmount)}` });
    Utils.showToast("Refund successfully processed in the demonstration environment.", "success");
    this.render(AppLayout.getModuleContainer());
  },

  openDetails(id) {
    this.loadData();
    this.activeRecord = this.refunds.find(r => r.refundRequestId === id);
    this.mode = "details";
    this.renderDetails(AppLayout.getModuleContainer());
  },

  renderDetails(container) {
    const r = this.activeRecord;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Refund Details — ${Utils.escapeHtml(r.refundRequestId)}</h1><p>${Utils.escapeHtml(r.claimId)} &bull; ${Utils.escapeHtml(r.transactionType)}</p></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.backToList()">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.mode='print'; RefundModule.renderPrintView(AppLayout.getModuleContainer());">Print Refund Summary</button>
        </div>
      </div>
      <div class="elig-grid-4" style="margin-bottom:14px;">
        <div class="fin-box"><div class="fin-label">Original Received</div><div class="fin-amount">${ReconciliationEngine.formatINR2(r.originalReceivedAmount)}</div></div>
        <div class="fin-box fin-box-patient"><div class="fin-label">Requested Refund</div><div class="fin-amount">${ReconciliationEngine.formatINR2(r.requestedAmount)}</div></div>
        <div class="fin-box fin-box-insurer"><div class="fin-label">Processed Amount</div><div class="fin-amount">${ReconciliationEngine.formatINR2(r.processedAmount)}</div></div>
        <div class="fin-box"><div class="fin-label">Status</div><div class="detail-kv-val"><span class="cl-badge ${this.getBadgeClass(r.status)}">${Utils.escapeHtml(r.status)}</span></div></div>
      </div>
      <div class="ins-card">
        <div class="elig-section-title">Transaction History</div>
        <div class="pre-timeline">
          ${r.refundHistory.map(h => `<div class="pre-timeline-item"><strong>${Utils.escapeHtml(h.event)}</strong><div class="history-meta">${Utils.escapeHtml(h.dateTime)} &bull; ${Utils.escapeHtml(h.by)}</div><div class="history-remarks">${Utils.escapeHtml(h.remarks)}</div></div>`).join("")}
        </div>
      </div>
    `;
  },

  renderPrintView(container) {
    const r = this.activeRecord;
    container.innerHTML = `
      <div class="dash-header-bar elig-no-print">
        <div class="dash-title-wrap"><h1>Print Refund Summary</h1></div>
        <div class="dash-controls">
          <button type="button" class="ins-btn ins-btn-secondary" onclick="RefundModule.openDetails('${Utils.escapeHtml(r.refundRequestId)}')">&larr; Back</button>
          <button type="button" class="ins-btn ins-btn-primary" onclick="window.print()">Print Now</button>
        </div>
      </div>
      <div class="ins-card" style="max-width:780px; margin:0 auto;">
        <h2 style="font-size:18px; font-weight:800; border-bottom:2px solid #111827; padding-bottom:10px; margin-bottom:14px;">MEDORA HOSPITAL — SIMULATED REFUND PROCESSING SUMMARY</h2>
        <div class="elig-grid-3">
          <div><div class="detail-kv-label">Refund Request ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.refundRequestId)}</div></div>
          <div><div class="detail-kv-label">Transaction Ref</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.refundReference || "Pending")}</div></div>
          <div><div class="detail-kv-label">Claim ID</div><div class="detail-kv-val font-mono">${Utils.escapeHtml(r.claimId)}</div></div>
          <div><div class="detail-kv-label">Provider</div><div class="detail-kv-val">${Utils.escapeHtml(r.insuranceProvider)}</div></div>
          <div><div class="detail-kv-label">Reason</div><div class="detail-kv-val">${Utils.escapeHtml(r.refundReason)}</div></div>
          <div><div class="detail-kv-label">Processed Amount</div><div class="detail-kv-val">${ReconciliationEngine.formatINR2(r.processedAmount)}</div></div>
        </div>
      </div>
    `;
  }
};
