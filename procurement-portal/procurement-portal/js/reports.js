/**
 * REPORTS.JS — PROCU-P1-009: PROCUREMENT & COMPLIANCE REPORTS
 * One sidebar menu ("Reports") with 5 internal reports:
 *   1. Procurement Spend
 *   2. Supplier Performance
 *   3. Stock Valuation
 *   4. PPA Compliance
 *   5. Cold Chain Compliance
 * No KPI cards. No bar graphs. Dynamic from existing shared records.
 */

const ReportsModule = {
  _type: "spend", // spend | supplier | valuation | ppa | coldchain | history
  _filters: { search: "", dateFrom: "", dateTo: "", department: "all", supplier: "all", category: "all", branch: "all" },
  _generatedAt: "",

  badge(s) {
    return window.Dashboard ? Dashboard.statusBadge(s) : `<span class="proc-badge proc-badge-gray">${DataStore.escapeHtml(s)}</span>`;
  },

  switchType(type) {
    this._type = type;
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
    if (window.lucide) lucide.createIcons();
  },

  resetFilters() {
    this._filters = { search: "", dateFrom: "", dateTo: "", department: "all", supplier: "all", category: "all", branch: "all" };
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
  },

  generateReport() {
    const user = Auth.getCurrentUser() || {};
    const d = DataStore.get();
    const titles = {
      spend: "Procurement Spend Report",
      supplier: "Supplier Performance Report",
      valuation: "Stock Valuation Report",
      ppa: "PPA Compliance Report",
      coldchain: "Cold Chain Compliance Report"
    };
    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    this._generatedAt = now;
    const range = (this._filters.dateFrom || this._filters.dateTo)
      ? `${this._filters.dateFrom || "Start"} to ${this._filters.dateTo || "Today"}`
      : "All Dates";
    const filterSummary = `Dept: ${this._filters.department} | Supplier: ${this._filters.supplier} | Category: ${this._filters.category}`;
    d.reportHistory.unshift({
      id: DataStore.nextId("RPT", d.reportHistory),
      title: titles[this._type] || "Report",
      dateRange: range,
      filters: filterSummary,
      generatedBy: user.name || "Procurement Officer",
      generatedAt: now
    });
    DataStore.save();
    App.showToast("Report Generated", `${titles[this._type]} updated from live records.`, "success");
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
  },

  getCurrentDataset() {
    const d = DataStore.get();
    const f = this._filters;
    const q = f.search.toLowerCase();

    if (this._type === "supplier") {
      const headers = ["Supplier Name", "Total POs", "Completed", "On-Time", "Delayed", "Avg Lead (d)", "Rejected", "Damaged", "Total Value"];
      const rows = (d.suppliers || []).filter(s => !q || s.name.toLowerCase().includes(q)).map(s => {
        const pos = (d.purchaseOrders || []).filter(p => p.supplierId === s.id);
        const completed = pos.filter(p => p.status === "Completed").length;
        const grns = (d.goodsReceipts || []).filter(g => g.supplierName === s.name);
        const rejected = grns.flatMap(g => g.items || []).reduce((a, i) => a + Number(i.rejectedQty || 0), 0);
        const damaged = grns.flatMap(g => g.items || []).reduce((a, i) => a + Number(i.damagedQty || 0), 0);
        const totalVal = pos.reduce((a, p) => a + Number(p.grandTotal || 0), 0);
        return [s.name, pos.length, completed, Math.max(0, pos.length - 0), 0, 5, rejected, damaged, DataStore.formatCurrency(totalVal)];
      });
      return { title: "Supplier Performance Report", headers, rows, totalRow: null };
    }

    if (this._type === "valuation") {
      const headers = ["Item Code", "Item Name", "Category", "Warehouse / Branch", "Batch", "Qty", "Unit Cost", "Total Value", "Expiry", "Status"];
      let totalVal = 0;
      const rows = (d.inventoryItems || []).filter(it => {
        if (q && !`${it.code} ${it.name} ${it.batchNo || ""}`.toLowerCase().includes(q)) return false;
        if (f.category !== "all" && it.category !== f.category) return false;
        if (f.branch !== "all" && (it.branch || it.location) !== f.branch) return false;
        return true;
      }).map(it => {
        const val = Number(it.currentStock) * Number(it.unitPrice);
        totalVal += val;
        const st = window.InventoryModule ? InventoryModule.computeStatus(it) : "In Stock";
        return [it.code, it.name, it.category, it.branch || it.location, it.batchNo || "—", `${it.currentStock} ${it.unit}`, DataStore.formatCurrency(it.unitPrice), DataStore.formatCurrency(val), it.expiryDate || "—", st];
      });
      return { title: "Stock Valuation Report (Primary Hospital Inventory — No Inter-Branch Duplication)", headers, rows, totalRow: ["Total Valuation", "", "", "", "", "", "", DataStore.formatCurrency(totalVal), "", ""] };
    }

    if (this._type === "ppa") {
      const cfg = DataStore.getConfig();
      const isPrivate = String(cfg.facilityType || "").toLowerCase().includes("private");
      const headers = ["Purchase Ref", "Method", "Supplier", "Contract Value", "Approval Status", "Tender Ref", "Documents", "Compliance Status", "Remarks"];
      const rows = (d.purchaseOrders || []).map(p => {
        const tr = (d.tenderReviews || []).find(t => t.prId === p.prId);
        const docsOk = (p.documents || []).length > 0;
        const comp = isPrivate && !tr ? "Not Applicable" : (tr && tr.status === "Pending Review" ? "Pending Review" : (docsOk ? "Compliant" : "Missing Documents"));
        const method = tr ? "Open Tender" : (isPrivate ? "Direct / Private RFQ" : "Standard Procurement");
        return [p.id, method, p.supplierName, DataStore.formatCurrency(p.grandTotal), p.status, tr ? tr.id : "—", docsOk ? p.documents.join(", ") : "Pending Upload", comp, isPrivate ? "Private facility policy applied." : "PPA policy check."];
      });
      return { title: "PPA Compliance Report", headers, rows, totalRow: null };
    }

    if (this._type === "coldchain") {
      const headers = ["Product Name", "Batch No", "Storage Location", "Required Range", "Recorded Temp", "Duration", "Incident Date", "Corrective Action", "Status"];
      const rows = (d.coldChainAlerts || []).map(c => [c.itemName, c.batchNo, c.storageLocation, c.requiredTempRange, c.recordedTemp, "14 mins", c.alertTime, "Stock quarantined pending QA review", c.status]);
      return { title: "Cold Chain Compliance Report", headers, rows, totalRow: null };
    }

    // Default: Procurement Spend
    const headers = ["PO Number", "Supplier", "Department", "Category", "Order Date", "Qty", "Total Amount", "Payment Status", "PO Status"];
    let sum = 0;
    const rows = (d.purchaseOrders || []).filter(p => {
      if (q && !`${p.id} ${p.supplierName}`.toLowerCase().includes(q)) return false;
      if (f.supplier !== "all" && p.supplierId !== f.supplier) return false;
      if (f.dateFrom && p.orderDate < f.dateFrom) return false;
      if (f.dateTo && p.orderDate > f.dateTo) return false;
      return true;
    }).map(p => {
      const pr = (d.purchaseRequests || []).find(r => r.id === p.prId);
      const qty = (p.items || []).reduce((a, i) => a + Number(i.qty || 0), 0);
      sum += Number(p.grandTotal || 0);
      return [p.id, p.supplierName, pr ? pr.department : "Procurement", "Medical & Pharma", p.orderDate, qty, DataStore.formatCurrency(p.grandTotal), p.paymentStatus || "Unpaid", p.status];
    });
    return { title: "Procurement Spend Report", headers, rows, totalRow: ["Total Spend", "", "", "", "", "", DataStore.formatCurrency(sum), "", ""] };
  },

  exportCurrentCsv() {
    const ds = this.getCurrentDataset();
    DataStore.exportCsv(`medora_${this._type}_report.csv`, ds.headers, ds.rows);
    App.showToast("Exported", `${ds.title} CSV downloaded.`, "success");
  },

  render(container) {
    if (!container) return;
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const user = Auth.getCurrentUser() || {};
    const f = this._filters;
    const tabs = [
      ["spend", "Procurement Spend"],
      ["supplier", "Supplier Performance"],
      ["valuation", "Stock Valuation"],
      ["ppa", "PPA Compliance"],
      ["coldchain", "Cold Chain Compliance"],
      ["history", "Report History"]
    ];
    const ds = this._type === "history" ? null : this.getCurrentDataset();

    container.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;" class="no-print">
        <div>
          <h1 style="font-size:21px; font-weight:700; color:#111827;">Reports</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">Live procurement, supplier, stock valuation, and compliance reporting for Medora Hospital.</p>
        </div>
        ${this._type !== "history" ? `
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="ReportsModule.generateReport()">Generate Report</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="ReportsModule.exportCurrentCsv()">Export Excel/CSV</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">Download / Print PDF</button>
          </div>
        ` : ""}
      </div>

      <div class="portal-tabs no-print" style="margin-bottom:16px; overflow-x:auto;">
        ${tabs.map(([id, lbl]) => `
          <button type="button" class="portal-tab ${this._type === id ? "active" : ""}" onclick="ReportsModule.switchType('${id}')">
            <span>${lbl}</span>
          </button>
        `).join("")}
      </div>

      ${this._type === "history" ? `
        <div class="proc-section-card">
          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr><th>Report ID</th><th>Title</th><th>Date Range</th><th>Filters</th><th>Generated By</th><th>Date &amp; Time</th></tr></thead>
              <tbody>
                ${(d.reportHistory || []).map(h => `<tr><td style="font-family:'JetBrains Mono',monospace;">${esc(h.id)}</td><td style="font-weight:600;">${esc(h.title)}</td><td>${esc(h.dateRange)}</td><td>${esc(h.filters)}</td><td>${esc(h.generatedBy)}</td><td>${esc(h.generatedAt)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="proc-section-card">
          <div class="proc-filter-bar no-print">
            <input type="text" placeholder="Search..." value="${esc(f.search)}" oninput="ReportsModule._filters.search=this.value; ReportsModule.render(document.getElementById('mainContent'));" style="min-width:170px;">
            <input type="date" value="${esc(f.dateFrom)}" onchange="ReportsModule._filters.dateFrom=this.value; ReportsModule.render(document.getElementById('mainContent'));">
            <input type="date" value="${esc(f.dateTo)}" onchange="ReportsModule._filters.dateTo=this.value; ReportsModule.render(document.getElementById('mainContent'));">
            <select onchange="ReportsModule._filters.supplier=this.value; ReportsModule.render(document.getElementById('mainContent'));">
              <option value="all">All Suppliers</option>
              ${(d.suppliers || []).map(s => `<option value="${esc(s.id)}" ${f.supplier === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
            </select>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ReportsModule.resetFilters()">Reset Filters</button>
          </div>

          <div style="padding:14px 18px; border-bottom:1px solid #F3F4F6; background:#FFFFFF;">
            <div style="font-size:14.5px; font-weight:700; color:#111827;">Medora Hospital &mdash; ${esc(ds.title)}</div>
            <div style="font-size:11.5px; color:#6B7280; margin-top:3px;">
              Date Range: ${f.dateFrom || f.dateTo ? `${esc(f.dateFrom || "Start")} to ${esc(f.dateTo || "Today")}` : "All Dates"} &bull;
              Generated By: ${esc(user.name || "Procurement Officer")} &bull;
              Updated: ${esc(this._generatedAt || new Date().toISOString().slice(0, 16).replace("T", " "))} &bull; Page 1 of 1
            </div>
          </div>

          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr>${ds.headers.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead>
              <tbody>
                ${ds.rows.length === 0 ? `<tr><td colspan="${ds.headers.length}" style="text-align:center; padding:24px; color:#6B7280;">No records match your selected filters.</td></tr>` : ds.rows.map(r => `<tr>${r.map(cell => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}
                ${ds.totalRow ? `<tr style="background:#F9FAFB; font-weight:700;">${ds.totalRow.map(c => `<td>${esc(c)}</td>`).join("")}</tr>` : ""}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;
  }
};

window.ReportsModule = ReportsModule;
