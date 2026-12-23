/**
 * DASHBOARD.JS — PROCU-P1-002: PROCUREMENT & SUPPLY CHAIN OFFICER DASHBOARD
 * Shows activities requiring attention today across connected hospital stores.
 * 6 clickable KPI cards (Dashboard only). No bar graphs. No duplicate cards.
 */

const Dashboard = {
  _alertTab: "low-stock", // low-stock | expiry | cold-chain
  _expiryFilter: "all",   // all | 30 | 60 | 90 | expired

  setAlertTab(tab) {
    this._alertTab = tab;
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
    if (window.lucide) lucide.createIcons();
  },

  setExpiryFilter(filter) {
    this._expiryFilter = filter;
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
    if (window.lucide) lucide.createIcons();
  },

  focusAlerts(tab) {
    this._alertTab = tab;
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
    if (window.lucide) lucide.createIcons();
    const el = document.getElementById("dashboardInventoryAlerts");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  },

  statusBadge(status) {
    const s = String(status || "").toLowerCase();
    let cls = "proc-badge-gray";
    if (s.includes("approved") || s.includes("completed") || s.includes("fully received") || s.includes("matched")) cls = "proc-badge-green";
    else if (s.includes("pending") || s.includes("changes") || s.includes("partial") || s.includes("investigation") || s.includes("quarantine")) cls = "proc-badge-amber";
    else if (s.includes("reject") || s.includes("cancel") || s.includes("expired") || s.includes("mismatch") || s.includes("damaged")) cls = "proc-badge-red";
    else if (s.includes("sent") || s.includes("converted")) cls = "proc-badge-blue";
    return `<span class="proc-badge ${cls}">${DataStore.escapeHtml(status)}</span>`;
  },

  render(container) {
    if (!container) return;
    const user = (window.Auth && Auth.getCurrentUser()) || {};
    const d = DataStore.get();
    const counts = DataStore.getDashboardCounts();
    const esc = DataStore.escapeHtml;
    const fmt = (n) => DataStore.formatCurrency(n);
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
    const firstName = String(user.name || "Officer").split(" ")[0];

    const pendingPRs = (d.purchaseRequests || []).filter(r =>
      ["Pending Approval", "Pending Higher Approval", "Changes Requested", "Pending Tender Review"].includes(r.status)
    );
    const recentPOs = (d.purchaseOrders || []).slice(0, 6);
    const pendingApprovals = [
      ...(d.purchaseRequests || []).filter(r => ["Pending Approval", "Pending Higher Approval"].includes(r.status)).map(r => ({
        ref: r.id,
        type: r.status === "Pending Higher Approval" ? "High-Value Purchase Review" : "Purchase Request Approval",
        desc: `${r.department} — ${r.items.length} item(s)`,
        amount: r.estimatedAmount,
        status: r.status,
        location: r.deliveryLocation,
        onView: `ProcurementModule.openPrDetail('${esc(r.id)}')`
      })),
      ...(d.tenderReviews || []).filter(t => t.status === "Pending Review").map(t => ({
        ref: t.id,
        type: "Tender Committee Review",
        desc: t.description,
        amount: t.estimatedAmount,
        status: t.status,
        location: "Medora Hospital",
        onView: `ProcurementModule.openTenderDetail('${esc(t.id)}')`
      })),
      ...(d.purchaseOrders || []).filter(p => p.status === "Pending Approval").map(p => ({
        ref: p.id,
        type: "Purchase Order Approval",
        desc: `${p.supplierName}`,
        amount: p.grandTotal,
        status: p.status,
        location: p.deliveryLocation,
        onView: `ProcurementModule.openPoDetail('${esc(p.id)}')`
      }))
    ];

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
        <div>
          <h1 style="font-size:21px; font-weight:700; color:#111827; letter-spacing:-0.015em;">${greeting}, ${esc(firstName)}</h1>
          <p style="font-size:12.5px; color:#6B7280; margin-top:2px;">
            Procurement activities requiring attention today across connected stores &bull; Medora Hospital
          </p>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="ProcurementModule.openCreatePo()">
            <i data-lucide="file-plus" style="width:13px; height:13px;"></i> Create PO
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="ProcurementModule.openNewPr()">
            <i data-lucide="plus" style="width:13px; height:13px;"></i> New Purchase Request
          </button>
        </div>
      </div>

      <!-- 1. SIX CLICKABLE KPI CARDS (Dashboard Only — No Bar Graphs) -->
      <div class="proc-kpi-grid-6">
        <div class="proc-kpi-card clickable" onclick="Navigation.navigateTo('procurement', { tab: 'requests', filterStatus: 'Pending' })">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Pending Purchase Requests</span>
            <span class="proc-kpi-icon"><i data-lucide="clipboard-list"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.pendingPRs}</div>
          <div class="proc-kpi-sub">Click to review pending requests</div>
        </div>

        <div class="proc-kpi-card clickable" onclick="Navigation.navigateTo('procurement', { tab: 'orders' })">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Open Purchase Orders</span>
            <span class="proc-kpi-icon"><i data-lucide="shopping-bag"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.openPOs}</div>
          <div class="proc-kpi-sub">Click to view active orders</div>
        </div>

        <div class="proc-kpi-card clickable" onclick="Dashboard.focusAlerts('low-stock')">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Low Stock Alerts</span>
            <span class="proc-kpi-icon"><i data-lucide="package-minus"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.lowStock}</div>
          <div class="proc-kpi-sub">Items below minimum quantity</div>
        </div>

        <div class="proc-kpi-card clickable" onclick="Dashboard.focusAlerts('expiry')">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Expiry Alerts</span>
            <span class="proc-kpi-icon"><i data-lucide="calendar-clock"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.expiryAlerts}</div>
          <div class="proc-kpi-sub">Expiring within 90 days or expired</div>
        </div>

        <div class="proc-kpi-card clickable" onclick="Dashboard.focusAlerts('cold-chain')">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Cold Chain Alerts</span>
            <span class="proc-kpi-icon"><i data-lucide="thermometer-snowflake"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.coldChain}</div>
          <div class="proc-kpi-sub">Quarantined pending review</div>
        </div>

        <div class="proc-kpi-card clickable" onclick="Navigation.navigateTo('procurement', { tab: 'tenders' })">
          <div class="proc-kpi-top">
            <span class="proc-kpi-label">Pending Tender Reviews</span>
            <span class="proc-kpi-icon"><i data-lucide="scale"></i></span>
          </div>
          <div class="proc-kpi-value">${counts.pendingTenders}</div>
          <div class="proc-kpi-sub">Click to open committee reviews</div>
        </div>
      </div>

      <!-- 2. PENDING PURCHASE REQUESTS -->
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div>
            <div class="proc-section-title"><i data-lucide="clipboard-list" style="width:16px; height:16px;"></i> Pending Purchase Requests</div>
            <div class="proc-section-sub">Requests waiting for review, higher approval, or tender committee action.</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('procurement', { tab: 'requests' })">View All</button>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Requesting Department</th>
                <th>Requested By</th>
                <th>Request Date</th>
                <th>Estimated Amount</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${pendingPRs.length === 0 ? `<tr><td colspan="8" style="text-align:center; padding:22px; color:#6B7280;">No pending purchase requests right now.</td></tr>` : pendingPRs.map(r => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(r.id)}</td>
                  <td>${esc(r.department)}</td>
                  <td>${esc(r.requestedBy)}</td>
                  <td>${esc(r.requestDate)}</td>
                  <td style="font-weight:600;">${fmt(r.estimatedAmount)}</td>
                  <td><span class="proc-badge ${r.priority === "High" ? "proc-badge-red" : "proc-badge-gray"}">${esc(r.priority)}</span></td>
                  <td>${this.statusBadge(r.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPrDetail('${esc(r.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 3. RECENT PURCHASE ORDERS -->
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div>
            <div class="proc-section-title"><i data-lucide="shopping-bag" style="width:16px; height:16px;"></i> Recent Purchase Orders</div>
            <div class="proc-section-sub">Latest supplier orders and delivery progress.</div>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('procurement', { tab: 'orders' })">View All</button>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Order Date</th>
                <th>Expected Delivery</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${recentPOs.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:22px; color:#6B7280;">No purchase orders found.</td></tr>` : recentPOs.map(p => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(p.id)}</td>
                  <td>${esc(p.supplierName)}</td>
                  <td>${esc(p.orderDate)}</td>
                  <td>${esc(p.expectedDelivery)}</td>
                  <td style="font-weight:600;">${fmt(p.grandTotal)}</td>
                  <td>${this.statusBadge(p.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="ProcurementModule.openPoDetail('${esc(p.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- 4. INVENTORY ALERTS (Internal Tabs) -->
      <div class="proc-section-card" id="dashboardInventoryAlerts">
        <div class="proc-section-header">
          <div>
            <div class="proc-section-title"><i data-lucide="alert-triangle" style="width:16px; height:16px;"></i> Inventory Alerts</div>
            <div class="proc-section-sub">Low stock, expiring batches, and temperature excursions requiring action.</div>
          </div>
          <div class="proc-sub-tabs">
            <button type="button" class="proc-sub-tab ${this._alertTab === "low-stock" ? "active" : ""}" onclick="Dashboard.setAlertTab('low-stock')">Low Stock (${counts.lowStock})</button>
            <button type="button" class="proc-sub-tab ${this._alertTab === "expiry" ? "active" : ""}" onclick="Dashboard.setAlertTab('expiry')">Expiring Soon (${counts.expiryAlerts})</button>
            <button type="button" class="proc-sub-tab ${this._alertTab === "cold-chain" ? "active" : ""}" onclick="Dashboard.setAlertTab('cold-chain')">Cold Chain (${counts.coldChain})</button>
            <button type="button" class="proc-sub-tab ${this._alertTab === "verification" ? "active" : ""}" onclick="Dashboard.setAlertTab('verification')">Verification (${(d.verificationRecords || []).filter(v => v.status !== "Verified").length})</button>
          </div>
        </div>
        ${this.renderInventoryAlertContent()}
      </div>

      <!-- 5. PENDING APPROVALS -->
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div>
            <div class="proc-section-title"><i data-lucide="check-circle-2" style="width:16px; height:16px;"></i> Pending Approvals</div>
            <div class="proc-section-sub">Purchase approvals, high-value reviews, and tender committee reviews across authorized stores.</div>
          </div>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Approval Type</th>
                <th>Description</th>
                <th>Location</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${pendingApprovals.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:22px; color:#6B7280;">All caught up — no pending approvals.</td></tr>` : pendingApprovals.map(a => `
                <tr>
                  <td style="font-weight:600; font-family:'JetBrains Mono',monospace;">${esc(a.ref)}</td>
                  <td>${esc(a.type)}</td>
                  <td>${esc(a.desc)}</td>
                  <td>${esc(a.location)}</td>
                  <td style="font-weight:600;">${fmt(a.amount)}</td>
                  <td>${this.statusBadge(a.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="${a.onView}">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderInventoryAlertContent() {
    const esc = DataStore.escapeHtml;
    if (this._alertTab === "expiry") {
      const f = this._expiryFilter;
      const batches = DataStore.getExpiryBatches(f);
      return `
        <div class="proc-filter-bar">
          <span style="font-size:12px; font-weight:600; color:#4B5563;">Expiry Filter:</span>
          <button type="button" class="proc-chip ${f === "all" ? "active" : ""}" onclick="Dashboard.setExpiryFilter('all')">All</button>
          <button type="button" class="proc-chip ${f === "30" ? "active" : ""}" onclick="Dashboard.setExpiryFilter('30')">Within 30 days</button>
          <button type="button" class="proc-chip ${f === "60" ? "active" : ""}" onclick="Dashboard.setExpiryFilter('60')">31–60 days</button>
          <button type="button" class="proc-chip ${f === "90" ? "active" : ""}" onclick="Dashboard.setExpiryFilter('90')">61–90 days</button>
          <button type="button" class="proc-chip ${f === "expired" ? "active" : ""}" onclick="Dashboard.setExpiryFilter('expired')">Already Expired</button>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Batch Number</th>
                <th>Available Quantity</th>
                <th>Expiry Date</th>
                <th>Remaining Days</th>
              </tr>
            </thead>
            <tbody>
              ${batches.length === 0 ? `<tr><td colspan="5" style="text-align:center; padding:22px; color:#6B7280;">No batches match this expiry filter.</td></tr>` : batches.map(b => `
                <tr>
                  <td style="font-weight:600;">${esc(b.itemName)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(b.batchNo)}</td>
                  <td>${b.qty}</td>
                  <td>${esc(b.expiryDate)}</td>
                  <td>
                    ${b.remainingDays < 0
                      ? `<span class="proc-badge proc-badge-red">Expired (${Math.abs(b.remainingDays)}d ago)</span>`
                      : `<span class="proc-badge ${b.remainingDays <= 30 ? "proc-badge-amber" : "proc-badge-gray"}">${b.remainingDays} days</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (this._alertTab === "verification") {
      const alerts = (DataStore.get().verificationRecords || []).filter(v => v.status !== "Verified");
      const hasFail = alerts.some(v => v.status === "Failed Verification");
      return `
        ${hasFail ? `<div style="padding:10px 18px; background:#FEF2F2; border-bottom:1px solid #FECACA; font-size:12px; color:#991B1B; font-weight:600;">Urgent Warning: Failed medicine authentication / suspected counterfeit incident detected. Stock is locked pending compliance review.</div>` : ""}
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Medicine</th><th>Batch</th><th>Supplier</th><th>Qty</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${alerts.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:22px; color:#6B7280;">No pending or failed medicine verifications.</td></tr>` : alerts.map(v => `
                <tr>
                  <td style="font-weight:600;">${esc(v.medicineName)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(v.batchNo)}</td>
                  <td>${esc(v.supplier)}</td>
                  <td>${v.receivedQty}</td>
                  <td>${this.statusBadge(v.status)}</td>
                  <td><button type="button" class="btn btn-sm ${v.status === "Failed Verification" ? "btn-danger" : "btn-primary"}" onclick="${v.status === "Failed Verification" ? `VerificationModule.openIncidentModal('${esc(v.id)}')` : `VerificationModule.openVerifyPage('${esc(v.id)}')`}">${v.status === "Failed Verification" ? "View Incident" : "Verify Now"}</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    if (this._alertTab === "cold-chain") {
      const alerts = DataStore.get().coldChainAlerts || [];
      return `
        <div style="padding:10px 18px; background:#FFFBEB; border-bottom:1px solid #FDE68A; font-size:12px; color:#92400E;">
          Affected cold chain stock stays quarantined and is never released automatically until reviewed and cleared.
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Storage Location</th>
                <th>Required Range</th>
                <th>Recorded Temp</th>
                <th>Alert Time</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${alerts.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:22px; color:#6B7280;">No active cold chain alerts.</td></tr>` : alerts.map(c => `
                <tr>
                  <td style="font-weight:600;">${esc(c.itemName)}</td>
                  <td>${esc(c.storageLocation)}</td>
                  <td>${esc(c.requiredTempRange)}</td>
                  <td style="font-weight:700; color:#DC2626;">${esc(c.recordedTemp)}</td>
                  <td>${esc(c.alertTime)}</td>
                  <td>${this.statusBadge(c.status)}</td>
                  <td><button type="button" class="btn btn-sm btn-secondary" onclick="Dashboard.viewColdChainDetail('${esc(c.id)}')">View Details</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    // Default: Low Stock
    const items = DataStore.getLowStockItems();
    return `
      <div class="proc-table-wrap">
        <table class="proc-table">
          <thead>
            <tr>
              <th>Item Name</th>
              <th>Available Quantity</th>
              <th>Minimum Quantity</th>
              <th>Required Quantity</th>
              <th>Location</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${items.length === 0 ? `<tr><td colspan="6" style="text-align:center; padding:22px; color:#6B7280;">All items are above minimum stock levels.</td></tr>` : items.map(it => {
              const required = Math.max(0, Number(it.minQty) - Number(it.currentStock));
              return `
                <tr>
                  <td>
                    <div style="font-weight:600;">${esc(it.name)}</div>
                    <div style="font-size:11px; color:#6B7280;">${esc(it.code)} &bull; ${esc(it.forecastNote || "")}</div>
                  </td>
                  <td style="font-weight:600; color:#DC2626;">${it.currentStock} ${esc(it.unit)}</td>
                  <td>${it.minQty} ${esc(it.unit)}</td>
                  <td style="font-weight:600;">${required} ${esc(it.unit)}</td>
                  <td>${esc(it.location)}</td>
                  <td>
                    <button type="button" class="btn btn-sm btn-primary" onclick="ProcurementModule.openNewPr('${esc(it.code)}')">
                      Create Request
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  viewColdChainDetail(id) {
    const c = (DataStore.get().coldChainAlerts || []).find(item => item.id === id);
    if (!c) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Cold Chain Alert — ${c.id}`,
      `
        <div class="proc-auth-alert warning" style="margin-bottom:12px;">
          <i data-lucide="alert-triangle"></i>
          <span>Stock from batch <strong>${esc(c.batchNo)}</strong> (${c.quarantinedQty} units) is quarantined and will not be released automatically.</span>
        </div>
        <div class="proc-detail-row"><span>Item Name</span><span>${esc(c.itemName)}</span></div>
        <div class="proc-detail-row"><span>Storage Location</span><span>${esc(c.storageLocation)}</span></div>
        <div class="proc-detail-row"><span>Required Range</span><span>${esc(c.requiredTempRange)}</span></div>
        <div class="proc-detail-row"><span>Recorded Temp</span><span style="color:#DC2626; font-weight:700;">${esc(c.recordedTemp)}</span></div>
        <div class="proc-detail-row"><span>Alert Time</span><span>${esc(c.alertTime)}</span></div>
        <div class="proc-detail-row"><span>Status</span><span>${esc(c.status)}</span></div>
        <div style="margin-top:12px; font-size:12.5px; color:#4B5563; background:#F9FAFB; padding:10px 12px; border-radius:6px; border:1px solid #E5E7EB;">
          <strong>Notes:</strong> ${esc(c.notes)}
        </div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  }
};

window.Dashboard = Dashboard;
