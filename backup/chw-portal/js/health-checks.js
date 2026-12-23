/**
 * HEALTH-CHECKS.JS — MODULE 08 (VITALS COLLECTION) & MODULE 09 (HEALTH SCREENING)
 * Task IDs: CHW-P1-008 & CHW-P1-009
 *
 * SAFETY NOTICE:
 * - No medical thresholds or clinical diagnosis rules are invented here.
 * - Because no approved clinical rules API is connected, readings display
 *   "Clinical assessment unavailable" and screenings are marked for clinical review.
 * - Offline escalations are never shown as delivered.
 */

const HealthChecks = {
  _tab: "vitals", // vitals | screening | history
  _selectedPatientId: "",
  _activeVisitId: "",
  _activeCategory: "", // "" | Hypertension | Diabetes | Pregnancy | Nutrition | Child Health
  _patientSearch: "",
  _historyFilters: { patient: "", from: "", to: "", type: "", category: "", status: "" },
  _vitalsDraft: null,
  _rechecks: [],

  CATEGORIES: [
    { id: "Hypertension", icon: "heart-pulse", label: "Hypertension" },
    { id: "Diabetes", icon: "droplet", label: "Diabetes" },
    { id: "Pregnancy", icon: "baby", label: "Pregnancy" },
    { id: "Nutrition", icon: "apple", label: "Nutrition" },
    { id: "Child Health", icon: "smile", label: "Child Health" }
  ],

  openFromVisit(visitId, patientId, tab = "vitals") {
    this._activeVisitId = visitId || "";
    this._selectedPatientId = patientId || "";
    this._tab = tab || "vitals";
    this._activeCategory = "";
    window.location.hash = `#health-checks/${this._tab}/${encodeURIComponent(this._selectedPatientId)}`;
  },

  render(container, tab = "vitals", patientId = "") {
    if (!container) return;
    if (["vitals", "screening", "history"].includes(tab)) this._tab = tab;
    if (patientId) {
      this._selectedPatientId = patientId;
    } else if (window.location.hash === "#health-checks" || window.location.hash === "#health-checks/vitals" || window.location.hash === "#health-checks/screening") {
      this._selectedPatientId = "";
    }

    const offline = DataStore.isEffectivelyOffline();
    const esc = DataStore.escapeHtml;

    let bodyHtml = "";
    if (this._tab === "history") {
      bodyHtml = this._renderHistoryTab();
    } else if (!this._selectedPatientId) {
      bodyHtml = this._renderPatientList();
    } else {
      bodyHtml = this._renderPatientPicker() + (this._tab === "vitals" ? this._renderVitalsTab() : this._renderScreeningTab());
    }

    container.innerHTML = `
      <div class="fade-in">
        <div class="content-header" style="margin-bottom:12px;">
          <div class="content-title-group">
            ${this._activeVisitId ? `
              <button type="button" class="chw-back-link" style="margin-bottom:6px;" onclick="HealthChecks.returnToVisit()">
                <i data-lucide="arrow-left"></i><span>Back to Home Visit (${esc(this._activeVisitId)})</span>
              </button>
            ` : ""}
            <h1 class="page-heading">Health Checks</h1>
            <p class="body-text">Vitals collection, screening records, and check history.</p>
          </div>
          <span class="chw-demo-tag">Clinical Rules: Demo</span>
        </div>

        ${offline ? `
          <div class="alert-box warning" style="margin-bottom:12px;">
            <i data-lucide="wifi-off"></i>
            <span><strong>Offline Mode:</strong> Readings and screenings will be saved locally as Pending Sync. Urgent warnings are never hidden offline.</span>
          </div>
        ` : ""}

        <div class="chw-tabs-bar" style="background:var(--card-bg); padding:0 12px; border:1px solid var(--border-color); border-radius:var(--radius-lg); margin-bottom:14px;">
          <button type="button" class="chw-tab-btn ${this._tab === 'vitals' ? 'active' : ''}" onclick="HealthChecks.switchTab('vitals')">Record Vitals</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'screening' ? 'active' : ''}" onclick="HealthChecks.switchTab('screening')">Health Screening</button>
          <button type="button" class="chw-tab-btn ${this._tab === 'history' ? 'active' : ''}" onclick="HealthChecks.switchTab('history')">History</button>
        </div>

        ${bodyHtml}
      </div>
    `;

    this._bindEvents(container);
    if (window.lucide) lucide.createIcons();
  },

  switchTab(tab) {
    this._tab = tab;
    this._activeCategory = "";
    if (this._selectedPatientId) {
      window.location.hash = `#health-checks/${tab}/${encodeURIComponent(this._selectedPatientId)}`;
    } else {
      window.location.hash = `#health-checks/${tab}`;
    }
  },

  selectPatient(patientId) {
    this._selectedPatientId = patientId;
    this._activeCategory = "";
    window.location.hash = `#health-checks/${this._tab}/${encodeURIComponent(patientId)}`;
  },

  clearPatient() {
    this._selectedPatientId = "";
    this._activeCategory = "";
    window.location.hash = `#health-checks/${this._tab}`;
  },

  _renderPatientList() {
    const patients = DataStore.getAssignedPatients();
    const esc = DataStore.escapeHtml;
    const q = this._patientSearch.trim().toLowerCase();
    const list = q
      ? patients.filter(p => `${p.id} ${p.fullName} ${p.mobile || ""} ${p.householdId || ""}`.toLowerCase().includes(q))
      : patients;

    const rows = list.length ? list.map(p => {
      const lastVit = DataStore.getVitalsByPatient(p.id).filter(v => !v.isDraft)[0];
      const lastScr = DataStore.getScreeningsByPatient(p.id)[0];
      return `
        <tr>
          <td><strong class="font-mono" style="font-size:12px;">${esc(p.id)}</strong></td>
          <td><strong>${esc(p.fullName)}</strong></td>
          <td>${esc(p.dobOrAge)} / ${esc(p.gender)}</td>
          <td>${esc(p.householdId || "—")}</td>
          <td>${lastVit ? esc(lastVit.recordedAt) : "None yet"}</td>
          <td>${lastScr ? `${esc(lastScr.category)} (${esc(lastScr.resultStatus)})` : "None yet"}</td>
          <td style="text-align:right;">
            <button type="button" class="btn btn-primary" style="height:30px; padding:0 12px; font-size:11.5px;" onclick="HealthChecks.selectPatient('${esc(p.id)}')">
              Details
            </button>
          </td>
        </tr>
      `;
    }).join("") : `<tr><td colspan="7"><div class="chw-empty-state"><strong>No patients found</strong><span>Try another name, Medora ID, mobile, or household.</span></div></td></tr>`;

    const mobileCards = list.length ? list.map(p => {
      const lastVit = DataStore.getVitalsByPatient(p.id).filter(v => !v.isDraft)[0];
      return `
        <div class="chw-hh-card">
          <div class="chw-hh-card-head">
            <div><strong>${esc(p.fullName)}</strong><div class="secondary-info font-mono">${esc(p.id)}</div></div>
            <span class="dash-v2-status-pill default">${esc(p.dobOrAge)} / ${esc(p.gender)}</span>
          </div>
          <div class="chw-hh-card-meta">
            <div><strong>Household:</strong> ${esc(p.householdId || "—")}</div>
            <div><strong>Last Vitals:</strong> ${lastVit ? esc(lastVit.recordedAt) : "None yet"}</div>
          </div>
          <button type="button" class="btn btn-primary" style="width:100%;" onclick="HealthChecks.selectPatient('${esc(p.id)}')">Details</button>
        </div>
      `;
    }).join("") : `<div class="chw-hh-card chw-empty-state"><strong>No patients found</strong></div>`;

    return `
      <div class="chw-filter-bar" style="grid-template-columns: 1fr;">
        <input type="text" id="hcPtSearch" placeholder="Search patient by Medora ID, name, mobile or household..." value="${esc(this._patientSearch)}">
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead>
            <tr>
              <th>Medora ID</th>
              <th>Patient Name</th>
              <th>Age / Gender</th>
              <th>Household</th>
              <th>Last Vitals</th>
              <th>Last Screening</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="chw-mobile-cards">${mobileCards}</div>
    `;
  },

  returnToVisit() {
    const vid = this._activeVisitId;
    this._activeVisitId = "";
    if (vid) {
      window.location.hash = `#visits/record/${encodeURIComponent(vid)}`;
    } else {
      window.location.hash = "#visits";
    }
  },

  _renderPatientPicker() {
    const patients = DataStore.getAssignedPatients();
    const sel = DataStore.getPatientById(this._selectedPatientId);
    const lastVit = sel ? DataStore.getVitalsByPatient(sel.id).filter(v => !v.isDraft)[0] : null;
    const esc = DataStore.escapeHtml;

    const q = this._patientSearch.trim().toLowerCase();
    const opts = q
      ? patients.filter(p => `${p.id} ${p.fullName} ${p.mobile || ""} ${p.householdId || ""}`.toLowerCase().includes(q))
      : patients;

    return `
      <div class="chw-settings-panel" style="margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:${sel ? '10px' : '0'};">
          <button type="button" class="chw-back-link" style="margin-bottom:0;" onclick="HealthChecks.clearPatient()">
            <i data-lucide="arrow-left"></i><span>Back to Patient List</span>
          </button>
          <div class="chw-form-field" style="min-width:220px;">
            <select id="hcPtSelect" aria-label="Switch patient">
              ${opts.map(p => `<option value="${esc(p.id)}" ${p.id === this._selectedPatientId ? "selected" : ""}>${esc(p.fullName)} (${esc(p.id)})</option>`).join("")}
            </select>
          </div>
        </div>
        ${sel ? `
          <div style="display:flex; gap:14px; flex-wrap:wrap; font-size:12.5px; color:var(--text-secondary); padding-top:10px; border-top:1px solid var(--border-color);">
            <div><strong style="color:var(--text-primary);">${esc(sel.fullName)}</strong> &bull; <span class="font-mono">${esc(sel.id)}</span></div>
            <div>${esc(sel.dobOrAge)} / ${esc(sel.gender)}</div>
            <div>Household: <strong>${esc(sel.householdId || "—")}</strong></div>
            <div>Last vitals: <strong>${lastVit ? esc(lastVit.recordedAt) : "None yet"}</strong></div>
          </div>
        ` : ""}
      </div>
    `;
  },

  // --------------------------------------------------------------------------
  // 1. RECORD VITALS (CHW-P1-008)
  // --------------------------------------------------------------------------
  _renderVitalsTab() {
    const prof = DataStore.getProfile();
    const esc = DataStore.escapeHtml;
    const nowLocal = new Date().toISOString().slice(0, 16);
    const d = this._vitalsDraft || {
      recordedAt: nowLocal,
      bpSystolic: "", bpDiastolic: "", pulse: "",
      temp: "", tempUnit: "C",
      heightCm: "", weightKg: "", spo2: "",
      bloodSugar: "", sugarUnit: "mg/dL", sugarType: "Random",
      notes: "", unavailableReason: ""
    };
    const bmi = this._calcBmi(d.heightCm, d.weightKg);
    const history = DataStore.getVitalsByPatient(this._selectedPatientId).filter(v => !v.isDraft);

    return `
      <!-- 2-COLUMN NURSE PORTAL VITALS LAYOUT -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap:18px; align-items:start;">

        <!-- LEFT: ENTER NEW VITAL OBSERVATIONS -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="heart-pulse"></i> Enter New Vital Observations</div>
            <span class="secondary-info">Clinical Rules: Demo</span>
          </div>
          <div class="portal-card-body">
            <div class="alert-box info" style="margin-bottom:14px;">
              <i data-lucide="info"></i>
              <span><strong>Clinical assessment unavailable:</strong> Partial or full readings may be recorded without automatic classification.</span>
            </div>

            <div style="font-size:11.5px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); letter-spacing:0.4px; margin-bottom:10px;">
              Core Observations
            </div>

            <div class="chw-form-grid">
              <div class="chw-form-field">
                <label for="vitSys">Systolic BP (mmHg)</label>
                <input type="number" id="vitSys" min="40" max="300" step="1" value="${esc(d.bpSystolic)}" placeholder="e.g. 120">
              </div>
              <div class="chw-form-field">
                <label for="vitDia">Diastolic BP (mmHg)</label>
                <input type="number" id="vitDia" min="20" max="200" step="1" value="${esc(d.bpDiastolic)}" placeholder="e.g. 80">
              </div>
              <div class="chw-form-field">
                <label for="vitPulse">Pulse / Heart Rate (bpm)</label>
                <input type="number" id="vitPulse" min="25" max="250" step="1" value="${esc(d.pulse)}" placeholder="e.g. 76">
              </div>
              <div class="chw-form-field">
                <label for="vitSpo2">Oxygen Saturation SpO2 (%)</label>
                <input type="number" id="vitSpo2" min="40" max="100" step="1" value="${esc(d.spo2)}" placeholder="e.g. 98">
              </div>
              <div class="chw-form-field">
                <label for="vitTemp">Temperature</label>
                <div class="chw-unit-row">
                  <input type="number" id="vitTemp" step="0.1" value="${esc(d.temp)}" placeholder="e.g. 36.8">
                  <select id="vitTempUnit">
                    <option value="C" ${d.tempUnit === "C" ? "selected" : ""}>°C</option>
                    <option value="F" ${d.tempUnit === "F" ? "selected" : ""}>°F</option>
                  </select>
                </div>
              </div>
              <div class="chw-form-field">
                <label for="vitSugar">Blood Sugar</label>
                <div class="chw-unit-row">
                  <input type="number" id="vitSugar" step="0.1" value="${esc(d.bloodSugar)}" placeholder="e.g. 110">
                  <select id="vitSugarUnit">
                    <option value="mg/dL" ${d.sugarUnit === "mg/dL" ? "selected" : ""}>mg/dL</option>
                    <option value="mmol/L" ${d.sugarUnit === "mmol/L" ? "selected" : ""}>mmol/L</option>
                  </select>
                </div>
              </div>
              <div class="chw-form-field">
                <label for="vitSugarType">Blood Sugar Type</label>
                <select id="vitSugarType">
                  ${["Fasting", "Random", "Post-meal", "Unknown"].map(t => `<option value="${t}" ${d.sugarType === t ? "selected" : ""}>${t}</option>`).join("")}
                </select>
              </div>
              <div class="chw-form-field">
                <label>Calculated BMI (Auto)</label>
                <input type="text" id="vitBmiDisplay" value="${bmi ? bmi : 'Enter height & weight'}" readonly>
              </div>
              <div class="chw-form-field">
                <label for="vitHeight">Height (cm)</label>
                <input type="number" id="vitHeight" min="30" max="250" step="0.1" value="${esc(d.heightCm)}" placeholder="e.g. 165">
              </div>
              <div class="chw-form-field">
                <label for="vitWeight">Weight (kg)</label>
                <input type="number" id="vitWeight" min="0.5" max="300" step="0.1" value="${esc(d.weightKg)}" placeholder="e.g. 64">
              </div>
              <div class="chw-form-field">
                <label for="vitDate">Date &amp; Time</label>
                <input type="datetime-local" id="vitDate" value="${esc(d.recordedAt || nowLocal)}">
              </div>
              <div class="chw-form-field">
                <label>Recorded By</label>
                <input type="text" value="${esc(prof.name)} (${esc(prof.id)})" readonly>
              </div>
              <div class="chw-form-field" style="grid-column:1 / -1;">
                <label for="vitNotes">Measurement Notes</label>
                <input type="text" id="vitNotes" value="${esc(d.notes || "")}" placeholder="Optional context">
              </div>
              <div class="chw-form-field" style="grid-column:1 / -1;">
                <label for="vitUnavail">Reason for Unavailable Measurements</label>
                <input type="text" id="vitUnavail" value="${esc(d.unavailableReason || "")}" placeholder="e.g. Thermometer unavailable">
              </div>
            </div>

            ${this._rechecks.length ? `
              <div style="margin-top:12px; padding:10px 12px; background:var(--bg-surface-secondary); border:1px solid var(--border-color); border-radius:6px; font-size:12px;">
                <strong>Preserved Recheck Readings (${this._rechecks.length}):</strong>
                ${this._rechecks.map(r => `<div class="secondary-info">Saved at ${esc(r.time)}: BP ${esc(r.bp || "—")}, Pulse ${esc(r.pulse || "—")}, Temp ${esc(r.temp || "—")}, SpO2 ${esc(r.spo2 || "—")}</div>`).join("")}
              </div>
            ` : ""}

            <div class="chw-wizard-footer">
              <div class="chw-visit-actions">
                ${this._activeVisitId ? `<button type="button" class="btn btn-secondary" onclick="HealthChecks.returnToVisit()">Back to Visit</button>` : ""}
                <button type="button" class="btn btn-secondary" id="vitRecheckBtn">Recheck</button>
                <button type="button" class="btn btn-secondary" id="vitEscalateBtn">Escalate</button>
                <button type="button" class="btn btn-secondary" onclick="Referrals.startNew(HealthChecks._selectedPatientId)">Referral</button>
              </div>
              <div class="chw-visit-actions">
                <button type="button" class="btn btn-secondary" id="vitSaveDraftBtn">Save Draft</button>
                <button type="button" class="btn btn-primary" id="vitReviewSaveBtn">Save Vitals</button>
              </div>
            </div>
          </div>
        </div>

        <!-- RIGHT: RECENT VITALS HISTORY -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="history"></i> Recent Vitals History</div>
            <span class="secondary-info">${history.length} record(s)</span>
          </div>
          <div class="portal-card-body p-0">
            ${history.length ? `
              <div class="chw-table-wrap" style="border:none; border-radius:0; box-shadow:none;">
                <table class="chw-table" style="min-width:100%;">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>BP</th>
                      <th>Pulse / SpO2</th>
                      <th>Temp</th>
                      <th>Sugar</th>
                      <th>Sync</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${history.map(v => `
                      <tr>
                        <td>${esc(v.recordedAt)}</td>
                        <td><strong>${esc(v.bpSystolic || "—")}/${esc(v.bpDiastolic || "—")}</strong></td>
                        <td>${esc(v.pulse || "—")} / ${esc(v.spo2 || "—")}%</td>
                        <td>${esc(v.temp || "—")}°${esc(v.tempUnit || "C")}</td>
                        <td>${esc(v.bloodSugar || "—")} ${esc(v.sugarUnit || "")}</td>
                        <td><span class="badge-status ${v.syncStatus === 'Synced' ? 'status-ready' : 'status-pending'}">${esc(v.syncStatus)}</span></td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            ` : `<div class="chw-empty-state"><i data-lucide="heart-pulse"></i><strong>No vitals recorded yet</strong><span>Saved readings for this patient will appear here.</span></div>`}
          </div>
        </div>

      </div>
    `;
  },

  _calcBmi(h, w) {
    const hNum = parseFloat(h);
    const wNum = parseFloat(w);
    if (!hNum || !wNum || hNum < 30 || wNum <= 0) return "";
    const hm = hNum / 100;
    return (wNum / (hm * hm)).toFixed(1);
  },

  _readVitalsForm() {
    const v = (id) => (document.getElementById(id)?.value || "").trim();
    return {
      recordedAt: v("vitDate") || new Date().toISOString().slice(0, 16),
      bpSystolic: v("vitSys"),
      bpDiastolic: v("vitDia"),
      pulse: v("vitPulse"),
      spo2: v("vitSpo2"),
      temp: v("vitTemp"),
      tempUnit: v("vitTempUnit") || "C",
      bloodSugar: v("vitSugar"),
      sugarUnit: v("vitSugarUnit") || "mg/dL",
      sugarType: v("vitSugarType") || "Random",
      heightCm: v("vitHeight"),
      weightKg: v("vitWeight"),
      bmi: this._calcBmi(v("vitHeight"), v("vitWeight")),
      notes: v("vitNotes"),
      unavailableReason: v("vitUnavail")
    };
  },

  _validateVitals(d) {
    const checkNum = (val, min, max, label) => {
      if (val === "") return null;
      const n = Number(val);
      if (isNaN(n) || n < min || n > max) return `${label} must be between ${min} and ${max}.`;
      return null;
    };
    const errors = [
      checkNum(d.bpSystolic, 40, 300, "Systolic BP"),
      checkNum(d.bpDiastolic, 20, 200, "Diastolic BP"),
      checkNum(d.pulse, 25, 250, "Pulse rate"),
      checkNum(d.spo2, 40, 100, "SpO2"),
      d.temp !== "" ? (d.tempUnit === "F" ? checkNum(d.temp, 86, 113, "Temperature (°F)") : checkNum(d.temp, 30, 45, "Temperature (°C)")) : null,
      checkNum(d.heightCm, 30, 250, "Height"),
      checkNum(d.weightKg, 0.5, 300, "Weight"),
      checkNum(d.bloodSugar, 1, 1000, "Blood sugar")
    ].filter(Boolean);

    if (d.bpSystolic !== "" && d.bpDiastolic !== "" && Number(d.bpSystolic) <= Number(d.bpDiastolic)) {
      errors.push("Systolic BP must be higher than Diastolic BP.");
    }
    const anyMeasured = [d.bpSystolic, d.bpDiastolic, d.pulse, d.spo2, d.temp, d.bloodSugar, d.heightCm, d.weightKg].some(x => x !== "");
    if (!anyMeasured && !d.unavailableReason) {
      errors.push("Enter at least one measurement or provide a reason for unavailable measurements.");
    }
    return errors;
  },

  // --------------------------------------------------------------------------
  // 2. HEALTH SCREENING (CHW-P1-009)
  // --------------------------------------------------------------------------
  _renderScreeningTab() {
    const pt = DataStore.getPatientById(this._selectedPatientId);
    if (!pt) return `<div class="chw-empty-state"><strong>Select a patient first</strong></div>`;
    const esc = DataStore.escapeHtml;

    if (!this._activeCategory) {
      const existing = DataStore.getScreeningsByPatient(pt.id);
      return `
        <div class="chw-screening-grid">
          ${this.CATEGORIES.map(c => {
            const recs = existing.filter(s => s.category === c.id);
            const last = recs[0] || null;
            return `
              <div class="chw-screening-tile">
                <div class="chw-screening-tile-head">
                  <div class="chw-screening-icon"><i data-lucide="${c.icon}" style="width:18px; height:18px;"></i></div>
                  <span class="chw-pill ${last ? (last.isDraft ? 'warning' : 'neutral') : 'neutral'}">
                    ${last ? (last.isDraft ? "Draft" : esc(last.resultStatus)) : "Not Started"}
                  </span>
                </div>
                <div style="font-size:14px; font-weight:700; color:var(--text-primary);">${c.label}</div>
                <div class="secondary-info">
                  Last: ${last ? esc(last.recordedAt) : "Never"}<br>
                  ${last && last.nextDueDate ? `Next due: ${esc(last.nextDueDate)}` : "Protocol version: v1.0-demo"}
                </div>
                <button type="button" class="btn btn-primary" style="margin-top:auto;" onclick="HealthChecks.startScreening('${c.id}')">
                  ${last && last.isDraft ? "Continue Screening" : "Start Screening"}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    const lastVit = DataStore.getVitalsByPatient(pt.id).filter(v => !v.isDraft)[0];
    const recentNote = lastVit
      ? `Auto-filled recent vitals (${lastVit.recordedAt}): BP ${lastVit.bpSystolic || "—"}/${lastVit.bpDiastolic || "—"}, Sugar ${lastVit.bloodSugar || "—"} ${lastVit.sugarUnit || ""}, Wt ${lastVit.weightKg || "—"} kg`
      : "No recent vitals recorded yet.";

    return `
      <div class="chw-settings-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
          <div>
            <button type="button" class="chw-back-link" style="margin-bottom:4px;" onclick="HealthChecks.startScreening('')">
              <i data-lucide="arrow-left"></i><span>All Screening Categories</span>
            </button>
            <h2 style="font-size:16px; font-weight:700;">${esc(this._activeCategory)} Screening</h2>
            <span class="secondary-info">Questionnaire version: v1.0-demo (pending approved clinical protocol)</span>
          </div>
        </div>

        <div class="alert-box info" style="margin-bottom:14px;">
          <i data-lucide="info"></i>
          <span>${esc(recentNote)}</span>
        </div>

        <div class="chw-form-grid">
          <div class="chw-form-field">
            <label for="scrHistory">Known Previous History?</label>
            <select id="scrHistory"><option>Unknown</option><option>No</option><option>Yes</option></select>
          </div>
          <div class="chw-form-field">
            <label for="scrMeds">Currently on Medication / Care?</label>
            <select id="scrMeds"><option>Unknown</option><option>No</option><option>Yes</option></select>
          </div>
          <div class="chw-form-field">
            <label for="scrSymptoms">Any Symptoms or Concerns Reported?</label>
            <select id="scrSymptoms"><option>No</option><option>Yes</option><option>Unknown</option></select>
          </div>
          <div class="chw-form-field">
            <label for="scrDanger">Approved Danger-Sign Questions Flagged?</label>
            <select id="scrDanger"><option>No</option><option>Yes</option><option>Unknown</option></select>
          </div>
          <div class="chw-form-field" style="grid-column:1 / -1;">
            <label for="scrNotes">Observations &amp; Additional Notes</label>
            <input type="text" id="scrNotes" placeholder="Simple field observations (no diagnosis or prescriptions)">
          </div>
          <div class="chw-form-field">
            <label for="scrResult">Screening Result Status *</label>
            <select id="scrResult">
              <option>No immediate concern identified</option>
              <option>Follow-up required</option>
              <option>Further assessment required</option>
              <option>Urgent attention required</option>
              <option>Incomplete assessment</option>
            </select>
          </div>
          <div class="chw-form-field">
            <label for="scrNextDue">Next Screening Due Date (Optional)</label>
            <input type="date" id="scrNextDue">
          </div>
        </div>

        <div class="chw-wizard-footer">
          <div class="chw-visit-actions">
            ${this._activeVisitId ? `<button type="button" class="btn btn-secondary" onclick="HealthChecks.returnToVisit()">Return to Home Visit</button>` : ""}
            <button type="button" class="btn btn-secondary" id="scrEscalateBtn">Escalate to Healthcare Team</button>
            <button type="button" class="btn btn-secondary" id="scrTaskBtn">Create Follow-up Task</button>
          </div>
          <div class="chw-visit-actions">
            <button type="button" class="btn btn-secondary" id="scrSaveDraftBtn">Save Draft</button>
            <button type="button" class="btn btn-primary" id="scrSaveBtn">Save Screening</button>
          </div>
        </div>
      </div>
    `;
  },

  startScreening(cat) {
    this._activeCategory = cat;
    this.render(document.getElementById("mainContent"), "screening", this._selectedPatientId);
  },

  // --------------------------------------------------------------------------
  // 3. COMBINED HEALTH CHECK HISTORY
  // --------------------------------------------------------------------------
  _renderHistoryTab() {
    const f = this._historyFilters;
    const esc = DataStore.escapeHtml;
    const patients = DataStore.getAssignedPatients();
    let list = DataStore.getAllHealthChecks();

    if (f.patient) list = list.filter(x => x.patientId === f.patient);
    if (f.type) list = list.filter(x => x.checkType === f.type);
    if (f.category) list = list.filter(x => x.category === f.category);
    if (f.status) list = list.filter(x => x.resultStatus.toLowerCase().includes(f.status.toLowerCase()));
    if (f.from) list = list.filter(x => (x.recordedAt || "").slice(0, 10) >= f.from);
    if (f.to) list = list.filter(x => (x.recordedAt || "").slice(0, 10) <= f.to);

    const rowsHtml = list.length
      ? list.map(x => `
          <tr>
            <td>${esc(x.recordedAt)}</td>
            <td><strong>${esc(x.patientName)}</strong></td>
            <td class="font-mono" style="font-size:12px;">${esc(x.patientId)}</td>
            <td>${esc(x.checkType)}</td>
            <td>${esc(x.category)}</td>
            <td>${esc(x.resultStatus)}</td>
            <td>${esc(x.recordedBy)}</td>
            <td><span class="chw-pill ${x.syncStatus === 'Synced' ? 'success' : 'warning'}">${esc(x.syncStatus)}</span></td>
            <td><button type="button" class="btn btn-secondary" style="padding:4px 9px; font-size:11.5px;" onclick="HealthChecks.viewHistoryItem('${esc(x.id)}', '${esc(x.checkType)}')">View</button></td>
          </tr>
        `).join("")
      : `<tr><td colspan="9"><div class="chw-empty-state"><strong>No health check records found</strong></div></td></tr>`;

    return `
      <div class="chw-filter-bar five">
        <select id="hcHistPt"><option value="">All Patients</option>${patients.map(p => `<option value="${esc(p.id)}" ${f.patient === p.id ? "selected" : ""}>${esc(p.fullName)}</option>`).join("")}</select>
        <input type="date" id="hcHistFrom" value="${esc(f.from)}" aria-label="From date">
        <select id="hcHistType"><option value="">All Types</option><option value="Vitals" ${f.type === "Vitals" ? "selected" : ""}>Vitals</option><option value="Screening" ${f.type === "Screening" ? "selected" : ""}>Screening</option></select>
        <select id="hcHistCat"><option value="">All Categories</option><option value="Vital Signs">Vital Signs</option>${this.CATEGORIES.map(c => `<option value="${c.id}" ${f.category === c.id ? "selected" : ""}>${c.id}</option>`).join("")}</select>
        <input type="text" id="hcHistStatus" placeholder="Filter status..." value="${esc(f.status)}">
      </div>
      <div class="chw-table-wrap">
        <table class="chw-table">
          <thead>
            <tr>
              <th>Date &amp; Time</th>
              <th>Patient</th>
              <th>Medora ID</th>
              <th>Check Type</th>
              <th>Category</th>
              <th>Result / Status</th>
              <th>Recorded By</th>
              <th>Sync Status</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  },

  viewHistoryItem(id, type) {
    const rec = DataStore.getAllHealthChecks().find(x => x.id === id && x.checkType === type);
    if (!rec) return;
    const esc = DataStore.escapeHtml;
    const r = rec.raw;
    const body = type === "Vitals"
      ? `<div class="chw-form-grid" style="font-size:13px;">
          <div><div class="secondary-info">BP</div><strong>${esc(r.bpSystolic || "—")}/${esc(r.bpDiastolic || "—")} mmHg</strong></div>
          <div><div class="secondary-info">Pulse / SpO2</div><strong>${esc(r.pulse || "—")} bpm / ${esc(r.spo2 || "—")}%</strong></div>
          <div><div class="secondary-info">Temperature</div><strong>${esc(r.temp || "—")} °${esc(r.tempUnit || "C")}</strong></div>
          <div><div class="secondary-info">Blood Sugar</div><strong>${esc(r.bloodSugar || "—")} ${esc(r.sugarUnit || "")} (${esc(r.sugarType || "")})</strong></div>
          <div><div class="secondary-info">Height / Weight / BMI</div><strong>${esc(r.heightCm || "—")} cm / ${esc(r.weightKg || "—")} kg / ${esc(r.bmi || "—")}</strong></div>
          <div><div class="secondary-info">Notes</div><span>${esc(r.notes || "—")}</span></div>
        </div>`
      : `<div style="font-size:13px; line-height:1.6;">
          <strong>${esc(r.category)}</strong> (${esc(r.questionnaireVersion)})<br>
          Result: <strong>${esc(r.resultStatus)}</strong><br>
          Notes: ${esc(r.notes || "—")}
        </div>`;
    App.openModal(`${type} Record — ${rec.patientName}`, body, `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`);
  },

  _openEscalationModal(sourceType) {
    const pt = DataStore.getPatientById(this._selectedPatientId);
    if (!pt) return;
    const offline = DataStore.isEffectivelyOffline();
    const esc = DataStore.escapeHtml;
    App.openModal(
      "Escalate to Healthcare Team",
      `
      ${offline ? `<div class="alert-box danger" style="margin-bottom:12px;"><i data-lucide="wifi-off"></i><span><strong>Offline Warning:</strong> This escalation will be queued and is <strong>not delivered yet</strong>. Please call your assigned supervisor directly if urgent.</span></div>` : ""}
      <div class="chw-form-grid">
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="escRecipient">Recipient</label>
          <select id="escRecipient">
            <option>Assigned Supervisor (Dr. Rajesh Kulkarni)</option>
            <option>Medora Triage Team</option>
            <option>On-Call Nurse Desk</option>
          </select>
        </div>
        <div class="chw-form-field" style="grid-column:1 / -1;">
          <label for="escReason">Reason for Escalation *</label>
          <input type="text" id="escReason" placeholder="Briefly describe why urgent review is needed">
        </div>
      </div>
      `,
      `
        <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button type="button" class="btn btn-danger" onclick="HealthChecks.confirmEscalation('${esc(sourceType)}')">Submit Escalation</button>
      `
    );
  },

  confirmEscalation(sourceType) {
    const pt = DataStore.getPatientById(this._selectedPatientId);
    const reason = (document.getElementById("escReason")?.value || "").trim();
    const recipient = document.getElementById("escRecipient")?.value || "Assigned Supervisor";
    if (!reason) {
      App.showToast("Reason Required", "Please describe the reason for escalation.", "warning");
      return;
    }
    const created = DataStore.createEscalation({
      patientId: pt.id,
      patientName: pt.fullName,
      reason,
      recipient,
      sourceType,
      sourceId: this._activeVisitId || ""
    });
    App.closeModal();
    App.updateSyncUI();
    App.showToast(
      created.deliveryStatus.includes("Offline") ? "Escalation Queued (Not Delivered)" : "Escalation Sent (Simulated)",
      created.deliveryStatus,
      created.deliveryStatus.includes("Offline") ? "warning" : "success"
    );
  },

  _bindEvents(container) {
    document.getElementById("hcPtSearch")?.addEventListener("input", (e) => {
      this._patientSearch = e.target.value;
      this.render(container, this._tab, this._selectedPatientId);
    });
    document.getElementById("hcPtSelect")?.addEventListener("change", (e) => {
      this._selectedPatientId = e.target.value;
      this.render(container, this._tab, this._selectedPatientId);
    });

    // Live BMI update
    ["vitHeight", "vitWeight"].forEach(id => {
      document.getElementById(id)?.addEventListener("input", () => {
        const bmi = this._calcBmi(document.getElementById("vitHeight")?.value, document.getElementById("vitWeight")?.value);
        const out = document.getElementById("vitBmiDisplay");
        if (out) out.value = bmi || "Enter height & weight";
      });
    });

    document.getElementById("vitRecheckBtn")?.addEventListener("click", () => {
      const d = this._readVitalsForm();
      this._rechecks.push({
        time: new Date().toLocaleTimeString(),
        bp: d.bpSystolic && d.bpDiastolic ? `${d.bpSystolic}/${d.bpDiastolic}` : "",
        pulse: d.pulse, temp: d.temp ? `${d.temp}°${d.tempUnit}` : "", spo2: d.spo2
      });
      this._vitalsDraft = d;
      App.showToast("Recheck Saved", "Original reading preserved. Enter updated values.", "info");
      this.render(container, "vitals", this._selectedPatientId);
    });

    document.getElementById("vitEscalateBtn")?.addEventListener("click", () => this._openEscalationModal("Vitals"));

    const saveVitals = (isDraft) => {
      const pt = DataStore.getPatientById(this._selectedPatientId);
      if (!pt) return;
      const d = this._readVitalsForm();
      if (!isDraft) {
        const errs = this._validateVitals(d);
        if (errs.length) {
          App.showToast("Check Readings", errs[0], "warning");
          return;
        }
      }
      DataStore.saveVitalsRecord(Object.assign({}, d, {
        patientId: pt.id,
        patientName: pt.fullName,
        visitId: this._activeVisitId || "",
        isDraft,
        rechecks: this._rechecks.slice()
      }));
      if (!isDraft) {
        this._vitalsDraft = null;
        this._rechecks = [];
      } else {
        this._vitalsDraft = d;
      }
      App.updateSyncUI();
      App.showToast(isDraft ? "Draft Saved" : "Vitals Saved", `Saved for ${pt.fullName}.`, "success");
      if (!isDraft) this.switchTab("history");
    };

    document.getElementById("vitSaveDraftBtn")?.addEventListener("click", () => saveVitals(true));
    document.getElementById("vitReviewSaveBtn")?.addEventListener("click", () => saveVitals(false));

    // Screening actions
    const saveScreening = (isDraft) => {
      const pt = DataStore.getPatientById(this._selectedPatientId);
      if (!pt) return;
      const res = document.getElementById("scrResult")?.value || "Incomplete assessment";
      const notes = (document.getElementById("scrNotes")?.value || "").trim();
      const nextDueDate = document.getElementById("scrNextDue")?.value || "";
      DataStore.saveScreeningRecord({
        patientId: pt.id,
        patientName: pt.fullName,
        visitId: this._activeVisitId || "",
        category: this._activeCategory,
        recordedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        answers: {
          history: document.getElementById("scrHistory")?.value,
          meds: document.getElementById("scrMeds")?.value,
          symptoms: document.getElementById("scrSymptoms")?.value,
          dangerSigns: document.getElementById("scrDanger")?.value
        },
        resultStatus: res,
        notes,
        nextDueDate,
        isDraft
      });
      App.updateSyncUI();
      App.showToast(isDraft ? "Draft Saved" : "Screening Saved", `${this._activeCategory} screening recorded (pending clinical review).`, "success");
      this._activeCategory = "";
      this.render(container, "screening", pt.id);
    };
    document.getElementById("scrSaveDraftBtn")?.addEventListener("click", () => saveScreening(true));
    document.getElementById("scrSaveBtn")?.addEventListener("click", () => saveScreening(false));
    document.getElementById("scrEscalateBtn")?.addEventListener("click", () => this._openEscalationModal(`${this._activeCategory} Screening`));
    document.getElementById("scrTaskBtn")?.addEventListener("click", () => {
      const pt = DataStore.getPatientById(this._selectedPatientId);
      if (!pt) return;
      const data = DataStore.get();
      data.tasks.unshift({
        id: "TSK-" + String(Date.now()).slice(-5),
        assignedChwId: DataStore.getProfile().id,
        name: `${this._activeCategory} follow-up`,
        patientName: pt.fullName,
        dueDate: DataStore.todayISO(),
        priority: "Medium",
        status: "Pending"
      });
      DataStore.save();
      App.showToast("Task Created", "Follow-up task added to your Dashboard.", "success");
    });

    // History filters
    document.getElementById("hcHistPt")?.addEventListener("change", (e) => { this._historyFilters.patient = e.target.value; this.render(container, "history"); });
    document.getElementById("hcHistFrom")?.addEventListener("change", (e) => { this._historyFilters.from = e.target.value; this.render(container, "history"); });
    document.getElementById("hcHistType")?.addEventListener("change", (e) => { this._historyFilters.type = e.target.value; this.render(container, "history"); });
    document.getElementById("hcHistCat")?.addEventListener("change", (e) => { this._historyFilters.category = e.target.value; this.render(container, "history"); });
    document.getElementById("hcHistStatus")?.addEventListener("input", (e) => { this._historyFilters.status = e.target.value; this.render(container, "history"); });
  }
};

window.HealthChecks = HealthChecks;
