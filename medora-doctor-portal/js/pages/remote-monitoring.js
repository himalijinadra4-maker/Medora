/**
 * MEDORA DOCTOR PORTAL — REMOTE PATIENT MONITORING (RPM)
 */

window.RemoteMonitoringPage = (function() {
  'use strict';

  let currentTab = 'all';
  let trendTimeframe = '7d'; // 'today', '7d', '30d'

  function render(container, params) {
    if (params && params.patientId) {
      renderPatientMonitoringDetails(container, params.patientId);
      return;
    }

    renderMonitoringOverview(container);
  }

  // =========================================================================
  // 1. MONITORING OVERVIEW LIST
  // =========================================================================
  function renderMonitoringOverview(container) {
    const facility = MedoraStore.getActiveFacility();
    const rpmRecords = MedoraStore.getRemoteMonitoring();

    const abnormalCount = rpmRecords.filter(r => r.alertStatus.toLowerCase().includes('abnormal') || r.alertStatus.toLowerCase().includes('critical') || r.alertStatus.toLowerCase().includes('elevation') || r.alertStatus.toLowerCase().includes('fluid')).length;
    const pendingReviewsCount = rpmRecords.filter(r => r.alertStatus !== 'Physician Reviewed' && r.alertStatus !== 'Normal Range').length;

    let filtered = rpmRecords;
    if (currentTab === 'abnormal') {
      filtered = rpmRecords.filter(r => r.alertStatus.toLowerCase().includes('abnormal') || r.alertStatus.toLowerCase().includes('critical') || r.alertStatus.toLowerCase().includes('elevation') || r.alertStatus.toLowerCase().includes('fluid'));
    } else if (currentTab === 'pending') {
      filtered = rpmRecords.filter(r => r.alertStatus !== 'Physician Reviewed');
    }

    container.innerHTML = `
      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 22px;">
        <div>
          <h1>Remote Patient Monitoring</h1>
          <div class="text-sub" style="margin-top: 4px;">
            Monitor patient health telemetry, cellular medical devices and physiologic trends for <strong>${facility.name}</strong>.
          </div>
        </div>
      </div>

      <!-- Disclaimer Banner -->
      <div style="background:#FAFBFB; border:1px solid #DFE4E1; border-left:4px solid var(--mint-text); border-radius:6px; padding:10px 14px; margin-bottom:18px; font-size:12px; color:var(--text-secondary);">
        <strong style="color:var(--text-primary);">Simulated Telemetry Integration:</strong>
        Connected medical IoT readings (Cellular Omron BP, Dexcom G7, Masimo Pulse Oximeter, Withings Scales) are demonstration data streams.
      </div>

      <!-- Tabs Header -->
      <div class="tabs-header">
        <button class="tab-btn ${currentTab === 'all' ? 'active' : ''}" id="rpm-tab-all">
          All Monitored Patients <span class="tab-count">${rpmRecords.length}</span>
        </button>
        <button class="tab-btn ${currentTab === 'abnormal' ? 'active' : ''}" id="rpm-tab-abnormal">
          Abnormal Readings <span class="tab-count">${abnormalCount}</span>
        </button>
        <button class="tab-btn ${currentTab === 'pending' ? 'active' : ''}" id="rpm-tab-pending">
          Pending Clinical Reviews <span class="tab-count">${pendingReviewsCount}</span>
        </button>
      </div>

      <!-- Monitoring Table -->
      <div class="table-wrapper">
        <div class="table-responsive">
          <table class="table">
            <thead>
              <tr>
                <th>Patient Details</th>
                <th>Monitored Condition</th>
                <th>Connected Device Hub</th>
                <th>Latest Telemetry Reading</th>
                <th>Last Cloud Sync</th>
                <th>Stream Status</th>
                <th>Clinical Alert Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map(r => `
                <tr>
                  <td>
                    <div class="avatar-cell">
                      ${MedoraComponents.renderAvatar(r.patientName, null, 28)}
                      <div>
                        <div class="semibold" style="cursor:pointer;" onclick="MedoraRouter.navigate('remote-patient-monitoring/details?patientId=${r.patientId}')">${r.patientName}</div>
                        <div class="text-sub">${r.patientId}</div>
                      </div>
                    </div>
                  </td>
                  <td><strong>${r.condition}</strong></td>
                  <td><span class="tag-chip">${r.device}</span></td>
                  <td><strong style="font-size:13px;">${r.latestReading}</strong></td>
                  <td class="text-sub">${r.lastSync}</td>
                  <td>${MedoraComponents.renderBadge(r.status)}</td>
                  <td>
                    <span style="font-weight:600; font-size:11.5px; color:${r.alertStatus.toLowerCase().includes('critical') || r.alertStatus.toLowerCase().includes('abnormal') ? 'var(--critical)' : (r.alertStatus.toLowerCase().includes('elevation') || r.alertStatus.toLowerCase().includes('fluid') ? 'var(--warning-text)' : 'var(--mint-text)')};">
                      ${r.alertStatus}
                    </span>
                  </td>
                  <td style="text-align:right;">
                    <div class="table-actions" style="justify-content:flex-end;">
                      <button class="btn btn-primary btn-sm" onclick="MedoraRouter.navigate('remote-patient-monitoring/details?patientId=${r.patientId}')">
                        View Trends
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    attachOverviewListeners(container);
  }

  function attachOverviewListeners(container) {
    const tabAll = container.querySelector('#rpm-tab-all');
    const tabAbn = container.querySelector('#rpm-tab-abnormal');
    const tabPend = container.querySelector('#rpm-tab-pending');

    if (tabAll) tabAll.onclick = () => { currentTab = 'all'; renderMonitoringOverview(container); };
    if (tabAbn) tabAbn.onclick = () => { currentTab = 'abnormal'; renderMonitoringOverview(container); };
    if (tabPend) tabPend.onclick = () => { currentTab = 'pending'; renderMonitoringOverview(container); };
  }

  // =========================================================================
  // 2. DETAILED PATIENT RPM TRENDS & DEVICE TELEMETRY
  // =========================================================================
  function renderPatientMonitoringDetails(container, patientId) {
    const rpm = MedoraStore.getRemoteMonitoring().find(r => r.patientId === patientId);
    const patient = MedoraStore.getPatientById(patientId);

    if (!rpm || !patient) {
      container.innerHTML = `<div class="card" style="padding:20px;">Patient monitoring record not found. <button class="btn btn-secondary" onclick="MedoraRouter.navigate('remote-patient-monitoring')">Back</button></div>`;
      return;
    }

    // Dynamic data points based on timeframe filter
    let trendPoints = [];
    if (trendTimeframe === 'today') {
      trendPoints = [
        { label: '06:00 AM', val: 136 },
        { label: '09:00 AM', val: 146 },
        { label: '12:00 PM', val: 142 },
        { label: '03:00 PM', val: 138 }
      ];
    } else if (trendTimeframe === '7d') {
      trendPoints = [
        { label: 'Nov 14', val: 132 },
        { label: 'Nov 15', val: 135 },
        { label: 'Nov 16', val: 138 },
        { label: 'Nov 17', val: 140 },
        { label: 'Nov 18', val: 142 },
        { label: 'Nov 19', val: 145 },
        { label: 'Today', val: 146 }
      ];
    } else { // 30d
      trendPoints = [
        { label: 'Week 1', val: 128 },
        { label: 'Week 2', val: 134 },
        { label: 'Week 3', val: 140 },
        { label: 'Week 4', val: 146 }
      ];
    }

    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 16px;">
        <button class="btn btn-secondary btn-sm" onclick="MedoraRouter.navigate('remote-patient-monitoring')">
          ${MedoraComponents.getIcon('chevronLeft')} Back to RPM Overview
        </button>
        <div style="display:flex; gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="MedoraActions.openCreateTaskModal('${patient.id}')">
            Create Follow-up Task
          </button>
          <button class="btn btn-primary btn-sm" id="btn-review-reading">
            ${MedoraComponents.getIcon('check')} Sign-off Reading Review
          </button>
        </div>
      </div>

      <!-- Patient Header -->
      <div class="card" style="margin-bottom:20px; padding:16px 20px;">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px;">
          <div style="display:flex; align-items:center; gap:14px;">
            ${MedoraComponents.renderAvatar(patient.name, null, 48)}
            <div>
              <div style="display:flex; align-items:center; gap:8px;">
                <h2 style="font-size:17px;">${patient.name}</h2>
                <span class="tag-chip">${patient.id}</span>
                <span class="tag-chip">${patient.age}y ${patient.gender}</span>
              </div>
              <div class="text-sub" style="margin-top:2px;">
                Condition: <strong>${rpm.condition}</strong> · Device: <strong>${rpm.device}</strong>
              </div>
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px; color:var(--text-secondary);">Latest Reading (${rpm.lastSync})</div>
            <div style="font-size:18px; font-weight:700; color:var(--text-primary);">${rpm.latestReading}</div>
            <div style="font-size:11.5px; font-weight:600; color:var(--critical);">${rpm.alertStatus}</div>
          </div>
        </div>
      </div>

      <!-- Trend Chart Card with Filters -->
      <div class="card" style="margin-bottom:20px;">
        <div class="card-header">
          <div class="card-title">
            ${MedoraComponents.getIcon('activity')} Physiological Trend & Telemetry Analytics
          </div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-sm ${trendTimeframe === 'today' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-today">Today</button>
            <button class="btn btn-sm ${trendTimeframe === '7d' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-7d">Last 7 Days</button>
            <button class="btn btn-sm ${trendTimeframe === '30d' ? 'btn-primary' : 'btn-secondary'}" id="btn-trend-30d">Last 30 Days</button>
          </div>
        </div>

        <!-- Simulated SVG Trend Line Chart -->
        <div style="background:#FAFBFB; border:1px solid var(--border-light); border-radius:8px; padding:20px; margin-bottom:16px;">
          <div style="font-size:11.5px; color:var(--text-secondary); margin-bottom:8px;">Systolic Blood Pressure / Primary Telemetry Metric Trend (mmHg)</div>
          <div style="display:flex; align-items:flex-end; gap:20px; height:160px; padding:10px 0; border-bottom:1px solid #CCC;">
            ${trendPoints.map(p => {
              const heightPct = Math.min(100, Math.max(20, (p.val - 100) * 1.8));
              return `
                <div style="flex:1; display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end;">
                  <span style="font-size:11px; font-weight:700; color:${p.val >= 140 ? 'var(--critical)' : 'var(--text-primary)'}; margin-bottom:4px;">${p.val}</span>
                  <div style="width:100%; max-width:32px; background:${p.val >= 140 ? 'var(--critical)' : 'var(--mint-text)'}; height:${heightPct}%; border-radius:4px 4px 0 0; transition:height 0.3s ease;"></div>
                  <span style="font-size:10.5px; color:var(--text-secondary); margin-top:8px;">${p.label}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- Reading History Table -->
        <h4 style="font-size:13px; font-weight:600; margin-bottom:8px;">Recent Telemetry Transmission Log</h4>
        <table class="table" style="font-size:12px;">
          <thead>
            <tr>
              <th>Transmission Timestamp</th>
              <th>Reading Metric</th>
              <th>Observed Value</th>
              <th>Clinical Threshold Flag</th>
              <th>Device Source</th>
            </tr>
          </thead>
          <tbody>
            ${(rpm.history || []).map(h => `
              <tr>
                <td>${h.date}</td>
                <td><strong>${h.type}</strong></td>
                <td style="font-weight:600; font-size:13px;">${h.value}</td>
                <td>${MedoraComponents.renderBadge(h.flag)}</td>
                <td class="text-sub">${rpm.device}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    // Attach timeframe buttons
    const btnToday = container.querySelector('#btn-trend-today');
    const btn7d = container.querySelector('#btn-trend-7d');
    const btn30d = container.querySelector('#btn-trend-30d');
    const reviewBtn = container.querySelector('#btn-review-reading');

    if (btnToday) btnToday.onclick = () => { trendTimeframe = 'today'; renderPatientMonitoringDetails(container, patientId); };
    if (btn7d) btn7d.onclick = () => { trendTimeframe = '7d'; renderPatientMonitoringDetails(container, patientId); };
    if (btn30d) btn30d.onclick = () => { trendTimeframe = '30d'; renderPatientMonitoringDetails(container, patientId); };

    if (reviewBtn) {
      reviewBtn.onclick = () => {
        const note = prompt('Enter clinical observation note for chart verification:', 'Telemetry reviewed by physician. Values within expected range following therapy.');
        if (note !== null) {
          MedoraStore.reviewRemoteMonitoring(patientId, rpm.latestReading, note);
          MedoraComponents.showToast('Remote monitoring review logged and verified.', 'success');
          renderPatientMonitoringDetails(container, patientId);
        }
      };
    }
  }

  return { render };
})();
