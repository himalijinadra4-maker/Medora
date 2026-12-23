/**
 * DATA-MANAGEMENT.JS — CORE-P1-016 DATA WAREHOUSE MANAGEMENT UI
 * 5 internal tabs:
 *  1. Data Overview (Collected Bronze / Verified Silver / Reporting Gold)
 *  2. Data Processing
 *  3. Data Quality
 *  4. Data History
 *  5. Report Connections
 * No KPI cards, no bar graphs, reuses Nurse Portal components.
 */

const DataManagementModule = {
  currentTab: "overview",
  historyFilters: { search: "", layer: "all", status: "all" },

  switchTab(tab) {
    this.currentTab = tab;
    if (window.Navigation) {
      Navigation.navigateTo("data-management", { tab });
    }
  },

  setHistoryFilter(key, val) {
    this.historyFilters[key] = val;
    const main = document.getElementById("mainContent");
    if (main) this.render(main, { tab: "history" });
  },

  _pillClass(val) {
    const s = String(val || "").toLowerCase();
    if (s.includes("completed") || s.includes("connected") || s.includes("resolved")) return "ready";
    if (s.includes("fail") || s.includes("unavailable")) return "critical";
    return "pending";
  },

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["overview", "processing", "quality", "history", "connections"].includes(params.tab)) {
      this.currentTab = params.tab;
    }

    const overview = CoreWarehouseEngine.getOverview();
    const tabs = [
      { id: "overview", label: "Data Overview", icon: "layers" },
      { id: "processing", label: "Data Processing", icon: "cpu" },
      { id: "quality", label: "Data Quality", icon: "shield-alert" },
      { id: "history", label: "Data History", icon: "history" },
      { id: "connections", label: "Report Connections", icon: "plug" }
    ];

    let bodyHtml = "";
    if (this.currentTab === "overview") bodyHtml = this._renderOverview(overview);
    else if (this.currentTab === "processing") bodyHtml = this._renderProcessing(overview.offline);
    else if (this.currentTab === "quality") bodyHtml = this._renderQuality(overview.offline);
    else if (this.currentTab === "history") bodyHtml = this._renderHistory();
    else bodyHtml = this._renderConnections(overview.offline);

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: #171717; margin: 0 0 4px 0;">Data Management</h1>
          <p style="font-size: 13px; color: #6B7280; margin: 0;">Centralized reporting data layers (Bronze, Silver, Gold), quality checks, and authorized report connections.</p>
        </div>
        <span class="dash-v2-status-pill ${overview.offline ? 'critical' : 'ready'}">
          <span class="dash-v2-status-dot"></span> ${overview.offline ? 'Sync Unavailable (Offline)' : 'Warehouse Ready'}
        </span>
      </div>

      ${overview.offline ? `
        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:10px 14px; margin-bottom:14px; font-size:12.5px; color:#92400E;">
          <strong>Synchronization Unavailable:</strong> Last successful sync was <strong>${DataStore.escapeHtml(overview.lastSuccessfulSync.slice(0, 16).replace("T", " "))}</strong>. Dependent reports are disabled until synchronization completes.
        </div>
      ` : ""}

      <div class="portal-tabs" style="margin-bottom:16px;">
        ${tabs.map(t => `
          <button type="button" class="portal-tab ${this.currentTab === t.id ? 'active' : ''}" onclick="DataManagementModule.switchTab('${t.id}')">
            <i data-lucide="${t.icon}"></i>
            <span>${t.label}</span>
          </button>
        `).join("")}
      </div>

      ${bodyHtml}
    `;

    if (window.lucide) lucide.createIcons();
  },

  _renderOverview(overview) {
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="layers"></i><span>Medora Reporting Data Layers</span></div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Data Layer</th>
                <th>Purpose</th>
                <th>Source</th>
                <th>Last Updated</th>
                <th>Records</th>
                <th style="text-align:right;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${overview.layers.map(l => `
                <tr>
                  <td style="font-weight:700; color:#111827; white-space:nowrap;">${DataStore.escapeHtml(l.label)}</td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(l.description)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(l.sourcePortal)}</td>
                  <td style="font-size:11.5px; white-space:nowrap;">${DataStore.escapeHtml(l.lastReceived)}</td>
                  <td style="font-weight:600;">${l.recordsReceived}</td>
                  <td style="text-align:right;"><span class="dash-v2-status-pill ${this._pillClass(l.status)}"><span class="dash-v2-status-dot"></span> ${l.status}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div style="padding:10px 16px; border-top:1px solid #E5E7EB; font-size:11.5px; color:#6B7280; background:#FAFAFA;">
          Flow: Authorized Medora Portals → Collected Data (Bronze) → Verified Data (Silver) → Reporting Data (Gold) → Approved Reports.
        </div>
      </div>
    `;
  },

  _renderProcessing(offline) {
    const procs = CoreWarehouseEngine.getProcesses();
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="cpu"></i><span>Data Processing Jobs (${procs.length})</span></div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Process ID</th>
                <th>Source Portal</th>
                <th>Destination Layer</th>
                <th>Started / Completed</th>
                <th>Processed</th>
                <th>Failed</th>
                <th>Progress</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${procs.map(p => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(p.id)}</td>
                  <td>${DataStore.escapeHtml(p.sourcePortal)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(p.destinationLayer)}</td>
                  <td style="font-size:11px; color:#4B5563; white-space:nowrap;">${DataStore.escapeHtml(p.startedAt)}<br>${DataStore.escapeHtml(p.completedAt)}</td>
                  <td style="font-weight:600;">${p.recordsProcessed}</td>
                  <td style="font-weight:600; color:${p.failedRecords > 0 ? '#991B1B' : '#111827'};">${p.failedRecords}</td>
                  <td style="min-width:90px;">
                    <div style="height:6px; background:#E5E7EB; border-radius:999px; overflow:hidden;">
                      <div style="height:100%; width:${p.progress}%; background:${p.status === 'Failed' ? '#EF4444' : '#303030'};"></div>
                    </div>
                    <div style="font-size:10px; color:#6B7280; margin-top:2px;">${p.progress}%</div>
                  </td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(p.status)}"><span class="dash-v2-status-dot"></span> ${p.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${p.errorNote ? `<button type="button" class="btn btn-sm btn-secondary" onclick="DataManagementModule.openProcessErrorModal('${p.id}')">View Errors</button>` : ""}
                    ${p.status === "Failed" && !offline ? `<button type="button" class="btn btn-sm btn-primary" onclick="DataManagementModule.retryJob('${p.id}')">Retry</button>` : ""}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openProcessErrorModal(id) {
    const p = CoreWarehouseEngine.getProcesses().find(x => x.id === id);
    if (!p) return;
    App.openModal(
      `Process Details — ${p.id}`,
      `<p style="font-size:13px; line-height:1.5; color:#374151; margin:0;">${DataStore.escapeHtml(p.errorNote || "No errors reported.")}</p>`,
      `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  retryJob(id) {
    const res = CoreWarehouseEngine.retryProcess(id);
    if (!res.ok) {
      App.showToast("Retry Blocked", res.message, "warning");
      return;
    }
    App.showToast("Process Completed", `${id} retried successfully.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "processing" });
  },

  _renderQuality(offline) {
    const issues = CoreWarehouseEngine.getQualityIssues();
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="shield-alert"></i><span>Data Quality Issues (${issues.length})</span></div>
        </div>
        <div style="padding:10px 16px; background:#FAFAFA; border-bottom:1px solid #E5E7EB; font-size:12px; color:#4B5563;">
          Original clinical records cannot be edited inside the warehouse. Corrections are routed to the responsible source portal.
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Issue ID</th>
                <th>Source</th>
                <th>Issue Type</th>
                <th>Detected</th>
                <th>Affected</th>
                <th>Assigned Team</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${issues.map(q => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(q.id)}</td>
                  <td>${DataStore.escapeHtml(q.source)}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(q.issueType)}</span></td>
                  <td style="font-size:11.5px; white-space:nowrap;">${DataStore.escapeHtml(q.detectedDate)}</td>
                  <td style="font-weight:600;">${q.affectedRecords}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(q.assignedTeam)}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(q.status)}"><span class="dash-v2-status-dot"></span> ${q.status}</span></td>
                  <td style="text-align:right; white-space:nowrap;">
                    ${q.status === "Open" && !offline ? `<button type="button" class="btn btn-sm btn-secondary" onclick="DataManagementModule.assignIssue('${q.id}')">Assign Review</button>` : ""}
                    ${q.status !== "Resolved" && !offline ? `<button type="button" class="btn btn-sm btn-primary" onclick="DataManagementModule.revalidateIssue('${q.id}')">Revalidate</button>` : `<span style="font-size:11px; color:#6B7280;">—</span>`}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  assignIssue(id) {
    const res = CoreWarehouseEngine.updateIssueStatus(id, "Assigned for Review");
    if (!res.ok) return App.showToast("Error", res.message, "warning");
    App.showToast("Issue Assigned", `${id} routed to responsible source team.`, "info");
    this.render(document.getElementById("mainContent"), { tab: "quality" });
  },

  revalidateIssue(id) {
    const res = CoreWarehouseEngine.updateIssueStatus(id, "Resolved");
    if (!res.ok) return App.showToast("Error", res.message, "warning");
    App.showToast("Revalidated", `${id} verified and marked Resolved.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "quality" });
  },

  _renderHistory() {
    const f = this.historyFilters;
    const rows = CoreWarehouseEngine.getHistory(f);
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
          <div class="dash-v2-card-title"><i data-lucide="history"></i><span>Data History (Read-Only)</span></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" class="form-control" style="height:32px; width:190px; font-size:12px;" placeholder="Search history..." value="${DataStore.escapeHtml(f.search)}" oninput="DataManagementModule.setHistoryFilter('search', this.value)">
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="DataManagementModule.setHistoryFilter('layer', this.value)">
              <option value="all" ${f.layer === "all" ? "selected" : ""}>All Layers</option>
              <option value="Bronze" ${f.layer === "Bronze" ? "selected" : ""}>Bronze</option>
              <option value="Silver" ${f.layer === "Silver" ? "selected" : ""}>Silver</option>
              <option value="Gold" ${f.layer === "Gold" ? "selected" : ""}>Gold</option>
            </select>
            <select style="height:32px; border:1px solid #D1D5DB; border-radius:6px; padding:0 8px; font-size:12px;" onchange="DataManagementModule.setHistoryFilter('status', this.value)">
              <option value="all" ${f.status === "all" ? "selected" : ""}>All Statuses</option>
              <option value="Completed" ${f.status === "Completed" ? "selected" : ""}>Completed</option>
              <option value="Partially Completed" ${f.status === "Partially Completed" ? "selected" : ""}>Partially Completed</option>
              <option value="Failed" ${f.status === "Failed" ? "selected" : ""}>Failed</option>
            </select>
          </div>
        </div>
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Date &amp; Time</th>
                <th>Source</th>
                <th>Layer</th>
                <th>Action</th>
                <th>Operator</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="7" style="text-align:center; padding:20px; color:#6B7280;">No matching historical records.</td></tr>` : rows.map(h => `
                <tr>
                  <td style="font-weight:600; white-space:nowrap;">${DataStore.escapeHtml(h.id)}</td>
                  <td style="font-size:11.5px; white-space:nowrap;">${DataStore.escapeHtml(h.timestamp)}</td>
                  <td>${DataStore.escapeHtml(h.source)}</td>
                  <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(h.layer)}</span></td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(h.action)}</td>
                  <td style="font-size:12px;">${DataStore.escapeHtml(h.operator)}</td>
                  <td><span class="dash-v2-status-pill ${this._pillClass(h.status)}"><span class="dash-v2-status-dot"></span> ${h.status}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  _renderConnections(offline) {
    const conns = CoreWarehouseEngine.getReportConnections();
    return `
      <div class="dash-v2-card">
        <div class="dash-v2-card-head">
          <div class="dash-v2-card-title"><i data-lucide="plug"></i><span>Authorized Report Connections (${conns.length})</span></div>
        </div>
        ${offline ? `
          <div style="padding:10px 16px; background:#FEF2F2; border-bottom:1px solid #FECACA; font-size:12px; color:#991B1B;">
            Dependent reports are temporarily unavailable offline to prevent showing incomplete information as current.
          </div>
        ` : ""}
        <div class="table-responsive">
          <table class="dash-v2-table">
            <thead>
              <tr>
                <th>Destination</th>
                <th>Data Source</th>
                <th>Last Successful Update</th>
                <th>Next Scheduled Update</th>
                <th style="text-align:right;">Connection Status</th>
              </tr>
            </thead>
            <tbody>
              ${conns.map(c => `
                <tr>
                  <td style="font-weight:600; color:#111827;">${DataStore.escapeHtml(c.destination)}</td>
                  <td style="font-size:12px; color:#4B5563;">${DataStore.escapeHtml(c.dataSource)}</td>
                  <td style="font-size:11.5px; white-space:nowrap;">${DataStore.escapeHtml(c.lastUpdate)}</td>
                  <td style="font-size:11.5px; white-space:nowrap; color:#6B7280;">${DataStore.escapeHtml(c.nextUpdate)}</td>
                  <td style="text-align:right;"><span class="dash-v2-status-pill ${this._pillClass(c.effectiveStatus)}"><span class="dash-v2-status-dot"></span> ${c.effectiveStatus}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
        <div style="padding:10px 16px; border-top:1px solid #E5E7EB; font-size:11.5px; color:#6B7280; background:#FAFAFA;">
          The Anonymized AI Pipeline connection requires verified CORE-P1-012 anonymization before any data transfer.
        </div>
      </div>
    `;
  }
};

window.DataManagementModule = DataManagementModule;
