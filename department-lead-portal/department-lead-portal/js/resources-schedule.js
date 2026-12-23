/**
 * RESOURCES-SCHEDULE.JS — DLEAD-P1-005 (RESOURCE MANAGEMENT) & DLEAD-P1-006 (SCHEDULE COORDINATION)
 * Merged under ONE sidebar menu: "Resources & Schedule"
 * Internal tabs: Rooms | Equipment | Allocations | Schedule
 * Operational monitoring and allocation only (no procurement, finance, or asset master edits).
 */

const ResourcesScheduleModule = {
  _tab: "rooms", // rooms | equipment | allocations | schedule
  _schedView: "staff", // staff | clinic | calendar
  _calMode: "week", // day | week | month
  _calDate: "",
  _schedStaffFilter: "All",
  _schedResourceFilter: "All",

  render(container, params = {}) {
    if (!container) return;
    if (params.tab && ["rooms", "equipment", "allocations", "schedule"].includes(params.tab)) {
      this._tab = params.tab;
    }
    if (!this._calDate) this._calDate = SharedService.todayIso();

    const dept = DataStore.getAssignedDepartment();
    const tabs = [
      { id: "rooms", label: "Rooms" },
      { id: "equipment", label: "Equipment" },
      { id: "allocations", label: "Allocations" },
      { id: "schedule", label: "Schedule" }
    ];

    let bodyHtml = "";
    if (this._tab === "rooms") bodyHtml = this._renderRoomsTab();
    else if (this._tab === "equipment") bodyHtml = this._renderEquipmentTab();
    else if (this._tab === "allocations") bodyHtml = this._renderAllocationsTab();
    else if (this._tab === "schedule") bodyHtml = this._renderScheduleTab();

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 16px;">
        <div class="content-title-group">
          <h1>Resources &amp; Schedule</h1>
          <p>
            ${this._esc(dept)} &bull; Rooms, equipment allocations, clinic schedules, and resource calendar
          </p>
        </div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="Navigation.goBack()">
            <i data-lucide="arrow-left"></i> Back
          </button>
          <button type="button" class="btn btn-primary" onclick="ResourcesScheduleModule.openAllocateModal()">
            <i data-lucide="plus"></i> Allocate Resource
          </button>
        </div>
      </div>

      <div class="dl-tabs-bar">
        ${tabs.map(t => `
          <button type="button" class="cp-pill ${this._tab === t.id ? "active" : ""}" onclick="Navigation.navigateTo('resources-schedule', { tab: '${t.id}' })">
            ${t.label}
          </button>
        `).join("")}
      </div>

      <div id="resourcesScheduleBody">
        ${bodyHtml}
      </div>
    `;
  },

  /* ========================================================================
     TAB 1 — ROOMS
     ======================================================================== */
  _renderRoomsTab() {
    const rooms = SharedService.get().rooms || [];
    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="door-open"></i> Department Rooms</div>
          <span style="font-size:12px; color:var(--text-secondary);">Operational allocation only</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Room No.</th>
                  <th style="padding:10px 12px;">Room Name</th>
                  <th style="padding:10px 12px;">Type</th>
                  <th style="padding:10px 12px;">Location</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px;">Assigned Staff</th>
                  <th style="padding:10px 12px;">Next Booking</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${rooms.map(r => {
                  const unavailable = ["Under Maintenance", "Cleaning"].includes(r.status);
                  const activeAlloc = (SharedService.get().allocations || []).find(a => a.status === "Active" && a.resourceType === "Room" && a.resourceId === r.id);
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(r.roomNumber)}</td>
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(r.roomName)}</td>
                      <td style="padding:10px 12px;">${this._esc(r.roomType)}</td>
                      <td style="padding:10px 12px;">${this._esc(r.location)}</td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${r.status === 'Available' ? 'dl-shift-general' : r.status === 'Under Maintenance' ? 'dl-shift-leave' : 'dl-shift-evening'}">${this._esc(r.status)}</span>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(r.assignedStaff)}</td>
                      <td style="padding:10px 12px; white-space:nowrap;">${this._esc(r.nextBooking)}</td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.viewResourceDetails('Room', '${r.id}')">View Details</button>
                          <button type="button" class="btn btn-sm btn-primary" onclick="ResourcesScheduleModule.openAllocateModal('Room', '${r.id}')" ${unavailable ? "disabled" : ""}>Allocate Room</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.jumpToResourceCalendar('${r.id}')">View Schedule</button>
                          ${activeAlloc ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.releaseResource('${activeAlloc.id}', 'Released')">Release</button>` : ""}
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

  /* ========================================================================
     TAB 2 — EQUIPMENT
     ======================================================================== */
  _renderEquipmentTab() {
    const equipment = SharedService.get().equipment || [];
    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="cpu"></i> Department Equipment</div>
          <span style="font-size:12px; color:var(--text-secondary);">Monitoring &amp; allocation only</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Equipment ID</th>
                  <th style="padding:10px 12px;">Equipment Name</th>
                  <th style="padding:10px 12px;">Category</th>
                  <th style="padding:10px 12px;">Location</th>
                  <th style="padding:10px 12px;">Availability</th>
                  <th style="padding:10px 12px;">Assigned To</th>
                  <th style="padding:10px 12px;">Expected Return</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${equipment.map(eq => {
                  const unavailable = ["Under Maintenance", "Out of Service"].includes(eq.availability);
                  const activeAlloc = (SharedService.get().allocations || []).find(a => a.status === "Active" && a.resourceType === "Equipment" && a.resourceId === eq.id);
                  const overdue = activeAlloc && SharedService.isAllocationOverdue(activeAlloc);
                  return `
                    <tr class="${overdue ? 'dl-row-delayed' : ''}" style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(eq.id)}</td>
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(eq.name)}</td>
                      <td style="padding:10px 12px;">${this._esc(eq.category)}</td>
                      <td style="padding:10px 12px;">${this._esc(eq.location)}</td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${eq.availability === 'Available' ? 'dl-shift-general' : unavailable ? 'dl-shift-leave' : 'dl-shift-morning'}">${this._esc(eq.availability)}</span>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(eq.assignedTo)}</td>
                      <td style="padding:10px 12px; white-space:nowrap;">
                        ${this._esc(eq.expectedReturn)}
                        ${overdue ? `<div style="font-size:10.5px; font-weight:700; color:#B91C1C;">OVERDUE</div>` : ""}
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.viewResourceDetails('Equipment', '${eq.id}')">View Details</button>
                          <button type="button" class="btn btn-sm btn-primary" onclick="ResourcesScheduleModule.openAllocateModal('Equipment', '${eq.id}')" ${unavailable ? "disabled" : ""}>Allocate</button>
                          ${activeAlloc ? `<button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.releaseResource('${activeAlloc.id}', 'Returned')">Return</button>` : ""}
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.openReportIssueModal('${eq.id}')">Report Issue</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.viewAllocationHistoryModal('${eq.id}')">History</button>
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

  /* ========================================================================
     TAB 3 — ALLOCATIONS
     ======================================================================== */
  _renderAllocationsTab() {
    const data = SharedService.get();
    const allocations = data.allocations || [];
    const history = data.allocationHistory || [];

    return `
      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="layers"></i> Resource Allocations</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="ResourcesScheduleModule.openAllocateModal()">+ Allocate Resource</button>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">ID</th>
                  <th style="padding:10px 12px;">Type &amp; Resource</th>
                  <th style="padding:10px 12px;">Assigned To</th>
                  <th style="padding:10px 12px;">Purpose</th>
                  <th style="padding:10px 12px;">Start &rarr; End</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${allocations.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No allocations recorded.</td></tr>
                ` : allocations.map(a => {
                  const overdue = SharedService.isAllocationOverdue(a);
                  return `
                    <tr class="${overdue ? 'dl-row-delayed' : ''}" style="cursor:default;">
                      <td style="padding:10px 12px; font-family:'JetBrains Mono', monospace; font-weight:600;">${this._esc(a.id)}</td>
                      <td style="padding:10px 12px;">
                        <div style="font-weight:600; color:var(--text-primary);">${this._esc(a.resourceName)}</div>
                        <div style="font-size:11px; color:var(--text-secondary);">${this._esc(a.resourceType)} &bull; ${this._esc(a.location)}</div>
                      </td>
                      <td style="padding:10px 12px;">${this._esc(a.assignedTo)}</td>
                      <td style="padding:10px 12px;">${this._esc(a.purpose)}</td>
                      <td style="padding:10px 12px; white-space:nowrap; font-size:11.5px;">
                        ${a.startIso.replace("T", " ")}<br>&rarr; ${a.endIso.replace("T", " ")}
                        ${overdue ? `<div style="color:#B91C1C; font-weight:700;">OVERDUE RETURN</div>` : ""}
                      </td>
                      <td style="padding:10px 12px;">
                        <span class="dl-shift-pill ${a.status === 'Active' ? 'dl-shift-general' : 'dl-shift-off'}">${this._esc(a.status)}</span>
                      </td>
                      <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                        <div style="display:inline-flex; gap:5px;">
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.viewAllocationModal('${a.id}')">View</button>
                          ${a.status === "Active" ? `
                            <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.openRescheduleAllocModal('${a.id}', false)">Reschedule</button>
                            <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.openRescheduleAllocModal('${a.id}', true)">Extend</button>
                            <button type="button" class="btn btn-sm btn-primary" onclick="ResourcesScheduleModule.releaseResource('${a.id}', 'Released')">Release</button>
                            <button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C;" onclick="ResourcesScheduleModule.releaseResource('${a.id}', 'Cancelled')">Cancel</button>
                          ` : ""}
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

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="history"></i> Allocation History</div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:9px 12px;">Time</th>
                  <th style="padding:9px 12px;">Operator</th>
                  <th style="padding:9px 12px;">Resource</th>
                  <th style="padding:9px 12px;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${history.length === 0 ? `
                  <tr><td colspan="4" style="text-align:center; padding:18px; color:var(--text-muted);">No history entries yet.</td></tr>
                ` : history.slice(0, 12).map(h => `
                  <tr style="cursor:default;">
                    <td style="padding:9px 12px; font-size:11.5px; white-space:nowrap;">${new Date(h.time).toLocaleString()}</td>
                    <td style="padding:9px 12px; font-size:11.5px;">${this._esc(h.operator)}</td>
                    <td style="padding:9px 12px; font-weight:600; font-size:12px;">${this._esc(h.resourceName)}</td>
                    <td style="padding:9px 12px; font-size:12px;">${this._esc(h.action)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  /* ========================================================================
     TAB 4 — SCHEDULE COORDINATION (DLEAD-P1-006)
     ======================================================================== */
  _renderScheduleTab() {
    const employees = SharedService.getEmployees().filter(e => e.active);
    const data = SharedService.get();
    const resources = [
      ...data.rooms.map(r => ({ id: r.id, label: `${r.roomNumber} (${r.roomName})` })),
      ...data.equipment.map(e => ({ id: e.id, label: `${e.id} (${e.name})` }))
    ];

    let viewHtml = "";
    if (this._schedView === "staff") viewHtml = this._renderStaffScheduleView();
    else if (this._schedView === "clinic") viewHtml = this._renderClinicScheduleView();
    else if (this._schedView === "calendar") viewHtml = this._renderResourceCalendarView();

    return `
      <div class="portal-card" style="margin-bottom:16px; padding:12px 16px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${this._schedView === 'staff' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setSchedView('staff')">Staff Schedule</button>
            <button type="button" class="btn btn-sm ${this._schedView === 'clinic' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setSchedView('clinic')">Clinic Schedule</button>
            <button type="button" class="btn btn-sm ${this._schedView === 'calendar' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setSchedView('calendar')">Resource Calendar</button>
          </div>

          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-sm ${this._calMode === 'day' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setCalMode('day')">Day</button>
            <button type="button" class="btn btn-sm ${this._calMode === 'week' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setCalMode('week')">Week</button>
            <button type="button" class="btn btn-sm ${this._calMode === 'month' ? 'btn-primary' : 'btn-secondary'}" onclick="ResourcesScheduleModule.setCalMode('month')">Month</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.shiftCalDate(-1)"><i data-lucide="chevron-left"></i></button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.goCalToday()">Today</button>
            <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.shiftCalDate(1)"><i data-lucide="chevron-right"></i></button>
            <input type="date" class="form-control" style="width:140px; height:32px;" value="${this._calDate}" onchange="ResourcesScheduleModule.setCalDate(this.value)">
          </div>
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-subtle);">
          <select class="form-control" style="max-width:240px;" onchange="ResourcesScheduleModule.setSchedFilter('staff', this.value)">
            <option value="All">Filter Staff: All</option>
            ${employees.map(e => `<option value="${e.id}" ${this._schedStaffFilter === e.id ? "selected" : ""}>${this._esc(e.name)}</option>`).join("")}
          </select>
          <select class="form-control" style="max-width:280px;" onchange="ResourcesScheduleModule.setSchedFilter('resource', this.value)">
            <option value="All">Filter Resource: All</option>
            ${resources.map(r => `<option value="${r.id}" ${this._schedResourceFilter === r.id ? "selected" : ""}>${this._esc(r.label)}</option>`).join("")}
          </select>
        </div>
      </div>

      ${viewHtml}
    `;
  },

  _renderStaffScheduleView() {
    const employees = SharedService.getEmployees().filter(e => e.active && (this._schedStaffFilter === "All" || e.id === this._schedStaffFilter));
    const date = this._calDate;

    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="user-check"></i> Published Staff Schedule (${SharedService.formatShortDate(date)})</div>
          <button type="button" class="btn btn-sm btn-secondary" onclick="Navigation.navigateTo('staff-management', { tab: 'duty-roster' })">
            Manage Roster
          </button>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Staff Name</th>
                  <th style="padding:10px 12px;">Designation</th>
                  <th style="padding:10px 12px;">Shift Timing</th>
                  <th style="padding:10px 12px;">Assigned Ward / Area</th>
                  <th style="padding:10px 12px;">Assigned Duties</th>
                  <th style="padding:10px 12px;">Leave / Weekly Off</th>
                </tr>
              </thead>
              <tbody>
                ${employees.map(e => {
                  const cell = SharedService.getRosterCell(e.id, date);
                  const leave = SharedService.isEmployeeOnApprovedLeave(e.id, date);
                  const shiftObj = SharedService.HR_SHIFTS.find(s => s.id === cell.shift) || { timing: "—" };
                  const isOff = cell.shift === "Weekly Off";
                  return `
                    <tr style="cursor:default;">
                      <td style="padding:10px 12px; font-weight:600; color:var(--text-primary);">${this._esc(e.name)}</td>
                      <td style="padding:10px 12px;">${this._esc(e.designation)}</td>
                      <td style="padding:10px 12px;"><strong>${this._esc(cell.shift)}</strong> <span style="font-size:11px; color:var(--text-secondary);">(${this._esc(shiftObj.timing)})</span></td>
                      <td style="padding:10px 12px;">${this._esc(cell.area || e.assignedArea)}</td>
                      <td style="padding:10px 12px;">${this._esc(cell.responsibility || "—")}</td>
                      <td style="padding:10px 12px;">
                        ${leave ? `<span class="dl-shift-pill dl-shift-leave">Approved ${this._esc(leave.leaveType)}</span>` : isOff ? `<span class="dl-shift-pill dl-shift-off">Weekly Off</span>` : `<span style="color:var(--text-muted);">None</span>`}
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

  _renderClinicScheduleView() {
    const clinics = (SharedService.get().clinicSchedules || []).filter(c => {
      if (this._schedStaffFilter !== "All" && c.doctorId !== this._schedStaffFilter && c.supportingStaffId !== this._schedStaffFilter) return false;
      if (this._schedResourceFilter !== "All" && c.roomId !== this._schedResourceFilter && c.requiredEquipmentId !== this._schedResourceFilter) return false;
      return true;
    });

    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="stethoscope"></i> Clinic Schedule</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="ResourcesScheduleModule.openScheduleClinicModal()">+ Schedule Clinic</button>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="cp-table">
              <thead>
                <tr>
                  <th style="padding:10px 12px;">Clinic Name</th>
                  <th style="padding:10px 12px;">Assigned Doctor</th>
                  <th style="padding:10px 12px;">Room</th>
                  <th style="padding:10px 12px;">Date &amp; Timings</th>
                  <th style="padding:10px 12px;">Capacity</th>
                  <th style="padding:10px 12px;">Status</th>
                  <th style="padding:10px 12px; text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${clinics.length === 0 ? `
                  <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No clinics scheduled matching filters.</td></tr>
                ` : clinics.map(c => `
                  <tr style="cursor:default;">
                    <td style="padding:10px 12px;">
                      <div style="font-weight:600; color:var(--text-primary);">${this._esc(c.clinicName)}</div>
                      <div style="font-size:11px; color:var(--text-secondary);">Support: ${this._esc(c.supportingStaffName)}</div>
                    </td>
                    <td style="padding:10px 12px;">${this._esc(c.doctorName)}</td>
                    <td style="padding:10px 12px;">${this._esc(c.roomName)}</td>
                    <td style="padding:10px 12px; white-space:nowrap;">${this._esc(c.date)} &bull; ${this._esc(c.startTime)}–${this._esc(c.endTime)}</td>
                    <td style="padding:10px 12px;">${c.bookedAppointments} / ${c.maxAppointments} (${c.durationMins}m)</td>
                    <td style="padding:10px 12px;">
                      <span class="dl-shift-pill ${c.status === 'Scheduled' ? 'dl-shift-general' : 'dl-shift-off'}">${this._esc(c.status)}</span>
                    </td>
                    <td style="padding:10px 12px; text-align:right; white-space:nowrap;">
                      <div style="display:inline-flex; gap:5px;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.viewClinicDetails('${c.id}')">View</button>
                        ${c.status === "Scheduled" ? `
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.openScheduleClinicModal('${c.id}')">Edit</button>
                          <button type="button" class="btn btn-sm btn-secondary" onclick="ResourcesScheduleModule.openRescheduleClinicPrompt('${c.id}')">Reschedule</button>
                          <button type="button" class="btn btn-sm btn-secondary" style="color:#B91C1C;" onclick="ResourcesScheduleModule.openCancelClinicPrompt('${c.id}')">Cancel</button>
                        ` : ""}
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _renderResourceCalendarView() {
    const data = SharedService.get();
    const date = this._calDate;
    const slots = ["08:00", "10:00", "12:00", "14:00", "16:00"];
    const rooms = data.rooms.filter(r => this._schedResourceFilter === "All" || r.id === this._schedResourceFilter);

    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="calendar"></i> Resource Calendar (${SharedService.formatShortDate(date)})</div>
          <span style="font-size:12px; color:var(--text-secondary);">Click any available slot to allocate</span>
        </div>
        <div class="dl-roster-scroll">
          <table class="dl-roster-table">
            <thead>
              <tr>
                <th class="dl-roster-sticky">Room / Resource</th>
                ${slots.map(s => `<th>${s} – ${String(parseInt(s, 10) + 2).padStart(2, "0")}:00</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${rooms.map(r => `
                <tr>
                  <td class="dl-roster-sticky">
                    <div style="font-weight:600;">${this._esc(r.roomNumber)}</div>
                    <div style="font-size:11px; color:var(--text-secondary);">${this._esc(r.roomName)}</div>
                  </td>
                  ${slots.map(s => {
                    const startIso = `${date}T${s}`;
                    const endHr = String(parseInt(s, 10) + 2).padStart(2, "0") + ":00";
                    const endIso = `${date}T${endHr}`;
                    const isMaint = r.status === "Under Maintenance";
                    const clinic = data.clinicSchedules.find(c => c.status === "Scheduled" && c.roomId === r.id && c.date === date && s < c.endTime && endHr > c.startTime);
                    const alloc = data.allocations.find(a => a.status === "Active" && a.resourceType === "Room" && a.resourceId === r.id && startIso < a.endIso && endIso > a.startIso);

                    if (isMaint) {
                      return `<td><span class="dl-shift-pill dl-shift-leave">Maintenance</span></td>`;
                    }
                    if (clinic) {
                      return `<td><span class="dl-shift-pill dl-shift-morning">${this._esc(clinic.clinicName)}</span></td>`;
                    }
                    if (alloc) {
                      return `<td><span class="dl-shift-pill dl-shift-evening">${this._esc(alloc.assignedTo)}</span></td>`;
                    }
                    return `<td class="dl-roster-cell" onclick="ResourcesScheduleModule.openAllocateModal('Room', '${r.id}', '${startIso}', '${endIso}')"><span class="dl-shift-pill dl-shift-general">Available</span></td>`;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  setSchedView(v) {
    this._schedView = v;
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  setCalMode(m) {
    this._calMode = m;
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  setCalDate(d) {
    if (d) this._calDate = d;
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  goCalToday() {
    this._calDate = SharedService.todayIso();
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  shiftCalDate(dir) {
    const step = this._calMode === "day" ? 1 : this._calMode === "week" ? 7 : 30;
    this._calDate = SharedService.addDays(this._calDate, dir * step);
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  setSchedFilter(type, val) {
    if (type === "staff") this._schedStaffFilter = val;
    if (type === "resource") this._schedResourceFilter = val;
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  jumpToResourceCalendar(resourceId) {
    this._schedView = "calendar";
    this._schedResourceFilter = resourceId;
    Navigation.navigateTo("resources-schedule", { tab: "schedule" });
  },

  /* ========================================================================
     MODALS & ACTIONS
     ======================================================================== */
  viewResourceDetails(type, id) {
    const data = SharedService.get();
    const obj = type === "Room" ? data.rooms.find(r => r.id === id) : data.equipment.find(e => e.id === id);
    if (!obj) return;
    App.openModal(
      `${type} Details`,
      `<div style="font-size:13px; line-height:1.6;">
        ${type === "Room"
          ? `<p><strong>Room:</strong> ${this._esc(obj.roomNumber)} — ${this._esc(obj.roomName)}<br><strong>Type:</strong> ${this._esc(obj.roomType)}<br><strong>Location:</strong> ${this._esc(obj.location)}<br><strong>Status:</strong> ${this._esc(obj.status)}<br><strong>Assigned Staff:</strong> ${this._esc(obj.assignedStaff)}</p>`
          : `<p><strong>Equipment ID:</strong> ${this._esc(obj.id)}<br><strong>Name:</strong> ${this._esc(obj.name)}<br><strong>Category:</strong> ${this._esc(obj.category)}<br><strong>Location:</strong> ${this._esc(obj.location)}<br><strong>Availability:</strong> ${this._esc(obj.availability)}<br><strong>Assigned To:</strong> ${this._esc(obj.assignedTo)}</p>`
        }
        <p style="font-size:11.5px; color:var(--text-muted); margin:0;">Asset master records, procurement, and maintenance approvals are managed outside this portal.</p>
      </div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openAllocateModal(type = "Room", resourceId = "", presetStart = "", presetEnd = "") {
    const data = SharedService.get();
    const employees = SharedService.getEmployees().filter(e => e.active);
    const today = SharedService.todayIso();
    const startVal = presetStart || `${today}T14:00`;
    const endVal = presetEnd || `${today}T16:00`;

    const buildOpts = (t) => {
      const list = t === "Room" ? data.rooms : data.equipment;
      return list.map(item => {
        const st = t === "Room" ? item.status : item.availability;
        const blocked = ["Under Maintenance", "Out of Service", "Cleaning"].includes(st);
        const label = t === "Room" ? `${item.roomNumber} • ${item.roomName} (${st})` : `${item.id} • ${item.name} (${st})`;
        return `<option value="${item.id}" ${item.id === resourceId ? "selected" : ""} ${blocked ? "disabled" : ""}>${this._esc(label)}</option>`;
      }).join("");
    };

    App.openModal(
      "Allocate Resource",
      `
      <div id="allocError"></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group">
          <label>1. Resource Type *</label>
          <select id="alType" class="form-control" onchange="ResourcesScheduleModule.refreshAllocResourceList()">
            <option value="Room" ${type === "Room" ? "selected" : ""}>Room</option>
            <option value="Equipment" ${type === "Equipment" ? "selected" : ""}>Equipment</option>
          </select>
        </div>
        <div class="form-group">
          <label>2. Room / Equipment *</label>
          <select id="alResId" class="form-control">
            ${buildOpts(type)}
          </select>
        </div>
        <div class="form-group">
          <label>3. Assigned Staff or Clinic *</label>
          <select id="alAssignedTo" class="form-control">
            ${employees.map(e => `<option value="${this._esc(e.name)}">${this._esc(e.name)} (${this._esc(e.designation)})</option>`).join("")}
            <option value="Cardiology Morning OPD">Cardiology Morning OPD</option>
          </select>
        </div>
        <div class="form-group">
          <label>Purpose *</label>
          <input type="text" id="alPurpose" class="form-control" placeholder="e.g. Patient Consultation / Monitoring">
        </div>
        <div class="form-group">
          <label>4. Start Date &amp; Time *</label>
          <input type="datetime-local" id="alStart" class="form-control" value="${startVal}">
        </div>
        <div class="form-group">
          <label>End Date &amp; Time *</label>
          <input type="datetime-local" id="alEnd" class="form-control" value="${endVal}">
        </div>
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Notes</label>
          <input type="text" id="alNotes" class="form-control" placeholder="Optional allocation notes">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ResourcesScheduleModule.submitAllocateResource()">Confirm Allocation</button>
      `
    );
  },

  refreshAllocResourceList() {
    const t = document.getElementById("alType")?.value || "Room";
    const sel = document.getElementById("alResId");
    if (!sel) return;
    const data = SharedService.get();
    const list = t === "Room" ? data.rooms : data.equipment;
    sel.innerHTML = list.map(item => {
      const st = t === "Room" ? item.status : item.availability;
      const blocked = ["Under Maintenance", "Out of Service", "Cleaning"].includes(st);
      const label = t === "Room" ? `${item.roomNumber} • ${item.roomName} (${st})` : `${item.id} • ${item.name} (${st})`;
      return `<option value="${item.id}" ${blocked ? "disabled" : ""}>${this._esc(label)}</option>`;
    }).join("");
  },

  submitAllocateResource() {
    const resourceType = document.getElementById("alType")?.value;
    const resourceId = document.getElementById("alResId")?.value;
    const assignedTo = document.getElementById("alAssignedTo")?.value;
    const purpose = (document.getElementById("alPurpose")?.value || "").trim() || "Department Allocation";
    const startIso = document.getElementById("alStart")?.value;
    const endIso = document.getElementById("alEnd")?.value;
    const notes = (document.getElementById("alNotes")?.value || "").trim();

    const res = SharedService.allocateResource({ resourceType, resourceId, assignedTo, purpose, startIso, endIso, notes });
    if (!res.ok) {
      const err = document.getElementById("allocError");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    App.closeModal();
    if (window.MedoraBridge && res && res.allocation) {
      const prof = (window.DataStore && DataStore.getProfile) ? (DataStore.getProfile() || {}) : {};
      const reqId = "PR-DL-" + (res.allocation.id || Date.now().toString(36).toUpperCase());
      const savedReq = window.MedoraBridge.upsert("resourceRequests", {
        id: reqId,
        department: prof.department || "Department",
        requestedBy: prof.name || "Department Lead",
        requestedById: prof.employeeId || prof.id || "",
        itemName: `${resourceType}: ${resourceId}`,
        itemDetails: purpose,
        quantity: 1,
        reason: notes || purpose,
        priority: "Normal",
        status: "Pending Approval",
        approvalHistory: [{ date: new Date().toISOString().slice(0, 10), actor: prof.name || "Department Lead", action: "Submitted", note: purpose }]
      }, "department-lead-portal");
      if (savedReq) {
        window.MedoraBridge.notify({
          title: `New Resource Request: ${reqId}`,
          targetPortal: "procurement-portal",
          recordId: reqId,
          sourcePortal: "department-lead-portal"
        });
      }
    }
    App.showToast("Resource Allocated", "Resource booking confirmed.", "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  releaseResource(allocId, label) {
    SharedService.releaseAllocation(allocId, label);
    App.showToast(`Resource ${label}`, `Allocation marked as ${label}.`, "success");
    this.render(document.getElementById("mainContent"), { tab: this._tab });
    if (window.lucide) lucide.createIcons();
  },

  viewAllocationModal(allocId) {
    const a = (SharedService.get().allocations || []).find(x => x.id === allocId);
    if (!a) return;
    App.openModal(
      `Allocation Details — ${a.id}`,
      `<p style="font-size:13px; line-height:1.6;"><strong>Resource:</strong> ${this._esc(a.resourceName)} (${a.resourceType})<br><strong>Assigned To:</strong> ${this._esc(a.assignedTo)}<br><strong>Purpose:</strong> ${this._esc(a.purpose)}<br><strong>Time:</strong> ${a.startIso.replace("T", " ")} &rarr; ${a.endIso.replace("T", " ")}<br><strong>Status:</strong> ${this._esc(a.status)}<br><strong>Notes:</strong> ${this._esc(a.notes || "—")}</p>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openRescheduleAllocModal(allocId, isExtend) {
    const a = (SharedService.get().allocations || []).find(x => x.id === allocId);
    if (!a) return;
    App.openModal(
      isExtend ? `Extend Allocation — ${a.id}` : `Reschedule Allocation — ${a.id}`,
      `
      <div id="reschedErr"></div>
      <div class="form-group">
        <label>Start Date &amp; Time</label>
        <input type="datetime-local" id="rsStart" class="form-control" value="${a.startIso}" ${isExtend ? "readonly" : ""}>
      </div>
      <div class="form-group">
        <label>New End Date &amp; Time</label>
        <input type="datetime-local" id="rsEnd" class="form-control" value="${a.endIso}">
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ResourcesScheduleModule.submitRescheduleAlloc('${a.id}')">Save</button>
      `
    );
  },

  submitRescheduleAlloc(allocId) {
    const s = document.getElementById("rsStart")?.value;
    const e = document.getElementById("rsEnd")?.value;
    const res = SharedService.extendOrRescheduleAllocation(allocId, s, e);
    if (!res.ok) {
      const err = document.getElementById("reschedErr");
      if (err) err.innerHTML = `<div class="alert-box error"><span>${this._esc(res.message)}</span></div>`;
      return;
    }
    App.closeModal();
    App.showToast("Allocation Updated", "Booking time updated.", "success");
    this.render(document.getElementById("mainContent"), { tab: "allocations" });
    if (window.lucide) lucide.createIcons();
  },

  openReportIssueModal(equipId) {
    App.openModal(
      `Report Equipment Issue — ${equipId}`,
      `<div class="form-group"><label>Issue Description *</label><textarea id="eqIssueText" class="form-control" rows="2" placeholder="Describe fault or safety issue..."></textarea></div>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
       <button type="button" class="btn btn-danger" onclick="ResourcesScheduleModule.submitEquipIssue('${equipId}')">Submit Issue</button>`
    );
  },

  submitEquipIssue(equipId) {
    const txt = document.getElementById("eqIssueText")?.value || "";
    const res = SharedService.reportEquipmentIssue(equipId, txt);
    if (!res.ok) return;
    App.closeModal();
    App.showToast("Issue Reported", "Equipment marked Under Maintenance.", "warning");
    this.render(document.getElementById("mainContent"), { tab: "equipment" });
    if (window.lucide) lucide.createIcons();
  },

  viewAllocationHistoryModal(equipId) {
    const hist = (SharedService.get().allocationHistory || []).filter(h => h.resourceName.includes(equipId));
    App.openModal(
      `Allocation History — ${equipId}`,
      hist.length === 0
        ? `<p style="font-size:13px; color:var(--text-muted);">No recorded history for ${equipId}.</p>`
        : `<ul style="padding-left:16px; font-size:12.5px;">${hist.map(h => `<li><strong>${new Date(h.time).toLocaleString()}</strong>: ${this._esc(h.action)} (${this._esc(h.operator)})</li>`).join("")}</ul>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openScheduleClinicModal(clinicId = "") {
    const data = SharedService.get();
    const existing = clinicId ? data.clinicSchedules.find(c => c.id === clinicId) : null;
    const doctors = SharedService.getEmployees().filter(e => e.active && e.designation.toLowerCase().includes("cardiologist"));
    const supportStaff = SharedService.getEmployees().filter(e => e.active && !e.designation.toLowerCase().includes("cardiologist"));
    const today = SharedService.todayIso();

    App.openModal(
      existing ? `Edit Clinic — ${existing.clinicName}` : "Schedule Clinic",
      `
      <div id="clinicErr"></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
        <div class="form-group" style="grid-column:1 / -1;">
          <label>Clinic Name *</label>
          <input type="text" id="clName" class="form-control" value="${this._esc(existing ? existing.clinicName : "")}" placeholder="e.g. Cardiology Afternoon OPD">
        </div>
        <div class="form-group">
          <label>Assigned Doctor *</label>
          <select id="clDoc" class="form-control">
            ${doctors.map(d => `<option value="${d.id}" ${existing && existing.doctorId === d.id ? "selected" : ""}>${this._esc(d.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Supporting Staff</label>
          <select id="clSup" class="form-control">
            <option value="">None</option>
            ${supportStaff.map(s => `<option value="${s.id}" ${existing && existing.supportingStaffId === s.id ? "selected" : ""}>${this._esc(s.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Room *</label>
          <select id="clRoom" class="form-control">
            ${data.rooms.map(r => `<option value="${r.id}" ${existing && existing.roomId === r.id ? "selected" : ""}>${this._esc(r.roomNumber)} • ${this._esc(r.roomName)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Required Equipment</label>
          <select id="clEquip" class="form-control">
            <option value="">None</option>
            ${data.equipment.map(e => `<option value="${e.id}" ${existing && existing.requiredEquipmentId === e.id ? "selected" : ""}>${this._esc(e.name)}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Date *</label>
          <input type="date" id="clDate" class="form-control" value="${existing ? existing.date : today}">
        </div>
        <div class="form-group">
          <label>Appointment Duration (mins) *</label>
          <input type="number" id="clDur" class="form-control" value="${existing ? existing.durationMins : 20}">
        </div>
        <div class="form-group">
          <label>Start Time *</label>
          <input type="time" id="clStart" class="form-control" value="${existing ? existing.startTime : "09:00"}">
        </div>
        <div class="form-group">
          <label>End Time *</label>
          <input type="time" id="clEnd" class="form-control" value="${existing ? existing.endTime : "12:00"}">
        </div>
        <div class="form-group">
          <label>Maximum Appointments *</label>
          <input type="number" id="clMax" class="form-control" value="${existing ? existing.maxAppointments : 10}">
        </div>
        <div class="form-group">
          <label>Notes</label>
          <input type="text" id="clNotes" class="form-control" value="${this._esc(existing ? existing.notes : "")}">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="ResourcesScheduleModule.submitScheduleClinic('${existing ? existing.id : ""}')">Confirm Schedule</button>
      `
    );
  },

  submitScheduleClinic(editId = "") {
    const res = SharedService.scheduleClinic({
      id: editId || undefined,
      clinicName: (document.getElementById("clName")?.value || "").trim() || "Department Clinic",
      doctorId: document.getElementById("clDoc")?.value,
      supportingStaffId: document.getElementById("clSup")?.value,
      roomId: document.getElementById("clRoom")?.value,
      requiredEquipmentId: document.getElementById("clEquip")?.value,
      date: document.getElementById("clDate")?.value,
      startTime: document.getElementById("clStart")?.value,
      endTime: document.getElementById("clEnd")?.value,
      durationMins: document.getElementById("clDur")?.value,
      maxAppointments: document.getElementById("clMax")?.value,
      notes: (document.getElementById("clNotes")?.value || "").trim()
    });

    if (!res.ok) {
      const err = document.getElementById("clinicErr");
      if (err) {
        err.innerHTML = `<div class="alert-box error"><i data-lucide="alert-circle"></i><span>${this._esc(res.message)}</span></div>`;
        if (window.lucide) lucide.createIcons();
      }
      return;
    }

    App.closeModal();
    App.showToast("Clinic Scheduled", "Clinic schedule saved and synchronized.", "success");
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  viewClinicDetails(clinicId) {
    const c = (SharedService.get().clinicSchedules || []).find(x => x.id === clinicId);
    if (!c) return;
    App.openModal(
      `Clinic Schedule — ${c.clinicName}`,
      `<p style="font-size:13px; line-height:1.6;"><strong>Doctor:</strong> ${this._esc(c.doctorName)}<br><strong>Supporting Staff:</strong> ${this._esc(c.supportingStaffName)}<br><strong>Room:</strong> ${this._esc(c.roomName)}<br><strong>Date &amp; Time:</strong> ${c.date} (${c.startTime} – ${c.endTime})<br><strong>Booked / Max Appointments:</strong> ${c.bookedAppointments} / ${c.maxAppointments}<br><strong>Equipment:</strong> ${this._esc(c.requiredEquipmentName)}<br><strong>Notes:</strong> ${this._esc(c.notes || "—")}</p>`,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  openRescheduleClinicPrompt(clinicId) {
    const c = (SharedService.get().clinicSchedules || []).find(x => x.id === clinicId);
    if (!c) return;
    App.openModal(
      `Reschedule Clinic — ${c.clinicName}`,
      `
      <div class="alert-box warning">
        <i data-lucide="alert-triangle"></i>
        <span><strong>${c.bookedAppointments} booked appointment(s)</strong> will be affected. Reception coordination is required before rescheduling.</span>
      </div>
      <label class="checkbox-label">
        <input type="checkbox" id="clRecCoordCheck">
        <span>I have coordinated this change with Reception</span>
      </label>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Back</button>
       <button type="button" class="btn btn-primary" onclick="if(document.getElementById('clRecCoordCheck').checked){ App.closeModal(); ResourcesScheduleModule.openScheduleClinicModal('${c.id}'); } else { App.showToast('Coordination Required', 'Confirm Reception coordination first.', 'error'); }">Proceed to Reschedule</button>`
    );
    if (window.lucide) lucide.createIcons();
  },

  openCancelClinicPrompt(clinicId) {
    const c = (SharedService.get().clinicSchedules || []).find(x => x.id === clinicId);
    if (!c) return;
    App.openModal(
      `Cancel Clinic — ${c.clinicName}`,
      `
      <div class="alert-box warning">
        <i data-lucide="alert-triangle"></i>
        <span><strong>${c.bookedAppointments} booked appointment(s)</strong> are currently scheduled. Confirm Reception coordination before cancelling.</span>
      </div>
      <label class="checkbox-label">
        <input type="checkbox" id="clCancelCoordCheck">
        <span>Confirmed with Reception to notify affected patients</span>
      </label>
      `,
      `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Keep Schedule</button>
       <button type="button" class="btn btn-danger" onclick="ResourcesScheduleModule.confirmCancelClinic('${c.id}')">Cancel Clinic</button>`
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmCancelClinic(clinicId) {
    const ok = Boolean(document.getElementById("clCancelCoordCheck")?.checked);
    const res = SharedService.cancelClinicSchedule(clinicId, ok);
    if (!res.ok) {
      App.showToast("Coordination Required", res.message, "error");
      return;
    }
    App.closeModal();
    App.showToast("Clinic Cancelled", "Clinic schedule cancelled.", "info");
    this.render(document.getElementById("mainContent"), { tab: "schedule" });
    if (window.lucide) lucide.createIcons();
  },

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
};

window.ResourcesScheduleModule = ResourcesScheduleModule;
