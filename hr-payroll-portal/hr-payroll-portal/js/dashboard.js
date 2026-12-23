/**
 * DASHBOARD.JS — Centralized HR & Payroll Workspace
 * Styled to match the Medora Nurse Dashboard v2 Monochrome Design System
 */

const DashboardModule = {
  filters: {
    department: "All",
    employmentType: "All",
    staffCategory: "All" // All | Clinical | Non-Clinical
  },
  queueFilter: "all", // all | urgent | leaves | licences | attendance | roster
  queueSearch: "",
  showMoreFilters: false,

  setQueueFilter(f) {
    this.queueFilter = f;
    Navigation.refresh();
  },

  toggleMoreFilters() {
    this.showMoreFilters = !this.showMoreFilters;
    Navigation.refresh();
  },

  setQueueSearch(val) {
    this.queueSearch = val;
    Navigation.refresh();
  },

  _initials(name) {
    return String(name || "HR").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("") || "HR";
  },

  render(container) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const counts = DataStore.getDashboardCounts(facility);
    const activeRun = counts.activeRun;

    const allStaff = db.staffRecords.filter(s => s.facility === facility);
    const filteredStaff = allStaff.filter(s => {
      if (this.filters.department !== "All" && s.department !== this.filters.department) return false;
      if (this.filters.employmentType !== "All" && s.contractType !== this.filters.employmentType && s.employmentType !== this.filters.employmentType) return false;
      const isClin = window.StaffLicencesModule ? StaffLicencesModule.isClinicalRole(s.department, s.designation || s.profession) : true;
      if (this.filters.staffCategory === "Clinical" && !isClin) return false;
      if (this.filters.staffCategory === "Non-Clinical" && isClin) return false;
      return true;
    });

    const staffMap = new Map();
    for (let i = 0; i < db.staffRecords.length; i++) staffMap.set(db.staffRecords[i].id, db.staffRecords[i]);
    const filteredIds = new Set(filteredStaff.map(s => s.id));

    const clinicalCount = filteredStaff.filter(s => window.StaffLicencesModule ? StaffLicencesModule.isClinicalRole(s.department, s.designation || s.profession) : true).length;
    const nonClinicalCount = filteredStaff.length - clinicalCount;
    const onLeaveCount = db.leaveRequests.filter(l => l.facility === facility && l.status === "Approved" && DataStore.TODAY >= l.startDate && DataStore.TODAY <= l.endDate).length;
    const pendingRecruitment = (db.recruitmentJobs || []).filter(j => j.facility === facility && j.approvalStatus.includes("Posted")).length;
    const pendingCpd = (db.cpdActivities || []).filter(c => c.status === "Pending Verification" || c.status === "Reconciliation Required").length;
    const monthlyPayrollCost = activeRun ? activeRun.totalGross : 0;

    const pendingLeaves = db.leaveRequests.filter(lv => lv.facility === facility && lv.status === "Pending");
    const openExceptions = db.attendanceExceptions.filter(ex => ex.facility === facility && ex.status === "Open");
    const conflicts = DataStore.detectRosterConflicts(db.rosters, facility);
    const onCallList = db.onCallSchedules.filter(o => o.facility === facility);
    const upcomingExpirations = db.licences.filter(l => filteredIds.has(l.staffId) && DataStore.computeDaysRemaining(l.actualRegulatoryDeadline) <= 60);

    // Build unified Priority HR Queue (matching Nurse Dashboard Work Queue)
    const queue = [];
    upcomingExpirations.forEach(l => {
      const emp = staffMap.get(l.staffId) || {};
      const days = DataStore.computeDaysRemaining(l.actualRegulatoryDeadline);
      const isOverdue = days < 0;
      queue.push({
        id: "Q-LIC-" + l.id,
        category: "licences",
        when: isOverdue ? `${Math.abs(days)}d overdue` : `${days}d left`,
        empName: emp.fullName || l.staffId,
        empMeta: `${emp.department || "Clinical"} · ${l.staffId}`,
        taskTitle: `Licence Renewal: ${l.licenceNumber}`,
        detail: `${l.council || "Regulatory Council"} · Exp ${l.actualRegulatoryDeadline}`,
        priority: isOverdue ? "Urgent" : (days <= 30 ? "High" : "Normal"),
        status: isOverdue ? "Overdue" : "Expiring Soon",
        isUrgent: isOverdue || days <= 30,
        actionLabel: "Renew Licence",
        actionOnClick: `Navigation.navigateTo('licences')`
      });
    });

    pendingLeaves.forEach(lv => {
      const emp = staffMap.get(lv.staffId) || {};
      queue.push({
        id: "Q-LV-" + lv.id,
        category: "leaves",
        when: lv.startDate || "Pending",
        empName: emp.fullName || lv.staffId,
        empMeta: `${emp.department || "Staff"} · ${lv.staffId}`,
        taskTitle: `Leave Approval: ${lv.leaveType || "Leave"} (${lv.durationDays}d)`,
        detail: `${lv.startDate} to ${lv.endDate}`,
        priority: "High",
        status: "Pending",
        isUrgent: false,
        actionLabel: "Review Leave",
        actionOnClick: `Navigation.navigateTo('leave', { requestId: '${lv.id}' })`
      });
    });

    openExceptions.forEach(ex => {
      const emp = staffMap.get(ex.staffId) || {};
      queue.push({
        id: "Q-ATT-" + ex.id,
        category: "attendance",
        when: ex.date || "Today",
        empName: emp.fullName || ex.staffId,
        empMeta: `${emp.department || "Staff"} · ${ex.staffId}`,
        taskTitle: `Attendance Exception: ${ex.type}`,
        detail: ex.notes || ex.source || "Requires HR resolution",
        priority: "High",
        status: "Open",
        isUrgent: true,
        actionLabel: "Resolve",
        actionOnClick: `Navigation.navigateTo('attendance', { tab: 'exceptions' })`
      });
    });

    conflicts.forEach(c => {
      const emp = staffMap.get(c.staffId) || {};
      queue.push({
        id: "Q-ROS-" + c.id,
        category: "roster",
        when: c.date || "Roster",
        empName: c.employeeName || emp.fullName || c.staffId,
        empMeta: `${c.department || "Department"} · ${c.staffId}`,
        taskTitle: `Roster Conflict: ${c.conflictType}`,
        detail: c.constraintViolated || `${c.shift} shift`,
        priority: c.severity === "Critical" ? "Urgent" : "High",
        status: c.severity === "Critical" ? "Critical" : "Warning",
        isUrgent: c.severity === "Critical",
        actionLabel: "Fix Roster",
        actionOnClick: `Navigation.navigateTo('rostering')`
      });
    });

    const qText = (this.queueSearch || "").trim().toLowerCase();
    const filteredQueue = queue.filter(item => {
      if (this.queueFilter === "urgent" && !item.isUrgent) return false;
      if (this.queueFilter !== "all" && this.queueFilter !== "urgent" && item.category !== this.queueFilter) return false;
      if (qText && !`${item.empName} ${item.empMeta} ${item.taskTitle} ${item.detail}`.toLowerCase().includes(qText)) return false;
      return true;
    });

    const urgentCount = queue.filter(q => q.isUrgent).length;
    const criticalAlerts = [];
    conflicts.filter(c => c.severity === "Critical").slice(0, 2).forEach(c => {
      criticalAlerts.push({
        tag: `CRITICAL: ${c.conflictType}`,
        code: c.staffId,
        name: c.employeeName,
        desc: `${c.department} · ${c.constraintViolated}`,
        time: `${c.date} (${c.shift})`,
        action: `Navigation.navigateTo('rostering')`,
        btn: "Fix"
      });
    });
    upcomingExpirations.filter(l => DataStore.computeDaysRemaining(l.actualRegulatoryDeadline) < 0).slice(0, 2).forEach(l => {
      const emp = staffMap.get(l.staffId) || {};
      criticalAlerts.push({
        tag: "CRITICAL: Expired Licence",
        code: l.staffId,
        name: emp.fullName || l.staffId,
        desc: `${l.licenceNumber} expired on ${l.actualRegulatoryDeadline}. Clinical rostering blocked.`,
        time: l.council || "Regulatory Alert",
        action: `Navigation.navigateTo('licences')`,
        btn: "Renew"
      });
    });

    const topAlert = criticalAlerts[0] || null;
    const totalPendingActions = pendingLeaves.length + counts.pendingLicenceRenewals + pendingCpd + pendingRecruitment;
    const totalExceptions = openExceptions.length + conflicts.length;

    container.innerHTML = `
      ${topAlert ? `
        <div class="dash-v2-alert-bar">
          <div class="dash-v2-alert-left">
            <i data-lucide="alert-triangle"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>CRITICAL HR ALERT:</strong> ${DataStore.escapeHtml(topAlert.name)} (${DataStore.escapeHtml(topAlert.code)}) &mdash; ${DataStore.escapeHtml(topAlert.desc)}
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            <button type="button" class="dash-v2-btn-red" onclick="${topAlert.action}">Review &amp; Fix</button>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('licences')">Licence Desk</button>
          </div>
        </div>
      ` : ""}

      <!-- CONTEXT HEADER -->
      <div class="dash-v2-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>Today's HR &amp; Payroll Workspace</h1>
          <p>
            <strong>${DataStore.escapeHtml(facility)}</strong> &middot; Thursday, 3 December 2026
            &middot; ${pendingLeaves.length} Pending Leaves &middot; ${upcomingExpirations.length} Licence Alerts &middot; ${openExceptions.length} Attendance Exceptions
          </p>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('staff', { action: 'add' })">+ Add Staff</button>
          <button type="button" class="dash-v2-start-btn" onclick="Navigation.navigateTo('payroll', { tab: 'manual' })">Run Payroll</button>
        </div>
      </div>

      <!-- 4 PRIMARY SUMMARY CARDS (MATCHING NURSE DASHBOARD) -->
      <div class="dash-v2-kpi-grid">
        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('staff')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Active Staff</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="users"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${filteredStaff.length}</div>
          <div class="dash-v2-kpi-sub">${clinicalCount} Clinical &middot; ${nonClinicalCount} Non-Clinical &middot; ${onLeaveCount} On Leave</div>
        </div>

        <div class="dash-v2-kpi" onclick="DashboardModule.setQueueFilter('leaves')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending HR Actions</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="clipboard-check"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${totalPendingActions}</div>
          <div class="dash-v2-kpi-sub">${pendingLeaves.length} leaves &middot; ${counts.pendingLicenceRenewals} licences &middot; ${pendingRecruitment} hiring</div>
        </div>

        <div class="dash-v2-kpi" onclick="DashboardModule.setQueueFilter('urgent')">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Exceptions &amp; Conflicts</span>
            <div class="dash-v2-kpi-icon ${totalExceptions ? 'critical' : ''}"><i data-lucide="alert-triangle"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${totalExceptions ? 'critical' : ''}">${totalExceptions}</div>
          <div class="dash-v2-kpi-sub">${openExceptions.length} attendance &middot; ${conflicts.length} roster conflicts</div>
        </div>

        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('payroll', { tab: 'runs' })">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Active Payroll Run</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="banknote"></i></div>
          </div>
          <div class="dash-v2-kpi-val" style="font-size:18px;">${activeRun ? DataStore.escapeHtml(activeRun.status) : "None"}</div>
          <div class="dash-v2-kpi-sub">Gross: ${DataStore.formatGHS(monthlyPayrollCost)}</div>
        </div>
      </div>

      <!-- 2-COLUMN WORKSPACE (LEFT: PRIORITY HR QUEUE | RIGHT: IMPORTANT ALERTS & OVERVIEW) -->
      <div class="dash-v2-main-grid">
        <div class="dash-v2-card">
          <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
            <div class="dash-v2-card-title">
              <i data-lucide="calendar-clock"></i>
              <span>Today's Priority HR Queue (${filteredQueue.length})</span>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'all' ? 'active' : ''}" onclick="DashboardModule.setQueueFilter('all')">All (${queue.length})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'urgent' ? 'active-amber' : ''}" onclick="DashboardModule.setQueueFilter('urgent')">Urgent / Overdue (${urgentCount})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'leaves' ? 'active' : ''}" onclick="DashboardModule.setQueueFilter('leaves')">Leaves (${pendingLeaves.length})</button>
              <button type="button" class="consent-filter-btn ${this.queueFilter === 'licences' ? 'active' : ''}" onclick="DashboardModule.setQueueFilter('licences')">Licences (${upcomingExpirations.length})</button>
              <button type="button" class="dash-v2-btn-white" style="font-size:11.5px; padding:4px 10px;" onclick="DashboardModule.toggleMoreFilters()">
                More Filters ${this.showMoreFilters ? '▲' : '▼'}
              </button>
            </div>
          </div>

          ${this.showMoreFilters ? `
            <div style="padding:10px 16px; border-bottom:1px solid #E5E7EB; background:#F9FAFB; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
              <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'attendance' ? 'active' : ''}" onclick="DashboardModule.setQueueFilter('attendance')">Attendance (${openExceptions.length})</button>
                <button type="button" class="consent-filter-btn ${this.queueFilter === 'roster' ? 'active' : ''}" onclick="DashboardModule.setQueueFilter('roster')">Roster Conflicts (${conflicts.length})</button>
                <select class="form-control" style="height:28px; font-size:11.5px; padding:2px 8px; max-width:155px;" onchange="DashboardModule.filters.department=this.value; Navigation.refresh();">
                  <option value="All">All Departments</option>
                  ${db.departments.map(d => `<option ${this.filters.department === d ? 'selected' : ''}>${DataStore.escapeHtml(d)}</option>`).join("")}
                </select>
                <select class="form-control" style="height:28px; font-size:11.5px; padding:2px 8px; max-width:140px;" onchange="DashboardModule.filters.staffCategory=this.value; Navigation.refresh();">
                  <option value="All" ${this.filters.staffCategory === 'All' ? 'selected' : ''}>All Categories</option>
                  <option value="Clinical" ${this.filters.staffCategory === 'Clinical' ? 'selected' : ''}>Clinical Staff</option>
                  <option value="Non-Clinical" ${this.filters.staffCategory === 'Non-Clinical' ? 'selected' : ''}>Non-Clinical</option>
                </select>
              </div>
              <input type="text" class="form-control" style="max-width:200px; height:28px; font-size:12px;" placeholder="Filter employee or task..." value="${DataStore.escapeHtml(this.queueSearch)}" oninput="DashboardModule.setQueueSearch(this.value)">
            </div>
          ` : ""}

          <div class="hr-table-wrap">
            <table class="dash-v2-table">
              <thead>
                <tr>
                  <th>Due / Date</th>
                  <th>Employee</th>
                  <th>Dept / ID</th>
                  <th>Task</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filteredQueue.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:26px 14px; color:#6B7280; font-size:12.5px;">No matching HR items in this filter. Select <strong>All</strong> to view remaining duties.</td></tr>
                ` : filteredQueue.slice(0, 10).map(item => {
                  const pillCls = item.isUrgent ? "critical" : (item.priority === "High" ? "pending" : "ready");
                  return `
                    <tr>
                      <td style="font-weight:600; color:#374151; white-space:nowrap; font-size:12px;">${DataStore.escapeHtml(item.when)}</td>
                      <td>
                        <div class="dash-v2-pt-cell">
                          <div class="dash-v2-avatar">${this._initials(item.empName)}</div>
                          <div class="dash-v2-pt-name">${DataStore.escapeHtml(item.empName)}</div>
                        </div>
                      </td>
                      <td style="font-size:11.5px; color:#4B5563; white-space:nowrap;">${DataStore.escapeHtml(item.empMeta)}</td>
                      <td style="max-width:210px;">
                        <div style="font-weight:600; color:#111827; font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${DataStore.escapeHtml(item.taskTitle)}">${DataStore.escapeHtml(item.taskTitle)}</div>
                        <div style="font-size:11px; color:#6B7280; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${DataStore.escapeHtml(item.detail)}</div>
                      </td>
                      <td><span class="dash-v2-type-pill">${DataStore.escapeHtml(item.priority)}</span></td>
                      <td><span class="dash-v2-status-pill ${pillCls}"><span class="dash-v2-status-dot"></span> ${DataStore.escapeHtml(item.status)}</span></td>
                      <td style="text-align:right;">
                        <button type="button" class="dash-v2-start-btn" style="padding:5px 10px; font-size:11.5px;" onclick="${item.actionOnClick}">${DataStore.escapeHtml(item.actionLabel)}</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- RIGHT CARD: IMPORTANT ALERTS & QUICK OVERVIEW -->
        <div class="dash-v2-card">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="alert-triangle"></i>
              <span>Important Alerts (${criticalAlerts.length})</span>
            </div>
            <button type="button" class="dash-v2-btn-white" onclick="Navigation.navigateTo('rostering')">Roster Desk</button>
          </div>
          <div class="dash-v2-attn-list">
            ${criticalAlerts.length === 0 ? `
              <div style="text-align:center; padding:18px 14px; color:#6B7280; font-size:12.5px;">No critical roster or licence alerts.</div>
            ` : criticalAlerts.map(a => `
              <div class="dash-v2-attn-item">
                <div style="min-width:0; flex:1;">
                  <div class="dash-v2-attn-head">
                    <span class="dash-v2-attn-title">${DataStore.escapeHtml(a.tag)}</span>
                    <span class="dash-v2-attn-pid">${DataStore.escapeHtml(a.code)}</span>
                  </div>
                  <div class="dash-v2-attn-patient">${DataStore.escapeHtml(a.name)}</div>
                  <div class="dash-v2-attn-desc">${DataStore.escapeHtml(a.desc)}</div>
                  <div class="dash-v2-attn-time">${DataStore.escapeHtml(a.time)}</div>
                </div>
                <button type="button" class="dash-v2-btn-white" style="padding:5px 10px; font-size:11.5px; flex-shrink:0;" onclick="${a.action}">${a.btn}</button>
              </div>
            `).join("")}
          </div>

          <div style="border-top:1px solid #E5E7EB; padding:12px 16px;">
            <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px;">Recruitment, CPD &amp; On-Call</div>
            <div style="display:flex; flex-direction:column; gap:8px; font-size:12px;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#4B5563;">Active Candidates in Pipeline</span>
                <button type="button" class="dash-v2-btn-white" style="padding:3px 9px; font-size:11px;" onclick="Navigation.navigateTo('recruitment')">${(db.candidates || []).length} Candidates</button>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#4B5563;">Pending CPD Verification</span>
                <button type="button" class="dash-v2-btn-white" style="padding:3px 9px; font-size:11px;" onclick="Navigation.navigateTo('licences')">${pendingCpd} Pending</button>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <span style="color:#4B5563;">On-Call Staff (Heartbeat Linked)</span>
                <button type="button" class="dash-v2-btn-white" style="padding:3px 9px; font-size:11px;" onclick="Navigation.navigateTo('rostering', { tab: 'oncall' })">${onCallList.length} Active</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- BOTTOM: PAYROLL PROCESSING WORKSPACE CARD -->
      <div class="dash-v2-card" style="margin-top:16px;">
        <div style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; ${activeRun && activeRun.status !== 'Finalized' ? 'background:#FFFBEB; border-left:4px solid #D97706;' : ''}">
          <div style="display:flex; align-items:center; gap:10px; font-size:13px; color:${activeRun && activeRun.status !== 'Finalized' ? '#92400E' : '#111827'};">
            <i data-lucide="banknote" style="width:18px; height:18px; flex-shrink:0;"></i>
            <span>
              ${activeRun
                ? `<strong>Payroll Processing (${DataStore.escapeHtml(activeRun.periodLabel)}):</strong> Status: <strong>${DataStore.escapeHtml(activeRun.status)}</strong> &middot; Estimated Net Pay: <strong class="font-mono">${DataStore.formatGHS(activeRun.totalNet)}</strong>`
                : `<strong>Payroll Processing:</strong> No active payroll run for ${DataStore.escapeHtml(facility)}. Create a new run to begin.`}
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('payroll', { tab: 'runs' })">View Payroll Runs</button>
            ${activeRun ? `<button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigateTo('payroll', { tab: 'manual', runId: '${activeRun.id}' })">Open Bulk Payroll Workspace</button>` : ""}
          </div>
        </div>
      </div>
    `;
  }
};

window.DashboardModule = DashboardModule;
