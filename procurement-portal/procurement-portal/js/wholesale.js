/**
 * WHOLESALE.JS — PROCU-P1-006: WHOLESALE OPERATIONS
 * Separate sidebar menu ("Wholesale") with internal tabs:
 *   - Business Customers (registration w/ file upload, preview, removal, licence checks)
 *   - Wholesale Orders (4-step wizard, batch traceability, dispatch updates stock ledger)
 *   - Wholesale Pricing (separate from retail patient sales)
 *   - Reports (FDA Wholesale Transaction, Customer Sales, Product/Batch Distribution, Licence Expiry)
 */

const WholesaleModule = {
  _tab: "customers", // customers | orders | pricing | reports
  _view: "list",     // list | cust-new | cust-detail | order-new | order-detail
  _selectedId: null,
  _reportType: "fda",
  _custDraft: null,
  _orderDraft: null,
  _orderStep: 1,

  badge(s) {
    return window.Dashboard ? Dashboard.statusBadge(s) : `<span class="proc-badge proc-badge-gray">${DataStore.escapeHtml(s)}</span>`;
  },

  switchTab(tab) {
    this._tab = tab;
    this._view = "list";
    this._selectedId = null;
    Navigation.navigateTo("wholesale", { tab });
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
    if (params.tab && ["customers", "orders", "pricing", "reports"].includes(params.tab)) {
      if (this._tab !== params.tab) { this._view = "list"; this._selectedId = null; }
      this._tab = params.tab;
    }

    if (this._view === "cust-new") { this.renderNewCustomerForm(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "cust-detail") { this.renderCustomerDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "order-new") { this.renderOrderWizard(container); if (window.lucide) lucide.createIcons(); return; }
    if (this._view === "order-detail") { this.renderOrderDetail(container, this._selectedId); if (window.lucide) lucide.createIcons(); return; }

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:21px; font-weight:700; color:#111827;">Wholesale</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Business customer verification, wholesale orders, bulk pricing, and separate regulatory reporting.</p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${this._tab === "customers" ? `<button type="button" class="btn btn-primary btn-sm" onclick="WholesaleModule.openNewCustomer()"><i data-lucide="plus" style="width:13px; height:13px;"></i> Add Business Customer</button>` : ""}
          ${this._tab === "orders" ? `<button type="button" class="btn btn-primary btn-sm" onclick="WholesaleModule.openNewOrder()"><i data-lucide="plus" style="width:13px; height:13px;"></i> New Wholesale Order</button>` : ""}
          ${this._tab === "reports" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="WholesaleModule.exportReportCsv()">Export CSV/Excel</button><button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">Print PDF</button>` : ""}
        </div>
      </div>

      <div class="portal-tabs" style="margin-bottom:16px;">
        <button type="button" class="portal-tab ${this._tab === "customers" ? "active" : ""}" onclick="WholesaleModule.switchTab('customers')"><i data-lucide="building-2"></i><span>Business Customers</span></button>
        <button type="button" class="portal-tab ${this._tab === "orders" ? "active" : ""}" onclick="WholesaleModule.switchTab('orders')"><i data-lucide="package"></i><span>Wholesale Orders</span></button>
        <button type="button" class="portal-tab ${this._tab === "pricing" ? "active" : ""}" onclick="WholesaleModule.switchTab('pricing')"><i data-lucide="badge-percent"></i><span>Wholesale Pricing</span></button>
        <button type="button" class="portal-tab ${this._tab === "reports" ? "active" : ""}" onclick="WholesaleModule.switchTab('reports')"><i data-lucide="file-text"></i><span>Reports</span></button>
      </div>

      <div id="wholesaleTabBody">
        ${this._tab === "orders" ? this.renderOrdersTab() : this._tab === "pricing" ? this.renderPricingTab() : this._tab === "reports" ? this.renderReportsTab() : this.renderCustomersTab()}
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // TAB 1 — BUSINESS CUSTOMERS
  // =========================================================================
  renderCustomersTab() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().wholesaleCustomers || [];
    return `
      <div class="proc-section-card">
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Customer ID</th><th>Company Name</th><th>Business Type</th><th>Contact</th><th>Phone</th><th>GRA TIN</th><th>FDA Licence</th><th>Licence Expiry</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(c.id)}</td>
                  <td style="font-weight:600;">${esc(c.companyName)}</td>
                  <td>${esc(c.businessType)}</td>
                  <td>${esc(c.contactPerson)}</td>
                  <td>${esc(c.phone)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(c.graTin)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(c.fdaLicenceNo)}</td>
                  <td>${esc(c.licenceExpiry)}</td>
                  <td>${this.badge(c.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="WholesaleModule.openCustomerDetail('${esc(c.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewCustomer() {
    const d = DataStore.get();
    this._custDraft = {
      id: DataStore.nextId("WC", d.wholesaleCustomers),
      companyName: "", regNo: "", businessType: "Retail Pharmacy Chain", graTin: "", fdaLicenceNo: "",
      licenceIssue: "", licenceExpiry: "", contactPerson: "", email: "", phone: "",
      registeredAddress: "", deliveryAddress: "", status: "Pending Verification", documents: []
    };
    this._view = "cust-new";
    this.renderNewCustomerForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  handleCustFileUpload(e) {
    const files = Array.from(e.target.files || []);
    files.forEach(f => {
      const reader = new FileReader();
      reader.onload = () => {
        this._custDraft.documents.push({ name: f.name, size: Math.max(1, Math.round(f.size / 1024)) + " KB", type: f.type, dataUrl: String(reader.result || "") });
        this.renderNewCustomerForm(document.getElementById("mainContent"));
        if (window.lucide) lucide.createIcons();
      };
      reader.readAsDataURL(f);
    });
  },

  removeCustDoc(idx) {
    this._custDraft.documents.splice(idx, 1);
    this.renderNewCustomerForm(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderNewCustomerForm(container) {
    const c = this._custDraft;
    if (!container || !c) return;
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Business Customers", "WholesaleModule.backToList('customers')")}
      <h1 style="font-size:20px; font-weight:700; margin-bottom:14px;">Register Business Customer &mdash; ${esc(c.id)}</h1>
      <div class="proc-form-section">
        <div class="proc-form-section-title">Business Information</div>
        <div class="proc-form-grid-3">
          <div class="proc-form-field"><label>Company Name *</label><input class="form-control" value="${esc(c.companyName)}" oninput="WholesaleModule._custDraft.companyName=this.value"></div>
          <div class="proc-form-field"><label>Registration Number</label><input class="form-control" value="${esc(c.regNo)}" oninput="WholesaleModule._custDraft.regNo=this.value"></div>
          <div class="proc-form-field"><label>Business Type</label><select class="form-control" onchange="WholesaleModule._custDraft.businessType=this.value">${["Retail Pharmacy Chain", "Private Clinic", "Regional Distributor", "Hospital"].map(t => `<option ${c.businessType === t ? "selected" : ""}>${t}</option>`).join("")}</select></div>
          <div class="proc-form-field"><label>GRA TIN *</label><input class="form-control" value="${esc(c.graTin)}" oninput="WholesaleModule._custDraft.graTin=this.value"></div>
          <div class="proc-form-field"><label>FDA Wholesale Licence No *</label><input class="form-control" value="${esc(c.fdaLicenceNo)}" oninput="WholesaleModule._custDraft.fdaLicenceNo=this.value"></div>
          <div class="proc-form-field"><label>Licence Issue Date</label><input type="date" class="form-control" value="${esc(c.licenceIssue)}" onchange="WholesaleModule._custDraft.licenceIssue=this.value"></div>
          <div class="proc-form-field"><label>Licence Expiry Date *</label><input type="date" class="form-control" value="${esc(c.licenceExpiry)}" onchange="WholesaleModule._custDraft.licenceExpiry=this.value"></div>
        </div>
      </div>
      <div class="proc-form-section">
        <div class="proc-form-section-title">Contact Information</div>
        <div class="proc-form-grid-3">
          <div class="proc-form-field"><label>Contact Person *</label><input class="form-control" value="${esc(c.contactPerson)}" oninput="WholesaleModule._custDraft.contactPerson=this.value"></div>
          <div class="proc-form-field"><label>Email Address</label><input class="form-control" value="${esc(c.email)}" oninput="WholesaleModule._custDraft.email=this.value"></div>
          <div class="proc-form-field"><label>Phone Number</label><input class="form-control" value="${esc(c.phone)}" oninput="WholesaleModule._custDraft.phone=this.value"></div>
          <div class="proc-form-field" style="grid-column:span 2;"><label>Registered Address</label><input class="form-control" value="${esc(c.registeredAddress)}" oninput="WholesaleModule._custDraft.registeredAddress=this.value"></div>
          <div class="proc-form-field"><label>Delivery Address</label><input class="form-control" value="${esc(c.deliveryAddress)}" oninput="WholesaleModule._custDraft.deliveryAddress=this.value"></div>
        </div>
      </div>
      <div class="proc-form-section">
        <div class="proc-form-section-title">Supporting Documents (Registration, GRA TIN, FDA Licence)</div>
        <input type="file" multiple class="form-control" style="max-width:420px; margin-bottom:10px;" onchange="WholesaleModule.handleCustFileUpload(event)">
        ${c.documents.length === 0 ? `<div style="font-size:12px; color:#6B7280;">No documents uploaded yet.</div>` : c.documents.map((doc, i) => `
          <div class="proc-detail-row">
            <span>${esc(doc.name)} (${esc(doc.size)})</span>
            <span>
              ${doc.dataUrl ? `<a href="${doc.dataUrl}" target="_blank" class="proc-link-btn" style="margin-right:10px;">Preview</a>` : ""}
              <button type="button" class="btn btn-sm btn-secondary" onclick="WholesaleModule.removeCustDoc(${i})">Remove</button>
            </span>
          </div>
        `).join("")}
      </div>
      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="WholesaleModule.backToList('customers')">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="WholesaleModule.saveNewCustomer()">Register Customer</button>
      </div>
    `;
  },

  saveNewCustomer() {
    const c = this._custDraft;
    if (!c || !c.companyName.trim() || !c.graTin.trim() || !c.fdaLicenceNo.trim() || !c.licenceExpiry) {
      App.showToast("Missing Details", "Company Name, GRA TIN, FDA Licence, and Expiry Date are required.", "warning");
      return;
    }
    const isExp = DataStore.getExpiryRemainingDays(c.licenceExpiry) < 0;
    c.status = isExp ? "Licence Expired" : "Pending Verification";
    DataStore.get().wholesaleCustomers.unshift(c);
    DataStore.save();
    App.showToast("Customer Registered", `${c.companyName} added (${c.status}).`, "success");
    this.openCustomerDetail(c.id);
  },

  openCustomerDetail(id) {
    this._view = "cust-detail";
    this._selectedId = id;
    this.renderCustomerDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderCustomerDetail(container, id) {
    const d = DataStore.get();
    const c = (d.wholesaleCustomers || []).find(x => x.id === id);
    if (!container || !c) { this.backToList("customers"); return; }
    const esc = DataStore.escapeHtml;
    const orders = (d.wholesaleOrders || []).filter(o => o.customerId === c.id);
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Business Customers", "WholesaleModule.backToList('customers')")}
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700;">${esc(c.companyName)} ${this.badge(c.status)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">${esc(c.id)} &bull; ${esc(c.businessType)} &bull; Contact: ${esc(c.contactPerson)}</p>
        </div>
        <div style="display:flex; gap:8px;">
          ${c.status === "Pending Verification" ? `<button type="button" class="btn btn-sm btn-primary" onclick="WholesaleModule.setCustomerStatus('${esc(c.id)}','Active')">Verify &amp; Activate</button>` : ""}
          ${c.status === "Active" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="WholesaleModule.setCustomerStatus('${esc(c.id)}','Suspended')">Suspend</button>` : ""}
        </div>
      </div>
      <div class="proc-info-grid" style="margin-top:0; margin-bottom:16px;">
        <div class="proc-detail-card">
          <h3>Licence &amp; Compliance</h3>
          <div class="proc-detail-row"><span>GRA TIN</span><span>${esc(c.graTin)}</span></div>
          <div class="proc-detail-row"><span>FDA Wholesale Licence</span><span>${esc(c.fdaLicenceNo)}</span></div>
          <div class="proc-detail-row"><span>Expiry Date</span><span>${esc(c.licenceExpiry)}</span></div>
          <div class="proc-detail-row"><span>Phone / Email</span><span>${esc(c.phone)} / ${esc(c.email)}</span></div>
          <div class="proc-detail-row"><span>Delivery Address</span><span>${esc(c.deliveryAddress)}</span></div>
        </div>
        <div class="proc-detail-card">
          <h3>Documents &amp; Order History</h3>
          ${(c.documents || []).map(doc => `<div class="proc-detail-row"><span>${esc(doc.name)}</span><span>${esc(doc.size || "Uploaded")}</span></div>`).join("") || `<div style="font-size:12px; color:#6B7280; margin-bottom:8px;">No documents attached.</div>`}
          ${orders.map(o => `<div class="proc-detail-row"><span>${esc(o.id)}</span><span>${DataStore.formatCurrency(o.grandTotal)} (${esc(o.status)})</span></div>`).join("")}
        </div>
      </div>
    `;
  },

  setCustomerStatus(id, status) {
    const c = (DataStore.get().wholesaleCustomers || []).find(x => x.id === id);
    if (!c) return;
    c.status = status;
    DataStore.save();
    App.showToast("Status Updated", `${c.companyName} is now ${status}.`, "success");
    this.renderCustomerDetail(document.getElementById("mainContent"), id);
  },

  // =========================================================================
  // TAB 2 — WHOLESALE ORDERS (4-STEP WIZARD)
  // =========================================================================
  renderOrdersTab() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().wholesaleOrders || [];
    return `
      <div class="proc-section-card">
        <div style="padding:9px 18px; background:#F9FAFB; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Wholesale orders are strictly separated from retail patient sales and maintain full batch-level traceability.
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Order No</th><th>Company Name</th><th>Order Date</th><th>Items</th><th>Total Amount</th><th>Delivery Date</th><th>Payment</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map(o => `
                <tr>
                  <td style="font-family:'JetBrains Mono',monospace; font-weight:600;">${esc(o.id)}</td>
                  <td style="font-weight:600;">${esc(o.companyName)}</td>
                  <td>${esc(o.orderDate)}</td>
                  <td>${(o.items || []).length}</td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(o.grandTotal)}</td>
                  <td>${esc(o.deliveryDate)}</td>
                  <td>${esc(o.paymentStatus)}</td>
                  <td>${this.badge(o.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="WholesaleModule.openOrderDetail('${esc(o.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewOrder() {
    const d = DataStore.get();
    this._orderDraft = {
      id: DataStore.nextId("WO-2026", d.wholesaleOrders),
      customerId: "", companyName: "", orderDate: new Date().toISOString().slice(0, 10),
      deliveryDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      dispatchWarehouse: "Medora Hospital — Central Store", deliveryAddress: "",
      instructions: "", paymentTerms: "Net 30 Days", items: []
    };
    this._orderStep = 1;
    this._view = "order-new";
    this.renderOrderWizard(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderOrderWizard(container) {
    const o = this._orderDraft;
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const activeCustomers = (d.wholesaleCustomers || []).filter(c => c.status === "Active");
    const subtotal = o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const disc = o.items.reduce((s, i) => s + i.qty * i.unitPrice * (i.discount / 100), 0);
    const tax = (subtotal - disc) * 0.12;
    const grand = subtotal - disc + tax;

    let body = "";
    if (this._orderStep === 1) {
      body = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 1 &mdash; Select Verified Business Customer</div>
          <div class="proc-form-field" style="max-width:460px;">
            <label>Verified Customer (Unverified or expired licences are blocked)</label>
            <select class="form-control" onchange="const cu=(DataStore.get().wholesaleCustomers||[]).find(x=>x.id===this.value); if(cu){WholesaleModule._orderDraft.customerId=cu.id; WholesaleModule._orderDraft.companyName=cu.companyName; WholesaleModule._orderDraft.deliveryAddress=cu.deliveryAddress;}">
              <option value="">Choose active customer...</option>
              ${activeCustomers.map(c => `<option value="${esc(c.id)}" ${o.customerId === c.id ? "selected" : ""}>${esc(c.companyName)} — FDA: ${esc(c.fdaLicenceNo)}</option>`).join("")}
            </select>
          </div>
        </div>
      `;
    } else if (this._orderStep === 2) {
      body = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">
            <span>Step 2 &mdash; Select Products (Wholesale Pricing)</span>
            <div style="display:flex; gap:8px;">
              <select id="woAddItem" class="form-control" style="height:32px; font-size:12px;">
                <option value="">+ Add product...</option>
                ${(d.inventoryItems || []).map(i => `<option value="${esc(i.code)}">${esc(i.name)} (Avail: ${i.currentStock}, WS: ${i.wholesalePrice || i.unitPrice})</option>`).join("")}
              </select>
              <button type="button" class="btn btn-sm btn-secondary" onclick="WholesaleModule.addWoItem()">Add</button>
            </div>
          </div>
          <table class="proc-table">
            <thead><tr><th>Product</th><th>Batch</th><th>Expiry</th><th>Qty</th><th>WS Price</th><th>Discount %</th><th>Total</th></tr></thead>
            <tbody>
              ${o.items.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:18px; color:#6B7280;">Add at least one product.</td></tr>` : o.items.map((it, idx) => `
                <tr>
                  <td style="font-weight:600;">${esc(it.name)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(it.batchNo)}</td>
                  <td>${esc(it.expiryDate)}</td>
                  <td><input type="number" min="1" class="form-control" style="width:72px; height:32px;" value="${it.qty}" onchange="WholesaleModule._orderDraft.items[${idx}].qty=Number(this.value||1); WholesaleModule.renderOrderWizard(document.getElementById('mainContent'));"></td>
                  <td>${DataStore.formatCurrency(it.unitPrice)}</td>
                  <td><input type="number" min="0" max="50" class="form-control" style="width:66px; height:32px;" value="${it.discount}" onchange="WholesaleModule._orderDraft.items[${idx}].discount=Number(this.value||0); WholesaleModule.renderOrderWizard(document.getElementById('mainContent'));"></td>
                  <td style="font-weight:600;">${DataStore.formatCurrency(it.qty * it.unitPrice * (1 - it.discount / 100))}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (this._orderStep === 3) {
      body = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 3 &mdash; Delivery Information</div>
          <div class="proc-form-grid-2">
            <div class="proc-form-field"><label>Dispatch Warehouse</label><select class="form-control" onchange="WholesaleModule._orderDraft.dispatchWarehouse=this.value">${(d.branches || []).filter(b => b.isOwn).map(b => `<option ${o.dispatchWarehouse === b.name ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>
            <div class="proc-form-field"><label>Expected Delivery Date</label><input type="date" class="form-control" value="${esc(o.deliveryDate)}" onchange="WholesaleModule._orderDraft.deliveryDate=this.value"></div>
            <div class="proc-form-field"><label>Delivery Address</label><input class="form-control" value="${esc(o.deliveryAddress)}" oninput="WholesaleModule._orderDraft.deliveryAddress=this.value"></div>
            <div class="proc-form-field"><label>Payment Terms</label><input class="form-control" value="${esc(o.paymentTerms)}" oninput="WholesaleModule._orderDraft.paymentTerms=this.value"></div>
          </div>
        </div>
      `;
    } else {
      body = `
        <div class="proc-form-section">
          <div class="proc-form-section-title">Step 4 &mdash; Review &amp; Confirm</div>
          <div class="proc-detail-row"><span>Customer</span><span>${esc(o.companyName)}</span></div>
          <div class="proc-detail-row"><span>Dispatch Warehouse</span><span>${esc(o.dispatchWarehouse)}</span></div>
          <div class="proc-totals-box" style="margin-top:12px;">
            <div class="proc-totals-row"><span>Subtotal</span><span>${DataStore.formatCurrency(subtotal)}</span></div>
            <div class="proc-totals-row"><span>Discount</span><span>-${DataStore.formatCurrency(disc)}</span></div>
            <div class="proc-totals-row"><span>Tax (12%)</span><span>${DataStore.formatCurrency(tax)}</span></div>
            <div class="proc-totals-row grand"><span>Grand Total</span><span>${DataStore.formatCurrency(grand)}</span></div>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Wholesale Orders", "WholesaleModule.backToList('orders')")}
      <h1 style="font-size:20px; font-weight:700; margin-bottom:14px;">New Wholesale Order &mdash; ${esc(o.id)}</h1>
      ${body}
      <div class="proc-form-actions">
        <button type="button" class="btn btn-secondary" onclick="WholesaleModule.backToList('orders')">Cancel</button>
        ${this._orderStep > 1 ? `<button type="button" class="btn btn-secondary" onclick="WholesaleModule._orderStep--; WholesaleModule.renderOrderWizard(document.getElementById('mainContent'));">&larr; Previous</button>` : ""}
        ${this._orderStep < 4 ? `<button type="button" class="btn btn-primary" onclick="if(WholesaleModule._orderStep===1 && !WholesaleModule._orderDraft.customerId){App.showToast('Select Customer','Choose a verified active customer.','warning');return;} WholesaleModule._orderStep++; WholesaleModule.renderOrderWizard(document.getElementById('mainContent'));">Next &rarr;</button>` : `
          <button type="button" class="btn btn-secondary" onclick="WholesaleModule.saveOrder('Draft')">Save Draft</button>
          <button type="button" class="btn btn-primary" onclick="WholesaleModule.saveOrder('Confirmed')">Confirm Order</button>
        `}
      </div>
    `;
  },

  addWoItem() {
    const code = document.getElementById("woAddItem")?.value;
    const it = (DataStore.get().inventoryItems || []).find(i => i.code === code);
    if (!it) return;
    if (this._orderDraft.items.some(x => x.code === code)) return;
    this._orderDraft.items.push({ code: it.code, name: it.name, batchNo: it.batchNo || "—", expiryDate: it.expiryDate || "—", qty: it.moq || 10, unitPrice: it.wholesalePrice || Math.round(it.unitPrice * 0.9), discount: 5 });
    this.renderOrderWizard(document.getElementById("mainContent"));
  },

  saveOrder(status) {
    const o = this._orderDraft;
    if (!o || o.items.length === 0) { App.showToast("Add Products", "Add at least one product.", "warning"); return; }
    const subtotal = o.items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const discountTotal = o.items.reduce((s, i) => s + i.qty * i.unitPrice * (i.discount / 100), 0);
    const taxTotal = (subtotal - discountTotal) * 0.12;
    const grandTotal = subtotal - discountTotal + taxTotal;
    DataStore.get().wholesaleOrders.unshift(Object.assign({}, o, { status, paymentStatus: "Pending Invoice", subtotal, discountTotal, taxTotal, grandTotal, stockDeducted: false }));
    DataStore.save();
    App.showToast("Wholesale Order Saved", `${o.id} saved as ${status}.`, "success");
    this.openOrderDetail(o.id);
  },

  openOrderDetail(id) {
    this._view = "order-detail";
    this._selectedId = id;
    this.renderOrderDetail(document.getElementById("mainContent"), id);
    if (window.lucide) lucide.createIcons();
  },

  renderOrderDetail(container, id) {
    const o = (DataStore.get().wholesaleOrders || []).find(x => x.id === id);
    if (!container || !o) { this.backToList("orders"); return; }
    const esc = DataStore.escapeHtml;
    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Wholesale Orders", "WholesaleModule.backToList('orders')")}
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700; font-family:'JetBrains Mono',monospace;">${esc(o.id)} ${this.badge(o.status)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">${esc(o.companyName)} &bull; Dispatch: ${esc(o.dispatchWarehouse)}</p>
        </div>
        <div style="display:flex; gap:8px;">
          ${["Draft", "Confirmed"].includes(o.status) ? `<button type="button" class="btn btn-sm btn-primary" onclick="WholesaleModule.dispatchOrder('${esc(o.id)}')">Dispatch Goods &amp; Update Stock</button>` : ""}
          ${o.status === "Dispatched" ? `<button type="button" class="btn btn-sm btn-primary" onclick="WholesaleModule.completeOrder('${esc(o.id)}')">Mark Delivered &amp; Completed</button>` : ""}
        </div>
      </div>
      <div class="proc-section-card">
        <table class="proc-table">
          <thead><tr><th>Product</th><th>Batch No</th><th>Expiry</th><th>Qty</th><th>Wholesale Price</th><th>Discount %</th><th>Total</th></tr></thead>
          <tbody>
            ${(o.items || []).map(it => `<tr><td style="font-weight:600;">${esc(it.name)}</td><td style="font-family:'JetBrains Mono',monospace;">${esc(it.batchNo)}</td><td>${esc(it.expiryDate)}</td><td>${it.qty}</td><td>${DataStore.formatCurrency(it.unitPrice)}</td><td>${it.discount}%</td><td style="font-weight:600;">${DataStore.formatCurrency(it.qty * it.unitPrice * (1 - it.discount / 100))}</td></tr>`).join("")}
          </tbody>
        </table>
        <div style="padding:14px 18px;"><div class="proc-totals-box"><div class="proc-totals-row grand"><span>Grand Total</span><span>${DataStore.formatCurrency(o.grandTotal)}</span></div></div></div>
      </div>
    `;
  },

  dispatchOrder(id) {
    const d = DataStore.get();
    const o = (d.wholesaleOrders || []).find(x => x.id === id);
    if (!o || o.stockDeducted) return;
    o.status = "Dispatched";
    o.paymentStatus = "Invoiced";
    o.stockDeducted = true;
    (o.items || []).forEach(it => {
      const inv = (d.inventoryItems || []).find(i => i.code === it.code);
      if (inv) inv.currentStock = Math.max(0, Number(inv.currentStock) - Number(it.qty));
      DataStore.recordStockMovement({
        refKey: `WS-DISP-${o.id}-${it.code}`,
        itemCode: it.code, itemName: it.name, batchNo: it.batchNo,
        movementType: "Wholesale Dispatch", source: o.dispatchWarehouse, destination: o.companyName,
        qtyIn: 0, qtyOut: it.qty, closingBalance: inv ? inv.currentStock : 0, refNo: o.id, notes: "Wholesale dispatch completed."
      });
    });
    DataStore.save();
    App.showToast("Dispatched", `${o.id} dispatched and logged in Stock History.`, "success");
    this.renderOrderDetail(document.getElementById("mainContent"), id);
  },

  completeOrder(id) {
    const o = (DataStore.get().wholesaleOrders || []).find(x => x.id === id);
    if (!o) return;
    o.status = "Completed";
    DataStore.save();
    App.showToast("Order Completed", `${o.id} marked completed.`, "success");
    this.renderOrderDetail(document.getElementById("mainContent"), id);
  },

  // =========================================================================
  // TAB 3 — WHOLESALE PRICING
  // =========================================================================
  renderPricingTab() {
    const esc = DataStore.escapeHtml;
    const list = DataStore.get().wholesalePricing || [];
    return `
      <div class="proc-section-card">
        <div style="padding:9px 18px; background:#F9FAFB; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Wholesale prices never apply to retail patient sales.
        </div>
        <table class="proc-table">
          <thead><tr><th>Code</th><th>Product Name</th><th>Wholesale Price</th><th>MOQ</th><th>Bulk Discount %</th><th>Effective Date</th><th>Status</th></tr></thead>
          <tbody>
            ${list.map(p => `
              <tr>
                <td style="font-family:'JetBrains Mono',monospace;">${esc(p.code)}</td>
                <td style="font-weight:600;">${esc(p.name)}</td>
                <td style="font-weight:600;">${DataStore.formatCurrency(p.wholesalePrice)}</td>
                <td>${p.moq}</td>
                <td>${p.bulkDiscountPct}%</td>
                <td>${esc(p.effectiveDate)}</td>
                <td>${this.badge(p.status)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  // =========================================================================
  // TAB 4 — WHOLESALE REPORTS
  // =========================================================================
  renderReportsTab() {
    const esc = DataStore.escapeHtml;
    const d = DataStore.get();
    const r = this._reportType;
    const tabs = [["fda", "FDA Transaction Report"], ["customer", "Customer-wise Sales"], ["batch", "Batch Distribution"], ["licence", "Licence Expiry"]];
    let tableHtml = "";
    if (r === "licence") {
      tableHtml = `<table class="proc-table"><thead><tr><th>Customer</th><th>FDA Licence</th><th>Expiry Date</th><th>Status</th></tr></thead><tbody>${(d.wholesaleCustomers || []).map(c => `<tr><td style="font-weight:600;">${esc(c.companyName)}</td><td style="font-family:'JetBrains Mono',monospace;">${esc(c.fdaLicenceNo)}</td><td>${esc(c.licenceExpiry)}</td><td>${this.badge(c.status)}</td></tr>`).join("")}</tbody></table>`;
    } else if (r === "customer") {
      tableHtml = `<table class="proc-table"><thead><tr><th>Customer</th><th>Order Count</th><th>Total Value</th></tr></thead><tbody>${(d.wholesaleCustomers || []).map(c => {
        const ords = (d.wholesaleOrders || []).filter(o => o.customerId === c.id);
        const tot = ords.reduce((s, o) => s + Number(o.grandTotal || 0), 0);
        return `<tr><td style="font-weight:600;">${esc(c.companyName)}</td><td>${ords.length}</td><td style="font-weight:600;">${DataStore.formatCurrency(tot)}</td></tr>`;
      }).join("")}</tbody></table>`;
    } else {
      tableHtml = `<table class="proc-table"><thead><tr><th>Order No</th><th>Customer</th><th>Product</th><th>Batch</th><th>Expiry</th><th>Qty</th><th>Date</th><th>Status</th></tr></thead><tbody>${(d.wholesaleOrders || []).flatMap(o => (o.items || []).map(it => `<tr><td style="font-family:'JetBrains Mono',monospace;">${esc(o.id)}</td><td>${esc(o.companyName)}</td><td style="font-weight:600;">${esc(it.name)}</td><td style="font-family:'JetBrains Mono',monospace;">${esc(it.batchNo)}</td><td>${esc(it.expiryDate)}</td><td>${it.qty}</td><td>${esc(o.orderDate)}</td><td>${this.badge(o.status)}</td></tr>`)).join("")}</tbody></table>`;
    }
    return `
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div class="proc-sub-tabs">
            ${tabs.map(([id, lbl]) => `<button type="button" class="proc-sub-tab ${r === id ? "active" : ""}" onclick="WholesaleModule._reportType='${id}'; document.getElementById('wholesaleTabBody').innerHTML=WholesaleModule.renderReportsTab();">${lbl}</button>`).join("")}
          </div>
        </div>
        <div class="proc-table-wrap">${tableHtml}</div>
      </div>
    `;
  },

  exportReportCsv() {
    const rows = (DataStore.get().wholesaleOrders || []).flatMap(o => (o.items || []).map(it => [o.id, o.companyName, it.name, it.batchNo, it.expiryDate, it.qty, o.orderDate, o.status]));
    DataStore.exportCsv("medora_wholesale_report.csv", ["Order No", "Customer", "Product", "Batch", "Expiry", "Qty", "Date", "Status"], rows);
    App.showToast("Exported", "Wholesale report CSV downloaded.", "success");
  }
};

window.WholesaleModule = WholesaleModule;
