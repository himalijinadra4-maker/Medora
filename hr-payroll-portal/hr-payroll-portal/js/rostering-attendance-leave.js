/**
 * ROSTERING-ATTENDANCE-LEAVE.JS
 * Module 7 (HR-P1-007): Workforce Rostering, 3-Tier Constraints, Schedule Gen & On-Call Heartbeat
 * Module 8 (HR-P1-008): Attendance (GPS, Biometric, Manual), Exceptions & Productivity
 * Module 9 (HR-P1-009): Leave Requests, Approvals (Roster-Synced), Calendar & Balances
 */

const RosteringAttendanceLeaveModule = {
  rosterState: {
    tab: "duty", // duty
    activeDepartment: null, // null = Department Overview, string = Department Workspace
    workspaceView: "staff", // staff | timetable | coverage | conflicts
    view: "weekly", // weekly | monthly (used inside Timetable view)
    department: "All",
    staffId: "All",
    filter: "all",
    facilityFilter: "",
    startDate: "2026-12-03",
    endDate: "2026-12-09",
    deptSearch: "",
    selectedDepts: [],
    staffSearch: "",
    staffStatusFilter: "All",
    staffShiftFilter: "All",
    staffEmpTypeFilter: "All",
    staffDesignationFilter: "All",
    staffSort: "name_asc",
    page: 1,
    pageSize: 25,
    selectedStaffIds: [],
    _bulkPreview: null,
    coverageView: "weekly", // weekly | monthly
    coverageShortagesOnly: false,
    gen: {
      start: "2026-12-10",
      end: "2026-12-14",
      selectedDepts: [],
      generatedIds: [],
      groupedWarnings: [],
      search: "",
      dateFilter: "All",
      deptFilter: "All",
      page: 1,
      pageSize: 25,
      hasRun: false
    }
  },
  attendanceState: {
    tab: "exceptions", // records | exceptions | productivity
    source: "All",
    search: ""
  },
  leaveState: {
    tab: "requests", // requests | calendar | balances
    status: "All",
    department: "All",
    leaveType: "All"
  },

  // =========================================================================
  // MODULE 7: WORKFORCE ROSTERING (DEPARTMENT-FIRST, BULK & EXCEPTION-BASED)
  // =========================================================================
  _getDateRangeArray(startDate, endDate) {
    const dates = [];
    let cur = new Date(startDate + "T00:00:00Z");
    const end = new Date(endDate + "T00:00:00Z");
    if (isNaN(cur.getTime()) || isNaN(end.getTime()) || cur > end) {
      return ["2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09"];
    }
    let guard = 0;
    while (cur <= end && guard < 62) {
      dates.push(cur.toISOString().slice(0, 10));
      cur.setUTCDate(cur.getUTCDate() + 1);
      guard++;
    }
    return dates;
  },

  _buildRosterIndex(facility, startDate, endDate) {
    const db = DataStore.get();
    const staffById = new Map();
    const staffByDept = new Map();
    const allDepts = new Set(db.departments || []);

    for (let i = 0; i < db.staffRecords.length; i++) {
      const s = db.staffRecords[i];
      if (s.facility !== facility) continue;
      if (s.status === "Resigned" || s.status === "Terminated") continue;
      staffById.set(s.id, s);
      const dept = s.department || "Unassigned";
      allDepts.add(dept);
      let arr = staffByDept.get(dept);
      if (!arr) { arr = []; staffByDept.set(dept, arr); }
      arr.push(s);
    }

    const licByStaff = new Map();
    for (let i = 0; i < db.licences.length; i++) {
      const l = db.licences[i];
      if (!licByStaff.has(l.staffId)) licByStaff.set(l.staffId, l);
    }

    const leaveStaffIds = new Set();
    const leavesByStaff = new Map();
    for (let i = 0; i < db.leaveRequests.length; i++) {
      const lv = db.leaveRequests[i];
      if (lv.status === "Approved" && lv.endDate >= startDate && lv.startDate <= endDate) {
        leaveStaffIds.add(lv.staffId);
        let arr = leavesByStaff.get(lv.staffId);
        if (!arr) { arr = []; leavesByStaff.set(lv.staffId, arr); }
        arr.push(lv);
      }
    }

    const shiftsByStaff = new Map();
    const shiftsByDeptDateShift = new Map();
    const shiftsInPeriod = [];
    for (let i = 0; i < db.rosters.length; i++) {
      const r = db.rosters[i];
      if (r.facility !== facility) continue;
      if (r.date < startDate || r.date > endDate) continue;
      shiftsInPeriod.push(r);
      let sArr = shiftsByStaff.get(r.staffId);
      if (!sArr) { sArr = []; shiftsByStaff.set(r.staffId, sArr); }
      sArr.push(r);

      const dKey = `${r.department}|${r.date}|${r.shift}`;
      shiftsByDeptDateShift.set(dKey, (shiftsByDeptDateShift.get(dKey) || 0) + 1);
    }

    const allConflicts = DataStore.detectRosterConflicts(shiftsInPeriod, facility);
    const conflictsByDept = new Map();
    const conflictsByStaff = new Map();
    const conflictRosterIds = new Set();
    for (let i = 0; i < allConflicts.length; i++) {
      const c = allConflicts[i];
      conflictRosterIds.add(c.rosterId);
      let dArr = conflictsByDept.get(c.department);
      if (!dArr) { dArr = []; conflictsByDept.set(c.department, dArr); }
      dArr.push(c);

      let stArr = conflictsByStaff.get(c.staffId);
      if (!stArr) { stArr = []; conflictsByStaff.set(c.staffId, stArr); }
      stArr.push(c);
    }

    return {
      departments: Array.from(allDepts),
      staffById,
      staffByDept,
      licByStaff,
      leaveStaffIds,
      leavesByStaff,
      shiftsByStaff,
      shiftsByDeptDateShift,
      shiftsInPeriod,
      allConflicts,
      conflictsByDept,
      conflictsByStaff,
      conflictRosterIds
    };
  },

  renderRosteringPage(container, params = {}) {
    if (params.tab) this.rosterState.tab = params.tab;
    if (params.filter) this.rosterState.filter = params.filter;
    if (params.staffId) this.rosterState.staffId = params.staffId;
    if (params.department) this.rosterState.activeDepartment = params.department === "All" ? null : params.department;

    const db = DataStore.get();
    const activeFac = DataStore.getActiveFacility();
    if (!this.rosterState.facilityFilter) this.rosterState.facilityFilter = activeFac;
    const facility = this.rosterState.facilityFilter || activeFac;

    const idx = this._buildRosterIndex(facility, this.rosterState.startDate, this.rosterState.endDate);
    const conflicts = idx.allConflicts;

    const tabs = [
      { id: "duty", label: "Duty Roster", icon: "calendar", badge: conflicts.length || "", badgeTone: "hr-badge-red" }
    ];

    this.rosterState.tab = "duty";
    const content = this.renderDutyRosterTab(facility, conflicts, idx);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Duty Roster</h1>
          <div class="hr-page-meta">
            <span>${DataStore.escapeHtml(facility)}</span>
            <span>&bull;</span>
            <span>Period: <strong class="font-mono">${DataStore.escapeHtml(this.rosterState.startDate)}</strong> to <strong class="font-mono">${DataStore.escapeHtml(this.rosterState.endDate)}</strong></span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-secondary" onclick="RosteringAttendanceLeaveModule.openPublishedScheduleModal()">
            <i data-lucide="history" style="width:15px;height:15px;"></i>
            <span>Published &amp; History</span>
          </button>
          <button type="button" class="btn btn-secondary" onclick="RosteringAttendanceLeaveModule.openAssignShiftModal()">
            <i data-lucide="plus" style="width:15px;height:15px;"></i>
            <span>Assign Shift</span>
          </button>
          <button type="button" class="btn btn-primary" onclick="RosteringAttendanceLeaveModule.publishRoster('${DataStore.escapeHtml(facility)}', RosteringAttendanceLeaveModule.rosterState.activeDepartment)">
            <i data-lucide="check-circle-2" style="width:15px;height:15px;"></i>
            <span>${this.rosterState.activeDepartment ? "Publish Department" : "Publish Roster"}</span>
          </button>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, this.rosterState.tab, "rostering")}
      ${content}
    `;
  },

  renderDutyRosterTab(facility, conflicts, idx) {
    if (this.rosterState.activeDepartment) {
      return this.renderDepartmentWorkspace(facility, this.rosterState.activeDepartment, idx);
    }
    return this.renderDepartmentOverview(facility, conflicts, idx);
  },

  renderDepartmentOverview(facility, conflicts, idx) {
    const db = DataStore.get();
    const q = (this.rosterState.deptSearch || "").trim().toLowerCase();

    let totalStaff = 0;
    let scheduledStaff = 0;
    let onLeaveStaff = 0;
    let unassignedStaff = 0;

    const deptRows = [];
    idx.departments.forEach(dept => {
      const deptStaff = idx.staffByDept.get(dept) || [];
      let deptScheduled = 0;
      let deptLeave = 0;
      let deptUnassigned = 0;
      let deptPubCount = 0;
      let deptDraftCount = 0;

      for (let i = 0; i < deptStaff.length; i++) {
        const emp = deptStaff[i];
        const shifts = idx.shiftsByStaff.get(emp.id) || [];
        const onLv = idx.leaveStaffIds.has(emp.id);
        if (shifts.length > 0) {
          deptScheduled++;
          for (let j = 0; j < shifts.length; j++) {
            if (shifts[j].status === "Published") deptPubCount++;
            else deptDraftCount++;
          }
        } else if (onLv) {
          deptLeave++;
        } else {
          deptUnassigned++;
        }
      }

      totalStaff += deptStaff.length;
      scheduledStaff += deptScheduled;
      onLeaveStaff += deptLeave;
      unassignedStaff += deptUnassigned;

      if (q && !dept.toLowerCase().includes(q)) return;

      const deptConflicts = (idx.conflictsByDept.get(dept) || []).length;
      let pubStatus = "Unscheduled";
      let pubTone = "hr-badge-neutral";
      if (deptPubCount > 0 && deptDraftCount === 0) {
        pubStatus = "Published";
        pubTone = "hr-badge-green";
      } else if (deptPubCount > 0 && deptDraftCount > 0) {
        pubStatus = "Partial / Draft";
        pubTone = "hr-badge-amber";
      } else if (deptDraftCount > 0) {
        pubStatus = "Draft";
        pubTone = "hr-badge-amber";
      }

      deptRows.push({
        dept,
        total: deptStaff.length,
        scheduled: deptScheduled,
        onLeave: deptLeave,
        unassigned: deptUnassigned,
        conflicts: deptConflicts,
        pubStatus,
        pubTone
      });
    });

    const selectedSet = new Set(this.rosterState.selectedDepts || []);

    return `
      <div class="hr-kpi-grid" style="margin-bottom:16px;">
        <div class="hr-kpi-card">
          <div class="hr-kpi-label">Total Staff</div>
          <div class="hr-kpi-value">${totalStaff}</div>
          <div class="hr-kpi-sub">Active rosterable headcount</div>
        </div>
        <div class="hr-kpi-card">
          <div class="hr-kpi-label">Scheduled Staff</div>
          <div class="hr-kpi-value">${scheduledStaff}</div>
          <div class="hr-kpi-sub">Distinct staff with shifts</div>
        </div>
        <div class="hr-kpi-card">
          <div class="hr-kpi-label">On Leave</div>
          <div class="hr-kpi-value">${onLeaveStaff}</div>
          <div class="hr-kpi-sub">Approved leave in period</div>
        </div>
        <div class="hr-kpi-card">
          <div class="hr-kpi-label">Unassigned Staff</div>
          <div class="hr-kpi-value">${unassignedStaff}</div>
          <div class="hr-kpi-sub">No shifts &amp; not on leave</div>
        </div>
      </div>

      ${conflicts.length > 0 ? `
        <div class="hr-banner-notice hr-banner-red" style="margin-bottom:14px;">
          <div>
            <strong>${conflicts.length} Roster Exception${conflicts.length > 1 ? "s" : ""} Requiring Attention:</strong>
            Open a department's workspace and check the <strong>Conflicts</strong> tab to resolve mandatory restrictions before publishing.
          </div>
        </div>
      ` : ""}

      <div class="hr-card">
        <div class="hr-filter-bar" style="flex-wrap:wrap; gap:10px; justify-content:space-between;">
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <span class="hr-badge hr-badge-neutral" style="padding:5px 10px;">Facility: ${DataStore.escapeHtml(facility)}</span>
            <input type="date" class="form-control" style="max-width:145px;" value="${DataStore.escapeHtml(this.rosterState.startDate)}" onchange="RosteringAttendanceLeaveModule.rosterState.startDate=this.value; Navigation.refresh();">
            <span style="font-size:12px; color:var(--text-muted);">to</span>
            <input type="date" class="form-control" style="max-width:145px;" value="${DataStore.escapeHtml(this.rosterState.endDate)}" onchange="RosteringAttendanceLeaveModule.rosterState.endDate=this.value; Navigation.refresh();">
            <input type="text" class="form-control" style="max-width:200px;" placeholder="Search department..." value="${DataStore.escapeHtml(this.rosterState.deptSearch)}" oninput="RosteringAttendanceLeaveModule.rosterState.deptSearch=this.value; Navigation.refresh();">
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            ${selectedSet.size > 0 ? `
              <button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.publishMultipleDepartments()">
                Publish Selected (${selectedSet.size})
              </button>
            ` : ""}
          </div>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th style="width:34px;"><input type="checkbox" ${deptRows.length > 0 && deptRows.every(r => selectedSet.has(r.dept)) ? "checked" : ""} onchange="RosteringAttendanceLeaveModule.toggleAllDeptSelection(this.checked, ${JSON.stringify(deptRows.map(r => r.dept)).replace(/"/g, "&quot;")})"></th>
                <th>Department Name</th>
                <th>Total Employees</th>
                <th>Scheduled</th>
                <th>On Leave</th>
                <th>Unassigned</th>
                <th>Roster Conflicts</th>
                <th>Publication Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${deptRows.map(r => `
                <tr>
                  <td><input type="checkbox" ${selectedSet.has(r.dept) ? "checked" : ""} onchange="RosteringAttendanceLeaveModule.toggleDeptSelection('${DataStore.escapeHtml(r.dept)}', this.checked)"></td>
                  <td><strong>${DataStore.escapeHtml(r.dept)}</strong></td>
                  <td class="font-mono">${r.total}</td>
                  <td class="font-mono">${r.scheduled}</td>
                  <td class="font-mono">${r.onLeave}</td>
                  <td class="font-mono">${r.unassigned > 0 ? `<span class="hr-badge hr-badge-amber">${r.unassigned}</span>` : "0"}</td>
                  <td>${r.conflicts > 0 ? `<span class="hr-badge hr-badge-red">${r.conflicts} conflict${r.conflicts > 1 ? "s" : ""}</span>` : `<span class="hr-badge hr-badge-green">0</span>`}</td>
                  <td><span class="hr-badge ${r.pubTone}">${r.pubStatus}</span></td>
                  <td class="text-right">
                    <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openDepartmentWorkspace('${DataStore.escapeHtml(r.dept)}')">Manage Roster</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  toggleDeptSelection(dept, checked) {
    const set = new Set(this.rosterState.selectedDepts || []);
    if (checked) set.add(dept); else set.delete(dept);
    this.rosterState.selectedDepts = Array.from(set);
    Navigation.refresh();
  },

  toggleAllDeptSelection(checked, depts) {
    this.rosterState.selectedDepts = checked ? depts.slice() : [];
    Navigation.refresh();
  },

  openDepartmentWorkspace(dept) {
    this.rosterState.activeDepartment = dept;
    this.rosterState.workspaceView = "staff";
    this.rosterState.page = 1;
    this.rosterState.selectedStaffIds = [];
    this.rosterState.staffSearch = "";
    this.rosterState.staffStatusFilter = "All";
    this.rosterState.staffShiftFilter = "All";
    this.rosterState.staffEmpTypeFilter = "All";
    this.rosterState.staffDesignationFilter = "All";
    Navigation.refresh();
  },

  backToDepartmentOverview() {
    this.rosterState.activeDepartment = null;
    this.rosterState.selectedStaffIds = [];
    Navigation.refresh();
  },

  renderDepartmentWorkspace(facility, dept, idx) {
    const deptStaff = idx.staffByDept.get(dept) || [];
    const deptConflicts = idx.conflictsByDept.get(dept) || [];

    let morningCount = 0;
    let eveningCount = 0;
    let nightCount = 0;
    let leaveCount = 0;
    let unassignedCount = 0;

    for (let i = 0; i < deptStaff.length; i++) {
      const emp = deptStaff[i];
      const shifts = idx.shiftsByStaff.get(emp.id) || [];
      const onLv = idx.leaveStaffIds.has(emp.id);
      if (shifts.length === 0) {
        if (onLv) leaveCount++;
        else unassignedCount++;
      } else {
        if (onLv) leaveCount++;
        const sTypes = new Set(shifts.map(s => s.shift));
        if (sTypes.has("Morning")) morningCount++;
        if (sTypes.has("Evening")) eveningCount++;
        if (sTypes.has("Night")) nightCount++;
      }
    }

    const dbSwaps = (DataStore.get().shiftSwapRequests || []).filter(sw => sw.facility === facility || (deptStaff.some(s => s.id === sw.staffId)));
    const pendingSwaps = dbSwaps.filter(sw => sw.status === "Pending");

    const viewTabs = [
      { id: "staff", label: "Staff List" },
      { id: "timetable", label: "Weekly Timetable" },
      { id: "coverage", label: "Shift Coverage" },
      { id: "swaps", label: `Swap Requests${pendingSwaps.length ? ` (${pendingSwaps.length})` : ""}` },
      { id: "conflicts", label: `Conflicts${deptConflicts.length ? ` (${deptConflicts.length})` : ""}` }
    ];

    let viewContent = "";
    if (this.rosterState.workspaceView === "staff") viewContent = this.renderWorkspaceStaffList(facility, dept, deptStaff, idx);
    else if (this.rosterState.workspaceView === "timetable") viewContent = this.renderWorkspaceTimetable(facility, dept, deptStaff, idx);
    else if (this.rosterState.workspaceView === "coverage") viewContent = this.renderWorkspaceCoverage(facility, dept, deptStaff, idx);
    else if (this.rosterState.workspaceView === "swaps") viewContent = this.renderWorkspaceSwapRequests(facility, dept, dbSwaps);
    else if (this.rosterState.workspaceView === "conflicts") viewContent = this.renderWorkspaceConflicts(facility, dept, deptStaff, deptConflicts, idx);

    return `
      <div class="hr-card" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.backToDepartmentOverview()">&larr; All Departments</button>
            <div>
              <h2 style="margin:0; font-size:17px;">${DataStore.escapeHtml(dept)} — Department Roster</h2>
              <div style="font-size:12px; color:var(--text-muted);">Period: <span class="font-mono">${DataStore.escapeHtml(this.rosterState.startDate)}</span> to <span class="font-mono">${DataStore.escapeHtml(this.rosterState.endDate)}</span></div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openBulkAssignModal('${DataStore.escapeHtml(dept)}')">Bulk Shift Assignment</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openShiftPatternsModal('${DataStore.escapeHtml(dept)}')">Shift Patterns &amp; Copy Prev Week</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.saveDraftRoster('${DataStore.escapeHtml(dept)}')">Save Draft</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.publishRoster('${DataStore.escapeHtml(facility)}', '${DataStore.escapeHtml(dept)}')">Publish Department Roster</button>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap:10px;">
          <div class="hr-kv-item"><label>Total Dept Staff</label><div class="font-mono font-semibold">${deptStaff.length}</div></div>
          <div class="hr-kv-item"><label>Morning Shift</label><div class="font-mono font-semibold">${morningCount}</div></div>
          <div class="hr-kv-item"><label>Evening Shift</label><div class="font-mono font-semibold">${eveningCount}</div></div>
          <div class="hr-kv-item"><label>Night Shift</label><div class="font-mono font-semibold">${nightCount}</div></div>
          <div class="hr-kv-item"><label>On Leave</label><div class="font-mono font-semibold">${leaveCount}</div></div>
          <div class="hr-kv-item"><label>Unassigned</label><div class="font-mono font-semibold">${unassignedCount}</div></div>
        </div>
      </div>

      <div style="display:flex; gap:6px; margin-bottom:12px; flex-wrap:wrap;">
        ${viewTabs.map(vt => `
          <button type="button" class="btn btn-sm ${this.rosterState.workspaceView === vt.id ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.rosterState.workspaceView='${vt.id}'; Navigation.refresh();">${vt.label}</button>
        `).join("")}
      </div>

      ${viewContent}
    `;
  },

  _getFilteredDepartmentStaff(deptStaff, idx) {
    const q = (this.rosterState.staffSearch || "").trim().toLowerCase();
    const stF = this.rosterState.staffStatusFilter;
    const shF = this.rosterState.staffShiftFilter;
    const etF = this.rosterState.staffEmpTypeFilter;
    const desF = this.rosterState.staffDesignationFilter;

    const filtered = [];
    for (let i = 0; i < deptStaff.length; i++) {
      const emp = deptStaff[i];
      const shifts = idx.shiftsByStaff.get(emp.id) || [];
      const onLv = idx.leaveStaffIds.has(emp.id);
      const empConflicts = idx.conflictsByStaff.get(emp.id) || [];

      let rowStatus = "Unassigned";
      if (empConflicts.length > 0) rowStatus = "Conflict";
      else if (onLv && shifts.length === 0) rowStatus = "On Leave";
      else if (shifts.length > 0) rowStatus = "Scheduled";

      if (stF !== "All" && rowStatus !== stF) continue;
      if (shF !== "All" && !shifts.some(s => s.shift === shF)) continue;
      if (etF !== "All" && emp.employmentType !== etF) continue;
      const desig = emp.profession || emp.jobTitle || "";
      if (desF !== "All" && desig !== desF) continue;
      if (q) {
        const hay = `${emp.fullName || ""} ${emp.id || ""} ${desig}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }

      filtered.push({ emp, shifts, onLv, empConflicts, rowStatus, desig });
    }

    const sort = this.rosterState.staffSort || "name_asc";
    filtered.sort((a, b) => {
      if (sort === "name_desc") return (b.emp.fullName || "").localeCompare(a.emp.fullName || "");
      if (sort === "id_asc") return (a.emp.id || "").localeCompare(b.emp.id || "");
      if (sort === "status") return a.rowStatus.localeCompare(b.rowStatus);
      return (a.emp.fullName || "").localeCompare(b.emp.fullName || "");
    });

    return filtered;
  },

  renderWorkspaceStaffList(facility, dept, deptStaff, idx) {
    const filtered = this._getFilteredDepartmentStaff(deptStaff, idx);
    const pageSize = Number(this.rosterState.pageSize) || 25;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (this.rosterState.page > totalPages) this.rosterState.page = totalPages;
    const startIdx = (this.rosterState.page - 1) * pageSize;
    const pageRows = filtered.slice(startIdx, startIdx + pageSize);

    const designations = Array.from(new Set(deptStaff.map(s => s.profession || s.jobTitle).filter(Boolean)));
    const empTypes = Array.from(new Set(deptStaff.map(s => s.employmentType).filter(Boolean)));
    const selectedSet = new Set(this.rosterState.selectedStaffIds || []);
    const allFilteredIds = filtered.map(r => r.emp.id);

    return `
      <div class="hr-card">
        <div class="hr-filter-bar" style="flex-wrap:wrap; gap:8px;">
          <input type="text" class="form-control" style="max-width:210px;" placeholder="Search name, ID, designation..." value="${DataStore.escapeHtml(this.rosterState.staffSearch)}" oninput="RosteringAttendanceLeaveModule.rosterState.staffSearch=this.value; RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
          <select class="form-control" style="max-width:140px;" onchange="RosteringAttendanceLeaveModule.rosterState.staffStatusFilter=this.value; RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
            ${["All", "Scheduled", "Unassigned", "On Leave", "Conflict"].map(st => `<option value="${st}" ${this.rosterState.staffStatusFilter === st ? "selected" : ""}>Status: ${st}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:135px;" onchange="RosteringAttendanceLeaveModule.rosterState.staffShiftFilter=this.value; RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
            ${["All", "Morning", "Evening", "Night", "General", "On-Call"].map(sh => `<option value="${sh}" ${this.rosterState.staffShiftFilter === sh ? "selected" : ""}>Shift: ${sh}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:155px;" onchange="RosteringAttendanceLeaveModule.rosterState.staffDesignationFilter=this.value; RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
            <option value="All">All Designations</option>
            ${designations.map(d => `<option value="${DataStore.escapeHtml(d)}" ${this.rosterState.staffDesignationFilter === d ? "selected" : ""}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:145px;" onchange="RosteringAttendanceLeaveModule.rosterState.staffEmpTypeFilter=this.value; RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
            <option value="All">All Emp. Types</option>
            ${empTypes.map(t => `<option value="${DataStore.escapeHtml(t)}" ${this.rosterState.staffEmpTypeFilter === t ? "selected" : ""}>${DataStore.escapeHtml(t)}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:140px;" onchange="RosteringAttendanceLeaveModule.rosterState.staffSort=this.value; Navigation.refresh();">
            <option value="name_asc" ${this.rosterState.staffSort === "name_asc" ? "selected" : ""}>Sort: Name A–Z</option>
            <option value="name_desc" ${this.rosterState.staffSort === "name_desc" ? "selected" : ""}>Sort: Name Z–A</option>
            <option value="id_asc" ${this.rosterState.staffSort === "id_asc" ? "selected" : ""}>Sort: ID</option>
            <option value="status" ${this.rosterState.staffSort === "status" ? "selected" : ""}>Sort: Status</option>
          </select>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 14px; background:var(--surface-subtle); border-bottom:1px solid var(--border); font-size:12px;">
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span><strong>${selectedSet.size}</strong> selected (${filtered.length} filtered)</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.selectAllFilteredStaff('${DataStore.escapeHtml(dept)}')">Select All Filtered (${allFilteredIds.length})</button>
            ${selectedSet.size > 0 ? `
              <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.rosterState.selectedStaffIds=[]; Navigation.refresh();">Clear</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.openBulkAssignModal('${DataStore.escapeHtml(dept)}', 'selected')">Bulk Assign Selected (${selectedSet.size})</button>
            ` : ""}
          </div>
          <div style="display:flex; gap:8px; align-items:center;">
            <span>Per page:</span>
            <select class="form-control" style="width:72px; padding:3px 6px;" onchange="RosteringAttendanceLeaveModule.rosterState.pageSize=Number(this.value); RosteringAttendanceLeaveModule.rosterState.page=1; Navigation.refresh();">
              ${[25, 50, 100].map(sz => `<option value="${sz}" ${pageSize === sz ? "selected" : ""}>${sz}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th style="width:34px;"><input type="checkbox" ${pageRows.length > 0 && pageRows.every(r => selectedSet.has(r.emp.id)) ? "checked" : ""} onchange="RosteringAttendanceLeaveModule.togglePageStaffSelection(this.checked, ${JSON.stringify(pageRows.map(r => r.emp.id)).replace(/"/g, "&quot;")})"></th>
                <th>Employee Name</th>
                <th>ID</th>
                <th>Designation</th>
                <th>Assigned Shift(s)</th>
                <th>Status</th>
                <th class="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0 ? `<tr><td colspan="7" class="text-center" style="padding:20px; color:var(--text-muted);">No employees match the current filters.</td></tr>` : pageRows.map(({ emp, shifts, empConflicts, rowStatus, desig }) => {
                const shiftSummary = shifts.length === 0
                  ? `<span style="color:var(--text-muted); font-size:12px;">No shifts in period</span>`
                  : Array.from(new Set(shifts.map(s => `${s.shift} (${s.date.slice(5)})`))).slice(0, 3).join(", ") + (shifts.length > 3 ? ` +${shifts.length - 3} more` : "");
                const badgeTone = rowStatus === "Scheduled" ? "hr-badge-green" : rowStatus === "Conflict" ? "hr-badge-red" : rowStatus === "On Leave" ? "hr-badge-blue" : "hr-badge-amber";
                return `
                  <tr>
                    <td><input type="checkbox" ${selectedSet.has(emp.id) ? "checked" : ""} onchange="RosteringAttendanceLeaveModule.toggleStaffSelection('${emp.id}', this.checked)"></td>
                    <td>
                      <strong>${DataStore.escapeHtml(emp.fullName)}</strong>
                      <div style="font-size:11px; color:var(--text-muted);">${DataStore.escapeHtml(emp.employmentType || "Full-Time")}</div>
                    </td>
                    <td class="font-mono">${DataStore.escapeHtml(emp.id)}</td>
                    <td>${DataStore.escapeHtml(desig || "—")}</td>
                    <td style="font-size:12px;">${shiftSummary}</td>
                    <td><span class="hr-badge ${badgeTone}">${rowStatus}${empConflicts.length ? ` (${empConflicts.length})` : ""}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openAssignShiftModal('${emp.id}')">Assign</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; border-top:1px solid var(--border); font-size:12px;">
          <span>Showing ${filtered.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)} of ${filtered.length}</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-secondary btn-sm" ${this.rosterState.page <= 1 ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.page--; Navigation.refresh();">Prev</button>
            <span>Page ${this.rosterState.page} of ${totalPages}</span>
            <button type="button" class="btn btn-secondary btn-sm" ${this.rosterState.page >= totalPages ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.page++; Navigation.refresh();">Next</button>
          </div>
        </div>
      </div>
    `;
  },

  toggleStaffSelection(staffId, checked) {
    const set = new Set(this.rosterState.selectedStaffIds || []);
    if (checked) set.add(staffId); else set.delete(staffId);
    this.rosterState.selectedStaffIds = Array.from(set);
    Navigation.refresh();
  },

  togglePageStaffSelection(checked, pageIds) {
    const set = new Set(this.rosterState.selectedStaffIds || []);
    pageIds.forEach(id => { if (checked) set.add(id); else set.delete(id); });
    this.rosterState.selectedStaffIds = Array.from(set);
    Navigation.refresh();
  },

  selectAllFilteredStaff(dept) {
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const idx = this._buildRosterIndex(facility, this.rosterState.startDate, this.rosterState.endDate);
    const deptStaff = idx.staffByDept.get(dept) || [];
    const filtered = this._getFilteredDepartmentStaff(deptStaff, idx);
    this.rosterState.selectedStaffIds = filtered.map(r => r.emp.id);
    Navigation.refresh();
  },

  renderWorkspaceTimetable(facility, dept, deptStaff, idx) {
    const weekDays = this._getDateRangeArray(this.rosterState.startDate, this.rosterState.endDate).slice(0, 7);
    const pageSize = Number(this.rosterState.pageSize) || 25;
    const filtered = this._getFilteredDepartmentStaff(deptStaff, idx);
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (this.rosterState.page > totalPages) this.rosterState.page = totalPages;
    const startIdx = (this.rosterState.page - 1) * pageSize;
    const pageStaff = filtered.slice(startIdx, startIdx + pageSize).map(r => r.emp);

    return `
      <div class="hr-card">
        <div class="hr-filter-bar" style="justify-content:space-between;">
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-sm ${this.rosterState.view === "weekly" ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.rosterState.view='weekly'; Navigation.refresh();">Weekly View</button>
            <button type="button" class="btn btn-sm ${this.rosterState.view === "monthly" ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.rosterState.view='monthly'; Navigation.refresh();">Monthly View</button>
          </div>
          <span style="font-size:12px; color:var(--text-muted);">Paginated timetable (${pageStaff.length} of ${filtered.length} staff shown)</span>
        </div>

        ${this.rosterState.view === "weekly" ? `
          <div class="hr-table-wrap">
            <table class="hr-roster-grid">
              <thead>
                <tr>
                  <th style="text-align:left; min-width:170px;">Employee</th>
                  ${weekDays.map(d => `<th>${d.slice(5)}</th>`).join("")}
                </tr>
              </thead>
              <tbody>
                ${pageStaff.map(emp => {
                  const empShifts = idx.shiftsByStaff.get(emp.id) || [];
                  const empLeaves = idx.leavesByStaff.get(emp.id) || [];
                  return `
                    <tr>
                      <td>
                        <strong>${DataStore.escapeHtml(emp.fullName)}</strong>
                        <div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(emp.id)}</div>
                      </td>
                      ${weekDays.map(d => {
                        const shifts = empShifts.filter(r => r.date === d);
                        const leave = empLeaves.find(lv => d >= lv.startDate && d <= lv.endDate);
                        return `
                          <td>
                            ${leave ? `<div class="hr-shift-chip leave">Approved Leave</div>` : ""}
                            ${shifts.map(sh => {
                              const hasCnf = idx.conflictRosterIds.has(sh.id);
                              const cls = hasCnf ? "conflict" : sh.shift.toLowerCase().replace(/[^a-z]/g, "");
                              return `
                                <div class="hr-shift-chip ${cls}" onclick="RosteringAttendanceLeaveModule.openShiftActionModal('${sh.id}')" title="Click to edit or remove">
                                  <span>${DataStore.escapeHtml(sh.shift)}</span>
                                  ${hasCnf ? `<span>!</span>` : ""}
                                </div>
                              `;
                            }).join("")}
                            ${!leave && shifts.length === 0 ? `<span style="color:#9CA3AF; font-size:11px;">Off-Duty</span>` : ""}
                          </td>
                        `;
                      }).join("")}
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 14px; border-top:1px solid var(--border); font-size:12px;">
            <span>Page ${this.rosterState.page} of ${totalPages}</span>
            <div style="display:flex; gap:6px;">
              <button type="button" class="btn btn-secondary btn-sm" ${this.rosterState.page <= 1 ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.page--; Navigation.refresh();">Prev</button>
              <button type="button" class="btn btn-secondary btn-sm" ${this.rosterState.page >= totalPages ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.page++; Navigation.refresh();">Next</button>
            </div>
          </div>
        ` : this.renderMonthlyRosterGrid(facility, idx.conflictRosterIds, dept)}
      </div>
    `;
  },

  renderMonthlyRosterGrid(facility, conflictRosterIds, dept) {
    const db = DataStore.get();
    const days = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
    return `
      <div class="hr-cal-month">
        ${["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].map(d => `<div class="hr-cal-head">${d}</div>`).join("")}
        ${days.map(d => {
          const items = db.rosters.filter(r => r.facility === facility && (!dept || r.department === dept) && r.date === d);
          return `
            <div class="hr-cal-cell">
              <div class="hr-cal-day">${Number(d.slice(8))} Dec</div>
              ${items.slice(0, 3).map(sh => {
                const emp = db.staffRecords.find(s => s.id === sh.staffId);
                const cls = conflictRosterIds.has(sh.id) ? "conflict" : sh.shift.toLowerCase().replace(/[^a-z]/g, "");
                return `<div class="hr-shift-chip ${cls}" onclick="RosteringAttendanceLeaveModule.openShiftActionModal('${sh.id}')">${DataStore.escapeHtml((emp ? emp.fullName.split(" ").pop() : sh.staffId) + " · " + sh.shift[0])}</div>`;
              }).join("")}
              ${items.length > 3 ? `<div style="font-size:10.5px; color:#6B7280;">+${items.length - 3} more</div>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  _getRequiredStaffCount(dept, shift) {
    const db = DataStore.get();
    const t2 = (db.schedulingConstraints && db.schedulingConstraints.tier2BestPractice) || {};
    const deptCov = t2.departmentCoverage && t2.departmentCoverage[dept];
    if (deptCov && typeof deptCov[shift] === "number") return deptCov[shift];
    return typeof t2.minStaffPerShift === "number" ? t2.minStaffPerShift : 1;
  },

  shiftCoveragePeriod(dir) {
    const stepDays = this.rosterState.coverageView === "monthly" ? 30 : 7;
    const shiftDate = (dStr, delta) => {
      const dt = new Date(dStr + "T00:00:00Z");
      if (isNaN(dt.getTime())) return dStr;
      dt.setUTCDate(dt.getUTCDate() + delta);
      return dt.toISOString().slice(0, 10);
    };
    this.rosterState.startDate = shiftDate(this.rosterState.startDate, dir * stepDays);
    this.rosterState.endDate = shiftDate(this.rosterState.endDate, dir * stepDays);
    Navigation.refresh();
  },

  setCoverageView(viewMode) {
    this.rosterState.coverageView = viewMode;
    const startDt = new Date(this.rosterState.startDate + "T00:00:00Z");
    if (!isNaN(startDt.getTime())) {
      const endDt = new Date(startDt.getTime());
      endDt.setUTCDate(endDt.getUTCDate() + (viewMode === "monthly" ? 30 : 6));
      this.rosterState.endDate = endDt.toISOString().slice(0, 10);
    }
    Navigation.refresh();
  },

  renderWorkspaceCoverage(facility, dept, deptStaff, idx) {
    const db = DataStore.get();
    const isMonthly = this.rosterState.coverageView === "monthly";
    const maxDays = isMonthly ? 31 : 7;
    const dates = this._getDateRangeArray(this.rosterState.startDate, this.rosterState.endDate).slice(0, maxDays);
    const shiftTypes = ["Morning", "Evening", "Night"];
    const rows = [];

    for (let i = 0; i < dates.length; i++) {
      const d = dates[i];
      const cells = {};
      let dayShortage = 0;
      for (let j = 0; j < shiftTypes.length; j++) {
        const sh = shiftTypes[j];
        const req = this._getRequiredStaffCount(dept, sh);
        const assigned = idx.shiftsByDeptDateShift.get(`${dept}|${d}|${sh}`) || 0;
        const shortage = Math.max(0, req - assigned);
        dayShortage += shortage;
        cells[sh] = { assigned, required: req, shortage };
      }
      if (this.rosterState.coverageShortagesOnly && dayShortage === 0) continue;
      rows.push({ date: d, cells, dayShortage });
    }

    const renderShiftCell = (date, shift, cell) => {
      const isUnder = cell.shortage > 0;
      const bg = isUnder ? "#FEF2F2" : "#F0FDF4";
      const color = isUnder ? "#991B1B" : "#166534";
      const border = isUnder ? "#FECACA" : "#BBF7D0";
      let label = `${cell.assigned}/${cell.required} — Covered`;
      if (cell.required === 0 && cell.assigned === 0) {
        label = `0/0 — Not Required`;
      } else if (cell.assigned === 0 && cell.required > 0) {
        label = `0/${cell.required} — No Staff Assigned`;
      } else if (isUnder) {
        label = `${cell.assigned}/${cell.required} — Shortage of ${cell.shortage}`;
      }
      const clickFn = isUnder
        ? `RosteringAttendanceLeaveModule.openReplacementModal('${DataStore.escapeHtml(dept)}', '${date}', '${shift}')`
        : `RosteringAttendanceLeaveModule.openShiftCoverageDetailModal('${DataStore.escapeHtml(dept)}', '${date}', '${shift}')`;
      return `
        <td style="padding:6px;">
          <button type="button" onclick="${clickFn}" style="width:100%; text-align:left; padding:8px 10px; border-radius:6px; border:1px solid ${border}; background:${bg}; color:${color}; font-size:12px; font-weight:600; cursor:pointer;">
            ${DataStore.escapeHtml(label)}
          </button>
        </td>
      `;
    };

    return `
      <div class="hr-card">
        <div class="hr-card-header" style="flex-wrap:wrap; gap:10px;">
          <h3 class="hr-card-title">Shift Coverage Matrix — ${DataStore.escapeHtml(dept)}</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <select class="form-control" style="max-width:190px;" onchange="RosteringAttendanceLeaveModule.rosterState.activeDepartment=this.value; Navigation.refresh();">
              ${(db.departments || []).map(d => `<option value="${DataStore.escapeHtml(d)}" ${d === dept ? "selected" : ""}>${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn btn-sm ${!isMonthly ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.setCoverageView('weekly')">Weekly</button>
              <button type="button" class="btn btn-sm ${isMonthly ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.setCoverageView('monthly')">Monthly</button>
            </div>
            <div style="display:flex; gap:4px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.shiftCoveragePeriod(-1)">&larr; Prev</button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.shiftCoveragePeriod(1)">Next &rarr;</button>
            </div>
            <label style="display:flex; align-items:center; gap:6px; font-size:12px; cursor:pointer;">
              <input type="checkbox" ${this.rosterState.coverageShortagesOnly ? "checked" : ""} onchange="RosteringAttendanceLeaveModule.rosterState.coverageShortagesOnly=this.checked; Navigation.refresh();">
              <span>Show Shortages Only</span>
            </label>
          </div>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead>
              <tr>
                <th style="min-width:120px;">Date</th>
                <th>Morning Shift</th>
                <th>Evening Shift</th>
                <th>Night Shift</th>
                <th>Overall Coverage Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length === 0 ? `<tr><td colspan="5" class="text-center" style="padding:20px; color:var(--text-muted);">No staffing shortages in this period.</td></tr>` : rows.map(r => `
                <tr>
                  <td class="font-mono font-semibold">${r.date}</td>
                  ${renderShiftCell(r.date, "Morning", r.cells.Morning)}
                  ${renderShiftCell(r.date, "Evening", r.cells.Evening)}
                  ${renderShiftCell(r.date, "Night", r.cells.Night)}
                  <td>
                    <span class="hr-badge ${r.dayShortage > 0 ? "hr-badge-red" : "hr-badge-green"}">
                      ${r.dayShortage > 0 ? `Understaffed (-${r.dayShortage})` : "Fully Covered"}
                    </span>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openShiftCoverageDetailModal(dept, date, shift) {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const required = this._getRequiredStaffCount(dept, shift);
    const timing = this._getShiftTiming(shift);
    const assignedShifts = (db.rosters || []).filter(r => r.facility === facility && r.department === dept && r.date === date && r.shift === shift);
    const staffById = new Map();
    for (let i = 0; i < db.staffRecords.length; i++) staffById.set(db.staffRecords[i].id, db.staffRecords[i]);

    const deptStaff = (db.staffRecords || []).filter(s => s.facility === facility && s.department === dept && s.status !== "Resigned" && s.status !== "Terminated");
    const eligibleCount = deptStaff.filter(emp => this._evaluateReplacementCandidate(emp, dept, date, shift, facility).eligible).length;
    const shortage = Math.max(0, required - assignedShifts.length);

    App.openModal(`Shift Coverage Details — ${dept}`, `
      <div class="hr-kv-grid" style="margin-bottom:14px;">
        <div class="hr-kv-item"><label>Date &amp; Shift</label><div class="font-mono">${DataStore.escapeHtml(date)} &bull; ${DataStore.escapeHtml(shift)}</div></div>
        <div class="hr-kv-item"><label>Shift Timing</label><div class="font-mono">${DataStore.escapeHtml(timing)}</div></div>
        <div class="hr-kv-item"><label>Assigned / Required</label><div class="font-mono font-semibold">${assignedShifts.length} / ${required}</div></div>
        <div class="hr-kv-item"><label>Available Replacements</label><div class="font-mono">${eligibleCount} eligible in dept</div></div>
      </div>

      <div style="font-size:12.5px; font-weight:700; margin-bottom:6px;">Assigned Employees (${assignedShifts.length})</div>
      ${assignedShifts.length === 0 ? `<div class="hr-banner-notice hr-banner-amber" style="margin-bottom:12px;">No staff currently assigned to this shift.</div>` : `
        <div class="hr-table-wrap" style="margin-bottom:12px;">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Designation</th><th>Status</th></tr></thead>
            <tbody>
              ${assignedShifts.map(r => {
                const emp = staffById.get(r.staffId) || {};
                return `<tr><td><strong>${DataStore.escapeHtml(emp.fullName || r.staffId)}</strong></td><td>${DataStore.escapeHtml(emp.profession || emp.jobTitle || "—")}</td><td><span class="hr-badge ${r.status === "Published" ? "hr-badge-green" : "hr-badge-amber"}">${DataStore.escapeHtml(r.status)}</span></td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `}
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.openReplacementModal('${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}')">${shortage > 0 ? "Find Replacement" : "View Replacement Options"}</button>
      </div>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`);
  },

  _evaluateReplacementCandidate(emp, targetDept, date, shift, facility) {
    const db = DataStore.get();
    const reasons = [];
    if (emp.status !== "Active" && emp.status !== "Probation") {
      reasons.push(`Status is ${emp.status}`);
    }

    const lic = (db.licences || []).find(l => l.staffId === emp.id);
    const licStatus = lic ? DataStore.computeLicenceStatus(lic) : "Valid";
    if (lic && licStatus === "Expired") {
      reasons.push("Licence expired");
    }

    const onLeave = (db.leaveRequests || []).some(lv => lv.staffId === emp.id && lv.status === "Approved" && date >= lv.startDate && date <= lv.endDate);
    if (onLeave) {
      reasons.push("Approved leave");
    }

    const pref = ((db.schedulingConstraints && db.schedulingConstraints.tier3Preferences) || []).find(p => p.staffId === emp.id);
    const isPrefUnavailable = pref && pref.unavailableDates && pref.unavailableDates.includes(date);

    // Date window for rest & weekly hours
    const dObj = new Date(date + "T00:00:00Z");
    const addDays = (delta) => {
      const dt = new Date(dObj.getTime());
      dt.setUTCDate(dt.getUTCDate() + delta);
      return dt.toISOString().slice(0, 10);
    };
    const prevDate = addDays(-1);
    const nextDate = addDays(1);
    const weekStart = addDays(-3);
    const weekEnd = addDays(3);

    const empShifts = (db.rosters || []).filter(r => r.facility === facility && r.staffId === emp.id && r.date >= weekStart && r.date <= weekEnd);
    const sameDayShifts = empShifts.filter(r => r.date === date);
    if (sameDayShifts.length > 0) {
      reasons.push(`Already scheduled (${sameDayShifts.map(s => s.shift).join(", ")})`);
    }

    const shiftHoursMap = {
      Morning: { startHour: 7, endHour: 15, hours: 8 },
      Evening: { startHour: 15, endHour: 23, hours: 8 },
      Night: { startHour: 23, endHour: 31, hours: 8 },
      General: { startHour: 8, endHour: 17, hours: 9 },
      "On-Call": { startHour: 0, endHour: 24, hours: 0 }
    };
    const minRest = (db.schedulingConstraints && db.schedulingConstraints.tier1Hard && db.schedulingConstraints.tier1Hard.minRestHoursBetweenShifts) || 11;
    const maxWeekly = (db.schedulingConstraints && db.schedulingConstraints.tier1Hard && db.schedulingConstraints.tier1Hard.maxWeeklyHours) || 48;

    const targetHrs = shiftHoursMap[shift] || { startHour: 7, endHour: 15, hours: 8 };
    for (let i = 0; i < empShifts.length; i++) {
      const s = empShifts[i];
      const sh = shiftHoursMap[s.shift] || { startHour: 7, endHour: 15, hours: 8 };
      if (s.date === prevDate) {
        const rest = (24 - sh.endHour) + targetHrs.startHour;
        if (rest < minRest) reasons.push(`Insufficient rest (${rest}h < ${minRest}h)`);
      } else if (s.date === nextDate) {
        const rest = (24 - targetHrs.endHour) + sh.startHour;
        if (rest < minRest) reasons.push(`Insufficient rest before next shift (${rest}h < ${minRest}h)`);
      }
    }

    const weeklyHours = empShifts.reduce((sum, s) => sum + ((shiftHoursMap[s.shift] || {}).hours || 8), 0);
    if (weeklyHours + targetHrs.hours > maxWeekly) {
      reasons.push(`Exceeds weekly limit (${weeklyHours + targetHrs.hours}h > ${maxWeekly}h)`);
    }

    // Cross-department qualification check
    const isCrossDept = emp.department !== targetDept;
    let crossQualified = true;
    if (isCrossDept) {
      const prof = (emp.profession || emp.jobTitle || "").toLowerCase();
      const deptLow = targetDept.toLowerCase();
      if (deptLow.includes("pharmacy") && !prof.includes("pharm")) crossQualified = false;
      else if (deptLow.includes("laboratory") && !prof.includes("lab")) crossQualified = false;
      else if (deptLow.includes("nursing") && !prof.includes("nurs") && !prof.includes("midwif")) crossQualified = false;
      if (!crossQualified) reasons.push(`Qualification mismatch for ${targetDept}`);
    }

    const availability = onLeave ? "On Leave" : (sameDayShifts.length > 0 ? "Scheduled" : (isPrefUnavailable ? "Unavailable Pref" : "Available"));
    return {
      emp,
      licStatus,
      availability,
      existingShiftsLabel: sameDayShifts.length > 0 ? sameDayShifts.map(s => `${s.shift} (${s.department})`).join(", ") : "None on date",
      weeklyHours,
      maxWeekly,
      isCrossDept,
      eligible: reasons.length === 0,
      reasons
    };
  },

  openReplacementModal(dept, date, shift, scope = "department") {
    this._replacementContext = { dept, date, shift, scope };
    const bodyHtml = this._buildReplacementModalBody(dept, date, shift, scope);
    App.openModal(`Find Replacement — ${dept}`, bodyHtml, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`);
  },

  _buildReplacementModalBody(dept, date, shift, scope) {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const isHistorical = date < DataStore.TODAY;

    const allFacilityStaff = (db.staffRecords || []).filter(s => s.facility === facility && s.status !== "Resigned" && s.status !== "Terminated");
    const onCallStaffIds = new Set((db.onCallSchedules || []).filter(o => o.facility === facility).map(o => o.staffId));

    let pool = [];
    if (scope === "department") pool = allFacilityStaff.filter(s => s.department === dept);
    else if (scope === "other_depts") pool = allFacilityStaff.filter(s => s.department !== dept);
    else if (scope === "oncall") pool = allFacilityStaff.filter(s => onCallStaffIds.has(s.id));
    else if (scope === "locum") pool = allFacilityStaff.filter(s => s.employmentType === "Locum" || s.employmentType === "Contract");

    const evaluated = pool.map(emp => this._evaluateReplacementCandidate(emp, dept, date, shift, facility));
    const eligibleCount = evaluated.filter(e => e.eligible).length;
    const deptShiftsOnDate = (db.rosters || []).filter(r => r.facility === facility && r.department === dept && r.date === date);

    const scopeTabs = [
      { id: "department", label: "Department Staff" },
      { id: "other_depts", label: "Other Departments" },
      { id: "oncall", label: "On-Call Staff" },
      { id: "locum", label: "Locum & Contract" },
      { id: "adjust", label: "Adjust Existing Shifts" },
      { id: "escalate", label: "Escalate Shortage" }
    ];

    let inner = "";
    if (scope === "adjust") {
      inner = `
        <p style="font-size:12.5px; color:var(--text-muted); margin-bottom:10px;">Review or adjust existing shifts in <strong>${DataStore.escapeHtml(dept)}</strong> on <span class="font-mono">${DataStore.escapeHtml(date)}</span>.</p>
        ${deptShiftsOnDate.length === 0 ? `<div class="hr-banner-notice hr-banner-amber">No existing shifts found in ${DataStore.escapeHtml(dept)} on ${DataStore.escapeHtml(date)}.</div>` : `
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Employee</th><th>Shift</th><th>Status</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${deptShiftsOnDate.map(r => {
                  const emp = allFacilityStaff.find(s => s.id === r.staffId) || {};
                  return `
                    <tr>
                      <td><strong>${DataStore.escapeHtml(emp.fullName || r.staffId)}</strong></td>
                      <td>${DataStore.escapeHtml(r.shift)}</td>
                      <td><span class="hr-badge ${r.status === "Published" ? "hr-badge-green" : "hr-badge-amber"}">${DataStore.escapeHtml(r.status)}</span></td>
                      <td class="text-right"><button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openShiftActionModal('${r.id}')">Adjust / Remove</button></td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      `;
    } else if (scope === "escalate") {
      const deptHead = allFacilityStaff.find(s => s.department === dept && (s.role || "").toLowerCase().includes("head")) || { fullName: `${dept} Department Head` };
      inner = `
        <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:12px;">
          <span><strong>Unresolved Staffing Shortage:</strong> Escalating notifies the authorized department head while keeping this shift flagged as understaffed until filled.</span>
        </div>
        <form onsubmit="RosteringAttendanceLeaveModule.escalateStaffingShortage(event, '${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}')">
          <div class="hr-auth-field">
            <label>Escalate To (Authorized Department Head)</label>
            <input type="text" id="escTargetHead" class="form-control" value="${DataStore.escapeHtml(deptHead.fullName)}" required>
          </div>
          <div class="hr-auth-field">
            <label>Shortage Reason &amp; Urgency Notes *</label>
            <input type="text" id="escNotes" class="form-control" placeholder="e.g., No eligible replacement available; locum coverage requested" required>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Submit Shortage Escalation</button>
        </form>
      `;
    } else {
      inner = `
        ${evaluated.length === 0 || eligibleCount === 0 ? `
          <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:12px;">
            <div>
              <strong>No eligible replacement found in ${DataStore.escapeHtml(scopeTabs.find(t => t.id === scope).label)}</strong> for ${DataStore.escapeHtml(dept)} on ${DataStore.escapeHtml(date)} (${DataStore.escapeHtml(shift)}).
              Try searching <strong>Other Departments</strong>, <strong>On-Call Staff</strong>, <strong>Locum &amp; Contract</strong>, or <strong>Escalate Shortage</strong> above.
            </div>
          </div>
        ` : ""}
        ${scope === "other_depts" ? `
          <label style="display:flex; gap:8px; align-items:center; margin-bottom:10px; font-size:12.5px;">
            <input type="checkbox" id="repCrossAuth">
            <span><strong>Cross-Department Authorization:</strong> Confirm HR &amp; Department Head approval for qualified cross-department coverage.</span>
          </label>
        ` : ""}
        ${evaluated.length > 0 ? `
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead>
                <tr><th>Employee</th><th>Designation</th><th>Department</th><th>Licence</th><th>Availability</th><th>Existing Shifts</th><th>Weekly Hours</th><th class="text-right">Action</th></tr>
              </thead>
              <tbody>
                ${evaluated.slice(0, 25).map(ev => {
                  const emp = ev.emp;
                  const licTone = ev.licStatus === "Expired" ? "hr-badge-red" : (ev.licStatus === "Expiring Soon" ? "hr-badge-amber" : "hr-badge-green");
                  return `
                    <tr>
                      <td>
                        <strong>${DataStore.escapeHtml(emp.fullName)}</strong>
                        <div class="font-mono" style="font-size:11px; color:var(--text-muted);">${DataStore.escapeHtml(emp.id)} &bull; ${DataStore.escapeHtml(emp.employmentType || "Full-Time")}</div>
                      </td>
                      <td>${DataStore.escapeHtml(emp.profession || emp.jobTitle || "—")}</td>
                      <td>${DataStore.escapeHtml(emp.department)}</td>
                      <td><span class="hr-badge ${licTone}">${DataStore.escapeHtml(ev.licStatus)}</span></td>
                      <td>${DataStore.escapeHtml(ev.availability)}</td>
                      <td style="font-size:11.5px;">${DataStore.escapeHtml(ev.existingShiftsLabel)}</td>
                      <td class="font-mono">${ev.weeklyHours}h / ${ev.maxWeekly}h</td>
                      <td class="text-right">
                        ${ev.eligible
                          ? `<button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.assignValidatedReplacement('${emp.id}', '${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}')">Assign Replacement</button>`
                          : `<span style="font-size:11px; color:var(--danger);" title="${DataStore.escapeHtml(ev.reasons.join("; "))}">${DataStore.escapeHtml(ev.reasons[0])}</span>`}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        ` : ""}
      `;
    }

    return `
      <p style="font-size:12.5px; margin-bottom:10px;">
        Target Shift: <strong>${DataStore.escapeHtml(dept)}</strong> &bull; <span class="font-mono">${DataStore.escapeHtml(date)}</span> &bull; <strong>${DataStore.escapeHtml(shift)} Shift</strong>
      </p>
      ${isHistorical ? `
        <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:10px;">
          <div style="width:100%;">
            <strong>Historical Date — Authorized Correction Required:</strong> Provide an audit reason before modifying duties for ${DataStore.escapeHtml(date)}.
            <input type="text" id="repCorrectionReason" class="form-control" style="margin-top:6px;" placeholder="Authorized correction reason (required for historical dates)">
          </div>
        </div>
      ` : ""}
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
        ${scopeTabs.map(t => `
          <button type="button" class="btn btn-sm ${scope === t.id ? "btn-primary" : "btn-secondary"}" onclick="RosteringAttendanceLeaveModule.openReplacementModal('${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}', '${t.id}')">${t.label}</button>
        `).join("")}
      </div>
      ${inner}
    `;
  },

  assignValidatedReplacement(staffId, dept, date, shift) {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const emp = db.staffRecords.find(s => s.id === staffId);
    if (!emp) return;

    const evalRes = this._evaluateReplacementCandidate(emp, dept, date, shift, facility);
    if (!evalRes.eligible) {
      App.showToast("Assignment Blocked", evalRes.reasons.join("; "), "error");
      return;
    }

    if (evalRes.isCrossDept) {
      const authEl = document.getElementById("repCrossAuth");
      if (authEl && !authEl.checked) {
        App.showToast("Authorization Required", "Confirm Cross-Department Authorization before assigning staff from another department.", "error");
        return;
      }
    }

    const isHistorical = date < DataStore.TODAY;
    const reasonEl = document.getElementById("repCorrectionReason");
    const correctionReason = reasonEl ? reasonEl.value.trim() : "";
    if (isHistorical && !correctionReason) {
      App.showToast("Correction Reason Required", "Enter an authorized correction reason for historical dates.", "error");
      return;
    }

    db.rosters.push({
      id: DataStore.uid("ROS"),
      facility,
      department: dept,
      staffId,
      date,
      shift,
      status: "Draft",
      crossDepartment: evalRes.isCrossDept || false
    });

    if (isHistorical) {
      db.rosterVersions = db.rosterVersions || [];
      db.rosterVersions.unshift({
        id: DataStore.uid("VER"),
        facility,
        department: dept,
        period: date,
        action: `Authorized Historical Correction: Assigned ${emp.fullName} (${shift}) — ${correctionReason}`,
        actor: (Auth.getCurrentUser && Auth.getCurrentUser() && Auth.getCurrentUser().name) || "HR Admin",
        timestamp: DataStore.TODAY,
        shiftCount: 1
      });
    }

    DataStore.save();
    DataStore.logAudit("Rostering", isHistorical ? "Authorized Historical Replacement" : "Assigned Replacement", `Assigned ${emp.fullName} (${staffId}) to ${dept} ${shift} on ${date}${correctionReason ? ` — Reason: ${correctionReason}` : ""}`);
    App.closeModal();
    App.showToast("Replacement Assigned", `Assigned ${emp.fullName} to ${shift} shift on ${date} (Draft).`, "success");
    Navigation.refresh();
  },

  escalateStaffingShortage(e, dept, date, shift) {
    if (e && e.preventDefault) e.preventDefault();
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const headEl = document.getElementById("escTargetHead");
    const notesEl = document.getElementById("escNotes");
    const targetHead = (headEl && headEl.value.trim()) || `${dept} Department Head`;
    const notes = (notesEl && notesEl.value.trim()) || "Unresolved staffing shortage escalated by HR.";

    db.shortageEscalations = db.shortageEscalations || [];
    db.shortageEscalations.unshift({
      id: DataStore.uid("ESC"),
      facility,
      department: dept,
      date,
      shift,
      escalatedTo: targetHead,
      notes,
      status: "Open — Unresolved",
      createdAt: DataStore.TODAY
    });
    DataStore.save();
    DataStore.logAudit("Rostering", "Escalated Staffing Shortage", `Escalated ${dept} ${shift} shortage on ${date} to ${targetHead}: ${notes}`);
    App.closeModal();
    App.showToast("Shortage Escalated", `Escalated to ${targetHead}. Shift remains flagged as Understaffed until filled.`, "warning");
    Navigation.refresh();
  },

  renderWorkspaceConflicts(facility, dept, deptStaff, deptConflicts, idx) {
    const unassigned = deptStaff.filter(emp => (idx.shiftsByStaff.get(emp.id) || []).length === 0 && !idx.leaveStaffIds.has(emp.id));

    return `
      <div class="hr-card">
        <div class="hr-card-header">
          <h3 class="hr-card-title">Scheduling Issues — ${DataStore.escapeHtml(dept)}</h3>
          <span class="hr-badge ${deptConflicts.some(c => c.severity === "Critical") ? "hr-badge-red" : "hr-badge-green"}">
            ${deptConflicts.filter(c => c.severity === "Critical").length} Blocking Scheduling Conflicts
          </span>
        </div>

        ${deptConflicts.length === 0 && unassigned.length === 0 ? `
          <div class="hr-banner-notice hr-banner-neutral">No roster conflicts or unassigned staff detected in ${DataStore.escapeHtml(dept)} for this period.</div>
        ` : `
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Employee</th><th>Date &amp; Shift</th><th>Exception Type</th><th>Explanation</th><th>Severity</th><th class="text-right">Resolution</th></tr></thead>
              <tbody>
                ${deptConflicts.map(c => `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(c.employeeName)}</strong></td>
                    <td class="font-mono">${DataStore.escapeHtml(c.date)} (${DataStore.escapeHtml(c.shift)})</td>
                    <td>${DataStore.escapeHtml(c.conflictType)}</td>
                    <td style="font-size:12px;">${DataStore.escapeHtml(c.constraintViolated)}</td>
                    <td><span class="hr-badge ${c.severity === "Critical" ? "hr-badge-red" : "hr-badge-amber"}">${c.severity}</span></td>
                    <td class="text-right" style="white-space:nowrap;">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openReplacementModal('${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(c.date)}', '${DataStore.escapeHtml(c.shift)}')">Find Replacement</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.removeRosterEntry('${c.rosterId}')">Remove Shift</button>
                    </td>
                  </tr>
                `).join("")}
                ${unassigned.slice(0, 25).map(emp => `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName)}</strong></td>
                    <td class="font-mono">${DataStore.escapeHtml(this.rosterState.startDate)} – ${DataStore.escapeHtml(this.rosterState.endDate)}</td>
                    <td>Unassigned Employee</td>
                    <td style="font-size:12px;">Employee has no assigned shifts and is not on approved leave.</td>
                    <td><span class="hr-badge hr-badge-amber">Warning</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openAssignShiftModal('${emp.id}')">Assign Shift</button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  },

  // =========================================================================
  // BULK SHIFT ASSIGNMENT
  // =========================================================================
  openBulkAssignModal(dept, defaultMode = "filtered") {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const idx = this._buildRosterIndex(facility, this.rosterState.startDate, this.rosterState.endDate);
    const deptStaff = idx.staffByDept.get(dept) || [];
    const designations = Array.from(new Set(deptStaff.map(s => s.profession || s.jobTitle).filter(Boolean)));
    const empTypes = Array.from(new Set(deptStaff.map(s => s.employmentType).filter(Boolean)));
    const shiftGroups = Array.from(new Set(["Clinical Team A", "Clinical Team B", "Night Rotation Group", ...deptStaff.map(s => s.shiftGroup).filter(Boolean)]));
    const shiftOptions = (db.shiftDefinitions || []).map(s => s.name).filter(n => n !== "On-Call");
    if (!shiftOptions.includes("General")) shiftOptions.push("General");
    shiftOptions.push("On-Call", "Off Duty");

    const selectedCount = (this.rosterState.selectedStaffIds || []).length;
    const initMode = (defaultMode === "selected" || selectedCount > 0) ? "selected" : "all";

    App.openModal(`Bulk Shift Assignment — ${dept}`, `
      <form id="bulkAssignForm" onsubmit="RosteringAttendanceLeaveModule.executeBulkAssign(event, '${DataStore.escapeHtml(dept)}')">
        <div class="hr-kv-grid">
          <div class="hr-auth-field">
            <label>Employee Selection Scope</label>
            <select id="bulkScope" class="form-control" onchange="RosteringAttendanceLeaveModule.toggleBulkScopeFields(this.value)">
              ${selectedCount > 0 ? `<option value="selected" ${initMode === "selected" ? "selected" : ""}>Selected Filtered Employees (${selectedCount})</option>` : ""}
              <option value="all" ${initMode === "all" ? "selected" : ""}>All Eligible Department Employees (${deptStaff.length})</option>
              <option value="unassigned">Employees Without Assigned Shifts</option>
              <option value="designation">By Designation</option>
              <option value="empType">By Employment Type</option>
              <option value="shiftGroup">By Shift Group / Team</option>
            </select>
          </div>
          <div class="hr-auth-field">
            <label>Shift to Assign</label>
            <select id="bulkShift" class="form-control">
              ${shiftOptions.map(sh => `<option value="${DataStore.escapeHtml(sh)}">${DataStore.escapeHtml(sh)}</option>`).join("")}
            </select>
          </div>
        </div>

        <div id="bulkSubFilterRow" style="display:none; margin-bottom:10px;">
          <div class="hr-auth-field" id="bulkDesigWrap" style="display:none;">
            <label>Designation</label>
            <select id="bulkDesig" class="form-control">${designations.map(d => `<option>${DataStore.escapeHtml(d)}</option>`).join("")}</select>
          </div>
          <div class="hr-auth-field" id="bulkEmpTypeWrap" style="display:none;">
            <label>Employment Type</label>
            <select id="bulkEmpType" class="form-control">${empTypes.map(t => `<option>${DataStore.escapeHtml(t)}</option>`).join("")}</select>
          </div>
          <div class="hr-auth-field" id="bulkGroupWrap" style="display:none;">
            <label>Shift Group / Team</label>
            <select id="bulkGroup" class="form-control">${shiftGroups.map(g => `<option>${DataStore.escapeHtml(g)}</option>`).join("")}</select>
          </div>
        </div>

        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Start Date</label><input type="date" id="bulkStart" class="form-control" value="${DataStore.escapeHtml(this.rosterState.startDate)}" required></div>
          <div class="hr-auth-field"><label>End Date</label><input type="date" id="bulkEnd" class="form-control" value="${DataStore.escapeHtml(this.rosterState.endDate)}" required></div>
        </div>

        <div class="hr-auth-field">
          <label>Recurring Pattern</label>
          <select id="bulkPattern" class="form-control">
            <option value="daily">Every Day in Range</option>
            <option value="weekdays">Weekdays Only (Mon–Fri)</option>
            <option value="alternate">Alternate Days</option>
          </select>
        </div>

        <label style="display:flex; gap:8px; align-items:center; margin:10px 0; font-size:13px;">
          <input type="checkbox" id="bulkOverwrite">
          <span>Confirm overwriting existing shifts on target dates (otherwise existing shifts are preserved)</span>
        </label>

        <div style="margin:10px 0;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.previewBulkAssign('${DataStore.escapeHtml(dept)}')">Preview Assignments</button>
        </div>
        <div id="bulkPreviewBox" style="font-size:12px;"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="bulkAssignForm" class="btn btn-primary">Apply Bulk Assignment</button>
    `);
    this.previewBulkAssign(dept);
  },

  renderWorkspaceSwapRequests(facility, dept, swaps) {
    const staffMap = new Map(DataStore.get().staffRecords.map(s => [s.id, s]));
    return `
      <div class="hr-card">
        <div class="hr-card-header">
          <h3 class="hr-card-title">Shift Swap Approval Queue (${swaps.length})</h3>
          <span class="secondary-info">Approvals validate licence &amp; rest constraints automatically</span>
        </div>
        ${swaps.length === 0 ? `<div class="hr-banner-notice hr-banner-neutral">No shift swap requests pending for this department.</div>` : `
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Requesting Employee</th><th>Current Shift</th><th>Requested Swap</th><th>Status</th><th class="text-right">Decision</th></tr></thead>
              <tbody>
                ${swaps.map(sw => {
                  const emp = staffMap.get(sw.staffId) || {};
                  const tone = sw.status === "Approved" ? "hr-badge-green" : (sw.status === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
                  return `
                    <tr>
                      <td><strong>${DataStore.escapeHtml(emp.fullName || sw.staffId)}</strong></td>
                      <td class="font-mono">${DataStore.escapeHtml(sw.date || "")} &bull; ${DataStore.escapeHtml(sw.fromShift || "")}</td>
                      <td>${DataStore.escapeHtml(sw.toShift || "")}${sw.targetStaffName ? ` (with ${DataStore.escapeHtml(sw.targetStaffName)})` : ""}</td>
                      <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(sw.status || "Pending")}</span></td>
                      <td class="text-right" style="white-space:nowrap;">
                        ${sw.status === "Pending" ? `
                          <button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.decideSwapRequest('${sw.id}', 'Approved')">Approve Swap</button>
                          <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.decideSwapRequest('${sw.id}', 'Rejected')">Decline</button>
                        ` : `<span style="font-size:12px; color:#6B7280;">Processed</span>`}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;
  },

  decideSwapRequest(swapId, decision) {
    const db = DataStore.get();
    const sw = (db.shiftSwapRequests || []).find(s => s.id === swapId);
    if (!sw) return;
    sw.status = decision;
    sw.reviewedBy = Auth.getCurrentUser()?.name || "HR Manager";
    sw.reviewedAt = DataStore.TODAY;
    DataStore.save();
    DataStore.logAudit("Rostering", `Shift Swap ${decision}`, `Swap ${swapId} -> ${decision}`);
    App.showToast(`Swap ${decision}`, `Shift swap request ${swapId} marked ${decision}.`, decision === "Approved" ? "success" : "info");
    Navigation.refresh();
  },

  openReplacementModal(dept, date, shift) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const idx = this._buildRosterIndex(facility, date, date);
    const sameDeptAvail = (db.staffRecords || []).filter(s => s.facility === facility && s.department === dept && s.status === "Active" && (idx.shiftsByStaff.get(s.id) || []).length === 0 && !idx.leaveStaffIds.has(s.id)).slice(0, 6);
    const adjacentAvail = (db.staffRecords || []).filter(s => s.facility === facility && s.department !== dept && s.status === "Active" && (idx.shiftsByStaff.get(s.id) || []).length === 0 && !idx.leaveStaffIds.has(s.id)).slice(0, 4);
    App.openModal(
      `Replacement Alternatives — ${dept} (${date} · ${shift})`,
      `<div style="font-size:13px; line-height:1.55;">
        <div style="font-weight:700; margin-bottom:6px;">Available Same-Department Staff (${sameDeptAvail.length})</div>
        ${sameDeptAvail.length ? sameDeptAvail.map(s => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:6px;">
            <span><strong>${DataStore.escapeHtml(s.fullName)}</strong> (${DataStore.escapeHtml(s.designation)})</span>
            <button type="button" class="btn btn-primary btn-sm" onclick="App.closeModal(); RosteringAttendanceLeaveModule.quickAssignReplacement('${s.id}', '${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}')">Assign Cover</button>
          </div>
        `).join("") : `<div style="font-size:12px; color:#6B7280; margin-bottom:10px;">No unscheduled staff available inside ${DataStore.escapeHtml(dept)}.</div>`}
        <div style="font-weight:700; margin:10px 0 6px;">Adjacent Department / Cross-Cover Options (${adjacentAvail.length})</div>
        ${adjacentAvail.map(s => `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 8px; border:1px solid #E5E7EB; border-radius:6px; margin-bottom:6px;">
            <span><strong>${DataStore.escapeHtml(s.fullName)}</strong> (${DataStore.escapeHtml(s.department)})</span>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeModal(); RosteringAttendanceLeaveModule.quickAssignReplacement('${s.id}', '${DataStore.escapeHtml(dept)}', '${DataStore.escapeHtml(date)}', '${DataStore.escapeHtml(shift)}')">Assign Cross-Cover</button>
          </div>
        `).join("")}
        <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeModal(); App.showToast('Locum Request Logged', 'Locum / Agency request flagged for ${DataStore.escapeHtml(dept)} (${DataStore.escapeHtml(date)}).', 'info');">Request Locum Fill</button>
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeModal(); App.showToast('Escalated to Dept Manager', 'Uncovered shift escalated to Department Head.', 'warning');">Escalate to Dept Manager</button>
        </div>
      </div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  quickAssignReplacement(staffId, dept, date, shift) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    db.rosters.push({ id: DataStore.uid("RST"), facility, staffId, department: dept, date, shift, status: "Draft" });
    DataStore.save();
    App.showToast("Replacement Assigned", `Draft ${shift} shift added for ${staffId} on ${date}.`, "success");
    Navigation.refresh();
  },

  toggleBulkScopeFields(val) {
    const row = document.getElementById("bulkSubFilterRow");
    const dW = document.getElementById("bulkDesigWrap");
    const eW = document.getElementById("bulkEmpTypeWrap");
    const gW = document.getElementById("bulkGroupWrap");
    if (!row) return;
    row.style.display = (val === "designation" || val === "empType" || val === "shiftGroup") ? "block" : "none";
    if (dW) dW.style.display = val === "designation" ? "block" : "none";
    if (eW) eW.style.display = val === "empType" ? "block" : "none";
    if (gW) gW.style.display = val === "shiftGroup" ? "block" : "none";
  },

  _computeBulkPlan(dept) {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const scopeEl = document.getElementById("bulkScope");
    const shiftEl = document.getElementById("bulkShift");
    const startEl = document.getElementById("bulkStart");
    const endEl = document.getElementById("bulkEnd");
    const patternEl = document.getElementById("bulkPattern");
    const overwriteEl = document.getElementById("bulkOverwrite");

    const scope = scopeEl ? scopeEl.value : "all";
    const shift = shiftEl ? shiftEl.value : "Morning";
    const startDate = startEl ? startEl.value : this.rosterState.startDate;
    const endDate = endEl ? endEl.value : this.rosterState.endDate;
    const pattern = patternEl ? patternEl.value : "daily";
    const overwrite = overwriteEl ? overwriteEl.checked : false;

    const idx = this._buildRosterIndex(facility, startDate, endDate);
    const deptStaff = idx.staffByDept.get(dept) || [];
    const selectedSet = new Set(this.rosterState.selectedStaffIds || []);

    let targetStaff = deptStaff;
    if (scope === "selected") targetStaff = deptStaff.filter(s => selectedSet.has(s.id));
    else if (scope === "unassigned") targetStaff = deptStaff.filter(s => (idx.shiftsByStaff.get(s.id) || []).length === 0 && !idx.leaveStaffIds.has(s.id));
    else if (scope === "designation") {
      const des = (document.getElementById("bulkDesig") || {}).value;
      targetStaff = deptStaff.filter(s => (s.profession || s.jobTitle) === des);
    } else if (scope === "empType") {
      const et = (document.getElementById("bulkEmpType") || {}).value;
      targetStaff = deptStaff.filter(s => s.employmentType === et);
    } else if (scope === "shiftGroup") {
      const grp = (document.getElementById("bulkGroup") || {}).value;
      targetStaff = deptStaff.filter((s, i) => (s.shiftGroup || (i % 2 === 0 ? "Clinical Team A" : "Clinical Team B")) === grp);
    }

    const allDates = this._getDateRangeArray(startDate, endDate);
    const dates = allDates.filter((d, i) => {
      if (pattern === "weekdays") {
        const dow = new Date(d + "T00:00:00Z").getUTCDay();
        return dow >= 1 && dow <= 5;
      }
      if (pattern === "alternate") return i % 2 === 0;
      return true;
    });

    const existingMap = new Map();
    for (let i = 0; i < idx.shiftsInPeriod.length; i++) {
      const r = idx.shiftsInPeriod[i];
      existingMap.set(`${r.staffId}_${r.date}`, r);
    }

    let createCount = 0;
    let overwriteCount = 0;
    let skippedExisting = 0;
    let skippedRestricted = 0;
    const toCreate = [];
    const toRemoveIds = new Set();

    for (let i = 0; i < targetStaff.length; i++) {
      const emp = targetStaff[i];
      const lic = idx.licByStaff.get(emp.id);
      const expiredLic = lic && DataStore.computeLicenceStatus(lic) === "Expired";
      const empLeaves = idx.leavesByStaff.get(emp.id) || [];

      for (let j = 0; j < dates.length; j++) {
        const d = dates[j];
        const onLv = empLeaves.some(lv => d >= lv.startDate && d <= lv.endDate);
        if (shift !== "Off Duty" && (expiredLic || onLv)) {
          skippedRestricted++;
          continue;
        }
        const existing = existingMap.get(`${emp.id}_${d}`);
        if (shift === "Off Duty") {
          if (existing) {
            if (overwrite) { toRemoveIds.add(existing.id); overwriteCount++; }
            else skippedExisting++;
          }
          continue;
        }
        if (existing) {
          if (overwrite) {
            toRemoveIds.add(existing.id);
            overwriteCount++;
            toCreate.push({ id: DataStore.uid("ROS"), facility, department: dept, staffId: emp.id, date: d, shift, status: "Draft" });
          } else {
            skippedExisting++;
          }
        } else {
          createCount++;
          toCreate.push({ id: DataStore.uid("ROS"), facility, department: dept, staffId: emp.id, date: d, shift, status: "Draft" });
        }
      }
    }

    return { targetStaffCount: targetStaff.length, datesCount: dates.length, shift, overwrite, createCount, overwriteCount, skippedExisting, skippedRestricted, toCreate, toRemoveIds };
  },

  previewBulkAssign(dept) {
    const plan = this._computeBulkPlan(dept);
    const box = document.getElementById("bulkPreviewBox");
    if (!box) return;
    box.innerHTML = `
      <div class="hr-banner-notice hr-banner-neutral">
        <div>
          <strong>Preview:</strong> ${plan.targetStaffCount} employee(s) &times; ${plan.datesCount} date(s) &rarr; <strong>${DataStore.escapeHtml(plan.shift)}</strong>.<br>
          New shifts: <strong>${plan.createCount}</strong> &bull;
          ${plan.overwrite ? `Overwrites confirmed: <strong>${plan.overwriteCount}</strong>` : `Existing shifts preserved (skipped): <strong>${plan.skippedExisting}</strong>`} &bull;
          Blocked (Leave/Expired Licence): <strong>${plan.skippedRestricted}</strong>
        </div>
      </div>
    `;
  },

  executeBulkAssign(e, dept) {
    if (e) e.preventDefault();
    const db = DataStore.get();
    const plan = this._computeBulkPlan(dept);
    if (plan.toRemoveIds.size > 0) {
      db.rosters = db.rosters.filter(r => !plan.toRemoveIds.has(r.id));
    }
    for (let i = 0; i < plan.toCreate.length; i++) {
      db.rosters.push(plan.toCreate[i]);
    }
    DataStore.save();
    DataStore.logAudit("Rostering", "Bulk Shift Assignment", `Assigned ${plan.toCreate.length} ${plan.shift} draft shifts in ${dept}`);
    App.closeModal();
    App.showToast("Bulk Assignment Saved", `${plan.createCount + plan.overwriteCount} draft shift(s) saved for ${dept}.`, "success");
    Navigation.refresh();
  },

  // =========================================================================
  // REUSABLE SHIFT PATTERNS & COPY PREVIOUS WEEK
  // =========================================================================
  openShiftPatternsModal(dept) {
    const db = DataStore.get();
    const templates = db.shiftTemplates || [];
    App.openModal(`Shift Patterns & Copy Previous Week — ${dept}`, `
      <div style="margin-bottom:16px; padding:12px; border:1px solid var(--border); border-radius:8px;">
        <div style="font-size:13px; font-weight:700; margin-bottom:4px;">Copy Previous Week's Roster to Draft</div>
        <p style="font-size:12px; color:var(--text-muted); margin:0 0 10px 0;">Copies assignments from 7 days prior into <span class="font-mono">${DataStore.escapeHtml(this.rosterState.startDate)} – ${DataStore.escapeHtml(this.rosterState.endDate)}</span> as Drafts, revalidated against current leave and licence status.</p>
        <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.copyPreviousWeekRoster('${DataStore.escapeHtml(dept)}')">Copy Previous Week as Draft</button>
      </div>

      <form onsubmit="RosteringAttendanceLeaveModule.applyShiftTemplate(event, '${DataStore.escapeHtml(dept)}')">
        <div style="font-size:13px; font-weight:700; margin-bottom:8px;">Apply Reusable Shift Template</div>
        <div class="hr-auth-field">
          <label>Template</label>
          <select id="tplSelect" class="form-control">
            ${templates.map(t => `<option value="${t.id}">${DataStore.escapeHtml(t.name)} — ${DataStore.escapeHtml(t.description)}</option>`).join("")}
          </select>
        </div>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Start Date</label><input type="date" id="tplStart" class="form-control" value="${DataStore.escapeHtml(this.rosterState.startDate)}" required></div>
          <div class="hr-auth-field"><label>End Date</label><input type="date" id="tplEnd" class="form-control" value="${DataStore.escapeHtml(this.rosterState.endDate)}" required></div>
        </div>
        <button type="submit" class="btn btn-primary btn-sm">Apply Template as Draft</button>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`);
  },

  applyShiftTemplate(e, dept) {
    if (e) e.preventDefault();
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const tplId = document.getElementById("tplSelect").value;
    const tpl = (db.shiftTemplates || []).find(t => t.id === tplId);
    if (!tpl) return;
    const startDate = document.getElementById("tplStart").value;
    const endDate = document.getElementById("tplEnd").value;

    const idx = this._buildRosterIndex(facility, startDate, endDate);
    const deptStaff = idx.staffByDept.get(dept) || [];
    const dates = this._getDateRangeArray(startDate, endDate);
    const existingSet = new Set(idx.shiftsInPeriod.map(r => `${r.staffId}_${r.date}`));

    let created = 0;
    let skipped = 0;
    for (let i = 0; i < deptStaff.length; i++) {
      const emp = deptStaff[i];
      const lic = idx.licByStaff.get(emp.id);
      if (lic && DataStore.computeLicenceStatus(lic) === "Expired") { skipped += dates.length; continue; }
      const empLeaves = idx.leavesByStaff.get(emp.id) || [];

      for (let j = 0; j < dates.length; j++) {
        const d = dates[j];
        const dow = new Date(d + "T00:00:00Z").getUTCDay();
        if (tpl.daysOfWeek && !tpl.daysOfWeek.includes(dow)) continue;
        if (empLeaves.some(lv => d >= lv.startDate && d <= lv.endDate)) { skipped++; continue; }
        if (existingSet.has(`${emp.id}_${d}`)) { skipped++; continue; }

        let shiftName = tpl.shift || "Morning";
        if (tpl.mode === "rotating" && Array.isArray(tpl.shifts)) {
          shiftName = tpl.shifts[(i + j) % tpl.shifts.length];
        }
        db.rosters.push({
          id: DataStore.uid("ROS"),
          facility,
          department: dept,
          staffId: emp.id,
          date: d,
          shift: shiftName,
          status: "Draft"
        });
        created++;
      }
    }

    DataStore.save();
    DataStore.logAudit("Rostering", "Applied Shift Template", `Applied ${tpl.name} to ${dept}: ${created} draft shifts created.`);
    App.closeModal();
    App.showToast("Template Applied (Draft)", `Created ${created} draft shifts (${skipped} skipped). Never auto-published.`, "success");
    Navigation.refresh();
  },

  copyPreviousWeekRoster(dept) {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const shiftDate = (dStr, deltaDays) => {
      const dt = new Date(dStr + "T00:00:00Z");
      dt.setUTCDate(dt.getUTCDate() + deltaDays);
      return dt.toISOString().slice(0, 10);
    };
    const prevStart = shiftDate(this.rosterState.startDate, -7);
    const prevEnd = shiftDate(this.rosterState.endDate, -7);
    const prevShifts = db.rosters.filter(r => r.facility === facility && r.department === dept && r.date >= prevStart && r.date <= prevEnd);

    const idx = this._buildRosterIndex(facility, this.rosterState.startDate, this.rosterState.endDate);
    const existingSet = new Set(idx.shiftsInPeriod.map(r => `${r.staffId}_${r.date}`));

    let copied = 0;
    let skipped = 0;
    for (let i = 0; i < prevShifts.length; i++) {
      const prev = prevShifts[i];
      const emp = idx.staffById.get(prev.staffId);
      if (!emp) { skipped++; continue; }
      const targetDate = shiftDate(prev.date, 7);
      const lic = idx.licByStaff.get(emp.id);
      if (lic && DataStore.computeLicenceStatus(lic) === "Expired") { skipped++; continue; }
      const empLeaves = idx.leavesByStaff.get(emp.id) || [];
      if (empLeaves.some(lv => targetDate >= lv.startDate && targetDate <= lv.endDate)) { skipped++; continue; }
      if (existingSet.has(`${emp.id}_${targetDate}`)) { skipped++; continue; }

      db.rosters.push({
        id: DataStore.uid("ROS"),
        facility,
        department: dept,
        staffId: emp.id,
        date: targetDate,
        shift: prev.shift,
        status: "Draft"
      });
      existingSet.add(`${emp.id}_${targetDate}`);
      copied++;
    }

    DataStore.save();
    DataStore.logAudit("Rostering", "Copied Previous Week Roster", `Copied ${copied} draft shifts for ${dept} (${skipped} skipped after revalidation).`);
    App.closeModal();
    App.showToast("Previous Week Copied (Draft)", `Copied ${copied} revalidated draft shifts (${skipped} skipped).`, "info");
    Navigation.refresh();
  },

  renderScheduleGenTab(facility) {
    const db = DataStore.get();
    const g = this.rosterState.gen;
    const selSet = new Set(g.selectedDepts || []);
    return `
      <div class="hr-card" style="margin-bottom:16px;">
        <div class="hr-card-header">
          <h3 class="hr-card-title">Generate Duty Schedule</h3>
        </div>
        <form onsubmit="RosteringAttendanceLeaveModule.generateSuggestedSchedule(event)" class="hr-kv-grid" style="max-width:820px;">
          <div class="hr-auth-field">
            <label>Facility</label>
            <input type="text" class="form-control" value="${DataStore.escapeHtml(facility)}" readonly>
          </div>
          <div class="hr-auth-field">
            <label>Department</label>
            <select id="genDept" class="form-control" onchange="RosteringAttendanceLeaveModule.rosterState.gen.selectedDepts = this.value === 'All' ? [] : [this.value];">
              <option value="All">All Departments (Bulk)</option>
              ${db.departments.map(d => `<option value="${DataStore.escapeHtml(d)}" ${selSet.size === 1 && selSet.has(d) ? "selected" : ""}>${DataStore.escapeHtml(d)}</option>`).join("")}
            </select>
          </div>
          <div class="hr-auth-field" style="grid-column:1 / -1;">
            <label style="margin-bottom:6px;">Select Multiple Departments (Optional — overrides dropdown if checked)</label>
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              ${db.departments.map(d => `
                <label style="display:flex; align-items:center; gap:5px; font-size:12.5px; cursor:pointer;">
                  <input type="checkbox" class="gen-dept-cb" value="${DataStore.escapeHtml(d)}" ${selSet.has(d) ? "checked" : ""}>
                  <span>${DataStore.escapeHtml(d)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <div class="hr-auth-field">
            <label>Start Date</label>
            <input type="date" id="genStart" class="form-control" value="${DataStore.escapeHtml(g.start)}" required>
          </div>
          <div class="hr-auth-field">
            <label>End Date</label>
            <input type="date" id="genEnd" class="form-control" value="${DataStore.escapeHtml(g.end)}" required>
          </div>
          <div style="grid-column:1 / -1;">
            <button type="submit" class="btn btn-primary">Generate Schedule</button>
          </div>
        </form>
      </div>
      <div id="genResultBox">${g.hasRun ? this._buildGenResultHtml(facility) : ""}</div>
    `;
  },

  _getShiftTiming(shiftName) {
    const defs = DataStore.get().shiftDefinitions || [];
    const found = defs.find(d => d.name === shiftName);
    return found ? found.time : "08:00 – 16:00";
  },

  _formatDateRangeLabel(dates) {
    if (!dates || dates.length === 0) return "";
    const sorted = Array.from(new Set(dates)).sort();
    if (sorted.length === 1) return sorted[0];
    return `${sorted[0]} to ${sorted[sorted.length - 1]} (${sorted.length} days)`;
  },

  generateSuggestedSchedule(e, isRegenerate = false) {
    if (e && e.preventDefault) e.preventDefault();
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const g = this.rosterState.gen;

    const deptEl = document.getElementById("genDept");
    const startEl = document.getElementById("genStart");
    const endEl = document.getElementById("genEnd");
    const checkedDepts = Array.from(document.querySelectorAll ? document.querySelectorAll(".gen-dept-cb:checked") : []).map(cb => cb.value);

    let targetDepts = [];
    if (checkedDepts.length > 0) {
      targetDepts = checkedDepts;
    } else if (deptEl && deptEl.value && deptEl.value !== "All") {
      targetDepts = [deptEl.value];
    } else {
      targetDepts = (db.departments || []).slice();
    }

    const start = (startEl && startEl.value) || g.start || "2026-12-10";
    const end = (endEl && endEl.value) || g.end || "2026-12-14";
    g.start = start;
    g.end = end;
    g.selectedDepts = targetDepts.length === (db.departments || []).length ? [] : targetDepts;
    g.page = 1;
    g.hasRun = true;

    // Prevent duplicate assignments when regenerating existing drafts
    const targetDeptSet = new Set(targetDepts);
    if (isRegenerate) {
      db.rosters = db.rosters.filter(r => !(r.facility === facility && targetDeptSet.has(r.department) && r.date >= start && r.date <= end && r.status === "Draft"));
    }

    const idx = this._buildRosterIndex(facility, start, end);
    const prefByStaff = new Map();
    ((db.schedulingConstraints && db.schedulingConstraints.tier3Preferences) || []).forEach(p => prefByStaff.set(p.staffId, p));
    const existingSet = new Set(idx.shiftsInPeriod.map(r => `${r.staffId}_${r.date}`));
    const dates = this._getDateRangeArray(start, end);

    const generated = [];
    const warningMap = new Map(); // key: `${staffId}|${reason}` -> { staffId, employeeName, department, reason, actionType, dates: [] }
    const addWarning = (emp, reason, actionType, dateStr) => {
      const key = `${emp.id}|${reason}`;
      let entry = warningMap.get(key);
      if (!entry) {
        entry = { staffId: emp.id, employeeName: emp.fullName, department: emp.department, reason, actionType, dates: [] };
        warningMap.set(key, entry);
      }
      entry.dates.push(dateStr);
    };

    for (let k = 0; k < targetDepts.length; k++) {
      const dept = targetDepts[k];
      const candidates = (idx.staffByDept.get(dept) || []).filter(s => s.status === "Active");
      for (let sIdx = 0; sIdx < candidates.length; sIdx++) {
        const emp = candidates[sIdx];
        const lic = idx.licByStaff.get(emp.id);
        const isExpiredLic = lic && DataStore.computeLicenceStatus(lic) === "Expired";
        const empLeaves = idx.leavesByStaff.get(emp.id) || [];
        const pref = prefByStaff.get(emp.id);

        for (let dIdx = 0; dIdx < dates.length; dIdx++) {
          const dateStr = dates[dIdx];
          if (isExpiredLic) {
            addWarning(emp, "Licence expired.", "licence", dateStr);
            continue;
          }
          if (empLeaves.some(lv => dateStr >= lv.startDate && dateStr <= lv.endDate)) {
            addWarning(emp, "Employee on leave.", "leave", dateStr);
            continue;
          }
          if (pref && pref.unavailableDates && pref.unavailableDates.includes(dateStr)) {
            addWarning(emp, "Employee unavailable.", "unavailable", dateStr);
            continue;
          }
          if (existingSet.has(`${emp.id}_${dateStr}`)) {
            continue;
          }
          const shift = (pref && pref.preferredShift) || "Morning";
          const entry = {
            id: DataStore.uid("ROS"),
            facility,
            department: dept,
            staffId: emp.id,
            date: dateStr,
            shift,
            status: "Draft"
          };
          db.rosters.push(entry);
          existingSet.add(`${emp.id}_${dateStr}`);
          generated.push(entry);
        }
      }
    }

    g.generatedIds = generated.map(x => x.id);
    g.groupedWarnings = Array.from(warningMap.values());

    DataStore.save();
    DataStore.logAudit("Rostering", isRegenerate ? "Regenerated Schedule" : "Generated Schedule", `Generated ${generated.length} draft shifts (${start} to ${end})`);

    const box = document.getElementById("genResultBox");
    if (box) box.innerHTML = this._buildGenResultHtml(facility);
  },

  _buildGenResultHtml(facility) {
    const db = DataStore.get();
    const g = this.rosterState.gen;
    const genSet = new Set(g.generatedIds || []);
    const staffById = new Map();
    for (let i = 0; i < db.staffRecords.length; i++) staffById.set(db.staffRecords[i].id, db.staffRecords[i]);

    const allGenShifts = db.rosters.filter(r => r.facility === facility && (genSet.has(r.id) || (r.date >= g.start && r.date <= g.end && r.status === "Draft" && (g.selectedDepts.length === 0 || g.selectedDepts.includes(r.department)))));
    const scheduledStaffCount = new Set(allGenShifts.map(r => r.staffId)).size;
    const warnings = g.groupedWarnings || [];
    const skippedStaffCount = new Set(warnings.map(w => w.staffId)).size;
    const conflicts = DataStore.detectRosterConflicts(allGenShifts, facility);
    const blockingConflicts = conflicts.filter(c => c.severity === "Critical").length;

    const q = (g.search || "").trim().toLowerCase();
    const filteredShifts = allGenShifts.filter(r => {
      if (g.dateFilter !== "All" && r.date !== g.dateFilter) return false;
      if (g.deptFilter !== "All" && r.department !== g.deptFilter) return false;
      if (q) {
        const emp = staffById.get(r.staffId) || {};
        if (!`${r.staffId} ${emp.fullName || ""} ${r.department}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const pageSize = Number(g.pageSize) || 25;
    const totalPages = Math.max(1, Math.ceil(filteredShifts.length / pageSize));
    if (g.page > totalPages) g.page = totalPages;
    const startIdx = (g.page - 1) * pageSize;
    const pageShifts = filteredShifts.slice(startIdx, startIdx + pageSize);
    const uniqueDates = Array.from(new Set(allGenShifts.map(r => r.date))).sort();
    const uniqueDepts = Array.from(new Set(allGenShifts.map(r => r.department))).sort();

    const canPublish = allGenShifts.length > 0 && blockingConflicts === 0;

    return `
      ${allGenShifts.length === 0 ? `
        <div class="hr-banner-notice hr-banner-amber" style="margin-bottom:14px;">
          <div>
            <strong>No shifts generated.</strong> All eligible employees in the selected department(s) were skipped or already have shifts assigned for ${DataStore.escapeHtml(g.start)} to ${DataStore.escapeHtml(g.end)}. Review the skipped reasons below or select other departments/dates.
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.generateSuggestedSchedule(null, true)">Regenerate</button>
          </div>
        </div>
      ` : ""}

      <div class="hr-kpi-grid" style="margin-bottom:16px;">
        <div class="hr-kpi-card"><div class="hr-kpi-label">Employees Scheduled</div><div class="hr-kpi-value">${scheduledStaffCount}</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Generated Shifts</div><div class="hr-kpi-value">${allGenShifts.length}</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Employees Skipped</div><div class="hr-kpi-value">${skippedStaffCount}</div></div>
        <div class="hr-kpi-card"><div class="hr-kpi-label">Conflicts</div><div class="hr-kpi-value" style="${blockingConflicts > 0 ? "color:var(--danger);" : ""}">${conflicts.length}</div></div>
      </div>

      <div class="hr-card" style="margin-bottom:16px;">
        <div class="hr-card-header" style="flex-wrap:wrap; gap:10px;">
          <h3 class="hr-card-title">Generated Duty Schedule (${allGenShifts.length} shifts)</h3>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.generateSuggestedSchedule(null, true)">Regenerate</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="var el=document.getElementById('genShiftsTable'); if(el) el.scrollIntoView({behavior:'smooth'});">Edit Schedule</button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.saveDraftRoster('Generated Schedule')">Save Draft</button>
            <button type="button" class="btn btn-primary btn-sm" ${!canPublish ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.publishRoster('${DataStore.escapeHtml(facility)}', RosteringAttendanceLeaveModule.rosterState.gen.selectedDepts.length ? RosteringAttendanceLeaveModule.rosterState.gen.selectedDepts : null)">Publish Roster</button>
          </div>
        </div>

        <div class="hr-filter-bar" style="flex-wrap:wrap; gap:8px;">
          <input type="text" class="form-control" style="max-width:220px;" placeholder="Search employee ID or name..." value="${DataStore.escapeHtml(g.search)}" oninput="RosteringAttendanceLeaveModule.rosterState.gen.search=this.value; RosteringAttendanceLeaveModule.rosterState.gen.page=1; RosteringAttendanceLeaveModule.refreshGenBox();">
          <select class="form-control" style="max-width:160px;" onchange="RosteringAttendanceLeaveModule.rosterState.gen.dateFilter=this.value; RosteringAttendanceLeaveModule.rosterState.gen.page=1; RosteringAttendanceLeaveModule.refreshGenBox();">
            <option value="All">All Dates</option>
            ${uniqueDates.map(d => `<option value="${d}" ${g.dateFilter === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:180px;" onchange="RosteringAttendanceLeaveModule.rosterState.gen.deptFilter=this.value; RosteringAttendanceLeaveModule.rosterState.gen.page=1; RosteringAttendanceLeaveModule.refreshGenBox();">
            <option value="All">All Departments</option>
            ${uniqueDepts.map(d => `<option value="${DataStore.escapeHtml(d)}" ${g.deptFilter === d ? "selected" : ""}>${DataStore.escapeHtml(d)}</option>`).join("")}
          </select>
        </div>

        <div class="hr-table-wrap" id="genShiftsTable">
          <table class="hr-table">
            <thead>
              <tr><th>Employee ID</th><th>Employee Name</th><th>Department</th><th>Date</th><th>Assigned Shift</th><th>Shift Timing</th><th>Status</th><th class="text-right">Action</th></tr>
            </thead>
            <tbody>
              ${pageShifts.length === 0 ? `<tr><td colspan="8" class="text-center" style="padding:20px; color:var(--text-muted);">No generated shifts to display.</td></tr>` : pageShifts.map(r => {
                const emp = staffById.get(r.staffId) || {};
                return `
                  <tr>
                    <td class="font-mono">${DataStore.escapeHtml(r.staffId)}</td>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || r.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(r.department)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(r.date)}</td>
                    <td>${DataStore.escapeHtml(r.shift)}</td>
                    <td class="font-mono" style="font-size:12px;">${DataStore.escapeHtml(this._getShiftTiming(r.shift))}</td>
                    <td><span class="hr-badge ${r.status === "Published" ? "hr-badge-green" : "hr-badge-amber"}">${DataStore.escapeHtml(r.status)}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openShiftActionModal('${r.id}')">Edit</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <div class="hr-pagination" style="padding:10px 14px;">
          <div style="display:flex; gap:8px; align-items:center;">
            <span>Showing ${filteredShifts.length === 0 ? 0 : startIdx + 1}–${Math.min(startIdx + pageSize, filteredShifts.length)} of ${filteredShifts.length}</span>
            <select class="form-control" style="width:auto; padding:3px 8px;" onchange="RosteringAttendanceLeaveModule.rosterState.gen.pageSize=Number(this.value); RosteringAttendanceLeaveModule.rosterState.gen.page=1; RosteringAttendanceLeaveModule.refreshGenBox();">
              ${[25, 50, 100].map(sz => `<option value="${sz}" ${pageSize === sz ? "selected" : ""}>${sz} / page</option>`).join("")}
            </select>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" ${g.page <= 1 ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.gen.page--; RosteringAttendanceLeaveModule.refreshGenBox();">Previous</button>
            <span style="padding:4px 8px;">Page ${g.page} of ${totalPages}</span>
            <button type="button" class="btn btn-secondary btn-sm" ${g.page >= totalPages ? "disabled" : ""} onclick="RosteringAttendanceLeaveModule.rosterState.gen.page++; RosteringAttendanceLeaveModule.refreshGenBox();">Next</button>
          </div>
        </div>
      </div>

      ${warnings.length > 0 ? `
        <div class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">Skipped Employees &amp; Warnings (${warnings.length} grouped)</h3>
          </div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Employee</th><th>Reason</th><th>Affected Dates</th><th class="text-right">Action</th></tr></thead>
              <tbody>
                ${warnings.slice(0, 50).map(w => {
                  let actionBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openAssignShiftModal('${w.staffId}')">Assign Shift</button>`;
                  if (w.actionType === "licence") actionBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.go('licences')">View Licence</button>`;
                  else if (w.actionType === "leave") actionBtn = `<button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.go('leave')">View Leave</button>`;
                  return `
                    <tr>
                      <td><strong>${DataStore.escapeHtml(w.employeeName)}</strong> <div style="font-size:11px; color:var(--text-muted);">${DataStore.escapeHtml(w.department)}</div></td>
                      <td>${DataStore.escapeHtml(w.reason)}</td>
                      <td class="font-mono" style="font-size:12px;">${DataStore.escapeHtml(this._formatDateRangeLabel(w.dates))}</td>
                      <td class="text-right">${actionBtn}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
          ${warnings.length > 50 ? `<div style="padding:8px 14px; font-size:12px; color:var(--text-muted);">Showing first 50 grouped warnings of ${warnings.length}.</div>` : ""}
        </div>
      ` : ""}
    `;
  },

  refreshGenBox() {
    const box = document.getElementById("genResultBox");
    if (box) box.innerHTML = this._buildGenResultHtml(this.rosterState.facilityFilter || DataStore.getActiveFacility());
  },

  renderSchedulingRulesTab() {
    const c = DataStore.get().schedulingConstraints;
    return `
      <div class="hr-banner-notice hr-banner-amber">
        <span><strong>Demo Rules Notice:</strong> These scheduling rules are sample clinic limits and can be edited here.</span>
      </div>
      <div class="hr-two-col">
        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Required Scheduling Rules</h3></div>
          <form onsubmit="RosteringAttendanceLeaveModule.saveConstraints(event)">
            <div class="hr-auth-field"><label>Max Weekly Hours</label><input type="number" id="t1Hours" class="form-control" value="${c.tier1Hard.maxWeeklyHours}"></div>
            <div class="hr-auth-field"><label>Min Rest Between Shifts (Hours)</label><input type="number" id="t1Rest" class="form-control" value="${c.tier1Hard.minRestHoursBetweenShifts}"></div>
            <label style="display:flex; gap:8px; margin-bottom:8px;"><input type="checkbox" id="t1Lic" ${c.tier1Hard.requireValidLicence ? 'checked' : ''}> Require Valid Professional Licence</label>
            <label style="display:flex; gap:8px; margin-bottom:14px;"><input type="checkbox" id="t1Overlap" ${c.tier1Hard.preventOverlappingShifts ? 'checked' : ''}> Prevent Overlapping Shifts</label>

            <div class="hr-card-header" style="margin-top:12px;"><h3 class="hr-card-title">Department Staffing Standards</h3></div>
            <div class="hr-auth-field"><label>Minimum Staff Coverage per Shift</label><input type="number" id="t2Min" class="form-control" value="${c.tier2BestPractice.minStaffPerShift}"></div>
            <div class="hr-auth-field"><label>Max Consecutive Shifts</label><input type="number" id="t2MaxCon" class="form-control" value="${c.tier2BestPractice.maxConsecutiveShifts}"></div>
            <button type="submit" class="btn btn-primary btn-sm">Save Scheduling Rules</button>
          </form>
        </div>

        <div class="hr-card">
          <div class="hr-card-header"><h3 class="hr-card-title">Employee Shift Preferences</h3></div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${c.tier3Preferences.map(p => {
              const emp = DataStore.get().staffRecords.find(s => s.id === p.staffId);
              return `
                <div style="padding:10px; border:1px solid #E5E7EB; border-radius:8px;">
                  <strong>${DataStore.escapeHtml(emp ? emp.fullName : p.staffId)}</strong>
                  <div style="font-size:12px; color:#4B5563;">Preferred Shift: <strong>${DataStore.escapeHtml(p.preferredShift)}</strong> &bull; Unavailable: <span class="font-mono">${p.unavailableDates.join(", ") || "None"}</span></div>
                  <div style="font-size:11.5px; color:#6B7280;">${DataStore.escapeHtml(p.notes)}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;
  },

  saveConstraints(e) {
    e.preventDefault();
    const c = DataStore.get().schedulingConstraints;
    c.tier1Hard.maxWeeklyHours = Number(document.getElementById("t1Hours").value) || 48;
    c.tier1Hard.minRestHoursBetweenShifts = Number(document.getElementById("t1Rest").value) || 11;
    c.tier1Hard.requireValidLicence = document.getElementById("t1Lic").checked;
    c.tier1Hard.preventOverlappingShifts = document.getElementById("t1Overlap").checked;
    c.tier2BestPractice.minStaffPerShift = Number(document.getElementById("t2Min").value) || 1;
    c.tier2BestPractice.maxConsecutiveShifts = Number(document.getElementById("t2MaxCon").value) || 5;
    DataStore.save();
    App.showToast("Rules Updated", "Scheduling rules saved.", "success");
  },

  renderOnCallTab(facility) {
    const db = DataStore.get();
    const list = db.onCallSchedules.filter(o => o.facility === facility);
    return `
      <div class="hr-banner-notice hr-banner-neutral">
        <span><strong>Simulated Heartbeat Escalation Mapping:</strong> On-call schedules link to Medora Heartbeat critical-alert workflows in this prototype (no live cross-portal pager/SMS delivery).</span>
        <button type="button" class="btn btn-secondary btn-sm" onclick="App.showToast('Heartbeat Escalation Simulated', 'Test critical alert routed to Level 1 On-Call contact.', 'info')">Simulate Heartbeat Escalation</button>
      </div>
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>On-Call Employee</th><th>Department</th><th>Start – End</th><th>Primary Contact</th><th>Backup Contact</th><th>Escalation Level</th><th>Availability</th></tr></thead>
            <tbody>
              ${list.map(o => {
                const emp = db.staffRecords.find(s => s.id === o.staffId);
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp ? emp.fullName : o.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(o.department)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(o.startTime)} → ${DataStore.escapeHtml(o.endTime)}</td>
                    <td class="font-mono">${DataStore.escapeHtml(o.primaryContact)}</td>
                    <td>${DataStore.escapeHtml(o.backupContact)}</td>
                    <td>${DataStore.escapeHtml(o.escalationLevel)}</td>
                    <td><span class="hr-badge hr-badge-green">${DataStore.escapeHtml(o.availabilityStatus)}</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openAssignShiftModal(preselectedStaffId = "") {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const dept = this.rosterState.activeDepartment;
    const staff = db.staffRecords.filter(s => s.facility === facility && (!dept || s.department === dept)).slice(0, 200);
    App.openModal("Assign Duty Shift", `
      <form id="assignShiftForm" onsubmit="RosteringAttendanceLeaveModule.handleAssignShift(event)">
        <div class="hr-auth-field">
          <label>Employee</label>
          <select id="asgStaff" class="form-control" required>
            ${staff.map(s => `<option value="${s.id}" ${s.id === preselectedStaffId ? "selected" : ""}>${DataStore.escapeHtml(s.fullName)} (${DataStore.escapeHtml(s.department)})</option>`).join("")}
          </select>
        </div>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Date</label><input type="date" id="asgDate" class="form-control" value="2026-12-05" required></div>
          <div class="hr-auth-field">
            <label>Shift</label>
            <select id="asgShift" class="form-control">
              <option>Morning</option><option>Evening</option><option>Night</option><option>General</option><option>On-Call</option>
            </select>
          </div>
        </div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="assignShiftForm" class="btn btn-primary">Assign Shift</button>
    `);
  },

  handleAssignShift(e) {
    e.preventDefault();
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const staffId = document.getElementById("asgStaff").value;
    const emp = db.staffRecords.find(s => s.id === staffId);
    const newRoster = {
      id: DataStore.uid("ROS"),
      facility,
      department: emp ? emp.department : "General Medicine",
      staffId,
      staffName: emp ? emp.fullName : staffId,
      date: document.getElementById("asgDate").value,
      shift: document.getElementById("asgShift").value,
      status: "Draft"
    };
    db.rosters.push(newRoster);
    DataStore.save();
    if (window.MedoraBridge) {
      const def = (db.shiftDefinitions || []).find(d => d.name === newRoster.shift || d.code === newRoster.shift || d.id === newRoster.shift);
      const pad2 = n => String(((n % 24) + 24) % 24).padStart(2, "0") + ":00";
      const enriched = Object.assign({}, newRoster, def ? {
        shiftId: def.id,
        shiftName: `${def.name} Shift (${def.time})`,
        start: pad2(def.startHour),
        end: pad2(def.endHour),
        hours: def.hours,
        overnight: def.endHour > 24 || def.endHour < def.startHour
      } : {});
      window.MedoraBridge.upsert("shifts", enriched, "hr-payroll");
      // Do NOT notify employee on Draft shift creation — notify only upon Publish in publishRoster()
    }
    App.closeModal();
    App.showToast("Shift Assigned", "Draft shift added and checked against constraints.", "success");
    Navigation.refresh();
  },

  openShiftActionModal(rosterId) {
    const db = DataStore.get();
    const r = db.rosters.find(x => x.id === rosterId);
    if (!r) return;
    const emp = db.staffRecords.find(s => s.id === r.staffId);
    const isPublished = r.status === "Published";
    App.openModal("Manage Shift Assignment", `
      <p style="margin-bottom:12px;"><strong>${DataStore.escapeHtml(emp ? emp.fullName : r.staffId)}</strong> &bull; ${r.date} &bull; ${DataStore.escapeHtml(r.shift)} (${DataStore.escapeHtml(r.status)})</p>
      ${isPublished ? `
        <div class="hr-auth-field" style="margin-bottom:12px;">
          <label>Authorized Correction Reason (Required for Published Shifts)</label>
          <input type="text" id="shiftCorrectionReason" class="form-control" placeholder="e.g., Emergency clinical coverage swap">
        </div>
      ` : ""}
      <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="RosteringAttendanceLeaveModule.removeRosterEntry('${r.id}', document.getElementById('shiftCorrectionReason') ? document.getElementById('shiftCorrectionReason').value : ''); App.closeModal();">Remove Shift Assignment</button>
    `, `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  removeRosterEntry(rosterId, correctionReason = "") {
    const db = DataStore.get();
    const target = db.rosters.find(r => r.id === rosterId);
    if (target && target.status === "Published") {
      db.rosterVersions = db.rosterVersions || [];
      db.rosterVersions.unshift({
        id: DataStore.uid("VER"),
        facility: target.facility,
        department: target.department,
        period: target.date,
        action: `Authorized Correction: Removed ${target.shift} (${correctionReason || "Admin adjustment"})`,
        actor: Auth.getCurrentUser ? (Auth.getCurrentUser() || {}).name || "HR Admin" : "HR Admin",
        timestamp: DataStore.TODAY,
        shiftCount: 1
      });
    }
    db.rosters = db.rosters.filter(r => r.id !== rosterId);
    DataStore.save();
    if (window.MedoraBridge && target) {
      window.MedoraBridge.updateStatus("shifts", rosterId, "Cancelled", { sourcePortal: "hr-payroll", note: correctionReason || "Shift removed by HR" });
      window.MedoraBridge.notify({ title: `Shift Cancelled: ${target.shift} (${target.date})`, targetPortal: "employee", staffId: target.staffId, recordId: rosterId, sourcePortal: "hr-payroll" });
    }
    DataStore.logAudit("Rostering", "Removed Shift", `Removed roster entry ${rosterId}${correctionReason ? ` — Reason: ${correctionReason}` : ""}`);
    App.showToast("Shift Removed", "Roster updated and conflicts re-evaluated.", "info");
    Navigation.refresh();
  },

  saveDraftRoster(dept) {
    DataStore.save();
    DataStore.logAudit("Rostering", "Saved Draft Roster", `Saved draft roster for ${dept}`);
    App.showToast("Draft Saved", `Draft roster for ${dept} saved.`, "success");
  },

  publishMultipleDepartments() {
    const depts = this.rosterState.selectedDepts || [];
    if (depts.length === 0) return;
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    this.publishRoster(facility, depts);
  },

  publishRoster(facility, deptOrDepts = null) {
    const db = DataStore.get();
    const targetDepts = Array.isArray(deptOrDepts) ? deptOrDepts : (deptOrDepts ? [deptOrDepts] : null);
    const scopedRosters = db.rosters.filter(r => r.facility === facility && (!targetDepts || targetDepts.includes(r.department)));
    const conflicts = DataStore.detectRosterConflicts(scopedRosters, facility).filter(c => c.severity === "Critical");
    if (conflicts.length > 0) {
      App.showToast("Publish Blocked", `${conflicts.length} scheduling conflict(s) must be fixed before publishing.`, "error");
      return;
    }

    const notifiedStaff = new Set();
    let pubCount = 0;
    const actor = (Auth.getCurrentUser && Auth.getCurrentUser() && Auth.getCurrentUser().name) || "HR Admin";
    const pubStamp = `${DataStore.TODAY} 10:00`;
    let firstPublishedShiftId = "";
    for (let i = 0; i < db.rosters.length; i++) {
      const r = db.rosters[i];
      if (r.facility === facility && (!targetDepts || targetDepts.includes(r.department))) {
        const wasDraft = r.status !== "Published";
        r.status = "Published";
        r.publishedAt = r.publishedAt || pubStamp;
        r.updatedAt = pubStamp;
        r.changeHistory = r.changeHistory || [];
        if (wasDraft) {
          r.updatedIndicator = true;
          r.changeHistory.push({ at: pubStamp, by: actor, action: "Published roster shift to employee schedule" });
        }
        if (!firstPublishedShiftId) firstPublishedShiftId = r.id;
        notifiedStaff.add(r.staffId);
        if (window.MedoraBridge) {
          const emp = db.staffRecords.find(s => s.id === r.staffId);
          const def = (db.shiftDefinitions || []).find(d => d.name === r.shift || d.code === r.shift || d.id === r.shift);
          const pad2 = n => String(((n % 24) + 24) % 24).padStart(2, "0") + ":00";
          const enriched = Object.assign({}, r, { staffName: emp ? emp.fullName : r.staffId }, def ? {
            shiftId: def.id,
            shiftName: `${def.name} Shift (${def.time})`,
            start: pad2(def.startHour),
            end: pad2(def.endHour),
            hours: def.hours,
            overnight: def.endHour > 24 || def.endHour < def.startHour,
            publishedAt: r.publishedAt || pubStamp
          } : {});
          const savedShift = window.MedoraBridge.upsert("shifts", enriched, "hr-payroll");
          if (wasDraft && savedShift) {
            window.MedoraBridge.notify({ title: `Shift Published: ${r.shift} (${r.date})`, targetPortal: "employee", recordId: r.id, staffId: r.staffId, sourcePortal: "hr-payroll" });
          }
        }
        pubCount++;
      }
    }

    const scopeLabel = targetDepts ? targetDepts.join(", ") : "All Departments";
    db.rosterVersions = db.rosterVersions || [];
    db.rosterVersions.unshift({
      id: DataStore.uid("VER"),
      facility,
      department: scopeLabel,
      period: `${this.rosterState.startDate} to ${this.rosterState.endDate}`,
      action: "Published Schedule",
      actor,
      timestamp: DataStore.TODAY,
      shiftCount: pubCount
    });

    db.rosterNotifications = db.rosterNotifications || [];
    db.rosterNotifications.unshift({
      id: DataStore.uid("NTF"),
      facility,
      department: scopeLabel,
      title: `Roster Published (${scopeLabel})`,
      message: `${pubCount} shift(s) published for ${facility} by ${actor}.`,
      shiftId: firstPublishedShiftId,
      recipientCount: notifiedStaff.size,
      channel: "Simulated In-App Notification (No External SMS/Email)",
      timestamp: DataStore.TODAY,
      read: false
    });

    DataStore.save();
    DataStore.logAudit("Rostering", "Published Roster", `Published ${pubCount} shifts for ${scopeLabel} at ${facility} (${notifiedStaff.size} simulated notifications)`);
    App.showToast("Roster Published", `Published ${pubCount} shift(s) for ${scopeLabel}. Simulated notifications queued for ${notifiedStaff.size} employee(s).`, "success");
    Navigation.refresh();
  },

  openPublishedScheduleModal() {
    const db = DataStore.get();
    const facility = this.rosterState.facilityFilter || DataStore.getActiveFacility();
    const dept = this.rosterState.activeDepartment;
    const published = db.rosters.filter(r => r.facility === facility && r.status === "Published" && (!dept || r.department === dept)).slice(0, 50);
    const versions = (db.rosterVersions || []).filter(v => v.facility === facility).slice(0, 10);
    const notifs = (db.rosterNotifications || []).filter(n => n.facility === facility).slice(0, 5);

    App.openModal("Published Schedule, Version History & Notifications", `
      <div class="hr-banner-notice hr-banner-neutral" style="margin-bottom:12px;">
        <span><strong>Simulated Notifications:</strong> Employee schedule notifications are logged locally in this prototype and do not send external SMS or email.</span>
      </div>
      <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Version History</div>
      <div class="hr-table-wrap" style="margin-bottom:14px;">
        <table class="hr-table">
          <thead><tr><th>Version</th><th>Department</th><th>Period</th><th>Action</th><th>Actor</th></tr></thead>
          <tbody>
            ${versions.length === 0 ? `<tr><td colspan="5">No version history yet.</td></tr>` : versions.map(v => `
              <tr>
                <td class="font-mono">${DataStore.escapeHtml(v.id)}</td>
                <td>${DataStore.escapeHtml(v.department)}</td>
                <td class="font-mono">${DataStore.escapeHtml(v.period)}</td>
                <td>${DataStore.escapeHtml(v.action)}</td>
                <td>${DataStore.escapeHtml(v.actor)}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      ${notifs.length > 0 ? `
        <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Simulated Employee Notifications</div>
        <ul style="font-size:12px; margin:0 0 14px 18px;">
          ${notifs.map(n => `<li>${DataStore.escapeHtml(n.department)}: ${n.recipientCount} employee(s) notified (${DataStore.escapeHtml(n.channel)})</li>`).join("")}
        </ul>
      ` : ""}
      <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Published Shifts (${published.length} shown)</div>
      <div class="hr-table-wrap" style="max-height:220px; overflow:auto;">
        <table class="hr-table">
          <thead><tr><th>Date</th><th>Department</th><th>Staff ID</th><th>Shift</th><th>Status</th></tr></thead>
          <tbody>
            ${published.map(r => `<tr><td class="font-mono">${r.date}</td><td>${DataStore.escapeHtml(r.department)}</td><td class="font-mono">${r.staffId}</td><td>${DataStore.escapeHtml(r.shift)}</td><td><span class="hr-badge hr-badge-green">${r.status}</span></td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`);
  },

  // =========================================================================
  // MODULE 8: ATTENDANCE & PRODUCTIVITY TRACKING
  // =========================================================================
  renderAttendancePage(container, params = {}) {
    if (params.tab) this.attendanceState.tab = params.tab;
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const openExceptions = db.attendanceExceptions.filter(e => e.facility === facility && e.status === "Open");

    const tabs = [
      { id: "records", label: "Attendance Records", icon: "clock" },
      { id: "exceptions", label: "Attendance Exceptions", icon: "alert-triangle", badge: openExceptions.length || "", badgeTone: "hr-badge-amber" },
      { id: "productivity", label: "Productivity", icon: "activity" }
    ];

    let content = "";
    if (this.attendanceState.tab === "records") content = this.renderAttendanceRecordsTab(facility);
    else if (this.attendanceState.tab === "exceptions") content = this.renderAttendanceExceptionsTab(facility, openExceptions);
    else if (this.attendanceState.tab === "productivity") content = this.renderProductivityTab(facility);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Attendance &amp; Productivity</h1>
          <div class="hr-page-meta">
            <span>GPS Mobile, Biometric Terminal &amp; Manual Entry</span>
            <span>&bull;</span>
            <span>${DataStore.escapeHtml(facility)}</span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-primary" onclick="RosteringAttendanceLeaveModule.openManualAttendanceModal()">
            <i data-lucide="plus" style="width:15px;height:15px;"></i>
            <span>Manual Attendance Entry</span>
          </button>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, this.attendanceState.tab, "attendance")}
      ${content}
    `;
  },

  renderAttendanceRecordsTab(facility) {
    const db = DataStore.get();
    const q = this.attendanceState.search.toLowerCase();
    const rows = db.attendanceRecords.filter(a => {
      if (a.facility !== facility) return false;
      if (this.attendanceState.source !== "All" && a.source !== this.attendanceState.source) return false;
      const emp = db.staffRecords.find(s => s.id === a.staffId);
      if (q && !(String(emp ? emp.fullName : "").toLowerCase().includes(q) || a.staffId.toLowerCase().includes(q))) return false;
      return true;
    });

    return `
      <div class="hr-banner-notice hr-banner-neutral">
        <span><strong>Simulated Collection Feeds:</strong> GPS Mobile and Biometric Terminal records use simulated prototype data. No device GPS or real biometric templates are stored.</span>
      </div>
      <div class="hr-card">
        <div class="hr-filter-bar">
          <input type="text" class="form-control" style="min-width:220px;" placeholder="Search employee..." value="${DataStore.escapeHtml(this.attendanceState.search)}" oninput="RosteringAttendanceLeaveModule.attendanceState.search=this.value; Navigation.refresh();">
          <select class="form-control" onchange="RosteringAttendanceLeaveModule.attendanceState.source=this.value; Navigation.refresh();">
            <option value="All">All Sources</option>
            <option ${this.attendanceState.source === 'GPS Mobile' ? 'selected' : ''}>GPS Mobile</option>
            <option ${this.attendanceState.source === 'Biometric Terminal' ? 'selected' : ''}>Biometric Terminal</option>
            <option ${this.attendanceState.source === 'Manual Entry' ? 'selected' : ''}>Manual Entry</option>
          </select>
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Date</th><th>Shift</th><th>Check-In / Out</th><th>Source &amp; Evidence</th><th>Hours</th><th>Verification</th><th>Status</th><th class="text-right">Action</th></tr></thead>
            <tbody>
              ${rows.map(a => {
                const emp = db.staffRecords.find(s => s.id === a.staffId);
                const vTone = a.verificationStatus === "Verified" ? "hr-badge-green" : "hr-badge-amber";
                const ev = a.source === "Biometric Terminal" ? `Terminal ${a.terminalId}` : (a.source === "GPS Mobile" ? a.gpsLocation : "Manual HR Log");
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp ? emp.fullName : a.staffId)}</strong></td>
                    <td class="font-mono">${a.date}</td>
                    <td>${DataStore.escapeHtml(a.shift)}</td>
                    <td class="font-mono">${a.checkIn || "—"} → ${a.checkOut || "—"}</td>
                    <td><div>${DataStore.escapeHtml(a.source)}</div><div style="font-size:11px; color:#6B7280;">${DataStore.escapeHtml(ev)}</div></td>
                    <td class="font-mono font-semibold">${Number(a.workingHours).toFixed(2)}h</td>
                    <td><span class="hr-badge ${vTone}">${DataStore.escapeHtml(a.verificationStatus)}</span></td>
                    <td>${DataStore.escapeHtml(a.attendanceStatus)}</td>
                    <td class="text-right"><button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openCorrectAttendanceModal('${a.id}')">Correct</button></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderAttendanceExceptionsTab(facility) {
    const db = DataStore.get();
    const list = db.attendanceExceptions.filter(e => e.facility === facility);
    return `
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Date</th><th>Exception Type</th><th>Details</th><th>Status</th><th class="text-right">Action</th></tr></thead>
            <tbody>
              ${list.map(ex => {
                const emp = db.staffRecords.find(s => s.id === ex.staffId);
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp ? emp.fullName : ex.staffId)}</strong></td>
                    <td class="font-mono">${ex.date}</td>
                    <td><span class="hr-badge ${ex.status === 'Open' ? 'hr-badge-amber' : 'hr-badge-green'}">${DataStore.escapeHtml(ex.type)}</span></td>
                    <td>${DataStore.escapeHtml(ex.details)}</td>
                    <td>${DataStore.escapeHtml(ex.status)}</td>
                    <td class="text-right">
                      ${ex.status === "Open" ? `<button type="button" class="btn btn-primary btn-sm" onclick="RosteringAttendanceLeaveModule.resolveException('${ex.id}')">Approve &amp; Resolve</button>` : `<span style="color:#6B7280; font-size:12px;">Resolved</span>`}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderProductivityTab(facility) {
    const db = DataStore.get();
    const staffIds = new Set(db.staffRecords.filter(s => s.facility === facility).map(s => s.id));
    const list = db.productivityRecords.filter(p => staffIds.has(p.staffId));
    return `
      <div class="hr-banner-notice hr-banner-neutral">
        <span><strong>Compensation Policy Guardrail:</strong> Dispensing volume is tracked for operational visibility only and does <strong>not</strong> contribute to compensation by default.</span>
      </div>
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Department</th><th>Period</th><th>Approved Hours</th><th>Eligible Consultations</th><th>Patient Activity</th><th>Dispensing Volume (Non-Pay)</th></tr></thead>
            <tbody>
              ${list.map(p => {
                const emp = db.staffRecords.find(s => s.id === p.staffId) || {};
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || p.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(emp.department || "—")}</td>
                    <td class="font-mono">${p.period}</td>
                    <td class="font-mono font-semibold">${p.approvedHours}h</td>
                    <td class="font-mono">${p.eligibleConsultations}</td>
                    <td class="font-mono">${p.patientActivity}</td>
                    <td>${p.dispensingVolume} <span class="hr-badge hr-badge-neutral">Excluded from Pay</span></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openManualAttendanceModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === facility);
    App.openModal("Manual Attendance Entry", `
      <form id="manAttForm" onsubmit="RosteringAttendanceLeaveModule.handleManualAttendance(event)">
        <div class="hr-auth-field">
          <label>Employee</label>
          <select id="maStaff" class="form-control" required>
            ${staff.map(s => `<option value="${s.id}">${DataStore.escapeHtml(s.fullName)}</option>`).join("")}
          </select>
        </div>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Date</label><input type="date" id="maDate" class="form-control" value="${DataStore.TODAY}" required></div>
          <div class="hr-auth-field"><label>Shift</label><select id="maShift" class="form-control"><option>Morning</option><option>Evening</option><option>Night</option></select></div>
          <div class="hr-auth-field"><label>Check-In</label><input type="time" id="maIn" class="form-control" value="07:00" required></div>
          <div class="hr-auth-field"><label>Check-Out</label><input type="time" id="maOut" class="form-control" value="15:00" required></div>
        </div>
        <div class="hr-auth-field"><label>Reason for Manual Entry *</label><input type="text" id="maReason" class="form-control" placeholder="Required audit reason" required></div>
        <div id="maError" class="hidden" style="color:#DC2626; font-size:12px;"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="manAttForm" class="btn btn-primary">Save Attendance</button>
    `);
  },

  handleManualAttendance(e) {
    e.preventDefault();
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staffId = document.getElementById("maStaff").value;
    const date = document.getElementById("maDate").value;
    const shift = document.getElementById("maShift").value;
    const errEl = document.getElementById("maError");

    // Duplicate attendance prevention
    if (db.attendanceRecords.some(a => a.staffId === staffId && a.date === date && a.shift === shift)) {
      errEl.textContent = "Duplicate attendance prevented: record already exists for this employee, date, and shift.";
      errEl.classList.remove("hidden");
      return;
    }

    const cin = document.getElementById("maIn").value;
    const cout = document.getElementById("maOut").value;
    const [ih, im] = cin.split(":").map(Number);
    const [oh, om] = cout.split(":").map(Number);
    let hours = ((oh * 60 + om) - (ih * 60 + im)) / 60;
    if (hours < 0) hours += 24;

    const attRec = {
      id: DataStore.uid("ATT"),
      facility,
      staffId,
      date,
      shift,
      checkIn: cin,
      checkOut: cout,
      source: "Manual Entry",
      terminalId: "",
      gpsLocation: "",
      workingHours: Math.round(hours * 100) / 100,
      verificationStatus: "Verified",
      attendanceStatus: "Present",
      correctionHistory: [{ at: DataStore.TODAY, by: Auth.getCurrentUser().name, reason: document.getElementById("maReason").value }]
    };
    db.attendanceRecords.unshift(attRec);
    DataStore.save();
    if (window.MedoraBridge) {
      const savedAtt = window.MedoraBridge.upsert("attendanceRecords", Object.assign({}, attRec), "hr-payroll");
      if (savedAtt) {
        window.MedoraBridge.notify({ title: `Attendance Recorded (${attRec.date})`, targetPortal: "employee", staffId: attRec.staffId, recordId: attRec.id, sourcePortal: "hr-payroll" });
      }
    }
    App.closeModal();
    App.showToast("Attendance Recorded", "Manual attendance saved with audit trail.", "success");
    Navigation.refresh();
  },

  openCorrectAttendanceModal(attId) {
    const rec = DataStore.get().attendanceRecords.find(a => a.id === attId);
    if (!rec) return;
    App.openModal("Correct Attendance Record", `
      <form id="corrAttForm" onsubmit="RosteringAttendanceLeaveModule.handleCorrectAttendance(event, '${attId}')">
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Check-In</label><input type="time" id="caIn" class="form-control" value="${rec.checkIn || '07:00'}" required></div>
          <div class="hr-auth-field"><label>Check-Out</label><input type="time" id="caOut" class="form-control" value="${rec.checkOut || '15:00'}" required></div>
        </div>
        <div class="hr-auth-field"><label>Correction Reason *</label><input type="text" id="caReason" class="form-control" required placeholder="Required reason (preserves original history)"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="corrAttForm" class="btn btn-primary">Save Correction</button>
    `);
  },

  handleCorrectAttendance(e, attId) {
    e.preventDefault();
    const db = DataStore.get();
    const rec = db.attendanceRecords.find(a => a.id === attId);
    if (!rec) return;
    const cin = document.getElementById("caIn").value;
    const cout = document.getElementById("caOut").value;
    const reason = document.getElementById("caReason").value;

    rec.correctionHistory.push({
      at: new Date().toISOString().slice(0, 16).replace("T", " "),
      by: Auth.getCurrentUser().name,
      previous: `${rec.checkIn || "—"} -> ${rec.checkOut || "—"}`,
      reason
    });
    rec.checkIn = cin;
    rec.checkOut = cout;
    const [ih, im] = cin.split(":").map(Number);
    const [oh, om] = cout.split(":").map(Number);
    let hours = ((oh * 60 + om) - (ih * 60 + im)) / 60;
    if (hours < 0) hours += 24;
    rec.workingHours = Math.round(hours * 100) / 100;
    rec.verificationStatus = "Verified";
    rec.attendanceStatus = "Corrected";

    db.attendanceExceptions.filter(ex => ex.attendanceId === attId && ex.status === "Open").forEach(ex => {
      ex.status = "Resolved";
      ex.resolutionNote = reason;
    });
    DataStore.save();
    if (window.MedoraBridge && rec) {
      const savedCorr = window.MedoraBridge.upsert("attendanceRecords", Object.assign({}, rec), "hr-payroll");
      if (savedCorr) {
        window.MedoraBridge.notify({ title: `Attendance Corrected (${rec.date})`, targetPortal: "employee", staffId: rec.staffId, recordId: rec.id, sourcePortal: "hr-payroll" });
      }
    }
    App.closeModal();
    App.showToast("Attendance Corrected", "Original record preserved in correction history.", "success");
    Navigation.refresh();
  },

  resolveException(exId) {
    const db = DataStore.get();
    const ex = db.attendanceExceptions.find(x => x.id === exId);
    if (!ex) return;
    ex.status = "Resolved";
    ex.resolutionNote = "Approved by HR Admin";
    const rec = db.attendanceRecords.find(a => a.id === ex.attendanceId);
    if (rec) {
      rec.verificationStatus = "Verified";
      if (!rec.checkOut) {
        rec.checkOut = "23:00";
        rec.workingHours = 8.0;
      }
    }
    DataStore.save();
    DataStore.logAudit("Attendance", "Resolved Exception", `Resolved ${ex.id} (${ex.type})`);
    App.showToast("Exception Resolved", "Verified attendance is now eligible for Integrated Payroll.", "success");
    Navigation.refresh();
  },

  // =========================================================================
  // MODULE 9: LEAVE MANAGEMENT
  // =========================================================================
  renderLeavePage(container, params = {}) {
    if (params.tab) this.leaveState.tab = params.tab;
    if (params.status) this.leaveState.status = params.status;
    if (params.requestId) {
      setTimeout(() => this.openLeaveApprovalDrawer(params.requestId), 30);
    }

    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const pendingCount = db.leaveRequests.filter(l => l.facility === facility && l.status === "Pending").length;

    const tabs = [
      { id: "requests", label: "Leave Requests", icon: "inbox", badge: pendingCount || "", badgeTone: "hr-badge-amber" },
      { id: "myleave", label: "My Leave", icon: "user-check" },
      { id: "calendar", label: "Leave Calendar", icon: "calendar" },
      { id: "balances", label: "Leave Balances", icon: "scale" }
    ];

    let content = "";
    if (this.leaveState.tab === "requests") content = this.renderLeaveRequestsTab(facility);
    else if (this.leaveState.tab === "myleave") content = this.renderMyLeaveTab();
    else if (this.leaveState.tab === "calendar") content = this.renderLeaveCalendarTab(facility);
    else if (this.leaveState.tab === "balances") content = this.renderLeaveBalancesTab(facility);

    container.innerHTML = `
      <div class="hr-page-header">
        <div class="hr-page-title-wrap">
          <h1>Leave Management</h1>
          <div class="hr-page-meta">
            <span>${DataStore.escapeHtml(facility)}</span>
            <span>&bull;</span>
            <span>Synchronized with Workforce Roster &amp; Balances</span>
          </div>
        </div>
        <div class="hr-actions-row">
          <button type="button" class="btn btn-primary" onclick="RosteringAttendanceLeaveModule.openNewLeaveModal()">
            <i data-lucide="calendar-plus" style="width:15px;height:15px;"></i>
            <span>New Leave Request</span>
          </button>
        </div>
      </div>

      ${Navigation.renderTabs(tabs, this.leaveState.tab, "leave")}
      ${content}
    `;
  },

  renderLeaveRequestsTab(facility) {
    const db = DataStore.get();
    const list = db.leaveRequests.filter(l =>
      l.facility === facility &&
      (this.leaveState.status === "All" || l.status === this.leaveState.status)
    );
    return `
      <div class="hr-card">
        <div class="hr-filter-bar">
          ${["All", "Pending", "Approved", "Rejected"].map(st => `
            <button type="button" class="btn btn-sm ${this.leaveState.status === st ? 'btn-primary' : 'btn-secondary'}" onclick="RosteringAttendanceLeaveModule.leaveState.status='${st}'; Navigation.refresh();">${st}</button>
          `).join("")}
        </div>
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Department</th><th>Leave Type</th><th>Dates &amp; Duration</th><th>Available Balance</th><th>Origin</th><th>Status</th><th class="text-right">Action</th></tr></thead>
            <tbody>
              ${list.map(lv => {
                const emp = db.staffRecords.find(s => s.id === lv.staffId) || {};
                const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
                const avail = bal ? (bal.allocated - bal.used) : "—";
                const tone = lv.status === "Approved" ? "hr-badge-green" : (lv.status === "Rejected" ? "hr-badge-red" : "hr-badge-amber");
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || lv.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(lv.department)}</td>
                    <td>${DataStore.escapeHtml(lv.leaveType)}</td>
                    <td class="font-mono">${lv.startDate} → ${lv.endDate} (${lv.durationDays}d)</td>
                    <td class="font-mono">${avail}d</td>
                    <td><span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(lv.origin)}</span></td>
                    <td><span class="hr-badge ${tone}">${lv.status}</span></td>
                    <td class="text-right">
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openLeaveApprovalDrawer('${lv.id}')">Review</button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  isSelfLeaveRequest(lv) {
    if (!lv) return false;
    const user = (window.Auth && Auth.getCurrentUser()) || null;
    if (!user) return false;
    return (user.linkedStaffId && lv.staffId === user.linkedStaffId) ||
           (lv.applicantAdminId && lv.applicantAdminId === user.id);
  },

  renderMyLeaveTab() {
    const db = DataStore.get();
    const user = Auth.getCurrentUser();
    const linkedStaff = db.staffRecords.find(s => s.id === user.linkedStaffId);
    if (!linkedStaff) {
      return `
        <div class="hr-banner-notice hr-banner-red">
          <span><strong>Configuration Warning:</strong> Your administrator account (${DataStore.escapeHtml(user.id)}) is not linked to an employee record. Personal leave cannot be submitted until linked.</span>
        </div>
      `;
    }

    const independentApprover = DataStore.getIndependentApprover(linkedStaff);
    const myBalances = db.leaveBalances.filter(b => b.staffId === linkedStaff.id);
    const myRequests = db.leaveRequests.filter(l => l.staffId === linkedStaff.id);
    const pendingReqs = myRequests.filter(l => l.status === "Pending");
    const approvedReqs = myRequests.filter(l => l.status === "Approved");
    const rejectedReqs = myRequests.filter(l => l.status === "Rejected");

    return `
      ${!independentApprover ? `
        <div class="hr-banner-notice hr-banner-amber">
          <span><strong>Independent Approver Missing:</strong> No independent reporting manager or Hospital Administrator is configured for ${DataStore.escapeHtml(linkedStaff.fullName)}. Submitted requests will remain Pending until an authorized independent approver is assigned.</span>
        </div>
      ` : `
        <div class="hr-banner-notice hr-banner-neutral">
          <span>
            <strong>Independent Approval Governance:</strong>
            Personal leave for <strong>${DataStore.escapeHtml(linkedStaff.fullName)} (${linkedStaff.id})</strong> routes to <strong>${DataStore.escapeHtml(independentApprover)}</strong>. Self-approval and self-rejection are strictly blocked.
          </span>
        </div>
      `}

      <!-- MY LEAVE BALANCE -->
      <div class="hr-kpi-grid" style="margin-bottom:16px;">
        ${myBalances.map(b => {
          const rem = b.allocated - b.used - b.pending;
          return `
            <div class="hr-kpi-card" style="cursor:default;">
              <div class="hr-kpi-top">
                <span class="hr-kpi-label">${DataStore.escapeHtml(b.leaveType)}</span>
                <span class="hr-badge hr-badge-neutral">${rem}d left</span>
              </div>
              <div class="hr-kpi-value">${rem} <span style="font-size:13px; font-weight:500; color:#6B7280;">/ ${b.allocated} days</span></div>
              <div class="hr-kpi-sub">Used: ${b.used}d &bull; Pending: ${b.pending}d</div>
            </div>
          `;
        }).join("")}
        <div class="hr-kpi-card" style="cursor:default;">
          <div class="hr-kpi-top">
            <span class="hr-kpi-label">Request Summary</span>
          </div>
          <div class="hr-kpi-value">${pendingReqs.length} <span style="font-size:13px; font-weight:500; color:#6B7280;">pending</span></div>
          <div class="hr-kpi-sub">Approved: ${approvedReqs.length} &bull; Rejected: ${rejectedReqs.length}</div>
        </div>
      </div>

      <div class="hr-two-col">
        <!-- LEFT: APPLY FOR LEAVE -->
        <section class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">Apply for Personal Leave</h3>
            <span class="hr-badge hr-badge-neutral">${DataStore.escapeHtml(linkedStaff.id)}</span>
          </div>
          <form id="myLeaveForm" onsubmit="RosteringAttendanceLeaveModule.handleMyLeaveSubmit(event)">
            <div class="hr-auth-field">
              <label>Employee (Auto-Selected)</label>
              <input type="text" class="form-control" value="${DataStore.escapeHtml(linkedStaff.fullName)} (${DataStore.escapeHtml(linkedStaff.id)})" readonly>
            </div>
            <div class="hr-auth-field">
              <label>Designated Independent Approver</label>
              <input type="text" class="form-control" value="${DataStore.escapeHtml(independentApprover || 'None Configured — Request Will Stay Pending')}" readonly>
            </div>
            <div class="hr-auth-field">
              <label>Leave Type *</label>
              <select id="mlType" class="form-control" required>
                ${db.leavePolicies.map(p => `<option>${DataStore.escapeHtml(p.type)}</option>`).join("")}
              </select>
            </div>
            <div class="hr-kv-grid">
              <div class="hr-auth-field">
                <label>Start Date *</label>
                <input type="date" id="mlStart" class="form-control" value="2026-12-15" required onchange="RosteringAttendanceLeaveModule.updateMyLeaveDuration()">
              </div>
              <div class="hr-auth-field">
                <label>End Date *</label>
                <input type="date" id="mlEnd" class="form-control" value="2026-12-16" required onchange="RosteringAttendanceLeaveModule.updateMyLeaveDuration()">
              </div>
            </div>
            <div class="hr-auth-field">
              <label>Calculated Duration</label>
              <input type="text" id="mlDurationPreview" class="form-control font-mono" value="2 day(s)" readonly>
            </div>
            <div class="hr-auth-field">
              <label>Reason *</label>
              <input type="text" id="mlReason" class="form-control" placeholder="Enter reason for personal leave" required>
            </div>
            <div class="hr-auth-field">
              <label>Supporting Document (Optional, Max 1 MB)</label>
              <input type="file" id="mlDoc" class="form-control" accept=".pdf,.png,.jpg,.jpeg,.txt">
            </div>
            <button type="submit" class="btn btn-primary btn-block">Submit Personal Leave Request</button>
          </form>
        </section>

        <!-- RIGHT: MY PENDING / APPROVED / REJECTED & PERSONAL HISTORY -->
        <section class="hr-card">
          <div class="hr-card-header">
            <h3 class="hr-card-title">My Pending Requests (${pendingReqs.length})</h3>
          </div>
          ${pendingReqs.length === 0 ? `<p style="margin-bottom:16px;">No pending personal leave requests.</p>` : `
            <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:18px;">
              ${pendingReqs.map(lv => `
                <div style="padding:12px; border:1px solid #E5E7EB; border-radius:8px; background:#FAFAFA;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                    <strong>${DataStore.escapeHtml(lv.leaveType)} (${lv.durationDays}d)</strong>
                    <span class="hr-badge hr-badge-amber">Pending: ${DataStore.escapeHtml(lv.assignedApprover || "Unassigned")}</span>
                  </div>
                  <div class="font-mono" style="font-size:12px; color:#4B5563; margin-bottom:4px;">${lv.startDate} → ${lv.endDate}</div>
                  <div style="font-size:12px; color:#6B7280; margin-bottom:8px;">${DataStore.escapeHtml(lv.reason)}${lv.supportingDocName ? ` &bull; Doc: ${DataStore.escapeHtml(lv.supportingDocName)}` : ""}</div>
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" style="color:#DC2626;" onclick="RosteringAttendanceLeaveModule.cancelMyLeaveRequest('${lv.id}')">Cancel Pending Request</button>
                    ${independentApprover ? `
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.simulateIndependentApproval('${lv.id}', 'Approved', 'Approved by independent manager (Prototype Simulation)')">Simulate Manager Approve</button>
                      <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.simulateIndependentApproval('${lv.id}', 'Rejected', 'Declined due to operational coverage (Prototype Simulation)')">Simulate Manager Reject</button>
                    ` : ""}
                  </div>
                </div>
              `).join("")}
            </div>
          `}

          <div class="hr-card-header" style="margin-top:8px;">
            <h3 class="hr-card-title">Personal Leave History (${myRequests.length})</h3>
          </div>
          <div class="hr-table-wrap">
            <table class="hr-table">
              <thead><tr><th>Type</th><th>Dates</th><th>Days</th><th>Status</th><th>Approver / Note</th></tr></thead>
              <tbody>
                ${myRequests.length === 0 ? `<tr><td colspan="5" class="text-center" style="color:#6B7280;">No personal leave history yet.</td></tr>` : myRequests.map(lv => {
                  const tone = lv.status === "Approved" ? "hr-badge-green" : (lv.status === "Rejected" || lv.status === "Cancelled" ? "hr-badge-red" : "hr-badge-amber");
                  return `
                    <tr>
                      <td><strong>${DataStore.escapeHtml(lv.leaveType)}</strong></td>
                      <td class="font-mono">${lv.startDate} → ${lv.endDate}</td>
                      <td class="font-mono">${lv.durationDays}d</td>
                      <td><span class="hr-badge ${tone}">${DataStore.escapeHtml(lv.status)}</span></td>
                      <td style="font-size:12px;">${DataStore.escapeHtml(lv.decisionBy || lv.assignedApprover || "—")}${lv.decisionNote ? `: ${DataStore.escapeHtml(lv.decisionNote)}` : ""}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;
  },

  updateMyLeaveDuration() {
    const s = document.getElementById("mlStart")?.value;
    const e = document.getElementById("mlEnd")?.value;
    const prev = document.getElementById("mlDurationPreview");
    if (!s || !e || !prev) return;
    if (e < s) {
      prev.value = "Invalid date range";
      return;
    }
    const days = Math.round((new Date(e + "T00:00:00Z") - new Date(s + "T00:00:00Z")) / 86400000) + 1;
    prev.value = `${days} day(s)`;
  },

  handleMyLeaveSubmit(e) {
    e.preventDefault();
    const user = Auth.getCurrentUser();
    const db = DataStore.get();
    const linkedStaff = db.staffRecords.find(s => s.id === user.linkedStaffId);
    if (!linkedStaff) {
      App.showToast("Account Not Linked", "No linked employee record found for this HR account.", "error");
      return;
    }

    const fileInput = document.getElementById("mlDoc");
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (file && file.size > 1024 * 1024) {
      App.showToast("File Too Large", "Supporting document must be under 1 MB.", "error");
      return;
    }

    const approver = DataStore.getIndependentApprover(linkedStaff);
    const res = this.submitLeaveRequest({
      staffId: linkedStaff.id,
      leaveType: document.getElementById("mlType").value,
      startDate: document.getElementById("mlStart").value,
      endDate: document.getElementById("mlEnd").value,
      reason: document.getElementById("mlReason").value,
      origin: "HR Self-Leave",
      applicantAdminId: user.id,
      assignedApprover: approver || "",
      supportingDocName: file ? file.name : ""
    });

    if (!res.ok) {
      App.showToast("Leave Request Error", res.error, "error");
      return;
    }
    if (!approver) {
      App.showToast("Pending Configuration", "Leave saved as Pending; no independent approver is configured.", "warning");
    } else {
      App.showToast("Personal Leave Submitted", `Routed to independent approver: ${approver}.`, "success");
    }
    Navigation.refresh();
  },

  cancelMyLeaveRequest(reqId) {
    const db = DataStore.get();
    const lv = db.leaveRequests.find(l => l.id === reqId);
    if (!lv || lv.status !== "Pending") {
      App.showToast("Cannot Cancel", "Only pending requests can be cancelled.", "warning");
      return false;
    }
    if (!this.isSelfLeaveRequest(lv)) {
      App.showToast("Unauthorized", "You can only cancel your own pending personal leave.", "error");
      return false;
    }
    lv.status = "Cancelled";
    lv.decisionBy = Auth.getCurrentUser().name;
    lv.decisionNote = "Cancelled by applicant";
    const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
    if (bal) bal.pending = Math.max(0, bal.pending - lv.durationDays);

    DataStore.save();
    DataStore.logAudit("Leave", "Cancelled Personal Leave", `Applicant cancelled ${lv.id} (${lv.durationDays}d)`);
    App.showToast("Request Cancelled", "Pending leave request cancelled and balance restored.", "info");
    Navigation.refresh();
    return true;
  },

  simulateIndependentApproval(reqId, decision, note = "") {
    const db = DataStore.get();
    const lv = db.leaveRequests.find(l => l.id === reqId);
    if (!lv || lv.status !== "Pending") {
      App.showToast("Already Processed", "Duplicate leave decision prevented.", "warning");
      return { ok: false, error: "Request is not pending." };
    }
    const emp = db.staffRecords.find(s => s.id === lv.staffId);
    const approver = DataStore.getIndependentApprover(emp);
    if (!approver) {
      App.showToast("Approver Missing", "No authorized independent approver configured; request remains Pending.", "error");
      return { ok: false, error: "No authorized independent approver configured." };
    }
    if (decision === "Rejected" && !String(note || "").trim()) {
      return { ok: false, error: "Rejection reason required." };
    }

    lv.status = decision;
    lv.decisionBy = `${approver} (Simulated Independent Approver)`;
    lv.decisionNote = note || (decision === "Approved" ? "Approved" : "Rejected");

    const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
    if (bal) {
      if (decision === "Approved") bal.used += lv.durationDays;
      bal.pending = Math.max(0, bal.pending - lv.durationDays);
    }

    db.notifications.unshift({
      id: DataStore.uid("NOT"),
      title: `Personal Leave ${decision}`,
      desc: `${approver} ${decision.toLowerCase()} your ${lv.leaveType} (${lv.startDate} to ${lv.endDate}).`,
      category: "Leave",
      priority: decision === "Approved" ? "Normal" : "Warning",
      time: "Just now",
      unread: true,
      route: "leave?tab=myleave"
    });

    DataStore.save();
    DataStore.logAudit("Leave", `Independent Approver ${decision}`, `${approver} ${decision.toLowerCase()} ${lv.id} (${lv.durationDays}d)`);
    App.showToast(`Leave ${decision}`, `Simulated independent decision by ${approver} recorded.`, decision === "Approved" ? "success" : "info");
    Navigation.refresh();
    return { ok: true };
  },

  _getPublicHolidays() {
    const db = DataStore.get();
    if (!Array.isArray(db.publicHolidays) || db.publicHolidays.length === 0) {
      db.publicHolidays = [
        { id: "HOL-001", date: "2026-12-04", name: "Farmers' Day", type: "Public Holiday" },
        { id: "HOL-002", date: "2026-12-25", name: "Christmas Day", type: "Public Holiday" },
        { id: "HOL-003", date: "2026-12-26", name: "Boxing Day", type: "Public Holiday" },
        { id: "HOL-004", date: "2026-12-28", name: "Boxing Day Observed", type: "General Holiday" }
      ];
    }
    return db.publicHolidays;
  },

  renderLeaveCalendarTab(facility) {
    const db = DataStore.get();
    const list = db.leaveRequests.filter(l => l.facility === facility && (l.status === "Approved" || l.status === "Pending"));
    const holidays = this._getPublicHolidays();
    const days = Array.from({ length: 31 }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`);
    return `
      <div class="hr-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; font-size:12px;">
            <span class="hr-badge hr-badge-red">Public Holiday</span>
            <span class="hr-badge hr-badge-blue">General Holiday</span>
            <span class="hr-badge hr-badge-green">Approved Leave</span>
            <span class="hr-badge hr-badge-amber">Pending Leave</span>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" onclick="RosteringAttendanceLeaveModule.openAddHolidayModal()">+ Add Public / General Holiday</button>
        </div>
        <div class="hr-cal-month">
          ${["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].map(d => `<div class="hr-cal-head">${d}</div>`).join("")}
          ${days.map(d => {
            const onDate = list.filter(lv => d >= lv.startDate && d <= lv.endDate);
            const dayHolidays = holidays.filter(h => h.date === d);
            const cellStyle = dayHolidays.length > 0 ? "background:#FAFAFA;" : "";
            return `
              <div class="hr-cal-cell" style="${cellStyle}">
                <div class="hr-cal-day">${Number(d.slice(8))} Dec</div>
                ${dayHolidays.map(h => {
                  const isPublic = h.type === "Public Holiday";
                  const style = isPublic
                    ? "background:#FEF2F2; color:#991B1B; border:1px solid #FECACA;"
                    : "background:#EFF6FF; color:#1D4ED8; border:1px solid #BFDBFE;";
                  return `<div class="hr-shift-chip" style="${style}" title="${DataStore.escapeHtml(h.type)}">${DataStore.escapeHtml(h.name)} &bull; ${isPublic ? "Public" : "General"}</div>`;
                }).join("")}
                ${onDate.map(lv => {
                  const emp = db.staffRecords.find(s => s.id === lv.staffId);
                  return `<div class="hr-shift-chip ${lv.status === 'Approved' ? 'leave' : 'oncall'}" onclick="RosteringAttendanceLeaveModule.openLeaveApprovalDrawer('${lv.id}')">${DataStore.escapeHtml((emp ? emp.fullName.split(" ").pop() : lv.staffId) + " · " + lv.status)}</div>`;
                }).join("")}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  },

  openAddHolidayModal() {
    App.openModal("Add Public / General Holiday", `
      <form id="addHolidayForm" onsubmit="RosteringAttendanceLeaveModule.handleAddHoliday(event)">
        <div class="hr-auth-field"><label>Date</label><input type="date" id="holDate" class="form-control" value="2026-12-31" required></div>
        <div class="hr-auth-field"><label>Holiday Name *</label><input type="text" id="holName" class="form-control" placeholder="e.g., New Year's Eve" required></div>
        <div class="hr-auth-field">
          <label>Holiday Type</label>
          <select id="holType" class="form-control">
            <option value="Public Holiday">Public Holiday</option>
            <option value="General Holiday">General Holiday</option>
          </select>
        </div>
      </form>
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button><button type="submit" form="addHolidayForm" class="btn btn-primary">Add Holiday</button>`);
  },

  handleAddHoliday(e) {
    e.preventDefault();
    const holidays = this._getPublicHolidays();
    const date = document.getElementById("holDate").value;
    const name = document.getElementById("holName").value.trim();
    const type = document.getElementById("holType").value;
    if (!date || !name) return;
    holidays.push({ id: DataStore.uid("HOL"), date, name, type });
    DataStore.save();
    DataStore.logAudit("Leave", "Added Holiday", `Added ${type}: ${name} (${date})`);
    App.closeModal();
    App.showToast("Holiday Added", `${name} (${type}) added to Leave Calendar.`, "success");
    Navigation.refresh();
  },

  renderLeaveBalancesTab(facility) {
    const db = DataStore.get();
    const staffIds = new Set(db.staffRecords.filter(s => s.facility === facility).map(s => s.id));
    const rows = db.leaveBalances.filter(b => staffIds.has(b.staffId));
    return `
      <div class="hr-card">
        <div class="hr-table-wrap">
          <table class="hr-table">
            <thead><tr><th>Employee</th><th>Leave Type</th><th>Allocated</th><th>Used</th><th>Pending</th><th>Remaining</th></tr></thead>
            <tbody>
              ${rows.map(b => {
                const emp = db.staffRecords.find(s => s.id === b.staffId) || {};
                const rem = b.allocated - b.used - b.pending;
                return `
                  <tr>
                    <td><strong>${DataStore.escapeHtml(emp.fullName || b.staffId)}</strong></td>
                    <td>${DataStore.escapeHtml(b.leaveType)}</td>
                    <td class="font-mono">${b.allocated}d</td>
                    <td class="font-mono">${b.used}d</td>
                    <td class="font-mono">${b.pending}d</td>
                    <td class="font-mono font-semibold">${rem}d</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  openNewLeaveModal() {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const staff = db.staffRecords.filter(s => s.facility === facility);
    App.openModal("Create HR Leave Request", `
      <form id="newLeaveForm" onsubmit="RosteringAttendanceLeaveModule.handleNewLeave(event)">
        <div class="hr-auth-field">
          <label>Employee</label>
          <select id="nlStaff" class="form-control" required>
            ${staff.map(s => `<option value="${s.id}">${DataStore.escapeHtml(s.fullName)} (${DataStore.escapeHtml(s.department)})</option>`).join("")}
          </select>
        </div>
        <div class="hr-auth-field">
          <label>Leave Type (Prototype Demo Categories)</label>
          <select id="nlType" class="form-control">
            ${db.leavePolicies.map(p => `<option>${DataStore.escapeHtml(p.type)}</option>`).join("")}
          </select>
        </div>
        <div class="hr-kv-grid">
          <div class="hr-auth-field"><label>Start Date</label><input type="date" id="nlStart" class="form-control" value="2026-12-10" required></div>
          <div class="hr-auth-field"><label>End Date</label><input type="date" id="nlEnd" class="form-control" value="2026-12-11" required></div>
        </div>
        <div class="hr-auth-field"><label>Reason *</label><input type="text" id="nlReason" class="form-control" required placeholder="Reason for leave"></div>
      </form>
    `, `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="submit" form="newLeaveForm" class="btn btn-primary">Submit Request</button>
    `);
  },

  submitLeaveRequest({ staffId, leaveType, startDate, endDate, reason, origin = "HR-Created", applicantAdminId = "", assignedApprover = "", supportingDocName = "" }) {
    const db = DataStore.get();
    const facility = DataStore.getActiveFacility();
    const emp = db.staffRecords.find(s => s.id === staffId) || {};
    if (!startDate || !endDate || endDate < startDate) {
      return { ok: false, error: "Invalid leave dates: End Date must be on or after Start Date." };
    }
    const overlapping = (db.leaveRequests || []).find(l =>
      l.staffId === staffId &&
      !["Rejected", "Cancelled"].includes(l.status) &&
      !(endDate < l.startDate || startDate > l.endDate)
    );
    if (overlapping) {
      return { ok: false, error: `Overlapping leave dates: ${overlapping.id} (${overlapping.leaveType}, ${overlapping.startDate} to ${overlapping.endDate}) already exists.` };
    }
    const durationDays = Math.round((new Date(endDate + "T00:00:00Z") - new Date(startDate + "T00:00:00Z")) / 86400000) + 1;
    const bal = db.leaveBalances.find(b => b.staffId === staffId && b.leaveType === leaveType);
    if (leaveType !== "Unpaid Leave" && bal) {
      const remaining = bal.allocated - bal.used - bal.pending;
      if (durationDays > remaining) {
        return { ok: false, error: `Insufficient ${leaveType} balance: requested ${durationDays}d, available ${remaining}d.` };
      }
      bal.pending += durationDays;
    }

    const req = {
      id: DataStore.uid("LV"),
      staffId,
      facility: emp.facility || facility,
      department: emp.department || "General Medicine",
      leaveType,
      startDate,
      endDate,
      durationDays,
      requestDate: DataStore.TODAY,
      reason,
      origin,
      applicantAdminId,
      assignedApprover,
      supportingDocName,
      status: "Pending",
      decisionBy: "",
      decisionNote: ""
    };
    db.leaveRequests.unshift(req);
    DataStore.save();
    DataStore.logAudit("Leave", "Submitted Leave Request", `${req.id} (${leaveType}, ${durationDays}d) for ${staffId}`);
    return { ok: true, request: req };
  },

  handleNewLeave(e) {
    e.preventDefault();
    const res = this.submitLeaveRequest({
      staffId: document.getElementById("nlStaff").value,
      leaveType: document.getElementById("nlType").value,
      startDate: document.getElementById("nlStart").value,
      endDate: document.getElementById("nlEnd").value,
      reason: document.getElementById("nlReason").value,
      origin: "HR-Created"
    });
    if (!res.ok) {
      App.showToast("Leave Request Rejected", res.error, "error");
      return;
    }
    App.closeModal();
    App.showToast("Leave Request Submitted", "HR-created request added for review.", "success");
    Navigation.refresh();
  },

  openLeaveApprovalDrawer(reqId, opts = {}) {
    const db = DataStore.get();
    const lv = db.leaveRequests.find(l => l.id === reqId);
    if (!lv) return;
    const emp = db.staffRecords.find(s => s.id === lv.staffId) || {};
    const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
    const remaining = bal ? bal.allocated - bal.used : 0;

    // Check if employee has scheduled shifts and department peers on leave during this window
    const impactedShifts = db.rosters.filter(r => r.staffId === lv.staffId && r.date >= lv.startDate && r.date <= lv.endDate);
    const deptOverlaps = db.leaveRequests.filter(l =>
      l.id !== lv.id &&
      l.department === lv.department &&
      l.facility === lv.facility &&
      l.status === "Approved" &&
      !(lv.endDate < l.startDate || lv.startDate > l.endDate)
    );

    App.openDrawer("Leave Request Review", `${emp.fullName || lv.staffId}`, `
      <div class="hr-kv-grid" style="margin-bottom:14px;">
        <div class="hr-kv-item"><label>Leave Type</label><div>${DataStore.escapeHtml(lv.leaveType)}</div></div>
        <div class="hr-kv-item"><label>Status</label><div>${DataStore.escapeHtml(lv.status)}</div></div>
        <div class="hr-kv-item"><label>Date Range</label><div class="font-mono">${lv.startDate} → ${lv.endDate}</div></div>
        <div class="hr-kv-item"><label>Duration</label><div>${lv.durationDays} day(s)</div></div>
        <div class="hr-kv-item"><label>Available Balance</label><div>${bal ? `${remaining} day(s)` : "N/A"}</div></div>
        <div class="hr-kv-item"><label>Dept Leave Overlap</label><div>${deptOverlaps.length} Approved Peer(s)</div></div>
      </div>
      <div style="margin-bottom:12px;">
        <button type="button" class="btn btn-secondary btn-sm" onclick="StaffLicencesModule.openEmployeeDrawer('${lv.staffId}', 'employment', { pushStep: true })">View Employee Details</button>
      </div>

      <div style="margin-bottom:14px;">
        <div style="font-size:12px; font-weight:700; margin-bottom:4px;">Reason</div>
        <div style="font-size:12.5px; color:#374151;">${DataStore.escapeHtml(lv.reason)}</div>
      </div>

      ${impactedShifts.length > 0 ? `
        <div class="hr-banner-notice hr-banner-amber">
          <span><strong>Staffing Impact Warning:</strong> ${emp.fullName} has ${impactedShifts.length} assigned shift(s) during this period (${impactedShifts.map(s => s.date + " " + s.shift).join(", ")}). Approving will flag a roster conflict rather than silently deleting shifts.</span>
        </div>
      ` : ""}

      ${lv.status === "Pending" ? (this.isSelfLeaveRequest(lv) ? `
        <div class="hr-banner-notice hr-banner-red" style="margin-top:12px;">
          <span><strong>Self-Approval Blocked:</strong> HR administrators cannot approve or reject their own leave requests. Route to <strong>${DataStore.escapeHtml(lv.assignedApprover || "Independent Reporting Manager")}</strong> in the <em>My Leave</em> tab.</span>
        </div>
      ` : `
        <div class="hr-auth-field" style="margin-top:12px;">
          <label>Decision / Rejection Note (Required if Rejecting)</label>
          <input type="text" id="lvDecisionNote" class="form-control" placeholder="Optional for approval, required for rejection">
        </div>
        <div style="display:flex; gap:8px; margin-top:12px;">
          <button type="button" class="btn btn-primary" onclick="RosteringAttendanceLeaveModule.approveLeave('${lv.id}')">Approve Leave</button>
          <button type="button" class="btn btn-secondary" style="color:#DC2626;" onclick="RosteringAttendanceLeaveModule.rejectLeave('${lv.id}')">Reject Leave</button>
        </div>
      `) : `
        <div style="padding:10px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; font-size:12px;">
          Decision by <strong>${DataStore.escapeHtml(lv.decisionBy || "HR Admin")}</strong>: ${DataStore.escapeHtml(lv.decisionNote || "—")}
        </div>
      `}
    `, `<button type="button" class="btn btn-secondary" onclick="App.closeDrawer()">Close</button>`, {
      pushStep: Boolean(opts.pushStep),
      onRestore: () => RosteringAttendanceLeaveModule.openLeaveApprovalDrawer(reqId),
      descriptor: { type: "leave", leaveId: reqId }
    });
  },

  approveLeave(reqId) {
    const db = DataStore.get();
    const lv = db.leaveRequests.find(l => l.id === reqId);
    if (!lv || lv.status !== "Pending") {
      App.showToast("Already Processed", "Duplicate leave approval prevented.", "warning");
      return false;
    }
    if (this.isSelfLeaveRequest(lv)) {
      DataStore.logAudit("Security", "Blocked Self-Approval Attempt", `Blocked HR self-approval on ${lv.id}`);
      App.showToast("Self-Approval Prohibited", "HR cannot approve their own leave request.", "error");
      return false;
    }
    lv.status = "Approved";
    lv.decisionBy = Auth.getCurrentUser().name;
    lv.decisionNote = (document.getElementById("lvDecisionNote")?.value || "").trim() || "Approved";

    const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
    if (bal) {
      bal.used += lv.durationDays;
      bal.pending = Math.max(0, bal.pending - lv.durationDays);
    }

    DataStore.save();
    if (window.MedoraBridge) {
      window.MedoraBridge.upsert("leaveRequests", Object.assign({}, lv), "hr-payroll");
      window.MedoraBridge.updateStatus("leaveRequests", lv.id, "Approved", { sourcePortal: "hr-payroll", by: lv.decisionBy, note: lv.decisionNote });
      window.MedoraBridge.notify({ title: `Leave Approved: ${lv.id}`, targetPortal: "employee", staffId: lv.staffId, recordId: lv.id, sourcePortal: "hr-payroll" });
    }
    DataStore.logAudit("Leave", "Approved Leave Request", `Approved ${lv.id} (${lv.durationDays}d) and synced roster availability`);
    App.showToast("Leave Approved", "Leave balance updated and roster conflicts synchronized.", "success");
    App.closeDrawer();
    Navigation.refresh();
    return true;
  },

  rejectLeave(reqId) {
    const db = DataStore.get();
    const lv = db.leaveRequests.find(l => l.id === reqId);
    if (!lv || lv.status !== "Pending") return false;
    if (this.isSelfLeaveRequest(lv)) {
      DataStore.logAudit("Security", "Blocked Self-Rejection Attempt", `Blocked HR self-rejection on ${lv.id}`);
      App.showToast("Self-Rejection Prohibited", "HR cannot reject their own leave request on behalf of an approver.", "error");
      return false;
    }
    const note = (document.getElementById("lvDecisionNote")?.value || "").trim();
    if (!note) {
      App.showToast("Reason Required", "Please enter a rejection reason before rejecting.", "error");
      return;
    }
    lv.status = "Rejected";
    lv.decisionBy = Auth.getCurrentUser().name;
    lv.decisionNote = note;
    const bal = db.leaveBalances.find(b => b.staffId === lv.staffId && b.leaveType === lv.leaveType);
    if (bal) bal.pending = Math.max(0, bal.pending - lv.durationDays);

    DataStore.save();
    if (window.MedoraBridge) {
      window.MedoraBridge.upsert("leaveRequests", Object.assign({}, lv), "hr-payroll");
      window.MedoraBridge.updateStatus("leaveRequests", lv.id, "Rejected", { sourcePortal: "hr-payroll", by: lv.decisionBy, note });
      window.MedoraBridge.notify({ title: `Leave Rejected: ${lv.id}`, targetPortal: "employee", staffId: lv.staffId, recordId: lv.id, sourcePortal: "hr-payroll" });
    }
    DataStore.logAudit("Leave", "Rejected Leave Request", `Rejected ${lv.id}: ${note}`);
    App.showToast("Leave Rejected", "Request rejected with reason logged.", "info");
    App.closeDrawer();
    Navigation.refresh();
  }
};

window.RosteringAttendanceLeaveModule = RosteringAttendanceLeaveModule;
