/**
 * STAFF-MANAGEMENT.JS — DLEAD-P1-003: STAFF MANAGEMENT
 * Single sidebar module with 4 internal tabs:
 * 1. Staff Members  2. Duty Roster  3. Shift Allocation  4. Leave Status
 * No KPI cards inside Staff Management. No payroll/salary data exposed.
 */

const StaffManagementModule = {
  _tab: "staff-members",
  // Tab 1 filters
  _staffSearch: "",
  _staffDesignation: "All",
  _staffShift: "All",
  _staffAvail: "All",

  // Tab 2 Duty Roster state
  _rosterView: "weekly", // weekly | daily
  _weekStart: null,
  _dailyDate: null,
  _rosterSearch: "",
  _rosterDesig: "All",
  _rosterArea: "All",
  _rosterShift: "All",
  _rosterPage: 1,
  _rosterPageSize: 6,
  _rosterEditMode: true,

  // Tab 3 Shift Allocation state
  _allocSelectedIds: [],
  _allocStart: "",
  _allocEnd: "",
  _allocShift: "Morning",
  _allocArea: "CCU Ward A",
  _allocWeeklyOff: "",
  _allocReassign: false,
  _allocReviewReady: false,

  render(container, params = {}) {
    if (!container) return;
    const requested = params.tab || this._tab || "staff-members";
    if (["staff-members", "duty-roster", "shift-allocation", "leave-status"].includes(requested)) {
      this._tab = requested;
    }

    if (!this._weekStart) this._weekStart = SharedService.getWeekStart(SharedService.todayIso());
    if (!this._dailyDate) this._dailyDate = SharedService.todayIso();
    if (!this._allocStart) this._allocStart = SharedService.todayIso();
    if (!this._allocEnd) this._allocEnd = SharedService.addDays(SharedService.todayIso(), 4);

    const dept = DataStore.getAssignedDepartment();
    const tabs = [
      { id: "staff-members", label: "Staff Members" },
      { id: "duty-roster", label: "Duty Roster" },
      { id: "shift-allocation", label: "Shift Allocation" },
      { id: "leave-status", label: "Leave Status" }
    ];

    let bodyHtml = "";
    if (this._tab === "staff-members") bodyHtml = this._renderStaffMembersTab();
    else if (this._tab === "duty-roster") bodyHtml = this._renderDutyRosterTab();
    else if (this._tab === "shift-allocation") bodyHtml = this._renderShiftAllocationTab();
    else if (this._tab === "leave-status") bodyHtml = this._renderLeaveStatusTab();

    container.innerHTML = `
      <div class="content-header dl-no-print" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <h1>Staff Management</h1>
          <p>
            ${this._esc(dept)} &bull; Department employees, duty roster, shift allocation, and leave coverage
          </p>
        </div>
        <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
          <i data-lucide="arrow-left"></i> Back
        </button>
      </div>

      <div class="dl-tabs-bar dl-no-print">
        ${tabs.map(t => `
          <button type="button" class="cp-pill ${this._tab === t.id ? "active" : ""}" onclick="Navigation.navigateTo('staff-management', { tab: '${t.id}' })">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div id="staffManagementTabBody">
        ${bodyHtml}
      </div>
    `;
  },

  /* ========================================================================
     TAB 1 — STAFF MEMBERS
     ======================================================================== */
  _renderStaffMembersTab() {
    const employees = SharedService.getEmployees();
    const today = SharedService.todayIso();
    const designations = ["All", ...new Set(employees.map(e => e.designation))];
    const shifts = ["All", ...SharedService.HR_SHIFTS.map(s => s.id)];
    const avails = ["All", "On Duty", "Available", "On Leave", "Weekly Off", "Inactive"];

    const q = this._staffSearch.trim().toLowerCase();
    const filtered = employees.filter(e => {
      const avail = SharedService.getEffectiveAvailability(e, today);
      const cell = SharedService.getRosterCell(e.id, today);
      const curShift = cell.shift !== "Unassigned" ? cell.shift : e.currentShift;
      if (q && !e.name.toLowerCase().includes(q) && !e.id.toLowerCase().includes(q) && !e.designation.toLowerCase().includes(q)) return false;
      if (this._staffDesignation !== "All" && e.designation !== this._staffDesignation) return false;
      if (this._staffShift !== "All" && curShift !== this._staffShift) return false;
      if (this._staffAvail !== "All" && avail !== this._staffAvail) return false;
      return true;
    });

    return `
      <div class="portal-card">
        <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
          <div class="portal-card-title"><i data-lucide="users"></i> Department Employees (HR Synced)</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="StaffManagementModule.openAssignDutyModal()">
            <i data-lucide="plus"></i> Assign Duty
          </button>
        </div>

        <div style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap:10px; background:var(--bg-surface-secondary);">
          <input type="text" class="form-control" placeholder="Search name or ID..." value="${this._esc(this._staffSearch)}" oninput="StaffManagementModule.updateStaffFilter('search', this.value)">
          <select class="form-control" onchange="StaffManagementModule.updateStaffFilter('designation', this.value)">
            ${designations.map(d => `<option value="${this._esc(d)}" ${this._staffDesignation === d ? "selected" : ""}>Designation: ${this._esc(d)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffManagementModule.updateStaffFilter('shift', this.value)">
            ${shifts.map(s => `<option value="${this._esc(s)}" ${this._staffShift === s ? "selected" : ""}>Shift: ${this._esc(s)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffManagementModule.updateStaffFilter('avail', this.value)">
            ${avails.map(a => `<option value="${this._esc(a)}" ${this._staffAvail === a ? "selected" : ""}>Availability: ${this._esc(a)}</option>`).join("")}
          </select>
        </div>

        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Employee ID</th>
                  <th style="padding:10px 14px;">Staff Name</th>
                  <th style="padding:10px 14px;">Designation</th>
                  <th style="padding:10px 14px;">Assigned Area</th>
                  <th style="padding:10px 14px;">Current Shift</th>
                  <th style="padding:10px 14px;">Availability</th>
                  <th style="padding:10px 14px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:26px; color:var(--text-muted);">No matching employees found.</td></tr>
                ` : filtered.map(e => {
                  const avail = SharedService.getEffectiveAvailability(e, today);
                  const cell = SharedService.getRosterCell(e.id, today);
                  const curShift = cell.shift !== "Unassigned" ? cell.shift : e.currentShift;
                  const curArea = cell.area || e.assignedArea;
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:10px 14px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(e.id)}</td>
                      <td style="padding:10px 14px; font-weight:600; color:var(--text-primary);">${this._esc(e.name)}</td>
                      <td style="padding:10px 14px;">${this._esc(e.designation)}</td>
                      <td style="padding:10px 14px;">${this._esc(curArea)}</td>
                      <td style="padding:10px 14px;"><span class="dl-shift-pill ${this._shiftClass(curShift)}">${this._esc(curShift)}</span></td>
                      <td style="padding:10px 14px;">
                        <span class="dl-shift-pill ${avail === 'On Leave' || avail === 'Inactive' ? 'dl-shift-leave' : avail === 'Weekly Off' ? 'dl-shift-off' : 'dl-shift-general'}">${this._esc(avail)}</span>
                      </td>
                      <td style="padding:10px 14px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:6px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.viewEmployeeProfile('${e.id}')">View Profile</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.openAssignDutyModal('${e.id}')" ${!e.active ? "disabled" : ""}>Assign Duty</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.openAssignDutyModal('${e.id}', true)" ${!e.active ? "disabled" : ""}>Change Assignment</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.viewEmployeeSchedule('${e.id}')">View Schedule</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  updateStaffFilter(key, val) {
    if (key === "search") this._staffSearch = val;
    if (key === "designation") this._staffDesignation = val;
    if (key === "shift") this._staffShift = val;
    if (key === "avail") this._staffAvail = val;
    const body = document.getElementById("staffManagementTabBody");
    if (body) body.innerHTML = this._renderStaffMembersTab();
    if (window.lucide) lucide.createIcons();
  },

  viewEmployeeProfile(empId) {
    const e = SharedService.getEmployeeById(empId);
    if (!e) return;
    const avail = SharedService.getEffectiveAvailability(e, SharedService.todayIso());
    App.openModal(
      `Staff Profile — ${e.name}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:var(--bg-surface-secondary); padding:12px; border-radius:6px; border:1px solid var(--border-color); margin-bottom:12px;">
          <div><span style="color:var(--text-muted); font-size:11px;">Employee ID</span><br><strong>${this._esc(e.id)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Designation</span><br><strong>${this._esc(e.designation)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Department (Read-only)</span><br><strong>${this._esc(e.department)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Availability</span><br><strong>${this._esc(avail)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Assigned Area</span><br><strong>${this._esc(e.assignedArea)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Reporting Person</span><br><strong>${this._esc(e.reportingPerson)}</strong></div>
          <div><span style="color:var(--text-muted); font-size:11px;">Email</span><br>${this._esc(e.email)}</div>
          <div><span style="color:var(--text-muted); font-size:11px;">Phone</span><br>${this._esc(e.phone)}</div>
        </div>
        <p style="font-size:11.5px; color:var(--text-muted); margin:0;">HR employment records and payroll details are restricted to HR &amp; Payroll Administration.</p>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  viewEmployeeSchedule(empId) {
    const e = SharedService.getEmployeeById(empId);
    if (!e) return;
    const dates = SharedService.getWeekDates(this._weekStart);
    App.openModal(
      `Weekly Schedule — ${e.name} (${e.id})`,
      `
      <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:6px;">
        <table class="cp-table">
          <thead>
            <tr>
              <th style="padding:8px 10px;">Date</th>
              <th style="padding:8px 10px;">Shift</th>
              <th style="padding:8px 10px;">Ward / Area</th>
              <th style="padding:8px 10px;">Responsibility</th>
              <th style="padding:8px 10px;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${dates.map(d => {
              const cell = SharedService.getRosterCell(e.id, d);
              return `
                <tr style="cursor:default;">
                  <td style="padding:8px 10px; white-space:nowrap;">${SharedService.formatShortDate(d)}</td>
                  <td style="padding:8px 10px;"><span class="dl-shift-pill ${this._shiftClass(cell.shift)}">${this._esc(cell.shift)}</span></td>
                  <td style="padding:8px 10px;">${this._esc(cell.area || "—")}</td>
                  <td style="padding:8px 10px;">${this._esc(cell.responsibility || "—")}</td>
                  <td style="padding:8px 10px;">${this._esc(cell.status || "Draft")}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openAssignDutyModal(empId = "", isChange = false, presetDate = "") {
    const activeEmployees = SharedService.getEmployees().filter(e => e.active);
    const selectedEmp = empId ? SharedService.getEmployeeById(empId) : activeEmployees[0];
    const dateVal = presetDate || SharedService.todayIso();
    const existingCell = selectedEmp ? SharedService.getRosterCell(selectedEmp.id, dateVal) : {};

    App.openModal(
      isChange ? "Change Staff Assignment" : "Assign Duty",
      `
      <div id="assignDutyError"></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>1. Staff Member *</label>
          <select id="adStaffId" class="form-control">
            ${activeEmployees.map(e => `<option value="${e.id}" ${selectedEmp && selectedEmp.id === e.id ? "selected" : ""}>${this._esc(e.name)} (${this._esc(e.designation)})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>2. Date *</label>
          <input type="date" id="adDate" class="form-control" value="${dateVal}">
        </div>
        <div class="form-group">
          <label>3. Shift *</label>
          <select id="adShift" class="form-control">
            ${SharedService.HR_SHIFTS.filter(s => s.id !== "Leave").map(s => `<option value="${s.id}" ${existingCell.shift === s.id ? "selected" : ""}>${s.label} (${s.timing})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>4. Ward or Working Area *</label>
          <select id="adArea" class="form-control">
            ${SharedService.DEPARTMENT_AREAS.map(a => `<option value="${this._esc(a)}" ${(existingCell.area || (selectedEmp && selectedEmp.assignedArea)) === a ? "selected" : ""}>${this._esc(a)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>5. Assigned Responsibility *</label>
          <select id="adResponsibility" class="form-control">
            ${SharedService.DUTY_RESPONSIBILITIES.map(r => `<option value="${this._esc(r)}" ${existingCell.responsibility === r ? "selected" : ""}>${this._esc(r)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Reporting Person</label>
          <input type="text" id="adReporting" class="form-control" value="${this._esc(existingCell.reportingPerson || (selectedEmp ? selectedEmp.reportingPerson : "Dr. Dev Patel"))}">
        </div>
        <div class="form-group">
          <label>Optional Instructions</label>
          <input type="text" id="adInstructions" class="form-control" placeholder="e.g. Cover telemetry rounds" value="${this._esc(existingCell.instructions || "")}">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="StaffManagementModule.submitAssignDuty(${isChange})">Confirm Assignment</button>
      `
    );
  },

  submitAssignDuty(isChange) {
    const employeeId = document.getElementById("adStaffId")?.value;
    const date = document.getElementById("adDate")?.value;
    const shift = document.getElementById("adShift")?.value;
    const area = document.getElementById("adArea")?.value;
    const responsibility = document.getElementById("adResponsibility")?.value;
    const reportingPerson = document.getElementById("adReporting")?.value;
    const instructions = document.getElementById("adInstructions")?.value;

    const res = SharedService.assignRosterCell({
      employeeId,
      date,
      shift,
      area,
      responsibility,
      reportingPerson,
      instructions,
      status: "Published",
      allowOverwrite: Boolean(isChange),
      actionType: isChange ? "Change Assignment" : "Assign Duty"
    });

    if (!res.ok) {
      const err = document.getElementById("assignDutyError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    App.closeModal();
    App.showToast("Assignment Confirmed", "Staff duty assignment saved and published.", "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  /* ========================================================================
     TAB 2 — DUTY ROSTER
     ======================================================================== */
  _renderDutyRosterTab() {
    const employees = SharedService.getEmployees();
    const weekDates = this._rosterView === "daily" ? [this._dailyDate] : SharedService.getWeekDates(this._weekStart);
    const conflicts = SharedService.getWeekConflicts(weekDates);

    const designations = ["All", ...new Set(employees.map(e => e.designation))];
    const areas = ["All", ...SharedService.DEPARTMENT_AREAS];
    const shifts = ["All", ...SharedService.HR_SHIFTS.map(s => s.id)];

    const q = this._rosterSearch.trim().toLowerCase();
    const filtered = employees.filter(e => {
      if (q && !e.name.toLowerCase().includes(q) && !e.id.toLowerCase().includes(q)) return false;
      if (this._rosterDesig !== "All" && e.designation !== this._rosterDesig) return false;
      if (this._rosterArea !== "All" && e.assignedArea !== this._rosterArea) return false;
      if (this._rosterShift !== "All") {
        const hasShift = weekDates.some(d => SharedService.getRosterCell(e.id, d).shift === this._rosterShift);
        if (!hasShift) return false;
      }
      return true;
    });

    const totalPages = Math.max(1, Math.ceil(filtered.length / this._rosterPageSize));
    if (this._rosterPage > totalPages) this._rosterPage = totalPages;
    const startIdx = (this._rosterPage - 1) * this._rosterPageSize;
    const pageRows = filtered.slice(startIdx, startIdx + this._rosterPageSize);

    return `
      <div class="portal-card">
        <div class="portal-card-header dl-no-print" style="flex-wrap:wrap; gap:10px;">
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${this._rosterView === 'weekly' ? 'btn-primary' : 'btn-secondary'}" onclick="StaffManagementModule.setRosterView('weekly')">Weekly View</button>
            <button type="button" class="btn btn-sm ${this._rosterView === 'daily' ? 'btn-primary' : 'btn-secondary'}" onclick="StaffManagementModule.setRosterView('daily')">Daily View</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.shiftRosterPeriod(-1)"><i data-lucide="chevron-left"></i> Prev</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.goRosterToday()">Today</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.shiftRosterPeriod(1)">Next <i data-lucide="chevron-right"></i></button>
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.openAssignDutyModal()">Create Roster</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.copyPrevWeek()">Copy Previous Week</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.toggleRosterEdit()">${this._rosterEditMode ? "Editing On" : "Edit Roster"}</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.saveRosterDraft()">Save Draft</button>
            <button type="button" class="btn btn-sm btn-primary" onclick="StaffManagementModule.publishRoster()">Publish Roster</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="window.print()">Print Roster</button>
          </div>
        </div>

        ${conflicts.length > 0 ? `
          <div class="alert-box warning dl-no-print" style="margin:12px 16px 0;">
            <i data-lucide="alert-triangle"></i>
            <span><strong>${conflicts.length} Conflict(s) Detected:</strong> ${this._esc(conflicts[0].employeeName)} (${conflicts[0].date}) — ${this._esc(conflicts[0].issue)}. Resolve before publishing.</span>
          </div>
        ` : ""}

        <div class="dl-no-print" style="padding:12px 16px; border-bottom:1px solid var(--border-color); display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:10px; background:var(--bg-surface-secondary);">
          <input type="text" class="form-control" placeholder="Search staff..." value="${this._esc(this._rosterSearch)}" oninput="StaffManagementModule.updateRosterFilter('search', this.value)">
          <select class="form-control" onchange="StaffManagementModule.updateRosterFilter('desig', this.value)">
            ${designations.map(d => `<option value="${this._esc(d)}" ${this._rosterDesig === d ? "selected" : ""}>Designation: ${this._esc(d)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffManagementModule.updateRosterFilter('area', this.value)">
            ${areas.map(a => `<option value="${this._esc(a)}" ${this._rosterArea === a ? "selected" : ""}>Area: ${this._esc(a)}</option>`).join("")}
          </select>
          <select class="form-control" onchange="StaffManagementModule.updateRosterFilter('shift', this.value)">
            ${shifts.map(s => `<option value="${this._esc(s)}" ${this._rosterShift === s ? "selected" : ""}>Shift: ${this._esc(s)}</option>`).join("")}
          </select>
        </div>

        <div class="dl-roster-scroll">
          <table class="dl-roster-table">
            <thead>
              <tr>
                <th class="dl-roster-sticky">Staff Member</th>
                ${weekDates.map(d => `<th>${SharedService.formatShortDate(d)}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${pageRows.length === 0 ? `
                <tr><td colspan="${weekDates.length + 1}" style="text-align:center; padding:24px; color:var(--text-muted);">No matching staff for roster view.</td></tr>
              ` : pageRows.map(e => `
                <tr>
                  <td class="dl-roster-sticky">
                    <div style="font-weight:600; color:var(--text-primary);">${this._esc(e.name)}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${this._esc(e.designation)} &bull; ${this._esc(e.id)}</div>
                  </td>
                  ${weekDates.map(d => {
                    const cell = SharedService.getRosterCell(e.id, d);
                    const leave = SharedService.isEmployeeOnApprovedLeave(e.id, d);
                    const isConflict = Boolean(leave && !["Leave", "Weekly Off", "Unassigned"].includes(cell.shift));
                    const displayShift = leave && cell.shift === "Unassigned" ? "Leave" : cell.shift;
                    return `
                      <td class="dl-roster-cell ${isConflict ? "is-conflict" : ""}" onclick="StaffManagementModule.openRosterCellModal('${e.id}', '${d}')">
                        <span class="dl-shift-pill ${this._shiftClass(displayShift)}">${this._esc(displayShift)}</span>
                        ${cell.area && !["Weekly Off", "Unassigned"].includes(displayShift) ? `<div style="font-size:10.5px; color:var(--text-secondary); margin-top:3px;">${this._esc(cell.area)}</div>` : ""}
                      </td>
                    `;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <div class="dl-no-print" style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; border-top:1px solid var(--border-color); font-size:12px; color:var(--text-secondary);">
          <span>Showing ${pageRows.length} of ${filtered.length} staff</span>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.setRosterPage(${this._rosterPage - 1})" ${this._rosterPage <= 1 ? "disabled" : ""}>Previous</button>
            <span>Page ${this._rosterPage} of ${totalPages}</span>
            <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.setRosterPage(${this._rosterPage + 1})" ${this._rosterPage >= totalPages ? "disabled" : ""}>Next</button>
          </div>
        </div>
      </div>
    `;
  },

  setRosterView(v) {
    this._rosterView = v;
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  shiftRosterPeriod(dir) {
    if (this._rosterView === "daily") {
      this._dailyDate = SharedService.addDays(this._dailyDate, dir);
    } else {
      this._weekStart = SharedService.addDays(this._weekStart, dir * 7);
    }
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  goRosterToday() {
    const today = SharedService.todayIso();
    this._dailyDate = today;
    this._weekStart = SharedService.getWeekStart(today);
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  updateRosterFilter(key, val) {
    if (key === "search") this._rosterSearch = val;
    if (key === "desig") this._rosterDesig = val;
    if (key === "area") this._rosterArea = val;
    if (key === "shift") this._rosterShift = val;
    this._rosterPage = 1;
    const body = document.getElementById("staffManagementTabBody");
    if (body) body.innerHTML = this._renderDutyRosterTab();
    if (window.lucide) lucide.createIcons();
  },

  setRosterPage(p) {
    this._rosterPage = Math.max(1, p);
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  toggleRosterEdit() {
    this._rosterEditMode = !this._rosterEditMode;
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  openRosterCellModal(empId, isoDate) {
    const emp = SharedService.getEmployeeById(empId);
    if (!emp) return;
    if (!this._rosterEditMode) {
      const cell = SharedService.getRosterCell(empId, isoDate);
      App.openModal(
        `Roster Details — ${emp.name}`,
        `<p style="font-size:13px;"><strong>Date:</strong> ${isoDate}<br><strong>Shift:</strong> ${this._esc(cell.shift)}<br><strong>Area:</strong> ${this._esc(cell.area || "—")}<br><strong>Status:</strong> ${this._esc(cell.status)}</p>`,
        `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
      );
      return;
    }
    this.openAssignDutyModal(empId, true, isoDate);
  },

  copyPrevWeek() {
    SharedService.copyPreviousWeek(this._weekStart);
    App.showToast("Roster Copied", "Previous week's shifts copied as Draft.", "info");
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  saveRosterDraft() {
    const dates = SharedService.getWeekDates(this._weekStart);
    SharedService.saveRosterDraft(dates);
    App.showToast("Draft Saved", "Duty roster draft saved.", "success");
  },

  publishRoster() {
    const dates = SharedService.getWeekDates(this._weekStart);
    const res = SharedService.publishRoster(dates);
    if (!res.ok) {
      App.openModal(
        "Conflicts Detected Before Publishing",
        `<div style="font-size:13px;">
          <p style="margin-bottom:10px;">Please resolve the following roster conflicts before publishing:</p>
          <ul style="padding-left:18px; color:#B91C1C;">
            ${res.conflicts.map(c => `<li><strong>${this._esc(c.employeeName)}</strong> (${c.date}): ${this._esc(c.issue)}</li>`).join("")}
          </ul>
        </div>`,
        `<button type="button" class="btn btn-primary" onclick="App.closeModal()">Close</button>`
      );
      return;
    }
    App.showToast("Roster Published", "Weekly roster published and synced to staff schedules.", "success");
    this.render(document.getElementById("mainContent"), { tab: "duty-roster" });
    if (window.lucide) lucide.createIcons();
  },

  /* ========================================================================
     TAB 3 — SHIFT ALLOCATION
     ======================================================================== */
  _renderShiftAllocationTab() {
    const employees = SharedService.getEmployees();
    const history = SharedService.get().assignmentHistory || [];
    const hrShifts = SharedService.HR_SHIFTS.filter(s => !["Leave", "Unassigned"].includes(s.id));

    return `
      <div style="display:grid; grid-template-columns: 1.15fr 1fr; gap: 16px; align-items: start;">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="calendar-check"></i> Individual &amp; Bulk Shift Allocation</div>
          </div>
          <div class="portal-card-body">
            <div id="shiftAllocFeedback"></div>

            <div class="form-group">
              <label style="font-weight:600;">1. Select Staff (Multiple Selection Supported)</label>
              <div style="max-height:175px; overflow-y:auto; border:1px solid var(--border-color); border-radius:6px; padding:8px 10px; background:var(--bg-surface-secondary);">
                ${employees.map(e => `
                  <label style="display:flex; align-items:center; justify-content:space-between; padding:5px 4px; font-size:12.5px; cursor:pointer;">
                    <span style="display:flex; align-items:center; gap:8px;">
                      <input type="checkbox" value="${e.id}" ${this._allocSelectedIds.includes(e.id) ? "checked" : ""} onchange="StaffManagementModule.toggleAllocStaff('${e.id}', this.checked)">
                      <strong>${this._esc(e.name)}</strong> (${this._esc(e.designation)})
                    </span>
                    <span style="font-size:11px; color:${e.active ? 'var(--text-secondary)' : '#B91C1C'};">${e.active ? this._esc(e.assignedArea) : "Inactive"}</span>
                  </label>
                `).join("")}
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
              <div class="form-group">
                <label>2. Start Date *</label>
                <input type="date" id="saStartDate" class="form-control" value="${this._allocStart}">
              </div>
              <div class="form-group">
                <label>End Date *</label>
                <input type="date" id="saEndDate" class="form-control" value="${this._allocEnd}">
              </div>
              <div class="form-group">
                <label>3. Shift (HR Configured) *</label>
                <select id="saShift" class="form-control">
                  ${hrShifts.map(s => `<option value="${s.id}" ${this._allocShift === s.id ? "selected" : ""}>${s.label} (${s.timing})</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label>4. Working Area *</label>
                <select id="saArea" class="form-control">
                  ${SharedService.DEPARTMENT_AREAS.map(a => `<option value="${this._esc(a)}" ${this._allocArea === a ? "selected" : ""}>${this._esc(a)}</option>`).join("")}
                </select>
              </div>
              <div class="form-group">
                <label>Weekly Off Day</label>
                <select id="saWeeklyOff" class="form-control">
                  <option value="">None</option>
                  <option value="0">Sunday</option>
                  <option value="6">Saturday</option>
                  <option value="1">Monday</option>
                  <option value="3">Wednesday</option>
                </select>
              </div>
              <div class="form-group" style="display:flex; align-items:flex-end;">
                <label class="checkbox-label" style="margin-bottom:8px;">
                  <input type="checkbox" id="saAllowReassign" ${this._allocReassign ? "checked" : ""}>
                  <span>Allow Shift Reassignment (Overwrite)</span>
                </label>
              </div>
            </div>

            <div style="display:flex; gap:10px; margin-top:8px;">
              <button type="button" class="btn btn-primary" onclick="StaffManagementModule.submitShiftAllocation()">
                Review &amp; Confirm Allocation
              </button>
            </div>
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="history"></i> Assignment History</div>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive" style="max-height:420px; overflow-y:auto;">
              <table class="cp-table">
                <thead>
                  <tr>
                    <th style="padding:9px 12px;">Operator &amp; Time</th>
                    <th style="padding:9px 12px;">Staff</th>
                    <th style="padding:9px 12px;">Previous &rarr; Updated</th>
                  </tr>
                </thead>
                <tbody>
                  ${history.length === 0 ? `
                    <tr><td colspan="3" style="text-align:center; padding:22px; color:var(--text-muted);">No assignment changes recorded yet.</td></tr>
                  ` : history.slice(0, 15).map(h => `
                    <tr style="cursor:default;">
                      <td style="padding:9px 12px; font-size:11.5px;">
                        <div style="font-weight:600; color:var(--text-primary);">${this._esc(h.operator)}</div>
                        <div style="color:var(--text-muted);">${new Date(h.timestamp).toLocaleString()}</div>
                      </td>
                      <td style="padding:9px 12px; font-size:12px;">
                        <strong>${this._esc(h.employeeName)}</strong><br>
                        <span style="font-size:11px; color:var(--text-secondary);">${this._esc(h.dateRange)}</span>
                      </td>
                      <td style="padding:9px 12px; font-size:11.5px;">
                        <span style="color:var(--text-muted);">${this._esc(h.previousAssignment)}</span> &rarr;
                        <strong style="color:var(--text-primary);">${this._esc(h.updatedAssignment)}</strong>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  toggleAllocStaff(empId, checked) {
    if (checked) {
      if (!this._allocSelectedIds.includes(empId)) this._allocSelectedIds.push(empId);
    } else {
      this._allocSelectedIds = this._allocSelectedIds.filter(id => id !== empId);
    }
  },

  submitShiftAllocation() {
    const startDate = document.getElementById("saStartDate")?.value;
    const endDate = document.getElementById("saEndDate")?.value;
    const shift = document.getElementById("saShift")?.value;
    const area = document.getElementById("saArea")?.value;
    const weeklyOffDay = document.getElementById("saWeeklyOff")?.value || "";
    const allowReassign = Boolean(document.getElementById("saAllowReassign")?.checked);

    this._allocStart = startDate;
    this._allocEnd = endDate;
    this._allocShift = shift;
    this._allocArea = area;
    this._allocReassign = allowReassign;

    const res = SharedService.allocateShiftRange({
      employeeIds: this._allocSelectedIds,
      startDate,
      endDate,
      shift,
      area,
      weeklyOffDay,
      allowReassign
    });

    const fb = document.getElementById("shiftAllocFeedback");
    if (!res.ok) {
      if (fb) {
        fb.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    this._allocSelectedIds = [];
    App.showToast("Shifts Allocated", `${res.count} shift assignment(s) confirmed and published.`, "success");
    this.render(document.getElementById("mainContent"), { tab: "shift-allocation" });
    if (window.lucide) lucide.createIcons();
  },

  /* ========================================================================
     TAB 4 — LEAVE STATUS
     ======================================================================== */
  _renderLeaveStatusTab() {
    const leaves = SharedService.get().leaves || [];

    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="calendar-off"></i> Department Leave Status (HR Managed)</div>
          <span style="font-size:12px; color:var(--text-secondary);">Leave approval/rejection remains with HR</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 14px;">Staff Name</th>
                  <th style="padding:10px 14px;">Designation</th>
                  <th style="padding:10px 14px;">Leave Type</th>
                  <th style="padding:10px 14px;">From</th>
                  <th style="padding:10px 14px;">To</th>
                  <th style="padding:10px 14px;">Days</th>
                  <th style="padding:10px 14px;">Status</th>
                  <th style="padding:10px 14px;">Replacement Staff</th>
                  <th style="padding:10px 14px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${leaves.map(l => {
                  const stCls = l.status === "Approved"
                    ? "background:#DCFCE7; color:#15803D;"
                    : l.status === "Pending"
                      ? "background:#FEF3C7; color:#92400E;"
                      : l.status === "Rejected"
                        ? "background:#FEE2E2; color:#B91C1C;"
                        : "background:#F3F4F6; color:#4B5563;";
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:10px 14px; font-weight:600; color:var(--text-primary);">${this._esc(l.staffName)}</td>
                      <td style="padding:10px 14px;">${this._esc(l.designation)}</td>
                      <td style="padding:10px 14px;">${this._esc(l.leaveType)}</td>
                      <td style="padding:10px 14px; white-space:nowrap;">${this._esc(l.fromDate)}</td>
                      <td style="padding:10px 14px; white-space:nowrap;">${this._esc(l.toDate)}</td>
                      <td style="padding:10px 14px;">${l.totalDays}</td>
                      <td style="padding:10px 14px;">
                        <span style="display:inline-flex; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:600; ${stCls}">${this._esc(l.status)}</span>
                      </td>
                      <td style="padding:10px 14px;">
                        ${l.replacementStaffName ? `<strong>${this._esc(l.replacementStaffName)}</strong>` : `<span style="color:${l.status === 'Approved' ? '#B91C1C' : 'var(--text-muted)'};">${l.status === 'Approved' ? "Needs Replacement" : "—"}</span>`}
                      </td>
                      <td style="padding:10px 14px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:6px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.viewLeaveDetails('${l.id}')">View Details</button>
                          ${l.status === "Approved" ? `
                            <button type="button" class="btn btn-sm btn-primary" onclick="StaffManagementModule.openAssignReplacementModal('${l.id}')">Assign Replacement</button>
                          ` : ""}
                          <button type="button" class="btn btn-sm btn-secondary" onclick="StaffManagementModule.viewAffectedShifts('${l.id}')">View Affected Shifts</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  viewLeaveDetails(leaveId) {
    const l = (SharedService.get().leaves || []).find(x => x.id === leaveId);
    if (!l) return;
    App.openModal(
      `Leave Details — ${l.staffName}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <p><strong>Leave ID:</strong> ${this._esc(l.id)}<br>
        <strong>Designation:</strong> ${this._esc(l.designation)}<br>
        <strong>Leave Type:</strong> ${this._esc(l.leaveType)}<br>
        <strong>Period:</strong> ${this._esc(l.fromDate)} to ${this._esc(l.toDate)} (${l.totalDays} days)<br>
        <strong>Status:</strong> ${this._esc(l.status)}<br>
        <strong>Reason (HR Record):</strong> ${this._esc(l.reason)}<br>
        <strong>Replacement Staff:</strong> ${this._esc(l.replacementStaffName || "Not assigned")}</p>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  viewAffectedShifts(leaveId) {
    const l = (SharedService.get().leaves || []).find(x => x.id === leaveId);
    if (!l) return;
    const dates = [];
    let cur = l.fromDate;
    let guard = 0;
    while (cur <= l.toDate && guard < 14) {
      dates.push(cur);
      cur = SharedService.addDays(cur, 1);
      guard++;
    }
    App.openModal(
      `Affected Shifts — ${l.staffName}`,
      `
      <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:6px;">
        <table class="cp-table">
          <thead><tr><th style="padding:8px 10px;">Date</th><th style="padding:8px 10px;">Roster Shift</th><th style="padding:8px 10px;">Area</th></tr></thead>
          <tbody>
            ${dates.map(d => {
              const cell = SharedService.getRosterCell(l.employeeId, d);
              return `<tr style="cursor:default;"><td style="padding:8px 10px;">${d}</td><td style="padding:8px 10px;">${this._esc(cell.shift)}</td><td style="padding:8px 10px;">${this._esc(cell.area || "—")}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openAssignReplacementModal(leaveId) {
    const l = (SharedService.get().leaves || []).find(x => x.id === leaveId);
    if (!l) return;
    const candidates = SharedService.getEmployees().filter(e => e.active && e.id !== l.employeeId);

    App.openModal(
      `Assign Replacement — ${l.staffName}`,
      `
      <div id="repError"></div>
      <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:12px;">
        Select an active department staff member to cover <strong>${this._esc(l.staffName)}</strong> from <strong>${l.fromDate}</strong> to <strong>${l.toDate}</strong>.
      </p>
      <div class="form-group">
        <label>Replacement Staff Member *</label>
        <select id="repStaffSelect" class="form-control">
          ${candidates.map(c => `<option value="${c.id}" ${l.replacementStaffId === c.id ? "selected" : ""}>${this._esc(c.name)} (${this._esc(c.designation)} &bull; ${this._esc(c.assignedArea)})</option>`).join("")}
        </select>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="StaffManagementModule.submitReplacement('${l.id}')">Confirm Replacement</button>
      `
    );
  },

  submitReplacement(leaveId) {
    const repId = document.getElementById("repStaffSelect")?.value;
    const res = SharedService.assignLeaveReplacement(leaveId, repId);
    if (!res.ok) {
      const err = document.getElementById("repError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }
    App.closeModal();
    App.showToast("Replacement Assigned", "Replacement staff allocated and roster updated.", "success");
    this.render(document.getElementById("mainContent"), { tab: "leave-status" });
    if (window.lucide) lucide.createIcons();
  },

  _shiftClass(shift) {
    const s = String(shift || "").toLowerCase();
    if (s === "morning") return "dl-shift-morning";
    if (s === "evening") return "dl-shift-evening";
    if (s === "night") return "dl-shift-night";
    if (s === "general") return "dl-shift-general";
    if (s === "weekly off") return "dl-shift-off";
    if (s === "leave") return "dl-shift-leave";
    return "dl-shift-unassigned";
  },

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.StaffManagementModule = StaffManagementModule;
