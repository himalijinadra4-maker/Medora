/**
 * VISITS.JS — MODULE 06 (VISIT LIST) & MODULE 07 (VISIT DETAILS)
 * Task IDs: CHW-P1-006 & CHW-P1-007
 *
 * Non-clinical field visit tracking: NO diagnosis, prescriptions, or medication management.
 * Backend scheduling/sync actions are simulated client-side for Phase 1 demo mode.
 */

const Visits = {
  _tab: "today", // today | upcoming | overdue | completed
  _filters: {
    date: "",
    search: "",
    area: "",
    purpose: "",
    status: ""
  },
  _wizard: null, // { visitId, step: 1|2|3|4, draft }

  PURPOSES: [
    "Routine Home Visit",
    "Patient Follow-up",
    "Maternal Care",
    "Child Care",
    "Vaccination Follow-up",
    "Chronic Disease Follow-up",
    "Health Education",
    "Other"
  ],

  _statusPill(status) {
    if (status === "Completed") return "success";
    if (status === "In Progress") return "info";
    if (status === "Missed" || status === "Cancelled") return "danger";
    if (status === "Rescheduled") return "warning";
    return "neutral";
  },

  _priorityPill(priority) {
    if (priority === "High") return "danger";
    if (priority === "Medium") return "warning";
    return "neutral";
  },

  _syncPill(syncStatus) {
    if (syncStatus === "Synced") return "success";
    if (syncStatus === "Pending Sync") return "warning";
    if (syncStatus === "Conflict") return "danger";
    return "neutral";
  },

  _directionsUrl(v) {
    if (v.gps && v.gps.lat && v.gps.lng) {
      return `https://www.google.com/maps/dir/?api=1&destination=${v.gps.lat},${v.gps.lng}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.address || "")}`;
  },

  // --------------------------------------------------------------------------
  // 1. HOME VISITS LIST (CHW-P1-006)
  // --------------------------------------------------------------------------
  renderList(container, tab = "") {
    if (!container) return;
    if (tab && ["today", "upcoming", "overdue", "completed"].includes(tab)) {
      this._tab = tab;
    }

    const today = DataStore.todayISO();
    const all = DataStore.getVisits();
    const areas = DataStore.getUniqueAreas();
    const f = this._filters;
    const esc = DataStore.escapeHtml;

    const counts = {
      today: all.filter(v => v.scheduledDate === today && !DataStore.isVisitOverdue(v)).length,
      upcoming: all.filter(v => v.scheduledDate > today && !["Completed", "Cancelled"].includes(v.status)).length,
      overdue: all.filter(v => DataStore.isVisitOverdue(v)).length,
      completed: all.filter(v => v.status === "Completed").length
    };

    let list = all.filter(v => {
      if (this._tab === "today") return v.scheduledDate === today && !DataStore.isVisitOverdue(v);
      if (this._tab === "upcoming") return v.scheduledDate > today && !["Completed", "Cancelled"].includes(v.status);
      if (this._tab === "overdue") return DataStore.isVisitOverdue(v);
      if (this._tab === "completed") return v.status === "Completed";
      return true;
    });

    if (f.date) list = list.filter(v => v.scheduledDate === f.date);
    if (f.area) list = list.filter(v => v.area === f.area);
    if (f.purpose) list = list.filter(v => v.purpose === f.purpose);
    if (f.status) list = list.filter(v => v.status === f.status);
    if (f.search) {
      const q = f.search.toLowerCase();
      list = list.filter(v => `${v.id} ${v.patientName} ${v.patientId || ""} ${v.householdName} ${v.address}`.toLowerCase().includes(q));
    }

    list.sort((a, b) => (a.scheduledDate || "").localeCompare(b.scheduledDate || "") || (a.sortMinutes || 0) - (b.sortMinutes || 0));

    const primaryAction = (v) => {
      if (v.status === "Completed") return `<button type="button" class="btn btn-secondary" style="padding:6px 10px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">View Completed</button>`;
      if (v.status === "In Progress") return `<button type="button" class="btn btn-primary" style="padding:6px 10px; font-size:11.5px;" onclick="Visits.openRecordFlow('${esc(v.id)}')">Continue Visit</button>`;
      if (v.status === "Missed") return `<button type="button" class="btn btn-secondary" style="padding:6px 10px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">View Details</button>`;
      return `<button type="button" class="btn btn-primary" style="padding:6px 10px; font-size:11.5px;" onclick="Visits.handleStartVisit('${esc(v.id)}')">Start Visit</button>`;
    };

    const rowsHtml = list.length
      ? list.map(v => {
          const overdue = DataStore.isVisitOverdue(v);
          return `
            <tr class="${overdue ? 'is-overdue' : ''}">
              <td><strong class="font-mono" style="font-size:12px;">${esc(v.id)}</strong></td>
              <td>
                <strong>${esc(v.patientName)}</strong><br>
                <span class="secondary-info">${esc(v.householdName)}</span>
              </td>
              <td style="max-width:190px;">${esc(v.address)}</td>
              <td>${esc(v.scheduledDate)}<br><span class="secondary-info">${esc(v.scheduledTime)}</span></td>
              <td>${esc(v.purpose)}</td>
              <td><span class="chw-pill ${this._priorityPill(v.priority)}">${esc(v.priority)}</span></td>
              <td>
                <span class="chw-pill ${overdue ? 'danger' : this._statusPill(v.status)}">${overdue ? "Overdue" : esc(v.status)}</span>
                ${v.syncStatus === "Pending Sync" ? `<br><span class="chw-pill warning" style="margin-top:4px;">Pending Sync</span>` : ""}
              </td>
              <td>
                <div class="chw-visit-actions">
                  ${primaryAction(v)}
                  <button type="button" class="btn btn-secondary" style="padding:6px 9px; font-size:11.5px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">Details</button>
                </div>
              </td>
            </tr>
          `;
        }).join("")
      : `<tr><td colspan="8"><div class="chw-empty-state"><i data-lucide="calendar-off"></i><strong>No visits found</strong><span>No assigned visits match the selected tab or filters.</span></div></td></tr>`;

    const mobileCardsHtml = list.length
      ? list.map(v => {
          const overdue = DataStore.isVisitOverdue(v);
          return `
            <div class="chw-hh-card ${overdue ? 'is-overdue' : ''}">
              <div class="chw-hh-card-head">
                <div>
                  <div style="font-size:14.5px; font-weight:700;">${esc(v.patientName)}</div>
                  <div class="secondary-info">${esc(v.id)} &bull; ${esc(v.householdName)}</div>
                </div>
                <span class="chw-pill ${overdue ? 'danger' : this._statusPill(v.status)}">${overdue ? "Overdue" : esc(v.status)}</span>
              </div>
              <div class="chw-hh-card-meta">
                <div><strong>When:</strong> ${esc(v.scheduledDate)} ${esc(v.scheduledTime)}</div>
                <div><strong>Priority:</strong> ${esc(v.priority)}</div>
                <div style="grid-column:1 / -1;"><strong>Purpose:</strong> ${esc(v.purpose)}</div>
                <div style="grid-column:1 / -1;"><strong>Address:</strong> ${esc(v.address)}</div>
              </div>
              ${v.syncStatus === "Pending Sync" ? `<div style="margin-bottom:8px;"><span class="chw-pill warning">Pending Sync</span></div>` : ""}
              <div class="chw-visit-actions">
                ${primaryAction(v)}
                <button type="button" class="btn btn-secondary" style="padding:6px 10px; font-size:12px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">View Details</button>
                ${v.phone ? `<a class="btn btn-secondary" style="padding:6px 10px; font-size:12px;" href="tel:${esc(v.phone)}">Call</a>` : ""}
                <a class="btn btn-secondary" style="padding:6px 10px; font-size:12px;" href="${this._directionsUrl(v)}" target="_blank" rel="noopener">Directions</a>
              </div>
            </div>
          `;
        }).join("")
      : `<div class="chw-hh-card chw-empty-state"><i data-lucide="calendar-off"></i><strong>No visits found</strong></div>`;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Home Visits</h1>
            <p class="body-text">Assigned visits sorted by scheduled time.</p>
          </div>
          <span class="chw-demo-tag">Simulated Schedule</span>
        </div>

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:12px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'today' ? 'active' : ''}" onclick="Visits.switchTab('today')">Today (${counts.today})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'upcoming' ? 'active' : ''}" onclick="Visits.switchTab('upcoming')">Upcoming (${counts.upcoming})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'overdue' ? 'active' : ''}" onclick="Visits.switchTab('overdue')">Overdue (${counts.overdue})</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'completed' ? 'active' : ''}" onclick="Visits.switchTab('completed')">Completed (${counts.completed})</button>
        </div>

        <div class="chw-filter-bar five">
          <input type="text" id="visSearch" placeholder="Search patient, household, Medora ID..." value="${esc(f.search)}">
          <input type="date" id="visDate" value="${esc(f.date)}" aria-label="Date filter">
          <select id="visArea">
            <option value="">All Areas</option>
            ${areas.map(a => `<option value="${esc(a)}" ${f.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}
          </select>
          <select id="visPurpose">
            <option value="">All Purposes</option>
            ${this.PURPOSES.map(p => `<option value="${esc(p)}" ${f.purpose === p ? "selected" : ""}>${esc(p)}</option>`).join("")}
          </select>
          <select id="visStatus">
            <option value="">All Statuses</option>
            ${["Scheduled", "In Progress", "Completed", "Missed", "Rescheduled", "Cancelled"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}
          </select>
        </div>

        <div class="chw-table-wrap">
          <table class="chw-table">
            <thead>
              <tr>
                <th>Visit ID</th>
                <th>Patient / Household</th>
                <th>Address</th>
                <th>Date &amp; Time</th>
                <th>Purpose</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>

        <div class="chw-mobile-cards">${mobileCardsHtml}</div>
      </div>
    `;

    document.getElementById("visSearch")?.addEventListener("input", (e) => { this._filters.search = e.target.value; this.renderList(container); });
    document.getElementById("visDate")?.addEventListener("change", (e) => { this._filters.date = e.target.value; this.renderList(container); });
    document.getElementById("visArea")?.addEventListener("change", (e) => { this._filters.area = e.target.value; this.renderList(container); });
    document.getElementById("visPurpose")?.addEventListener("change", (e) => { this._filters.purpose = e.target.value; this.renderList(container); });
    document.getElementById("visStatus")?.addEventListener("change", (e) => { this._filters.status = e.target.value; this.renderList(container); });

    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    this.renderList(document.getElementById("mainContent"), tab);
  },

  // --------------------------------------------------------------------------
  // 2. VISIT DETAILS PAGE (CHW-P1-007)
  // --------------------------------------------------------------------------
  renderDetails(container, id) {
    if (!container) return;
    const v = DataStore.getVisitById(id);
    if (!v) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Visit not found</strong><button class="btn btn-secondary" onclick="window.location.hash='#visits'">Back to Home Visits</button></div>`;
      return;
    }
    const pt = v.patientId ? DataStore.getPatientById(v.patientId) : null;
    const prof = DataStore.getProfile();
    const overdue = DataStore.isVisitOverdue(v);
    const esc = DataStore.escapeHtml;

    const actionButtons = v.status === "Completed"
      ? `<span class="chw-pill success">Completed (Read-only)</span>`
      : v.status === "Missed"
        ? `<button type="button" class="btn btn-secondary" onclick="Visits.openRescheduleModal('${esc(v.id)}')">Request Reschedule</button>`
        : `
          ${v.status === "In Progress"
            ? `<button type="button" class="btn btn-primary" onclick="Visits.openRecordFlow('${esc(v.id)}')">Continue Visit</button>`
            : `<button type="button" class="btn btn-primary" onclick="Visits.handleStartVisit('${esc(v.id)}')">Start Visit</button>`}
          <button type="button" class="btn btn-secondary" onclick="Visits.openMissedModal('${esc(v.id)}')">Report Missed Visit</button>
          <button type="button" class="btn btn-secondary" onclick="Visits.openRescheduleModal('${esc(v.id)}')">Request Reschedule</button>
        `;

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="window.location.hash='#visits'">
              <i data-lucide="arrow-left"></i><span>Back to Home Visits</span>
            </button>
            <h1 class="page-heading">${esc(v.patientName)} &bull; <span class="font-mono" style="font-size:15px;">${esc(v.id)}</span></h1>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              <span class="chw-pill ${overdue ? 'danger' : this._statusPill(v.status)}">${overdue ? "Overdue" : esc(v.status)}</span>
              <span class="chw-pill ${this._priorityPill(v.priority)}">${esc(v.priority)} Priority</span>
              <span class="chw-pill ${this._syncPill(v.syncStatus)}">Sync: ${esc(v.syncStatus)}</span>
            </div>
          </div>
          <div class="chw-visit-actions">${actionButtons}</div>
        </div>

        ${v.rescheduleRequest ? `
          <div class="alert-box warning" style="margin-bottom:12px;">
            <i data-lucide="clock"></i>
            <span><strong>Reschedule Requested (${esc(v.rescheduleRequest.status)}):</strong> Preferred ${esc(v.rescheduleRequest.preferredDate)} at ${esc(v.rescheduleRequest.preferredTime)}. Reason: ${esc(v.rescheduleRequest.reason)}</span>
          </div>
        ` : ""}

        ${v.missedInfo ? `
          <div class="alert-box error" style="margin-bottom:12px;">
            <i data-lucide="alert-circle"></i>
            <span><strong>Missed Visit:</strong> ${esc(v.missedInfo.reason)}. ${esc(v.missedInfo.remarks || "")} (${esc(v.missedInfo.reportedAt)})</span>
          </div>
        ` : ""}

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-form-grid">
            <div class="chw-info-tile"><div class="label">Patient &amp; Medora ID</div><div class="value">${esc(v.patientName)}</div><div class="sub">${esc(v.patientId || "—")} ${pt ? `&bull; ${esc(pt.dobOrAge)} / ${esc(pt.gender)}` : ""}</div></div>
            <div class="chw-info-tile"><div class="label">Household &amp; Contact</div><div class="value">${esc(v.householdName)}</div><div class="sub">${esc(v.phone || "No phone")}</div></div>
            <div class="chw-info-tile"><div class="label">Scheduled Date &amp; Time</div><div class="value">${esc(v.scheduledDate)} &bull; ${esc(v.scheduledTime)}</div><div class="sub">Assigned: ${esc(prof.name)} (${esc(prof.id)})</div></div>
            <div class="chw-info-tile"><div class="label">Visit Purpose</div><div class="value">${esc(v.purpose)}</div>${v.durationMinutes ? `<div class="sub">Duration: ${v.durationMinutes} min</div>` : ""}</div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Address &amp; Location</div><div class="value">${esc(v.address)}</div></div>
            <div class="chw-info-tile"><div class="label">Previous Notes</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(v.notes || "No previous notes.")}</div></div>
            <div class="chw-info-tile"><div class="label">Pending Follow-Up Instructions</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(v.pendingInstructions || "None")}</div></div>
          </div>

          <div class="chw-visit-actions" style="margin-top:14px; padding-top:14px; border-top:1px solid var(--border-color);">
            ${v.patientId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#patients/view/${esc(v.patientId)}'">View Patient</button>` : ""}
            ${v.householdId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#households/view/${esc(v.householdId)}'">View Household</button>` : ""}
            ${v.patientId ? `<button type="button" class="btn btn-secondary" onclick="window.location.hash='#care-programs/vaccinations'">Vaccinations</button>` : ""}
            ${v.patientId ? `<button type="button" class="btn btn-secondary" onclick="Referrals.startNew('${esc(v.patientId)}')">Create Referral</button>` : ""}
            ${v.phone ? `<a class="btn btn-secondary" href="tel:${esc(v.phone)}">Call Patient</a>` : ""}
            <a class="btn btn-secondary" href="${this._directionsUrl(v)}" target="_blank" rel="noopener">Get Directions</a>
          </div>
        </div>

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Health Checks Recorded</h2>
          <div class="chw-form-grid">
            <div class="chw-info-tile">
              <div class="label">Vitals Records</div>
              <div class="value">${DataStore.getVitalsByVisit(v.id).length}</div>
              <div class="sub">${DataStore.getVitalsByVisit(v.id).map(x => `${esc(x.recordedAt)} (BP ${esc(x.bpSystolic || "—")}/${esc(x.bpDiastolic || "—")})`).join(", ") || "None recorded"}</div>
            </div>
            <div class="chw-info-tile">
              <div class="label">Screenings</div>
              <div class="value">${DataStore.getScreeningsByVisit(v.id).length}</div>
              <div class="sub">${DataStore.getScreeningsByVisit(v.id).map(x => `${esc(x.category)}: ${esc(x.resultStatus)}`).join(", ") || "None recorded"}</div>
            </div>
          </div>
        </div>

        <div class="chw-settings-panel">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Visit History &amp; Audit</h2>
          ${(v.history || []).map(h => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(h.action)}</div>
                <div class="chw-list-meta">${esc(h.detail)}</div>
                <div class="secondary-info" style="margin-top:2px;">${esc(h.timestamp)} &bull; ${esc(h.by)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // --------------------------------------------------------------------------
  // 3. START & RECORD HOME VISIT (3-STEP FORM + REVIEW)
  // --------------------------------------------------------------------------
  handleStartVisit(visitId) {
    const v = DataStore.startVisit(visitId);
    if (!v) return;
    if (window.App) App.updateSyncUI();
    App.showToast("Visit Started", `${v.id} is now In Progress.`, "info");
    this.openRecordFlow(visitId);
  },

  openRecordFlow(visitId) {
    const v = DataStore.getVisitById(visitId);
    if (!v || v.status === "Completed") return;
    const base = v.draft || {
      personVisited: v.patientName,
      availability: "Available",
      reason: v.purpose,
      remarks: "",
      concerns: [],
      generalObservations: "",
      livingConditions: "",
      accessDifficulties: "",
      educationProvided: [],
      actionsTaken: "",
      additionalNotes: "",
      followUpType: "No follow-up required",
      followUpDate: "",
      followUpReason: "",
      followUpPriority: "Medium",
      followUpInstructions: "",
      followUpOwner: "Self (CHW)"
    };
    this._wizard = { visitId, step: 1, draft: JSON.parse(JSON.stringify(base)) };
    window.location.hash = `#visits/record/${visitId}`;
  },

  renderRecordForm(container, visitId) {
    if (!container) return;
    const v = DataStore.getVisitById(visitId);
    if (!v || v.status === "Completed") {
      this.renderDetails(container, visitId);
      return;
    }
    if (!this._wizard || this._wizard.visitId !== visitId) {
      this.openRecordFlow(visitId);
      return;
    }

    const w = this._wizard;
    const d = w.draft;
    const hh = DataStore.getHouseholdById(v.householdId);
    const members = hh ? hh.members : [];
    const esc = DataStore.escapeHtml;

    const concernOpts = ["Fever / Weakness", "Missed clinic visit", "Mobility difficulty", "Needs caregiver support", "Other concern"];
    const eduOpts = ["Nutrition guidance", "Hygiene & sanitation", "Clinic schedule reminder", "Warning signs awareness"];

    let stepHtml = "";
    if (w.step === 1) {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 1 — Visit Information</h2>
        <p class="body-text" style="margin-bottom:14px;">Confirm who was visited and the reason for this visit.</p>
        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="recPerson">Person Visited *</label>
            <select id="recPerson">
              <option value="${esc(v.patientName)}" ${d.personVisited === v.patientName ? "selected" : ""}>${esc(v.patientName)} (Patient)</option>
              ${members.filter(m => m.fullName !== v.patientName).map(m =>
                `<option value="${esc(m.fullName)}" ${d.personVisited === m.fullName ? "selected" : ""}>${esc(m.fullName)} (${esc(m.relationship)})</option>`
              ).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="recPurpose">Visit Purpose (Auto-filled)</label>
            <input type="text" id="recPurpose" value="${esc(v.purpose)}" readonly>
          </div>
          <div class="chw-form-field">
            <label for="recAvail">Patient Availability *</label>
            <select id="recAvail">
              ${["Available", "Briefly Available", "Family Member Present Only"].map(o => `<option value="${o}" ${d.availability === o ? "selected" : ""}>${o}</option>`).join("")}
            </select>
          </div>
          <div class="chw-form-field">
            <label for="recReason">Reason for Visit *</label>
            <input type="text" id="recReason" value="${esc(d.reason || v.purpose)}">
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="recRemarks">Additional Remarks</label>
            <input type="text" id="recRemarks" value="${esc(d.remarks || "")}" placeholder="Optional short note">
          </div>
        </div>
      `;
    } else if (w.step === 2) {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 2 — Observations &amp; Notes</h2>
        <p class="body-text" style="margin-bottom:14px;">Record general observations and support provided (no diagnosis or prescriptions).</p>

        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Patient-Reported Concerns</label>
          <div class="chw-check-grid">
            ${concernOpts.map(c => `
              <label class="chw-check-chip">
                <input type="checkbox" name="recConcern" value="${esc(c)}" ${(d.concerns || []).includes(c) ? "checked" : ""}>
                <span>${esc(c)}</span>
              </label>
            `).join("")}
          </div>
        </div>

        <div class="chw-form-grid">
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="recObs">General Observations *</label>
            <input type="text" id="recObs" value="${esc(d.generalObservations || "")}" placeholder="How did the patient appear during the visit?">
          </div>
          <div class="chw-form-field">
            <label for="recLiving">Living Conditions (if relevant)</label>
            <input type="text" id="recLiving" value="${esc(d.livingConditions || "")}" placeholder="Clean water, ventilation, etc.">
          </div>
          <div class="chw-form-field">
            <label for="recAccess">Difficulties Accessing Healthcare</label>
            <input type="text" id="recAccess" value="${esc(d.accessDifficulties || "")}" placeholder="Transport, cost, distance, etc.">
          </div>
        </div>

        <div style="margin:12px 0;">
          <label style="display:block; font-size:12px; font-weight:500; margin-bottom:6px;">Health Education Provided</label>
          <div class="chw-check-grid">
            ${eduOpts.map(e => `
              <label class="chw-check-chip">
                <input type="checkbox" name="recEdu" value="${esc(e)}" ${(d.educationProvided || []).includes(e) ? "checked" : ""}>
                <span>${esc(e)}</span>
              </label>
            `).join("")}
          </div>
        </div>

        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="recActions">Actions Taken</label>
            <input type="text" id="recActions" value="${esc(d.actionsTaken || "")}" placeholder="e.g. Reminded about clinic visit">
          </div>
          <div class="chw-form-field">
            <label for="recNotes">Additional Visit Notes</label>
            <input type="text" id="recNotes" value="${esc(d.additionalNotes || "")}" placeholder="Any other helpful note">
          </div>
        </div>
      `;
    } else if (w.step === 3) {
      const vitals = DataStore.getVitalsByVisit(v.id);
      const screens = DataStore.getScreeningsByVisit(v.id);
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 3 — Health Checks</h2>
        <p class="body-text" style="margin-bottom:14px;">Record vitals or screening for <strong>${esc(v.patientName)}</strong>. Your visit progress is preserved automatically.</p>

        <div class="chw-visit-actions" style="margin-bottom:14px;">
          <button type="button" class="btn btn-primary" onclick="Visits.openHealthCheckFromStep('${esc(v.id)}', '${esc(v.patientId)}', 'vitals')">Record Vitals</button>
          <button type="button" class="btn btn-secondary" onclick="Visits.openHealthCheckFromStep('${esc(v.id)}', '${esc(v.patientId)}', 'screening')">Conduct Screening</button>
          <button type="button" class="btn btn-secondary" onclick="Visits.openHealthCheckFromStep('${esc(v.id)}', '${esc(v.patientId)}', 'history')">View Previous Readings</button>
        </div>

        <div class="chw-form-grid" style="margin-bottom:14px;">
          <div class="chw-info-tile">
            <div class="label">Vitals Recorded This Visit</div>
            <div class="value">${vitals.length}</div>
            <div class="sub">${vitals.length ? esc(vitals[0].recordedAt) : "None yet"}</div>
          </div>
          <div class="chw-info-tile">
            <div class="label">Screenings Recorded This Visit</div>
            <div class="value">${screens.length}</div>
            <div class="sub">${screens.length ? esc(screens.map(s => s.category).join(", ")) : "None yet"}</div>
          </div>
        </div>

        <div class="chw-form-field">
          <label for="recHcSkipReason">Skip Reason (if Health Checks are not needed / unavailable)</label>
          <input type="text" id="recHcSkipReason" value="${esc(d.healthCheckSkipReason || "")}" placeholder="Optional reason if skipping">
        </div>
      `;
    } else if (w.step === 4) {
      const needsFu = d.followUpType && d.followUpType !== "No follow-up required";
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 4 — Follow-up Actions</h2>
        <p class="body-text" style="margin-bottom:14px;">Select if any follow-up action is needed after this visit.</p>
        <div class="chw-form-grid">
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="recFuType">Follow-up Selection *</label>
            <select id="recFuType">
              ${["No follow-up required", "Schedule follow-up request", "Contact patient later", "Inform healthcare team", "Other"].map(o =>
                `<option value="${o}" ${d.followUpType === o ? "selected" : ""}>${o}</option>`
              ).join("")}
            </select>
          </div>
          ${needsFu ? `
            <div class="chw-form-field">
              <label for="recFuDate">Follow-up Date *</label>
              <input type="date" id="recFuDate" value="${esc(d.followUpDate || DataStore.todayISO())}">
            </div>
            <div class="chw-form-field">
              <label for="recFuPriority">Priority</label>
              <select id="recFuPriority">
                ${["High", "Medium", "Low"].map(p => `<option value="${p}" ${d.followUpPriority === p ? "selected" : ""}>${p}</option>`).join("")}
              </select>
            </div>
            <div class="chw-form-field" style="grid-column:1 / -1;">
              <label for="recFuReason">Follow-up Reason *</label>
              <input type="text" id="recFuReason" value="${esc(d.followUpReason || "")}" placeholder="Short reason for follow-up">
            </div>
            <div class="chw-form-field">
              <label for="recFuInstr">Instructions</label>
              <input type="text" id="recFuInstr" value="${esc(d.followUpInstructions || "")}" placeholder="Next step details">
            </div>
            <div class="chw-form-field">
              <label for="recFuOwner">Responsible Person / Team</label>
              <input type="text" id="recFuOwner" value="${esc(d.followUpOwner || "Self (CHW)")}">
            </div>
          ` : ""}
        </div>
      `;
    } else {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Review &amp; Complete Visit</h2>
        <p class="body-text" style="margin-bottom:14px;">Please confirm details before marking this visit Completed.</p>
        <div class="chw-form-grid">
          <div class="chw-info-tile"><div class="label">Person Visited</div><div class="value">${esc(d.personVisited)}</div><div class="sub">${esc(d.availability)}</div></div>
          <div class="chw-info-tile"><div class="label">Purpose &amp; Reason</div><div class="value">${esc(v.purpose)}</div><div class="sub">${esc(d.reason)}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Observations</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(d.generalObservations || "—")}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Actions &amp; Notes</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(d.actionsTaken || "—")} ${d.additionalNotes ? " | " + esc(d.additionalNotes) : ""}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Follow-up Action</div><div class="value">${esc(d.followUpType)}</div>${d.followUpType !== "No follow-up required" ? `<div class="sub">${esc(d.followUpDate)} &bull; ${esc(d.followUpReason)} (${esc(d.followUpPriority)})</div>` : ""}</div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="window.location.hash='#visits/view/${esc(v.id)}'">
              <i data-lucide="arrow-left"></i><span>Back to Visit Details</span>
            </button>
            <h1 class="page-heading">Record Visit &bull; ${esc(v.patientName)}</h1>
          </div>
          <button type="button" class="btn btn-secondary" onclick="Visits.saveDraftNow()">Save Draft</button>
        </div>

        <div class="chw-wizard-steps five">
          <div class="chw-wizard-step ${w.step === 1 ? 'active' : (w.step > 1 ? 'done' : '')}"><span class="chw-wizard-num">1</span><span>Visit Info</span></div>
          <div class="chw-wizard-step ${w.step === 2 ? 'active' : (w.step > 2 ? 'done' : '')}"><span class="chw-wizard-num">2</span><span>Observations</span></div>
          <div class="chw-wizard-step ${w.step === 3 ? 'active' : (w.step > 3 ? 'done' : '')}"><span class="chw-wizard-num">3</span><span>Health Checks</span></div>
          <div class="chw-wizard-step ${w.step === 4 ? 'active' : (w.step > 4 ? 'done' : '')}"><span class="chw-wizard-num">4</span><span>Follow-up</span></div>
          <div class="chw-wizard-step ${w.step === 5 ? 'active' : ''}"><span class="chw-wizard-num">5</span><span>Review</span></div>
        </div>

        <div class="chw-settings-panel">
          ${stepHtml}
          <div class="chw-wizard-footer">
            <button type="button" class="btn btn-secondary" onclick="${w.step === 1 ? `window.location.hash='#visits/view/${esc(v.id)}'` : 'Visits.prevRecordStep()'}">
              ${w.step === 1 ? "Cancel" : "Back"}
            </button>
            <button type="button" class="btn btn-primary" onclick="Visits.nextRecordStep()">
              ${w.step === 5 ? "Complete Visit" : "Continue"}
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("recFuType")?.addEventListener("change", (e) => {
      this._readRecordFields();
      w.draft.followUpType = e.target.value;
      this.renderRecordForm(container, visitId);
    });

    if (window.lucide) lucide.createIcons();
  },

  _readRecordFields() {
    const w = this._wizard;
    if (!w) return;
    const d = w.draft;
    const val = (id) => (document.getElementById(id)?.value || "").trim();
    if (w.step === 1) {
      d.personVisited = val("recPerson") || d.personVisited;
      d.availability = val("recAvail") || d.availability;
      d.reason = val("recReason");
      d.remarks = val("recRemarks");
    } else if (w.step === 2) {
      d.concerns = Array.from(document.querySelectorAll('input[name="recConcern"]:checked')).map(c => c.value);
      d.educationProvided = Array.from(document.querySelectorAll('input[name="recEdu"]:checked')).map(c => c.value);
      d.generalObservations = val("recObs");
      d.livingConditions = val("recLiving");
      d.accessDifficulties = val("recAccess");
      d.actionsTaken = val("recActions");
      d.additionalNotes = val("recNotes");
    } else if (w.step === 3) {
      d.healthCheckSkipReason = val("recHcSkipReason");
    } else if (w.step === 4) {
      d.followUpType = val("recFuType") || d.followUpType;
      d.followUpDate = val("recFuDate");
      d.followUpPriority = val("recFuPriority") || d.followUpPriority;
      d.followUpReason = val("recFuReason");
      d.followUpInstructions = val("recFuInstr");
      d.followUpOwner = val("recFuOwner");
    }
  },

  openHealthCheckFromStep(visitId, patientId, tab) {
    this._readRecordFields();
    DataStore.saveVisitDraft(visitId, this._wizard.draft);
    HealthChecks.openFromVisit(visitId, patientId, tab);
  },

  saveDraftNow() {
    this._readRecordFields();
    DataStore.saveVisitDraft(this._wizard.visitId, this._wizard.draft);
    if (window.App) App.updateSyncUI();
    App.showToast("Draft Saved", "You can continue this visit anytime.", "success");
  },

  prevRecordStep() {
    this._readRecordFields();
    if (this._wizard.step > 1) {
      this._wizard.step -= 1;
      this.renderRecordForm(document.getElementById("mainContent"), this._wizard.visitId);
    }
  },

  nextRecordStep() {
    this._readRecordFields();
    const w = this._wizard;
    const d = w.draft;
    if (w.step === 1 && !d.reason) {
      App.showToast("Required", "Please enter the reason for visit.", "warning");
      return;
    }
    if (w.step === 2 && !d.generalObservations) {
      App.showToast("Required", "Please enter general observations.", "warning");
      return;
    }
    if (w.step === 4 && d.followUpType !== "No follow-up required" && (!d.followUpDate || !d.followUpReason)) {
      App.showToast("Follow-up Details", "Please enter follow-up date and reason.", "warning");
      return;
    }
    if (w.step < 5) {
      w.step += 1;
      this.renderRecordForm(document.getElementById("mainContent"), w.visitId);
      return;
    }

    const done = DataStore.completeVisit(w.visitId, d);
    this._wizard = null;
    if (window.App) App.updateSyncUI();
    if (done) {
      App.showToast("Visit Completed", `${done.id} marked Completed (${done.durationMinutes} min).`, "success");
      window.location.hash = `#visits/view/${done.id}`;
    }
  },

  // --------------------------------------------------------------------------
  // 4. MISSED VISIT & RESCHEDULE MODALS
  // --------------------------------------------------------------------------
  openMissedModal(visitId) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Report Missed Visit",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="missReason">Reason *</label>
          <select id="missReason">
            ${["Patient unavailable", "House locked", "Incorrect address", "Patient refused visit", "Unable to reach location", "Other"].map(r => `<option value="${r}">${r}</option>`).join("")}
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="missRemarks">Remarks</label>
          <input type="text" id="missRemarks" placeholder="Short explanation">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label class="checkbox-label"><input type="checkbox" id="missReqResched"><span>Also request to reschedule this visit</span></label>
        </div>
        <div class="chw-form-field">
          <label for="missPrefDate">Preferred Date</label>
          <input type="date" id="missPrefDate" value="${DataStore.todayISO()}">
        </div>
        <div class="chw-form-field">
          <label for="missPrefTime">Preferred Time</label>
          <input type="time" id="missPrefTime" value="10:00">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="Visits.confirmMissed('${esc(visitId)}')">Report Missed</button>
      `
    );
  },

  confirmMissed(visitId) {
    const reason = document.getElementById("missReason")?.value || "Other";
    const remarks = (document.getElementById("missRemarks")?.value || "").trim();
    const requestReschedule = !!document.getElementById("missReqResched")?.checked;
    const preferredDate = document.getElementById("missPrefDate")?.value || "";
    const preferredTime = document.getElementById("missPrefTime")?.value || "10:00 AM";

    DataStore.reportMissedVisit(visitId, { reason, remarks, requestReschedule, preferredDate, preferredTime });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Visit Marked Missed", "Reason and timestamp recorded.", "warning");
    this.renderDetails(document.getElementById("mainContent"), visitId);
  },

  openRescheduleModal(visitId) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Request Reschedule",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="resDate">Preferred New Date *</label>
          <input type="date" id="resDate" value="${DataStore.todayISO()}">
        </div>
        <div class="chw-form-field">
          <label for="resTime">Preferred Time *</label>
          <input type="time" id="resTime" value="10:30">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="resReason">Reason *</label>
          <input type="text" id="resReason" placeholder="Why does this visit need rescheduling?">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="resRemarks">Additional Remarks</label>
          <input type="text" id="resRemarks" placeholder="Optional">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Visits.confirmReschedule('${esc(visitId)}')">Submit Request</button>
      `
    );
  },

  confirmReschedule(visitId) {
    const preferredDate = document.getElementById("resDate")?.value || "";
    const preferredTime = document.getElementById("resTime")?.value || "";
    const reason = (document.getElementById("resReason")?.value || "").trim();
    const remarks = (document.getElementById("resRemarks")?.value || "").trim();
    if (!preferredDate || !preferredTime || !reason) {
      App.showToast("Missing Details", "Please enter date, time, and reason.", "warning");
      return;
    }
    DataStore.submitRescheduleRequest(visitId, { preferredDate, preferredTime, reason, remarks });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Request Submitted", "Status is Pending Approval (simulated).", "info");
    this.renderDetails(document.getElementById("mainContent"), visitId);
  }
};

window.Visits = Visits;
