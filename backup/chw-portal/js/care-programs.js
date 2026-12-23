/**
 * CARE-PROGRAMS.JS — MODULE 10 (VACCINATION TRACKING) & MODULE 11 (CARE PROGRAM FOLLOW-UP)
 * Task IDs: CHW-P1-010 & CHW-P1-011
 *
 * Internal tabs: Assigned Programs | Vaccinations | Follow-ups | History
 * CHWs cannot independently create care programs, alter treatment/meds, enroll/discharge,
 * close programs, or administer vaccines unless explicitly authorized.
 */

const CarePrograms = {
  _tab: "programs", // programs | vaccinations | followups | history
  _vacFilter: "all", // all | upcoming | today | overdue | completed
  _vacSearch: "",
  _vacVaccine: "",
  _vacDate: "",
  _progFilter: "all", // all | today | overdue | active | completed
  _progType: "",
  _fuFilter: "today", // today | upcoming | overdue | completed

  _statusPill(status) {
    if (status === "Completed" || status === "Active") return "success";
    if (status === "Overdue" || status === "Unable to Complete") return "danger";
    if (status === "Due Today" || status === "Today" || status === "Pending" || status === "Draft") return "warning";
    return "neutral";
  },

  render(container, tab = "programs", programId = "") {
    if (!container) return;
    if (tab === "program" && programId) {
      this.renderProgramDetails(container, programId);
      return;
    }
    if (["programs", "vaccinations", "followups", "history"].includes(tab)) {
      this._tab = tab;
    }

    let bodyHtml = "";
    if (this._tab === "programs") bodyHtml = this._renderProgramsTab();
    else if (this._tab === "vaccinations") bodyHtml = this._renderVaccinationsTab();
    else if (this._tab === "followups") bodyHtml = this._renderFollowUpsTab();
    else bodyHtml = this._renderHistoryTab();

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Care Programs</h1>
            <p class="body-text">Assigned care programs, vaccination records, and follow-ups.</p>
          </div>
          <span class="chw-demo-tag">Simulated Data</span>
        </div>

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'programs' ? 'active' : ''}" onclick="CarePrograms.switchTab('programs')">Assigned Programs</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'vaccinations' ? 'active' : ''}" onclick="CarePrograms.switchTab('vaccinations')">Vaccinations</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'followups' ? 'active' : ''}" onclick="CarePrograms.switchTab('followups')">Follow-ups</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'history' ? 'active' : ''}" onclick="CarePrograms.switchTab('history')">History</button>
        </div>

        ${bodyHtml}
      </div>
    `;

    this._bindTabEvents(container);
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    window.location.hash = `#care-programs/${tab}`;
  },

  // --------------------------------------------------------------------------
  // 1. ASSIGNED CARE PROGRAMS (CHW-P1-011)
  // --------------------------------------------------------------------------
  _renderProgramsTab() {
    const today = DataStore.todayISO();
    const all = DataStore.getCarePrograms();
    const types = Array.from(new Set(all.map(p => p.programName))).sort();
    const esc = DataStore.escapeHtml;

    const list = all.filter(p => {
      if (this._progType && p.programName !== this._progType) return false;
      if (this._progFilter === "today") return p.nextFollowUp === today;
      if (this._progFilter === "overdue") return p.nextFollowUp < today && p.status !== "Completed";
      if (this._progFilter === "active") return p.status === "Active";
      if (this._progFilter === "completed") return p.status === "Completed";
      return true;
    });

    const rows = list.length
      ? list.map(p => `
          <tr>
            <td><strong>${esc(p.patientName)}</strong></td>
            <td class="font-mono" style="font-size:12px;">${esc(p.patientId)}</td>
            <td>${esc(p.programName)}</td>
            <td>${esc(p.assignedBy)}</td>
            <td>${esc(p.enrollmentDate)}</td>
            <td>${esc(p.nextFollowUp)}</td>
            <td><span class="chw-pill ${this._statusPill(p.status)}">${esc(p.status)}</span></td>
            <td><button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#care-programs/program/${esc(p.id)}'">View Details</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="8"><div class="chw-empty-state"><strong>No assigned care programs match your filter</strong></div></td></tr>`;

    return `
      <div class="chw-filter-bar" style="grid-template-columns: 1fr 1fr;">
        <select id="cpTypeFilter">
          <option value="">All Program Types</option>
          ${types.map(t => `<option value="${esc(t)}" ${this._progType === t ? "selected" : ""}>${esc(t)}</option>`).join("")}
        </select>
        <select id="cpStatusFilter">
          <option value="all" ${this._progFilter === "all" ? "selected" : ""}>All Statuses</option>
          <option value="today" ${this._progFilter === "today" ? "selected" : ""}>Due Today</option>
          <option value="overdue" ${this._progFilter === "overdue" ? "selected" : ""}>Overdue</option>
          <option value="active" ${this._progFilter === "active" ? "selected" : ""}>Active</option>
          <option value="completed" ${this._progFilter === "completed" ? "selected" : ""}>Completed</option>
        </select>
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead>
            <tr>
              <th>Patient Name</th><th>Medora ID</th><th>Program Name</th><th>Assigned By</th><th>Start Date</th><th>Next Follow-up</th><th>Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">
        ${list.map(p => `
          <div class="chw-hh-card">
            <div class="chw-hh-card-head">
              <div><strong>${esc(p.patientName)}</strong><div class="secondary-info">${esc(p.programName)}</div></div>
              <span class="chw-pill ${this._statusPill(p.status)}">${esc(p.status)}</span>
            </div>
            <div class="chw-hh-card-meta">
              <div><strong>ID:</strong> ${esc(p.patientId)}</div>
              <div><strong>Next:</strong> ${esc(p.nextFollowUp)}</div>
              <div style="grid-column:1 / -1;"><strong>Assigned by:</strong> ${esc(p.assignedBy)}</div>
            </div>
            <button type="button" class="btn btn-secondary" style="width:100%;" onclick="window.location.hash='#care-programs/program/${esc(p.id)}'">View Details</button>
          </div>
        `).join("")}
      </div>
    `;
  },

  renderProgramDetails(container, programId) {
    const cp = DataStore.getCareProgramById(programId);
    if (!cp) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Care program not found</strong><button class="btn btn-secondary" onclick="CarePrograms.switchTab('programs')">Back</button></div>`;
      return;
    }
    const esc = DataStore.escapeHtml;
    const completedCount = cp.activities.filter(a => a.status === "Completed").length;
    const missedCount = cp.activities.filter(a => a.status === "Unable to Complete").length;
    const remainingCount = cp.activities.length - completedCount - missedCount;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="CarePrograms.switchTab('programs')">
              <i data-lucide="arrow-left"></i><span>Back to Care Programs</span>
            </button>
            <h1 class="page-heading">${esc(cp.programName)} &bull; ${esc(cp.patientName)}</h1>
            <p class="body-text font-mono">${esc(cp.patientId)} &bull; Assigned by ${esc(cp.assignedBy)}</p>
          </div>
          <span class="chw-pill ${this._statusPill(cp.status)}">${esc(cp.status)}</span>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-form-grid">
            <div class="chw-info-tile"><div class="label">Objective</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(cp.objective)}</div></div>
            <div class="chw-info-tile"><div class="label">Progress</div><div class="value" style="font-size:13px;">${completedCount} Completed &bull; ${remainingCount} Remaining &bull; ${missedCount} Missed</div><div class="sub">Next monitoring: ${esc(cp.nextFollowUp)}</div></div>
            <div class="chw-info-tile"><div class="label">Schedule</div><div class="value">${esc(cp.monitoringFrequency)}</div><div class="sub">Enrolled ${esc(cp.enrollmentDate)} &bull; ${esc(cp.duration)}</div></div>
            <div class="chw-info-tile"><div class="label">Care Instructions</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(cp.careInstructions)}</div></div>
          </div>
          <div class="chw-visit-actions" style="margin-top:12px;">
            <button type="button" class="btn btn-secondary" onclick="window.location.hash='#patients/view/${esc(cp.patientId)}'">View Patient</button>
            <button type="button" class="btn btn-secondary" onclick="window.location.hash='#health-checks/vitals/${esc(cp.patientId)}'">Record Vitals</button>
            <button type="button" class="btn btn-secondary" onclick="window.location.hash='#health-checks/screening/${esc(cp.patientId)}'">Open Screening</button>
            <button type="button" class="btn btn-secondary" onclick="Referrals.startNew('${esc(cp.patientId)}', 'From ${esc(cp.programName)}')">Create Referral</button>
          </div>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Assigned Activities</h2>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${cp.activities.map(a => `
              <div class="chw-member-row">
                <div>
                  <div style="font-weight:600; font-size:13.5px; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                    <span>${esc(a.title)}</span>
                    <span class="chw-pill ${this._statusPill(a.status)}">${esc(a.status)}</span>
                  </div>
                  <div class="chw-list-meta">${esc(a.instructions)} &bull; Due: <strong>${esc(a.dueDate)}</strong></div>
                  ${a.unableReason ? `<div class="secondary-info" style="color:#991B1B;">Reason: ${esc(a.unableReason)}</div>` : ""}
                </div>
                <div class="chw-member-actions">
                  ${a.shortcutType === "vitals" ? `<button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#health-checks/vitals/${esc(cp.patientId)}'">Open Vitals</button>` : ""}
                  ${a.shortcutType === "screening" ? `<button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#health-checks/screening/${esc(cp.patientId)}'">Open Screening</button>` : ""}
                  ${a.shortcutType === "vaccination" ? `<button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="CarePrograms.switchTab('vaccinations')">Open Vaccinations</button>` : ""}
                  ${a.status !== "Completed" ? `<button type="button" class="btn btn-primary" style="padding:5px 10px; font-size:11.5px;" onclick="CarePrograms.openActivityModal('${esc(cp.id)}', '${esc(a.id)}')">Complete Activity</button>` : ""}
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="chw-settings-panel">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Monitoring Records</h2>
          ${cp.monitoring.length ? `
            <div class="chw-table-wrap">
              <table class="chw-table">
                <thead><tr><th>Date</th><th>Activity</th><th>Value / Observation</th><th>Previous</th><th>Status</th><th>Action Taken</th><th>By</th></tr></thead>
                <tbody>
                  ${cp.monitoring.map(m => `
                    <tr>
                      <td>${esc(m.date)}</td><td>${esc(m.activity)}</td><td><strong>${esc(m.value)}</strong></td><td>${esc(m.previousValue)}</td>
                      <td>${esc(m.status)}</td><td>${esc(m.actionTaken)}</td><td>${esc(m.recordedBy)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          ` : `<div class="secondary-info">No monitoring records captured yet.</div>`}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openActivityModal(programId, activityId) {
    const cp = DataStore.getCareProgramById(programId);
    const act = cp?.activities?.find(a => a.id === activityId);
    if (!cp || !act) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      `Complete Activity — ${act.title}`,
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="actOutcome">Outcome *</label>
          <select id="actOutcome">
            <option value="Completed">Complete Activity</option>
            <option value="Draft">Save Draft</option>
            <option value="Unable to Complete">Unable to Complete</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="actDate">Date &amp; Time</label>
          <input type="datetime-local" id="actDate" value="${new Date().toISOString().slice(0, 16)}">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="actObs">Observations / Recorded Value</label>
          <input type="text" id="actObs" placeholder="Simple observation or reading">
        </div>
        <div class="chw-form-field">
          <label for="actResp">Patient Response</label>
          <input type="text" id="actResp" placeholder="Optional">
        </div>
        <div class="chw-form-field">
          <label for="actDiff">Difficulties Faced</label>
          <input type="text" id="actDiff" placeholder="Optional">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="actUnable">Reason (required if Unable to Complete)</label>
          <input type="text" id="actUnable" placeholder="e.g. Patient unavailable">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label class="checkbox-label"><input type="checkbox" id="actFollowUp"><span>Follow-up required (creates pending task)</span></label>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="CarePrograms.submitActivity('${esc(programId)}', '${esc(activityId)}')">Save Activity</button>
      `
    );
  },

  submitActivity(programId, activityId) {
    const status = document.getElementById("actOutcome")?.value || "Completed";
    const unableReason = (document.getElementById("actUnable")?.value || "").trim();
    if (status === "Unable to Complete" && !unableReason) {
      App.showToast("Reason Required", "Please explain why this activity could not be completed.", "warning");
      return;
    }
    DataStore.saveCareActivity(programId, activityId, {
      status,
      performedAt: document.getElementById("actDate")?.value || "",
      observations: (document.getElementById("actObs")?.value || "").trim(),
      response: (document.getElementById("actResp")?.value || "").trim(),
      difficulties: (document.getElementById("actDiff")?.value || "").trim(),
      unableReason,
      followUpRequired: !!document.getElementById("actFollowUp")?.checked
    });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Saved", `Activity marked ${status}.`, "success");
    this.renderProgramDetails(document.getElementById("mainContent"), programId);
  },

  // --------------------------------------------------------------------------
  // 2. VACCINATION TRACKING (CHW-P1-010)
  // --------------------------------------------------------------------------
  _renderVaccinationsTab() {
    const today = DataStore.todayISO();
    const all = DataStore.getVaccinations();
    const vaccines = Array.from(new Set(all.map(v => v.vaccineName))).sort();
    const esc = DataStore.escapeHtml;

    const list = all.filter(v => {
      if (this._vacFilter === "upcoming" && !(v.dueDate > today && v.status !== "Completed")) return false;
      if (this._vacFilter === "today" && !(v.dueDate === today && v.status !== "Completed")) return false;
      if (this._vacFilter === "overdue" && !(v.dueDate < today && v.status !== "Completed")) return false;
      if (this._vacFilter === "completed" && v.status !== "Completed") return false;
      if (this._vacVaccine && v.vaccineName !== this._vacVaccine) return false;
      if (this._vacDate && v.dueDate !== this._vacDate) return false;
      if (this._vacSearch) {
        const q = this._vacSearch.toLowerCase();
        if (!`${v.patientName} ${v.patientId} ${v.householdId} ${v.vaccineName}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const rows = list.length
      ? list.map(v => `
          <tr>
            <td><strong>${esc(v.patientName)}</strong><br><span class="secondary-info font-mono">${esc(v.patientId)}</span></td>
            <td>${esc(v.ageLabel || "—")}</td>
            <td>${esc(v.vaccineName)}</td>
            <td>${esc(v.doseNumber)}</td>
            <td>${esc(v.dueDate || v.receivedDate || "—")}</td>
            <td>
              <span class="chw-pill ${this._statusPill(v.status)}">${esc(v.status)}</span>
              ${v.verificationStatus && v.status === "Completed" ? `<br><span class="secondary-info">${esc(v.verificationStatus)}</span>` : ""}
              ${v.syncStatus === "Pending Sync" ? `<br><span class="chw-pill warning" style="margin-top:3px;">Pending Sync</span>` : ""}
            </td>
            <td>
              <div class="chw-visit-actions">
                ${v.status === "Completed"
                  ? `<span class="secondary-info">Recorded</span>`
                  : `<button type="button" class="btn btn-primary" style="padding:5px 9px; font-size:11.5px;" onclick="CarePrograms.openRecordVacModal('${esc(v.id)}')">Record</button>
                     <button type="button" class="btn btn-secondary" style="padding:5px 9px; font-size:11.5px;" onclick="CarePrograms.openMissedVacModal('${esc(v.id)}')">Missed</button>`}
              </div>
            </td>
          </tr>
        `).join("")
      : `<tr><td colspan="7"><div class="chw-empty-state"><strong>No vaccination records match your filters</strong></div></td></tr>`;

    return `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
        <div class="chw-visit-actions">
          ${[["all", "All"], ["today", "Due Today"], ["overdue", "Overdue"], ["upcoming", "Upcoming"], ["completed", "Completed"]].map(([id, lbl]) =>
            `<button type="button" class="btn ${this._vacFilter === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="CarePrograms.setVacFilter('${id}')">${lbl}</button>`
          ).join("")}
        </div>
        <button type="button" class="btn btn-primary" onclick="CarePrograms.openRecordVacModal('')">+ Record Vaccination</button>
      </div>
      <div class="chw-filter-bar" style="grid-template-columns: 1.5fr 1fr 1fr;">
        <input type="text" id="vacSearchInp" placeholder="Search patient, Medora ID or household..." value="${esc(this._vacSearch)}">
        <select id="vacNameFilter"><option value="">All Vaccines</option>${vaccines.map(x => `<option value="${esc(x)}" ${this._vacVaccine === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>
        <input type="date" id="vacDateFilter" value="${esc(this._vacDate)}" aria-label="Due Date Filter">
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Patient Name</th><th>Age</th><th>Vaccine</th><th>Dose</th><th>Due Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">
        ${list.map(v => `
          <div class="chw-hh-card">
            <div class="chw-hh-card-head">
              <div><strong>${esc(v.patientName)}</strong><div class="secondary-info">${esc(v.vaccineName)} &bull; ${esc(v.doseNumber)}</div></div>
              <span class="chw-pill ${this._statusPill(v.status)}">${esc(v.status)}</span>
            </div>
            <div class="chw-hh-card-meta"><div><strong>Due:</strong> ${esc(v.dueDate || "—")}</div><div><strong>Age:</strong> ${esc(v.ageLabel || "—")}</div></div>
            ${v.status !== "Completed" ? `<div class="chw-visit-actions"><button type="button" class="btn btn-primary" onclick="CarePrograms.openRecordVacModal('${esc(v.id)}')">Record</button><button type="button" class="btn btn-secondary" onclick="CarePrograms.openMissedVacModal('${esc(v.id)}')">Missed</button></div>` : ""}
          </div>
        `).join("")}
      </div>
    `;
  },

  setVacFilter(f) {
    this._vacFilter = f;
    this.render(document.getElementById("mainContent"), "vaccinations");
  },

  openRecordVacModal(existingId = "") {
    const patients = DataStore.getAssignedPatients();
    const existing = existingId ? DataStore.getVaccinations().find(v => v.id === existingId) : null;
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Record Vaccination",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="vacPt">Patient *</label>
          <select id="vacPt">${patients.map(p => `<option value="${esc(p.id)}" ${existing?.patientId === p.id ? "selected" : ""}>${esc(p.fullName)} (${esc(p.id)})</option>`).join("")}</select>
        </div>
        <div class="chw-form-field">
          <label for="vacName">Vaccine Name *</label>
          <input type="text" id="vacName" value="${esc(existing?.vaccineName || "")}" placeholder="e.g. DPT Booster">
        </div>
        <div class="chw-form-field">
          <label for="vacDose">Dose Number *</label>
          <input type="text" id="vacDose" value="${esc(existing?.doseNumber || "")}" placeholder="e.g. Dose 1 / Booster 1">
        </div>
        <div class="chw-form-field">
          <label for="vacDate">Vaccination Date *</label>
          <input type="date" id="vacDate" value="${DataStore.todayISO()}">
        </div>
        <div class="chw-form-field">
          <label for="vacSource">Record Source *</label>
          <select id="vacSource">
            <option>Facility record</option>
            <option>Vaccination card</option>
            <option>Patient-reported</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="vacLoc">Vaccination Location</label>
          <input type="text" id="vacLoc" value="${esc(existing?.location || "Medora Hospital")}">
        </div>
        <div class="chw-form-field">
          <label for="vacBy">Administered By</label>
          <input type="text" id="vacBy" placeholder="Clinician / nurse name">
        </div>
        <div class="chw-form-field">
          <label for="vacBatch">Batch Number</label>
          <input type="text" id="vacBatch" placeholder="Optional for patient-reported">
        </div>
        <div class="chw-form-field">
          <label for="vacMfg">Manufacturer</label>
          <input type="text" id="vacMfg" placeholder="Optional">
        </div>
        <div class="chw-form-field">
          <label for="vacExp">Expiry Date</label>
          <input type="date" id="vacExp">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="vacRemarks">Remarks</label>
          <input type="text" id="vacRemarks" placeholder="Optional notes">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="CarePrograms.submitVaccination('${esc(existingId)}')">Save Vaccination</button>
      `
    );
  },

  submitVaccination(existingId) {
    const patientId = document.getElementById("vacPt")?.value || "";
    const vaccineName = (document.getElementById("vacName")?.value || "").trim();
    const doseNumber = (document.getElementById("vacDose")?.value || "").trim();
    const receivedDate = document.getElementById("vacDate")?.value || "";
    if (!patientId || !vaccineName || !doseNumber || !receivedDate) {
      App.showToast("Missing Fields", "Patient, vaccine name, dose number, and date are required.", "warning");
      return;
    }
    const res = DataStore.recordVaccination({
      id: existingId || undefined,
      patientId,
      vaccineName,
      doseNumber,
      receivedDate,
      dueDate: receivedDate,
      source: document.getElementById("vacSource")?.value || "Facility record",
      location: (document.getElementById("vacLoc")?.value || "").trim(),
      administeredBy: (document.getElementById("vacBy")?.value || "").trim(),
      batchNumber: (document.getElementById("vacBatch")?.value || "").trim(),
      manufacturer: (document.getElementById("vacMfg")?.value || "").trim(),
      expiryDate: document.getElementById("vacExp")?.value || "",
      remarks: (document.getElementById("vacRemarks")?.value || "").trim()
    });
    if (!res.ok) {
      App.showToast("Duplicate Record", res.message, "warning");
      return;
    }
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Vaccination Saved", `${vaccineName} (${doseNumber}) recorded as ${res.record.verificationStatus}.`, "success");
    this.render(document.getElementById("mainContent"), "vaccinations");
  },

  openMissedVacModal(vacId) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Report Missed Vaccination",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="mvReason">Reason *</label>
          <select id="mvReason">
            <option>Patient unavailable</option>
            <option>Patient declined</option>
            <option>Vaccine unavailable</option>
            <option>Appointment missed</option>
            <option>Other</option>
          </select>
        </div>
        <div class="chw-form-field">
          <label for="mvDate">Follow-up Date</label>
          <input type="date" id="mvDate" value="${DataStore.todayISO()}">
        </div>
        <div class="chw-form-field">
          <label for="mvRemarks">Remarks</label>
          <input type="text" id="mvRemarks" placeholder="Optional">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label class="checkbox-label"><input type="checkbox" id="mvResched"><span>Request reschedule</span></label>
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="CarePrograms.confirmMissedVac('${esc(vacId)}')">Save Missed</button>
      `
    );
  },

  confirmMissedVac(vacId) {
    DataStore.reportMissedVaccination(vacId, {
      reason: document.getElementById("mvReason")?.value || "Other",
      remarks: (document.getElementById("mvRemarks")?.value || "").trim(),
      followUpDate: document.getElementById("mvDate")?.value || "",
      requestReschedule: !!document.getElementById("mvResched")?.checked
    });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Saved", "Missed vaccination recorded and follow-up scheduled.", "warning");
    this.render(document.getElementById("mainContent"), "vaccinations");
  },

  // --------------------------------------------------------------------------
  // 3. UNIFIED FOLLOW-UPS TAB
  // --------------------------------------------------------------------------
  _renderFollowUpsTab() {
    const all = DataStore.getUnifiedFollowUps();
    const list = all.filter(f => {
      if (this._fuFilter === "completed") return f.status === "Completed";
      if (this._fuFilter === "today") return f.status === "Today";
      if (this._fuFilter === "overdue") return f.status === "Overdue";
      if (this._fuFilter === "upcoming") return f.status === "Upcoming";
      return true;
    });
    const esc = DataStore.escapeHtml;

    return `
      <div class="chw-visit-actions" style="margin-bottom:12px;">
        ${[["today", "Today"], ["overdue", "Overdue"], ["upcoming", "Upcoming"], ["completed", "Completed"]].map(([id, lbl]) =>
          `<button type="button" class="btn ${this._fuFilter === id ? 'btn-primary' : 'btn-secondary'}" style="padding:5px 11px; font-size:12px;" onclick="CarePrograms.setFuFilter('${id}')">${lbl}</button>`
        ).join("")}
      </div>
      <div class="chw-section-card">
        ${list.length ? list.map(f => `
          <div class="chw-list-item ${f.status === 'Overdue' ? 'is-urgent' : ''}">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(f.title)}</div>
              <div class="chw-list-meta"><strong>${esc(f.patientName)}</strong> &bull; ${esc(f.source)} &bull; Due: ${esc(f.dueDate)}</div>
            </div>
            <div class="chw-list-side">
              <span class="chw-pill ${this._statusPill(f.status)}">${esc(f.status)}</span>
              ${f.programId ? `<button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='#care-programs/program/${esc(f.programId)}'">Open Program</button>` : ""}
              ${f.visitId ? `<button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(f.visitId)}'">Open Visit</button>` : ""}
            </div>
          </div>
        `).join("") : `<div class="chw-empty-state"><strong>No follow-ups in this view</strong></div>`}
      </div>
    `;
  },

  setFuFilter(f) {
    this._fuFilter = f;
    this.render(document.getElementById("mainContent"), "followups");
  },

  // --------------------------------------------------------------------------
  // 4. HISTORY & AUDIT TAB
  // --------------------------------------------------------------------------
  _renderHistoryTab() {
    const list = DataStore.get().careHistory || [];
    const esc = DataStore.escapeHtml;
    if (!list.length) {
      return `<div class="chw-empty-state chw-settings-panel"><strong>No care program or vaccination history recorded yet</strong></div>`;
    }
    return `
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Date &amp; Time</th><th>Type</th><th>Patient</th><th>Item</th><th>Details</th><th>By</th><th>Sync</th></tr></thead>
          <tbody>
            ${list.map(h => `
              <tr>
                <td>${esc(h.timestamp)}</td><td>${esc(h.type)}</td><td><strong>${esc(h.patientName)}</strong></td>
                <td>${esc(h.title)}</td><td>${esc(h.detail)}</td><td>${esc(h.by)}</td>
                <td><span class="chw-pill ${h.syncStatus === 'Synced' ? 'success' : 'warning'}">${esc(h.syncStatus)}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  },

  _bindTabEvents(container) {
    document.getElementById("cpTypeFilter")?.addEventListener("change", (e) => { this._progType = e.target.value; this.render(container, "programs"); });
    document.getElementById("cpStatusFilter")?.addEventListener("change", (e) => { this._progFilter = e.target.value; this.render(container, "programs"); });
    document.getElementById("vacSearchInp")?.addEventListener("input", (e) => { this._vacSearch = e.target.value; this.render(container, "vaccinations"); });
    document.getElementById("vacNameFilter")?.addEventListener("change", (e) => { this._vacVaccine = e.target.value; this.render(container, "vaccinations"); });
    document.getElementById("vacDateFilter")?.addEventListener("change", (e) => { this._vacDate = e.target.value; this.render(container, "vaccinations"); });
  }
};

window.CarePrograms = CarePrograms;
