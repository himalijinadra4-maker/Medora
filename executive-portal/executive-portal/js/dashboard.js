/**
 * DASHBOARD.JS — EXECU-P1-002: Executive Command Centre (BI Command Centre)
 * 5-Minute Morning Review:
 *   1. Page heading + facility/scope + period + last updated + urgent strip
 *   2. One compact row of 4 KPI cards (Yesterday's Revenue, Yesterday's Patients, Active Alerts, Staffing Coverage)
 *   3. Side-by-side panels: Yesterday's Performance (wider) + Today's Priorities
 *   4. Compact "Explore Reports" 2-column link list for all 8 BI report views
 * All 8 report views follow: title -> filters -> short text summary -> detailed table with totals (zero KPI cards, zero bar charts).
 */

const DashboardModule = {
  DOMAINS: [
    { id: "overview", label: "Dashboard Overview", actionLabel: "Dashboard Overview", icon: "layout-dashboard" },
    { id: "revenue", label: "Revenue", actionLabel: "View revenue", icon: "banknote" },
    { id: "clinical", label: "Clinical Operations", actionLabel: "View clinical operations", icon: "activity" },
    { id: "pharmacy", label: "Pharmacy Operations", actionLabel: "View pharmacy operations", icon: "pill" },
    { id: "lab-imaging", label: "Lab & Imaging", actionLabel: "View lab and imaging", icon: "microscope" },
    { id: "workforce", label: "Staffing", actionLabel: "View staffing", icon: "users" },
    { id: "supply-chain", label: "Supplies & Purchasing", actionLabel: "View supplies and purchasing", icon: "package-check" },
    { id: "population-health", label: "Population Health", actionLabel: "View population health", icon: "heart-pulse" },
    { id: "compliance", label: "Compliance", actionLabel: "View compliance", icon: "shield-check" }
  ],
  _quickActionsBound: false,

  _bindQuickActionsEvents() {
    if (this._quickActionsBound) return;
    this._quickActionsBound = true;
    document.addEventListener("click", () => this.closeQuickActions());
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeQuickActions();
    });
  },

  toggleQuickActions(e) {
    if (e) e.stopPropagation();
    const menu = document.getElementById("quickActionsMenu");
    const btn = document.getElementById("quickActionsBtn");
    if (!menu || !btn) return;
    const willOpen = menu.classList.contains("hidden");
    menu.classList.toggle("hidden", !willOpen);
    btn.setAttribute("aria-expanded", String(willOpen));
  },

  closeQuickActions() {
    const menu = document.getElementById("quickActionsMenu");
    const btn = document.getElementById("quickActionsBtn");
    if (menu) menu.classList.add("hidden");
    if (btn) btn.setAttribute("aria-expanded", "false");
  },

  openQuickAction(domainId) {
    this.closeQuickActions();
    Navigation.navigateTo(`command-centre/${domainId}`);
  },

  render(container, subTab = "", params = {}) {
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const activeScope = DataStore.getActiveScope(user);
    const activePeriod = params.period || db.meta.activePeriod || "mtd";
    if (params.period && db.financialPeriods[params.period]) {
      db.meta.activePeriod = params.period;
      DataStore.save();
    }

    const activeTab = this.DOMAINS.some(d => d.id === subTab) ? subTab : "overview";
    const telemetry = DataStore.getScopedTelemetry(user, activeScope);
    const fin = DataStore.getFinancialSummary(user, activeScope, activePeriod);
    const freshness = db.freshness;
    const uiState = freshness.uiStateOverride || "normal";

    const scopeLabel = (DataStore.getAuthorizedScopes(user).find(s => s.id === activeScope) || {}).label || activeScope;
    const periodLabel = (db.financialPeriods[activePeriod] || db.financialPeriods.mtd).label;
    const urgentAlerts = DataStore.getUrgentActiveAlerts(user, activeScope);
    const topUrgent = urgentAlerts[0] || null;
    const activeDomainMeta = this.DOMAINS.find(d => d.id === activeTab);

    container.innerHTML = `
      ${topUrgent ? `
        <div class="dash-v2-alert-bar" id="dashUrgentStrip" role="alert" aria-label="Urgent Operational Alert">
          <div class="dash-v2-alert-left">
            <i data-lucide="siren"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>URGENT (${DataStore.escapeHtml(topUrgent.id)} &bull; ${DataStore.escapeHtml(topUrgent.branchId === 'GROUP' ? 'All Facilities' : topUrgent.branchId)}):</strong>
              ${DataStore.escapeHtml(topUrgent.title)} &mdash; ${DataStore.escapeHtml(topUrgent.status)}
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            ${topUrgent.status === "Open" ? `<button type="button" class="dash-v2-btn-white" onclick="AlertsModule.quickAcknowledge('${topUrgent.id}')">Acknowledge</button>` : ""}
            <button type="button" class="dash-v2-btn-red" onclick="Navigation.navigateTo('alerts', { alertId: '${topUrgent.id}' })">
              Open alert${urgentAlerts.length > 1 ? ` (${urgentAlerts.length})` : ""}
            </button>
          </div>
        </div>
      ` : ""}

      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">${activeTab !== 'overview' && activeDomainMeta ? DataStore.escapeHtml(activeDomainMeta.label) : 'Executive Command Centre'}</h1>
          <p class="hr-page-subtitle">
            ${DataStore.escapeHtml(scopeLabel)} &bull; ${DataStore.escapeHtml(periodLabel)}
          </p>
        </div>
        <div class="hr-header-actions">
          ${activeTab !== "overview" ? `
            <a href="#command-centre" class="btn btn-secondary btn-sm" id="backToDashboardLink" onclick="event.preventDefault(); Navigation.navigateTo('command-centre');">
              <i data-lucide="arrow-left"></i> Back to Dashboard
            </a>
          ` : ""}
          <button type="button" class="btn btn-secondary btn-sm" id="refreshNowBtn" onclick="DashboardModule.triggerRefresh()">
            <i data-lucide="refresh-cw"></i> Refresh Now
          </button>
          <div class="exec-quick-actions-wrap">
            <button type="button" id="quickActionsBtn" class="btn btn-primary btn-sm" aria-haspopup="menu" aria-expanded="false" onclick="DashboardModule.toggleQuickActions(event)">
              <span>Quick Actions</span>
              <i data-lucide="chevron-down"></i>
            </button>
            <div id="quickActionsMenu" class="exec-quick-actions-menu hidden" role="menu" aria-label="Quick Actions" onclick="event.stopPropagation()">
              ${this.DOMAINS.filter(d => d.id !== "overview").map(d => `
                <button type="button" class="exec-quick-actions-item" role="menuitem" data-quick-action="${d.id}" onclick="DashboardModule.openQuickAction('${d.id}')">
                  <i data-lucide="${d.icon}"></i>
                  <span>${DataStore.escapeHtml(d.actionLabel)}</span>
                </button>
              `).join("")}
            </div>
          </div>
        </div>
      </div>

      ${this.renderFreshnessBar(freshness)}

      <div id="commandCentreBody">
        ${this.renderBodyByState(uiState, activeTab, telemetry, fin, user, activeScope)}
      </div>
    `;

    this._bindQuickActionsEvents();
    if (window.lucide) lucide.createIcons();
  },

  renderFreshnessBar(freshness) {
    const std = freshness.standardFeed;
    const crit = freshness.criticalFeed;
    const hasFailure = std.status === "failed" || crit.status === "failed";
    const hasStale = std.status === "stale" || crit.status === "stale";

    return `
      <div id="dashFreshnessMeta" style="display:flex; align-items:center; gap:12px; margin-bottom:14px; font-size:11.5px; color:#6B7280; flex-wrap:wrap;">
        <span><span class="exec-dot ${crit.status}" style="margin-right:5px;"></span>Critical indicators (every 15 min): <strong>${DataStore.formatDateTime(crit.lastUpdatedIso)}</strong></span>
        <span><span class="exec-dot ${std.status}" style="margin-right:5px;"></span>Standard indicators (every 4 hours): <strong>${DataStore.formatDateTime(std.lastUpdatedIso)}</strong></span>
        ${hasFailure ? `<span class="hr-badge hr-badge-red"><i data-lucide="alert-octagon"></i> Refresh Failure</span>` : ""}
        ${!hasFailure && hasStale ? `<span class="hr-badge hr-badge-amber"><i data-lucide="clock-alert"></i> Stale Data</span>` : ""}
        ${!hasFailure && !hasStale ? `<span class="hr-badge hr-badge-green"><i data-lucide="check-circle-2"></i> Synced</span>` : ""}
      </div>
      ${hasFailure ? `
        <div class="exec-callout red">
          <i data-lucide="wifi-off"></i>
          <div><strong>Refresh Failure Detected:</strong> ${DataStore.escapeHtml(crit.lastError || std.lastError || "Upstream telemetry sync failed. Showing last cached snapshot.")}</div>
        </div>
      ` : (hasStale ? `
        <div class="exec-callout amber">
          <i data-lucide="clock"></i>
          <div><strong>Stale Data Warning:</strong> One or more indicator feeds have exceeded their refresh cadence (15 min critical / 4 hours standard). Click <strong>Refresh Now</strong> to re-sync.</div>
        </div>
      ` : "")}
    `;
  },

  renderBodyByState(uiState, activeTab, telemetry, fin, user, activeScope) {
    if (uiState === "loading") {
      return `
        <div class="hr-card" style="padding:40px; text-align:center;">
          <i data-lucide="loader-2" style="width:28px; height:28px; color:#374151; margin-bottom:10px;"></i>
          <h3 style="font-size:14px; font-weight:600; margin-bottom:4px;">Loading Executive Telemetry...</h3>
          <p style="font-size:12px; color:#6B7280;">Aggregating authorized branch feeds.</p>
        </div>
      `;
    }
    if (uiState === "error") {
      return `
        <div class="exec-callout red" style="padding:20px;">
          <i data-lucide="alert-triangle"></i>
          <div>
            <strong>Dashboard Error:</strong> Unable to retrieve telemetry for scope <code>${DataStore.escapeHtml(activeScope)}</code>.
            <div style="margin-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="DashboardModule.triggerRefresh()">Retry Telemetry Sync</button>
            </div>
          </div>
        </div>
      `;
    }
    if (uiState === "empty" || !telemetry || !fin || !fin.ok) {
      return `
        <div class="hr-card" style="padding:40px; text-align:center;">
          <i data-lucide="database" style="width:28px; height:28px; color:#9CA3AF; margin-bottom:10px;"></i>
          <h3 style="font-size:14px; font-weight:600; margin-bottom:4px;">No Data Available for Selected Scope</h3>
          <p style="font-size:12px; color:#6B7280; margin-bottom:12px;">No records matched the current reporting period and authorized facility filter.</p>
          <button type="button" class="btn btn-secondary btn-sm" onclick="DashboardModule.changeUiState('normal')">Restore Demo Snapshot</button>
        </div>
      `;
    }

    const partialNotice = uiState === "partial" ? `
      <div class="exec-callout amber">
        <i data-lucide="alert-circle"></i>
        <div><strong>Partial Data Mode:</strong> Takoradi Coastal feed is delayed; displayed totals reflect confirmed facilities only.</div>
      </div>
    ` : "";

    if (activeTab === "overview") return partialNotice + this.renderOverview(telemetry, fin, user, activeScope);
    return partialNotice + this.renderDomainView(activeTab, telemetry, fin, activeScope);
  },

  renderOverview(t, fin, user, activeScope) {
    const visibleAlerts = DataStore.getVisibleAlerts(user, activeScope).filter(a => a.status !== "Resolved");
    const c = fin.consolidated;

    // Urgent items first
    const sortedAlerts = [...visibleAlerts].sort((a, b) => {
      const rank = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
      return (rank[a.severity] ?? 9) - (rank[b.severity] ?? 9);
    });

    const priorities = [
      ...sortedAlerts.slice(0, 3).map(a => ({
        tag: a.severity.toUpperCase(),
        badgeCls: a.severity === "Urgent" ? "hr-badge-red" : "hr-badge-amber",
        title: a.title,
        meta: `${a.branchId === 'GROUP' ? 'All Facilities' : a.branchId} • ${a.department} • ${a.status}`,
        actionLabel: "Open alert",
        action: `Navigation.navigateTo('alerts', { alertId: '${a.id}' })`
      })),
      {
        tag: "STAFFING",
        badgeCls: t.staffShortages > 5 ? "hr-badge-amber" : "hr-badge-neutral",
        title: `${t.staffShortages} unfilled shifts across authorized facilities`,
        meta: `Average coverage: ${t.staffCoveragePct}% (Target 92% or higher)`,
        actionLabel: "View staffing gaps",
        action: `Navigation.navigateTo('command-centre/workforce')`
      },
      {
        tag: "COMPLIANCE",
        badgeCls: t.complianceOverdue > 0 ? "hr-badge-red" : "hr-badge-neutral",
        title: `${t.compliancePending} pending and ${t.complianceOverdue} overdue compliance actions`,
        meta: "Regulatory and operational deadlines",
        actionLabel: "View overdue actions",
        action: `Navigation.navigateTo('command-centre/compliance')`
      }
    ];

    return `
      <!-- 1. Single Row of 4 KPI Cards -->
      <section class="hr-kpi-grid" style="grid-template-columns: repeat(4, minmax(0, 1fr)); margin-bottom:16px;">
        <div class="hr-kpi-card clickable" onclick="Navigation.navigateTo('command-centre/revenue')">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Yesterday’s Billed Revenue</span><span class="hr-badge hr-badge-green">+4.2%</span></div>
          <div class="hr-kpi-value">${DataStore.formatCompactGHS(t.yesterdayRevenue)}</div>
          <div class="hr-kpi-sub">${DataStore.escapeHtml(fin.periodLabel)}: ${DataStore.formatCompactGHS(c.totalBilledRevenue)}</div>
        </div>
        <div class="hr-kpi-card clickable" onclick="Navigation.navigateTo('command-centre/clinical')">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Yesterday’s Patients</span><span class="hr-badge hr-badge-neutral">${t.occupancyPct}% Occupied</span></div>
          <div class="hr-kpi-value">${t.yesterdayPatients.toLocaleString()} patients</div>
          <div class="hr-kpi-sub">${t.opdThroughput.toLocaleString()} outpatient &bull; ${t.edWaitMins} min Emergency Department Wait</div>
        </div>
        <div class="hr-kpi-card clickable" onclick="Navigation.navigateTo('alerts')">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Active Operational Alerts</span><span class="hr-badge ${visibleAlerts.some(a => a.severity === 'Urgent') ? 'hr-badge-red' : 'hr-badge-green'}">${visibleAlerts.filter(a => a.severity === 'Urgent').length} Urgent</span></div>
          <div class="hr-kpi-value">${visibleAlerts.length} alerts</div>
          <div class="hr-kpi-sub">Tier ${user.tier} authorized inbox</div>
        </div>
        <div class="hr-kpi-card clickable" onclick="Navigation.navigateTo('command-centre/workforce')">
          <div class="hr-kpi-top"><span class="hr-kpi-label">Staffing Coverage</span><span class="hr-badge ${t.staffCoveragePct < 90 ? 'hr-badge-amber' : 'hr-badge-green'}">${t.staffShortages} Shortages</span></div>
          <div class="hr-kpi-value">${t.staffCoveragePct}%</div>
          <div class="hr-kpi-sub">${t.compliancePending} pending compliance actions</div>
        </div>
      </section>

      <!-- 2. Two Side-by-Side Panels: Yesterday's Performance (Wider) + Today's Priorities -->
      <section class="exec-morning-grid" style="margin-bottom:0;">
        <div class="hr-card">
          <div class="hr-card-header">
            <div>
              <h3 class="hr-card-title">Yesterday’s Performance</h3>
              <p class="hr-card-subtitle">08 Dec 2026 &bull; Across ${t.branchCount} authorized branch(es)</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('financial-reports/branches')">View branch revenue</button>
          </div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Patients</th><th>Bed Occupancy</th><th>Staffing Coverage</th><th>Lab Result Time</th></tr></thead>
              <tbody>
                ${t.branches.map(b => `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(b.name.replace("Medora ", ""))}</strong></td>
                    <td>${b.yesterdayPatients} patients</td>
                    <td><span class="hr-badge ${b.occupancyPct > 88 ? 'hr-badge-amber' : 'hr-badge-neutral'}">${b.occupancyPct}%</span></td>
                    <td>${b.staffCoveragePct}%</td>
                    <td>${b.labAvgTatMins} min</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="hr-card">
          <div class="hr-card-header">
            <div>
              <h3 class="hr-card-title">Today’s Priorities</h3>
              <p class="hr-card-subtitle">Urgent alerts first, followed by staffing and compliance</p>
            </div>
          </div>
          <div>
            ${priorities.map(p => `
              <div class="exec-priority-item">
                <div style="min-width:0;">
                  <div style="display:flex; align-items:center; gap:6px; margin-bottom:2px;">
                    <span class="hr-badge ${p.badgeCls}">${DataStore.escapeHtml(p.tag)}</span>
                    <strong style="font-size:12px; color:#111827;">${DataStore.escapeHtml(p.title)}</strong>
                  </div>
                  <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(p.meta)}</div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" style="flex-shrink:0;" onclick="${p.action}">${DataStore.escapeHtml(p.actionLabel)}</button>
              </div>
            `).join("")}
          </div>
        </div>
      </section>
    `;
  },

  renderDomainView(domain, t, fin, activeScope) {
    const db = DataStore.get();
    const branches = t.branches;
    const c = fin.consolidated;

    if (domain === "revenue") {
      return `
        <div class="exec-summary-strip">
          <strong>Summary (${DataStore.escapeHtml(fin.periodLabel)}):</strong>
          Consolidated billed revenue is <strong>${DataStore.formatGHS(c.totalBilledRevenue)}</strong> across ${branches.length} authorized branch(es),
          with <strong>${DataStore.formatGHS(c.collectionsReceived)}</strong> collected (${c.collectionRatePct}% collection rate) and <strong>${DataStore.formatGHS(c.outstandingReceivables)}</strong> outstanding.
          <a href="#financial-reports/branches" style="margin-left:8px; font-weight:600; text-decoration:underline;">View full branch financial rollup</a>
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Branch Revenue &amp; Collection Breakdown (${DataStore.escapeHtml(fin.periodLabel)})</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Billed Revenue (GHS)</th><th>Contribution</th><th>Collections Received (GHS)</th><th>Outstanding Receivables (GHS)</th><th>Collection Rate</th></tr></thead>
              <tbody>
                ${fin.branchRollups.map(r => `<tr><td><strong>${DataStore.escapeHtml(r.branchName)}</strong></td><td>${DataStore.formatGHS(r.totalBilledRevenue)}</td><td>${r.contributionPct}%</td><td>${DataStore.formatGHS(r.collectionsReceived)}</td><td>${DataStore.formatGHS(r.outstandingReceivables)}</td><td><span class="hr-badge hr-badge-green">${r.collectionRatePct}%</span></td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total (${fin.branchRollups.length} Branches)</td>
                  <td>${DataStore.formatGHS(c.totalBilledRevenue)}</td>
                  <td>100.0%</td>
                  <td>${DataStore.formatGHS(c.collectionsReceived)}</td>
                  <td>${DataStore.formatGHS(c.outstandingReceivables)}</td>
                  <td>${c.collectionRatePct}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "clinical") {
      const totalBeds = branches.reduce((acc, b) => acc + b.beds, 0);
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Yesterday, 08 Dec 2026):</strong>
          <strong>${t.yesterdayPatients.toLocaleString()} patients</strong> seen across ${totalBeds} total beds (${t.occupancyPct}% average bed occupancy),
          with <strong>${t.opdThroughput.toLocaleString()} outpatient visits</strong> and an average <strong>${t.edWaitMins} min</strong> Emergency Department Wait (target 20 min or less).
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Clinical Operations by Branch (Yesterday, 08 Dec 2026)</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Total Beds</th><th>Patients Seen</th><th>Bed Occupancy</th><th>Outpatient Visits</th><th>Emergency Department Wait</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.beds} beds</td><td>${b.yesterdayPatients} patients</td><td><span class="hr-badge ${b.occupancyPct > 88 ? 'hr-badge-amber' : 'hr-badge-green'}">${b.occupancyPct}%</span></td><td>${b.opdThroughput} visits</td><td>${b.edWaitMins} min</td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${totalBeds} beds</td>
                  <td>${t.yesterdayPatients.toLocaleString()} patients</td>
                  <td>${t.occupancyPct}% avg</td>
                  <td>${t.opdThroughput.toLocaleString()} visits</td>
                  <td>${t.edWaitMins} min avg</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "pharmacy") {
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Yesterday, 08 Dec 2026):</strong>
          <strong>${t.pharmacyDispensed.toLocaleString()} prescriptions</strong> dispensed across ${branches.length} authorized branch(es) with an average <strong>${t.pharmacyFillRatePct}%</strong> formulary fill rate and <strong>${t.pharmacyStockExceptions} stock exceptions</strong>.
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Pharmacy Prescriptions &amp; Stock Exceptions by Branch (Yesterday)</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Prescriptions Dispensed</th><th>Formulary Fill Rate</th><th>Stock Exceptions</th><th>Status</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.pharmacyDispensed} prescriptions</td><td>${b.pharmacyFillRatePct}%</td><td>${b.pharmacyStockExceptions} exceptions</td><td><span class="hr-badge ${b.pharmacyStockExceptions > 2 ? 'hr-badge-amber' : 'hr-badge-green'}">${b.pharmacyStockExceptions > 2 ? 'Review Stock' : 'Normal'}</span></td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${t.pharmacyDispensed.toLocaleString()} prescriptions</td>
                  <td>${t.pharmacyFillRatePct}% avg</td>
                  <td>${t.pharmacyStockExceptions} exceptions</td>
                  <td>—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "lab-imaging") {
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Yesterday, 08 Dec 2026):</strong>
          <strong>${t.labOrders.toLocaleString()} lab orders</strong> (average Lab Result Time: <strong>${t.labAvgTatMins} min</strong>, ${t.labBacklog} pending backlog) and <strong>${t.imagingOrders.toLocaleString()} imaging orders</strong> (${t.imagingBacklog} pending backlog).
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Laboratory &amp; Imaging Operations by Branch (Yesterday)</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Lab Orders</th><th>Lab Result Time</th><th>Lab Backlog</th><th>Imaging Orders</th><th>Imaging Backlog</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.labOrders} orders</td><td>${b.labAvgTatMins} min</td><td><span class="hr-badge ${b.labBacklog > 15 ? 'hr-badge-amber' : 'hr-badge-neutral'}">${b.labBacklog} pending</span></td><td>${b.imagingOrders} orders</td><td>${b.imagingBacklog} pending</td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${t.labOrders.toLocaleString()} orders</td>
                  <td>${t.labAvgTatMins} min avg</td>
                  <td>${t.labBacklog} pending</td>
                  <td>${t.imagingOrders.toLocaleString()} orders</td>
                  <td>${t.imagingBacklog} pending</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "workforce") {
      const belowFloor = branches.filter(b => b.staffCoveragePct < 90).length;
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Current Roster, 09 Dec 2026):</strong>
          Average staffing coverage is <strong>${t.staffCoveragePct}%</strong> (target 92% or higher) with <strong>${t.staffShortages} unfilled shifts</strong> across ${branches.length} authorized branch(es). ${belowFloor} branch(es) are below the 90% coverage floor.
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Staffing Coverage &amp; Unfilled Shifts by Branch</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Staffing Coverage</th><th>Unfilled Shifts</th><th>Status</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.staffCoveragePct}%</td><td>${b.staffShortages} staff</td><td><span class="hr-badge ${b.staffCoveragePct < 90 ? 'hr-badge-red' : 'hr-badge-green'}">${b.staffCoveragePct < 90 ? 'Shortfall' : 'Covered'}</span></td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${t.staffCoveragePct}% avg</td>
                  <td>${t.staffShortages} staff</td>
                  <td>${belowFloor} below 90%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "supply-chain") {
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Current Inventory, 09 Dec 2026):</strong>
          Clinical consumables availability is <strong>${t.supplyAvailabilityPct}%</strong> across ${branches.length} authorized branch(es), with <strong>${t.procurementExceptions} purchasing exceptions</strong> (delayed purchase orders or vendor backorders).
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Supplies &amp; Purchasing Exceptions by Branch</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Stock Availability</th><th>Purchasing Exceptions</th><th>Status</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.supplyAvailabilityPct}%</td><td>${b.procurementExceptions} exceptions</td><td><span class="hr-badge ${b.procurementExceptions > 1 ? 'hr-badge-amber' : 'hr-badge-green'}">${b.procurementExceptions > 1 ? 'Action Needed' : 'Normal'}</span></td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${t.supplyAvailabilityPct}% avg</td>
                  <td>${t.procurementExceptions} exceptions</td>
                  <td>—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    if (domain === "population-health") {
      return `
        <div class="exec-summary-strip">
          <strong>Summary (Active Care Programs):</strong>
          <strong>${t.popHealthEnrolled.toLocaleString()} patients</strong> enrolled across Cardiometabolic, Maternal, Asthma, and Preventive Wellness programs, with <strong>${t.popHealthTargetMetPct}%</strong> meeting clinical targets.
          <a href="#employer-health" style="margin-left:8px; font-weight:600; text-decoration:underline;">Open Employer Health aggregates</a>
        </div>
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Population Health Program Performance by Branch</h3></div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Branch</th><th>Enrolled Patients</th><th>Clinical Targets Met</th><th>Status</th></tr></thead>
              <tbody>
                ${branches.map(b => `<tr><td><strong>${DataStore.escapeHtml(b.name)}</strong></td><td>${b.popHealthEnrolled.toLocaleString()} patients</td><td>${b.popHealthTargetMetPct}%</td><td><span class="hr-badge ${b.popHealthTargetMetPct >= 80 ? 'hr-badge-green' : 'hr-badge-amber'}">${b.popHealthTargetMetPct >= 80 ? 'On Target' : 'Below Target'}</span></td></tr>`).join("")}
              </tbody>
              <tfoot>
                <tr style="background:#F9FAFB; font-weight:700;">
                  <td>Total / Average (${branches.length} Branches)</td>
                  <td>${t.popHealthEnrolled.toLocaleString()} patients</td>
                  <td>${t.popHealthTargetMetPct}% avg</td>
                  <td>—</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      `;
    }

    // compliance
    const scopedActions = (db.complianceActions || []).filter(ca => branches.some(b => b.id === ca.branchId));
    return `
      <div class="exec-summary-strip">
        <strong>Summary (Scope: ${DataStore.escapeHtml(activeScope)}):</strong>
        <strong>${t.compliancePending} pending</strong> and <strong>${t.complianceOverdue} overdue</strong> regulatory and operational compliance actions tracked across ${branches.length} authorized branch(es).
      </div>
      <div class="hr-card">
        <div class="hr-card-header"><h3 class="hr-card-title">Compliance Actions, Due Dates &amp; Exceptions</h3></div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>ID</th><th>Action Item</th><th>Branch</th><th>Owner</th><th>Due Date</th><th>Status</th></tr></thead>
            <tbody>
              ${scopedActions.map(ca => `<tr><td><code>${DataStore.escapeHtml(ca.id)}</code></td><td><strong>${DataStore.escapeHtml(ca.title)}</strong></td><td>${DataStore.escapeHtml(ca.branchId)}</td><td>${DataStore.escapeHtml(ca.owner)}</td><td>${DataStore.escapeHtml(ca.dueDate)}</td><td><span class="hr-badge ${ca.status === 'Overdue' ? 'hr-badge-red' : 'hr-badge-amber'}">${DataStore.escapeHtml(ca.status)}</span></td></tr>`).join("")}
            </tbody>
            <tfoot>
              <tr style="background:#F9FAFB; font-weight:700;">
                <td colspan="5">Total Tracked Compliance Items</td>
                <td>${scopedActions.length} items (${t.complianceOverdue} overdue)</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  },

  triggerRefresh() {
    DataStore.refreshFeeds("all");
    App.showToast("Telemetry Refreshed", "Critical (15 min) and Standard (4 hours) indicators synced.", "success");
    Navigation.handleHashChange();
  }
};

window.DashboardModule = DashboardModule;
