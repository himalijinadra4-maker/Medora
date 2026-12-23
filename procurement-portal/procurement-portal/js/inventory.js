/**
 * INVENTORY.JS — PROCU-P1-005 & PROCU-P1-007
 * One sidebar menu ("Inventory") with internal tabs:
 *   - Stock Overview (with sister branch read-only visibility + Item Details)
 *   - Stock Requests (Incoming / Outgoing / History + Create Request)
 *   - Stock Transfers (full lifecycle, reserve/in-transit/receive, partial receipts)
 *   - Price Management (centralized group price updates, separate from wholesale)
 *   - Stock History (immutable movement ledger + reversal entries + CSV/PDF export)
 *   - Forecast & Reorder (reuses CORE-18 Shared Inventory Forecasting Engine)
 */

const InventoryModule = {
  _tab: "overview", // overview | requests | transfers | pricing | history | forecast
  _view: "list",    // list | item-detail | sr-new | trf-detail | forecast-detail
  _selectedId: null,
  _reqSubTab: "Incoming", // Incoming | Outgoing | History
  _forecastSection: "demand", // demand | suggestions | planning | lead-times
  _forecastDays: 30,

  _filters: { search: "", branch: "all", category: "all", supplier: "all", status: "all", expiry: "all" },
  _histFilters: { search: "", type: "all" },
  _srDraft: null,

  computeStatus(it) {
    if (it.status) return it.status;
    if (Number(it.currentStock) <= 0) return "Out of Stock";
    const expDays = it.expiryDate ? DataStore.getExpiryRemainingDays(it.expiryDate) : 999;
    if (expDays < 0) return "Expired";
    if (it.coldChain && (DataStore.get().coldChainAlerts || []).some(c => c.itemCode === it.code && c.status !== "Resolved")) return "Quarantined";
    if (expDays <= 30) return "Expiring Soon";
    if (Number(it.currentStock) < Number(it.minQty)) return "Low Stock";
    if (Number(it.maxStock) && Number(it.currentStock) > Number(it.maxStock)) return "Excess Stock";
    return "In Stock";
  },

  badge(s) {
    return window.Dashboard ? Dashboard.statusBadge(s) : `<span class="proc-badge proc-badge-gray">${DataStore.escapeHtml(s)}</span>`;
  },

  switchTab(tab) {
    this._tab = tab;
    this._view = "list";
    this._selectedId = null;
    Navigation.navigateTo("inventory", { tab });
  },

  backToList(tab) {
    this._tab = tab || this._tab;
    this._view = "list";
    this._selectedId = null;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: this._tab });
  },

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["overview", "requests", "transfers", "pricing", "history", "verification", "forecast"].includes(params.tab)) {
      if (this._tab !== params.tab) { this._view = "list"; this._selectedId = null; }
      this._tab = params.tab;
    }

    if (this._view === "item-detail") { this.renderItemDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "sr-new") { this.renderNewStockRequest(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "trf-detail") { this.renderTransferDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "forecast-detail") { this.renderForecastDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "ver-detail" && window.VerificationModule) { VerificationModule.renderVerifyPage(container); if (window.lucide) lucide.createIcons(); return; }

    const tabs = [
      { id: "overview", label: "Stock Overview", icon: "boxes" },
      { id: "requests", label: "Stock Requests", icon: "clipboard-plus" },
      { id: "transfers", label: "Stock Transfers", icon: "truck" },
      { id: "pricing", label: "Price Management", icon: "tags" },
      { id: "history", label: "Stock History", icon: "history" },
      { id: "verification", label: "Medicine Verification", icon: "shield-check" },
      { id: "forecast", label: "Forecast & Reorder", icon: "trending-up" }
    ];

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:21px; font-weight:700; color:#111827; letter-spacing:-0.015em;">Inventory</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Multi-branch stock visibility, transfers, group pricing, stock history, medicine verification, and demand forecasting.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${this._tab === "requests" ? `<button type="button" class="btn btn-primary btn-sm" onclick="InventoryModule.openNewStockRequest()"><i data-lucide="plus" style="width:13px; height:13px;"></i> New Stock Request</button>` : ""}
          ${this._tab === "pricing" ? `<button type="button" class="btn btn-primary btn-sm" onclick="InventoryModule.openProposePriceModal()"><i data-lucide="plus" style="width:13px; height:13px;"></i> Update Group Price</button>` : ""}
          ${this._tab === "history" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="InventoryModule.exportLedgerCsv()">Export Excel/CSV</button><button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">Print PDF</button>` : ""}
        </div>
      </div>

      <div class="portal-tabs" style="margin-bottom:16px; overflow-x:auto;">
        ${tabs.map(t => `
          <button type="button" class="portal-tab ${this._tab === t.id ? "active" : ""}" onclick="InventoryModule.switchTab('${t.id}')">
            <i data-lucide="${t.icon}"></i><span>${t.label}</span>
          </button>
        `).join("")}
      </div>

      <div id="inventoryTabBody">
        ${this.renderActiveTab()}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  renderActiveTab() {
    switch (this._tab) {
      case "requests": return this.renderRequestsTab();
      case "transfers": return this.renderTransfersTab();
      case "pricing": return this.renderPricingTab();
      case "history": return this.renderHistoryTab();
      case "verification": return window.VerificationModule ? VerificationModule.renderTab() : "";
      case "forecast": return this.renderForecastTab();
      default: return this.renderOverviewTab();
    }
  },

  // =========================================================================
  // TAB 1 — STOCK OVERVIEW
  // =========================================================================
  renderOverviewTab() {
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const f = this._filters;
    const allItems = [...(d.inventoryItems || []), ...(d.sisterBranchStock || [])];
    const branches = Array.from(new Set(allItems.map(i => i.branch || i.location)));
    const cats = Array.from(new Set(allItems.map(i => i.category)));

    const filtered = allItems.filter(it => {
      const st = this.computeStatus(it);
      if (f.search && !`${it.code} ${it.name} ${it.batchNo || ""}`.toLowerCase().includes(f.search.toLowerCase())) return false;
      if (f.branch !== "all" && (it.branch || it.location) !== f.branch) return false;
      if (f.category !== "all" && it.category !== f.category) return false;
      if (f.supplier !== "all" && it.supplierId !== f.supplier) return false;
      if (f.status !== "all" && st !== f.status) return false;
      if (f.expiry === "30" && (!it.expiryDate || DataStore.getExpiryRemainingDays(it.expiryDate) > 30)) return false;
      if (f.expiry === "expired" && (!it.expiryDate || DataStore.getExpiryRemainingDays(it.expiryDate) >= 0)) return false;
      return true;
    });

    return `
      <div class="proc-section-card">
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search code, item, batch..." value="${esc(f.search)}" oninput="InventoryModule._filters.search=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();" style="min-width:190px;">
          <select onchange="InventoryModule._filters.branch=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();">
            <option value="all">All Warehouses / Branches</option>
            ${branches.map(b => `<option value="${esc(b)}" ${f.branch === b ? "selected" : ""}>${esc(b)}</option>`).join("")}
          </select>
          <select onchange="InventoryModule._filters.category=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();">
            <option value="all">All Categories</option>
            ${cats.map(c => `<option value="${esc(c)}" ${f.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
          <select onchange="InventoryModule._filters.supplier=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();">
            <option value="all">All Suppliers</option>
            ${(d.suppliers || []).map(s => `<option value="${esc(s.id)}" ${f.supplier === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
          </select>
          <select onchange="InventoryModule._filters.status=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();">
            <option value="all">All Statuses</option>
            ${["In Stock", "Low Stock", "Out of Stock", "Excess Stock", "Expiring Soon", "Expired", "Quarantined"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
          <select onchange="InventoryModule._filters.expiry=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderOverviewTab();">
            <option value="all">Any Expiry</option>
            <option value="30" ${f.expiry === "30" ? "selected" : ""}>Within 30 days</option>
            <option value="expired" ${f.expiry === "expired" ? "selected" : ""}>Expired</option>
          </select>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Item Code</th><th>Item Name</th><th>Category</th><th>Warehouse / Branch</th><th>Batch</th><th>Available</th><th>Reserved</th><th>Unit</th><th>Min</th><th>Unit Price</th><th>Expiry</th><th>Status</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="13" style="text-align:center; padding:24px; color:#6B7280;">No matching inventory records.</td></tr>` : filtered.map(it => {
                const st = this.computeStatus(it);
                const avail = Math.max(0, Number(it.currentStock) - Number(it.reservedQty || 0));
                return `
                  <tr>
                    <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(it.code)}</td>
                    <td><a href="javascript:void(0)" onclick="InventoryModule.openItemDetail('${esc(it.code)}', ${Boolean(it.isSisterBranch)})" style="color:#111827; font-weight:600; text-decoration:underline;">${esc(it.name)}</a></td>
                    <td>${esc(it.category)}</td>
                    <td>${esc(it.branch || it.location)}${it.isSisterBranch ? ` <span class="proc-badge proc-badge-gray" style="font-size:10px;">Read-Only</span>` : ""}</td>
                    <td style="font-family:'JetBrains Mono',monospace;">${esc(it.batchNo || "—")}</td>
                    <td style="font-weight:600;">${avail}</td>
                    <td>${it.reservedQty || 0}</td>
                    <td>${esc(it.unit)}</td>
                    <td>${it.minQty}</td>
                    <td>${DataStore.formatCurrency(it.unitPrice)}</td>
                    <td>${esc(it.expiryDate || "—")}</td>
                    <td>${this.badge(st)}</td>
                    <td>
                      ${it.isSisterBranch
                        ? `<button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.openNewStockRequest('${esc(it.code)}', '${esc(it.branch)}')">Request Stock</button>`
                        : `<button type="button" class="btn btn-sm btn-secondary" onclick="InventoryModule.openItemDetail('${esc(it.code)}', false)">Details</button>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openItemDetail(code, isSister = false) {
    this._view = "item-detail";
    this._selectedId = { code, isSister };
    this.renderItemDetail(document.getElementById("mainContent"), this._selectedId);
    if (window.lucide) lucide.createIcons();
  },

  renderItemDetail(container, ref) {
    const d = DataStore.get();
    const list = ref.isSister ? d.sisterBranchStock : d.inventoryItems;
    const it = (list || []).find(i => i.code === ref.code);
    if (!container || !it) { this.backToList("overview"); return; }
    const esc = DataStore.escapeHtml;
    const sup = (d.suppliers || []).find(s => s.id === it.supplierId);
    const movements = (d.stockLedger || []).filter(m => m.itemCode === it.code);
    const pos = (d.purchaseOrders || []).filter(p => (p.items || []).some(pi => pi.code === it.code));
    const sisterCopies = (d.sisterBranchStock || []).filter(s => s.code === it.code);

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Stock Overview", "InventoryModule.backToList('overview')")}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700;">${esc(it.name)} ${this.badge(this.computeStatus(it))}</h1>
          <p style="font-size:12.5px; color:#6B7280;">${esc(it.code)} &bull; ${esc(it.category)} &bull; ${esc(it.branch || it.location)}</p>
        </div>
        ${it.isSisterBranch
          ? `<button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.openNewStockRequest('${esc(it.code)}', '${esc(it.branch)}')">Request Stock from Branch</button>`
          : `<button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.openNewPr('${esc(it.code)}')">Create Purchase Request</button>`}
      </div>

      ${it.isSisterBranch ? `<div class="proc-auth-alert info"><i data-lucide="eye"></i><span>Sister branch inventory is displayed in read-only mode. Use <strong>Request Stock from Branch</strong> to initiate a transfer.</span></div>` : ""}

      <div class="proc-info-grid" style="margin-top:0; margin-bottom:16px;">
        <div class="proc-detail-card">
          <h3>Stock &amp; Batch Information</h3>
          <div class="proc-detail-row"><span>Batch Number</span><span>${esc(it.batchNo || "—")}</span></div>
          <div class="proc-detail-row"><span>Current On-Hand</span><span>${it.currentStock} ${esc(it.unit)}</span></div>
          <div class="proc-detail-row"><span>Reserved Quantity</span><span>${it.reservedQty || 0} ${esc(it.unit)}</span></div>
          <div class="proc-detail-row"><span>In-Transit</span><span>${it.inTransitQty || 0} ${esc(it.unit)}</span></div>
          <div class="proc-detail-row"><span>Expiry Date</span><span>${esc(it.expiryDate || "—")}</span></div>
          <div class="proc-detail-row"><span>Unit Price (Retail/Internal)</span><span>${DataStore.formatCurrency(it.unitPrice)}</span></div>
          <div class="proc-detail-row"><span>Supplier</span><span>${sup ? esc(sup.name) : "—"}</span></div>
        </div>
        <div class="proc-detail-card">
          <h3>Warehouse Availability &amp; Reorder Settings</h3>
          <div class="proc-detail-row"><span>Primary Location</span><span>${esc(it.branch || it.location)} (${it.currentStock} ${esc(it.unit)})</span></div>
          ${sisterCopies.map(sc => `<div class="proc-detail-row"><span>${esc(sc.branch)}</span><span>${sc.currentStock} ${esc(sc.unit)} (Read-Only)</span></div>`).join("")}
          <div class="proc-detail-row"><span>Min / Max Stock</span><span>${it.minQty} / ${it.maxStock || "—"}</span></div>
          <div class="proc-detail-row"><span>Safety Stock / Lead Time</span><span>${it.safetyStock || 0} / ${it.leadTimeDays || 5} days</span></div>
          <div class="proc-detail-row"><span>Avg Daily Consumption</span><span>${it.avgDailyUsage || 0} ${esc(it.unit)}/day</span></div>
        </div>
      </div>

      <div class="proc-info-grid" style="margin-top:0;">
        <div class="proc-detail-card">
          <h3>Recent Stock Movements</h3>
          ${movements.length === 0 ? `<div style="font-size:12.5px; color:#6B7280;">No movements recorded yet.</div>` : movements.slice(0, 5).map(m => `
            <div class="proc-detail-row"><span>${esc(m.movementType)} (${esc(m.refNo)})</span><span>${m.qtyIn > 0 ? "+" + m.qtyIn : "-" + m.qtyOut} &bull; Bal: ${m.closingBalance}</span></div>
          `).join("")}
        </div>
        <div class="proc-detail-card">
          <h3>Purchase &amp; Price History</h3>
          ${pos.slice(0, 3).map(p => `<div class="proc-detail-row"><span>${esc(p.id)} (${esc(p.supplierName)})</span><span>${esc(p.status)}</span></div>`).join("")}
          ${(it.priceHistory || []).slice(0, 3).map(ph => `<div class="proc-detail-row"><span>Price ${esc(ph.date)} (${esc(ph.scope)})</span><span>${DataStore.formatCurrency(ph.price)}</span></div>`).join("")}
        </div>
      </div>
    `;
  },

  // =========================================================================
  // TAB 2 — STOCK REQUESTS
  // =========================================================================
  renderRequestsTab() {
    const esc = DataStore.escapeHtml;
    const all = DataStore.get().stockRequests || [];
    const list = this._reqSubTab === "History"
      ? all.filter(r => ["Approved", "Partially Approved", "Rejected", "Completed"].includes(r.status))
      : all.filter(r => r.direction === this._reqSubTab);

    return `
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div class="proc-sub-tabs">
            ${["Incoming", "Outgoing", "History"].map(st => `
              <button type="button" class="proc-sub-tab ${this._reqSubTab === st ? "active" : ""}" onclick="InventoryModule._reqSubTab='${st}'; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderRequestsTab();">${st}</button>
            `).join("")}
          </div>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Request ID</th><th>Requested By</th><th>Requesting Location</th><th>Source Location</th><th>Items</th><th>Date</th><th>Priority</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:#6B7280;">No ${this._reqSubTab.toLowerCase()} stock requests.</td></tr>` : list.map(r => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(r.id)}</td>
                  <td>${esc(r.requestedBy)}</td>
                  <td>${esc(r.requestingLocation)}</td>
                  <td>${esc(r.sourceLocation)}</td>
                  <td>${(r.items || []).length}</td>
                  <td>${esc(r.requestDate)}</td>
                  <td><span class="proc-badge ${r.priority === "High" ? "proc-badge-red" : "proc-badge-gray"}">${esc(r.priority)}</span></td>
                  <td>${this.badge(r.status)}</td>
                  <td style="white-space:nowrap;">
                    ${r.status === "Pending" ? `
                      <button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.decideStockRequest('${esc(r.id)}','Approved')">Approve</button>
                      <button type="button" class="btn btn-sm btn-secondary" onclick="InventoryModule.decideStockRequest('${esc(r.id)}','Changes Requested')">Changes</button>
                      <button type="button" class="btn btn-sm btn-danger" onclick="InventoryModule.decideStockRequest('${esc(r.id)}','Rejected')">Reject</button>
                    ` : `<span style="font-size:11.5px; color:#6B7280;">${esc(r.status)}</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewStockRequest(itemCode = "", sourceBranch = "Sister Branch — West Wing") {
    const d = DataStore.get();
    const user = Auth.getCurrentUser() || {};
    const it = itemCode ? (d.inventoryItems || []).find(i => i.code === itemCode) : null;
    this._srDraft = {
      id: DataStore.nextId("SR-2026", d.stockRequests),
      direction: "Outgoing",
      requestedBy: user.name || "Arjun Mehta",
      requestingDept: "Procurement & Supply Chain",
      requestingLocation: it ? it.location : "Medora Hospital — Central Store",
      sourceLocation: sourceBranch,
      requestDate: new Date().toISOString().slice(0, 10),
      requiredDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      priority: "High",
      reason: it ? `Internal replenishment for ${it.name}` : "",
      items: it ? [{ code: it.code, name: it.name, sourceAvailable: 40, destCurrent: it.currentStock, requestedQty: Math.max(1, it.minQty - it.currentStock), unit: it.unit, remarks: "" }] : []
    };
    this._tab = "requests";
    this._view = "sr-new";
    window.location.hash = "inventory/requests";
    this.renderNewStockRequest(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderNewStockRequest(container) {
    const s = this._srDraft;
    if (!container || !s) return;
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Stock Requests", "InventoryModule.backToList('requests')")}
      <h1 style="font-size:20px; font-weight:700; margin-bottom:14px;">New Stock Request &mdash; ${esc(s.id)}</h1>
      <div class="proc-form-section">
        <div class="proc-form-grid-3">
          <div class="proc-form-field"><label>Requesting Department</label><input class="form-control" value="${esc(s.requestingDept)}" oninput="InventoryModule._srDraft.requestingDept=this.value"></div>
          <div class="proc-form-field"><label>Requesting Location</label><select class="form-control" onchange="InventoryModule._srDraft.requestingLocation=this.value">${(d.branches || []).filter(b => b.isOwn).map(b => `<option ${s.requestingLocation === b.name ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>
          <div class="proc-form-field"><label>Source Branch / Warehouse</label><select class="form-control" onchange="InventoryModule._srDraft.sourceLocation=this.value">${(d.branches || []).map(b => `<option ${s.sourceLocation === b.name ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>
          <div class="proc-form-field"><label>Required Date</label><input type="date" class="form-control" value="${esc(s.requiredDate)}" onchange="InventoryModule._srDraft.requiredDate=this.value"></div>
          <div class="proc-form-field"><label>Priority</label><select class="form-control" onchange="InventoryModule._srDraft.priority=this.value"><option ${s.priority === "High" ? "selected" : ""}>High</option><option ${s.priority === "Medium" ? "selected" : ""}>Medium</option><option ${s.priority === "Low" ? "selected" : ""}>Low</option></select></div>
          <div class="proc-form-field"><label>Reason *</label><input class="form-control" value="${esc(s.reason)}" oninput="InventoryModule._srDraft.reason=this.value"></div>
        </div>
      </div>
      <div class="proc-form-section">
        <div class="proc-form-section-title">
          <span>Requested Items</span>
          <div style="display:flex; gap:8px;">
            <select id="srAddSel" class="form-control" style="height:32px; font-size:12px;">
              <option value="">+ Add item...</option>
              ${(d.inventoryItems || []).map(i => `<option value="${esc(i.code)}">${esc(i.name)} (${esc(i.code)})</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm btn-secondary" onclick="const c=document.getElementById('srAddSel').value; const it=(DataStore.get().inventoryItems||[]).find(x=>x.code===c); if(it && !InventoryModule._srDraft.items.some(x=>x.code===c)){InventoryModule._srDraft.items.push({code:it.code,name:it.name,sourceAvailable:30,destCurrent:it.currentStock,requestedQty:10,unit:it.unit,remarks:''}); InventoryModule.renderNewStockRequest(document.getElementById('mainContent'));}">Add</button>
          </div>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item</th><th>Dest Current</th><th>Requested Qty</th><th>Unit</th><th>Remarks</th></tr></thead>
            <tbody>
              ${s.items.length === 0 ? `<tr><td colspan="5" style="text-align:center; padding:18px; color:#6B7280;">No items added.</td></tr>` : s.items.map((it, idx) => `
                <tr>
                  <td style="font-weight:600;">${esc(it.name)}</td>
                  <td>${it.destCurrent}</td>
                  <td><input type="number" min="1" class="form-control" style="width:76px; height:32px;" value="${it.requestedQty}" oninput="InventoryModule._srDraft.items[${idx}].requestedQty=Number(this.value||1)"></td>
                  <td>${esc(it.unit)}</td>
                  <td><input class="form-control" style="height:32px;" value="${esc(it.remarks)}" oninput="InventoryModule._srDraft.items[${idx}].remarks=this.value"></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="InventoryModule.backToList('requests')">Cancel</button>
        <button type="button" class="btn btn-secondary" onclick="InventoryModule.saveStockRequest('Draft')">Save Draft</button>
        <button type="button" class="btn btn-primary" onclick="InventoryModule.saveStockRequest('Pending')">Submit Request</button>
      </div>
    `;
  },

  saveStockRequest(status) {
    const s = this._srDraft;
    if (!s || s.items.length === 0) { App.showToast("Add Items", "Please add at least one item.", "warning"); return; }
    const d = DataStore.get();
    d.stockRequests.unshift(Object.assign({}, s, { status, history: [{ date: s.requestDate, actor: s.requestedBy, note: status === "Draft" ? "Saved draft." : "Submitted stock request." }] }));
    DataStore.logActivity("Stock Request Created", `${s.id} (${status}) from ${s.sourceLocation}.`);
    DataStore.save();
    this._srDraft = null;
    App.showToast("Request Saved", `${s.id} saved as ${status}.`, "success");
    this.backToList("requests");
  },

  decideStockRequest(id, status) {
    const d = DataStore.get();
    const r = (d.stockRequests || []).find(item => item.id === id);
    if (!r) return;
    const today = new Date().toISOString().slice(0, 10);
    const user = Auth.getCurrentUser() || {};
    r.status = status;
    r.history.push({ date: today, actor: user.name || "Officer", note: `Marked ${status}.` });

    if (status === "Approved") {
      // Auto-create Stock Transfer & reserve source stock
      const trfId = DataStore.nextId("TRF-2026", d.stockTransfers);
      const trfItems = (r.items || []).map(it => {
        const inv = (d.inventoryItems || []).find(x => x.code === it.code);
        if (inv) inv.reservedQty = Number(inv.reservedQty || 0) + Number(it.requestedQty);
        return { code: it.code, name: it.name, batchNo: inv?.batchNo || "BATCH-01", expiryDate: inv?.expiryDate || "—", approvedQty: it.requestedQty, dispatchedQty: 0, receivedQty: 0, damagedQty: 0, missingQty: 0, unit: it.unit };
      });
      d.stockTransfers.unshift({
        id: trfId, stockRequestId: r.id, sourceLocation: r.sourceLocation, destinationLocation: r.requestingLocation,
        dispatchDate: today, expectedArrival: r.requiredDate, status: "Stock Reserved", receivedBy: "", documents: [], items: trfItems,
        history: [{ date: today, actor: user.name || "Officer", note: `Approved from ${r.id} and stock reserved.` }], appliedOnReceipt: false
      });
      App.showToast("Transfer Created", `${trfId} created and stock reserved.`, "success");
    } else {
      App.showToast("Request Updated", `${r.id} marked ${status}.`, "info");
    }
    DataStore.save();
    document.getElementById("inventoryTabBody").innerHTML = this.renderRequestsTab();
  },

  // =========================================================================
  // TAB 3 — STOCK TRANSFERS
  // =========================================================================
  renderTransfersTab() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().stockTransfers || [];
    return `
      <div class="proc-section-card">
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Transfer ID</th><th>Stock Request</th><th>Source</th><th>Destination</th><th>Items</th><th>Dispatch</th><th>Expected Arrival</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:#6B7280;">No stock transfers recorded.</td></tr>` : list.map(t => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(t.id)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(t.stockRequestId)}</td>
                  <td>${esc(t.sourceLocation)}</td>
                  <td>${esc(t.destinationLocation)}</td>
                  <td>${(t.items || []).length}</td>
                  <td>${esc(t.dispatchDate)}</td>
                  <td>${esc(t.expectedArrival)}</td>
                  <td>${this.badge(t.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="InventoryModule.openTransferDetail('${esc(t.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openTransferDetail(id) {
    this._view = "trf-detail";
    this._selectedId = id;
    this.renderTransferDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderTransferDetail(container, id) {
    const t = (DataStore.get().stockTransfers || []).find(x => x.id === id);
    if (!container || !t) { this.backToList("transfers"); return; }
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Stock Transfers", "InventoryModule.backToList('transfers')")}
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; font-family:'JetBrains Mono',monospace;">${esc(t.id)} ${this.badge(t.status)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">${esc(t.sourceLocation)} &rarr; ${esc(t.destinationLocation)} (Ref: ${esc(t.stockRequestId)})</p>
        </div>
        <div style="display:flex; gap:8px;">
          ${t.status === "Stock Reserved" ? `<button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.advanceTransfer('${esc(t.id)}','In Transit')">Pack &amp; Dispatch</button>` : ""}
          ${t.status === "In Transit" ? `<button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.advanceTransfer('${esc(t.id)}','Completed')">Confirm Receipt &amp; Update Stock</button>` : ""}
        </div>
      </div>
      <div class="proc-section-card">
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item</th><th>Batch</th><th>Expiry</th><th>Approved</th><th>Dispatched</th><th>Received</th><th>Damaged</th><th>Missing</th></tr></thead>
            <tbody>
              ${(t.items || []).map(it => `
                <tr>
                  <td style="font-weight:600;">${esc(it.name)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(it.batchNo)}</td>
                  <td>${esc(it.expiryDate)}</td>
                  <td>${it.approvedQty}</td>
                  <td>${it.dispatchedQty}</td>
                  <td>${it.receivedQty}</td>
                  <td>${it.damagedQty}</td>
                  <td>${it.missingQty}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
      <div class="proc-detail-card">
        <h3>Transfer History</h3>
        <div class="proc-timeline">
          ${(t.history || []).map(h => `<div class="proc-timeline-item"><span class="proc-timeline-dot done"></span><div><strong>${esc(h.note)}</strong><div style="font-size:11.5px; color:#6B7280;">${esc(h.date)} &bull; ${esc(h.actor)}</div></div></div>`).join("")}
        </div>
      </div>
    `;
  },

  advanceTransfer(id, nextStatus) {
    const d = DataStore.get();
    const t = (d.stockTransfers || []).find(x => x.id === id);
    if (!t) return;
    const today = new Date().toISOString().slice(0, 10);
    const user = Auth.getCurrentUser() || {};

    if (nextStatus === "In Transit") {
      t.status = "In Transit";
      t.items.forEach(it => { it.dispatchedQty = it.approvedQty; });
      t.history.push({ date: today, actor: user.name || "Officer", note: "Items packed and dispatched. Now in transit." });
    } else if (nextStatus === "Completed") {
      if (t.appliedOnReceipt) { App.showToast("Already Applied", "Receipt already processed.", "warning"); return; }
      t.status = "Completed";
      t.receivedBy = user.name || "Officer";
      t.appliedOnReceipt = true;
      t.items.forEach(it => {
        it.receivedQty = it.dispatchedQty || it.approvedQty;
        const inv = (d.inventoryItems || []).find(x => x.code === it.code);
        if (inv) {
          inv.currentStock = Number(inv.currentStock) + Number(it.receivedQty);
          DataStore.recordStockMovement({
            refKey: `TRF-IN-${t.id}-${it.code}`,
            itemCode: it.code, itemName: it.name, batchNo: it.batchNo,
            movementType: "Stock Transfer In", source: t.sourceLocation, destination: t.destinationLocation,
            qtyIn: it.receivedQty, qtyOut: 0, closingBalance: inv.currentStock, refNo: t.id, notes: "Transfer received & verified."
          });
        }
      });
      t.history.push({ date: today, actor: t.receivedBy, note: "Quantity verified, accepted & destination inventory updated." });
    }
    DataStore.save();
    App.showToast("Transfer Updated", `${t.id} is now ${nextStatus}.`, "success");
    this.renderTransferDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // TAB 4 — PRICE MANAGEMENT
  // =========================================================================
  renderPricingTab() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().priceChanges || [];
    return `
      <div class="proc-section-card">
        <div style="padding:10px 18px; background:#F9FAFB; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Centralized group-level pricing applies to internal/retail branches when approved. Wholesale pricing is managed separately under <strong>Wholesale &rarr; Wholesale Pricing</strong>.
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Item Code</th><th>Item Name</th><th>Current Price</th><th>Proposed Price</th><th>Applicable Branches</th><th>Effective Date</th><th>Updated By</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map(pc => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(pc.itemCode)}</td>
                  <td style="font-weight:600;">${esc(pc.itemName)}</td>
                  <td>${DataStore.formatCurrency(pc.currentPrice)}</td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(pc.proposedPrice)}</td>
                  <td>${esc(pc.branches)}</td>
                  <td>${esc(pc.effectiveDate)}</td>
                  <td>${esc(pc.updatedBy)}</td>
                  <td>${this.badge(pc.status)}</td>
                  <td>
                    ${pc.status === "Pending Approval" ? `<button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.applyGroupPrice('${esc(pc.id)}')">Approve &amp; Apply</button>` : `<span style="color:#9CA3AF;">Applied</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openProposePriceModal() {
    const items = DataStore.get().inventoryItems || [];
    App.openModal(
      "Update Group Price",
      `
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Item</label>
          <select id="gpItem" class="form-control" data-no-search="true">${items.map(i => `<option value="${i.code}">${i.name} (Current: ${i.unitPrice})</option>`).join("")}</select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Proposed Group Price</label>
          <input type="number" id="gpPrice" class="form-control" min="0" placeholder="Enter new unit price">
        </div>
        <div class="form-group">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Effective Date</label>
          <input type="date" id="gpDate" class="form-control" value="${new Date().toISOString().slice(0, 10)}">
        </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-primary" onclick="InventoryModule.submitGroupPrice()">Submit Price Update</button>`
    );
  },

  submitGroupPrice() {
    const code = document.getElementById("gpItem")?.value;
    const price = Number(document.getElementById("gpPrice")?.value || 0);
    const eff = document.getElementById("gpDate")?.value;
    if (!code || price <= 0) { App.showToast("Invalid Price", "Enter a valid price above zero.", "warning"); return; }
    const d = DataStore.get();
    const it = (d.inventoryItems || []).find(i => i.code === code);
    d.priceChanges.unshift({
      id: DataStore.nextId("PC", d.priceChanges),
      itemCode: code, itemName: it ? it.name : code, currentPrice: it ? it.unitPrice : 0, proposedPrice: price,
      branches: "All Medora Branches", effectiveDate: eff, updatedBy: Auth.getCurrentUser()?.name || "Officer", status: "Pending Approval"
    });
    DataStore.save();
    App.closeModal();
    App.showToast("Price Proposed", "Group price update submitted for approval.", "success");
    document.getElementById("inventoryTabBody").innerHTML = this.renderPricingTab();
  },

  applyGroupPrice(id) {
    const d = DataStore.get();
    const pc = (d.priceChanges || []).find(x => x.id === id);
    if (!pc) return;
    pc.status = "Applied";
    const it = (d.inventoryItems || []).find(x => x.code === pc.itemCode);
    if (it) {
      it.unitPrice = pc.proposedPrice;
      if (!it.priceHistory) it.priceHistory = [];
      it.priceHistory.unshift({ date: pc.effectiveDate, price: pc.proposedPrice, by: Auth.getCurrentUser()?.name || "Officer", scope: "Group Price" });
    }
    DataStore.logActivity("Group Price Applied", `${pc.itemName} updated to ${DataStore.formatCurrency(pc.proposedPrice)}.`);
    DataStore.save();
    App.showToast("Price Applied", `${pc.itemName} updated across all applicable branches.`, "success");
    document.getElementById("inventoryTabBody").innerHTML = this.renderPricingTab();
  },

  // =========================================================================
  // TAB 5 — IMMUTABLE STOCK HISTORY LEDGER
  // =========================================================================
  renderHistoryTab() {
    const esc = DataStore.escapeHtml;
    const f = this._histFilters;
    const types = ["Purchase Receipt", "Stock Transfer In", "Stock Transfer Out", "Department Issue", "Wholesale Dispatch", "Return", "Damage", "Expiry", "Stock Adjustment"];
    const list = (DataStore.get().stockLedger || []).filter(m => {
      if (f.type !== "all" && m.movementType !== f.type) return false;
      if (f.search && !`${m.id} ${m.itemName} ${m.batchNo} ${m.refNo}`.toLowerCase().includes(f.search.toLowerCase())) return false;
      return true;
    });

    return `
      <div class="proc-section-card">
        <div style="padding:9px 18px; background:#F9FAFB; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Immutable stock movement ledger. Entries cannot be edited or deleted; use a reversal entry if a correction is required.
        </div>
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search TXN, item, batch, ref..." value="${esc(f.search)}" oninput="InventoryModule._histFilters.search=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderHistoryTab();" style="min-width:220px;">
          <select onchange="InventoryModule._histFilters.type=this.value; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderHistoryTab();">
            <option value="all">All Movement Types</option>
            ${types.map(tp => `<option value="${tp}" ${f.type === tp ? "selected" : ""}>${tp}</option>`).join("")}
          </select>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>TXN ID</th><th>Date &amp; Time</th><th>Item</th><th>Batch</th><th>Type</th><th>Source</th><th>Destination</th><th>In</th><th>Out</th><th>Closing</th><th>By</th><th>Ref No</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map(m => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(m.id)}</td>
                  <td style="font-size:11.5px;">${esc(m.dateTime)}</td>
                  <td style="font-weight:600;">${esc(m.itemName)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(m.batchNo)}</td>
                  <td><span class="proc-badge proc-badge-gray">${esc(m.movementType)}</span></td>
                  <td>${esc(m.source)}</td>
                  <td>${esc(m.destination)}</td>
                  <td style="color:#166534; font-weight:600;">${m.qtyIn || 0}</td>
                  <td style="color:#991B1B; font-weight:600;">${m.qtyOut || 0}</td>
                  <td style="font-weight:600;">${m.closingBalance}</td>
                  <td>${esc(m.performedBy)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(m.refNo)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="InventoryModule.viewLedgerEntry('${esc(m.id)}')">View</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  viewLedgerEntry(id) {
    const m = (DataStore.get().stockLedger || []).find(x => x.id === id);
    if (!m) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Movement Entry — ${m.id}`,
      `<div class="proc-detail-row"><span>Movement Type</span><span>${esc(m.movementType)}</span></div>
       <div class="proc-detail-row"><span>Item</span><span>${esc(m.itemName)} (${esc(m.itemCode)})</span></div>
       <div class="proc-detail-row"><span>Batch</span><span>${esc(m.batchNo)}</span></div>
       <div class="proc-detail-row"><span>Source → Destination</span><span>${esc(m.source)} → ${esc(m.destination)}</span></div>
       <div class="proc-detail-row"><span>Qty In / Out</span><span>+${m.qtyIn} / -${m.qtyOut}</span></div>
       <div class="proc-detail-row"><span>Closing Balance</span><span>${m.closingBalance}</span></div>
       <div class="proc-detail-row"><span>Reference</span><span>${esc(m.refNo)}</span></div>
       <div class="proc-detail-row"><span>Notes</span><span>${esc(m.notes || "—")}</span></div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal(); InventoryModule.recordReversal('${esc(m.id)}')">Create Reversal Entry</button>
       <button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  recordReversal(movId) {
    const d = DataStore.get();
    const orig = (d.stockLedger || []).find(x => x.id === movId);
    if (!orig) return;
    const inv = (d.inventoryItems || []).find(i => i.code === orig.itemCode);
    const revIn = orig.qtyOut;
    const revOut = orig.qtyIn;
    if (inv) inv.currentStock = Math.max(0, Number(inv.currentStock) + revIn - revOut);
    DataStore.recordStockMovement({
      refKey: `REV-${orig.id}-${Date.now()}`,
      itemCode: orig.itemCode, itemName: orig.itemName, batchNo: orig.batchNo,
      movementType: "Stock Adjustment", source: orig.destination, destination: orig.source,
      qtyIn: revIn, qtyOut: revOut, closingBalance: inv ? inv.currentStock : orig.closingBalance,
      refNo: `REV-${orig.id}`, notes: `Authorized reversal of ${orig.id}`
    });
    App.showToast("Reversal Added", `Reversal entry logged for ${orig.id}.`, "info");
    document.getElementById("inventoryTabBody").innerHTML = this.renderHistoryTab();
  },

  exportLedgerCsv() {
    const rows = (DataStore.get().stockLedger || []).map(m => [m.id, m.dateTime, m.itemCode, m.itemName, m.batchNo, m.movementType, m.source, m.destination, m.qtyIn, m.qtyOut, m.closingBalance, m.performedBy, m.refNo]);
    DataStore.exportCsv("medora_stock_history.csv", ["TXN ID", "Date", "Code", "Item", "Batch", "Type", "Source", "Destination", "In", "Out", "Closing", "By", "Ref"], rows);
    App.showToast("Exported", "Stock history CSV downloaded.", "success");
  },

  // =========================================================================
  // TAB 6 — FORECAST & REORDER (PROCU-P1-007, REUSES CORE-18 ENGINE)
  // =========================================================================
  getCoreForecastRows() {
    // Reuse CORE-18 calculation formula directly:
    // Reorder Point = (Avg Daily Usage * Lead Time) + Safety Stock
    // Suggested Qty = max(0, Max Stock - Projected Available)
    const d = DataStore.get();
    const days = this._forecastDays;
    const engine = window.CoreInventoryForecast;
    const now = Date.now();
    return (d.inventoryItems || []).map(it => {
      const expDays = it.expiryDate ? DataStore.getExpiryRemainingDays(it.expiryDate) : 999;
      const isExpired = expDays < 0;
      const usableStock = isExpired ? 0 : Math.max(0, Number(it.currentStock) - Number(it.reservedQty || 0));
      const fakeEngineItem = {
        code: it.code, name: it.name, avgDailyUsage: Number(it.avgDailyUsage || 1),
        leadTimeDays: Number(it.leadTimeDays || 5), safetyStock: Number(it.safetyStock || 0),
        reservedStock: 0, pendingPO: Number(it.inTransitQty || 0),
        minStock: Number(it.minQty || 10), maxStock: Number(it.maxStock || it.minQty * 2),
        moq: Number(it.moq || 1), packSize: Number(it.packSize || 1),
        expiryWarningDays: Number(it.expiryWarningDays || 60),
        batches: [{ batchNo: it.batchNo, qty: usableStock, expiresAt: it.expiryDate || new Date(now + 180 * 86400000).toISOString(), usable: !isExpired }]
      };
      const rawCalc = (engine && typeof engine.calculateItemForecast === "function")
        ? engine.calculateItemForecast(fakeEngineItem, days)
        : null;
      const calc = rawCalc ? Object.assign({}, rawCalc, { suggestedQty: Number(rawCalc.suggestedOrderQty || 0) }) : {
        availableStock: usableStock,
        expectedDemand: Math.round(fakeEngineItem.avgDailyUsage * days),
        daysRemaining: fakeEngineItem.avgDailyUsage > 0 ? Math.floor(usableStock / fakeEngineItem.avgDailyUsage) : 999,
        reorderPoint: Math.round(fakeEngineItem.avgDailyUsage * fakeEngineItem.leadTimeDays + fakeEngineItem.safetyStock),
        suggestedQty: Math.max(0, fakeEngineItem.maxStock - (usableStock + fakeEngineItem.pendingPO)),
        expiringSoonQty: expDays <= 60 ? usableStock : 0,
        reason: "Projected stock falls below target level."
      };
      const stockoutDate = calc.daysRemaining < 365 ? new Date(now + calc.daysRemaining * 86400000).toISOString().slice(0, 10) : "—";
      const sisterAvail = (d.sisterBranchStock || []).find(s => s.code === it.code)?.currentStock || 0;
      const supplier = (d.suppliers || []).find(s => s.id === it.supplierId);
      const status = calc.daysRemaining <= (it.leadTimeDays || 5) ? "Reorder Now" : (expDays <= 45 ? "Expiry Warning" : "Healthy");
      return { it, calc, stockoutDate, sisterAvail, supplierName: supplier ? supplier.name : "—", status, isExpired, expDays };
    });
  },

  renderForecastTab() {
    const isOffline = !navigator.onLine || localStorage.getItem("medora_procurement_online_status") === "Offline";
    const s = this._forecastSection;
    const rows = this.getCoreForecastRows();
    const esc = DataStore.escapeHtml;

    return `
      ${isOffline ? `<div class="proc-auth-alert warning"><i data-lucide="wifi-off"></i><span>Offline mode detected. Showing the latest saved forecast snapshot. Reconnect to refresh live projections.</span></div>` : ""}
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div class="proc-sub-tabs">
            ${[["demand", "Demand Forecast"], ["suggestions", "Reorder Suggestions"], ["planning", "Stock Planning"], ["lead-times", "Supplier Lead Times"]].map(([id, lbl]) => `
              <button type="button" class="proc-sub-tab ${s === id ? "active" : ""}" onclick="InventoryModule._forecastSection='${id}'; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderForecastTab();">${lbl}</button>
            `).join("")}
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <span style="font-size:11.5px; color:#6B7280;">Period:</span>
            ${[7, 15, 30, 90].map(dy => `<button type="button" class="proc-chip ${this._forecastDays === dy ? "active" : ""}" onclick="InventoryModule._forecastDays=${dy}; document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderForecastTab();">Next ${dy}d</button>`).join("")}
          </div>
        </div>
        ${s === "suggestions" ? this.renderReorderSuggestions(rows) : s === "planning" ? this.renderStockPlanning() : s === "lead-times" ? this.renderLeadTimes(rows) : this.renderDemandForecast(rows)}
      </div>
    `;
  },

  renderDemandForecast(rows) {
    const esc = DataStore.escapeHtml;
    return `
      <div class="proc-table-wrap">
        <table class="proc-table">
          <thead><tr><th>Item Name</th><th>Warehouse / Branch</th><th>Current Usable</th><th>Avg Daily Use</th><th>Expected Demand (${this._forecastDays}d)</th><th>Days Left</th><th>Stockout Date</th><th>Suggested Qty</th><th>Status</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td><a href="javascript:void(0)" onclick="InventoryModule.openForecastDetail('${esc(r.it.code)}')" style="color:#111827; font-weight:600; text-decoration:underline;">${esc(r.it.name)}</a></td>
                <td>${esc(r.it.location)}</td>
                <td>${r.calc.availableStock} ${esc(r.it.unit)}</td>
                <td>${r.it.avgDailyUsage || 0}</td>
                <td>${r.calc.expectedDemand}</td>
                <td style="font-weight:700; color:${r.calc.daysRemaining <= (r.it.leadTimeDays || 5) ? "#DC2626" : "#111827"};">${r.calc.daysRemaining > 365 ? "365+" : r.calc.daysRemaining + "d"}</td>
                <td>${esc(r.stockoutDate)}</td>
                <td style="font-weight:600;">${r.calc.suggestedQty || 0}</td>
                <td>${this.badge(r.status === "Reorder Now" ? "Pending" : (r.status === "Expiry Warning" ? "Expiring Soon" : "Approved"))}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  renderReorderSuggestions(rows) {
    const esc = DataStore.escapeHtml;
    const dismissed = DataStore.get().dismissedForecasts || [];
    const recs = rows.filter(r => r.calc.suggestedQty > 0 && !dismissed.includes(r.it.code));
    return `
      <div class="proc-table-wrap">
        <table class="proc-table">
          <thead><tr><th>Item Name</th><th>Available</th><th>Reorder Pt</th><th>Expected</th><th>Incoming</th><th>Suggested</th><th>Sister Branch</th><th>Reason</th><th>Actions</th></tr></thead>
          <tbody>
            ${recs.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:#6B7280;">No reorder recommendations right now.</td></tr>` : recs.map(r => {
              const reason = r.calc.daysRemaining <= (r.it.leadTimeDays || 5)
                ? "Stock may run out before the next delivery."
                : "Projected stock falls below target maximum.";
              return `
                <tr>
                  <td style="font-weight:600;">${esc(r.it.name)}</td>
                  <td>${r.calc.availableStock}</td>
                  <td>${r.calc.reorderPoint}</td>
                  <td>${r.calc.expectedDemand}</td>
                  <td>${r.it.inTransitQty || 0}</td>
                  <td style="font-weight:700;">${r.calc.suggestedQty} ${esc(r.it.unit)}</td>
                  <td>${r.sisterAvail > 0 ? `<span class="proc-badge proc-badge-green">${r.sisterAvail} avail</span>` : "—"}</td>
                  <td style="font-size:11.5px; color:#4B5563;">${esc(reason)}</td>
                  <td style="white-space:nowrap;">
                    ${r.sisterAvail > 0 ? `<button type="button" class="btn btn-sm btn-secondary" onclick="InventoryModule.openNewStockRequest('${esc(r.it.code)}','Sister Branch — West Wing')">Request Branch</button>` : ""}
                    <button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.openNewPr('${esc(r.it.code)}')">Create PR</button>
                    <button type="button" class="btn btn-sm btn-secondary" onclick="DataStore.get().dismissedForecasts.push('${esc(r.it.code)}'); DataStore.save(); document.getElementById('inventoryTabBody').innerHTML=InventoryModule.renderForecastTab();">Dismiss</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  renderStockPlanning() {
    const items = DataStore.get().inventoryItems || [];
    const esc = DataStore.escapeHtml;
    return `
      <div class="proc-table-wrap">
        <table class="proc-table">
          <thead><tr><th>Item</th><th>Min Stock</th><th>Max Stock</th><th>Safety Stock</th><th>Lead Time (d)</th><th>MOQ</th><th>Pack Size</th><th>Expiry Warn (d)</th><th>Save</th></tr></thead>
          <tbody>
            ${items.map((it, idx) => `
              <tr>
                <td style="font-weight:600;">${esc(it.name)}</td>
                <td><input type="number" class="form-control" style="width:68px; height:30px;" id="sp_min_${idx}" value="${it.minQty}"></td>
                <td><input type="number" class="form-control" style="width:68px; height:30px;" id="sp_max_${idx}" value="${it.maxStock || 100}"></td>
                <td><input type="number" class="form-control" style="width:68px; height:30px;" id="sp_saf_${idx}" value="${it.safetyStock || 10}"></td>
                <td><input type="number" class="form-control" style="width:62px; height:30px;" id="sp_lt_${idx}" value="${it.leadTimeDays || 5}"></td>
                <td><input type="number" class="form-control" style="width:62px; height:30px;" id="sp_moq_${idx}" value="${it.moq || 10}"></td>
                <td><input type="number" class="form-control" style="width:62px; height:30px;" id="sp_pk_${idx}" value="${it.packSize || 1}"></td>
                <td><input type="number" class="form-control" style="width:62px; height:30px;" id="sp_ex_${idx}" value="${it.expiryWarningDays || 60}"></td>
                <td><button type="button" class="btn btn-sm btn-primary" onclick="InventoryModule.savePlanning(${idx})">Save</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  savePlanning(idx) {
    const d = DataStore.get();
    const it = d.inventoryItems[idx];
    if (!it) return;
    it.minQty = Number(document.getElementById(`sp_min_${idx}`).value || 0);
    it.maxStock = Number(document.getElementById(`sp_max_${idx}`).value || 0);
    it.safetyStock = Number(document.getElementById(`sp_saf_${idx}`).value || 0);
    it.leadTimeDays = Number(document.getElementById(`sp_lt_${idx}`).value || 1);
    it.moq = Number(document.getElementById(`sp_moq_${idx}`).value || 1);
    it.packSize = Number(document.getElementById(`sp_pk_${idx}`).value || 1);
    it.expiryWarningDays = Number(document.getElementById(`sp_ex_${idx}`).value || 30);
    DataStore.save();
    App.showToast("Saved", `Stock planning updated for ${it.name}.`, "success");
  },

  renderLeadTimes(rows) {
    const esc = DataStore.escapeHtml;
    return `
      <div class="proc-table-wrap">
        <table class="proc-table">
          <thead><tr><th>Supplier Name</th><th>Product</th><th>Avg Delivery Time</th><th>Stock Days Left</th><th>Pending Incoming</th><th>Recommended Order</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td style="font-weight:600;">${esc(r.supplierName)}</td>
                <td>${esc(r.it.name)}</td>
                <td>${r.it.leadTimeDays || 5} days</td>
                <td style="font-weight:700; color:${r.calc.daysRemaining <= (r.it.leadTimeDays || 5) ? "#DC2626" : "#111827"};">${r.calc.daysRemaining > 365 ? "365+" : r.calc.daysRemaining + " days"}</td>
                <td>${r.it.inTransitQty || 0} ${esc(r.it.unit)}</td>
                <td>${r.calc.daysRemaining <= (r.it.leadTimeDays || 5) ? `<span class="proc-badge proc-badge-red">Order Immediately</span>` : `<span class="proc-badge proc-badge-green">On Track</span>`}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  openForecastDetail(code) {
    this._view = "forecast-detail";
    this._selectedId = code;
    this.renderForecastDetail(document.getElementById("mainContent"), code);
    if (window.lucide) lucide.createIcons();
  },

  renderForecastDetail(container, code) {
    const row = this.getCoreForecastRows().find(r => r.it.code === code);
    if (!container || !row) { this.backToList("forecast"); return; }
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Forecast & Reorder", "InventoryModule.backToList('forecast')")}
      <h1 style="font-size:20px; font-weight:700; margin-bottom:14px;">Forecast Calculation &mdash; ${esc(row.it.name)}</h1>
      <div class="proc-detail-card">
        <h3>Forecast Calculation Explanation</h3>
        <div class="proc-detail-row"><span>Usable Current Stock (excluding expired &amp; reserved)</span><span>${row.calc.availableStock} ${esc(row.it.unit)}</span></div>
        <div class="proc-detail-row"><span>Average Daily Consumption</span><span>${row.it.avgDailyUsage} ${esc(row.it.unit)}/day</span></div>
        <div class="proc-detail-row"><span>Supplier Lead Time</span><span>${row.it.leadTimeDays} days (${esc(row.supplierName)})</span></div>
        <div class="proc-detail-row"><span>Reorder Point = (Daily Use &times; Lead Time) + Safety Stock</span><span style="font-weight:700;">${row.calc.reorderPoint} ${esc(row.it.unit)}</span></div>
        <div class="proc-detail-row"><span>Expected Demand (${this._forecastDays} days)</span><span>${row.calc.expectedDemand} ${esc(row.it.unit)}</span></div>
        <div class="proc-detail-row"><span>Suggested Order Quantity</span><span style="font-weight:700;">${row.calc.suggestedQty} ${esc(row.it.unit)}</span></div>
        <div class="proc-detail-row"><span>Expiry Warning (FEFO)</span><span>${row.expDays < 0 ? "Expired batch excluded" : (row.expDays <= 60 ? `Expires in ${row.expDays} days — prioritize existing batch` : `Safe (${row.expDays} days remaining)`)}</span></div>
      </div>
    `;
  }
};

window.InventoryModule = InventoryModule;
