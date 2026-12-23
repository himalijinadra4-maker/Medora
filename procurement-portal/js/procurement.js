/**
 * PROCUREMENT.JS — PROCU-P1-003 & PROCU-P1-004
 * One sidebar menu ("Procurement") with internal tabs:
 *   - Purchase Requests (List, Full-Page New PR Form, Details & Approval Actions)
 *   - Purchase Orders (List, 5-Step Full-Page Wizard, Details, Timeline, Print/PDF)
 *   - Goods Received (GRN List, Full-Page Record GRN w/ Matching & Partial Deliveries)
 *   - Tender Reviews (Shown when applicable / configured)
 */

const ProcurementModule = {
  _tab: "requests", // requests | orders | grn | tenders
  _view: "list",    // list | pr-new | pr-detail | po-new | po-detail | grn-new | grn-detail | tender-detail
  _selectedId: null,

  _prFilters: { search: "", department: "all", priority: "all", status: "all", dateFrom: "", dateTo: "" },
  _poFilters: { search: "", supplier: "all", status: "all", deliveryStatus: "all", dateFrom: "", dateTo: "" },
  _grnSearch: "",

  // Draft state for New PR full-page form
  _prDraft: null,
  // Draft state for 5-step Create PO wizard
  _poDraft: null,
  _poStep: 1,
  // Draft state for Record GRN form
  _grnDraft: null,

  statusBadge(status) {
    return window.Dashboard ? Dashboard.statusBadge(status) : `<span class="proc-badge proc-badge-gray">${DataStore.escapeHtml(status)}</span>`;
  },

  canShowTenderTab() {
    const cfg = DataStore.getConfig();
    const list = DataStore.get().tenderReviews || [];
    return Boolean(cfg.tenderReviewRequired || list.length > 0);
  },

  switchTab(tab) {
    this._tab = tab;
    this._view = "list";
    this._selectedId = null;
    Navigation.navigateTo("procurement", { tab });
  },

  backToList(tab) {
    this._tab = tab || this._tab || "requests";
    this._view = "list";
    this._selectedId = null;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: this._tab });
  },

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["requests", "orders", "grn", "tenders"].includes(params.tab)) {
      if (this._tab !== params.tab) {
        this._view = "list";
        this._selectedId = null;
      }
      this._tab = params.tab;
    }

    if (this._view === "pr-new") { this.renderNewPrForm(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "pr-detail") { this.renderPrDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "po-new") { this.renderPoWizard(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "po-detail") { this.renderPoDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "grn-new") { this.renderNewGrnForm(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "grn-detail") { this.renderGrnDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "tender-detail") { this.renderTenderDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }

    const d = DataStore.get();
    const showTender = this.canShowTenderTab();
    const pendingPrCount = (d.purchaseRequests || []).filter(r => ["Pending Approval", "Pending Higher Approval", "Changes Requested"].includes(r.status)).length;
    const openPoCount = (d.purchaseOrders || []).filter(p => !["Completed", "Cancelled", "Rejected"].includes(p.status)).length;
    const grnCount = (d.goodsReceipts || []).length;
    const tenderCount = (d.tenderReviews || []).filter(t => t.status === "Pending Review").length;

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:21px; font-weight:700; color:#111827; letter-spacing:-0.015em;">Procurement</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Manage purchase requests, purchase orders, goods receipts, and applicable tender reviews.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${this._tab === "requests" ? `<button type="button" class="btn btn-primary btn-sm" onclick="ProcurementModule.openNewPr()"><i data-lucide="plus" style="width:13px; height:13px;"></i> New Purchase Request</button>` : ""}
          ${this._tab === "orders" ? `<button type="button" class="btn btn-primary btn-sm" onclick="ProcurementModule.openCreatePo()"><i data-lucide="plus" style="width:13px; height:13px;"></i> Create Purchase Order</button>` : ""}
          ${this._tab === "grn" ? `<button type="button" class="btn btn-primary btn-sm" onclick="ProcurementModule.openNewGrn()"><i data-lucide="package-check" style="width:13px; height:13px;"></i> Record Goods Receipt</button>` : ""}
        </div>
      </div>

      <div class="portal-tabs" style="margin-bottom:16px;">
        <button type="button" class="portal-tab ${this._tab === "requests" ? "active" : ""}" onclick="ProcurementModule.switchTab('requests')">
          <i data-lucide="clipboard-list"></i><span>Purchase Requests</span>
          <span class="portal-tab-badge">${pendingPrCount}</span>
        </button>
        <button type="button" class="portal-tab ${this._tab === "orders" ? "active" : ""}" onclick="ProcurementModule.switchTab('orders')">
          <i data-lucide="shopping-bag"></i><span>Purchase Orders</span>
          <span class="portal-tab-badge">${openPoCount}</span>
        </button>
        <button type="button" class="portal-tab ${this._tab === "grn" ? "active" : ""}" onclick="ProcurementModule.switchTab('grn')">
          <i data-lucide="package-check"></i><span>Goods Received</span>
          <span class="portal-tab-badge">${grnCount}</span>
        </button>
        ${showTender ? `
          <button type="button" class="portal-tab ${this._tab === "tenders" ? "active" : ""}" onclick="ProcurementModule.switchTab('tenders')">
            <i data-lucide="scale"></i><span>Tender Reviews</span>
            <span class="portal-tab-badge">${tenderCount}</span>
          </button>
        ` : ""}
      </div>

      <div id="procurementTabBody">
        ${this._tab === "orders" ? this.renderPoList() : this._tab === "grn" ? this.renderGrnList() : this._tab === "tenders" ? this.renderTenderList() : this.renderPrList()}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // TAB 1 — PURCHASE REQUESTS
  // =========================================================================
  renderPrList() {
    const esc = DataStore.escapeHtml;
    const f = this._prFilters;
    const all = DataStore.get().purchaseRequests || [];
    const depts = Array.from(new Set(all.map(r => r.department)));
    const filtered = all.filter(r => {
      if (f.search) {
        const q = f.search.toLowerCase();
        if (!`${r.id} ${r.department} ${r.requestedBy} ${r.reason}`.toLowerCase().includes(q)) return false;
      }
      if (f.department !== "all" && r.department !== f.department) return false;
      if (f.priority !== "all" && r.priority !== f.priority) return false;
      if (f.status === "Pending") {
        if (!["Pending Approval", "Pending Higher Approval", "Changes Requested"].includes(r.status)) return false;
      } else if (f.status !== "all" && r.status !== f.status) return false;
      if (f.dateFrom && r.requestDate < f.dateFrom) return false;
      if (f.dateTo && r.requestDate > f.dateTo) return false;
      return true;
    });

    return `
      <div class="proc-section-card">
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search ID, department, requester..." value="${esc(f.search)}" oninput="ProcurementModule._prFilters.search=this.value; ProcurementModule.refreshPrTable();" style="min-width:210px;">
          <select onchange="ProcurementModule._prFilters.department=this.value; ProcurementModule.refreshPrTable();">
            <option value="all">All Departments</option>
            ${depts.map(dp => `<option value="${esc(dp)}" ${f.department === dp ? "selected" : ""}>${esc(dp)}</option>`).join("")}
          </select>
          <select onchange="ProcurementModule._prFilters.priority=this.value; ProcurementModule.refreshPrTable();">
            <option value="all">All Priorities</option>
            <option value="High" ${f.priority === "High" ? "selected" : ""}>High</option>
            <option value="Medium" ${f.priority === "Medium" ? "selected" : ""}>Medium</option>
            <option value="Low" ${f.priority === "Low" ? "selected" : ""}>Low</option>
          </select>
          <select onchange="ProcurementModule._prFilters.status=this.value; ProcurementModule.refreshPrTable();">
            <option value="all" ${f.status === "all" ? "selected" : ""}>All Statuses</option>
            <option value="Pending" ${f.status === "Pending" ? "selected" : ""}>Pending (All)</option>
            ${["Draft", "Pending Approval", "Changes Requested", "Pending Higher Approval", "Pending Tender Review", "Approved", "Rejected", "Converted to PO", "Cancelled"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
          <input type="date" title="From Date" value="${esc(f.dateFrom)}" onchange="ProcurementModule._prFilters.dateFrom=this.value; ProcurementModule.refreshPrTable();">
          <input type="date" title="To Date" value="${esc(f.dateTo)}" onchange="ProcurementModule._prFilters.dateTo=this.value; ProcurementModule.refreshPrTable();">
          <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.resetPrFilters()">Reset</button>
        </div>
        <div class="proc-table-wrap" id="prTableContainer">
          ${this.buildPrTableRows(filtered)}
        </div>
      </div>
    `;
  },

  buildPrTableRows(list) {
    const esc = DataStore.escapeHtml;
    return `
      <table class="proc-table">
        <thead>
          <tr>
            <th>Request ID</th>
            <th>Requesting Department</th>
            <th>Requested By</th>
            <th>Request Date</th>
            <th>Items</th>
            <th>Estimated Amount</th>
            <th>Priority</th>
            <th>Approval Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:26px; color:#6B7280;">No purchase requests match your filters.</td></tr>` : list.map(r => `
            <tr>
              <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(r.id)}</td>
              <td>${esc(r.department)}</td>
              <td>${esc(r.requestedBy)}</td>
              <td>${esc(r.requestDate)}</td>
              <td>${(r.items || []).length}</td>
              <td style="font-weight:600;">${DataStore.formatCurrency(r.estimatedAmount)}</td>
              <td><span class="proc-badge ${r.priority === "High" ? "proc-badge-red" : "proc-badge-gray"}">${esc(r.priority)}</span></td>
              <td>${this.statusBadge(r.status)}</td>
              <td>
                <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPrDetail('${esc(r.id)}')">View Details</button>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  },

  refreshPrTable() {
    const box = document.getElementById("procurementTabBody");
    if (box) box.innerHTML = this.renderPrList();
  },

  resetPrFilters() {
    this._prFilters = { search: "", department: "all", priority: "all", status: "all", dateFrom: "", dateTo: "" };
    this.refreshPrTable();
  },

  // --- FULL-PAGE NEW PURCHASE REQUEST FORM ---
  openNewPr(prefillItemCode = "") {
    const user = Auth.getCurrentUser() || {};
    const d = DataStore.get();
    const id = DataStore.nextId("PR-2026", d.purchaseRequests);
    const today = new Date().toISOString().slice(0, 10);
    const reqDate = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const preItem = prefillItemCode ? (d.inventoryItems || []).find(i => i.code === prefillItemCode) : null;
    const defaultItem = preItem
      ? [{ code: preItem.code, name: preItem.name, category: preItem.category, currentStock: preItem.currentStock, unit: preItem.unit, qty: Math.max(1, preItem.minQty - preItem.currentStock), unitPrice: preItem.unitPrice, remarks: "Replenishment for low stock" }]
      : [];

    this._prDraft = {
      id,
      requestDate: today,
      requiredDate: reqDate,
      requestedBy: user.name || "Arjun Mehta",
      requestedById: user.id || "PRC-2041",
      department: "Procurement & Supply Chain",
      priority: preItem ? "High" : "Medium",
      deliveryLocation: preItem ? preItem.location : "Medora Hospital — Central Store",
      reason: preItem ? `Restock ${preItem.name} below minimum quantity.` : "",
      preferredSupplierId: "",
      documents: [],
      notes: "",
      items: defaultItem
    };
    this._tab = "requests";
    this._view = "pr-new";
    window.location.hash = "procurement/requests";
    this.renderNewPrForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderNewPrForm(container) {
    if (!container || !this._prDraft) return;
    const p = this._prDraft;
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const total = p.items.reduce((sum, it) => sum + (Number(it.qty) * Number(it.unitPrice)), 0);

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Purchase Requests", "ProcurementModule.backToList('requests')")}
      <div style="margin-bottom:16px;">
        <h1 style="font-size:20px; font-weight:700; color:#111827;">New Purchase Request</h1>
        <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Complete all three sections below to save a draft or submit for approval.</p>
      </div>

      <!-- Section 1 -->
      <div class="proc-form-section">
        <div class="proc-form-section-title"><span>Section 1 &mdash; Request Information</span></div>
        <div class="proc-form-grid-3">
          <div class="proc-form-field"><label>Request ID</label><input class="form-control" value="${esc(p.id)}" disabled></div>
          <div class="proc-form-field"><label>Request Date</label><input type="date" class="form-control" value="${esc(p.requestDate)}" onchange="ProcurementModule._prDraft.requestDate=this.value"></div>
          <div class="proc-form-field"><label>Requested By</label><input class="form-control" value="${esc(p.requestedBy)}" disabled></div>
          <div class="proc-form-field">
            <label>Department *</label>
            <select class="form-control" onchange="ProcurementModule._prDraft.department=this.value">
              ${["Procurement & Supply Chain", "Pharmacy", "Operation Theatre", "Emergency Ward", "ICU", "Central Store", "General Medicine"].map(dp => `<option ${p.department === dp ? "selected" : ""}>${dp}</option>`).join("")}
            </select>
          </div>
          <div class="proc-form-field"><label>Required Delivery Date *</label><input type="date" class="form-control" value="${esc(p.requiredDate)}" onchange="ProcurementModule._prDraft.requiredDate=this.value"></div>
          <div class="proc-form-field">
            <label>Priority</label>
            <select class="form-control" onchange="ProcurementModule._prDraft.priority=this.value">
              ${["Low", "Medium", "High"].map(pr => `<option ${p.priority === pr ? "selected" : ""}>${pr}</option>`).join("")}
            </select>
          </div>
          <div class="proc-form-field">
            <label>Delivery Location *</label>
            <select class="form-control" onchange="ProcurementModule._prDraft.deliveryLocation=this.value">
              ${(d.facilities || []).map(fl => `<option ${p.deliveryLocation === fl ? "selected" : ""}>${esc(fl)}</option>`).join("")}
            </select>
          </div>
          <div class="proc-form-field" style="grid-column:span 2;">
            <label>Reason for Purchase *</label>
            <input type="text" class="form-control" placeholder="State why these items are needed" value="${esc(p.reason)}" oninput="ProcurementModule._prDraft.reason=this.value">
          </div>
        </div>
      </div>

      <!-- Section 2 -->
      <div class="proc-form-section">
        <div class="proc-form-section-title">
          <span>Section 2 &mdash; Requested Items</span>
          <div style="display:flex; gap:8px; align-items:center;">
            <select id="prAddItemSelect" class="form-control" style="height:32px; font-size:12px;">
              <option value="">+ Select item to add...</option>
              ${(d.inventoryItems || []).map(it => `<option value="${esc(it.code)}">${esc(it.name)} (${esc(it.code)} &bull; Stock: ${it.currentStock})</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.addPrDraftItem()">Add Item</button>
          </div>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Item / Code</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Unit</th>
                <th>Required Qty</th>
                <th>Est. Unit Price</th>
                <th>Est. Total</th>
                <th>Remarks</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${p.items.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:22px; color:#6B7280;">No items added yet. Select an item above and click Add Item.</td></tr>` : p.items.map((it, idx) => `
                <tr>
                  <td><div style="font-weight:600;">${esc(it.name)}</div><div style="font-size:11px; color:#6B7280;">${esc(it.code)}</div></td>
                  <td>${esc(it.category)}</td>
                  <td>${it.currentStock}</td>
                  <td>${esc(it.unit)}</td>
                  <td><input type="number" min="1" class="form-control" style="width:76px; height:32px;" value="${it.qty}" oninput="ProcurementModule.updatePrDraftItem(${idx}, 'qty', this.value)"></td>
                  <td><input type="number" min="0" class="form-control" style="width:96px; height:32px;" value="${it.unitPrice}" oninput="ProcurementModule.updatePrDraftItem(${idx}, 'unitPrice', this.value)"></td>
                  <td style="font-weight:600;" id="prLineTotal_${idx}">${DataStore.formatCurrency(Number(it.qty) * Number(it.unitPrice))}</td>
                  <td><input type="text" class="form-control" style="min-width:120px; height:32px;" value="${esc(it.remarks || "")}" oninput="ProcurementModule._prDraft.items[${idx}].remarks=this.value"></td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.removePrDraftItem(${idx})">Remove</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div style="margin-top:12px; text-align:right; font-size:14px; font-weight:700; color:#111827;">
          Estimated Total: <span id="prDraftGrandTotal">${DataStore.formatCurrency(total)}</span>
        </div>
      </div>

      <!-- Section 3 -->
      <div class="proc-form-section">
        <div class="proc-form-section-title"><span>Section 3 &mdash; Supporting Information</span></div>
        <div class="proc-form-grid-2">
          <div class="proc-form-field">
            <label>Preferred Supplier (Optional)</label>
            <select class="form-control" onchange="ProcurementModule._prDraft.preferredSupplierId=this.value">
              <option value="">No preference</option>
              ${(d.suppliers || []).map(s => `<option value="${esc(s.id)}" ${p.preferredSupplierId === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
            </select>
          </div>
          <div class="proc-form-field">
            <label>Supporting Documents</label>
            <input type="file" class="form-control" multiple onchange="ProcurementModule._prDraft.documents=Array.from(this.files).map(f=>f.name)">
          </div>
        </div>
        <div class="proc-form-field" style="margin-top:12px;">
          <label>Additional Notes</label>
          <textarea class="form-control" rows="2" placeholder="Optional delivery or approval notes" oninput="ProcurementModule._prDraft.notes=this.value">${esc(p.notes)}</textarea>
        </div>
      </div>

      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="ProcurementModule.backToList('requests')">Cancel</button>
        <button type="button" class="btn btn-secondary" onclick="ProcurementModule.saveNewPr('Draft')">Save Draft</button>
        <button type="button" class="btn btn-primary" onclick="ProcurementModule.saveNewPr('Submit')">Submit for Approval</button>
      </div>
    `;
  },

  addPrDraftItem() {
    const code = document.getElementById("prAddItemSelect")?.value;
    if (!code) return;
    const item = (DataStore.get().inventoryItems || []).find(i => i.code === code);
    if (!item) return;
    if (this._prDraft.items.some(i => i.code === code)) {
      App.showToast("Already Added", "This item is already listed in the request.", "warning");
      return;
    }
    this._prDraft.items.push({
      code: item.code,
      name: item.name,
      category: item.category,
      currentStock: item.currentStock,
      unit: item.unit,
      qty: Math.max(1, item.minQty - item.currentStock || 10),
      unitPrice: item.unitPrice,
      remarks: ""
    });
    this.renderNewPrForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  updatePrDraftItem(idx, field, val) {
    if (!this._prDraft || !this._prDraft.items[idx]) return;
    this._prDraft.items[idx][field] = Number(val || 0);
    const lt = document.getElementById(`prLineTotal_${idx}`);
    if (lt) lt.textContent = DataStore.formatCurrency(Number(this._prDraft.items[idx].qty) * Number(this._prDraft.items[idx].unitPrice));
    const total = this._prDraft.items.reduce((sum, it) => sum + (Number(it.qty) * Number(it.unitPrice)), 0);
    const gt = document.getElementById("prDraftGrandTotal");
    if (gt) gt.textContent = DataStore.formatCurrency(total);
  },

  removePrDraftItem(idx) {
    this._prDraft.items.splice(idx, 1);
    this.renderNewPrForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  saveNewPr(mode) {
    const p = this._prDraft;
    if (!p) return;
    if (!p.reason.trim() || p.items.length === 0) {
      App.showToast("Incomplete Form", "Please add a reason for purchase and at least one item.", "warning");
      return;
    }
    const cfg = DataStore.getConfig();
    const estimatedAmount = p.items.reduce((sum, it) => sum + (Number(it.qty) * Number(it.unitPrice)), 0);
    let status = "Draft";
    let histNote = "Saved as draft.";

    if (mode === "Submit") {
      if (cfg.tenderReviewRequired && estimatedAmount >= Number(cfg.tenderReviewThreshold)) {
        status = "Pending Tender Review";
        histNote = "Submitted and routed for Tender Committee Review per configured threshold.";
      } else if (estimatedAmount > Number(cfg.standardApprovalLimit)) {
        status = "Pending Higher Approval";
        histNote = "Submitted and routed for Higher Authority Approval per configured threshold.";
      } else {
        status = "Pending Approval";
        histNote = "Submitted for approval.";
      }
    }

    const record = Object.assign({}, p, {
      estimatedAmount,
      status,
      orderedQtyMap: {},
      approvalHistory: [{ date: p.requestDate, actor: p.requestedBy, action: mode === "Submit" ? "Submitted" : "Draft Saved", note: histNote }]
    });

    const d = DataStore.get();
    d.purchaseRequests.unshift(record);
    if (status === "Pending Tender Review") {
      d.tenderReviews.unshift({
        id: DataStore.nextId("TND-2026", d.tenderReviews),
        prId: record.id,
        description: `${record.department} — ${record.reason}`,
        estimatedAmount: record.estimatedAmount,
        submittedDate: record.requestDate,
        status: "Pending Review",
        recommendation: "Awaiting committee review.",
        history: [{ date: record.requestDate, actor: record.requestedBy, note: "Auto-created from high-value purchase request." }]
      });
    }
    DataStore.logActivity("Purchase Request " + (mode === "Submit" ? "Submitted" : "Saved"), `${record.id} (${DataStore.formatCurrency(estimatedAmount)}) — ${status}.`);
    if (mode === "Submit") DataStore.addNotification("Purchase Request Submitted", `${record.id} is now ${status}.`, "Approval", false);
    DataStore.save();
    this._prDraft = null;
    App.showToast("Purchase Request Saved", `${record.id} — ${status}.`, "success");
    this.openPrDetail(record.id);
  },

  // --- PURCHASE REQUEST DETAILS ---
  openPrDetail(id) {
    this._tab = "requests";
    this._view = "pr-detail";
    this._selectedId = id;
    if (!window.location.hash.startsWith("#procurement")) {
      window.location.hash = "procurement/requests";
    }
    this.renderPrDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderPrDetail(container, id) {
    const r = (DataStore.get().purchaseRequests || []).find(item => item.id === id);
    if (!container || !r) {
      this.backToList("requests");
      return;
    }
    const esc = DataStore.escapeHtml;
    const user = Auth.getCurrentUser() || {};
    const cfg = DataStore.getConfig();
    const isSelf = cfg.preventSelfApproval && r.requestedById === user.id;
    const canApprove = Boolean(user.canApprovePO && !isSelf && ["Pending Approval", "Pending Higher Approval", "Changes Requested"].includes(r.status));
    const canCreatePo = r.status === "Approved";
    const supplier = (DataStore.get().suppliers || []).find(s => s.id === r.preferredSupplierId);

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Purchase Requests", "ProcurementModule.backToList('requests')")}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div>
          <div style="display:flex; align-items:center; gap:10px;">
            <h1 style="font-size:20px; font-weight:700; color:#111827; font-family:'JetBrains Mono',monospace;">${esc(r.id)}</h1>
            ${this.statusBadge(r.status)}
          </div>
          <p style="font-size:12.5px; color:#6B7280; margin-top:3px;">${esc(r.department)} &bull; Requested by ${esc(r.requestedBy)} on ${esc(r.requestDate)}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${canApprove ? `
            <button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.actOnPr('${esc(r.id)}', 'Approved')">Approve</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.actOnPr('${esc(r.id)}', 'Changes Requested')">Request Changes</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.actOnPr('${esc(r.id)}', 'Pending Higher Approval')">Forward Higher</button>
            ${cfg.tenderReviewRequired ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.actOnPr('${esc(r.id)}', 'Pending Tender Review')">Send to Tender</button>` : ""}
            <button type="button" class="btn btn-sm btn-danger" onclick="ProcurementModule.promptRejectPr('${esc(r.id)}')">Reject</button>
          ` : ""}
          ${canCreatePo ? `<button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.openCreatePo('${esc(r.id)}')">Create Purchase Order</button>` : ""}
          ${r.linkedPoId ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPoDetail('${esc(r.linkedPoId)}')">View Linked PO (${esc(r.linkedPoId)})</button>` : ""}
        </div>
      </div>

      ${isSelf && ["Pending Approval", "Pending Higher Approval"].includes(r.status) ? `
        <div class="proc-auth-alert warning"><i data-lucide="shield-alert"></i><span>Self-approval is disabled by governance policy. Another authorized approver must approve your request.</span></div>
      ` : ""}

      <div class="proc-info-grid" style="margin-top:0; margin-bottom:16px;">
        <div class="proc-detail-card">
          <h3>Request Summary</h3>
          <div class="proc-detail-row"><span>Delivery Location</span><span>${esc(r.deliveryLocation)}</span></div>
          <div class="proc-detail-row"><span>Required By</span><span>${esc(r.requiredDate)}</span></div>
          <div class="proc-detail-row"><span>Priority</span><span>${esc(r.priority)}</span></div>
          <div class="proc-detail-row"><span>Preferred Supplier</span><span>${supplier ? esc(supplier.name) : "—"}</span></div>
          <div class="proc-detail-row"><span>Estimated Amount</span><span style="font-weight:700;">${DataStore.formatCurrency(r.estimatedAmount)}</span></div>
          <div class="proc-detail-row"><span>Reason</span><span>${esc(r.reason)}</span></div>
          <div class="proc-detail-row"><span>Documents</span><span>${(r.documents || []).length ? esc(r.documents.join(", ")) : "None"}</span></div>
        </div>
        <div class="proc-detail-card">
          <h3>Approval History</h3>
          <div class="proc-timeline">
            ${(r.approvalHistory || []).map(h => `
              <div class="proc-timeline-item">
                <span class="proc-timeline-dot done"></span>
                <div>
                  <div style="font-weight:600; color:#111827;">${esc(h.action)} <span style="font-weight:400; color:#6B7280;">by ${esc(h.actor)}</span></div>
                  <div style="font-size:11.5px; color:#6B7280;">${esc(h.date)}${h.note ? " &bull; " + esc(h.note) : ""}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <div class="proc-section-card">
        <div class="proc-section-header"><div class="proc-section-title">Requested Items</div></div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item</th><th>Code</th><th>Category</th><th>Unit</th><th>Quantity</th><th>Est. Unit Price</th><th>Est. Total</th><th>Remarks</th></tr></thead>
            <tbody>
              ${(r.items || []).map(it => `
                <tr>
                  <td style="font-weight:600;">${esc(it.name)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(it.code)}</td>
                  <td>${esc(it.category)}</td>
                  <td>${esc(it.unit)}</td>
                  <td>${it.qty}</td>
                  <td>${DataStore.formatCurrency(it.unitPrice)}</td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(Number(it.qty) * Number(it.unitPrice))}</td>
                  <td>${esc(it.remarks || "—")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  actOnPr(id, newStatus, reasonNote = "") {
    const d = DataStore.get();
    const r = (d.purchaseRequests || []).find(item => item.id === id);
    if (!r) return;
    const user = Auth.getCurrentUser() || {};
    const cfg = DataStore.getConfig();
    if (newStatus === "Approved" && cfg.preventSelfApproval && r.requestedById === user.id) {
      App.showToast("Action Blocked", "You cannot approve your own purchase request.", "danger");
      return;
    }
    r.status = newStatus;
    const today = new Date().toISOString().slice(0, 10);
    r.approvalHistory.push({ date: today, actor: user.name || "Officer", action: newStatus, note: reasonNote || `Status updated to ${newStatus}.` });
    if (newStatus === "Pending Tender Review" && !(d.tenderReviews || []).some(t => t.prId === r.id)) {
      d.tenderReviews.unshift({
        id: DataStore.nextId("TND-2026", d.tenderReviews),
        prId: r.id,
        description: `${r.department} — ${r.reason}`,
        estimatedAmount: r.estimatedAmount,
        submittedDate: today,
        status: "Pending Review",
        recommendation: "Awaiting committee decision.",
        history: [{ date: today, actor: user.name || "Officer", note: "Sent from Purchase Request details." }]
      });
    }
    DataStore.save();
    if (window.MedoraBridge && r.source === "MedoraBridge") {
      const savedPr = window.MedoraBridge.upsert("resourceRequests", {
        id: r.id,
        status: newStatus,
        approvalHistory: r.approvalHistory,
        decisionNote: reasonNote || `Status updated to ${newStatus}.`,
        decidedBy: user.name || "Procurement Officer",
        decidedAt: new Date().toISOString()
      }, "procurement-portal");
      if (savedPr) {
        window.MedoraBridge.notify({
          title: `Resource Request ${newStatus}: ${r.id}`,
          targetPortal: "department-lead-portal",
          recordId: r.id,
          sourcePortal: "procurement-portal"
        });
      }
    }
    DataStore.logActivity("PR Updated", `${r.id} marked ${newStatus} by ${user.name}.`);
    Navigation.updateSidebarBadges();
    App.showToast("Request Updated", `${r.id} is now ${newStatus}.`, "success");
    this.renderPrDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  promptRejectPr(id) {
    App.openModal(
      `Reject ${id}`,
      `<label style="display:block; font-size:12px; font-weight:600; margin-bottom:6px;">Reason for Rejection *</label>
       <textarea id="rejectReasonInp" class="form-control" rows="3" placeholder="Provide a clear reason"></textarea>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-danger" onclick="const rs=document.getElementById('rejectReasonInp').value.trim(); if(!rs){App.showToast('Reason Required','Please enter a rejection reason.','warning');return;} App.closeModal(); ProcurementModule.actOnPr('${id}','Rejected',rs);">Confirm Reject</button>`
    );
  },

  // =========================================================================
  // TAB 2 — PURCHASE ORDERS (PROCU-P1-004)
  // =========================================================================
  renderPoList() {
    const esc = DataStore.escapeHtml;
    const f = this._poFilters;
    const all = DataStore.get().purchaseOrders || [];
    const suppliers = DataStore.get().suppliers || [];
    const filtered = all.filter(p => {
      if (f.search && !`${p.id} ${p.prId} ${p.supplierName}`.toLowerCase().includes(f.search.toLowerCase())) return false;
      if (f.supplier !== "all" && p.supplierId !== f.supplier) return false;
      if (f.status !== "all" && p.status !== f.status) return false;
      if (f.deliveryStatus === "open" && ["Fully Received", "Completed", "Cancelled"].includes(p.status)) return false;
      if (f.deliveryStatus === "received" && !["Partially Received", "Fully Received", "Completed"].includes(p.status)) return false;
      if (f.dateFrom && p.orderDate < f.dateFrom) return false;
      if (f.dateTo && p.orderDate > f.dateTo) return false;
      return true;
    });

    return `
      <div class="proc-section-card">
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search PO, PR ID, supplier..." value="${esc(f.search)}" oninput="ProcurementModule._poFilters.search=this.value; ProcurementModule.refreshPoTable();" style="min-width:210px;">
          <select onchange="ProcurementModule._poFilters.supplier=this.value; ProcurementModule.refreshPoTable();">
            <option value="all">All Suppliers</option>
            ${suppliers.map(s => `<option value="${esc(s.id)}" ${f.supplier === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
          </select>
          <select onchange="ProcurementModule._poFilters.status=this.value; ProcurementModule.refreshPoTable();">
            <option value="all">All Order Statuses</option>
            ${["Draft", "Pending Approval", "Approved", "Rejected", "Sent to Supplier", "Partially Received", "Fully Received", "Completed", "Cancelled"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
          <select onchange="ProcurementModule._poFilters.deliveryStatus=this.value; ProcurementModule.refreshPoTable();">
            <option value="all">All Deliveries</option>
            <option value="open" ${f.deliveryStatus === "open" ? "selected" : ""}>Awaiting Delivery</option>
            <option value="received" ${f.deliveryStatus === "received" ? "selected" : ""}>Received / Partial</option>
          </select>
          <input type="date" value="${esc(f.dateFrom)}" onchange="ProcurementModule._poFilters.dateFrom=this.value; ProcurementModule.refreshPoTable();">
          <input type="date" value="${esc(f.dateTo)}" onchange="ProcurementModule._poFilters.dateTo=this.value; ProcurementModule.refreshPoTable();">
          <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule._poFilters={search:'',supplier:'all',status:'all',deliveryStatus:'all',dateFrom:'',dateTo:''}; ProcurementModule.refreshPoTable();">Reset</button>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>PR ID</th>
                <th>Supplier Name</th>
                <th>Order Date</th>
                <th>Expected Delivery</th>
                <th>Total Amount</th>
                <th>Payment Status</th>
                <th>PO Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:26px; color:#6B7280;">No purchase orders match your filters.</td></tr>` : filtered.map(p => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(p.id)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(p.prId)}</td>
                  <td>${esc(p.supplierName)}</td>
                  <td>${esc(p.orderDate)}</td>
                  <td>${esc(p.expectedDelivery)}</td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(p.grandTotal)}</td>
                  <td>${esc(p.paymentStatus || "Unpaid")}</td>
                  <td>${this.statusBadge(p.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPoDetail('${esc(p.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  refreshPoTable() {
    const box = document.getElementById("procurementTabBody");
    if (box) box.innerHTML = this.renderPoList();
  },

  // --- 5-STEP CREATE PURCHASE ORDER WIZARD ---
  openCreatePo(prId = "") {
    const d = DataStore.get();
    const id = DataStore.nextId("PO-2026", d.purchaseOrders);
    const today = new Date().toISOString().slice(0, 10);
    const exp = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

    this._poDraft = {
      id,
      prId: "",
      supplierId: "",
      supplierName: "",
      supplierContact: "",
      supplierPhone: "",
      supplierEmail: "",
      supplierAddress: "",
      orderDate: today,
      expectedDelivery: exp,
      deliveryLocation: "Medora Hospital — Central Store",
      paymentTerms: "Net 30 Days",
      deliveryInstructions: "",
      terms: "Goods subject to quality inspection upon receipt.",
      notes: "",
      additionalCharges: 0,
      items: []
    };
    this._poStep = 1;
    if (prId) this.selectPrForPo(prId, true);
    this._tab = "orders";
    this._view = "po-new";
    window.location.hash = "procurement/orders";
    this.renderPoWizard(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  selectPrForPo(prId, silent = false) {
    const d = DataStore.get();
    const pr = (d.purchaseRequests || []).find(r => r.id === prId);
    if (!pr) return;
    const ordMap = pr.orderedQtyMap || {};
    this._poDraft.prId = pr.id;
    this._poDraft.deliveryLocation = pr.deliveryLocation || this._poDraft.deliveryLocation;
    this._poDraft.items = (pr.items || []).map(it => {
      const rem = Math.max(0, Number(it.qty) - Number(ordMap[it.code] || 0));
      return {
        code: it.code,
        name: it.name,
        unit: it.unit,
        approvedQty: rem,
        qty: rem,
        unitPrice: it.unitPrice,
        discount: 0,
        taxRate: 12
      };
    }).filter(it => it.approvedQty > 0);
    if (pr.preferredSupplierId) this.selectSupplierForPo(pr.preferredSupplierId, true);
    if (!silent) {
      this.renderPoWizard(document.getElementById("mainContent"));
      if (window.lucide) lucide.createIcons();
    }
  },

  selectSupplierForPo(supplierId, silent = false) {
    const s = (DataStore.get().suppliers || []).find(item => item.id === supplierId);
    if (!s) return;
    this._poDraft.supplierId = s.id;
    this._poDraft.supplierName = s.name;
    this._poDraft.supplierContact = s.contactPerson;
    this._poDraft.supplierPhone = s.phone;
    this._poDraft.supplierEmail = s.email;
    this._poDraft.supplierAddress = s.address;
    this._poDraft.paymentTerms = s.paymentTerms || "Net 30 Days";
    if (!silent) {
      this.renderPoWizard(document.getElementById("mainContent"));
      if (window.lucide) lucide.createIcons();
    }
  },

  calcPoTotals() {
    const p = this._poDraft;
    let subtotal = 0, discountTotal = 0, taxTotal = 0;
    (p.items || []).forEach(it => {
      const gross = Number(it.qty) * Number(it.unitPrice);
      const disc = gross * (Number(it.discount || 0) / 100);
      const net = gross - disc;
      const tax = net * (Number(it.taxRate || 0) / 100);
      subtotal += gross;
      discountTotal += disc;
      taxTotal += tax;
    });
    const additional = Number(p.additionalCharges || 0);
    const grandTotal = subtotal - discountTotal + taxTotal + additional;
    return { subtotal, discountTotal, taxTotal, additional, grandTotal };
  },

  poGoStep(step) {
    if (step > this._poStep) {
      if (this._poStep === 1 && !this._poDraft.prId) {
        App.showToast("Select Request", "Please choose an approved purchase request first.", "warning");
        return;
      }
      if (this._poStep === 2 && !this._poDraft.supplierId) {
        App.showToast("Select Supplier", "Please choose a supplier to continue.", "warning");
        return;
      }
      if (this._poStep === 3 && this._poDraft.items.every(i => Number(i.qty) <= 0)) {
        App.showToast("Order Quantities", "At least one item must have an order quantity above zero.", "warning");
        return;
      }
    }
    this._poStep = Math.max(1, Math.min(5, step));
    this.renderPoWizard(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderPoWizard(container) {
    if (!container || !this._poDraft) return;
    const p = this._poDraft;
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const approvedPrs = (d.purchaseRequests || []).filter(r => r.status === "Approved");
    const steps = ["Select Request", "Supplier Details", "Order Items", "Delivery & Payment", "Review & Confirm"];
    const totals = this.calcPoTotals();

    let stepHtml = "";
    if (this._poStep === 1) {
      stepHtml = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 1 &mdash; Select Approved Purchase Request</div>
          ${approvedPrs.length === 0 ? `<div style="padding:18px; color:#6B7280;">No approved purchase requests available for ordering. Approve a Purchase Request first.</div>` : `
            <div class="proc-table-wrap">
              <table class="proc-table">
                <thead><tr><th>Select</th><th>Request ID</th><th>Department</th><th>Requested By</th><th>Items</th><th>Est. Amount</th></tr></thead>
                <tbody>
                  ${approvedPrs.map(r => `
                    <tr>
                      <td><input type="radio" name="poPrChoice" ${p.prId === r.id ? "checked" : ""} onchange="ProcurementModule.selectPrForPo('${esc(r.id)}')"></td>
                      <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(r.id)}</td>
                      <td>${esc(r.department)}</td>
                      <td>${esc(r.requestedBy)}</td>
                      <td>${(r.items || []).length}</td>
                      <td style="font-weight:600;">${DataStore.formatCurrency(r.estimatedAmount)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    } else if (this._poStep === 2) {
      stepHtml = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 2 &mdash; Supplier Details</div>
          <div class="proc-form-grid-2">
            <div class="proc-form-field">
              <label>Select Supplier *</label>
              <select class="form-control" onchange="ProcurementModule.selectSupplierForPo(this.value)">
                <option value="">Choose supplier...</option>
                ${(d.suppliers || []).map(s => `<option value="${esc(s.id)}" ${p.supplierId === s.id ? "selected" : ""}>${esc(s.name)} (${esc(s.category)})</option>`).join("")}
              </select>
            </div>
            <div class="proc-form-field"><label>Contact Person</label><input class="form-control" value="${esc(p.supplierContact)}" oninput="ProcurementModule._poDraft.supplierContact=this.value"></div>
            <div class="proc-form-field"><label>Phone Number</label><input class="form-control" value="${esc(p.supplierPhone)}" oninput="ProcurementModule._poDraft.supplierPhone=this.value"></div>
            <div class="proc-form-field"><label>Email Address</label><input class="form-control" value="${esc(p.supplierEmail)}" oninput="ProcurementModule._poDraft.supplierEmail=this.value"></div>
            <div class="proc-form-field" style="grid-column:span 2;"><label>Supplier Address</label><input class="form-control" value="${esc(p.supplierAddress)}" oninput="ProcurementModule._poDraft.supplierAddress=this.value"></div>
          </div>
        </div>
      `;
    } else if (this._poStep === 3) {
      stepHtml = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 3 &mdash; Order Items &amp; Pricing</div>
          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr><th>Item</th><th>Unit</th><th>Approved Qty</th><th>Order Qty</th><th>Unit Price</th><th>Discount %</th><th>Tax %</th><th>Line Total</th></tr></thead>
              <tbody>
                ${p.items.map((it, idx) => {
                  const net = Number(it.qty) * Number(it.unitPrice) * (1 - Number(it.discount || 0) / 100);
                  const line = net * (1 + Number(it.taxRate || 0) / 100);
                  return `
                    <tr>
                      <td><div style="font-weight:600;">${esc(it.name)}</div><div style="font-size:11px; color:#6B7280;">${esc(it.code)}</div></td>
                      <td>${esc(it.unit)}</td>
                      <td>${it.approvedQty}</td>
                      <td><input type="number" min="0" max="${it.approvedQty}" class="form-control" style="width:74px; height:32px;" value="${it.qty}" onchange="ProcurementModule._poDraft.items[${idx}].qty=Math.min(${it.approvedQty}, Math.max(0, Number(this.value||0))); ProcurementModule.renderPoWizard(document.getElementById('mainContent'));"></td>
                      <td><input type="number" min="0" class="form-control" style="width:90px; height:32px;" value="${it.unitPrice}" onchange="ProcurementModule._poDraft.items[${idx}].unitPrice=Number(this.value||0); ProcurementModule.renderPoWizard(document.getElementById('mainContent'));"></td>
                      <td><input type="number" min="0" max="100" class="form-control" style="width:66px; height:32px;" value="${it.discount}" onchange="ProcurementModule._poDraft.items[${idx}].discount=Number(this.value||0); ProcurementModule.renderPoWizard(document.getElementById('mainContent'));"></td>
                      <td><input type="number" min="0" max="50" class="form-control" style="width:66px; height:32px;" value="${it.taxRate}" onchange="ProcurementModule._poDraft.items[${idx}].taxRate=Number(this.value||0); ProcurementModule.renderPoWizard(document.getElementById('mainContent'));"></td>
                      <td style="font-weight:600;">${DataStore.formatCurrency(line)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-top:16px; flex-wrap:wrap; gap:14px;">
            <div class="proc-form-field" style="width:200px;">
              <label>Additional Charges</label>
              <input type="number" min="0" class="form-control" value="${p.additionalCharges}" onchange="ProcurementModule._poDraft.additionalCharges=Number(this.value||0); ProcurementModule.renderPoWizard(document.getElementById('mainContent'));">
            </div>
            <div class="proc-totals-box" style="margin-left:0;">
              <div class="proc-totals-row"><span>Subtotal</span><span>${DataStore.formatCurrency(totals.subtotal)}</span></div>
              <div class="proc-totals-row"><span>Discount</span><span>-${DataStore.formatCurrency(totals.discountTotal)}</span></div>
              <div class="proc-totals-row"><span>Tax</span><span>${DataStore.formatCurrency(totals.taxTotal)}</span></div>
              <div class="proc-totals-row"><span>Additional Charges</span><span>${DataStore.formatCurrency(totals.additional)}</span></div>
              <div class="proc-totals-row grand"><span>Grand Total</span><span>${DataStore.formatCurrency(totals.grandTotal)}</span></div>
            </div>
          </div>
        </div>
      `;
    } else if (this._poStep === 4) {
      stepHtml = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 4 &mdash; Delivery &amp; Payment Details</div>
          <div class="proc-form-grid-2">
            <div class="proc-form-field"><label>Delivery Location</label><select class="form-control" onchange="ProcurementModule._poDraft.deliveryLocation=this.value">${(d.facilities || []).map(fl => `<option ${p.deliveryLocation === fl ? "selected" : ""}>${esc(fl)}</option>`).join("")}</select></div>
            <div class="proc-form-field"><label>Expected Delivery Date</label><input type="date" class="form-control" value="${esc(p.expectedDelivery)}" onchange="ProcurementModule._poDraft.expectedDelivery=this.value"></div>
            <div class="proc-form-field"><label>Payment Terms</label><input class="form-control" value="${esc(p.paymentTerms)}" oninput="ProcurementModule._poDraft.paymentTerms=this.value"></div>
            <div class="proc-form-field"><label>Delivery Instructions</label><input class="form-control" value="${esc(p.deliveryInstructions)}" oninput="ProcurementModule._poDraft.deliveryInstructions=this.value"></div>
            <div class="proc-form-field" style="grid-column:span 2;"><label>Terms &amp; Conditions</label><textarea class="form-control" rows="2" oninput="ProcurementModule._poDraft.terms=this.value">${esc(p.terms)}</textarea></div>
            <div class="proc-form-field" style="grid-column:span 2;"><label>Additional Notes</label><textarea class="form-control" rows="2" oninput="ProcurementModule._poDraft.notes=this.value">${esc(p.notes)}</textarea></div>
          </div>
        </div>
      `;
    } else {
      stepHtml = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 5 &mdash; Review &amp; Confirm Purchase Order</div>
          <div class="proc-info-grid" style="margin-top:0; margin-bottom:14px;">
            <div>
              <div class="proc-detail-row"><span>PO Number</span><span style="font-family:'JetBrains Mono',monospace;">${esc(p.id)}</span></div>
              <div class="proc-detail-row"><span>Purchase Request</span><span style="font-family:'JetBrains Mono',monospace;">${esc(p.prId)}</span></div>
              <div class="proc-detail-row"><span>Supplier</span><span>${esc(p.supplierName)}</span></div>
            </div>
            <div>
              <div class="proc-detail-row"><span>Delivery Location</span><span>${esc(p.deliveryLocation)}</span></div>
              <div class="proc-detail-row"><span>Expected Delivery</span><span>${esc(p.expectedDelivery)}</span></div>
              <div class="proc-detail-row"><span>Grand Total</span><span style="font-weight:700;">${DataStore.formatCurrency(totals.grandTotal)}</span></div>
            </div>
          </div>
          <p style="font-size:12px; color:#6B7280;">Saving as Draft keeps this order editable. Submitting for Approval sends it to authorized approvers before supplier dispatch.</p>
        </div>
      `;
    }

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Purchase Orders", "ProcurementModule.backToList('orders')")}
      <div style="margin-bottom:14px;">
        <h1 style="font-size:20px; font-weight:700; color:#111827;">Create Purchase Order &mdash; <span style="font-family:'JetBrains Mono',monospace;">${esc(p.id)}</span></h1>
      </div>
      <div class="proc-stepper">
        ${steps.map((label, i) => `
          <div class="proc-step ${this._poStep === i + 1 ? "active" : (this._poStep > i + 1 ? "done" : "")}">
            <span class="proc-step-num">${this._poStep > i + 1 ? "✓" : i + 1}</span>
            <span>${label}</span>
          </div>
        `).join("")}
      </div>
      ${stepHtml}
      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="ProcurementModule.backToList('orders')">Cancel</button>
        ${this._poStep > 1 ? `<button type="button" class="btn btn-secondary" onclick="ProcurementModule.poGoStep(${this._poStep - 1})">&larr; Previous</button>` : ""}
        ${this._poStep < 5 ? `<button type="button" class="btn btn-primary" onclick="ProcurementModule.poGoStep(${this._poStep + 1})">Next Step &rarr;</button>` : `
          <button type="button" class="btn btn-secondary" onclick="ProcurementModule.saveNewPo('Draft')">Save Draft</button>
          <button type="button" class="btn btn-primary" onclick="ProcurementModule.saveNewPo('Pending Approval')">Submit for Approval</button>
        `}
      </div>
    `;
  },

  saveNewPo(status) {
    const p = this._poDraft;
    const d = DataStore.get();
    const user = Auth.getCurrentUser() || {};
    const totals = this.calcPoTotals();
    const po = Object.assign({}, p, {
      status,
      paymentStatus: "Unpaid",
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxTotal: totals.taxTotal,
      grandTotal: totals.grandTotal,
      items: p.items.filter(i => Number(i.qty) > 0).map(i => Object.assign({}, i, { receivedQty: 0 })),
      documents: [],
      approvalHistory: [{ date: p.orderDate, actor: user.name || "Officer", action: status === "Draft" ? "Draft Saved" : "Submitted", note: `Created from ${p.prId}.` }],
      timeline: [
        { label: "Draft Created", date: p.orderDate, state: "done" },
        { label: status === "Draft" ? "Pending Submission" : "Pending Approval", date: p.orderDate, state: "active" },
        { label: "Approved", date: "Pending", state: "pending" },
        { label: "Sent to Supplier", date: "Pending", state: "pending" },
        { label: "Completed", date: "Pending", state: "pending" }
      ]
    });
    d.purchaseOrders.unshift(po);

    // Update linked PR to prevent duplicate ordering
    const pr = (d.purchaseRequests || []).find(r => r.id === p.prId);
    if (pr) {
      if (!pr.orderedQtyMap) pr.orderedQtyMap = {};
      po.items.forEach(it => { pr.orderedQtyMap[it.code] = Number(pr.orderedQtyMap[it.code] || 0) + Number(it.qty); });
      const allOrdered = (pr.items || []).every(it => Number(pr.orderedQtyMap[it.code] || 0) >= Number(it.qty));
      if (allOrdered) {
        pr.status = "Converted to PO";
        pr.linkedPoId = po.id;
      }
      pr.approvalHistory.push({ date: p.orderDate, actor: user.name || "Officer", action: "PO Created", note: `Created ${po.id}.` });
    }

    DataStore.logActivity("Purchase Order Created", `${po.id} for ${po.supplierName} (${DataStore.formatCurrency(po.grandTotal)}).`);
    DataStore.save();
    this._poDraft = null;
    App.showToast("Purchase Order Created", `${po.id} saved as ${status}.`, "success");
    this.openPoDetail(po.id);
  },

  // --- PURCHASE ORDER DETAILS ---
  openPoDetail(id) {
    this._tab = "orders";
    this._view = "po-detail";
    this._selectedId = id;
    if (!window.location.hash.startsWith("#procurement")) {
      window.location.hash = "procurement/orders";
    }
    this.renderPoDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderPoDetail(container, id) {
    const d = DataStore.get();
    const p = (d.purchaseOrders || []).find(item => item.id === id);
    if (!container || !p) { this.backToList("orders"); return; }
    const esc = DataStore.escapeHtml;
    const user = Auth.getCurrentUser() || {};
    const grns = (d.goodsReceipts || []).filter(g => g.poId === p.id);
    const canSend = p.status === "Approved";
    const canApprove = Boolean(user.canApprovePO && p.status === "Pending Approval");
    const canReceive = ["Sent to Supplier", "Partially Received"].includes(p.status);
    const canCancel = !["Completed", "Cancelled", "Fully Received"].includes(p.status);

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Purchase Orders", "ProcurementModule.backToList('orders')")}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div>
          <div style="display:flex; align-items:center; gap:10px;">
            <h1 style="font-size:20px; font-weight:700; color:#111827; font-family:'JetBrains Mono',monospace;">${esc(p.id)}</h1>
            ${this.statusBadge(p.status)}
          </div>
          <p style="font-size:12.5px; color:#6B7280; margin-top:3px;">Medora Hospital &bull; Ref: ${esc(p.prId)} &bull; ${esc(p.supplierName)}</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;" class="no-print">
          ${canApprove ? `<button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.actOnPo('${esc(p.id)}', 'Approved')">Approve PO</button>` : ""}
          ${canApprove ? `<button type="button" class="btn btn-sm btn-danger" onclick="ProcurementModule.actOnPo('${esc(p.id)}', 'Rejected')">Reject</button>` : ""}
          ${canSend ? `<button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.sendPoToSupplier('${esc(p.id)}')">Send to Supplier</button>` : ""}
          ${canReceive ? `<button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.openNewGrn('${esc(p.id)}')">Record Goods Receipt</button>` : ""}
          <button type="button" class="btn btn-sm btn-secondary" onclick="window.print()">Print / Download PDF</button>
          ${canCancel ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.actOnPo('${esc(p.id)}', 'Cancelled')">Cancel Order</button>` : ""}
        </div>
      </div>

      <div class="proc-info-grid" style="margin-top:0; margin-bottom:16px;">
        <div class="proc-detail-card">
          <h3>Order &amp; Delivery Details</h3>
          <div class="proc-detail-row"><span>Hospital</span><span>Medora Hospital</span></div>
          <div class="proc-detail-row"><span>Supplier</span><span>${esc(p.supplierName)}</span></div>
          <div class="proc-detail-row"><span>Purchase Request</span><span style="font-family:'JetBrains Mono',monospace;">${esc(p.prId)}</span></div>
          <div class="proc-detail-row"><span>Order Date</span><span>${esc(p.orderDate)}</span></div>
          <div class="proc-detail-row"><span>Expected Delivery</span><span>${esc(p.expectedDelivery)}</span></div>
          <div class="proc-detail-row"><span>Delivery Location</span><span>${esc(p.deliveryLocation)}</span></div>
          <div class="proc-detail-row"><span>Payment Terms</span><span>${esc(p.paymentTerms)}</span></div>
        </div>
        <div class="proc-detail-card">
          <h3>Status Timeline</h3>
          <div class="proc-timeline">
            ${(p.timeline || []).map(t => `
              <div class="proc-timeline-item">
                <span class="proc-timeline-dot ${t.state}"></span>
                <div>
                  <div style="font-weight:${t.state === "active" ? "700" : "500"}; color:#111827;">${esc(t.label)}</div>
                  <div style="font-size:11.5px; color:#6B7280;">${esc(t.date)}</div>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <div class="proc-section-card">
        <div class="proc-section-header"><div class="proc-section-title">Ordered Items &amp; Financial Breakdown</div></div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item</th><th>Unit</th><th>Ordered</th><th>Received</th><th>Unit Price</th><th>Discount %</th><th>Tax %</th><th>Line Total</th></tr></thead>
            <tbody>
              ${(p.items || []).map(it => {
                const net = Number(it.qty) * Number(it.unitPrice) * (1 - Number(it.discount || 0) / 100);
                const line = net * (1 + Number(it.taxRate || 0) / 100);
                return `
                  <tr>
                    <td style="font-weight:600;">${esc(it.name)} <span style="font-size:11px; color:#6B7280;">(${esc(it.code)})</span></td>
                    <td>${esc(it.unit)}</td>
                    <td>${it.qty}</td>
                    <td>${it.receivedQty || 0}</td>
                    <td>${DataStore.formatCurrency(it.unitPrice)}</td>
                    <td>${it.discount || 0}%</td>
                    <td>${it.taxRate || 0}%</td>
                    <td style="font-weight:600;">${DataStore.formatCurrency(line)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
        <div style="padding:14px 18px;">
          <div class="proc-totals-box">
            <div class="proc-totals-row"><span>Subtotal</span><span>${DataStore.formatCurrency(p.subtotal)}</span></div>
            <div class="proc-totals-row"><span>Discount</span><span>-${DataStore.formatCurrency(p.discountTotal)}</span></div>
            <div class="proc-totals-row"><span>Tax</span><span>${DataStore.formatCurrency(p.taxTotal)}</span></div>
            <div class="proc-totals-row"><span>Additional Charges</span><span>${DataStore.formatCurrency(p.additionalCharges || 0)}</span></div>
            <div class="proc-totals-row grand"><span>Grand Total</span><span>${DataStore.formatCurrency(p.grandTotal)}</span></div>
          </div>
        </div>
      </div>

      ${grns.length ? `
        <div class="proc-section-card">
          <div class="proc-section-header"><div class="proc-section-title">Linked Goods Receipts (${grns.length})</div></div>
          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr><th>GRN Number</th><th>Received Date</th><th>Received By</th><th>Matching Status</th><th>Action</th></tr></thead>
              <tbody>
                ${grns.map(g => `
                  <tr>
                    <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(g.id)}</td>
                    <td>${esc(g.receivedDate)}</td>
                    <td>${esc(g.receivedBy)}</td>
                    <td>${this.statusBadge(g.matchingStatus)}</td>
                    <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openGrnDetail('${esc(g.id)}')">View GRN</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : ""}
    `;
  },

  actOnPo(id, status) {
    const p = (DataStore.get().purchaseOrders || []).find(item => item.id === id);
    if (!p) return;
    const user = Auth.getCurrentUser() || {};
    const today = new Date().toISOString().slice(0, 10);
    p.status = status;
    p.approvalHistory.push({ date: today, actor: user.name || "Officer", action: status, note: `PO marked ${status}.` });
    p.timeline.push({ label: status, date: today, state: status === "Approved" ? "done" : "active" });
    DataStore.save();
    DataStore.logActivity("PO Updated", `${p.id} marked ${status}.`);
    App.showToast("Purchase Order Updated", `${p.id} is now ${status}.`, "success");
    this.renderPoDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  sendPoToSupplier(id) {
    const p = (DataStore.get().purchaseOrders || []).find(item => item.id === id);
    if (!p) return;
    if (p.status !== "Approved") {
      App.showToast("Approval Required", "Only approved purchase orders can be sent to suppliers.", "warning");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const user = Auth.getCurrentUser() || {};
    p.status = "Sent to Supplier";
    p.approvalHistory.push({ date: today, actor: user.name || "Officer", action: "Sent to Supplier", note: "Simulated supplier dispatch completed (demo mode)." });
    p.timeline = p.timeline.map(t => t.label === "Sent to Supplier" ? { label: t.label, date: today, state: "active" } : (t.label === "Approved" ? { label: t.label, date: t.date, state: "done" } : t));
    DataStore.save();
    DataStore.logActivity("PO Sent to Supplier", `${p.id} dispatched (simulated) to ${p.supplierName}.`);
    App.showToast("Sent to Supplier (Demo)", `${p.id} dispatch simulated for ${p.supplierName}.`, "success");
    this.renderPoDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // TAB 3 — GOODS RECEIVED (GRN)
  // =========================================================================
  renderGrnList() {
    const esc = DataStore.escapeHtml;
    const all = DataStore.get().goodsReceipts || [];
    const q = this._grnSearch.toLowerCase();
    const filtered = all.filter(g => !q || `${g.id} ${g.poId} ${g.supplierName} ${g.matchingStatus}`.toLowerCase().includes(q));

    return `
      <div class="proc-section-card">
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search GRN, PO, supplier..." value="${esc(this._grnSearch)}" oninput="ProcurementModule._grnSearch=this.value; document.getElementById('procurementTabBody').innerHTML=ProcurementModule.renderGrnList();" style="min-width:240px;">
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>GRN Number</th>
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Received Date</th>
                <th>Received By</th>
                <th>Delivery Location</th>
                <th>Matching Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:26px; color:#6B7280;">No goods receipts recorded yet.</td></tr>` : filtered.map(g => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(g.id)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(g.poId)}</td>
                  <td>${esc(g.supplierName)}</td>
                  <td>${esc(g.receivedDate)}</td>
                  <td>${esc(g.receivedBy)}</td>
                  <td>${esc(g.deliveryLocation)}</td>
                  <td>${this.statusBadge(g.matchingStatus)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openGrnDetail('${esc(g.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewGrn(poId = "") {
    const d = DataStore.get();
    const user = Auth.getCurrentUser() || {};
    const id = DataStore.nextId("GRN-2026", d.goodsReceipts);
    const today = new Date().toISOString().slice(0, 10);
    this._grnDraft = {
      id,
      poId: "",
      receivedDate: today,
      receivedBy: user.name || "Arjun Mehta",
      deliveryLocation: "",
      supplierName: "",
      documents: [],
      notes: "",
      items: []
    };
    if (poId) this.selectPoForGrn(poId, true);
    this._tab = "grn";
    this._view = "grn-new";
    window.location.hash = "procurement/grn";
    this.renderNewGrnForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  selectPoForGrn(poId, silent = false) {
    const po = (DataStore.get().purchaseOrders || []).find(p => p.id === poId);
    if (!po) return;
    this._grnDraft.poId = po.id;
    this._grnDraft.supplierName = po.supplierName;
    this._grnDraft.deliveryLocation = po.deliveryLocation;
    this._grnDraft.items = (po.items || []).map(it => {
      const pending = Math.max(0, Number(it.qty) - Number(it.receivedQty || 0));
      return {
        code: it.code,
        name: it.name,
        orderedQty: Number(it.qty),
        previouslyReceived: Number(it.receivedQty || 0),
        pendingQty: pending,
        receivedQty: pending,
        acceptedQty: pending,
        rejectedQty: 0,
        damagedQty: 0,
        batchNo: "",
        expiryDate: "",
        storageTemp: "",
        remarks: ""
      };
    });
    if (!silent) {
      this.renderNewGrnForm(document.getElementById("mainContent"));
      if (window.lucide) lucide.createIcons();
    }
  },

  renderNewGrnForm(container) {
    if (!container || !this._grnDraft) return;
    const g = this._grnDraft;
    const esc = DataStore.escapeHtml;
    const eligiblePos = (DataStore.get().purchaseOrders || []).filter(p => ["Sent to Supplier", "Partially Received"].includes(p.status));

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Goods Received", "ProcurementModule.backToList('grn')")}
      <div style="margin-bottom:14px;">
        <h1 style="font-size:20px; font-weight:700; color:#111827;">Record Goods Receipt &mdash; <span style="font-family:'JetBrains Mono',monospace;">${esc(g.id)}</span></h1>
        <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Only accepted, non-damaged, non-expired items will be added to available inventory.</p>
      </div>

      <div class="proc-form-section">
        <div class="proc-form-section-title">Select Eligible Purchase Order</div>
        <div class="proc-form-grid-3">
          <div class="proc-form-field">
            <label>Purchase Order *</label>
            <select class="form-control" onchange="ProcurementModule.selectPoForGrn(this.value)">
              <option value="">Choose PO...</option>
              ${eligiblePos.map(p => `<option value="${esc(p.id)}" ${g.poId === p.id ? "selected" : ""}>${esc(p.id)} — ${esc(p.supplierName)}</option>`).join("")}
            </select>
          </div>
          <div class="proc-form-field"><label>Received Date</label><input type="date" class="form-control" value="${esc(g.receivedDate)}" onchange="ProcurementModule._grnDraft.receivedDate=this.value"></div>
          <div class="proc-form-field"><label>Delivery Documents</label><input type="file" class="form-control" multiple onchange="ProcurementModule._grnDraft.documents=Array.from(this.files).map(f=>f.name)"></div>
        </div>
      </div>

      ${g.items.length ? `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Received Items Inspection</div>
          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr><th>Item</th><th>Ordered</th><th>Prev</th><th>Pending</th><th>Received</th><th>Accepted</th><th>Rejected</th><th>Damaged</th><th>Batch No</th><th>Expiry</th><th>Temp</th></tr></thead>
              <tbody>
                ${g.items.map((it, idx) => `
                  <tr>
                    <td><div style="font-weight:600;">${esc(it.name)}</div><div style="font-size:11px; color:#6B7280;">${esc(it.code)}</div></td>
                    <td>${it.orderedQty}</td>
                    <td>${it.previouslyReceived}</td>
                    <td>${it.pendingQty}</td>
                    <td><input type="number" min="0" class="form-control" style="width:68px; height:32px;" value="${it.receivedQty}" oninput="ProcurementModule._grnDraft.items[${idx}].receivedQty=Number(this.value||0)"></td>
                    <td><input type="number" min="0" class="form-control" style="width:68px; height:32px;" value="${it.acceptedQty}" oninput="ProcurementModule._grnDraft.items[${idx}].acceptedQty=Number(this.value||0)"></td>
                    <td><input type="number" min="0" class="form-control" style="width:68px; height:32px;" value="${it.rejectedQty}" oninput="ProcurementModule._grnDraft.items[${idx}].rejectedQty=Number(this.value||0)"></td>
                    <td><input type="number" min="0" class="form-control" style="width:68px; height:32px;" value="${it.damagedQty}" oninput="ProcurementModule._grnDraft.items[${idx}].damagedQty=Number(this.value||0)"></td>
                    <td><input type="text" class="form-control" style="width:100px; height:32px;" value="${esc(it.batchNo)}" oninput="ProcurementModule._grnDraft.items[${idx}].batchNo=this.value"></td>
                    <td><input type="date" class="form-control" style="width:130px; height:32px;" value="${esc(it.expiryDate)}" oninput="ProcurementModule._grnDraft.items[${idx}].expiryDate=this.value"></td>
                    <td><input type="text" class="form-control" style="width:80px; height:32px;" placeholder="e.g. 4°C" value="${esc(it.storageTemp)}" oninput="ProcurementModule._grnDraft.items[${idx}].storageTemp=this.value"></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div class="proc-form-field" style="margin-top:12px;">
            <label>Inspection Notes</label>
            <textarea class="form-control" rows="2" oninput="ProcurementModule._grnDraft.notes=this.value">${esc(g.notes)}</textarea>
          </div>
        </div>
      ` : ""}

      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="ProcurementModule.backToList('grn')">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ProcurementModule.submitGrn()">Confirm &amp; Record GRN</button>
      </div>
    `;
  },

  submitGrn() {
    const g = this._grnDraft;
    if (!g || !g.poId) {
      App.showToast("Select PO", "Please select an eligible purchase order first.", "warning");
      return;
    }
    const d = DataStore.get();
    const po = (d.purchaseOrders || []).find(p => p.id === g.poId);
    if (!po) return;

    const totalAccepted = g.items.reduce((s, i) => s + Number(i.acceptedQty || 0), 0);
    const totalRejected = g.items.reduce((s, i) => s + Number(i.rejectedQty || 0), 0);
    const totalDamaged = g.items.reduce((s, i) => s + Number(i.damagedQty || 0), 0);
    if (totalAccepted + totalRejected + totalDamaged === 0) {
      App.showToast("No Quantities", "Enter received/accepted quantities before saving.", "warning");
      return;
    }

    // Determine matching status
    let matchingStatus = "Matched";
    if (totalDamaged > 0) matchingStatus = "Damaged Goods";
    else if (totalRejected > 0 && totalAccepted === 0) matchingStatus = "Rejected";
    else if (g.items.some(i => Number(i.receivedQty) > Number(i.pendingQty))) matchingStatus = "Quantity Mismatch";

    // Update PO received quantities & available inventory ONLY for accepted non-expired items
    let allComplete = true;
    g.items.forEach(grnItem => {
      const poItem = (po.items || []).find(pi => pi.code === grnItem.code);
      if (poItem) {
        poItem.receivedQty = Number(poItem.receivedQty || 0) + Number(grnItem.acceptedQty || 0);
        if (poItem.receivedQty < Number(poItem.qty)) allComplete = false;
      }
      const isExpired = grnItem.expiryDate && DataStore.getExpiryRemainingDays(grnItem.expiryDate) < 0;
      if (!isExpired && Number(grnItem.acceptedQty) > 0) {
        const inv = (d.inventoryItems || []).find(ii => ii.code === grnItem.code);
        if (inv) {
          inv.currentStock = Number(inv.currentStock) + Number(grnItem.acceptedQty);
          if (inv.category === "Pharmaceuticals" && d.verificationRecords) {
            d.verificationRecords.unshift({
              id: DataStore.nextId("VER-2026", d.verificationRecords),
              itemCode: grnItem.code,
              medicineName: grnItem.name,
              batchNo: grnItem.batchNo || inv.batchNo || "BATCH-NEW",
              serialNo: "SN-" + Date.now().toString().slice(-8),
              gtin: "089012345" + Date.now().toString().slice(-5),
              manufacturer: po.supplierName,
              supplier: po.supplierName,
              receivedQty: Number(grnItem.acceptedQty),
              receivedDate: g.receivedDate,
              expiryDate: grnItem.expiryDate || inv.expiryDate || "—",
              grnRef: g.id,
              status: "Pending Verification",
              method: "", registryRef: "", verifiedBy: "", verifiedAt: "",
              notes: "Auto-queued from Goods Receipt for authenticity verification."
            });
          }
          if (DataStore.recordStockMovement) {
            DataStore.recordStockMovement({
              refKey: `GRN-${g.id}-${grnItem.code}`,
              itemCode: grnItem.code,
              itemName: grnItem.name,
              batchNo: grnItem.batchNo || inv.batchNo || "—",
              movementType: "Purchase Receipt",
              source: po.supplierName,
              destination: po.deliveryLocation,
              qtyIn: Number(grnItem.acceptedQty),
              qtyOut: 0,
              closingBalance: inv.currentStock,
              refNo: g.id,
              notes: `Accepted receipt against ${po.id}`
            });
          }
        }
      }
    });

    if (matchingStatus === "Matched" && !allComplete) matchingStatus = "Partially Received";
    po.status = allComplete ? "Completed" : "Partially Received";
    po.timeline.push({ label: allComplete ? "Completed (Fully Received)" : "Partially Received", date: g.receivedDate, state: allComplete ? "done" : "active" });

    d.goodsReceipts.unshift(Object.assign({}, g, { matchingStatus }));
    DataStore.logActivity("GRN Recorded", `${g.id} against ${po.id} — ${matchingStatus}. Accepted stock updated.`);
    DataStore.addNotification("Goods Receipt Recorded", `${g.id} matched to ${po.id} (${matchingStatus}).`, "GRN", false);
    DataStore.save();
    this._grnDraft = null;
    App.showToast("GRN Recorded", `${g.id} saved (${matchingStatus}).`, "success");
    this.openGrnDetail(g.id);
  },

  openGrnDetail(id) {
    this._tab = "grn";
    this._view = "grn-detail";
    this._selectedId = id;
    this.renderGrnDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderGrnDetail(container, id) {
    const g = (DataStore.get().goodsReceipts || []).find(item => item.id === id);
    if (!container || !g) { this.backToList("grn"); return; }
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Goods Received", "ProcurementModule.backToList('grn')")}
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; font-family:'JetBrains Mono',monospace;">${esc(g.id)} ${this.statusBadge(g.matchingStatus)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">Linked PO: ${esc(g.poId)} &bull; ${esc(g.supplierName)} &bull; Received ${esc(g.receivedDate)} by ${esc(g.receivedBy)}</p>
        </div>
        <button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPoDetail('${esc(g.poId)}')">View Linked PO</button>
      </div>
      <div class="proc-section-card">
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item</th><th>Ordered</th><th>Received</th><th>Accepted</th><th>Rejected</th><th>Damaged</th><th>Batch No</th><th>Expiry</th><th>Temp</th></tr></thead>
            <tbody>
              ${(g.items || []).map(it => `
                <tr>
                  <td style="font-weight:600;">${esc(it.name)}</td>
                  <td>${it.orderedQty}</td>
                  <td>${it.receivedQty}</td>
                  <td style="color:#166534; font-weight:600;">${it.acceptedQty}</td>
                  <td>${it.rejectedQty}</td>
                  <td>${it.damagedQty}</td>
                  <td>${esc(it.batchNo || "—")}</td>
                  <td>${esc(it.expiryDate || "—")}</td>
                  <td>${esc(it.storageTemp || "—")}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // =========================================================================
  // TAB 4 — TENDER REVIEWS (When Applicable)
  // =========================================================================
  renderTenderList() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().tenderReviews || [];
    return `
      <div class="proc-section-card">
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Review ID</th><th>Request ID</th><th>Purchase Description</th><th>Estimated Amount</th><th>Submitted Date</th><th>Review Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:26px; color:#6B7280;">No tender reviews pending.</td></tr>` : list.map(t => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(t.id)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(t.prId)}</td>
                  <td>${esc(t.description)}</td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(t.estimatedAmount)}</td>
                  <td>${esc(t.submittedDate)}</td>
                  <td>${this.statusBadge(t.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openTenderDetail('${esc(t.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openTenderDetail(id) {
    this._tab = "tenders";
    this._view = "tender-detail";
    this._selectedId = id;
    if (!window.location.hash.startsWith("#procurement")) {
      window.location.hash = "procurement/tenders";
    }
    this.renderTenderDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderTenderDetail(container, id) {
    const t = (DataStore.get().tenderReviews || []).find(item => item.id === id);
    if (!container || !t) { this.backToList("tenders"); return; }
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Tender Reviews", "ProcurementModule.backToList('tenders')")}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:16px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; font-family:'JetBrains Mono',monospace;">${esc(t.id)} ${this.statusBadge(t.status)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">Linked Request: ${esc(t.prId)} &bull; Submitted ${esc(t.submittedDate)}</p>
        </div>
        ${t.status === "Pending Review" ? `
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.decideTender('${esc(t.id)}', 'Approved')">Approve Recommendation</button>
            <button type="button" class="btn btn-sm btn-danger" onclick="ProcurementModule.decideTender('${esc(t.id)}', 'Rejected')">Reject</button>
          </div>
        ` : ""}
      </div>
      <div class="proc-detail-card">
        <h3>Committee Summary</h3>
        <div class="proc-detail-row"><span>Description</span><span>${esc(t.description)}</span></div>
        <div class="proc-detail-row"><span>Estimated Amount</span><span style="font-weight:700;">${DataStore.formatCurrency(t.estimatedAmount)}</span></div>
        <div class="proc-detail-row"><span>Recommendation</span><span>${esc(t.recommendation)}</span></div>
      </div>
    `;
  },

  decideTender(id, decision) {
    const d = DataStore.get();
    const t = (d.tenderReviews || []).find(item => item.id === id);
    if (!t) return;
    const user = Auth.getCurrentUser() || {};
    const today = new Date().toISOString().slice(0, 10);
    t.status = decision;
    t.history.push({ date: today, actor: user.name || "Committee", note: `Decision: ${decision}.` });
    const pr = (d.purchaseRequests || []).find(r => r.id === t.prId);
    if (pr) {
      pr.status = decision === "Approved" ? "Approved" : "Rejected";
      pr.approvalHistory.push({ date: today, actor: "Tender Committee", action: pr.status, note: `Tender review ${t.id} ${decision.toLowerCase()}.` });
    }
    DataStore.save();
    Navigation.updateSidebarBadges();
    App.showToast("Tender Decision Saved", `${t.id} marked ${decision}.`, "success");
    this.renderTenderDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  }
};

window.ProcurementModule = ProcurementModule;
