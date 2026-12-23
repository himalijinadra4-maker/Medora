/**
 * DASHBOARD.JS — CORE PLATFORM ENGINES OVERVIEW
 * Reuses the exact Nurse Portal dashboard layout (dash-v2-* classes).
 * No nurse-specific clinical tasks, no invented admin controls, no unnecessary graphs.
 * KPI cards limited to the Dashboard (4 cards).
 */

const Dashboard = {
  domainFilter: "all",

  setDomainFilter(filter) {
    this.domainFilter = filter || "all";
    const main = document.getElementById("mainContent");
    if (main) this.render(main);
  },

  _formatTime(iso) {
    if (!iso) return "Not yet synced";
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return String(iso);
    }
  },

  render(container) {
    if (!container) return;

    const status = window.CoreClinicalService
      ? CoreClinicalService.getEngineStatus()
      : null;

    const hosp = window.CoreContextEngine ? CoreContextEngine.getActiveContext().name : (window.DataStore ? DataStore.getActiveHospital() : "Medora Hospital");
    const ctxType = window.CoreContextEngine ? CoreContextEngine.getActiveContext().type : "Hospital";
    const prof = window.DataStore ? DataStore.getProfile() : { name: "Ananya Deshmukh", department: "Platform Architecture Team" };

    const counts = (status && status.counts) || { total: 0, byType: {}, byDomain: {} };
    const integrity = (status && status.integrity) || { valid: true, totalResources: 0, totalRefsChecked: 0, brokenRefs: [], schemaErrors: [] };
    const sync = (status && status.sync) || { mode: "mock-demo", offline: false, readOnly: false, lastSyncedAt: null, conflictPolicy: "server_wins", syncRuns: 0, pendingWrites: 0, conflictsResolvedCount: 0, intervalSeconds: 60 };
    const core5 = (status && status.core5) || { dependencyId: "CORE-5", status: "pending_external_definition", note: "Awaiting CORE-5 specification." };
    const integrations = (status && status.integrations) || [];

    const pendingIdentityCount = window.CoreDeduplicationEngine ? CoreDeduplicationEngine.getPendingReviews().length : 0;
    const pendingConsentCount = window.CoreConsentEngine ? CoreConsentEngine.getAccessRequests(true).filter(r => r.status === "Pending").length : 0;
    const pendingAffiliationCount = window.CoreIdentityEngine ? CoreIdentityEngine.getAffiliationRequests(false).filter(r => ["Pending Review", "More Information Required"].includes(r.status)).length : 0;
    const activeAlerts = window.CoreEscalationEngine ? CoreEscalationEngine.getActiveUnacknowledged(true) : [];
    const topAlert = activeAlerts[0] || null;
    const safeState = (sync.offline && window.CoreSaMDCore) ? CoreSaMDCore.getSafeStateStatus("Network or service offline.") : null;
    const staleHtml = window.CoreOfflineLayer ? CoreOfflineLayer.getStaleWarningHtml() : "";

    const mappingRows = [
      {
        key: "patients",
        domain: "Patient",
        fhir: "Patient",
        count: counts.byDomain.patients || 0,
        references: "Base identity (PAT-*)",
        status: "Ready"
      },
      {
        key: "appointments",
        domain: "Appointments",
        fhir: "Appointment",
        count: counts.byDomain.appointments || 0,
        references: "participant → Patient",
        status: "Ready"
      },
      {
        key: "labOrders",
        domain: "Lab Orders",
        fhir: "ServiceRequest",
        count: counts.byDomain.labOrders || 0,
        references: "subject → Patient",
        status: "Ready"
      },
      {
        key: "labResults",
        domain: "Lab Results",
        fhir: "Observation, DiagnosticReport",
        count: counts.byDomain.labResults || 0,
        references: "basedOn → ServiceRequest, result → Observation",
        status: "Ready"
      },
      {
        key: "medications",
        domain: "Medications",
        fhir: "Medication, MedicationRequest",
        count: counts.byDomain.medications || 0,
        references: "subject → Patient, medicationReference → Medication",
        status: "Ready"
      },
      {
        key: "vitalSigns",
        domain: "Vital Signs",
        fhir: "Observation (vital-signs)",
        count: counts.byDomain.vitalSigns || 0,
        references: "subject → Patient",
        status: "Ready"
      }
    ];

    const filteredRows = this.domainFilter === "all"
      ? mappingRows
      : mappingRows.filter(r => r.key === this.domainFilter);

    const modeLabel = sync.isMock ? "Mock Data (Demo)" : "Production Adapter";
    const syncStateLabel = sync.offline ? "Offline (Read-Only)" : "Online & Synced";
    const syncPillClass = sync.offline ? "pending" : "ready";

    container.innerHTML = `
      ${topAlert ? `
        <div class="dash-v2-alert-bar">
          <div class="dash-v2-alert-left">
            <i data-lucide="alert-triangle"></i>
            <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <strong>CRITICAL ALERT (${topAlert.id}):</strong> ${DataStore.escapeHtml(topAlert.patientName)} &mdash; ${DataStore.escapeHtml(topAlert.criticalInfo)} (${topAlert.timing.elapsedMin}m elapsed &middot; ${DataStore.escapeHtml(topAlert.timing.nextCountdownLabel)})
            </span>
          </div>
          <div class="dash-v2-alert-actions">
            <button type="button" class="dash-v2-btn-red" onclick="App.openCriticalAlertsModal()">
              Review &amp; Escalations
            </button>
          </div>
        </div>
      ` : ""}

      ${staleHtml}
      ${safeState ? `
        <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:10px 14px; margin-bottom:12px; font-size:12.5px; color:#92400E;">
          <strong>${DataStore.escapeHtml(safeState.warning)}</strong> ${DataStore.escapeHtml(safeState.note)} (${safeState.outstandingCriticalAlerts} outstanding critical alert(s)).
        </div>
      ` : ""}

      <!-- CONTEXT HEADER (MATCHING NURSE PORTAL dash-v2-header) -->
      <div class="dash-v2-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:14px; flex-wrap:wrap;">
        <div>
          <h1>Core Platform Engines</h1>
          <p>
            <strong>${hosp}</strong> (${ctxType}) &middot; Owner: <strong>${prof.department}</strong>
            &middot; <strong>18 Shared Engines</strong> (CORE-P1-001 to CORE-P1-018)
            &middot; Data Source: <strong>${modeLabel}</strong>
          </p>
        </div>
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
          <span class="dash-v2-status-pill ${syncPillClass}">
            <span class="dash-v2-status-dot"></span> ${syncStateLabel}
          </span>
        </div>
      </div>

      <!-- 4 CLICKABLE SUMMARY KPI CARDS (LIMITED TO DASHBOARD) -->
      <div class="dash-v2-kpi-grid core-kpi-grid">
        <div class="dash-v2-kpi" onclick="App.openIdentityReviewsModal()" style="cursor:pointer;">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Identity Reviews</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="user-check"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${pendingIdentityCount}</div>
          <div class="dash-v2-kpi-sub">CORE-P1-005 &middot; Identity Steward</div>
        </div>

        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('consent', { tab: 'access-requests' })" style="cursor:pointer;">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Consent Requests</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="shield-check"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${pendingConsentCount}</div>
          <div class="dash-v2-kpi-sub">CORE-P1-003 &middot; Review Queue</div>
        </div>

        <div class="dash-v2-kpi" onclick="Navigation.navigateTo('professionals', { tab: 'affiliations' })" style="cursor:pointer;">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Pending Affiliations</span>
            <div class="dash-v2-kpi-icon"><i data-lucide="building-2"></i></div>
          </div>
          <div class="dash-v2-kpi-val">${pendingAffiliationCount}</div>
          <div class="dash-v2-kpi-sub">CORE-P1-004 &middot; Approval Queue</div>
        </div>

        <div class="dash-v2-kpi" onclick="App.openCriticalAlertsModal()" style="cursor:pointer;">
          <div class="dash-v2-kpi-top">
            <span class="dash-v2-kpi-title">Active Critical Alerts</span>
            <div class="dash-v2-kpi-icon ${activeAlerts.length ? 'critical' : ''}"><i data-lucide="bell-ring"></i></div>
          </div>
          <div class="dash-v2-kpi-val ${activeAlerts.length ? 'critical' : ''}">${activeAlerts.length}</div>
          <div class="dash-v2-kpi-sub">CORE-P1-007 &middot; Escalation Ladder</div>
        </div>
      </div>

      <!-- 2-COLUMN WORKSPACE (MATCHING NURSE PORTAL dash-v2-main-grid) -->
      <div class="dash-v2-main-grid">

        <!-- LEFT CARD: FHIR R4 INTERNAL RESOURCE MODEL SUMMARY -->
        <div class="dash-v2-card">
          <div class="dash-v2-card-head" style="flex-wrap:wrap; gap:8px;">
            <div class="dash-v2-card-title">
              <i data-lucide="database"></i>
              <span>CORE-P1-001 &mdash; FHIR R4 Resource Mapping</span>
            </div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="consent-filter-btn ${this.domainFilter === 'all' ? 'active' : ''}" onclick="Dashboard.setDomainFilter('all')">All (6)</button>
              <button type="button" class="consent-filter-btn ${this.domainFilter === 'patients' ? 'active' : ''}" onclick="Dashboard.setDomainFilter('patients')">Patient</button>
              <button type="button" class="consent-filter-btn ${this.domainFilter === 'labResults' ? 'active' : ''}" onclick="Dashboard.setDomainFilter('labResults')">Lab Results</button>
              <button type="button" class="consent-filter-btn ${this.domainFilter === 'medications' ? 'active' : ''}" onclick="Dashboard.setDomainFilter('medications')">Medications</button>
            </div>
          </div>

          <div class="table-responsive">
            <table class="dash-v2-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>FHIR R4 Resource(s)</th>
                  <th>Relationships</th>
                  <th>Records</th>
                  <th style="text-align:right;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${filteredRows.map(row => `
                  <tr>
                    <td style="font-weight:600; color:#111827; white-space:nowrap;">${row.domain}</td>
                    <td><code style="font-size:11.5px; background:#F3F4F6; padding:2px 6px; border-radius:4px; color:#111827;">${row.fhir}</code></td>
                    <td style="font-size:11.5px; color:#4B5563;">${row.references}</td>
                    <td style="font-weight:600; color:#111827;">${row.count}</td>
                    <td style="text-align:right;">
                      <span class="dash-v2-status-pill ready">
                        <span class="dash-v2-status-dot"></span> ${row.status}
                      </span>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- RIGHT CARD: PLATFORM BOUNDARIES & DEPENDENCIES -->
        <div class="dash-v2-card">
          <div class="dash-v2-card-head">
            <div class="dash-v2-card-title">
              <i data-lucide="shield-check"></i>
              <span>Architecture &amp; Boundaries</span>
            </div>
            <span class="dash-v2-type-pill">Internal Only</span>
          </div>

          <div class="dash-v2-attn-list">
            <div class="dash-v2-attn-item">
              <div style="min-width:0; flex:1;">
                <div class="dash-v2-attn-head">
                  <span class="dash-v2-attn-title">Active Shared Services</span>
                  <span class="dash-v2-attn-pid">18 Engines</span>
                </div>
                <div class="dash-v2-attn-desc">CORE-P1-001 to 018 active (017 Shared Platform Services, 018 Shared Inventory Forecasting &amp; Replenishment).</div>
              </div>
            </div>

            <div class="dash-v2-attn-item">
              <div style="min-width:0; flex:1;">
                <div class="dash-v2-attn-head">
                  <span class="dash-v2-attn-title">Public FHIR Endpoints</span>
                  <span class="dash-v2-attn-pid">Disabled</span>
                </div>
                <div class="dash-v2-attn-desc">All clinical resources stay inside Medora's internal data service layer.</div>
              </div>
            </div>

            <div class="dash-v2-attn-item">
              <div style="min-width:0; flex:1;">
                <div class="dash-v2-attn-head">
                  <span class="dash-v2-attn-title">Offline &amp; Sync Policy</span>
                  <span class="dash-v2-attn-pid">Server Wins</span>
                </div>
                <div class="dash-v2-attn-desc">Read-only access while offline. Background sync refreshes every ${sync.intervalSeconds}s and resolves conflicts using server data.</div>
              </div>
            </div>

            <div class="dash-v2-attn-item">
              <div style="min-width:0; flex:1;">
                <div class="dash-v2-attn-head">
                  <span class="dash-v2-attn-title">Dependency: ${core5.dependencyId}</span>
                  <span class="dash-v2-attn-pid">${core5.status === 'connected' ? 'Connected' : 'Reserved'}</span>
                </div>
                <div class="dash-v2-attn-desc">${core5.note}</div>
              </div>
            </div>
          </div>

          <div style="border-top:1px solid #E5E7EB; padding:12px 16px;">
            <div style="font-size:12px; font-weight:700; color:#111827; margin-bottom:8px;">Future Integration Slots</div>
            <div style="display:flex; flex-direction:column; gap:8px; font-size:12px;">
              ${integrations.map(item => `
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="color:#4B5563; text-transform:capitalize;">${item.channel.replace(/_/g, " ")}</span>
                  <span class="dash-v2-type-pill">${item.adapterRegistered ? "Connected" : "Adapter Ready"}</span>
                </div>
              `).join("")}
            </div>
          </div>
        </div>

      </div>

      <!-- BOTTOM SUMMARY BAR (MATCHING NURSE PORTAL BOTTOM CARD) -->
      <div class="dash-v2-card" style="margin-top:16px;">
        <div style="padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:10px; font-size:13px; color:#111827;">
            <i data-lucide="info" style="width:18px; height:18px; flex-shrink:0;"></i>
            <span>
              <strong>Demo Separation:</strong> This frontend currently runs on isolated mock data (<code>js/engine/mock-data-provider.js</code>). Production backends connect via the internal adapter contract in <code>CoreSyncEngine</code>.
            </span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.openSharedTasksModal('team')">
              Shared Task Queue
            </button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="App.openReferralsModal('all')">
              Referrals
            </button>
            <button type="button" class="btn btn-secondary btn-sm" onclick="Navigation.navigateTo('help')">
              View Documentation
            </button>
          </div>
        </div>
      </div>
    `;

    if (window.lucide) lucide.createIcons();
  }
};

window.Dashboard = Dashboard;
