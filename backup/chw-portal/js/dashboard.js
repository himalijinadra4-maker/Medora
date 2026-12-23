/**
 * DASHBOARD.JS — MODULE 02: CHW DASHBOARD (CHW-P1-002)
 * Uses exact Medora Nurse Portal dash-v2-* layout, cards, alert bar & typography.
 */

const Dashboard = {
  _activeFilter: "",

  _visitPill(status) {
    const s = String(status || "").toLowerCase();
    if (s === "completed") return "ready";
    if (s === "in progress") return "progress";
    if (s === "overdue" || s === "missed") return "critical";
    return "pending";
  },

  _priorityPill(priority) {
    const p = String(priority || "").toLowerCase();
    if (p === "critical" || p === "urgent" || p === "high") return "critical";
    if (p === "medium") return "pending";
    return "default";
  },

  render(container, filter = "") {
    if (!container) return;
    this._activeFilter = filter || "";

    const prof = DataStore.getProfile();
    const today = DataStore.todayISO();
    const visits = DataStore.getVisits().filter(v => v.scheduledDate === today || DataStore.isVisitOverdue(v));
    const overdueVisitsCount = visits.filter(v => DataStore.isVisitOverdue(v)).length;
    const tasks = DataStore.getTasks().filter(t => !["Completed", "Cancelled"].includes(t.status));
    const alerts = DataStore.getAlerts().filter(a => a.status !== "Resolved");
    const urgentAlerts = alerts.filter(a => a.priority === "Critical" || a.severity === "Urgent");
    const referrals = DataStore.getReferrals();
    const pendingRefs = referrals.filter(r => !["Completed", "Cancelled", "Draft", "Rejected"].includes(r.status));
    const sync = DataStore.getSyncState();
    const offline = DataStore.isEffectivelyOffline();
    const outdated = DataStore.isDataOutdated();
    const esc = DataStore.escapeHtml;

    const topAlert = urgentAlerts[0] || alerts[0] || null;
    const alertBarHtml = topAlert ? `
      <div class="dash-v2-alert-bar">
        <div class="dash-v2-alert-left">
          <i data-lucide="alert-triangle"></i>
          <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
            <strong>${topAlert.priority === 'Critical' || topAlert.severity === 'Urgent' ? 'CRITICAL ALERT:' : 'ACTIVE ALERT:'}</strong>
            ${esc(topAlert.patientName)} &mdash; ${esc(topAlert.title)}
          </span>
        </div>
        <div class="dash-v2-alert-actions">
          <button type="button" class="dash-v2-btn-red" onclick="window.location.hash='#tasks-alerts/alert/${esc(topAlert.id)}'">
            Review Alert
          </button>
          <button type="button" class="dash-v2-btn-white" onclick="window.location.hash='#tasks-alerts/alerts'">
            Open Alerts
          </button>
        </div>
      </div>
    ` : "";

    const headerHtml = `
      <div class="dash-v2-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>Today's Community Health Workspace</h1>
          <p>
            <strong>${esc(prof.shift)}</strong> &middot; Area: <strong>${esc(prof.area)}</strong> &middot; Supervisor: <strong>${esc(prof.supervisor)}</strong>
            &middot; Last synced: <strong>${esc(DataStore.formatDateTime(sync.lastSyncedAt))}</strong>
            ${sync.pendingQueue.length > 0 ? ` &middot; <strong>${sync.pendingQueue.length} pending upload(s)</strong>` : ""}
            ${offline ? ` &middot; <strong>Offline</strong>` : ""}
            ${outdated ? ` &middot; <strong>Data outdated</strong>` : ""}
          </p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="window.location.hash='#households/new'" style="display:inline-flex; align-items:center; gap:6px;">
          <i data-lucide="plus" style="width:14px; height:14px;"></i>
          <span>Register Household</span>
        </button>
      </div>
    `;

    // EXACT NURSE PORTAL 4-CARD KPI GRID
    const kpisHtml = `
      <div class="dash-v2-kpi-grid" style="grid-template-columns: repeat(4, minmax(0, 1fr));">
        <div class="dash-v2-kpi" onclick="Dashboard.openFilter('visits')" role="button" tabindex="0">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Today's Visits</span>
            <div class="dash-v2-kpi-icon ${overdueVisitsCount ? 'critical' : ''}"><i data-lucide="calendar-check"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${overdueVisitsCount ? 'critical' : ''}">${visits.length}</div>
          <div class="dash-v2-kpi-sub">${overdueVisitsCount} overdue &middot; ${visits.filter(v => v.status === 'Completed').length} completed</div>
        </div>

        <div class="dash-v2-kpi" onclick="Dashboard.openFilter('tasks')" role="button" tabindex="0">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Tasks</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="list-checks"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${tasks.length}</div>
          <div class="dash-v2-kpi-sub">${tasks.filter(t => t.priority === 'High').length} high priority</div>
        </div>

        <div class="dash-v2-kpi" onclick="Dashboard.openFilter('alerts')" role="button" tabindex="0">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Active Alerts</span>
            <div class="dash-v2-kpi-icon ${urgentAlerts.length ? 'critical' : ''}"><i data-lucide="bell-ring"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${urgentAlerts.length ? 'critical' : ''}">${alerts.length}</div>
          <div class="dash-v2-kpi-sub">${urgentAlerts.length} urgent requiring review</div>
        </div>

        <div class="dash-v2-kpi" onclick="Dashboard.openFilter('referrals')" role="button" tabindex="0">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Referrals</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="send"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${pendingRefs.length}</div>
          <div class="dash-v2-kpi-sub">${referrals.filter(r => r.status !== 'Draft').length} total submitted</div>
        </div>
      </div>
    `;

    // Main Dashboard Sections using Nurse Portal dash-v2-card structure
    const visitsTableHtml = visits.length ? `
      <div class="chw-table-wrap" style="border:none; border-radius:0;">
        <table class="chw-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Patient / Household</th>
              <th>Area / Address</th>
              <th>Purpose</th>
              <th>Status</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${visits.slice(0, 4).map(v => {
              const overdue = DataStore.isVisitOverdue(v);
              const label = overdue ? "Overdue" : v.status;
              return `
                <tr>
                  <td><strong>${esc(v.scheduledTime)}</strong></td>
                  <td>
                    <div style="font-weight:600; color:#111827;">${esc(v.patientName)}</div>
                    <div style="font-size:11px; color:#6B7280;">${esc(v.householdName)}</div>
                  </td>
                  <td style="color:#4B5563;">${esc(v.address)}</td>
                  <td>${esc(v.purpose)}</td>
                  <td><span class="dash-v2-status-pill ${this._visitPill(label)}"><span class="dash-v2-status-dot"></span> ${esc(label)}</span></td>
                  <td style="text-align:right;">
                    <button type="button" class="dash-v2-btn-white" onclick="Dashboard.viewVisitDetails('${esc(v.id)}')">View Details</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      <div class="chw-mobile-cards" style="padding:12px;">
        ${visits.slice(0, 4).map(v => {
          const overdue = DataStore.isVisitOverdue(v);
          const label = overdue ? "Overdue" : v.status;
          return `
            <div class="chw-hh-card ${overdue ? 'is-overdue' : ''}">
              <div class="chw-hh-card-head">
                <div><strong>${esc(v.patientName)}</strong><div class="secondary-info">${esc(v.scheduledTime)} &middot; ${esc(v.householdName)}</div></div>
                <span class="dash-v2-status-pill ${this._visitPill(label)}"><span class="dash-v2-status-dot"></span> ${esc(label)}</span>
              </div>
              <div class="chw-list-meta" style="margin-bottom:8px;">${esc(v.purpose)} &middot; ${esc(v.address)}</div>
              <button type="button" class="dash-v2-btn-white" style="width:100%;" onclick="Dashboard.viewVisitDetails('${esc(v.id)}')">View Details</button>
            </div>
          `;
        }).join("")}
      </div>
    ` : `<div class="chw-empty-state"><i data-lucide="calendar-off"></i><strong>No visits scheduled today</strong></div>`;

    const tasksHtml = tasks.length ? tasks.slice(0, 4).map(t => `
      <div class="chw-list-item">
        <div class="chw-list-main">
          <div class="chw-list-title">${esc(t.name)}</div>
          <div class="chw-list-meta">${esc(t.patientName || "—")} &middot; Due ${esc(t.dueDate)}</div>
        </div>
        <div class="chw-list-side">
          <span class="dash-v2-status-pill ${this._priorityPill(t.priority)}"><span class="dash-v2-status-dot"></span> ${esc(t.priority)}</span>
        </div>
      </div>
    `).join("") : `<div class="chw-empty-state"><strong>No pending tasks</strong></div>`;

    const alertsRefHtml = `
      ${alerts.slice(0, 2).map(a => `
        <div class="chw-list-item ${a.priority === 'Critical' || a.severity === 'Urgent' ? 'is-urgent' : ''}">
          <div class="chw-list-main">
            <div class="chw-list-title">${esc(a.title)}</div>
            <div class="chw-list-meta"><strong>${esc(a.patientName)}</strong> &middot; ${esc(a.detail)}</div>
          </div>
          <span class="dash-v2-status-pill ${this._priorityPill(a.priority || a.severity)}"><span class="dash-v2-status-dot"></span> ${esc(a.priority || a.severity)}</span>
        </div>
      `).join("")}
      ${pendingRefs.slice(0, 2).map(r => `
        <div class="chw-list-item">
          <div class="chw-list-main">
            <div class="chw-list-title">${esc(r.patientName)} &middot; ${esc(r.type)} Referral</div>
            <div class="chw-list-meta">${esc(r.destination || r.facility)}</div>
          </div>
          <span class="dash-v2-status-pill pending"><span class="dash-v2-status-dot"></span> ${esc(r.status)}</span>
        </div>
      `).join("")}
      ${(!alerts.length && !pendingRefs.length) ? `<div class="chw-empty-state"><strong>No active alerts or referrals</strong></div>` : ""}
    `;

    container.innerHTML = `
      <div class="fade-in">
        ${alertBarHtml}
        ${headerHtml}
        ${kpisHtml}

        <div class="dash-v2-card" style="margin-bottom:16px;">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="calendar-check"></i>
              <span>Today's Assigned Visits (${visits.length})</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="window.location.hash='#visits/today'">View All</button>
          </div>
          ${visitsTableHtml}
        </div>

        <div class="chw-dash-grid">
          <div class="dash-v2-card">
            <div class="dash-v2-card-head">
              <div class="dash-v2-card-title">
                <i data-lucide="check-square"></i>
                <span>Pending Tasks (${tasks.length})</span>
              </div>
              <button type="button" class="dash-v2-btn-white" onclick="window.location.hash='#tasks-alerts/tasks'">View All</button>
            </div>
            ${tasksHtml}
          </div>

          <div class="dash-v2-card">
            <div class="dash-v2-card-head">
              <div class="dash-v2-card-title">
                <i data-lucide="bell-ring"></i>
                <span>Important Alerts &amp; Referrals</span>
              </div>
              <button type="button" class="dash-v2-btn-white" onclick="window.location.hash='#tasks-alerts/alerts'">View Alerts</button>
            </div>
            ${alertsRefHtml}
          </div>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openFilter(filter) {
    if (filter === "visits") { window.location.hash = "#visits/today"; return; }
    if (filter === "referrals") { window.location.hash = "#referrals/active"; return; }
    if (filter === "tasks") { window.location.hash = "#tasks-alerts/tasks"; return; }
    if (filter === "alerts") { window.location.hash = "#tasks-alerts/alerts"; return; }
    window.location.hash = "#dashboard";
  },

  viewVisitDetails(visitId) {
    const v = DataStore.getVisitById(visitId);
    if (!v) return;
    const esc = DataStore.escapeHtml;
    const overdue = DataStore.isVisitOverdue(v);
    App.openModal(
      "Visit Details",
      `
      <div style="display:flex; flex-direction:column; gap:10px; font-size:12.5px;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong style="font-size:14px;">${esc(v.patientName)}</strong>
          <span class="dash-v2-status-pill ${this._visitPill(overdue ? 'Overdue' : v.status)}"><span class="dash-v2-status-dot"></span> ${esc(overdue ? "Overdue" : v.status)}</span>
        </div>
        <div class="chw-form-grid">
          <div><div class="secondary-info">Household</div><strong>${esc(v.householdName)} (${esc(v.householdId)})</strong></div>
          <div><div class="secondary-info">Scheduled Time</div><strong>${esc(v.scheduledTime)}</strong></div>
          <div style="grid-column:1 / -1;"><div class="secondary-info">Address</div><strong>${esc(v.address)}</strong></div>
          <div style="grid-column:1 / -1;"><div class="secondary-info">Purpose</div><strong>${esc(v.purpose)}</strong></div>
          <div style="grid-column:1 / -1;"><div class="secondary-info">Notes</div><span>${esc(v.notes || "No notes recorded.")}</span></div>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeModal()">Close</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="App.closeModal(); window.location.hash='#visits/view/${esc(v.id)}'">Open Visit</button>
      `
    );
  }
};

window.Dashboard = Dashboard;
