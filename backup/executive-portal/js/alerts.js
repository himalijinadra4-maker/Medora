/**
 * ALERTS.JS — EXECU-P1-003: Real-Time Non-Clinical Operational Alerts
 * Features: Tiered-Visibility Inbox, Alert Detail & Escalation History,
 * Persistent Urgent Indicators, and Policy Rule Configuration.
 */

const AlertsModule = {
  _filterSeverity: "ALL",
  _filterStatus: "ALL",
  _searchQuery: "",

  render(container, subTab = "", params = {}) {
    const user = Auth.getCurrentUser();
    const activeScope = DataStore.getActiveScope(user);
    const activeTab = subTab === "rules" ? "rules" : "inbox";

    const visibleAlerts = DataStore.getVisibleAlerts(user, activeScope);
    const urgentCount = visibleAlerts.filter(a => a.severity === "Urgent" && a.status !== "Resolved").length;
    const openCount = visibleAlerts.filter(a => a.status === "Open").length;
    const ackCount = visibleAlerts.filter(a => a.status === "Acknowledged").length;
    const escCount = visibleAlerts.filter(a => a.status === "Escalated").length;

    container.innerHTML = `
      <div class="hr-page-header">
        <div>
          <h1 class="hr-page-title">Real-Time Operational Alerts</h1>
          <p class="hr-page-subtitle">
            Non-clinical operational alerting (Branch, Department/Service &amp; Group) &bull; Viewing at <strong>${DataStore.escapeHtml(user.tierLabel)}</strong>
          </p>
        </div>
        <div class="hr-header-actions">
          ${user.tier === 3 ? `
            <button type="button" class="btn btn-secondary btn-sm" onclick="AlertsModule.simulatePolicyEscalation()" title="Simulates an approved policy escalation of a Tier 1 branch alert to Tier 3">
              <i data-lucide="arrow-up-right"></i> Demo: Escalate Tier-1 Alert to Group
            </button>
          ` : ""}
          ${user.canConfigureAlertRules ? `
            <button type="button" class="btn btn-primary btn-sm" onclick="AlertsModule.openRuleModal()">
              <i data-lucide="plus"></i> New Alert Rule
            </button>
          ` : ""}
        </div>
      </div>

      <div class="portal-tabs" role="tablist">
        <button type="button" class="portal-tab-btn ${activeTab === 'inbox' ? 'active' : ''}" onclick="Navigation.navigateTo('alerts/inbox')">
          <i data-lucide="inbox" style="width:14px; height:14px;"></i>
          <span>Alerts Inbox (${visibleAlerts.length})</span>
        </button>
        <button type="button" class="portal-tab-btn ${activeTab === 'rules' ? 'active' : ''}" onclick="Navigation.navigateTo('alerts/rules')">
          <i data-lucide="sliders-horizontal" style="width:14px; height:14px;"></i>
          <span>Rule Configuration (${(DataStore.get().alertRules || []).length})</span>
        </button>
      </div>

      ${activeTab === "rules" ? this.renderRulesTab(user) : this.renderInboxTab(user, visibleAlerts, { urgentCount, openCount, ackCount, escCount })}
    `;

    // Direct-link alertId guard & auto-open
    if (params.alertId) {
      const target = (DataStore.get().operationalAlerts || []).find(a => a.id === params.alertId);
      if (!target || !DataStore.canUserViewAlert(user, target, activeScope)) {
        App.showToast(
          "Tier Visibility Restricted",
          `Alert ${params.alertId} is not visible at your current tier/scope until an approved escalation occurs.`,
          "error"
        );
      } else {
        setTimeout(() => this.openAlertDetail(params.alertId), 30);
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  severityBadge(sev) {
    if (sev === "Urgent") return `<span class="hr-badge hr-badge-red"><i data-lucide="siren"></i> URGENT</span>`;
    if (sev === "High") return `<span class="hr-badge hr-badge-amber"><i data-lucide="alert-triangle"></i> HIGH</span>`;
    if (sev === "Medium") return `<span class="hr-badge hr-badge-blue"><i data-lucide="info"></i> MEDIUM</span>`;
    return `<span class="hr-badge hr-badge-neutral"><i data-lucide="check-circle"></i> LOW</span>`;
  },

  statusBadge(st) {
    if (st === "Open") return `<span class="hr-badge hr-badge-red">Open</span>`;
    if (st === "Acknowledged") return `<span class="hr-badge hr-badge-blue">Acknowledged</span>`;
    if (st === "Escalated") return `<span class="hr-badge hr-badge-amber">Escalated</span>`;
    return `<span class="hr-badge hr-badge-green">Resolved</span>`;
  },

  renderInboxTab(user, visibleAlerts, counts) {
    const filtered = visibleAlerts.filter(a => {
      if (this._filterSeverity !== "ALL" && a.severity !== this._filterSeverity) return false;
      if (this._filterStatus !== "ALL" && a.status !== this._filterStatus) return false;
      if (this._searchQuery) {
        const q = this._searchQuery.toLowerCase();
        if (!a.title.toLowerCase().includes(q) && !a.id.toLowerCase().includes(q) && !a.department.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="exec-summary-strip">
        <strong>Inbox Summary (Tier ${user.tier}):</strong>
        <strong>${counts.urgentCount} urgent</strong>, <strong>${counts.openCount} open</strong>, <strong>${counts.ackCount} acknowledged</strong>, and <strong>${counts.escCount} escalated</strong> operational alerts visible in your authorized scope. Lower-tier alerts remain hidden until an approved escalation occurs.
      </div>

      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Authorized Operational Alerts Inbox</h3>
            <p class="hr-card-subtitle">Only alerts routed to or escalated to Tier ${user.tier} within your authorized branch scope are displayed</p>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" class="form-control" style="width:200px; height:34px; font-size:12.5px;" placeholder="Filter alerts..." value="${DataStore.escapeHtml(this._searchQuery)}" oninput="AlertsModule.setFilter('search', this.value)">
            <select class="form-control" style="width:auto; height:34px; font-size:12.5px;" onchange="AlertsModule.setFilter('severity', this.value)">
              <option value="ALL" ${this._filterSeverity === 'ALL' ? 'selected' : ''}>All Severities</option>
              <option value="Urgent" ${this._filterSeverity === 'Urgent' ? 'selected' : ''}>Urgent</option>
              <option value="High" ${this._filterSeverity === 'High' ? 'selected' : ''}>High</option>
              <option value="Medium" ${this._filterSeverity === 'Medium' ? 'selected' : ''}>Medium</option>
              <option value="Low" ${this._filterSeverity === 'Low' ? 'selected' : ''}>Low</option>
            </select>
            <select class="form-control" style="width:auto; height:34px; font-size:12.5px;" onchange="AlertsModule.setFilter('status', this.value)">
              <option value="ALL" ${this._filterStatus === 'ALL' ? 'selected' : ''}>All States</option>
              <option value="Open" ${this._filterStatus === 'Open' ? 'selected' : ''}>Open</option>
              <option value="Acknowledged" ${this._filterStatus === 'Acknowledged' ? 'selected' : ''}>Acknowledged</option>
              <option value="Escalated" ${this._filterStatus === 'Escalated' ? 'selected' : ''}>Escalated</option>
              <option value="Resolved" ${this._filterStatus === 'Resolved' ? 'selected' : ''}>Resolved</option>
            </select>
          </div>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Alert ID</th>
                <th>Severity</th>
                <th>Operational Event</th>
                <th>Scope &amp; Dept</th>
                <th>State</th>
                <th>Time</th>
                <th style="text-align:right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:24px; color:#6B7280;">No authorized alerts match the current filter.</td></tr>
              ` : filtered.map(a => `
                <tr>
                  <td><code>${DataStore.escapeHtml(a.id)}</code></td>
                  <td>${this.severityBadge(a.severity)}</td>
                  <td>
                    <div style="font-weight:600; color:#111827;">${DataStore.escapeHtml(a.title)}</div>
                    <div style="font-size:12px; color:#6B7280;">${DataStore.escapeHtml(a.summary)}</div>
                  </td>
                  <td>
                    <div><strong>${DataStore.escapeHtml(a.scopeType)}:</strong> ${DataStore.escapeHtml(a.branchId === 'GROUP' ? 'All Group' : a.branchId)}</div>
                    <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(a.department)}</div>
                  </td>
                  <td>${this.statusBadge(a.status)}</td>
                  <td style="white-space:nowrap; font-size:12px; color:#6B7280;">${DataStore.formatDateTime(a.createdAt)}</td>
                  <td style="text-align:right; white-space:nowrap;">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="AlertsModule.openAlertDetail('${a.id}')">Inspect &amp; History</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderRulesTab(user) {
    const rules = DataStore.get().alertRules || [];
    return `
      <div class="exec-callout info">
        <i data-lucide="info"></i>
        <div>
          <strong>Demo Policy Rules:</strong> When a live Medora Policy Engine is unavailable, rules below operate in clearly labelled demo mode.
          ${!user.canConfigureAlertRules ? ` Your current role (<strong>${DataStore.escapeHtml(user.role)}</strong>) has <strong>read-only</strong> visibility.` : ""}
        </div>
      </div>
      <div class="hr-card">
        <div class="hr-card-header">
          <div>
            <h3 class="hr-card-title">Operational Alert Routing &amp; Escalation Rules</h3>
            <p class="hr-card-subtitle">Defines trigger conditions, severity, scope, routing destination, and escalation thresholds</p>
          </div>
          ${user.canConfigureAlertRules ? `<button type="button" class="btn btn-primary btn-sm" onclick="AlertsModule.openRuleModal()">+ Add Demo Rule</button>` : ""}
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th>Rule ID</th>
                <th>Rule Name &amp; Trigger</th>
                <th>Severity</th>
                <th>Scope</th>
                <th>Routing Destination</th>
                <th>Escalation Condition</th>
                <th>Status</th>
                ${user.canConfigureAlertRules ? `<th style="text-align:right;">Edit</th>` : ""}
              </tr>
            </thead>
            <tbody>
              ${rules.map(r => `
                <tr>
                  <td><code>${DataStore.escapeHtml(r.id)}</code></td>
                  <td>
                    <div style="font-weight:600;">${DataStore.escapeHtml(r.name)}</div>
                    <div style="font-size:12px; color:#6B7280;">${DataStore.escapeHtml(r.trigger)}</div>
                  </td>
                  <td>${this.severityBadge(r.severity)}</td>
                  <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(r.scope)}</span></td>
                  <td style="font-size:12.5px;">${DataStore.escapeHtml(r.routingDestination)}</td>
                  <td style="font-size:12.5px;">${DataStore.escapeHtml(r.escalationCondition)}</td>
                  <td><span class="hr-badge ${r.enabled ? 'hr-badge-green' : 'hr-badge-neutral'}">${r.enabled ? 'Active (Demo)' : 'Disabled'}</span></td>
                  ${user.canConfigureAlertRules ? `
                    <td style="text-align:right;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="AlertsModule.openRuleModal('${r.id}')">Edit</button>
                    </td>
                  ` : ""}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openAlertDetail(alertId) {
    const user = Auth.getCurrentUser();
    const activeScope = DataStore.getActiveScope(user);
    const alert = (DataStore.get().operationalAlerts || []).find(a => a.id === alertId);
    if (!alert || !DataStore.canUserViewAlert(user, alert, activeScope)) {
      App.showToast("Access Denied", "Alert is outside your authorized tier or branch scope.", "error");
      return;
    }

    const body = `
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:12px; flex-wrap:wrap;">
        ${this.severityBadge(alert.severity)}
        ${this.statusBadge(alert.status)}
        <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(alert.scopeType)}: ${DataStore.escapeHtml(alert.branchId)}</span>
      </div>
      <div style="font-size:13px; color:#374151; line-height:1.55; margin-bottom:14px;">
        <strong>Department/Service:</strong> ${DataStore.escapeHtml(alert.department)}<br>
        <strong>Triggered:</strong> ${DataStore.formatDateTime(alert.createdAt)}<br>
        <strong>Policy Rule:</strong> <code>${DataStore.escapeHtml(alert.policyRuleId)}</code><br>
        <strong>Summary:</strong> ${DataStore.escapeHtml(alert.summary)}
      </div>

      ${alert.status !== "Resolved" ? `
        <div class="hr-card" style="background:#F9FAFB; margin-bottom:16px; padding:14px;">
          <label for="alertActionNote" style="display:block; font-size:12px; font-weight:600; margin-bottom:6px;">Action / Escalation / Resolution Note</label>
          <textarea id="alertActionNote" class="form-control" rows="2" placeholder="Document action taken, escalation reason, or resolution summary..."></textarea>
          <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
            ${alert.status === "Open" ? `<button type="button" class="btn btn-secondary btn-sm" onclick="AlertsModule.handleAction('${alert.id}', 'ack')">Acknowledge</button>` : ""}
            ${user.tier < 3 ? `<button type="button" class="btn btn-secondary btn-sm" onclick="AlertsModule.handleAction('${alert.id}', 'escalate')">Escalate to Tier 3</button>` : ""}
            <button type="button" class="btn btn-primary btn-sm" onclick="AlertsModule.handleAction('${alert.id}', 'resolve')">Resolve Alert</button>
          </div>
        </div>
      ` : ""}

      <h4 style="font-size:13px; font-weight:700; margin-bottom:10px;">Escalation &amp; Action History</h4>
      <div>
        ${(alert.escalationHistory || []).map(h => `
          <div class="exec-timeline-item">
            <div class="exec-timeline-dot"></div>
            <div style="font-size:12.5px; font-weight:600; color:#111827;">${DataStore.escapeHtml(h.action)}</div>
            <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(h.actor)} &bull; ${DataStore.formatDateTime(h.timestamp)}</div>
            <div style="font-size:12px; color:#374151; margin-top:2px;">${DataStore.escapeHtml(h.note)}</div>
          </div>
        `).join("")}
      </div>
    `;

    App.openDrawer(`Operational Alert • ${alert.id}`, alert.title, body, `
      <button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>
    `);
  },

  handleAction(alertId, kind) {
    const user = Auth.getCurrentUser();
    const noteEl = document.getElementById("alertActionNote");
    const note = noteEl ? noteEl.value.trim() : "";

    let res;
    if (kind === "ack") {
      res = DataStore.acknowledgeAlert(user, alertId, note);
    } else if (kind === "escalate") {
      res = DataStore.escalateAlert(user, alertId, 3, note || "Escalated by authorized director");
    } else if (kind === "resolve") {
      res = DataStore.resolveAlert(user, alertId, note);
    }

    if (!res || !res.ok) {
      App.showToast("Action Blocked", (res && res.error) || "Unable to update alert.", "error");
      return;
    }

    App.showToast("Alert Updated", `${alertId} marked ${res.alert.status}.`, "success");
    App.renderUrgentBanner();
    Navigation.updateSidebarBadges();
    this.openAlertDetail(alertId);
    Navigation.handleHashChange();
  },

  quickAcknowledge(alertId) {
    const user = Auth.getCurrentUser();
    const res = DataStore.acknowledgeAlert(user, alertId, "Quick acknowledged from persistent urgent banner.");
    if (res.ok) {
      App.showToast("Urgent Alert Acknowledged", `${alertId} acknowledged. Remains tracked until resolved.`, "info");
      App.renderUrgentBanner();
      Navigation.updateSidebarBadges();
      Navigation.handleHashChange();
    }
  },

  simulatePolicyEscalation() {
    const res = DataStore.escalateAlert(
      null,
      "ALT-9003",
      3,
      "Policy RULE-03 SLA breached (>60m outage) — approved escalation to Tier 3 Executive."
    );
    if (res.ok) {
      App.showToast("Escalation Simulated", "ALT-9003 escalated from Tier 1 to Tier 3 and is now visible in your inbox.", "warning");
      Navigation.updateSidebarBadges();
      Navigation.handleHashChange();
    }
  },

  openRuleModal(ruleId = null) {
    const user = Auth.getCurrentUser();
    if (!user.canConfigureAlertRules) {
      App.showToast("Access Denied", "Rule configuration requires Executive – Group Owner permissions.", "error");
      return;
    }
    const existing = ruleId ? (DataStore.get().alertRules || []).find(r => r.id === ruleId) : null;
    App.openModal(existing ? `Edit Demo Rule (${existing.id})` : "Create Demo Alert Rule", `
      <form id="alertRuleForm" onsubmit="AlertsModule.saveRuleSubmit(event, '${existing ? existing.id : ''}')">
        <div class="hr-auth-field">
          <label>Rule Name</label>
          <input type="text" id="ruleName" class="form-control" value="${DataStore.escapeHtml(existing ? existing.name : '')}" required>
        </div>
        <div class="hr-auth-field">
          <label>Trigger Condition</label>
          <input type="text" id="ruleTrigger" class="form-control" value="${DataStore.escapeHtml(existing ? existing.trigger : '')}" required>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="hr-auth-field">
            <label>Severity</label>
            <select id="ruleSeverity" class="form-control">
              ${["Urgent", "High", "Medium", "Low"].map(s => `<option value="${s}" ${existing && existing.severity === s ? 'selected' : ''}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Scope</label>
            <select id="ruleScope" class="form-control">
              ${["Branch", "Department/Service", "Group"].map(s => `<option value="${s}" ${existing && existing.scope === s ? 'selected' : ''}>${s}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="hr-auth-field">
          <label>Routing Destination</label>
          <input type="text" id="ruleRouting" class="form-control" value="${DataStore.escapeHtml(existing ? existing.routingDestination : 'Tier 2 -> Tier 3 (Group Owner)')}" required>
        </div>
        <div class="hr-auth-field">
          <label>Escalation Condition</label>
          <input type="text" id="ruleEscCondition" class="form-control" value="${DataStore.escapeHtml(existing ? existing.escalationCondition : 'Unacknowledged > 15 minutes')}" required>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="alertRuleForm" class="btn btn-primary">Save Demo Rule</button>
    `);
  },

  saveRuleSubmit(e, ruleId) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const res = DataStore.saveAlertRule(user, {
      id: ruleId || undefined,
      name: document.getElementById("ruleName").value,
      trigger: document.getElementById("ruleTrigger").value,
      severity: document.getElementById("ruleSeverity").value,
      scope: document.getElementById("ruleScope").value,
      routingDestination: document.getElementById("ruleRouting").value,
      escalationCondition: document.getElementById("ruleEscCondition").value,
      enabled: true
    });
    if (!res.ok) {
      App.showToast("Error", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Demo Rule Saved", `${res.rule.id}: ${res.rule.name}`, "success");
    Navigation.handleHashChange();
  },

  setFilter(kind, value) {
    if (kind === "severity") this._filterSeverity = value;
    if (kind === "status") this._filterStatus = value;
    if (kind === "search") this._searchQuery = value;
    Navigation.handleHashChange();
  }
};

window.AlertsModule = AlertsModule;
