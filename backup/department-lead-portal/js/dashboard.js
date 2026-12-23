/**
 * DASHBOARD.JS — DLEAD-P1-002: DEPARTMENT DASHBOARD
 * Uses Medora Nurse Portal .dash-v2-* layout, KPI cards, and table components.
 * Scoped exclusively to the logged-in Department Lead's assigned department.
 */

const DashboardModule = {
  render(container) {
    if (!container) return;

    const prof = DataStore.getProfile();
    const hosp = DataStore.getActiveHospital();
    const data = SharedService.get();
    const metrics = SharedService.getDashboardMetrics();
    const today = SharedService.todayIso();
    const alerts = SharedService.getDepartmentAlerts();

    const employees = SharedService.getEmployees().filter(e => e.active);
    const onDutyList = employees
      .map(e => ({
        emp: e,
        avail: SharedService.getEffectiveAvailability(e, today),
        cell: SharedService.getRosterCell(e.id, today)
      }))
      .filter(item => item.avail === "On Duty" || item.avail === "Available");

    const pendingTasksList = data.tasks.filter(t => !["Completed", "Cancelled"].includes(t.status));
    const overdueCount = pendingTasksList.filter(t => SharedService.isTaskOverdue(t)).length;
    const lastUpdatedStr = metrics.lastUpdated
      ? new Date(metrics.lastUpdated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "Just now";

    container.innerHTML = `
      <!-- DASHBOARD HEADER (NURSE PORTAL .dash-v2-header) -->
      <div class="dash-v2-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>${this._esc(prof.department)} &mdash; Department Dashboard</h1>
          <p>
            Welcome, <strong>${this._esc(prof.name)}</strong> (${this._esc(prof.role)})
            &middot; <strong>${this._esc(hosp)}</strong>
            &middot; Last updated: <strong>${lastUpdatedStr}</strong>
          </p>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <button type="button" class="dash-v2-btn-white" onclick="DashboardModule.refreshDashboard()">
            <i data-lucide="refresh-cw" style="width:13px; height:13px;"></i> Refresh
          </button>
        </div>
      </div>

      <!-- 1. KPI SUMMARY CARDS (NURSE PORTAL .dash-v2-kpi-grid) -->
      <div class="dash-v2-kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));">
        <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secStaffOnDuty')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Staff On Duty</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${metrics.staffOnDuty}</div>
          <div class="dash-v2-kpi-sub">of ${metrics.totalActiveStaff} active staff</div>
        </div>

        <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secPatientQueue')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Patients Waiting</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="user-plus"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${metrics.patientsWaiting}</div>
          <div class="dash-v2-kpi-sub">${data.patientQueue.filter(p => p.status === 'Delayed' || p.priority === 'Emergency').length} urgent / delayed</div>
        </div>

        <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secPendingTasks')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Tasks</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="list-checks"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${metrics.pendingTasks}</div>
          <div class="dash-v2-kpi-sub">${overdueCount} overdue</div>
        </div>

        <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secDeptAlerts')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Active Alerts</span>
            <div class="dash-v2-kpi-icon ${metrics.activeAlerts > 0 ? 'critical' : ''}"><i data-lucide="alert-triangle"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${metrics.activeAlerts > 0 ? 'critical' : ''}">${metrics.activeAlerts}</div>
          <div class="dash-v2-kpi-sub">Department notices</div>
        </div>

        ${metrics.departmentHasBeds ? `
          <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secBedStatus')">
            <div class="dash-v2-kpi-top">
              <span class="dash-v2-kpi-title">Available Beds</span>
              <div class="dash-v2-kpi-icon"><i data-lucide="bed-double"></i></div>
            </div>
            <div class="dash-v2-kpi-val">${metrics.availableBeds}</div>
            <div class="dash-v2-kpi-sub">of ${metrics.bedTotals.total} total beds</div>
          </div>

          <div class="dash-v2-kpi" onclick="DashboardModule.scrollToSection('secBedStatus')">
            <div class="dash-v2-kpi-top">
              <span class="dash-v2-kpi-title">Bed Occupancy %</span>
              <div class="dash-v2-kpi-icon"><i data-lucide="activity"></i></div>
            </div>
            <div class="dash-v2-kpi-val">${metrics.bedOccupancyPct}%</div>
            <div class="dash-v2-kpi-sub">${metrics.bedTotals.occupied} occupied beds</div>
          </div>
        ` : ""}
      </div>

      <!-- 2. STAFF ON DUTY & 5. DEPARTMENT ALERTS (align-items:start prevents card stretching) -->
      <div style="display:grid; grid-template-columns: 1.4fr 1fr; gap: 16px; margin-bottom: 16px; align-items: start;">
        <div class="dash-v2-card" id="secStaffOnDuty">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="users"></i>
              <span>Staff On Duty</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('staff-management', { tab: 'staff-members' })">
              View All Staff
            </button>
          </div>
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Staff Name</th>
                  <th style="padding:10px 14px;">Designation</th>
                  <th style="padding:10px 14px;">Assigned Shift</th>
                  <th style="padding:10px 14px;">Assigned Area</th>
                  <th style="padding:10px 14px;">Availability</th>
                </tr>
              </thead>
              <tbody>
                ${onDutyList.length === 0 ? `
                  <tr><td colspan="5" style="text-align:center; padding:22px; color:var(--text-muted);">No staff currently on duty.</td></tr>
                ` : onDutyList.slice(0, 4).map(({ emp, avail, cell }) => `
                  <tr style="cursor:default;">
                    <td style="padding:10px 14px; font-weight:600; color:var(--text-primary);">${this._esc(emp.name)}</td>
                    <td style="padding:10px 14px;">${this._esc(emp.designation)}</td>
                    <td style="padding:10px 14px;">${this._esc(cell.shift !== 'Unassigned' ? cell.shift : emp.currentShift)}</td>
                    <td style="padding:10px 14px;">${this._esc(cell.area || emp.assignedArea)}</td>
                    <td style="padding:10px 14px;">
                      <span class="dl-shift-pill ${avail === 'On Duty' ? 'dl-shift-general' : 'dl-shift-morning'}">${this._esc(avail)}</span>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="dash-v2-card" id="secDeptAlerts">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="alert-triangle"></i>
              <span>Department Alerts (${alerts.length})</span>
            </div>
          </div>
          <div class="dash-v2-attn-list">
            ${alerts.length === 0 ? `
              <div style="text-align:center; padding:20px 14px; color:var(--text-muted);">
                No active department alerts.
              </div>
            ` : alerts.slice(0, 3).map(a => `
              <div class="dash-v2-attn-item">
                <div style="min-width:0; flex:1;">
                  <div class="dash-v2-attn-head">
                    <span class="dash-v2-attn-title">${this._esc(a.severity)}: ${this._esc(a.category)}</span>
                    <span class="dash-v2-attn-pid">${this._esc(a.timestamp)}</span>
                  </div>
                  <div class="dash-v2-attn-patient">${this._esc(a.title)}</div>
                  <div class="dash-v2-attn-desc">${this._esc(a.detail)}</div>
                </div>
                <button type="button" class="dash-v2-btn-white" style="padding:5px 10px; font-size:11.5px; flex-shrink:0;" onclick="DashboardModule.viewAlertDetails('${a.id}')">
                  View Details
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      </div>

      <!-- 3. PATIENT QUEUE & 4. PENDING TASKS -->
      <div style="display:grid; grid-template-columns: 1.2fr 1fr; gap: 16px; margin-bottom: 16px; align-items: start;">
        <div class="dash-v2-card" id="secPatientQueue">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="clipboard-list"></i>
              <span>Patient Queue</span>
            </div>
            <span class="secondary-info">Urgent &amp; delayed highlighted</span>
          </div>
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Token</th>
                  <th style="padding:10px 12px;">Patient Name</th>
                  <th style="padding:10px 12px;">Assigned Doctor</th>
                  <th style="padding:10px 12px;">Wait</th>
                  <th style="padding:10px 12px;">Priority</th>
                  <th style="padding:10px 12px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${data.patientQueue.slice(0, 4).map(p => {
                  const rowCls = p.priority === "Emergency" || p.priority === "Urgent" ? "dl-row-urgent" : (p.status === "Delayed" ? "dl-row-delayed" : "");
                  return `
                    <tr class="${rowCls}" style="cursor:default;">
                      <td style="padding:10px 12px; font-weight:600; font-family:'JetBrains Mono', monospace;">${this._esc(p.token)}</td>
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(p.patientName)}</td>
                      <td style="padding:10px 12px;">${this._esc(p.assignedDoctor)}</td>
                      <td style="padding:10px 12px;">${p.waitingMinutes} min</td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${p.priority === 'Emergency' ? 'dl-shift-leave' : p.priority === 'Urgent' ? 'dl-shift-evening' : 'dl-shift-off'}">${this._esc(p.priority)}</span>
                      </td>
                      <td style="padding:10px 12px; font-weight:500;">${this._esc(p.status)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="dash-v2-card" id="secPendingTasks">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="check-square"></i>
              <span>Pending Tasks (${pendingTasksList.length})</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('tasks')">Open Tasks</button>
          </div>
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Task Name</th>
                  <th style="padding:10px 12px;">Assigned Staff</th>
                  <th style="padding:10px 12px;">Due</th>
                  <th style="padding:10px 12px;">Priority</th>
                  <th style="padding:10px 12px;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${pendingTasksList.length === 0 ? `
                  <tr><td colspan="5" style="text-align:center; padding:22px; color:var(--text-muted);">All department tasks completed.</td></tr>
                ` : pendingTasksList.slice(0, 4).map(t => {
                  const overdue = SharedService.isTaskOverdue(t);
                  return `
                    <tr class="${overdue ? 'dl-row-delayed' : ''}" style="cursor:default;">
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(t.taskName)}</td>
                      <td style="padding:10px 12px;">${this._esc(t.assignedStaff)}</td>
                      <td style="padding:10px 12px; white-space:nowrap;">${this._esc(t.dueTime)}</td>
                      <td style="padding:10px 12px;">${this._esc(t.priority)}</td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${overdue ? 'dl-shift-leave' : 'dl-shift-off'}">${overdue ? 'Overdue' : this._esc(t.status)}</span>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- 6. BED STATUS (HIDDEN IF DEPARTMENT HAS NO BEDS) & 7. DEPARTMENT KPIs -->
      <div style="display:grid; grid-template-columns: ${metrics.departmentHasBeds ? '1.35fr 1fr' : '1fr'}; gap: 16px; align-items: start;">
        ${metrics.departmentHasBeds ? `
          <div class="dash-v2-card" id="secBedStatus">
            <div class="dash-v2-card-head">
              <div class="dash-v2-card-title">
                <i data-lucide="bed-double"></i>
                <span>Bed Status (Ward-Wise)</span>
              </div>
              <span class="secondary-info">
                Total: <strong>${metrics.bedTotals.total}</strong> &bull;
                Occupied: <strong>${metrics.bedTotals.occupied}</strong> &bull;
                Available: <strong>${metrics.bedTotals.available}</strong>
              </span>
            </div>
            <div class="table-responsive">
              <table class="cp-table">
                <thead>
                  <tr>
                    <th style="padding:10px 12px;">Ward / Area</th>
                    <th style="padding:10px 12px;">Total</th>
                    <th style="padding:10px 12px;">Occupied</th>
                    <th style="padding:10px 12px;">Available</th>
                    <th style="padding:10px 12px;">Reserved</th>
                    <th style="padding:10px 12px;">Cleaning</th>
                    <th style="padding:10px 12px;">Maint.</th>
                  </tr>
                </thead>
                <tbody>
                  ${data.beds.map(b => `
                    <tr style="cursor:default;">
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(b.ward)}</td>
                      <td style="padding:10px 12px;">${b.total}</td>
                      <td style="padding:10px 12px;">${b.occupied}</td>
                      <td style="padding:10px 12px; font-weight:600; color:${b.available <= 1 ? '#B91C1C' : '#15803D'};">${b.available}</td>
                      <td style="padding:10px 12px;">${b.reserved}</td>
                      <td style="padding:10px 12px;">${b.cleaning}</td>
                      <td style="padding:10px 12px;">${b.maintenance}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : ""}

        <div class="dash-v2-card" id="secDeptKpis">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="bar-chart-2"></i>
              <span>Department KPIs</span>
            </div>
          </div>
          <table class="cp-table">
            <thead>
              <tr>
                <th style="padding:10px 14px;">Metric</th>
                <th style="padding:10px 14px; text-align:right;">Value</th>
              </tr>
            </thead>
            <tbody>
              <tr style="cursor:default;">
                <td style="padding:10px 14px;">Patients handled today</td>
                <td style="padding:10px 14px; text-align:right; font-weight:600;">${metrics.patientsHandledToday}</td>
              </tr>
              <tr style="cursor:default;">
                <td style="padding:10px 14px;">Average waiting time</td>
                <td style="padding:10px 14px; text-align:right; font-weight:600;">${metrics.avgWaitMinutes} mins</td>
              </tr>
              <tr style="cursor:default;">
                <td style="padding:10px 14px;">Task completion rate</td>
                <td style="padding:10px 14px; text-align:right; font-weight:600;">${metrics.taskCompletionRate}%</td>
              </tr>
              <tr style="cursor:default;">
                <td style="padding:10px 14px;">Staff availability</td>
                <td style="padding:10px 14px; text-align:right; font-weight:600;">${metrics.staffAvailabilityPct}%</td>
              </tr>
              ${metrics.departmentHasBeds ? `
                <tr style="cursor:default;">
                  <td style="padding:10px 14px;">Bed occupancy rate</td>
                  <td style="padding:10px 14px; text-align:right; font-weight:600;">${metrics.bedOccupancyPct}%</td>
                </tr>
              ` : ""}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  refreshDashboard() {
    SharedService.refresh();
    this.render(document.getElementById("mainContent"));
    if (window.lucide) lucide.createIcons();
    if (window.App) App.showToast("Dashboard Refreshed", "Department metrics updated from current records.", "info");
  },

  scrollToSection(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  },

  viewAlertDetails(alertId) {
    const alert = SharedService.getDepartmentAlerts().find(a => a.id === alertId);
    if (!alert) return;

    let actionBtn = "";
    if (alert.actionPage) {
      const tabArg = alert.actionTab ? `, { tab: '${alert.actionTab}' }` : "";
      actionBtn = `<button type="button" class="btn btn-primary" onclick="App.closeModal(); Navigation.navigateTo('${alert.actionPage}'${tabArg})">Open Module</button>`;
    } else if (alert.actionTab) {
      actionBtn = `<button type="button" class="btn btn-primary" onclick="App.closeModal(); Navigation.navigateTo('staff-management', { tab: '${alert.actionTab}' })">Open Staff Management</button>`;
    }

    App.openModal(
      `Alert Details — ${alert.category}`,
      `
      <div style="font-size:12.5px; line-height:1.55;">
        <div style="margin-bottom:10px;">
          <span class="dl-shift-pill dl-shift-off">Severity: ${this._esc(alert.severity)}</span>
          <span class="secondary-info" style="margin-left:8px;">${this._esc(alert.timestamp)}</span>
        </div>
        <p style="font-weight:600; color:var(--text-primary); margin-bottom:6px;">${this._esc(alert.title)}</p>
        <p style="color:var(--text-secondary); margin:0;">${this._esc(alert.detail)}</p>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>${actionBtn}`
    );
  },

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.DashboardModule = DashboardModule;
