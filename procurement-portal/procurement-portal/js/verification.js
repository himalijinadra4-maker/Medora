/**
 * VERIFICATION.JS — PROCU-P1-008: ANTI-COUNTERFEIT MEDICINE VERIFICATION
 * Mounted as an internal tab inside Inventory ("Medicine Verification").
 * Simulated manufacturer registry responses (demo mode — never claims live verification).
 * Raw scratch-card PINs are NEVER stored or logged.
 */

const VerificationModule = {
  _filterTab: "Pending Verification", // Pending Verification | Verified | Failed Verification | History
  _filters: { search: "", manufacturer: "all", supplier: "all" },
  _activeId: null,
  _step: 1,
  _simResult: null, // null | verified | pending | failed
  _scanned: { gtin: "", batchNo: "", serialNo: "", expiryDate: "", manufacturer: "", method: "GS1 / Barcode Scan" },

  badge(s) {
    return window.Dashboard ? Dashboard.statusBadge(s) : `<span class="proc-badge proc-badge-gray">${DataStore.escapeHtml(s)}</span>`;
  },

  renderTab() {
    const d = DataStore.get();
    const esc = DataStore.escapeHtml;
    const f = this._filters;
    const recs = d.verificationRecords || [];
    const mfrs = Array.from(new Set(recs.map(r => r.manufacturer)));
    const sups = Array.from(new Set(recs.map(r => r.supplier)));

    const subTabs = ["Pending Verification", "Verified", "Failed Verification", "History"];

    if (this._filterTab === "History") {
      const hist = d.verificationHistory || [];
      return `
        <div class="proc-section-card">
          <div class="proc-section-header">
            <div class="proc-sub-tabs">
              ${subTabs.map(st => `<button type="button" class="proc-sub-tab ${this._filterTab === st ? "active" : ""}" onclick="VerificationModule._filterTab='${st}'; document.getElementById('inventoryTabBody').innerHTML=VerificationModule.renderTab();">${st}</button>`).join("")}
            </div>
            <span class="proc-badge proc-badge-amber">Simulated Registry (Demo)</span>
          </div>
          <div class="proc-table-wrap">
            <table class="proc-table">
              <thead><tr><th>Verification ID</th><th>Medicine Name</th><th>Batch Number</th><th>Method</th><th>Result</th><th>Verified By</th><th>Date &amp; Time</th><th>Registry Ref</th></tr></thead>
              <tbody>
                ${hist.map(h => `<tr><td style="font-family:'JetBrains Mono',monospace;">${esc(h.id)}</td><td style="font-weight:600;">${esc(h.medicineName)}</td><td style="font-family:'JetBrains Mono',monospace;">${esc(h.batchNo)}</td><td>${esc(h.method)}</td><td>${this.badge(h.result)}</td><td>${esc(h.verifiedBy)}</td><td>${esc(h.dateTime)}</td><td style="font-family:'JetBrains Mono',monospace;">${esc(h.registryRef)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const filtered = recs.filter(r => {
      if (r.status !== this._filterTab) return false;
      if (f.manufacturer !== "all" && r.manufacturer !== f.manufacturer) return false;
      if (f.supplier !== "all" && r.supplier !== f.supplier) return false;
      if (f.search && !`${r.medicineName} ${r.batchNo} ${r.manufacturer} ${r.supplier}`.toLowerCase().includes(f.search.toLowerCase())) return false;
      return true;
    });

    return `
      <div class="proc-section-card">
        <div class="proc-section-header">
          <div class="proc-sub-tabs">
            ${subTabs.map(st => `<button type="button" class="proc-sub-tab ${this._filterTab === st ? "active" : ""}" onclick="VerificationModule._filterTab='${st}'; document.getElementById('inventoryTabBody').innerHTML=VerificationModule.renderTab();">${st}</button>`).join("")}
          </div>
          <span class="proc-badge proc-badge-amber">Simulated Registry (Demo)</span>
        </div>
        <div class="proc-filter-bar">
          <input type="text" placeholder="Search medicine, batch..." value="${esc(f.search)}" oninput="VerificationModule._filters.search=this.value; document.getElementById('inventoryTabBody').innerHTML=VerificationModule.renderTab();" style="min-width:190px;">
          <select onchange="VerificationModule._filters.manufacturer=this.value; document.getElementById('inventoryTabBody').innerHTML=VerificationModule.renderTab();">
            <option value="all">All Manufacturers</option>
            ${mfrs.map(m => `<option value="${esc(m)}" ${f.manufacturer === m ? "selected" : ""}>${esc(m)}</option>`).join("")}
          </select>
          <select onchange="VerificationModule._filters.supplier=this.value; document.getElementById('inventoryTabBody').innerHTML=VerificationModule.renderTab();">
            <option value="all">All Suppliers</option>
            ${sups.map(s => `<option value="${esc(s)}" ${f.supplier === s ? "selected" : ""}>${esc(s)}</option>`).join("")}
          </select>
        </div>
        <div class="proc-table-wrap">
          <table class="proc-table">
            <thead><tr><th>Medicine Name</th><th>Batch</th><th>Manufacturer</th><th>Supplier</th><th>Qty</th><th>Received</th><th>Expiry</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${filtered.length === 0 ? `<tr><td colspan="9" style="text-align:center; padding:24px; color:#6B7280;">No records in ${esc(this._filterTab)}.</td></tr>` : filtered.map(r => `
                <tr>
                  <td style="font-weight:600;">${esc(r.medicineName)}</td>
                  <td style="font-family:'JetBrains Mono',monospace;">${esc(r.batchNo)}</td>
                  <td>${esc(r.manufacturer)}</td>
                  <td>${esc(r.supplier)}</td>
                  <td>${r.receivedQty}</td>
                  <td>${esc(r.receivedDate)}</td>
                  <td>${esc(r.expiryDate)}</td>
                  <td>${this.badge(r.status)}</td>
                  <td>
                    ${r.status === "Pending Verification"
                      ? `<button type="button" class="btn btn-sm btn-primary" onclick="VerificationModule.openVerifyPage('${esc(r.id)}')">Verify Medicine</button>`
                      : (r.status === "Failed Verification"
                          ? `<button type="button" class="btn btn-sm btn-danger" onclick="VerificationModule.openIncidentModal('${esc(r.id)}')">View Incident</button>`
                          : `<button type="button" class="btn btn-sm btn-secondary" onclick="VerificationModule.openVerifyPage('${esc(r.id)}')">View</button>`)}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openVerifyPage(id) {
    const r = (DataStore.get().verificationRecords || []).find(x => x.id === id);
    if (!r) return;
    this._activeId = id;
    this._step = r.status === "Verified" ? 4 : 1;
    this._simResult = r.status === "Verified" ? "verified" : (r.status === "Failed Verification" ? "failed" : null);
    this._scanned = { gtin: r.gtin || "", batchNo: r.batchNo, serialNo: r.serialNo || "", expiryDate: r.expiryDate, manufacturer: r.manufacturer, method: "GS1 / Barcode Scan" };
    InventoryModule._tab = "verification";
    InventoryModule._view = "ver-detail";
    if (!window.location.hash.startsWith("#inventory")) window.location.hash = "inventory/verification";
    this.renderVerifyPage(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  renderVerifyPage(container) {
    const r = (DataStore.get().verificationRecords || []).find(x => x.id === this._activeId);
    if (!container || !r) { InventoryModule.backToList("verification"); return; }
    const esc = DataStore.escapeHtml;

    let resultBanner = "";
    if (this._simResult === "verified") {
      resultBanner = `<div class="proc-auth-alert success"><i data-lucide="shield-check"></i><span><strong>VERIFIED (GREEN):</strong> Authenticity confirmed against simulated manufacturer registry. Eligible for release after remaining quality checks.</span></div>`;
    } else if (this._simResult === "pending") {
      resultBanner = `<div class="proc-auth-alert warning"><i data-lucide="clock"></i><span><strong>VERIFICATION PENDING (YELLOW):</strong> Simulated registry unavailable. Affected stock remains on hold — this is NOT classified as counterfeit. You may retry shortly.</span></div>`;
    } else if (this._simResult === "failed") {
      resultBanner = `<div class="proc-auth-alert error"><i data-lucide="shield-alert"></i><span><strong>VERIFICATION FAILED (RED):</strong> Counterfeit/mismatch flag received. Affected stock is locked from dispensing, transfers, and wholesale distribution. Compliance team notified.</span></div>`;
    }

    container.innerHTML = `
      ${Navigation.getBackBarHtml("Back to Medicine Verification", "InventoryModule.backToList('verification')")}
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px; font-weight:700;">Verify Medicine &mdash; ${esc(r.medicineName)}</h1>
          <p style="font-size:12.5px; color:#6B7280;">Batch ${esc(r.batchNo)} &bull; ${esc(r.manufacturer)} &bull; GRN Ref: ${esc(r.grnRef || "—")}</p>
        </div>
        <span class="proc-badge proc-badge-amber">Simulated Registry (Demo)</span>
      </div>

      ${resultBanner}

      <div class="proc-form-section">
        <div class="proc-form-section-title">Step 1 &mdash; Scan Product (Barcode / GS1 / Camera / Manual)</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <button type="button" class="btn btn-sm btn-secondary" onclick="VerificationModule._scanned.method='Barcode Scanner'; App.showToast('Scanner Ready','Barcode details loaded (simulated).','info');">Barcode Scanner</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick="VerificationModule._scanned.method='GS1 Scanner'; App.showToast('GS1 Scan','GTIN, Batch, Serial & Expiry extracted (simulated).','info');">GS1 Scanner</button>
          <button type="button" class="btn btn-sm btn-secondary" onclick="VerificationModule._scanned.method='Camera Scan'; App.showToast('Camera Mode','Camera scan simulated for demo.','info');">Camera Scan</button>
        </div>
        <div class="proc-form-grid-3">
          <div class="proc-form-field"><label>Product Code / GTIN</label><input class="form-control" value="${esc(this._scanned.gtin)}" oninput="VerificationModule._scanned.gtin=this.value"></div>
          <div class="proc-form-field"><label>Batch Number</label><input class="form-control" value="${esc(this._scanned.batchNo)}" oninput="VerificationModule._scanned.batchNo=this.value"></div>
          <div class="proc-form-field"><label>Serial Number</label><input class="form-control" value="${esc(this._scanned.serialNo)}" oninput="VerificationModule._scanned.serialNo=this.value"></div>
          <div class="proc-form-field"><label>Expiry Date</label><input class="form-control" value="${esc(this._scanned.expiryDate)}" disabled></div>
          <div class="proc-form-field"><label>Manufacturer</label><input class="form-control" value="${esc(this._scanned.manufacturer)}" disabled></div>
        </div>
      </div>

      <div class="proc-form-section">
        <div class="proc-form-section-title">Step 2 &mdash; Scratch-Card PIN (Optional &amp; Never Stored in Logs)</div>
        <div class="proc-form-field" style="max-width:340px;">
          <label>Enter Scratch-Card PIN</label>
          <input type="password" id="verPinInput" class="form-control" placeholder="Demo: leave blank or enter any 6+ chars">
        </div>
      </div>

      <div class="proc-form-section">
        <div class="proc-form-section-title">Step 3 &amp; 4 &mdash; Simulated Manufacturer Registry Verification</div>
        <p style="font-size:12px; color:#6B7280; margin-bottom:12px;">
          Choose a simulated registry outcome below for testing (never claims live manufacturer verification).
        </p>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" onclick="VerificationModule.completeCheck('${esc(r.id)}','verified')">Simulate Verified (Green)</button>
          <button type="button" class="btn btn-secondary" onclick="VerificationModule.completeCheck('${esc(r.id)}','pending')">Simulate Registry Offline (Yellow)</button>
          <button type="button" class="btn btn-danger" onclick="VerificationModule.completeCheck('${esc(r.id)}','failed')">Simulate Counterfeit / Failed (Red)</button>
        </div>
      </div>
    `;
  },

  completeCheck(id, outcome) {
    const d = DataStore.get();
    const r = (d.verificationRecords || []).find(x => x.id === id);
    if (!r) return;
    const user = Auth.getCurrentUser() || {};
    const now = new Date().toISOString().slice(0, 16).replace("T", " ");
    // Clear PIN field immediately — never store or log raw PINs
    const pinEl = document.getElementById("verPinInput");
    if (pinEl) pinEl.value = "";

    this._simResult = outcome;
    const statusMap = { verified: "Verified", pending: "Pending Verification", failed: "Failed Verification" };
    const ref = outcome === "verified" ? `REG-SIM-${Date.now().toString().slice(-6)}` : (outcome === "failed" ? `REG-SIM-FAIL-${Date.now().toString().slice(-3)}` : "UNAVAILABLE");
    r.status = statusMap[outcome];
    r.method = `${this._scanned.method} (Demo)`;
    r.registryRef = ref;
    r.verifiedBy = user.name || "Procurement Officer";
    r.verifiedAt = now;

    d.verificationHistory.unshift({
      id: DataStore.nextId("VH", d.verificationHistory),
      verId: r.id,
      medicineName: r.medicineName,
      batchNo: r.batchNo,
      method: r.method,
      result: r.status,
      verifiedBy: r.verifiedBy,
      dateTime: now,
      registryRef: ref
    });

    if (outcome === "failed") {
      if (!(d.verificationIncidents || []).some(inc => inc.verId === r.id)) {
        d.verificationIncidents.unshift({
          id: DataStore.nextId("INC-2026", d.verificationIncidents),
          verId: r.id,
          medicineName: r.medicineName,
          batchNo: r.batchNo,
          manufacturer: r.manufacturer,
          supplier: r.supplier,
          affectedQty: r.receivedQty,
          failureReason: "Simulated registry returned authentication failure / suspected counterfeit.",
          reportedBy: r.verifiedBy,
          dateTime: now,
          investigationStatus: "Compliance Review Pending",
          documents: [],
          complianceRemarks: "Stock blocked from dispensing, transfers, and wholesale distribution."
        });
      }
      DataStore.addNotification("COUNTERFEIT ALERT — Stock Held", `${r.medicineName} (${r.batchNo}) failed verification and is blocked from release.`, "Compliance", true);
    }

    DataStore.logActivity("Medicine Verification", `${r.medicineName} (${r.batchNo}) → ${r.status} (${ref}).`);
    DataStore.save();
    this.renderVerifyPage(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
  },

  openIncidentModal(verId) {
    const inc = (DataStore.get().verificationIncidents || []).find(i => i.verId === verId || i.id === verId);
    if (!inc) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Verification Incident — ${inc.id}`,
      `
        <div class="proc-auth-alert error" style="margin-bottom:12px;">
          <i data-lucide="shield-alert"></i>
          <span>Affected stock (${inc.affectedQty} units) is locked. Ordinary procurement users cannot override failed verification.</span>
        </div>
        <div class="proc-detail-row"><span>Medicine</span><span>${esc(inc.medicineName)}</span></div>
        <div class="proc-detail-row"><span>Batch</span><span>${esc(inc.batchNo)}</span></div>
        <div class="proc-detail-row"><span>Manufacturer / Supplier</span><span>${esc(inc.manufacturer)} / ${esc(inc.supplier)}</span></div>
        <div class="proc-detail-row"><span>Failure Reason</span><span>${esc(inc.failureReason)}</span></div>
        <div class="proc-detail-row"><span>Reported By</span><span>${esc(inc.reportedBy)} (${esc(inc.dateTime)})</span></div>
        <div class="proc-detail-row"><span>Investigation Status</span><span>${esc(inc.investigationStatus)}</span></div>
        <div class="proc-detail-row"><span>Compliance Remarks</span><span>${esc(inc.complianceRemarks)}</span></div>
      `,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  }
};

window.VerificationModule = VerificationModule;
