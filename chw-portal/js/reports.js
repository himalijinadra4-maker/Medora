/**
 * REPORTS.JS — MODULES 17, 18 & 19:
 * - Activity Reports (Daily / Weekly / Monthly)
 * - Referral Reports (CHW-P1-018)
 * - Vaccination Reports (CHW-P1-019)
 * No KPI cards, charts, or graphs. Dynamic non-duplicated counts from live store.
 */

const Reports = {
  _tab: "activity", // activity | referrals | vaccinations
  _mode: "daily",   // daily | weekly | monthly
  _filters: { date: "", area: "", activityType: "", visitStatus: "", search: "" },
  _refFilters: { from: "", to: "", type: "", facility: "", priority: "", status: "", area: "", quick: "all" },
  _vacFilters: { from: "", to: "", vaccine: "", dose: "", status: "", area: "", quick: "all" },

  render(container, tabOrMode = "") {
    if (!container) return;
    if (["daily", "weekly", "monthly"].includes(tabOrMode)) {
      this._tab = "activity";
      this._mode = tabOrMode;
    } else if (["activity", "referrals", "vaccinations"].includes(tabOrMode)) {
      this._tab = tabOrMode;
    }
    if (!this._filters.date) this._filters.date = DataStore.todayISO();

    const prof = DataStore.getProfile();
    const esc = DataStore.escapeHtml;
    const offline = DataStore.isEffectivelyOffline();

    let bodyHtml = "";
    if (this._tab === "activity") bodyHtml = this._renderActivityTab();
    else if (this._tab === "referrals") bodyHtml = this._renderReferralTab();
    else bodyHtml = this._renderVaccinationTab();

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Reports</h1>
            <p class="body-text">${esc(prof.name)} (${esc(prof.id)}) &bull; ${esc(prof.facility)} &bull; Last synced: ${esc(DataStore.formatDateTime(DataStore.getSyncState().lastSyncedAt))}</p>
          </div>
          <div class="chw-visit-actions">
            <button type="button" class="btn btn-secondary" onclick="Reports.exportCsv()">Export Excel</button>
            <button type="button" class="btn btn-secondary" onclick="Reports.printReport('PDF')">Download PDF</button>
            <button type="button" class="btn btn-primary" onclick="Reports.printReport('Print')">Print Report</button>
          </div>
        </div>

        ${offline ? `<div class="alert-box warning" style="margin-bottom:12px;"><i data-lucide="wifi-off"></i><span><strong>Offline Data Warning:</strong> Reports are generated from saved local records and may be outdated.</span></div>` : ""}

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'activity' ? 'active' : ''}" onclick="Reports.switchTab('activity')">Activity Reports</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'referrals' ? 'active' : ''}" onclick="Reports.switchTab('referrals')">Referral Reports</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'vaccinations' ? 'active' : ''}" onclick="Reports.switchTab('vaccinations')">Vaccination Reports</button>
        </div>

        ${bodyHtml}
      </div>
    `;

    this._bindEvents(container);
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    window.location.hash = `#reports/${tab}`;
  },

  switchMode(mode) {
    this._tab = "activity";
    this._mode = mode;
    this.render(document.getElementById("mainContent"), "activity");
  },

  // --------------------------------------------------------------------------
  // 1. ACTIVITY REPORTS (Daily / Weekly / Monthly)
  // --------------------------------------------------------------------------
  _renderActivityTab() {
    const areas = DataStore.getUniqueAreas();
    const f = this._filters;
    const esc = DataStore.escapeHtml;
    const data = DataStore.getReportData({
      mode: this._mode,
      dateValue: f.date,
      area: f.area,
      activityType: f.activityType,
      visitStatus: f.visitStatus
    });
    const filteredRows = f.search
      ? data.rows.filter(r => `${r.subject} ${r.activityType} ${r.remarks} ${r.status} ${r.id}`.toLowerCase().includes(f.search.toLowerCase()))
      : data.rows;
    const s = data.summary;
    const summaryRows = [
      ["Total assigned visits", s.totalAssignedVisits, "Completed visits", s.completedVisits],
      ["Missed visits", s.missedVisits, "Rescheduled visits", s.rescheduledVisits],
      ["Pending visits", s.pendingVisits, "Households registered", s.householdsRegistered],
      ["Patients registered", s.patientsRegistered, "Vitals recorded", s.vitalsRecorded],
      ["Health screenings completed", s.screeningsCompleted, "Vaccinations recorded", s.vaccinationsRecorded],
      ["Care program activities completed", s.careActivitiesCompleted, "Referrals created", s.referralsCreated],
      ["Alerts escalated", s.alertsEscalated, "Tasks completed / Pending", `${s.tasksCompleted} / ${s.pendingTasks}`]
    ];

    let breakdownHtml = "";
    if (this._mode === "weekly") {
      const totals = data.dayBreakdown.reduce((a, r) => ({
        assigned: a.assigned + r.assigned, completed: a.completed + r.completed, missed: a.missed + r.missed,
        screenings: a.screenings + r.screenings, referrals: a.referrals + r.referrals, tasksDone: a.tasksDone + r.tasksDone
      }), { assigned: 0, completed: 0, missed: 0, screenings: 0, referrals: 0, tasksDone: 0 });
      breakdownHtml = `
        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Weekly Day-wise Breakdown</h2>
          <div class="chw-table-wrap"><table class="chw-table">
            <thead><tr><th>Date</th><th>Assigned</th><th>Completed</th><th>Missed</th><th>Screenings</th><th>Referrals</th><th>Completed Tasks</th></tr></thead>
            <tbody>
              ${data.dayBreakdown.map(d => `<tr><td>${d.label}</td><td>${d.assigned}</td><td>${d.completed}</td><td>${d.missed}</td><td>${d.screenings}</td><td>${d.referrals}</td><td>${d.tasksDone}</td></tr>`).join("")}
              <tr style="font-weight:700; background:var(--table-header);"><td>Weekly Total</td><td>${totals.assigned}</td><td>${totals.completed}</td><td>${totals.missed}</td><td>${totals.screenings}</td><td>${totals.referrals}</td><td>${totals.tasksDone}</td></tr>
            </tbody>
          </table></div>
        </div>
      `;
    } else if (this._mode === "monthly") {
      const totals = data.weekBreakdown.reduce((a, r) => ({
        visits: a.visits + r.visits, households: a.households + r.households, patients: a.patients + r.patients,
        vaccinations: a.vaccinations + r.vaccinations, referrals: a.referrals + r.referrals, tasksDone: a.tasksDone + r.tasksDone
      }), { visits: 0, households: 0, patients: 0, vaccinations: 0, referrals: 0, tasksDone: 0 });
      breakdownHtml = `
        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Monthly Week-wise Breakdown</h2>
          <div class="chw-table-wrap"><table class="chw-table">
            <thead><tr><th>Week</th><th>Visits</th><th>Households</th><th>Patients</th><th>Vaccinations</th><th>Referrals</th><th>Completed Tasks</th></tr></thead>
            <tbody>
              ${data.weekBreakdown.map(w => `<tr><td>${w.label}</td><td>${w.visits}</td><td>${w.households}</td><td>${w.patients}</td><td>${w.vaccinations}</td><td>${w.referrals}</td><td>${w.tasksDone}</td></tr>`).join("")}
              <tr style="font-weight:700; background:var(--table-header);"><td>Monthly Total</td><td>${totals.visits}</td><td>${totals.households}</td><td>${totals.patients}</td><td>${totals.vaccinations}</td><td>${totals.referrals}</td><td>${totals.tasksDone}</td></tr>
            </tbody>
          </table></div>
        </div>
      `;
    }

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${["daily", "weekly", "monthly"].map(m => `<button type="button" class="btn ${this._mode === m ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 12px; font-size:12px; text-transform:capitalize;" onclick="Reports.switchMode('${m}')">${m}</button>`).join("")}
      </div>
      <div class="chw-filter-bar five">
        <input type="${this._mode === 'monthly' ? 'month' : 'date'}" id="repDate" value="${this._mode === 'monthly' ? esc(f.date.slice(0, 7)) : esc(f.date)}">
        <select id="repArea"><option value="">All Areas</option>${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
        <select id="repActType"><option value="">All Activity Types</option>${["Home Visit", "Household Registration", "Patient Registration", "Vitals", "Screening", "Vaccination", "Referral", "Task"].map(t => `<option value="${t}" ${f.activityType === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="repVisitStatus"><option value="">All Visit Statuses</option>${["Scheduled", "In Progress", "Completed", "Missed", "Rescheduled", "Cancelled"].map(st => `<option value="${st}" ${f.visitStatus === st ? "selected" : ""}>${st}</option>`).join("")}</select>
        <div style="display:flex; gap:6px;"><button type="button" class="btn btn-primary" style="flex:1;" id="repApplyBtn">Apply</button><button type="button" class="btn btn-secondary" id="repResetBtn">Reset</button></div>
      </div>
      <div class="chw-settings-panel" style="margin-bottom:14px;">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Activity Summary (${esc(this._mode.toUpperCase())})</h2>
        <div class="chw-table-wrap"><table class="chw-table"><tbody>
          ${summaryRows.map(([k1, v1, k2, v2]) => `<tr><td style="color:var(--text-secondary);">${k1}</td><td><strong>${v1}</strong></td><td style="color:var(--text-secondary);">${k2}</td><td><strong>${v2}</strong></td></tr>`).join("")}
        </tbody></table></div>
      </div>
      ${breakdownHtml}
      <div class="chw-settings-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
          <h2 style="font-size:15px; font-weight:700;">Detailed Activity Report (${filteredRows.length})</h2>
          <input type="text" id="repSearch" class="chw-input no-icon" style="width:240px; max-width:100%; height:36px;" placeholder="Search activities..." value="${esc(f.search)}">
        </div>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Date &amp; Time</th><th>Patient / Household</th><th>Activity</th><th>Area</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead>
          <tbody>
            ${filteredRows.length ? filteredRows.map(r => `
              <tr>
                <td>${esc(r.dateTime)}</td><td>${esc(r.subject)}</td><td>${esc(r.activityType)}</td><td>${esc(r.area)}</td>
                <td><span class="chw-pill ${r.syncStatus === 'Pending Sync' ? 'warning' : 'neutral'}">${esc(r.status)}</span></td>
                <td>${esc(r.remarks)}</td>
                <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='${esc(r.link)}'">View</button></td>
              </tr>
            `).join("") : `<tr><td colspan="7"><div class="chw-empty-state"><strong>No activities found</strong></div></td></tr>`}
          </tbody>
        </table></div>
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // 2. REFERRAL REPORTS (CHW-P1-018)
  // --------------------------------------------------------------------------
  _renderReferralTab() {
    const f = this._refFilters;
    const areas = DataStore.getUniqueAreas();
    const esc = DataStore.escapeHtml;
    const data = DataStore.getReferralReportData(f);
    const s = data.summary;

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${[["all", "All"], ["pending", "Pending"], ["completed", "Completed"], ["rejected", "Rejected"], ["overdue", "Overdue"]].map(([id, lbl]) =>
          `<button type="button" class="btn ${f.quick === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="Reports.setRefQuick('${id}')">${lbl}</button>`
        ).join("")}
      </div>
      <div class="chw-filter-bar five">
        <input type="date" id="rrFrom" value="${esc(f.from)}" aria-label="From date">
        <input type="date" id="rrTo" value="${esc(f.to)}" aria-label="To date">
        <select id="rrType"><option value="">All Types</option>${["Doctor", "Hospital", "Laboratory", "Specialist"].map(t => `<option value="${t}" ${f.type === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="rrPrio"><option value="">All Priorities</option>${["Routine", "Urgent", "Emergency"].map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        <select id="rrArea"><option value="">All Areas</option>${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
      </div>
      <div class="chw-settings-panel" style="margin-bottom:14px;">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Referral Summary (Drafts Excluded)</h2>
        <div class="chw-table-wrap"><table class="chw-table"><tbody>
          <tr><td style="color:var(--text-secondary);">Total submitted referrals</td><td><strong>${s.totalSubmitted}</strong></td><td style="color:var(--text-secondary);">Pending referrals</td><td><strong>${s.pending}</strong></td></tr>
          <tr><td style="color:var(--text-secondary);">Accepted referrals</td><td><strong>${s.accepted}</strong></td><td style="color:var(--text-secondary);">Completed referrals</td><td><strong>${s.completed}</strong></td></tr>
          <tr><td style="color:var(--text-secondary);">Rejected referrals</td><td><strong>${s.rejected}</strong></td><td style="color:var(--text-secondary);">Overdue / Follow-ups required</td><td><strong>${s.overdue} / ${s.followUpsRequired}</strong></td></tr>
        </tbody></table></div>
      </div>
      <div class="chw-settings-panel">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Detailed Referral Table (${data.rows.length})</h2>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Referral ID</th><th>Patient</th><th>Date</th><th>Referred To</th><th>Reason</th><th>Priority</th><th>Status</th><th>Outcome</th><th>Action</th></tr></thead>
          <tbody>
            ${data.rows.length ? data.rows.map(r => `
              <tr>
                <td class="font-mono" style="font-size:12px;">${esc(r.id)}</td>
                <td><strong>${esc(r.patientName)}</strong></td>
                <td>${esc(r.referralDate || "—")}</td>
                <td>${esc(r.destination || r.facility)}</td>
                <td>${esc(r.reason)}</td>
                <td>${esc(r.priority || "Routine")}</td>
                <td><span class="chw-pill neutral">${esc(r.status)}</span></td>
                <td>${esc(r.outcome || "Pending")}</td>
                <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='#referrals/view/${esc(r.id)}'">View Details</button></td>
              </tr>
            `).join("") : `<tr><td colspan="9"><div class="chw-empty-state"><strong>No referrals match filters</strong></div></td></tr>`}
          </tbody>
        </table></div>
      </div>
    `;
  },

  setRefQuick(q) {
    this._refFilters.quick = q;
    this.render(document.getElementById("mainContent"), "referrals");
  },

  // --------------------------------------------------------------------------
  // 3. VACCINATION REPORTS (CHW-P1-019)
  // --------------------------------------------------------------------------
  _renderVaccinationTab() {
    const f = this._vacFilters;
    const areas = DataStore.getUniqueAreas();
    const vaccines = Array.from(new Set(DataStore.getVaccinations().map(v => v.vaccineName))).sort();
    const esc = DataStore.escapeHtml;
    const data = DataStore.getVaccinationReportData(f);
    const s = data.summary;

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${[["all", "All"], ["completed", "Completed"], ["upcoming", "Upcoming"], ["today", "Due Today"], ["overdue", "Overdue"], ["missed", "Missed"]].map(([id, lbl]) =>
          `<button type="button" class="btn ${f.quick === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="Reports.setVacQuick('${id}')">${lbl}</button>`
        ).join("")}
      </div>
      <div class="chw-filter-bar five">
        <input type="date" id="vrFrom" value="${esc(f.from)}" aria-label="From date">
        <input type="date" id="vrTo" value="${esc(f.to)}" aria-label="To date">
        <select id="vrVac"><option value="">All Vaccines</option>${vaccines.map(v => `<option value="${esc(v)}" ${f.vaccine === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>
        <select id="vrStatus"><option value="">All Statuses</option>${["Completed", "Due Today", "Overdue", "Upcoming"].map(st => `<option value="${st}" ${f.status === st ? "selected" : ""}>${st}</option>`).join("")}</select>
        <select id="vrArea"><option value="">All Areas</option>${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
      </div>
      <div class="chw-settings-panel" style="margin-bottom:14px;">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Vaccination Summary (Dose vs. Patient Counts)</h2>
        <div class="chw-table-wrap"><table class="chw-table"><tbody>
          <tr><td style="color:var(--text-secondary);">Vaccinations recorded (doses)</td><td><strong>${s.dosesRecorded}</strong></td><td style="color:var(--text-secondary);">Verified doses completed</td><td><strong>${s.verifiedCompleted}</strong></td></tr>
          <tr><td style="color:var(--text-secondary);">Upcoming doses</td><td><strong>${s.upcomingDoses}</strong></td><td style="color:var(--text-secondary);">Due today (doses)</td><td><strong>${s.dueToday}</strong></td></tr>
          <tr><td style="color:var(--text-secondary);">Overdue doses</td><td><strong>${s.overdueDoses}</strong></td><td style="color:var(--text-secondary);">Missed appointments</td><td><strong>${s.missedAppointments}</strong></td></tr>
          <tr><td style="color:var(--text-secondary);">Patients requiring follow-up (unique patients)</td><td><strong>${s.patientsNeedingFollowUp}</strong></td><td></td><td></td></tr>
        </tbody></table></div>
      </div>
      <div class="chw-settings-panel" style="margin-bottom:14px;">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Vaccine-wise Performance</h2>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Vaccine Name</th><th>Scheduled Doses</th><th>Completed Doses</th><th>Pending Doses</th><th>Overdue Doses</th><th>Completion %</th></tr></thead>
          <tbody>
            ${data.performance.length ? data.performance.map(p => `
              <tr><td><strong>${esc(p.vaccine)}</strong></td><td>${p.scheduled}</td><td>${p.completed}</td><td>${p.pending}</td><td>${p.overdue}</td><td><strong>${p.pct}%</strong></td></tr>
            `).join("") : `<tr><td colspan="6"><div class="chw-empty-state"><strong>No performance data</strong></div></td></tr>`}
          </tbody>
        </table></div>
      </div>
      <div class="chw-settings-panel">
        <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Vaccination Details (${data.rows.length})</h2>
        <div class="chw-table-wrap"><table class="chw-table">
          <thead><tr><th>Patient</th><th>Medora ID</th><th>Age</th><th>Vaccine</th><th>Dose</th><th>Last Date</th><th>Next Due</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${data.rows.length ? data.rows.map(v => `
              <tr>
                <td><strong>${esc(v.patientName)}</strong></td><td class="font-mono" style="font-size:12px;">${esc(v.patientId)}</td>
                <td>${esc(v.ageLabel || "—")}</td><td>${esc(v.vaccineName)}</td><td>${esc(v.doseNumber)}</td>
                <td>${esc(v.receivedDate || "—")}</td><td>${esc(v.dueDate || "—")}</td><td>${esc(v.status)}</td>
                <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='#care-programs/vaccinations'">Open</button></td>
              </tr>
            `).join("") : `<tr><td colspan="9"><div class="chw-empty-state"><strong>No vaccinations found</strong></div></td></tr>`}
          </tbody>
        </table></div>
      </div>
    `;
  },

  setVacQuick(q) {
    this._vacFilters.quick = q;
    this.render(document.getElementById("mainContent"), "vaccinations");
  },

  _bindEvents(container) {
    document.getElementById("repApplyBtn")?.addEventListener("click", () => {
      const dv = document.getElementById("repDate")?.value || DataStore.todayISO();
      this._filters.date = this._mode === "monthly" && dv.length === 7 ? `${dv}-01` : dv;
      this._filters.area = document.getElementById("repArea")?.value || "";
      this._filters.activityType = document.getElementById("repActType")?.value || "";
      this._filters.visitStatus = document.getElementById("repVisitStatus")?.value || "";
      this.render(container, "activity");
    });
    document.getElementById("repResetBtn")?.addEventListener("click", () => {
      this._filters = { date: DataStore.todayISO(), area: "", activityType: "", visitStatus: "", search: "" };
      this.render(container, "activity");
    });
    document.getElementById("repSearch")?.addEventListener("input", (e) => { this._filters.search = e.target.value; this.render(container, "activity"); });

    ["rrFrom", "rrTo", "rrType", "rrPrio", "rrArea"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", () => {
        this._refFilters.from = document.getElementById("rrFrom")?.value || "";
        this._refFilters.to = document.getElementById("rrTo")?.value || "";
        this._refFilters.type = document.getElementById("rrType")?.value || "";
        this._refFilters.priority = document.getElementById("rrPrio")?.value || "";
        this._refFilters.area = document.getElementById("rrArea")?.value || "";
        this.render(container, "referrals");
      });
    });

    ["vrFrom", "vrTo", "vrVac", "vrStatus", "vrArea"].forEach(id => {
      document.getElementById(id)?.addEventListener("change", () => {
        this._vacFilters.from = document.getElementById("vrFrom")?.value || "";
        this._vacFilters.to = document.getElementById("vrTo")?.value || "";
        this._vacFilters.vaccine = document.getElementById("vrVac")?.value || "";
        this._vacFilters.status = document.getElementById("vrStatus")?.value || "";
        this._vacFilters.area = document.getElementById("vrArea")?.value || "";
        this.render(container, "vaccinations");
      });
    });
  },

  printReport(kind) {
    DataStore.logReportExport(`${kind} (${this._tab})`, `${this._tab} — ${this._filters.date}`);
    window.print();
  },

  exportCsv() {
    const prof = DataStore.getProfile();
    const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const lines = [
      q("Medora Hospital — Community Health Worker Report"),
      [q(`CHW: ${prof.name} (${prof.id})`), q(`Report: ${this._tab}`), q(`Generated: ${new Date().toLocaleString()}`)].join(","),
      ""
    ];
    if (this._tab === "referrals") {
      lines.push(["Referral ID", "Patient", "Date", "Referred To", "Reason", "Priority", "Status", "Outcome"].map(q).join(","));
      DataStore.getReferralReportData(this._refFilters).rows.forEach(r =>
        lines.push([r.id, r.patientName, r.referralDate, r.destination || r.facility, r.reason, r.priority, r.status, r.outcome].map(q).join(","))
      );
    } else if (this._tab === "vaccinations") {
      lines.push(["Patient", "Medora ID", "Age", "Vaccine", "Dose", "Received", "Due", "Status"].map(q).join(","));
      DataStore.getVaccinationReportData(this._vacFilters).rows.forEach(v =>
        lines.push([v.patientName, v.patientId, v.ageLabel, v.vaccineName, v.doseNumber, v.receivedDate, v.dueDate, v.status].map(q).join(","))
      );
    } else {
      lines.push(["Date & Time", "Subject", "Activity", "Area", "Status", "Sync", "Remarks"].map(q).join(","));
      DataStore.getReportData({ mode: this._mode, dateValue: this._filters.date, area: this._filters.area, activityType: this._filters.activityType, visitStatus: this._filters.visitStatus }).rows.forEach(r =>
        lines.push([r.dateTime, r.subject, r.activityType, r.area, r.status, r.syncStatus, r.remarks].map(q).join(","))
      );
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medora-chw-${this._tab}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    DataStore.logReportExport(`Excel/CSV (${this._tab})`, this._filters.date);
    App.showToast("Exported", "Excel-compatible CSV downloaded.", "success");
  }
};

window.Reports = Reports;
