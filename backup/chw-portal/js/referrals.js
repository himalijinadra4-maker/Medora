/**
 * REFERRALS.JS — MODULE 12 (CREATE REFERRAL) & MODULE 13 (REFERRAL HISTORY & TRACKING)
 * Task IDs: CHW-P1-012 & CHW-P1-013
 *
 * Internal tabs: Active Referrals | Follow-ups | History
 * CHWs cannot diagnose, prescribe tests/meds, or mark consultations/lab services Completed.
 */

const Referrals = {
  _tab: "active", // active | followups | history
  _filters: { search: "", type: "", status: "", priority: "", date: "" },
  _wizard: null,

  _statusPill(status) {
    if (["Completed", "Accepted"].includes(status)) return "success";
    if (["Rejected", "Cancelled"].includes(status)) return "danger";
    if (["Submitted", "Received", "Appointment Scheduled", "In Progress", "Pending"].includes(status)) return "warning";
    return "neutral";
  },

  _prioPill(p) {
    if (p === "Emergency" || p === "Urgent") return "danger";
    return "neutral";
  },

  render(container, tab = "active", arg = "") {
    if (!container) return;
    if (tab === "new") {
      this.renderCreateForm(container, arg);
      return;
    }
    if (tab === "view" && arg) {
      this.renderDetails(container, arg);
      return;
    }
    if (["active", "followups", "history"].includes(tab)) this._tab = tab;

    let bodyHtml = "";
    if (this._tab === "active") bodyHtml = this._renderListTab(false);
    else if (this._tab === "history") bodyHtml = this._renderListTab(true);
    else bodyHtml = this._renderFollowUpsTab();

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            <h1 class="page-heading">Referrals</h1>
            <p class="body-text">Create, track, and follow up on patient referrals.</p>
          </div>
          <button type="button" class="btn btn-primary" onclick="Referrals.startNew()" style="display:inline-flex; align-items:center; gap:6px;">
            <i data-lucide="plus" style="width:15px; height:15px;"></i>
            <span>Create Referral</span>
          </button>
        </div>

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'active' ? 'active' : ''}" onclick="Referrals.switchTab('active')">Active Referrals</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'followups' ? 'active' : ''}" onclick="Referrals.switchTab('followups')">Follow-ups</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'history' ? 'active' : ''}" onclick="Referrals.switchTab('history')">History</button>
        </div>

        ${bodyHtml}
      </div>
    `;

    this._bindListEvents(container);
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    window.location.hash = `#referrals/${tab}`;
  },

  _renderListTab(isHistory) {
    const f = this._filters;
    const esc = DataStore.escapeHtml;
    let list = DataStore.getReferrals().filter(r =>
      isHistory ? true : !["Completed", "Cancelled"].includes(r.status)
    );

    if (f.type) list = list.filter(r => r.type === f.type);
    if (f.status) list = list.filter(r => r.status === f.status);
    if (f.priority) list = list.filter(r => r.priority === f.priority);
    if (f.date) list = list.filter(r => r.referralDate === f.date);
    if (f.search) {
      const q = f.search.toLowerCase();
      list = list.filter(r => `${r.id} ${r.patientName} ${r.patientId || ""} ${r.destination || ""} ${r.reason || ""}`.toLowerCase().includes(q));
    }

    const rows = list.length
      ? list.map(r => `
          <tr class="${r.priority === 'Emergency' || r.priority === 'Urgent' ? 'is-overdue' : ''}">
            <td><strong class="font-mono" style="font-size:12px;">${esc(r.id)}</strong></td>
            <td><strong>${esc(r.patientName)}</strong><br><span class="secondary-info font-mono">${esc(r.patientId || "")}</span></td>
            <td>${esc(r.destination || r.facility)}<br><span class="secondary-info">${esc(r.type)}</span></td>
            <td style="max-width:200px;">${esc(r.reason)}</td>
            <td><span class="chw-pill ${this._prioPill(r.priority)}">${esc(r.priority || "Routine")}</span></td>
            <td>${esc(r.referralDate || "—")}</td>
            <td>
              <span class="chw-pill ${this._statusPill(r.status)}">${esc(r.status)}</span>
              ${r.syncStatus === "Pending Sync" ? `<br><span class="chw-pill warning" style="margin-top:3px;">Pending Sync</span>` : ""}
            </td>
            <td><button type="button" class="btn btn-secondary" style="padding:5px 10px; font-size:11.5px;" onclick="window.location.hash='#referrals/view/${esc(r.id)}'">View Details</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="8"><div class="chw-empty-state"><strong>No referrals found</strong></div></td></tr>`;

    return `
      <div class="chw-filter-bar five">
        <input type="text" id="refSearch" placeholder="Search patient, Medora ID, Referral ID..." value="${esc(f.search)}">
        <select id="refType"><option value="">All Types</option>${["Doctor", "Hospital", "Laboratory", "Specialist"].map(t => `<option value="${t}" ${f.type === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="refStatus"><option value="">All Statuses</option>${["Draft", "Submitted", "Received", "Accepted", "Appointment Scheduled", "In Progress", "Completed", "Rejected", "Cancelled"].map(s => `<option value="${s}" ${f.status === s ? "selected" : ""}>${s}</option>`).join("")}</select>
        <select id="refPrio"><option value="">All Priorities</option>${["Routine", "Urgent", "Emergency"].map(p => `<option value="${p}" ${f.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select>
        <input type="date" id="refDate" value="${esc(f.date)}" aria-label="Referral Date">
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead><tr><th>Referral ID</th><th>Patient</th><th>Referred To</th><th>Reason</th><th>Priority</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">
        ${list.map(r => `
          <div class="chw-hh-card ${r.priority === 'Emergency' || r.priority === 'Urgent' ? 'is-overdue' : ''}">
            <div class="chw-hh-card-head">
              <div><strong>${esc(r.patientName)}</strong><div class="secondary-info font-mono">${esc(r.id)} &bull; ${esc(r.type)}</div></div>
              <span class="chw-pill ${this._statusPill(r.status)}">${esc(r.status)}</span>
            </div>
            <div class="chw-hh-card-meta">
              <div style="grid-column:1 / -1;"><strong>To:</strong> ${esc(r.destination || r.facility)}</div>
              <div><strong>Priority:</strong> ${esc(r.priority || "Routine")}</div>
              <div><strong>Date:</strong> ${esc(r.referralDate || "—")}</div>
            </div>
            <button type="button" class="btn btn-secondary" style="width:100%;" onclick="window.location.hash='#referrals/view/${esc(r.id)}'">View Details</button>
          </div>
        `).join("")}
      </div>
    `;
  },

  _renderFollowUpsTab() {
    const list = DataStore.getReferrals().filter(r => !["Completed", "Cancelled", "Draft"].includes(r.status));
    const esc = DataStore.escapeHtml;
    if (!list.length) return `<div class="chw-empty-state chw-settings-panel"><strong>No referral follow-ups pending</strong></div>`;
    return `
      <div class="chw-section-card">
        ${list.map(r => `
          <div class="chw-list-item ${r.priority === 'Urgent' || r.priority === 'Emergency' ? 'is-urgent' : ''}">
            <div class="chw-list-main">
              <div class="chw-list-title">${esc(r.patientName)} &bull; <span class="font-mono" style="font-size:12px;">${esc(r.id)}</span></div>
              <div class="chw-list-meta">${esc(r.destination || r.facility)} &bull; Status: <strong>${esc(r.status)}</strong></div>
            </div>
            <div class="chw-visit-actions">
              <button type="button" class="btn btn-secondary" style="padding:5px 9px; font-size:11.5px;" onclick="Referrals.openFollowUpModal('${esc(r.id)}')">Record Follow-up</button>
              <button type="button" class="btn btn-secondary" style="padding:5px 9px; font-size:11.5px;" onclick="window.location.hash='#referrals/view/${esc(r.id)}'">View</button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  },

  _bindListEvents(container) {
    document.getElementById("refSearch")?.addEventListener("input", (e) => { this._filters.search = e.target.value; this.render(container, this._tab); });
    document.getElementById("refType")?.addEventListener("change", (e) => { this._filters.type = e.target.value; this.render(container, this._tab); });
    document.getElementById("refStatus")?.addEventListener("change", (e) => { this._filters.status = e.target.value; this.render(container, this._tab); });
    document.getElementById("refPrio")?.addEventListener("change", (e) => { this._filters.priority = e.target.value; this.render(container, this._tab); });
    document.getElementById("refDate")?.addEventListener("change", (e) => { this._filters.date = e.target.value; this.render(container, this._tab); });
  },

  // --------------------------------------------------------------------------
  // 2. 3-STEP CREATE REFERRAL FLOW (CHW-P1-012)
  // --------------------------------------------------------------------------
  startNew(patientId = "", prefillObs = "") {
    const first = patientId ? DataStore.getPatientById(patientId) : DataStore.getAssignedPatients()[0];
    this._wizard = {
      step: 1,
      data: {
        patientId: first ? first.id : "",
        patientName: first ? first.fullName : "",
        type: "Doctor",
        destination: "Medora Hospital — General Medicine OPD",
        department: "General Medicine",
        providerName: "Dr. Rajesh Kulkarni",
        labOrderRef: "",
        reason: "",
        symptoms: "",
        observations: prefillObs || "",
        priority: "Routine",
        documents: "",
        followUpInstructions: "",
        consentCaptured: false
      }
    };
    window.location.hash = `#referrals/new${first ? "/" + encodeURIComponent(first.id) : ""}`;
  },

  renderCreateForm(container, patientId = "") {
    if (!this._wizard) {
      this.startNew(patientId);
      return;
    }
    const w = this._wizard;
    const d = w.data;
    if (patientId && !d.patientId) d.patientId = patientId;
    const patients = DataStore.getAssignedPatients();
    const selPt = DataStore.getPatientById(d.patientId);
    const lastVit = selPt ? DataStore.getVitalsByPatient(selPt.id)[0] : null;
    const lastScr = selPt ? DataStore.getScreeningsByPatient(selPt.id)[0] : null;
    const esc = DataStore.escapeHtml;

    let stepHtml = "";
    if (w.step === 1) {
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 1 — Patient Information</h2>
        <p class="body-text" style="margin-bottom:14px;">Select the patient for this referral.</p>
        <div class="chw-form-grid">
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="rwPt">Patient *</label>
            <select id="rwPt">${patients.map(p => `<option value="${esc(p.id)}" ${d.patientId === p.id ? "selected" : ""}>${esc(p.fullName)} (${esc(p.id)})</option>`).join("")}</select>
          </div>
          ${selPt ? `
            <div class="chw-info-tile"><div class="label">Medora ID &amp; Age</div><div class="value font-mono">${esc(selPt.id)}</div><div class="sub">${esc(selPt.dobOrAge)} / ${esc(selPt.gender)}</div></div>
            <div class="chw-info-tile"><div class="label">Contact &amp; Household</div><div class="value">${esc(selPt.mobile || "—")}</div><div class="sub">Household: ${esc(selPt.householdId || "—")}</div></div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Recent Vitals &amp; Screening</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${lastVit ? `Vitals (${esc(lastVit.recordedAt)}): BP ${esc(lastVit.bpSystolic || "—")}/${esc(lastVit.bpDiastolic || "—")}, Pulse ${esc(lastVit.pulse || "—")}` : "No recent vitals."} ${lastScr ? ` | Screening: ${esc(lastScr.category)} (${esc(lastScr.resultStatus)})` : ""}</div></div>
          ` : ""}
        </div>
      `;
    } else if (w.step === 2) {
      const destLabel = d.type === "Laboratory" ? "Laboratory Name *" : (d.type === "Hospital" ? "Hospital Name *" : "Facility *");
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 2 — Referral Details</h2>
        <p class="body-text" style="margin-bottom:14px;">Select destination and priority (CHWs cannot prescribe tests or medications).</p>
        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="rwType">Referral Type *</label>
            <select id="rwType">${["Doctor", "Hospital", "Laboratory", "Specialist"].map(t => `<option value="${t}" ${d.type === t ? "selected" : ""}>${t}</option>`).join("")}</select>
          </div>
          <div class="chw-form-field">
            <label for="rwPrio">Priority *</label>
            <select id="rwPrio">${["Routine", "Urgent", "Emergency"].map(p => `<option value="${p}" ${d.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select>
          </div>
          <div class="chw-form-field">
            <label for="rwDest">${destLabel}</label>
            <input type="text" id="rwDest" value="${esc(d.destination)}" placeholder="Authorized Medora facility">
          </div>
          <div class="chw-form-field">
            <label for="rwDept">${d.type === "Specialist" ? "Specialization *" : (d.type === "Laboratory" ? "Existing Authorized Test Order (Optional)" : "Department / Service")}</label>
            <input type="text" id="rwDept" value="${esc(d.type === "Laboratory" ? d.labOrderRef : d.department)}">
          </div>
          ${d.type === "Doctor" || d.type === "Specialist" ? `
            <div class="chw-form-field" style="grid-column:1 / -1;">
              <label for="rwProvider">${d.type === "Specialist" ? "Specialist Name" : "Available Doctor"}</label>
              <input type="text" id="rwProvider" value="${esc(d.providerName || "")}" placeholder="Optional provider name">
            </div>
          ` : ""}
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="rwReason">Referral Reason *</label>
            <input type="text" id="rwReason" value="${esc(d.reason)}" placeholder="Why is this referral needed?">
          </div>
          <div class="chw-form-field">
            <label for="rwSymptoms">Patient-Reported Symptoms</label>
            <input type="text" id="rwSymptoms" value="${esc(d.symptoms)}" placeholder="Optional">
          </div>
          <div class="chw-form-field">
            <label for="rwObs">CHW Observations</label>
            <input type="text" id="rwObs" value="${esc(d.observations)}" placeholder="Optional field notes">
          </div>
          <div class="chw-form-field">
            <label for="rwDocs">Supporting Documents (Note / File ref)</label>
            <input type="text" id="rwDocs" value="${esc(d.documents)}" placeholder="Optional">
          </div>
          <div class="chw-form-field">
            <label for="rwInstr">Additional Instructions</label>
            <input type="text" id="rwInstr" value="${esc(d.followUpInstructions)}" placeholder="Optional">
          </div>
        </div>
      `;
    } else {
      const isUrgent = d.priority === "Urgent" || d.priority === "Emergency";
      const offline = DataStore.isEffectivelyOffline();
      stepHtml = `
        <h2 style="font-size:16px; font-weight:700; margin-bottom:4px;">Step 3 — Review &amp; Submit</h2>
        ${isUrgent ? `<div class="alert-box danger" style="margin-bottom:12px;"><i data-lucide="alert-triangle"></i><span><strong>${esc(d.priority)} Referral:</strong> Do not rely only on electronic referral submission. Contact your supervisor or emergency services immediately if required.</span></div>` : ""}
        ${offline ? `<div class="alert-box warning" style="margin-bottom:12px;"><i data-lucide="wifi-off"></i><span>Offline mode: referral will be queued and marked <strong>Not Delivered</strong> until synchronized online.</span></div>` : ""}
        <div class="chw-form-grid" style="margin-bottom:14px;">
          <div class="chw-info-tile"><div class="label">Patient</div><div class="value">${esc(selPt?.fullName || d.patientName)}</div><div class="sub font-mono">${esc(d.patientId)}</div></div>
          <div class="chw-info-tile"><div class="label">Destination</div><div class="value">${esc(d.destination)}</div><div class="sub">${esc(d.type)} &bull; ${esc(d.priority)}</div></div>
          <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Reason &amp; Observations</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(d.reason)} ${d.observations ? "| " + esc(d.observations) : ""}</div></div>
        </div>
        <label class="checkbox-label" style="padding:12px; border:1px solid var(--border-color); border-radius:6px; background:var(--bg-surface-secondary);">
          <input type="checkbox" id="rwConsent" ${d.consentCaptured ? "checked" : ""}>
          <span>Patient consent obtained to share necessary authorized information for this referral.</span>
        </label>
      `;
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="Referrals.switchTab('active')">
              <i data-lucide="arrow-left"></i><span>Back to Referrals</span>
            </button>
            <h1 class="page-heading">Create Referral</h1>
          </div>
        </div>
        <div class="chw-wizard-steps">
          <div class="chw-wizard-step ${w.step === 1 ? 'active' : (w.step > 1 ? 'done' : '')}"><span class="chw-wizard-num">1</span><span>Patient</span></div>
          <div class="chw-wizard-step ${w.step === 2 ? 'active' : (w.step > 2 ? 'done' : '')}"><span class="chw-wizard-num">2</span><span>Details</span></div>
          <div class="chw-wizard-step ${w.step === 3 ? 'active' : ''}"><span class="chw-wizard-num">3</span><span>Review &amp; Submit</span></div>
        </div>
        <div class="chw-settings-panel">
          ${stepHtml}
          <div class="chw-wizard-footer">
            <button type="button" class="btn btn-secondary" onclick="${w.step === 1 ? `Referrals.switchTab('active')` : 'Referrals.prevStep()'}">${w.step === 1 ? "Cancel" : "Back"}</button>
            <div class="chw-visit-actions">
              ${w.step === 3 ? `<button type="button" class="btn btn-secondary" onclick="Referrals.submit(true)">Save Draft</button>` : ""}
              <button type="button" class="btn btn-primary" onclick="${w.step === 3 ? 'Referrals.submit(false)' : 'Referrals.nextStep()'}">${w.step === 3 ? "Submit Referral" : "Continue"}</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("rwPt")?.addEventListener("change", (e) => {
      d.patientId = e.target.value;
      const p = DataStore.getPatientById(d.patientId);
      d.patientName = p ? p.fullName : "";
      this.renderCreateForm(container, d.patientId);
    });
    document.getElementById("rwType")?.addEventListener("change", (e) => {
      this._readStep();
      d.type = e.target.value;
      this.renderCreateForm(container, d.patientId);
    });
    if (window.lucide) lucide.createIcons();
  },

  _readStep() {
    const w = this._wizard;
    if (!w) return;
    const d = w.data;
    const val = (id) => (document.getElementById(id)?.value || "").trim();
    if (w.step === 1) {
      d.patientId = val("rwPt") || d.patientId;
      const p = DataStore.getPatientById(d.patientId);
      if (p) d.patientName = p.fullName;
    } else if (w.step === 2) {
      d.type = val("rwType") || d.type;
      d.priority = val("rwPrio") || d.priority;
      d.destination = val("rwDest");
      if (d.type === "Laboratory") d.labOrderRef = val("rwDept");
      else d.department = val("rwDept");
      d.providerName = val("rwProvider");
      d.reason = val("rwReason");
      d.symptoms = val("rwSymptoms");
      d.observations = val("rwObs");
      d.documents = val("rwDocs");
      d.followUpInstructions = val("rwInstr");
    } else {
      d.consentCaptured = !!document.getElementById("rwConsent")?.checked;
    }
  },

  prevStep() {
    this._readStep();
    if (this._wizard.step > 1) {
      this._wizard.step -= 1;
      this.renderCreateForm(document.getElementById("mainContent"), this._wizard.data.patientId);
    }
  },

  nextStep() {
    this._readStep();
    const w = this._wizard;
    if (w.step === 1 && !w.data.patientId) {
      App.showToast("Select Patient", "Please choose a patient.", "warning");
      return;
    }
    if (w.step === 2 && (!w.data.destination || !w.data.reason)) {
      App.showToast("Missing Details", "Destination and referral reason are required.", "warning");
      return;
    }
    w.step += 1;
    this.renderCreateForm(document.getElementById("mainContent"), w.data.patientId);
  },

  submit(isDraft) {
    this._readStep();
    const d = this._wizard.data;
    if (!isDraft && !d.consentCaptured) {
      App.showToast("Consent Required", "Confirm patient consent before submitting.", "warning");
      return;
    }
    const res = DataStore.saveReferral(d, isDraft);
    if (!res.ok) {
      App.showToast("Duplicate Warning", res.message, "warning");
      return;
    }
    this._wizard = null;
    App.updateSyncUI();
    App.showToast(isDraft ? "Draft Saved" : "Referral Saved", `${res.record.id} — ${res.record.deliveryStatus}`, isDraft ? "info" : "success");
    window.location.hash = `#referrals/view/${encodeURIComponent(res.record.id)}`;
  },

  // --------------------------------------------------------------------------
  // 3. REFERRAL DETAILS, TIMELINE & REJECTED RESUBMIT (CHW-P1-013)
  // --------------------------------------------------------------------------
  renderDetails(container, id) {
    const r = DataStore.getReferralById(id);
    if (!r) {
      container.innerHTML = `<div class="chw-empty-state"><strong>Referral not found</strong><button class="btn btn-secondary" onclick="Referrals.switchTab('active')">Back</button></div>`;
      return;
    }
    const esc = DataStore.escapeHtml;
    const isUrgent = r.priority === "Urgent" || r.priority === "Emergency";

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="Referrals.switchTab('active')">
              <i data-lucide="arrow-left"></i><span>Back to Referrals</span>
            </button>
            <h1 class="page-heading">${esc(r.patientName)} &bull; <span class="font-mono" style="font-size:15px;">${esc(r.id)}</span></h1>
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px;">
              <span class="chw-pill ${this._statusPill(r.status)}">${esc(r.status)}</span>
              <span class="chw-pill ${this._prioPill(r.priority)}">${esc(r.priority || "Routine")}</span>
              <span class="chw-pill ${r.syncStatus === 'Synced' ? 'success' : 'warning'}">${esc(r.deliveryStatus || r.syncStatus)}</span>
              <span class="chw-demo-tag">v${r.version || 1}</span>
            </div>
          </div>
          <div class="chw-visit-actions">
            <button type="button" class="btn btn-secondary" onclick="window.print()">Print Slip</button>
            <button type="button" class="btn btn-secondary" onclick="Referrals.openFollowUpModal('${esc(r.id)}')">Record Follow-up</button>
            ${r.status === "Rejected" ? `<button type="button" class="btn btn-primary" onclick="Referrals.openResubmitModal('${esc(r.id)}')">Correct &amp; Resubmit</button>` : ""}
          </div>
        </div>

        ${isUrgent ? `<div class="alert-box danger" style="margin-bottom:12px;"><i data-lucide="alert-triangle"></i><span><strong>${esc(r.priority)} Priority:</strong> Confirm direct contact with receiving facility if delivery is pending.</span></div>` : ""}
        ${r.status === "Rejected" ? `<div class="alert-box error" style="margin-bottom:12px;"><i data-lucide="x-circle"></i><span><strong>Rejected:</strong> ${esc(r.rejectionReason || "Corrections required.")}</span></div>` : ""}

        <div class="chw-settings-panel" style="margin-bottom:14px;">
          <div class="chw-form-grid">
            <div class="chw-info-tile"><div class="label">Destination</div><div class="value">${esc(r.destination || r.facility)}</div><div class="sub">${esc(r.type)} ${r.department ? "&bull; " + esc(r.department) : ""}</div></div>
            <div class="chw-info-tile"><div class="label">Receiving Response (Simulated)</div><div class="value" style="font-size:13px;">${esc(r.receivingResponse || "Awaiting response")}</div>${r.outcome ? `<div class="sub">Outcome: ${esc(r.outcome)}</div>` : ""}</div>
            <div class="chw-info-tile" style="grid-column:1 / -1;"><div class="label">Referral Reason &amp; Observations</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(r.reason)} ${r.observations ? "| " + esc(r.observations) : ""}</div></div>
            ${r.appointment ? `<div class="chw-info-tile"><div class="label">Appointment</div><div class="value">${esc(r.appointment.date)} &bull; ${esc(r.appointment.time)}</div><div class="sub">${esc(r.appointment.location || "")}</div></div>` : ""}
            <div class="chw-info-tile"><div class="label">Follow-up Instructions</div><div class="sub" style="font-size:12.5px; color:var(--text-primary);">${esc(r.followUpInstructions || "None")}</div></div>
          </div>
        </div>

        <div class="chw-settings-panel">
          <h2 style="font-size:15px; font-weight:700; margin-bottom:10px;">Referral Timeline</h2>
          ${(r.timeline || []).map(ev => `
            <div class="chw-list-item" style="padding-left:0; padding-right:0;">
              <div class="chw-list-main">
                <div class="chw-list-title">${esc(ev.event)}</div>
                <div class="chw-list-meta">${esc(ev.remarks || "Recorded.")}</div>
                <div class="secondary-info">${esc(ev.date)} ${esc(ev.time)} &bull; ${esc(ev.by)}</div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  openFollowUpModal(refId) {
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Record Referral Follow-up",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field">
          <label for="rfuMethod">Contact Method</label>
          <select id="rfuMethod"><option>Phone Call</option><option>Home Visit</option><option>SMS / Message</option></select>
        </div>
        <div class="chw-form-field">
          <label for="rfuAttended">Patient Attended? (Patient-reported)</label>
          <select id="rfuAttended"><option>Unknown</option><option>Yes</option><option>No</option></select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="rfuResp">Patient Response / Reason</label>
          <input type="text" id="rfuResp" placeholder="Short note">
        </div>
        <div class="chw-form-field">
          <label for="rfuNextDate">Next Follow-up Date (Optional)</label>
          <input type="date" id="rfuNextDate">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Referrals.submitFollowUp('${esc(refId)}')">Save Follow-up</button>
      `
    );
  },

  submitFollowUp(refId) {
    DataStore.recordReferralFollowUp(refId, {
      method: document.getElementById("rfuMethod")?.value || "Phone Call",
      attended: document.getElementById("rfuAttended")?.value || "Unknown",
      response: (document.getElementById("rfuResp")?.value || "").trim(),
      nextFollowUpDate: document.getElementById("rfuNextDate")?.value || ""
    });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Follow-up Recorded", "Patient-reported attendance saved separately from facility confirmation.", "success");
    this.renderDetails(document.getElementById("mainContent"), refId);
  },

  openResubmitModal(refId) {
    const r = DataStore.getReferralById(refId);
    if (!r) return;
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Correct & Resubmit Referral",
      `
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="resubReason">Updated Referral Reason *</label>
          <input type="text" id="resubReason" value="${esc(r.reason)}">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="resubObs">Updated Observations</label>
          <input type="text" id="resubObs" value="${esc(r.observations || "")}">
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="resubInstr">Instructions</label>
          <input type="text" id="resubInstr" value="${esc(r.followUpInstructions || "")}">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-primary" onclick="Referrals.confirmResubmit('${esc(refId)}')">Resubmit</button>
      `
    );
  },

  confirmResubmit(refId) {
    DataStore.resubmitRejectedReferral(refId, {
      reason: (document.getElementById("resubReason")?.value || "").trim(),
      observations: (document.getElementById("resubObs")?.value || "").trim(),
      instructions: (document.getElementById("resubInstr")?.value || "").trim()
    });
    App.closeModal();
    App.updateSyncUI();
    App.showToast("Resubmitted", "Original version preserved and updated referral resubmitted.", "success");
    this.renderDetails(document.getElementById("mainContent"), refId);
  }
};

window.Referrals = Referrals;
