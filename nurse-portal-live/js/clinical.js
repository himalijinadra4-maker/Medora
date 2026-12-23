/**
 * CLINICAL.JS — VITAL SIGNS, NURSING ASSESSMENT, MEDICATION ADMIN, CARE PLANS, DOCTOR ORDERS & LABORATORY
 * Nurse Portal — Hospital Management System
 */

const ClinicalModule = {
  activeChart: null,
  activeCarePlanTab: "active",
  activeDoctorOrderTab: "all",
  activeLabTab: "all",
  activeMedFilter: "all",
  activeMedPatient: "all",

  _returnToDashboard: false,

  _maskDiag(p) {
    if (!p) return "Inpatient Care";
    if (p.consentRestricted && !(localStorage.getItem("medora_breakglass_patient_" + p.id) || sessionStorage.getItem("medora_breakglass_patient_" + p.id))) {
      return "Consent Restricted";
    }
    return p.primaryDiagnosis || "Inpatient Care";
  },

  // =========================================================================
  // MODULE 4: CLINICAL CARE (GROUPED WITH INTERNAL TABS)
  // =========================================================================
  renderClinicalCare(container, params = {}) {
    if (!container) return;
    this._returnToDashboard = params.from === "dashboard";
    const tab = params.tab === "med-round" ? "med-round" : "vitals";
    const medsDueCount = DataStore.getFilteredMedications().filter(m => m.status === "Scheduled").length;

    const tabs = [
      { id: "vitals", label: "Vital Signs", icon: "heart-pulse" },
      { id: "med-round", label: "Ward Med Round", icon: "pill", badge: medsDueCount > 0 ? medsDueCount : "" }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px; display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">Clinical Care</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">${tab === 'med-round' ? 'Consolidated ward medication administration pass with 5-Rights safety verification.' : 'Vital signs monitoring, abnormal alerts, and bedside observations.'}</p>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'clinical-care')}
      <div id="clinicalCareTabBody"></div>
    `;

    const tabBody = document.getElementById("clinicalCareTabBody");
    if (!tabBody) return;
    if (tab === "med-round") {
      this.renderWardMedRound(tabBody, true);
    } else {
      this.renderVitals(tabBody, params.patientId, true);
    }
  },

  // =========================================================================
  // MODULE 5: LAB ORDERS (CONNECTED NURSE <-> LAB SAMPLE COLLECTION FLOW)
  // =========================================================================
  renderMedicationLaboratory(container, params = {}) {
    if (!container) return;
    if (window.NurseLabFlow) {
      NurseLabFlow.renderPage(container, params);
      return;
    }
    const tab = params.tab === "lab-results" ? "lab-results" : "laboratory";

    const tabs = [
      { id: "laboratory", label: "Lab Orders", icon: "flask-conical" },
      { id: "lab-results", label: "Lab Results", icon: "file-check-2" }
    ];

    let headerTitle = "Lab Orders";
    let headerSubtitle = "Manage sample collection, track lab requests, and review test results.";

    if (tab === "lab-results") {
      headerTitle = "Lab Results";
      headerSubtitle = "Review validated pathology and blood test reports.";
    }

    container.innerHTML = `
      <div class="content-header" style="margin-bottom: 14px;">
        <div class="content-title-group">
          <h1 style="font-size: 20px; font-weight: 700; color: var(--text-primary, #171717); margin-bottom: 4px;">${headerTitle}</h1>
          <p style="font-size: 13px; color: var(--text-secondary, #666666); margin: 0;">${headerSubtitle}</p>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, tab, 'medication-laboratory')}
      <div id="medLabTabBody"></div>
    `;

    const tabBody = document.getElementById("medLabTabBody");
    if (!tabBody) return;

    if (tab === "lab-results") {
      this.renderLabResults(tabBody, true);
    } else {
      this.renderLaboratory(tabBody, true);
    }
  },

  // =========================================================================
  // PAGE 4: VITAL SIGNS MONITORING & RECORDING
  // =========================================================================
  vitalsListSearch: "",
  vitalsListFilter: "all",
  assessmentListSearch: "",

  openPatientVitals(patientId) {
    if (document.getElementById("clinicalCareTabBody") && window.Navigation) {
      Navigation.navigateTo("clinical-care", { tab: "vitals", patientId });
      return;
    }
    const tabBody = document.getElementById("patientTabBody");
    this.renderVitals(tabBody || document.getElementById("mainContent"), patientId, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  backToVitalsList() {
    if (document.getElementById("clinicalCareTabBody") && window.Navigation) {
      Navigation.goBack();
      return;
    }
    const tabBody = document.getElementById("patientTabBody");
    this.renderVitals(tabBody || document.getElementById("mainContent"), null, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  openPatientAssessment(patientId) {
    if (!document.getElementById("patientTabBody") && window.Navigation) {
      Navigation.navigateTo("patients", { tab: "assessment", patientId });
      return;
    }
    const tabBody = document.getElementById("patientTabBody");
    this.renderAssessment(tabBody || document.getElementById("mainContent"), patientId, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  backToAssessmentList() {
    if (!document.getElementById("patientTabBody") && window.Navigation) {
      Navigation.goBack();
      return;
    }
    const tabBody = document.getElementById("patientTabBody");
    this.renderAssessment(tabBody || document.getElementById("mainContent"), null, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  renderVitals(container, preselectedPatientId, isSubTab = false) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    const activePatient = preselectedPatientId ? patients.find(p => p.id === preselectedPatientId) : null;

    // STEP 1: If no patient selected yet, show the clickable Patient List Table first
    if (!activePatient) {
      const enriched = patients.map(p => {
        const lv = p.lastVitals || {};
        const bpParts = String(lv.bp || "120/80").split("/");
        const evalRes = this.evaluateAbnormalVitals({
          systolic: parseInt(bpParts[0], 10) || 120,
          diastolic: parseInt(bpParts[1], 10) || 80,
          pulse: lv.pulse || 76,
          spo2: lv.spo2 || 98,
          temp: lv.temp || 98.6,
          resp: lv.resp || 16,
          glucose: lv.glucose || 105
        });
        return { p, lv, evalRes };
      });

      const abnormalCount = enriched.filter(x => x.evalRes.isAbnormal).length;
      const pendingCount = enriched.filter(x => x.p.vitalsPending).length;
      const q = (this.vitalsListSearch || "").trim().toLowerCase();

      const filtered = enriched.filter(x => {
        if (this.vitalsListFilter === "abnormal" && !x.evalRes.isAbnormal) return false;
        if (this.vitalsListFilter === "pending" && !x.p.vitalsPending) return false;
        if (this.vitalsListFilter === "stable" && (x.evalRes.isAbnormal || x.p.vitalsPending)) return false;
        if (q) {
          const hay = `${x.p.name} ${x.p.id} ${x.p.room} ${x.p.ward} ${x.p.primaryDiagnosis}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      container.innerHTML = `
        <div class="cm-card">
          <div class="cm-toolbar">
            <div class="cm-toolbar-left">
              <div class="cm-search-box">
                <i data-lucide="search"></i>
                <input type="text" placeholder="Search patient, ID, room or ward..." value="${this.vitalsListSearch || ''}" oninput="ClinicalModule.vitalsListSearch = this.value; ClinicalModule.backToVitalsList();">
              </div>
              <div class="consent-filter-pills">
                <button class="consent-filter-btn ${this.vitalsListFilter === 'all' ? 'active' : ''}" onclick="ClinicalModule.vitalsListFilter='all'; ClinicalModule.backToVitalsList();">
                  All Patients (${patients.length})
                </button>
                <button class="consent-filter-btn ${this.vitalsListFilter === 'abnormal' ? 'active-amber' : ''}" onclick="ClinicalModule.vitalsListFilter='abnormal'; ClinicalModule.backToVitalsList();">
                  <i data-lucide="alert-triangle"></i> Abnormal Vitals (${abnormalCount})
                </button>
                <button class="consent-filter-btn ${this.vitalsListFilter === 'pending' ? 'active' : ''}" onclick="ClinicalModule.vitalsListFilter='pending'; ClinicalModule.backToVitalsList();">
                  Vitals Pending (${pendingCount})
                </button>
              </div>
            </div>
            <div class="cm-showing">Click any patient row to monitor &amp; record vitals</div>
          </div>

          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Ward &amp; Room</th>
                  <th>Latest BP</th>
                  <th>Pulse / SpO2 / Temp</th>
                  <th>Status</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="6" style="padding: 32px; text-align: center; color: #6B7280;">No patients match your search.</td></tr>
                ` : filtered.map(({ p, lv, evalRes }) => {
                  const initials = (p.name || "PT").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                  const bpParts = String(lv.bp || "120/80").split("/");
                  const sys = parseInt(bpParts[0], 10) || 120;
                  const dia = parseInt(bpParts[1], 10) || 80;
                  return `
                    <tr style="cursor: pointer;" onclick="ClinicalModule.openPatientVitals('${p.id}')">
                      <td>
                        <div class="cm-patient-cell">
                          <span class="cm-avatar">${initials}</span>
                          <div>
                            <div style="font-weight: 600; color: #171717;">${p.name}</div>
                            <div style="font-size: 11px; color: #6B7280;">${p.id} &bull; ${this._maskDiag(p)}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style="font-weight: 600;">${p.room || '204-A'}</div>
                        <div style="font-size: 11px; color: #6B7280;">${p.ward}</div>
                      </td>
                      <td>
                        <strong style="color: ${sys >= 140 || sys <= 90 || dia >= 90 ? '#DC2626' : '#171717'};">${lv.bp || '--'}</strong>
                        <span style="font-size: 11px; color: #6B7280;"> mmHg</span>
                      </td>
                      <td style="font-size: 12px;">
                        <span style="color: ${lv.pulse > 100 || lv.pulse < 55 ? '#DC2626' : '#374151'}; font-weight: 600;">${lv.pulse || '--'} bpm</span> &bull;
                        <span style="color: ${lv.spo2 < 94 ? '#DC2626' : '#374151'}; font-weight: 600;">SpO2 ${lv.spo2 || '--'}%</span> &bull;
                        <span>${lv.temp || '--'}°F</span>
                      </td>
                      <td>
                        ${evalRes.isAbnormal ? `
                          <span class="cm-pill cm-pill-missing"><span class="cm-dot"></span>Abnormal Vitals</span>
                        ` : p.vitalsPending ? `
                          <span class="cm-pill cm-pill-pending"><span class="cm-dot"></span>Vitals Pending</span>
                        ` : `
                          <span class="cm-pill cm-pill-verified"><span class="cm-dot"></span>Vitals Stable</span>
                        `}
                      </td>
                      <td class="text-right" style="white-space: nowrap;">
                        <button type="button" class="cm-btn cm-btn-dark" onclick="event.stopPropagation(); ClinicalModule.openPatientVitals('${p.id}')">
                          Open Vitals
                        </button>
                        ${evalRes.isAbnormal ? `
                          <button type="button" class="btn btn-alert-red btn-sm" style="height: 26px; padding: 0 9px; font-size: 11px; margin-left: 4px;" onclick="event.stopPropagation(); ClinicalModule.openVitalsEscalationModal('${p.id}', '${evalRes.summary.replace(/'/g, "\\'")}')">
                            Escalate
                          </button>
                        ` : ''}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const data = DataStore.get();
    const vitalsHistory = (data.vitalsLog || []).filter(v => v.patientId === activePatient.id);

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Vital Signs Recording & Trends</h1>
            <p>Real-time physiological measurements, reference range alerts, and longitudinal trend analysis.</p>
          </div>
          <div class="content-header-meta" style="display:flex; align-items:center; gap:8px;">
            ${App.renderSearchablePatientSelect({
              id: "vitalsPatientDD1",
              patients,
              selectedId: activePatient.id,
              includeAll: false,
              width: "240px",
              onSelect: (pid) => `ClinicalModule.onPatientVitalsChange('${pid}')`
            })}
          </div>
        </div>
      ` : `
        <div style="display:flex; justify-content:flex-end; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:10px;">
          ${App.renderSearchablePatientSelect({
            id: "vitalsPatientDD2",
            patients,
            selectedId: activePatient.id,
            includeAll: false,
            width: "240px",
            onSelect: (pid) => `ClinicalModule.onPatientVitalsChange('${pid}')`
          })}
        </div>
      `}

      <!-- PATIENT CONTEXT STRIP -->
      ${(() => {
        const lv = activePatient.lastVitals || {};
        const bpParts = String(lv.bp || "120/80").split("/");
        const evalRes = this.evaluateAbnormalVitals({
          systolic: parseInt(bpParts[0], 10) || 120,
          diastolic: parseInt(bpParts[1], 10) || 80,
          pulse: lv.pulse || 76,
          spo2: lv.spo2 || 98,
          temp: lv.temp || 98.6,
          resp: lv.resp || 16,
          glucose: lv.glucose || 105
        });
        return `
          <div class="portal-card" style="margin-bottom:14px;">
            <div class="portal-card-body" style="padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
              <div>
                <strong>${activePatient.name}</strong> &bull; ${activePatient.age} yrs / ${activePatient.gender} &bull; 
                Room: <strong>${activePatient.room}</strong> &bull; Attending: <strong>${activePatient.assignedDoctor}</strong> &bull; Diagnosis: ${this._maskDiag(activePatient)}
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="badge-status ${evalRes.isAbnormal ? 'status-critical' : (activePatient.vitalsPending ? 'status-vitals-pending' : 'status-ready')}">
                  ${evalRes.isAbnormal ? 'Abnormal Vitals Flagged' : (activePatient.vitalsPending ? 'Vitals Pending Check' : 'Vitals Stable')}
                </span>
              </div>
            </div>
          </div>
          ${evalRes.isAbnormal ? `
            <div class="priority-alert-banner" style="margin-bottom:16px;">
              <div class="priority-alert-banner-left">
                <i data-lucide="alert-triangle" class="priority-alert-banner-icon"></i>
                <div>
                  <span class="priority-alert-banner-text">ABNORMAL VITALS DETECTED (${activePatient.name}): ${evalRes.flags.join(" • ")}</span>
                </div>
              </div>
              <div class="priority-alert-banner-actions">
                <button type="button" class="btn btn-alert-red" style="padding:7px 14px; font-size:12.5px;" onclick="ClinicalModule.openVitalsEscalationModal('${activePatient.id}', '${evalRes.summary.replace(/'/g, "\\'")}')">
                  Escalate Emergency to Doctor
                </button>
              </div>
            </div>
          ` : ''}
        `;
      })()}

      <!-- 2-COLUMN: FORM (LEFT 50%) & TREND CHART + HISTORY (RIGHT 50%) -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap:18px; align-items:start;">

        <!-- VITALS RECORDING FORM -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title"><i data-lucide="heart-pulse"></i> Enter New Vital Observations</div>
            <span class="secondary-info">Mandatory Clinical Check</span>
          </div>
          <div class="portal-card-body">
            ${(() => {
              let savedDraft = null;
              try {
                const rawDraft = localStorage.getItem("medora_vitals_draft_" + activePatient.id) || sessionStorage.getItem("medora_vitals_draft_" + activePatient.id);
                if (rawDraft) savedDraft = JSON.parse(rawDraft);
              } catch (_) {}
              const d = savedDraft || {};
              return `
            <form id="vitalsForm" onsubmit="ClinicalModule.handleSaveVitals(event, '${activePatient.id}')">
              ${savedDraft ? `
                <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-radius:6px; padding:8px 12px; margin-bottom:12px; font-size:12px; color:#1E40AF;">
                  Restored unsaved draft (${savedDraft.savedAt || "saved locally"}). Submit when ready to verify.
                </div>
              ` : ''}

              <!-- CORE BEDSIDE VITALS (PRIMARY MEASUREMENTS — NO PRE-FILLED FABRICATED DEFAULTS) -->
              <div style="font-size:12px; font-weight:700; text-transform:uppercase; color:var(--text-secondary); letter-spacing:0.4px; margin-bottom:10px;">
                Core Bedside Observations
              </div>

              <!-- Blood Pressure Row -->
              <div class="form-row">
                <div class="form-group">
                  <label for="vitalSystolic">Systolic BP (mmHg) *</label>
                  <input type="number" id="vitalSystolic" class="form-control" value="${d.systolic ?? ''}" placeholder="e.g. 120" min="40" max="300" required>
                  <span class="hint">Target: 90 – 130 mmHg</span>
                </div>
                <div class="form-group">
                  <label for="vitalDiastolic">Diastolic BP (mmHg) *</label>
                  <input type="number" id="vitalDiastolic" class="form-control" value="${d.diastolic ?? ''}" placeholder="e.g. 80" min="20" max="200" required>
                  <span class="hint">Target: 60 – 85 mmHg</span>
                </div>
              </div>

              <!-- Pulse & SpO2 Row -->
              <div class="form-row">
                <div class="form-group">
                  <label for="vitalPulse">Pulse / Heart Rate (bpm) *</label>
                  <input type="number" id="vitalPulse" class="form-control" value="${d.pulse ?? ''}" placeholder="e.g. 76" min="20" max="260" required>
                  <span class="hint">Normal: 60 – 100 bpm</span>
                </div>
                <div class="form-group">
                  <label for="vitalSpO2">Oxygen Saturation SpO2 (%) *</label>
                  <input type="number" id="vitalSpO2" class="form-control" value="${d.spo2 ?? ''}" placeholder="e.g. 98" min="40" max="100" required>
                  <span class="hint">Normal: 95 – 100%</span>
                </div>
              </div>

              <!-- Temperature & Respiratory Rate -->
              <div class="form-row">
                <div class="form-group">
                  <label for="vitalTemp">Temperature (°F) *</label>
                  <input type="number" step="0.1" id="vitalTemp" class="form-control" value="${d.temp ?? ''}" placeholder="e.g. 98.6" min="85" max="112" required>
                  <span class="hint">Normal: 97.8 – 99.1 °F</span>
                </div>
                <div class="form-group">
                  <label for="vitalResp">Respiratory Rate (breaths/min) *</label>
                  <input type="number" id="vitalResp" class="form-control" value="${d.resp ?? ''}" placeholder="e.g. 16" min="4" max="70" required>
                  <span class="hint">Normal: 12 – 20 /min</span>
                </div>
              </div>

              <div class="form-group">
                <label for="vitalPain">Pain Score (0 - 10 NRS, Optional)</label>
                <select id="vitalPain" class="form-select">
                  <option value="">Not Recorded</option>
                  ${["0 - No Pain","1 - Minimal","2 - Mild","3 - Noticeable","4 - Moderate","5 - Distracting","6 - Severe","7 - Very Severe","8 - Intense","9 - Excruciating","10 - Worst Possible"].map((lbl, idx) => `<option value="${idx}" ${String(d.pain ?? "") === String(idx) ? "selected" : ""}>${lbl}</option>`).join("")}
                </select>
              </div>

              <div class="form-group">
                <label for="vitalNotes">Clinical Nurse Notes / Observations</label>
                <textarea id="vitalNotes" class="form-control" rows="2" placeholder="Note patient position, oxygen device (e.g. room air / nasal prongs 2L), or signs of distress...">${d.notes || ''}</textarea>
              </div>

              <!-- PROGRESSIVE DISCLOSURE: OPTIONAL & EXTENDED MEASUREMENTS (NO FABRICATED DEFAULTS) -->
              <details style="margin:12px 0; border:1px solid var(--border-color); border-radius:8px; padding:10px 12px; background:var(--app-bg);">
                <summary style="cursor:pointer; font-size:13px; font-weight:600; color:var(--text-primary);">
                  Additional Measurements (Optional: Glucose, Height, Weight, BMI, Cholesterol, Other)
                </summary>
                <div style="margin-top:12px;">
                  <!-- Blood Glucose -->
                  <div class="form-row">
                    <div class="form-group">
                      <label for="vitalGlucose">Capillary Blood Glucose (mg/dL)</label>
                      <input type="number" id="vitalGlucose" class="form-control" value="${d.glucose ?? ''}" placeholder="Not Recorded" min="20" max="800">
                      <span class="hint">Fasting: 70 – 110 mg/dL (leave blank if not measured)</span>
                    </div>
                  </div>

                  <!-- Height, Weight & Auto BMI -->
                  <div class="form-row">
                    <div class="form-group">
                      <label for="vitalHeight">Height (cm)</label>
                      <input type="number" step="0.1" id="vitalHeight" class="form-control" value="${d.height ?? ''}" placeholder="Not Recorded" min="40" max="250" oninput="ClinicalModule.calcBMI()">
                    </div>
                    <div class="form-group">
                      <label for="vitalWeight">Weight (kg)</label>
                      <input type="number" step="0.1" id="vitalWeight" class="form-control" value="${d.weight ?? ''}" placeholder="Not Recorded" min="2" max="350" oninput="ClinicalModule.calcBMI()">
                    </div>
                    <div class="form-group">
                      <label>Computed BMI</label>
                      <input type="text" id="vitalBMI" class="form-control" value="${d.bmi ?? ''}" placeholder="—" readonly style="background:var(--app-bg); font-weight:700;">
                    </div>
                  </div>

                  <!-- Cholesterol & Other Manual Vitals -->
                  <div class="form-row">
                    <div class="form-group">
                      <label for="vitalCholesterol">Total Cholesterol (mg/dL) <span class="secondary-info">(If applicable)</span></label>
                      <input type="number" id="vitalCholesterol" class="form-control" value="${d.cholesterol || ''}" placeholder="e.g. 185" min="50" max="800">
                      <span class="hint">Target: &lt; 200 mg/dL (Normal)</span>
                    </div>
                    <div class="form-group">
                      <label for="vitalManualType">Other Manual Vitals</label>
                      <select id="vitalManualType" class="form-select">
                        <option value="Consciousness (AVPU)">Consciousness (AVPU)</option>
                        <option value="Mean Arterial Pressure (MAP)">Mean Arterial Pressure (MAP)</option>
                        <option value="Capillary Refill Time">Capillary Refill Time (&lt; 2s)</option>
                        <option value="Head Circumference">Head Circumference (cm)</option>
                        <option value="Custom Observation">Custom Observation</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label for="vitalManualVal">Measurement / Reading</label>
                      <input type="text" id="vitalManualVal" class="form-control" value="${d.otherManualVal || ''}" placeholder="e.g. Alert or 93 mmHg">
                      <span class="hint">Normal: Alert / &lt; 2s refill</span>
                    </div>
                  </div>
                </div>
              </details>

              <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary" onclick="ClinicalModule.saveDraftVitals('${activePatient.id}')">Save Draft</button>
                <button type="submit" class="btn btn-primary"><i data-lucide="check-circle"></i> Submit &amp; Verify Vitals</button>
              </div>
            </form>
              `;
            })()}
          </div>
        </div>

        <!-- RIGHT: HISTORICAL READINGS -->
        <div style="display:flex; flex-direction:column; gap:18px;">

          <!-- HISTORICAL TABLE CARD -->
          <div class="portal-card">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="history"></i> Previous Recorded Readings (${vitalsHistory.length})</div>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>BP</th>
                      <th>Pulse</th>
                      <th>SpO2</th>
                      <th>Temp</th>
                      <th>Status</th>
                      <th class="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${vitalsHistory.length === 0 ? `
                      <tr><td colspan="7" class="text-center" style="padding:20px;">No vitals history on record today.</td></tr>
                    ` : vitalsHistory.map(v => {
                      const rowEval = this.evaluateAbnormalVitals(v);
                      const isRowAbnormal = rowEval.isAbnormal || (v.status && (v.status.includes('Alert') || v.status.includes('High') || v.status.includes('Low')));
                      return `
                      <tr>
                        <td style="white-space:nowrap;"><span class="secondary-info">${v.timestamp.split(" ")[1] || v.timestamp}</span></td>
                        <td style="white-space:nowrap;"><strong style="color:${(v.systolic >= 140 || v.systolic <= 90 || v.diastolic >= 90) ? '#DC2626' : 'inherit'};">${(v.systolic != null && v.diastolic != null) ? `${v.systolic}/${v.diastolic}` : '—'}</strong></td>
                        <td style="white-space:nowrap; color:${(v.pulse != null && (v.pulse > 100 || v.pulse < 55)) ? '#DC2626' : 'inherit'};">${v.pulse != null ? `${v.pulse} bpm` : '—'}</td>
                        <td style="white-space:nowrap; color:${(v.spo2 != null && v.spo2 < 94) ? '#DC2626' : 'inherit'};">${v.spo2 != null ? `${v.spo2}%` : '—'}</td>
                        <td style="white-space:nowrap; color:${(v.temp != null && (v.temp >= 100.4 || v.temp <= 96.0)) ? '#DC2626' : 'inherit'};">${v.temp != null ? `${v.temp}°F` : '—'}</td>
                        <td style="white-space:nowrap;"><span class="cm-pill ${isRowAbnormal ? 'cm-pill-missing' : 'cm-pill-verified'}" style="white-space:nowrap;"><span class="cm-dot"></span>${v.status}</span></td>
                        <td class="text-right" style="white-space:nowrap;">
                          <div style="display:inline-flex; align-items:center; gap:6px; justify-content:flex-end;">
                            <button type="button" class="btn btn-secondary btn-sm" style="height:28px; padding:0 9px; font-size:11.5px; display:inline-flex; align-items:center; gap:4px;" onclick="ClinicalModule.updateVitalsFromHistory('${v.id}')" title="Load reading into form to update">
                              <i data-lucide="edit-2" style="width:12px; height:12px;"></i> Update
                            </button>
                            ${isRowAbnormal ? `
                              <button type="button" class="btn btn-alert-red btn-sm" style="height:28px; padding:0 9px; font-size:11.5px; display:inline-flex; align-items:center;" onclick="ClinicalModule.openVitalsEscalationModal('${activePatient.id}', '${(rowEval.summary || v.status).replace(/'/g, "\\'")}', '${v.id}')" title="Escalate abnormal vitals to physician">
                                Escalate
                              </button>
                            ` : ''}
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

        </div>

      </div>
    `;

    container.innerHTML = html;
    if (window.Navigation && Navigation.setDraftHandler) {
      Navigation.setDraftHandler(() => ClinicalModule.saveDraftVitals(activePatient.id));
    }
  },

  onPatientVitalsChange(patientId) {
    const tabBody = document.getElementById("clinicalCareTabBody");
    this.renderVitals(tabBody || document.getElementById("mainContent"), patientId, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  evaluateAbnormalVitals(v = {}) {
    const flags = [];
    const sys = Number(v.systolic);
    const dia = Number(v.diastolic);
    const pulse = Number(v.pulse);
    const spo2 = Number(v.spo2);
    const temp = Number(v.temp);
    const resp = Number(v.resp);
    const glucose = Number(v.glucose);

    if (sys >= 160) flags.push(`Critical High BP (${sys}/${dia} mmHg)`);
    else if (sys >= 140 || dia >= 90) flags.push(`Elevated BP (${sys}/${dia} mmHg)`);
    else if (sys > 0 && sys <= 90) flags.push(`Hypotension (${sys}/${dia} mmHg)`);

    if (spo2 > 0 && spo2 < 94) flags.push(`Low SpO2 (${spo2}%)`);
    if (pulse > 100) flags.push(`Tachycardia (${pulse} bpm)`);
    else if (pulse > 0 && pulse < 55) flags.push(`Bradycardia (${pulse} bpm)`);

    if (temp >= 100.4) flags.push(`Fever (${temp}°F)`);
    else if (temp > 0 && temp <= 96.0) flags.push(`Hypothermia (${temp}°F)`);

    if (resp > 22) flags.push(`Tachypnea (${resp}/min)`);
    else if (resp > 0 && resp < 12) flags.push(`Bradypnea (${resp}/min)`);

    if (glucose >= 180) flags.push(`Hyperglycemia (${glucose} mg/dL)`);
    else if (glucose > 0 && glucose <= 70) flags.push(`Hypoglycemia (${glucose} mg/dL)`);

    const isCritical = sys >= 160 || (sys > 0 && sys <= 90) || (spo2 > 0 && spo2 < 92) || pulse >= 120 || (glucose > 0 && glucose <= 65);
    return {
      isAbnormal: flags.length > 0,
      severity: isCritical ? "Critical" : (flags.length > 0 ? "Urgent" : "Normal"),
      flags,
      summary: flags.join(", ")
    };
  },

  openVitalsEscalationModal(patientId, abnormalSummary = "", recordId = "") {
    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return;

    const doctors = data.doctors || [
      { name: "Dr. Rajesh Mehta", spec: "General Medicine" },
      { name: "Dr. Sneha Shah", spec: "Cardiology" },
      { name: "Dr. Anita Roy", spec: "Internal Medicine" }
    ];
    const lv = p.lastVitals || {};
    const summaryText = abnormalSummary || "Abnormal physiological vital signs detected during nursing check";

    App.openModal(
      `Escalate Patient — Abnormal Vitals (${p.name})`,
      `
        <div style="font-size: 13px; line-height: 1.55;">
          <div style="background: #FEF2F2; border: 1px solid #FECACA; border-left: 4px solid #DC2626; border-radius: 6px; padding: 12px 14px; margin-bottom: 14px;">
            <div style="font-size: 11px; font-weight: 700; color: #991B1B; text-transform: uppercase; margin-bottom: 4px;">
              Abnormal Vitals Triggered
            </div>
            <div style="font-size: 13.5px; font-weight: 700; color: #7F1D1D;">${summaryText}</div>
            <div style="font-size: 12px; color: #991B1B; margin-top: 4px;">
              Patient: <strong>${p.name}</strong> (${p.id}) &bull; Room: <strong>${p.room}</strong> (${p.ward})
            </div>
            <div style="font-size: 11.5px; color: #7F1D1D; margin-top: 4px;">
              Latest: BP <strong>${lv.bp || '--'}</strong> &bull; HR <strong>${lv.pulse || '--'} bpm</strong> &bull; SpO2 <strong>${lv.spo2 || '--'}%</strong> &bull; Temp <strong>${lv.temp || '--'}°F</strong>
            </div>
          </div>

          <div class="form-group" style="margin-bottom: 12px;">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Escalate To Attending Physician *</label>
            <select id="vitalEscalateDoctor" class="form-control">
              ${doctors.map(d => `<option value="${d.name}" ${p.assignedDoctor && p.assignedDoctor.includes(d.name) ? 'selected' : ''}>${d.name} (${d.spec || 'Attending'})</option>`).join("")}
            </select>
          </div>

          <div class="form-row" style="margin-bottom: 12px;">
            <div class="form-group" style="margin-bottom: 0;">
              <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Urgency Level</label>
              <select id="vitalEscalateUrgency" class="form-control">
                <option value="Critical">STAT — Immediate Bedside Review</option>
                <option value="Urgent">Urgent — Physician Callback (15m)</option>
                <option value="Rapid Response">Rapid Response / Code Team</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom: 0;">
              <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Escalation Channel</label>
              <select id="vitalEscalateChannel" class="form-control">
                <option value="STAT Pager + Emergency Alert">STAT Pager + Emergency Alert</option>
                <option value="Direct Physician Phone Call">Direct Physician Phone Call</option>
                <option value="Rapid Response Dispatch">Rapid Response Dispatch</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom: 4px;">
            <label style="display:block; font-weight:600; font-size:12px; margin-bottom:4px;">Nurse SBAR / Clinical Escalation Note *</label>
            <textarea id="vitalEscalateNotes" class="form-control" rows="3" placeholder="Describe patient symptoms, position, oxygen support, and immediate bedside interventions...">${summaryText}. Bedside nurse monitoring patient continuously; requesting immediate physician evaluation and orders.</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-alert-red" style="padding: 8px 16px;" onclick="ClinicalModule.confirmVitalsEscalation('${p.id}', '${summaryText.replace(/'/g, "\\'")}')">
          Confirm Escalation to Doctor
        </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmVitalsEscalation(patientId, abnormalSummary) {
    const doctor = document.getElementById("vitalEscalateDoctor")?.value || "Dr. Rajesh Mehta";
    const urgency = document.getElementById("vitalEscalateUrgency")?.value || "Critical";
    const channel = document.getElementById("vitalEscalateChannel")?.value || "STAT Pager + Emergency Alert";
    const notes = document.getElementById("vitalEscalateNotes")?.value.trim();

    if (!notes) {
      App.showToast("Note Required", "Please provide a clinical escalation note.", "warning");
      return;
    }

    const data = DataStore.get();
    const p = (data.patients || []).find(pt => pt.id === patientId);
    if (!p) return;

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // 1. Add to active criticalAlerts (visible on Dashboard & Emergency Alerts)
    if (!Array.isArray(data.criticalAlerts)) data.criticalAlerts = [];
    data.criticalAlerts.unshift({
      id: "ALT-" + Date.now().toString().slice(-4),
      hospital: DataStore.getActiveHospital(),
      patientId: p.id,
      patientName: p.name,
      ward: `${p.ward} / Bed ${p.room}`,
      alertType: `Abnormal Vitals Escalated (${abnormalSummary})`,
      severity: urgency === "Urgent" ? "Urgent" : "Critical",
      time: "Just now",
      description: `${notes} [Escalated to ${doctor} via ${channel}]`,
      acknowledged: false,
      escalated: true,
      escalatedTo: doctor
    });

    // 2. Add to alertHistory
    if (!Array.isArray(data.alertHistory)) data.alertHistory = [];
    data.alertHistory.unshift({
      id: "HIST-" + Date.now().toString().slice(-4),
      hospital: DataStore.getActiveHospital(),
      patientId: p.id,
      patientName: p.name,
      ward: `${p.ward} / Bed ${p.room}`,
      alertType: `Abnormal Vitals — ${abnormalSummary}`,
      priority: urgency,
      timestamp: "Today, " + nowTime,
      status: "Escalated",
      handledBy: "Sarah Johnson, RN",
      physician: doctor,
      description: notes,
      notes: `Escalated via ${channel}`
    });

    // 3. Log into patient's own Notes & Updates timeline
    if (!data.patientNotes) data.patientNotes = {};
    if (!Array.isArray(data.patientNotes[p.id])) data.patientNotes[p.id] = [];
    data.patientNotes[p.id].unshift({
      id: "PN-" + Date.now().toString().slice(-4),
      category: "Doctor Communication",
      author: "Sarah Johnson, RN",
      timestamp: "Today, " + nowTime,
      text: `[VITALS ESCALATION → ${doctor} (${urgency} via ${channel})] ${notes}`
    });

    DataStore.save(data);
    DataStore.logActivity(
      "Patient Escalated — Abnormal Vitals",
      `Escalated ${p.name} (${p.id}) to ${doctor} via ${channel} due to: ${abnormalSummary}`,
      "emergency"
    );

    if (window.Navigation) Navigation.updateSidebarBadges();
    App.closeModal();
    App.showToast("Patient Escalated", `${p.name} escalated to ${doctor} (${channel}). Alert logged on Emergency Desk.`, "warning");

    const tabBody = document.getElementById("clinicalCareTabBody");
    this.renderVitals(tabBody || document.getElementById("mainContent"), p.id, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  calcBMI() {
    const h = parseFloat(document.getElementById("vitalHeight")?.value) / 100;
    const w = parseFloat(document.getElementById("vitalWeight")?.value);
    const bmiEl = document.getElementById("vitalBMI");
    if (!bmiEl) return;
    if (h > 0 && w > 0) {
      bmiEl.value = (w / (h * h)).toFixed(1);
    } else {
      bmiEl.value = "";
    }
  },

  initChart() {
    const ctx = document.getElementById("vitalsTrendChart");
    if (!ctx || !window.Chart) return;

    if (this.activeChart) {
      this.activeChart.destroy();
    }

    this.activeChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00", "Current"],
        datasets: [
          {
            label: "Systolic BP (mmHg)",
            data: [130, 126, 168, 140, 134, 128, 120],
            borderColor: "#171717",
            backgroundColor: "rgba(0, 0, 0, 0.04)",
            borderWidth: 2,
            pointStyle: "circle",
            pointRadius: 4,
            pointBackgroundColor: "#171717",
            tension: 0.25,
            fill: true
          },
          {
            label: "Diastolic BP (mmHg)",
            data: [82, 80, 102, 88, 84, 82, 80],
            borderColor: "#555555",
            backgroundColor: "transparent",
            borderWidth: 2,
            borderDash: [5, 5],
            pointStyle: "rect",
            pointRadius: 4,
            pointBackgroundColor: "#555555",
            tension: 0.25
          },
          {
            label: "Pulse (bpm)",
            data: [72, 70, 88, 82, 78, 76, 76],
            borderColor: "#888888",
            backgroundColor: "transparent",
            borderWidth: 2,
            borderDash: [2, 3],
            pointStyle: "triangle",
            pointRadius: 4,
            pointBackgroundColor: "#888888",
            tension: 0.25
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: { boxWidth: 12, font: { size: 11, family: "Inter" }, color: "#171717" }
          }
        },
        scales: {
          y: {
            beginAtZero: false,
            min: 50,
            max: 200,
            grid: { color: "#EEEEEE" },
            ticks: { font: { size: 10, family: "Inter" }, color: "#666666" }
          },
          x: {
            grid: { display: false },
            ticks: { font: { size: 10, family: "Inter" }, color: "#666666" }
          }
        }
      }
    });
  },

  handleSaveVitals(e, patientId) {
    e.preventDefault();
    const systolic = parseInt(document.getElementById("vitalSystolic").value, 10);
    const diastolic = parseInt(document.getElementById("vitalDiastolic").value, 10);
    const pulse = parseInt(document.getElementById("vitalPulse").value, 10);
    const temp = parseFloat(document.getElementById("vitalTemp").value);
    const spo2 = parseInt(document.getElementById("vitalSpO2").value, 10);
    const resp = parseInt(document.getElementById("vitalResp").value, 10);
    const glucoseRaw = document.getElementById("vitalGlucose")?.value?.trim() || "";
    const glucose = glucoseRaw !== "" ? parseInt(glucoseRaw, 10) : null;
    const painRaw = document.getElementById("vitalPain")?.value?.trim() || "";
    const pain = painRaw !== "" ? parseInt(painRaw, 10) : null;
    const heightRaw = document.getElementById("vitalHeight")?.value?.trim() || "";
    const height = heightRaw !== "" ? parseFloat(heightRaw) : null;
    const weightRaw = document.getElementById("vitalWeight")?.value?.trim() || "";
    const weight = weightRaw !== "" ? parseFloat(weightRaw) : null;
    const bmi = (height && weight && height > 0 && weight > 0)
      ? (weight / ((height / 100) * (height / 100))).toFixed(1)
      : null;
    const cholRaw = document.getElementById("vitalCholesterol")?.value?.trim() || "";
    const cholesterol = cholRaw !== "" ? parseInt(cholRaw, 10) : null;
    const otherManualVal = document.getElementById("vitalManualVal")?.value?.trim() || "";
    const otherManualType = otherManualVal ? (document.getElementById("vitalManualType")?.value || "") : "";
    const notes = document.getElementById("vitalNotes")?.value || "";

    // Physiologic plausibility validation (allows clinically abnormal values while blocking impossible/negative/NaN inputs)
    if (Number.isNaN(systolic) || systolic < 40 || systolic > 300) {
      App.showToast("Invalid Systolic BP", "Enter a valid systolic blood pressure between 40 and 300 mmHg.", "warning");
      return;
    }
    if (Number.isNaN(diastolic) || diastolic < 20 || diastolic > 200 || diastolic >= systolic) {
      App.showToast("Invalid Diastolic BP", "Enter a valid diastolic pressure between 20 and 200 mmHg that is lower than systolic.", "warning");
      return;
    }
    if (Number.isNaN(pulse) || pulse < 20 || pulse > 260) {
      App.showToast("Invalid Pulse", "Enter a valid heart rate between 20 and 260 bpm.", "warning");
      return;
    }
    if (Number.isNaN(spo2) || spo2 < 40 || spo2 > 100) {
      App.showToast("Invalid SpO2", "Enter a valid oxygen saturation between 40% and 100%.", "warning");
      return;
    }
    if (Number.isNaN(temp) || temp < 85 || temp > 112) {
      App.showToast("Invalid Temperature", "Enter a valid body temperature between 85°F and 112°F.", "warning");
      return;
    }
    if (Number.isNaN(resp) || resp < 4 || resp > 70) {
      App.showToast("Invalid Respiratory Rate", "Enter a valid respiratory rate between 4 and 70 breaths/min.", "warning");
      return;
    }
    if ((glucose !== null && (Number.isNaN(glucose) || glucose < 20 || glucose > 800)) ||
        (height !== null && (Number.isNaN(height) || height <= 0 || height > 260)) ||
        (weight !== null && (Number.isNaN(weight) || weight <= 0 || weight > 350)) ||
        (cholesterol !== null && (Number.isNaN(cholesterol) || cholesterol < 30 || cholesterol > 1200))) {
      App.showToast("Invalid Extended Value", "Extended vitals entered must be within realistic physiological limits.", "warning");
      return;
    }

    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const evalRes = this.evaluateAbnormalVitals({ systolic, diastolic, pulse, temp, spo2, resp, glucose: glucose ?? undefined });
    let status = "Normal";
    if (systolic >= 160 || diastolic >= 95) status = "Hypertension Alert";
    else if (systolic >= 140 || diastolic >= 90) status = "Elevated BP Alert";
    else if (systolic <= 90) status = "Hypotension Alert";
    else if (spo2 < 94) status = "Low SpO2 Alert";
    else if (pulse > 100) status = "Tachycardia Alert";
    else if (pulse < 55) status = "Bradycardia Alert";
    else if (temp >= 100.4) status = "Fever Alert";
    else if (glucose !== null && glucose >= 180) status = "Hyperglycemia Alert";
    else if (glucose !== null && glucose <= 70) status = "Hypoglycemia Alert";
    else if (evalRes.isAbnormal) status = "Abnormal Vitals Alert";

    const data = DataStore.get();
    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";
    const newRecord = {
      id: "VIT-" + Date.now().toString().slice(-4),
      patientId,
      timestamp: `${todayIso} ${timeStr}`,
      systolic,
      diastolic,
      pulse,
      temp,
      spo2,
      resp,
      glucose,
      painScore: pain,
      height,
      weight,
      bmi,
      cholesterol,
      otherManualType,
      otherManualVal,
      notes,
      recordedBy: nurseName,
      status
    };

    data.vitalsLog.unshift(newRecord);

    const p = data.patients.find(pt => pt.id === patientId);
    if (p) {
      p.vitalsPending = false;
      p.lastVitals = {
        bp: `${systolic}/${diastolic}`,
        pulse,
        temp,
        spo2,
        resp,
        glucose: glucose !== null ? glucose : null,
        height: height !== null ? height : null,
        weight: weight !== null ? weight : null,
        bmi: bmi !== null ? bmi : null,
        cholesterol: cholesterol !== null ? cholesterol : null,
        time: timeStr
      };
    }

    localStorage.removeItem("medora_vitals_draft_" + patientId);
    sessionStorage.removeItem("medora_vitals_draft_" + patientId);
    DataStore.save(data);
    DataStore.logActivity("Vitals Recorded & Signed", `BP ${systolic}/${diastolic}, Pulse ${pulse}, SpO2 ${spo2}%${glucose !== null ? `, Glucose ${glucose}` : ""} recorded for ${p ? p.name : patientId}.`, "vitals");
    if (window.MedoraBridge) {
      window.MedoraBridge.upsert("vitals", Object.assign({}, newRecord, { patientName: p ? p.name : patientId }), "nurse");
      window.MedoraBridge.notify({ title: `Vitals Updated: ${p ? p.name : patientId}`, targetPortal: "doctor", patientId, recordId: newRecord.id, sourcePortal: "nurse" });
    }

    App.showToast("Vitals Recorded", `Observations verified for ${p ? p.name : patientId}. Status: ${status}`, evalRes.isAbnormal ? "warning" : "success");

    if (evalRes.isAbnormal) {
      const tabBody = document.getElementById("clinicalCareTabBody");
      this.renderVitals(tabBody || document.getElementById("mainContent"), patientId, !!tabBody);
      if (window.lucide) lucide.createIcons();
      this.openVitalsEscalationModal(patientId, evalRes.summary, newRecord.id);
      return;
    }

    if (this._returnToDashboard) {
      this._returnToDashboard = false;
      Navigation.navigateTo("dashboard");
      return;
    }

    const tabBody = document.getElementById("clinicalCareTabBody");
    this.renderVitals(tabBody || document.getElementById("mainContent"), patientId, !!tabBody);
    if (window.lucide) lucide.createIcons();
  },

  saveDraftVitals(patientId) {
    const activePatientId = patientId || document.getElementById("vitalsPatientSelect")?.value || "PT-1001";
    const draft = {
      systolic: document.getElementById("vitalSystolic")?.value,
      diastolic: document.getElementById("vitalDiastolic")?.value,
      pulse: document.getElementById("vitalPulse")?.value,
      temp: document.getElementById("vitalTemp")?.value,
      spo2: document.getElementById("vitalSpO2")?.value,
      resp: document.getElementById("vitalResp")?.value,
      glucose: document.getElementById("vitalGlucose")?.value,
      pain: document.getElementById("vitalPain")?.value,
      height: document.getElementById("vitalHeight")?.value,
      weight: document.getElementById("vitalWeight")?.value,
      bmi: document.getElementById("vitalBMI")?.value,
      cholesterol: document.getElementById("vitalCholesterol")?.value,
      otherManualType: document.getElementById("vitalManualType")?.value,
      otherManualVal: document.getElementById("vitalManualVal")?.value,
      notes: document.getElementById("vitalNotes")?.value,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    localStorage.setItem("medora_vitals_draft_" + activePatientId, JSON.stringify(draft));
    if (window.Navigation && Navigation.clearDirty) Navigation.clearDirty();
    App.showToast("Draft Saved", `Vital signs draft saved at ${draft.savedAt}.`, "info");
  },

  updateVitalsFromHistory(recordId) {
    const data = DataStore.get();
    const rec = (data.vitalsLog || []).find(v => v.id === recordId);
    if (!rec) return;

    if (document.getElementById("vitalSystolic")) document.getElementById("vitalSystolic").value = rec.systolic;
    if (document.getElementById("vitalDiastolic")) document.getElementById("vitalDiastolic").value = rec.diastolic;
    if (document.getElementById("vitalPulse")) document.getElementById("vitalPulse").value = rec.pulse;
    if (document.getElementById("vitalTemp")) document.getElementById("vitalTemp").value = rec.temp;
    if (document.getElementById("vitalSpO2")) document.getElementById("vitalSpO2").value = rec.spo2;
    if (document.getElementById("vitalResp")) document.getElementById("vitalResp").value = rec.resp;
    if (document.getElementById("vitalGlucose") && rec.glucose) document.getElementById("vitalGlucose").value = rec.glucose;
    if (document.getElementById("vitalPain") && rec.painScore !== undefined) document.getElementById("vitalPain").value = rec.painScore;
    if (document.getElementById("vitalCholesterol") && rec.cholesterol) document.getElementById("vitalCholesterol").value = rec.cholesterol;
    if (document.getElementById("vitalManualVal") && rec.otherManualVal) document.getElementById("vitalManualVal").value = rec.otherManualVal;

    document.getElementById("vitalsForm")?.scrollIntoView({ behavior: 'smooth' });
    App.showToast("Observation Loaded", `Reading from ${rec.timestamp} loaded into form for review and update.`, "info");
  },

  // =========================================================================
  // PAGE 5: NURSING CLINICAL ASSESSMENT
  // =========================================================================
  renderAssessment(container, preselectedPatientId, isSubTab = false) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    const data = DataStore.get();
    if (!data.assessments) {
      data.assessments = [];
    }
    const p = preselectedPatientId ? patients.find(pt => pt.id === preselectedPatientId) : null;

    // STEP 1: Show clickable Patient List Table first if no patient selected
    if (!p) {
      const q = (this.assessmentListSearch || "").trim().toLowerCase();
      const filtered = patients.filter(pt => {
        if (!q) return true;
        return `${pt.name} ${pt.id} ${pt.room} ${pt.ward} ${pt.primaryDiagnosis}`.toLowerCase().includes(q);
      });

      container.innerHTML = `
        <div class="cm-card">
          <div class="cm-toolbar">
            <div class="cm-toolbar-left">
              <div class="cm-search-box">
                <i data-lucide="search"></i>
                <input type="text" placeholder="Search patient, ID, room or diagnosis..." value="${this.assessmentListSearch || ''}" oninput="ClinicalModule.assessmentListSearch = this.value; ClinicalModule.backToAssessmentList();">
              </div>
            </div>
            <div class="cm-showing">Click any patient row to open Nursing Assessment (${filtered.length} patients)</div>
          </div>
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Ward &amp; Room</th>
                  <th>Primary Diagnosis</th>
                  <th>Attending Physician</th>
                  <th>Assessments</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr><td colspan="6" style="padding: 32px; text-align: center; color: #6B7280;">No patients match your search.</td></tr>
                ` : filtered.map(pt => {
                  const initials = (pt.name || "PT").split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
                  const count = (data.assessments || []).filter(a => a.patientId === pt.id).length;
                  return `
                    <tr style="cursor: pointer;" onclick="ClinicalModule.openPatientAssessment('${pt.id}')">
                      <td>
                        <div class="cm-patient-cell">
                          <span class="cm-avatar">${initials}</span>
                          <div>
                            <div style="font-weight: 600; color: #171717;">${pt.name}</div>
                            <div style="font-size: 11px; color: #6B7280;">${pt.id} &bull; ${pt.age} yrs / ${pt.gender}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style="font-weight: 600;">${pt.room || '204-A'}</div>
                        <div style="font-size: 11px; color: #6B7280;">${pt.ward}</div>
                      </td>
                      <td style="font-size: 12.5px;">${pt.primaryDiagnosis}</td>
                      <td style="font-size: 12.5px; color: #4B5563;">${pt.assignedDoctor}</td>
                      <td>
                        <span class="cm-pill ${count > 0 ? 'cm-pill-verified' : 'cm-pill-pending'}">
                          <span class="cm-dot"></span>${count > 0 ? `${count} Recorded` : 'Pending Check'}
                        </span>
                      </td>
                      <td class="text-right">
                        <button type="button" class="cm-btn cm-btn-dark" onclick="event.stopPropagation(); ClinicalModule.openPatientAssessment('${pt.id}')">
                          Open Assessment
                        </button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
      if (window.lucide) lucide.createIcons();
      return;
    }

    const patientAssessments = (data.assessments || []).filter(a => a.patientId === p.id);

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Nursing Clinical Assessment</h1>
            <p>Independent nursing documentation, physical observations, Glasgow Coma Scale, and risk assessments.</p>
          </div>
          <div class="content-header-meta" style="display:flex; align-items:center; gap:8px;">
            ${App.renderSearchablePatientSelect({
              id: "assessPatientDD1",
              patients,
              selectedId: p.id,
              includeAll: false,
              width: "230px",
              onSelect: (pid) => `ClinicalModule.openPatientAssessment('${pid}')`
            })}
          </div>
        </div>
      ` : `
        <div style="display:flex; justify-content:flex-end; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:12px;">
          ${App.renderSearchablePatientSelect({
            id: "assessPatientDD2",
            patients,
            selectedId: p.id,
            includeAll: false,
            width: "230px",
            onSelect: (pid) => `ClinicalModule.openPatientAssessment('${pid}')`
          })}
        </div>
      `}

      <!-- ACTIVE PATIENT BANNER -->
      <div class="portal-card" style="margin-bottom:16px; border-left:4px solid var(--primary);">
        <div class="portal-card-body" style="padding:12px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:12px;">
            <div style="width:40px; height:40px; border-radius:50%; background:var(--primary-light, #e0f2fe); color:var(--primary); display:flex; align-items:center; justify-content:center; font-weight:700;">
              ${p.name.split(' ').map(n=>n[0]).join('')}
            </div>
            <div>
              <strong style="font-size:14px; color:var(--text-primary);">${p.name}</strong> 
              <span class="secondary-info" style="margin-left:6px;">(${p.id}) &bull; ${p.age} yrs / ${p.gender} &bull; Room: <strong>${p.room}</strong></span>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                Hospital: <strong>${p.hospital || DataStore.getActiveHospital()}</strong> &bull; Attending: <strong>${p.attendingPhysician || 'Dr. Verma'}</strong>
              </div>
            </div>
          </div>
          <div>
            <span class="badge-status status-admitted">Admitted Active</span>
          </div>
        </div>
      </div>

      <!-- NURSING ASSESSMENT FORM -->
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title"><i data-lucide="clipboard-check"></i> Standardized Nursing Clinical Assessment</div>
          <span class="secondary-info">Independent Nursing Evaluation</span>
        </div>
        <div class="portal-card-body">
          <form onsubmit="ClinicalModule.handleSaveAssessment(event, '${p.id}');">
            
            <!-- SECTION 1: ASSESSMENT TYPE & CHIEF COMPLAINT -->
            <h3 style="font-size:14px; margin-bottom:12px; color:var(--text-primary); border-bottom:1px solid var(--border-color); padding-bottom:6px; display:flex; align-items:center; gap:8px;">
              <i data-lucide="activity" style="width:16px; height:16px; color:var(--primary);"></i> 1. Assessment Classification &amp; Chief Complaint
            </h3>
            <div class="form-row">
              <div class="form-group" style="flex:1;">
                <label for="assessType">Assessment Classification <span style="color:var(--danger);">*</span></label>
                <select id="assessType" class="form-select" required>
                  <option value="Initial Assessment" ${patientAssessments.length === 0 ? 'selected' : ''}>Initial Assessment (Admission)</option>
                  <option value="Follow-up Assessment" ${patientAssessments.length > 0 ? 'selected' : ''}>Follow-up Assessment (Routine / Shift)</option>
                  <option value="Shift Handoff Assessment">Shift Handoff Assessment</option>
                  <option value="Pre-Procedure Assessment">Pre-Procedure Assessment</option>
                </select>
              </div>
              <div class="form-group" style="flex:2;">
                <label for="assessChiefComplaint">Chief Complaint / Assessment Reason <span style="color:var(--danger);">*</span></label>
                <input type="text" id="assessChiefComplaint" class="form-control" placeholder="Enter patient's current complaint or reason for assessment..." required value="${patientAssessments.length > 0 ? (patientAssessments[0].chiefComplaint || '') : ''}">
              </div>
            </div>

            <!-- COLLAPSIBLE SPECIALIST SECTIONS (2-4) -->
            <details style="margin:14px 0; border:1px solid var(--border-color); border-radius:8px; padding:10px 14px; background:#FAFAFA;">
              <summary style="cursor:pointer; font-size:13.5px; font-weight:700; color:var(--text-primary); list-style:none; display:flex; align-items:center; justify-content:space-between;">
                <span>2. Neurological (GCS), Fall Risk, Braden &amp; Physical Systems Exam (Optional / Expand for Full Admission Check)</span>
                <span style="font-size:11.5px; color:#6B7280; font-weight:500;">Expand &#9662;</span>
              </summary>
              <div style="margin-top:12px;">
                <div style="font-size:13px; font-weight:600; margin-bottom:8px; color:var(--text-primary);">Neurological Assessment (Glasgow Coma Scale - GCS)</div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="assessGcsEye">Eye Opening Response</label>
                    <select id="assessGcsEye" class="form-select">
                      <option value="4" selected>4 - Spontaneous</option>
                      <option value="3">3 - To Speech</option>
                      <option value="2">2 - To Pain</option>
                      <option value="1">1 - None</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="assessGcsVerbal">Verbal Response</label>
                    <select id="assessGcsVerbal" class="form-select">
                      <option value="5" selected>5 - Oriented</option>
                      <option value="4">4 - Confused</option>
                      <option value="3">3 - Inappropriate Words</option>
                      <option value="2">2 - Incomprehensible Sounds</option>
                      <option value="1">1 - None</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="assessGcsMotor">Motor Response</label>
                    <select id="assessGcsMotor" class="form-select">
                      <option value="6" selected>6 - Obeys Commands</option>
                      <option value="5">5 - Localizes to Pain</option>
                      <option value="4">4 - Normal Flexion</option>
                      <option value="3">3 - Abnormal Flexion (Decorticate)</option>
                      <option value="2">2 - Extension (Decerebrate)</option>
                      <option value="1">1 - None</option>
                    </select>
                  </div>
                </div>

                <div style="font-size:13px; font-weight:600; margin:12px 0 8px; color:var(--text-primary);">Clinical Risk Scales (Morse Fall Scale &amp; Braden Pressure Ulcer)</div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="assessMorseFall">History of Falling (Past 3 Months)</label>
                    <select id="assessMorseFall" class="form-select">
                      <option value="0" selected>No (0 pts)</option>
                      <option value="25">Yes (25 pts)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="assessMorseSec">Secondary Diagnosis</label>
                    <select id="assessMorseSec" class="form-select">
                      <option value="15" selected>Yes (15 pts)</option>
                      <option value="0">No (0 pts)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label for="assessBraden">Braden Pressure Ulcer Risk</label>
                    <select id="assessBraden" class="form-select">
                      <option value="18" selected>18 - No Risk (Mild / Normal)</option>
                      <option value="14">14 - Mild Risk</option>
                      <option value="12">12 - Moderate Risk</option>
                      <option value="8">8 - High Risk</option>
                    </select>
                  </div>
                </div>

                <div style="font-size:13px; font-weight:600; margin:12px 0 8px; color:var(--text-primary);">Respiratory, Cardiovascular &amp; Abdominal Observations</div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="assessBreathSounds">Breath Sounds</label>
                    <input type="text" id="assessBreathSounds" class="form-control" placeholder="e.g., Clear bilaterally, vesicular...">
                  </div>
                  <div class="form-group">
                    <label for="assessCirculation">Peripheral Circulation</label>
                    <input type="text" id="assessCirculation" class="form-control" placeholder="e.g., Radial & dorsalis pedis 2+, cap refill < 2s...">
                  </div>
                  <div class="form-group">
                    <label for="assessAbdomen">Abdominal Exam</label>
                    <input type="text" id="assessAbdomen" class="form-control" placeholder="e.g., Soft, non-distended, normoactive bowel sounds...">
                  </div>
                </div>
              </div>
            </details>

            <!-- SECTION 3: UNIFIED INDEPENDENT NURSING DOCUMENTATION -->
            <h3 style="font-size:14px; margin:16px 0 12px; color:var(--text-primary); border-bottom:1px solid var(--border-color); padding-bottom:6px; display:flex; align-items:center; gap:8px;">
              <i data-lucide="file-edit" style="width:16px; height:16px; color:var(--primary);"></i> 3. Independent Nursing Clinical Documentation
            </h3>
            <div class="form-row">
              <div class="form-group" style="flex:1;">
                <label for="assessNoteType">Documentation Note Type</label>
                <select id="assessNoteType" class="form-select">
                  <option value="Nursing">General Nursing Note (Shift / Bedside Appraisal)</option>
                  <option value="SBAR">Progress Note (SBAR / SOAP Format)</option>
                  <option value="Observation">Patient Observation Note (Mobility, Compliance, Family)</option>
                </select>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:16px;">
              <label for="assessPrimaryNote">Clinical Note Entry <span style="color:var(--danger);">*</span></label>
              <textarea id="assessPrimaryNote" class="form-control" rows="4" required placeholder="Document shift observations, SBAR assessment, patient comfort, mobility, or clinical response..."></textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:12px; margin-top:24px;">
              <button type="submit" class="btn btn-primary" style="display:inline-flex; align-items:center; gap:6px;">
                <i data-lucide="save"></i> Submit Assessment
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- PREVIOUS NURSING ASSESSMENTS TIMELINE & HISTORY -->
      <div class="portal-card" style="margin-top:20px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="history"></i> Previous Nursing Assessments (${patientAssessments.length})
          </div>
          <span class="secondary-info">Patient History & Audit Trail</span>
        </div>
        <div class="portal-card-body p-0">
          ${patientAssessments.length === 0 ? `
            <div style="padding:24px; text-align:center; color:var(--text-secondary); font-size:13px;">
              No previous nursing assessments on record for this patient. Complete and submit the form above to record the initial assessment.
            </div>
          ` : `
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Date & Time</th>
                    <th>Assessment Type</th>
                    <th>Chief Complaint</th>
                    <th>GCS / Fall Risk</th>
                    <th>Documented By</th>
                    <th class="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${patientAssessments.map(record => `
                    <tr>
                      <td><strong style="color:var(--primary);">${record.id}</strong></td>
                      <td style="font-size:12.5px;">${record.recordedAt || 'Recent'}</td>
                      <td>
                        <span class="badge-status ${record.assessmentType.includes('Initial') ? 'status-completed' : 'status-ready'}">
                          ${record.assessmentType}
                        </span>
                      </td>
                      <td style="max-width:240px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:12.5px;" title="${record.chiefComplaint}">
                        ${record.chiefComplaint || 'N/A'}
                      </td>
                      <td style="font-size:12.5px;">
                        GCS: <strong>${record.gcsScore || '15/15'}</strong> &bull; ${record.morseFallRisk || 'Low'}
                      </td>
                      <td style="font-size:12px; color:var(--text-secondary);">
                        ${record.nurseName || 'Nursing Staff'}
                      </td>
                      <td class="text-right">
                        <button class="btn btn-sm btn-secondary" onclick="ClinicalModule.openAssessmentDetailsModal('${record.id}')" title="View Full Note & Details">
                          <i data-lucide="file-text" style="width:13px; height:13px; margin-right:4px;"></i> View Note
                        </button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  handleSaveAssessment(e, patientId) {
    if (e && e.preventDefault) e.preventDefault();
    const data = DataStore.get();
    if (!data.assessments) data.assessments = [];

    const p = (data.patients || []).find(pt => pt.id === patientId) || { name: 'Patient', id: patientId, room: 'N/A' };
    const assessType = document.getElementById("assessType") ? document.getElementById("assessType").value : "Initial Assessment";
    const chiefComplaint = document.getElementById("assessChiefComplaint") ? document.getElementById("assessChiefComplaint").value : "";
    const gcsEye = document.getElementById("assessGcsEye") ? document.getElementById("assessGcsEye").value : "4";
    const gcsVerbal = document.getElementById("assessGcsVerbal") ? document.getElementById("assessGcsVerbal").value : "5";
    const gcsMotor = document.getElementById("assessGcsMotor") ? document.getElementById("assessGcsMotor").value : "6";
    const morseFall = document.getElementById("assessMorseFall") ? document.getElementById("assessMorseFall").value : "0";
    const morseSec = document.getElementById("assessMorseSec") ? document.getElementById("assessMorseSec").value : "0";
    const bradenScore = document.getElementById("assessBraden") ? document.getElementById("assessBraden").value : "18";
    const breathSounds = document.getElementById("assessBreathSounds") ? document.getElementById("assessBreathSounds").value.trim() : "";
    const circulation = document.getElementById("assessCirculation") ? document.getElementById("assessCirculation").value.trim() : "";
    const abdominal = document.getElementById("assessAbdomen") ? document.getElementById("assessAbdomen").value.trim() : "";
    const noteType = document.getElementById("assessNoteType") ? document.getElementById("assessNoteType").value : "Nursing";
    const primaryNote = document.getElementById("assessPrimaryNote") ? document.getElementById("assessPrimaryNote").value.trim() : "";
    const nursingNotes = primaryNote || (document.getElementById("assessNursingNotes") ? document.getElementById("assessNursingNotes").value.trim() : "");
    const progressNotes = document.getElementById("assessProgressNotes") ? document.getElementById("assessProgressNotes").value.trim() : (noteType === "SBAR" ? primaryNote : "");
    const observationNotes = document.getElementById("assessObservationNotes") ? document.getElementById("assessObservationNotes").value.trim() : (noteType === "Observation" ? primaryNote : "");

    const gcsTotal = parseInt(gcsEye) + parseInt(gcsVerbal) + parseInt(gcsMotor);
    const morseTotal = parseInt(morseFall) + parseInt(morseSec);
    const morseLabel = morseTotal >= 25 ? `High Risk (${morseTotal} pts)` : (morseTotal >= 15 ? `Moderate Risk (${morseTotal} pts)` : `Low Risk (${morseTotal} pts)`);
    const bradenLabel = parseInt(bradenScore) <= 12 ? `High Risk (${bradenScore} pts)` : (parseInt(bradenScore) <= 15 ? `Moderate Risk (${bradenScore} pts)` : `Low/No Risk (${bradenScore} pts)`);

    const newRecord = {
      id: "ASM-" + Date.now().toString().slice(-4),
      hospital: DataStore.getActiveHospital() || p.hospital || "Medora Hospital",
      patientId: p.id,
      patientName: p.name,
      assessmentType: assessType,
      noteType,
      chiefComplaint: chiefComplaint || "Not recorded",
      gcsScore: `${gcsTotal}/15`,
      morseFallRisk: morseLabel,
      bradenSkinRisk: bradenLabel,
      breathSounds: breathSounds || "Not examined",
      circulation: circulation || "Not examined",
      abdominal: abdominal || "Not examined",
      nursingNotes: nursingNotes || "",
      progressNotes: progressNotes || "",
      observationNotes: observationNotes || "",
      recordedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
      nurseName: data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN"
    };

    data.assessments.unshift(newRecord);
    DataStore.save();
    DataStore.logActivity('Assessment Saved', `${assessType} completed for ${p.name}`, 'assessment');
    App.showToast('Assessment Completed', `${assessType} saved to EHR successfully.`, 'success');

    // Re-render
    const subBody = document.getElementById("patientTabBody") || document.getElementById("clinicalCareTabBody");
    const mainContent = subBody || document.getElementById("mainContent");
    if (mainContent) {
      ClinicalModule.renderAssessment(mainContent, p.id, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  openAssessmentDetailsModal(assessId) {
    const data = DataStore.get();
    const record = (data.assessments || []).find(a => a.id === assessId);
    if (!record) {
      App.showToast("Record Not Found", "Could not locate assessment note.", "warning");
      return;
    }

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong style="font-size:14px; color:var(--text-primary);">${record.patientName}</strong> 
            <span class="secondary-info">(${record.patientId}) &bull; ${record.assessmentType}</span>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Facility: <strong>${record.hospital}</strong> &bull; Recorded: <strong>${record.recordedAt || 'Recent'}</strong></div>
          </div>
          <div>
            <span class="badge-status ${record.assessmentType.includes('Initial') ? 'status-completed' : 'status-ready'}">${record.assessmentType}</span>
          </div>
        </div>

        <!-- CHIEF COMPLAINT -->
        <div style="background:var(--primary-light, #f0fdf4); border:1px solid rgba(13,148,136,0.2); border-radius:8px; padding:12px 16px; margin-bottom:16px;">
          <div style="font-weight:700; color:var(--primary); font-size:12px; text-transform:uppercase; letter-spacing:0.5px; margin-bottom:4px;">
            <i data-lucide="alert-circle" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i> Chief Complaint / Assessment Reason
          </div>
          <div style="font-size:13.5px; color:var(--text-primary); font-weight:600;">${record.chiefComplaint || 'None documented'}</div>
        </div>

        <!-- CLINICAL RISK & EXAM METRICS -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-bottom:16px;">
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:var(--card-bg);">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Glasgow Coma Scale</div>
            <div style="font-size:15px; font-weight:700; color:var(--primary); margin-top:2px;">${record.gcsScore || '15/15'}</div>
          </div>
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:var(--card-bg);">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Fall Risk (Morse)</div>
            <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-top:2px;">${record.morseFallRisk || 'Low Risk'}</div>
          </div>
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:var(--card-bg);">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Braden Skin Score</div>
            <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-top:2px;">${record.bradenSkinRisk || 'No Risk'}</div>
          </div>
        </div>

        <!-- PHYSICAL OBSERVATIONS -->
        <div style="border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:16px; background:var(--card-bg);">
          <strong style="display:block; font-size:12px; text-transform:uppercase; color:var(--text-secondary); margin-bottom:6px;">Physical Observations</strong>
          <div style="display:grid; grid-template-columns:1fr; gap:6px; font-size:12.5px;">
            <div><strong>Breath Sounds:</strong> ${record.breathSounds || 'N/A'}</div>
            <div><strong>Peripheral Circulation:</strong> ${record.circulation || 'N/A'}</div>
            <div><strong>Abdominal Examination:</strong> ${record.abdominal || 'N/A'}</div>
          </div>
        </div>

        <!-- INDEPENDENT NURSING DOCUMENTATION -->
        <div style="margin-bottom:12px;">
          <h4 style="font-size:12.5px; text-transform:uppercase; color:var(--primary); letter-spacing:0.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="file-text" style="width:14px; height:14px;"></i> Nursing Notes
          </h4>
          <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:12.5px; color:var(--text-primary); line-height:1.5;">
            ${record.nursingNotes || 'No specific nursing notes recorded.'}
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <h4 style="font-size:12.5px; text-transform:uppercase; color:var(--primary); letter-spacing:0.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="activity" style="width:14px; height:14px;"></i> Progress Notes (SBAR / SOAP)
          </h4>
          <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:12.5px; color:var(--text-primary); line-height:1.5;">
            ${record.progressNotes || 'No progress notes recorded.'}
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <h4 style="font-size:12.5px; text-transform:uppercase; color:var(--primary); letter-spacing:0.5px; margin-bottom:6px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="eye" style="width:14px; height:14px;"></i> Patient Observation Notes
          </h4>
          <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; font-size:12.5px; color:var(--text-primary); line-height:1.5;">
            ${record.observationNotes || 'No patient observation notes recorded.'}
          </div>
        </div>

        <div style="font-size:11.5px; color:var(--text-secondary); text-align:right; margin-top:10px;">
          Documented by: <strong>${record.nurseName || 'Nursing Staff'}</strong>
        </div>
      </div>
    `;

    App.openModal(
      `Nursing Clinical Assessment Note — ${record.id}`,
      modalBody,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  // =========================================================================
    // =========================================================================
  // PAGE 6: MEDICATION ADMINISTRATION RECORD (MAR) (NUR-P1-009)
  // =========================================================================
  switchMedFilter(filter) {
    this.activeMedFilter = filter;
    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("medLabTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderMedications(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  switchMedPatient(patientId) {
    this.activeMedPatient = patientId;
    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("medLabTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderMedications(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  renderMedications(container, isSubTab = false) {
    if (!container) return;
    const allMeds = DataStore.getFilteredMedications();
    const patients = DataStore.getFilteredPatients();
    const activeFilter = this.activeMedFilter || "all";
    const activePatient = this.activeMedPatient || "all";

    // Filter by patient
    let filteredMeds = allMeds;
    if (activePatient !== "all") {
      filteredMeds = filteredMeds.filter(m => m.patientId === activePatient);
    }

    // Filter by status/tab
    if (activeFilter === "scheduled") {
      filteredMeds = filteredMeds.filter(m => m.status === "Scheduled");
    } else if (activeFilter === "given") {
      filteredMeds = filteredMeds.filter(m => m.status === "Given");
    } else if (activeFilter === "missed") {
      filteredMeds = filteredMeds.filter(m => m.status === "Missed");
    } else if (activeFilter === "refused") {
      filteredMeds = filteredMeds.filter(m => m.status === "Refused");
    }

    // Adherence calculations across hospital caseload
    const recordedMeds = allMeds.filter(m => m.status === "Given" || m.status === "Missed" || m.status === "Refused");
    const givenCount = allMeds.filter(m => m.status === "Given").length;
    const scheduledCount = allMeds.filter(m => m.status === "Scheduled").length;
    const missedCount = allMeds.filter(m => m.status === "Missed").length;
    const refusedCount = allMeds.filter(m => m.status === "Refused").length;
    const adherenceRate = recordedMeds.length > 0 ? Math.round((givenCount / recordedMeds.length) * 100) : 100;

    // Active drug allergy warnings summary
    const allergyWarnings = allMeds.filter(m => m.allergyWarning);

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Medication Administration Record (MAR)</h1>
            <p>Administer, confirm, and document scheduled doses, missed/refused doses, 5-rights verification, and drug allergy warnings.</p>
          </div>
        </div>
      ` : ''}


      <!-- ALLERGY ALERT SUMMARY BANNER -->
      <div class="portal-card" style="margin-bottom:16px; border-left:4px solid var(--danger);">
        <div class="portal-card-body" style="padding:12px 18px; display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <div style="width:36px; height:36px; border-radius:50%; background:var(--danger-light); color:var(--danger); display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            <i data-lucide="shield-alert" style="width:20px; height:20px;"></i>
          </div>
          <div style="flex:1;">
            <strong style="color:var(--danger); font-size:13.5px;">Nursing Safety Alert — Active Drug Allergies on File (${allergyWarnings.length})</strong>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
              ${allergyWarnings.map(w => `<strong>${w.patientName}:</strong> ${w.allergyWarning}`).join(' &bull; ')}
            </div>
          </div>
          <div>
            <span class="badge-status status-danger" style="font-size:11px;">5-Rights & ID Band Verification Mandatory</span>
          </div>
        </div>
      </div>

      <!-- FILTER TOOLBAR -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Order Status:</span>
          <select id="medFilterSelect" onchange="ClinicalModule.switchMedFilter(this.value)" style="width:auto; min-width:190px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;">
            <option value="all" ${activeFilter === 'all' ? 'selected' : ''}>All Orders (${allMeds.length})</option>
            <option value="scheduled" ${activeFilter === 'scheduled' ? 'selected' : ''}>Scheduled Due (${scheduledCount})</option>
            <option value="given" ${activeFilter === 'given' ? 'selected' : ''}>Administered (${givenCount})</option>
            <option value="missed" ${activeFilter === 'missed' ? 'selected' : ''}>Missed (${missedCount})</option>
            <option value="refused" ${activeFilter === 'refused' ? 'selected' : ''}>Refused (${refusedCount})</option>
          </select>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Filter by Patient:</span>
          ${App.renderSearchablePatientSelect({
            id: "medPatientDD",
            patients,
            selectedId: activePatient,
            includeAll: true,
            width: "225px",
            onSelect: (pid) => `ClinicalModule.switchMedPatient('${pid}')`
          })}
        </div>
      </div>

      <!-- MEDICATION SCHEDULE TABLE -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="pill"></i> Medication Administration Schedule & Orders (${filteredMeds.length})
          </div>
          <span class="secondary-info">Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Scheduled Time</th>
                  <th>Patient & Bed</th>
                  <th>Medication & Dosage</th>
                  <th>Route & Freq</th>
                  <th>Prescribing Doctor & Indication</th>
                  <th>Status & Adherence</th>
                  <th>Side Effects</th>
                  <th class="text-right">Administration Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredMeds.length === 0 ? `
                  <tr>
                    <td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">
                      No medication orders matching current filter criteria.
                    </td>
                  </tr>
                ` : filteredMeds.map(m => `
                  <tr>
                    <td>
                      <div class="med-badge-time" style="font-weight:700;">${m.scheduledTime}</div>
                      <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">
                        ${m.scheduledTime.includes('AM') ? 'Morning Slot' : (parseInt(m.scheduledTime) < 5 ? 'Afternoon Slot' : 'Evening Slot')}
                      </div>
                    </td>
                    <td>
                      <strong>${m.patientName}</strong>
                      <div class="secondary-info">ID: ${m.patientId} &bull; Room ${m.room || 'Bed Active'}</div>
                      <span class="badge-status" style="font-size:10px; background:var(--primary-light, #e0f2fe); color:var(--primary); margin-top:3px; display:inline-block;">
                        ${m.adherenceStatus || 'Adherent'}
                      </span>
                    </td>
                    <td>
                      <div style="font-weight:600; font-size:13px; color:var(--text-primary);">${m.medName}</div>
                      <div class="secondary-info">Dose: <strong>${m.dosage}</strong></div>
                      ${m.allergyWarning ? `
                        <div class="allergy-warning-pill" style="margin-top:4px; display:inline-flex; align-items:center; gap:4px; background:#fee2e2; color:#b91c1c; font-size:11px; padding:2px 6px; border-radius:4px; font-weight:600;">
                          <i data-lucide="alert-octagon" style="width:12px; height:12px;"></i> ${m.allergyWarning}
                        </div>
                      ` : ''}
                    </td>
                    <td>
                      <div><strong>${m.route}</strong></div>
                      <span class="secondary-info">${m.frequency}</span>
                    </td>
                    <td>
                      <div style="font-weight:500;">${m.doctor}</div>
                      <div class="secondary-info" style="font-size:11.5px;">${m.indication || 'Maintenance Therapy'}</div>
                    </td>
                    <td>
                      <div>
                        <span class="badge-status ${m.status === 'Given' ? 'status-ready' : (m.status === 'Missed' ? 'status-danger' : (m.status === 'Refused' ? 'status-waiting' : 'status-waiting'))}">
                          ${m.status === 'Given' ? '✓ Given' : (m.status === 'Missed' ? '⚠ Missed' : (m.status === 'Refused' ? '✕ Refused' : 'Scheduled'))}
                        </span>
                      </div>
                      ${m.administeredTime ? `
                        <div style="font-size:11px; color:var(--text-secondary); margin-top:3px;">
                          at <strong>${m.administeredTime}</strong>
                        </div>
                      ` : ''}
                    </td>
                    <td style="max-width:180px; font-size:12px;">
                      ${m.sideEffects ? `
                        <span style="color:${m.sideEffects.includes('None') || m.sideEffects.includes('No') ? 'var(--text-secondary)' : 'var(--danger)'};">
                          ${m.sideEffects}
                        </span>
                      ` : '<span style="color:var(--text-secondary);">None reported</span>'}
                    </td>
                    <td class="text-right" style="white-space:nowrap;">
                      ${m.status === 'Scheduled' ? `
                        <button class="btn btn-sm btn-primary" style="margin-right:4px;" onclick="ClinicalModule.openMedAdminModal('${m.id}', 'Given')">
                          <i data-lucide="check-circle-2" style="width:13px; height:13px; margin-right:4px;"></i> Administer
                        </button>
                        <button class="btn btn-sm btn-danger-outline" style="margin-right:4px;" onclick="ClinicalModule.openMedAdminModal('${m.id}', 'Missed')">
                          Missed
                        </button>
                        <button class="btn btn-sm btn-secondary" onclick="ClinicalModule.openMedAdminModal('${m.id}', 'Refused')">
                          Refused
                        </button>
                      ` : `
                        <button class="btn btn-sm btn-secondary" style="margin-right:4px;" onclick="ClinicalModule.viewMedAdminDossier('${m.id}')">
                          <i data-lucide="file-text" style="width:13px; height:13px; margin-right:4px;"></i> Notes
                        </button>
                        <button class="btn btn-sm btn-outline" onclick="ClinicalModule.openMedAdminModal('${m.id}', '${m.status}')" title="Edit Administration Details">
                          <i data-lucide="edit-3" style="width:13px; height:13px;"></i>
                        </button>
                      `}
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  wardMedFilter: "due",
  wardMedSearch: "",

  renderWardMedRound(container, isSubTab = false) {
    if (!container) return;
    const patients = DataStore.getFilteredPatients();
    const ptMap = {};
    patients.forEach(p => { ptMap[p.id] = p; });
    const allMeds = DataStore.getFilteredMedications().filter(m => ptMap[m.patientId] && String(ptMap[m.patientId].status || "").toLowerCase() !== "discharged");
    const filter = this.wardMedFilter || "due";
    const q = (this.wardMedSearch || "").trim().toLowerCase();

    const dueMeds = allMeds.filter(m => m.status === "Scheduled");
    const allergyMeds = allMeds.filter(m => m.status === "Scheduled" && m.allergyWarning);
    const heldMeds = allMeds.filter(m => m.status === "Held");
    const completedMeds = allMeds.filter(m => m.status === "Given");

    let list = allMeds;
    if (filter === "due") list = dueMeds;
    else if (filter === "allergy") list = allergyMeds;
    else if (filter === "held") list = heldMeds;
    else if (filter === "given") list = completedMeds;

    if (q) {
      list = list.filter(m => {
        const p = ptMap[m.patientId] || {};
        return `${m.patientName} ${m.patientId} ${p.room || ""} ${p.ward || ""} ${m.medName}`.toLowerCase().includes(q);
      });
    }

    container.innerHTML = `
      <div class="cm-card">
        <div class="cm-toolbar" style="flex-wrap:wrap; gap:10px;">
          <div class="cm-toolbar-left" style="flex-wrap:wrap; gap:8px;">
            <div class="cm-search-box">
              <i data-lucide="search"></i>
              <input type="text" placeholder="Search ward, bed, patient or medication..." value="${this.wardMedSearch || ''}" oninput="ClinicalModule.wardMedSearch = this.value; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
            </div>
            <div class="consent-filter-pills">
              <button type="button" class="consent-filter-btn ${filter === 'due' ? 'active' : ''}" onclick="ClinicalModule.wardMedFilter='due'; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
                Due Now (${dueMeds.length})
              </button>
              <button type="button" class="consent-filter-btn ${filter === 'allergy' ? 'active-amber' : ''}" onclick="ClinicalModule.wardMedFilter='allergy'; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
                Allergy Alerts (${allergyMeds.length})
              </button>
              <button type="button" class="consent-filter-btn ${filter === 'held' ? 'active' : ''}" onclick="ClinicalModule.wardMedFilter='held'; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
                Held (${heldMeds.length})
              </button>
              <button type="button" class="consent-filter-btn ${filter === 'given' ? 'active' : ''}" onclick="ClinicalModule.wardMedFilter='given'; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
                Given (${completedMeds.length})
              </button>
              <button type="button" class="consent-filter-btn ${filter === 'all' ? 'active' : ''}" onclick="ClinicalModule.wardMedFilter='all'; ClinicalModule.renderWardMedRound(document.getElementById('clinicalCareTabBody') || document.getElementById('mainContent'), ${isSubTab});">
                All (${allMeds.length})
              </button>
            </div>
          </div>
          <div class="cm-showing">Individual 5-Rights &amp; allergy verification required per patient dose</div>
        </div>

        <div class="table-responsive">
          <table class="portal-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Bed &amp; Ward</th>
                <th>Patient</th>
                <th>Medication &amp; Dose</th>
                <th>Safety Flags</th>
                <th>Status</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              ${list.length === 0 ? `
                <tr><td colspan="7" style="text-align:center; padding:28px; color:#6B7280;">No medications match this ward round filter.</td></tr>
              ` : list.map(m => {
                const p = ptMap[m.patientId] || {};
                const canRecord = m.status === "Scheduled" || m.status === "Held";
                const statusCls = m.status === "Given" ? "cm-pill-verified" : (m.status === "Held" || m.status === "Missed" ? "cm-pill-pending" : "cm-pill-missing");
                return `
                  <tr>
                    <td style="font-weight:700; white-space:nowrap;">${m.scheduledTime}</td>
                    <td>
                      <div style="font-weight:600;">${p.room || 'Ward'}</div>
                      <div style="font-size:11px; color:#6B7280;">${p.ward || ''}</div>
                    </td>
                    <td>
                      <div style="font-weight:600;">${m.patientName}</div>
                      <div style="font-size:11px; color:#6B7280;">${m.patientId}</div>
                    </td>
                    <td>
                      <div style="font-weight:700;">${m.medName}</div>
                      <div style="font-size:11.5px; color:#4B5563;">${m.dosage} &bull; ${m.route} &bull; ${m.frequency}</div>
                    </td>
                    <td>
                      ${m.allergyWarning ? `<span class="badge-status status-danger" style="font-size:11px;">Allergy Check</span>` : `<span style="font-size:11.5px; color:#6B7280;">Standard 5-Rights</span>`}
                    </td>
                    <td><span class="cm-pill ${statusCls}"><span class="cm-dot"></span>${m.status}</span></td>
                    <td class="text-right">
                      ${canRecord ? `
                        <button type="button" class="cm-btn cm-btn-dark" onclick="ClinicalModule.openMedAdminModal('${m.id}', '')">
                          Review &amp; Verify
                        </button>
                      ` : `
                        <button type="button" class="btn btn-sm btn-secondary" onclick="ClinicalModule.viewMedAdminDossier('${m.id}')">
                          View Record
                        </button>
                      `}
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // MEDICATION ADMINISTRATION INTERACTIVE MODAL (5-RIGHTS, HELD, MISSED, REFUSED)
  // -------------------------------------------------------------------------
  openMedAdminModal(medId, defaultAction = '') {
    const data = DataStore.get();
    const m = (data.medications || []).find(med => med.id === medId);
    if (!m) {
      App.showToast("Medication Not Found", "Could not locate order in database.", "warning");
      return;
    }
    const p = (data.patients || []).find(pt => pt.id === m.patientId) || {};
    if (String(p.status || "").toLowerCase() === "discharged") {
      App.showToast("Action Blocked — Discharged Patient", `${m.patientName} is discharged. Medication administration is disabled.`, "warning");
      return;
    }
    if (m.status === "Given") {
      App.showToast("Already Administered", `${m.medName} was already administered at ${m.administeredTime || 'earlier'}. Duplicate administration is blocked.`, "warning");
      this.viewMedAdminDossier(medId);
      return;
    }

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong style="font-size:14px; color:var(--text-primary);">${m.patientName}</strong>
            <span class="secondary-info">(${m.patientId}) &bull; ${p.age || '48'} yrs / ${p.gender || 'Active'} &bull; Room: <strong>${p.room || '204-A'}</strong></span>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
              Diagnosis: <strong>${this._maskDiag(p)}</strong> &bull; Adherence: <strong style="color:var(--primary);">${m.adherenceStatus || 'High Adherence (94%)'}</strong>
            </div>
          </div>
          <div>
            <span class="badge-status status-ready">${p.status || 'Active Inpatient'}</span>
          </div>
        </div>

        <!-- DRUG ALLERGY WARNING ALERT -->
        ${m.allergyWarning ? `
          <div style="background:#fee2e2; border:1px solid #ef4444; border-radius:8px; padding:12px 14px; margin-bottom:14px; color:#991b1b;">
            <div style="display:flex; align-items:center; gap:8px; font-weight:700; font-size:13px; margin-bottom:4px;">
              <i data-lucide="alert-triangle" style="width:16px; height:16px; color:#dc2626;"></i>
              CRITICAL DRUG ALLERGY CONTRAINDICATION
            </div>
            <div style="font-size:12.5px; margin-bottom:8px;">${m.allergyWarning}</div>
            <label style="display:flex; align-items:center; gap:8px; font-weight:600; font-size:12px; cursor:pointer;">
              <input type="checkbox" id="medAllergyAckCheck">
              <span>I confirm patient allergy wristband verified and contraindication evaluated.</span>
            </label>
          </div>
        ` : ''}

        <!-- MEDICATION ORDER CARD -->
        <div style="background:var(--card-bg); border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
            <div>
              <div style="font-size:15px; font-weight:700; color:var(--text-primary);">${m.medName}</div>
              <div style="font-size:13px; color:var(--primary); font-weight:600; margin-top:2px;">Dosage: ${m.dosage} &bull; Route: ${m.route} &bull; Freq: ${m.frequency}</div>
            </div>
            <div style="text-align:right;">
              <div class="med-badge-time" style="font-weight:700;">Scheduled: ${m.scheduledTime}</div>
              <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Prescribed by: ${m.doctor}</div>
            </div>
          </div>
        </div>

        <!-- ADMINISTRATION OUTCOME SELECTOR -->
        <div class="form-group" style="margin-bottom:14px;">
          <label style="font-weight:700; display:block; margin-bottom:8px;">Select Administration Outcome: <span style="color:var(--danger);">*</span></label>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:8px;">
            <button type="button" id="btnOutcomeGiven" class="btn ${defaultAction === 'Given' ? 'btn-primary' : 'btn-secondary'}" onclick="ClinicalModule.setMedAdminAction('Given')">
              <i data-lucide="check-circle-2" style="width:14px; height:14px; margin-right:4px;"></i> Given
            </button>
            <button type="button" id="btnOutcomeHeld" class="btn ${defaultAction === 'Held' ? 'btn-primary' : 'btn-secondary'}" onclick="ClinicalModule.setMedAdminAction('Held')">
              <i data-lucide="pause-circle" style="width:14px; height:14px; margin-right:4px;"></i> Held
            </button>
            <button type="button" id="btnOutcomeMissed" class="btn ${defaultAction === 'Missed' ? 'btn-danger' : 'btn-secondary'}" onclick="ClinicalModule.setMedAdminAction('Missed')">
              <i data-lucide="alert-octagon" style="width:14px; height:14px; margin-right:4px;"></i> Missed
            </button>
            <button type="button" id="btnOutcomeRefused" class="btn ${defaultAction === 'Refused' ? 'btn-primary' : 'btn-secondary'}" onclick="ClinicalModule.setMedAdminAction('Refused')">
              <i data-lucide="x-circle" style="width:14px; height:14px; margin-right:4px;"></i> Refused
            </button>
          </div>
          <input type="hidden" id="medAdminActionValue" value="${defaultAction}">
        </div>

        <!-- CONDITIONAL PANELS -->
        <!-- 1. GIVEN: 5-RIGHTS VERIFICATION -->
        <div id="panelMedGiven" style="display:${defaultAction === 'Given' ? 'block' : 'none'}; background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:var(--primary); margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="clipboard-check" style="width:14px; height:14px;"></i> Mandatory 5-Rights Verification Checklist <span style="color:var(--danger);">*</span>
          </div>
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px; font-size:12px;">
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" id="rightPatientCheck"> <span>Right Patient (${m.patientName})</span></label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" id="rightDrugCheck"> <span>Right Drug (${m.medName})</span></label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" id="rightDoseCheck"> <span>Right Dose (${m.dosage})</span></label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" id="rightRouteCheck"> <span>Right Route (${m.route})</span></label>
            <label style="display:flex; align-items:center; gap:6px; cursor:pointer;"><input type="checkbox" id="rightTimeCheck"> <span>Right Time (${m.scheduledTime})</span></label>
          </div>

          <div class="form-row" style="margin-top:12px;">
            <div class="form-group" style="flex:1;">
              <label for="medAdminTime">Administered Time</label>
              <input type="text" id="medAdminTime" class="form-control" value="${m.administeredTime || currentTime}">
            </div>
            <div class="form-group" style="flex:2;">
              <label for="medSideEffects">Medication Side Effect Assessment</label>
              <select id="medSideEffects" class="form-select">
                <option value="No adverse side effects observed / patient denies reaction" selected>No adverse side effects observed / patient denies reaction</option>
                <option value="Mild Nausea / Epigastric Discomfort">Mild Nausea / Epigastric Discomfort</option>
                <option value="Dizziness / Orthostatic Lightheadedness">Dizziness / Orthostatic Lightheadedness</option>
                <option value="Drowsiness / Lethargy">Drowsiness / Lethargy</option>
                <option value="Cutaneous Rash / Pruritus (Flagged for Doctor)">Cutaneous Rash / Pruritus (Flagged for Doctor)</option>
                <option value="Headache / Palpitations">Headache / Palpitations</option>
                <option value="Other (Specified in Administration Notes)">Other (Specified in Administration Notes)</option>
              </select>
            </div>
          </div>
        </div>

        <!-- 2. HELD REASON -->
        <div id="panelMedHeld" style="display:${defaultAction === 'Held' ? 'block' : 'none'}; background:#EFF6FF; border:1px solid #93C5FD; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:#1D4ED8; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="pause-circle" style="width:14px; height:14px;"></i> Clinical Dose Hold Documentation
          </div>
          <div class="form-group">
            <label for="medHeldReason">Clinical Reason for Holding Dose <span style="color:var(--danger);">*</span></label>
            <select id="medHeldReason" class="form-select">
              <option value="Hypotension / SBP below hold parameter">Hypotension / SBP below hold parameter</option>
              <option value="Bradycardia / HR below hold parameter">Bradycardia / HR below hold parameter</option>
              <option value="Patient NPO prior to procedure / diagnostic test">Patient NPO prior to procedure / diagnostic test</option>
              <option value="Pending critical lab / renal function / INR review">Pending critical lab / renal function / INR review</option>
              <option value="Attending physician temporary hold order">Attending physician temporary hold order</option>
            </select>
          </div>
        </div>

        <!-- 3. MISSED REASON -->
        <div id="panelMedMissed" style="display:${defaultAction === 'Missed' ? 'block' : 'none'}; background:#fff7ed; border:1px solid #fdba74; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:#c2410c; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="alert-circle" style="width:14px; height:14px;"></i> Missed Dose Structured Reason & Clinical Justification
          </div>
          <div class="form-group">
            <label for="medMissedReason">Reason for Missed Dose <span style="color:var(--danger);">*</span></label>
            <select id="medMissedReason" class="form-select">
              <option value="Patient asleep / resting (do not disturb protocol)">Patient asleep / resting (do not disturb protocol)</option>
              <option value="Patient away from ward (Radiology / OT / Dialysis)" selected>Patient away from ward (Radiology / OT / Dialysis)</option>
              <option value="Patient Fasting / NPO for diagnostic investigation">Patient Fasting / NPO for diagnostic investigation</option>
              <option value="Withheld due to vitals parameter (e.g. low BP / Bradycardia)">Withheld due to vitals parameter (e.g. low BP / Bradycardia)</option>
              <option value="Medication temporarily unavailable from Hospital Pharmacy">Medication temporarily unavailable from Hospital Pharmacy</option>
              <option value="Physician verbal order to withhold">Physician verbal order to withhold</option>
              <option value="Other clinical reason (explain in notes)">Other clinical reason (explain in notes)</option>
            </select>
          </div>
        </div>

        <!-- 3. REFUSED REASON -->
        <div id="panelMedRefused" style="display:${defaultAction === 'Refused' ? 'block' : 'none'}; background:#fdf2f8; border:1px solid #f472b6; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
          <div style="font-weight:700; font-size:12px; text-transform:uppercase; color:#be185d; margin-bottom:8px; display:flex; align-items:center; gap:6px;">
            <i data-lucide="x-circle" style="width:14px; height:14px;"></i> Patient Dose Refusal Documentation
          </div>
          <div class="form-group">
            <label for="medRefusedReason">Patient Stated Reason for Refusal <span style="color:var(--danger);">*</span></label>
            <select id="medRefusedReason" class="form-select">
              <option value="Patient reports acute nausea / vomiting" selected>Patient reports acute nausea / vomiting</option>
              <option value="Patient fears adverse side effects based on prior experience">Patient fears adverse side effects based on prior experience</option>
              <option value="Patient requests attending physician consultation first">Patient requests attending physician consultation first</option>
              <option value="Patient refused without providing reason">Patient refused without providing reason</option>
            </select>
          </div>
          <div style="font-size:12px; color:#be185d; margin-top:6px;">
            Policy Requirement: Patient counseled on therapeutic benefit; attending physician paged for medication re-evaluation.
          </div>
        </div>

        <!-- MEDICATION ADMINISTRATION NOTES -->
        <div class="form-group" style="margin-bottom:14px;">
          <label for="medAdminNotes" style="font-weight:700;">Medication Administration Notes & Remarks</label>
          <textarea id="medAdminNotes" class="form-control" rows="3" placeholder="${defaultAction === 'Given' ? 'e.g. Swallowed whole with 100mL water. Patient tolerated well, no acute distress.' : 'Document clinical rationale, physician paging status, patient statements, or follow-up plan...'}">${m.notes || ''}</textarea>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.confirmMedAdmin('${m.id}')">
        <i data-lucide="check"></i> Confirm Administration
      </button>
    `;

    App.openModal(
      `Medication Administration & Safety Record — ${m.medName}`,
      modalBody,
      modalFooter
    );
    if (window.lucide) lucide.createIcons();
  },

  setMedAdminAction(action) {
    const input = document.getElementById("medAdminActionValue");
    if (input) input.value = action;

    const btnGiven = document.getElementById("btnOutcomeGiven");
    const btnHeld = document.getElementById("btnOutcomeHeld");
    const btnMissed = document.getElementById("btnOutcomeMissed");
    const btnRefused = document.getElementById("btnOutcomeRefused");

    if (btnGiven) btnGiven.className = action === "Given" ? "btn btn-primary" : "btn btn-secondary";
    if (btnHeld) btnHeld.className = action === "Held" ? "btn btn-primary" : "btn btn-secondary";
    if (btnMissed) btnMissed.className = action === "Missed" ? "btn btn-danger" : "btn btn-secondary";
    if (btnRefused) btnRefused.className = action === "Refused" ? "btn btn-primary" : "btn btn-secondary";

    const panelGiven = document.getElementById("panelMedGiven");
    const panelHeld = document.getElementById("panelMedHeld");
    const panelMissed = document.getElementById("panelMedMissed");
    const panelRefused = document.getElementById("panelMedRefused");

    if (panelGiven) panelGiven.style.display = action === "Given" ? "block" : "none";
    if (panelHeld) panelHeld.style.display = action === "Held" ? "block" : "none";
    if (panelMissed) panelMissed.style.display = action === "Missed" ? "block" : "none";
    if (panelRefused) panelRefused.style.display = action === "Refused" ? "block" : "none";
  },

  confirmMedAdmin(medId) {
    const data = DataStore.get();
    const m = (data.medications || []).find(med => med.id === medId);
    if (!m) return;

    const p = (data.patients || []).find(pt => pt.id === m.patientId) || {};
    if (String(p.status || "").toLowerCase() === "discharged") {
      App.showToast("Action Blocked — Discharged Patient", `${m.patientName} is discharged. Medication administration is disabled.`, "warning");
      return;
    }
    if (m.status === "Given") {
      App.showToast("Already Administered", `${m.medName} has already been given. Duplicate administration blocked.`, "warning");
      App.closeModal();
      return;
    }

    // Check allergy acknowledgment if warning present
    const ackCheck = document.getElementById("medAllergyAckCheck");
    if (ackCheck && !ackCheck.checked) {
      App.showToast("Safety Check Required", "Please check the allergy verification checkbox before confirming.", "warning");
      return;
    }

    const action = document.getElementById("medAdminActionValue") ? document.getElementById("medAdminActionValue").value : "";
    if (!action) {
      App.showToast("Outcome Required", "Select an administration outcome (Given, Held, Missed, or Refused) before confirming.", "warning");
      return;
    }
    if (action === "Given") {
      const fiveRightIds = ["rightPatientCheck", "rightDrugCheck", "rightDoseCheck", "rightRouteCheck", "rightTimeCheck"];
      const allFiveChecked = fiveRightIds.every(id => {
        const el = document.getElementById(id);
        return !el || el.checked;
      });
      if (!allFiveChecked) {
        App.showToast("5-Rights Required", "Confirm all 5 Rights (Patient, Drug, Dose, Route, Time) before recording dose Given.", "warning");
        return;
      }
    }

    const notesInput = document.getElementById("medAdminNotes");
    const notes = notesInput ? notesInput.value.trim() : "";
    if (action !== "Given" && !notes) {
      App.showToast("Note Required", `Please enter a brief clinical reason/observation when recording medication as ${action}.`, "warning");
      return;
    }
    const adminTime = document.getElementById("medAdminTime") ? document.getElementById("medAdminTime").value : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const sideEffects = document.getElementById("medSideEffects") ? document.getElementById("medSideEffects").value : "None reported";
    const heldReason = document.getElementById("medHeldReason") ? document.getElementById("medHeldReason").value : "";
    const missedReason = document.getElementById("medMissedReason") ? document.getElementById("medMissedReason").value : "";
    const refusedReason = document.getElementById("medRefusedReason") ? document.getElementById("medRefusedReason").value : "";

    m.status = action;
    m.administeredTime = adminTime;
    m.notes = notes || (action === "Given" ? "Dose administered as ordered with 5-Rights verified." : (action === "Held" ? heldReason : (action === "Missed" ? missedReason : refusedReason)));
    m.sideEffects = action === "Given" ? sideEffects : `N/A - Dose ${action}`;
    if (action === "Held") m.heldReason = heldReason;
    if (action === "Missed") m.missedReason = missedReason;
    if (action === "Refused") m.refusedReason = refusedReason;
    m.adherenceStatus = action === "Given" ? "Adherent (100%)" : (action === "Held" ? "Clinical Hold" : (action === "Missed" ? "Dose Missed" : "Patient Refused"));
    m.administeredBy = data.nurseProfile ? data.nurseProfile.name : "Sarah Johnson, RN";

    DataStore.save(data);
    DataStore.logActivity(`Medication ${action}`, `${m.medName} (${m.dosage}) recorded as ${action} for ${m.patientName}. Remarks: ${m.notes}`, "medication");
    App.closeModal();
    App.showToast("Medication Recorded", `${m.medName} recorded as ${action} successfully.`, "success");

    // Re-render current active workspace (Dashboard, Ward Med Round, Patient eMAR, or Medications)
    if (this._returnToDashboard) {
      this._returnToDashboard = false;
      Navigation.navigateTo("dashboard");
      return;
    }
    const medRoundBody = document.getElementById("clinicalCareTabBody");
    if (medRoundBody && window.location.hash.includes("med-round")) {
      this.renderWardMedRound(medRoundBody, true);
      if (window.lucide) lucide.createIcons();
      return;
    }
    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("medLabTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body && window.location.hash.includes("patient-detail")) {
      Navigation.handleHashChange();
      return;
    }
    if (body) {
      this.renderMedications(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  viewMedAdminDossier(medId) {
    const data = DataStore.get();
    const m = (data.medications || []).find(med => med.id === medId);
    if (!m) return;

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong style="font-size:14px; color:var(--text-primary);">${m.patientName}</strong>
            <span class="secondary-info">(${m.patientId}) &bull; Scheduled: <strong>${m.scheduledTime}</strong></span>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Hospital: <strong>${m.hospital}</strong> &bull; Prescriber: <strong>${m.doctor}</strong></div>
          </div>
          <div>
            <span class="badge-status ${m.status === 'Given' ? 'status-ready' : (m.status === 'Missed' ? 'status-danger' : 'status-waiting')}">${m.status}</span>
          </div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:14px; background:var(--card-bg);">
          <div style="font-size:15px; font-weight:700; color:var(--text-primary);">${m.medName} (${m.dosage})</div>
          <div style="font-size:12.5px; color:var(--text-secondary); margin-top:2px;">Route: <strong>${m.route}</strong> &bull; Frequency: <strong>${m.frequency}</strong> &bull; Indication: <strong>${m.indication || 'Therapeutic Maintenance'}</strong></div>
        </div>

        ${m.allergyWarning ? `
          <div style="background:#fee2e2; border:1px solid #ef4444; border-radius:6px; padding:10px 12px; margin-bottom:14px; color:#991b1b; font-size:12px;">
            <strong>⚠️ Allergy Warning Noted:</strong> ${m.allergyWarning}
          </div>
        ` : ''}

        <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:12px; margin-bottom:14px;">
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:var(--app-bg);">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Medication Adherence Status</div>
            <div style="font-size:14px; font-weight:700; color:var(--primary); margin-top:2px;">${m.adherenceStatus || 'Adherent'}</div>
          </div>
          <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px; background:var(--app-bg);">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Administered Timestamp</div>
            <div style="font-size:14px; font-weight:700; color:var(--text-primary); margin-top:2px;">${m.administeredTime || 'N/A'}</div>
          </div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px; background:var(--card-bg);">
          <div style="font-size:11px; color:var(--text-secondary); font-weight:700; text-transform:uppercase; margin-bottom:4px;">Observed Side Effects</div>
          <div style="font-size:13px; color:var(--text-primary);">${m.sideEffects || 'None reported'}</div>
        </div>

        <div style="border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px; background:var(--card-bg);">
          <div style="font-size:11px; color:var(--text-secondary); font-weight:700; text-transform:uppercase; margin-bottom:4px;">Medication Administration Notes & Audit Remarks</div>
          <div style="font-size:13px; color:var(--text-primary); line-height:1.5;">${m.notes || 'Routine protocol administered.'}</div>
        </div>

        <div style="font-size:11.5px; color:var(--text-secondary); text-align:right;">
          Administered & Logged by: <strong>${m.administeredBy || 'Sister Sunita Rao, RN'}</strong>
        </div>
      </div>
    `;

    App.openModal(
      `Medication Details — ${m.id}`,
      modalBody,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
  },

  // =========================================================================
  // PAGE 7: CARE PLAN MANAGEMENT (SIMPLIFIED 2-STEP FLOW: LIST -> PLAN WORKSPACE)
  // =========================================================================
  selectedCarePlanId: null,
  carePlanSearchQuery: "",

  selectCarePlan(planId) {
    this.selectedCarePlanId = planId;
    if (document.getElementById("careMonitoringTabBody") && window.Navigation) {
      Navigation.navigateTo("care-monitoring", { tab: Navigation.currentTab || "careplans", planId });
      return;
    }
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderCarePlans(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  backToCarePlansList() {
    this.selectedCarePlanId = null;
    if (document.getElementById("careMonitoringTabBody") && window.Navigation) {
      Navigation.goBack();
      return;
    }
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderCarePlans(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  searchCarePlans(query) {
    this.carePlanSearchQuery = query || "";
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderCarePlans(body);
      if (window.lucide) lucide.createIcons();
      const input = document.getElementById("carePlanSearchInput");
      if (input) {
        input.focus();
        const len = input.value.length;
        input.setSelectionRange(len, len);
      }
    }
  },

  renderCarePlans(container) {
    if (!container) return;
    const plans = DataStore.getFilteredCarePlans();
    const patients = DataStore.getFilteredPatients ? DataStore.getFilteredPatients() : (DataStore.get().patients || []);
    const allMeds = DataStore.getFilteredMedications ? DataStore.getFilteredMedications() : [];

    const getInitials = (name) => (name || "PT").split(" ").filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join("");

    // DETAIL VIEW (MATCHING CARE MANAGEMENT DETAIL IMAGES 2-6)
    if (this.selectedCarePlanId) {
      const cp = plans.find(p => p.id === this.selectedCarePlanId) || (DataStore.get().carePlans || []).find(p => p.id === this.selectedCarePlanId);
      if (cp) {
        const pt = patients.find(p => p.id === cp.patientId) || {};
        const tasks = cp.assignedTasks || [];
        const dailyLogs = cp.dailyProgressLog || [];
        const ptMeds = allMeds.filter(m => m.patientId === cp.patientId);
        const statusStyle = cp.status === "Completed"
          ? "background:#DCFCE7; color:#166534;"
          : cp.status === "Under Review"
            ? "background:#FEF3C7; color:#92400E;"
            : "background:#ECFDF5; color:#047857;";

        container.innerHTML = `
          <!-- TOP BAR -->
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.backToCarePlansList()" style="display:inline-flex; align-items:center; gap:6px;">
              <i data-lucide="arrow-left" style="width:14px; height:14px;"></i> Back to Care Plans
            </button>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.openUpdateInterventionsModal('${cp.id}')">
                <i data-lucide="edit-3" style="width:13px; height:13px;"></i> Edit Care Plan
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.openRecordDailyProgressModal('${cp.id}')">
                <i data-lucide="check" style="width:13px; height:13px;"></i> Review Care Plan
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="ClinicalModule.openAddCarePlanNoteModal('${cp.id}')">
                <i data-lucide="clock" style="width:13px; height:13px;"></i> Add Follow-up Note
              </button>
              ${cp.status !== "Completed" ? `
                <button type="button" class="btn btn-secondary btn-sm" style="color:#DC2626; border-color:#FECACA;" onclick="ClinicalModule.closeCarePlan('${cp.id}')">
                  <i data-lucide="x" style="width:13px; height:13px;"></i> Close Care Plan
                </button>
              ` : ''}
              <button type="button" class="btn btn-primary btn-sm" onclick="Navigation.navigate('patient-detail', { id: '${cp.patientId}' })">
                <i data-lucide="eye" style="width:13px; height:13px;"></i> Open Patient Chart
              </button>
            </div>
          </div>

          <!-- PATIENT BANNER -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-body" style="padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
              <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:42px; height:42px; border-radius:50%; background:#18181B; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:14px;">
                  ${getInitials(cp.patientName)}
                </div>
                <div>
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <h2 style="font-size:16px; font-weight:700; margin:0; color:#111827;">${cp.patientName}</h2>
                    <span style="padding:2px 9px; border-radius:999px; font-size:11px; font-weight:600; ${statusStyle}">&bull; ${cp.status || 'Active'}</span>
                  </div>
                  <div style="font-size:12px; color:#6B7280; margin-top:3px;">
                    Patient ID: <strong>${cp.patientId}</strong> &bull; Room: <strong>${pt.room || '204-A'}</strong> &bull; Age: <strong>${pt.age || '48'}</strong> &bull; Gender: <strong>${pt.gender || 'Patient'}</strong> &bull; Blood Group: <strong>${pt.bloodGroup || 'O+'}</strong>
                  </div>
                </div>
              </div>
              <div style="text-align:right;">
                <div style="font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase; letter-spacing:0.04em;">Active Facility</div>
                <div style="font-size:12.5px; font-weight:600; color:#111827;">${DataStore.getActiveHospital()}</div>
              </div>
            </div>
          </div>

          <!-- LONGITUDINAL CARE PLAN SPECIFICATION + MILESTONES -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-body" style="padding:18px 20px;">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:14px;">
                <div>
                  <div style="font-size:10.5px; font-weight:700; color:#6B7280; text-transform:uppercase; letter-spacing:0.05em;">Longitudinal Care Plan Specification</div>
                  <h3 style="font-size:16px; font-weight:700; color:#111827; margin:3px 0 4px 0;">${cp.planName}</h3>
                  <p style="font-size:12.5px; color:#6B7280; margin:0; max-width:740px;">${cp.goals || 'Multidisciplinary nursing & medical care plan with continuous parameter monitoring.'}</p>
                </div>
                <div style="text-align:right;">
                  <span style="display:inline-block; background:#F3F4F6; color:#374151; padding:3px 10px; border-radius:6px; font-size:11.5px; font-weight:600;">${cp.programLinked || pt.primaryDiagnosis || 'General Care'}</span>
                  <div style="font-size:11px; color:#6B7280; margin-top:4px;">Plan ID: <strong>${cp.id}</strong></div>
                </div>
              </div>

              <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px; padding:12px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; margin-bottom:16px;">
                <div>
                  <div style="font-size:11px; color:#6B7280;">Start Date</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827;">${cp.startDate || pt.admissionDate || '2026-11-20'}</div>
                </div>
                <div>
                  <div style="font-size:11px; color:#6B7280;">Target Range</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827;">${cp.targetRange || 'Within normal baseline'}</div>
                </div>
                <div>
                  <div style="font-size:11px; color:#6B7280;">Next Formal Review</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827;">${cp.nextFollowUp || 'Routine'}</div>
                </div>
                <div>
                  <div style="font-size:11px; color:#6B7280;">Current Status</div>
                  <div><span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; ${statusStyle}">&bull; ${cp.status || 'Active'}</span></div>
                </div>
              </div>

              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <span style="font-size:12px; font-weight:700; color:#111827;">Milestone Protocol Progression</span>
                <span style="font-size:12px; font-weight:700; color:#059669;">${cp.progress}% Completed</span>
              </div>
              <div style="width:100%; height:7px; background:#E5E7EB; border-radius:999px; overflow:hidden; margin-bottom:14px;">
                <div style="width:${cp.progress}%; height:100%; background:#059669; border-radius:999px;"></div>
              </div>

              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
                ${tasks.length === 0 ? `
                  <div style="font-size:12px; color:#6B7280;">No milestones added yet. Click <strong>Edit Care Plan</strong> to add tasks.</div>
                ` : tasks.map(t => `
                  <div onclick="ClinicalModule.completeCareTask('${cp.id}', '${t.id}')" style="padding:10px 12px; border:1px solid ${t.status === 'Completed' ? '#A7F3D0' : '#E5E7EB'}; background:${t.status === 'Completed' ? '#F0FDF4' : '#FFFFFF'}; border-radius:8px; cursor:pointer; display:flex; align-items:flex-start; gap:8px;">
                    <span style="font-size:14px; color:${t.status === 'Completed' ? '#059669' : '#9CA3AF'};">${t.status === 'Completed' ? '&#9745;' : '&#9744;'}</span>
                    <div>
                      <div style="font-size:12px; font-weight:600; color:#111827;">${t.title}</div>
                      <div style="font-size:11px; color:#6B7280; margin-top:2px;">Schedule: ${t.frequency}${t.completedAt ? ' &bull; Done ' + t.completedAt : ''}</div>
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>

          <!-- DEFINED CLINICAL GOALS & TARGET MILESTONES -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="target"></i> Defined Clinical Goals &amp; Target Milestones</div>
              <span class="secondary-info">Evaluated per shift</span>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table" style="font-size:12.5px;">
                  <thead>
                    <tr>
                      <th>Clinical Goal</th>
                      <th>Target Outcome</th>
                      <th>Target Date</th>
                      <th>Goal Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Primary Care Objective</strong></td>
                      <td>${cp.goals || 'Stabilize clinical condition'}</td>
                      <td>${cp.nextFollowUp || 'Ongoing'}</td>
                      <td><span class="badge-status ${cp.progress >= 100 ? 'status-completed' : 'status-waiting'}">${cp.progress >= 100 ? 'Achieved' : 'In Progress'}</span></td>
                    </tr>
                    <tr>
                      <td><strong>Parameter Stability</strong></td>
                      <td>${cp.targetRange || 'Maintain normal vital signs'}</td>
                      <td>${cp.nextFollowUp || 'Daily'}</td>
                      <td><span class="badge-status status-ready">Monitoring Active</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- TREATMENT & MONITORING PLAN -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header">
              <div class="portal-card-title"><i data-lucide="stethoscope"></i> Multidisciplinary Treatment &amp; Monitoring Plan</div>
            </div>
            <div class="portal-card-body">
              <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:14px;">
                <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; font-weight:700; color:#6B7280; text-transform:uppercase; margin-bottom:6px;">Required Treatment Activities</div>
                  <div style="font-size:12.5px; color:#111827; line-height:1.55;">${cp.intervention || 'Follow scheduled nursing interventions, medication administration, and patient education.'}</div>
                </div>
                <div style="padding:12px 14px; background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; font-weight:700; color:#6B7280; text-transform:uppercase; margin-bottom:6px;">Monitoring &amp; Alert Thresholds</div>
                  <div style="font-size:12.5px; color:#111827; margin-bottom:4px;"><strong>Parameters:</strong> ${cp.monitoringParameters || 'Vitals, SpO2, Pain Score'}</div>
                  <div style="font-size:12px; color:#B91C1C;"><strong>Escalate If:</strong> ${cp.alertThreshold || 'Escalate immediately on abnormal readings.'}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- MEDICATION MANAGEMENT PLAN -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="pill"></i> Medication Management Plan</div>
              <span class="secondary-info">Linked to patient chart</span>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table" style="font-size:12.5px;">
                  <thead>
                    <tr>
                      <th>Medication Name</th>
                      <th>Dosage</th>
                      <th>Frequency</th>
                      <th>Status</th>
                      <th>Instructions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${ptMeds.length === 0 ? `
                      <tr><td colspan="5" style="text-align:center; padding:18px; color:#6B7280;">No active scheduled medications linked to this patient.</td></tr>
                    ` : ptMeds.map(m => `
                      <tr>
                        <td><strong>${m.medicationName}</strong></td>
                        <td>${m.dosage}</td>
                        <td>${m.frequency}</td>
                        <td><span class="badge-status status-routine">${m.status}</span></td>
                        <td style="font-size:12px; color:#6B7280;">${m.indication || m.notes || 'Administer per doctor order.'}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- DIET & EXERCISE 2-COLUMN CARDS -->
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:16px;">
            <div class="portal-card">
              <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="utensils"></i> Diet &amp; Nutritional Recommendations</div></div>
              <div class="portal-card-body" style="font-size:12.5px; color:#374151; line-height:1.55;">
                <div><strong>Dietary Guidance:</strong> ${cp.dietGuidance || "Balanced hospital diet; low sodium and adequate hydration per doctor's instructions."}</div>
              </div>
            </div>
            <div class="portal-card">
              <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="activity"></i> Exercise &amp; Physical Activity</div></div>
              <div class="portal-card-body" style="font-size:12.5px; color:#374151; line-height:1.55;">
                <div><strong>Recommended Activity:</strong> ${cp.activityGuidance || 'Graduated ambulation as tolerated; follow fall-prevention precautions.'}</div>
              </div>
            </div>
          </div>

          <!-- CARE TEAM & RESPONSIBILITIES -->
          <div class="portal-card" style="margin-bottom:16px;">
            <div class="portal-card-header"><div class="portal-card-title"><i data-lucide="users"></i> Multidisciplinary Care Team &amp; Responsibilities</div></div>
            <div class="portal-card-body">
              <div style="display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:12px;">
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Assigned Doctor (Lead)</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${pt.assignedDoctor || 'Dr. Rajesh Mehta, MD'}</div>
                </div>
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Assigned Clinical Nurse</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${(DataStore.get().nurseProfile && DataStore.get().nurseProfile.name) || 'Sarah Johnson, RN'}</div>
                </div>
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Ward / Location</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${pt.ward || 'Ward 2'} &bull; ${pt.room || '204-A'}</div>
                </div>
                <div style="padding:10px 12px; border:1px solid #E5E7EB; border-radius:8px;">
                  <div style="font-size:11px; color:#6B7280;">Care Program</div>
                  <div style="font-size:12.5px; font-weight:700; color:#111827; margin-top:2px;">${cp.programLinked || 'Inpatient Care'}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- PROGRESS NOTES & PLAN HISTORY -->
          <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title"><i data-lucide="file-text"></i> Progress Notes &amp; Plan History (${dailyLogs.length})</div>
              <button type="button" class="btn btn-sm btn-primary" onclick="ClinicalModule.openRecordDailyProgressModal('${cp.id}')">
                <i data-lucide="plus" style="width:12px; height:12px;"></i> Conduct Review
              </button>
            </div>
            <div class="portal-card-body">
              ${dailyLogs.length === 0 ? `
                <div style="padding:18px; text-align:center; color:#6B7280; font-size:12.5px;">No clinical reviews logged yet. Click <strong>Conduct Review</strong> to record progress.</div>
              ` : dailyLogs.map(log => `
                <div style="padding:10px 12px; border-bottom:1px solid #F3F4F6; font-size:12.5px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                    <strong style="color:#111827;">${log.date} &bull; ${log.shift || 'Day Shift'} &mdash; ${log.nurseName || 'Sarah Johnson, RN'}</strong>
                    <span class="badge-status status-ready">${log.progressPercent}% Progress</span>
                  </div>
                  <div style="color:#374151; line-height:1.5;">${log.dailyProgressNotes}</div>
                  ${log.patientResponse ? `<div style="font-size:11.5px; color:#047857; margin-top:3px;"><strong>Patient Response:</strong> ${log.patientResponse}</div>` : ''}
                </div>
              `).join("")}
            </div>
          </div>
        `;
        if (window.lucide) lucide.createIcons();
        return;
      } else {
        this.selectedCarePlanId = null;
      }
    }

    // LIST VIEW (MATCHING CARE MANAGEMENT IMAGE 1)
    const activeTab = this.activeCarePlanTab || "all";
    let filteredPlans = plans.filter(p => {
      if (activeTab === "active") return p.status === "Active";
      if (activeTab === "completed") return p.status === "Completed";
      if (activeTab === "review") return p.status === "Under Review";
      return true;
    });

    if (this.carePlanSearchQuery) {
      const q = this.carePlanSearchQuery.toLowerCase();
      filteredPlans = filteredPlans.filter(p =>
        (p.patientName && p.patientName.toLowerCase().includes(q)) ||
        (p.patientId && p.patientId.toLowerCase().includes(q)) ||
        (p.planName && p.planName.toLowerCase().includes(q)) ||
        (p.programLinked && p.programLinked.toLowerCase().includes(q))
      );
    }

    container.innerHTML = `
      <!-- SEARCH & STATUS FILTER BAR -->
      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:10px; flex:1; flex-wrap:wrap;">
            <div style="position:relative; flex:1; min-width:240px; max-width:420px;">
              <i data-lucide="search" style="position:absolute; left:10px; top:9px; width:15px; height:15px; color:#9CA3AF;"></i>
              <input
                type="text"
                id="carePlanSearchInput"
                class="form-control"
                style="padding-left:32px; height:34px; font-size:12.5px;"
                placeholder="Search patient name, ID, condition, or plan title..."
                value="${(this.carePlanSearchQuery || '').replace(/"/g, '&quot;')}"
                oninput="ClinicalModule.searchCarePlans(this.value)"
              >
            </div>
            <select onchange="ClinicalModule.switchCarePlanTab(this.value)" style="width:auto; min-width:165px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer;">
              <option value="all" ${activeTab === 'all' ? 'selected' : ''}>All Statuses (${plans.length})</option>
              <option value="active" ${activeTab === 'active' ? 'selected' : ''}>Active (${plans.filter(p => p.status === 'Active').length})</option>
              <option value="review" ${activeTab === 'review' ? 'selected' : ''}>Under Review (${plans.filter(p => p.status === 'Under Review').length})</option>
              <option value="completed" ${activeTab === 'completed' ? 'selected' : ''}>Completed (${plans.filter(p => p.status === 'Completed').length})</option>
            </select>
          </div>
          <div style="font-size:12px; color:#6B7280;">Showing <strong>${filteredPlans.length}</strong> records</div>
        </div>
      </div>

      <!-- CARE PLANS TABLE -->
      <div class="portal-card">
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table" style="font-size:12.5px;">
              <thead>
                <tr>
                  <th>CARE PLAN ID</th>
                  <th>PATIENT DETAILS</th>
                  <th>MEDICAL CONDITION</th>
                  <th>CARE PLAN TITLE</th>
                  <th>CARE TEAM</th>
                  <th>MILESTONE PROGRESS</th>
                  <th>NEXT REVIEW</th>
                  <th>STATUS</th>
                  <th style="text-align:right;">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                ${filteredPlans.length === 0 ? `
                  <tr><td colspan="9" style="text-align:center; padding:36px; color:#6B7280;">No patient care plans match this filter.</td></tr>
                ` : filteredPlans.map(cp => {
                  const pt = patients.find(p => p.id === cp.patientId) || {};
                  const statusStyle = cp.status === "Completed"
                    ? "background:#DCFCE7; color:#166534;"
                    : cp.status === "Under Review"
                      ? "background:#FEF3C7; color:#92400E;"
                      : "background:#ECFDF5; color:#047857;";

                  return `
                    <tr style="cursor:pointer;" onclick="ClinicalModule.selectCarePlan('${cp.id}')">
                      <td><code>${cp.id}</code></td>
                      <td>
                        <div style="display:flex; align-items:center; gap:9px;">
                          <div style="width:30px; height:30px; border-radius:50%; background:#18181B; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0;">
                            ${getInitials(cp.patientName)}
                          </div>
                          <div>
                            <div style="font-weight:600; color:#111827;">${cp.patientName}</div>
                            <div style="font-size:11px; color:#6B7280;">${cp.patientId} &bull; ${pt.room || '204-A'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span style="display:inline-block; background:#F3F4F6; color:#374151; padding:3px 8px; border-radius:5px; font-size:11px; font-weight:500;">
                          ${cp.programLinked || pt.primaryDiagnosis || 'General Care'}
                        </span>
                      </td>
                      <td><strong style="color:#111827;">${cp.planName}</strong></td>
                      <td style="font-size:12px; color:#4B5563;">${pt.assignedDoctor || 'Dr. Rajesh Mehta, MD'}</td>
                      <td>
                        <div style="display:flex; align-items:center; gap:8px; min-width:110px;">
                          <div style="flex:1; height:6px; background:#E5E7EB; border-radius:999px; overflow:hidden;">
                            <div style="width:${cp.progress}%; height:100%; background:#059669; border-radius:999px;"></div>
                          </div>
                          <span style="font-size:11.5px; font-weight:600; color:#111827;">${cp.progress}%</span>
                        </div>
                      </td>
                      <td style="font-size:12px; color:#374151;">${cp.nextFollowUp || 'Routine'}</td>
                      <td>
                        <span style="padding:2px 8px; border-radius:999px; font-size:11px; font-weight:600; ${statusStyle}">&bull; ${cp.status || 'Active'}</span>
                      </td>
                      <td style="text-align:right; white-space:nowrap;" onclick="event.stopPropagation()">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="ClinicalModule.selectCarePlan('${cp.id}')" style="padding:3px 9px; font-size:11.5px;">
                          <i data-lucide="eye" style="width:12px; height:12px;"></i> Details
                        </button>
                        <button type="button" class="btn btn-sm btn-secondary" onclick="ClinicalModule.openRecordDailyProgressModal('${cp.id}')" style="padding:3px 9px; font-size:11.5px;">
                          + Plan
                        </button>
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
    if (window.lucide) lucide.createIcons();
  },

  openCreateCarePlanModal() {
    const patients = DataStore.getFilteredPatients ? DataStore.getFilteredPatients() : [];
    const modalBody = `
      <div style="font-size:13px;">
        <div class="form-group">
          <label>Select Patient *</label>
          <select id="newCpPatientId" class="form-select">
            ${patients.map(p => `<option value="${p.id}">${p.name} (${p.id} • ${p.room})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label>Care Plan Title *</label>
          <input type="text" id="newCpTitle" class="form-control" placeholder="e.g. Hypertension & Diabetes Stabilization Plan">
        </div>
        <div class="form-group">
          <label>Clinical Goal *</label>
          <input type="text" id="newCpGoal" class="form-control" placeholder="e.g. Maintain BP < 130/80 mmHg and fasting glucose < 130 mg/dL">
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="form-group">
            <label>Monitoring Parameters</label>
            <input type="text" id="newCpParams" class="form-control" value="BP, Pulse, SpO2 every 4h">
          </div>
          <div class="form-group">
            <label>Next Review</label>
            <input type="text" id="newCpNext" class="form-control" value="Tomorrow, 10:00 AM">
          </div>
        </div>
      </div>
    `;
    const footer = `
      <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button type="button" class="btn btn-primary" onclick="ClinicalModule.saveNewCarePlan()">Create Care Plan</button>
    `;
    App.openModal("Create New Care Plan", modalBody, footer);
  },

  saveNewCarePlan() {
    const pid = document.getElementById("newCpPatientId")?.value;
    const title = document.getElementById("newCpTitle")?.value.trim();
    const goal = document.getElementById("newCpGoal")?.value.trim();
    if (!pid || !title || !goal) {
      App.showToast("Required", "Please enter patient, plan title, and clinical goal.", "warning");
      return;
    }
    const data = DataStore.get();
    const pt = (data.patients || []).find(p => p.id === pid) || {};
    const newId = "CP-" + (Math.floor(Math.random() * 400) + 510);
    if (!Array.isArray(data.carePlans)) data.carePlans = [];
    data.carePlans.unshift({
      id: newId,
      hospital: pt.hospital || DataStore.getActiveHospital(),
      patientId: pid,
      patientName: pt.name || pid,
      planName: title,
      programLinked: pt.primaryDiagnosis || "Inpatient Care",
      goals: goal,
      monitoringParameters: document.getElementById("newCpParams")?.value.trim() || "Vitals every 4h",
      targetRange: "Within normal clinical range",
      alertThreshold: "Escalate immediately on abnormal readings",
      intervention: "Follow scheduled bedside nursing checks and medication adherence.",
      nextFollowUp: document.getElementById("newCpNext")?.value.trim() || "Tomorrow",
      progress: 15,
      status: "Active",
      assignedTasks: [
        { id: "CPT-" + Date.now().toString().slice(-3), title: "Baseline assessment & vitals", frequency: "Day 1", status: "Pending" }
      ],
      dailyProgressLog: []
    });
    DataStore.save(data);
    App.closeModal();
    App.showToast("Care Plan Created", `${title} created for ${pt.name || pid}.`, "success");
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) this.renderCarePlans(body);
  },

  closeCarePlan(cpId) {
    const data = DataStore.get();
    const cp = (data.carePlans || []).find(p => p.id === cpId);
    if (!cp) return;
    cp.status = "Completed";
    cp.progress = 100;
    DataStore.save(data);
    App.showToast("Care Plan Closed", `${cp.planName} marked as Completed.`, "success");
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) this.renderCarePlans(body);
  },

  switchCarePlanTab(tabKey) {
    this.activeCarePlanTab = tabKey;
    const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderCarePlans(body);
      if (window.lucide) lucide.createIcons();
    }
  },

  // -------------------------------------------------------------------------
  // CARE PLAN CLINICAL DOSSIER MODAL
  // -------------------------------------------------------------------------
  openCarePlanDetailModal(planId) {
    const data = DataStore.get();
    const cp = data.carePlans.find(c => c.id === planId);
    if (!cp) return;

    const patient = data.patients.find(pt => pt.id === cp.patientId) || {};
    const tasks = cp.assignedTasks || [];
    const dailyLogs = cp.dailyProgressLog || [];

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 16px; margin-bottom:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong style="font-size:14px; color:var(--text-primary);">${cp.patientName}</strong> 
            <span class="secondary-info">(${cp.patientId}) &bull; ${patient.age || '48'} yrs / ${patient.gender || 'Active'} &bull; Room: <strong>${patient.room || '204-A'}</strong></span>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Primary Diagnosis: <strong>${patient.primaryDiagnosis || 'Clinical Care'}</strong></div>
          </div>
          <div>
            <span class="badge-status ${cp.status === 'Completed' ? 'status-completed' : 'status-ready'}">${cp.status}</span>
          </div>
        </div>

        <!-- 2-COL DETAILS -->
        <div class="form-row" style="margin-bottom:14px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            <div style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Clinical Goals</div>
            <div style="margin-top:4px; font-weight:500; color:var(--text-primary);">${cp.goals}</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="font-size:11px; font-weight:700; color:var(--text-muted); text-transform:uppercase;">Nursing Interventions</span>
              <button class="btn btn-sm btn-secondary" style="padding:2px 8px; font-size:11px;" onclick="ClinicalModule.openUpdateInterventionsModal('${cp.id}')">
                <i data-lucide="edit-2" style="width:11px; height:11px; margin-right:3px;"></i> Update
              </button>
            </div>
            <div style="margin-top:4px; font-weight:500; color:var(--text-primary);">${cp.intervention}</div>
          </div>
        </div>

        <!-- MONITORING PARAMETERS, TARGET RANGE & ALERT THRESHOLD -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-bottom:16px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; font-weight:700; color:var(--text-secondary); text-transform:uppercase;">Monitoring Parameters</div>
            <div style="margin-top:4px; font-weight:600; color:var(--text-primary); font-size:12.5px;">${cp.monitoringParameters || 'Vitals & Clinical Observation'}</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px 12px;">
            <div style="font-size:11px; font-weight:700; color:var(--accent-dark); text-transform:uppercase;">Target Range</div>
            <div style="margin-top:4px; font-weight:700; color:var(--accent-dark); font-size:12.5px;">${cp.targetRange || 'Standard Range'}</div>
          </div>
          <div style="background:#FFFFFF; border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:10px 12px; background:#fef2f2;">
            <div style="font-size:11px; font-weight:700; color:var(--danger); text-transform:uppercase;">Alert Threshold</div>
            <div style="margin-top:4px; font-weight:700; color:var(--danger); font-size:12.5px;">${cp.alertThreshold || 'Escalate immediately if abnormal'}</div>
          </div>
        </div>

        <div class="form-row" style="margin-bottom:16px;">
          <div><span class="secondary-info">Care Plan Custodians:</span><div class="font-semibold">${cp.custodian || 'Sister Sunita Rao, RN & Dr. Rajesh Mehta'}</div></div>
          <div><span class="secondary-info">Care Program Link:</span><div class="font-semibold"><span class="badge-status" style="font-size:11px; background:var(--primary-light, #e0f2fe); color:var(--primary);">${cp.programLinked || 'General Care'}</span></div></div>
          <div><span class="secondary-info">Next Follow-up:</span><div class="font-semibold">${cp.nextFollowUp || 'Routine Schedule'}</div></div>
        </div>

        <!-- ASSIGNED CARE TASKS (COMPLETE ASSIGNED CARE TASKS) -->
        <div style="background:var(--card-bg); border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <strong style="font-size:12.5px; text-transform:uppercase; color:var(--primary); letter-spacing:0.5px; display:flex; align-items:center; gap:6px;">
              <i data-lucide="check-square" style="width:15px; height:15px;"></i> Assigned Care Tasks (${tasks.length})
            </strong>
            <button class="btn btn-sm btn-secondary" onclick="ClinicalModule.openUpdateInterventionsModal('${cp.id}')">
              <i data-lucide="plus" style="width:12px; height:12px; margin-right:3px;"></i> Add Task
            </button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${tasks.length === 0 ? `
              <div style="color:var(--text-secondary); font-size:12px;">No active assigned tasks. Click Add Task to assign nursing interventions.</div>
            ` : tasks.map(t => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; font-size:12.5px;">
                <div>
                  <strong>${t.title}</strong>
                  <span class="secondary-info" style="margin-left:6px;">(${t.frequency})</span>
                  ${t.completedAt ? `<div style="font-size:11px; color:var(--text-secondary);">Completed at ${t.completedAt} by ${t.completedBy || 'RN'}</div>` : ''}
                </div>
                <div>
                  ${t.status === 'Completed' ? `
                    <span class="badge-status status-completed"><i data-lucide="check" style="width:11px; height:11px;"></i> Done</span>
                  ` : `
                    <button class="btn btn-sm btn-success" onclick="ClinicalModule.completeCareTask('${cp.id}', '${t.id}')">
                      <i data-lucide="check" style="width:12px; height:12px; margin-right:3px;"></i> Complete Task
                    </button>
                  `}
                </div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- DAILY PROGRESS & PATIENT RESPONSE LOG -->
        <div style="background:var(--card-bg); border:1px solid var(--border-color); border-radius:8px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <strong style="font-size:12.5px; text-transform:uppercase; color:var(--primary); letter-spacing:0.5px; display:flex; align-items:center; gap:6px;">
              <i data-lucide="activity" style="width:15px; height:15px;"></i> Daily Progress & Patient Response Timeline
            </strong>
            <button class="btn btn-sm btn-secondary" onclick="ClinicalModule.openRecordDailyProgressModal('${cp.id}')">
              <i data-lucide="calendar-plus" style="width:12px; height:12px; margin-right:3px;"></i> Record Progress
            </button>
          </div>
          <div style="display:flex; flex-direction:column; gap:10px;">
            ${dailyLogs.length === 0 ? `
              <div style="color:var(--text-secondary); font-size:12px;">No daily progress records documented yet.</div>
            ` : dailyLogs.map(log => `
              <div style="border:1px solid var(--border-color); border-radius:6px; padding:10px 12px; background:var(--app-bg); font-size:12px;">
                <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                  <strong style="color:var(--primary); font-size:12.5px;">${log.date} &bull; ${log.shift}</strong>
                  <span class="badge-status status-ready">${log.progressPercent}% Achieved</span>
                </div>
                <div style="margin-bottom:6px;"><strong>Daily Progress:</strong> ${log.dailyProgressNotes}</div>
                <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:4px; padding:6px 10px; color:#166534; margin-bottom:4px;">
                  <strong>Patient Response:</strong> ${log.patientResponse || 'No subjective complaints reported.'}
                </div>
                ${log.followUpNotes ? `<div style="color:var(--text-secondary); font-size:11.5px;"><strong>Follow-up Notes:</strong> ${log.followUpNotes}</div>` : ''}
                <div style="font-size:11px; color:var(--text-secondary); text-align:right; margin-top:4px;">Documented by: ${log.nurseName || 'Sister Sunita Rao, RN'}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <!-- PROGRESS BAR -->
        <div style="background:var(--app-bg); border-radius:6px; padding:14px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; font-size:12.5px; margin-bottom:6px;">
            <span style="font-weight:600;">Overall Care Plan Progress</span>
            <strong>${cp.progress}% Achieved</strong>
          </div>
          <div style="width:100%; height:8px; background:#DDE5E1; border-radius:4px; overflow:hidden;">
            <div style="width:${cp.progress}%; height:100%; background:var(--accent);"></div>
          </div>
        </div>

        <!-- ACTIONS -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; border-top:1px solid var(--border-color); padding-top:14px;">
          <button class="btn btn-secondary" onclick="App.closeModal(); Navigation.navigateTo('patient-detail', { id: '${cp.patientId}' });">
            <i data-lucide="user"></i> View Patient Profile
          </button>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-secondary" onclick="ClinicalModule.openRecordDailyProgressModal('${cp.id}')">
              <i data-lucide="calendar-plus"></i> Record Daily Progress
            </button>
            <button class="btn btn-secondary" onclick="ClinicalModule.openAddCarePlanNoteModal('${cp.id}')">
              <i data-lucide="file-plus"></i> Add Follow-up Note
            </button>
            <button class="btn btn-primary" onclick="ClinicalModule.updatePlanProgressModal('${cp.id}')">
              <i data-lucide="check"></i> Update Progress
            </button>
          </div>
        </div>
      </div>
    `;

    App.openModal(
      `Care Plan Details — ${cp.planName}`,
      modalBody,
      `<button class="btn btn-secondary" onclick="App.closeModal()">Close</button>`
    );
    if (window.lucide) lucide.createIcons();
  },

  // -------------------------------------------------------------------------
  // RECORD DAILY PROGRESS & PATIENT RESPONSE MODAL
  // -------------------------------------------------------------------------
  openRecordDailyProgressModal(preselectedPlanId) {
    const data = DataStore.get();
    const plans = data.carePlans || [];
    const activePlan = plans.find(p => p.id === preselectedPlanId) || plans[0];

    App.openModal(
      "Record Daily Progress & Patient Response",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div class="form-group" style="margin-bottom:12px;">
          <label for="dailyPlanSelect"><strong>Select Patient Care Plan</strong></label>
          <select id="dailyPlanSelect" class="form-select">
            ${plans.map(p => `
              <option value="${p.id}" ${p.id === activePlan.id ? 'selected' : ''}>
                ${p.patientName} &mdash; ${p.planName} (${p.progress}% Met)
              </option>
            `).join("")}
          </select>
        </div>

        <div class="form-row" style="margin-bottom:12px;">
          <div class="form-group" style="flex:1;">
            <label for="dailyShiftSelect"><strong>Shift</strong></label>
            <select id="dailyShiftSelect" class="form-select">
              <option value="Morning Shift" selected>Morning Shift</option>
              <option value="Afternoon Shift">Afternoon Shift</option>
              <option value="Night Shift">Night Shift</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;">
            <label for="dailyProgressInc"><strong>Progress Increment (+%)</strong></label>
            <select id="dailyProgressInc" class="form-select">
              <option value="0">No percentage change</option>
              <option value="5">+5% Achieved</option>
              <option value="10" selected>+10% Achieved</option>
              <option value="15">+15% Achieved</option>
              <option value="20">+20% Achieved</option>
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="dailyProgressNotes"><strong>Record Daily Progress</strong> <span style="color:var(--danger);">*</span></label>
          <textarea id="dailyProgressNotes" class="form-control" rows="3" placeholder="Document clinical milestones achieved today, vitals adherence against targets, mobilization, or therapy completion..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="patientResponseNotes"><strong>Record Patient Response</strong> <span style="color:var(--danger);">*</span></label>
          <textarea id="patientResponseNotes" class="form-control" rows="2" placeholder="Document patient subjective response, tolerance to interventions, verbal feedback, symptom relief, or complaints..."></textarea>
        </div>

        <div class="form-group" style="margin-bottom:12px;">
          <label for="dailyFollowUpNotes"><strong>Add Follow-up Notes / Next Scheduled Action</strong></label>
          <input type="text" id="dailyFollowUpNotes" class="form-control" placeholder="e.g. Next follow-up today at 04:00 PM; re-check BP prior to discharge">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.saveDailyProgress()">
        <i data-lucide="save"></i> Save Daily Progress & Response
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveDailyProgress() {
    const planId = document.getElementById("dailyPlanSelect")?.value;
    const shift = document.getElementById("dailyShiftSelect")?.value || "Morning Shift";
    const inc = parseInt(document.getElementById("dailyProgressInc")?.value) || 0;
    const dailyNotes = document.getElementById("dailyProgressNotes")?.value.trim();
    const patientResponse = document.getElementById("patientResponseNotes")?.value.trim();
    const followUp = document.getElementById("dailyFollowUpNotes")?.value.trim();

    if (!dailyNotes || !patientResponse) {
      App.showToast("Fields Required", "Please enter both Daily Progress and Patient Response.", "warning");
      return;
    }

    const data = DataStore.get();
    const cp = (data.carePlans || []).find(c => c.id === planId);
    if (cp) {
      cp.progress = Math.min(100, (cp.progress || 0) + inc);
      if (cp.progress >= 100) cp.status = "Completed";
      if (followUp) cp.nextFollowUp = followUp;

      if (!cp.dailyProgressLog) cp.dailyProgressLog = [];
      const newLog = {
        date: new Date().toISOString().slice(0, 10),
        shift: shift,
        progressPercent: cp.progress,
        dailyProgressNotes: dailyNotes,
        patientResponse: patientResponse,
        followUpNotes: followUp || cp.nextFollowUp,
        nurseName: data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN"
      };
      cp.dailyProgressLog.unshift(newLog);

      DataStore.save(data);
      DataStore.logActivity("Daily Progress Recorded", `Daily progress & response logged for ${cp.patientName} (${cp.planName}). Progress: ${cp.progress}%.`, "careplan");

      App.closeModal();
      App.showToast("Daily Progress Saved", `Care plan progress and patient response saved for ${cp.patientName}.`, "success");
      
      const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderCarePlans(body);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // -------------------------------------------------------------------------
  // UPDATE NURSING INTERVENTIONS MODAL
  // -------------------------------------------------------------------------
  openUpdateInterventionsModal(planId) {
    const data = DataStore.get();
    const cp = (data.carePlans || []).find(c => c.id === planId);
    if (!cp) return;

    App.openModal(
      `Update Nursing Interventions — ${cp.planName}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:14px;">
          <div>Patient: <strong>${cp.patientName}</strong> (${cp.patientId})</div>
          <div>Care Program: <strong>${cp.programLinked || 'General Care'}</strong></div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label for="carePlanInterventionsText"><strong>Nursing Interventions Overview</strong></label>
          <textarea id="carePlanInterventionsText" class="form-control" rows="3">${cp.intervention || ''}</textarea>
        </div>

        <div style="border-top:1px solid var(--border-color); padding-top:12px; margin-bottom:12px;">
          <strong style="font-size:12.5px; display:block; margin-bottom:8px;">Add New Assigned Care Task:</strong>
          <div class="form-row">
            <div class="form-group" style="flex:2;">
              <label for="newTaskTitle">Task Description</label>
              <input type="text" id="newTaskTitle" class="form-control" placeholder="e.g. Incentive spirometry volume check, wound dressing change">
            </div>
            <div class="form-group" style="flex:1;">
              <label for="newTaskFreq">Frequency</label>
              <select id="newTaskFreq" class="form-select">
                <option value="Q2H">Q2H (Every 2 hours)</option>
                <option value="Q4H" selected>Q4H (Every 4 hours)</option>
                <option value="BD">BD (Twice Daily)</option>
                <option value="TDS">TDS (Thrice Daily)</option>
                <option value="Once Daily">Once Daily</option>
                <option value="PRN">PRN (As Needed)</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.saveInterventions('${cp.id}')">
        <i data-lucide="save"></i> Save Interventions
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveInterventions(planId) {
    const text = document.getElementById("carePlanInterventionsText")?.value.trim();
    const newTaskTitle = document.getElementById("newTaskTitle")?.value.trim();
    const newTaskFreq = document.getElementById("newTaskFreq")?.value || "Q4H";

    const data = DataStore.get();
    const cp = (data.carePlans || []).find(c => c.id === planId);
    if (cp) {
      if (text) cp.intervention = text;
      if (newTaskTitle) {
        if (!cp.assignedTasks) cp.assignedTasks = [];
        cp.assignedTasks.push({
          id: "CT-" + Date.now().toString().slice(-4),
          title: newTaskTitle,
          frequency: newTaskFreq,
          status: "Pending",
          completedAt: null,
          completedBy: null
        });
      }

      DataStore.save(data);
      DataStore.logActivity("Interventions Updated", `Nursing interventions updated for ${cp.patientName} (${cp.planName}).`, "careplan");

      App.closeModal();
      App.showToast("Interventions Saved", `Nursing interventions updated for ${cp.patientName}.`, "success");
      
      const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderCarePlans(body);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // -------------------------------------------------------------------------
  // COMPLETE ASSIGNED CARE TASKS
  // -------------------------------------------------------------------------
  completeCareTask(planId, taskId) {
    const data = DataStore.get();
    const cp = (data.carePlans || []).find(c => c.id === planId);
    if (!cp) return;

    const task = (cp.assignedTasks || []).find(t => t.id === taskId);
    if (task) {
      task.status = "Completed";
      task.completedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      task.completedBy = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";

      // Milestone increment (+5%)
      if (cp.progress < 100) {
        cp.progress = Math.min(100, cp.progress + 5);
        if (cp.progress >= 100) cp.status = "Completed";
      }

      DataStore.save(data);
      DataStore.logActivity("Care Task Completed", `Task "${task.title}" completed for ${cp.patientName}. Progress: ${cp.progress}%.`, "careplan");

      App.showToast("Care Task Completed", `"${task.title}" verified and marked completed.`, "success");
      
      // Refresh inline workspace (only reopen modal if modal is currently open)
      const modalOverlay = document.getElementById("modalOverlay");
      if (modalOverlay && !modalOverlay.classList.contains("hidden")) {
        this.openCarePlanDetailModal(planId);
      }
      const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderCarePlans(body);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // -------------------------------------------------------------------------
  // ADD FOLLOW-UP NOTE MODAL
  // -------------------------------------------------------------------------
  openAddCarePlanNoteModal(preselectedPlanId) {
    const data = DataStore.get();
    const plans = data.carePlans || [];
    const activePlan = plans.find(p => p.id === preselectedPlanId) || plans[0];

    App.openModal(
      "Document Care Plan Follow-up Note",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div class="form-group" style="margin-bottom:12px;">
          <label><strong>Select Inpatient Care Plan</strong></label>
          <select id="notePlanSelect" class="form-select">
            ${plans.map(p => `
              <option value="${p.id}" ${p.id === activePlan.id ? 'selected' : ''}>
                ${p.patientName} &mdash; ${p.planName}
              </option>
            `).join("")}
          </select>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label><strong>Follow-up Nursing Note</strong></label>
          <textarea id="carePlanNoteText" class="form-control" rows="3" placeholder="Document patient tolerance to intervention, therapeutic milestone updates, or revised physician orders..."></textarea>
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label><strong>Patient Response & Tolerance</strong></label>
          <input type="text" id="carePlanPatientResponse" class="form-control" placeholder="e.g. Patient tolerating intervention well, verbalized comfort and understanding">
        </div>
        <div class="form-group" style="margin-bottom:12px;">
          <label><strong>Milestone Increment (+% progress)</strong></label>
          <select id="progressIncrementSelect" class="form-select">
            <option value="0">No progress change</option>
            <option value="5">+5% Milestone Completed</option>
            <option value="10" selected>+10% Milestone Completed</option>
            <option value="20">+20% Milestone Completed</option>
          </select>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.saveCarePlanNote()">
        <i data-lucide="save"></i> Save Follow-up Note to EHR
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveCarePlanNote() {
    const planId = document.getElementById("notePlanSelect")?.value;
    const noteText = document.getElementById("carePlanNoteText")?.value.trim();
    const patientResponse = document.getElementById("carePlanPatientResponse")?.value.trim();
    const inc = parseInt(document.getElementById("progressIncrementSelect")?.value) || 0;

    if (!noteText) {
      App.showToast("Note Required", "Please enter follow-up observations before saving.", "warning");
      return;
    }

    const data = DataStore.get();
    const cp = data.carePlans.find(c => c.id === planId);
    if (cp) {
      cp.progress = Math.min(100, cp.progress + inc);
      if (cp.progress >= 100) cp.status = "Completed";

      if (!cp.dailyProgressLog) cp.dailyProgressLog = [];
      cp.dailyProgressLog.unshift({
        date: new Date().toISOString().slice(0, 10),
        shift: "Follow-up",
        progressPercent: cp.progress,
        dailyProgressNotes: noteText,
        patientResponse: patientResponse || "Patient reports positive tolerance.",
        followUpNotes: cp.nextFollowUp || "Routine schedule",
        nurseName: data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN"
      });

      DataStore.save(data);
      DataStore.logActivity("Care Plan Note Recorded", `Follow-up note logged for ${cp.patientName} (${cp.planName}). Progress: ${cp.progress}%.`, "careplan");

      App.closeModal();
      App.showToast("Follow-up Saved", `Care plan updated for ${cp.patientName}.`, "success");
      
      const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderCarePlans(body);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // -------------------------------------------------------------------------
  // UPDATE CARE PLAN PROGRESS MODAL
  // -------------------------------------------------------------------------
  updatePlanProgressModal(planId) {
    const data = DataStore.get();
    const cp = data.carePlans.find(c => c.id === planId);
    if (!cp) return;

    App.openModal(
      `Update Care Plan Progress — ${cp.planName}`,
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; margin-bottom:14px;">
          <div>Patient: <strong>${cp.patientName}</strong> (${cp.patientId})</div>
          <div>Care Program: <strong>${cp.programLinked || 'General Care'}</strong></div>
          <div>Current Progress: <strong>${cp.progress}% Achieved</strong></div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label for="planProgressInput"><strong>Target Milestone Progress Percentage (0 - 100%)</strong></label>
          <input type="number" id="planProgressInput" class="form-control" value="${cp.progress}" min="0" max="100">
        </div>
        <div class="form-group" style="margin-bottom:14px;">
          <label for="planNotesInput"><strong>Nursing Progress Notes & Justification</strong></label>
          <textarea id="planNotesInput" class="form-control" rows="3" placeholder="Document patient milestone achievement or required goal adjustments..."></textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.savePlanProgress('${cp.id}')">
        <i data-lucide="check"></i> Save Progress
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  savePlanProgress(planId) {
    const progVal = parseInt(document.getElementById("planProgressInput")?.value) || 0;
    const notesVal = document.getElementById("planNotesInput")?.value.trim();
    const data = DataStore.get();
    const cp = data.carePlans.find(c => c.id === planId);
    if (cp) {
      cp.progress = Math.min(100, Math.max(0, progVal));
      if (cp.progress >= 100) cp.status = "Completed";
      else cp.status = "Active";

      if (notesVal) {
        if (!cp.dailyProgressLog) cp.dailyProgressLog = [];
        cp.dailyProgressLog.unshift({
          date: new Date().toISOString().slice(0, 10),
          shift: "Progress Update",
          progressPercent: cp.progress,
          dailyProgressNotes: notesVal,
          patientResponse: "Progress verified by nursing staff.",
          followUpNotes: cp.nextFollowUp || "Routine schedule",
          nurseName: data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN"
        });
      }

      DataStore.save(data);
      DataStore.logActivity("Care Plan Updated", `Goal progress for ${cp.patientName} (${cp.planName}) updated to ${cp.progress}%.`, "careplan");
      App.closeModal();
      App.showToast("Progress Saved", `Care plan progress updated to ${cp.progress}%.`, "success");
      
      const body = document.getElementById("careMonitoringTabBody") || document.getElementById("mainContent");
      if (body) {
        this.renderCarePlans(body);
        if (window.lucide) lucide.createIcons();
      }
    }
  },

  // =========================================================================
    // =========================================================================
  // PAGE 8: DOCTOR ORDERS (NUR-P1-012) — 7 ORDER CATEGORIES & EXECUTION
  // =========================================================================
  activeDoctorOrderPatient: "all",

  switchDoctorOrderPatient(patientId) {
    this.activeDoctorOrderPatient = patientId;
    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("clinicalCareTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderDoctorOrders(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  switchDoctorOrderTab(tabKey) {
    this.activeDoctorOrderTab = tabKey;
    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("clinicalCareTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderDoctorOrders(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  renderDoctorOrders(container, isSubTab = false) {
    if (!container) return;
    const orders = DataStore.getFilteredDoctorOrders();
    const patients = DataStore.getFilteredPatients();
    const activeTab = this.activeDoctorOrderTab || "all";
    const activePatient = this.activeDoctorOrderPatient || "all";

    // Filter by patient if selected
    let patientFiltered = orders;
    if (activePatient !== "all") {
      patientFiltered = patientFiltered.filter(o => o.patientId === activePatient);
    }

    // Filter orders by category tab
    const filteredOrders = patientFiltered.filter(o => {
      if (activeTab === "all") return true;
      if (activeTab === "medication") return o.category.toLowerCase().includes("medication");
      if (activeTab === "laboratory") return o.category.toLowerCase().includes("laboratory");
      if (activeTab === "imaging") return o.category.toLowerCase().includes("imaging");
      if (activeTab === "nursing") return o.category.toLowerCase().includes("nursing");
      if (activeTab === "diet") return o.category.toLowerCase().includes("diet");
      if (activeTab === "activity") return o.category.toLowerCase().includes("activity");
      if (activeTab === "followup") return o.category.toLowerCase().includes("follow");
      return true;
    });

    // Counts for summary cards & tabs
    const allCount = patientFiltered.length;
    const medCount = patientFiltered.filter(o => o.category.toLowerCase().includes("medication")).length;
    const labCount = patientFiltered.filter(o => o.category.toLowerCase().includes("laboratory")).length;
    const imgCount = patientFiltered.filter(o => o.category.toLowerCase().includes("imaging")).length;
    const nursingCount = patientFiltered.filter(o => o.category.toLowerCase().includes("nursing")).length;
    const dietCount = patientFiltered.filter(o => o.category.toLowerCase().includes("diet")).length;
    const activityCount = patientFiltered.filter(o => o.category.toLowerCase().includes("activity")).length;
    const followupCount = patientFiltered.filter(o => o.category.toLowerCase().includes("follow")).length;

    const activeOrdersCount = orders.filter(o => o.status === "Active").length;
    const statOrdersCount = orders.filter(o => o.priority === "Stat" || o.priority === "High").length;
    const directivesCount = orders.filter(o => o.category.includes("Nursing") || o.category.includes("Diet") || o.category.includes("Activity")).length;

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Doctor Orders</h1>
            <p>Nurse-facing view of physician orders: medication orders, laboratory orders, imaging orders, nursing instructions, diet orders, activity orders, and follow-up instructions.</p>
          </div>
        </div>
      ` : ''}


      <!-- FILTER TOOLBAR (DROPDOWNS) -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Order Category:</span>
          <select id="doctorOrderCategorySelect" onchange="ClinicalModule.switchDoctorOrderTab(this.value)" style="width:auto; min-width:210px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;">
            <option value="all" ${activeTab === 'all' ? 'selected' : ''}>All Orders (${allCount})</option>
            <option value="medication" ${activeTab === 'medication' ? 'selected' : ''}>Medication Orders (${medCount})</option>
            <option value="laboratory" ${activeTab === 'laboratory' ? 'selected' : ''}>Laboratory Orders (${labCount})</option>
            <option value="imaging" ${activeTab === 'imaging' ? 'selected' : ''}>Imaging Orders (${imgCount})</option>
            <option value="nursing" ${activeTab === 'nursing' ? 'selected' : ''}>Nursing Instructions (${nursingCount})</option>
            <option value="diet" ${activeTab === 'diet' ? 'selected' : ''}>Diet Orders (${dietCount})</option>
            <option value="activity" ${activeTab === 'activity' ? 'selected' : ''}>Activity Orders (${activityCount})</option>
            <option value="followup" ${activeTab === 'followup' ? 'selected' : ''}>Follow-up Instructions (${followupCount})</option>
          </select>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Filter by Patient:</span>
          ${App.renderSearchablePatientSelect({
            id: "docOrderPatientDD",
            patients,
            selectedId: activePatient,
            includeAll: true,
            width: "225px",
            onSelect: (pid) => `ClinicalModule.switchDoctorOrderPatient('${pid}')`
          })}
        </div>
      </div>

      <!-- FULL-WIDTH DOCTOR ORDERS TABLE -->
      <div class="portal-card">
            <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
              <div class="portal-card-title">
                <i data-lucide="stethoscope"></i> Doctor Orders (${filteredOrders.length})
              </div>
              <span class="secondary-info">Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
            </div>
            <div class="portal-card-body p-0">
              <div class="table-responsive">
                <table class="portal-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Patient</th>
                      <th>Order Category</th>
                      <th>Doctor &amp; Department</th>
                      <th>Doctor's Instructions</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th class="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredOrders.length === 0 ? `
                      <tr>
                        <td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">
                          No doctor orders matching current filter criteria.
                        </td>
                      </tr>
                    ` : filteredOrders.map(o => `
                      <tr>
                        <td>
                          <code>${o.id}</code>
                          <div class="secondary-info" style="font-size:10.5px;">${o.date.split(' ')[1] || 'Today'}</div>
                        </td>
                        <td>
                          <strong>${o.patientName}</strong>
                          <div class="secondary-info">ID: ${o.patientId} &bull; Room ${o.room || 'Bed'}</div>
                        </td>
                        <td>
                          <span class="badge" style="background:#EDF4F1; color:#2E604F; font-size:11px; font-weight:600;">
                            ${o.category}
                          </span>
                        </td>
                        <td>
                          <div style="font-weight:600; font-size:12.5px;">${o.doctor}</div>
                          <div class="secondary-info" style="font-size:11px;">${o.department || 'Clinical'}</div>
                        </td>
                        <td style="max-width:230px;">
                          <div style="font-weight:600; font-size:12.5px; color:var(--text-primary);">${o.orderText}</div>
                          ${o.instructions ? `<div class="secondary-info" style="font-size:11px; margin-top:2px;">${o.instructions}</div>` : ''}
                        </td>
                        <td>
                          <span class="priority-pill ${o.priority === 'High' || o.priority === 'Stat' ? 'priority-high' : 'priority-normal'}">
                            ${o.priority}
                          </span>
                        </td>
                        <td>
                          <span class="badge-status ${o.status === 'Completed' ? 'status-completed' : 'status-ready'}">
                            ${o.status}
                          </span>
                          ${o.acknowledgedBy ? `<div style="font-size:10px; color:var(--text-secondary); margin-top:2px;">Ack: ${o.acknowledgedAt || 'Today'}</div>` : ''}
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button class="btn btn-sm btn-primary" style="margin-right:4px;" onclick="ClinicalModule.openDoctorOrderDetailModal('${o.id}')">
                            View Order
                          </button>
                          ${!o.acknowledgedBy ? `
                            <button class="btn btn-sm btn-outline" onclick="ClinicalModule.acknowledgeDoctorOrder('${o.id}')" title="Acknowledge Receipt of Doctor Order">
                              <i data-lucide="check" style="width:12px; height:12px;"></i> Acknowledge Order
                            </button>
                          ` : o.status !== 'Completed' ? `
                            <button class="btn btn-sm btn-success" onclick="ClinicalModule.markDoctorOrderFollowed('${o.id}')" title="Mark Doctor Order Performed">
                              <i data-lucide="check-check" style="width:12px; height:12px;"></i> Perform Order
                            </button>
                          ` : `
                            <span class="text-success" style="font-size:11px; font-weight:600;"><i data-lucide="check" style="width:12px; height:12px; vertical-align:middle;"></i> Done</span>
                          `}
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
    `;

    container.innerHTML = html;
  },

  // -------------------------------------------------------------------------
  // DOCTOR ORDER CLINICAL DOSSIER MODAL
  // -------------------------------------------------------------------------
  openDoctorOrderDetailModal(orderId) {
    const data = DataStore.get();
    const o = (data.doctorOrders || DEFAULT_PORTAL_DATA.doctorOrders || []).find(ord => ord.id === orderId);
    if (!o) return;

    const patient = (data.patients || []).find(pt => pt.id === o.patientId) || {};

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <!-- PATIENT BADGE STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:8px; padding:12px 16px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
          <div>
            <strong style="font-size:14px; color:var(--text-primary);">${o.patientName}</strong> 
            <span class="secondary-info">(${o.patientId}) &bull; ${patient.age || '48'} yrs / ${patient.gender || 'Active'} &bull; Room: <strong>${o.room || patient.room || '204-A'}</strong></span>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Hospital: <strong>${o.hospital}</strong> &bull; Order Timestamp: <strong>${o.date}</strong></div>
          </div>
          <div>
            <span class="badge" style="background:#EDF4F1; color:#2E604F; font-size:12px; font-weight:700; padding:4px 8px;">
              ${o.category}
            </span>
          </div>
        </div>

        <!-- PHYSICIAN DIRECTIVE -->
        <div class="form-group" style="margin-bottom:14px;">
          <label style="font-weight:700; font-size:12px; text-transform:uppercase; color:var(--primary); display:block; margin-bottom:4px;">
            <i data-lucide="stethoscope" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i> Doctor's Instructions
          </label>
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px; font-weight:600; font-size:14px; color:var(--text-primary); line-height:1.5;">
            ${o.orderText}
          </div>
        </div>

        <!-- SPECIAL NURSING INSTRUCTIONS -->
        <div class="form-group" style="margin-bottom:14px;">
          <label style="font-weight:700; font-size:12px; text-transform:uppercase; color:var(--primary); display:block; margin-bottom:4px;">
            <i data-lucide="clipboard-check" style="width:14px; height:14px; vertical-align:middle; margin-right:4px;"></i> Special Nursing Instructions & Precautions
          </label>
          <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:12px; color:var(--text-primary); font-size:13px; line-height:1.5;">
            ${o.instructions || 'Follow standard hospital nursing protocols and verify patient allergies prior to execution.'}
          </div>
        </div>

        <!-- METADATA & CERTIFICATION -->
        <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin-bottom:14px;">
          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Prescribing Physician</div>
            <div style="font-size:13px; font-weight:700; color:var(--text-primary); margin-top:2px;">${o.doctor}</div>
            <div style="font-size:11px; color:var(--text-secondary);">${o.department || 'Medical Staff'}</div>
          </div>

          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Order Priority</div>
            <div style="margin-top:4px;">
              <span class="priority-pill ${o.priority === 'High' || o.priority === 'Stat' ? 'priority-high' : 'priority-normal'}">${o.priority}</span>
            </div>
          </div>

          <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:10px;">
            <div style="font-size:11px; color:var(--text-secondary); font-weight:600; text-transform:uppercase;">Execution Status</div>
            <div style="font-size:12.5px; font-weight:700; color:var(--primary); margin-top:2px;">${o.executionStatus || o.status}</div>
          </div>
        </div>

        <!-- AUDIT ACKNOWLEDGMENT STRIP -->
        <div style="background:var(--app-bg); border:1px solid var(--border-color); border-radius:6px; padding:10px 14px; font-size:12px; color:var(--text-secondary); display:flex; justify-content:space-between; align-items:center;">
          <div>
            ${o.acknowledgedBy ? `
              <span><i data-lucide="check" style="width:13px; height:13px; color:var(--success); vertical-align:middle;"></i> Acknowledged by <strong>${o.acknowledgedBy}</strong> at ${o.acknowledgedAt || 'Shift'}</span>
            ` : `
              <span style="color:var(--danger);"><i data-lucide="alert-circle" style="width:13px; height:13px; vertical-align:middle;"></i> Pending nurse acknowledgment</span>
            `}
          </div>
          <div style="color:var(--success); font-weight:600;">
            <i data-lucide="shield-check" style="width:13px; height:13px; vertical-align:middle;"></i> Physician Authenticated (Read-Only)
          </div>
        </div>
      </div>
    `;

    const modalFooter = `
      <button class="btn btn-secondary" onclick="App.closeModal(); Navigation.navigateTo('patient-detail', { id: '${o.patientId}' });">
        <i data-lucide="user"></i> View Patient
      </button>
      <div style="display:flex; gap:8px;">
        ${!o.acknowledgedBy ? `
          <button class="btn btn-outline" onclick="ClinicalModule.acknowledgeDoctorOrder('${o.id}')">
            <i data-lucide="check"></i> Acknowledge Order
          </button>
        ` : ''}
        ${o.status !== 'Completed' ? `
          <button class="btn btn-primary" onclick="ClinicalModule.markDoctorOrderFollowed('${o.id}')">
            <i data-lucide="check-check"></i> Mark Order Followed
          </button>
        ` : ''}
        <button class="btn btn-secondary" onclick="App.closeModal()">Close</button>
      </div>
    `;

    App.openModal(
      `Doctor Clinical Order — ${o.id}`,
      modalBody,
      modalFooter
    );
    if (window.lucide) lucide.createIcons();
  },

  acknowledgeDoctorOrder(orderId) {
    const data = DataStore.get();
    const o = (data.doctorOrders || DEFAULT_PORTAL_DATA.doctorOrders || []).find(ord => ord.id === orderId);
    if (!o) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    o.acknowledgedBy = nurseName;
    o.acknowledgedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    o.executionStatus = "Acknowledged by Nursing Staff";

    DataStore.save(data);
    DataStore.logActivity("Doctor Order Acknowledged", `Order ${o.id} (${o.category}) acknowledged by ${nurseName} for ${o.patientName}`, "orders");

    App.closeModal();
    App.showToast("Order Acknowledged", `Doctor order ${o.id} acknowledged by ${nurseName}.`, "info");

    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("clinicalCareTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderDoctorOrders(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  markDoctorOrderFollowed(orderId) {
    const data = DataStore.get();
    const o = (data.doctorOrders || DEFAULT_PORTAL_DATA.doctorOrders || []).find(ord => ord.id === orderId);
    if (!o) return;

    const nurseName = data.nurseProfile ? data.nurseProfile.name : "Sister Sunita Rao, RN";
    o.status = "Completed";
    o.executionStatus = "Order Performed per Doctor's Instructions";
    if (!o.acknowledgedBy) {
      o.acknowledgedBy = nurseName;
      o.acknowledgedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    DataStore.save(data);
    DataStore.logActivity("Doctor Order Followed", `Order ${o.id} (${o.category}) marked completed for ${o.patientName}`, "orders");

    App.closeModal();
    App.showToast("Order Completed", `Order performed per doctor's instructions for ${o.patientName}.`, "success");

    const subBody = document.getElementById("tasksInpatientTabBody") || document.getElementById("clinicalCareTabBody");
    const body = subBody || document.getElementById("mainContent");
    if (body) {
      this.renderDoctorOrders(body, !!subBody);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // PAGE 9: LABORATORY & DIAGNOSTIC REQUISITIONS (NUR-P1-013)
  // =========================================================================
  activeLabTab: "all",
  activeLabPatient: "all",

  switchLabTab(tabKey) {
    this.activeLabTab = tabKey;
    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  switchLabPatient(patientId) {
    this.activeLabPatient = patientId;
    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  renderLaboratory(container, isSubTab = false) {
    if (!container) return;
    const labOrders = DataStore.getFilteredLabOrders();
    const patients = DataStore.getFilteredPatients();
    const staffProfile = DataStore.getLabStaffProfile();
    const activeTab = this.activeLabTab || "all";
    const activePatient = this.activeLabPatient || "all";

    // Filter by patient if selected
    let patientFiltered = labOrders;
    if (activePatient !== "all") {
      patientFiltered = patientFiltered.filter(l => l.patientId === activePatient);
    }

    // Filter by tab status
    const filteredOrders = patientFiltered.filter(l => {
      if (activeTab === "all") return true;
      if (activeTab === "pending-prep") return l.preparationStatus === "Pending Prep" || !l.preparationStatus;
      if (activeTab === "pending-collection") return l.sampleStatus === "Pending Collection" || !l.sampleStatus;
      if (activeTab === "collected") return l.sampleStatus === "Sample Collected";
      if (activeTab === "sent") return l.sampleStatus === "Sent to Lab";
      if (activeTab === "processing") return l.resultStatus === "In Processing";
      if (activeTab === "available") return l.resultStatus === "Results Available";
      if (activeTab === "critical") return l.criticalAlert === true;
      return true;
    });

    // Counts for KPI summary cards
    const allCount = patientFiltered.length;
    const pendingPrepCount = patientFiltered.filter(l => l.preparationStatus === "Pending Prep" || !l.preparationStatus).length;
    const pendingCollectionCount = patientFiltered.filter(l => l.sampleStatus === "Pending Collection" || !l.sampleStatus).length;
    const collectedCount = patientFiltered.filter(l => l.sampleStatus === "Sample Collected").length;
    const sentCount = patientFiltered.filter(l => l.sampleStatus === "Sent to Lab").length;
    const processingCount = patientFiltered.filter(l => l.resultStatus === "In Processing").length;
    const availableCount = patientFiltered.filter(l => l.resultStatus === "Results Available").length;
    const criticalCount = patientFiltered.filter(l => l.criticalAlert === true).length;

    let html = `
      ${!isSubTab ? `
        <div class="content-header" style="margin-bottom:14px;">
          <div class="content-title-group">
            <h1>Laboratory & Specimen Management</h1>
            <p>Phlebotomy prep, sample collection tracking, dispatch logistics, diagnostic findings, and critical panic value reporting.</p>
          </div>
        </div>
      ` : ''}

      <!-- LAB STAFF PROFILE & VERIFICATION STATUS BANNER (NUR-P1-013) -->
      <div class="portal-card" style="margin-bottom:16px; background:linear-gradient(to right, #FFFFFF, #F8FAFC); border-left: 4px solid var(--accent, #0284c7);">
        <div class="portal-card-body" style="padding:14px 18px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:14px;">
            <div style="width:44px; height:44px; border-radius:50%; background:#E0F2FE; color:#0369A1; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:16px;">
              <i data-lucide="user-check"></i>
            </div>
            <div>
              <div style="display:flex; align-items:center; gap:8px;">
                <h3 style="margin:0; font-size:15px; font-weight:700; color:var(--text-primary);">${staffProfile.name}</h3>
                <span style="display:inline-flex; align-items:center; gap:4px; background:#DCFCE7; color:#15803D; font-size:11px; font-weight:600; padding:2px 8px; border-radius:12px;">
                  <i data-lucide="shield-check" style="width:12px; height:12px;"></i> ${staffProfile.verificationStatus}
                </span>
                <span class="secondary-info" style="font-size:11px;">ID: <code>${staffProfile.staffId}</code></span>
              </div>
              <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">
                <span>Department: <strong>${staffProfile.department}</strong></span> &bull; 
                <span>Shift: <strong>${staffProfile.shift}</strong></span> &bull; 
                <span>Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
              </div>
            </div>
          </div>
          <button class="btn btn-sm btn-secondary" onclick="ClinicalModule.openLabStaffProfileModal()" style="display:flex; align-items:center; gap:6px;">
            <i data-lucide="edit-3"></i> View / Edit Lab Profile & Dept
          </button>
        </div>
      </div>


      <!-- FILTER TOOLBAR -->
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:12px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Order Stage:</span>
          <select id="labOrderStageSelect" onchange="ClinicalModule.switchLabTab(this.value)" style="width:auto; min-width:215px; height:34px; padding:0 12px; font-size:12.5px; font-weight:500; border:1px solid #D1D5DB; border-radius:7px; background:#FFFFFF; color:#111827; cursor:pointer; outline:none; font-family:inherit;">
            <option value="all" ${activeTab === 'all' ? 'selected' : ''}>All Orders (${allCount})</option>
            <option value="pending-prep" ${activeTab === 'pending-prep' ? 'selected' : ''}>Prepare Patient (${pendingPrepCount})</option>
            <option value="pending-collection" ${activeTab === 'pending-collection' ? 'selected' : ''}>Pending Collection (${pendingCollectionCount})</option>
            <option value="collected" ${activeTab === 'collected' ? 'selected' : ''}>Collected (${collectedCount})</option>
            <option value="sent" ${activeTab === 'sent' ? 'selected' : ''}>Sent to Lab (${sentCount})</option>
            <option value="processing" ${activeTab === 'processing' ? 'selected' : ''}>In Processing (${processingCount})</option>
            <option value="available" ${activeTab === 'available' ? 'selected' : ''}>Results Available (${availableCount})</option>
            <option value="critical" ${activeTab === 'critical' ? 'selected' : ''}>Critical Alerts (${criticalCount})</option>
          </select>
        </div>

        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:12px; color:var(--text-secondary); font-weight:600;">Filter by Patient:</span>
          ${App.renderSearchablePatientSelect({
            id: "labPatientDD",
            patients,
            selectedId: activePatient,
            includeAll: true,
            width: "225px",
            onSelect: (pid) => `ClinicalModule.switchLabPatient('${pid}')`
          })}
        </div>
      </div>

      <!-- FULL-WIDTH LABORATORY ORDERS TABLE -->
      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title">
            <i data-lucide="flask-conical"></i> Laboratory Orders &amp; Specimen Queue (${filteredOrders.length})
          </div>
          <span class="secondary-info">Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Patient &amp; Bed</th>
                  <th>Investigation &amp; Tube</th>
                  <th>Requesting Doctor</th>
                  <th>Priority</th>
                  <th>Prep Status</th>
                  <th>Lifecycle Status</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filteredOrders.length === 0 ? `
                  <tr>
                    <td colspan="8" style="text-align:center; padding:32px; color:var(--text-secondary);">
                      No laboratory orders matching the current filter criteria.
                    </td>
                  </tr>
                ` : filteredOrders.map(l => {
                  const isStat = l.priority === 'Stat';
                  const isPrepared = l.preparationStatus === 'Patient Prepared';
                  const isSent = l.sampleStatus === 'Sent to Lab';
                  const isProcessing = l.resultStatus === 'In Processing';
                  const isAvailable = l.resultStatus === 'Results Available';
                  const hasCritical = l.criticalAlert === true;

                  return `
                    <tr style="${hasCritical ? 'background:#FEF2F2;' : ''}">
                      <td>
                        <code>${l.id}</code>
                        <div class="secondary-info" style="font-size:10.5px;">${l.orderDate.split(',')[1] || l.orderDate}</div>
                      </td>
                      <td>
                        <strong>${l.patientName}</strong>
                        <div class="secondary-info">ID: ${l.patientId} &bull; ${l.room}</div>
                      </td>
                      <td>
                        <div style="font-weight:600; color:var(--text-primary);">${l.investigation}</div>
                        <div class="secondary-info" style="font-size:11px;">
                          ${l.sampleType} &bull; <span style="font-family:monospace;">${l.tubeType.split('(')[0] || l.tubeType}</span>
                          ${l.fastingRequired ? '<span style="color:var(--danger); font-weight:600;"> [Fasting NPO]</span>' : ''}
                        </div>
                      </td>
                      <td>
                        <div>${l.doctor}</div>
                        <div class="secondary-info">${l.department}</div>
                      </td>
                      <td>
                        ${isStat ? `
                          <span class="badge-status" style="background:#FEE2E2; color:#B91C1C; font-weight:700;">
                            <i data-lucide="zap" style="width:11px; height:11px;"></i> STAT
                          </span>
                        ` : `
                          <span class="badge-status status-routine">${l.priority}</span>
                        `}
                      </td>
                      <td>
                        <span class="badge-status ${isPrepared ? 'status-ready' : 'status-waiting'}">
                          ${l.preparationStatus || 'Pending Prep'}
                        </span>
                      </td>
                      <td>
                        <span class="badge-status ${isAvailable ? 'status-ready' : (isSent || isProcessing ? 'status-waiting' : '')}">
                          ${l.resultStatus === 'Results Available' ? 'Results Ready' : (l.sampleStatus || 'Pending Collection')}
                        </span>
                        ${hasCritical ? `<div style="color:var(--danger); font-size:10.5px; font-weight:700; margin-top:2px;">⚠️ Critical Result</div>` : ''}
                      </td>
                      <td class="text-right" style="white-space:nowrap;">
                        <button type="button" class="btn btn-sm btn-secondary" onclick="ClinicalModule.openLabDetailsModal('${l.id}')" style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; font-size:12px;">
                          <i data-lucide="eye" style="width:13px; height:13px;"></i> Details
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  openLabDetailsModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(o => o.id === labId);
    if (!l) return;

    const isAvailable = l.resultStatus === 'Results Available';
    const hasCritical = l.criticalAlert === true;

    const modalBody = `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:#F9FAFB; border:1px solid #E5E7EB; border-radius:8px; padding:12px 14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
            <strong style="font-size:14px; color:#111827;">${l.investigation}</strong>
            <code>${l.id}</code>
          </div>
          <div style="font-size:12px; color:#4B5563;">
            Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Room: <strong>${l.room}</strong>
          </div>
          <div style="font-size:12px; color:#4B5563; margin-top:2px;">
            Doctor: <strong>${l.doctor}</strong> (${l.department}) &bull; Priority: <strong>${l.priority}</strong>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px; font-size:12.5px;">
          <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
            <div style="font-size:11px; color:#6B7280;">Sample &amp; Tube</div>
            <div style="font-weight:600; color:#111827;">${l.sampleType} &bull; ${l.tubeType}</div>
          </div>
          <div style="padding:10px; border:1px solid #E5E7EB; border-radius:6px;">
            <div style="font-size:11px; color:#6B7280;">Prep &amp; Lifecycle Status</div>
            <div style="font-weight:600; color:#111827;">${l.preparationStatus || 'Pending Prep'} &bull; ${l.resultStatus === 'Results Available' ? 'Results Ready' : (l.sampleStatus || 'Pending Collection')}</div>
          </div>
        </div>

        ${hasCritical ? `
          <div style="background:#FEF2F2; border:1px solid #FECACA; border-radius:6px; padding:10px 12px; margin-bottom:14px; color:#991B1B; font-size:12px;">
            <strong>⚠️ Critical Result Alert:</strong> ${l.criticalDetail || 'Critical threshold breach detected.'}
          </div>
        ` : ''}

        <div style="font-size:11.5px; font-weight:700; color:#374151; margin-bottom:8px;">Available Lab Actions:</div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn btn-sm btn-secondary" onclick="App.closeModal(); ClinicalModule.openLabStatusModal('${l.id}')">
            <i data-lucide="activity" style="width:13px; height:13px;"></i> Status Lifecycle
          </button>
          ${(!l.preparationStatus || l.preparationStatus === 'Pending Prep') ? `
            <button type="button" class="btn btn-sm btn-primary" onclick="App.closeModal(); ClinicalModule.openPreparePatientModal('${l.id}')">
              <i data-lucide="user-check" style="width:13px; height:13px;"></i> Prepare Patient
            </button>
          ` : ''}
          ${(l.sampleStatus === 'Pending Collection' || !l.sampleStatus) ? `
            <button type="button" class="btn btn-sm btn-primary" onclick="App.closeModal(); ClinicalModule.recordSampleCollection('${l.id}')">
              <i data-lucide="test-tube" style="width:13px; height:13px;"></i> Record Collection
            </button>
          ` : ''}
          ${l.sampleStatus === 'Sample Collected' ? `
            <button type="button" class="btn btn-sm btn-primary" style="background:#0284C7; border-color:#0284C7;" onclick="App.closeModal(); ClinicalModule.openSendSampleModal('${l.id}')">
              <i data-lucide="send" style="width:13px; height:13px;"></i> Send to Lab
            </button>
          ` : ''}
          ${isAvailable ? `
            <button type="button" class="btn btn-sm btn-primary" onclick="App.closeModal(); ClinicalModule.openLabResultModal('${l.id}')">
              <i data-lucide="file-text" style="width:13px; height:13px;"></i> View Results
            </button>
            ${l.previousResults && l.previousResults.length > 0 ? `
              <button type="button" class="btn btn-sm btn-secondary" onclick="App.closeModal(); ClinicalModule.openCompareResultsModal('${l.id}')">
                <i data-lucide="git-compare" style="width:13px; height:13px;"></i> Compare
              </button>
            ` : ''}
          ` : ''}
          ${hasCritical ? `
            <button type="button" class="btn btn-sm btn-danger" style="background:#DC2626; color:#FFF;" onclick="App.closeModal(); ClinicalModule.openCriticalAlertModal('${l.id}')">
              <i data-lucide="phone-call" style="width:13px; height:13px;"></i> Callback Log
            </button>
          ` : ''}
        </div>
      </div>
    `;

    App.openModal(`Lab Order Details — ${l.id}`, modalBody, `<button type="button" class="btn btn-secondary" onclick="App.closeModal()">Close</button>`);
  },

  // =========================================================================
  // SUB-FEATURE 1: VIEW / EDIT LAB STAFF PROFILE & DEPARTMENT
  // =========================================================================
  openLabStaffProfileModal() {
    const prof = DataStore.getLabStaffProfile();

    App.openModal(
      "Staff Profile, Assigned Department & Verification Status",
      `
      <div style="font-size:13px; line-height:1.5;">
        <div style="background:#F0FDF4; border:1px solid #BBF7D0; border-radius:6px; padding:12px; margin-bottom:14px; display:flex; align-items:center; gap:10px;">
          <i data-lucide="shield-check" style="width:24px; height:24px; color:#15803D;"></i>
          <div>
            <div style="font-weight:700; color:#166534;">${prof.verificationStatus}</div>
            <div style="font-size:11.5px; color:#15803D;">Accreditation: ${prof.accreditation} &bull; Reg: ${prof.licenseNumber}</div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Staff Full Name</label>
            <input type="text" id="editLabStaffName" class="form-control" value="${prof.name}">
          </div>
          <div class="form-group">
            <label>Staff ID (System Credential)</label>
            <input type="text" class="form-control" value="${prof.staffId}" disabled style="background:#F3F4F6;">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Clinical Role</label>
            <input type="text" id="editLabStaffRole" class="form-control" value="${prof.role}">
          </div>
          <div class="form-group">
            <label>Assigned Laboratory Department</label>
            <select id="editLabStaffDept" class="form-control">
              <option value="Clinical Pathology & Specimen Diagnostics" ${prof.department.includes('Pathology') ? 'selected' : ''}>Clinical Pathology & Specimen Diagnostics</option>
              <option value="Central Chemistry & Hematology" ${prof.department.includes('Chemistry') ? 'selected' : ''}>Central Chemistry & Hematology</option>
              <option value="Microbiology & Molecular Diagnostics" ${prof.department.includes('Microbiology') ? 'selected' : ''}>Microbiology & Molecular Diagnostics</option>
              <option value="Transfusion Medicine & Blood Bank" ${prof.department.includes('Blood Bank') ? 'selected' : ''}>Transfusion Medicine & Blood Bank</option>
              <option value="Emergency & STAT Diagnostics Unit" ${prof.department.includes('Emergency') ? 'selected' : ''}>Emergency & STAT Diagnostics Unit</option>
            </select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Work Shift Schedule</label>
            <select id="editLabStaffShift" class="form-control">
              <option value="Day Shift (07:00 - 15:30)" ${prof.shift.includes('Day') ? 'selected' : ''}>Day Shift (07:00 - 15:30)</option>
              <option value="Evening Shift (15:00 - 23:30)" ${prof.shift.includes('Evening') ? 'selected' : ''}>Evening Shift (15:00 - 23:30)</option>
              <option value="Night Shift (23:00 - 07:30)" ${prof.shift.includes('Night') ? 'selected' : ''}>Night Shift (23:00 - 07:30)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Primary Affiliation Facility</label>
            <input type="text" class="form-control" value="${prof.hospital}" disabled style="background:#F3F4F6;">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Official Contact Telephone</label>
            <input type="text" id="editLabStaffPhone" class="form-control" value="${prof.phone || '+91 98765 43210'}">
          </div>
          <div class="form-group">
            <label>Clinical Email Address</label>
            <input type="email" id="editLabStaffEmail" class="form-control" value="${prof.email || 'sunita.rao@citygen.org'}">
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.saveLabStaffProfile()">
        <i data-lucide="save"></i> Save Profile & Department
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveLabStaffProfile() {
    const prof = DataStore.getLabStaffProfile();
    prof.name = document.getElementById("editLabStaffName")?.value.trim() || prof.name;
    prof.role = document.getElementById("editLabStaffRole")?.value.trim() || prof.role;
    prof.department = document.getElementById("editLabStaffDept")?.value || prof.department;
    prof.shift = document.getElementById("editLabStaffShift")?.value || prof.shift;
    prof.phone = document.getElementById("editLabStaffPhone")?.value.trim() || prof.phone;
    prof.email = document.getElementById("editLabStaffEmail")?.value.trim() || prof.email;

    DataStore.saveLabStaffProfile(prof);
    DataStore.logActivity("Lab Staff Profile Updated", `Staff profile updated for ${prof.name} in ${prof.department}`, "laboratory");

    App.closeModal();
    App.showToast("Profile Updated", "Laboratory staff credentials and assigned department saved.", "success");

    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 2: PREPARE PATIENT FOR SPECIMEN COLLECTION
  // =========================================================================
  openPreparePatientModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    App.openModal(
      `Prepare Patient for Specimen Collection — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${l.patientName}</strong> (ID: <code>${l.patientId}</code>) &bull; Location: <strong>${l.room}</strong></div>
          <div>Investigation: <strong>${l.investigation}</strong> &bull; Specimen: <strong>${l.sampleType}</strong></div>
          <div>Recommended Tube: <code>${l.tubeType}</code> &bull; Priority: <strong>${l.priority}</strong></div>
        </div>

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Pre-Collection Clinical Verification Checklist:</div>
        
        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="prepCheckIdentity" checked>
            <span>Verified 2 patient identifiers (Full Name & DOB) against wristband barcode</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="prepCheckFasting" ${l.fastingRequired ? 'checked' : ''}>
            <span>Fasting status verified: ${l.fastingRequired ? '<strong>Patient confirmed strict NPO for 8-12 hours</strong>' : 'No dietary restriction required'}</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="prepCheckVein" checked>
            <span>Assessed bilateral arm veins for patency, absence of hematoma, fistula, or active IV infusion</span>
          </label>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="prepCheckAllergy" checked>
            <span>Confirmed no allergy to antiseptic skin prep (chlorhexidine/alcohol) or latex</span>
          </label>
        </div>

        <div class="form-group">
          <label>Pre-Procedure Preparation Notes</label>
          <input type="text" id="prepNotesInput" class="form-control" value="${l.preparationNotes || 'Patient resting comfortably in semi-Fowler position; right median cubital vein prepped with 2% chlorhexidine.'}">
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.confirmPreparePatient('${l.id}')">
        <i data-lucide="check-circle"></i> Mark Patient Prepared
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmPreparePatient(labId) {
    const data = DataStore.get();
    const l = (data.labOrders || DEFAULT_PORTAL_DATA.labOrders || []).find(ord => ord.id === labId);
    if (!l) return;

    const prepNotes = document.getElementById("prepNotesInput")?.value.trim() || "Patient prepared and bedside verified.";
    l.preparationStatus = "Patient Prepared";
    l.preparationNotes = prepNotes;

    DataStore.save(data);
    DataStore.logActivity("Patient Prepared for Lab", `Patient ${l.patientName} prepared for ${l.investigation}`, "laboratory");

    App.closeModal();
    App.showToast("Patient Prepared", `Bedside preparation confirmed for ${l.patientName}. Ready for sample collection.`, "success");

    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 3: RECORD SAMPLE COLLECTION
  // =========================================================================
  recordSampleCollection(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    const staff = DataStore.getLabStaffProfile();

    App.openModal(
      `Record Sample Collection — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Room: <strong>${l.room}</strong></div>
          <div>Test: <strong>${l.investigation}</strong> &bull; Sample: <strong>${l.sampleType}</strong></div>
          <div>Color-Coded Tube: <code>${l.tubeType}</code></div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Collection Site</label>
            <select id="collectSiteSelect" class="form-control">
              <option value="Right median cubital vein" selected>Right median cubital vein</option>
              <option value="Left median cubital vein">Left median cubital vein</option>
              <option value="Right cephalic vein">Right cephalic vein</option>
              <option value="Left cephalic vein">Left cephalic vein</option>
              <option value="Right radial artery (ABG)">Right radial artery (ABG)</option>
              <option value="Left radial artery (ABG)">Left radial artery (ABG)</option>
              <option value="Dorsal hand venous network">Dorsal hand venous network</option>
            </select>
          </div>
          <div class="form-group">
            <label>Sample Volume Collected</label>
            <input type="text" id="collectVolume" class="form-control" value="5.0 mL (Proper vacuum fill)">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Collector Staff</label>
            <input type="text" id="collectorStaff" class="form-control" value="${staff.name}">
          </div>
          <div class="form-group">
            <label>Collection Timestamp</label>
            <input type="text" id="collectTime" class="form-control" value="Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}">
          </div>
        </div>

        <div style="font-weight:700; margin-bottom:6px; color:var(--text-primary);">Bedside Safety Confirmations:</div>
        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="checkTubeLabel" checked>
            <span>Tube labeled immediately at bedside in patient's presence with barcode, patient ID, date, time &amp; initials</span>
          </label>
        </div>
        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="checkInvert" checked>
            <span>Inverted sample tube gently 8-10 times to mix properly</span>
          </label>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.confirmSampleCollected('${l.id}')">
        <i data-lucide="check-circle"></i> Confirm Sample Collection
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmSampleCollected(labId) {
    const data = DataStore.get();
    const l = (data.labOrders || DEFAULT_PORTAL_DATA.labOrders || []).find(ord => ord.id === labId);
    if (!l) return;

    const site = document.getElementById("collectSiteSelect")?.value || "Right median cubital vein";
    const collector = document.getElementById("collectorStaff")?.value.trim() || "Sister Sunita Rao, RN";
    const timeStr = document.getElementById("collectTime")?.value.trim() || `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    l.sampleStatus = "Sample Collected";
    l.collectionSite = site;
    l.collectedBy = collector;
    l.collectedAt = timeStr;
    l.resultStatus = "In Processing";
    l.resultSummary = `Specimen collected by ${collector} at ${site}. Awaiting dispatch to laboratory.`;

    DataStore.save(data);
    DataStore.logActivity("Lab Specimen Collected", `Sample for ${l.investigation} collected from ${l.patientName} (${site})`, "laboratory");

    App.closeModal();
    App.showToast("Specimen Collected", `Sample for ${l.investigation} logged. Ready to dispatch to lab.`, "success");

    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 4: SEND SAMPLE TO LABORATORY
  // =========================================================================
  openSendSampleModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    App.openModal(
      `Send Specimen to Laboratory — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Tube: <code>${l.tubeType}</code></div>
          <div>Collected by: <strong>${l.collectedBy || 'Staff RN'}</strong> at <strong>${l.collectedAt || 'Recent'}</strong></div>
          <div>Site: ${l.collectionSite || 'Venous Blood'}</div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Destination Laboratory Department</label>
            <select id="sendDeptSelect" class="form-control">
              <option value="Central Clinical Pathology Lab" selected>Central Clinical Pathology Lab</option>
              <option value="Hematology & Coagulation Division">Hematology & Coagulation Division</option>
              <option value="Clinical Chemistry Analyzer Line">Clinical Chemistry Analyzer Line</option>
              <option value="Blood Bank & Immunohematology">Blood Bank & Immunohematology</option>
              <option value="Microbiology & Infectious Diseases">Microbiology & Infectious Diseases</option>
            </select>
          </div>
          <div class="form-group">
            <label>Transport Logistics Method</label>
            <select id="sendMethodSelect" class="form-control">
              <option value="Pneumatic Tube Station #3 (Direct Central Lab)" selected>Pneumatic Tube Station #3 (Direct Central Lab)</option>
              <option value="Biohazard Chilled Courier (2-8°C)">Biohazard Chilled Courier (2-8°C)</option>
              <option value="STAT Hand Delivery by Orderly">STAT Hand Delivery by Orderly</option>
              <option value="Wet Ice Slurry Slush Cooler (ABG/Ammonia)">Wet Ice Slurry Slush Cooler (ABG/Ammonia)</option>
            </select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Thermal Transport Condition</label>
            <select id="sendTempCondition" class="form-control">
              <option value="Ambient Room Temperature (20 - 25°C)">Ambient Room Temperature (20 - 25°C)</option>
              <option value="Refrigerated Wet Ice (2 - 8°C)">Refrigerated Wet Ice (2 - 8°C)</option>
              <option value="Frozen Bio-container (-20°C)">Frozen Bio-container (-20°C)</option>
            </select>
          </div>
          <div class="form-group">
            <label>Biohazard Canister / Tracking Code</label>
            <input type="text" id="sendCanisterCode" class="form-control" value="CAN-PT-770${l.id.replace('LAB-', '')}">
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="ClinicalModule.confirmSendSample('${l.id}')">
        <i data-lucide="send"></i> Confirm Dispatch to Laboratory
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  confirmSendSample(labId) {
    const data = DataStore.get();
    const l = (data.labOrders || DEFAULT_PORTAL_DATA.labOrders || []).find(ord => ord.id === labId);
    if (!l) return;

    const method = document.getElementById("sendMethodSelect")?.value || "Pneumatic Tube Station #3";
    const timeStr = `Today, ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

    l.sampleStatus = "Sent to Lab";
    l.transportMethod = method;
    l.sentAt = timeStr;
    l.resultStatus = "In Processing";
    l.resultSummary = `Specimen dispatched via ${method} at ${timeStr}. Received by central pathology automated track.`;

    DataStore.save(data);
    DataStore.logActivity("Specimen Dispatched to Lab", `Specimen for ${l.investigation} (${l.patientName}) dispatched via ${method}`, "laboratory");

    App.closeModal();
    App.showToast("Specimen Dispatched", `Dispatched via ${method}. Specimen tracking active.`, "info");

    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 5: VIEW LAB STATUS LIFECYCLE AUDIT TRACKER
  // =========================================================================
  openLabStatusModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    const isPrep = l.preparationStatus === 'Patient Prepared';
    const isCollected = l.sampleStatus === 'Sample Collected' || l.sampleStatus === 'Sent to Lab';
    const isSent = l.sampleStatus === 'Sent to Lab';
    const isProcessing = l.resultStatus === 'In Processing' || l.resultStatus === 'Results Available';
    const isAvailable = l.resultStatus === 'Results Available';

    App.openModal(
      `Laboratory Lifecycle Status & Audit Trail — ${l.id}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:16px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div><strong>${l.investigation}</strong> &bull; Order ID: <code>${l.id}</code></div>
            <span class="badge-status ${isAvailable ? 'status-ready' : 'status-waiting'}">${l.resultStatus}</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Priority: <strong>${l.priority}</strong> &bull; Dept: ${l.department}
          </div>
        </div>

        <div style="position:relative; padding-left:24px; margin-left:12px; border-left:2px solid #E5E7EB; display:flex; flex-direction:column; gap:18px;">
          <!-- STAGE 1: ORDER PLACED -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:#10B981; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:var(--text-primary);">1. Order Confirmed &amp; Received</div>
            <div class="secondary-info">Ordered by ${l.doctor} at ${l.orderDate}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Order checked in system with priority ${l.priority}.</div>
          </div>

          <!-- STAGE 2: PATIENT PREPARED -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${isPrep ? '#10B981' : '#D1D5DB'}; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:${isPrep ? 'var(--text-primary)' : 'var(--text-secondary)'};">2. Patient Preparation &amp; Bedside Verification</div>
            <div class="secondary-info">${isPrep ? 'Completed' : 'Pending Preparation'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              ${l.preparationNotes || 'Awaiting nurse confirmation of patient identity, fasting state, and vein suitability.'}
            </div>
          </div>

          <!-- STAGE 3: SAMPLE COLLECTED -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${isCollected ? '#10B981' : '#D1D5DB'}; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:${isCollected ? 'var(--text-primary)' : 'var(--text-secondary)'};">3. Sample Collection</div>
            <div class="secondary-info">${l.collectedAt ? `Collected at ${l.collectedAt} by ${l.collectedBy}` : 'Pending Venipuncture / Draw'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              Tube: <code>${l.tubeType}</code> &bull; Site: ${l.collectionSite || 'Antecubital'}
            </div>
          </div>

          <!-- STAGE 4: SENT TO LAB -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${isSent ? '#10B981' : '#D1D5DB'}; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:${isSent ? 'var(--text-primary)' : 'var(--text-secondary)'};">4. Dispatched to Central Laboratory</div>
            <div class="secondary-info">${l.sentAt ? `Dispatched at ${l.sentAt}` : 'Awaiting Transport'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">
              Method: ${l.transportMethod || 'Pneumatic Tube / Biohazard Courier'}
            </div>
          </div>

          <!-- STAGE 5: IN PROCESSING -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${isProcessing ? '#10B981' : '#D1D5DB'}; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:${isProcessing ? 'var(--text-primary)' : 'var(--text-secondary)'};">5. Pathology Analyzer Processing</div>
            <div class="secondary-info">${isProcessing ? 'Automated analyzer run in progress' : 'Awaiting receipt in lab'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">Centrifugation, barcoded rack load, and automated photometric/immunoassay scan.</div>
          </div>

          <!-- STAGE 6: RESULTS AVAILABLE -->
          <div style="position:relative;">
            <div style="position:absolute; left:-31px; top:0; width:16px; height:16px; border-radius:50%; background:${isAvailable ? '#10B981' : '#D1D5DB'}; border:2px solid #FFF;"></div>
            <div style="font-weight:700; color:${isAvailable ? 'var(--text-primary)' : 'var(--text-secondary)'};">6. Results Available & Certified</div>
            <div class="secondary-info">${isAvailable ? `Certified at ${l.certifiedAt || 'Today'} by ${l.pathologist}` : 'Pending Validation'}</div>
            <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${l.resultSummary}</div>
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Audit View</button>
      ${isAvailable ? `
        <button class="btn btn-primary" onclick="App.closeModal(); ClinicalModule.openLabResultModal('${l.id}')">
          <i data-lucide="file-text"></i> View Diagnostic Report
        </button>
      ` : ''}
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 6: VIEW LAB RESULTS REPORT
  // =========================================================================
  openLabResultModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    App.openModal(
      `Certified Diagnostic Findings — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <div>Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Room: <strong>${l.room}</strong></div>
            <span class="badge-status status-ready">Certified Diagnostic Report</span>
          </div>
          <div class="secondary-info" style="margin-top:4px;">
            Ordering MD: <strong>${l.doctor}</strong> &bull; Specimen: <strong>${l.sampleType}</strong> &bull; Date: ${l.orderDate}
          </div>
          <div class="secondary-info">Certified by: <strong>${l.pathologist || 'Dr. Karen White, MD'}</strong> at ${l.certifiedAt || 'Today'}</div>
        </div>

        ${l.criticalAlert ? `
          <div style="background:#FEF2F2; border:1px solid #F87171; border-radius:6px; padding:10px 14px; margin-bottom:14px; color:#991B1B;">
            <div style="font-weight:700; display:flex; align-items:center; gap:6px;">
              <i data-lucide="alert-triangle"></i> CRITICAL PANIC VALUE ALERT
            </div>
            <div style="font-size:12px; margin-top:2px;">${l.criticalDetail}</div>
          </div>
        ` : ''}

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Analyte Findings & Reference Interval Table:</div>
        <div class="table-responsive" style="margin-bottom:14px;">
          <table class="portal-table" style="font-size:12px;">
            <thead>
              <tr>
                <th>Test Analyte</th>
                <th>Measured Result</th>
                <th>Units</th>
                <th>Standard Reference Interval</th>
                <th>Evaluation Flag</th>
              </tr>
            </thead>
            <tbody>
              ${(l.results && l.results.length > 0) ? l.results.map(r => {
                const isCrit = r.flag && r.flag.toLowerCase().includes('critical');
                const isHigh = r.flag === 'High';
                const isLow = r.flag === 'Low';
                return `
                  <tr style="${isCrit ? 'background:#FEF2F2; font-weight:700;' : ''}">
                    <td><strong>${r.analyte}</strong></td>
                    <td style="font-size:13px; font-weight:700; ${isCrit ? 'color:var(--danger);' : (isHigh || isLow ? 'color:#B45309;' : '')}">${r.value}</td>
                    <td>${r.unit}</td>
                    <td class="secondary-info">${r.refRange}</td>
                    <td>
                      ${isCrit ? `
                        <span class="badge-status" style="background:#FEE2E2; color:#B91C1C; font-weight:700;">⚠️ ${r.flag}</span>
                      ` : isHigh ? `
                        <span class="badge-status" style="background:#FEF3C7; color:#B45309;">High (&uarr;)</span>
                      ` : isLow ? `
                        <span class="badge-status" style="background:#E0E7FF; color:#3730A3;">Low (&darr;)</span>
                      ` : `
                        <span class="badge-status status-routine">Normal</span>
                      `}
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr><td colspan="5" style="text-align:center; padding:16px;">Specimen undergoing automated photometric scan.</td></tr>
              `}
            </tbody>
          </table>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:10px;">
          <div style="font-weight:700; font-size:12px; color:var(--text-primary); margin-bottom:4px;">Clinical Pathologist Interpretive Summary:</div>
          <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">${l.resultSummary}</div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Report</button>
      ${l.previousResults && l.previousResults.length > 0 ? `
        <button class="btn btn-secondary" onclick="App.closeModal(); ClinicalModule.openCompareResultsModal('${l.id}')">
          <i data-lucide="git-compare"></i> Compare with Previous Results
        </button>
      ` : ''}
      ${l.criticalAlert ? `
        <button class="btn btn-danger" onclick="App.closeModal(); ClinicalModule.openCriticalAlertModal('${l.id}')">
          <i data-lucide="phone-call"></i> Log Physician Callback
        </button>
      ` : ''}
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-FEATURE 7: CRITICAL RESULT ALERT & PHYSICIAN CALLBACK LOGGING
  // =========================================================================
  openCriticalAlertModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    const cb = l.criticalCallback || {};

    App.openModal(
      `Critical Result Alert & Physician Callback — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:#FEF2F2; border:1px solid #F87171; border-radius:6px; padding:12px; margin-bottom:14px;">
          <div style="font-weight:700; color:#991B1B; font-size:14px; display:flex; align-items:center; gap:8px;">
            <i data-lucide="alert-octagon" style="width:20px; height:20px;"></i> STAT Critical Panic Value Warning
          </div>
          <div style="font-size:12.5px; color:#7F1D1D; margin-top:4px; font-weight:600;">
            ${l.criticalDetail || 'Severe laboratory parameter threshold breach requiring urgent physician readback.'}
          </div>
          <div class="secondary-info" style="color:#991B1B; margin-top:6px;">
            Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Bed: <strong>${l.room}</strong> &bull; Attending: <strong>${l.doctor}</strong>
          </div>
        </div>

        <div style="font-weight:700; margin-bottom:8px; color:var(--text-primary);">Mandatory Critical Value Phoned Callback Documentation:</div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
          <div class="form-group">
            <label>Attending Physician Contacted</label>
            <input type="text" id="cbDoctor" class="form-control" value="${cb.reportedTo || l.doctor}">
          </div>
          <div class="form-group">
            <label>Callback Phone / Telemetry Time</label>
            <input type="text" id="cbTime" class="form-control" value="${cb.callbackTime || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}">
          </div>
        </div>

        <div class="form-group">
          <label class="checkbox-label" style="display:flex; align-items:center; gap:8px;">
            <input type="checkbox" id="cbReadback" checked>
            <span><strong>Verbal Readback Verified:</strong> Physician verified patient name, DOB, critical analyte, and numeric value.</span>
          </label>
        </div>

        <div class="form-group">
          <label>Immediate Actions &amp; Doctor's Verbal Instructions</label>
          <textarea id="cbNotes" class="form-control" rows="3">${cb.nurseNotes || 'Critical result reported directly to the attending doctor. Doctor confirmed readback; STAT bedside 12-lead ECG obtained and repeat blood draw ordered in 3 hours.'}</textarea>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
      <button class="btn btn-danger" onclick="ClinicalModule.saveCriticalCallback('${l.id}')">
        <i data-lucide="check-circle"></i> Save Doctor Callback Record
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  saveCriticalCallback(labId) {
    const data = DataStore.get();
    const l = (data.labOrders || DEFAULT_PORTAL_DATA.labOrders || []).find(ord => ord.id === labId);
    if (!l) return;

    const doctor = document.getElementById("cbDoctor")?.value.trim() || l.doctor;
    const time = document.getElementById("cbTime")?.value.trim() || "Immediate";
    const readback = document.getElementById("cbReadback")?.checked ?? true;
    const notes = document.getElementById("cbNotes")?.value.trim() || "Critical callback documented.";

    l.criticalCallback = {
      reportedTo: doctor,
      callbackTime: time,
      readbackConfirmed: readback,
      nurseNotes: notes
    };

    DataStore.save(data);
    DataStore.logActivity("Critical Lab Callback Documented", `Critical value for ${l.investigation} phoned to ${doctor} with readback confirmation.`, "laboratory");

    App.closeModal();
    App.showToast("Callback Documented", `Critical callback to ${doctor} recorded with verbal readback.`, "success");

    const body = document.getElementById("medLabTabBody") || document.getElementById("mainContent");
    if (body) {
      this.renderLaboratory(body, document.getElementById("medLabTabBody") !== null);
      if (window.lucide) lucide.createIcons();
    }
  },

  // =========================================================================
  // SUB-FEATURE 8: COMPARE PREVIOUS RESULTS (LONGITUDINAL DELTA ANALYSIS)
  // =========================================================================
  openCompareResultsModal(labId) {
    const orders = DataStore.getFilteredLabOrders();
    const l = orders.find(ord => ord.id === labId);
    if (!l) return;

    const currentResults = l.results || [];
    const prevResults = l.previousResults || [];

    App.openModal(
      `Longitudinal Trend Comparison — ${l.investigation}`,
      `
      <div style="font-size:13px; line-height:1.6;">
        <div style="background:var(--page-bg, #F9FAFB); border:1px solid var(--border-color); border-radius:6px; padding:12px; margin-bottom:14px;">
          <div>Patient: <strong>${l.patientName}</strong> (${l.patientId}) &bull; Room: <strong>${l.room}</strong></div>
          <div>Investigation: <strong>${l.investigation}</strong> &bull; Comparing Current Run vs Historical Baselines</div>
        </div>

        <div class="table-responsive" style="margin-bottom:14px;">
          <table class="portal-table" style="font-size:12px;">
            <thead>
              <tr>
                <th>Test Analyte</th>
                <th>Previous Run</th>
                <th>Current Run</th>
                <th>Variance (&Delta;)</th>
                <th>Clinical Trend Direction</th>
              </tr>
            </thead>
            <tbody>
              ${currentResults.map(curr => {
                const prev = prevResults.find(p => p.analyte === curr.analyte);
                const prevValNum = prev ? parseFloat(prev.value) : null;
                const currValNum = parseFloat(curr.value);
                const hasNum = !isNaN(prevValNum) && !isNaN(currValNum);
                const delta = hasNum ? (currValNum - prevValNum).toFixed(1) : 'N/A';
                const isIncreased = hasNum && (currValNum > prevValNum);
                const isDecreased = hasNum && (currValNum < prevValNum);

                return `
                  <tr>
                    <td><strong>${curr.analyte}</strong></td>
                    <td>
                      ${prev ? `
                        <strong>${prev.value}</strong> ${prev.unit || curr.unit}
                        <div class="secondary-info" style="font-size:10.5px;">(${prev.date})</div>
                      ` : '<span class="secondary-info">No baseline</span>'}
                    </td>
                    <td>
                      <strong style="color:var(--text-primary); font-size:13px;">${curr.value}</strong> ${curr.unit}
                      <div class="secondary-info" style="font-size:10.5px;">Today</div>
                    </td>
                    <td>
                      ${hasNum ? `
                        <strong style="${isIncreased ? 'color:var(--danger);' : (isDecreased ? 'color:#15803D;' : '')}">
                          ${delta > 0 ? '+' : ''}${delta} ${curr.unit}
                        </strong>
                      ` : '<span class="secondary-info">&mdash;</span>'}
                    </td>
                    <td>
                      ${isIncreased ? `
                        <span class="badge-status" style="background:#FEE2E2; color:#B91C1C; font-weight:700;">
                          &uarr; Increased (${delta})
                        </span>
                      ` : isDecreased ? `
                        <span class="badge-status" style="background:#DCFCE7; color:#15803D; font-weight:700;">
                          &darr; Decreased (${delta})
                        </span>
                      ` : `
                        <span class="badge-status status-routine">&harr; Stable</span>
                      `}
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        <div style="background:#FFFFFF; border:1px solid var(--border-color); border-radius:6px; padding:12px;">
          <div style="font-weight:700; font-size:12px; margin-bottom:4px;">Comparative Physiological Trajectory:</div>
          <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
            Longitudinal trend evaluated against hospital admission baseline. Delta parameters flagged for attending physician review during multidisciplinary clinical rounds.
          </div>
        </div>
      </div>
      `,
      `
      <button class="btn btn-secondary" onclick="App.closeModal()">Close Comparison</button>
      <button class="btn btn-primary" onclick="App.closeModal(); ClinicalModule.openLabResultModal('${l.id}')">
        <i data-lucide="file-text"></i> Return to Full Report
      </button>
      `
    );
    if (window.lucide) lucide.createIcons();
  },

  // =========================================================================
  // SUB-TAB 3: MEDICATION HISTORY (ADMINISTRATION AUDIT LOG) (NUR-P1-009)
  // =========================================================================
  renderMedicationHistory(container, isSubTab = false) {
    if (!container) return;
    const data = DataStore.get();
    const meds = data.medications || [];

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Medication Administration History</h1>
            <p>Comprehensive historical audit trail of all administered, missed, and refused drug orders with adherence and side effects.</p>
          </div>
        </div>
      ` : ''}

      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title"><i data-lucide="history"></i> Medication Administration Audit Trail</div>
          <span class="secondary-info">${meds.length} Recorded Orders</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Scheduled Time</th>
                  <th>Patient & Room</th>
                  <th>Medication & Dose</th>
                  <th>Route & Freq</th>
                  <th>Prescribing MD</th>
                  <th>Status</th>
                  <th>Adherence Status</th>
                  <th>Side Effects</th>
                  <th>Administration Notes</th>
                  <th class="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                ${meds.map(m => `
                  <tr>
                    <td>
                      <strong>${m.scheduledTime}</strong>
                      ${m.administeredTime ? `<div style="font-size:11px; color:var(--text-secondary);">Given: ${m.administeredTime}</div>` : ''}
                    </td>
                    <td>
                      <strong>${m.patientName}</strong>
                      <div class="secondary-info">(${m.patientId})</div>
                    </td>
                    <td>
                      <strong>${m.medication}</strong>
                      <div class="secondary-info">${m.dose}</div>
                    </td>
                    <td>${m.route} &bull; ${m.frequency}</td>
                    <td>${m.prescribedBy || 'Attending MD'}</td>
                    <td>
                      <span class="badge-status ${m.status === 'Given' ? 'status-ready' : (m.status === 'Missed' ? 'status-blocked' : 'status-waiting')}">
                        ${m.status}
                      </span>
                    </td>
                    <td>
                      <span class="badge-status status-routine">${m.adherenceStatus || 'Adherent'}</span>
                    </td>
                    <td>
                      <div style="font-size:12px;">${m.sideEffect || 'None Reported'}</div>
                    </td>
                    <td>
                      <div style="font-size:12px; max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${m.adminNotes || ''}">
                        ${m.adminNotes || 'Dose recorded according to protocol.'}
                      </div>
                    </td>
                    <td class="text-right">
                      <button class="btn btn-secondary btn-sm" onclick="ClinicalModule.viewMedAdminDossier('${m.id}')">
                        <i data-lucide="file-text"></i> View Details
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  },

  // =========================================================================
  // SUB-TAB 4: LAB RESULTS (DIAGNOSTIC FINDINGS & CRITICAL ALERTS)
  // =========================================================================
  renderLabResults(container, isSubTab = false) {
    if (!container) return;
    const labOrders = DataStore.getFilteredLabOrders();

    let html = `
      ${!isSubTab ? `
        <div class="content-header">
          <div class="content-title-group">
            <h1>Diagnostic Laboratory Findings & Pathology Reports</h1>
            <p>Validated pathology values, threshold breaches, and specimen diagnostic reports.</p>
          </div>
        </div>
      ` : ''}

      <div class="portal-card">
        <div class="portal-card-header" style="display:flex; justify-content:space-between; align-items:center;">
          <div class="portal-card-title"><i data-lucide="file-text"></i> Certified Diagnostic Lab Reports</div>
          <span class="secondary-info">Central Pathology Service &bull; Facility: <strong>${DataStore.getActiveHospital()}</strong></span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Patient</th>
                  <th>Investigation</th>
                  <th>Specimen Type</th>
                  <th>Requesting MD</th>
                  <th>Result Status</th>
                  <th>Pathology Certified</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${labOrders.map(l => `
                  <tr style="${l.criticalAlert ? 'background:#FEF2F2;' : ''}">
                    <td><code>${l.id}</code></td>
                    <td>
                      <strong>${l.patientName}</strong>
                      <div class="secondary-info">(${l.patientId}) &bull; ${l.room}</div>
                    </td>
                    <td>
                      <strong>${l.investigation}</strong>
                      ${l.criticalAlert ? '<span style="color:var(--danger); font-size:11px; font-weight:700;"> [CRITICAL]</span>' : ''}
                    </td>
                    <td>${l.sampleType}</td>
                    <td>${l.doctor}</td>
                    <td>
                      <span class="badge-status ${l.resultStatus === 'Results Available' ? 'status-ready' : 'status-waiting'}">
                        ${l.resultStatus}
                      </span>
                    </td>
                    <td>
                      <div style="font-size:12px;">${l.pathologist || 'Dr. Karen White, MD'}</div>
                      <div class="secondary-info" style="font-size:10.5px;">${l.certifiedAt || 'Certified'}</div>
                    </td>
                    <td class="text-right">
                      <div style="display:flex; justify-content:flex-end; gap:6px;">
                        <button class="btn btn-secondary btn-sm" onclick="ClinicalModule.openLabResultModal('${l.id}')">
                          <i data-lucide="file-text"></i> View Report
                        </button>
                        ${l.previousResults && l.previousResults.length > 0 ? `
                          <button class="btn btn-secondary btn-sm" onclick="ClinicalModule.openCompareResultsModal('${l.id}')">
                            <i data-lucide="git-compare"></i> Compare
                          </button>
                        ` : ''}
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;
  }
};

// Global export for window object
window.ClinicalModule = ClinicalModule;
