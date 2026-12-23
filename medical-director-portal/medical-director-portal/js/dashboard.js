/**
 * DASHBOARD.JS — MDIR-P1-002: Clinical Governance Executive Dashboard
 * Features: Patient Safety Alerts, Clinical KPIs, Incident Summary, Quality Metrics, Escalations.
 * Strictly read-only except authorized governance navigation/actions.
 */

const DashboardModule = {
  render(container) {
    const db = DataStore.get();
    const counts = DataStore.getDashboardCounts();
    const facility = DataStore.getActiveFacility();
    const today = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });

    const criticalAlerts = db.safetyAlerts.filter(a => a.severity === "Critical" && a.status !== "Resolved");
    const topAlert = criticalAlerts[0] || null;
    const actionQueue = this.buildGovernanceActionQueue(db);
    const approvedKpis = db.clinicalKpis.filter(k => k.approvedForReporting);

    container.innerHTML = `
      ${topAlert ? `
        <div class="dash-v2-alert-bar" role="alert" aria-label="Critical Patient Safety Alert">
          <div class="dash-v2-alert-left">
            <i data-lucide="alert-triangle"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>CRITICAL PATIENT SAFETY ALERT${criticalAlerts.length > 1 ? ` (${criticalAlerts.length})` : ""}:</strong>
              ${DataStore.escapeHtml(topAlert.title)} (${DataStore.escapeHtml(topAlert.id)} &bull; ${DataStore.escapeHtml(topAlert.department)}) &mdash; ${DataStore.escapeHtml(topAlert.summary)}
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            <button type="button" class="dash-v2-btn-red" onclick="Navigation.navigateTo('${topAlert.incidentId ? `incidents?incidentId=${topAlert.incidentId}` : `departments?dept=${encodeURIComponent(topAlert.department)}`}')">
              ${topAlert.incidentId ? 'Open Incident &amp; CAPA' : 'View Escalation'}
            </button>
            <button type="button" class="dash-v2-btn-white" onclick="DashboardModule.openCriticalAlertsDrawer()">
              View All Critical Alerts (${criticalAlerts.length})
            </button>
          </div>
        </div>
      ` : ""}

      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Dashboard</h1>
          <p class="hr-page-subtitle">
            ${DataStore.escapeHtml(facility)} &bull; ${DataStore.escapeHtml(today)} &bull; Reporting Period: ${DataStore.escapeHtml(db.meta.reportingPeriod)}
          </p>
        </div>
        <div class="hr-header-actions">
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('reports')">
            <i data-lucide="file-bar-chart-2"></i> Reports
          </button>
          <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('approvals')">
            <i data-lucide="clipboard-check"></i> Review Approvals (${counts.pendingApprovals})
          </button>
        </div>
      </div>

      <!-- Maximum 4 Compact Executive KPI Cards -->
      <section class="hr-kpi-grid" style="grid-template-columns: repeat(4, minmax(0, 1fr)); margin-bottom:18px;">
        <div class="hr-kpi-card" style="cursor:pointer;" onclick="Navigation.navigateTo('incidents')">
          <div class="hr-kpi-top">
            <span class="hr-kpi-label">Active Patient Safety Alerts</span>
            <span class="hr-badge ${counts.criticalSafetyAlerts > 0 ? 'hr-badge-red' : 'hr-badge-green'}">${counts.criticalSafetyAlerts} Critical</span>
          </div>
          <div class="hr-kpi-value">${counts.activeSafetyAlerts}</div>
          <div class="hr-kpi-sub">${counts.unresolvedEscalations} unresolved escalations</div>
        </div>

        <div class="hr-kpi-card" style="cursor:pointer;" onclick="Navigation.navigateTo('approvals')">
          <div class="hr-kpi-top">
            <span class="hr-kpi-label">Pending Clinical Approvals</span>
            <span class="hr-badge ${counts.pendingApprovals > 0 ? 'hr-badge-amber' : 'hr-badge-green'}">Action Queue</span>
          </div>
          <div class="hr-kpi-value">${counts.pendingApprovals}</div>
          <div class="hr-kpi-sub">Care plans, programs, meds &amp; workflows</div>
        </div>

        <div class="hr-kpi-card" style="cursor:pointer;" onclick="Navigation.navigateTo('incidents')">
          <div class="hr-kpi-top">
            <span class="hr-kpi-label">Open Clinical Incidents</span>
            <span class="hr-badge ${counts.seriousIncidents > 0 ? 'hr-badge-red' : 'hr-badge-neutral'}">${counts.seriousIncidents} Serious</span>
          </div>
          <div class="hr-kpi-value">${counts.openIncidents}</div>
          <div class="hr-kpi-sub">${counts.pendingCapa} CAPA plan awaiting sign-off</div>
        </div>

        <div class="hr-kpi-card" style="cursor:pointer;" onclick="Navigation.navigateTo('quality', { tab: 'kpis' })">
          <div class="hr-kpi-top">
            <span class="hr-kpi-label">Quality Performance</span>
            <span class="hr-badge hr-badge-green">Approved KPIs</span>
          </div>
          <div class="hr-kpi-value">${counts.avgQualityPct != null ? counts.avgQualityPct + "%" : "N/A"}</div>
          <div class="hr-kpi-sub">Mean across ${approvedKpis.length} approved indicators</div>
        </div>
      </section>

      <!-- Main 2-Column Executive Layout -->
      <section class="mdir-exec-grid">
        <!-- LEFT COLUMN: Action Queue -->
        <div class="hr-card">
          <div class="hr-card-header">
            <div>
              <h3 class="hr-card-title">Action Queue</h3>
              <p class="hr-card-subtitle">Pending approvals, incident &amp; CAPA reviews, special access requests, and policy approvals</p>
            </div>
            <span class="hr-badge hr-badge-neutral">${actionQueue.length} items</span>
          </div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead>
                <tr>
                  <th>Governance Item</th>
                  <th>Department</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${actionQueue.length === 0 ? `
                  <tr><td colspan="5" style="text-align:center; padding:24px; color:#6B7280;">No pending clinical governance items.</td></tr>
                ` : actionQueue.map(item => `
                  <tr>
                    <td>
                      <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(item.title)}</div>
                      <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(item.category)} &bull; <span class="font-mono">${DataStore.escapeHtml(item.id)}</span></div>
                    </td>
                    <td>${DataStore.escapeHtml(item.department)}</td>
                    <td><span class="hr-badge ${item.priorityTone}">${DataStore.escapeHtml(item.priority)}</span></td>
                    <td><span class="hr-badge ${item.statusTone}">${DataStore.escapeHtml(item.status)}</span></td>
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('${item.route}')">${DataStore.escapeHtml(item.actionLabel)}</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- RIGHT COLUMN: Attention Required -->
        <div class="hr-card">
          <div class="hr-card-header">
            <div>
              <h3 class="hr-card-title">Attention Required</h3>
              <p class="hr-card-subtitle">Live governance exception counters</p>
            </div>
          </div>
          <div>
            ${this.renderAttentionRow("Critical Patient Safety Alerts", counts.criticalSafetyAlerts, "#DC2626", "incidents?severity=Critical")}
            ${this.renderAttentionRow("Unresolved Escalations", counts.unresolvedEscalations, "#DC2626", "incidents")}
            ${this.renderAttentionRow("Serious Open Incidents", counts.seriousIncidents, "#D97706", "incidents")}
            ${this.renderAttentionRow("Overdue Audit Follow-up Actions", counts.overdueFollowUps, "#D97706", "audits?tab=followups")}
            ${this.renderAttentionRow("Pending Special Access Requests", counts.pendingAccess, "#303030", "access")}
            ${this.renderAttentionRow("Pending / Missing Patient Consents", counts.pendingConsents, "#D97706", "consent?tab=pending")}
            ${this.renderAttentionRow("Policy Versions Awaiting Review", counts.pendingPolicyReviews, "#303030", "policies?tab=approvals")}
          </div>
          <div style="padding:12px 14px; border-top:1px solid #F3F4F6; background:#F9FAFB; font-size:11.5px; color:#6B7280;">
            Read-only oversight summary. Direct modification of patient treatment records or prescriptions is not permitted from dashboard cards.
          </div>
        </div>
      </section>

      <!-- Compact Quality Metrics Table -->
      <section class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Clinical Quality Metrics (${DataStore.escapeHtml(db.meta.reportingPeriod)})</h3>
            <p class="hr-card-subtitle">Approved configurable demonstration clinical indicators — click any row to open Quality Improvement</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('quality', { tab: 'kpis' })">
            Full KPI Tracker
          </button>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Clinical Quality Indicator</th>
                <th>Department</th>
                <th>Current Performance</th>
                <th>Internal Target</th>
                <th>Variance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${approvedKpis.map(k => {
                const m = DataStore.computeKpiMetrics(k);
                const badgeCls = m.tone === "green" ? "hr-badge-green" : (m.tone === "amber" ? "hr-badge-amber" : (m.tone === "red" ? "hr-badge-red" : "hr-badge-neutral"));
                return `
                  <tr style="cursor:pointer;" onclick="Navigation.navigateTo('quality', { tab: 'kpis', dept: '${encodeURIComponent(k.department)}' })">
                    <td>
                      <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(k.name)}</div>
                      <div class="mdir-progress-bar" style="max-width:220px;">
                        <div class="mdir-progress-fill ${m.tone}" style="width:${m.valid ? Math.min(100, Math.max(0, m.actual)) : 0}%"></div>
                      </div>
                    </td>
                    <td>${DataStore.escapeHtml(k.department)}</td>
                    <td class="font-mono" style="font-weight:600;">${DataStore.escapeHtml(m.actualDisplay)}</td>
                    <td class="font-mono">${k.target != null ? k.target + "%" : "—"}</td>
                    <td class="font-mono">${DataStore.escapeHtml(m.varianceDisplay)}</td>
                    <td><span class="hr-badge ${badgeCls}">${DataStore.escapeHtml(m.status)}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  },

  openCriticalAlertsDrawer() {
    const alerts = DataStore.get().safetyAlerts.filter(a => a.severity === "Critical" && a.status !== "Resolved");
    App.openDrawer(
      `Unresolved Critical Patient Safety Alerts (${alerts.length})`,
      `
        <div class="mdir-readonly-banner" style="background:#FEF2F2; border-color:#FECACA; color:#991B1B;">
          <i data-lucide="alert-octagon" style="width:15px;height:15px;flex-shrink:0;"></i>
          <span>Critical patient safety alerts cannot be silently dismissed. They resolve only upon formal governance review and closure.</span>
        </div>
        ${alerts.length === 0 ? `<p style="font-size:12.5px; color:#6B7280;">No unresolved critical patient safety alerts.</p>` : alerts.map(a => `
          <div style="border:1px solid #FECACA; border-left:3px solid #DC2626; border-radius:8px; padding:12px; margin-bottom:10px; background:#FFFFFF;">
            <div style="display:flex; justify-content:space-between; gap:8px; margin-bottom:4px;">
              <strong style="font-size:13px; color:#111827;">${DataStore.escapeHtml(a.title)}</strong>
              <span class="hr-badge hr-badge-red">${DataStore.escapeHtml(a.severity)}</span>
            </div>
            <div style="font-size:11.5px; color:#6B7280; margin-bottom:6px;">
              <span class="font-mono">${DataStore.escapeHtml(a.id)}</span> &bull; ${DataStore.escapeHtml(a.department)} &bull; ${DataStore.escapeHtml(a.escalationLevel)}
            </div>
            <div style="font-size:12.5px; color:#374151; margin-bottom:10px;">${DataStore.escapeHtml(a.summary)}</div>
            <button type="button" class="dash-v2-btn-red" onclick="App.closeDrawer(); Navigation.navigateTo('${a.incidentId ? `incidents?incidentId=${a.incidentId}` : `departments?dept=${encodeURIComponent(a.department)}`}')">
              ${a.incidentId ? 'Open Incident &amp; CAPA' : 'View Department'}
            </button>
          </div>
        `).join("")}
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`,
      "Patient Safety Escalations"
    );
  },

  renderAttentionRow(label, count, color, route) {
    return `
      <button type="button" class="mdir-attention-row" onclick="Navigation.navigateTo('${route}')">
        <div class="mdir-attention-left">
          <span class="mdir-attention-dot" style="background:${count > 0 ? color : '#D1D5DB'};"></span>
          <span style="font-size:13px; font-weight:500; color:#111827;">${DataStore.escapeHtml(label)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="hr-badge ${count > 0 ? (color === '#DC2626' ? 'hr-badge-red' : (color === '#D97706' ? 'hr-badge-amber' : 'hr-badge-neutral')) : 'hr-badge-green'}">${count}</span>
          <i data-lucide="chevron-right" style="width:14px; height:14px; color:#9CA3AF;"></i>
        </div>
      </button>
    `;
  },

  buildGovernanceActionQueue(db) {
    const items = [];

    db.clinicalApprovals
      .filter(r => r.status === "Pending Clinical Review" || r.status === "Re-Review Required")
      .forEach(r => {
        const tab = r.type === "High-Risk Medication" ? "medications" : (r.type === "Clinical Workflow" ? "workflows" : (r.type === "Care Program" ? "programs" : "careplans"));
        items.push({
          id: r.id,
          category: `Clinical Approval (${r.type})`,
          title: r.reference,
          department: r.department,
          priority: r.priority,
          priorityTone: r.priority === "Critical" ? "hr-badge-red" : (r.priority === "High" ? "hr-badge-amber" : "hr-badge-neutral"),
          status: r.status,
          statusTone: "hr-badge-amber",
          actionLabel: "Review",
          route: `approvals?tab=${tab}&requestId=${r.id}`
        });
      });

    db.clinicalIncidents
      .filter(i => i.capa && i.capa.status === "Pending Medical Director Review")
      .forEach(i => {
        items.push({
          id: i.id,
          category: "CAPA Review",
          title: `${i.category} — ${i.originalReport.summary.slice(0, 68)}...`,
          department: i.department,
          priority: i.severity,
          priorityTone: i.severity === "Critical" ? "hr-badge-red" : "hr-badge-amber",
          status: "Pending CAPA Approval",
          statusTone: "hr-badge-red",
          actionLabel: "Review CAPA",
          route: `incidents?tab=capa&incidentId=${i.id}`
        });
      });

    db.exceptionalAccessRequests
      .filter(r => r.status === "Pending First Approval" || r.status === "Pending Second Approval")
      .forEach(r => {
        items.push({
          id: r.id,
          category: "Exceptional Access",
          title: `${r.requesterName} -> ${r.patientId} (${r.requestedDurationHours}h)`,
          department: r.department,
          priority: "High",
          priorityTone: "hr-badge-amber",
          status: r.status,
          statusTone: "hr-badge-amber",
          actionLabel: "Review Access",
          route: `access?requestId=${r.id}`
        });
      });

    db.clinicalPolicies
      .filter(p => p.status === "Under Review" || p.status === "Submitted for Review" || p.status === "Approved")
      .forEach(p => {
        items.push({
          id: p.id,
          category: `Clinical Policy (${p.category})`,
          title: `${p.title} (v${p.currentVersion})`,
          department: p.department,
          priority: "Medium",
          priorityTone: "hr-badge-neutral",
          status: p.status,
          statusTone: p.status === "Approved" ? "hr-badge-green" : "hr-badge-amber",
          actionLabel: p.status === "Approved" ? "Publish" : "Review Policy",
          route: `policies?tab=approvals&policyId=${p.id}`
        });
      });

    return items.slice(0, 8);
  }
};

window.DashboardModule = DashboardModule;
