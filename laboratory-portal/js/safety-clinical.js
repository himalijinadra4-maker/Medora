/**
 * SAFETY-CLINICAL.JS — CRITICAL SAFETY & CONSENT-PROTECTED CLINICAL MODULES
 * Covers:
 *   - LAB-P1-010: Critical Result Management (CRITICAL SAFETY)
 *   - LAB-P1-027: Clinical Alerts & Care Plan Custodian Notifications (CRITICAL SAFETY)
 *   - LAB-P1-011: Patient Information — Read-Only Clinical Context (CONSENT PROTECTED)
 *   - LAB-P1-024: Care Program Laboratory Tracking & Milestone Timelines
 *   - LAB-P1-025: Remote Patient Monitoring (RPM) Integration (Device vs Clinical Provenance)
 *   - LAB-P1-026: Consent Management Enhancement (Permissions Matrix, Requests & History)
 * Medora Laboratory Portal
 */

const SafetyClinicalModule = {
  _selectedPatientId: null,
  _selectedRpmPatientId: null,
  _selectedCareProgramId: null,
  _careProgramFilter: "ALL",
  _careStatusFilter: "ALL",
  _careSearchQuery: "",
  _expandedCriticalIds: {},
  _consentMgmt: { tab: "all", search: "", consentType: "all", status: "all" },

  CONSENT_CATEGORIES: [
    { key: "diagnosis", label: "Diagnosis", desc: "Clinical working diagnosis & comorbidities" },
    { key: "allergies", label: "Allergies", desc: "Medication & material allergy profile" },
    { key: "previousLabs", label: "Previous Labs", desc: "Historical laboratory panel results & trends" },
    { key: "rpmData", label: "RPM Data", desc: "Home IoT & remote patient monitoring streams" },
    { key: "wearableData", label: "Wearable Data", desc: "Consumer wearable HR, activity & sleep feeds" },
    { key: "contactNotifications", label: "Contact Notifications", desc: "Direct patient SMS/app outreach permissions" }
  ],

  _esc(val) {
    return DataStore.escapeHtml(val == null ? "" : val);
  },

  _currentUser() {
    if (window.Auth && typeof Auth.getCurrentUser === "function") {
      return Auth.getCurrentUser();
    }
    return (DataStore.get().staffAccounts || [])[0] || { id: "LAB-2001", name: "Dr. Hannah Sterling", roleShort: "Pathologist" };
  },

  _mapCategoryToKey(raw) {
    if (!raw) return null;
    const norm = String(raw).trim().toLowerCase();
    const map = {
      "diagnosis": "diagnosis",
      "allergies": "allergies",
      "previouslabs": "previousLabs",
      "previous labs": "previousLabs",
      "previous laboratory results": "previousLabs",
      "rpmdata": "rpmData",
      "rpm data": "rpmData",
      "rpm monitoring data": "rpmData",
      "wearabledata": "wearableData",
      "wearable data": "wearableData",
      "wearable stream data": "wearableData",
      "contactnotifications": "contactNotifications",
      "contact notifications": "contactNotifications",
      "direct contact": "contactNotifications"
    };
    return map[norm] || null;
  },

  _categoryLabel(key) {
    const found = this.CONSENT_CATEGORIES.find(c => c.key === key);
    return found ? found.label : key;
  },

  _findDoctorByName(name) {
    return (DataStore.get().doctors || []).find(d => d.name === name) || null;
  },

  _getPriorityBadge(priority) {
    const p = String(priority || "Routine").toUpperCase();
    if (p === "STAT") return `<span class="badge-stat">STAT</span>`;
    if (p === "URGENT") return `<span class="badge-urgent">URGENT</span>`;
    return `<span class="badge-routine">${this._esc(priority || "Routine")}</span>`;
  },

  _getRpmSourceBadge(sourceType) {
    if (sourceType === "clinical_facility") {
      return `<span class="badge-rpm-clinical" title="Measured & verified on calibrated in-facility clinical equipment"><i data-lucide="hospital" style="width:12px;height:12px;"></i> CLINICALLY-VERIFIED (In-Facility)</span>`;
    }
    return `<span class="badge-rpm-device" title="Patient-operated home IoT / remote device — requires clinical confirmation"><i data-lucide="cpu" style="width:12px;height:12px;"></i> DEVICE-SOURCED (Home IoT)</span>`;
  },

  /* ==========================================================================
     1. CRITICAL RESULTS & CLINICAL ALERTS MODULE (LAB-P1-010 & LAB-P1-027)
     ========================================================================== */
  renderCriticalAlerts(container, params = {}) {
    const activeTab = params.tab === "alerts" ? "alerts" : "critical";
    const criticals = DataStore.getCriticalResults();
    const alerts = DataStore.getClinicalAlerts();
    const unackedCritCount = criticals.filter(c => c.status !== "Acknowledged").length;
    const unackedAlertCount = alerts.filter(a => !a.acknowledged).length;

    const tabs = [
      { id: "critical", label: "Critical Results", icon: "siren", badge: unackedCritCount > 0 ? unackedCritCount : "" },
      { id: "alerts", label: "Clinical Alerts Queue", icon: "bell-ring", badge: unackedAlertCount > 0 ? unackedAlertCount : "" }
    ];

    const headerHtml = `
      <div class="content-header" style="margin-bottom:16px;">
        <div class="content-title-group">
          <h1>Critical Results &amp; Clinical Alerts</h1>
          <p>Mandatory panic-value escalation, verbatim read-back acknowledgment &amp; dedicated clinical safety queue &bull; ${this._esc(DataStore.getActiveFacility())}</p>
        </div>
        <div class="content-header-meta">
          <button class="btn btn-critical" onclick="SafetyClinicalModule.openMarkCriticalModal()">
            <i data-lucide="alert-octagon"></i> + Mark Critical Result
          </button>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, activeTab, "critical-alerts")}
      <div id="safetyAlertsTabContent" class="fade-in"></div>
    `;

    container.innerHTML = headerHtml;
    const bodyEl = container.querySelector("#safetyAlertsTabContent");
    if (activeTab === "alerts") {
      this._renderClinicalAlertsTab(bodyEl);
    } else {
      this._renderCriticalResultsTab(bodyEl);
    }
    if (window.lucide) lucide.createIcons();
  },

  /* --------------------------------------------------------------------------
     TAB 1A: LAB-P1-010 CRITICAL RESULT MANAGEMENT
     -------------------------------------------------------------------------- */
  _renderCriticalResultsTab(el) {
    const allCriticals = DataStore.getCriticalResults();
    const activeCriticals = allCriticals.filter(c => c.status !== "Acknowledged");
    const resolvedCriticals = allCriticals.filter(c => c.status === "Acknowledged");
    const pendingNotify = activeCriticals.filter(c => c.status === "Pending Notification");
    const awaitingAck = activeCriticals.filter(c => c.status === "Notified · Awaiting Ack");

    const bannerHtml = activeCriticals.length > 0 ? `
      <div class="lab-critical-banner" role="alert">
        <div class="lab-critical-banner-left">
          <div class="lab-critical-icon-wrap">
            <i data-lucide="siren" style="width:20px;height:20px;"></i>
          </div>
          <div>
            <div class="lab-critical-title">
              CRITICAL SAFETY ALERT: ${activeCriticals.length} UNACKNOWLEDGED PANIC VALUE${activeCriticals.length > 1 ? "S" : ""} REQUIRE IMMEDIATE ESCALATION
            </div>
            <div class="lab-critical-sub">
              ${pendingNotify.length} pending initial doctor notification &bull; ${awaitingAck.length} notified and awaiting mandatory verbatim read-back acknowledgment. Silent dismissal is disabled.
            </div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${pendingNotify.length > 0 ? `
            <button class="btn btn-critical btn-sm" onclick="SafetyClinicalModule.openNotifyDoctorModal('${this._esc(pendingNotify[0].id)}')">
              <i data-lucide="phone-call"></i> Escalate ${this._esc(pendingNotify[0].id)} Now
            </button>
          ` : `
            <button class="btn btn-critical btn-sm" onclick="SafetyClinicalModule.openAcknowledgeCriticalModal('${this._esc(activeCriticals[0].id)}')">
              <i data-lucide="clipboard-check"></i> Record Read-Back Ack (${this._esc(activeCriticals[0].id)})
            </button>
          `}
        </div>
      </div>
    ` : `
      <div class="portal-card" style="margin-bottom:18px; border-left:4px solid #059669; background:#ECFDF5;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px; color:#065F46;">
            <i data-lucide="shield-check" style="width:20px;height:20px;"></i>
            <div>
              <div style="font-weight:700; font-size:13px;">All Critical Results Acknowledged</div>
              <div style="font-size:12px;">Zero unacknowledged panic values in ${this._esc(DataStore.getActiveFacility())}. Every critical result has verified clinician read-back documentation.</div>
            </div>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.openMarkCriticalModal()">
            <i data-lucide="plus-circle"></i> Flag New Critical Value
          </button>
        </div>
      </div>
    `;

    const kpiHtml = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card" style="${activeCriticals.length > 0 ? 'border-color:#DC2626; background:#FFFBFB;' : ''}">
          <div class="kpi-card-top">
            <span class="kpi-title">Active Critical Queue</span>
            <span class="kpi-icon-wrap" style="${activeCriticals.length > 0 ? 'background:#FEE2E2; color:#DC2626;' : ''}"><i data-lucide="alert-octagon"></i></span>
          </div>
          <div class="kpi-value" style="${activeCriticals.length > 0 ? 'color:#DC2626;' : ''}">${activeCriticals.length}</div>
          <div class="kpi-sub">Unacknowledged panic results</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <span class="kpi-title">Pending Doctor Notification</span>
            <span class="kpi-icon-wrap" style="${pendingNotify.length > 0 ? 'background:#FEF2F2; color:#B91C1C;' : ''}"><i data-lucide="phone-outgoing"></i></span>
          </div>
          <div class="kpi-value">${pendingNotify.length}</div>
          <div class="kpi-sub">SLA target: &lt; 15 mins</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <span class="kpi-title">Notified &middot; Awaiting Ack</span>
            <span class="kpi-icon-wrap" style="background:#FFFBEB; color:#D97706;"><i data-lucide="clock"></i></span>
          </div>
          <div class="kpi-value">${awaitingAck.length}</div>
          <div class="kpi-sub">Read-back confirmation pending</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top">
            <span class="kpi-title">Acknowledged &amp; Closed</span>
            <span class="kpi-icon-wrap" style="background:#ECFDF5; color:#059669;"><i data-lucide="check-circle-2"></i></span>
          </div>
          <div class="kpi-value">${resolvedCriticals.length}</div>
          <div class="kpi-sub">Documented with verbatim read-back</div>
        </div>
      </div>
    `;

    const activeRowsHtml = activeCriticals.length > 0 ? activeCriticals.map(c => {
      const isPending = c.status === "Pending Notification";
      const statusBadge = isPending
        ? `<span class="badge-critical-high"><i data-lucide="alert-triangle" style="width:12px;height:12px;"></i> Pending Notification</span>`
        : `<span class="badge-abnormal"><i data-lucide="clock" style="width:12px;height:12px;"></i> Notified &middot; Awaiting Ack</span>`;

      const isExpanded = !!this._expandedCriticalIds[c.id];
      const historyItems = (c.history || []).map(h => `
        <div class="timeline-item" style="padding-bottom:10px;">
          <div class="timeline-dot danger"></div>
          <div class="timeline-content">
            <div class="timeline-title">${this._esc(h.note)}</div>
            <div class="timeline-time">${this._esc(h.time)}</div>
          </div>
        </div>
      `).join("");

      return `
        <tr class="critical-row-highlight">
          <td style="white-space:nowrap;">
            <div class="patient-meta-name">
              <a href="javascript:void(0)" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(c.patientId)}' })" style="color:#171717; text-decoration:underline;">
                ${this._esc(c.patientName)}
              </a>
            </div>
            <div class="patient-meta-sub mono-code">${this._esc(c.id)}</div>
            <div class="patient-meta-sub mono-code">${this._esc(c.orderId)}</div>
          </td>
          <td>
            <div style="font-weight:700; color:#171717; margin-bottom:4px;">${this._esc(c.analyte)}</div>
            <span class="badge-critical-high"><i data-lucide="flame" style="width:11px;height:11px;"></i> ${this._esc(c.value)}</span>
            <div class="mono-code" style="color:#991B1B; font-size:10.5px; margin-top:4px;">Limit: ${this._esc(c.threshold)}</div>
          </td>
          <td>
            <div style="font-weight:600; color:#171717;">${this._esc(c.orderingDoctor)}</div>
            <div class="patient-meta-sub">${this._esc(c.assignedDepartment)}</div>
          </td>
          <td>
            <div style="font-size:11.5px; font-weight:500;">Flagged: <span class="mono-code">${this._esc(c.flaggedAt)}</span></div>
            <div class="patient-meta-sub" style="margin-top:3px; line-height:1.35;">
              ${c.notifiedAt
                ? `Notified: <span class="mono-code">${this._esc(c.notifiedAt)}</span><br>${this._esc(c.notifiedVia)}`
                : `<span style="color:#DC2626; font-weight:600;">Not yet notified</span>`}
            </div>
          </td>
          <td style="white-space:nowrap;">${statusBadge}</td>
          <td style="text-align:right; white-space:nowrap;">
            <div style="display:inline-flex; gap:5px; align-items:center; flex-wrap:nowrap; justify-content:flex-end;">
              <button class="btn ${isPending ? 'btn-critical' : 'btn-secondary'} btn-sm" onclick="SafetyClinicalModule.openNotifyDoctorModal('${this._esc(c.id)}')">
                <i data-lucide="phone-call"></i> ${isPending ? 'Notify' : 'Re-Notify'}
              </button>
              <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openAcknowledgeCriticalModal('${this._esc(c.id)}')">
                <i data-lucide="clipboard-check"></i> Ack
              </button>
              <button class="btn btn-secondary btn-sm" style="padding:0 7px;" title="Toggle inline timeline" onclick="SafetyClinicalModule.toggleCriticalTimeline('${this._esc(c.id)}')">
                <i data-lucide="${isExpanded ? 'chevron-up' : 'history'}"></i>
              </button>
            </div>
          </td>
        </tr>
        ${isExpanded ? `
          <tr style="background:#FFFDFD;">
            <td colspan="6" style="padding:14px 20px; border-bottom:1px solid #FECACA;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                <strong style="font-size:12px; color:#991B1B; text-transform:uppercase; letter-spacing:0.04em;">Critical Escalation Timeline &mdash; ${this._esc(c.id)}</strong>
                <button class="btn-link" style="font-size:11.5px;" onclick="SafetyClinicalModule.openCriticalHistoryModal('${this._esc(c.id)}')">Open Full Audit Modal</button>
              </div>
              <div class="timeline">${historyItems || '<div class="secondary-info">No timeline events recorded.</div>'}</div>
            </td>
          </tr>
        ` : ""}
      `;
    }).join("") : `
      <tr>
        <td colspan="6">
          <div class="empty-state" style="padding:28px;">
            <i data-lucide="check-circle-2" style="color:#059669;"></i>
            <h5>No Active Unacknowledged Critical Values</h5>
            <p>All flagged panic values for this facility have been escalated and acknowledged with clinician read-back.</p>
          </div>
        </td>
      </tr>
    `;

    const resolvedRowsHtml = resolvedCriticals.length > 0 ? resolvedCriticals.map(c => `
      <tr>
        <td>
          <div class="patient-meta-name">${this._esc(c.patientName)}</div>
          <div class="patient-meta-sub mono-code">${this._esc(c.id)} &bull; ${this._esc(c.orderId)}</div>
        </td>
        <td>
          <div style="font-weight:600;">${this._esc(c.analyte)}</div>
          <span class="mono-code" style="color:#991B1B; font-weight:700;">${this._esc(c.value)}</span>
          <span class="secondary-info">(${this._esc(c.threshold)})</span>
        </td>
        <td>
          <div style="font-weight:500;">${this._esc(c.orderingDoctor)}</div>
          <div class="patient-meta-sub">${this._esc(c.assignedDepartment)}</div>
        </td>
        <td>
          <div class="mono-code" style="font-size:11.5px;">Flagged: ${this._esc(c.flaggedAt)}</div>
          <div class="mono-code" style="font-size:11.5px; color:var(--text-secondary);">Notified: ${this._esc(c.notifiedAt || "—")} (${this._esc(c.notifiedVia || "—")})</div>
        </td>
        <td>
          <span class="status-badge-resolved" style="display:inline-flex; align-items:center; gap:4px; font-size:11px;">
            <i data-lucide="check-circle" style="width:12px;height:12px;"></i> Acknowledged
          </span>
          <div class="patient-meta-sub" style="margin-top:3px;">By ${this._esc(c.acknowledgedBy)} &bull; <span class="mono-code">${this._esc(c.acknowledgedAt)}</span></div>
        </td>
        <td style="max-width:260px;">
          <div style="font-size:12px; color:#262626; line-height:1.4;">${this._esc(c.readBackNotes || "Read-back recorded.")}</div>
        </td>
        <td style="text-align:right;">
          <button class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.openCriticalHistoryModal('${this._esc(c.id)}')">
            <i data-lucide="history"></i> Timeline
          </button>
        </td>
      </tr>
    `).join("") : `
      <tr>
        <td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No resolved critical results recorded yet for this facility.</td>
      </tr>
    `;

    el.innerHTML = `
      ${bannerHtml}
      ${kpiHtml}

      <div class="portal-card" style="margin-bottom:20px; ${activeCriticals.length > 0 ? 'border-color:#FCA5A5;' : ''}">
        <div class="portal-card-header" style="${activeCriticals.length > 0 ? 'background:#FEF2F2; border-bottom-color:#FECACA;' : ''}">
          <div class="portal-card-title" style="${activeCriticals.length > 0 ? 'color:#991B1B;' : ''}">
            <i data-lucide="siren" style="${activeCriticals.length > 0 ? 'color:#DC2626;' : ''}"></i>
            <span>Active Critical Results Queue (${activeCriticals.length})</span>
          </div>
          <div class="portal-card-actions">
            <span class="secondary-info" style="color:#7F1D1D;">CAP / CLIA Policy: Direct Read-Back Required</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient &amp; Order</th>
                  <th>Analyte &amp; Panic Value</th>
                  <th>Ordering Doctor &amp; Dept</th>
                  <th>Flagged / Notified</th>
                  <th>Ack Status</th>
                  <th style="text-align:right;">Mandatory Actions</th>
                </tr>
              </thead>
              <tbody>${activeRowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="history"></i>
            <span>Critical Result History &amp; Verified Read-Back Log (${resolvedCriticals.length})</span>
          </div>
          <div class="portal-card-actions">
            <span class="secondary-info">Immutable audit-linked resolution records</span>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient &amp; Order</th>
                  <th>Analyte &amp; Value</th>
                  <th>Doctor &amp; Dept</th>
                  <th>Flagged &amp; Notified</th>
                  <th>Acknowledgment</th>
                  <th>Read-Back Confirmation Notes</th>
                  <th style="text-align:right;">Audit</th>
                </tr>
              </thead>
              <tbody>${resolvedRowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  toggleCriticalTimeline(critId) {
    this._expandedCriticalIds[critId] = !this._expandedCriticalIds[critId];
    Navigation.refresh();
  },

  openMarkCriticalModal() {
    const orders = DataStore.getOrders().filter(o => !["Rejected", "Cancelled"].includes(o.status));
    const orderOptions = orders.map(o =>
      `<option value="${this._esc(o.id)}">${this._esc(o.id)} — ${this._esc(o.patientName)} (${this._esc(o.testName)})</option>`
    ).join("");

    App.openModal(
      "Mark Critical Result (Panic Value Escalation)",
      `
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-left:4px solid #DC2626; padding:10px 12px; border-radius:6px; margin-bottom:14px; font-size:12px; color:#991B1B;">
          <strong>CRITICAL SAFETY TRIGGER:</strong> Flagging a critical value immediately enters the active Critical Queue, triggers acoustic alert, creates a Clinical Safety Alert, and requires verified clinician read-back before clearance.
        </div>
        <form id="markCriticalForm" onsubmit="SafetyClinicalModule.submitMarkCritical(event)">
          <div class="form-group">
            <label for="mcOrderId">Active Laboratory Order</label>
            <select id="mcOrderId" class="form-control" onchange="SafetyClinicalModule._syncMarkCriticalOrder()" required>
              ${orderOptions || '<option value="">No active orders available</option>'}
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="mcAnalyte">Analyte / Parameter</label>
              <input type="text" id="mcAnalyte" class="form-control" list="mcAnalyteSuggestions" onchange="SafetyClinicalModule._syncMarkCriticalAnalyte()" placeholder="e.g., Serum Potassium (K+)" required>
              <datalist id="mcAnalyteSuggestions"></datalist>
            </div>
            <div class="form-group">
              <label for="mcValue">Panic Result Value (with units)</label>
              <input type="text" id="mcValue" class="form-control mono-code" placeholder="e.g., 6.8 mmol/L" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label for="mcThreshold">Critical / Panic Threshold</label>
              <input type="text" id="mcThreshold" class="form-control" placeholder="e.g., > 6.2 mmol/L (Panic High)" required>
            </div>
            <div class="form-group">
              <label for="mcDepartment">Assigned Clinical Department / Ward</label>
              <input type="text" id="mcDepartment" class="form-control" placeholder="e.g., Internal Medicine · Ward 2" required>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="mcNote">Analytical Verification / Pre-Escalation Note</label>
            <textarea id="mcNote" class="form-control" rows="2" placeholder="e.g., Repeat run confirmed on secondary aliquot; hemolysis index = 0." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="document.getElementById('markCriticalForm').requestSubmit()">
          <i data-lucide="siren"></i> Flag Critical &amp; Trigger Alert
        </button>
      `
    );
    this._syncMarkCriticalOrder();
  },

  _syncMarkCriticalOrder() {
    const orderId = document.getElementById("mcOrderId")?.value;
    if (!orderId) return;
    const order = DataStore.getOrders().find(o => o.id === orderId);
    if (!order) return;
    const patient = DataStore.getPatientById(order.patientId);
    const doctor = this._findDoctorByName(order.doctorName);
    const cat = (DataStore.get().testCatalogue || []).find(t => t.id === order.testId);

    const deptEl = document.getElementById("mcDepartment");
    if (deptEl) {
      const dept = doctor ? doctor.department : "Clinical Care";
      const loc = patient ? patient.visitType : "";
      deptEl.value = loc ? `${dept} · ${loc}` : dept;
    }

    const listEl = document.getElementById("mcAnalyteSuggestions");
    const analyteEl = document.getElementById("mcAnalyte");
    const threshEl = document.getElementById("mcThreshold");
    if (cat && cat.analytes && cat.analytes.length > 0) {
      if (listEl) {
        listEl.innerHTML = cat.analytes.map(a => `<option value="${this._esc(a.name)}"></option>`).join("");
      }
      const first = cat.analytes[0];
      if (analyteEl) analyteEl.value = first.name;
      if (threshEl) {
        threshEl.value = `> ${first.critHigh} ${first.unit} (Panic High)`;
      }
    }
  },

  _syncMarkCriticalAnalyte() {
    const orderId = document.getElementById("mcOrderId")?.value;
    const analyteName = (document.getElementById("mcAnalyte")?.value || "").trim();
    const threshEl = document.getElementById("mcThreshold");
    if (!orderId || !analyteName || !threshEl) return;
    const order = DataStore.getOrders().find(o => o.id === orderId);
    const cat = order && (DataStore.get().testCatalogue || []).find(t => t.id === order.testId);
    const match = cat && (cat.analytes || []).find(a => a.name === analyteName);
    if (match) {
      threshEl.value = `> ${match.critHigh} ${match.unit} (Panic High)`;
    }
  },

  submitMarkCritical(e) {
    e.preventDefault();
    const orderId = document.getElementById("mcOrderId")?.value;
    const analyte = (document.getElementById("mcAnalyte")?.value || "").trim();
    const value = (document.getElementById("mcValue")?.value || "").trim();
    const threshold = (document.getElementById("mcThreshold")?.value || "").trim();
    const department = (document.getElementById("mcDepartment")?.value || "").trim();
    const note = (document.getElementById("mcNote")?.value || "").trim();

    if (!orderId || !analyte || !value || !threshold) {
      App.showToast("Missing Fields", "Please complete all critical result fields.", "warning");
      return;
    }

    const data = DataStore.get();
    const order = (data.labOrders || []).find(o => o.id === orderId);
    if (!order) return;
    const patient = DataStore.getPatientById(order.patientId);
    const user = this._currentUser();
    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    const critId = `CRIT-${500 + (data.criticalResults || []).length + 1}`;

    const newCrit = {
      id: critId,
      facility: DataStore.getActiveFacility(),
      orderId: order.id,
      resultId: order.resultId || `RES-MANUAL-${Date.now().toString().slice(-4)}`,
      patientId: order.patientId,
      patientName: order.patientName,
      analyte,
      value,
      threshold,
      orderingDoctor: order.doctorName,
      assignedDepartment: department || "Clinical Ward",
      flaggedAt: tsShort,
      status: "Pending Notification",
      notifiedAt: "",
      notifiedVia: "",
      acknowledgedBy: "",
      acknowledgedAt: "",
      readBackNotes: "",
      history: [
        { time: tsShort, note: `Flagged CRITICAL by ${user.name}: ${analyte} = ${value} (${note || "Panic threshold breached"})` }
      ]
    };

    data.criticalResults.unshift(newCrit);

    // Also enqueue in LAB-P1-027 Clinical Alerts Queue
    const alertId = `ALT-${900 + (data.clinicalAlerts || []).length + 1}`;
    data.clinicalAlerts.unshift({
      id: alertId,
      facility: DataStore.getActiveFacility(),
      severity: "CRITICAL",
      title: `Panic ${analyte} (${value}) — Immediate Clinical Escalation Required`,
      patientId: order.patientId,
      patientName: order.patientName,
      orderId: order.id,
      custodian: (patient && patient.carePlanCustodian) || `${order.doctorName} / Care Desk`,
      custodianNotified: false,
      createdAt: tsShort,
      acknowledged: false,
      acknowledgedBy: "",
      acknowledgedAt: "",
      actionTaken: ""
    });

    // Add central critical notification
    data.notifications.unshift({
      id: `NTF-${Date.now().toString().slice(-4)}`,
      facility: DataStore.getActiveFacility(),
      category: "Critical Result",
      priority: "Critical",
      patientId: order.patientId,
      title: `CRITICAL ${analyte} ${value} — ${order.patientName}`,
      desc: `Flagged on ${order.id} by ${user.name}. Immediate doctor notification & read-back required.`,
      time: DataStore.nowTimeShort(),
      unread: true,
      consentCategory: null,
      route: "critical-alerts/critical"
    });

    DataStore.save();
    DataStore.logAudit("Critical Results", "Critical Value Flagged", `Flagged ${critId} (${analyte} = ${value}) for ${order.patientName} (${order.id})`);
    App.playCriticalAlarm();
    App.closeModal();
    App.showToast("Critical Result Flagged", `${critId} (${analyte}: ${value}) added to Active Critical Queue & Alerts.`, "danger", 5500);
    Navigation.refresh();
  },

  openNotifyDoctorModal(critId) {
    const crit = (DataStore.get().criticalResults || []).find(c => c.id === critId);
    if (!crit) return;
    const doctor = this._findDoctorByName(crit.orderingDoctor);
    const patient = DataStore.getPatientById(crit.patientId);
    const defaultMsg = `CRITICAL LAB VALUE (${crit.id}): ${crit.patientName} (${patient ? patient.mrn : crit.patientId}) — ${crit.analyte} = ${crit.value} [Threshold: ${crit.threshold}] on order ${crit.orderId}. Please confirm immediate clinical receipt & read-back.`;

    App.openModal(
      `Notify Ordering Doctor & Assigned Department — ${crit.id}`,
      `
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-radius:6px; padding:12px 14px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <strong style="color:#991B1B; font-size:13px;">${this._esc(crit.patientName)} &bull; ${this._esc(crit.analyte)}</strong>
            <span class="badge-critical-high">${this._esc(crit.value)}</span>
          </div>
          <div style="font-size:12px; color:#7F1D1D;">
            Threshold: <strong>${this._esc(crit.threshold)}</strong> &bull; Order: <span class="mono-code">${this._esc(crit.orderId)}</span><br>
            Doctor: <strong>${this._esc(crit.orderingDoctor)}</strong>${doctor ? ` (${this._esc(doctor.phone)} &bull; Pager ${this._esc(doctor.pager)})` : ""} &bull; Dept: <strong>${this._esc(crit.assignedDepartment)}</strong>
          </div>
        </div>
        <form id="notifyDoctorForm" onsubmit="SafetyClinicalModule.submitNotifyDoctor(event, '${this._esc(crit.id)}')">
          <div class="form-row">
            <div class="form-group">
              <label for="ndMethod">Escalation / Notification Method</label>
              <select id="ndMethod" class="form-control" required>
                <option value="Direct Phone Read-Back">Direct Phone Read-Back</option>
                <option value="STAT Pager">STAT Pager${doctor ? ` (${this._esc(doctor.pager)})` : ""}</option>
                <option value="Rapid Response">Rapid Response Team Activation</option>
              </select>
            </div>
            <div class="form-group">
              <label for="ndRecipient">Clinician / Department Notified</label>
              <input type="text" id="ndRecipient" class="form-control" value="${this._esc(crit.orderingDoctor)} (${this._esc(crit.assignedDepartment)})" required>
            </div>
          </div>
          <div class="form-group">
            <label for="ndMessage">Escalation Message (Logged to Doctor Chat &amp; Audit Trail)</label>
            <textarea id="ndMessage" class="form-control" rows="3" required>${this._esc(defaultMsg)}</textarea>
          </div>
          <label class="checkbox-label" style="margin-top:4px;">
            <input type="checkbox" id="ndAlsoNotifyCustodian" checked>
            <span>Also notify Care Plan Custodian (${this._esc((patient && patient.carePlanCustodian) || "Assigned Care Desk")})</span>
          </label>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="document.getElementById('notifyDoctorForm').requestSubmit()">
          <i data-lucide="send"></i> Dispatch Escalation &amp; Record Time
        </button>
      `
    );
  },

  submitNotifyDoctor(e, critId) {
    e.preventDefault();
    const data = DataStore.get();
    const crit = (data.criticalResults || []).find(c => c.id === critId);
    if (!crit) return;

    const method = document.getElementById("ndMethod")?.value || "Direct Phone Read-Back";
    const recipient = (document.getElementById("ndRecipient")?.value || crit.orderingDoctor).trim();
    const message = (document.getElementById("ndMessage")?.value || "").trim();
    const alsoCustodian = !!document.getElementById("ndAlsoNotifyCustodian")?.checked;

    const user = this._currentUser();
    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    const timeOnly = DataStore.nowTimeShort();

    crit.notifiedAt = tsShort;
    crit.notifiedVia = `${method} → ${recipient}`;
    if (crit.status !== "Acknowledged") {
      crit.status = "Notified · Awaiting Ack";
    }
    crit.history = crit.history || [];
    crit.history.push({
      time: tsShort,
      note: `Escalation dispatched via ${method} to ${recipient} by ${user.name}`
    });

    // Dispatch message to Ordering Doctor's chat thread
    data.doctorThreads = data.doctorThreads || [];
    let thread = data.doctorThreads.find(t => t.doctorName === crit.orderingDoctor || t.orderId === crit.orderId);
    if (!thread) {
      const doc = this._findDoctorByName(crit.orderingDoctor);
      thread = {
        id: `THR-DOC-${Date.now().toString().slice(-3)}`,
        doctorId: doc ? doc.id : "DOC-EXT",
        doctorName: crit.orderingDoctor,
        department: doc ? doc.department : crit.assignedDepartment,
        orderId: crit.orderId,
        unread: 0,
        messages: []
      };
      data.doctorThreads.unshift(thread);
    }
    thread.messages.push({
      sender: `${user.name}, ${user.credentials || user.roleShort}`,
      role: "Lab",
      time: timeOnly,
      text: `[${method}] ${message}`,
      outgoing: true
    });

    // Update linked clinical alert custodian status if checked
    if (alsoCustodian) {
      (data.clinicalAlerts || []).forEach(a => {
        if (a.orderId === crit.orderId && !a.custodianNotified) {
          a.custodianNotified = true;
          a.custodianNotifiedAt = tsShort;
        }
      });
    }

    DataStore.save();
    DataStore.logAudit(
      "Critical Results",
      "Doctor & Department Notified",
      `Notified ${recipient} via ${method} for ${crit.id} (${crit.analyte} = ${crit.value}) at ${tsShort}`
    );
    App.closeModal();
    App.showToast("Escalation Dispatched", `Recorded notification to ${crit.orderingDoctor} via ${method} and logged to Doctor Chat.`, "success");
    Navigation.refresh();
  },

  openAcknowledgeCriticalModal(critId) {
    const crit = (DataStore.get().criticalResults || []).find(c => c.id === critId);
    if (!crit) return;

    App.openModal(
      `Record Mandatory Read-Back Acknowledgment — ${crit.id}`,
      `
        <div style="background:#FFFBEB; border:1px solid #F59E0B; border-left:4px solid #D97706; padding:10px 12px; border-radius:6px; margin-bottom:14px; font-size:12px; color:#92400E;">
          <strong>MANDATORY VERBATIM READ-BACK POLICY:</strong> Critical results cannot be silently dismissed. Record the full name of the licensed clinician receiving the panic value and their verbatim read-back confirmation.
        </div>
        <div style="background:#F8F8F8; border:1px solid #E5E5E5; border-radius:6px; padding:10px 12px; margin-bottom:14px; font-size:12px;">
          <div><strong>Patient:</strong> ${this._esc(crit.patientName)} &bull; <strong>Order:</strong> <span class="mono-code">${this._esc(crit.orderId)}</span></div>
          <div style="margin-top:4px;"><strong>Panic Value:</strong> <span class="badge-critical-high">${this._esc(crit.analyte)}: ${this._esc(crit.value)}</span> <span class="secondary-info">(${this._esc(crit.threshold)})</span></div>
          <div style="margin-top:4px;"><strong>Notification Status:</strong> ${crit.notifiedAt ? `Notified at <span class="mono-code">${this._esc(crit.notifiedAt)}</span> (${this._esc(crit.notifiedVia)})` : `<span style="color:#DC2626; font-weight:600;">Not yet formally notified — recording direct read-back will also stamp notification time.</span>`}</div>
        </div>
        <form id="ackCriticalForm" onsubmit="SafetyClinicalModule.submitAcknowledgeCritical(event, '${this._esc(crit.id)}')">
          <div class="form-row">
            <div class="form-group">
              <label for="ackClinicianName">Acknowledging Clinician Name *</label>
              <input type="text" id="ackClinicianName" class="form-control" value="${this._esc(crit.orderingDoctor)}" placeholder="e.g., Dr. Vikram Joshi" required>
            </div>
            <div class="form-group">
              <label for="ackClinicianRole">Clinician Role / Unit</label>
              <input type="text" id="ackClinicianRole" class="form-control" value="${this._esc(crit.assignedDepartment)}" placeholder="e.g., ED Attending Physician">
            </div>
          </div>
          <div class="form-group">
            <label for="ackReadBackNotes">Mandatory Read-Back Confirmation Notes *</label>
            <textarea id="ackReadBackNotes" class="form-control" rows="3" placeholder="Document verbatim value read-back and immediate clinical action confirmed by clinician (min 10 chars)..." required></textarea>
          </div>
          <label class="checkbox-label">
            <input type="checkbox" id="ackConfirmCheckbox" required>
            <span><strong>I verify</strong> the clinician repeated back patient identifiers, analyte name, and exact panic value verbatim.</span>
          </label>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('ackCriticalForm').requestSubmit()">
          <i data-lucide="shield-check"></i> Confirm Read-Back &amp; Acknowledge
        </button>
      `
    );
  },

  submitAcknowledgeCritical(e, critId) {
    e.preventDefault();
    const clinician = (document.getElementById("ackClinicianName")?.value || "").trim();
    const role = (document.getElementById("ackClinicianRole")?.value || "").trim();
    const notes = (document.getElementById("ackReadBackNotes")?.value || "").trim();
    const confirmed = !!document.getElementById("ackConfirmCheckbox")?.checked;

    if (!clinician || notes.length < 10 || !confirmed) {
      App.showToast("Read-Back Required", "Provide acknowledging clinician name, verbatim read-back notes (at least 10 characters), and check verification.", "warning");
      return;
    }

    const data = DataStore.get();
    const crit = (data.criticalResults || []).find(c => c.id === critId);
    if (!crit) return;

    const user = this._currentUser();
    const tsShort = DataStore.nowTimestamp().slice(0, 16);

    if (!crit.notifiedAt) {
      crit.notifiedAt = tsShort;
      crit.notifiedVia = "Direct Phone Read-Back";
    }
    crit.acknowledgedBy = role ? `${clinician} (${role})` : clinician;
    crit.acknowledgedAt = tsShort;
    crit.readBackNotes = notes;
    crit.status = "Acknowledged";
    crit.history = crit.history || [];
    crit.history.push({
      time: tsShort,
      note: `Read-back acknowledged by ${crit.acknowledgedBy} (recorded by ${user.name}): "${notes}"`
    });

    DataStore.save();
    DataStore.logAudit(
      "Critical Results",
      "Critical Result Acknowledged",
      `${crit.id} (${crit.analyte} = ${crit.value}) read-back acknowledged by ${crit.acknowledgedBy} at ${tsShort}`
    );
    App.closeModal();
    App.showToast("Critical Result Acknowledged", `${crit.id} closed with verified clinician read-back documentation.`, "success");
    Navigation.refresh();
  },

  openCriticalHistoryModal(critId) {
    const crit = (DataStore.get().criticalResults || []).find(c => c.id === critId);
    if (!crit) return;

    const timelineHtml = (crit.history || []).map((h, idx) => `
      <div class="timeline-item">
        <div class="timeline-dot ${idx === (crit.history.length - 1) && crit.status === 'Acknowledged' ? 'success' : 'danger'}"></div>
        <div class="timeline-content">
          <div class="timeline-title">${this._esc(h.note)}</div>
          <div class="timeline-time mono-code">${this._esc(h.time)}</div>
        </div>
      </div>
    `).join("");

    App.openModal(
      `Critical Value Audit Timeline — ${crit.id}`,
      `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; background:#F8F8F8; border:1px solid #E5E5E5; border-radius:6px; padding:12px; margin-bottom:16px; font-size:12px;">
          <div><span class="secondary-info">Patient:</span><br><strong>${this._esc(crit.patientName)}</strong> (${this._esc(crit.patientId)})</div>
          <div><span class="secondary-info">Order / Result:</span><br><span class="mono-code">${this._esc(crit.orderId)} &bull; ${this._esc(crit.resultId)}</span></div>
          <div><span class="secondary-info">Analyte &amp; Panic Value:</span><br><strong style="color:#DC2626;">${this._esc(crit.analyte)}: ${this._esc(crit.value)}</strong></div>
          <div><span class="secondary-info">Threshold:</span><br><span class="mono-code">${this._esc(crit.threshold)}</span></div>
          <div><span class="secondary-info">Notified:</span><br>${crit.notifiedAt ? `${this._esc(crit.notifiedAt)} (${this._esc(crit.notifiedVia)})` : "Pending"}</div>
          <div><span class="secondary-info">Acknowledged:</span><br>${crit.acknowledgedAt ? `${this._esc(crit.acknowledgedBy)} @ ${this._esc(crit.acknowledgedAt)}` : "Awaiting Read-Back"}</div>
        </div>
        ${crit.readBackNotes ? `
          <div style="background:#ECFDF5; border:1px solid #A7F3D0; border-radius:6px; padding:10px 12px; margin-bottom:16px; font-size:12px; color:#065F46;">
            <strong>Documented Verbatim Read-Back:</strong><br>${this._esc(crit.readBackNotes)}
          </div>
        ` : ""}
        <h4 style="margin-bottom:12px;">Chronological Escalation History</h4>
        <div class="timeline">${timelineHtml || '<p class="secondary-info">No timeline entries.</p>'}</div>
      `,
      `<button class="btn btn-primary" onclick="App.closeModal()">Close</button>`
    );
  },

  /* --------------------------------------------------------------------------
     TAB 1B: LAB-P1-027 CLINICAL ALERTS QUEUE & CARE PLAN CUSTODIAN NOTIFICATIONS
     -------------------------------------------------------------------------- */
  _renderClinicalAlertsTab(el) {
    const allAlerts = DataStore.getClinicalAlerts();
    const activeAlerts = allAlerts.filter(a => !a.acknowledged);
    const closedAlerts = allAlerts.filter(a => a.acknowledged);
    const pendingCustodianCount = activeAlerts.filter(a => !a.custodianNotified).length;

    const bannerHtml = activeAlerts.length > 0 ? `
      <div class="lab-critical-banner" role="alert">
        <div class="lab-critical-banner-left">
          <div class="lab-critical-icon-wrap">
            <i data-lucide="bell-ring" style="width:20px;height:20px;"></i>
          </div>
          <div>
            <div class="lab-critical-title">
              DEDICATED CLINICAL SAFETY QUEUE: ${activeAlerts.length} ACTIVE CRITICAL ALERT${activeAlerts.length > 1 ? "S" : ""}
            </div>
            <div class="lab-critical-sub">
              Isolated from routine laboratory notifications. ${pendingCustodianCount} alert${pendingCustodianCount === 1 ? "" : "s"} still pending Care Plan Custodian escalation. Documented clinical action is required to clear.
            </div>
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-critical btn-sm" onclick="SafetyClinicalModule.openAcknowledgeAlertModal('${this._esc(activeAlerts[0].id)}')">
            <i data-lucide="clipboard-check"></i> Acknowledge Top Alert
          </button>
        </div>
      </div>
    ` : `
      <div class="portal-card" style="margin-bottom:18px; border-left:4px solid #059669; background:#ECFDF5;">
        <div class="portal-card-body" style="padding:12px 16px; display:flex; align-items:center; gap:10px; color:#065F46;">
          <i data-lucide="shield-check" style="width:20px;height:20px;"></i>
          <div>
            <div style="font-weight:700; font-size:13px;">Clinical Safety Queue Clear</div>
            <div style="font-size:12px;">All critical clinical alerts have documented clinical action and Care Plan Custodian handoff.</div>
          </div>
        </div>
      </div>
    `;

    const activeCardsHtml = activeAlerts.length > 0 ? activeAlerts.map(a => `
      <div class="critical-alert-card severity-critical" style="border:1.5px solid #FCA5A5 !important; border-left:6px solid #DC2626 !important; background:#FFF8F8 !important;">
        <div class="critical-alert-main">
          <div class="lab-critical-icon-wrap" style="border-radius:50%; width:38px; height:38px;">
            <i data-lucide="siren" style="width:18px;height:18px;"></i>
          </div>
          <div class="critical-alert-body-content">
            <div class="critical-alert-headline">
              <span class="badge-critical-high">${this._esc(a.severity || "CRITICAL")}</span>
              <span class="critical-alert-name" style="color:#991B1B;">${this._esc(a.title)}</span>
            </div>
            <div class="critical-alert-desc-text" style="color:#450A0A;">
              Patient: <a href="javascript:void(0)" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(a.patientId)}' })" style="font-weight:700; color:#7F1D1D; text-decoration:underline;">${this._esc(a.patientName)}</a>
              &bull; Order: <span class="mono-code">${this._esc(a.orderId)}</span>
              &bull; Alert ID: <span class="mono-code">${this._esc(a.id)}</span>
            </div>
            <div class="critical-alert-timestamp" style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; margin-top:4px; color:#7F1D1D;">
              <span><i data-lucide="clock" style="width:12px;height:12px; vertical-align:-2px;"></i> Raised: <strong class="mono-code">${this._esc(a.createdAt)}</strong></span>
              <span>&bull;</span>
              <span>Care Plan Custodian: <strong>${this._esc(a.custodian)}</strong></span>
              ${a.custodianNotified
                ? `<span class="badge-rpm-clinical" style="padding:2px 8px; font-size:10px;"><i data-lucide="check" style="width:11px;height:11px;"></i> Custodian Notified${a.custodianNotifiedAt ? ` (${this._esc(a.custodianNotifiedAt)})` : ""}</span>`
                : `<span class="badge-abnormal" style="padding:2px 8px; font-size:10px;"><i data-lucide="alert-circle" style="width:11px;height:11px;"></i> Custodian Not Yet Notified</span>`}
            </div>
          </div>
        </div>
        <div class="alert-actions" style="flex-wrap:wrap;">
          <button class="btn ${a.custodianNotified ? 'btn-secondary' : 'btn-primary'} btn-sm" onclick="SafetyClinicalModule.notifyCarePlanCustodian('${this._esc(a.id)}')">
            <i data-lucide="user-check"></i> ${a.custodianNotified ? 'Re-Notify Custodian' : 'Notify Care Plan Custodian'}
          </button>
          <button class="btn btn-critical btn-sm" onclick="SafetyClinicalModule.openAcknowledgeAlertModal('${this._esc(a.id)}')">
            <i data-lucide="clipboard-check"></i> Acknowledge Critical Alert
          </button>
        </div>
      </div>
    `).join("") : `
      <div class="empty-state" style="padding:32px;">
        <i data-lucide="shield-check" style="color:#059669;"></i>
        <h5>Zero Unacknowledged Critical Alerts</h5>
        <p>Routine operational notifications remain separated under Communications &rarr; Notifications.</p>
      </div>
    `;

    // Care Plan Custodian Notifications Matrix
    const custodianRows = allAlerts.map(a => {
      const patient = DataStore.getPatientById(a.patientId);
      const program = (patient && patient.careProgram) || "General Care Pathway";
      return `
        <tr>
          <td>
            <div class="patient-meta-name">${this._esc(a.custodian)}</div>
            <div class="patient-meta-sub">${this._esc(program)}</div>
          </td>
          <td>
            <div style="font-weight:600;">${this._esc(a.patientName)}</div>
            <div class="patient-meta-sub mono-code">${this._esc(a.orderId)} &bull; ${this._esc(a.id)}</div>
          </td>
          <td>
            ${a.custodianNotified
              ? `<span class="badge-rpm-clinical"><i data-lucide="check-circle" style="width:12px;height:12px;"></i> Notified${a.custodianNotifiedAt ? ` &bull; ${this._esc(a.custodianNotifiedAt)}` : ""}</span>`
              : `<span class="badge-critical-high"><i data-lucide="alert-triangle" style="width:11px;height:11px;"></i> Action Needed</span>`}
          </td>
          <td style="text-align:right;">
            <button class="btn ${a.custodianNotified ? 'btn-secondary' : 'btn-critical'} btn-sm" onclick="SafetyClinicalModule.notifyCarePlanCustodian('${this._esc(a.id)}')">
              <i data-lucide="send"></i> ${a.custodianNotified ? 'Send Update' : 'Notify Custodian'}
            </button>
          </td>
        </tr>
      `;
    }).join("");

    const closedRows = closedAlerts.map(a => `
      <tr>
        <td class="mono-code">${this._esc(a.id)}</td>
        <td>
          <div style="font-weight:600;">${this._esc(a.title)}</div>
          <div class="patient-meta-sub">${this._esc(a.patientName)} &bull; ${this._esc(a.orderId)}</div>
        </td>
        <td>${this._esc(a.acknowledgedBy)}<div class="patient-meta-sub mono-code">${this._esc(a.acknowledgedAt)}</div></td>
        <td>${this._esc(a.actionTaken)}</td>
      </tr>
    `).join("");

    el.innerHTML = `
      ${bannerHtml}

      <div class="portal-card" style="margin-bottom:20px; border-color:#FCA5A5;">
        <div class="portal-card-header" style="background:#FEF2F2; border-bottom-color:#FECACA;">
          <div class="portal-card-title" style="color:#991B1B;">
            <i data-lucide="siren" style="color:#DC2626;"></i>
            <span>Critical Alert Queue (${activeAlerts.length} Active)</span>
          </div>
          <div class="portal-card-actions">
            <span class="badge-stat">SEPARATE FROM ROUTINE NOTIFICATIONS</span>
          </div>
        </div>
        <div class="portal-card-body">
          ${activeCardsHtml}
        </div>
      </div>

      <div class="lab-split-2">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="shield-check"></i>
              <span>Care Plan Custodian Notifications</span>
            </div>
            <span class="secondary-info">Direct clinical handoff tracking</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Care Plan Custodian</th>
                    <th>Patient &amp; Alert</th>
                    <th>Notification Status</th>
                    <th style="text-align:right;">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${custodianRows || '<tr><td colspan="4" style="text-align:center; padding:20px; color:var(--text-muted);">No custodian escalations queued.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="check-square"></i>
              <span>Acknowledged Clinical Alerts (${closedAlerts.length})</span>
            </div>
            <span class="secondary-info">Documented clinical actions</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Alert &amp; Patient</th>
                    <th>Cleared By</th>
                    <th>Documented Clinical Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${closedRows || '<tr><td colspan="4" style="text-align:center; padding:24px; color:var(--text-muted);">No cleared alerts in archive yet.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  notifyCarePlanCustodian(alertId) {
    const data = DataStore.get();
    const alert = (data.clinicalAlerts || []).find(a => a.id === alertId);
    if (!alert) return;

    const user = this._currentUser();
    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    alert.custodianNotified = true;
    alert.custodianNotifiedAt = tsShort;

    data.notifications.unshift({
      id: `NTF-${Date.now().toString().slice(-4)}`,
      facility: DataStore.getActiveFacility(),
      category: "Escalation Alert",
      priority: "Critical",
      patientId: alert.patientId,
      title: `Care Plan Custodian Notified — ${alert.patientName}`,
      desc: `${alert.custodian} notified by ${user.name} regarding ${alert.id} (${alert.orderId}).`,
      time: DataStore.nowTimeShort(),
      unread: false,
      consentCategory: null,
      route: "critical-alerts/alerts"
    });

    DataStore.save();
    DataStore.logAudit(
      "Critical Alerts",
      "Care Plan Custodian Notified",
      `Notified Care Plan Custodian (${alert.custodian}) for critical alert ${alert.id} (${alert.patientName}, ${alert.orderId})`
    );
    App.showToast("Custodian Notified", `Escalation dispatched to ${alert.custodian} at ${tsShort}.`, "success");
    Navigation.refresh();
  },

  openAcknowledgeAlertModal(alertId) {
    const alert = (DataStore.get().clinicalAlerts || []).find(a => a.id === alertId);
    if (!alert) return;
    const user = this._currentUser();

    App.openModal(
      `Acknowledge Critical Clinical Alert — ${alert.id}`,
      `
        <div style="background:#FEF2F2; border:1px solid #FCA5A5; border-left:4px solid #DC2626; padding:11px 13px; border-radius:6px; margin-bottom:14px;">
          <div style="font-weight:700; color:#991B1B; font-size:13px;">${this._esc(alert.title)}</div>
          <div style="font-size:12px; color:#7F1D1D; margin-top:3px;">
            Patient: <strong>${this._esc(alert.patientName)}</strong> &bull; Order: <span class="mono-code">${this._esc(alert.orderId)}</span> &bull; Custodian: <strong>${this._esc(alert.custodian)}</strong>
          </div>
        </div>
        <form id="ackAlertForm" onsubmit="SafetyClinicalModule.submitAcknowledgeAlert(event, '${this._esc(alert.id)}')">
          <div class="form-group">
            <label for="aaStaffName">Acknowledging Laboratory Staff / Pathologist *</label>
            <input type="text" id="aaStaffName" class="form-control" value="${this._esc(user.name)} (${this._esc(user.roleShort)})" required>
          </div>
          <div class="form-group">
            <label for="aaActionTaken">Documented Clinical Action Taken (Mandatory before clearing) *</label>
            <textarea id="aaActionTaken" class="form-control" rows="3" placeholder="e.g., Confirmed direct clinician read-back with ED attending, notified Care Plan Custodian, and verified repeat aliquot." required></textarea>
            <div class="hint">Minimum 10 characters required. Stored permanently in the SHA-256 immutable audit log.</div>
          </div>
          <label class="checkbox-label">
            <input type="checkbox" id="aaConfirm" required>
            <span>I confirm all urgent patient safety notifications for this alert are complete.</span>
          </label>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-critical" onclick="document.getElementById('ackAlertForm').requestSubmit()">
          <i data-lucide="check-circle"></i> Document Action &amp; Clear Alert
        </button>
      `
    );
  },

  submitAcknowledgeAlert(e, alertId) {
    e.preventDefault();
    const staffName = (document.getElementById("aaStaffName")?.value || "").trim();
    const actionTaken = (document.getElementById("aaActionTaken")?.value || "").trim();
    const confirmed = !!document.getElementById("aaConfirm")?.checked;

    if (!staffName || actionTaken.length < 10 || !confirmed) {
      App.showToast("Action Required", "Document clinical action (min 10 chars) and verify safety checkbox before clearing.", "warning");
      return;
    }

    const data = DataStore.get();
    const alert = (data.clinicalAlerts || []).find(a => a.id === alertId);
    if (!alert) return;

    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    alert.acknowledged = true;
    alert.acknowledgedBy = staffName;
    alert.acknowledgedAt = tsShort;
    alert.actionTaken = actionTaken;

    DataStore.save();
    DataStore.logAudit(
      "Critical Alerts",
      "Critical Alert Acknowledged & Cleared",
      `Cleared ${alert.id} for ${alert.patientName} (${alert.orderId}). Action: ${actionTaken}`
    );
    App.closeModal();
    App.showToast("Critical Alert Cleared", `${alert.id} moved to acknowledged archive with documented clinical action.`, "success");
    Navigation.refresh();
  },

  /* ==========================================================================
     2. PATIENTS, CARE PROGRAMS, RPM & CONSENT MODULE
        (LAB-P1-011, LAB-P1-024, LAB-P1-025, LAB-P1-026)
     ========================================================================== */
  renderPatientsCare(container, params = {}) {
    const validTabs = ["patients", "care-programs", "rpm", "consent"];
    const activeTab = validTabs.includes(params.tab) ? params.tab : "patients";

    const targetPid = params.id || params.patientId;
    if (targetPid) {
      this._selectedPatientId = targetPid;
      this._selectedRpmPatientId = targetPid;
    } else if (activeTab === "patients") {
      this._selectedPatientId = null;
    }
    if (activeTab === "care-programs" && params.status) {
      this._careStatusFilter = params.status;
    }

    const patients = DataStore.getPatients();
    if (this._selectedPatientId && !patients.some(p => p.id === this._selectedPatientId)) {
      this._selectedPatientId = null;
    }
    if (!this._selectedRpmPatientId || !patients.some(p => p.id === this._selectedRpmPatientId)) {
      this._selectedRpmPatientId = patients.length > 0 ? patients[0].id : null;
    }

    const fac = DataStore.getActiveFacility();
    const careLabCount = DataStore.getCareProgramLabs().length;

    const tabs = [
      { id: "patients", label: "Patient Info", icon: "user-check", badge: patients.length },
      { id: "care-programs", label: "Care Programs", icon: "heart-pulse", badge: careLabCount }
    ];

    container.innerHTML = `
      <div class="content-header" style="margin-bottom:16px;">
        <div class="content-title-group">
          <h1>Patient Context &amp; Care Programs</h1>
          <p>Consent-enforced read-only clinical records &amp; longitudinal care pathway tracking &bull; ${this._esc(fac)}</p>
        </div>
        <div class="content-header-meta">
          <button class="btn btn-secondary" onclick="SafetyClinicalModule.openConsentRequestModal('${this._esc(this._selectedPatientId || "")}')">
            <i data-lucide="lock-open"></i> Request Clinical Data Access
          </button>
        </div>
      </div>
      ${Navigation.renderTabs(tabs, activeTab, "patients-care")}
      <div id="patientsCareTabContent" class="fade-in"></div>
    `;

    const bodyEl = container.querySelector("#patientsCareTabContent");
    if (activeTab === "care-programs") {
      this._renderCareProgramsTab(bodyEl);
    } else if (activeTab === "consent") {
      this._renderConsentTab(bodyEl);
    } else {
      this._renderPatientInfoTab(bodyEl);
    }
    if (window.lucide) lucide.createIcons();
  },

  selectPatient(patientId) {
    this._selectedPatientId = patientId;
    Navigation.navigateTo("patients-care", { tab: "patients", id: patientId });
  },

  selectRpmPatient(patientId) {
    this._selectedRpmPatientId = patientId;
    const bodyEl = document.getElementById("patientsCareTabContent");
    if (bodyEl) {
      this._renderRpmTab(bodyEl);
      if (window.lucide) lucide.createIcons();
    } else {
      Navigation.refresh();
    }
  },

  /* --------------------------------------------------------------------------
     TAB 2A: LAB-P1-011 PATIENT INFORMATION (CONSENT PROTECTED — READ-ONLY)
     -------------------------------------------------------------------------- */
  _renderPatientInfoTab(el) {
    const patients = DataStore.getPatients();
    if (patients.length === 0) {
      el.innerHTML = `
        <div class="portal-card">
          <div class="empty-state">
            <i data-lucide="users"></i>
            <h5>No Patients Found</h5>
            <p>No active patients registered under ${this._esc(DataStore.getActiveFacility())}.</p>
          </div>
        </div>
      `;
      return;
    }

    // Step 1: Show Patient List first instead of auto-opening a patient chart directly
    if (!this._selectedPatientId) {
      const orders = DataStore.getOrders();
      el.innerHTML = `
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="users"></i>
              <span>Select a Patient (${patients.length})</span>
            </div>
            <span class="secondary-info">Choose a patient to view lab reports, clinical details &amp; next steps</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Patient &amp; MRN</th>
                    <th>Visit / Ward</th>
                    <th>Ordering Doctor</th>
                    <th>Ordered Reports / Tests</th>
                    <th>Consent</th>
                    <th class="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${patients.map(p => {
                    const pOrders = orders.filter(o => o.patientId === p.id);
                    const restrictedCount = this.CONSENT_CATEGORIES.filter(c => !DataStore.canViewConsent(p, c.key)).length;
                    return `
                      <tr style="cursor:pointer;" onclick="SafetyClinicalModule.selectPatient('${this._esc(p.id)}')">
                        <td>
                          <div style="font-weight:600; color:#171717;">${this._esc(p.name)}</div>
                          <div class="secondary-info mono-code">${this._esc(p.mrn)} &bull; ${p.age}y ${this._esc(p.gender)}</div>
                        </td>
                        <td>${this._esc(p.visitType)}</td>
                        <td>${this._esc(p.orderingDoctor)}</td>
                        <td>
                          <div style="font-weight:600;">${pOrders.length} Report${pOrders.length === 1 ? "" : "s"}</div>
                          <div class="secondary-info">${this._esc(pOrders.slice(0, 2).map(o => o.testName).join(", ") || "No active orders")}</div>
                        </td>
                        <td>
                          ${restrictedCount > 0
                            ? `<span class="consent-masked-chip"><i data-lucide="lock"></i> ${restrictedCount} Masked</span>`
                            : `<span class="badge-rpm-clinical"><i data-lucide="check" style="width:11px;height:11px;"></i> Full Access</span>`}
                        </td>
                        <td class="text-right" style="white-space:nowrap;">
                          <button type="button" class="btn btn-primary btn-sm" onclick="event.stopPropagation(); SafetyClinicalModule.selectPatient('${this._esc(p.id)}')">
                            View Reports &amp; Info &rarr;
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
      return;
    }

    const patient = patients.find(p => p.id === this._selectedPatientId) || patients[0];
    const restrictedCats = this.CONSENT_CATEGORIES.filter(c => !DataStore.canViewConsent(patient, c.key));
    const patientOrders = DataStore.getOrders().filter(o => o.patientId === patient.id);
    const doctor = this._findDoctorByName(patient.orderingDoctor);

    // Back-to-list bar + active patient pill
    const activeInitials = (patient.name || "PT").split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase();
    const activeRestrictedCount = restrictedCats.length;
    const selectorCards = `
      <button type="button" class="btn btn-secondary btn-sm" style="height:44px; padding:0 14px;" onclick="Navigation.navigateTo('patients-care', { tab: 'patients' })">
        <i data-lucide="arrow-left"></i> Back to Patient List
      </button>
      <div style="text-align:left; padding:12px 14px; border-radius:8px; background:#171717; color:#FFFFFF; border:1.5px solid #171717; display:flex; align-items:center; justify-content:space-between; gap:10px;">
        <div style="display:flex; align-items:center; gap:10px; min-width:0;">
          <div style="width:34px; height:34px; border-radius:50%; background:#333333; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:12px; flex-shrink:0;">
            ${this._esc(activeInitials)}
          </div>
          <div style="min-width:0;">
            <div style="font-weight:600; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this._esc(patient.name)}</div>
            <div class="mono-code" style="font-size:10.5px; color:#BDBDBD;">${this._esc(patient.mrn)} &bull; ${this._esc(patient.age)}y ${this._esc(patient.gender)}</div>
          </div>
        </div>
        ${activeRestrictedCount > 0 ? `
          <span title="${activeRestrictedCount} consent-restricted categories" style="display:inline-flex; align-items:center; gap:4px; padding:2px 7px; border-radius:999px; font-size:10px; font-weight:600; background:#374151; color:#FDE68A; border:1px solid #4B5563; flex-shrink:0;">
            <i data-lucide="lock" style="width:10px;height:10px;"></i> ${activeRestrictedCount}
          </span>
        ` : `
          <span title="Full clinical consent granted" style="display:inline-flex; align-items:center; gap:3px; padding:2px 7px; border-radius:999px; font-size:10px; font-weight:600; background:#064E3B; color:#A7F3D0; border:1px solid #065F46; flex-shrink:0;">
            <i data-lucide="check" style="width:10px;height:10px;"></i> Full
          </span>
        `}
      </div>
    `;

    // Consent Restricted Data Indicator Banner
    const restrictedBannerHtml = restrictedCats.length > 0 ? `
      <div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-left:5px solid #D97706; border-radius:8px; padding:12px 16px; margin-bottom:18px; display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap;">
        <div style="display:flex; align-items:center; gap:12px;">
          <div style="width:34px; height:34px; border-radius:8px; background:#D97706; color:#FFFFFF; display:flex; align-items:center; justify-content:center; flex-shrink:0;">
            <i data-lucide="shield-alert" style="width:18px;height:18px;"></i>
          </div>
          <div>
            <div style="font-size:13px; font-weight:700; color:#92400E;">
              CONSENT RESTRICTED DATA INDICATOR &mdash; ${restrictedCats.length} Categor${restrictedCats.length > 1 ? "ies" : "y"} Masked for ${this._esc(patient.name)}
            </div>
            <div style="font-size:12px; color:#78350F; margin-top:2px;">
              Restricted: <strong>${this._esc(restrictedCats.map(c => c.label).join(", "))}</strong>. Fields are masked per active patient consent preferences (updated ${this._esc(patient.consentUpdatedAt || "recently")}).
            </div>
          </div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openConsentRequestModal('${this._esc(patient.id)}', '${this._esc(restrictedCats[0].key)}')">
            <i data-lucide="lock-open"></i> Request Additional Access
          </button>
          <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('patients-care', { tab: 'consent' })">
            <i data-lucide="shield-check"></i> Consent Matrix
          </button>
        </div>
      </div>
    ` : "";

    // Allowed HTML blocks wrapped strictly in DataStore.renderConsentField
    const diagnosisAllowedHtml = `
      <div style="font-size:13px; font-weight:600; color:#171717; line-height:1.5;">
        ${this._esc(patient.diagnosis || "No active diagnosis recorded.")}
      </div>
    `;

    const allergiesAllowedHtml = (patient.allergies && patient.allergies.length > 0)
      ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">
          ${patient.allergies.map(al => {
            const none = String(al).toLowerCase().includes("none");
            return none
              ? `<span class="badge-routine">${this._esc(al)}</span>`
              : `<span class="badge-stat" style="font-size:11px; text-transform:none;"><i data-lucide="alert-triangle" style="width:11px;height:11px;"></i> ${this._esc(al)}</span>`;
          }).join("")}
        </div>`
      : `<span class="secondary-info">No known allergies recorded.</span>`;

    const prevLabsAllowedHtml = (patient.previousLabs && patient.previousLabs.length > 0)
      ? `<div class="table-responsive">
          <table class="portal-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Laboratory Test</th>
                <th>Result Value</th>
                <th>Reference Range</th>
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              ${patient.previousLabs.map(pl => {
                const isAbn = pl.flag && pl.flag !== "Normal";
                return `
                  <tr>
                    <td class="mono-code">${this._esc(pl.date)}</td>
                    <td style="font-weight:600;">${this._esc(pl.test)}</td>
                    <td class="mono-code" style="font-weight:700;">${this._esc(pl.value)}</td>
                    <td class="mono-code secondary-info">${this._esc(pl.ref)}</td>
                    <td>${isAbn ? `<span class="badge-abnormal">${this._esc(pl.flag)}</span>` : `<span class="badge-routine">Normal</span>`}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>`
      : `<div class="secondary-info">No prior laboratory results on file.</div>`;

    const rpmAllowedHtml = (patient.rpmData && patient.rpmData.length > 0)
      ? `<div style="display:flex; flex-direction:column; gap:10px;">
          ${patient.rpmData.map(r => `
            <div style="padding:10px 12px; border:1px solid #E5E5E5; border-radius:6px; background:#FAFAFA; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
              <div>
                <div style="font-weight:600; font-size:12.5px; color:#171717;">${this._esc(r.metric)}: <span class="mono-code" style="font-weight:700;">${this._esc(r.value)}</span></div>
                <div class="patient-meta-sub">${this._esc(r.device)} &bull; <span class="mono-code">${this._esc(r.date)}</span></div>
              </div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                ${this._getRpmSourceBadge(r.sourceType)}
                ${["Critical", "Alert"].includes(r.status) ? `<span class="badge-critical-high">${this._esc(r.status)}</span>` : ["High", "Elevated"].includes(r.status) ? `<span class="badge-abnormal">${this._esc(r.status)}</span>` : `<span class="badge-routine">${this._esc(r.status)}</span>`}
              </div>
            </div>
          `).join("")}
        </div>`
      : `<div class="secondary-info">No RPM telemetry streams linked for this patient.</div>`;

    const wearableAllowedHtml = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 12px; background:#FAFAFA; border:1px solid #E5E5E5; border-radius:6px;">
        <div style="font-size:12.5px; font-weight:500; color:#171717;">${this._esc(patient.wearableSummary || "No wearable stream active.")}</div>
        ${this._getRpmSourceBadge("device_home")}
      </div>
    `;

    const contactDisplay = DataStore.renderConsentField(
      patient,
      "contactNotifications",
      `<span class="mono-code">${this._esc(patient.phone)}</span> <span class="badge-rpm-clinical" style="padding:1px 7px; font-size:10px;">Outreach Permitted</span>`,
      "Direct Contact Notifications"
    );

    el.innerHTML = `
      <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(230px, 1fr)); gap:10px; margin-bottom:18px;">
        ${selectorCards}
      </div>

      ${restrictedBannerHtml}

      <div class="lab-split-2" style="margin-bottom:16px;">
        <!-- Patient Profile & Demographics (Read-Only) -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="user-check"></i>
              <span>Patient Profile &amp; Demographics</span>
            </div>
            <span class="badge-routine">READ-ONLY</span>
          </div>
          <div class="portal-card-body">
            <div style="display:flex; align-items:center; gap:14px; padding-bottom:14px; margin-bottom:14px; border-bottom:1px solid var(--border-subtle);">
              <div style="width:48px; height:48px; border-radius:50%; background:#171717; color:#FFFFFF; display:flex; align-items:center; justify-content:center; font-size:16px; font-weight:700; flex-shrink:0;">
                ${this._esc((patient.name || "PT").split(" ").map(x => x[0]).join("").slice(0, 2).toUpperCase())}
              </div>
              <div>
                <h3 style="margin-bottom:2px;">${this._esc(patient.name)}</h3>
                <div class="mono-code secondary-info">${this._esc(patient.id)} &bull; ${this._esc(patient.mrn)} &bull; Blood Group: <strong>${this._esc(patient.bloodGroup)}</strong></div>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px;">
              <div><div class="secondary-info">Date of Birth / Age</div><div class="font-semibold">${this._esc(patient.dob)} (${this._esc(patient.age)} yrs)</div></div>
              <div><div class="secondary-info">Gender &amp; Blood Group</div><div class="font-semibold">${this._esc(patient.gender)} &bull; ${this._esc(patient.bloodGroup)}</div></div>
              <div><div class="secondary-info">Active Care Program</div><div class="font-semibold">${this._esc(patient.careProgram || "None")}</div></div>
              <div><div class="secondary-info">Care Plan Custodian</div><div class="font-semibold">${this._esc(patient.carePlanCustodian || "—")}</div></div>
              <div style="grid-column:1 / -1;"><div class="secondary-info" style="margin-bottom:4px;">Direct Patient Contact / Notifications</div><div>${contactDisplay}</div></div>
            </div>
          </div>
        </div>

        <!-- Visit Details & Ordering Doctor -->
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="stethoscope"></i>
              <span>Visit Details &amp; Ordering Doctor</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('patients-care', { tab: 'care-programs' })">
              <i data-lucide="heart-pulse"></i> Program Labs
            </button>
          </div>
          <div class="portal-card-body">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:12.5px; margin-bottom:14px;">
              <div><div class="secondary-info">Active Visit ID</div><div class="font-semibold mono-code">${this._esc(patient.visitId)}</div></div>
              <div><div class="secondary-info">Encounter / Location</div><div class="font-semibold">${this._esc(patient.visitType)}</div></div>
              <div><div class="secondary-info">Ordering Doctor</div><div class="font-semibold">${this._esc(patient.orderingDoctor)}</div></div>
              <div><div class="secondary-info">Department / Pager</div><div class="font-semibold">${doctor ? `${this._esc(doctor.department)} &bull; ${this._esc(doctor.pager)}` : "Clinical Staff"}</div></div>
            </div>
            <div style="border-top:1px solid var(--border-subtle); padding-top:12px;">
              <div class="secondary-info" style="font-weight:600; text-transform:uppercase; margin-bottom:8px;">Active Lab Orders (${patientOrders.length})</div>
              ${patientOrders.length > 0 ? patientOrders.map(o => `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; background:#F8F8F8; border:1px solid #EAEAEA; border-radius:6px; margin-bottom:6px; font-size:12px;">
                  <div>
                    <span class="mono-code font-semibold">${this._esc(o.id)}</span> &mdash; ${this._esc(o.testName)}
                  </div>
                  <div style="display:flex; gap:6px; align-items:center;">
                    ${this._getPriorityBadge(o.priority)}
                    <span class="badge-routine" style="text-transform:none;">${this._esc(o.status)}</span>
                  </div>
                </div>
              `).join("") : `<div class="secondary-info">No active lab orders for this patient.</div>`}
            </div>
          </div>
        </div>
      </div>

      <!-- Consent-Protected Clinical Context Grid -->
      <div class="lab-split-2" style="margin-bottom:16px;">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-text"></i>
              <span>Clinical Diagnosis (Consent Protected)</span>
            </div>
            ${DataStore.canViewConsent(patient, "diagnosis") ? `<span class="badge-rpm-clinical">CONSENT ALLOWED</span>` : `<span class="badge-abnormal">RESTRICTED</span>`}
          </div>
          <div class="portal-card-body">
            ${DataStore.renderConsentField(patient, "diagnosis", diagnosisAllowedHtml, "Diagnosis")}
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="shield-alert"></i>
              <span>Known Allergies (Consent Protected)</span>
            </div>
            ${DataStore.canViewConsent(patient, "allergies") ? `<span class="badge-rpm-clinical">CONSENT ALLOWED</span>` : `<span class="badge-abnormal">RESTRICTED</span>`}
          </div>
          <div class="portal-card-body">
            ${DataStore.renderConsentField(patient, "allergies", allergiesAllowedHtml, "Allergies")}
          </div>
        </div>
      </div>

      <div class="portal-card" style="margin-bottom:16px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="flask-conical"></i>
            <span>Previous Laboratory Results (Consent Protected)</span>
          </div>
          ${DataStore.canViewConsent(patient, "previousLabs") ? `<span class="badge-rpm-clinical">CONSENT ALLOWED</span>` : `<span class="badge-abnormal">RESTRICTED</span>`}
        </div>
        <div class="portal-card-body ${DataStore.canViewConsent(patient, "previousLabs") ? 'p-0' : ''}">
          ${DataStore.renderConsentField(patient, "previousLabs", prevLabsAllowedHtml, "Previous Laboratory Results")}
        </div>
      </div>
    `;
  },

  _renderPatientRpmSection(patient) {
    const canViewRpm = DataStore.canViewConsent(patient, "rpmData");
    const rpmEntries = patient.rpmData || [];
    const rpmReqs = DataStore.getRpmRequests().filter(r => r.patientId === patient.id);
    const allOrders = DataStore.getOrders();
    const rpmOrders = allOrders.filter(o => o.patientId === patient.id && o.source === "RPM Triggered");

    const rpmInnerHtml = `
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:10px 14px; background:#F9FAFB; border-bottom:1px solid var(--border-subtle); font-size:11.5px; color:var(--text-secondary);">
        <span><strong>Provenance Key:</strong> Distinguish patient-operated home telemetry from in-facility calibrated clinical readings.</span>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <span class="badge-rpm-device"><i data-lucide="cpu" style="width:11px;height:11px;"></i> DEVICE-SOURCED (Home IoT)</span>
          <span class="badge-rpm-clinical"><i data-lucide="hospital" style="width:11px;height:11px;"></i> CLINICALLY-VERIFIED (In-Facility)</span>
        </div>
      </div>
      ${rpmEntries.length > 0 ? `
        <div class="table-responsive">
          <table class="portal-table">
            <thead>
              <tr>
                <th>Monitoring Parameter</th>
                <th>Reading Value</th>
                <th>Provenance</th>
                <th>Reading Source &amp; Context</th>
                <th>Date &amp; Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${rpmEntries.map(r => `
                <tr>
                  <td style="font-weight:600;">${this._esc(r.metric)}</td>
                  <td class="mono-code" style="font-weight:700;">${this._esc(r.value)}</td>
                  <td>${this._getRpmSourceBadge(r.sourceType)}</td>
                  <td>
                    <div style="font-size:12px;">${this._esc(r.device)}</div>
                    ${r.context ? `<div class="secondary-info">${this._esc(r.context)}</div>` : ""}
                  </td>
                  <td class="mono-code" style="font-size:11.5px;">${this._esc(r.date)}</td>
                  <td><span class="${r.status === "Critical" ? "badge-critical-high" : (r.status === "High" || r.status === "Elevated" ? "badge-abnormal" : "badge-routine")}">${this._esc(r.status)}</span></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      ` : `<div style="padding:16px; font-size:12.5px; color:var(--text-muted);">No RPM vitals recorded for ${this._esc(patient.name)}.</div>`}

      ${(rpmReqs.length > 0 || rpmOrders.length > 0) ? `
        <div style="padding:12px 14px; border-top:1px solid var(--border-subtle); background:#FAFAFA;">
          <div class="secondary-info" style="font-weight:700; text-transform:uppercase; margin-bottom:8px;">RPM-Triggered Laboratory Requests (${rpmReqs.length || rpmOrders.length})</div>
          <div style="display:flex; flex-direction:column; gap:6px;">
            ${rpmReqs.map(req => {
              const linked = allOrders.find(o => o.id === req.linkedOrderId);
              const targetOrderId = linked ? linked.id : (rpmOrders[0] ? rpmOrders[0].id : "");
              return `
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; padding:8px 10px; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:6px; font-size:12px;">
                  <div>
                    <span class="mono-code font-semibold">${this._esc(req.id)}</span> &mdash; <strong>${this._esc(req.requestedTest)}</strong>
                    <span class="secondary-info">(${this._esc(req.triggerParameter)}: ${this._esc(req.homeReading)})</span>
                  </div>
                  <div style="display:flex; align-items:center; gap:6px;">
                    <span class="badge-routine">${this._esc(req.status)}</span>
                    ${targetOrderId ? `
                      <button type="button" class="btn btn-sm btn-primary" onclick="OrdersSamplesModule.openOrderDrawer('${this._esc(targetOrderId)}')">
                        <i data-lucide="external-link"></i> Open ${this._esc(targetOrderId)}
                      </button>
                    ` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      ` : ""}
    `;

    return `
      <div class="portal-card">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="activity"></i>
            <span>Remote Patient Monitoring (RPM) &amp; Home Vitals (LAB-P1-011 / LAB-P1-025)</span>
          </div>
          ${canViewRpm ? `<span class="badge-rpm-clinical">CONSENT ALLOWED</span>` : `<span class="badge-abnormal">RESTRICTED</span>`}
        </div>
        <div class="portal-card-body ${canViewRpm ? "p-0" : ""}">
          ${DataStore.renderConsentField(patient, "rpmData", rpmInnerHtml, "RPM Monitoring Data")}
        </div>
      </div>
    `;
  },

  /* --------------------------------------------------------------------------
     TAB 2B: LAB-P1-024 CARE PROGRAM LABORATORY
     -------------------------------------------------------------------------- */
  _renderCareProgramsTab(el) {
    const allPrograms = DataStore.getCareProgramLabs();
    const programNames = Array.from(new Set(allPrograms.map(p => p.programName)));

    const filtered = allPrograms.filter(item => {
      if (this._careProgramFilter !== "ALL" && item.programName !== this._careProgramFilter) return false;
      if (this._careStatusFilter !== "ALL" && item.status !== this._careStatusFilter) return false;
      if (this._careSearchQuery) {
        const q = this._careSearchQuery.toLowerCase();
        const hay = `${item.patientName} ${item.programName} ${item.testName} ${item.orderId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!this._selectedCareProgramId || !allPrograms.some(c => c.id === this._selectedCareProgramId)) {
      this._selectedCareProgramId = (filtered[0] || allPrograms[0] || {}).id || null;
    }
    const activeProgram = allPrograms.find(c => c.id === this._selectedCareProgramId) || null;

    const totalMilestones = allPrograms.reduce((acc, c) => acc + (c.timeline || []).length, 0);
    const completedMilestones = allPrograms.reduce((acc, c) => acc + (c.timeline || []).filter(m => m.state === "Completed").length, 0);
    const inProgressCount = allPrograms.filter(c => c.status === "In Progress").length;
    const pendingVerifyCount = allPrograms.filter(c => c.status === "Pending Verification").length;

    const statuses = ["Sample Pending", "In Progress", "Pending Verification", "Verified & Published", "Completed"];

    const rowsHtml = filtered.length > 0 ? filtered.map(c => {
      const doneCount = (c.timeline || []).filter(m => m.state === "Completed").length;
      const totalCount = (c.timeline || []).length || 1;
      const pct = Math.round((doneCount / totalCount) * 100);
      const isSelected = activeProgram && activeProgram.id === c.id;

      return `
        <tr style="${isSelected ? 'background:#F4F4F4;' : ''}">
          <td>
            <div style="font-weight:700; color:#171717;">${this._esc(c.programName)}</div>
            <div class="patient-meta-sub">${this._esc(c.cycleWeek)} &bull; <span class="mono-code">${this._esc(c.id)}</span></div>
          </td>
          <td>
            <a href="javascript:void(0)" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(c.patientId)}' })" style="font-weight:600; color:#171717; text-decoration:underline;">
              ${this._esc(c.patientName)}
            </a>
            <div class="patient-meta-sub mono-code">${this._esc(c.patientId)}</div>
          </td>
          <td>
            <div style="font-weight:600;">${this._esc(c.testName)}</div>
            <div class="patient-meta-sub mono-code">Order: ${this._esc(c.orderId)} &bull; Due: ${this._esc(c.dueDate)}</div>
          </td>
          <td style="min-width:130px;">
            <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:4px;">
              <span>${doneCount}/${totalCount} milestones</span>
              <strong>${pct}%</strong>
            </div>
            <div style="height:6px; background:#E5E5E5; border-radius:999px; overflow:hidden;">
              <div style="height:100%; width:${pct}%; background:#171717; border-radius:999px;"></div>
            </div>
          </td>
          <td>
            <select class="form-control" style="height:32px; font-size:12px; min-width:165px;" onchange="SafetyClinicalModule.updateCareProgramStatus('${this._esc(c.id)}', this.value)" aria-label="Update program test status">
              ${statuses.map(st => `<option value="${this._esc(st)}" ${c.status === st ? "selected" : ""}>${this._esc(st)}</option>`).join("")}
            </select>
          </td>
          <td style="text-align:right; white-space:nowrap;">
            <button class="btn ${isSelected ? 'btn-primary' : 'btn-secondary'} btn-sm" onclick="SafetyClinicalModule.selectCareProgramTimeline('${this._esc(c.id)}')">
              <i data-lucide="git-commit-horizontal"></i> Timeline
            </button>
            <button class="btn btn-secondary btn-sm" title="Expand Milestone Modal" onclick="SafetyClinicalModule.openProgramTimelineModal('${this._esc(c.id)}')">
              <i data-lucide="maximize-2"></i>
            </button>
          </td>
        </tr>
      `;
    }).join("") : `
      <tr>
        <td colspan="6">
          <div class="empty-state" style="padding:28px;">
            <i data-lucide="heart-pulse"></i>
            <h5>No Matching Care Program Lab Requests</h5>
            <p>Adjust your program or status filter to view all care pathway test schedules.</p>
          </div>
        </td>
      </tr>
    `;

    const milestoneVisualHtml = activeProgram ? this._buildProgramTimelineHtml(activeProgram) : `<div class="secondary-info">Select any care program test above to visualize milestones.</div>`;

    el.innerHTML = `
      <div class="lab-kpi-grid-4">
        <div class="kpi-card">
          <div class="kpi-card-top"><span class="kpi-title">Care Program Requests</span><span class="kpi-icon-wrap"><i data-lucide="heart-pulse"></i></span></div>
          <div class="kpi-value">${allPrograms.length}</div>
          <div class="kpi-sub">Active longitudinal pathways</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top"><span class="kpi-title">In Progress</span><span class="kpi-icon-wrap"><i data-lucide="flask-conical"></i></span></div>
          <div class="kpi-value">${inProgressCount}</div>
          <div class="kpi-sub">Currently on analyzer bench</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top"><span class="kpi-title">Pending Verification</span><span class="kpi-icon-wrap"><i data-lucide="file-check-2"></i></span></div>
          <div class="kpi-value">${pendingVerifyCount}</div>
          <div class="kpi-sub">Awaiting pathologist sign-off</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-card-top"><span class="kpi-title">Milestones Completed</span><span class="kpi-icon-wrap"><i data-lucide="check-circle-2"></i></span></div>
          <div class="kpi-value">${completedMilestones}/${totalMilestones}</div>
          <div class="kpi-sub">Across all enrolled cohorts</div>
        </div>
      </div>

      <div class="lab-filter-bar">
        <input type="text" id="careSearchInput" placeholder="Search patient, program, test, or order..." value="${this._esc(this._careSearchQuery)}" oninput="SafetyClinicalModule.setCareFilter('search', this.value)" style="flex:1; min-width:220px;">
        <select onchange="SafetyClinicalModule.setCareFilter('program', this.value)">
          <option value="ALL" ${this._careProgramFilter === "ALL" ? "selected" : ""}>All Care Programs</option>
          ${programNames.map(pn => `<option value="${this._esc(pn)}" ${this._careProgramFilter === pn ? "selected" : ""}>${this._esc(pn)}</option>`).join("")}
        </select>
        <select onchange="SafetyClinicalModule.setCareFilter('status', this.value)">
          <option value="ALL" ${this._careStatusFilter === "ALL" ? "selected" : ""}>All Statuses</option>
          ${statuses.map(st => `<option value="${this._esc(st)}" ${this._careStatusFilter === st ? "selected" : ""}>${this._esc(st)}</option>`).join("")}
        </select>
      </div>

      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="clipboard-list"></i>
            <span>Care Program Test Requests &amp; Inline Status Tracking (${filtered.length})</span>
          </div>
          <span class="secondary-info">Status updates sync to audit log immediately</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Care Program &amp; Cycle</th>
                  <th>Patient</th>
                  <th>Program Test &amp; Order</th>
                  <th>Milestone Progress</th>
                  <th>Update Program Test Status</th>
                  <th style="text-align:right;">Timeline</th>
                </tr>
              </thead>
              <tbody>${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  _buildProgramTimelineHtml(program) {
    const milestones = program.timeline || [];
    if (milestones.length === 0) {
      return `<div class="secondary-info">No milestones configured for this care program.</div>`;
    }
    const stateStyle = (st) => {
      const s = String(st || "").toLowerCase();
      if (s.includes("completed") || s.includes("verified")) {
        return { bg: "#ECFDF5", border: "#059669", text: "#065F46", icon: "check-circle-2", dot: "success" };
      }
      if (s.includes("critical")) {
        return { bg: "#FEF2F2", border: "#DC2626", text: "#991B1B", icon: "alert-octagon", dot: "danger" };
      }
      if (s.includes("progress") || s.includes("pending")) {
        return { bg: "#FFFBEB", border: "#D97706", text: "#92400E", icon: "clock", dot: "warning" };
      }
      return { bg: "#F8F8F8", border: "#CCCCCC", text: "#555555", icon: "calendar", dot: "" };
    };

    return `
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:12px;">
        ${milestones.map((m, idx) => {
          const st = stateStyle(m.state);
          return `
            <div style="border:1.5px solid ${st.border}; background:${st.bg}; border-radius:8px; padding:12px 14px; position:relative;">
              <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
                <span class="mono-code" style="font-size:10.5px; font-weight:700; color:${st.text};">STEP ${idx + 1}</span>
                <span style="display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:700; color:${st.text};">
                  <i data-lucide="${st.icon}" style="width:13px;height:13px;"></i> ${this._esc(m.state)}
                </span>
              </div>
              <div style="font-size:13px; font-weight:600; color:#171717; margin-bottom:6px; line-height:1.35;">${this._esc(m.milestone)}</div>
              <div class="mono-code" style="font-size:11px; color:#555555;">Target Date: ${this._esc(m.date)}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  setCareFilter(kind, value) {
    if (kind === "program") this._careProgramFilter = value;
    if (kind === "status") this._careStatusFilter = value;
    if (kind === "search") this._careSearchQuery = value;
    const bodyEl = document.getElementById("patientsCareTabContent");
    if (bodyEl) {
      this._renderCareProgramsTab(bodyEl);
      if (window.lucide) lucide.createIcons();
      if (kind === "search") {
        const input = document.getElementById("careSearchInput");
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
      }
    }
  },

  selectCareProgramTimeline(cplId) {
    this._selectedCareProgramId = cplId;
    const bodyEl = document.getElementById("patientsCareTabContent");
    if (bodyEl) {
      this._renderCareProgramsTab(bodyEl);
      if (window.lucide) lucide.createIcons();
    }
  },

  updateCareProgramStatus(cplId, newStatus) {
    const data = DataStore.get();
    const item = (data.careProgramLabs || []).find(c => c.id === cplId);
    if (!item) return;

    const oldStatus = item.status;
    item.status = newStatus;

    // Sync active milestone state cleanly
    if (Array.isArray(item.timeline) && item.timeline.length > 0) {
      const activeIdx = item.timeline.findIndex(m => m.state !== "Completed" && m.state !== "Scheduled");
      if (activeIdx >= 0) {
        item.timeline[activeIdx].state = (newStatus === "Completed" || newStatus === "Verified & Published") ? "Completed" : newStatus;
      }
    }

    DataStore.save();
    DataStore.logAudit(
      "Care Program Labs",
      "Program Test Status Updated",
      `${item.id} (${item.programName} — ${item.patientName}) changed from "${oldStatus}" to "${newStatus}"`
    );
    App.showToast("Program Status Updated", `${item.patientName}'s ${item.programName} lab updated to ${newStatus}.`, "success");
    const bodyEl = document.getElementById("patientsCareTabContent");
    if (bodyEl) {
      this._renderCareProgramsTab(bodyEl);
      if (window.lucide) lucide.createIcons();
    }
  },

  openProgramTimelineModal(cplId) {
    const program = (DataStore.get().careProgramLabs || []).find(c => c.id === cplId);
    if (!program) return;

    App.openModal(
      `Care Program Timeline — ${program.programName}`,
      `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:10px 12px; background:#F8F8F8; border:1px solid #E5E5E5; border-radius:6px; margin-bottom:16px; font-size:12.5px;">
          <div><strong>${this._esc(program.patientName)}</strong> (${this._esc(program.patientId)}) &bull; <span class="mono-code">${this._esc(program.orderId)}</span></div>
          <div><span class="badge-routine">${this._esc(program.cycleWeek)}</span> <span class="badge-abnormal" style="margin-left:4px;">${this._esc(program.status)}</span></div>
        </div>
        <div class="timeline">
          ${(program.timeline || []).map(m => {
            const dotClass = m.state === "Completed" ? "success" : m.state.includes("Critical") ? "danger" : "warning";
            return `
              <div class="timeline-item">
                <div class="timeline-dot ${dotClass}"></div>
                <div class="timeline-content">
                  <div class="timeline-title">${this._esc(m.milestone)} &mdash; <strong>${this._esc(m.state)}</strong></div>
                  <div class="timeline-time mono-code">${this._esc(m.date)}</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal(); Navigation.navigateTo('orders-queue', { tab: 'orders' });">Open Lab Orders</button>
        <button class="btn btn-primary" onclick="App.closeModal()">Close</button>
      `
    );
  },

  /* --------------------------------------------------------------------------
     TAB 2C: LAB-P1-025 REMOTE PATIENT MONITORING (RPM) INTEGRATION
     -------------------------------------------------------------------------- */
  _renderRpmTab(el) {
    const rpmRequests = DataStore.getRpmRequests();
    const patients = DataStore.getPatients();
    const activePatient = patients.find(p => p.id === this._selectedRpmPatientId) || patients[0] || null;
    const allOrders = DataStore.getOrders();

    // Clinical Safety Provenance Legend
    const legendHtml = `
      <div class="portal-card" style="margin-bottom:18px; border-left:4px solid #2563EB;">
        <div class="portal-card-body" style="padding:14px 18px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:16px; flex-wrap:wrap;">
            <div style="flex:1; min-width:260px;">
              <div style="font-size:13px; font-weight:700; color:#171717; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
                <i data-lucide="shield-check" style="width:16px;height:16px; color:#2563EB;"></i>
                MANDATORY CLINICAL SAFETY PROVENANCE DISTINCTION (LAB-P1-025)
              </div>
              <div style="font-size:12px; color:#525252; line-height:1.5;">
                Laboratory staff must visually distinguish patient-operated home IoT telemetry from calibrated in-facility clinical measurements before ordering confirmatory assays or interpreting trends.
              </div>
            </div>
            <div style="display:flex; flex-direction:column; gap:8px; min-width:300px;">
              <div style="display:flex; align-items:center; gap:8px; font-size:11.5px;">
                <span class="badge-rpm-device"><i data-lucide="cpu" style="width:12px;height:12px;"></i> DEVICE-SOURCED (Home IoT)</span>
                <span style="color:#4B5563;">Patient CGM, cellular cuff, smart scale (unverified)</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px; font-size:11.5px;">
                <span class="badge-rpm-clinical"><i data-lucide="hospital" style="width:12px;height:12px;"></i> CLINICALLY-VERIFIED (In-Facility)</span>
                <span style="color:#4B5563;">CLIA-calibrated analyzer &amp; hospital telemetry</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    // RPM-Triggered Lab Requests Table
    const reqRowsHtml = rpmRequests.length > 0 ? rpmRequests.map(r => {
      const linkedOrder = allOrders.find(o => o.id === r.linkedOrderId);
      const patient = DataStore.getPatientById(r.patientId);
      const canViewRpm = DataStore.canViewConsent(patient, "rpmData");

      return `
        <tr>
          <td>
            <div class="mono-code font-semibold">${this._esc(r.id)}</div>
            <a href="javascript:void(0)" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(r.patientId)}' })" style="font-weight:600; color:#171717; text-decoration:underline;">
              ${this._esc(r.patientName)}
            </a>
          </td>
          <td>
            ${canViewRpm ? `
              <div style="font-weight:600; color:#171717;">${this._esc(r.triggerParameter)}</div>
              <div style="margin:4px 0;"><span class="badge-rpm-device"><i data-lucide="cpu" style="width:11px;height:11px;"></i> DEVICE-SOURCED (Home IoT)</span> <strong class="mono-code" style="color:#1E40AF; margin-left:4px;">${this._esc(r.homeReading)}</strong></div>
              <div class="patient-meta-sub">${this._esc(r.homeDevice)} &bull; <span class="mono-code">${this._esc(r.homeTimestamp)}</span></div>
            ` : DataStore.renderConsentField(patient, "rpmData", "", "Home RPM Trigger Reading")}
          </td>
          <td>
            <div style="margin-bottom:4px;"><span class="badge-rpm-clinical"><i data-lucide="hospital" style="width:11px;height:11px;"></i> CLINICALLY-VERIFIED</span></div>
            <div class="mono-code" style="font-size:11.5px; color:#065F46;">${this._esc(r.clinicalBaseline)}</div>
          </td>
          <td>
            <div style="font-weight:600;">${this._esc(r.requestedTest)}</div>
            <div class="patient-meta-sub">${this._esc(r.status)}</div>
          </td>
          <td style="text-align:right; white-space:nowrap;">
            <div style="display:inline-flex; gap:6px; flex-wrap:wrap; justify-content:flex-end;">
              ${linkedOrder ? `
                <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('orders-queue', { tab: 'orders' })">
                  <i data-lucide="external-link"></i> View ${this._esc(linkedOrder.id)}
                </button>
              ` : ""}
              <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openConfirmatoryOrderModal('${this._esc(r.id)}')">
                <i data-lucide="plus-circle"></i> ${linkedOrder ? 'New Confirmatory Order' : 'Create Confirmatory Order'}
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("") : `
      <tr>
        <td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">No RPM-triggered lab requests for this facility.</td>
      </tr>
    `;

    // Home Monitoring Context & 5 Key Parameters Panel per Patient
    const patientPillsHtml = patients.map(p => {
      const selected = activePatient && p.id === activePatient.id;
      const masked = !DataStore.canViewConsent(p, "rpmData");
      return `
        <button type="button"
          class="btn ${selected ? 'btn-primary' : 'btn-secondary'} btn-sm"
          onclick="SafetyClinicalModule.selectRpmPatient('${this._esc(p.id)}')">
          ${masked ? `<i data-lucide="lock"></i>` : `<i data-lucide="activity"></i>`}
          <span>${this._esc(p.name)}</span>
        </button>
      `;
    }).join("");

    let monitoringContextHtml = `<div class="secondary-info">No patient selected.</div>`;
    if (activePatient) {
      const canView = DataStore.canViewConsent(activePatient, "rpmData");
      if (!canView) {
        monitoringContextHtml = `
          <div style="padding:18px; background:#FAFAFA; border:1px dashed #D4D4D4; border-radius:8px; text-align:center;">
            <div style="margin-bottom:8px; font-weight:600; color:#374151;">Home Monitoring Parameters Hidden for ${this._esc(activePatient.name)}</div>
            <div style="margin-bottom:10px;">
              ${DataStore.renderConsentField(activePatient, "rpmData", "", "RPM Home Monitoring Parameters")}
            </div>
            <div class="secondary-info">Patient has restricted remote monitoring streams. Request temporary clinical access to correlate home device data with lab assays.</div>
          </div>
        `;
      } else {
        const readings = activePatient.rpmData || [];
        const findParam = (keywords) => readings.find(r => keywords.some(k => String(r.metric || "").toLowerCase().includes(k)));
        const paramDefs = [
          { title: "Blood Pressure", icon: "heart-pulse", match: findParam(["blood pressure", "bp"]) },
          { title: "Blood Glucose", icon: "droplets", match: findParam(["glucose"]) },
          { title: "Body Weight", icon: "scale", match: findParam(["weight"]) },
          { title: "Temperature", icon: "thermometer", match: findParam(["temp"]) },
          { title: "Oxygen Saturation (SpO2)", icon: "wind", match: findParam(["spo2", "oxygen"]) }
        ];

        const paramCards = paramDefs.map(pd => {
          if (!pd.match) {
            return `
              <div style="border:1px solid #E5E5E5; background:#FAFAFA; border-radius:8px; padding:12px;">
                <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; color:#737373;">
                  <span style="font-size:11.5px; font-weight:600;">${this._esc(pd.title)}</span>
                  <i data-lucide="${pd.icon}" style="width:14px;height:14px;"></i>
                </div>
                <div style="font-size:14px; font-weight:600; color:#A3A3A3; margin-bottom:4px;">—</div>
                <div class="secondary-info">No recent reading logged</div>
              </div>
            `;
          }
          const m = pd.match;
          const isDev = m.sourceType !== "clinical_facility";
          return `
            <div style="border:1.5px solid ${isDev ? '#93C5FD' : '#6EE7B7'}; background:${isDev ? '#F8FAFF' : '#F4FDF9'}; border-radius:8px; padding:12px;">
              <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:6px;">
                <span style="font-size:11.5px; font-weight:600; color:#171717;">${this._esc(pd.title)}</span>
                <i data-lucide="${pd.icon}" style="width:14px;height:14px; color:${isDev ? '#2563EB' : '#059669'};"></i>
              </div>
              <div class="mono-code" style="font-size:15px; font-weight:700; color:#171717; margin-bottom:6px;">${this._esc(m.value)}</div>
              <div style="margin-bottom:5px;">${this._getRpmSourceBadge(m.sourceType)}</div>
              <div class="patient-meta-sub">${this._esc(m.device)} &bull; <span class="mono-code">${this._esc(m.date)}</span></div>
            </div>
          `;
        }).join("");

        const feedRows = readings.length > 0 ? readings.map(r => `
          <tr>
            <td>${this._getRpmSourceBadge(r.sourceType)}</td>
            <td style="font-weight:600;">${this._esc(r.metric)}</td>
            <td class="mono-code" style="font-weight:700;">${this._esc(r.value)}</td>
            <td>${this._esc(r.device)}</td>
            <td class="mono-code">${this._esc(r.date)}</td>
            <td>
              ${["Critical", "Alert"].includes(r.status) ? `<span class="badge-critical-high">${this._esc(r.status)}</span>` : ["High", "Elevated"].includes(r.status) ? `<span class="badge-abnormal">${this._esc(r.status)}</span>` : `<span class="badge-routine">${this._esc(r.status)}</span>`}
            </td>
          </tr>
        `).join("") : `<tr><td colspan="6" style="text-align:center; padding:18px; color:var(--text-muted);">No RPM telemetry records stored for ${this._esc(activePatient.name)}.</td></tr>`;

        monitoringContextHtml = `
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(195px, 1fr)); gap:12px; margin-bottom:16px;">
            ${paramCards}
          </div>
          <div class="table-responsive" style="border:1px solid var(--border-color); border-radius:6px;">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Provenance Classification</th>
                  <th>Monitoring Parameter</th>
                  <th>Reading</th>
                  <th>Source Device / Analyzer</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>${feedRows}</tbody>
            </table>
          </div>
        `;
      }
    }

    el.innerHTML = `
      ${legendHtml}

      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header">
          <div class="portal-card-title">
            <i data-lucide="radio"></i>
            <span>RPM-Triggered Confirmatory Lab Requests (${rpmRequests.length})</span>
          </div>
          <span class="secondary-info">Home device anomalies requiring CLIA venous confirmation</span>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Request &amp; Patient</th>
                  <th>Home Device Trigger</th>
                  <th>In-Facility Baseline</th>
                  <th>Confirmatory Assay</th>
                  <th style="text-align:right;">Order Workflow</th>
                </tr>
              </thead>
              <tbody>${reqRowsHtml}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
          <div class="portal-card-title">
            <i data-lucide="activity"></i>
            <span>Home Monitoring Context &amp; Parameters${activePatient ? ` &mdash; ${this._esc(activePatient.name)}` : ""}</span>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${patientPillsHtml}
          </div>
        </div>
        <div class="portal-card-body">
          ${monitoringContextHtml}
        </div>
      </div>
    `;
  },

  openConfirmatoryOrderModal(rpmReqId) {
    const req = (DataStore.get().rpmLabRequests || []).find(r => r.id === rpmReqId);
    if (!req) return;
    const patient = DataStore.getPatientById(req.patientId);
    const catalogue = DataStore.get().testCatalogue || [];

    const catOptions = catalogue.map(t =>
      `<option value="${this._esc(t.id)}" ${req.requestedTest.toLowerCase().includes(t.name.toLowerCase().split(" ")[0]) ? "selected" : ""}>${this._esc(t.name)} (${this._esc(t.code)})</option>`
    ).join("");

    App.openModal(
      `Create Confirmatory Lab Order from RPM Alert — ${req.id}`,
      `
        <div style="background:#EFF6FF; border:1px solid #93C5FD; border-left:4px solid #2563EB; padding:10px 12px; border-radius:6px; margin-bottom:14px; font-size:12px; color:#1E40AF;">
          <strong>RPM Trigger:</strong> ${this._esc(req.triggerParameter)} &mdash; <strong>${this._esc(req.homeReading)}</strong> (${this._esc(req.homeDevice)})<br>
          <strong>Clinical Baseline:</strong> ${this._esc(req.clinicalBaseline)}
        </div>
        <form id="rpmConfirmatoryOrderForm" onsubmit="SafetyClinicalModule.submitConfirmatoryOrder(event, '${this._esc(req.id)}')">
          <div class="form-row">
            <div class="form-group">
              <label>Patient</label>
              <input type="text" class="form-control" value="${this._esc(req.patientName)} (${this._esc(req.patientId)})" readonly>
            </div>
            <div class="form-group">
              <label for="rpmOrdPriority">Order Priority</label>
              <select id="rpmOrdPriority" class="form-control" required>
                <option value="STAT">STAT (Immediate Confirmation)</option>
                <option value="Urgent" selected>Urgent</option>
                <option value="Routine">Routine</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label for="rpmOrdTestId">Confirmatory Test Panel</label>
            <select id="rpmOrdTestId" class="form-control" required>${catOptions}</select>
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="rpmOrdNotes">Clinical Correlation Notes</label>
            <textarea id="rpmOrdNotes" class="form-control" rows="2">Confirmatory in-facility assay triggered by ${this._esc(req.homeDevice)} reading (${this._esc(req.homeReading)}). Ordering clinician: ${this._esc((patient && patient.orderingDoctor) || "On-Call Physician")}.</textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('rpmConfirmatoryOrderForm').requestSubmit()">
          <i data-lucide="flask-conical"></i> Create Order &amp; Link RPM
        </button>
      `
    );
  },

  submitConfirmatoryOrder(e, rpmReqId) {
    e.preventDefault();
    const data = DataStore.get();
    const req = (data.rpmLabRequests || []).find(r => r.id === rpmReqId);
    if (!req) return;

    const testId = document.getElementById("rpmOrdTestId")?.value;
    const priority = document.getElementById("rpmOrdPriority")?.value || "Urgent";
    const notes = (document.getElementById("rpmOrdNotes")?.value || "").trim();
    const cat = (data.testCatalogue || []).find(t => t.id === testId) || data.testCatalogue[0];
    const patient = DataStore.getPatientById(req.patientId);
    const newOrderId = `ORD-2026-${4100 + (data.labOrders || []).length + 1}`;

    data.labOrders.unshift({
      id: newOrderId,
      facility: DataStore.getActiveFacility(),
      patientId: req.patientId,
      patientName: req.patientName,
      doctorId: (patient && patient.orderingDoctorId) || "DOC-01",
      doctorName: (patient && patient.orderingDoctor) || "Dr. Rajesh Mehta",
      testId: cat.id,
      testName: cat.name,
      category: cat.category,
      priority,
      source: "RPM Triggered",
      orderDate: DataStore.todayDate(),
      orderTime: DataStore.nowTimeShort(),
      dueTime: priority === "STAT" ? "Within 1 hr" : "Within 4 hrs",
      overdue: false,
      status: "New",
      assignedTech: "Unassigned",
      qcStatus: "Not Started",
      processingNotes: notes,
      rejectionReason: "",
      sampleId: null,
      resultId: null
    });

    req.linkedOrderId = newOrderId;
    req.status = `Confirmatory Order Created (${newOrderId})`;

    DataStore.save();
    DataStore.logAudit(
      "RPM Integration",
      "Confirmatory Lab Order Created",
      `Created ${newOrderId} (${cat.name}, ${priority}) from RPM trigger ${req.id} for ${req.patientName}`
    );
    App.closeModal();
    App.showToast("Confirmatory Order Created", `${newOrderId} queued in Orders & linked to ${req.id}.`, "success");
    Navigation.refresh();
  },

  /* --------------------------------------------------------------------------
     TAB 2D: LAB-P1-026 CONSENT MANAGEMENT ENHANCEMENT
     -------------------------------------------------------------------------- */
  _renderConsentTab(el) {
    const patients = DataStore.getPatients();
    const fac = DataStore.getActiveFacility();
    const requests = (DataStore.get().consentRequests || []).filter(r => r.facility === fac);
    const pendingRequests = requests.filter(r => r.status === "Pending Patient Approval");
    const facilityPatientIds = new Set(patients.map(p => p.id));
    const history = (DataStore.get().consentHistory || []).filter(h => !h.patientId || facilityPatientIds.has(h.patientId));

    const matrixRows = patients.map(p => {
      const restrictedCats = this.CONSENT_CATEGORIES.filter(c => !DataStore.canViewConsent(p, c.key));
      const cells = this.CONSENT_CATEGORIES.map(cat => {
        const allowed = DataStore.canViewConsent(p, cat.key);
        if (allowed) {
          return `
            <td style="text-align:center;">
              <span class="badge-rpm-clinical" style="padding:2px 8px; font-size:10.5px;">
                <i data-lucide="check" style="width:11px;height:11px;"></i> Allowed
              </span>
            </td>
          `;
        }
        return `
          <td style="text-align:center;">
            <button type="button" class="consent-masked-chip" style="cursor:pointer; padding:2px 8px; font-size:10.5px;" title="Click to request ${this._esc(cat.label)} access" onclick="SafetyClinicalModule.openConsentRequestModal('${this._esc(p.id)}', '${this._esc(cat.key)}')">
              <i data-lucide="lock" style="width:11px;height:11px;"></i> Restricted
            </button>
          </td>
        `;
      }).join("");

      return `
        <tr>
          <td>
            <a href="javascript:void(0)" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(p.id)}' })" style="font-weight:600; color:#171717; text-decoration:underline;">
              ${this._esc(p.name)}
            </a>
            <div class="patient-meta-sub mono-code">${this._esc(p.mrn)} &bull; Updated ${this._esc(p.consentUpdatedAt || "—")}</div>
          </td>
          ${cells}
          <td style="text-align:right; white-space:nowrap;">
            ${restrictedCats.length > 0 ? `
              <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openConsentRequestModal('${this._esc(p.id)}', '${this._esc(restrictedCats[0].key)}')">
                <i data-lucide="lock-open"></i> Request Access
              </button>
            ` : `<span class="secondary-info">Full Access</span>`}
          </td>
        </tr>
      `;
    }).join("");

    const requestCardsHtml = requests.length > 0 ? requests.map(r => {
      const isPending = r.status === "Pending Patient Approval";
      const isApproved = r.status === "Approved";
      const statusBadge = isPending
        ? `<span class="badge-abnormal"><i data-lucide="clock" style="width:11px;height:11px;"></i> Pending Patient Approval</span>`
        : isApproved
          ? `<span class="badge-rpm-clinical"><i data-lucide="check-circle" style="width:11px;height:11px;"></i> Approved &amp; Unmasked</span>`
          : `<span class="badge-routine">${this._esc(r.status)}</span>`;

      return `
        <div style="border:1px solid ${isPending ? '#F59E0B' : '#E5E5E5'}; background:${isPending ? '#FFFDF7' : '#FFFFFF'}; border-radius:8px; padding:14px 16px; margin-bottom:12px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:8px;">
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span class="mono-code font-semibold">${this._esc(r.id)}</span>
                <strong style="font-size:13.5px; color:#171717;">${this._esc(r.patientName)}</strong>
                ${statusBadge}
              </div>
              <div class="patient-meta-sub" style="margin-top:3px;">
                Requested by <strong>${this._esc(r.requestedBy)}</strong> at <span class="mono-code">${this._esc(r.requestedAt)}</span>
                ${r.resolvedAt ? ` &bull; Resolved <span class="mono-code">${this._esc(r.resolvedAt)}</span>` : ""}
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${isPending ? `
                <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.simulatePatientApproval('${this._esc(r.id)}')">
                  <i data-lucide="check-circle-2"></i> Simulate Patient Approval
                </button>
                <button class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.simulatePatientDecline('${this._esc(r.id)}')">
                  Decline
                </button>
              ` : isApproved ? `
                <button class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('patients-care', { tab: 'patients', id: '${this._esc(r.patientId)}' })">
                  <i data-lucide="eye"></i> Verify Unmasked Chart
                </button>
              ` : ""}
            </div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
            ${(r.categoriesRequested || []).map(cat => `<span class="badge-routine" style="text-transform:none;">${this._esc(cat)}</span>`).join("")}
          </div>
          <div style="font-size:12px; color:#404040; background:#F8F8F8; padding:8px 10px; border-radius:5px; border:1px solid #EEEEEE;">
            <strong>Clinical Justification:</strong> ${this._esc(r.reason)}
          </div>
        </div>
      `;
    }).join("") : `
      <div class="empty-state" style="padding:26px;">
        <i data-lucide="shield-check"></i>
        <h5>No Consent Access Requests</h5>
        <p>Use "Request Additional Clinical Data Access" whenever clinical correlation requires restricted patient categories.</p>
      </div>
    `;

    const historyRowsHtml = history.length > 0 ? history.map(h => `
      <tr>
        <td class="mono-code" style="white-space:nowrap;">${this._esc(h.time)}</td>
        <td>
          <div style="font-weight:600;">${this._esc(h.patientName)}</div>
          <div class="patient-meta-sub mono-code">${this._esc(h.patientId)}</div>
        </td>
        <td style="font-size:12.5px;">${this._esc(h.action)}</td>
        <td><span class="badge-routine" style="text-transform:none;">${this._esc(h.actor)}</span></td>
      </tr>
    `).join("") : `
      <tr><td colspan="4" style="text-align:center; padding:20px; color:var(--text-muted);">No consent history entries yet.</td></tr>
    `;

    el.innerHTML = `
      <div class="portal-card" style="margin-bottom:18px;">
        <div class="portal-card-header" style="flex-wrap:wrap; gap:10px;">
          <div class="portal-card-title">
            <i data-lucide="grid-3x3"></i>
            <span>Shared Data Permissions Matrix (${patients.length} Patients)</span>
          </div>
          <div class="portal-card-actions">
            <button class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openConsentRequestModal()">
              <i data-lucide="lock-open"></i> Request Additional Clinical Data Access
            </button>
          </div>
        </div>
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th style="text-align:center;">Diagnosis</th>
                  <th style="text-align:center;">Allergies</th>
                  <th style="text-align:center;">Previous Labs</th>
                  <th style="text-align:center;">RPM Data</th>
                  <th style="text-align:center;">Wearable Data</th>
                  <th style="text-align:center;">Contact Notifs</th>
                  <th style="text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody>${matrixRows}</tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="lab-split-2">
        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="file-key-2"></i>
              <span>Consent Access Requests (${pendingRequests.length} Pending)</span>
            </div>
            <span class="secondary-info">Prototype-Only Patient Response Simulation (Staff cannot grant genuine consent)</span>
          </div>
          <div class="portal-card-body">
            ${requestCardsHtml}
          </div>
        </div>

        <div class="portal-card">
          <div class="portal-card-header">
            <div class="portal-card-title">
              <i data-lucide="history"></i>
              <span>Consent History Log</span>
            </div>
            <span class="secondary-info">Chronological privacy directive record</span>
          </div>
          <div class="portal-card-body p-0">
            <div class="table-responsive">
              <table class="portal-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Patient</th>
                    <th>Consent Event</th>
                    <th>Actor</th>
                  </tr>
                </thead>
                <tbody>${historyRowsHtml}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  /* --------------------------------------------------------------------------
     REUSABLE CONSENT ACCESS REQUEST MODAL (ALSO CALLED BY DataStore.renderConsentField)
     -------------------------------------------------------------------------- */
  openConsentRequestModal(patientId = "", defaultCategory = "") {
    const patients = DataStore.getPatients();
    if (patients.length === 0) {
      App.showToast("No Patients", "No patients found in the active facility.", "warning");
      return;
    }

    const defaultPatient = patients.find(p => p.id === patientId)
      || patients.find(p => this.CONSENT_CATEGORIES.some(c => !DataStore.canViewConsent(p, c.key)))
      || patients[0];

    const patientOptions = patients.map(p => {
      const restrictedCount = this.CONSENT_CATEGORIES.filter(c => !DataStore.canViewConsent(p, c.key)).length;
      return `<option value="${this._esc(p.id)}" ${p.id === defaultPatient.id ? "selected" : ""}>${this._esc(p.name)} (${this._esc(p.mrn)})${restrictedCount > 0 ? ` — ${restrictedCount} Restricted` : " — Full Access"}</option>`;
    }).join("");

    App.openModal(
      "Request Additional Clinical Data Access",
      `
        <div style="background:#F8F8F8; border:1px solid #E5E5E5; border-left:4px solid #171717; padding:10px 12px; border-radius:6px; margin-bottom:14px; font-size:12px; color:#404040;">
          <strong>Consent Governance:</strong> Patients retain full control over masked clinical categories. Submitting a request dispatches an encrypted portal approval prompt and logs a SHA-256 audit entry.
        </div>
        <form id="consentRequestForm" onsubmit="SafetyClinicalModule.submitConsentRequest(event)">
          <div class="form-group">
            <label for="crPatientId">Select Patient *</label>
            <select id="crPatientId" class="form-control" onchange="SafetyClinicalModule._renderConsentCheckboxes(this.value, '')" required>
              ${patientOptions}
            </select>
          </div>

          <div class="form-group">
            <label>Restricted Data Categories to Request *</label>
            <div id="crCategoryList" style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:4px;"></div>
          </div>

          <div class="form-group">
            <label for="crScope">Requested Access Duration</label>
            <select id="crScope" class="form-control">
              <option value="Active Order Verification (7 Days)">Active Order Verification (7 Days)</option>
              <option value="Care Program Cycle (30 Days)">Care Program Cycle (30 Days)</option>
              <option value="Ongoing Clinical Lab Access">Ongoing Clinical Lab Access</option>
            </select>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label for="crReason">Clinical Justification *</label>
            <textarea id="crReason" class="form-control" rows="3" placeholder="Explain why this restricted clinical context is required for safe laboratory testing or verification..." required></textarea>
          </div>
        </form>
      `,
      `
        <button class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="document.getElementById('consentRequestForm').requestSubmit()">
          <i data-lucide="send"></i> Send Consent Request
        </button>
      `
    );

    this._renderConsentCheckboxes(defaultPatient.id, defaultCategory);
  },

  _renderConsentCheckboxes(patientId, defaultCategory = "") {
    const listEl = document.getElementById("crCategoryList");
    if (!listEl) return;
    const patient = DataStore.getPatientById(patientId);
    const defaultKey = this._mapCategoryToKey(defaultCategory) || defaultCategory;

    listEl.innerHTML = this.CONSENT_CATEGORIES.map(cat => {
      const alreadyAllowed = DataStore.canViewConsent(patient, cat.key);
      const checked = !alreadyAllowed && (defaultKey ? cat.key === defaultKey : false);
      return `
        <label style="display:flex; align-items:flex-start; gap:8px; padding:8px 10px; border:1px solid ${alreadyAllowed ? '#E5E5E5' : '#D4D4D4'}; border-radius:6px; background:${alreadyAllowed ? '#F9FAFB' : '#FFFFFF'}; cursor:${alreadyAllowed ? 'default' : 'pointer'}; opacity:${alreadyAllowed ? '0.7' : '1'};">
          <input type="checkbox" name="crCategories" value="${this._esc(cat.key)}" ${checked ? "checked" : ""} ${alreadyAllowed ? "disabled" : ""} style="margin-top:2px;">
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:600; color:#171717;">
              ${this._esc(cat.label)}
              ${alreadyAllowed ? `<span style="font-size:10px; color:#059669; font-weight:600;">(Already Allowed)</span>` : `<span style="font-size:10px; color:#D97706; font-weight:600;">(Restricted)</span>`}
            </div>
            <div style="font-size:10.5px; color:#666666; line-height:1.3;">${this._esc(cat.desc)}</div>
          </div>
        </label>
      `;
    }).join("");
  },

  submitConsentRequest(e) {
    e.preventDefault();
    const patientId = document.getElementById("crPatientId")?.value;
    const scope = document.getElementById("crScope")?.value || "Active Order Verification (7 Days)";
    const reason = (document.getElementById("crReason")?.value || "").trim();
    const checkedBoxes = Array.from(document.querySelectorAll('#consentRequestForm input[name="crCategories"]:checked'));

    if (!patientId || checkedBoxes.length === 0 || reason.length < 5) {
      App.showToast("Incomplete Request", "Select at least one restricted category and provide a clinical justification.", "warning");
      return;
    }

    const data = DataStore.get();
    const patient = DataStore.getPatientById(patientId);
    if (!patient) return;

    const user = this._currentUser();
    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    const categoryKeys = checkedBoxes.map(b => b.value);
    const categoryLabels = categoryKeys.map(k => this._categoryLabel(k));
    const reqId = `CON-${700 + (data.consentRequests || []).length + 1}`;

    data.consentRequests = data.consentRequests || [];
    data.consentRequests.unshift({
      id: reqId,
      facility: DataStore.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.name,
      categoriesRequested: categoryLabels,
      categoryKeys,
      scope,
      requestedBy: user.name,
      reason,
      requestedAt: tsShort,
      status: "Pending Patient Approval"
    });

    data.consentHistory = data.consentHistory || [];
    data.consentHistory.unshift({
      time: tsShort,
      patientId: patient.id,
      patientName: patient.name,
      action: `Requested Access to ${categoryLabels.join(", ")} (${scope})`,
      actor: user.name
    });

    data.patientComms = data.patientComms || [];
    data.patientComms.unshift({
      id: `PCOM-${Date.now().toString().slice(-3)}`,
      facility: DataStore.getActiveFacility(),
      patientId: patient.id,
      patientName: patient.name,
      type: "Consent Request Notification",
      channel: "Encrypted Portal",
      mode: "Manual",
      sentAt: tsShort,
      status: "Delivered (Consent-Safe)",
      preview: `Laboratory requested access to ${categoryLabels.join(", ")} for clinical verification.`
    });

    DataStore.save();
    DataStore.logAudit(
      "Consent Management",
      "Consent Access Requested",
      `${reqId}: Requested ${categoryLabels.join(", ")} for ${patient.name} (${patient.id}). Reason: ${reason}`
    );
    App.closeModal();
    App.showToast("Consent Request Sent", `${reqId} dispatched to ${patient.name}. Open Consent Management to simulate approval.`, "success", 5000);
    Navigation.refresh();
  },

  simulatePatientApproval(reqId) {
    const data = DataStore.get();
    const req = (data.consentRequests || []).find(r => r.id === reqId);
    if (!req) return;
    const patient = DataStore.getPatientById(req.patientId);
    if (!patient) return;

    patient.consentPermissions = patient.consentPermissions || {};
    const keysToUnlock = (req.categoryKeys && req.categoryKeys.length > 0)
      ? req.categoryKeys
      : (req.categoriesRequested || []).map(lbl => this._mapCategoryToKey(lbl)).filter(Boolean);

    keysToUnlock.forEach(k => {
      patient.consentPermissions[k] = true;
    });

    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    patient.consentUpdatedAt = tsShort;
    req.status = "Approved";
    req.resolvedAt = tsShort;

    data.consentHistory = data.consentHistory || [];
    data.consentHistory.unshift({
      time: tsShort,
      patientId: patient.id,
      patientName: patient.name,
      action: `Approved Access to ${(req.categoriesRequested || keysToUnlock).join(", ")} (${req.id})`,
      actor: "Patient Portal (Simulated)"
    });

    DataStore.save();
    DataStore.logAudit(
      "Consent Management",
      "Patient Consent Approved",
      `${req.id} approved by ${patient.name} (${patient.id}); unmasked: ${(req.categoriesRequested || keysToUnlock).join(", ")}`
    );
    App.showToast("Consent Approved — Fields Unmasked", `${patient.name} granted ${(req.categoriesRequested || []).join(", ")}. Restricted fields are now visible.`, "success", 5500);
    Navigation.refresh();
  },

  simulatePatientDecline(reqId) {
    const data = DataStore.get();
    const req = (data.consentRequests || []).find(r => r.id === reqId);
    if (!req) return;
    const tsShort = DataStore.nowTimestamp().slice(0, 16);
    req.status = "Declined by Patient";
    req.resolvedAt = tsShort;

    data.consentHistory = data.consentHistory || [];
    data.consentHistory.unshift({
      time: tsShort,
      patientId: req.patientId,
      patientName: req.patientName,
      action: `Declined Access Request ${req.id} (${(req.categoriesRequested || []).join(", ")})`,
      actor: "Patient Portal (Simulated)"
    });

    DataStore.save();
    DataStore.logAudit("Consent Management", "Patient Consent Declined", `${req.id} declined for ${req.patientName}; restricted fields remain masked.`);
    App.showToast("Consent Request Declined", `${req.id} marked declined. Restricted data remains masked.`, "info");
    Navigation.refresh();
  },

  _getConsentRecords() {
    const store = DataStore.get();
    if (!Array.isArray(store.consentRecords) || store.consentRecords.length === 0) {
      const seed = (typeof DEFAULT_LAB_DATA !== "undefined" && Array.isArray(DEFAULT_LAB_DATA.consentRecords))
        ? DEFAULT_LAB_DATA.consentRecords
        : [];
      store.consentRecords = JSON.parse(JSON.stringify(seed));
      DataStore.save();
    }
    const fac = DataStore.getActiveFacility();
    return store.consentRecords.filter(r => !r.facility || r.facility === fac);
  },

  setConsentMgmtTab(tab) {
    this._consentMgmt.tab = tab || "all";
    this._renderConsentStandaloneBody();
  },

  setConsentMgmtFilter(key, val) {
    this._consentMgmt[key] = val;
    this._renderConsentStandaloneBody();
  },

  _consentInitials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  },

  _consentStatusPill(status) {
    const s = String(status || "");
    if (s === "Verified Valid") {
      return `<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#ECFDF5;color:#047857;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:50%;background:#10B981;"></span>Verified Valid</span>`;
    }
    if (s === "Pending Signature") {
      return `<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#FFFBEB;color:#B45309;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:50%;background:#F59E0B;"></span>Pending Signature</span>`;
    }
    if (s === "Missing Consent") {
      return `<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#FEF2F2;color:#B91C1C;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:50%;background:#EF4444;"></span>Missing Consent</span>`;
    }
    return `<span style="display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#F3F4F6;color:#4B5563;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:50%;background:#6B7280;"></span>${this._esc(s || "Expired")}</span>`;
  },

  _documentStatusPill(docStatus) {
    const s = String(docStatus || "");
    if (s === "Uploaded & Signed") {
      return `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#ECFDF5;color:#047857;white-space:nowrap;">Uploaded &amp; Signed</span>`;
    }
    if (s === "Pending Document") {
      return `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#FFFBEB;color:#B45309;white-space:nowrap;">Pending Document</span>`;
    }
    if (s === "Missing Form") {
      return `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#FEF2F2;color:#B91C1C;white-space:nowrap;">Missing Form</span>`;
    }
    return `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#F3F4F6;color:#4B5563;white-space:nowrap;">${this._esc(s || "Pending")}</span>`;
  },

  openUploadConsentModal(recordId = null) {
    const patients = DataStore.getPatients();
    const existing = recordId ? this._getConsentRecords().find(r => r.id === recordId) : null;
    const defaultPatientId = existing ? existing.patientId : (patients[0] ? patients[0].id : "");

    App.openModal({
      title: existing ? `Upload Consent Form — ${existing.id}` : "Upload Consent Form",
      size: "md",
      bodyHtml: `
        <form id="uploadConsentForm" onsubmit="SafetyClinicalModule.saveConsentFormUpload(event, '${this._esc(recordId || "")}')">
          <div class="form-group">
            <label>Patient *</label>
            <select id="ucPatientId" class="form-control" ${existing ? "disabled" : ""} required>
              ${patients.map(p => `<option value="${this._esc(p.id)}" ${p.id === defaultPatientId ? "selected" : ""}>${this._esc(p.name)} (${this._esc(p.mrn)})</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Consent Type *</label>
            <input type="text" id="ucConsentType" class="form-control" required
                   value="${this._esc(existing ? existing.consentType : "Diagnostic Lab Testing Consent")}"
                   placeholder="e.g., Diagnostic Lab Testing Consent">
          </div>
          <div class="form-group">
            <label>Related Service / Test *</label>
            <input type="text" id="ucRelatedService" class="form-control" required
                   value="${this._esc(existing ? existing.relatedService : "")}"
                   placeholder="e.g., HbA1c & Fasting Glucose Panel">
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label>Consent Status</label>
              <select id="ucConsentStatus" class="form-control">
                <option value="Verified Valid" ${!existing || existing.consentStatus === "Verified Valid" ? "selected" : ""}>Verified Valid</option>
                <option value="Pending Signature" ${existing && existing.consentStatus === "Pending Signature" ? "selected" : ""}>Pending Signature</option>
                <option value="Missing Consent" ${existing && existing.consentStatus === "Missing Consent" ? "selected" : ""}>Missing Consent</option>
                <option value="Rejected" ${existing && existing.consentStatus === "Rejected" ? "selected" : ""}>Rejected</option>
                <option value="Expired" ${existing && existing.consentStatus === "Expired" ? "selected" : ""}>Expired</option>
              </select>
            </div>
            <div class="form-group">
              <label>Document Status</label>
              <select id="ucDocStatus" class="form-control">
                <option value="Uploaded & Signed" ${!existing || existing.documentStatus === "Uploaded & Signed" ? "selected" : ""}>Uploaded &amp; Signed</option>
                <option value="Pending Document" ${existing && existing.documentStatus === "Pending Document" ? "selected" : ""}>Pending Document</option>
                <option value="Pending" ${existing && existing.documentStatus === "Pending" ? "selected" : ""}>Pending</option>
                <option value="Missing Form" ${existing && existing.documentStatus === "Missing Form" ? "selected" : ""}>Missing Form</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Signed / Verified By</label>
            <input type="text" id="ucSignedBy" class="form-control"
                   value="${this._esc(existing ? (existing.signedBy || existing.patientName) : "")}"
                   placeholder="Patient or authorized representative name">
          </div>
          <div class="form-group">
            <label>Verification Notes</label>
            <textarea id="ucNotes" class="form-control" rows="2" placeholder="Optional documentation notes...">${this._esc(existing ? (existing.notes || "") : "")}</textarea>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:16px;">
            <button type="button" class="btn btn-secondary" onclick="App.closeModal()">Cancel</button>
            <button type="submit" class="btn btn-primary">Save Consent Record</button>
          </div>
        </form>
      `
    });
  },

  saveConsentFormUpload(e, recordId) {
    e.preventDefault();
    const store = DataStore.get();
    if (!Array.isArray(store.consentRecords)) store.consentRecords = [];
    const patients = DataStore.getPatients();
    const patientId = document.getElementById("ucPatientId").value;
    const patient = patients.find(p => p.id === patientId) || patients[0];
    const consentType = document.getElementById("ucConsentType").value.trim();
    const relatedService = document.getElementById("ucRelatedService").value.trim();
    const consentStatus = document.getElementById("ucConsentStatus").value;
    const documentStatus = document.getElementById("ucDocStatus").value;
    const signedBy = document.getElementById("ucSignedBy").value.trim();
    const notes = document.getElementById("ucNotes").value.trim();

    if (recordId) {
      const rec = store.consentRecords.find(r => r.id === recordId);
      if (rec) {
        rec.consentType = consentType;
        rec.relatedService = relatedService;
        rec.consentStatus = consentStatus;
        rec.documentStatus = documentStatus;
        rec.signedBy = signedBy;
        rec.notes = notes;
        rec.date = DataStore.todayDate();
      }
    } else if (patient) {
      const nextNum = 101 + store.consentRecords.length;
      store.consentRecords.unshift({
        id: `CNS-${nextNum}`,
        facility: DataStore.getActiveFacility(),
        patientId: patient.id,
        patientName: patient.name,
        mrn: patient.mrn,
        consentType,
        relatedService,
        date: DataStore.todayDate(),
        consentStatus,
        documentStatus,
        signedBy,
        notes
      });
    }

    DataStore.save();
    DataStore.logAudit("Consent Management", recordId ? "Consent Form Updated" : "Consent Form Uploaded", `${consentType} (${consentStatus})`);
    App.closeModal();
    App.showToast("Consent Saved", "Consent authorization record updated.", "success");
    this._renderConsentStandaloneBody();
  },

  openConsentRecordModal(recordId) {
    const rec = this._getConsentRecords().find(r => r.id === recordId);
    if (!rec) return;
    const patient = DataStore.getPatients().find(p => p.id === rec.patientId);
    const permRows = patient ? this.CONSENT_CATEGORIES.map(c => {
      const allowed = DataStore.canViewConsent(patient, c.key);
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #F3F4F6;font-size:12.5px;">
        <span>${this._esc(c.label)}</span>
        <span>${allowed ? `<span style="color:#047857;font-weight:600;">Allowed</span>` : `<span style="color:#B91C1C;font-weight:600;">Restricted</span>`}</span>
      </div>`;
    }).join("") : "";

    App.openModal({
      title: `Consent Authorization — ${rec.id}`,
      size: "md",
      bodyHtml: `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;font-size:13px;">
          <div><span class="secondary-info">Patient:</span><br><strong>${this._esc(rec.patientName)}</strong> (${this._esc(rec.mrn)})</div>
          <div><span class="secondary-info">Date:</span><br><span class="mono-code">${this._esc(rec.date)}</span></div>
          <div><span class="secondary-info">Consent Type:</span><br><strong>${this._esc(rec.consentType)}</strong></div>
          <div><span class="secondary-info">Related Service:</span><br>${this._esc(rec.relatedService)}</div>
          <div><span class="secondary-info">Consent Status:</span><br>${this._consentStatusPill(rec.consentStatus)}</div>
          <div><span class="secondary-info">Document Status:</span><br>${this._documentStatusPill(rec.documentStatus)}</div>
        </div>
        ${rec.notes ? `<div style="font-size:12.5px;background:#F9FAFB;border:1px solid #E5E7EB;border-radius:6px;padding:10px 12px;margin-bottom:14px;"><strong>Notes:</strong> ${this._esc(rec.notes)}</div>` : ""}
        ${permRows ? `<div style="margin-bottom:14px;"><div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#6B7280;margin-bottom:6px;">Patient Privacy Permissions</div>${permRows}</div>` : ""}
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" onclick="App.closeModal(); SafetyClinicalModule.openConsentRequestModal('${this._esc(rec.patientId)}')">Request Additional Access</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.printConsentRecord('${this._esc(rec.id)}')">Print</button>
        </div>
      `
    });
  },

  printConsentRecord(recordId) {
    const rec = this._getConsentRecords().find(r => r.id === recordId);
    if (!rec) return;
    DataStore.logAudit("Consent Management", "Consent Printed", `Printed ${rec.id} for ${rec.patientName}`);
    if (typeof window.print === "function") {
      App.showToast("Print Ready", `Preparing consent record ${rec.id} for ${rec.patientName}.`, "info");
      window.print();
    }
  },

  _renderConsentStandaloneBody() {
    const bodyEl = document.getElementById("standaloneConsentBody");
    if (!bodyEl) return;

    const allRecords = this._getConsentRecords();
    const st = this._consentMgmt;

    const countAll = allRecords.length;
    const countPending = allRecords.filter(r => r.consentStatus === "Pending Signature").length;
    const countVerified = allRecords.filter(r => r.consentStatus === "Verified Valid").length;
    const countMissing = allRecords.filter(r => r.consentStatus === "Missing Consent").length;
    const countRejectedExpired = allRecords.filter(r => r.consentStatus === "Rejected" || r.consentStatus === "Expired").length;

    const tabs = [
      { id: "all", label: "All Consent Records", count: countAll, alert: false },
      { id: "pending", label: "Pending Consent", count: countPending, alert: false },
      { id: "verified", label: "Verified Consent", count: countVerified, alert: false },
      { id: "missing", label: "Missing Consent", count: countMissing, alert: countMissing > 0 },
      { id: "rejected_expired", label: "Rejected / Expired", count: countRejectedExpired, alert: false }
    ];

    const distinctTypes = Array.from(new Set(allRecords.map(r => r.consentType).filter(Boolean)));
    const distinctStatuses = ["Verified Valid", "Pending Signature", "Missing Consent", "Rejected", "Expired"];

    const filtered = allRecords.filter(r => {
      if (st.tab === "pending" && r.consentStatus !== "Pending Signature") return false;
      if (st.tab === "verified" && r.consentStatus !== "Verified Valid") return false;
      if (st.tab === "missing" && r.consentStatus !== "Missing Consent") return false;
      if (st.tab === "rejected_expired" && r.consentStatus !== "Rejected" && r.consentStatus !== "Expired") return false;
      if (st.consentType !== "all" && r.consentType !== st.consentType) return false;
      if (st.status !== "all" && r.consentStatus !== st.status) return false;
      if (st.search) {
        const q = st.search.toLowerCase();
        const hay = `${r.id} ${r.patientName} ${r.mrn} ${r.patientId} ${r.consentType} ${r.relatedService}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    bodyEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:22px; border-bottom:1px solid #E5E7EB; margin-bottom:16px; overflow-x:auto;">
        ${tabs.map(t => {
          const active = st.tab === t.id;
          return `
            <button type="button"
                    onclick="SafetyClinicalModule.setConsentMgmtTab('${t.id}')"
                    style="display:inline-flex; align-items:center; gap:7px; padding:10px 2px; background:none; border:0; border-bottom:2px solid ${active ? "#111827" : "transparent"}; font-size:13px; font-weight:${active ? "600" : "500"}; color:${active ? "#111827" : "#6B7280"}; cursor:pointer; white-space:nowrap;">
              <span>${this._esc(t.label)}</span>
              <span style="display:inline-flex; align-items:center; justify-content:center; min-width:20px; height:20px; padding:0 6px; border-radius:999px; font-size:11px; font-weight:700; background:${t.alert ? "#EF4444" : (active ? "#111827" : "#E5E7EB")}; color:${t.alert || active ? "#FFFFFF" : "#374151"};">${t.count}</span>
            </button>
          `;
        }).join("")}
      </div>

      <div class="portal-card" style="margin-bottom:14px;">
        <div class="portal-card-body" style="padding:12px 16px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; flex:1;">
              <input type="text" class="form-control" style="max-width:270px; height:34px; font-size:12.5px;"
                     placeholder="Search patient, MRN, consent ID or service..."
                     value="${this._esc(st.search)}"
                     oninput="SafetyClinicalModule.setConsentMgmtFilter('search', this.value)">
              <select class="form-select" style="width:auto; min-width:190px; height:34px; font-size:12.5px;"
                      onchange="SafetyClinicalModule.setConsentMgmtFilter('consentType', this.value)">
                <option value="all" ${st.consentType === "all" ? "selected" : ""}>All Consent Types</option>
                ${distinctTypes.map(ct => `<option value="${this._esc(ct)}" ${st.consentType === ct ? "selected" : ""}>${this._esc(ct)}</option>`).join("")}
              </select>
              <select class="form-select" style="width:auto; min-width:150px; height:34px; font-size:12.5px;"
                      onchange="SafetyClinicalModule.setConsentMgmtFilter('status', this.value)">
                <option value="all" ${st.status === "all" ? "selected" : ""}>All Statuses</option>
                ${distinctStatuses.map(s => `<option value="${this._esc(s)}" ${st.status === s ? "selected" : ""}>${this._esc(s)}</option>`).join("")}
              </select>
            </div>
            <span class="secondary-info" style="font-size:12px;">Showing ${filtered.length} consent authorizations</span>
          </div>
        </div>
      </div>

      <div class="portal-card">
        <div class="portal-card-body p-0">
          <div class="table-responsive">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Consent ID</th>
                  <th>Patient Name</th>
                  <th>MRN / ID</th>
                  <th>Consent Type</th>
                  <th>Related Service</th>
                  <th>Date</th>
                  <th>Consent Status</th>
                  <th>Document Status</th>
                  <th class="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${filtered.length === 0 ? `
                  <tr>
                    <td colspan="9" style="text-align:center; padding:32px; color:var(--text-muted);">
                      No consent records match the current filter.
                    </td>
                  </tr>
                ` : filtered.map(r => {
                  const isVerified = r.consentStatus === "Verified Valid";
                  return `
                    <tr>
                      <td class="mono-code font-semibold">${this._esc(r.id)}</td>
                      <td>
                        <div style="display:flex; align-items:center; gap:9px;">
                          <span style="width:28px; height:28px; border-radius:50%; background:#171717; color:#FFFFFF; display:inline-flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; flex-shrink:0;">${this._esc(this._consentInitials(r.patientName))}</span>
                          <span class="font-semibold" style="color:#111827;">${this._esc(r.patientName)}</span>
                        </div>
                      </td>
                      <td class="mono-code secondary-info">${this._esc(r.patientId)}</td>
                      <td>${this._esc(r.consentType)}</td>
                      <td class="secondary-info">${this._esc(r.relatedService)}</td>
                      <td class="mono-code secondary-info" style="white-space:nowrap;">${this._esc(r.date)}</td>
                      <td>${this._consentStatusPill(r.consentStatus)}</td>
                      <td>${this._documentStatusPill(r.documentStatus)}</td>
                      <td class="text-right">
                        <div style="display:flex; gap:6px; justify-content:flex-end; white-space:nowrap;">
                          <button type="button" class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.openConsentRecordModal('${this._esc(r.id)}')">View</button>
                          ${isVerified ? `
                            <button type="button" class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.printConsentRecord('${this._esc(r.id)}')">
                              <i data-lucide="printer"></i> Print
                            </button>
                          ` : `
                            <button type="button" class="btn btn-primary btn-sm" onclick="SafetyClinicalModule.openUploadConsentModal('${this._esc(r.id)}')">Upload</button>
                            <button type="button" class="btn btn-secondary btn-sm" onclick="SafetyClinicalModule.openConsentRequestModal('${this._esc(r.patientId)}')">Request</button>
                          `}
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
    if (window.lucide) lucide.createIcons();
  },

  // Dedicated Top-Level Consent Management Screen (matched to Nurse Portal)
  renderConsentStandalone(container, params = {}) {
    if (params && params.patientId) {
      this._selectedPatientId = params.patientId;
    }
    container.innerHTML = `
      <div class="content-header" style="margin-bottom:14px;">
        <div class="content-title-group">
          <h1>Consent Management</h1>
          <p>Coordinate patient consent documentation, verify consent status and manage missing consent requirements before service delivery.</p>
        </div>
        <div class="content-header-meta">
          <button type="button" class="btn btn-primary" onclick="SafetyClinicalModule.openUploadConsentModal()">
            <i data-lucide="plus"></i> Upload Consent Form
          </button>
        </div>
      </div>
      <div id="standaloneConsentBody" class="fade-in"></div>
    `;
    this._renderConsentStandaloneBody();
  }
};

window.SafetyClinicalModule = SafetyClinicalModule;
